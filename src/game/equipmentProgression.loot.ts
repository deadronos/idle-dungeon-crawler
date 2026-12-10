import { type SecureRandomSource } from "../utils/random";
import { ENCOUNTER_CONFIG, EQUIPMENT_PROGRESSION_CONFIG } from "./config/balanceConfig";
import type { Entity, HeroClass } from "./entity";
import {
    EQUIPMENT_DEFINITIONS,
    createEquipmentItemInstance,
    type EquipmentItemDefinition,
} from "./heroBuilds";
import {
    getDropCountForFloor,
    getEquipmentRankRangeForTier,
    getHighestUnlockedEquipmentTier,
} from "./equipmentProgression.queries";
import type { EquipmentItemInstance, EquipmentProgressionState } from "./store/types";

export type RandomSourceLike = SecureRandomSource;

export interface GrantedLootResult {
    equipmentProgression: EquipmentProgressionState;
    gainedItems: EquipmentItemInstance[];
    autoSoldItems: EquipmentItemInstance[];
    autoSellGold: number;
}

const getPartyClasses = (party: Array<Pick<Entity, "class" | "isEnemy">>) =>
    [...new Set(
        party
            .filter((hero) => !hero.isEnemy && hero.class !== "Monster")
            .map((hero) => hero.class as HeroClass),
    )];

const getClassAffinityTag = (heroClass: HeroClass) => heroClass.toLowerCase();

const getDefinitionsForParty = (partyClasses: HeroClass[]) => {
    const partyTags = new Set(partyClasses.map(getClassAffinityTag));
    const favored = EQUIPMENT_DEFINITIONS.filter((definition) => {
        const heroClassHit = definition.heroClasses?.some((heroClass) => partyClasses.includes(heroClass)) ?? false;
        const affinityHit = definition.affinityTags.some((tag) => partyTags.has(tag));
        return heroClassHit || affinityHit;
    });
    const flexible = EQUIPMENT_DEFINITIONS.filter((definition) => !favored.includes(definition));

    return {
        favored,
        flexible,
    };
};

const pickOne = <T>(values: T[], randomSource: RandomSourceLike) => {
    if (values.length === 0) {
        return null;
    }

    const index = Math.min(values.length - 1, Math.floor(randomSource.next() * values.length));
    return values[index] ?? null;
};

const rollRankForTier = (tier: number, randomSource: RandomSourceLike, bossFloor: boolean) => {
    const { minRank, maxRank } = getEquipmentRankRangeForTier(tier);
    if (bossFloor) {
        return maxRank;
    }

    const spread = maxRank - minRank + 1;
    return minRank + Math.floor(randomSource.next() * spread);
};

const chooseDropDefinition = (
    partyClasses: HeroClass[],
    randomSource: RandomSourceLike,
): EquipmentItemDefinition | null => {
    const { favored, flexible } = getDefinitionsForParty(partyClasses);
    const shouldFavor = randomSource.next() < EQUIPMENT_PROGRESSION_CONFIG.FAVORABLE_DROP_WEIGHT;

    if (shouldFavor && favored.length > 0) {
        return pickOne(favored, randomSource);
    }

    if (flexible.length > 0) {
        return pickOne(flexible, randomSource);
    }

    return pickOne(EQUIPMENT_DEFINITIONS, randomSource);
};

export const unlockEquipmentTier = (
    equipmentProgression: EquipmentProgressionState,
    highestFloorCleared: number,
): EquipmentProgressionState => ({
    ...equipmentProgression,
    highestUnlockedEquipmentTier: Math.max(
        equipmentProgression.highestUnlockedEquipmentTier,
        getHighestUnlockedEquipmentTier(highestFloorCleared),
    ),
});

export const grantVictoryLoot = (
    equipmentProgression: EquipmentProgressionState,
    party: Array<Pick<Entity, "class" | "isEnemy">>,
    floor: number,
    highestFloorCleared: number,
    randomSource: RandomSourceLike,
): GrantedLootResult => {
    const upgradedProgression = unlockEquipmentTier(equipmentProgression, highestFloorCleared);
    const nextItems = [...upgradedProgression.inventoryItems];
    let nextSequence = upgradedProgression.nextInstanceSequence;
    const gainedItems: EquipmentItemInstance[] = [];
    const autoSoldItems: EquipmentItemInstance[] = [];
    let autoSellGold = 0;
    const partyClasses = getPartyClasses(party);
    const bossFloor = floor % ENCOUNTER_CONFIG.BOSS_FLOOR_INTERVAL === 0;

    for (let index = 0; index < getDropCountForFloor(floor); index += 1) {
        const definition = chooseDropDefinition(partyClasses, randomSource);
        if (!definition) {
            continue;
        }

        const tier = upgradedProgression.highestUnlockedEquipmentTier;
        const rank = rollRankForTier(tier, randomSource, bossFloor);
        const item = createEquipmentItemInstance(definition.id, {
            tier,
            rank,
            sequence: nextSequence,
        });

        if (!item) {
            continue;
        }

        nextSequence += 1;

        if (nextItems.length >= upgradedProgression.inventoryCapacity) {
            autoSoldItems.push(item);
            autoSellGold += item.sellValue;
            continue;
        }

        nextItems.push(item);
        gainedItems.push(item);
    }

    return {
        equipmentProgression: {
            ...upgradedProgression,
            inventoryItems: nextItems,
            nextInstanceSequence: nextSequence,
        },
        gainedItems,
        autoSoldItems,
        autoSellGold,
    };
};
