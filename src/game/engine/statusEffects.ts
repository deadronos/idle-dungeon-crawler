import Decimal from "decimal.js";

import { GAME_TICK_RATE, STATUS_EFFECT_CONFIG } from "../config/balanceConfig";
import { getStatusEffectName, type DamageElement, type Entity, type StatusEffect, type StatusEffectKey } from "../entity";
import type { CombatEventStatusPhase } from "../store/types";
import { type SecureRandomSource } from "../../utils/random";

export const MIN_STATUS_APPLICATION_CHANCE = STATUS_EFFECT_CONFIG.MIN_APPLICATION_CHANCE;
export const MAX_STATUS_APPLICATION_CHANCE = STATUS_EFFECT_CONFIG.MAX_APPLICATION_CHANCE;
export const STATUS_APPLICATION_SCALE = STATUS_EFFECT_CONFIG.APPLICATION_SCALE;
export const BURN_BASE_CHANCE = STATUS_EFFECT_CONFIG.BURN.BASE_CHANCE;
export const BURN_DURATION_TICKS = STATUS_EFFECT_CONFIG.BURN.DURATION_TICKS;
export const BURN_TICK_DAMAGE_MULTIPLIER = STATUS_EFFECT_CONFIG.BURN.TICK_DAMAGE_MULTIPLIER;
export const BURN_MAX_STACKS = STATUS_EFFECT_CONFIG.BURN.MAX_STACKS;
export const SLOW_BASE_CHANCE = STATUS_EFFECT_CONFIG.SLOW.BASE_CHANCE;
export const SLOW_DURATION_TICKS = STATUS_EFFECT_CONFIG.SLOW.DURATION_TICKS;
export const SLOW_ATB_REDUCTION = STATUS_EFFECT_CONFIG.SLOW.ATB_REDUCTION;
export const WEAKEN_BASE_CHANCE = STATUS_EFFECT_CONFIG.WEAKEN.BASE_CHANCE;
export const WEAKEN_DURATION_TICKS = STATUS_EFFECT_CONFIG.WEAKEN.DURATION_TICKS;
export const WEAKEN_DAMAGE_REDUCTION = STATUS_EFFECT_CONFIG.WEAKEN.DAMAGE_REDUCTION;
export const REGEN_DURATION_TICKS = STATUS_EFFECT_CONFIG.REGEN.DURATION_TICKS;
export const REGEN_TICK_HEAL_MULTIPLIER = STATUS_EFFECT_CONFIG.REGEN.TICK_HEAL_MULTIPLIER;
export const HEX_BASE_CHANCE = STATUS_EFFECT_CONFIG.HEX.BASE_CHANCE;
export const HEX_DURATION_TICKS = STATUS_EFFECT_CONFIG.HEX.DURATION_TICKS;
export const HEX_HEALING_REDUCTION = STATUS_EFFECT_CONFIG.HEX.HEALING_REDUCTION;
export const BLIND_BASE_CHANCE = STATUS_EFFECT_CONFIG.BLIND.BASE_CHANCE;
export const BLIND_DURATION_TICKS = STATUS_EFFECT_CONFIG.BLIND.DURATION_TICKS;
export const BLIND_ACCURACY_REDUCTION = STATUS_EFFECT_CONFIG.BLIND.ACCURACY_REDUCTION;

interface StatusEventContext {
    target: Entity;
    statusKey: StatusEffectKey;
    statusPhase: CombatEventStatusPhase;
    text: string;
    amount?: string;
}

type RandomSourceLike = SecureRandomSource;

const clampChance = (min: number, max: number, value: number) => Math.max(min, Math.min(max, value));

export const getStatusPotency = (entity: Entity, key: StatusEffectKey) => {
    let highestPotency = 0;
    for (const statusEffect of entity.statusEffects) {
        if (statusEffect.key === key) {
            if (statusEffect.potency > highestPotency) {
                highestPotency = statusEffect.potency;
            }
        }
    }
    return highestPotency;
};

export const getDamageOutputMultiplier = (entity: Entity) => {
    return Math.max(0, 1 - getStatusPotency(entity, "weaken"));
};

export const getHealingMultiplier = (entity: Entity) => {
    return Math.max(0, 1 - getStatusPotency(entity, "hex"));
};

