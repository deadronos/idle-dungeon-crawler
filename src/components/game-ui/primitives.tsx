import React from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

import { getStatusChipToneClass, ratioToClampedPercent } from "./helpers";
import type { DisplayStat } from "./viewModels";

const BACKDROP_VARIANTS = {
    dungeon: "flex-2 flex flex-col items-center justify-center relative w-full h-full overflow-hidden",
    shop: "flex flex-1 items-start lg:items-center justify-center w-full h-full overflow-y-auto p-4 sm:p-6 lg:p-8",
    party: "flex flex-1 items-start w-full h-full overflow-y-auto p-4 sm:p-6 lg:p-8",
    creation: "flex items-center justify-center min-h-screen px-4 pt-20 pb-8 sm:py-8",
} as const;

export const DungeonBackdrop: React.FC<{
    variant?: keyof typeof BACKDROP_VARIANTS;
    className?: string;
    children: React.ReactNode;
}> = ({ variant = "dungeon", className, children }) => (
    <div
        className={cn(
            "bg-[url('/assets/dungeon_bg.png')] bg-cover bg-center shadow-[inset_0_0_150px_rgba(0,0,0,0.92)]",
            BACKDROP_VARIANTS[variant],
            className,
        )}
    >
        {children}
    </div>
);

const GAME_PANEL_TONES = {
    default: "bg-slate-900/80 border-slate-700/50 shadow-xl",
    glass: "bg-slate-900/85 backdrop-blur-md border-slate-700/50 shadow-xl",
    prestige:
        "bg-slate-900/80 backdrop-blur-md border-fuchsia-700/50 shadow-xl [box-shadow:0_0_15px_rgba(192,38,211,0.1)]",
    creation: "bg-slate-900/90 backdrop-blur-xl border-slate-700 shadow-2xl",
    roster: "bg-slate-900/15 border-slate-700/50 shadow-xl",
} as const;

export const GamePanel: React.FC<
    React.ComponentProps<typeof Card> & {
        tone?: keyof typeof GAME_PANEL_TONES;
    }
> = ({ tone = "default", className, ...props }) => (
    <Card className={cn(GAME_PANEL_TONES[tone], className)} {...props} />
);

const SURFACE_PANEL_VARIANTS = {
    glass: "w-full rounded-2xl border border-white/10 bg-slate-950/70 backdrop-blur-md shadow-[0_0_30px_rgba(15,23,42,0.8)]",
    solid: "w-full rounded-2xl border border-white/10 bg-slate-900/70",
    stage: "rounded-2xl border border-white/10 bg-slate-900/1",
    log: "w-full shrink-0 rounded-2xl border border-white/10 bg-gradient-to-b from-slate-900/90 to-slate-950/90",
} as const;

export const PanelSurface: React.FC<
    React.ComponentProps<"div"> & {
        variant?: keyof typeof SURFACE_PANEL_VARIANTS;
    }
> = ({ variant = "glass", className, ...props }) => (
    <div className={cn(SURFACE_PANEL_VARIANTS[variant], className)} {...props} />
);

const SUB_CARD_TONES = {
    default: "border-slate-700/60 bg-slate-800/70",
    dark: "border-slate-700/60 bg-slate-900/70",
    subtle: "border-slate-700/50 bg-slate-800/60",
    stat: "border-slate-700/50 bg-slate-800/70",
    prestige: "border-fuchsia-700/30 bg-slate-900/70",
    "prestige-highlight": "border-fuchsia-700/40 bg-fuchsia-950/30",
    unlocked: "border-emerald-400/40 bg-emerald-500/10",
} as const;

export type SubCardTone = keyof typeof SUB_CARD_TONES;

export const SubCard: React.FC<
    React.ComponentProps<"div"> & {
        tone?: SubCardTone;
    }
> = ({ tone = "default", className, ...props }) => (
    <div
        className={cn("rounded-xl border", SUB_CARD_TONES[tone], className)}
        {...props}
    />
);

const SECTION_HEADER_SIZES = {
    xs: "text-[9px] font-black uppercase tracking-[0.28em]",
    sm: "text-[10px] font-black uppercase tracking-[0.22em]",
    md: "text-xs font-black uppercase tracking-[0.2em]",
    eyebrow: "text-[11px] font-bold uppercase tracking-[0.2em]",
} as const;

const SECTION_HEADER_TONES = {
    muted: "text-slate-500",
    slate: "text-slate-300",
    subtle: "text-slate-300/70",
    amber: "text-amber-200/85",
    violet: "text-violet-200/85",
    emerald: "text-emerald-200/80",
    cyan: "text-cyan-200/80",
} as const;

