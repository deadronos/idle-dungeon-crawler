import type { Entity, HeroClass } from "../entity";

import { getHeroEquippedItems } from "./equipment";
import { getClassPassive } from "./passives";
import {
    createEmptyEffects,
    isPlayableHeroClass,
    mergeEffects,
    type HeroBuildProfile,
    type HeroBuildState,
    type RankedTalentDefinition,
    type ResolvedEquipmentItem,
} from "./shared";
import { getHeroUnlockedTalents } from "./talents";

const EMPTY_TALENTS: RankedTalentDefinition[] = [];
const EMPTY_EQUIPPED_ITEMS: ResolvedEquipmentItem[] = [];
const ENEMY_BUILD_PROFILE: HeroBuildProfile = {
    passive: null,
    talents: EMPTY_TALENTS,
    equippedItems: EMPTY_EQUIPPED_ITEMS,
    effects: createEmptyEffects(),
};

let profileCache = new WeakMap<
    RankedTalentDefinition[],
    WeakMap<ResolvedEquipmentItem[], Map<HeroClass, HeroBuildProfile>>
>();

export const __resetHeroBuildProfileCache = () => {
    profileCache = new WeakMap();
};

export const getHeroBuildProfile = (
    hero: Pick<Entity, "id" | "class" | "isEnemy">,
    buildState?: HeroBuildState,
): HeroBuildProfile => {
    if (hero.isEnemy || !isPlayableHeroClass(hero.class)) {
        return ENEMY_BUILD_PROFILE;
    }

    const heroClass = hero.class;
    const talents = buildState ? getHeroUnlockedTalents(hero, buildState.talentProgression) : EMPTY_TALENTS;
    const equippedItems = buildState ? getHeroEquippedItems(hero, buildState.equipmentProgression) : EMPTY_EQUIPPED_ITEMS;

    let byEquippedItems = profileCache.get(talents);
    if (!byEquippedItems) {
        byEquippedItems = new WeakMap();
        profileCache.set(talents, byEquippedItems);
    }

    let byClass = byEquippedItems.get(equippedItems);
    if (!byClass) {
        byClass = new Map<HeroClass, HeroBuildProfile>();
        byEquippedItems.set(equippedItems, byClass);
    }

    const cached = byClass.get(heroClass);
    if (cached) {
        return cached;
    }

    const passive = getClassPassive(heroClass);
    const effects = createEmptyEffects();

    mergeEffects(effects, passive.effects);
    talents.forEach((talent) => mergeEffects(effects, talent.effects));
    equippedItems.forEach((item) => mergeEffects(effects, item.effects));

    const profile: HeroBuildProfile = {
        passive,
        talents,
        equippedItems,
        effects,
    };

    byClass.set(heroClass, profile);
    return profile;
};
