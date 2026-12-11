import { useEffect, useRef } from "react";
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
    focusedEntityId?: string | null;
    className?: string;
}

export function EntityRoster({ title, entities, alignRight, focusedEntityId, className }: Props) {
    const { combatEvents, talentProgression, equipmentProgression, retireHero } = useGameStore(
        useShallow(selectEntityRosterState),
    );
    const buildState = useMemoizedBuildState({ talentProgression, equipmentProgression });
    const scrollContainerRef = useRef<HTMLDivElement | null>(null);

    const sortedEntities = [...entities].sort(
        (a, b) => Number(b.currentHp.gt(0)) - Number(a.currentHp.gt(0)),
    );

    useEffect(() => {
        if (!focusedEntityId) {
            return;
        }
        const container = scrollContainerRef.current;
        if (!container) {
            return;
        }

        const cards = container.querySelectorAll<HTMLElement>("[data-entity-id]");
        const targetCard = Array.from(cards).find(
            (card) => card.dataset.entityId === focusedEntityId,
        );
        if (!targetCard) {
            return;
        }

        const prefersReducedMotion =
            typeof window !== "undefined" &&
            typeof window.matchMedia === "function" &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const behavior: ScrollBehavior = prefersReducedMotion ? "auto" : "smooth";

        const containerRect = container.getBoundingClientRect();
        const cardRect = targetCard.getBoundingClientRect();
        const targetTop =
            container.scrollTop +
            (cardRect.top - containerRect.top) -
            (container.clientHeight - targetCard.clientHeight) / 2;

        if (typeof container.scrollTo === "function") {
            container.scrollTo({
                top: Math.max(0, targetTop),
                behavior,
            });
        } else {
            container.scrollTop = Math.max(0, targetTop);
        }
    }, [focusedEntityId]);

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
            <CardContent
                ref={scrollContainerRef}
                className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 flex flex-col gap-3 snap-y snap-proximity"
            >
                {sortedEntities.map((entity) => (
                    <EntityCard
                        key={entity.id}
                        entity={entity}
                        buildState={buildState}
                        combatEvents={combatEvents}
                        alignRight={alignRight}
                        isHighlighted={focusedEntityId === entity.id}
                        onRetire={retireHero}
                    />
                ))}
            </CardContent>
        </GamePanel>
    );
}
