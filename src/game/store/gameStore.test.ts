import Decimal from "decimal.js";
import { describe, expect, it } from "vitest";

import { createEnemy, createRecruitHero, createStarterParty } from "@/game/entity";
import { createLegacyEquipmentProgression } from "@/game/equipmentProgression";
import { getEquipmentOwnerId } from "@/game/heroBuilds";

import { createGameStore } from "./gameStore";

describe("createGameStore", () => {
    it("initializes a starter party and first encounter through store actions", () => {
        const store = createGameStore();

        store.getState().initializeParty(createStarterParty("Ayla", "Cleric"));

        const state = store.getState();

        expect(state.party).toHaveLength(1);
        expect(state.enemies).toHaveLength(1);
        expect(state.partyCapacity).toBe(1);
        expect(state.highestFloorCleared).toBe(0);
        expect(state.combatLog[0]).toMatch(/ayla leads the party into the dungeon/i);
        expect(state.activeSection).toBe("dungeon");
    });

    it("keeps ATB progress frozen when autofight is disabled", () => {
        const party = createStarterParty("Ayla", "Warrior");
        const warrior = party.find((hero) => hero.class === "Warrior");

        if (!warrior) {
            throw new Error("Expected starter party to include a warrior.");
        }

        warrior.actionProgress = 40;

        const store = createGameStore({
            party,
            enemies: [createEnemy(1, "enemy_1")],
            autoFight: false,
        });

        store.getState().stepSimulation();

        const nextWarrior = store.getState().party.find((hero) => hero.class === "Warrior");
        expect(nextWarrior?.actionProgress).toBe(40);
    });

    it("lets clerics heal injured allies through stepSimulation", () => {
        const party = createStarterParty("Ayla", "Cleric");
        party.push(createRecruitHero("Warrior", party));
        const warrior = party.find((hero) => hero.class === "Warrior");
        const cleric = party.find((hero) => hero.class === "Cleric");

        if (!warrior || !cleric) {
            throw new Error("Expected starter party to include a warrior and cleric.");
        }

        const startingHp = warrior.currentHp.div(2);
        warrior.currentHp = startingHp;
        cleric.actionProgress = 99;
        cleric.currentResource = new Decimal(cleric.maxResource);

        const store = createGameStore({
            party,
            enemies: [createEnemy(1, "enemy_1")],
            combatLog: [],
        });

        store.getState().stepSimulation();

        const nextWarrior = store.getState().party.find((hero) => hero.class === "Warrior");

        expect(nextWarrior?.currentHp.gt(startingHp)).toBe(true);
        expect(store.getState().combatLog[0]).toMatch(/casts mend/i);
    });

    it("restarts the current floor when autoadvance is disabled", () => {
        const party = createStarterParty("Ayla", "Warrior");
        const warrior = party[0];
        const startingHp = warrior.currentHp.div(2);
        warrior.currentHp = startingHp;

        const store = createGameStore({
            party,
            enemies: [],
            floor: 4,
            autoFight: true,
            autoAdvance: false,
            highestFloorCleared: 2,
            combatLog: [],
        });

        store.getState().stepSimulation();

        const state = store.getState();

        expect(state.floor).toBe(4);
        expect(state.enemies).toHaveLength(1);
        expect(state.highestFloorCleared).toBe(4);
        expect(state.party[0]?.currentHp.gt(startingHp)).toBe(true);
        expect(state.party[0]?.currentHp.lt(state.party[0].maxHp)).toBe(true);
        expect(state.combatLog.some((entry) => /repeating floor 4/i.test(entry))).toBe(true);
        expect(state.combatLog.some((entry) => /recovers 25% hp/i.test(entry))).toBe(true);
    });

    it("partially recovers HP after a victory when autoadvance moves to the next floor", () => {
        const party = createStarterParty("Ayla", "Warrior");
        const warrior = party[0];
        const startingHp = warrior.currentHp.div(2);
        warrior.currentHp = startingHp;

        const store = createGameStore({
            party,
            enemies: [],
            floor: 4,
            autoFight: true,
            autoAdvance: true,
            highestFloorCleared: 2,
            combatLog: [],
        });

        store.getState().stepSimulation();

        const state = store.getState();

        expect(state.floor).toBe(5);
        expect(state.party[0]?.currentHp.gt(startingHp)).toBe(true);
        expect(state.party[0]?.currentHp.lt(state.party[0].maxHp)).toBe(true);
        expect(state.combatLog.some((entry) => /moved to floor 5/i.test(entry))).toBe(true);
    });

    it("toggles automation settings and appends combat messages through store actions", () => {
        const store = createGameStore({
            combatLog: ["Older log entry"],
        });

        store.getState().toggleAutoFight();
        store.getState().toggleAutoAdvance();
        store.getState().previousFloor();
        store.getState().appendCombatLog("Manual log entry");
        store.getState().addMessage("Queued log entry");

        const state = store.getState();

        expect(state.autoFight).toBe(false);
        expect(state.autoAdvance).toBe(false);
        expect(state.floor).toBe(1);
        expect(state.combatLog[0]).toBe("Queued log entry");
        expect(state.combatLog[1]).toBe("Manual log entry");
    });

    it("unlocks party slots and recruits duplicate classes after the retuned milestone clears", () => {
        const store = createGameStore({
            gold: new Decimal(500),
            party: createStarterParty("Ayla", "Warrior"),
            highestFloorCleared: 8,
        });

        store.getState().unlockPartySlot();

        let state = store.getState();
        expect(state.partyCapacity).toBe(2);
        expect(state.gold.toString()).toBe("440");

        store.getState().recruitHero("Warrior");

        state = store.getState();
        expect(state.party).toHaveLength(2);
        expect(state.party.every((hero) => hero.class === "Warrior")).toBe(true);
        expect(state.gold.toString()).toBe("410");

        store.getState().unlockPartySlot();

        state = store.getState();
        expect(state.partyCapacity).toBe(3);
        expect(state.gold.toString()).toBe("230");
    });

    it("preserves recruited heroes and unlocked slots through a party wipe", () => {
        const starterParty = createStarterParty("Ayla", "Warrior");
        const recruit = createRecruitHero("Cleric", starterParty);

        const store = createGameStore({
            gold: new Decimal(123),
            floor: 7,
            party: [...starterParty, recruit],
            partyCapacity: 2,
            highestFloorCleared: 5,
            enemies: [createEnemy(7, "enemy_7")],
        });

        store.getState().handlePartyWipe();

        const state = store.getState();

        expect(state.floor).toBe(1);
        expect(state.gold.toString()).toBe("0");
        expect(state.partyCapacity).toBe(2);
        expect(state.highestFloorCleared).toBe(5);
        expect(state.party).toHaveLength(2);
        expect(state.party.every((hero) => hero.currentHp.eq(hero.maxHp))).toBe(true);
    });

    it("does not scale boss-floor encounter size with additional recruited heroes", () => {
        const party = createStarterParty("Ayla", "Warrior");
        party.push(createRecruitHero("Cleric", party));
        party.push(createRecruitHero("Archer", party));
        party.push(createRecruitHero("Warrior", party));
        party[0].currentHp = party[0].maxHp.div(2);
        party[0].statusEffects = [
            {
                key: "slow",
                polarity: "debuff",
                sourceId: "enemy_water",
                remainingTicks: 30,
                stacks: 1,
                maxStacks: 1,
                potency: 0.2,
            },
        ];

        const store = createGameStore({
            floor: 19,
            party,
            enemies: [createEnemy(19, "enemy_19")],
            combatLog: [],
        });

        store.getState().nextFloor();

        const state = store.getState();

        expect(state.floor).toBe(20);
        expect(state.party).toHaveLength(4);
        expect(state.party[0]?.currentHp.eq(party[0].maxHp.div(2))).toBe(true);
        expect(state.party[0]?.statusEffects).toEqual([]);
        expect(state.enemies).toHaveLength(1);
        expect(state.enemies[0]?.name.startsWith("Boss:")).toBe(true);
    });

    it("buys training upgrades and recalculates party damage", () => {
        const store = createGameStore({
            gold: new Decimal(100),
            party: createStarterParty("Ayla", "Warrior"),
        });

        const startingDamage = store.getState().party.find((hero) => hero.class === "Warrior")?.physicalDamage;

        store.getState().buyTrainingUpgrade();

        const state = store.getState();
        const upgradedDamage = state.party.find((hero) => hero.class === "Warrior")?.physicalDamage;

        expect(state.metaUpgrades.training).toBe(1);
        expect(state.gold.toString()).toBe("75");
        expect(upgradedDamage?.gt(startingDamage ?? 0)).toBe(true);
    });

    it("learns talents and equips gear through progression actions", () => {
        const store = createGameStore({
            party: createStarterParty("Ayla", "Cleric"),
            talentProgression: {
                talentRanksByHeroId: {},
                talentPointsByHeroId: {
                    hero_1: 3,
                },
            },
            equipmentProgression: createLegacyEquipmentProgression(["sunlit-censer"], {}),
        });

        const startingMagicDamage = store.getState().party[0]?.magicDamage;

        store.getState().unlockTalent("hero_1", "cleric-sunfire");
        let state = store.getState();

        expect(state.talentProgression.talentRanksByHeroId.hero_1).toEqual({ "cleric-sunfire": 1 });
        expect(state.talentProgression.talentPointsByHeroId.hero_1).toBe(2);
        expect(state.party[0]?.magicDamage.gt(startingMagicDamage ?? 0)).toBe(true);

        const rankOneMagicDamage = state.party[0]?.magicDamage;

        store.getState().unlockTalent("hero_1", "cleric-sunfire");
        store.getState().unlockTalent("hero_1", "cleric-sunfire");
        store.getState().unlockTalent("hero_1", "cleric-sunfire");
        state = store.getState();

        expect(state.talentProgression.talentRanksByHeroId.hero_1).toEqual({ "cleric-sunfire": 3 });
        expect(state.talentProgression.talentPointsByHeroId.hero_1).toBe(0);
        expect(state.party[0]?.magicDamage.gt(rankOneMagicDamage ?? 0)).toBe(true);

        store.getState().equipItem("hero_1", "sunlit-censer");
        state = store.getState();

        expect(state.equipmentProgression.equippedItemInstanceIdsByHeroId.hero_1).toHaveLength(1);

        const itemInstanceId = state.equipmentProgression.inventoryItems[0]?.instanceId;
        expect(itemInstanceId).toBeDefined();

        const ownerIdAfterEquip = getEquipmentOwnerId(itemInstanceId ?? "", state.equipmentProgression);
        expect(ownerIdAfterEquip).toBe("hero_1");

        const gearedMagicDamage = state.party[0]?.magicDamage;
        expect(gearedMagicDamage?.gt(startingMagicDamage ?? 0)).toBe(true);

        store.getState().unequipItem("hero_1", "weapon");
        state = store.getState();

        expect(state.equipmentProgression.equippedItemInstanceIdsByHeroId.hero_1).toEqual([]);

        const ownerIdAfterUnequip = getEquipmentOwnerId(itemInstanceId ?? "", state.equipmentProgression);
        expect(ownerIdAfterUnequip).toBeNull();
    });

    it("expands inventory capacity and sells stash items through progression actions", () => {
        const seededEquipment = createLegacyEquipmentProgression(["sunlit-censer"], {});
        const store = createGameStore({
            gold: new Decimal(50),
            highestFloorCleared: 3,
            party: createStarterParty("Ayla", "Cleric"),
            equipmentProgression: seededEquipment,
        });

        store.getState().buyInventoryCapacityUpgrade();

        let state = store.getState();
        expect(state.equipmentProgression.inventoryCapacity).toBe(18);
        expect(state.gold.toString()).toBe("10");

        const itemInstanceId = state.equipmentProgression.inventoryItems[0]?.instanceId;
        if (!itemInstanceId) {
            throw new Error("Expected seeded equipment instance.");
        }

        const sellValue = state.equipmentProgression.inventoryItems[0]?.sellValue ?? 0;
        store.getState().sellInventoryItem(itemInstanceId);
        state = store.getState();

        expect(state.equipmentProgression.inventoryItems).toEqual([]);
        expect(state.gold.toString()).toBe(String(10 + sellValue));
    });

    it("supports the remaining progression actions for fortification, inventory, retirement, and prestige", () => {
        const starterParty = createStarterParty("Ayla", "Cleric");
        const recruit = createRecruitHero("Warrior", starterParty);
        recruit.level = 10;

        const store = createGameStore({
            gold: new Decimal(500),
            heroSouls: new Decimal(40),
            highestFloorCleared: 8,
            party: [...starterParty, recruit],
            partyCapacity: 2,
            equipmentProgression: createLegacyEquipmentProgression(["sunlit-censer", "pilgrim-vestments"], {}),
            combatLog: [],
        });

        expect(store.getState().getFortificationUpgradeCost().toString()).toBe("35");
        expect(store.getState().getNextPartySlotUnlock()).toMatchObject({ capacity: 3, cost: 180, milestoneFloor: 8 });
        expect(store.getState().getRecruitCost().toString()).toBe("90");
        expect(store.getState().getInventoryCapacityUpgradeCost()).toBe(40);
        expect(store.getState().getPrestigeUpgradeCost("costReducer")).toBe(10);

        store.getState().buyFortificationUpgrade();

        let state = store.getState();
        expect(state.metaUpgrades.fortification).toBe(1);
        expect(state.gold.toString()).toBe("465");

        store.getState().equipItem("hero_1", "sunlit-censer");

        state = store.getState();
        const equippedWeaponId = state.equipmentProgression.equippedItemInstanceIdsByHeroId.hero_1?.[0];
        expect(equippedWeaponId).toBeDefined();
        expect(getEquipmentOwnerId(equippedWeaponId ?? "", state.equipmentProgression)).toBe("hero_1");

        store.getState().unequipItem("hero_1", "weapon");

        state = store.getState();
        expect(state.equipmentProgression.equippedItemInstanceIdsByHeroId.hero_1 ?? []).toEqual([]);

        const vestmentsId = state.equipmentProgression.inventoryItems.find(
            (item) => item.definitionId === "pilgrim-vestments",
        )?.instanceId;
        if (!vestmentsId) {
            throw new Error("Expected Pilgrim Vestments to exist in the inventory.");
        }

        store.getState().sellInventoryItem(vestmentsId);

        state = store.getState();
        expect(state.equipmentProgression.inventoryItems.some((item) => item.instanceId === vestmentsId)).toBe(false);
        expect(state.gold.toString()).toBe("483");

        store.getState().buyInventoryCapacityUpgrade();
        store.getState().buyPrestigeUpgrade("costReducer");
        store.getState().retireHero(recruit.id);

        state = store.getState();
        expect(state.equipmentProgression.inventoryCapacityLevel).toBe(1);
        expect(state.equipmentProgression.inventoryCapacity).toBe(18);
        expect(state.prestigeUpgrades.costReducer).toBe(1);
        expect(state.party).toHaveLength(1);
        expect(state.heroSouls.toString()).toBe("50");
        expect(state.combatLog[0]).toMatch(/retired.*20 hero souls/i);
    });

    it("awards dropped loot through the victory loop", () => {
        const store = createGameStore({
            party: createStarterParty("Ayla", "Cleric"),
            enemies: [],
            autoAdvance: false,
        });

        store.getState().stepSimulation();
        const state = store.getState();

        expect(state.highestFloorCleared).toBe(1);
        expect(state.equipmentProgression.inventoryItems.length).toBeGreaterThan(0);
    });

    it("stores presentational UI state separately from combat state", () => {
        const store = createGameStore();

        store.getState().setActiveSection("shop");

        expect(store.getState().activeSection).toBe("shop");
        expect(store.getState().floor).toBe(1);
    });

    it("preserves unchanged slice references on quiet ATB ticks and skips no-op updates", () => {
        const party = createStarterParty("Ayla", "Warrior");
        party[0].actionProgress = 0;
        const enemy = createEnemy(1, "enemy_1");
        enemy.actionProgress = 0;

        const store = createGameStore({
            party,
            enemies: [enemy],
            combatLog: ["Entered floor 1."],
            combatEvents: [],
            gold: new Decimal(0),
        });

        const before = store.getState();
        store.getState().stepSimulation();
        const afterQuietTick = store.getState();

        expect(afterQuietTick.party[0].actionProgress).toBeGreaterThan(0);
        expect(afterQuietTick.combatLog).toBe(before.combatLog);
        expect(afterQuietTick.combatEvents).toBe(before.combatEvents);
        expect(afterQuietTick.talentProgression).toBe(before.talentProgression);
        expect(afterQuietTick.equipmentProgression).toBe(before.equipmentProgression);
        expect(afterQuietTick.metaUpgrades).toBe(before.metaUpgrades);

        // Pausing, rejecting unaffordable upgrades, and redundant tab clicks should not notify subscribers
        store.getState().toggleAutoFight();

        let notifications = 0;
        const unsubscribe = store.subscribe(() => {
            notifications += 1;
        });

        store.getState().stepSimulation();
        store.getState().stepSimulation(0);
        store.getState().buyTrainingUpgrade();
        store.getState().setActiveSection("dungeon");

        expect(notifications).toBe(0);
        unsubscribe();
    });

    it("treats stepSimulation as a no-op before a party is created", () => {
        const store = createGameStore({
            party: [],
            enemies: [],
            combatLog: [],
        });

        let notifications = 0;
        const unsubscribe = store.subscribe(() => {
            notifications += 1;
        });

        store.getState().stepSimulation();

        expect(notifications).toBe(0);
        expect(store.getState().enemies).toEqual([]);
        expect(store.getState().combatLog).toEqual([]);
        unsubscribe();
    });
});
