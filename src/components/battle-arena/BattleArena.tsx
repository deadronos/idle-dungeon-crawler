import React, { useState } from "react";
import { Pause, Play, Sparkles, Swords } from "lucide-react";

import { BadgeChip } from "@/components/game-ui/primitives";
import { getEntityHealthBarColorClass, ratioToClampedPercent } from "@/components/game-ui/helpers";
import type { Entity } from "@/game/entity";
import type { CombatEvent } from "@/game/store/types";
import { cn } from "@/lib/utils";

import {
    useCombatAnimationCues,
    type ArenaVfxCue,
    type FighterMotionCue,
    type FighterPopupCue,
} from "./useCombatAnimationCues";

interface BattleArenaProps {
    party: Entity[];
    enemies: Entity[];
    combatEvents: CombatEvent[];
    primaryEnemy: Entity | undefined;
    hasLivingEnemy: boolean;
    primaryEnemyLabel: string | null;
    focusedEntityId?: string | null;
    onHoverEntity?: (entityId: string | null) => void;
    onSelectEntity?: (entityId: string) => void;
}

const POPUP_TONE_CLASSES: Record<FighterPopupCue["tone"], string> = {
    damage: "border-red-400/70 bg-red-950/85 text-red-100",
    crit: "border-amber-300 bg-amber-500/30 text-amber-100 shadow-[0_0_16px_rgba(251,191,36,0.55)] text-[11px]",
    heal: "border-emerald-300/75 bg-emerald-950/85 text-emerald-100",
    dodge: "border-sky-300/75 bg-sky-950/85 text-sky-100",
    parry: "border-slate-200/80 bg-slate-800/90 text-white",
    skill: "border-violet-300/75 bg-violet-950/85 text-violet-100",
};

const getFighterMotionClassName = (
    motion: FighterMotionCue | undefined,
    isEnemy: boolean,
): string => {
    if (!motion) {
        return "";
    }
    switch (motion.kind) {
        case "lunge":
            return isEnemy ? "battle-lunge-left" : "battle-lunge-right";
        case "shoot":
            return isEnemy ? "battle-shoot-left" : "battle-shoot-right";
        case "cast":
            return "battle-cast-pulse";
        case "hit":
        case "crit-hit":
            return isEnemy ? "battle-hit-recoil-right" : "battle-hit-recoil-left";
        case "dodge":
            return "battle-dodge-step";
        case "parry":
            return "battle-parry-guard";
        case "heal":
            return "battle-cast-pulse";
        default:
            return "";
    }
};

