import Decimal from "decimal.js";
import { describe, expect, it } from "vitest";

import { createEnemy, createStarterParty, getExpRequirement } from "@/game/entity";
import { createInitialGameState } from "@/game/engine/simulation";

import {
    DEFAULT_SAVE_TIMESTAMP,
    GAME_STATE_EXPORT_VERSION,
    LEGACY_UNVERSIONED_SAVE_VERSION,
    MAX_SAVE_SIZE_BYTES,
    SAVE_MIGRATIONS,
    deserializeGameState,
    migrateSaveEnvelope,
    normalizeSaveEnvelope,
    serializeGameState,
} from "./persistence";

const buildMinimalLegacyHero = (overrides: Record<string, unknown> = {}) => ({
    id: "hero_1",
    name: "Ayla",
    class: "Warrior",
    isEnemy: false,
    level: 4,
    exp: "25",
    expToNext: "200",
    attributes: { vit: 16, str: 16, dex: 8, int: 6, wis: 6 },
    maxHp: "210",
    currentHp: "190",
    maxResource: "100",
    currentResource: "40",
    armor: "12",
    physicalDamage: "25",
    magicDamage: "8",
    resistances: { fire: 0.02, water: 0.02, earth: 0.02, air: 0.02, light: 0.02, shadow: 0.02 },
    ...overrides,
});