export const SectionHeader: React.FC<{
    children: React.ReactNode;
    size?: keyof typeof SECTION_HEADER_SIZES;
    tone?: keyof typeof SECTION_HEADER_TONES;
    as?: "h5" | "p" | "span";
    className?: string;
}> = ({ children, size = "sm", tone = "muted", as: Component = "h5", className }) => (
    <Component
        className={cn(SECTION_HEADER_SIZES[size], SECTION_HEADER_TONES[tone], className)}
    >
        {children}
    </Component>
);

const BADGE_CHIP_SIZES = {
    xs: "px-1.5 py-0.5 text-[9px] tracking-[0.18em] shadow-md backdrop-blur-sm",
    sm: "px-2 py-0.5 text-[10px] tracking-[0.18em]",
    md: "px-2.5 py-0.5 text-[10px] tracking-[0.2em]",
    lg: "px-3 py-0.5 text-xs tracking-wider",
} as const;

const BADGE_CHIP_TONES = {
    neutral: "border-slate-600/70 bg-slate-950/70 text-slate-300",
    amber: "border-amber-400/30 bg-amber-500/10 text-amber-200",
    "amber-glow": "border-amber-300/40 bg-slate-950/90 text-amber-200 shadow-lg",
    violet: "border-violet-400/25 bg-slate-950/85 text-violet-100",
    "violet-soft": "border-violet-400/30 bg-violet-950/30 text-violet-200",
    sky: "border-sky-400/25 bg-slate-950/85 text-sky-100",
    emerald: getStatusChipToneClass("buff"),
    red: getStatusChipToneClass("debuff"),
    stage: "border-white/10 bg-slate-950/55 text-slate-200 shadow-[0_0_18px_rgba(15,23,42,0.35)]",
} as const;

export type BadgeChipTone = keyof typeof BADGE_CHIP_TONES;

export const BadgeChip: React.FC<{
    children: React.ReactNode;
    tone?: BadgeChipTone;
    size?: keyof typeof BADGE_CHIP_SIZES;
    className?: string;
}> = ({ children, tone = "neutral", size = "sm", className }) => (
    <span
        className={cn(
            "inline-flex items-center justify-center whitespace-nowrap tabular-nums rounded-full border font-black uppercase",
            BADGE_CHIP_SIZES[size],
            BADGE_CHIP_TONES[tone],
            className,
        )}
    >
        {children}
    </span>
);

export const ActionButton: React.FC<React.ComponentProps<typeof Button>> = ({
    type = "button",
    ...props
}) => <Button type={type} {...props} />;

export const UpgradeCard: React.FC<{
    icon: React.ReactNode;
    title: React.ReactNode;
    description: React.ReactNode;
    badge?: React.ReactNode;
    badgeClassName?: string;
    titleClassName?: string;
    tone?: SubCardTone;
    className?: string;
    children?: React.ReactNode;
}> = ({
    icon,
    title,
    description,
    badge,
    badgeClassName,
    titleClassName,
    tone = "default",
    className,
    children,
}) => (
    <SubCard tone={tone} className={cn("p-4 flex flex-col gap-3", className)}>
        <div className="flex-1 flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
                <div className={cn("flex items-center gap-2 font-bold text-slate-100 leading-snug", titleClassName)}>
                    {icon}
                    <span>{title}</span>
                </div>
                <p className="text-xs leading-relaxed text-slate-400 mt-1">{description}</p>
            </div>
            {badge !== undefined ? (
                <span
                    className={cn(
                        "text-xs font-black uppercase tracking-wider shrink-0 whitespace-nowrap tabular-nums",
                        badgeClassName,
                    )}
                >
                    {badge}
                </span>
            ) : null}
        </div>
        {children ? <div className="mt-auto space-y-2.5">{children}</div> : null}
    </SubCard>
);

export const MetricRow: React.FC<{
    icon: React.ReactNode;
    label: React.ReactNode;
    value: React.ReactNode;
    tone?: SubCardTone;
    labelClassName?: string;
    valueClassName?: string;
    className?: string;
}> = ({
    icon,
    label,
    value,
    tone = "stat",
    labelClassName,
    valueClassName,
    className,
}) => (
    <SubCard tone={tone} className={cn("px-4 py-3.5 flex items-center justify-between gap-3", className)}>
        <div className={cn("flex items-center gap-2.5 font-bold min-w-0", labelClassName)}>
            {icon}
            <span className="truncate">{label}</span>
        </div>
        <span className={cn("text-lg font-black tabular-nums tracking-tight shrink-0", valueClassName)}>{value}</span>
    </SubCard>
);

