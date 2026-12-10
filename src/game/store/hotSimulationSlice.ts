import { prependCombatMessages } from "../combatLog";
import {
    GAME_TICK_MS,
    getFloorTransitionState,
    getInitializedPartyState,
    getPartyWipeState,
    stepSimulationState,
} from "../engine/simulation";
import { getImmediateSimulationOutcome, hasPendingSimulationVisuals } from "../engine/simulationDraft";
import type { GameState, GameStateCreator, GameStore, HotSimulationActions, HotSimulationSlice } from "./types";

const toGameState = (state: GameStore): GameState => ({
    party: state.party,
    enemies: state.enemies,
    gold: state.gold,
    floor: state.floor,
    autoFight: state.autoFight,
    autoAdvance: state.autoAdvance,
    combatLog: state.combatLog,
    combatEvents: state.combatEvents,
    metaUpgrades: state.metaUpgrades,
    partyCapacity: state.partyCapacity,
    maxPartySize: state.maxPartySize,
    highestFloorCleared: state.highestFloorCleared,
    heroSouls: state.heroSouls,
    prestigeUpgrades: state.prestigeUpgrades,
    talentProgression: state.talentProgression,
    equipmentProgression: state.equipmentProgression,
    currentRegionId: state.currentRegionId,
    currentRegionFloor: state.currentRegionFloor,
    regionProgress: state.regionProgress,
    highestRegionFloorCleared: state.highestRegionFloorCleared,
    activeSection: state.activeSection,
});

export const selectHotSimulationState = (state: GameState): HotSimulationSlice => ({
    party: state.party,
    enemies: state.enemies,
    gold: state.gold,
    floor: state.floor,
    autoFight: state.autoFight,
    autoAdvance: state.autoAdvance,
    combatLog: state.combatLog,
    combatEvents: state.combatEvents,
});

export const createHotSimulationSlice = (
    initialState: HotSimulationSlice,
): GameStateCreator<HotSimulationSlice & HotSimulationActions> => {
    return (set, get) => ({
        ...initialState,
        toggleAutoFight: () => {
            set((state) => ({ autoFight: !state.autoFight }));
        },
        toggleAutoAdvance: () => {
            set((state) => ({ autoAdvance: !state.autoAdvance }));
        },
        nextFloor: () => {
            set((state) => getFloorTransitionState(state, state.floor + 1));
        },
        previousFloor: () => {
            const { floor } = get();
            if (floor <= 1) {
                return;
            }

            set((state) => getFloorTransitionState(state, state.floor - 1));
        },
        appendCombatLog: (message: string) => {
            set((state) => ({ combatLog: prependCombatMessages(state.combatLog, message) }));
        },
        addMessage: (message: string) => {
            get().appendCombatLog(message);
        },
        initializeParty: (party) => {
            set((state) => getInitializedPartyState(state, party));
        },
        handlePartyWipe: () => {
            set((state) => getPartyWipeState(state));
        },
        stepSimulation: (deltaMs = GAME_TICK_MS) => {
            if (!Number.isFinite(deltaMs) || deltaMs <= 0) {
                return;
            }

            const storeState = get();
            if (storeState.party.length === 0) {
                return;
            }

            const silent = deltaMs > GAME_TICK_MS * 10;
            const immediateOutcome = getImmediateSimulationOutcome(storeState);
            if (immediateOutcome === "paused" && (silent || !hasPendingSimulationVisuals(storeState))) {
                return;
            }

            const state = toGameState(storeState);
            const nextState = stepSimulationState(state, deltaMs, undefined, silent);
            if (nextState === state) {
                return;
            }

            set(nextState);
        },
    });
};
