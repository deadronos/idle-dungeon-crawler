import { beforeEach, describe, expect, it, vi } from "vitest";

import { clearCombatRatingCache, createEnemy, createStarterParty, getCombatRatings } from "../entity";
import * as equipmentCatalog from "./equipment.catalog";
import { createEquipmentItemInstance, __resetResolveEquipmentItemCache } from "./equipment.instances";
import { __resetEquipmentMemoizationCaches, getHeroEquippedItems } from "./equipment.queries";
import { __resetHeroBuildProfileCache, getHeroBuildProfile } from "./profile";
import { synchronizeEquipmentProgression, synchronizeTalentProgression } from "./synchronization";
import { __resetTalentMemoizationCaches, getHeroUnlockedTalents } from "./talents";
import { createEmptyEquipmentProgressionState } from "../store/types";

describe("hero build and combat rating memoization", () => {
    beforeEach(() => {
        __resetTalentMemoizationCaches();
        __resetEquipmentMemoizationCaches();
        __resetResolveEquipmentItemCache();
        __resetHeroBuildProfileCache();
        clearCombatRatingCache();
    });

    it("memoizes getHeroUnlockedTalents by hero talent ranks reference", () => {
        const [cleric] = createStarterParty("Ayla", "Cleric");
        cleric.level = 6;

        const talentProgression = synchronizeTalentProgression([cleric], {
            talentRanksByHeroId: {
                [cleric.id]: { "cleric-sunfire": 2 },
            },
            talentPointsByHeroId: {
                [cleric.id]: 1,
            },
        });

        const first = getHeroUnlockedTalents(cleric, talentProgression);
        const second = getHeroUnlockedTalents(cleric, {
            ...talentProgression,
            talentPointsByHeroId: { [cleric.id]: 0 },
        });

        expect(first).toBe(second);
        expect(first).toHaveLength(1);
    });

    it("memoizes getHeroEquippedItems and getHeroBuildProfile across wrapper allocations", () => {
        const [cleric] = createStarterParty("Ayla", "Cleric");
        cleric.level = 6;
        const item = createEquipmentItemInstance("sunlit-censer", { instanceId: "censer-1" })!;

        const talentProgression = synchronizeTalentProgression([cleric], {
            talentRanksByHeroId: {
                [cleric.id]: { "cleric-sunfire": 1 },
            },
            talentPointsByHeroId: {
                [cleric.id]: 2,
            },
        });
        const equipmentProgression = synchronizeEquipmentProgression([cleric], {
            ...createEmptyEquipmentProgressionState(),
            inventoryItems: [item],
            equippedItemInstanceIdsByHeroId: {
                [cleric.id]: [item.instanceId],
            },
        });

        const equipped1 = getHeroEquippedItems(cleric, equipmentProgression);
        const equipped2 = getHeroEquippedItems(cleric, { ...equipmentProgression });
        expect(equipped1).toBe(equipped2);

        const profile1 = getHeroBuildProfile(cleric, { talentProgression, equipmentProgression });
        const profile2 = getHeroBuildProfile(cleric, { talentProgression, equipmentProgression });
        expect(profile1).toBe(profile2);
    });

    it("caches getCombatRatings without serializing buildState for enemies or repeating work across ticks", () => {
        const [warrior] = createStarterParty("Brom", "Warrior");
        const enemy = createEnemy(3, "enemy_3_0");
        const talentProgression = synchronizeTalentProgression([warrior], {
            talentRanksByHeroId: {
                [warrior.id]: { "warrior-unyielding": 1 },
            },
            talentPointsByHeroId: {},
        });
        const equipmentProgression = createEmptyEquipmentProgressionState();

        const stringifySpy = vi.spyOn(JSON, "stringify");
        const catalogSpy = vi.spyOn(equipmentCatalog, "resolveEquipmentItemEffects");

        const heroRatings1 = getCombatRatings(warrior, { talentProgression, equipmentProgression });
        const heroRatings2 = getCombatRatings(warrior, { talentProgression, equipmentProgression });
        const enemyRatings1 = getCombatRatings(enemy, { talentProgression, equipmentProgression });
        const enemyRatings2 = getCombatRatings(enemy);

        expect(heroRatings1).toBe(heroRatings2);
        expect(enemyRatings1).toBe(enemyRatings2);
        expect(stringifySpy).not.toHaveBeenCalled();
        expect(catalogSpy).not.toHaveBeenCalled();

        stringifySpy.mockRestore();
        catalogSpy.mockRestore();
    });
});
