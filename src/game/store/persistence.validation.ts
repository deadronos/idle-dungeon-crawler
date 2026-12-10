import Decimal from "decimal.js";

import { HERO_CLASSES, getBaseAttributes, getExpRequirement, type EntityClass } from "../entity";
import { createLegacyEquipmentProgression } from "../equipmentProgression.legacy";
import { getInventoryCapacityForLevel } from "../equipmentProgression.queries";
import { getDefaultRegionProgress, isKnownRegionId, type RegionProgress } from "../regions";
import {
    createEmptyEquipmentProgressionState,
    createEmptyTalentProgressionState,
    type GameState,
} from "./types";

export const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null && !Array.isArray(value);

const VALID_ENTITY_CLASSES = new Set<EntityClass>([...HERO_CLASSES, "Monster"]);

const isValidEntityClass = (value: unknown): value is EntityClass =>
    typeof value === "string" && VALID_ENTITY_CLASSES.has(value as EntityClass);

const toNonNegativeFiniteNumber = (value: unknown, fallback: number): number =>
    typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : fallback;

export const sanitizeRegionProgress = (
    value: unknown,
    highestFloorCleared?: unknown,
): Record<string, RegionProgress> => {
    const defaults = getDefaultRegionProgress();
    const fallbackClearedFloor = toNonNegativeFiniteNumber(highestFloorCleared, 0);

    if (!isRecord(value)) {
        return {
            ...defaults,
            "dank cellar": {
                ...defaults["dank cellar"],
                highestLocalFloorCleared: fallbackClearedFloor,
            },
        };
    }

    const result: Record<string, RegionProgress> = { ...defaults };
    for (const [key, entry] of Object.entries(value)) {
        if (!isKnownRegionId(key) || !isRecord(entry)) {
            continue;
        }

        const baseEntry = defaults[key] ?? { highestLocalFloorCleared: 0, unlocked: false, completed: false };
        result[key] = {
            highestLocalFloorCleared: toNonNegativeFiniteNumber(entry.highestLocalFloorCleared, baseEntry.highestLocalFloorCleared),
            unlocked: typeof entry.unlocked === "boolean" ? entry.unlocked : baseEntry.unlocked,
            completed: typeof entry.completed === "boolean" ? entry.completed : baseEntry.completed,
        };
    }

    if (!isRecord(value["dank cellar"])) {
        result["dank cellar"] = {
            ...defaults["dank cellar"],
            highestLocalFloorCleared: fallbackClearedFloor,
        };
    } else {
        result["dank cellar"] = {
            ...result["dank cellar"],
            unlocked: true,
        };
    }

    return result;
};

export const getRegionProgress = (value: unknown, highestFloorCleared?: unknown) =>
    sanitizeRegionProgress(value, highestFloorCleared);

export const hasOwn = <TKey extends string>(value: Record<string, unknown>, key: TKey): value is Record<TKey, unknown> =>
    Object.prototype.hasOwnProperty.call(value, key);

export const getStringArray = (value: unknown): string[] =>
    Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : [];

export const getStringArrayRecord = (value: unknown): Record<string, string[]> => {
    if (!isRecord(value)) {
        return {};
    }

    return Object.fromEntries(
        Object.entries(value).map(([key, entryValue]) => [key, getStringArray(entryValue)]),
    );
};

export const getNumberRecord = (value: unknown): Record<string, number> => {
    if (!isRecord(value)) {
        return {};
    }

    return Object.entries(value).reduce<Record<string, number>>((accumulator, [key, entryValue]) => {
        if (typeof entryValue === "number" && Number.isFinite(entryValue)) {
            accumulator[key] = entryValue;
        }

        return accumulator;
    }, {});
};

export const getNestedNumberRecord = (value: unknown): Record<string, Record<string, number>> => {
    if (!isRecord(value)) {
        return {};
    }

    return Object.fromEntries(
        Object.entries(value).map(([key, entryValue]) => [key, getNumberRecord(entryValue)]),
    );
};

export const getInventoryItemArray = (value: unknown) => {
    if (!Array.isArray(value)) {
        return [];
    }

    return value.filter((entry): entry is ReturnType<typeof createEmptyEquipmentProgressionState>["inventoryItems"][number] => {
        return isRecord(entry)
            && typeof entry.instanceId === "string"
            && typeof entry.definitionId === "string"
            && typeof entry.slot === "string"
            && typeof entry.tier === "number"
            && Number.isFinite(entry.tier)
            && typeof entry.rank === "number"
            && Number.isFinite(entry.rank)
            && typeof entry.sellValue === "number"
            && Number.isFinite(entry.sellValue)
            && Array.isArray(entry.affinityTags)
            && entry.affinityTags.every((tag) => typeof tag === "string");
    }).map((entry) => ({
        instanceId: entry.instanceId,
        definitionId: entry.definitionId,
        slot: entry.slot,
        tier: entry.tier,
        rank: entry.rank,
        sellValue: entry.sellValue,
        affinityTags: [...entry.affinityTags],
    }));
};

