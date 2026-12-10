import { prependCombatMessages } from "../combatLog";
import {
    type Entity,
    type StatusEffectKey,
} from "../entity";
import type { CombatEvent, GameState } from "../store/types";
import { secureRandom, type SecureRandomSource, SECURE_RANDOM_BRAND } from "../../utils/random";

import {
    COMBAT_EVENT_TICKS,
    createCombatEvent,
    decrementCombatEvents,
} from "./combatEvents";
import {
    getPartyWipeState,
} from "./encounter";
import { GAME_TICK_MS } from "./constants";
import {
    processStatusEffects,
} from "./statusEffects";
import {
    createSimulationBuildState,
    createSimulationDraft,
    getImmediateSimulationOutcome,
    hasPendingSimulationVisuals,
} from "./simulationDraft";
import { applyEnemyDefeatRewards, getPostVictorySimulationState } from "./simulationProgression";
import { applyActiveSkill, resolveCombatTurn, updateSkillBanner } from "./turnResolution";

export { ATB_RATE, GAME_TICK_MS, GAME_TICK_RATE, HASTE_ATB_RATE } from "./constants";
export { COMBAT_EVENT_TICKS } from "./combatEvents";
export { prependCombatMessages } from "../combatLog";
export {
    getActionProgressPerTick,
    getEffectiveCritMultiplier,
    getParryChance,
    getPenetrationReduction,
    getPhysicalHitChance,
    getSpellHitChance,
    applyElementalMitigation,
    applyPhysicalMitigation,
} from "./combatMath";
export {
    cloneEntity,
    createEncounter,
    createInitialGameState,
    getEncounterSize,
    getFloorReplayState,
    getFloorTransitionState,
    getInitializedPartyState,
    getPartyWipeState,
    getPostVictoryFloorReplayState,
    getPostVictoryFloorTransitionState,
    isBossFloor,
    POST_VICTORY_HP_RECOVERY_RATIO,
    recalculateParty,
} from "./encounter";
export {
    getStatusApplicationChance,
    BURN_DURATION_TICKS,
    HEX_DURATION_TICKS,
    REGEN_DURATION_TICKS,
} from "./statusEffects";

export type SimulationOutcome = "running" | "paused" | "victory" | "party-wipe";

export interface SimulationResult {
    state: GameState;
    outcome: SimulationOutcome;
}

export type SimulationRandomSource = SecureRandomSource;

const defaultRandomSource: SimulationRandomSource = {
    [SECURE_RANDOM_BRAND]: true,
    next: () => secureRandom(),
};

export const createSequenceRandomSource = (...rolls: number[]): SimulationRandomSource => {
    let index = 0;

    return {
        [SECURE_RANDOM_BRAND]: true,
        next: () => {
            if (rolls.length === 0) {
                return 0;
            }

            const nextRoll = rolls[Math.min(index, rolls.length - 1)];
            index += 1;
            return nextRoll;
        },
    };
};

export const MAX_SIMULATION_STEPS_PER_CALL = 600;

export const stepSimulationState = (
    state: GameState,
    deltaMs = GAME_TICK_MS,
    randomSource: SimulationRandomSource = defaultRandomSource,
    silent = false,
): GameState => {
    if (!Number.isFinite(deltaMs) || deltaMs <= 0) {
        return state;
    }

    const stepCount = Math.min(
        MAX_SIMULATION_STEPS_PER_CALL,
        Math.max(1, Math.floor(deltaMs / GAME_TICK_MS)),
    );
    let nextState = state;
    let draft: GameState | null = null;

    for (let stepIndex = 0; stepIndex < stepCount; stepIndex += 1) {
        const result = simulateTickInternal(nextState, randomSource, silent, draft !== null);
        nextState = result.state;
        if (nextState !== state) {
            draft = nextState;
        }

        if (result.outcome === "party-wipe") {
            return { ...nextState, ...getPartyWipeState(nextState) };
        }

        if (result.outcome === "victory") {
            return getPostVictorySimulationState(nextState, randomSource);
        }

        if (result.outcome === "paused" && (silent || !hasPendingSimulationVisuals(nextState))) {
            break;
        }
    }

    return nextState;
};

