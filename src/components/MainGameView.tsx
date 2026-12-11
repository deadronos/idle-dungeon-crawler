import React from "react";
import type { LucideIcon } from "lucide-react";
import { ChevronLeft, ChevronRight, Swords, Zap } from "lucide-react";

import {
    ActionButton,
    DungeonBackdrop,
    PanelSurface,
} from "@/components/game-ui/primitives";
import { cn } from "@/lib/utils";
import { getEnemyArchetypeLabel } from "../game/entity";
import { getRegionDefinition } from "../game/regions";
import { useGameStore } from "../game/store/gameStore";

import { BattleArena } from "./battle-arena/BattleArena";
import { CombatLog } from "./CombatLog";
import { EntityRoster } from "./EntityRoster";

const RUN_BEHAVIOR_TOGGLE_STYLES = {
    green: "border-emerald-400/70 bg-emerald-500/15 text-emerald-100 shadow-[0_0_14px_rgba(16,185,129,0.22)]",
    amber: "border-amber-400/70 bg-amber-500/15 text-amber-100 shadow-[0_0_14px_rgba(245,158,11,0.2)]",
    inactive: "border-slate-700/80 bg-slate-900/80 text-slate-300 hover:border-slate-500 hover:bg-slate-800/70",
} as const;

const RUN_BEHAVIOR_PILL_STYLES = {
    green: "border-emerald-400/50 bg-emerald-500/20 text-emerald-200",
    amber: "border-amber-400/50 bg-amber-500/20 text-amber-200",
    inactive: "border-slate-700 bg-slate-800/80 text-slate-400",
} as const;

type RunBehaviorToggleConfig = {
    id: "autofight" | "autoadvance";
    label: string;
    description: string;
    enabled: boolean;
    icon: LucideIcon;
    onToggle: () => void;
    accent: "green" | "amber";
};

const RunBehaviorToggle: React.FC<RunBehaviorToggleConfig> = ({
    id,
    label,
    description,
    enabled,
    icon: Icon,
    onToggle,
    accent,
}) => (
    <>
        <input id={`${id}-toggle`} type="checkbox" checked={enabled} onChange={onToggle} className="sr-only" />
        <label htmlFor={`${id}-toggle`} className="sr-only">{label}</label>
        <button
            type="button"
            onClick={onToggle}
            aria-pressed={enabled}
            title={description}
            className={cn(
                "flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left transition-all",
                enabled ? RUN_BEHAVIOR_TOGGLE_STYLES[accent] : RUN_BEHAVIOR_TOGGLE_STYLES.inactive,
            )}
        >
            <Icon className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] whitespace-nowrap">{label}</span>
            <span className="sr-only">{description}</span>
            <span
                className={cn(
                    "rounded-full border px-1.5 py-0.2 text-[9px] font-black uppercase tracking-[0.14em]",
                    enabled ? RUN_BEHAVIOR_PILL_STYLES[accent] : RUN_BEHAVIOR_PILL_STYLES.inactive,
                )}
            >
                {enabled ? "On" : "Off"}
            </span>
        </button>
    </>
);