const ArenaVfxLayer: React.FC<{ vfxCues: ArenaVfxCue[] }> = ({ vfxCues }) => {
    if (vfxCues.length === 0) {
        return null;
    }

    return (
        <div
            aria-hidden="true"
            data-testid="battle-vfx-layer"
            className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center overflow-hidden"
        >
            {vfxCues.map((cue) => {
                if (cue.kind === "arrow") {
                    const isRight = cue.direction === "right";
                    return (
                        <div
                            key={cue.id}
                            className={cn(
                                "absolute top-1/2 -translate-y-1/2",
                                isRight ? "battle-projectile-right" : "battle-projectile-left",
                            )}
                        >
                            <svg
                                width="76"
                                height="18"
                                viewBox="0 0 76 18"
                                className={cn("drop-shadow-[0_0_8px_rgba(251,191,36,0.85)]", !isRight && "rotate-180")}
                            >
                                <defs>
                                    <linearGradient id={`arrow-${cue.id}`} x1="0" x2="1" y1="0" y2="0">
                                        <stop offset="0%" stopColor="rgba(251,191,36,0)" />
                                        <stop offset="65%" stopColor="#fbbf24" />
                                        <stop offset="100%" stopColor="#fef3c7" />
                                    </linearGradient>
                                </defs>
                                <line x1="2" y1="9" x2="64" y2="9" stroke={`url(#arrow-${cue.id})`} strokeWidth="3" strokeLinecap="round" />
                                <polygon points="62,3 75,9 62,15" fill="#fef3c7" />
                            </svg>
                        </div>
                    );
                }

                if (cue.kind === "spell-bolt") {
                    const isRight = cue.direction === "right";
                    return (
                        <div
                            key={cue.id}
                            className={cn(
                                "absolute top-1/2 -translate-y-1/2",
                                isRight ? "battle-projectile-right" : "battle-projectile-left",
                            )}
                        >
                            <div className="h-3.5 w-16 rounded-full bg-gradient-to-r from-transparent via-sky-300 to-amber-100 shadow-[0_0_16px_rgba(125,211,252,0.9)]" />
                        </div>
                    );
                }

                if (cue.kind === "slash" || cue.kind === "crit-slash") {
                    const isCrit = cue.kind === "crit-slash";
                    const posClass = cue.direction === "right" ? "right-[18%] sm:right-[22%]" : "left-[18%] sm:left-[22%]";
                    return (
                        <div key={cue.id} className={cn("absolute top-1/2 -translate-y-1/2 battle-slash-arc", posClass)}>
                            <svg
                                width={isCrit ? "104" : "84"}
                                height={isCrit ? "104" : "84"}
                                viewBox="0 0 100 100"
                                className={
                                    isCrit
                                        ? "drop-shadow-[0_0_14px_rgba(251,191,36,0.95)]"
                                        : "drop-shadow-[0_0_10px_rgba(248,250,252,0.8)]"
                                }
                            >
                                <path
                                    d="M16 82 C 32 42, 58 22, 88 14 C 66 34, 44 58, 28 88 Z"
                                    fill={isCrit ? "#fde68a" : "#f8fafc"}
                                />
                                {isCrit ? (
                                    <path
                                        d="M18 20 C 46 38, 66 58, 84 86 C 60 66, 38 46, 12 28 Z"
                                        fill="#fbbf24"
                                        opacity="0.85"
                                    />
                                ) : null}
                            </svg>
                        </div>
                    );
                }

                if (cue.kind === "heal-ring") {
                    return (
                        <div
                            key={cue.id}
                            className="absolute left-[18%] sm:left-[22%] top-1/2 -translate-y-1/2 battle-heal-ring"
                        >
                            <div className="size-20 rounded-full border-2 border-emerald-300/90 bg-emerald-400/15 shadow-[0_0_24px_rgba(52,211,153,0.75)]" />
                        </div>
                    );
                }

                if (cue.kind === "parry-spark") {
                    const posClass = cue.direction === "right" ? "right-[22%]" : "left-[22%]";
                    return (
                        <div key={cue.id} className={cn("absolute top-1/2 -translate-y-1/2 battle-parry-spark", posClass)}>
                            <svg width="64" height="64" viewBox="0 0 64 64" className="drop-shadow-[0_0_12px_rgba(226,232,240,0.95)]">
                                <polygon
                                    points="32,4 38,24 58,32 38,40 32,60 26,40 6,32 26,24"
                                    fill="#f8fafc"
                                />
                            </svg>
                        </div>
                    );
                }

                return null;
            })}
        </div>
    );
};

interface ArenaFighterProps {
    entity: Entity;
    index: number;
    sideCount: number;
    isEnemy: boolean;
    isFocused: boolean;
    motion: FighterMotionCue | undefined;
    popups: FighterPopupCue[];
    onHoverEntity?: (entityId: string | null) => void;
    onSelectEntity?: (entityId: string) => void;
}

