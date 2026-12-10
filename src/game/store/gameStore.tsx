import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useStore } from "zustand";
import { useShallow } from "zustand/react/shallow";
import { createStore } from "zustand/vanilla";

import { GAME_TICK_MS, createInitialGameState } from "../engine/simulation";
import { getImmediateSimulationOutcome, hasPendingSimulationVisuals } from "../engine/simulationDraft";
import { createHotSimulationSlice, selectHotSimulationState } from "./hotSimulationSlice";
import { GAME_STATE_AUTOSAVE_MS, getGameStateSnapshot, loadGameStateFromStorage, saveGameStateToStorage } from "./persistence";
import { createProgressionSlice, selectProgressionState } from "./progressionSlice";
import { createRegionSlice, selectRegionState } from "./regionSlice";
import { createSimulationLoopController } from "./simulationLoop";
import type { GameActions, GameState, GameStore } from "./types";
import { createUiSlice, selectUiState } from "./uiSlice";

const GameStoreContext = createContext<ReturnType<typeof createGameStore> | null>(null);

export const createGameStore = (initialState?: Partial<GameState>) => {
    const resolvedInitialState = createInitialGameState(initialState);

    return createStore<GameStore>()((set, get, api) => ({
        ...createHotSimulationSlice(selectHotSimulationState(resolvedInitialState))(set, get, api),
        ...createProgressionSlice(selectProgressionState(resolvedInitialState))(set, get, api),
        ...createRegionSlice(selectRegionState(resolvedInitialState))(set, get, api),
        ...createUiSlice(selectUiState(resolvedInitialState))(set, get, api),
        reset: (overrides) => {
            set(createInitialGameState(overrides));
        },
    }));
};

export const GameProvider: React.FC<{ children: ReactNode; initialState?: Partial<GameState> }> = ({ children, initialState }) => {
    const [store] = useState(() => {
        if (initialState) {
            return createGameStore(initialState);
        }

        if (typeof window === "undefined") {
            return createGameStore();
        }

        return createGameStore(loadGameStateFromStorage(window.localStorage) ?? undefined);
    });
    const previousInitialStateRef = useRef(initialState);

    useEffect(() => {
        if (previousInitialStateRef.current !== initialState) {
            store.getState().reset(initialState);
            previousInitialStateRef.current = initialState;
        }
    }, [initialState, store]);

    useEffect(() => {
        const canAdvance = () => {
            const state = store.getState();
            if (state.party.length === 0) {
                return false;
            }

            const immediateOutcome = getImmediateSimulationOutcome(state);
            return immediateOutcome !== "paused" || hasPendingSimulationVisuals(state);
        };

        const loop = createSimulationLoopController({
            tickMs: GAME_TICK_MS,
            canAdvance,
            onStep: (deltaMs) => {
                store.getState().stepSimulation(deltaMs);
            },
        });

        const intervalId = setInterval(() => {
            loop.advance();
        }, GAME_TICK_MS);

        const handleVisibilityChange = () => {
            if (typeof document === "undefined") {
                return;
            }

            if (document.visibilityState === "hidden" || document.visibilityState === "visible") {
                loop.advance();
            }
        };

        if (typeof document !== "undefined") {
            document.addEventListener("visibilitychange", handleVisibilityChange);
        }

        return () => {
            clearInterval(intervalId);
            if (typeof document !== "undefined") {
                document.removeEventListener("visibilitychange", handleVisibilityChange);
            }
        };
    }, [store]);

    useEffect(() => {
        if (initialState || typeof window === "undefined") {
            return;
        }

        const intervalId = setInterval(() => {
            saveGameStateToStorage(window.localStorage, getGameStateSnapshot(store.getState()));
        }, GAME_STATE_AUTOSAVE_MS);

        return () => clearInterval(intervalId);
    }, [initialState, store]);

    return <GameStoreContext.Provider value={store}>{children}</GameStoreContext.Provider>;
};

export const useGameStoreApi = () => {
    const store = useContext(GameStoreContext);
    if (!store) {
        throw new Error("useGame must be used within a GameProvider");
    }

    return store;
};

