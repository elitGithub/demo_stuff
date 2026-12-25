# RP #37 — World-State Pipeline Redesign Implementation Plan

Date: 2026-12-18
Status: Completed (2026-12-19 — Tasks 1–4 Done and committed: Task 1 `c5e2b93`, Task 2 `1bb7197`..`db64849`, Task 3 `026b912`, Task 4 `fa091e7`; live smoke check pending)
Design Spec: `docs/superpowers/specs/2026-12-18-world-state-pipeline-redesign-design.md` (Approved 2026-12-18)
Ledgers: `docs/RP-TUNING-LEDGER.md` (`RP #37`), `docs/MAJOR-TASKS-LEDGER.md`, `docs/GAMEPLAY-FINDINGS-LEDGER.md` (`GF-09`)

---

## Execution Rules

- Execute one task at a time; never dispatch the next task before the operator reviews and commits the current task.
- All code and test files follow `/var/www/demo_stuff/AGENTS.md` code laws (tag-only docblocks with `@param`/`@return`/`@throws`, zero unused symbols, braces always, no magic strings/numbers, no single-letter or `_` identifiers, no single-caller private helpers, `TypeError` on unknown option keys, isolated temp/in-memory SQLite tests only).
- Implementer runs `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs` + line-by-line diff check before reporting back; orchestrator re-runs the audit before adversarial review.
- Update `RP-TUNING-LEDGER.md`, `MAJOR-TASKS-LEDGER.md`, `GAMEPLAY-FINDINGS-LEDGER.md`, and this plan on every state change (task start, review findings, fix rounds, completion).

---

## Task 1 — Schema v25 Watermark, `SqliteStore` Rollback/Query Helpers, `WorldStateStore.getRelationshipByPair`, `ReplyLogAction`, `WorldStateRoster`, Decoupled Logic Budgets & Lean Scribe/BookPass Cleanup

**Status:** Done (2026-12-18 — Fix Round 1 scoped re-review: 0 defects, `2635/2635` pass + 1 pre-existing skip, `0` audit hits; commit-ready)
- **Adversarial review findings (verified against code):**
  - **[High] `WorldStateRoster.buildLines` (`src/scribe/WorldStateRoster.mjs:286-383`):** Does not pre-register all Cast `scribeSubjectId`s in `coveredSubjectIds` before scanning, runs greedy alias-overlap matching even for explicitly linked Cast characters, and matches `subject.aka` in the NPC loop — letting Evelyn Reed absorb Marcus Reed's `S2` and Frost (`S1`) or an NPC swallow unrelated subjects sharing an alias/surname.
  - **[Medium] `WorldStateRoster.resolveSubjectIdToEntityRef` (`src/scribe/WorldStateRoster.mjs:454-531`):** Checks `encounterNpcs` before unlinked Cast characters (inverting `buildLines` and `WorldStateEntityResolver`), does not prioritize non-archived Cast / non-departed NPCs, and lets Cast characters already linked to a different `scribeSubjectId` hijack unrelated subjects via alias overlap.
  - **[Low — cheap fold] `SchemaUpgrades.mjs:1507-1512`:** Move v25 `BackfillCampaignWorldStateLastTurnSeqSql` inside `if (!SchemaUpgrades.hasColumn(...))` so direct re-entry on an already-upgraded v25 DB is a no-op.
  - **[Low — dropped] `ScribeAnalyzer.mjs:367` / `BookPassService.mjs:187`:** Partial single-category `forbidCategories` never occurs on real app flows (`forbidCategoriesForCampaign` returns `[]` or `['belonging', 'relation']`).
- **Proposed Fix Round 1:** Tighten `WorldStateRoster.buildLines` (pre-register all Cast `scribeSubjectId`s, skip greedy scan for linked Cast, match unlinked Cast/NPCs strictly on canonical `subject.label`/`subject.name`) and `resolveSubjectIdToEntityRef` (non-archived Cast -> non-departed NPC ordering, skip already-linked Cast on unlinked pass, canonical label/name match), fold in `SchemaUpgrades.mjs` v25 idempotency guard, add regression tests, and run scoped re-review.

### Exact Files & Changes

1. **`universe/worlds/src/store/schema.sql` & `universe/worlds/src/store/SchemaUpgrades.mjs`**
   - Update `SchemaUpgrades.Latest = 25`.
   - Add `world_state_last_turn_seq INTEGER NOT NULL DEFAULT 0` to `campaigns` in `schema.sql`.
   - Add v24 -> v25 upgrade step in `SchemaUpgrades.mjs`: `ALTER TABLE campaigns ADD COLUMN world_state_last_turn_seq INTEGER NOT NULL DEFAULT 0` (guarded by `PRAGMA table_info(campaigns)`) and backfill existing campaigns from `COALESCE((SELECT last_turn_seq FROM scribe_books WHERE scribe_books.campaign_id = campaigns.id), 0) WHERE world_state_last_turn_seq = 0`.
