# 016 - Ascension Meta-Progression

**Date:** 2026-12-11
**Status:** Proposed
**Issue:** `#100`

## Context

[004 - Progression, Leveling, and Scaling](004-progression-and-scaling.md) and [015 - Regional Progression Architecture](015-regional-progression-architecture.md) scope the shipped dungeon (`Dank Cellar`, Floors `1–50`) as a complete, self-contained **first region**, with future content organized as discrete regions owning local floor bands (`Forgotten Tunnels`, Region `3+`, etc.). [016 - Regional Progression Implementation](../technicaldecisions/016-regional-progression-implementation.md) already introduced `RegionDefinition`, `RegionProgress`, `currentRegionId`, and `currentRegionFloor` in the runtime and persistence layer (`GAME_STATE_EXPORT_VERSION = 6`).

Today, account-wide prestige lives in the **Altar of Souls** ([006 - Hero Retirement & Prestige](006-hero-retirement-and-prestige.md)), fueled by retiring recruited heroes (`Lv 5+`) for **Hero Souls**. That system works well for first-region catch-up and retirement decisions, but it cannot serve as the sole long-horizon scaling layer across Region `2+`:

* **Finite mechanical headroom:** `Greed` hits its `1.05` cost-growth floor, `Haste` accelerates ATB tick rate globally (risking simulation/readability noise if pushed indefinitely), `Vitality` scales only `HP` per `VIT` without addressing damage or mitigation against stronger region stat bands, and `Insight` is a Region 1 XP pacing lever rather than an infinite cross-region ladder.
* **Capped build layers:** Talents currently cap at `2` picks × `3` ranks (`6` points, finishing at Hero Level `12`), and equipment currently caps at Tier `5` / Rank `5` (unlocked by Floor `26`).
* **Preservation requirement:** Players who invest heavily in Hero Souls and the Altar of Souls must never feel their soul investment is invalidated when moving into the higher-order **Ascension** layer.

This record defines the complete **Ascension** meta-progression design above Hero Souls.

### Non-Goals

* This decision does **not** implement the Ascension runtime or UI.
* This decision does **not** rebalance first-region `Insight` (`INSIGHT_XP_BONUS_PER_LEVEL = 0.6`) or current Region 1 milestone floors.
* This decision does **not** replace Hero Souls or the Altar of Souls as the first-region / hero-retirement prestige layer.

---

## Decision

We introduce **Ascension** as a third, highest-order progression tier sitting cleanly above Gold upgrades (**Sanctum Upgrades**) and Hero Souls (**Altar of Souls**).

```
┌────────────────────────────────────────────────────────────────────┐
│ Tier 3: Ascension Sanctuary (Ascension Shards)                     │
│  • Reset: Cycle reset (after clearing Region 1+ completion floor)  │
│  • Owns: Cross-region multipliers, talent/gear cap growth,         │
│          Hero Soul amplification, cycle-start QoL                  │
├────────────────────────────────────────────────────────────────────┤
│ Tier 2: Altar of Souls (Hero Souls)                                │
│  • Reset: Individual hero retirement (Lv 5+, non-starter)          │
│  • Owns: Greed, Vitality, Haste, Insight (persists on Ascension)   │
├────────────────────────────────────────────────────────────────────┤
│ Tier 1: Sanctum & Party Shop (Gold)                                │
│  • Reset: Unspent Gold lost on party wipe; upgrades reset on Ascend│
│  • Owns: Battle Drills, Fortification, Party Slots, Recruitment    │
└────────────────────────────────────────────────────────────────────┘
```

---

### 1. Ascension Loop, Currency Source, and Reset Boundary

#### Currency & Eligibility

* **Currency:** **Ascension Shards** (`ascensionShards`, stored as a `Decimal` so late-game multi-region scaling never hits integer precision issues).
* **Unlock Condition (Permanent Discovery):** Ascension becomes visible/unlocked once the player completes **Dank Cellar Floor `50`** (`regionProgress["dank cellar"].completed === true` or `ascensionCount > 0`).
* **Cycle Trigger Requirement:** To perform an Ascension, the player must have completed at least **Dank Cellar Floor `50`** in the **current Ascension cycle** (or be on `ascensionCount === 0` with Dank Cellar already completed). This prevents empty reset-spam and ensures every Ascension represents at least one full first-region clear.

