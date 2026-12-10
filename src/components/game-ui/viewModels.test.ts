import Decimal from "decimal.js";
import { describe, expect, it } from "vitest";

import { getSanctumUpgradesViewModel } from "./viewModels";

describe("game UI viewModels", () => {
    it("computes sanctum upgrade costs, slot unlocks, and recruit eligibility", () => {
        const vm = getSanctumUpgradesViewModel({
            gold: new Decimal(100),
            partyLength: 1,
            partyCapacity: 1,
            highestFloorCleared: 3,
            trainingLevel: 0,
            fortificationLevel: 0,
            costReducerLevel: 0,
        });

        expect(vm.trainingCost.toNumber()).toBe(25);
        expect(vm.fortificationCost.toNumber()).toBe(35);
        expect(vm.nextSlotUnlock).toEqual({ capacity: 2, milestoneFloor: 3, cost: 60 });
        expect(vm.canBuyTraining).toBe(true);
        expect(vm.canBuyFortification).toBe(true);
        expect(vm.canBuySlot).toBe(true);
        expect(vm.hasOpenSlot).toBe(false);
        expect(vm.openSlotCount).toBe(0);
        expect(vm.canRecruit).toBe(false);
    });

    it("reflects cost reducer prestige scaling in sanctum upgrade costs", () => {
        const baseVm = getSanctumUpgradesViewModel({
            gold: new Decimal(100_000),
            partyLength: 1,
            partyCapacity: 2,
            highestFloorCleared: 3,
            trainingLevel: 17,
            fortificationLevel: 0,
            costReducerLevel: 0,
        });
        const reducedVm = getSanctumUpgradesViewModel({
            gold: new Decimal(100_000),
            partyLength: 1,
            partyCapacity: 2,
            highestFloorCleared: 3,
            trainingLevel: 17,
            fortificationLevel: 0,
            costReducerLevel: 1,
        });

        expect(reducedVm.trainingCost.lt(baseVm.trainingCost)).toBe(true);
        expect(reducedVm.hasOpenSlot).toBe(true);
        expect(reducedVm.openSlotCount).toBe(1);
        expect(reducedVm.canRecruit).toBe(true);
    });
});