2. **`universe/worlds/src/store/SqliteStore.mjs`**
   - Expose `worldStateLastTurnSeq: Number(row.world_state_last_turn_seq ?? 0)` on mapped campaign DTOs (`#mapCampaign`).
   - Add public `getMaxTurnSeq(campaignId)` (using existing `SelectMaxTurnSeqSql`, returning `0` when no turns exist).
   - Add public `setCampaignWorldStateLastTurnSeq(campaignId, seq)` (validating non-empty `campaignId` and non-negative integer `seq`, updating `campaigns.world_state_last_turn_seq` + `updated_at`, bumping change seq).
   - Clamp `world_state_last_turn_seq` inside existing turn-mutation transactions:
     - `deleteLastAssistantTurn(campaignId)` -> `MIN(world_state_last_turn_seq, remainingMaxSeq)`
     - `deleteLastTurnPair(campaignId)` -> `MIN(world_state_last_turn_seq, remainingMaxSeq)`
     - `replaceStandaloneAssistantTurn(...)` -> restore `rows[0].world_state_before_json` via `this.worldState.restoreCampaignSnapshot(campaignId, rows[0].world_state_before_json)` when non-null, AND clamp `world_state_last_turn_seq = MIN(world_state_last_turn_seq, targetSeq - 1)`
     - `replaceAssistantBeatSegment(campaignId, beatId, ...)` -> clamp `world_state_last_turn_seq = MIN(world_state_last_turn_seq, latestRegenerable.assistantTurn.seq - 1)`
3. **`universe/worlds/src/store/WorldStateStore.mjs`**
   - Add public `getRelationshipByPair(campaignId, fromKind, fromRef, toKind, toRef)` using existing `Sql.SelectRelationshipByPair`, validating inputs and returning mapped relationship DTO or `null`.
4. **`universe/worlds/src/openrouter/ReplyLogAction.mjs`**
   - Add 6 new values (`WorldStateExtract`, `WorldStateExtractRepair`, `WorldStateAudit`, `WorldStateAuditRepair`, `WorldStateMigration`, `WorldStateMigrationRepair`), include them in `AllValues`, and add Title Case `label()` cases (`'World-State Extract'`, `'World-State Extract Repair'`, `'World-State Audit'`, `'World-State Audit Repair'`, `'World-State Migration'`, `'World-State Migration Repair'`).
5. **New `universe/worlds/src/scribe/WorldStateRoster.mjs`**
   - Frozen helper class/module exporting:
     - `buildLines({ characters, encounterNpcs, subjects, state, filterSubjectIds = null })`: deduplicated entity roster (`Cast:` -> `NPC:` -> uncovered `Subject:`), matching Cast `scribeSubjectId` via `ScribeKnowledge.survivor` and NPC name/handle normalization so zero Cast/NPC duplicates appear under `Subject:`.
     - `resolveSubjectIdToEntityRef(subjectId, { state, characters, encounterNpcs, subjects })`: maps Scribe Subject ID (`S5`) through `ScribeKnowledge.survivor` -> Cast (`character.scribeSubjectId` first) -> Encounter NPC -> Scribe Subject (`{ kind, ref, label }`).
6. **`universe/worlds/src/scribe/ScribeWorldStateBridge.mjs`**
   - Remove `partitionOperations` and `toStoreDelta` (and unused imports/constants); retain `forbidCategoriesForCampaign`, `collectSceneAttendees`, and `buildScopedWorldStateText`.