#### Ascension Shard Yield Formula

Ascension Shards are earned from **cross-region progression in the current cycle** plus a **Soul Mastery** bonus that rewards deep Hero Soul investment without forcing players to hoard unspent Souls:

$$\text{Shards}_{\text{total}} = \text{Shards}_{\text{regions}} + \text{Shards}_{\text{soulMastery}}$$

1. **Regional Depth & Completion (`Shards_regions`, Primary Driver):**
   For each region `r` in the current Ascension cycle with `r.order >= 1` and `f = regionProgress[r.id].highestLocalFloorCleared` (`0..50`):

   $$\text{RegionShards}(r) = \left\lfloor \left(\frac{f}{10}\right)^{1.5} \cdot 2^{r.\text{order} - 1} \right\rfloor + \begin{cases} 15 \cdot 3^{r.\text{order} - 1} & \text{if } r.\text{completed} \\ 0 & \text{otherwise} \end{cases}$$

   Example yields per cycle:
   * **Dank Cellar (`order = 1`) Floor `50` cleared:** `floor(5^1.5 * 1) + 15 = 11 + 15 = 26` Shards.
   * **+ Forgotten Tunnels (`order = 2`) Floor `30` reached:** `26 + floor(3^1.5 * 2) = 26 + 10 = 36` Shards.
   * **+ Forgotten Tunnels (`order = 2`) Floor `50` cleared:** `26 + (floor(5^1.5 * 2) + 45) = 26 + 67 = 93` Shards.
   * **+ Region 3 (`order = 3`) Floor `50` cleared:** `93 + (floor(5^1.5 * 4) + 135) = 93 + 179 = 272` Shards.

   Pushing deeper into Region `2+` always outweighs repeating Region `1` clears, giving Ascension a clear cross-region incentive.

2. **Soul Mastery (`Shards_soulMastery`, Secondary Synergy Bonus):**
   Tracks `totalCycleSoulsEarned` (Hero Souls earned from retirements during the current Ascension cycle, regardless of whether those Souls were already spent at the Altar or left unspent):

   $$\text{Shards}_{\text{soulMastery}} = \left\lfloor \sqrt{\frac{\text{totalCycleSoulsEarned}}{25}} \right\rfloor$$

   Example: `100` cycle Souls → `+2` Shards; `400` → `+4` Shards; `2,500` → `+10` Shards. Because it scales by square root and counts *earned* rather than *unspent* Souls, players are never penalized for spending Hero Souls before Ascending.

#### Reset Boundary

Executing an Ascension increments `ascensionCount`, adds the previewed Shards to `ascensionShards` and `lifetimeAscensionShards`, records any newly completed regions into `lifetimeCompletedRegionIds`, and applies the exact boundary below:

| State Domain | Runtime Fields | Action on Ascension |
|---|---|---|
| **Ascension Meta** | `ascensionCount`, `ascensionShards`, `lifetimeAscensionShards`, `lifetimeCompletedRegionIds`, `upgrades` | **Persists** (updated with earned Shards) |
| **Altar of Souls & Souls** | `heroSouls`, `prestigeUpgrades` (`costReducer`, `hpMultiplier`, `gameSpeed`, `xpMultiplier`) | **Persists completely** |
| **Cycle Soul Tracker** | `totalCycleSoulsEarned` | **Resets to `0`** (re-accumulates next cycle) |
| **Gold & Sanctum Upgrades** | `gold`, `metaUpgrades` (`training`, `fortification`) | **Resets to `0`** |
| **Party Roster & Capacity** | `party`, `partyCapacity` | **Resets** to a fresh Lv `1` starter hero (`hero_1`) and `partyCapacity = 1 + vanguardCharterLevel` |
| **Talents** | `talentProgression` (`talentRanksByHeroId`, `talentPointsByHeroId`) | **Resets** (earned back as heroes level up, up to the new Ascension-expanded cap) |
| **Equipment Gear & Tier Ceiling** | `equipmentProgression.inventoryItems`, `equippedItemInstanceIdsByHeroId`, `highestUnlockedEquipmentTier` | **Resets** (`[]`, `{}`, Tier `1`) |
| **Inventory Bag Slots** | `equipmentProgression.inventoryCapacityLevel`, `inventoryCapacity` | **Persists** (QoL protection so players never re-buy bag space) |
| **Active Region & Cycle Floors** | `currentRegionId`, `currentRegionFloor`, `floor`, `highestFloorCleared`, `highestRegionFloorCleared`, `regionProgress` | **Resets** to `"dank cellar"` Floor `1`; Region `2+` requires clearing Region `1` Floor `50` in the new cycle |
| **UI & Combat Preferences** | `activeSection`, `autoFight`, `autoAdvance` | **Persists** |

