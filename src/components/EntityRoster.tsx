import { useShallow } from "zustand/react/shallow";

import { EntityCard } from "@/components/entity-roster/EntityCard";
import { useMemoizedBuildState } from "@/components/entity-roster/useMemoizedBuildState";
import { GamePanel } from "@/components/game-ui/primitives";
import { CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Entity } from "@/game/entity";
import { useGameStore } from "@/game/store/gameStore";
import { selectEntityRosterState } from "@/game/store/selectors";
import { cn } from "@/lib/utils";

interface Props {
    title: string;
    entities: Entity[];
    alignRight?: boolean;
    className?: string;
}

export function EntityRoster({ title, entities, alignRight, className }: Props) {
    const { combatEvents, talentProgression, equipmentProgression, retireHero } = useGameStore(
        useShallow(selectEntityRosterState),
    );
    const buildState = useMemoizedBuildState({ talentProgression, equipmentProgression });
    const sortedEntities = [...entities].sort(
        (a, b) => Number(b.currentHp.gt(0)) - Number(a.currentHp.gt(0)),
    );

    return (
        <GamePanel
            tone="roster"
            className={cn(
                "w-full lg:w-[296px] xl:w-[320px] shrink-0 flex flex-col max-h-[360px] lg:max-h-none lg:h-full min-h-0 overflow-hidden",
                alignRight ? "text-right" : "text-left",
                className,
            )}
        >
            <CardHeader className="pb-3 border-b border-slate-800/60">
                <CardTitle className="text-lg lg:text-xl font-black uppercase tracking-[0.2em] text-slate-200">
                    {title}
                </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 flex flex-col gap-3 snap-y snap-proximity">
                {sortedEntities.map((entity) => (
                    <EntityCard
                        key={entity.id}
                        entity={entity}
                        buildState={buildState}
                        combatEvents={combatEvents}
                        alignRight={alignRight}
                        onRetire={retireHero}
                    />
                ))}
            </CardContent>
        </GamePanel>
    );
}
