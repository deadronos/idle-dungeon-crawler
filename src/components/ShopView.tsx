import React from "react";
import { Coins, Sparkles, TrendingUp, Users } from "lucide-react";
import { useShallow } from "zustand/react/shallow";

import { DungeonBackdrop, GamePanel, MetricRow, type SubCardTone } from "@/components/game-ui/primitives";
import { CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useGameStore } from "../game/store/gameStore";
import { formatNumber } from "../utils/format";
import { UpgradesPanel } from "./UpgradesPanel";
import { PrestigeUpgradesPanel } from "./PrestigeUpgradesPanel";

interface AdventureStatItem {
    id: string;
    label: string;
    value: React.ReactNode;
    icon: React.ReactNode;
    tone: SubCardTone;
    labelClassName: string;
    valueClassName: string;
}

export const ShopView: React.FC = () => {
    const {
        gold,
        heroSouls,
        partySize,
        partyCapacity,
        highestFloorCleared,
    } = useGameStore(
        useShallow((state) => ({
            gold: state.gold,
            heroSouls: state.heroSouls,
            partySize: state.party.length,
            partyCapacity: state.partyCapacity,
            highestFloorCleared: state.highestFloorCleared,
        })),
    );

    const adventureStats: AdventureStatItem[] = [
        {
            id: "hero-souls",
            label: "Hero Souls",
            value: formatNumber(heroSouls),
            icon: <Sparkles className="size-4" />,
            tone: "prestige-highlight",
            labelClassName: "text-fuchsia-300",
            valueClassName: "text-fuchsia-200",
        },
        {
            id: "gold",
            label: "Gold",
            value: formatNumber(gold),
            icon: <Coins className="size-4" />,
            tone: "stat",
            labelClassName: "text-amber-300",
            valueClassName: "text-amber-200",
        },
        {
            id: "highest-floor",
            label: "Highest Floor",
            value: highestFloorCleared,
            icon: <TrendingUp className="size-4" />,
            tone: "stat",
            labelClassName: "text-emerald-300",
            valueClassName: "text-emerald-200",
        },
        {
            id: "party",
            label: "Party",
            value: `${partySize} / ${partyCapacity}`,
            icon: <Users className="size-4" />,
            tone: "stat",
            labelClassName: "text-sky-300",
            valueClassName: "text-sky-200",
        },
    ];

    return (
        <DungeonBackdrop variant="shop">
            <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-[1.1fr_1.4fr] gap-6 items-start">
                <GamePanel tone="glass">
                    <CardHeader>
                        <CardTitle className="text-slate-100 text-2xl font-black uppercase tracking-[0.2em]">
                            Adventure Stats
                        </CardTitle>
                        <p className="text-sm text-slate-400">
                            A snapshot of your current run and lifetime progress.
                        </p>
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm text-slate-300">
                        {adventureStats.map((stat) => (
                            <MetricRow
                                key={stat.id}
                                icon={stat.icon}
                                label={stat.label}
                                value={stat.value}
                                tone={stat.tone}
                                labelClassName={stat.labelClassName}
                                valueClassName={stat.valueClassName}
                            />
                        ))}
                    </CardContent>
                </GamePanel>

                <Tabs defaultValue="training" className="w-full max-w-150 shrink-0">
                    <TabsList className="grid w-full grid-cols-2 bg-slate-900 border border-slate-700/50 h-12">
                        <TabsTrigger value="training" className="data-[state=active]:bg-slate-700 font-bold uppercase tracking-wider text-xs">Sanctum Upgrades</TabsTrigger>
                        <TabsTrigger value="prestige" className="data-[state=active]:bg-fuchsia-950 data-[state=active]:text-fuchsia-300 font-bold uppercase tracking-wider text-xs text-slate-400">Altar of Souls</TabsTrigger>
                    </TabsList>

                    <TabsContent value="training" className="m-0 border-none outline-none">
                        <UpgradesPanel />
                    </TabsContent>

                    <TabsContent value="prestige" className="m-0 border-none outline-none">
                        <PrestigeUpgradesPanel />
                    </TabsContent>
                </Tabs>
            </div>
        </DungeonBackdrop>
    );
};