> **Why reset `regionProgress` unlocks per cycle while persisting `lifetimeCompletedRegionIds`?**
> Re-climbing `Dank Cellar` (`1–50`) on each Ascension gives the reset loop tangible acceleration—players immediately feel how much faster Floor `1–50` falls with Altar + Ascension multipliers—while `lifetimeCompletedRegionIds` permanently unlocks Region `2+` Ascension nodes in the shop even right after a reset.

---

### 2. Interaction with Hero Souls (Preserve + Amplify + Extend)

Ascension uses a **Preserve + Amplify + Extend** relationship with Hero Souls rather than a wipe-and-convert model:

1. **Full Preservation (Zero Invalidation):**
   * Neither `prestigeUpgrades` nor unspent `heroSouls` are reset on Ascension.
   * All four Altar upgrades (`Greed`, `Vitality`, `Haste`, `Insight`) remain immediately active at full level on Floor `1` of every new cycle.
   * **Why forced conversion is rejected:** Wiping Altar levels into Ascension Shards punishes players who retired heroes right before Ascending and turns Hero Souls into a temporary currency. Keeping Altar levels intact makes Hero Retirement and Ascension **cooperative**: retiring heroes helps clear cycles faster *and* feeds `totalCycleSoulsEarned` for Soul Mastery Shards.

2. **Amplification of Hero Soul Economy (`Soul Resonance`):**
   * The Ascension upgrade **Soul Resonance** increases Hero Souls awarded by `retireHero` (`Math.floor(hero.level / 5) * 10 * (1 + soulResonanceLevel * 0.25)`), scaling Soul income so players can afford steep `1.5^level` Altar costs across Region `2+`.

3. **Extension of Altar Value (`Soul Echo`):**
   * Rather than changing `Insight`'s Region 1 XP curve (`+60%/level`) or pushing `Haste` into unstable tick multipliers, **Soul Echo** makes *every* Altar level contribute directly to cross-region combat power:
   * Let `totalAltarLevels = costReducer + hpMultiplier + gameSpeed + xpMultiplier`.
   * **Soul Echo** grants `+1%` multiplicative Hero Damage, Magic Damage, and Max HP **per total Altar level per Soul Echo rank** (up to Rank `5`, i.e., `+5%` per total Altar level).
   * Example: A player with `20` total Altar levels and `Soul Echo Lv 2` gains `20 * 2% = +40%` multiplicative Damage & Max HP from their Altar investment—meaning even after `Greed` hits its `1.05` growth floor, buying more `Greed` or `Vitality` still strengthens cross-region combat.

---

### 3. Upgrade Categories: Ascension vs. Altar of Souls

#### Boundary Rule

* **Altar of Souls (Hero Souls)** owns **intra-cycle pacing and core engine levers**: Gold exponent reduction (`Greed`), HP-per-VIT scaling (`Vitality`), global ATB tick speed (`Haste`), and XP gain (`Insight`).
* **Ascension Sanctuary (Ascension Shards)** owns **cross-region scaling, build-cap expansion, Hero Soul synergy, and reset-cycle tempo**—upgrades that would break Region 1 balance if repeatable early or feel incoherent on a per-hero retirement loop.

#### Initial Ascension Upgrade Catalog

