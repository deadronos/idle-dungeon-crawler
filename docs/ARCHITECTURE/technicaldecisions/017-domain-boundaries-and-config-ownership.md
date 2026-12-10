# 017 - Domain Boundaries, Config Ownership, and Save Migration Contract

**Date:** 2026-12-10
**Status:** Accepted
**Related Issues:** #162

## Context

Following the state-management migration ([002 - State Management Evolution](002-state-management-evolution.md)) and initial combat-formula centralization ([003 - Code Quality and Performance Improvements](003-code-quality-improvements.md)), balance constants and domain responsibilities remained spread across multiple gameplay modules:

- Combat tuning lived in `combatFormulas.ts`, `constants.ts`, `combatEvents.ts`, `statusEffects.ts`, `combatAi.ts`, `entity.types.ts`, `entity.enemies.ts`, and `entity.factories.ts`.
- Progression tuning lived inline across `upgrades.ts`, `progressionMath.ts`, `partyProgression.ts`, `equipmentProgression.ts`, `progressionRules.prestige.ts`, `progressionRules.party.ts`, `simulationProgression.ts`, `heroBuilds/shared.ts`, and `store/types.ts`.
- `src/game/engine/encounter.ts` mixed encounter generation, entity cloning/hydration, `GameState` factory initialization, and floor/wipe transitions.
- `src/game/equipmentProgression.ts` mixed runtime tier/capacity queries, victory loot generation, and the legacy save migration adapter (`createLegacyEquipmentProgression`).
- Save validation (`toPartialGameState`) omitted `activeSection: "party"` and the v6 regional fields (`currentRegionId`, `currentRegionFloor`, `regionProgress`, `highestRegionFloorCleared`), while save migration transitions lacked dedicated per-version tests.

## Decision

### 1. Single-Ownership Balance Configuration (`src/game/config/`)

All numeric balance and tuning constants are owned in `src/game/config/` with zero gameplay value changes:

- `src/game/config/combatBalance.ts` — simulation tick timing, ATB pacing, hit/parry/penetration/armor/tenacity/crit/resistance constants, base stats, rating/derived multipliers, status effect rates/durations, enemy AI multipliers, enemy level/archetype scaling, and encounter cadence.
- `src/game/config/progressionBalance.ts` — hero XP curve, enemy defeat rewards, meta-upgrade cost/bonus scaling, prestige base costs/growth/retirement rewards, party slot milestones/recruit costs, equipment capacity/tier/drop weights, and default talent max rank.
- `src/game/config/balanceConfig.ts` & `src/game/config/index.ts` — canonical `BALANCE_CONFIG` aggregate and barrel exports.

Existing module exports (`combatFormulas.ts`, `constants.ts`, `statusEffects.ts`, `progressionMath.ts`, `partyProgression.ts`, `equipmentProgression.ts`, `prestigeUpgrades.ts`, `entity.types.ts`, etc.) re-export from `src/game/config/` so public APIs remain backward compatible while tuning changes occur in one place.

### 2. Layered Domain Boundaries

Dependencies flow downward without mixing UI, persistence, and simulation internals:

- **Config (`src/game/config/`)**: Pure data constants; depends only on entity/store type definitions (`import type`).
- **Domain Rules & Queries (`src/game/`)**:
  - `entity.*.ts`, `classTemplates.ts`, `heroBuilds/` — entity stat derivation, class definitions, passives, talents, and equipment catalog/instances.
  - `upgrades.ts`, `prestigeUpgrades.ts`, `partyProgression.ts`, `progressionMath.ts`, `regions.ts` — pure cost, reward, XP, and unlock queries.
  - `equipmentProgression.queries.ts` (tier/capacity/sell queries), `equipmentProgression.loot.ts` (victory loot rolling), and `equipmentProgression.legacy.ts` (legacy save migration adapter only), re-exported via `equipmentProgression.ts`.
  - `progressionRules.*.ts` — pure `GameState -> Partial<GameState> | null` progression transitions re-exported via `progressionRules.ts`.
