/**
 * Progression, economy, party, talent, and equipment tuning configuration.
 *
 * Single source of truth for non-combat balance curves, milestone gates,
 * upgrade cost growth, and loot drop rules.
 */

export const HERO_XP_CONFIG = {
    BASE_REQUIREMENT: 100,
    GROWTH_RATE: 1.26,
} as const;

export const ENEMY_REWARD_CONFIG = {
    BASE_EXP_PER_FLOOR: 10,
    GOLD_PER_FLOOR: 2,
    GOLD_BASE: 5,
} as const;

export const META_UPGRADE_CONFIG = {
    BASE_LEVELS: {
        training: 0,
        fortification: 0,
    },
    TRAINING: {
        baseCost: 25,
        growthRate: 1.6,
        bonusPerLevel: 0.1,
    },
    FORTIFICATION: {
        baseCost: 35,
        growthRate: 1.75,
        bonusPerLevel: 0.1,
    },
    COST_REDUCER_STEP: 0.01,
    MIN_GROWTH_RATE: 1.05,
} as const;

export const PRESTIGE_CONFIG = {
    COST_GROWTH_RATE: 1.5,
    BASE_COSTS: {
        costReducer: 10,
        hpMultiplier: 15,
        gameSpeed: 25,
        xpMultiplier: 10,
    },
    UPGRADE_NAMES: {
        costReducer: "Greed (Gold Cost Reducer)",
        hpMultiplier: "Vitality (HP Multiplier)",
        gameSpeed: "Haste (Game Speed Booster)",
        xpMultiplier: "Insight (XP Multiplier)",
    },
    INSIGHT_XP_BONUS_PER_LEVEL: 0.6,
    RETIREMENT_LEVEL_STEP: 5,
    RETIREMENT_SOULS_PER_STEP: 10,
} as const;

export const PARTY_PROGRESSION_CONFIG = {
    MAX_PARTY_SIZE: 5,
    SLOT_UNLOCKS: [
        { capacity: 2, milestoneFloor: 3, cost: 60 },
        { capacity: 3, milestoneFloor: 8, cost: 180 },
        { capacity: 4, milestoneFloor: 18, cost: 500 },
        { capacity: 5, milestoneFloor: 28, cost: 1200 },
    ],
    RECRUIT_COSTS_BY_PARTY_SIZE: {
        1: 30,
        2: 90,
        3: 220,
        4: 550,
    } as Record<number, number>,
} as const;

const STARTING_INVENTORY_CAPACITY = 12;
const INVENTORY_CAPACITY_INCREMENT = 6;

export const EQUIPMENT_PROGRESSION_CONFIG = {
    STARTING_INVENTORY_CAPACITY,
    INVENTORY_CAPACITY_INCREMENT,
    MAX_EQUIPMENT_TIER: 5,
    INVENTORY_CAPACITY_UPGRADES: [
        { level: 1, milestoneFloor: 3, cost: 40, capacity: STARTING_INVENTORY_CAPACITY + INVENTORY_CAPACITY_INCREMENT },
        { level: 2, milestoneFloor: 8, cost: 120, capacity: STARTING_INVENTORY_CAPACITY + (INVENTORY_CAPACITY_INCREMENT * 2) },
        { level: 3, milestoneFloor: 18, cost: 350, capacity: STARTING_INVENTORY_CAPACITY + (INVENTORY_CAPACITY_INCREMENT * 3) },
        { level: 4, milestoneFloor: 28, cost: 900, capacity: STARTING_INVENTORY_CAPACITY + (INVENTORY_CAPACITY_INCREMENT * 4) },
    ],
    TIER_UNLOCKS: [
        { tier: 1, milestoneFloor: 1, minRank: 1, maxRank: 1 },
        { tier: 2, milestoneFloor: 3, minRank: 1, maxRank: 2 },
        { tier: 3, milestoneFloor: 8, minRank: 2, maxRank: 3 },
        { tier: 4, milestoneFloor: 16, minRank: 3, maxRank: 4 },
        { tier: 5, milestoneFloor: 26, minRank: 4, maxRank: 5 },
    ],
    FAVORABLE_DROP_WEIGHT: 0.7,
    BOSS_DROP_COUNT: 2,
    STANDARD_DROP_COUNT: 1,
} as const;

export const TALENT_PROGRESSION_CONFIG = {
    DEFAULT_MAX_RANK: 3,
} as const;
