import Decimal from "decimal.js";
import { describe, expect, it } from "vitest";

import { createEnemy, createStarterParty } from "@/game/entity";

import { createGameStore } from "./gameStore";
import {
    createMemoizedSelector,
    selectEntityRosterState,
    selectHeroBuildState,
    selectPartyHeroes,
    selectPartyViewState,
    shallowEqual,
} from "./selectors";

describe("store selectors memoization and reference stability", () => {
    it("checks shallow object equality accurately", () => {
        const ref = { nested: true };
        expect(shallowEqual({ a: 1, ref }, { a: 1, ref })).toBe(true);
        expect(shallowEqual({ a: 1, ref }, { a: 2, ref })).toBe(false);
        expect(shallowEqual({ a: 1 }, { a: 1, b: 2 })).toBe(false);
    });

    it("memoizes derived results via createMemoizedSelector until dependencies change", () => {
        let executions = 0;
        const selectSum = createMemoizedSelector(
            (state: { a: number; b: number; unrelated: number }) => [state.a, state.b],
            (a, b) => {
                executions += 1;
                return { sum: a + b };
            },
        );

        const first = selectSum({ a: 2, b: 3, unrelated: 1 });
        const second = selectSum({ a: 2, b: 3, unrelated: 999 });
        const third = selectSum({ a: 4, b: 3, unrelated: 999 });

        expect(first).toBe(second);
        expect(third).not.toBe(first);
        expect(third).toEqual({ sum: 7 });
        expect(executions).toBe(2);
    });

    it("keeps selectPartyHeroes reference-stable across non-party updates", () => {
        const store = createGameStore({
            party: createStarterParty("Ayla", "Warrior"),
            enemies: [createEnemy(1, "enemy_1")],
        });

        const initialHeroes = selectPartyHeroes(store.getState());
        expect(initialHeroes).toHaveLength(1);

        store.getState().setActiveSection("party");
        expect(selectPartyHeroes(store.getState())).toBe(initialHeroes);

        store.getState().appendCombatLog("Scouted ahead");
        expect(selectPartyHeroes(store.getState())).toBe(initialHeroes);
    });

    it("keeps selectPartyViewState, selectEntityRosterState, and selectHeroBuildState stable during quiet ATB ticks", () => {
        const party = createStarterParty("Ayla", "Warrior");
        party[0].actionProgress = 0;
        const enemy = createEnemy(1, "enemy_1");
        enemy.actionProgress = 0;

        const store = createGameStore({
            party,
            enemies: [enemy],
            combatEvents: [],
            combatLog: [],
        });

        const initialPartyView = selectPartyViewState(store.getState());
        const initialRoster = selectEntityRosterState(store.getState());
        const initialBuildState = selectHeroBuildState(store.getState());

        store.getState().stepSimulation();

        expect(selectPartyViewState(store.getState())).toBe(initialPartyView);
        expect(selectEntityRosterState(store.getState())).toBe(initialRoster);
        expect(selectHeroBuildState(store.getState())).toBe(initialBuildState);

        // Unrelated UI toggle keeps all three selectors reference-stable
        store.getState().setActiveSection("party");
        expect(selectPartyViewState(store.getState())).toBe(initialPartyView);
        expect(selectEntityRosterState(store.getState())).toBe(initialRoster);
        expect(selectHeroBuildState(store.getState())).toBe(initialBuildState);

        // Changing gold invalidates selectPartyViewState, while selectEntityRosterState and selectHeroBuildState stay stable
        store.setState({
            gold: new Decimal(125),
        });

        expect(selectPartyViewState(store.getState())).not.toBe(initialPartyView);
        expect(selectEntityRosterState(store.getState())).toBe(initialRoster);
        expect(selectHeroBuildState(store.getState())).toBe(initialBuildState);
    });
});
