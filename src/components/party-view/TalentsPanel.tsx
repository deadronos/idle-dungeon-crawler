import type React from "react";

import {
    getHeroBuildProfile,
    getTalentDefinitionsForClass,
    getTalentPointsForHero,
    getTalentRankForHero,
    getTotalTalentRankCapacity,
    getSpentTalentRanksForHero,
} from "@/game/heroBuilds";
import type { Entity, HeroClass } from "@/game/entity";
import type { EquipmentProgressionState, TalentProgressionState } from "@/game/store/types";
import {
    ActionButton,
    BadgeChip,
    SectionHeader,
    SubCard,
} from "@/components/game-ui/primitives";

export const TalentsPanel: React.FC<{
    hero: Entity;
    talentProgression: TalentProgressionState;
    equipmentProgression: EquipmentProgressionState;
    unlockTalent: (heroId: string, talentId: string) => void;
}> = ({ hero, talentProgression, equipmentProgression, unlockTalent }) => {
    const heroClass = hero.class as HeroClass;
    const availableTalents = getTalentDefinitionsForClass(heroClass);
    const buildProfile = getHeroBuildProfile(hero, {
        talentProgression,
        equipmentProgression,
    });
    const talentPoints = getTalentPointsForHero(hero.id, talentProgression);
    const spentRanks = getSpentTalentRanksForHero(hero.id, talentProgression);
    const totalRankCapacity = getTotalTalentRankCapacity(heroClass);

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between gap-2 pb-1 border-b border-slate-800/70">
                <SectionHeader as="span" tone="subtle" className="tabular-nums">
                    {spentRanks}/{totalRankCapacity} ranks
                </SectionHeader>
                <BadgeChip tone="violet-soft" size="lg">
                    {talentPoints} pts
                </BadgeChip>
            </div>

            <div className="space-y-2.5">
                {availableTalents.map((talent) => {
                    const currentRank = getTalentRankForHero(hero.id, talent.id, talentProgression);
                    const maxRank = talent.maxRank ?? 3;
                    const isUnlocked = currentRank > 0;
                    const isMaxed = currentRank >= maxRank;
                    return (
                        <SubCard
                            key={talent.id}
                            tone={isUnlocked ? "unlocked" : "dark"}
                            className="p-3.5"
                        >
                            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <p className="text-sm font-bold text-slate-100">{talent.name}</p>
                                        <BadgeChip tone={isMaxed ? "emerald" : "neutral"} size="sm">
                                            Rank {currentRank}/{maxRank}
                                        </BadgeChip>
                                    </div>
                                    <p className="mt-1 text-xs leading-relaxed text-slate-400">
                                        {talent.description}
                                    </p>
                                </div>
                                <ActionButton
                                    size="sm"
                                    variant={isMaxed ? "secondary" : talentPoints > 0 ? "upgrade" : "secondary"}
                                    disabled={isMaxed || talentPoints <= 0}
                                    onClick={() => unlockTalent(hero.id, talent.id)}
                                    className={
                                        isMaxed
                                            ? "shrink-0 border-emerald-400/40 bg-emerald-500/15 text-emerald-200 disabled:opacity-90"
                                            : "shrink-0"
                                    }
                                >
                                    {isMaxed ? "Maxed" : currentRank === 0 ? "Learn" : "Upgrade"}
                                </ActionButton>
                            </div>
                        </SubCard>
                    );
                })}
            </div>

            {buildProfile.passive && (
                <SubCard tone="dark" className="px-3.5 py-2.5">
                    <p className="text-xs leading-relaxed text-slate-400">
                        <span className="font-bold uppercase tracking-wider text-slate-300">Passive:</span>{" "}
                        <span className="font-semibold text-slate-200">{buildProfile.passive.name}</span> —{" "}
                        {buildProfile.passive.description}
                    </p>
                </SubCard>
            )}
        </div>
    );
};
