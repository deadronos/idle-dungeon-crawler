import Decimal from "decimal.js";

import { META_UPGRADE_CONFIG } from "./config/balanceConfig";

export const getUpgradeCost = (level: number, baseCost: number, growthRate: number, costReducerLevel: number = 0): Decimal => {
    // Each level of costReducer lowers the exponent base by COST_REDUCER_STEP, down to MIN_GROWTH_RATE
    const actualGrowthRate = Math.max(
        META_UPGRADE_CONFIG.MIN_GROWTH_RATE,
        growthRate - (costReducerLevel * META_UPGRADE_CONFIG.COST_REDUCER_STEP),
    );
    return new Decimal(baseCost).times(Decimal.pow(actualGrowthRate, level)).floor();
};

export const getTrainingUpgradeCost = (level: number, costReducerLevel: number = 0): Decimal => {
    return getUpgradeCost(
        level,
        META_UPGRADE_CONFIG.TRAINING.baseCost,
        META_UPGRADE_CONFIG.TRAINING.growthRate,
        costReducerLevel,
    );
};

export const getFortificationUpgradeCost = (level: number, costReducerLevel: number = 0): Decimal => {
    return getUpgradeCost(
        level,
        META_UPGRADE_CONFIG.FORTIFICATION.baseCost,
        META_UPGRADE_CONFIG.FORTIFICATION.growthRate,
        costReducerLevel,
    );
};