7. **`universe/worlds/src/scribe/ScribeAnswer.mjs`, `ScribeOperationFilter.mjs`, `ScribeRepairFeedback.mjs`, `ScribeAnalyzer.mjs`, `ScribeService.mjs`, `BookPassService.mjs`, `TurnEngine.mjs`**
   - Remove `=== ITEMS`/`=== RELATIONS`/`=== PACTS` pipe parsers (`StructuredTypes`, `ItemAdd`..`PactConceal`) from `ScribeAnswer.mjs` and `ScribeOperationFilter.mjs` while keeping `forbidCategories` enforcement.
   - Update `ScribeRepairFeedback.mjs`: remove `=== ITEMS`/`=== RELATIONS`/`=== PACTS` from `ReasonHints[Shape]` and update `MigratedCategoryHint` to tell Scribe/BookPass to omit `belonging`/`relation` because the separate World-State updater handles them.
   - Update `ScribeAnalyzer.mjs`: strip `=== ITEMS`/`=== RELATIONS`/`=== PACTS` and `SPLIT` example from `PromptLines`; remove `worldStateText` parameter from `opening()` and `input()`; add `storyPrompt({ forbidCategories = [] } = {})` omitting `belonging`, `relation to <Label>`, `(check: the other side has changed)`, Rule 9, and legacy examples when `forbidCategories` includes `'belonging'`/`'relation'`, while retaining them when empty; keep `ScribeAnalyzer.StoryPrompt` as the legacy default.
   - Update `ScribeService.mjs`: call `ScribeAnalyzer.storyPrompt({ forbidCategories })`, strip structured blocks from `RepairLines`, remove `ScribeWorldStateBridge` delta routing & `applyStructuredDeltas`, **decouple `scribeMaxTokens` and `tellMaxTokens` from `storeSettings.replyReserve` to `ScribeService.Settings.MaxOutputTokens` (`6500`)** with `MaxReasoningHeadroom: 8000`, and update stale `"reply length cap"` error copy.
   - Update `BookPassService.mjs`: strip `=== ITEMS`/`=== RELATIONS`/`=== PACTS`, `ACTIVE ITEMS/RELATIONSHIPS/PACTS`, `snapshotTurnId` option, and `applyStructuredDeltas`; add `BookPassService.prompt({ forbidCategories = [] } = {})`; **decouple `maxTokens` from `storeSettings.replyReserve` to `BookPassService.Settings.MaxTokensCap` (`6500`)** with `MaxReasoningHeadroom: 8000`; update stale `"reply length cap"` error copy.
   - Update `TurnEngine.mjs`: remove `snapshotTurnId` from `this.#bookPassService.runForScene(...)` (Task 2 moves `snapshotTurnId` to `worldStateExtractorService.auditScene`).

### Adversarial Breaking Tests (Task 1)
- `tests/world-state-store.test.mjs`: Schema v24->v25 upgrade with `scribe_books.last_turn_seq = 265` backfills `world_state_last_turn_seq = 265`; brand-new campaign starts at `0`; `getMaxTurnSeq` & `setCampaignWorldStateLastTurnSeq` validation; `deleteLastAssistantTurn`, `deleteLastTurnPair`, `replaceStandaloneAssistantTurn` (proving BOTH snapshot restore AND watermark clamp!), and `replaceAssistantBeatSegment` all rewind `world_state_last_turn_seq`; `WorldStateStore.getRelationshipByPair` hit/miss & validation.
- `tests/reply-log.test.mjs`: all 6 new `ReplyLogAction` values in `AllValues` and Title Case `label()`.
- `tests/scribe.test.mjs`, `tests/book-pass.test.mjs`, `tests/engine.test.mjs`: `WorldStateRoster.buildLines` deduplicates Cast/NPC subjects & `resolveSubjectIdToEntityRef('S5', ...)` resolves to `{ kind: 'character', ref: character.id }`; `replyReserve: 1200` does NOT clamp `ScribeService` (`6500` on `updateMemory` & `tellPreview`) or `BookPassService` (`6500`); `ScribeAnalyzer.storyPrompt` & `BookPassService.prompt` migrated vs. legacy variants omit `=== ITEMS`/`=== RELATIONS`/`=== PACTS` and `belonging`/`relation` properly; `ScribeRepairFeedback` contains zero references to removed blocks; update RP #36 tests that asserted Scribe/BookPass pipe deltas or `bookPass.snapshotTurnId`.

---

## Task 2 — Dedicated `WorldStateExtractorService` (`extractPendingTurns` + `auditScene`), `TurnEngine` Bookkeeping & `server.mjs` Wiring

**Status:** Done (2026-12-18 — Fix Round 1 scoped re-review: 0 defects, `2650/2650` pass + 1 pre-existing skip, `0` audit hits; commit-ready)
- **Adversarial review findings (verified against code):**
  - **[High] Cast-linked Scribe subject alias/label misresolution (`src/scribe/WorldStateExtractorService.mjs:1977-2458`):** `WorldStateEntityResolver.resolveEntity` does not check `character.scribeSubjectId`, so Cast-linked subject names/aliases printed by `WorldStateRoster` (`"Frost"`, `"Stormcrown"`) resolve to `subject:S#` / `holderKind: "npc"` instead of `character:<id>`, bypassing pinned-relationship checks and creating duplicate relationship/item/pact rows.
  - **[Medium] Out-of-order same-batch validation (`src/scribe/WorldStateExtractorService.mjs:1587-2292` vs `766-792`):** `#parseAndValidate` validates items/relationships/pacts in raw JSON array order rather than ascending `turnSeq` execution order, allowing `split`/`move` at `turnSeq: 2` + `remove` at `turnSeq: 1` to mutate a destroyed item, and falsely rejecting valid `remove` (`turnSeq: 2`) + `move` (`turnSeq: 1`) or `reveal` (`turnSeq: 2`) + `set` (`turnSeq: 1`).
  - **[Medium] Unchecked `storage` resolved `holderRef`/`holderLabel` length (`src/scribe/WorldStateExtractorService.mjs:2384-2463`):** Long `container` (e.g. 170 chars with UUID owner) yields `holderRef`/`holderLabel` > `200` chars, passing validation and crashing `applyStructuredDeltas` inside the transaction instead of triggering `FormatRepair`.
  - **[Low — cheap fold] Dropped warnings on multi-batch partial failure (`src/scribe/WorldStateExtractorService.mjs:796-811`):** `#reportWarnings` runs after the batch loop, losing `serverLog.warn('world_state.rejected_ops')` for committed Batch 1 if Batch 2 throws.
  - **[Nit / Code-Law — cheap fold] Unused `mode` option passed to `#validateWithRepair` (`src/scribe/WorldStateExtractorService.mjs:744, 1045, 1423`).**
