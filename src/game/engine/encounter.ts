import Decimal from "decimal.js";

import { getHeroClassTemplate } from "../classTemplates";
import { prependCombatMessages } from "../combatLog";
import { ENCOUNTER_CONFIG } from "../config/balanceConfig";
import {
    createEnemy,
    getEncounterArchetypes,
    getEnemyElementForEncounter,
    recalculateEntity,
    type Entity,
} from "../entity";
import {
    synchronizeEquipmentProgression,
    synchronizeTalentProgression,
    type HeroBuildState,
} from "../heroBuilds";
import { MAX_PARTY_SIZE } from "../partyProgression";
import { type FloorContext } from "../regions";
import {
    createEmptyEquipmentProgressionState,
    createEmptyTalentProgressionState,
    type GameState,
} from "../store/types";

import {
    POST_VICTORY_HP_RECOVERY_RATIO,
    clearEncounterState,
    cloneEntity,
    recalculateParty,
    recoverHpAfterVictory,
} from "./entityHydration";
import { createInitialGameState } from "./gameStateFactory";

export {
    POST_VICTORY_HP_RECOVERY_RATIO,
    cloneEntity,
    createInitialGameState,
    recalculateParty,
};

export const isBossFloor = (context: number | FloorContext) => {
    const floor = typeof context === "number" ? context : context.localFloor;
    return floor % ENCOUNTER_CONFIG.BOSS_FLOOR_INTERVAL === 0;
};

export const getEncounterSize = (context: number | FloorContext) => {
    const floor = typeof context === "number" ? context : context.localFloor;
    if (isBossFloor(floor)) {
        return 1;
    }

    const floorCap = Math.max(1, Math.min(MAX_PARTY_SIZE, Math.ceil(floor / ENCOUNTER_CONFIG.FLOORS_PER_ENEMY_SLOT)));
    return floorCap;
};

export const createEncounter = (context: number | FloorContext) => {
    const floor = typeof context === "number" ? context : context.localFloor;
    const encounterSize = getEncounterSize(floor);
    const archetypes = getEncounterArchetypes(floor, encounterSize);

    return archetypes.map((archetype, index) => createEnemy(floor, `enemy_${floor}_${index}`, {
        archetype,
        boss: archetype === "Boss",
        element: archetype === "Caster" || archetype === "Boss"
            ? getEnemyElementForEncounter(floor, index)
            : undefined,
    }));
};

export const getInitializedPartyState = (state: GameState, party: Entity[]): Partial<GameState> => {
    const talentProgression = synchronizeTalentProgression(party, createEmptyTalentProgressionState());
    const equipmentProgression = synchronizeEquipmentProgression(party, createEmptyEquipmentProgressionState());
    const buildState: HeroBuildState = { talentProgression, equipmentProgression };

    return {
        party: recalculateParty(party, state.metaUpgrades, state.prestigeUpgrades, buildState),
        enemies: createEncounter(1),
        combatLog: [`${party[0]?.name ?? "The party"} leads the party into the dungeon...`],
        combatEvents: [],
        activeSection: "dungeon",
        talentProgression,
        equipmentProgression,
    };
};

export const getFloorTransitionState = (state: GameState, floor: number): Partial<GameState> => ({
    floor,
    party: state.party.map(clearEncounterState),
    enemies: createEncounter(floor),
    combatLog: prependCombatMessages(state.combatLog, `Moved to floor ${floor}...`),
    combatEvents: [],
});

export const getFloorReplayState = (state: GameState): Partial<GameState> => ({
    party: state.party.map(clearEncounterState),
    enemies: createEncounter(state.floor),
    combatLog: prependCombatMessages(state.combatLog, `Repeating floor ${state.floor}...`),
    combatEvents: [],
});

export const getPostVictoryFloorTransitionState = (state: GameState, floor: number): Partial<GameState> => ({
    floor,
    party: state.party.map(recoverHpAfterVictory),
    enemies: createEncounter(floor),
    combatLog: prependCombatMessages(
        state.combatLog,
        `The party recovers ${Math.round(POST_VICTORY_HP_RECOVERY_RATIO * 100)}% HP before the next encounter.`,
        `Moved to floor ${floor}...`,
    ),
    combatEvents: [],
});

export const getPostVictoryFloorReplayState = (state: GameState): Partial<GameState> => ({
    party: state.party.map(recoverHpAfterVictory),
    enemies: createEncounter(state.floor),
    combatLog: prependCombatMessages(
        state.combatLog,
        `The party recovers ${Math.round(POST_VICTORY_HP_RECOVERY_RATIO * 100)}% HP before the next encounter.`,
        `Repeating floor ${state.floor}...`,
    ),
    combatEvents: [],
});

export const getPartyWipeState = (state: GameState): Partial<GameState> => {
    const buildState: HeroBuildState = {
        talentProgression: state.talentProgression,
        equipmentProgression: state.equipmentProgression,
    };
    const healedParty = state.party.map((hero) => {
        const refreshed = recalculateEntity(cloneEntity(hero), state.metaUpgrades, state.prestigeUpgrades, buildState);
        const heroTemplate = getHeroClassTemplate(hero.class);
        refreshed.currentHp = refreshed.maxHp;
        refreshed.currentResource = heroTemplate.resourceModel.startsFull ? refreshed.maxResource : new Decimal(0);
        refreshed.guardStacks = 0;
        refreshed.statusEffects = [];
        refreshed.activeSkill = null;
        refreshed.activeSkillTicks = 0;
        refreshed.actionProgress = 0;
        return refreshed;
    });

    return {
        floor: 1,
        gold: new Decimal(0),
        party: healedParty,
        enemies: createEncounter(1),
        combatLog: prependCombatMessages(state.combatLog, "The party was wiped out! Resetting to Floor 1..."),
        combatEvents: [],
    };
};