export const useGameStore = <T,>(selector: (state: GameStore) => T) => {
    const store = useGameStoreApi();
    return useStore(store, selector);
};

export const useGameStoreShallow = <T,>(selector: (state: GameStore) => T) => {
    return useGameStore(useShallow(selector));
};

export const useGame = () => {
    const state: GameState = {
        party: useGameStore((store) => store.party),
        enemies: useGameStore((store) => store.enemies),
        gold: useGameStore((store) => store.gold),
        floor: useGameStore((store) => store.floor),
        autoFight: useGameStore((store) => store.autoFight),
        autoAdvance: useGameStore((store) => store.autoAdvance),
        combatLog: useGameStore((store) => store.combatLog),
        combatEvents: useGameStore((store) => store.combatEvents),
        metaUpgrades: useGameStore((store) => store.metaUpgrades),
        partyCapacity: useGameStore((store) => store.partyCapacity),
        maxPartySize: useGameStore((store) => store.maxPartySize),
        highestFloorCleared: useGameStore((store) => store.highestFloorCleared),
        activeSection: useGameStore((store) => store.activeSection),
        currentRegionId: useGameStore((store) => store.currentRegionId),
        currentRegionFloor: useGameStore((store) => store.currentRegionFloor),
        regionProgress: useGameStore((store) => store.regionProgress),
        highestRegionFloorCleared: useGameStore((store) => store.highestRegionFloorCleared),
        heroSouls: useGameStore((store) => store.heroSouls),
        prestigeUpgrades: useGameStore((store) => store.prestigeUpgrades),
        talentProgression: useGameStore((store) => store.talentProgression),
        equipmentProgression: useGameStore((store) => store.equipmentProgression),
    };

    const actions: GameActions = {
        toggleAutoFight: useGameStore((store) => store.toggleAutoFight),
        toggleAutoAdvance: useGameStore((store) => store.toggleAutoAdvance),
        nextFloor: useGameStore((store) => store.nextFloor),
        previousFloor: useGameStore((store) => store.previousFloor),
        appendCombatLog: useGameStore((store) => store.appendCombatLog),
        addMessage: useGameStore((store) => store.addMessage),
        initializeParty: useGameStore((store) => store.initializeParty),
        setActiveSection: useGameStore((store) => store.setActiveSection),
        handlePartyWipe: useGameStore((store) => store.handlePartyWipe),
        stepSimulation: useGameStore((store) => store.stepSimulation),
        getTrainingUpgradeCost: useGameStore((store) => store.getTrainingUpgradeCost),
        buyTrainingUpgrade: useGameStore((store) => store.buyTrainingUpgrade),
        getFortificationUpgradeCost: useGameStore((store) => store.getFortificationUpgradeCost),
        buyFortificationUpgrade: useGameStore((store) => store.buyFortificationUpgrade),
        getNextPartySlotUnlock: useGameStore((store) => store.getNextPartySlotUnlock),
        unlockPartySlot: useGameStore((store) => store.unlockPartySlot),
        getRecruitCost: useGameStore((store) => store.getRecruitCost),
        recruitHero: useGameStore((store) => store.recruitHero),
        retireHero: useGameStore((store) => store.retireHero),
        unlockTalent: useGameStore((store) => store.unlockTalent),
        equipItem: useGameStore((store) => store.equipItem),
        unequipItem: useGameStore((store) => store.unequipItem),
        getInventoryCapacityUpgradeCost: useGameStore((store) => store.getInventoryCapacityUpgradeCost),
        buyInventoryCapacityUpgrade: useGameStore((store) => store.buyInventoryCapacityUpgrade),
        sellInventoryItem: useGameStore((store) => store.sellInventoryItem),
        getPrestigeUpgradeCost: useGameStore((store) => store.getPrestigeUpgradeCost),
        buyPrestigeUpgrade: useGameStore((store) => store.buyPrestigeUpgrade),
        advanceToNextFloor: useGameStore((store) => store.advanceToNextFloor),
        changeRegion: useGameStore((store) => store.changeRegion),
        completeCurrentRegion: useGameStore((store) => store.completeCurrentRegion),
        reset: useGameStore((store) => store.reset),
    };

    return { state, actions };
};