- **Proposed Fix Round 1:** Promote `EntityRefKind.Subject` matches through `WorldStateRoster.resolveSubjectIdToEntityRef` across all entity/holder/storage/target resolutions and pass canonical entity refs/labels into deltas; validate `requireTurnSeq` ops in ascending `turnSeq` order (preserving original `opPath` indices); validate `storage` resolved `holderRef`/`holderLabel` lengths (and surface `containerCheck.error`) inside `#resolveOpHolder`; report warnings per committed batch; remove unused `mode` parameter from `#validateWithRepair`; add regression tests for all 5 cases and run scoped re-review.

### Exact Files & Changes

1. **New `universe/worlds/src/scribe/WorldStateExtractorService.mjs`**
   - Constructor `{ store, client = null, scribeService, modelProvider = null, modelCatalog = null, serverLog = null }` (strict plain-object key check -> `TypeError`).
   - `usesCustomModelProvider()` returning `this.#modelProvider !== null`.
   - Constants: `MaxBatchTurns: 10`, `MaxOutputTokens: 4000`, `MaxReasoningHeadroom: 6000`, `MaxRepairDiagnostics: 8`, `SpendStage.Scribe`, `HolderKinds: ['character', 'npc', 'place', 'storage']`.
   - Readable JSON wire contract (`{ items, relationships, pacts }`) with exact per-op validation:
     - `items`: `add`, `move`, `split` (`remaining` coerced to string + non-empty `branches[]`), `update` (at least one of `name`/`quantityText`/`description`), `remove`, `reveal`, `conceal`.
     - `relationships`: `set`, `reveal` (`code` or `from`+`to`), `conceal` (`code` or `from`+`to`).
     - `pacts`: `add`, `update`, `end`, `reveal`, `conceal`.
     - Explicit holder resolution: `character`/`npc` reject `place:`/`storage:` prefixes and call `WorldStateEntityResolver.resolveEntity`; `place` resolves `place:<name>`; `storage` requires non-empty `container` and resolves `storage:<holder>:<container>`.
     - Live DB state validation before apply: check `getItem`/`getRelationship`/`getRelationshipByPair`/`getPact` existence, pinned status on mutating ops, and active status (`ItemStatus.Active` / `PactStatus.Active`) on mutating item/pact ops.
   - `extractPendingTurns({ campaignId, upToSeq = null, signal = null, logContext = null })`:
     - Uses `scribe` slot (+ `logicFallback` via `RefusalRouter`, `ReplyLogAction.WorldStateExtract` / `WorldStateExtractRepair`).
     - Skips cleanly if `worldStateMigratedAt === null` (`skippedReason: 'not_migrated'`) or `scribe` model unconfigured (`skippedReason: 'model_not_configured'`).
     - Flashback-only pending turns advance `world_state_last_turn_seq` without LLM call (`skippedReason: 'no_present_turns'`).
     - Multi-turn truncation halves `batchCeiling` before throwing `RangeError` on 1-turn truncation.
     - Partial-failure 1-shot `FormatRepair` whenever JSON fails OR `rejectedOps.length > 0` (even when `validOps.length > 0`), with explicit `skippedBudget` and post-repair truncation handling.
     - Applies valid ops in ascending `turnSeq` groups inside a single SQLite transaction (capturing per-turn `snapshotTurnId: turn.id` + advancing `world_state_last_turn_seq = batchLastSeq`).
     - Logs and returns `warnings[]` + `rejectedCount` for any still-rejected ops or `skippedPinnedCount`/`skippedMissingCount` via `serverLog?.warn('world_state.rejected_ops', ...)` — zero silent drops.
   - `auditScene({ campaignId, sceneNumber, force = false, snapshotTurnId = null, signal = null, logContext = null })`:
     - Uses `bookPass` slot (+ `logicFallback` via `RefusalRouter`, `ReplyLogAction.WorldStateAudit` / `WorldStateAuditRepair`).
     - Same readable JSON contract, live validation, partial-failure 1-shot repair, `skippedBudget`/truncation handling, and loud `warnings[]` + `serverLog.warn`.