const ArenaFighter: React.FC<ArenaFighterProps> = ({
    entity,
    index,
    sideCount,
    isEnemy,
    isFocused,
    motion,
    popups,
    onHoverEntity,
    onSelectEntity,
}) => {
    const isDead = entity.currentHp.lte(0);
    const hpRatio = entity.maxHp.lte(0) ? 0 : entity.currentHp.dividedBy(entity.maxHp).toNumber();
    const hpPercent = ratioToClampedPercent(hpRatio);
    const isBoss = isEnemy && entity.enemyArchetype === "Boss";
    const isFrontline = !isEnemy && entity.class === "Warrior";
    const motionClass = getFighterMotionClassName(motion, isEnemy);
    const isHit = motion?.kind === "hit" || motion?.kind === "crit-hit";
    const isCritHit = motion?.kind === "crit-hit";
    const isHealed = motion?.kind === "heal";
    const compactFormation = sideCount >= 3;

    // Subtle formation depth offset without causing layout shift
    const formationShiftClass = isEnemy
        ? index % 2 === 1
            ? "translate-x-2"
            : "-translate-x-1"
        : isFrontline
            ? "translate-x-3"
            : "-translate-x-1";

    const spriteSizeClass = isBoss
        ? "h-28 w-28 sm:h-36 sm:w-36 drop-shadow-[0_12px_24px_rgba(220,38,38,0.45)]"
        : compactFormation
            ? "h-20 w-20 sm:h-24 sm:w-24 drop-shadow-[0_8px_16px_rgba(0,0,0,0.85)]"
            : "h-24 w-24 sm:h-30 sm:w-30 drop-shadow-[0_10px_20px_rgba(0,0,0,0.85)]";

    return (
        <button
            type="button"
            data-testid={`arena-fighter-${entity.id}`}
            data-motion={motion?.kind ?? "idle"}
            data-focused={isFocused ? "true" : undefined}
            aria-label={`Inspect ${entity.name}`}
            onPointerEnter={(event) => {
                if (event.pointerType === "mouse") {
                    onHoverEntity?.(entity.id);
                }
            }}
            onPointerLeave={(event) => {
                if (event.pointerType === "mouse") {
                    onHoverEntity?.(null);
                }
            }}
            onFocus={() => onHoverEntity?.(entity.id)}
            onBlur={() => onHoverEntity?.(null)}
            onClick={() => onSelectEntity?.(entity.id)}
            className={cn(
                "group relative flex cursor-pointer flex-col items-center rounded-xl border-0 bg-transparent p-1 text-left transition-[opacity,transform] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/80 touch-manipulation",
                formationShiftClass,
                isDead && "opacity-35 grayscale",
            )}
        >
            {/* Floating combat numbers on the arena — stacked cleanly centered above the unit */}
            <div className="pointer-events-none absolute -top-6 left-1/2 z-40 flex -translate-x-1/2 flex-col-reverse items-center gap-1">
                {popups.slice(-2).map((popup) => (
                    <span
                        key={popup.id}
                        className={cn(
                            "battle-float-number whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.14em] tabular-nums shadow-lg",
                            POPUP_TONE_CLASSES[popup.tone],
                        )}
                    >
                        {popup.text}
                    </span>
                ))}
            </div>

            {/* Sprite container with idle breathing + action motion */}
            <div
                key={motion?.cueId ?? "idle"}
                className={cn(
                    "relative flex items-end justify-center",
                    !isDead && !motion && "battle-idle-breathe",
                    motionClass,
                )}
                style={!motion && !isDead ? { animationDelay: `${index * 280}ms` } : undefined}
            >
                {/* Boss or heal aura ring */}
                {isBoss && !isDead ? (
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -inset-2 rounded-full bg-red-500/15 blur-md"
                    />
                ) : null}
                {isHealed ? (
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -inset-2 rounded-full bg-emerald-400/25 blur-md"
                    />
                ) : null}

                <img
                    src={entity.image}
                    alt=""
                    aria-hidden="true"
                    draggable={false}
                    className={cn(
                        "pointer-events-none select-none object-contain transition-[filter] duration-150",
                        spriteSizeClass,
                        isCritHit && "brightness-150 drop-shadow-[0_0_18px_rgba(251,191,36,0.9)]",
                        isHit && !isCritHit && "brightness-125 drop-shadow-[0_0_14px_rgba(248,113,113,0.85)]",
                    )}
                />
            </div>

            {/* Ground contact shadow + subtle selection ring */}
            <div
                aria-hidden="true"
                className={cn(
                    "-mt-1.5 rounded-full transition-all duration-200",
                    isFocused
                        ? "bg-amber-400/45 ring-2 ring-amber-300/80 blur-[1px]"
                        : "bg-black/70 blur-[3px] group-hover:bg-amber-400/25",
                    isBoss ? "h-3 w-24" : compactFormation ? "h-2 w-14 sm:w-16" : "h-2.5 w-16 sm:w-20",
                )}
            />

            {/* Compact micro HP + ATB readiness bars under each sprite */}
            <div className={cn("mt-1.5 space-y-0.5", compactFormation ? "w-14 sm:w-16" : "w-16 sm:w-20")}>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-950/85 ring-1 ring-white/10">
                    <div
                        className={cn("h-full transition-[width] duration-200 ease-out", getEntityHealthBarColorClass(entity))}
                        style={{ width: `${hpPercent}%` }}
                    />
                </div>
                <div className="h-0.5 w-full overflow-hidden rounded-full bg-slate-950/75">
                    <div
                        className="h-full bg-amber-400/90 transition-[width] duration-75 ease-linear"
                        style={{ width: `${Math.min(100, Math.max(0, entity.actionProgress))}%` }}
                    />
                </div>
            </div>
        </button>
    );
};