export function SegmentedControl<T extends string>({
    options,
    value,
    onChange,
    className,
}: {
    options: ReadonlyArray<{ value: T; label: string }>;
    value: T;
    onChange: (nextValue: T) => void;
    className?: string;
}) {
    return (
        <div
            className={cn(
                "inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-950/70 p-1",
                className,
            )}
        >
            {options.map((option) => {
                const isActive = option.value === value;
                return (
                    <button
                        key={option.value}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => onChange(option.value)}
                        className={cn(
                            "cursor-pointer px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] rounded-md transition-all",
                            isActive
                                ? "bg-slate-700/95 text-slate-50 shadow-sm ring-1 ring-white/10"
                                : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-200",
                        )}
                    >
                        {option.label}
                    </button>
                );
            })}
        </div>
    );
}

export const StatRow: React.FC<{
    label: string;
    value: React.ReactNode;
    accent?: boolean;
    className?: string;
}> = ({ label, value, accent, className }) => (
    <div
        className={cn(
            "flex items-center justify-between gap-3 rounded-lg px-3 py-2",
            accent
                ? "border border-slate-600/50 bg-slate-800/70"
                : "border border-slate-700/30 bg-slate-900/40",
            className,
        )}
    >
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 truncate">
            {label}
        </span>
        <span className="text-sm font-black tabular-nums text-slate-100 shrink-0">{value}</span>
    </div>
);

const GRID_COLUMNS = {
    2: "grid-cols-2",
    3: "grid-cols-2 sm:grid-cols-3",
    4: "grid-cols-2 sm:grid-cols-4",
    5: "grid-cols-3 sm:grid-cols-5",
} as const;

export const RatingGrid: React.FC<{
    items: DisplayStat[];
    columns?: keyof typeof GRID_COLUMNS;
    className?: string;
    itemClassName?: string;
}> = ({ items, columns = 4, className, itemClassName }) => (
    <div className={cn("grid gap-1.5", GRID_COLUMNS[columns], className)}>
        {items.map((item) => (
            <div
                key={item.label}
                className={cn(
                    "flex flex-col items-center rounded-xl border border-slate-700/50 bg-slate-800/80 py-2 px-1.5",
                    itemClassName,
                )}
            >
                <span className="text-[9px] font-black uppercase tracking-wider text-slate-400">
                    {item.label}
                </span>
                <span className="mt-0.5 text-sm font-black tabular-nums text-slate-100">{item.value}</span>
            </div>
        ))}
    </div>
);

export const ProgressBar: React.FC<{
    percent: number;
    colorClassName: string;
    label?: React.ReactNode;
    value?: React.ReactNode;
    captionPosition?: "top" | "overlay";
    className?: string;
    trackClassName?: string;
    fillClassName?: string;
    captionClassName?: string;
    barClassName?: string;
}> = ({
    percent,
    colorClassName,
    label,
    value,
    captionPosition = "top",
    className,
    trackClassName,
    fillClassName,
    captionClassName,
    barClassName,
}) => (
    <div className={cn("space-y-1", className)}>
        {captionPosition === "top" && (label || value) ? (
            <div
                className={cn(
                    "flex justify-between gap-2 text-[10px] font-bold uppercase tracking-wider text-slate-400",
                    captionClassName,
                )}
            >
                <span>{label}</span>
                <span className="tabular-nums">{value}</span>
            </div>
        ) : null}
        <div
            className={cn(
                "relative overflow-hidden rounded-full bg-slate-700/60",
                barClassName,
                trackClassName,
            )}
        >
            <div
                className={cn(
                    "h-full rounded-full transition-all",
                    colorClassName,
                    fillClassName,
                )}
                style={{ width: `${ratioToClampedPercent(percent / 100)}%` }}
            />
            {captionPosition === "overlay" && (label || value) ? (
                <span
                    className={cn(
                        "absolute inset-0 z-10 flex items-center justify-between gap-2 px-2 font-bold text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]",
                        captionClassName,
                    )}
                >
                    <span>{label}</span>
                    <span className="tabular-nums">{value}</span>
                </span>
            ) : null}
        </div>
    </div>
);

export const StatusChip: React.FC<{
    label: string;
    polarity: "buff" | "debuff";
    className?: string;
}> = ({ label, polarity, className }) => (
    <BadgeChip
        size="xs"
        tone={polarity === "buff" ? "emerald" : "red"}
        className={className}
    >
        {label}
    </BadgeChip>
);
