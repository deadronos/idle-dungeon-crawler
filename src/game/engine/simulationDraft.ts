import Decimal from "decimal.js";

import { getEnemyElementForEncounter, inferEnemyArchetype, type Entity } from "../entity";
import type { HeroBuildState } from "../heroBuilds";
import type { GameState } from "../store/types";

export type ImmediateSimulationOutcome = "running" | "paused" | "victory" | "party-wipe";

const hasActiveSkillBanners = (entities: GameState["party"] | GameState["enemies"]) => entities.some((entity) => entity.activeSkillTicks > 0);
const hasLivingEntities = (entities: GameState["party"] | GameState["enemies"]) => entities.some((entity) => entity.currentHp.gt(0));
const toDecimal = (value: Decimal.Value) => (Decimal.isDecimal(value) ? value : new Decimal(value));

export const hasPendingSimulationVisuals = (state: Pick<GameState, "combatEvents" | "party" | "enemies">) => {
    return state.combatEvents.length > 0 || hasActiveSkillBanners(state.party) || hasActiveSkillBanners(state.enemies);
};

export const getImmediateSimulationOutcome = (
    state: Pick<GameState, "party" | "enemies" | "autoFight">,
): ImmediateSimulationOutcome => {
    if (!hasLivingEntities(state.party)) {
        return "party-wipe";
    }

    if (!hasLivingEntities(state.enemies)) {
        return "victory";
    }

    if (!state.autoFight) {
        return "paused";
    }

    return "running";
};

export const createSimulationBuildState = (
    state: Pick<GameState, "talentProgression" | "equipmentProgression">,
): HeroBuildState => ({
    talentProgression: state.talentProgression,
    equipmentProgression: state.equipmentProgression,
});

const cloneSimulationEntity = (entity: Entity): Entity => {
    const enemyArchetype = entity.isEnemy ? (entity.enemyArchetype ?? inferEnemyArchetype(entity)) : undefined;
    const enemyElement = enemyArchetype === "Caster" || enemyArchetype === "Boss"
        ? (entity.enemyElement ?? getEnemyElementForEncounter(entity.level))
        : null;

    return {
        ...entity,
        enemyArchetype,
        enemyElement,
        exp: toDecimal(entity.exp),
        expToNext: toDecimal(entity.expToNext),
        attributes: entity.attributes,
        maxHp: toDecimal(entity.maxHp),
        currentHp: toDecimal(entity.currentHp),
        maxResource: toDecimal(entity.maxResource),
        currentResource: toDecimal(entity.currentResource),
        armor: toDecimal(entity.armor),
        physicalDamage: toDecimal(entity.physicalDamage),
        magicDamage: toDecimal(entity.magicDamage),
        accuracyRating: entity.accuracyRating ?? 0,
        evasionRating: entity.evasionRating ?? 0,
        parryRating: entity.parryRating ?? 0,
        armorPenetration: entity.armorPenetration ?? 0,
        elementalPenetration: entity.elementalPenetration ?? 0,
        tenacity: entity.tenacity ?? 0,
        resistances: entity.resistances,
        activeSkill: entity.activeSkill,
        activeSkillTicks: entity.activeSkillTicks,
        guardStacks: entity.guardStacks ?? 0,
        statusEffects: entity.statusEffects?.length
            ? entity.statusEffects.map((statusEffect) => ({ ...statusEffect }))
            : [],
    };
};

// Keep unmutated slices (combatLog, metaUpgrades, talentProgression, equipmentProgression)
// reference-stable per tick so store selectors and memoized build caches avoid unnecessary churn.
export const createSimulationDraft = (state: GameState): GameState => ({
    ...state,
    party: state.party.map(cloneSimulationEntity),
    enemies: state.enemies.map(cloneSimulationEntity),
});
