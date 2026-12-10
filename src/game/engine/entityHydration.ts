import Decimal from "decimal.js";

import { ENCOUNTER_CONFIG } from "../config/balanceConfig";
import {
    getEnemyElementForEncounter,
    inferEnemyArchetype,
    recalculateEntity,
    type Entity,
    type MetaUpgrades,
    type PrestigeUpgrades,
} from "../entity";
import type { HeroBuildState } from "../heroBuilds";

export const POST_VICTORY_HP_RECOVERY_RATIO = ENCOUNTER_CONFIG.POST_VICTORY_HP_RECOVERY_RATIO;

export const cloneEntity = (entity: Entity): Entity => ({
    ...entity,
    enemyArchetype: inferEnemyArchetype(entity),
    enemyElement: (() => {
        const archetype = inferEnemyArchetype(entity);
        if (archetype === "Caster" || archetype === "Boss") {
            return entity.enemyElement ?? getEnemyElementForEncounter(entity.level);
        }

        return null;
    })(),
    exp: new Decimal(entity.exp),
    expToNext: new Decimal(entity.expToNext),
    attributes: { ...entity.attributes },
    maxHp: new Decimal(entity.maxHp),
    currentHp: new Decimal(entity.currentHp),
    maxResource: new Decimal(entity.maxResource),
    currentResource: new Decimal(entity.currentResource),
    armor: new Decimal(entity.armor),
    physicalDamage: new Decimal(entity.physicalDamage),
    magicDamage: new Decimal(entity.magicDamage),
    accuracyRating: entity.accuracyRating ?? 0,
    evasionRating: entity.evasionRating ?? 0,
    parryRating: entity.parryRating ?? 0,
    armorPenetration: entity.armorPenetration ?? 0,
    elementalPenetration: entity.elementalPenetration ?? 0,
    tenacity: entity.tenacity ?? 0,
    resistances: { ...entity.resistances },
    activeSkill: entity.activeSkill,
    activeSkillTicks: entity.activeSkillTicks,
    guardStacks: entity.guardStacks ?? 0,
    statusEffects: (entity.statusEffects ?? []).map((statusEffect) => ({ ...statusEffect })),
});

export const clearEncounterState = (entity: Entity): Entity => ({
    ...cloneEntity(entity),
    activeSkill: null,
    activeSkillTicks: 0,
    guardStacks: 0,
    actionProgress: 0,
    statusEffects: [],
});

export const recoverHpAfterVictory = (entity: Entity): Entity => {
    const cleared = clearEncounterState(entity);

    if (cleared.currentHp.lte(0)) {
        return cleared;
    }

    const recoveredHp = cleared.maxHp.times(POST_VICTORY_HP_RECOVERY_RATIO);
    cleared.currentHp = Decimal.min(cleared.maxHp, cleared.currentHp.plus(recoveredHp));
    return cleared;
};

export const recalculateParty = (
    party: Entity[],
    upgrades: MetaUpgrades,
    prestigeUpgrades?: PrestigeUpgrades,
    buildState?: HeroBuildState,
): Entity[] => {
    return party.map((hero) => recalculateEntity(cloneEntity(hero), upgrades, prestigeUpgrades, buildState));
};

const hasValidCombatRatings = (entity: Partial<Entity>) => {
    return [
        entity.accuracyRating,
        entity.evasionRating,
        entity.parryRating,
        entity.armorPenetration,
        entity.elementalPenetration,
        entity.tenacity,
    ].every(
        (rating) => typeof rating === "number" && Number.isFinite(rating),
    );
};

export const hydrateEntity = (
    entity: Entity,
    upgrades: MetaUpgrades,
    prestigeUpgrades?: PrestigeUpgrades,
    buildState?: HeroBuildState,
) => {
    const cloned = cloneEntity(entity);

    if (hasValidCombatRatings(entity)) {
        return entity.isEnemy ? cloned : recalculateEntity(cloned, upgrades, prestigeUpgrades, buildState);
    }

    return recalculateEntity(cloned, upgrades, prestigeUpgrades, buildState);
};
