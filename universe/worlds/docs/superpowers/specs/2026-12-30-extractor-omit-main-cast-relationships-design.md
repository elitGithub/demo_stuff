# Omit Main Cast Outgoing Relationships From World-State Extractor Prompt - Design

**Date:** 2026-12-30
**Scope:** `universe/worlds`
**Finding:** `GF-55` ([GAMEPLAY-FINDINGS-LEDGER.md](../../GAMEPLAY-FINDINGS-LEDGER.md))
**Status:** Implemented and verified (Task 1 Commit-ready, 2026-12-30); plan at [2026-12-30-extractor-omit-main-cast-relationships.md](../plans/2026-12-30-extractor-omit-main-cast-relationships.md)

## Problem

On 2026-12-30 playtesting of *Echoes of Eldoria* (`4782dac5-3b69-4b5b-9eed-84970b0cf7c3`), `WorldStateExtractorService` (`mode=extract`) still logged three dropped Main Cast relationship operations in one batch (`relationships[0]`, `relationships[1]`, `relationships[3]`: `"Main Cast outgoing relationships are owned by Brain Rounds."`).

Even after `c647685` added `RELATIONSHIPS YOU KEEP:` and `RELATIONSHIPS KEPT ELSEWHERE:` to the prompt, `WorldStateExtractorService.#buildContextData` calls `ScribeWorldStateBridge.buildScopedWorldStateText(..., { markMainCastReadOnly: true })`, which still prints every in-scope Main Cast outgoing `R#` row — plus all of its `RF#` facets and `RM#` milestones — inside `ACTIVE RELATIONSHIPS:`, tagged only with `[BrainRound-owned - read-only]` on the root line. Because `WorldStateExtractorService` rejects every operation (`root`, `facet_add`, `facet_update`, `facet_fade`, `milestone`, `reveal`, `conceal`) on Main Cast-owned relationships, emitting those rows and codes in the extractor prompt wastes input tokens and invites the model to emit edits for them.

## Settled Rulings

- **RP #41 Fork 3 (inherited):** Outgoing relationships from active, non-player Main Cast characters (`WorldStateEntityResolver.isMainCastOwner`) are owned exclusively by Brain Rounds. All other outgoing relationships (player, Recurring Cast, walk-on NPCs, archived characters, subjects/factions) are owned by `WorldStateExtractorService`.
- **GF-55 quiet warnings (commit `4b836bc`, inherited):** Dropped Main Cast entries stay in the server log (`world_state.main_cast_relation_rejected` + `world_state.rejected_ops`) and are not returned as UI warnings.
- **GF-55 owner lists (commit `c647685`, inherited):** The extractor prompt keeps `ENTITY ROSTER` (with `[Main Cast - BrainRound-owned]`), `RELATIONSHIPS YOU KEEP:`, and `RELATIONSHIPS KEPT ELSEWHERE:`.
- **Operator ruling 2026-12-30 (Option A):** Omit Main Cast outgoing relationships (`R#`, `RF#`, `RM#`) from the extractor's `ACTIVE RELATIONSHIPS:` prompt block, keep the post-parse `isMainCastOwner` drop guard unchanged, and keep the `[WARN]` server log so live playtesting can verify whether rejections drop.

## Design

### 1. `ScribeWorldStateBridge.buildScopedWorldStateText`

Replace the `markMainCastReadOnly` option (whose only caller in the codebase is `WorldStateExtractorService.#buildContextData`) with `excludeMainCastRelationships` (boolean, default `false`):

- `AllowedBuildScopedKeys`: replace `'markMainCastReadOnly'` with `'excludeMainCastRelationships'`.
- `Messages`: replace `InvalidMarkMainCastReadOnly` with `InvalidExcludeMainCastRelationships: 'excludeMainCastRelationships must be a boolean.'`.
- JSDoc `@param` on `buildScopedWorldStateText` (`src/scribe/ScribeWorldStateBridge.mjs:288`): replace `markMainCastReadOnly?: boolean` with `excludeMainCastRelationships?: boolean` (keeping `[options]` brackets).
- Remove unused `MainCastReadOnlySuffix` setting (`' [BrainRound-owned - read-only]'`).
- Validation: throw `TypeError(settings.Messages.InvalidExcludeMainCastRelationships)` when `typeof excludeMainCastRelationships !== settings.Types.Boolean`. Passing the removed key `markMainCastReadOnly` fails loudly with `TypeError` via `#assertPlainOptions`.
- Filtering inside the `allRelationships` loop:
  - Right after the existing scope check (before formatting the `R#` root line, its `RF#` facets, or its `RM#` milestones), when `excludeMainCastRelationships === true` and `WorldStateEntityResolver.isMainCastOwner({ kind: relationship.fromKind, ref: relationship.fromRef }, characters)` is `true`, `continue` to skip the entire relationship tree (root + facets + milestones).
  - Incoming relationships targeting a Main Cast character from a non-Main-Cast owner (`Player -> Main Cast`, `Recurring Cast -> Main Cast`, `NPC -> Main Cast`, `Subject -> Main Cast`) have `isMainCastOwner === false` on `(fromKind, fromRef)` and remain included.
  - When every in-scope relationship is excluded, `relationLines` is empty, so `ACTIVE RELATIONSHIPS:` is omitted cleanly; if items and pacts are also empty, `buildScopedWorldStateText` returns `''` and `#buildUserPrompt` falls back to `ACTIVE WORLD STATE:\n(none)` as it already does.
  - Default `excludeMainCastRelationships = false` preserves existing behavior for direct bridge callers (such as `tests/scribe.test.mjs`).

