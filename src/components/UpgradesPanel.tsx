import React from "react";
import { Shield, Sword, UserPlus, Users } from "lucide-react";
import { useShallow } from "zustand/react/shallow";

import { ActionButton, GamePanel, UpgradeCard } from "@/components/game-ui/primitives";
import { getSanctumUpgradesViewModel } from "@/components/game-ui/viewModels";
import { CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RECRUITABLE_CLASSES } from "../game/partyProgression";
import { useGameStore } from "../game/store/gameStore";
import { formatNumber } from "../utils/format";

export const UpgradesPanel: React.FC = () => {
    const {
        gold,
        partyLength,
        partyCapacity,
        maxPartySize,
        highestFloorCleared,
        trainingLevel,
        fortificationLevel,
        costReducerLevel,
        buyTrainingUpgrade,
        buyFortificationUpgrade,
        unlockPartySlot,
        recruitHero,
    } = useGameStore(
        useShallow((state) => ({
            gold: state.gold,
            partyLength: state.party.length,
            partyCapacity: state.partyCapacity,
            maxPartySize: state.maxPartySize,
            highestFloorCleared: state.highestFloorCleared,
            trainingLevel: state.metaUpgrades.training,
            fortificationLevel: state.metaUpgrades.fortification,
            costReducerLevel: state.prestigeUpgrades.costReducer,
            buyTrainingUpgrade: state.buyTrainingUpgrade,
            buyFortificationUpgrade: state.buyFortificationUpgrade,
            unlockPartySlot: state.unlockPartySlot,
            recruitHero: state.recruitHero,
        })),
    );

    const {
        trainingCost,
        fortificationCost,
        nextSlotUnlock,
        recruitCost,
        canBuyTraining,
        canBuyFortification,
        hasOpenSlot,
        openSlotCount,
        canBuySlot,
        canRecruit,
    } = getSanctumUpgradesViewModel({
        gold,
        partyLength,
        partyCapacity,
        highestFloorCleared,
        trainingLevel,
        fortificationLevel,
        costReducerLevel,
    });

    const isFloorUnlocked = nextSlotUnlock
        ? highestFloorCleared >= nextSlotUnlock.milestoneFloor
        : true;

    return (
        <GamePanel tone="glass" className="w-full mt-3 shrink-0">
            <CardHeader className="pb-3 border-b border-slate-800/70">
                <CardTitle className="text-center text-lg font-black uppercase tracking-[0.22em] text-slate-100">
                    Sanctum Upgrades
                </CardTitle>
                <p className="text-center text-xs text-slate-400">
                    Spend gold on persistent upgrades, unlock new party slots, and recruit fresh adventurers.
                </p>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                <UpgradeCard
                    icon={<Sword size={16} className="text-amber-400 shrink-0" />}
                    title="Battle Drills"
                    description="Increase all hero damage by 10% per level."
                    badge={`Lv ${trainingLevel}`}
                    badgeClassName="text-amber-400"
                >
                    <ActionButton
                        disabled={!canBuyTraining}
                        onClick={buyTrainingUpgrade}
                        variant="upgrade"
                        className="w-full"
                    >
                        Upgrade ({formatNumber(trainingCost)} Gold)
                    </ActionButton>
                </UpgradeCard>

                <UpgradeCard
                    icon={<Shield size={16} className="text-sky-400 shrink-0" />}
                    title="Fortification"
                    description="Increase all hero armor by 10% per level."
                    badge={`Lv ${fortificationLevel}`}
                    badgeClassName="text-sky-300"
                >
                    <ActionButton
                        disabled={!canBuyFortification}
                        onClick={buyFortificationUpgrade}
                        variant="upgrade-secondary"
                        className="w-full"
                    >
                        Upgrade ({formatNumber(fortificationCost)} Gold)
                    </ActionButton>
                </UpgradeCard>

                <UpgradeCard
                    icon={<Users size={16} className="text-emerald-400 shrink-0" />}
                    title="Party Slots"
                    description="Increase active party capacity one slot at a time after clearing milestone floors."
                    badge={`${partyCapacity}/${maxPartySize}`}
                    badgeClassName="text-emerald-300"
                    className="md:col-span-2"
                >
                    {nextSlotUnlock ? (
                        <>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs tabular-nums">
                                <p className="rounded-lg border border-slate-700/50 bg-slate-900/50 px-2.5 py-1.5 text-slate-300">
                                    Next Capacity: {nextSlotUnlock.capacity}
                                </p>
                                <p
                                    className={`rounded-lg border px-2.5 py-1.5 font-medium ${
                                        isFloorUnlocked
                                            ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-200"
                                            : "border-amber-400/25 bg-amber-500/10 text-amber-200"
                                    }`}
                                >
                                    Requires Floor {nextSlotUnlock.milestoneFloor} Cleared
                                </p>
                                <p className="rounded-lg border border-slate-700/50 bg-slate-900/50 px-2.5 py-1.5 text-slate-300">
                                    Highest Floor Cleared: {highestFloorCleared}
                                </p>
                            </div>
                            <ActionButton
                                disabled={!canBuySlot}
                                onClick={unlockPartySlot}
                                variant="upgrade-secondary"
                                className="w-full"
                            >
                                Unlock Slot ({formatNumber(nextSlotUnlock.cost)} Gold)
                            </ActionButton>
                        </>
                    ) : (
                        <p className="text-xs text-emerald-300 font-semibold">All party slots are unlocked.</p>
                    )}
                </UpgradeCard>

                <UpgradeCard
                    icon={<UserPlus size={16} className="text-violet-300 shrink-0" />}
                    title="Recruit Adventurers"
                    description="Choose a class for the next recruit. Duplicate classes are allowed once you have room."
                    badge={`Open Slots: ${openSlotCount}`}
                    badgeClassName={hasOpenSlot ? "text-emerald-300" : "text-violet-300"}
                    className="md:col-span-2"
                >
                    <div className="text-xs text-slate-400 space-y-1 tabular-nums">
                        <p className="text-slate-300">
                            Current Recruit Cost: {formatNumber(recruitCost)} Gold
                        </p>
                        {!hasOpenSlot && (
                            <p className="text-amber-300/85">
                                Unlock another party slot before recruiting again.
                            </p>
                        )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        {RECRUITABLE_CLASSES.map((heroClass) => (
                            <ActionButton
                                key={heroClass}
                                disabled={!canRecruit}
                                onClick={() => recruitHero(heroClass)}
                                variant="upgrade"
                                className="w-full"
                            >
                                Recruit {heroClass}
                            </ActionButton>
                        ))}
                    </div>
                </UpgradeCard>
            </CardContent>
        </GamePanel>
    );
};
