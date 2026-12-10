import Decimal from "decimal.js";

import {
  ARMOR_CONFIG,
  ATB_CONFIG,
  BASE_STATS,
  CRIT_CONFIG,
  DERIVED_STAT_MULTIPLIERS,
  HIT_CHANCE_CONFIG,
  PARRY_CONFIG,
  PENETRATION_CONFIG,
  RATING_ATTRIBUTE_MULTIPLIERS,
  RESISTANCE_CONFIG,
  TENACITY_CONFIG,
} from "../config/balanceConfig";

const DECIMAL_ONE = new Decimal(1);
const DECIMAL_HUNDRED = new Decimal(100);

/**
 * Combat Formulas - Centralized location for all combat calculations
 *
 * Constants are owned by `src/game/config/combatBalance.ts` and re-exported
 * here for backward compatibility.
 */

export {
  ARMOR_CONFIG,
  ATB_CONFIG,
  BASE_STATS,
  CRIT_CONFIG,
  DERIVED_STAT_MULTIPLIERS,
  HIT_CHANCE_CONFIG,
  PARRY_CONFIG,
  PENETRATION_CONFIG,
  RATING_ATTRIBUTE_MULTIPLIERS,
  RESISTANCE_CONFIG,
  TENACITY_CONFIG,
};

// ============================================================================
// Formula Functions
// ============================================================================

/**
 * Clamp a chance value between min and max
 */
export const clampChance = (min: number, max: number, value: number): number =>
  Math.max(min, Math.min(max, value));

/**
 * Calculate base critical hit chance from combat rating
 * Crit chance cannot go below 0 (negative ratings just mean 0 chance)
 */
export const calculateBaseCritChance = (critRating: number): number =>
  Math.max(0, CRIT_CONFIG.BASE_CHANCE + (critRating * CRIT_CONFIG.CHANCE_PER_RATING));

/**
 * Calculate critical hit damage multiplier
 */
export const calculateCritDamage = (
  baseMultiplier: number,
  critRating: number
): number =>
  baseMultiplier +
  Math.min(CRIT_CONFIG.MAX_BONUS_MULTIPLIER, critRating * CRIT_CONFIG.BONUS_PER_RATING);

/**
 * Calculate resistance value
 */
export const calculateResistance = (resolveRating: number): number =>
  Math.min(
    RESISTANCE_CONFIG.MAX,
    RESISTANCE_CONFIG.BASE + (resolveRating * RESISTANCE_CONFIG.PER_RESOLVE)
  );

/**
 * Calculate physical hit chance
 */
export const calculatePhysicalHitChance = (
  attackerAccuracy: number,
  defenderEvasion: number
): number =>
  clampChance(
    HIT_CHANCE_CONFIG.PHYSICAL.MIN,
    HIT_CHANCE_CONFIG.PHYSICAL.MAX,
    HIT_CHANCE_CONFIG.PHYSICAL.BASE +
      (attackerAccuracy - defenderEvasion) *
        HIT_CHANCE_CONFIG.PHYSICAL.ACCURACY_DIFFERENCE_MULTIPLIER
  );

/**
 * Calculate spell hit chance
 */
export const calculateSpellHitChance = (
  attackerAccuracy: number,
  defenderEvasion: number,
  attackerInt: number,
  defenderWis: number
): number =>
  clampChance(
    HIT_CHANCE_CONFIG.SPELL.MIN,
    HIT_CHANCE_CONFIG.SPELL.MAX,
    HIT_CHANCE_CONFIG.SPELL.BASE +
      (attackerAccuracy - defenderEvasion) *
        HIT_CHANCE_CONFIG.SPELL.ACCURACY_DIFFERENCE_MULTIPLIER +
      (attackerInt - defenderWis) *
        HIT_CHANCE_CONFIG.SPELL.INT_WIS_DIFFERENCE_MULTIPLIER
  );

/**
 * Calculate parry chance
 */
export const calculateParryChance = (
  defenderParry: number,
  attackerAccuracy: number
): number =>
  clampChance(
    0,
    PARRY_CONFIG.MAX_CHANCE,
    PARRY_CONFIG.BASE_CHANCE +
      (defenderParry - attackerAccuracy * PARRY_CONFIG.ACCURACY_PENALTY_MULTIPLIER) *
        PARRY_CONFIG.RATING_MULTIPLIER
  );

/**
 * Calculate penetration reduction
 */
export const calculatePenetrationReduction = (penetration: number): number => {
  if (penetration <= 0) return 0;
  return Math.min(
    PENETRATION_CONFIG.MAX_REDUCTION,
    penetration / (penetration + PENETRATION_CONFIG.SOFTCAP)
  );
};

/**
 * Calculate tenacity reduction
 */
export const calculateTenacityReduction = (tenacity: number): number => {
  if (tenacity <= 0) return 0;
  return Math.min(
    TENACITY_CONFIG.MAX_REDUCTION,
    tenacity / (tenacity + TENACITY_CONFIG.SOFTCAP)
  );
};

/**
 * Apply physical damage mitigation
 */
export const applyPhysicalMitigation = (
  rawDamage: Decimal,
  armor: Decimal,
  armorPenetration = 0
): Decimal => {
  const reduction = calculatePenetrationReduction(armorPenetration);
  const effectiveArmor = armor.times(1 - reduction);
  const mitigatedDamage = rawDamage
    .times(DECIMAL_HUNDRED)
    .div(DECIMAL_HUNDRED.plus(effectiveArmor.times(ARMOR_CONFIG.MITIGATION_SCALE)));
  return Decimal.max(DECIMAL_ONE, mitigatedDamage);
};

/**
 * Apply elemental damage mitigation
 */
export const applyElementalMitigation = (
  rawDamage: Decimal,
  resistance: number,
  elementalPenetration = 0
): Decimal => {
  const reduction = calculatePenetrationReduction(elementalPenetration);
  const effectiveResistance = resistance * (1 - reduction);
  return Decimal.max(DECIMAL_ONE, rawDamage.times(1 - effectiveResistance));
};

/**
 * Calculate effective crit multiplier
 */
export const calculateEffectiveCritMultiplier = (
  critDamage: number,
  targetTenacity: number
): number => {
  const critBonus = Math.max(0, critDamage - 1);
  return 1 + critBonus * (1 - calculateTenacityReduction(targetTenacity));
};

/**
 * Calculate action progress per tick
 */
export const calculateActionProgressPerTick = (
  haste: number,
  gameSpeedLevel: number,
  slowEffect = 0
): number => {
  const hasteBonus = gameSpeedLevel * ATB_CONFIG.GAME_SPEED_BONUS_PER_LEVEL;
  const atbMultiplier = Math.max(ATB_CONFIG.SLOW_MIN_MULTIPLIER, 1 - slowEffect);
  return (ATB_CONFIG.BASE_RATE + haste * ATB_CONFIG.HASTE_RATE) * (1 + hasteBonus) * atbMultiplier;
};
