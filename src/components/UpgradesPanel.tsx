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

    return (
        <GamePanel tone="glass" className="w-full max-w-150 mt-4 shrink-0">
            <CardHeader className="pb-3">
                <CardTitle className="text-center text-lg font-black uppercase tracking-[0.25em] text-slate-200">
                    Sanctum Upgrades
                </CardTitle>
                <p className="text-center text-xs text-slate-400">
                    Spend gold on persistent upgrades, unlock new party slots, and recruit fresh adventurers.
                </p>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <UpgradeCard
                    icon={<Sword size={16} className="text-amber-400" />}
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
                    icon={<Shield size={16} className="text-sky-400" />}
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
                    icon={<Users size={16} className="text-emerald-400" />}
                    title="Party Slots"
                    description="Increase active party capacity one slot at a time after clearing milestone floors."
                    badge={`${partyCapacity}/${maxPartySize}`}
                    badgeClassName="text-emerald-300"
                >
                    {nextSlotUnlock ? (
                        <>
                            <div className="text-xs text-slate-400 space-y-1">
                                <p>Next Capacity: {nextSlotUnlock.capacity}</p>
                                <p>Requires Floor {nextSlotUnlock.milestoneFloor} Cleared</p>
                                <p>Highest Floor Cleared: {highestFloorCleared}</p>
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
                    icon={<UserPlus size={16} className="text-violet-300" />}
                    title="Recruit Adventurers"
                    description="Choose a class for the next recruit. Duplicate classes are allowed once you have room."
                    badge={`Open Slots: ${openSlotCount}`}
                    badgeClassName="text-violet-300"
                    className="md:col-span-2"
                >
                    <div className="text-xs text-slate-400 space-y-1">
                        <p>Current Recruit Cost: {formatNumber(recruitCost)} Gold</p>
                        {!hasOpenSlot && <p>Unlock another party slot before recruiting again.</p>}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