export const sanitizeTalentProgression = (value: unknown) => {
    const defaults = createEmptyTalentProgressionState();
    if (!isRecord(value)) {
        return defaults;
    }

    const legacyUnlockedTalentIdsByHeroId = hasOwn(value, "unlockedTalentIdsByHeroId")
        ? value.unlockedTalentIdsByHeroId
        : undefined;

    return {
        talentRanksByHeroId: hasOwn(value, "talentRanksByHeroId")
            ? getNestedNumberRecord(value.talentRanksByHeroId)
            : legacyUnlockedTalentIdsByHeroId
                ? Object.fromEntries(
                    Object.entries(getStringArrayRecord(legacyUnlockedTalentIdsByHeroId)).map(([heroId, talentIds]) => [
                        heroId,
                        Object.fromEntries(talentIds.map((talentId) => [talentId, 1])),
                    ]),
                )
                : defaults.talentRanksByHeroId,
        talentPointsByHeroId: hasOwn(value, "talentPointsByHeroId")
            ? getNumberRecord(value.talentPointsByHeroId)
            : defaults.talentPointsByHeroId,
    };
};

export const sanitizeEquipmentProgression = (value: unknown) => {
    const defaults = createEmptyEquipmentProgressionState();
    if (!isRecord(value)) {
        return defaults;
    }

    if (hasOwn(value, "inventoryItems") || hasOwn(value, "equippedItemInstanceIdsByHeroId")) {
        const inventoryCapacityLevel = hasOwn(value, "inventoryCapacityLevel") && typeof value.inventoryCapacityLevel === "number" && Number.isFinite(value.inventoryCapacityLevel)
            ? value.inventoryCapacityLevel
            : defaults.inventoryCapacityLevel;

        return {
            inventoryItems: hasOwn(value, "inventoryItems") ? getInventoryItemArray(value.inventoryItems) : defaults.inventoryItems,
            equippedItemInstanceIdsByHeroId: hasOwn(value, "equippedItemInstanceIdsByHeroId")
                ? getStringArrayRecord(value.equippedItemInstanceIdsByHeroId)
                : defaults.equippedItemInstanceIdsByHeroId,
            highestUnlockedEquipmentTier: hasOwn(value, "highestUnlockedEquipmentTier") && typeof value.highestUnlockedEquipmentTier === "number" && Number.isFinite(value.highestUnlockedEquipmentTier)
                ? value.highestUnlockedEquipmentTier
                : defaults.highestUnlockedEquipmentTier,
            inventoryCapacityLevel,
            inventoryCapacity: hasOwn(value, "inventoryCapacity") && typeof value.inventoryCapacity === "number" && Number.isFinite(value.inventoryCapacity)
                ? value.inventoryCapacity
                : getInventoryCapacityForLevel(inventoryCapacityLevel),
            nextInstanceSequence: hasOwn(value, "nextInstanceSequence") && typeof value.nextInstanceSequence === "number" && Number.isFinite(value.nextInstanceSequence)
                ? value.nextInstanceSequence
                : defaults.nextInstanceSequence,
        };
    }

    const legacyValue = value as Record<string, unknown>;
    return createLegacyEquipmentProgression(
        hasOwn(legacyValue, "inventoryItemIds") ? getStringArray(legacyValue.inventoryItemIds) : [],
        hasOwn(legacyValue, "equippedItemIdsByHeroId") ? getStringArrayRecord(legacyValue.equippedItemIdsByHeroId) : {},
    );
};

export const getDecimalValue = (value: unknown): Decimal | null => {
    if (value instanceof Decimal) {
        return value.isFinite() ? value : null;
    }

    if (typeof value !== "string" && typeof value !== "number") {
        return null;
    }

    if (typeof value === "number" && !Number.isFinite(value)) {
        return null;
    }

    try {
        const parsed = new Decimal(value);
        return parsed.isFinite() ? parsed : null;
    } catch {
        return null;
    }
};

