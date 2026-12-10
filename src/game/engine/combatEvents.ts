import { SIMULATION_TIMING_CONFIG } from "../config/balanceConfig";
import type { CombatEvent } from "../store/types";

export const SKILL_BANNER_TICKS = SIMULATION_TIMING_CONFIG.SKILL_BANNER_TICKS;
export const COMBAT_EVENT_TICKS = SIMULATION_TIMING_CONFIG.COMBAT_EVENT_TICKS;

let combatEventSequence = 0;

export const createCombatEvent = (event: Omit<CombatEvent, "id">): CombatEvent => {
    combatEventSequence += 1;

    return {
        ...event,
        id: `combat-event-${combatEventSequence}`,
    };
};

export const decrementCombatEvents = (events: CombatEvent[]) => {
    if (events.length === 0) {
        return events;
    }

    return events
        .map((event) => ({ ...event, ttlTicks: event.ttlTicks - 1 }))
        .filter((event) => event.ttlTicks > 0);
};