2. **`universe/worlds/src/engine/TurnEngine.mjs`**
   - Add optional `worldStateExtractorService = null` constructor option (validated for `extractPendingTurns` and `auditScene`).
   - Wire `#runPostTurnBookkeeping`:
     - `willRunWorldStateExtract = this.#worldStateExtractorService !== null && willRunScribe && campaign.worldStateMigratedAt !== null` (sharing `willRunScribe` cadence and `upToSeq` on `sceneChanged`).
     - `willRunWorldStateAudit = this.#worldStateExtractorService !== null && willRunBookPass && campaign.worldStateMigratedAt !== null`.
     - Include both in outer bookkeeping job guard (`TurnEngine.mjs:4774`).
     - Run `extractPendingTurns` after `ScribeService.updateMemory` (even if Scribe threw non-abort), tracking `extractError`, pushing returned `warnings[]` and caught non-abort errors into `turnWarnings` + `serverLog.warn`.
     - Run `auditScene({ campaignId, sceneNumber: completedSceneNumber, force: false, snapshotTurnId: committedAssistantTurnId, logContext: scribeLogContext, signal })` after `BookPassService.runForScene` when `willRunWorldStateAudit && !aborted && extractError === null`, pushing returned `warnings[]` and caught non-abort errors into `turnWarnings` + `serverLog.warn`.
3. **`universe/worlds/src/server.mjs`**
   - Instantiate `WorldStateExtractorService` in `WorldsServer.create()` and pass it into `TurnEngine` and `Router`.

### Adversarial Breaking Tests (Task 2)
- New `tests/world-state-extractor.test.mjs`:
  - Full item CRUD + `split` + `character`/`npc`/`place`/`storage` holders (proving `storage` missing `container` and `character` with `storage:` prefix are rejected).
  - Relationship `set`/`reveal`/`conceal` + Pact `add`/`update`/`end`/`reveal`/`conceal`.
  - Live DB validation: unknown `I99`, pinned item/relationship (`RelationSet` via `getRelationshipByPair`), already-consumed item / already-ended pact rejected into `rejectedOps`.
  - **Partial-failure repair test:** 1 valid `add` + 1 unknown `I99` triggers `FormatRepair` with exact diagnostic bullet; if still invalid after repair, valid op applies AND rejected op returns in `warnings[]` + calls `serverLog.warn` (zero silent drops).
  - `FormatRepair` `skippedBudget: true` (partial valid proceeds with warning; unparseable throws) and post-repair truncation throws `RangeError`.
  - `replyReserve: 1200` does NOT clamp `maxTokens` (`4000` + `6000`).
  - Multi-turn truncation halves `batchCeiling` (`4 -> 2 -> 1`) and throws `RangeError` on 1-turn truncation.
  - Flashback-only pending turns advance watermark with 0 LLM calls; interleaved flashback turns do not mutate present-day tables.
  - Per-turn rollback snapshots (`turns.world_state_before_json`) verified via `deleteLastTurnPair`.
  - `auditScene` end-to-end with `bookPass` slot, `snapshotTurnId`, and `warnings[]`.
- `tests/engine.test.mjs`: `TurnEngine` post-turn bookkeeping runs `extractPendingTurns` (with `upToSeq` on scene break) and `auditScene` (with `snapshotTurnId: assistantTurn.id`), surfaces `warnings[]` to `bookkeepingStatus.lastError` & `serverLog.warn`, skips on un-migrated campaigns, and gates `auditScene` on `extractError === null`.

---

## Task 3 — Rebuilt Batched Code-First `WorldStateMigrationService` (`preview` with `onProgress` + Single-Replay `apply()`)

**Status:** Done (2026-12-18 — Fix Round 1 scoped re-review: 0 defects, `2652/2652` pass + 1 pre-existing skip, `0` audit hits; commit-ready)
- **Adversarial review findings (verified against code):**
  - **[Medium] Unbacked Phase 2 `stance`/`pact` skips `FormatRepair` and leaks all-hidden pairs as `public` (`src/scribe/WorldStateMigrationService.mjs:2253-2290, 2355-2416`):** When all pair facts are in `keepInScribe` (`nonKeptPairFacts === []`) and the model still emits a `stance` or `pact` with `sourceFactIds: []`, `validateRelationBatch` emits 0 diagnostics (skipping `FormatRepair`) and `#deriveRelationMetadata` emits a `visibility: 'public'` relationship/pact with `knowers: []` and zero warnings, leaking hidden-pair secrets.
  - **[Low — cheap fold] Missing post-progress `AbortError.throwIfAborted` after final batch (`src/scribe/WorldStateMigrationService.mjs:1930-1938, 2433-2441`):** Aborting inside the final batch's `onProgress` callback lets `preview()` resolve instead of throwing `AbortError`.
  - **[Low — cheap fold] Uncapped `targetText` length (> 200 chars) on freeform legacy relation facts (`src/scribe/WorldStateMigrationService.mjs:1259-1265`):** Overlong unresolvable `targetText` emits a `toRef`/`toLabel` exceeding `MaxRefLength`/`MaxLabelLength` (`200`) that crashes `apply()`.
