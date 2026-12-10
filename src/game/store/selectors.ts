import type { Entity } from "../entity";
import type { HeroBuildState } from "../heroBuilds";
import type { GameStore } from "./types";

const partyHeroesCache = new WeakMap<Entity[], Entity[]>();

export const shallowEqual = <T extends Record<string, unknown>>(left: T, right: T): boolean => {
    if (Object.is(left, right)) {
        return true;
    }

    const leftKeys = Object.keys(left);
    const rightKeys = Object.keys(right);
    if (leftKeys.length !== rightKeys.length) {
        return false;
    }

    for (const key of leftKeys) {
        if (!Object.prototype.hasOwnProperty.call(right, key) || !Object.is(left[key], right[key])) {
            return false;
        }
    }

    return true;
};

export const createMemoizedSelector = <TState, TDeps extends unknown[], TResult>(
    getDeps: (state: TState) => [...TDeps],
    combine: (...deps: TDeps) => TResult,
): ((state: TState) => TResult) => {
    let hasValue = false;
    let lastDeps: TDeps | undefined;
    let lastResult: TResult;

    return (state: TState) => {
        const nextDeps = getDeps(state);
        if (
            hasValue &&
            lastDeps !== undefined &&
            lastDeps.length === nextDeps.length &&
            lastDeps.every((dep, index) => Object.is(dep, nextDeps[index]))
        ) {
            return lastResult;
        }

        lastDeps = nextDeps;
        lastResult = combine(...nextDeps);
        hasValue = true;
        return lastResult;
    };
};

export const selectPartyHeroes = (state: GameStore): Entity[] => {
    const cached = partyHeroesCache.get(state.party);
    if (cached) {
        return cached;
    }

    const heroes = state.party.filter((entity) => !entity.isEnemy);
    partyHeroesCache.set(state.party, heroes);
    return heroes;
};

export const selectHeroBuildState = createMemoizedSelector(
    (state: GameStore) => [state.talentProgression, state.equipmentProgression],
    (talentProgression, equipmentProgression): HeroBuildState => ({
        talentProgression,
        equipmentProgression,
    }),
);

export const selectPartyViewState = createMemoizedSelector(
    (state: GameStore) => [
        state.talentProgression,
        state.equipmentProgression,
        state.unlockTalent,
        state.equipItem,
        state.unequipItem,
        state.sellInventoryItem,
        state.buyInventoryCapacityUpgrade,
        state.highestFloorCleared,
        state.gold,
    ],
    (
        talentProgression,
        equipmentProgression,
        unlockTalent,
        equipItem,
        unequipItem,
        sellInventoryItem,
        buyInventoryCapacityUpgrade,
        highestFloorCleared,
        gold,
    ) => ({
        talentProgression,
        equipmentProgression,
        unlockTalent,
        equipItem,
        unequipItem,
        sellInventoryItem,
        buyInventoryCapacityUpgrade,
        highestFloorCleared,
        gold,
    }),
);

export const selectEntityRosterState = createMemoizedSelector(
    (state: GameStore) => [
        state.combatEvents,
        state.talentProgression,
        state.equipmentProgression,
        state.retireHero,
    ],
    (combatEvents, talentProgression, equipmentProgression, retireHero) => ({
        combatEvents,
        talentProgression,
        equipmentProgression,
        retireHero,
    }),
);
