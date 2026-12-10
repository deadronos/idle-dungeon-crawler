import Decimal from "decimal.js";
import type React from "react";

import {
    EQUIPMENT_SLOT_LABELS,
    getAvailableInventoryItemsForHero,
    getEquippedItemForSlot,
    getEquipmentOwnerId,
    getSlotLockedReason,
    getUnequippedInventoryItems,
    type EquipmentSlot,
} from "@/game/heroBuilds";
import {
    formatEquipmentTierRank,
    getEquipmentAffinitySummary,
    getNextInventoryCapacityUpgrade,
} from "@/game/equipmentProgression";
import type { Entity } from "@/game/entity";
import type { EquipmentProgressionState } from "@/game/store/types";
import { ActionButton, SectionHeader, SubCard } from "@/components/game-ui/primitives";
import { SLOT_ICON } from "@/components/party-view/constants";

export const EquipmentPanel: React.FC<{
    hero: Entity;
    equipmentProgression: EquipmentProgressionState;
    equipItem: (heroId: string, itemId: string) => void;
    unequipItem: (heroId: string, slot: EquipmentSlot) => void;
    sellInventoryItem: (itemInstanceId: string) => void;
    buyInventoryCapacityUpgrade: () => void;
    highestFloorCleared: number;
    gold: Decimal | string;
}> = ({
    hero,
    equipmentProgression,
    equipItem,
    unequipItem,
    sellInventoryItem,
    buyInventoryCapacityUpgrade,
    highestFloorCleared,
    gold,
}) => {
    const stashItems = getUnequippedInventoryItems(equipmentProgression, hero);
    const nextInventoryUpgrade = getNextInventoryCapacityUpgrade(equipmentProgression.inventoryCapacityLevel);
    const availableGold = gold instanceof Decimal ? gold : new Decimal(gold || 0);
    const canBuyInventoryUpgrade = Boolean(
        nextInventoryUpgrade
            && highestFloorCleared >= nextInventoryUpgrade.milestoneFloor
            && availableGold.gte(nextInventoryUpgrade.cost),
    );

    return (
        <div className="space-y-4">
            <SubCard tone="dark" className="p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <SectionHeader as="p" size="md" tone="slate">
                            Armory
                        </SectionHeader>
                        <p className="mt-1 text-xs tabular-nums text-slate-400">
                            Stash {equipmentProgression.inventoryItems.length}/{equipmentProgression.inventoryCapacity} • Tier {equipmentProgression.highestUnlockedEquipmentTier}
                        </p>
                    </div>
                    {nextInventoryUpgrade ? (
                        <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                            <div className="sm:text-right">
                                <SectionHeader as="p" size="sm" className="tracking-[0.18em]">
                                    Next bag upgrade
                                </SectionHeader>
                                <p className="text-xs tabular-nums text-slate-300">
                                    +6 slots at floor {nextInventoryUpgrade.milestoneFloor} for {nextInventoryUpgrade.cost}g
                                </p>
                            </div>
                            <ActionButton
                                size="sm"
                                variant="upgrade"
                                disabled={!canBuyInventoryUpgrade}
                                onClick={buyInventoryCapacityUpgrade}
                            >
                                Expand Stash
                            </ActionButton>
                        </div>
                    ) : (
                        <p className="text-xs font-semibold text-emerald-300">Inventory capacity maxed</p>
                    )}
                </div>
            </SubCard>

            <div className="space-y-2.5">
                {(Object.keys(EQUIPMENT_SLOT_LABELS) as EquipmentSlot[]).map((slot) => {
                    const equippedItem = getEquippedItemForSlot(hero, equipmentProgression, slot);
                    const inventoryItems = getAvailableInventoryItemsForHero(
                        hero,
                        equipmentProgression,
                        slot,
                    );

                    return (
                        <SubCard key={slot} tone="dark" className="p-3.5 space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                    {SLOT_ICON[slot]}
                                    <SectionHeader as="span" size="md" tone="slate">
                                        {EQUIPMENT_SLOT_LABELS[slot]}
                                    </SectionHeader>
                                </div>
                                {equippedItem && (
                                    <ActionButton
                                        size="xs"
                                        variant="ghost"
                                        onClick={() => unequipItem(hero.id, slot)}
                                    >
                                        Remove
                                    </ActionButton>
                                )}
                            </div>

                            <div>
                                <p className="text-sm font-bold text-slate-100">
                                    {equippedItem?.name ?? "Empty Slot"}
                                </p>
                                {equippedItem ? (
                                    <div className="mt-1 space-y-0.5">
                                        <p className="text-[10px] font-black uppercase tracking-[0.18em] text-amber-300 tabular-nums">
                                            {formatEquipmentTierRank(equippedItem)}
                                        </p>
                                        <p className="text-xs text-slate-400">{equippedItem.description}</p>
                                        <p className="text-[10px] text-slate-500">{getEquipmentAffinitySummary(equippedItem)}</p>
                                    </div>
                                ) : (
                                    <p className="mt-0.5 text-xs text-slate-500 italic">No item equipped yet.</p>
                                )}
                            </div>

                            {inventoryItems.length > 0 ? (
                                <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-800/70">
                                    {inventoryItems.map((item) => {
                                        const ownerId = getEquipmentOwnerId(item.id, equipmentProgression);
                                        const lockReason = getSlotLockedReason(
                                            hero,
                                            item,
                                            equipmentProgression,
                                            ownerId,
                                        );
                                        const isEquippedHere = equippedItem?.id === item.id;
                                        return (
                                            <ActionButton
                                                key={item.id}
                                                size="sm"
                                                variant={isEquippedHere ? "secondary" : "outline"}
                                                disabled={Boolean(lockReason) && !isEquippedHere}
                                                title={lockReason ?? `${item.description} • ${formatEquipmentTierRank(item)}`}
                                                onClick={() => equipItem(hero.id, item.id)}
                                                className={
                                                    isEquippedHere
                                                        ? "h-auto min-h-7 py-1 px-2.5 whitespace-normal text-left border-emerald-400/40 bg-emerald-500/15 text-emerald-100"
                                                        : "h-auto min-h-7 py-1 px-2.5 whitespace-normal text-left"
                                                }
                                            >
                                                {item.name} {formatEquipmentTierRank(item)}
                                                {ownerId && ownerId !== hero.id ? " (Busy)" : ""}
                                            </ActionButton>
                                        );
                                    })}
                                </div>
                            ) : (
                                !equippedItem && (
                                    <p className="text-xs text-slate-500 italic">No items available</p>
                                )
                            )}
                        </SubCard>
                    );
                })}
            </div>

            <SubCard tone="dark" className="p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                    <div>
                        <SectionHeader as="p" size="md" tone="slate">
                            Stash
                        </SectionHeader>
                        <p className="mt-1 text-xs text-slate-400">Unequipped gear available to this hero.</p>
                    </div>
                    <SectionHeader as="span" size="sm" className="font-semibold tracking-[0.18em] tabular-nums">
                        {stashItems.length} ready
                    </SectionHeader>
                </div>

                {stashItems.length > 0 ? (
                    <div className="space-y-2">
                        {stashItems.map((item) => (
                            <SubCard
                                key={item.id}
                                tone="subtle"
                                className="flex flex-col gap-2.5 p-3 sm:flex-row sm:items-center sm:justify-between"
                            >
                                <div className="min-w-0">
                                    <p className="text-sm font-bold text-slate-100">
                                        {item.name}{" "}
                                        <span className="text-amber-300 tabular-nums">{formatEquipmentTierRank(item)}</span>
                                    </p>
                                    <p className="mt-0.5 text-xs text-slate-400">{item.description}</p>
                                    <p className="mt-1 text-[10px] text-slate-500">{getEquipmentAffinitySummary(item)}</p>
                                </div>
                                <ActionButton
                                    size="sm"
                                    variant="outline"
                                    onClick={() => sellInventoryItem(item.id)}
                                    className="shrink-0 self-start sm:self-center text-amber-200 border-amber-400/30 hover:border-amber-300/60 hover:bg-amber-500/15"
                                >
                                    Sell {item.sellValue}g
                                </ActionButton>
                            </SubCard>
                        ))}
                    </div>
                ) : (
                    <p className="text-xs text-slate-500 italic">No unequipped items available for {hero.name}.</p>
                )}
            </SubCard>
        </div>
    );
};
