import type { Attributes, CombatRatings, EnemyArchetype, EnemyElement } from "../entity.types";

/**
 * Combat balance and simulation timing configuration.
 *
 * Single source of truth for combat formulas, ATB pacing, status effects,
 * enemy scaling, and encounter cadence.
 */

export const GAME_TICK_RATE = 20;
export const GAME_TICK_MS = 1000 / GAME_TICK_RATE;

export const SIMULATION_TIMING_CONFIG = {
    GAME_TICK_RATE,
    GAME_TICK_MS,
    SKILL_BANNER_TICKS: GAME_TICK_RATE,
    COMBAT_EVENT_TICKS: Math.round(GAME_TICK_RATE * 1.4),
} as const;

export const ATB_CONFIG = {
    BASE_RATE: 2,
    HASTE_RATE: 0.08,
    SLOW_MIN_MULTIPLIER: 0.1,
    GAME_SPEED_BONUS_PER_LEVEL: 0.1,
} as const;

export const HIT_CHANCE_CONFIG = {
    PHYSICAL: {
        MIN: 0.72,
        MAX: 0.97,
        BASE: 0.82,
        ACCURACY_DIFFERENCE_MULTIPLIER: 0.002,
    },
    SPELL: {
        MIN: 0.74,
        MAX: 0.96,
        BASE: 0.82,
        ACCURACY_DIFFERENCE_MULTIPLIER: 0.0016,
        INT_WIS_DIFFERENCE_MULTIPLIER: 0.0008,
    },
} as const;

export const PARRY_CONFIG = {
    MAX_CHANCE: 0.25,
    BASE_CHANCE: 0.04,
    RATING_MULTIPLIER: 0.0025,
    ACCURACY_PENALTY_MULTIPLIER: 0.3,
} as const;

export const PENETRATION_CONFIG = {
    MAX_REDUCTION: 0.6,
    SOFTCAP: 60,
} as const;

export const ARMOR_CONFIG = {
    MITIGATION_SCALE: 2,
} as const;

export const TENACITY_CONFIG = {
    MAX_REDUCTION: 0.6,
    SOFTCAP: 80,
} as const;

export const CRIT_CONFIG = {
    BASE_CHANCE: 0.05,
    CHANCE_PER_RATING: 0.0055,
    MAX_CHANCE: 1.0,
    BASE_DAMAGE_MULTIPLIER: 1.5,
    MAX_BONUS_MULTIPLIER: 0.2,
    BONUS_PER_RATING: 0.01,
} as const;

export const RESISTANCE_CONFIG = {
    BASE: 0.02,
    PER_RESOLVE: 0.008,
    MAX: 0.75,
} as const;

export const BASE_STATS = {
    HP: 50,
    PHYSICAL_DAMAGE: 10,
    MAGIC_DAMAGE: 5,
    ACCURACY_RATING: 50,
    EVASION_RATING: 35,
} as const;

export const RATING_ATTRIBUTE_MULTIPLIERS: Record<string, Record<string, number>> = {
    power: {
        str: 0.25,
        vit: 0.15,
    },
    spellPower: {
        int: 1.25,
        wis: 0.55,
    },
    precision: {
        dex: 0.6,
        int: 0.35,
        wis: 0.15,
    },
    haste: {
        dex: 0.45,
        vit: 0.15,
        wis: 0.1,
    },
    guard: {
        vit: 0.8,
        str: 0.55,
        dex: 0.1,
    },
    resolve: {
        wis: 0.85,
        vit: 0.3,
        int: 0.35,
    },
    potency: {
        int: 0.45,
        wis: 0.35,
        dex: 0.15,
    },
    crit: {
        dex: 0.35,
        wis: 0.15,
        int: 0.1,
    },
};

export const DERIVED_STAT_MULTIPLIERS = {
    HP_PER_VIT: 10,
    ARMOR_PER_STR: 0.45,
    ARMOR_PER_VIT: 0.25,
    ARMOR_PER_GUARD: 0.4,
    PHYS_DMG_PER_POWER: 0.8,
    PHYS_DMG_PER_CRIT: 0.15,
    MAGIC_DMG_PER_SPELL_POWER: 0.75,
    MAGIC_DMG_PER_POTENCY: 0.15,
    RESOURCE_PER_INT: 5,
    ACCURACY_PER_PRECISION: 1.2,
    ACCURACY_PER_CRIT: 0.1,
    EVASION_PER_HASTE: 0.8,
    EVASION_PER_RESOLVE: 0.25,
    PARRY_PER_GUARD: 0.8,
    PARRY_PER_PRECISION: 0.2,
    ARMOR_PEN_PER_POWER: 0.5,
    ARMOR_PEN_PER_GUARD: 0.12,
    ELEMENTAL_PEN_PER_SPELL_POWER: 0.22,
    ELEMENTAL_PEN_PER_POTENCY: 0.4,
    ELEMENTAL_PEN_PER_PRECISION: 0.08,
    TENACITY_PER_RESOLVE: 0.65,
    TENACITY_PER_GUARD: 0.2,
} as const;