export const getStatusConfig = (key: StatusEffectKey): Omit<StatusEffect, "sourceId"> => {
    switch (key) {
        case "burn":
            return {
                key,
                polarity: "debuff",
                remainingTicks: BURN_DURATION_TICKS,
                stacks: 1,
                maxStacks: BURN_MAX_STACKS,
                potency: BURN_TICK_DAMAGE_MULTIPLIER,
            };
        case "slow":
            return {
                key,
                polarity: "debuff",
                remainingTicks: SLOW_DURATION_TICKS,
                stacks: 1,
                maxStacks: 1,
                potency: SLOW_ATB_REDUCTION,
            };
        case "weaken":
            return {
                key,
                polarity: "debuff",
                remainingTicks: WEAKEN_DURATION_TICKS,
                stacks: 1,
                maxStacks: 1,
                potency: WEAKEN_DAMAGE_REDUCTION,
            };
        case "regen":
            return {
                key,
                polarity: "buff",
                remainingTicks: REGEN_DURATION_TICKS,
                stacks: 1,
                maxStacks: 1,
                potency: REGEN_TICK_HEAL_MULTIPLIER,
            };
        case "hex":
            return {
                key,
                polarity: "debuff",
                remainingTicks: HEX_DURATION_TICKS,
                stacks: 1,
                maxStacks: 1,
                potency: HEX_HEALING_REDUCTION,
            };
        case "blind":
            return {
                key,
                polarity: "debuff",
                remainingTicks: BLIND_DURATION_TICKS,
                stacks: 1,
                maxStacks: 1,
                potency: BLIND_ACCURACY_REDUCTION,
            };
        default:
            return {
                key,
                polarity: "debuff",
                remainingTicks: GAME_TICK_RATE,
                stacks: 1,
                maxStacks: 1,
                potency: 0,
            };
    }
};

export const getStatusKeyForElement = (damageElement: DamageElement): StatusEffectKey | null => {
    switch (damageElement) {
        case "fire":
            return "burn";
        case "water":
            return "slow";
        case "earth":
            return "weaken";
        case "shadow":
            return "hex";
        case "light":
            return "blind";
        default:
            return null;
    }
};

export const getStatusBaseChance = (statusKey: StatusEffectKey) => {
    switch (statusKey) {
        case "burn":
            return BURN_BASE_CHANCE;
        case "slow":
            return SLOW_BASE_CHANCE;
        case "weaken":
            return WEAKEN_BASE_CHANCE;
        case "hex":
            return HEX_BASE_CHANCE;
        case "blind":
            return BLIND_BASE_CHANCE;
        default:
            return SLOW_BASE_CHANCE;
    }
};

export const getStatusApplicationChance = (attacker: Entity, defender: Entity, baseChance: number) =>
    clampChance(
        MIN_STATUS_APPLICATION_CHANCE,
        MAX_STATUS_APPLICATION_CHANCE,
        baseChance + ((attacker.elementalPenetration - defender.tenacity) * STATUS_APPLICATION_SCALE),
    );

export const getCleanseableStatusEffect = (target: Entity) => {
    let firstDebuff: StatusEffect | undefined;
    for (const statusEffect of target.statusEffects) {
        if (statusEffect.key === "hex") {
            return statusEffect;
        }
        if (!firstDebuff && statusEffect.polarity === "debuff") {
            firstDebuff = statusEffect;
        }
    }
    return firstDebuff;
};

export const cleanseStatusEffect = (
    target: Entity,
    statusEffect: StatusEffect,
    queueStatusEvent: (event: StatusEventContext) => void,
    addLogMessage: (message: string) => void,
) => {
    target.statusEffects = target.statusEffects.filter((activeStatus) => activeStatus !== statusEffect);
    queueStatusEvent({
        target,
        statusKey: statusEffect.key,
        statusPhase: "cleanse",
        text: `${getStatusEffectName(statusEffect.key)} cleansed`,
    });
    addLogMessage(`${target.name}'s ${getStatusEffectName(statusEffect.key)} is cleansed.`);
};

