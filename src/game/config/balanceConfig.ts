import {
    ARMOR_CONFIG,
    ATB_CONFIG,
    BASE_STATS,
    CRIT_CONFIG,
    DERIVED_STAT_MULTIPLIERS,
    ENCOUNTER_CONFIG,
    ENEMY_AI_CONFIG,
    ENEMY_SCALING_CONFIG,
    GAME_TICK_MS,
    GAME_TICK_RATE,
    HIT_CHANCE_CONFIG,
    PARRY_CONFIG,
    PENETRATION_CONFIG,
    RATING_ATTRIBUTE_MULTIPLIERS,
    RESISTANCE_CONFIG,
    SIMULATION_TIMING_CONFIG,
    STATUS_EFFECT_CONFIG,
    TENACITY_CONFIG,
} from "./combatBalance";
import {
    ENEMY_REWARD_CONFIG,
    EQUIPMENT_PROGRESSION_CONFIG,
    HERO_XP_CONFIG,
    META_UPGRADE_CONFIG,
    PARTY_PROGRESSION_CONFIG,
    PRESTIGE_CONFIG,
    TALENT_PROGRESSION_CONFIG,
} from "./progressionBalance";

/**
 * Canonical game balance configuration object.
 *
 * All combat and progression tuning knobs are owned under `src/game/config/`
 * and re-exported from here for discoverability and unified inspection.
 */
export const BALANCE_CONFIG = {
    combat: {
        timing: SIMULATION_TIMING_CONFIG,
        atb: ATB_CONFIG,
        hitChance: HIT_CHANCE_CONFIG,
        parry: PARRY_CONFIG,
        penetration: PENETRATION_CONFIG,
        armor: ARMOR_CONFIG,
        tenacity: TENACITY_CONFIG,
        crit: CRIT_CONFIG,
        resistance: RESISTANCE_CONFIG,
        baseStats: BASE_STATS,
        ratingAttributeMultipliers: RATING_ATTRIBUTE_MULTIPLIERS,
        derivedStatMultipliers: DERIVED_STAT_MULTIPLIERS,
        statusEffects: STATUS_EFFECT_CONFIG,
        enemyAi: ENEMY_AI_CONFIG,
        enemyScaling: ENEMY_SCALING_CONFIG,
        encounter: ENCOUNTER_CONFIG,
    },
    progression: {
        heroXp: HERO_XP_CONFIG,
        enemyRewards: ENEMY_REWARD_CONFIG,
        metaUpgrades: META_UPGRADE_CONFIG,
        prestige: PRESTIGE_CONFIG,
        party: PARTY_PROGRESSION_CONFIG,
        equipment: EQUIPMENT_PROGRESSION_CONFIG,
        talents: TALENT_PROGRESSION_CONFIG,
    },
} as const;

export {
    ARMOR_CONFIG,
    ATB_CONFIG,
    BASE_STATS,
    CRIT_CONFIG,
    DERIVED_STAT_MULTIPLIERS,
    ENCOUNTER_CONFIG,
    ENEMY_AI_CONFIG,
    ENEMY_REWARD_CONFIG,
    ENEMY_SCALING_CONFIG,
    EQUIPMENT_PROGRESSION_CONFIG,
    GAME_TICK_MS,
    GAME_TICK_RATE,
    HERO_XP_CONFIG,
    HIT_CHANCE_CONFIG,
    META_UPGRADE_CONFIG,
    PARRY_CONFIG,
    PARTY_PROGRESSION_CONFIG,
    PENETRATION_CONFIG,
    PRESTIGE_CONFIG,
    RATING_ATTRIBUTE_MULTIPLIERS,
    RESISTANCE_CONFIG,
    SIMULATION_TIMING_CONFIG,
    STATUS_EFFECT_CONFIG,
    TALENT_PROGRESSION_CONFIG,
    TENACITY_CONFIG,
};