| Upgrade ID | Name | Category | Cap | Cost Formula (Shards) | Effect per Level |
|---|---|---|---|---|---|
| `ascendedMight` | **Ascended Might** | Cross-Region Combat | Uncapped | `floor(5 * 1.45^level)` | `+15%` multiplicative Hero Physical & Magic Damage |
| `ascendedBulwark` | **Ascended Bulwark** | Cross-Region Combat | Uncapped | `floor(5 * 1.45^level)` | `+15%` multiplicative Hero Max HP & Armor |
| `soulResonance` | **Soul Resonance** | Hero Soul Synergy | Max `10` | `floor(4 * 1.6^level)` | `+25%` Hero Souls gained from retiring heroes |
| `soulEcho` | **Soul Echo** | Hero Soul Synergy | Max `5` | `floor(12 * 2.0^level)` | `+1%` multiplicative Damage & Max HP per total Altar level |
| `deepenedTalentWells` | **Deepened Talent Wells** | Build Cap Growth | Max `3` | `[15, 45, 120]` | Raises talent `maxRank` by `+1` (`3` → up to `6`); continues even-level talent points |
| `masterworkArmory` | **Masterwork Armory** | Build Cap Growth | Max `3` | `[18, 55, 150]` | Unlocks `+1` Equipment Tier & Rank ceiling (`Tier 6+`, gated by Region `2+` milestones) |
| `vanguardCharter` | **Vanguard Charter** | Cycle Tempo / QoL | Max `3` | `[10, 30, 80]` | Start each Ascension cycle with `+1` unlocked `partyCapacity` (up to `4` starting slots) |
| `astralTreasury` | **Astral Treasury** | Cycle Tempo / Economy | Max `10` | `floor(6 * 1.55^level)` | `+25%` Gold dropped by defeated enemies |

#### Why Combat Multipliers Target Derived Output Instead of Raw Ratings

In `src/game/engine/combatFormulas.ts`, several rating-derived stats have hard caps or tight softcaps:

* `CRIT_CONFIG.MAX_CHANCE = 1.0` (`100%` crit) and `MAX_BONUS_MULTIPLIER = 0.2`
* `HIT_CHANCE_CONFIG` caps at `0.97` (physical) / `0.96` (spell)
* `PARRY_CONFIG.MAX_CHANCE = 0.25`
* `PENETRATION_CONFIG` and `TENACITY_CONFIG` softcap at `60` / `80` and cap at `60%` reduction

Dumping unbounded Ascension bonuses directly into `crit`, `precision`, or `haste` ratings would saturate these caps early and collapse build differentiation from talents and equipment. Scaling **multiplicative derived outputs** (`physicalDamage`, `magicDamage`, `maxHp`, `armor`) keeps crit, hit, parry, and penetration tradeoffs from talents and gear meaningful in Region `2+`.

---

### 4. Cross-Region Scaling (`Forgotten Tunnels` and Beyond)

#### Macro Difficulty & `statBandMultiplier`

`src/game/regions.ts` defines `statBandMultiplier` (`1.0` for `dank cellar`, `1.3` for `forgotten tunnels`), though `src/game/engine/encounter.ts` does not yet apply `statBandMultiplier` when instantiating enemies. Region `2+` implementation should wire `statBandMultiplier` into enemy generation and use macro region steps rather than stretching Region 1 formulas:

* **Region 1 (`Dank Cellar`, `statBandMultiplier = 1.0`):** Tuned to be cleared at **Ascension `0`** with Hero Souls, `5` party slots, `6/6` talent ranks, and Tier `5` gear.
* **Region 2 (`Forgotten Tunnels`, `statBandMultiplier = 1.3` base, escalating on deeper local floors `30–50` or paired with regional enemy packages):** Early floors (`1–15`) serve as an achievable bridge right after clearing Dank Cellar Floor `50`; Floors `30–50` assume `1–2` Ascensions (`Ascended Might/Bulwark`, `Soul Echo`, `Deepened Talent Wells Lv 1+`, and Tier `6` loot).
* **Region 3+ (`statBandMultiplier = 2.2+`, `4.0+`, ...):** Assumes stacked Ascension multipliers, higher talent rank ceilings, and Tier `7+` regional equipment.
* **Regional Reward Multipliers:** Each `RegionDefinition` should also carry `goldRewardMultiplier` and `expRewardMultiplier` (both `1.0` in Region `1`, e.g., `2.5x` Gold / `2.0x` EXP in Region `2`) so heroes advance into Levels `40–80+` in later regions without altering Region 1 `Insight` math.

