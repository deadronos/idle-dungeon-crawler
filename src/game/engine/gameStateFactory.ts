import Decimal from "decimal.js";

import { BASE_META_UPGRADES } from "../entity";
import {
    synchronizeEquipmentProgression,
    synchronizeTalentProgression,
    type HeroBuildState,
} from "../heroBuilds";
import { MAX_PARTY_SIZE } from "../partyProgression";
import { getDefaultRegionProgress } from "../regions";
import {
    createEmptyEquipmentProgressionState,
    createEmptyTalentProgressionState,
    type GameState,
} from "../store/types";

import { hydrateEntity } from "./entityHydration";

export const createInitialGameState = (overrides?: Partial<GameState>): GameState => {
    const metaUpgrades = { ...BASE_META_UPGRADES, ...overrides?.metaUpgrades };
    const prestigeUpgrades = {
        costReducer: overrides?.prestigeUpgrades?.costReducer ?? 0,
        hpMultiplier: overrides?.prestigeUpgrades?.hpMultiplier ?? 0,
        gameSpeed: overrides?.prestigeUpgrades?.gameSpeed ?? 0,
        xpMultiplier: overrides?.prestigeUpgrades?.xpMultiplier ?? 0,
    };
    const rawParty = overrides?.party ?? [];
    const syncedTalentProgression = synchronizeTalentProgression(rawParty, {
        ...createEmptyTalentProgressionState(),
        ...overrides?.talentProgression,
        talentRanksByHeroId: {
            ...createEmptyTalentProgressionState().talentRanksByHeroId,
            ...(overrides?.talentProgression?.talentRanksByHeroId ?? {}),
        },
        talentPointsByHeroId: {
            ...createEmptyTalentProgressionState().talentPointsByHeroId,
            ...(overrides?.talentProgression?.talentPointsByHeroId ?? {}),
        },
    });
    const syncedEquipmentProgression = synchronizeEquipmentProgression(rawParty, {
        ...createEmptyEquipmentProgressionState(),
        ...overrides?.equipmentProgression,
        inventoryItems: [...(overrides?.equipmentProgression?.inventoryItems ?? [])],
        equippedItemInstanceIdsByHeroId: {
            ...createEmptyEquipmentProgressionState().equippedItemInstanceIdsByHeroId,
            ...(overrides?.equipmentProgression?.equippedItemInstanceIdsByHeroId ?? {}),
        },
    });
    const buildState: HeroBuildState = {
        talentProgression: syncedTalentProgression,
        equipmentProgression: syncedEquipmentProgression,
    };

    return {
        party: rawParty.map((entity) => hydrateEntity(entity, metaUpgrades, prestigeUpgrades, buildState)),
        enemies: overrides?.enemies?.map((entity) => hydrateEntity(entity, BASE_META_UPGRADES)) ?? [],
        gold: new Decimal(overrides?.gold ?? 0),
        floor: overrides?.floor ?? 1,
        autoFight: overrides?.autoFight ?? true,
        autoAdvance: overrides?.autoAdvance ?? true,
        combatLog: overrides?.combatLog ? [...overrides.combatLog] : [],
        combatEvents: overrides?.combatEvents ? overrides.combatEvents.map((event) => ({ ...event })) : [],
        currentRegionId: overrides?.currentRegionId ?? "dank cellar",
        currentRegionFloor: overrides?.currentRegionFloor ?? 1,
        regionProgress: overrides?.regionProgress ?? getDefaultRegionProgress(),
        highestRegionFloorCleared: overrides?.highestRegionFloorCleared ?? 0,
        metaUpgrades,
        partyCapacity: overrides?.partyCapacity ?? 1,
        maxPartySize: overrides?.maxPartySize ?? MAX_PARTY_SIZE,
        highestFloorCleared: overrides?.highestFloorCleared ?? 0,
        activeSection: overrides?.activeSection ?? "dungeon",
        heroSouls: new Decimal(overrides?.heroSouls ?? 0),
        prestigeUpgrades,
        talentProgression: syncedTalentProgression,
        equipmentProgression: syncedEquipmentProgression,
    };
};
