import {
    PRESTIGE_BASE_COSTS,
    PRESTIGE_UPGRADE_NAMES,
    getPrestigeUpgradeCost,
} from "./prestigeUpgrades";
import { buildRecalculatedProgressionState } from "./progressionRules.shared";
import type { GameState, PrestigeUpgrades } from "./store/types";

export {
    PRESTIGE_BASE_COSTS,
    PRESTIGE_UPGRADE_NAMES,
    getPrestigeUpgradeCost,
};

export const getPrestigeUpgradePurchaseState = (
    state: GameState,
    upgradeId: keyof PrestigeUpgrades,
): Partial<GameState> | null => {
    const currentLevel = state.prestigeUpgrades[upgradeId];
    const cost = getPrestigeUpgradeCost(upgradeId, currentLevel);
    if (state.heroSouls.lt(cost)) {
        return null;
    }

    const prestigeUpgrades = {
        ...state.prestigeUpgrades,
        [upgradeId]: currentLevel + 1,
    };

    return {
        heroSouls: state.heroSouls.minus(cost),
        prestigeUpgrades,
        ...buildRecalculatedProgressionState({
            state,
            party: state.party,
            prestigeUpgrades,
            combatLogMessages: [`Altar of Souls: Purchased ${PRESTIGE_UPGRADE_NAMES[upgradeId]} Lv ${currentLevel + 1}.`],
        }),
    };
};
