import Decimal from "decimal.js";

import { getHeroClassTemplate } from "../classTemplates";
import { ENEMY_AI_CONFIG } from "../config/balanceConfig";
import { type SecureRandomSource } from "../../utils/random";
import { inferEnemyArchetype, type DamageElement, type EnemyArchetype, type Entity } from "../entity";
import { getHeroBuildProfile, type HeroBuildState } from "../heroBuilds";

const {
    BRUISER_DAMAGE_MULTIPLIER,
    SKIRMISHER_CRIT_BONUS,
    CASTER_DAMAGE_MULTIPLIER,
    SUPPORT_HEAL_THRESHOLD,
    SUPPORT_HEAL_MULTIPLIER,
    SUPPORT_GUARD_REDUCTION,
    SUPPORT_HEX_DAMAGE_MULTIPLIER,
    BOSS_PHASE_SWITCH_THRESHOLD,
    BOSS_MELEE_DAMAGE_MULTIPLIER,
    BOSS_SPELL_DAMAGE_MULTIPLIER,
} = ENEMY_AI_CONFIG;

export type DeliveryType = "melee" | "ranged" | "spell";

export interface DamageAction {
    name: string;
    damage: Decimal;
    damageElement: DamageElement;
    deliveryType: DeliveryType;
    critChance: number;
    canDodge: boolean;
    canParry: boolean;
}

export interface SupportAction {
    type: "heal" | "guard";
    name: string;
    target: Entity;
}

export const getHpRatio = (entity: Entity) => entity.currentHp.div(entity.maxHp).toNumber();

export const getLowestHpRatioTarget = (entities: Entity[]) => {
    let best = entities[0];
    if (!best) {
        return undefined;
    }

    let bestRatio = getHpRatio(best);
    for (let index = 1; index < entities.length; index += 1) {
        const candidate = entities[index];
        const candidateRatio = getHpRatio(candidate);
        if (candidateRatio < bestRatio) {
            best = candidate;
            bestRatio = candidateRatio;
        }
    }

    return best;
};

const getHighestCurrentHpTarget = (entities: Entity[]) => {
    let best = entities[0];
    if (!best) {
        return undefined;
    }

    for (let index = 1; index < entities.length; index += 1) {
        const candidate = entities[index];
        if (candidate.currentHp.gt(best.currentHp)) {
            best = candidate;
        }
    }

    return best;
};

const getLowestCurrentHpTarget = (entities: Entity[]) => {
    let best = entities[0];
    if (!best) {
        return undefined;
    }

    for (let index = 1; index < entities.length; index += 1) {
        const candidate = entities[index];
        if (candidate.currentHp.lt(best.currentHp)) {
            best = candidate;
        }
    }

    return best;
};

const getThreatRating = (entity: Entity) => entity.physicalDamage.plus(entity.magicDamage).toNumber();

const getHighestThreatTarget = (entities: Entity[]) => {
    let best = entities[0];
    if (!best) {
        return undefined;
    }

    let bestThreat = getThreatRating(best);
    for (let index = 1; index < entities.length; index += 1) {
        const candidate = entities[index];
        const candidateThreat = getThreatRating(candidate);
        if (candidateThreat > bestThreat) {
            best = candidate;
            bestThreat = candidateThreat;
        }
    }

    return best;
};

const getLowestResistanceTarget = (entities: Entity[], damageElement: DamageElement) => {
    if (damageElement === "physical") {
        return getLowestCurrentHpTarget(entities);
    }

    let best = entities[0];
    if (!best) {
        return undefined;
    }

    let bestResistance = best.resistances[damageElement];
    for (let index = 1; index < entities.length; index += 1) {
        const candidate = entities[index];
        const candidateResistance = candidate.resistances[damageElement];
        if (candidateResistance < bestResistance) {
            best = candidate;
            bestResistance = candidateResistance;
        }
    }

    return best;
};

const getEnemyDamageAction = (entity: Entity, archetype: EnemyArchetype): DamageAction => {
    switch (archetype) {
        case "Bruiser":
            return {
                name: "Crushing Blow",
                damage: entity.physicalDamage.times(BRUISER_DAMAGE_MULTIPLIER),
                damageElement: "physical",
                deliveryType: "melee",
                critChance: entity.critChance,
                canDodge: true,
                canParry: true,
            };
        case "Skirmisher":
            return {
                name: "Harrying Shot",
                damage: entity.physicalDamage,
                damageElement: "physical",
                deliveryType: "ranged",
                critChance: Math.min(1, entity.critChance + SKIRMISHER_CRIT_BONUS),
                canDodge: true,
                canParry: false,
            };
        case "Caster":
            return {
                name: `${entity.enemyElement ? `${entity.enemyElement[0].toUpperCase()}${entity.enemyElement.slice(1)} ` : ""}Bolt`,
                damage: entity.magicDamage.times(CASTER_DAMAGE_MULTIPLIER),
                damageElement: entity.enemyElement ?? "shadow",
                deliveryType: "spell",
                critChance: entity.critChance,
                canDodge: true,
                canParry: false,
            };
        case "Support":
            return {
                name: "Suppressing Hex",
                damage: entity.magicDamage.times(SUPPORT_HEX_DAMAGE_MULTIPLIER),
                damageElement: "shadow",
                deliveryType: "spell",
                critChance: entity.critChance,
                canDodge: true,
                canParry: false,
            };
        case "Boss":
            if (getHpRatio(entity) <= BOSS_PHASE_SWITCH_THRESHOLD) {
                return {
                    name: "Ruin Bolt",
                    damage: entity.magicDamage.times(BOSS_SPELL_DAMAGE_MULTIPLIER),
                    damageElement: entity.enemyElement ?? "shadow",
                    deliveryType: "spell",
                    critChance: entity.critChance,
                    canDodge: true,
                    canParry: false,
                };
            }

            return {
                name: "Overlord Strike",
                damage: entity.physicalDamage.times(BOSS_MELEE_DAMAGE_MULTIPLIER),
                damageElement: "physical",
                deliveryType: "melee",
                critChance: entity.critChance,
                canDodge: true,
                canParry: true,
            };
        default:
            return {
                name: "Attack",
                damage: entity.physicalDamage,
                damageElement: "physical",
                deliveryType: "melee",
                critChance: entity.critChance,
                canDodge: true,
                canParry: true,
            };
    }
};

