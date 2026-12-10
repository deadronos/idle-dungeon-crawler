import type React from "react";

import type { Entity } from "@/game/entity";
import { formatNumber } from "@/utils/format";
import { RatingGrid, SectionHeader, StatRow } from "@/components/game-ui/primitives";
import { getBaseAttributeStatItems } from "@/components/game-ui/viewModels";

export const BasicStatsPanel: React.FC<{ hero: Entity; resourceLabel: string }> = ({
    hero,
    resourceLabel,
}) => {
    return (
        <div className="space-y-5">
            <section className="space-y-2.5">
                <SectionHeader tone="subtle">Combat</SectionHeader>
                <div className="space-y-2">
                    <StatRow
                        accent
                        label="HP"
                        value={`${formatNumber(hero.currentHp)} / ${formatNumber(hero.maxHp)}`}
                    />
                    <StatRow
                        accent
                        label={resourceLabel}
                        value={`${formatNumber(hero.currentResource)} / ${formatNumber(hero.maxResource)}`}
                    />
                    <StatRow accent label="Phys Dmg" value={formatNumber(hero.physicalDamage)} />
                    <StatRow accent label="Magic Dmg" value={formatNumber(hero.magicDamage)} />
                    <StatRow accent label="Armor" value={formatNumber(hero.armor)} />
                </div>
            </section>

            <section className="space-y-2.5">
                <SectionHeader tone="subtle">Attributes</SectionHeader>
                <RatingGrid items={getBaseAttributeStatItems(hero)} columns={5} />
            </section>
        </div>
    );
};