- **Proposed Fix Round 1:** Emit diagnostics in `validateRelationBatch` when a non-null `stance` or `pact` has 0 non-kept backing `sourceFactIds` (triggering 1-shot `FormatRepair`), drop unbacked `stance`/`pact` emissions with a warning post-repair when `nonKeptPairFacts.length === 0`, add `AbortError.throwIfAborted(signal)` after post-batch `#emitProgress`, route overlong unresolvable `targetText` (> `MaxRefLength`/`MaxLabelLength`) to `keptInScribe` with a warning, add regression tests in `tests/world-state-migration.test.mjs`, re-audit, and run scoped re-review.

### Exact Files & Changes

1. **`universe/worlds/src/scribe/WorldStateMigrationService.mjs`**
   - Constructor: require `store.getMaxTurnSeq` and `store.setCampaignWorldStateLastTurnSeq` (in addition to existing checks).
   - `AllowedPreviewOptionKeys: ['signal', 'onProgress']`; validate `onProgress === null || typeof onProgress === 'function'`.
   - Constants: `BelongingBatchSize: 15`, `RelationPairBatchSize: 8`, `MaxOutputTokens: 4000`, `MaxReasoningHeadroom: 6000`, `SpendStage.Scribe`, `ReplyLogAction.WorldStateMigration` / `WorldStateMigrationRepair`.
   - Zero-legacy-facts early return includes `retiredFactDetails: Object.freeze([])` and `keptInScribe: Object.freeze([])`.
   - Code-owned `factMetaById` built before LLM calls using `WorldStateRoster.resolveSubjectIdToEntityRef` (fixing `S5` -> Cast `character.id` knower/subject resolution). Unresolvable legacy relation facts (missing `target` and blank `targetText`) deterministically route straight to `keptInScribe` with a warning.
   - Deduplicated roster via `WorldStateRoster.buildLines(resolverContext)`.
   - **Phase 1 — Belongings batches (size 15):**
     - Prompt includes deduplicated roster + compact read-only cross-reference index of all belongings (for cross-owner duplicates like `F287 -> F472`, `F575 -> F618/F621/F626`) + target batch of `<= 15` facts.
     - Compact JSON `{ decisions: [{ factId, action: "migrate"|"superseded"|"keep_in_scribe", ... }], warnings }`.
     - Explicit `holderKind` (`character|npc|place|storage`) + `holder` + `container` (no `storage:`/`place:` prefix guesswork).
     - Out-of-batch/duplicate/malformed decisions trigger 1 targeted batch `FormatRepair` (`skippedBudget` & truncation explicitly handled); post-repair missing `factId`s auto-route to `keptInScribe` with warning (100% coverage).
     - Metadata (`visibility`, `knowers`, `pinned`) hydrated strictly from `factMetaById`.
   - **Phase 2 — Relation pair batches (`PAIR1`, `PAIR2`, ..., size 8):**
     - Group resolvable legacy `relation` facts by canonical `(fromEntity -> toEntity)` pair.
     - Prompt instructs mixed public/hidden pairs (e.g. `Lysandra -> Frost` + hidden `F479`) to place private inner feelings in `keepInScribe`.
     - Compact JSON `{ pairs: [{ pairKey, stance, stanceSourceFactIds, pacts: [{ summary, sourceFactIds }], keepInScribe: [{ factId, reason }] }], warnings }`.
     - Metadata hydrated strictly from `sourceFacts` with explicit `sourceFacts.length > 0 && sourceFacts.every(...)` guard.
     - 100% coverage: every fact in every pair accounted for in `retiredFactIds` or `keptInScribe`.
   - `onProgress` emitted before and after each batch with `{ phase, batchIndex, totalBatches, processedFacts, totalFacts, label }`.
   - Exact truncation errors (`RangeError("Migration preview truncated on <phase> batch <n>/<total> (limit 4000 tokens on <model>).")`) — never masked as `"invalid JSON"`.
   - Preview returns `{ items, relationships, pacts, retiredFactIds, retiredFactDetails, flaggedDuplicates, keptInScribe, warnings }`.
   - **Single-replay `apply()`:** build `retireOps` via `ScribeLogCore.Rulers.RetireMigratedFact`, append once via `ScribeLogCore.fileBatch(workingLog, retireOps)`, run **one** `ScribeReplay.run(...)`, `saveScribeBook()`, clear turn snapshots, set `world_state_migrated_at`, and set `world_state_last_turn_seq = store.getMaxTurnSeq(cleanCampaignId)`.
   - **`dismiss()`:** also set `world_state_last_turn_seq = store.getMaxTurnSeq(cleanCampaignId)` inside its transaction.

