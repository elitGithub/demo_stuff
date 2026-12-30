# Omit Main Cast Outgoing Relationships From World-State Extractor Prompt - Implementation Plan

**Date:** 2026-12-30
**Design:** [2026-12-30-extractor-omit-main-cast-relationships-design.md](../specs/2026-12-30-extractor-omit-main-cast-relationships-design.md) (Draft 2, approved by operator 2026-12-30)
**Finding:** `GF-55` ([GAMEPLAY-FINDINGS-LEDGER.md](../../GAMEPLAY-FINDINGS-LEDGER.md))
**Status:** Task 1 complete and Commit-ready (2026-12-30 — `code-law-audit` 0 hits across 4 files; 5/5 test suites green: `world-state-extractor` 28/28, `scribe` 356/356, `world-state-store` 17/17, `book-pass` 19/19, `engine` 598/598; adversarial review `0H / 0M / 1L / 4N / 0 CL`; technical test-only Low at `tests/world-state-extractor.test.mjs:3643` and 4 Nits dropped per orchestrator call; awaiting operator commit & live playtest)

All paths below are relative to `/var/www/demo_stuff/universe/worlds/`.

## Task 1 - Filter Main Cast outgoing relationships out of the extractor prompt

### Files to modify

1. `src/scribe/ScribeWorldStateBridge.mjs`
2. `src/scribe/WorldStateExtractorService.mjs`
3. `tests/scribe.test.mjs`
4. `tests/world-state-extractor.test.mjs`

### Exact source changes

#### 1. `src/scribe/ScribeWorldStateBridge.mjs`

- `ScribeWorldStateBridge.Settings`:
  - Remove `MainCastReadOnlySuffix: ' [BrainRound-owned - read-only]'` (line 49).
  - In `AllowedBuildScopedKeys` (lines 69–80): replace `'markMainCastReadOnly'` with `'excludeMainCastRelationships'`.
  - In `Messages` (lines 85–91): replace `InvalidMarkMainCastReadOnly: 'markMainCastReadOnly must be a boolean.'` with `InvalidExcludeMainCastRelationships: 'excludeMainCastRelationships must be a boolean.'`.
- `ScribeWorldStateBridge.buildScopedWorldStateText(options = {})` (lines 288–315):
  - Update JSDoc `@param` (line 288): replace `markMainCastReadOnly?: boolean` with `excludeMainCastRelationships?: boolean` (preserve `[options]` brackets and `@throws {TypeError}`).
  - Destructure `excludeMainCastRelationships = false` instead of `markMainCastReadOnly = false`.
  - Validate `if (typeof excludeMainCastRelationships !== types.Boolean) { throw new TypeError(settings.Messages.InvalidExcludeMainCastRelationships); }`.
- `allRelationships` loop (lines 525–595):
  - Immediately after the existing scope `continue` check (lines 526–535), add:
    ```js
    if (
      excludeMainCastRelationships &&
      WorldStateEntityResolver.isMainCastOwner(
        { kind: relationship.fromKind, ref: relationship.fromRef },
        characters,
      )
    ) {
      continue;
    }
    ```
  - Remove the `ownershipSuffix` block (lines 540–547) and emit the `R#` line without any suffix:
    ```js
    relationLines.push(
      `${settings.ListPrefix}${relationship.code}${settings.Joiner}${relationship.fromLabel}${settings.RelationArrow}${relationship.toLabel}${settings.Joiner}${relationship.bond}${temperatureSuffix}${ScribeWorldStateBridge.#formatMarkers(relationship)}`,
    );
    ```

#### 2. `src/scribe/WorldStateExtractorService.mjs`

- In `#buildContextData` (lines 1428–1439):
  - Change `markMainCastReadOnly: true` to `excludeMainCastRelationships: true` in the `ScribeWorldStateBridge.buildScopedWorldStateText({...})` call.
- Leave `WorldStateRoster.buildEntries(..., { includeOwnershipRoles: true })`, `RELATIONSHIPS YOU KEEP:` / `RELATIONSHIPS KEPT ELSEWHERE:`, system prompts, post-parse `isMainCastOwner` checks, and `[WARN]` server logging completely untouched.

### Exact test changes (code first, then tests that try to break it)

#### 3. `tests/scribe.test.mjs`

Add focused tests alongside `RP41_BRIDGE_TREE_SUITE` (reusing `createBudgetCampaign` and frozen test constants; zero magic strings, zero single-letter names, full tag-only JSDoc on any helper):

- **Option validation:**
  - Passing removed key `{ store, campaignId: campaign.id, markMainCastReadOnly: true }` throws `TypeError` (strict unknown-key rejection).
  - Passing non-boolean `excludeMainCastRelationships` (e.g. `'true'`, `null`, `1`) throws `TypeError` with `ScribeWorldStateBridge.Settings.Messages.InvalidExcludeMainCastRelationships`.