#### Talent Cap Growth

* Current baseline ([009](009-differentiation-mvp-talents-equipment-and-build-surfacing.md)): `2` talents/class, `maxRank = 3`, `6` total points gained at even levels `2, 4, 6, 8, 10, 12`.
* With `Deepened Talent Wells` (`level = 0..3`):
  * Effective talent cap becomes `effectiveMaxRank = 3 + level` (up to `6`), raising total points per hero to `2 * effectiveMaxRank` (`8`, `10`, or `12`).
  * Heroes continue earning `1` talent point on every **even level** (`14, 16, ..., 24`), leaving Levels `1–12` pacing untouched.
  * Ranks `4–6` reuse `TalentDefinition.perRankEffects`, with explicit clamping on bounded mechanical deltas (e.g., `specialAttackCostDelta` cannot reduce resource cost below `50%` of base cost; `specialAttackCritChanceBonus` caps safely) so higher ranks cannot zero out skill costs.
  * When future regions add a 3rd talent per class, `talentProgression.talentRanksByHeroId` already keys by `talentId` and needs no structural rewrite.

#### Equipment Cap Growth

* Current baseline ([013](013-equipment-loot-expansion.md)): Tiers `1–5`, Ranks `1–5`, unlocked by clearing Dank Cellar Floors `1, 3, 8, 16, 26`.
* With `Masterwork Armory` + Region-Local Milestones:
  * **Region `1` remains capped at Tier `5` (`Rank 4–5`)** regardless of Ascension level, preserving first-region drop balance.
  * **Region `2` (`Forgotten Tunnels`)** introduces a local milestone (e.g., Floor `10` or `16`) that unlocks **Tier `6` (`Rank 5–6`)** *provided* `masterworkArmory >= 1`.
  * **Region `3+`** introduces **Tier `7` (`Rank 6–7`)** and **Tier `8` (`Rank 7–8`)** gated by `masterworkArmory >= 2` and `>= 3` respectively.
  * Because `EquipmentItemInstance` stores numeric `tier` and `rank` and `EquipmentScalingDefinition` interpolates via `base + (tier - 1) * perTier + (rank - 1) * perRank`, Tiers `6–8` scale cleanly without expanding slot count (`4` slots) or adding affix soup.

---

### 5. Save Format, Migration, and UI Implications

#### Save Schema & Migration (`persistence.migrations.ts`)

* **Schema Version Bump:** Add a new migration step in `SAVE_MIGRATIONS` (currently `GAME_STATE_EXPORT_VERSION = 6`), bumping the export version by `+1` when implemented.
* **Canonical State Addition (`AscensionSlice`):**

  ```ts
  export interface AscensionUpgrades {
    ascendedMight: number;
    ascendedBulwark: number;
    soulResonance: number;
    soulEcho: number;
    deepenedTalentWells: number;
    masterworkArmory: number;
    vanguardCharter: number;
    astralTreasury: number;
  }

  export interface AscensionSlice {
    ascensionCount: number;
    ascensionShards: Decimal;
    lifetimeAscensionShards: Decimal;
    totalCycleSoulsEarned: Decimal;
    lifetimeCompletedRegionIds: string[];
    ascensionUpgrades: AscensionUpgrades;
  }
  ```

* **Migration & Validation Rules:**
  * Older saves initialize `ascensionCount: 0`, `Decimal(0)` balances, zeroed `ascensionUpgrades`, and backfill `lifetimeCompletedRegionIds: ["dank cellar"]` if `state.regionProgress?.["dank cellar"]?.completed === true` so existing post-50 players unlock Ascension immediately upon upgrading.
  * `Decimal` fields serialize as strings and parse safely with non-negative validation (`>= 0`).
  * All `ascensionUpgrades` values sanitize to non-negative integers clamped to each upgrade's `maxLevel` cap.
  * `synchronizeTalentProgression` must compute earned points dynamically from `hero.level` and `effectiveMaxRank` so upgrading `Deepened Talent Wells` retroactively grants any earned even-level points to existing higher-level heroes.