### Adversarial Breaking Tests (Task 3)
- `tests/world-state-migration.test.mjs`:
  - **60+ fact *Finally Unsealed*-shaped fixture** (30 belongings + 28 relations + Cast/NPC/Subject overlap):
    - Proves multi-batch execution (2 belonging batches + 2+ relation batches), deduplicated roster (0 Cast/NPC duplicates under `Subject:`), `S5` -> Cast `character.id` knower/subject resolution, cross-owner duplicates (`F287 -> F472`, `F575 -> F618/F621/F626`), explicit `holderKind: "storage"` (`F618`, `F617`) and `"place"` (`F323`), `keep_in_scribe` (`F143`, `F614`, hidden `F479`, unresolvable relation target).
    - Proves `sourceFacts.length > 0` guard prevents empty `stanceSourceFactIds: []` from becoming invisible `hidden` with `knowers: []`.
    - Proves omitted `factId` auto-routes to `keptInScribe` with warning (100% coverage).
    - Proves per-batch `FormatRepair` repairs batch 2 without re-running batch 1, `skippedBudget` throws explicit error, and batch truncation throws `RangeError` with phase/batch/model (never `"invalid JSON"`).
    - Proves `replyReserve: 1200` does NOT clamp migration `maxTokens` (`4000` + `6000`).
    - Proves `onProgress` fires with exact payload fields and `signal` abort stops between batches.
    - Proves `apply()` calls `ScribeReplay.run` ONCE (not `N` times) for 30+ retired facts and advances `world_state_last_turn_seq` to `getMaxTurnSeq()`; `dismiss()` advances `world_state_last_turn_seq`.

---

## Task 4 — HTTP SSE Migration Preview, Manual Memory/BookPass Extractor Wiring & Migration Modal Progress / `Keep in Scribe` UI

**Status:** Done (2026-12-19 — Fix Round 1 scoped re-review: 0 defects, `2659/2659` pass + 1 pre-existing skip, `0` audit hits; committed `fa091e7`)
- **Adversarial review findings (verified against code):**
  - **[Medium] `Escape` closes `InspectorDrawer` underneath the open Migration modal (`public/components/InspectorDrawer.mjs:1463-1467`):** Pressing `Escape` while `#memory-migration-modal` is open (`running`, `error`, `review`, or `applying`) unconditionally calls `this.setOpen(false)`, leaving the modal stranded over chat with an un-aborted SSE stream.
  - **[Medium] Contradictory `EmptyPreview` message when `keptInScribe.length > 0` (`public/components/InspectorDrawer.mjs:5815-5828`):** `hasAnyProposal` ignores `keptInScribe` and tells the user `"You can still retire legacy facts or cancel."` even when `retiredFactIds` is empty and all facts are shown in `Kept in Scribe`.
  - **[Low — cheap fold] Unexpected non-user `AbortError` (`controller.signal.aborted === false`) strands modal in `running` (`public/components/InspectorDrawer.mjs:2126-2135`):** Suppresses error by `name === 'AbortError'` without checking `controller.signal.aborted`.
  - **[Low — cheap fold] `POST /memory/book-pass` calls `auditScene` even when `bookPassSummary?.ran !== true` (`src/http/Router.mjs:4073-4077`).**
  - **[Nit — dropped]** Single `Cancel` button right-alignment in `.modal-footer-actions` matches all other app modals.
- **Proposed Fix Round 1:** Intercept `Escape` in `InspectorDrawer.#escapeHandler` when `#migrationState.modalOpen` (no-op during `applying`, else `#closeMigrationModal(); this.render()`), show accurate non-contradictory `EmptyPreview` copy distinguishing `keptInScribe.length > 0` vs empty, gate silent abort suppression on `controller.signal.aborted === true`, gate `Router` `auditScene` on `bookPassSummary?.ran === true`, add regression tests in `tests/ui.test.mjs` and `tests/http.test.mjs`, re-audit, and run scoped re-review.

### Exact Files & Changes

