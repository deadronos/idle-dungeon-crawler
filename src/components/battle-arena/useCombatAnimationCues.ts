import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { Entity } from "@/game/entity";
import type { CombatEvent } from "@/game/store/types";

export type FighterMotionKind =
    | "lunge"
    | "shoot"
    | "cast"
    | "hit"
    | "crit-hit"
    | "heal"
    | "dodge"
    | "parry";

export type ArenaVfxKind = "slash" | "crit-slash" | "arrow" | "spell-bolt" | "heal-ring" | "parry-spark";

export interface FighterMotionCue {
    cueId: string;
    kind: FighterMotionKind;
}

export interface FighterPopupCue {
    id: string;
    targetId: string;
    text: string;
    tone: "damage" | "crit" | "heal" | "dodge" | "parry" | "skill";
}

export interface ArenaVfxCue {
    id: string;
    kind: ArenaVfxKind;
    direction: "right" | "left";
    targetId?: string;
}

const CUE_LIFETIME_MS = 480;
const POPUP_LIFETIME_MS = 780;
const SHAKE_LIFETIME_MS = 300;
const MAX_ACTIVE_VFX = 6;
const MAX_ACTIVE_POPUPS = 8;

const getAttackStyleForEntity = (entity: Entity | undefined): "lunge" | "shoot" | "cast" => {
    if (!entity) {
        return "lunge";
    }
    if (entity.class === "Archer" || entity.enemyArchetype === "Skirmisher") {
        return "shoot";
    }
    if (entity.class === "Cleric" || entity.enemyArchetype === "Caster") {
        return "cast";
    }
    return "lunge";
};