export const getEnemySupportAction = (entity: Entity, allies: Entity[]): SupportAction | null => {
    const healTarget = getLowestHpRatioTarget(allies.filter((ally) => ally.currentHp.lt(ally.maxHp)));
    if (healTarget && getHpRatio(healTarget) < SUPPORT_HEAL_THRESHOLD) {
        return {
            type: "heal",
            name: "Mend Ally",
            target: healTarget,
        };
    }

    const protectTarget = getHighestThreatTarget(allies.filter((ally) => ally.id !== entity.id && ally.guardStacks <= 0));
    if (protectTarget) {
        return {
            type: "guard",
            name: "Ward Ally",
            target: protectTarget,
        };
    }

    return null;
};

export const selectTarget = (entity: Entity, targets: Entity[], action: DamageAction, randomSource: SecureRandomSource) => {
    if (!entity.isEnemy) {
        return targets[Math.floor(randomSource.next() * targets.length)];
    }

    switch (inferEnemyArchetype(entity)) {
        case "Bruiser":
            return getHighestCurrentHpTarget(targets) ?? targets[0];
        case "Skirmisher":
            return getLowestCurrentHpTarget(targets) ?? targets[0];
        case "Caster":
            return getLowestResistanceTarget(targets, action.damageElement) ?? targets[0];
        case "Support":
            return getHighestThreatTarget(targets) ?? targets[0];
        case "Boss":
            if (action.deliveryType === "spell") {
                return getLowestResistanceTarget(targets, action.damageElement) ?? targets[0];
            }

            return getHighestCurrentHpTarget(targets) ?? targets[0];
        default:
            return targets[Math.floor(randomSource.next() * targets.length)];
    }
};

export const getDamageAction = (entity: Entity, buildState?: HeroBuildState): DamageAction => {
    if (entity.isEnemy) {
        return getEnemyDamageAction(entity, inferEnemyArchetype(entity) ?? "Bruiser");
    }

    const heroTemplate = getHeroClassTemplate(entity.class);
    const buildProfile = getHeroBuildProfile(entity, buildState);
    const basicAction = heroTemplate.combatProfile.basicAction;
    let action: DamageAction = {
        name: basicAction.name,
        damage: basicAction.damageStat === "magicDamage" ? entity.magicDamage : entity.physicalDamage,
        damageElement: basicAction.damageElement,
        deliveryType: basicAction.deliveryType,
        critChance: entity.critChance,
        canDodge: true,
        canParry: basicAction.canParry,
    };

    switch (heroTemplate.actionPackage.id) {
        case "warrior": {
            const specialAttack = heroTemplate.actionPackage.specialAttack;
            const specialAttackCost = Math.max(0, (specialAttack?.cost ?? 0) + buildProfile.effects.specialAttackCostDelta);
            if (specialAttack && entity.currentResource.gte(specialAttackCost)) {
                entity.currentResource = entity.currentResource.minus(specialAttackCost);
                action = {
                    ...action,
                    name: specialAttack.name,
                    damage: entity.physicalDamage.times(specialAttack.damageMultiplier + buildProfile.effects.specialAttackDamageMultiplierBonus),
                    canParry: specialAttack.canParry,
                };
            }
            break;
        }
        case "archer": {
            const specialAttack = heroTemplate.actionPackage.specialAttack;
            const specialAttackCost = Math.max(0, (specialAttack?.cost ?? 0) + buildProfile.effects.specialAttackCostDelta);
            if (specialAttack && entity.currentResource.gte(specialAttackCost)) {
                entity.currentResource = entity.currentResource.minus(specialAttackCost);
                action = {
                    ...action,
                    name: specialAttack.name,
                    damage: entity.physicalDamage.times(specialAttack.damageMultiplier + buildProfile.effects.specialAttackDamageMultiplierBonus),
                    critChance: Math.min(
                        1,
                        entity.critChance
                            + (specialAttack.critChanceBonus ?? 0)
                            + buildProfile.effects.specialAttackCritChanceBonus,
                    ),
                    canParry: specialAttack.canParry,
                };
            }
            break;
        }
        default:
            break;
    }

    if (action.deliveryType === "ranged" && action.damageElement === "physical") {
        action.canParry = false;
    }

    return action;
};

export { SUPPORT_GUARD_REDUCTION, SUPPORT_HEAL_MULTIPLIER };
