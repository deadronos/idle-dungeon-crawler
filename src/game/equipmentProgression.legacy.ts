import { EQUIPMENT_PROGRESSION_CONFIG } from "./config/balanceConfig";
import { createEquipmentItemInstance } from "./heroBuilds";
import type { EquipmentItemInstance, EquipmentProgressionState } from "./store/types";

/**
 * Legacy save-migration adapter converting v1/v2 definition-ID equipment arrays
 * into instance-based EquipmentProgressionState.
 */
export const createLegacyEquipmentProgression = (
    inventoryItemIds: string[],
    equippedItemIdsByHeroId: Record<string, string[]>,
): EquipmentProgressionState => {
    const inventoryItems: EquipmentItemInstance[] = [];
    const equippedItemInstanceIdsByHeroId: Record<string, string[]> = {};
    let nextInstanceSequence = 1;

    const poolByDefinitionId = new Map<string, EquipmentItemInstance[]>();
    const orderedDefinitionIds = [
        ...inventoryItemIds,
        ...Object.values(equippedItemIdsByHeroId).flat(),
    ];

    orderedDefinitionIds.forEach((definitionId) => {
        const instance = createEquipmentItemInstance(definitionId, { sequence: nextInstanceSequence });
        if (!instance) {
            return;
        }

        nextInstanceSequence += 1;
        inventoryItems.push(instance);
        const pool = poolByDefinitionId.get(definitionId) ?? [];
        pool.push(instance);
        poolByDefinitionId.set(definitionId, pool);
    });

    Object.entries(equippedItemIdsByHeroId).forEach(([heroId, definitionIds]) => {
        equippedItemInstanceIdsByHeroId[heroId] = definitionIds
            .map((definitionId) => {
                const pool = poolByDefinitionId.get(definitionId) ?? [];
                const nextItem = pool.shift() ?? null;
                return nextItem?.instanceId ?? null;
            })
            .filter((instanceId): instanceId is string => Boolean(instanceId));
    });

    return {
        inventoryItems,
        equippedItemInstanceIdsByHeroId,
        highestUnlockedEquipmentTier: 1,
        inventoryCapacityLevel: 0,
        inventoryCapacity: EQUIPMENT_PROGRESSION_CONFIG.STARTING_INVENTORY_CAPACITY,
        nextInstanceSequence,
    };
};