### 2. `WorldStateExtractorService.#buildContextData`

- Change the `ScribeWorldStateBridge.buildScopedWorldStateText({...})` call to pass `excludeMainCastRelationships: true` instead of `markMainCastReadOnly: true`.
- Because both `extractPendingTurns` and `auditScene` (and any `FormatRepair` retry built from `userPrompt`) obtain `scopedWorldStateText` and `activeScopedCodes` from `#buildContextData`:
  - Main Cast outgoing `R#`, `RF#`, and `RM#` rows disappear from `ACTIVE RELATIONSHIPS:` in extract, audit, and repair prompts.
  - `activeScopedCodes.relationships`, `activeScopedCodes.relationshipFacets`, and `activeScopedCodes.relationshipMilestones` (extracted from `scopedWorldStateText`) automatically exclude Main Cast codes, so unknown-code repair diagnostics never list Main Cast codes either.
- **Unchanged:**
  - `WorldStateRoster.buildEntries(..., { includeOwnershipRoles: true })`: Main Cast characters remain in `ENTITY ROSTER` (needed for items they hold, pacts, and `to` targets of non-Main-Cast relationships) with `[Main Cast - BrainRound-owned]`.
  - `RELATIONSHIPS YOU KEEP:` and `RELATIONSHIPS KEPT ELSEWHERE:` sections and system prompts remain unchanged.
  - Post-parse `isMainCastOwner` checks in `#parseAndValidate`, `#resolveRelationParent`, and `#lookupFacetWithOwnerCheck` remain unchanged as the safety net: if the model still emits a Main Cast op by name or by guessing a stored `R#`/`RF#`/`RM#` code, it is still dropped into `mainCastRejections` without triggering a repair loop, valid ops still commit, and `world_state.main_cast_relation_rejected` + `world_state.rejected_ops` still log `[WARN]`.

## Shared-Contract Matrix

| Seam | Producer | Consumer | Persistence / Migration | Templates / Importers / UI | Verification |
| --- | --- | --- | --- | --- | --- |
| `ScribeWorldStateBridge.buildScopedWorldStateText` option contract | `WorldStateExtractorService.#buildContextData` (`excludeMainCastRelationships: true`) | `ScribeWorldStateBridge.buildScopedWorldStateText` (rejects removed `markMainCastReadOnly` with `TypeError`; validates boolean `excludeMainCastRelationships`; omits `isMainCastOwner` root + facets + milestones when `true`) | None (read-only prompt projection; `character_relationships` rows untouched; Brain Rounds read via `WorldStateSlice` / `WorldStateStore`, not `ScribeWorldStateBridge`) | None (no UI, template, or importer calls `ScribeWorldStateBridge`) | Unit tests in `tests/scribe.test.mjs` (option validation including rejecting removed `markMainCastReadOnly`, default `false` includes Main Cast, `true` omits Main Cast outgoing root + facets + milestones while keeping non-Main-Cast outgoing, archived/player Main Cast, and incoming-to-Main-Cast) and `tests/world-state-extractor.test.mjs` (update `lines 2653-2660` to assert `mainRel.code` is absent while `recurringRel.code` stays present, remove unused `Suite.TreeFixtures.ReadOnlyRelationTag` at `line 246`, verify extract + audit prompts omit Main Cast `R#`/`RF#`/`RM#`, keep Main Cast in `ENTITY ROSTER` + `RELATIONSHIPS KEPT ELSEWHERE:`, and verify post-parse guard + `[WARN]` logs still fire if model emits a Main Cast op by name or stored code) |

## Non-Goals

- No change to Brain Rounds (`BrainRoundService`, `BrainRoundRequest`, `WorldStateSlice`).
- No change to `WorldStateExtractorService` system prompt wording or `WorldStateRoster` output.
- No change to `[WARN]` logging or UI warning suppression.
- No change to `universe/worlds2`.
