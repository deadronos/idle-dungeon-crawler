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
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <SectionHeader as="span">
                    {spentRanks}/{totalRankCapacity} ranks
                </SectionHeader>
                <BadgeChip tone="violet-soft" size="lg">
                    {talentPoints} pts
                </BadgeChip>
            </div>

            <div className="space-y-2">
                {availableTalents.map((talent) => {
                    const currentRank = getTalentRankForHero(hero.id, talent.id, talentProgression);
                    const maxRank = talent.maxRank ?? 3;
                    const isUnlocked = currentRank > 0;
                    const isMaxed = currentRank >= maxRank;
                    return (
                        <SubCard
                            key={talent.id}
                            tone={isUnlocked ? "unlocked" : "dark"}
                            className="p-3"
                        >
                            <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                        <p className="text-sm font-bold text-slate-100">{talent.name}</p>
                                        <BadgeChip tone="neutral" size="sm">
                                            Rank {currentRank}/{maxRank}
                                        </BadgeChip>
                                    </div>
                                    <p className="mt-0.5 text-xs text-slate-400">
                                        {talent.description}
                                    </p>
                                </div>
                                <ActionButton
                                    size="sm"
                                    variant={isUnlocked ? "secondary" : "upgrade"}
                                    disabled={isMaxed || talentPoints <= 0}
                                    onClick={() => unlockTalent(hero.id, talent.id)}
                                    className="shrink-0"
                                >
                                    {isMaxed ? "Maxed" : currentRank === 0 ? "Learn" : "Upgrade"}
                                </ActionButton>
                            </div>
                        </SubCard>
                    );
                })}
            </div>

            {buildProfile.passive && (
                <p className="pt-1 text-[10px] text-slate-500">
                    <span className="font-bold text-slate-400">Passive:</span>{" "}
                    {buildProfile.passive.name} — {buildProfile.passive.description}
                </p>
            )}
        </div>
    );
};