const simulateTickInternal = (
    state: GameState,
    randomSource: SimulationRandomSource,
    silent: boolean,
    reuseDraft: boolean,
): SimulationResult => {
    const immediateOutcome = getImmediateSimulationOutcome(state);
    if (immediateOutcome !== "running" && (silent || !hasPendingSimulationVisuals(state))) {
        return { state, outcome: immediateOutcome };
    }

    const draft = reuseDraft ? state : createSimulationDraft(state);
    const buildState = createSimulationBuildState(draft);

    let anyVisualUpdate = false;
    const logMessages: string[] = [];
    const addLogMessage = (message: string) => {
        if (!silent) {
            logMessages.push(message);
        }
    };

    let hasMutableCombatEvents = false;
    if (silent) {
        if (draft.combatEvents.length > 0) {
            draft.combatEvents = [];
        }
    } else if (draft.combatEvents.length > 0) {
        draft.combatEvents = decrementCombatEvents(draft.combatEvents);
        hasMutableCombatEvents = true;
        anyVisualUpdate = true;
    }

    const queueCombatEvent = (event: Omit<CombatEvent, "id">) => {
        if (!silent) {
            if (!hasMutableCombatEvents) {
                draft.combatEvents = [...draft.combatEvents];
                hasMutableCombatEvents = true;
            }
            draft.combatEvents.push(createCombatEvent(event));
            anyVisualUpdate = true;
        }
    };

    const queueStatusEvent = ({
        target,
        statusKey,
        statusPhase,
        text,
        amount,
    }: {
        target: Entity;
        statusKey: StatusEffectKey;
        statusPhase: "apply" | "tick" | "expire" | "cleanse";
        text: string;
        amount?: string;
    }) => {
        queueCombatEvent({
            targetId: target.id,
            kind: "status",
            text,
            amount,
            statusKey,
            statusPhase,
            ttlTicks: COMBAT_EVENT_TICKS,
        });
    };

    const handleDefeat = (target: Entity) => {
        queueCombatEvent({
            targetId: target.id,
            kind: "defeat",
            text: "Defeated",
            ttlTicks: COMBAT_EVENT_TICKS,
        });
        logMessages.push(`${target.name} was defeated!`);

        applyEnemyDefeatRewards({ state: draft, target, buildState, addLogMessage });
    };

    const setActiveSkill = (entity: Entity, skill: string) => {
        if (!silent) {
            anyVisualUpdate = true;
            applyActiveSkill(entity, skill, queueCombatEvent);
        }
    };

    if (!silent) {
        draft.party.forEach((hero) => {
            anyVisualUpdate = updateSkillBanner(hero) || anyVisualUpdate;
        });
        draft.enemies.forEach((enemy) => {
            anyVisualUpdate = updateSkillBanner(enemy) || anyVisualUpdate;
        });
    }

    let livingHeroes = draft.party.filter((hero) => hero.currentHp.gt(0));
    let livingEnemies = draft.enemies.filter((enemy) => enemy.currentHp.gt(0));

    if (livingHeroes.length === 0) {
        return { state: reuseDraft ? draft : state, outcome: "party-wipe" };
    }

    if (livingEnemies.length === 0) {
        return { state: reuseDraft || anyVisualUpdate ? draft : state, outcome: "victory" };
    }

    if (!draft.autoFight) {
        return { state: reuseDraft || anyVisualUpdate ? draft : state, outcome: "paused" };
    }

    draft.party.forEach((hero) => processStatusEffects(hero, queueStatusEvent, addLogMessage, handleDefeat));
    draft.enemies.forEach((enemy) => processStatusEffects(enemy, queueStatusEvent, addLogMessage, handleDefeat));

    livingHeroes = draft.party.filter((hero) => hero.currentHp.gt(0));
    livingEnemies = draft.enemies.filter((enemy) => enemy.currentHp.gt(0));

    if (livingHeroes.length === 0) {
        if (!silent && logMessages.length > 0) {
            draft.combatLog = prependCombatMessages(draft.combatLog, ...logMessages);
        }
        return { state: draft, outcome: "party-wipe" };
    }

    if (livingEnemies.length === 0) {
        if (!silent && logMessages.length > 0) {
            draft.combatLog = prependCombatMessages(draft.combatLog, ...logMessages);
        }
        return { state: draft, outcome: "victory" };
    }

    draft.party.forEach((hero) => {
        resolveCombatTurn({
            entity: hero,
            allies: draft.party,
            targets: draft.enemies,
            prestigeUpgrades: draft.prestigeUpgrades,
            buildState,
            randomSource,
            setActiveSkill,
            queueCombatEvent,
            queueStatusEvent,
            addLogMessage,
            handleDefeat,
        });
    });

    draft.enemies.forEach((enemy) => {
        resolveCombatTurn({
            entity: enemy,
            allies: draft.enemies,
            targets: draft.party,
            prestigeUpgrades: draft.prestigeUpgrades,
            buildState,
            randomSource,
            setActiveSkill,
            queueCombatEvent,
            queueStatusEvent,
            addLogMessage,
            handleDefeat,
        });
    });

    if (!silent && logMessages.length > 0) {
        draft.combatLog = prependCombatMessages(draft.combatLog, ...logMessages);
    }

    return { state: draft, outcome: "running" };
};

export const simulateTick = (
    state: GameState,
    randomSource: SimulationRandomSource = defaultRandomSource,
    silent = false,
): SimulationResult => simulateTickInternal(state, randomSource, silent, false);