1. **`universe/worlds/src/http/Router.mjs`**
   - Add optional `worldStateExtractorService = null` constructor option; auto-instantiate default `WorldStateExtractorService` when `null` and `store.worldState` + `scribeService` are present.
   - `POST /api/campaigns/:id/memory/update`: run `worldStateExtractorService.extractPendingTurns({ campaignId, signal })` when `worldStateMigratedAt !== null`; include `worldStateApplied` and `warnings` in JSON response.
   - `POST /api/campaigns/:id/memory/book-pass`: include `slotNames.Scribe` in `requiredSlots` when `hasUnreadUpToScene() || (campaign.worldStateMigratedAt !== null && campaign.worldStateLastTurnSeq < sceneMaxSeq)`; run `extractPendingTurns({ campaignId, upToSeq: sceneMaxSeq, signal })` before `BookPassService.runForScene`, then `auditScene({ campaignId, sceneNumber: targetSceneNumber, force: true, signal })`; return `worldStateAuditApplied` and `warnings[]`.
   - `POST /api/campaigns/:id/world-state/migrate/preview`:
     - Validate body & `#requireIdleCampaign(campaignId)` BEFORE opening SSE (busy campaign gets HTTP `409` JSON).
     - Acquire `#withCampaignLock(campaignId, { exclusive: true })`.
     - If `Accept` includes `text/event-stream`, call `#runSseStream(request, response, ..., { sendTurnDone: false, campaignId })`, running `#awaitCampaignBookkeeping(campaignId, { signal })` inside the SSE executor, emitting `event: progress` on every `onProgress` callback and `event: done` with `{ preview }` at completion.
     - Otherwise preserve HTTP `200` JSON `{ preview }`.
2. **`universe/worlds/public/api.mjs`**
   - Add `previewWorldStateMigrationStream(campaignId, { onProgress = null, signal = null } = {})` sending `Accept: text/event-stream` + `X-CSRF-Token`, consuming events via `WorldsApi.consumeSseStream`, throwing if stream ends without `done`, and returning `{ preview: donePayload.preview }`.
3. **`universe/worlds/public/app.mjs`**
   - Update `onPreviewWorldStateMigration` to accept `{ onProgress, signal }` and call `previewWorldStateMigrationStream`.
   - Surface `warnings[]` and `worldStateApplied` / `worldStateAuditApplied` returned by `updateMemory` and `runBookPass`.
4. **`universe/worlds/public/components/InspectorDrawer.mjs` & `universe/worlds/public/styles.css`**
   - Update migration modal state machine (`phase: 'idle' | 'running' | 'error' | 'review'`, `progress`, `previewError`, `abortController`):
     - Render guard changes to `this.#migrationState.modalOpen` so `running`, `error`, and `review` all render inside the modal.
     - `#closeMigrationModal()` aborts active `abortController`; `AbortError` suppressed cleanly on Cancel/Close/campaign switch; `switchSeq === this.#castRequestSeq` guards all callbacks.
     - `running` state: live `progress.label`, native `<progress class="migration-progress-bar" max="..." value="...">` (zero inline `style`), left-aligned **Cancel** button.
     - `error` state: exact error `AlertBanner` (`danger`), **Close** (left) and **Retry** (right).
     - `review` state: Warnings, Flagged duplicates, **Kept in Scribe (untouched)** section (`factId`, `subjectLabel`, snippet, `reason`), Items (`place`/`storage` badges matching `ItemsSubTab.mjs`), Relationships, Pacts, and **Legacy facts to retire** showing readable snippets from `retiredFactDetails` (falling back to `factId`).
   - Update manual `Update Memory` & `Run Book Pass` status feedback in `InspectorDrawer` to show `worldStateApplied` / `worldStateAuditApplied` and any returned `warnings[]` (never saying `"Scene #N already clean"` if world-state audit applied changes or emitted warnings).
   - Token-only phone-first CSS for `<progress>` bar, `prefers-reduced-motion`, kept-in-scribe cards, and retired fact snippets in `public/styles.css`.

### Adversarial Breaking Tests (Task 4)
- `tests/http.test.mjs`:
  - `POST /world-state/migrate/preview` with `Accept: text/event-stream` emits `progress` + `done`, surfaces `error` event on truncation, aborts cleanly on disconnect, returns HTTP `409` JSON before opening SSE when busy, and preserves HTTP `200` JSON when `Accept: application/json`.
  - `POST /memory/update` and `POST /memory/book-pass` invoke `WorldStateExtractorService`, enforce `requiredSlots` (`scribe`) when `worldStateLastTurnSeq < sceneMaxSeq`, and return `worldStateApplied`/`worldStateAuditApplied` + `warnings[]`.
- `tests/ui.test.mjs`:
  - `InspectorDrawer` migration modal `running` -> `<progress>` updates -> `Cancel` aborts without error flash -> `error` + `Retry` -> `review` renders **Kept in Scribe**, `place`/`storage` item badges, and readable retired fact snippets; campaign switch mid-stream aborts and ignores stale events; manual `Run Book Pass` / `Update Memory` displays world-state counts and warnings.