describe("save compatibility and schema migrations", () => {
    it("aligns the migration table length with GAME_STATE_EXPORT_VERSION (v0 -> v6)", () => {
        expect(LEGACY_UNVERSIONED_SAVE_VERSION).toBe(0);
        expect(SAVE_MIGRATIONS).toHaveLength(6);
        expect(GAME_STATE_EXPORT_VERSION).toBe(6);
    });

    it("migrates a v0 unversioned raw state payload all the way to v6", () => {
        const legacyUnversionedPayload = {
            party: [buildMinimalLegacyHero()],
            enemies: [
                {
                    id: "enemy_5_0",
                    name: "Goblin Trainee Lv5",
                    class: "Monster",
                    isEnemy: true,
                    level: 5,
                    exp: "0",
                    expToNext: "0",
                    attributes: { vit: 15, str: 12, dex: 12, int: 7, wis: 7 },
                    maxHp: "200",
                    currentHp: "150",
                    maxResource: "100",
                    currentResource: "0",
                    armor: "8",
                    physicalDamage: "15",
                    magicDamage: "5",
                    resistances: { fire: 0.02, water: 0.02, earth: 0.02, air: 0.02, light: 0.02, shadow: 0.02 },
                },
            ],
            gold: "420",
            floor: 5,
            highestFloorCleared: 5,
            autoFight: false,
            autoAdvance: true,
            combatLog: ["Legacy unversioned entry"],
        };

        const envelope = normalizeSaveEnvelope(legacyUnversionedPayload);
        expect(envelope.version).toBe(0);
        expect(envelope.savedAt).toBe(DEFAULT_SAVE_TIMESTAMP);

        const migrated = migrateSaveEnvelope(envelope);
        expect(migrated.version).toBe(GAME_STATE_EXPORT_VERSION);

        const restored = deserializeGameState(JSON.stringify(legacyUnversionedPayload));
        expect(restored.gold.toString()).toBe("420");
        expect(restored.floor).toBe(5);
        expect(restored.highestFloorCleared).toBe(5);
        expect(restored.autoFight).toBe(false);
        expect(restored.combatEvents).toEqual([]);
        expect(restored.party[0]?.guardStacks).toBe(0);
        expect(restored.party[0]?.statusEffects).toEqual([]);
        expect(restored.party[0]?.accuracyRating).toBeGreaterThan(0);
        expect(restored.enemies[0]?.enemyArchetype).toBe("Bruiser");
        expect(restored.currentRegionId).toBe("dank cellar");
        expect(restored.currentRegionFloor).toBe(5);
        expect(restored.highestRegionFloorCleared).toBe(5);
        expect(restored.regionProgress["dank cellar"]).toEqual({
            highestLocalFloorCleared: 5,
            unlocked: true,
            completed: false,
        });
        expect(restored.regionProgress["forgotten tunnels"]).toEqual({
            highestLocalFloorCleared: 0,
            unlocked: false,
            completed: false,
        });
    });

    it("migrates v1 -> v6: sanitizes entities, clears combatEvents, and backfills talent/equipment progression", () => {
        const v1Payload = {
            version: 1,
            savedAt: "2026-03-01T00:00:00.000Z",
            state: {
                party: [buildMinimalLegacyHero()],
                enemies: [createEnemy(2, "enemy_2_0")],
                combatEvents: [{ id: "stale", kind: "damage", text: "-9", ttlTicks: 5 }],
                floor: 2,
                highestFloorCleared: 1,
            },
        };

        const restored = deserializeGameState(JSON.stringify(v1Payload));
        expect(restored.combatEvents).toEqual([]);
        expect(restored.party[0]?.activeSkill).toBeNull();
        expect(restored.party[0]?.actionProgress).toBe(0);
        expect(restored.talentProgression).toEqual({
            talentRanksByHeroId: { hero_1: {} },
            talentPointsByHeroId: { hero_1: 2 },
        });
        expect(restored.equipmentProgression.inventoryItems).toEqual([]);
        expect(restored.equipmentProgression.equippedItemInstanceIdsByHeroId).toEqual({ hero_1: [] });
        expect(restored.currentRegionId).toBe("dank cellar");
        expect(restored.currentRegionFloor).toBe(2);
    });

    it("migrates v2 -> v6: converts legacy definition-ID equipment arrays into item instances", () => {
        const v2Payload = {
            version: 2,
            savedAt: "2026-03-10T00:00:00.000Z",
            state: {
                party: createStarterParty("Brom", "Warrior"),
                enemies: [],
                floor: 4,
                highestFloorCleared: 3,
                equipmentProgression: {
                    inventoryItemIds: ["greatblade-of-embers", "bastion-plate"],
                    equippedItemIdsByHeroId: {
                        hero_1: ["greatblade-of-embers"],
                    },
                },
            },
        };

        const restored = deserializeGameState(JSON.stringify(v2Payload));
        expect(restored.equipmentProgression.inventoryItems).toHaveLength(3);
        expect(restored.equipmentProgression.equippedItemInstanceIdsByHeroId.hero_1).toHaveLength(1);
        const equippedId = restored.equipmentProgression.equippedItemInstanceIdsByHeroId.hero_1[0];
        const equippedItem = restored.equipmentProgression.inventoryItems.find((item) => item.instanceId === equippedId);
        expect(equippedItem?.definitionId).toBe("greatblade-of-embers");
    });

    it("migrates v3 -> v6: converts legacy unlockedTalentIdsByHeroId arrays into rank-1 maps", () => {
        const v3Payload = {
            version: 3,
            savedAt: "2026-03-15T00:00:00.000Z",
            state: {
                party: createStarterParty("Kestrel", "Archer"),
                enemies: [],
                talentProgression: {
                    unlockedTalentIdsByHeroId: {
                        hero_1: ["archer-deadeye", "archer-quickdraw"],
                    },
                    talentPointsByHeroId: {
                        hero_1: 2,
                    },
                },
            },
        };

        const restored = deserializeGameState(JSON.stringify(v3Payload));
        expect(restored.talentProgression).toEqual({
            talentRanksByHeroId: {
                hero_1: {
                    "archer-deadeye": 1,
                    "archer-quickdraw": 1,
                },
            },
            talentPointsByHeroId: {
                hero_1: 2,
            },
        });
    });

    it("migrates v4 -> v6: rescales hero XP ratios proportionally onto current XP thresholds", () => {
        const party = createStarterParty("Lyra", "Cleric");
        party[0].level = 15;
        party[0].exp = new Decimal(500);
        party[0].expToNext = new Decimal(1_000);

        const v4Payload = {
            version: 4,
            savedAt: "2026-03-20T00:00:00.000Z",
            state: {
                party,
                enemies: [],
                floor: 15,
                highestFloorCleared: 14,
            },
        };

        const restored = deserializeGameState(JSON.stringify(v4Payload));
        const expectedExpToNext = getExpRequirement(15);
        const expectedExp = expectedExpToNext.times(0.5).floor();

        expect(restored.party[0]?.expToNext.eq(expectedExpToNext)).toBe(true);
        expect(restored.party[0]?.exp.eq(expectedExp)).toBe(true);
    });

    it("migrates v5 -> v6: initializes regional progression from floor and highestFloorCleared", () => {
        const v5Payload = {
            version: 5,
            savedAt: "2026-04-01T00:00:00.000Z",
            state: {
                party: createStarterParty("Ayla", "Warrior"),
                enemies: [createEnemy(12, "enemy_12_0")],
                floor: 12,
                highestFloorCleared: 19,
            },
        };

        const restored = deserializeGameState(JSON.stringify(v5Payload));
        expect(restored.currentRegionId).toBe("dank cellar");
        expect(restored.currentRegionFloor).toBe(12);
        expect(restored.highestRegionFloorCleared).toBe(19);
        expect(restored.regionProgress).toEqual({
            "dank cellar": {
                highestLocalFloorCleared: 19,
                unlocked: true,
                completed: false,
            },
            "forgotten tunnels": {
                highestLocalFloorCleared: 0,
                unlocked: false,
                completed: false,
            },
        });
    });

    it("preserves v6 regional progression and party activeSection across serialize/deserialize roundtrips", () => {
        const state = createInitialGameState({
            party: createStarterParty("Mira", "Warrior"),
            enemies: [createEnemy(4, "enemy_4_0")],
            floor: 54,
            currentRegionId: "forgotten tunnels",
            currentRegionFloor: 4,
            highestFloorCleared: 53,
            highestRegionFloorCleared: 50,
            activeSection: "party",
            regionProgress: {
                "dank cellar": {
                    highestLocalFloorCleared: 50,
                    unlocked: true,
                    completed: true,
                },
                "forgotten tunnels": {
                    highestLocalFloorCleared: 3,
                    unlocked: true,
                    completed: false,
                },
            },
        });

        const restored = deserializeGameState(serializeGameState(state));
        expect(restored.activeSection).toBe("party");
        expect(restored.currentRegionId).toBe("forgotten tunnels");
        expect(restored.currentRegionFloor).toBe(4);
        expect(restored.highestRegionFloorCleared).toBe(50);
        expect(restored.regionProgress).toEqual({
            "dank cellar": {
                highestLocalFloorCleared: 50,
                unlocked: true,
                completed: true,
            },
            "forgotten tunnels": {
                highestLocalFloorCleared: 3,
                unlocked: true,
                completed: false,
            },
        });
    });

    it("does not mutate the caller's envelope when running migrateSaveEnvelope", () => {
        const originalState = { floor: 7, highestFloorCleared: 6, party: [] };
        const originalEnvelope = {
            version: 1,
            savedAt: "2026-03-01T00:00:00.000Z",
            state: originalState,
        };

        const migrated = migrateSaveEnvelope(originalEnvelope);
        expect(migrated.version).toBe(GAME_STATE_EXPORT_VERSION);
        expect(originalEnvelope.version).toBe(1);
        expect(originalState).not.toHaveProperty("currentRegionId");
    });

    describe("malformed and partial payloads", () => {
        it("rejects non-JSON, primitive, null, and array payloads", () => {
            expect(() => deserializeGameState("{invalid json")).toThrow(/not valid json/i);
            expect(() => deserializeGameState("null")).toThrow(/json object/i);
            expect(() => deserializeGameState("[]")).toThrow(/json object/i);
            expect(() => deserializeGameState("\"hello\"")).toThrow(/json object/i);
            expect(() => deserializeGameState("42")).toThrow(/json object/i);
        });

        it("rejects envelopes with missing/non-object state, invalid versions, or newer versions", () => {
            expect(() => deserializeGameState(JSON.stringify({ version: 6, state: null }))).toThrow(/missing required game-state data/i);
            expect(() => deserializeGameState(JSON.stringify({ version: 6, state: [] }))).toThrow(/missing required game-state data/i);
            expect(() => deserializeGameState(JSON.stringify({ version: "6", state: {} }))).toThrow(/version is invalid/i);
            expect(() => deserializeGameState(JSON.stringify({ version: null, state: {} }))).toThrow(/version is invalid/i);
            expect(() => deserializeGameState(JSON.stringify({ version: -2, state: {} }))).toThrow(/version is invalid/i);
            expect(() => deserializeGameState(JSON.stringify({ version: 2.5, state: {} }))).toThrow(/version is invalid/i);
            expect(() => deserializeGameState(JSON.stringify({ version: GAME_STATE_EXPORT_VERSION + 1, state: {} }))).toThrow(/newer than this build supports/i);
        });

        it("rejects oversized save strings", () => {
            const oversized = JSON.stringify({ data: "a".repeat(MAX_SAVE_SIZE_BYTES + 10) });
            expect(() => deserializeGameState(oversized)).toThrow(/too large/i);
        });

        it("hydrates empty and sparse partial payloads with safe defaults", () => {
            const emptyRestored = deserializeGameState("{}");
            expect(emptyRestored.floor).toBe(1);
            expect(emptyRestored.gold.toString()).toBe("0");
            expect(emptyRestored.party).toEqual([]);
            expect(emptyRestored.currentRegionId).toBe("dank cellar");

            const sparseRestored = deserializeGameState(JSON.stringify({
                version: 6,
                savedAt: "2026-05-01T00:00:00.000Z",
                state: {
                    gold: 250,
                    floor: 6,
                },
            }));
            expect(sparseRestored.gold.toString()).toBe("250");
            expect(sparseRestored.floor).toBe(6);
            expect(sparseRestored.autoFight).toBe(true);
            expect(sparseRestored.partyCapacity).toBe(1);
        });

        it("sanitizes corrupted nested fields and drops invalid entity entries without throwing", () => {
            const corruptedPayload = {
                version: 6,
                savedAt: "2026-05-01T00:00:00.000Z",
                state: {
                    gold: "not-a-number",
                    heroSouls: "NaN",
                    floor: -5,
                    activeSection: "unknown-tab",
                    currentRegionId: "unknown-region",
                    currentRegionFloor: 0,
                    metaUpgrades: "invalid",
                    prestigeUpgrades: { costReducer: "bad", hpMultiplier: 2 },
                    regionProgress: {
                        "dank cellar": "corrupt",
                        "made up region": { highestLocalFloorCleared: 99, unlocked: true, completed: true },
                    },
                    party: [
                        null,
                        { id: "", name: "Broken", class: "Warrior" },
                        { id: "bad_class", name: "Rogue", class: "Rogue" },
                        buildMinimalLegacyHero({ attributes: null, resistances: "bad", exp: "invalid-decimal" }),
                    ],
                    enemies: ["not-an-entity"],
                    talentProgression: {
                        talentRanksByHeroId: { hero_1: { "warrior-rampage": "bad" } },
                        talentPointsByHeroId: { hero_1: 3 },
                    },
                    equipmentProgression: {
                        inventoryItems: [null, { instanceId: "bad" }],
                        equippedItemInstanceIdsByHeroId: { hero_1: [123, "ok_id"] },
                    },
                },
            };

            const restored = deserializeGameState(JSON.stringify(corruptedPayload));
            expect(restored.gold.toString()).toBe("0");
            expect(restored.heroSouls.toString()).toBe("0");
            expect(restored.floor).toBe(1);
            expect(restored.activeSection).toBe("dungeon");
            expect(restored.currentRegionId).toBe("dank cellar");
            expect(restored.currentRegionFloor).toBe(1);
            expect(restored.prestigeUpgrades).toEqual({
                costReducer: 0,
                hpMultiplier: 2,
                gameSpeed: 0,
                xpMultiplier: 0,
            });
            expect(restored.regionProgress["made up region"]).toBeUndefined();
            expect(restored.regionProgress["dank cellar"]?.unlocked).toBe(true);
            expect(restored.party).toHaveLength(1);
            expect(restored.party[0]?.name).toBe("Ayla");
            expect(restored.enemies).toEqual([]);
            expect(restored.talentProgression.talentRanksByHeroId.hero_1).toEqual({});
            expect(restored.talentProgression.talentPointsByHeroId.hero_1).toBe(3);
            expect(restored.equipmentProgression.inventoryItems).toEqual([]);
        });
    });
});
