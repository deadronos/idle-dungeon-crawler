import { ENCOUNTER_CONFIG, ENEMY_SCALING_CONFIG } from "./config/balanceConfig";
import type { CombatRatings } from "./entity.types";
import { ENEMY_ELEMENTS, type Attributes, type EnemyArchetype, type EnemyElement, type Entity } from "./entity.types";

const OFFENSIVE_ENEMY_ARCHETYPES: Array<Exclude<EnemyArchetype, "Support" | "Boss">> = ["Bruiser", "Skirmisher", "Caster"];
const capitalizeLabel = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

export const applyEnemyArchetypeBias = (attributes: Attributes, archetype: EnemyArchetype): Attributes => {
    const multipliers = ENEMY_SCALING_CONFIG.ARCHETYPE_ATTRIBUTE_MULTIPLIERS[archetype];
    if (!multipliers) {
        return attributes;
    }

    return {
        vit: attributes.vit * multipliers.vit,
        str: attributes.str * multipliers.str,
        dex: attributes.dex * multipliers.dex,
        int: attributes.int * multipliers.int,
        wis: attributes.wis * multipliers.wis,
    };
};

export const isBossArchetype = (archetype?: EnemyArchetype | null) => archetype === "Boss";

export const getEnemyArchetypePoolForFloor = (floor: number): EnemyArchetype[] => {
    if (floor % ENCOUNTER_CONFIG.BOSS_FLOOR_INTERVAL === 0) {
        return ["Boss"];
    }

    if (floor >= ENEMY_SCALING_CONFIG.ARCHETYPE_UNLOCK_FLOORS.SUPPORT_MIN_FLOOR) {
        return ["Bruiser", "Skirmisher", "Caster", "Support"];
    }

    if (floor >= ENEMY_SCALING_CONFIG.ARCHETYPE_UNLOCK_FLOORS.CASTER_MIN_FLOOR) {
        return ["Bruiser", "Skirmisher", "Caster"];
    }

    return ["Bruiser", "Skirmisher"];
};

export const getEncounterArchetypes = (floor: number, encounterSize: number): EnemyArchetype[] => {
    if (floor % ENCOUNTER_CONFIG.BOSS_FLOOR_INTERVAL === 0) {
        return ["Boss"];
    }

    const archetypes: EnemyArchetype[] = Array.from({ length: encounterSize }, (_, index) => {
        const offensivePool = floor >= ENEMY_SCALING_CONFIG.ARCHETYPE_UNLOCK_FLOORS.CASTER_MIN_FLOOR
            ? OFFENSIVE_ENEMY_ARCHETYPES
            : OFFENSIVE_ENEMY_ARCHETYPES.slice(0, 2);
        return offensivePool[(floor + index) % offensivePool.length];
    });

    if (floor >= ENEMY_SCALING_CONFIG.ARCHETYPE_UNLOCK_FLOORS.SUPPORT_MIN_FLOOR && encounterSize >= 2 && floor % 2 === 1) {
        archetypes[encounterSize - 1] = "Support";
    }

    return archetypes;
};

export const getEnemyElementForEncounter = (floor: number, encounterIndex = 0): EnemyElement => {
    return ENEMY_ELEMENTS[(floor + encounterIndex) % ENEMY_ELEMENTS.length];
};

export const getEnemyArchetypeLabel = (entity: Pick<Entity, "isEnemy" | "enemyArchetype" | "enemyElement">) => {
    if (!entity.isEnemy || !entity.enemyArchetype) {
        return null;
    }

    if ((entity.enemyArchetype === "Caster" || entity.enemyArchetype === "Boss") && entity.enemyElement) {
        return `${capitalizeLabel(entity.enemyElement)} ${entity.enemyArchetype}`;
    }

    return entity.enemyArchetype;
};

export const inferEnemyArchetype = (entity: Pick<Entity, "isEnemy" | "enemyArchetype" | "name">): EnemyArchetype | undefined => {
    if (!entity.isEnemy) {
        return undefined;
    }

    if (entity.enemyArchetype) {
        return entity.enemyArchetype;
    }

    if (entity.name.startsWith("Boss:")) {
        return "Boss";
    }

    return "Bruiser";
};

export const getEnemyCombatRatingBiases = (entity: Pick<Entity, "isEnemy" | "enemyArchetype" | "name">): Partial<CombatRatings> => {
    const archetype = inferEnemyArchetype(entity);
    if (!archetype) {
        return {};
    }

    return ENEMY_SCALING_CONFIG.ARCHETYPE_RATING_BIASES[archetype] ?? {};
};