export const STATUS_EFFECT_CONFIG = {
    MIN_APPLICATION_CHANCE: 0.15,
    MAX_APPLICATION_CHANCE: 0.75,
    APPLICATION_SCALE: 0.003,
    BURN: {
        BASE_CHANCE: 0.45,
        DURATION_TICKS: GAME_TICK_RATE * 4,
        TICK_DAMAGE_MULTIPLIER: 0.15,
        MAX_STACKS: 2,
    },
    SLOW: {
        BASE_CHANCE: 0.35,
        DURATION_TICKS: GAME_TICK_RATE * 3,
        ATB_REDUCTION: 0.2,
    },
    WEAKEN: {
        BASE_CHANCE: 0.35,
        DURATION_TICKS: GAME_TICK_RATE * 4,
        DAMAGE_REDUCTION: 0.15,
    },
    REGEN: {
        DURATION_TICKS: GAME_TICK_RATE * 4,
        TICK_HEAL_MULTIPLIER: 0.15,
    },
    HEX: {
        BASE_CHANCE: 0.35,
        DURATION_TICKS: GAME_TICK_RATE * 3,
        HEALING_REDUCTION: 0.3,
    },
    BLIND: {
        BASE_CHANCE: 0.35,
        DURATION_TICKS: GAME_TICK_RATE * 3,
        ACCURACY_REDUCTION: 15,
    },
} as const;

export const ENEMY_AI_CONFIG = {
    BRUISER_DAMAGE_MULTIPLIER: 1.35,
    SKIRMISHER_CRIT_BONUS: 0.1,
    CASTER_DAMAGE_MULTIPLIER: 1.15,
    SUPPORT_HEAL_THRESHOLD: 0.6,
    SUPPORT_HEAL_MULTIPLIER: 1.5,
    SUPPORT_GUARD_REDUCTION: 0.35,
    SUPPORT_HEX_DAMAGE_MULTIPLIER: 0.8,
    BOSS_PHASE_SWITCH_THRESHOLD: 0.6,
    BOSS_MELEE_DAMAGE_MULTIPLIER: 1.4,
    BOSS_SPELL_DAMAGE_MULTIPLIER: 1.25,
} as const;

export const ENEMY_SCALING_CONFIG = {
    MONSTER_BASE_ATTRIBUTES: { vit: 5, str: 5, dex: 5, int: 5, wis: 5 } satisfies Attributes,
    LEVEL_ATTRIBUTES: {
        vitBase: 5,
        vitPerLevel: 2,
        strBase: 5,
        strPerLevel: 1.5,
        dexBase: 5,
        dexPerLevel: 1.5,
        intBase: 2,
        intPerLevel: 1,
        wisBase: 2,
        wisPerLevel: 1,
    },
    BOSS_ATTRIBUTE_MULTIPLIERS: {
        vit: 2,
        str: 1.3,
        dex: 1.1,
        int: 1.15,
        wis: 1.15,
    },
    ARCHETYPE_ATTRIBUTE_MULTIPLIERS: {
        Bruiser: { vit: 1.45, str: 1.25, dex: 0.75, int: 0.7, wis: 0.85 },
        Skirmisher: { vit: 0.85, str: 0.9, dex: 1.45, int: 0.8, wis: 1.05 },
        Caster: { vit: 0.9, str: 0.65, dex: 0.95, int: 1.45, wis: 1.25 },
        Support: { vit: 1, str: 0.65, dex: 0.95, int: 1.25, wis: 1.45 },
        Boss: { vit: 1.25, str: 1.15, dex: 1.2, int: 1.2, wis: 1.2 },
    } satisfies Record<EnemyArchetype, Attributes>,
    ARCHETYPE_RATING_BIASES: {
        Bruiser: { power: 3, guard: 5 },
        Skirmisher: { precision: 5, haste: 5, crit: 4 },
        Caster: { spellPower: 5, resolve: 2, potency: 4 },
        Support: { spellPower: 3, resolve: 5, potency: 3 },
        Boss: { power: 4, spellPower: 4, precision: 3, haste: 3, guard: 4, resolve: 4, potency: 4, crit: 3 },
    } satisfies Record<EnemyArchetype, Partial<CombatRatings>>,
    ELEMENTS: ["fire", "water", "earth", "air", "light", "shadow"] as EnemyElement[],
    ARCHETYPE_UNLOCK_FLOORS: {
        CASTER_MIN_FLOOR: 5,
        SUPPORT_MIN_FLOOR: 11,
    },
} as const;

export const ENCOUNTER_CONFIG = {
    BOSS_FLOOR_INTERVAL: 10,
    FLOORS_PER_ENEMY_SLOT: 5,
    POST_VICTORY_HP_RECOVERY_RATIO: 0.25,
} as const;