- **Default (`excludeMainCastRelationships` omitted / `false`) vs `excludeMainCastRelationships: true`:**
  - Seed a campaign with:
    1. Active non-player Main Cast character (`tier: 'main'`, `isPlayer: false`, `archived: false`) with an outgoing relationship (`R#`), an active `RF#` facet, and a `core` `RM#` milestone.
    2. Player character (`isPlayer: true`, `tier: 'main'`) with an outgoing relationship **targeting** the Main Cast character (`Player -> Main Cast`).
    3. Recurring Cast character (`tier: 'recurring'`) with an outgoing relationship (`Recurring -> Main Cast`).
    4. Archived Main Cast character (`tier: 'main'`, `archived: true`) with an outgoing relationship (`Archived Main -> Player`).
    5. Walk-on NPC (`fromKind: 'npc'`) with an outgoing relationship (`NPC -> Main Cast`).
  - With `excludeMainCastRelationships: false` (and default omitted): all 5 relationships (including the Main Cast outgoing `R#`, `RF#`, `RM#`) are present, with no `[BrainRound-owned - read-only]` text anywhere.
  - With `excludeMainCastRelationships: true`:
    - The active Main Cast outgoing `R#`, its `RF#` facet text/code, and its `RM#` milestone summary/code are all absent.
    - All 4 non-Main-Cast outgoing relationships (player `tier: 'main'`, recurring, archived Main Cast, and NPC — including those targeting the active Main Cast character) remain present.
  - When the **only** in-scope relationship is active Main Cast outgoing (and no items/pacts): `buildScopedWorldStateText({ ..., excludeMainCastRelationships: true })` returns `''` (empty string; `ACTIVE RELATIONSHIPS:` heading omitted).

#### 4. `tests/world-state-extractor.test.mjs`

- **Update existing assertion (`lines 246, 2653-2660`):**
  - Remove unused `ReadOnlyRelationTag: '[BrainRound-owned - read-only]'` from `Suite.TreeFixtures` (`line 246`).
  - Replace lines 2653–2660 so the test asserts:
    - `mainRel.code`, `Suite.TreeFixtures.MainBond`, `mainFacet.code` (if present in that test's seeded data — verify lines 2570–2652), and `mainMilestone.code` (if present) are **absent** from `userPrompt`.
    - `recurringRel.code` is **present** in `userPrompt`.
    - `ENTITY ROSTER` still includes `RolePlayerTag`, `RoleMainCastTag`, and `RoleRecurringTag`.
- **Add breaking tests for prompt omission across extract, audit, empty-state, and safety-net rejection:**
  1. **Extract & audit omit Main Cast `R#`/`RF#`/`RM#` while keeping non-Main-Cast outgoing and incoming-to-Main-Cast:** seed an active Main Cast outgoing tree (`R#` + `RF#` + `RM#`) and an incoming `Player -> Main Cast` relationship (`R#` + `RF#`) + a Recurring Cast relationship; run both `extractPendingTurns` and `auditScene` and assert neither prompt contains the Main Cast `R#`, `RF#`, `RM#`, bond, facet text, or milestone summary, while both prompts still contain the `Player -> Main Cast` and Recurring rows, Main Cast in `ENTITY ROSTER` and `RELATIONSHIPS KEPT ELSEWHERE:`, and `ACTIVE RELATIONSHIPS:` is omitted (falling back to `ACTIVE WORLD STATE:\n(none)` when no items/pacts exist) if only Main Cast relationships exist.
  2. **Post-parse drop guard & `[WARN]` logging still catch Main Cast ops by stored code AND by name:** even though the Main Cast `R#`/`RF#`/`RM#` codes were omitted from the prompt, if the model emits a `facet_add` targeting the hidden Main Cast `R#` code (or `facet_update` on its hidden `RF#` code, or `root` with `from: MainCastName`) alongside a valid op on `Player -> Main Cast`, assert:
     - No repair call is triggered (`calls.length === 1`).
     - The valid op is applied, the Main Cast relationship is untouched in SQLite, `rejectedCount` counts the Main Cast ops, `outcome.warnings` is empty (quiet UI), and `serverLog` records both `world_state.main_cast_relation_rejected` and `world_state.rejected_ops`.
  3. **Unknown-code repair diagnostic does not leak Main Cast codes:** if the model emits an unknown relationship code (e.g. `R999`), the repair prompt's `active scoped relationship codes are ...` lists only non-Main-Cast codes (or `(none)`), never the omitted Main Cast `R#`.

### Verification commands (orchestrator runs)

1. `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs` (0 hits)
2. `node --test universe/worlds/tests/world-state-extractor.test.mjs`
3. `node --test universe/worlds/tests/scribe.test.mjs`
4. `node --test universe/worlds/tests/world-state-store.test.mjs`
5. `node --test universe/worlds/tests/book-pass.test.mjs`
6. `node --test universe/worlds/tests/engine.test.mjs`

### Reviewer attack list

- Verify `markMainCastReadOnly` and `MainCastReadOnlySuffix` are completely removed from `src/` and `tests/` with zero dangling references, and passing `markMainCastReadOnly` fails loudly with `TypeError`.
- Verify `excludeMainCastRelationships: true` skips the entire Main Cast relationship tree (root `R#`, every active `RF#`, and every `core`/`notable` `RM#`) — no orphaned indented facet/milestone lines left behind.
- Verify incoming relationships *to* Main Cast (`Player -> Main Cast`, `Recurring -> Main Cast`, `NPC -> Main Cast`), archived Main Cast outgoing, and `isPlayer: true` Main Cast outgoing remain present in `ACTIVE RELATIONSHIPS:`.
- Verify Main Cast items and pacts remain present in `ACTIVE ITEMS:` and `ACTIVE PACTS:` when `excludeMainCastRelationships: true`.
- Verify `extractPendingTurns`, `auditScene`, and `FormatRepair` prompts all omit Main Cast relationships and `activeScopedCodes` never includes omitted Main Cast `R#`/`RF#`/`RM#`.
- Verify post-parse `isMainCastOwner` guard still intercepts both by-name (`from`) and by-code (`R#`/`RF#`/`RM#`) Main Cast ops without triggering repair and still emits `world_state.main_cast_relation_rejected` + `world_state.rejected_ops`.
- Check all touched lines against code laws (`audit-js-diff.mjs`, tag-only JSDoc with `[options]` and `@throws`, zero unused constants/fixtures, braces always, no magic strings/numbers, no single-letter names).