export const useCombatAnimationCues = (
    party: Entity[],
    enemies: Entity[],
    combatEvents: CombatEvent[],
    animationsEnabled: boolean,
) => {
    const [motionsByEntityId, setMotionsByEntityId] = useState<Record<string, FighterMotionCue>>({});
    const [vfxCues, setVfxCues] = useState<ArenaVfxCue[]>([]);
    const [popups, setPopups] = useState<FighterPopupCue[]>([]);
    const [critShakeKey, setCritShakeKey] = useState(0);

    const seenEventIdsRef = useRef<Set<string>>(new Set());
    const timersRef = useRef<number[]>([]);
    const demoSequenceRef = useRef(0);

    const entityById = useMemo(() => {
        const map = new Map<string, Entity>();
        for (const hero of party) {
            map.set(hero.id, hero);
        }
        for (const enemy of enemies) {
            map.set(enemy.id, enemy);
        }
        return map;
    }, [party, enemies]);

    const scheduleTimer = useCallback((fn: () => void, delayMs: number) => {
        const timerId = window.setTimeout(() => {
            timersRef.current = timersRef.current.filter((id) => id !== timerId);
            fn();
        }, delayMs);
        timersRef.current.push(timerId);
    }, []);

    useEffect(() => {
        return () => {
            for (const timerId of timersRef.current) {
                window.clearTimeout(timerId);
            }
            timersRef.current = [];
        };
    }, []);

    const pushCue = useCallback(
        (params: {
            id: string;
            source?: Entity;
            target?: Entity;
            kind: CombatEvent["kind"];
            text: string;
            isCrit?: boolean;
        }) => {
            const { id, source, target, kind, text, isCrit } = params;
            const direction: "right" | "left" = source?.isEnemy ? "left" : "right";
            const attackStyle = getAttackStyleForEntity(source);

            const nextMotions: Array<{ entityId: string; cue: FighterMotionCue }> = [];
            let nextVfx: ArenaVfxCue | null = null;
            let nextPopup: FighterPopupCue | null = null;

            if (kind === "damage" || kind === "crit") {
                const isCritical = Boolean(isCrit || kind === "crit");
                const popupText = isCritical && !/^crit\b/i.test(text) ? `CRIT ${text}` : text;
                if (source) {
                    nextMotions.push({
                        entityId: source.id,
                        cue: { cueId: `${id}-src`, kind: attackStyle },
                    });
                }
                if (target) {
                    nextMotions.push({
                        entityId: target.id,
                        cue: { cueId: `${id}-tgt`, kind: isCritical ? "crit-hit" : "hit" },
                    });
                    nextPopup = {
                        id: `${id}-pop`,
                        targetId: target.id,
                        text: popupText,
                        tone: isCritical ? "crit" : "damage",
                    };
                }

                if (attackStyle === "shoot") {
                    nextVfx = { id: `${id}-vfx`, kind: "arrow", direction, targetId: target?.id };
                } else if (attackStyle === "cast") {
                    nextVfx = { id: `${id}-vfx`, kind: "spell-bolt", direction, targetId: target?.id };
                } else {
                    nextVfx = {
                        id: `${id}-vfx`,
                        kind: isCritical ? "crit-slash" : "slash",
                        direction,
                        targetId: target?.id,
                    };
                }

                if (isCritical) {
                    setCritShakeKey((prev) => prev + 1);
                    scheduleTimer(() => setCritShakeKey(0), SHAKE_LIFETIME_MS);
                }
            } else if (kind === "heal") {
                if (source) {
                    nextMotions.push({
                        entityId: source.id,
                        cue: { cueId: `${id}-src`, kind: "cast" },
                    });
                }
                if (target) {
                    nextMotions.push({
                        entityId: target.id,
                        cue: { cueId: `${id}-tgt`, kind: "heal" },
                    });
                    nextVfx = { id: `${id}-vfx`, kind: "heal-ring", direction, targetId: target.id };
                    nextPopup = {
                        id: `${id}-pop`,
                        targetId: target.id,
                        text,
                        tone: "heal",
                    };
                }
            } else if (kind === "dodge") {
                if (source) {
                    nextMotions.push({
                        entityId: source.id,
                        cue: { cueId: `${id}-src`, kind: attackStyle },
                    });
                }
                if (target) {
                    nextMotions.push({
                        entityId: target.id,
                        cue: { cueId: `${id}-tgt`, kind: "dodge" },
                    });
                    nextPopup = {
                        id: `${id}-pop`,
                        targetId: target.id,
                        text,
                        tone: "dodge",
                    };
                }
            } else if (kind === "parry") {
                if (source) {
                    nextMotions.push({
                        entityId: source.id,
                        cue: { cueId: `${id}-src`, kind: attackStyle },
                    });
                }
                if (target) {
                    nextMotions.push({
                        entityId: target.id,
                        cue: { cueId: `${id}-tgt`, kind: "parry" },
                    });
                    nextVfx = { id: `${id}-vfx`, kind: "parry-spark", direction, targetId: target.id };
                    nextPopup = {
                        id: `${id}-pop`,
                        targetId: target.id,
                        text,
                        tone: "parry",
                    };
                }
            } else if (kind === "skill" && source) {
                nextMotions.push({
                    entityId: source.id,
                    cue: { cueId: `${id}-src`, kind: attackStyle === "lunge" ? "cast" : attackStyle },
                });
                nextPopup = {
                    id: `${id}-pop`,
                    targetId: source.id,
                    text,
                    tone: "skill",
                };
            }

            if (nextMotions.length > 0) {
                setMotionsByEntityId((prev) => {
                    const updated = { ...prev };
                    for (const item of nextMotions) {
                        updated[item.entityId] = item.cue;
                    }
                    return updated;
                });

                scheduleTimer(() => {
                    setMotionsByEntityId((prev) => {
                        let changed = false;
                        const updated = { ...prev };
                        for (const item of nextMotions) {
                            if (updated[item.entityId]?.cueId === item.cue.cueId) {
                                delete updated[item.entityId];
                                changed = true;
                            }
                        }
                        return changed ? updated : prev;
                    });
                }, CUE_LIFETIME_MS);
            }

            if (nextVfx) {
                const vfxItem = nextVfx;
                setVfxCues((prev) => [...prev.slice(-(MAX_ACTIVE_VFX - 1)), vfxItem]);
                scheduleTimer(() => {
                    setVfxCues((prev) => prev.filter((cue) => cue.id !== vfxItem.id));
                }, CUE_LIFETIME_MS);
            }

            if (nextPopup) {
                const popupItem = nextPopup;
                setPopups((prev) => [...prev.slice(-(MAX_ACTIVE_POPUPS - 1)), popupItem]);
                scheduleTimer(() => {
                    setPopups((prev) => prev.filter((item) => item.id !== popupItem.id));
                }, POPUP_LIFETIME_MS);
            }
        },
        [scheduleTimer],
    );

    useEffect(() => {
        if (!animationsEnabled) {
            return;
        }

        const unseenEvents = combatEvents.filter((event) => !seenEventIdsRef.current.has(event.id));
        if (unseenEvents.length === 0) {
            return;
        }

        for (const event of unseenEvents) {
            seenEventIdsRef.current.add(event.id);
        }

        // Prevent unbounded memory growth on long sessions
        if (seenEventIdsRef.current.size > 300) {
            const activeIds = new Set(combatEvents.map((event) => event.id));
            seenEventIdsRef.current = activeIds;
        }

        const recentBatch = unseenEvents.slice(-6);
        const critDamageTargets = new Set(
            recentBatch
                .filter((event) => event.kind === "damage" && event.isCrit && event.targetId)
                .map((event) => event.targetId as string),
        );

        for (const event of recentBatch) {
            // Avoid duplicating a standalone "CRIT" pill when the same tick already emitted a crit damage event
            if (event.kind === "crit" && event.targetId && critDamageTargets.has(event.targetId)) {
                continue;
            }
            pushCue({
                id: event.id,
                source: event.sourceId ? entityById.get(event.sourceId) : undefined,
                target: event.targetId ? entityById.get(event.targetId) : undefined,
                kind: event.kind,
                text: event.text,
                isCrit: event.isCrit,
            });
        }
    }, [animationsEnabled, combatEvents, entityById, pushCue]);

    const triggerDemoClash = useCallback(() => {
        const livingHeroes = party.filter((hero) => hero.currentHp.gt(0));
        const livingEnemies = enemies.filter((enemy) => enemy.currentHp.gt(0));
        const primaryHero = livingHeroes[0] ?? party[0];
        const primaryEnemy = livingEnemies[0] ?? enemies[0];
        if (!primaryHero || !primaryEnemy) {
            return;
        }

        demoSequenceRef.current += 1;
        const seq = demoSequenceRef.current;

        // 1. Primary hero strike
        pushCue({
            id: `demo-${seq}-1`,
            source: primaryHero,
            target: primaryEnemy,
            kind: "damage",
            text: "-48",
        });

        // 2. Enemy counter-attack (parry or hit)
        scheduleTimer(() => {
            pushCue({
                id: `demo-${seq}-2`,
                source: primaryEnemy,
                target: primaryHero,
                kind: primaryHero.class === "Warrior" ? "parry" : "dodge",
                text: primaryHero.class === "Warrior" ? "PARRY" : "DODGE",
            });
        }, 420);

        // 3. Secondary hero or crit finisher
        const secondHero = livingHeroes[1] ?? primaryHero;
        scheduleTimer(() => {
            if (secondHero.class === "Cleric") {
                pushCue({
                    id: `demo-${seq}-3`,
                    source: secondHero,
                    target: primaryHero,
                    kind: "heal",
                    text: "+36",
                });
            } else {
                pushCue({
                    id: `demo-${seq}-3`,
                    source: secondHero,
                    target: primaryEnemy,
                    kind: "crit",
                    text: "CRIT -112!",
                    isCrit: true,
                });
            }
        }, 860);
    }, [enemies, party, pushCue, scheduleTimer]);

    return {
        motionsByEntityId,
        vfxCues,
        popups,
        critShakeKey,
        triggerDemoClash,
    };
};