export const BattleArena: React.FC<BattleArenaProps> = ({
    party,
    enemies,
    combatEvents,
    primaryEnemy,
    hasLivingEnemy,
    primaryEnemyLabel,
    focusedEntityId,
    onHoverEntity,
    onSelectEntity,
}) => {
    const [animationsEnabled, setAnimationsEnabled] = useState(true);
    const { motionsByEntityId, vfxCues, popups, critShakeKey, triggerDemoClash } =
        useCombatAnimationCues(party, enemies, combatEvents, animationsEnabled);

    if (!primaryEnemy || !hasLivingEnemy) {
        return (
            <div className="flex max-w-sm flex-col items-center gap-2 text-center text-slate-200">
                <Swords className="size-8 text-amber-300/80" aria-hidden="true" />
                <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-slate-400">
                    Encounter cleared
                </p>
                <p className="text-sm text-slate-300">
                    The next foe is already lurking nearby, so the log stays pinned in place.
                </p>
            </div>
        );
    }

    const livingEnemyCount = enemies.filter((enemy) => enemy.currentHp.gt(0)).length;

    return (
        <div
            key={critShakeKey > 0 ? `shake-${critShakeKey}` : "arena"}
            data-testid="battle-arena"
            data-animations={animationsEnabled ? "running" : "paused"}
            className={cn(
                "relative flex h-full w-full flex-col justify-between gap-3",
                critShakeKey > 0 && "battle-arena-shake",
            )}
        >
            {/* Atmospheric dungeon floor glow & center clash light */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-4 bottom-8 h-16 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(251,191,36,0.12)_0%,rgba(15,23,42,0)_72%)]"
            />

            {/* Top bar: dedicated slim header separated from combat canvas so popups never overlap */}
            <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-slate-950/65 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-300">
                    <span
                        className={cn(
                            "size-1.5 rounded-full",
                            animationsEnabled ? "bg-emerald-400" : "bg-slate-500",
                        )}
                    />
                    Battle Stage
                </span>

                <div className="flex items-center gap-1.5">
                    <button
                        type="button"
                        onClick={triggerDemoClash}
                        disabled={!animationsEnabled}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-amber-400/35 bg-amber-500/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-amber-200 transition-colors hover:border-amber-300/60 hover:bg-amber-500/25 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        <Sparkles className="size-3" aria-hidden="true" />
                        Preview Clash
                    </button>
                    <button
                        type="button"
                        onClick={() => setAnimationsEnabled((prev) => !prev)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/15 bg-slate-950/70 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-200 transition-colors hover:border-white/30 hover:bg-slate-900"
                    >
                        {animationsEnabled ? (
                            <>
                                <Pause className="size-3" aria-hidden="true" />
                                Pause Animations
                            </>
                        ) : (
                            <>
                                <Play className="size-3" aria-hidden="true" />
                                Play Animations
                            </>
                        )}
                    </button>
                </div>
            </div>

            {/* Center battle diorama: Party (left) vs Enemies (right) with top headroom for floating popups */}
            <div className="relative z-10 flex min-h-[180px] flex-1 items-center justify-between gap-3 px-2 pt-7 pb-2 sm:px-6">
                <ArenaVfxLayer vfxCues={vfxCues} />

                {/* Left: Party formation */}
                <div
                    data-testid="arena-party-formation"
                    className="relative z-10 flex max-w-[46%] flex-wrap items-end justify-center gap-x-2.5 gap-y-8 sm:gap-x-4"
                >
                    {party.map((hero, index) => (
                        <ArenaFighter
                            key={hero.id}
                            entity={hero}
                            index={index}
                            sideCount={party.length}
                            isEnemy={false}
                            isFocused={focusedEntityId === hero.id}
                            motion={motionsByEntityId[hero.id]}
                            popups={popups.filter((popup) => popup.targetId === hero.id)}
                            onHoverEntity={onHoverEntity}
                            onSelectEntity={onSelectEntity}
                        />
                    ))}
                </div>

                {/* Subtle center clash divider */}
                <div
                    aria-hidden="true"
                    className="pointer-events-none flex flex-col items-center gap-1 opacity-45"
                >
                    <Swords className="size-5 text-amber-300/75" />
                </div>

                {/* Right: Enemy formation */}
                <div
                    data-testid="arena-enemy-formation"
                    className="relative z-10 flex max-w-[46%] flex-wrap items-end justify-center gap-x-2.5 gap-y-8 sm:gap-x-4"
                >
                    {enemies.map((enemy, index) => (
                        <ArenaFighter
                            key={enemy.id}
                            entity={enemy}
                            index={index}
                            sideCount={enemies.length}
                            isEnemy={true}
                            isFocused={focusedEntityId === enemy.id}
                            motion={motionsByEntityId[enemy.id]}
                            popups={popups.filter((popup) => popup.targetId === enemy.id)}
                            onHoverEntity={onHoverEntity}
                            onSelectEntity={onSelectEntity}
                        />
                    ))}
                </div>
            </div>

            {/* Bottom enemy nameplate badge */}
            <div className="relative z-20 flex justify-center">
                <BadgeChip
                    tone="stage"
                    size="md"
                    className="max-w-full whitespace-normal px-3 py-1.5 text-center font-bold tracking-[0.2em]"
                >
                    {primaryEnemy.name}
                    {primaryEnemyLabel ? ` • ${primaryEnemyLabel}` : ""}
                    {enemies.length > 1 ? ` • ${livingEnemyCount}/${enemies.length} Alive` : ""}
                </BadgeChip>
            </div>
        </div>
    );
};
