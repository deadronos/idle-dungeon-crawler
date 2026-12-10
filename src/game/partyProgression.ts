import Decimal from "decimal.js";

import { PARTY_PROGRESSION_CONFIG, PRESTIGE_CONFIG } from "./config/balanceConfig";
import { HERO_CLASSES } from "./entity";
import type { HeroClass } from "./entity";

export interface PartySlotUnlock {
    capacity: number;
    milestoneFloor: number;
    cost: number;
}

export const MAX_PARTY_SIZE = PARTY_PROGRESSION_CONFIG.MAX_PARTY_SIZE;

export const RECRUITABLE_CLASSES: HeroClass[] = HERO_CLASSES;

export const PARTY_SLOT_UNLOCKS: PartySlotUnlock[] = PARTY_PROGRESSION_CONFIG.SLOT_UNLOCKS.map((unlock) => ({ ...unlock }));

const RECRUIT_COSTS_BY_PARTY_SIZE: Record<number, number> = PARTY_PROGRESSION_CONFIG.RECRUIT_COSTS_BY_PARTY_SIZE;

export const getNextPartySlotUnlock = (partyCapacity: number): PartySlotUnlock | null => {
    return PARTY_SLOT_UNLOCKS.find((unlock) => unlock.capacity === partyCapacity + 1) ?? null;
};

export const getPartySlotUnlockCost = (partyCapacity: number): Decimal | null => {
    const nextUnlock = getNextPartySlotUnlock(partyCapacity);
    return nextUnlock ? new Decimal(nextUnlock.cost) : null;
};

export const getRecruitCost = (partySize: number): Decimal => {
    return new Decimal(RECRUIT_COSTS_BY_PARTY_SIZE[partySize] ?? 0);
};

export const canUnlockPartySlot = (partyCapacity: number, highestFloorCleared: number): boolean => {
    const nextUnlock = getNextPartySlotUnlock(partyCapacity);
    return nextUnlock ? highestFloorCleared >= nextUnlock.milestoneFloor : false;
};

export const getRetirementHeroSoulReward = (heroLevel: number): number =>
    Math.floor(heroLevel / PRESTIGE_CONFIG.RETIREMENT_LEVEL_STEP) * PRESTIGE_CONFIG.RETIREMENT_SOULS_PER_STEP;
