import { memo, useMemo } from "react";

import { BadgeChip, ProgressBar } from "@/components/game-ui/primitives";
import { Card } from "@/components/ui/card";
import type { Entity } from "@/game/entity";
import { getEnemyArchetypeLabel } from "@/game/entity";
import { getHeroBuildProfile, type HeroBuildState } from "@/game/heroBuilds";
import type { CombatEvent } from "@/game/store/types";
import { formatNumber } from "@/utils/format";
import {
  formatPercent,
  formatRatioPercent,
  getEntityHealthBarColorClass,
  getEntityResourceBarColorClass,
  ratioToClampedPercent,
} from "@/components/game-ui/helpers";

import { CombatEventStack } from "./CombatEventStack";
import { EntityTooltip } from "./EntityTooltip";
import { RetireHeroDialog } from "./RetireHeroDialog";
import { StatusBadgeList } from "./StatusBadgeList";

interface EntityCardProps {
  entity: Entity;
  buildState: HeroBuildState;
  combatEvents: CombatEvent[];
  alignRight?: boolean;
  isHighlighted?: boolean;
  onRetire: (entityId: string) => void;
}

export const EntityCard = memo(function EntityCard({
  entity,
  buildState,
  combatEvents,
  alignRight,
  isHighlighted = false,
  onRetire,
}: EntityCardProps) {
  // Memoize expensive calculations to prevent unnecessary re-renders
  const hpRatio = useMemo(
    () => (entity.maxHp.lte(0) ? 0 : entity.currentHp.dividedBy(entity.maxHp).toNumber()),
    [entity.currentHp, entity.maxHp]
  );
  const resourceRatio = useMemo(
    () =>
      entity.maxResource.lte(0)
        ? 0
        : entity.currentResource.dividedBy(entity.maxResource).toNumber(),
    [entity.currentResource, entity.maxResource]
  );
  const expRatio = useMemo(
    () => (entity.expToNext.gt(0) ? entity.exp.dividedBy(entity.expToNext).toNumber() : 0),
    [entity.exp, entity.expToNext]
  );
  const tooltipId = useMemo(() => `${entity.id}-stats-tooltip`, [entity.id]);

  // Memoize build profile calculation - this is expensive
  const buildProfile = useMemo(() => getHeroBuildProfile(entity, buildState), [entity, buildState]);

  // Filter combat events for this entity only
  const entityCombatEvents = useMemo(
    () =>
      combatEvents.filter((event) => event.sourceId === entity.id || event.targetId === entity.id),
    [combatEvents, entity.id]
  );

  return (
    <Card
      data-entity-id={entity.id}
      data-highlighted={isHighlighted ? "true" : undefined}
      className={`relative hover:z-40 focus-within:z-40 shrink-0 snap-start overflow-visible transition-all ${
        isHighlighted
          ? "border-amber-400/80 bg-slate-800/85 ring-2 ring-amber-400/75 shadow-[0_0_20px_rgba(251,191,36,0.28)]"
          : "border-slate-700/60 bg-slate-800/45"
      } ${entity.currentHp.lte(0) ? "opacity-50 grayscale" : "hover:border-slate-500/80 shadow-md"}`}
    >
      <div className="p-3 space-y-2.5">
        <div className={`flex justify-between items-start gap-2 ${alignRight ? "flex-row-reverse" : ""}`}>
          <div className="min-w-0">
            <h3 className="font-bold text-slate-100 text-sm sm:text-base leading-tight truncate">
              {entity.name}
            </h3>
            <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-[0.18em]">
              {entity.isEnemy && getEnemyArchetypeLabel(entity)
                ? `${entity.class} • ${getEnemyArchetypeLabel(entity)}`
                : entity.class}
            </p>
            {!entity.isEnemy && buildProfile.passive ? (
              <p className="mt-1 text-[10px] text-slate-400 truncate">
                Passive:{" "}
                <span className="font-semibold text-slate-200">
                  {buildProfile.passive.name}
                </span>
              </p>
            ) : null}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-black tabular-nums whitespace-nowrap text-amber-400 text-sm">Lv {entity.level}</span>
            <RetireHeroDialog entity={entity} onRetire={onRetire} />
          </div>
        </div>

        <div
          className="relative group w-full h-16 sm:h-[4.5rem] flex justify-center items-center px-14"
          tabIndex={0}
          aria-describedby={tooltipId}
        >
          {!entity.isEnemy ? (
            <div
              data-testid={`build-badges-${entity.id}`}
              className="pointer-events-none absolute right-0 top-0 z-10 flex max-w-[40%] flex-wrap justify-end gap-1"
            >
              <BadgeChip tone="violet" size="xs">
                {buildProfile.talents.reduce(
                  (total, talent) => total + talent.currentRank,
                  0,
                )}
                R
              </BadgeChip>
              <BadgeChip tone="sky" size="xs">
                {buildProfile.equippedItems.length}G
              </BadgeChip>
            </div>
          ) : null}
          <StatusBadgeList entity={entity} />
          <img src={entity.image} alt={entity.name} className="h-full object-contain drop-shadow-md" />
          <CombatEventStack entityId={entity.id} combatEvents={entityCombatEvents} />
          <EntityTooltip
            entity={entity}
            tooltipId={tooltipId}
            buildState={buildState}
            buildProfile={buildProfile}
          />
          {entity.activeSkill && (
            <BadgeChip
              tone="amber-glow"
              size="sm"
              className="pointer-events-none absolute left-1/2 top-0 z-20 -translate-x-1/2 -translate-y-1/2 text-[9px] sm:text-[10px] font-bold tracking-wide"
            >
              {entity.activeSkill}
            </BadgeChip>
          )}
        </div>

        <div className="space-y-2">
          <ProgressBar
            label="HP"
            value={`${formatNumber(entity.currentHp)} / ${formatNumber(entity.maxHp)}`}
            percent={ratioToClampedPercent(hpRatio)}
            colorClassName={getEntityHealthBarColorClass(entity)}
            captionPosition="overlay"
            barClassName="h-4 min-h-4 rounded border border-slate-900 bg-slate-950/60"
            captionClassName="text-[10px] sm:text-xs"
            fillClassName="absolute inset-y-0 left-0 duration-200 ease-out"
          />

          <ProgressBar
            label="Resource"
            value={`${formatNumber(entity.currentResource)} / ${formatNumber(entity.maxResource)}`}
            percent={ratioToClampedPercent(resourceRatio)}
            colorClassName={getEntityResourceBarColorClass(entity)}
            captionPosition="overlay"
            barClassName="h-3.5 min-h-3.5 rounded border border-slate-900 bg-slate-950/60"
            captionClassName="text-[9px] sm:text-[10px]"
            fillClassName="absolute inset-y-0 left-0 duration-200 ease-out"
          />

          <ProgressBar
            label="Action Readiness"
            value={formatPercent(Math.floor(entity.actionProgress))}
            percent={entity.actionProgress}
            colorClassName="bg-amber-400"
            barClassName="h-1.5 min-h-1.5 rounded border border-slate-800 bg-slate-900"
            captionClassName="text-[9px] text-slate-400 font-semibold"
            fillClassName="absolute inset-y-0 left-0 duration-75 ease-linear"
          />
        </div>

        {!entity.isEnemy && (
          <div className="pt-1 border-t border-slate-700/50">
            <ProgressBar
              label="Experience"
              value={formatRatioPercent(expRatio)}
              percent={ratioToClampedPercent(expRatio)}
              colorClassName="bg-indigo-500"
              barClassName="h-1.5 w-full"
              trackClassName="bg-slate-900"
              captionClassName="mb-1 text-[9px] text-slate-400 font-semibold"
            />
          </div>
        )}
      </div>
    </Card>
  );
});
