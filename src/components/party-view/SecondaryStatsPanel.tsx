import type React from "react";

import type { Entity } from "@/game/entity";
import type { HeroBuildState } from "@/game/heroBuilds";
import { formatRatioPercent, formatUiStat } from "@/components/game-ui/helpers";
import { RatingGrid, SectionHeader, StatRow } from "@/components/game-ui/primitives";
import {
    getCombatRatingStatItems,
    getResistanceStatItems,
} from "@/components/game-ui/viewModels";

export const SecondaryStatsPanel: React.FC<{
    hero: Entity;
    buildState: HeroBuildState;
}> = ({ hero, buildState }) => {
    return (
        <div className="space-y-5">
            <section className="space-y-2.5">
                <SectionHeader tone="subtle">Derived Stats</SectionHeader>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <StatRow label="Accuracy" value={formatUiStat(hero.accuracyRating)} />
                    <StatRow label="Evasion" value={formatUiStat(hero.evasionRating)} />
                    <StatRow label="Parry" value={formatUiStat(hero.parryRating)} />
                    <StatRow
                        label="Crit Chance"
                        value={formatRatioPercent(hero.critChance, 1)}
                    />
                    <StatRow
                        label="Crit Damage"
                        value={formatRatioPercent(hero.critDamage)}
                    />
                    <StatRow label="Armor Pen" value={formatUiStat(hero.armorPenetration)} />
                    <StatRow label="Elemental Pen" value={formatUiStat(hero.elementalPenetration)} />
                    <StatRow label="Tenacity" value={formatUiStat(hero.tenacity)} />
                </div>
            </section>

            <section className="space-y-2.5">
                <SectionHeader tone="subtle">Combat Ratings</SectionHeader>
                <RatingGrid
                    items={getCombatRatingStatItems(hero, buildState, {
                        shortLabels: true,
                        roundValues: true,
                    })}
                />
            </section>

            <section className="space-y-2.5">
                <SectionHeader tone="subtle">Resistances</SectionHeader>
                <RatingGrid
                    items={getResistanceStatItems(hero, { shortLabels: true })}
                    columns={3}
                />
            </section>
        </div>
    );
};