#### UI Implications

1. **Progressive Disclosure in `ShopView.tsx`:**
   * Hide or show a compact locked teaser for Ascension until `regionProgress["dank cellar"]?.completed || ascensionCount > 0 || lifetimeCompletedRegionIds.length > 0`, keeping the new-player UI focused on Gold and Hero Souls.
   * Once unlocked, add an **Ascension** tab alongside `Sanctum Upgrades` and `Altar of Souls`, and display `Ascension Shards` and `Ascension Count` in the `Adventure Stats` summary card.
2. **Ascension Panel & Confirmation Flow:**
   * Display the live Shard preview breakdown (`Regions + Completions + Soul Mastery = Total Shards`) and cycle eligibility status (`Complete Dank Cellar Floor 50 in this cycle to Ascend`).
   * Clicking **Ascend** opens an explicit confirmation dialog summarizing **Resets** vs. **Kept Forever** (mirroring the safety pattern of Hero Retirement).
3. **Cross-Layer Clarity:**
   * `PrestigeUpgradesPanel` (`Altar of Souls`) should display active **Soul Echo** bonus derived from total Altar levels so players see the synergy directly.
   * `PartyView` (`Talents` tab and Hero Retirement dialog) should display dynamic `Rank X / {effectiveMaxRank}` and the **Soul Resonance**-adjusted Hero Soul payout.
   * `MainGameView` should expose a region badge (`Region Name · Floor X/50`, plus `Ascension N` when `> 0`) and region-switching controls as specified in [016 - Regional Progression Implementation](../technicaldecisions/016-regional-progression-implementation.md).

---

## Consequences

### Positive

* **Clean separation of responsibilities:** Gold handles intra-run scaling, Hero Souls handle hero-retirement prestige and Region `1` pacing, and Ascension handles cross-region scaling and structural cap growth.
* **Zero Soul invalidation:** Altar of Souls levels and unspent Hero Souls persist across Ascension and become *stronger* via `Soul Resonance` and `Soul Echo`.
* **Combat-math integrity:** Scaling multiplicative derived output (`Damage`, `Max HP`, `Armor`) avoids breaking crit, hit, parry, and penetration softcaps in `combatFormulas.ts`.
* **Low-churn extensibility:** Talents, equipment tiers, regions, and versioned saves all extend existing data structures (`TalentDefinition`, `EquipmentItemInstance`, `RegionDefinition`, `SAVE_MIGRATIONS`) without rewrites.

### Tradeoffs

* **Cycle re-climb friction:** Resetting `regionProgress` on Ascension requires re-clearing Region `1` Floor `50` before re-entering Region `2+`. Future QoL upgrades (e.g., an eventual floor-skip perk) can soften this if later Region `3+` cycles feel too long.
* **Three-currency UX surface:** Progressive disclosure and clear reset-vs-keep confirmation dialogs are mandatory so players understand the distinction between Gold, Hero Souls, and Ascension Shards.

---

## Follow-up Implementation Order

1. **Region 2 Runtime & UX:** Wire `RegionDefinition.statBandMultiplier`, regional reward multipliers, `Forgotten Tunnels` encounter/milestone definitions, and region selection UI.
2. **Ascension State & Persistence:** Add `AscensionSlice`, `SAVE_MIGRATIONS` bump, validation, and migration tests.
3. **Ascension Core Logic:** Implement Shard yield calculation, reset boundary, `AscensionUpgrades`, `Soul Resonance`, and `Soul Echo` hooks in progression/combat recalculation.
4. **Cap Expansion:** Wire `Deepened Talent Wells` (`effectiveMaxRank`) and `Masterwork Armory` (Region `2+` Tier `6+` drops).
5. **UI Surfacing:** Add the Ascension shop tab, Shard preview, confirmation dialog, and dynamic talent/Altar synergy indicators.
