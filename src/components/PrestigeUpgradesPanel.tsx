import React from "react";
import { Brain, CircleDollarSign, FastForward, HeartPulse } from "lucide-react";
import { useShallow } from "zustand/react/shallow";

import { ActionButton, GamePanel, UpgradeCard } from "@/components/game-ui/primitives";
import { CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { INSIGHT_XP_BONUS_PER_LEVEL } from "../game/progressionMath";
import { useGameStore } from "../game/store/gameStore";
import type { PrestigeUpgrades } from "../game/store/types";
import { formatNumber } from "../utils/format";

interface PrestigeUpgradeConfig {
    key: keyof PrestigeUpgrades;
    title: string;
    description: string;
    icon: React.ReactNode;
    levelClassName: string;
}

const PRESTIGE_UPGRADE_CONFIG: ReadonlyArray<PrestigeUpgradeConfig> = [
    {
        key: "costReducer",
        title: "Greed",
        description: "Reduces exponential gold cost scaling.",
        icon: <CircleDollarSign size={16} className="text-fuchsia-400" />,
        levelClassName: "text-fuchsia-400",
    },
    {
        key: "hpMultiplier",
        title: "Vitality",
        description: "Increases Base HP scaling per point of VIT.",
        icon: <HeartPulse size={16} className="text-red-400" />,
        levelClassName: "text-red-400",
    },
    {
        key: "gameSpeed",
        title: "Haste",
        description: "Increases the global game tick speed multiplier.",
        icon: <FastForward size={16} className="text-yellow-400" />,
        levelClassName: "text-yellow-400",
    },
    {
        key: "xpMultiplier",
        title: "Insight",
        description: `Increases experience gained from enemies by ${Math.round(INSIGHT_XP_BONUS_PER_LEVEL * 100)}% per level.`,
        icon: <Brain size={16} className="text-blue-400" />,
        levelClassName: "text-blue-400",
    },
];

export const PrestigeUpgradesPanel: React.FC = () => {
    const {
        heroSouls,
        prestigeUpgrades,
        getPrestigeUpgradeCost,
        buyPrestigeUpgrade,
    } = useGameStore(
        useShallow((store) => ({
            heroSouls: store.heroSouls,
            prestigeUpgrades: store.prestigeUpgrades,
            getPrestigeUpgradeCost: store.getPrestigeUpgradeCost,
            buyPrestigeUpgrade: store.buyPrestigeUpgrade,
        })),
    );

    return (
        <GamePanel tone="prestige" className="w-full mt-3 shrink-0">
            <CardHeader className="pb-3 border-b border-fuchsia-900/40">
                <CardTitle className="text-center text-lg font-black uppercase tracking-[0.22em] text-fuchsia-300">
                    Altar of Souls
                </CardTitle>
                <p className="text-center text-xs text-slate-400 mt-1">
                    Retire heroes to acquire souls and permanently alter the fabric of the dungeon.
                </p>
                <div className="flex items-center justify-center gap-2 mt-3 font-black tracking-widest text-fuchsia-300 bg-fuchsia-950/50 px-3 py-2 rounded-lg border border-fuchsia-800/50">
                    <span className="text-lg tabular-nums text-fuchsia-200">{formatNumber(heroSouls)}</span>
                    <span className="text-xs uppercase text-fuchsia-300/80">Souls Available</span>
                </div>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                {PRESTIGE_UPGRADE_CONFIG.map((upgrade) => {
                    const level = prestigeUpgrades[upgrade.key];
                    const cost = getPrestigeUpgradeCost(upgrade.key);

                    return (
                        <UpgradeCard
                            key={upgrade.key}
                            tone="prestige"
                            icon={upgrade.icon}
                            title={upgrade.title}
                            titleClassName="text-fuchsia-200"
                            description={upgrade.description}
                            badge={`Lv ${level}`}
                            badgeClassName={upgrade.levelClassName}
                        >
                            <ActionButton
                                disabled={heroSouls.lt(cost)}
                                onClick={() => buyPrestigeUpgrade(upgrade.key)}
                                variant="prestige"
                                className="w-full"
                            >
                                Imbue ({formatNumber(cost)} Souls)
                            </ActionButton>
                        </UpgradeCard>
                    );
                })}
            </CardContent>
        </GamePanel>
    );
};