const sanitizeAttributes = (value: unknown, entityClass: EntityClass) => {
    const base = getBaseAttributes(entityClass);
    if (!isRecord(value)) {
        return base;
    }

    return {
        vit: typeof value.vit === "number" && Number.isFinite(value.vit) ? value.vit : base.vit,
        str: typeof value.str === "number" && Number.isFinite(value.str) ? value.str : base.str,
        dex: typeof value.dex === "number" && Number.isFinite(value.dex) ? value.dex : base.dex,
        int: typeof value.int === "number" && Number.isFinite(value.int) ? value.int : base.int,
        wis: typeof value.wis === "number" && Number.isFinite(value.wis) ? value.wis : base.wis,
    };
};

const sanitizeResistances = (value: unknown) => {
    if (!isRecord(value)) {
        return { fire: 0, water: 0, earth: 0, air: 0, light: 0, shadow: 0 };
    }

    return {
        fire: typeof value.fire === "number" && Number.isFinite(value.fire) ? value.fire : 0,
        water: typeof value.water === "number" && Number.isFinite(value.water) ? value.water : 0,
        earth: typeof value.earth === "number" && Number.isFinite(value.earth) ? value.earth : 0,
        air: typeof value.air === "number" && Number.isFinite(value.air) ? value.air : 0,
        light: typeof value.light === "number" && Number.isFinite(value.light) ? value.light : 0,
        shadow: typeof value.shadow === "number" && Number.isFinite(value.shadow) ? value.shadow : 0,
    };
};

const sanitizeDecimalField = (value: unknown, fallback: string) => {
    const parsed = getDecimalValue(value);
    return parsed ? parsed.toString() : fallback;
};

export const sanitizeMigratedEntity = (value: unknown): unknown => {
    if (!isRecord(value)) {
        return value;
    }

    const entityClass: EntityClass = isValidEntityClass(value.class) ? value.class : "Monster";
    const level = typeof value.level === "number" && Number.isFinite(value.level) && value.level >= 1
        ? Math.floor(value.level)
        : 1;

    return {
        ...value,
        class: entityClass,
        isEnemy: typeof value.isEnemy === "boolean" ? value.isEnemy : entityClass === "Monster",
        level,
        exp: sanitizeDecimalField(value.exp, "0"),
        expToNext: sanitizeDecimalField(value.expToNext, getExpRequirement(level).toString()),
        attributes: sanitizeAttributes(value.attributes, entityClass),
        maxHp: sanitizeDecimalField(value.maxHp, "1"),
        currentHp: sanitizeDecimalField(value.currentHp, "1"),
        maxResource: sanitizeDecimalField(value.maxResource, "1"),
        currentResource: sanitizeDecimalField(value.currentResource, "0"),
        armor: sanitizeDecimalField(value.armor, "0"),
        physicalDamage: sanitizeDecimalField(value.physicalDamage, "1"),
        magicDamage: sanitizeDecimalField(value.magicDamage, "0"),
        resistances: sanitizeResistances(value.resistances),
        activeSkill: typeof value.activeSkill === "string" ? value.activeSkill : null,
        activeSkillTicks: typeof value.activeSkillTicks === "number" && Number.isFinite(value.activeSkillTicks) ? value.activeSkillTicks : 0,
        actionProgress: typeof value.actionProgress === "number" && Number.isFinite(value.actionProgress) ? value.actionProgress : 0,
        guardStacks: typeof value.guardStacks === "number" && Number.isFinite(value.guardStacks) ? value.guardStacks : 0,
        statusEffects: Array.isArray(value.statusEffects) ? value.statusEffects.filter(isRecord) : [],
    };
};

const isSanitizableEntityRecord = (value: unknown): value is Record<string, unknown> =>
    isRecord(value)
    && typeof value.id === "string"
    && value.id.length > 0
    && typeof value.name === "string"
    && value.name.length > 0
    && isValidEntityClass(value.class);

export const normalizeHeroProgressionToCurrentCurve = (value: unknown): unknown => {
    if (!isRecord(value) || value.isEnemy === true || typeof value.level !== "number" || !Number.isFinite(value.level) || value.level < 1) {
        return value;
    }

    const normalizedExpToNext = getExpRequirement(value.level);
    const savedExp = getDecimalValue(value.exp);
    const savedExpToNext = getDecimalValue(value.expToNext);

    if (!savedExp || !savedExpToNext || savedExpToNext.lte(0)) {
        return {
            ...value,
            expToNext: normalizedExpToNext.toString(),
        };
    }

    const progressRatio = Decimal.max(0, Decimal.min(1, savedExp.div(savedExpToNext)));
    let normalizedExp = normalizedExpToNext.times(progressRatio).floor();

    if (normalizedExp.gte(normalizedExpToNext)) {
        normalizedExp = Decimal.max(0, normalizedExpToNext.minus(1));
    }

    return {
        ...value,
        exp: normalizedExp.toString(),
        expToNext: normalizedExpToNext.toString(),
    };
};