- **Simulation Engine (`src/game/engine/`)**:
  - `simulation.ts` — tick orchestration and public engine barrel.
  - `entityHydration.ts` — `cloneEntity`, `clearEncounterState`, `recoverHpAfterVictory`, `recalculateParty`, and `hydrateEntity`.
  - `gameStateFactory.ts` — `createInitialGameState` across all store slices.
  - `encounter.ts` — floor sizing, boss cadence, enemy encounter creation, and floor/wipe transitions (re-exporting `cloneEntity`, `recalculateParty`, and `createInitialGameState` for compatibility).
  - `simulationProgression.ts`, `turnResolution.ts`, `combatAi.ts`, `combatMath.ts`, `statusEffects.ts`, `combatEvents.ts`, `simulationDraft.ts`.
- **Store & Persistence (`src/game/store/`)**:
  - `hotSimulationSlice.ts`, `progressionSlice.ts`, `regionSlice.ts`, `uiSlice.ts`, `gameStore.tsx`, `selectors.ts`.
  - `persistence.ts` barrel over `persistence.types.ts`, `persistence.validation.ts`, `persistence.migrations.ts`, `persistence.serialization.ts`.
- **UI (`src/components/`)**: Subscribes through store selectors/hooks and calls store actions/query helpers without embedding simulation or persistence logic.

### 3. Explicit Save Compatibility & Migration Contract

`GAME_STATE_EXPORT_VERSION` is derived from `LEGACY_UNVERSIONED_SAVE_VERSION + SAVE_MIGRATIONS.length` (currently `6`).

| Transition | Responsibility |
| --- | --- |
| `v0 -> v1` | `normalizeSaveEnvelope` wraps unversioned raw state objects into `{ version: 0, savedAt, state }`; step 0 produces a shallow copy into v1. |
| `v1 -> v2` | Sanitizes `party` and `enemies` combat/status fields, clears transient `combatEvents`, and backfills `talentProgression` and `equipmentProgression`. |
| `v2 -> v3` | Converts legacy `inventoryItemIds` / `equippedItemIdsByHeroId` equipment saves into `EquipmentItemInstance[]` via `equipmentProgression.legacy.ts`. |
| `v3 -> v4` | Converts legacy `unlockedTalentIdsByHeroId` arrays into rank-1 `talentRanksByHeroId` maps. |
| `v4 -> v5` | Proportionally rescales hero `exp` / `expToNext` onto the current `getExpRequirement(level)` curve. |
| `v5 -> v6` | Initializes regional progression (`currentRegionId`, `currentRegionFloor`, `regionProgress`, `highestRegionFloorCleared`) from legacy floor progress. |

Validation contract enforced by `persistence.validation.ts` and `persistence.migrations.ts`:

- Envelopes with non-JSON payloads, non-object roots, non-object `state`, non-integer/negative/non-numeric `version`, future versions (`> GAME_STATE_EXPORT_VERSION`), or UTF-8 byte length `> MAX_SAVE_SIZE_BYTES` throw explicit `Error`s.
- Partial payloads and corrupted nested fields (`gold`, `heroSouls`, unknown `activeSection` or `currentRegionId`, invalid `regionProgress`, non-record entity entries) are sanitized to safe defaults without crashing hydration.
- Valid `"party"` `activeSection` and regional progression fields (`currentRegionId`, `currentRegionFloor`, `regionProgress`, `highestRegionFloorCleared`) are preserved across v6 export/import roundtrips.

## Verification

- `src/game/config/balanceConfig.test.ts` guards against drift between `BALANCE_CONFIG` and legacy re-exports.
- `src/game/store/persistence.migrations.test.ts` explicitly tests `v0 -> v6` through `v5 -> v6`, v6 roundtrips, non-mutation during migration, and malformed/partial payloads.
- `src/game/publicApi.test.tsx` verifies barrel reference compatibility across `entity`, `equipmentProgression`, `progressionRules`, `engine/simulation`, `persistence`, and `gameState`.
