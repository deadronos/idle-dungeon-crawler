import { PRESTIGE_CONFIG } from "./config/balanceConfig";
import type { PrestigeUpgrades } from "./store/types";

export const PRESTIGE_BASE_COSTS: Record<keyof PrestigeUpgrades, number> = {
    ...PRESTIGE_CONFIG.BASE_COSTS,
};

export const PRESTIGE_UPGRADE_NAMES: Record<keyof PrestigeUpgrades, string> = {
    ...PRESTIGE_CONFIG.UPGRADE_NAMES,
};

export const getPrestigeUpgradeCost = (upgradeId: keyof PrestigeUpgrades, currentLevel: number) =>
    Math.floor(PRESTIGE_BASE_COSTS[upgradeId] * Math.pow(PRESTIGE_CONFIG.COST_GROWTH_RATE, currentLevel));