export const MainGameView: React.FC = () => {
    const party = useGameStore((state) => state.party);
    const enemies = useGameStore((state) => state.enemies);
    const combatEvents = useGameStore((state) => state.combatEvents);
    const floor = useGameStore((state) => state.floor);
    const currentRegionId = useGameStore((state) => state.currentRegionId);
    const regionName = React.useMemo(() => (currentRegionId ? getRegionDefinition(currentRegionId).name : ""), [currentRegionId]);
    const autoFight = useGameStore((state) => state.autoFight);
    const autoAdvance = useGameStore((state) => state.autoAdvance);
    const previousFloor = useGameStore((state) => state.previousFloor);
    const nextFloor = useGameStore((state) => state.nextFloor);
    const toggleAutoFight = useGameStore((state) => state.toggleAutoFight);
    const toggleAutoAdvance = useGameStore((state) => state.toggleAutoAdvance);
    const [hoveredEntityId, setHoveredEntityId] = React.useState<string | null>(null);
    const [selectedEntityId, setSelectedEntityId] = React.useState<string | null>(null);

    const focusedEntityId = hoveredEntityId ?? selectedEntityId;
    const handleSelectEntity = React.useCallback((entityId: string) => {
        setSelectedEntityId((prev) => {
            if (prev === entityId) {
                setHoveredEntityId((hovered) => (hovered === entityId ? null : hovered));
                return null;
            }
            return entityId;
        });
    }, []);

    const hasLivingEnemy = enemies.some((enemy) => enemy.currentHp.gt(0));
    const primaryEnemy = enemies.find((enemy) => enemy.currentHp.gt(0)) ?? enemies[0];
    const primaryEnemyLabel = primaryEnemy ? getEnemyArchetypeLabel(primaryEnemy) : null;

    const runStateLabel = autoAdvance
        ? "Auto-advance enabled"
        : autoFight
            ? "Run will stop after this floor"
            : "Manual control enabled";

    const runBehaviorToggles: RunBehaviorToggleConfig[] = [
        {
            id: "autofight",
            label: "Autofight",
            description: "Fight automatically",
            enabled: autoFight,
            icon: Swords,
            onToggle: toggleAutoFight,
            accent: "green",
        },
        {
            id: "autoadvance",
            label: "Autoadvance",
            description: "Push deeper automatically",
            enabled: autoAdvance,
            icon: Zap,
            onToggle: toggleAutoAdvance,
            accent: "amber",
        },
    ];

    return (
        <DungeonBackdrop variant="dungeon">
            <div className="flex w-full h-full min-h-0 p-3.5 sm:p-5 xl:p-6 gap-4 sm:gap-5 xl:gap-6 justify-between items-stretch flex-wrap lg:flex-nowrap overflow-y-auto lg:overflow-y-hidden">
                <EntityRoster
                    title="The Party"
                    entities={party}
                    focusedEntityId={focusedEntityId}
                    className="order-first lg:order-none"
                />

                <div className="flex-1 lg:flex-2 min-w-0 w-full lg:w-auto lg:min-w-[360px] min-h-0 flex flex-col items-center relative lg:order-none gap-3.5 lg:gap-4">
                    {/* Unified Dungeon Command Bar (Floor + Run Behavior) */}
                    <PanelSurface variant="glass" className="px-3.5 py-2.5 sm:px-4 sm:py-3">
                        <div className="flex flex-wrap items-center justify-between gap-2.5 text-white">
                            <div className="flex items-center gap-2.5 min-w-0">
                                <ActionButton
                                    variant="nav"
                                    size="icon"
                                    aria-label="Previous floor"
                                    disabled={floor <= 1}
                                    onClick={previousFloor}
                                >
                                    <ChevronLeft className="size-4" />
                                </ActionButton>
                                <div className="min-w-0">
                                    <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-amber-300/85 truncate leading-none">
                                        {regionName}
                                    </p>
                                    <p className="text-xl sm:text-2xl font-black tracking-wider uppercase tabular-nums leading-tight">
                                        Floor {floor}
                                    </p>
                                </div>
                                <ActionButton
                                    variant="nav"
                                    size="icon"
                                    aria-label="Next floor"
                                    onClick={nextFloor}
                                >
                                    <ChevronRight className="size-4" />
                                </ActionButton>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                {runBehaviorToggles.map((toggle) => (
                                    <RunBehaviorToggle key={toggle.id} {...toggle} />
                                ))}
                            </div>
                        </div>

                        <p className="mt-2 border-t border-white/10 pt-1.5 text-[11px] text-slate-300 leading-snug">
                            {autoFight ? "Party is auto-fighting. " : "Party waits for your command. "}
                            <span className="font-semibold text-amber-300">{runStateLabel}.</span>
                        </p>
                    </PanelSurface>

                    <div className="flex min-h-0 w-full flex-1 flex-col justify-end gap-3.5 lg:gap-4">
                        <PanelSurface
                            variant="stage"
                            data-testid="encounter-stage"
                            className="flex min-h-[280px] sm:min-h-[320px] lg:min-h-[340px] lg:flex-1 w-full items-center justify-center p-3 sm:p-4 lg:p-5"
                        >
                            <BattleArena
                                party={party}
                                enemies={enemies}
                                combatEvents={combatEvents}
                                primaryEnemy={primaryEnemy}
                                hasLivingEnemy={hasLivingEnemy}
                                primaryEnemyLabel={primaryEnemyLabel}
                                focusedEntityId={focusedEntityId}
                                onHoverEntity={setHoveredEntityId}
                                onSelectEntity={handleSelectEntity}
                            />
                        </PanelSurface>

                        <CombatLog className="mt-auto" />
                    </div>
                </div>

                <EntityRoster
                    title="Enemies"
                    entities={enemies}
                    alignRight={true}
                    focusedEntityId={focusedEntityId}
                />
            </div>
        </DungeonBackdrop>
    );
};