export const sanitizeEntityArray = (value: unknown) =>
    Array.isArray(value)
        ? value.filter(isSanitizableEntityRecord).map(sanitizeMigratedEntity)
        : value;

export const toPartialGameState = (value: unknown): Partial<GameState> => {
    if (!isRecord(value)) {
        throw new Error("Save data must be a JSON object.");
    }

    const candidate: Partial<GameState> = {};

    if (Array.isArray(value.party)) {
        candidate.party = sanitizeEntityArray(value.party) as GameState["party"];
    }

    if (Array.isArray(value.enemies)) {
        candidate.enemies = sanitizeEntityArray(value.enemies) as GameState["enemies"];
    }

    const goldValue = getDecimalValue(value.gold);
    if (goldValue) {
        candidate.gold = goldValue;
    }

    if (typeof value.floor === "number" && Number.isFinite(value.floor) && value.floor >= 1) {
        candidate.floor = value.floor;
    }

    if (typeof value.autoFight === "boolean") {
        candidate.autoFight = value.autoFight;
    }

    if (typeof value.autoAdvance === "boolean") {
        candidate.autoAdvance = value.autoAdvance;
    }

    if (Array.isArray(value.combatLog) && value.combatLog.every((entry) => typeof entry === "string")) {
        candidate.combatLog = value.combatLog;
    }

    if (typeof value.currentRegionId === "string" && isKnownRegionId(value.currentRegionId)) {
        candidate.currentRegionId = value.currentRegionId;
    }

    if (typeof value.currentRegionFloor === "number" && Number.isFinite(value.currentRegionFloor) && value.currentRegionFloor >= 1) {
        candidate.currentRegionFloor = value.currentRegionFloor;
    }

    if (isRecord(value.regionProgress)) {
        candidate.regionProgress = sanitizeRegionProgress(value.regionProgress, value.highestFloorCleared);
    }

    if (typeof value.highestRegionFloorCleared === "number" && Number.isFinite(value.highestRegionFloorCleared) && value.highestRegionFloorCleared >= 0) {
        candidate.highestRegionFloorCleared = value.highestRegionFloorCleared;
    }

    if (isRecord(value.metaUpgrades)) {
        const metaUpgrades: GameState["metaUpgrades"] = {
            training: toNonNegativeFiniteNumber(value.metaUpgrades.training, 0),
            fortification: toNonNegativeFiniteNumber(value.metaUpgrades.fortification, 0),
        };
        candidate.metaUpgrades = metaUpgrades;
    }

    if (typeof value.partyCapacity === "number" && Number.isFinite(value.partyCapacity) && value.partyCapacity >= 1) {
        candidate.partyCapacity = value.partyCapacity;
    }

    if (typeof value.maxPartySize === "number" && Number.isFinite(value.maxPartySize) && value.maxPartySize >= 1) {
        candidate.maxPartySize = value.maxPartySize;
    }

    if (typeof value.highestFloorCleared === "number" && Number.isFinite(value.highestFloorCleared) && value.highestFloorCleared >= 0) {
        candidate.highestFloorCleared = value.highestFloorCleared;
    }

    if (value.activeSection === "dungeon" || value.activeSection === "shop" || value.activeSection === "party") {
        candidate.activeSection = value.activeSection;
    }

    const heroSoulsValue = getDecimalValue(value.heroSouls);
    if (heroSoulsValue) {
        candidate.heroSouls = heroSoulsValue;
    }

    if (isRecord(value.prestigeUpgrades)) {
        const prestigeUpgrades: GameState["prestigeUpgrades"] = {
            costReducer: toNonNegativeFiniteNumber(value.prestigeUpgrades.costReducer, 0),
            hpMultiplier: toNonNegativeFiniteNumber(value.prestigeUpgrades.hpMultiplier, 0),
            gameSpeed: toNonNegativeFiniteNumber(value.prestigeUpgrades.gameSpeed, 0),
            xpMultiplier: toNonNegativeFiniteNumber(value.prestigeUpgrades.xpMultiplier, 0),
        };
        candidate.prestigeUpgrades = prestigeUpgrades;
    }

    if (isRecord(value.talentProgression)) {
        candidate.talentProgression = sanitizeTalentProgression(value.talentProgression);
    }

    if (isRecord(value.equipmentProgression)) {
        candidate.equipmentProgression = sanitizeEquipmentProgression(value.equipmentProgression);
    }

    return candidate;
};
