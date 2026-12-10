import { ATB_CONFIG, GAME_TICK_MS, GAME_TICK_RATE } from "../config/balanceConfig";

// Re-export timing and ATB constants from centralized config for backward compatibility
export { ATB_CONFIG as default, GAME_TICK_MS, GAME_TICK_RATE };

// DEPRECATED: Use ATB_CONFIG from src/game/config/balanceConfig instead
export const ATB_RATE = ATB_CONFIG.BASE_RATE;
export const HASTE_ATB_RATE = ATB_CONFIG.HASTE_RATE;
