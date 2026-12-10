import { ENCOUNTER_CONFIG, EQUIPMENT_PROGRESSION_CONFIG } from "./config/balanceConfig";
import {
    getEquipmentDefinition,
    getEquipmentOwnerId,
    type ResolvedEquipmentItem,
} from "./heroBuilds";
import type { EquipmentProgressionState } from "./store/types";

export interface InventoryCapacityUpgrade {
    level: number;
    milestoneFloor: number;
    cost: number;
    capacity: number;
}

const {
    STARTING_INVENTORY_CAPACITY,
    INVENTORY_CAPACITY_INCREMENT,
    MAX_EQUIPMENT_TIER,
    TIER_UNLOCKS: EQUIPMENT_TIER_UNLOCKS,
    BOSS_DROP_COUNT,
    STANDARD_DROP_COUNT,
} = EQUIPMENT_PROGRESSION_CONFIG;

export const INVENTORY_CAPACITY_UPGRADES: InventoryCapacityUpgrade[] =
    EQUIPMENT_PROGRESSION_CONFIG.INVENTORY_CAPACITY_UPGRADES.map((upgrade) => ({ ...upgrade }));

const getUnlockedTierEntry = (highestFloorCleared: number) =>
    [...EQUIPMENT_TIER_UNLOCKS]
        .reverse()
        .find((entry) => highestFloorCleared >= entry.milestoneFloor) ?? EQUIPMENT_TIER_UNLOCKS[0];

export const getHighestUnlockedEquipmentTier = (highestFloorCleared: number) =>
    Math.min(MAX_EQUIPMENT_TIER, getUnlockedTierEntry(highestFloorCleared).tier);

export const getEquipmentRankRangeForTier = (tier: number) => {
    const entry = EQUIPMENT_TIER_UNLOCKS.find((unlock) => unlock.tier === tier) ?? EQUIPMENT_TIER_UNLOCKS[0];
    return { minRank: entry.minRank, maxRank: entry.maxRank };
};

export const getInventoryCapacityForLevel = (inventoryCapacityLevel: number) =>
    INVENTORY_CAPACITY_UPGRADES.find((upgrade) => upgrade.level === inventoryCapacityLevel)?.capacity
    ?? (STARTING_INVENTORY_CAPACITY + (Math.max(0, inventoryCapacityLevel) * INVENTORY_CAPACITY_INCREMENT));

export const getNextInventoryCapacityUpgrade = (inventoryCapacityLevel: number) =>
    INVENTORY_CAPACITY_UPGRADES.find((upgrade) => upgrade.level === inventoryCapacityLevel + 1) ?? null;

export const getDropCountForFloor = (floor: number) =>
    floor % ENCOUNTER_CONFIG.BOSS_FLOOR_INTERVAL === 0 ? BOSS_DROP_COUNT : STANDARD_DROP_COUNT;

export const shouldAutoSellNewItem = (equipmentProgression: EquipmentProgressionState) =>
    equipmentProgression.inventoryItems.length >= equipmentProgression.inventoryCapacity;

export const formatEquipmentTierRank = (item: Pick<ResolvedEquipmentItem, "tier" | "rank">) => `T${item.tier} R${item.rank}`;

export const getEquipmentAffinitySummary = (item: Pick<ResolvedEquipmentItem, "heroClasses" | "affinityTags">) => {
    const classSummary = item.heroClasses?.length ? item.heroClasses.join("/") : null;
    const genericTags = item.affinityTags.filter((tag) => !["warrior", "cleric", "archer"].includes(tag)).slice(0, 2);
    return [classSummary, ...genericTags].filter(Boolean).join(" • ");
};

export const getItemSellValue = (definitionId: string, tier: number, rank: number) => {
    const definition = getEquipmentDefinition(definitionId);
    return definition ? definition.sellValueBase + ((tier - 1) * definition.sellValuePerTier) + ((rank - 1) * definition.sellValuePerRank) : 0;
};

export const canSellInventoryItem = (
    itemId: string,
    equipmentProgression: EquipmentProgressionState,
) => !getEquipmentOwnerId(itemId, equipmentProgression);
