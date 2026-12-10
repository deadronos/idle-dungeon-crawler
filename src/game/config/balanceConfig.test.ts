import { describe, expect, it } from "vitest";

import {
    ATB_CONFIG as FORMULA_ATB_CONFIG,
    BASE_STATS as FORMULA_BASE_STATS,
    CRIT_CONFIG as FORMULA_CRIT_CONFIG,
    DERIVED_STAT_MULTIPLIERS as FORMULA_DERIVED_STAT_MULTIPLIERS,
    HIT_CHANCE_CONFIG as FORMULA_HIT_CHANCE_CONFIG,
    PARRY_CONFIG as FORMULA_PARRY_CONFIG,
    PENETRATION_CONFIG as FORMULA_PENETRATION_CONFIG,
    RATING_ATTRIBUTE_MULTIPLIERS as FORMULA_RATING_ATTRIBUTE_MULTIPLIERS,
    RESISTANCE_CONFIG as FORMULA_RESISTANCE_CONFIG,
    TENACITY_CONFIG as FORMULA_TENACITY_CONFIG,
} from "../engine/combatFormulas";
import { POST_VICTORY_HP_RECOVERY_RATIO } from "../engine/encounter";
import {
    BURN_BASE_CHANCE,
    BURN_DURATION_TICKS,
    MAX_STATUS_APPLICATION_CHANCE,
    MIN_STATUS_APPLICATION_CHANCE,
} from "../engine/statusEffects";
import { INVENTORY_CAPACITY_UPGRADES } from "../equipmentProgression";
import { MAX_PARTY_SIZE, PARTY_SLOT_UNLOCKS } from "../partyProgression";
import { PRESTIGE_BASE_COSTS } from "../prestigeUpgrades";
import { BASE_HERO_EXP_REQUIREMENT, HERO_EXP_GROWTH_RATE, INSIGHT_XP_BONUS_PER_LEVEL } from "../progressionMath";
import { BALANCE_CONFIG } from "./balanceConfig";

describe("centralized balance configuration", () => {
    it("matches legacy combat formula re-exports without value drift", () => {
        expect(BALANCE_CONFIG.combat.atb).toBe(FORMULA_ATB_CONFIG);
        expect(BALANCE_CONFIG.combat.hitChance).toBe(FORMULA_HIT_CHANCE_CONFIG);
        expect(BALANCE_CONFIG.combat.parry).toBe(FORMULA_PARRY_CONFIG);
        expect(BALANCE_CONFIG.combat.penetration).toBe(FORMULA_PENETRATION_CONFIG);
        expect(BALANCE_CONFIG.combat.tenacity).toBe(FORMULA_TENACITY_CONFIG);
        expect(BALANCE_CONFIG.combat.crit).toBe(FORMULA_CRIT_CONFIG);
        expect(BALANCE_CONFIG.combat.resistance).toBe(FORMULA_RESISTANCE_CONFIG);
        expect(BALANCE_CONFIG.combat.baseStats).toBe(FORMULA_BASE_STATS);
        expect(BALANCE_CONFIG.combat.ratingAttributeMultipliers).toBe(FORMULA_RATING_ATTRIBUTE_MULTIPLIERS);
        expect(BALANCE_CONFIG.combat.derivedStatMultipliers).toBe(FORMULA_DERIVED_STAT_MULTIPLIERS);
    });

    it("matches status, encounter, and progression tuning exports", () => {
        expect(BALANCE_CONFIG.combat.statusEffects.MIN_APPLICATION_CHANCE).toBe(MIN_STATUS_APPLICATION_CHANCE);
        expect(BALANCE_CONFIG.combat.statusEffects.MAX_APPLICATION_CHANCE).toBe(MAX_STATUS_APPLICATION_CHANCE);
        expect(BALANCE_CONFIG.combat.statusEffects.BURN.BASE_CHANCE).toBe(BURN_BASE_CHANCE);
        expect(BALANCE_CONFIG.combat.statusEffects.BURN.DURATION_TICKS).toBe(BURN_DURATION_TICKS);
        expect(BALANCE_CONFIG.combat.encounter.POST_VICTORY_HP_RECOVERY_RATIO).toBe(POST_VICTORY_HP_RECOVERY_RATIO);

        expect(BALANCE_CONFIG.progression.heroXp.BASE_REQUIREMENT).toBe(BASE_HERO_EXP_REQUIREMENT);
        expect(BALANCE_CONFIG.progression.heroXp.GROWTH_RATE).toBe(HERO_EXP_GROWTH_RATE);
        expect(BALANCE_CONFIG.progression.prestige.INSIGHT_XP_BONUS_PER_LEVEL).toBe(INSIGHT_XP_BONUS_PER_LEVEL);
        expect(BALANCE_CONFIG.progression.prestige.BASE_COSTS).toEqual(PRESTIGE_BASE_COSTS);
        expect(BALANCE_CONFIG.progression.party.MAX_PARTY_SIZE).toBe(MAX_PARTY_SIZE);
        expect(BALANCE_CONFIG.progression.party.SLOT_UNLOCKS).toEqual(PARTY_SLOT_UNLOCKS);
        expect(BALANCE_CONFIG.progression.equipment.INVENTORY_CAPACITY_UPGRADES).toEqual(INVENTORY_CAPACITY_UPGRADES);
    });
});