export const applyStatusEffect = (
    source: Entity,
    target: Entity,
    statusKey: StatusEffectKey,
    randomSource: RandomSourceLike,
    queueStatusEvent: (event: StatusEventContext) => void,
    addLogMessage: (message: string) => void,
) => {
    const applyChance = getStatusApplicationChance(source, target, getStatusBaseChance(statusKey));
    if (randomSource.next() >= applyChance) {
        return;
    }

    const existingEffect = target.statusEffects.find((statusEffect) => statusEffect.key === statusKey);
    const nextStatusEffect: StatusEffect = {
        ...getStatusConfig(statusKey),
        sourceId: source.id,
        potency: statusKey === "burn"
            ? source.magicDamage.times(BURN_TICK_DAMAGE_MULTIPLIER).toNumber()
            : getStatusConfig(statusKey).potency,
    };

    if (existingEffect) {
        existingEffect.remainingTicks = nextStatusEffect.remainingTicks;
        if (statusKey === "burn") {
            const shouldAdoptSource = nextStatusEffect.potency >= existingEffect.potency;
            existingEffect.stacks = Math.min(existingEffect.maxStacks, existingEffect.stacks + 1);
            existingEffect.potency = Math.max(existingEffect.potency, nextStatusEffect.potency);
            if (shouldAdoptSource) {
                existingEffect.sourceId = source.id;
            }
        } else {
            if (nextStatusEffect.potency >= existingEffect.potency) {
                existingEffect.sourceId = source.id;
            }
            existingEffect.potency = Math.max(existingEffect.potency, nextStatusEffect.potency);
        }

        const statusLabel = existingEffect.key === "burn" && existingEffect.stacks > 1
            ? `${getStatusEffectName(existingEffect.key)} x${existingEffect.stacks}`
            : getStatusEffectName(existingEffect.key);
        queueStatusEvent({
            target,
            statusKey,
            statusPhase: "apply",
            text: statusLabel,
        });
        addLogMessage(`${target.name} is afflicted with ${statusLabel}.`);
        return;
    }

    target.statusEffects.push(nextStatusEffect);
    queueStatusEvent({
        target,
        statusKey,
        statusPhase: "apply",
        text: getStatusEffectName(statusKey),
    });
    addLogMessage(`${target.name} is afflicted with ${getStatusEffectName(statusKey)}.`);
};

export const processStatusEffects = (
    entity: Entity,
    queueStatusEvent: (event: StatusEventContext) => void,
    addLogMessage: (message: string) => void,
    handleDefeat: (target: Entity) => void,
) => {
    if (entity.currentHp.lte(0) || entity.statusEffects.length === 0) {
        return;
    }

    entity.statusEffects = entity.statusEffects.flatMap((statusEffect) => {
        const nextRemainingTicks = Math.max(0, statusEffect.remainingTicks - 1);
        const nextStatusEffect = { ...statusEffect, remainingTicks: nextRemainingTicks };

        if (statusEffect.key === "burn" && nextRemainingTicks % GAME_TICK_RATE === 0) {
            const burnDamage = Decimal.max(1, new Decimal(nextStatusEffect.potency).times(nextStatusEffect.stacks)).floor();
            entity.currentHp = Decimal.max(0, entity.currentHp.minus(burnDamage));
            queueStatusEvent({
                target: entity,
                statusKey: "burn",
                statusPhase: "tick",
                text: `${getStatusEffectName("burn")} -${burnDamage.toString()}`,
                amount: burnDamage.toString(),
            });
            addLogMessage(`${entity.name} suffers ${burnDamage.toString()} burn damage.`);
        }

        if (statusEffect.key === "regen" && nextRemainingTicks % GAME_TICK_RATE === 0) {
            const healAmount = Decimal.max(1, nextStatusEffect.potency).floor();
            entity.currentHp = Decimal.min(entity.maxHp, entity.currentHp.plus(healAmount));
            queueStatusEvent({
                target: entity,
                statusKey: "regen",
                statusPhase: "tick",
                text: `${getStatusEffectName("regen")} +${healAmount.toString()}`,
                amount: healAmount.toString(),
            });
            addLogMessage(`${entity.name} regenerates ${healAmount.toString()} HP.`);
        }

        if (nextRemainingTicks <= 0 || entity.currentHp.lte(0)) {
            queueStatusEvent({
                target: entity,
                statusKey: statusEffect.key,
                statusPhase: "expire",
                text: `${getStatusEffectName(statusEffect.key)} fades`,
            });
            addLogMessage(`${entity.name}'s ${getStatusEffectName(statusEffect.key)} fades.`);
            return [];
        }

        return [nextStatusEffect];
    });

    if (entity.currentHp.lte(0)) {
        handleDefeat(entity);
    }
};
