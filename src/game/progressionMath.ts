import Decimal from "decimal.js";

import { ENEMY_REWARD_CONFIG, HERO_XP_CONFIG, PRESTIGE_CONFIG } from "./config/balanceConfig";

export const BASE_HERO_EXP_REQUIREMENT = HERO_XP_CONFIG.BASE_REQUIREMENT;
export const HERO_EXP_GROWTH_RATE = HERO_XP_CONFIG.GROWTH_RATE;
export const INSIGHT_XP_BONUS_PER_LEVEL = PRESTIGE_CONFIG.INSIGHT_XP_BONUS_PER_LEVEL;

export const getInsightXpMultiplier = (insightLevel: number) => 1 + (insightLevel * INSIGHT_XP_BONUS_PER_LEVEL);

export const calculateEnemyDefeatRewards = (
    floor: number,
    targetVitality: number,
    insightLevel: number,
): { experienceReward: Decimal; goldReward: Decimal } => {
    const baseExp = new Decimal(floor).times(ENEMY_REWARD_CONFIG.BASE_EXP_PER_FLOOR).plus(targetVitality);
    const xpBonus = getInsightXpMultiplier(insightLevel);

    return {
        experienceReward: baseExp.times(xpBonus).floor(),
        goldReward: new Decimal(floor).times(ENEMY_REWARD_CONFIG.GOLD_PER_FLOOR).plus(ENEMY_REWARD_CONFIG.GOLD_BASE),
    };
};