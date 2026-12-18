# RP #37 — World-State Pipeline Redesign: Dedicated Extractor, Decoupled Logic Budgets & Batched Code-First Migration

Date: 2026-12-18
Status: Approved (2026-12-18)
References: `docs/RP-TUNING-LEDGER.md` (`RP #37`), `docs/GAMEPLAY-FINDINGS-LEDGER.md` (`GF-09`), `docs/superpowers/specs/2026-12-18-structured-world-state-and-ledger-hygiene-design.md` (`RP #36`)

---

## 1. Problem & Root-Cause Summary

Live testing of RP #36 on *Finally Unsealed* (`6cc6fbfa`, Turn `#265`, 30 legacy `belonging` facts + 28 legacy `relation` facts = 58 facts) exposed structural flaws across both the migration pipeline and the live Scribe/BookPass structured-state write path:

1. **Monolithic, unbounded migration ETL:** `WorldStateMigrationService.preview()` sent all 58 facts plus a 77-line duplicated roster into one LLM call asking for verbose pretty-printed JSON copying Scribe-owned metadata (`visibility`, `knowers`, `pinned`, `sourceFactIds`, canonical names). On `deepseek/deepseek-v4.1-flash-1214` (`reasoning: low`), hidden reasoning + 9,210 chars of pretty JSON hit `10,500` tokens (`finishReason: length`, `32s`) mid-relationship #1, and lines `998-1027` masked truncation as HTTP `500` `"World-state migration preview returned invalid JSON."`.
2. **LLM asked to own Scribe metadata while failing custom holder syntax:** `visibility`, `knowers`, `pinned`, and canonical entity refs already exist in Scribe, yet the model ignored `storage:` and `place:` prefixes 3 out of 3 times on live data (`F618` void silver, `F617` spatial-inventory ledgers, `F323` summer-home vault).
3. **No `Keep in Scribe` lane for misfiled legacy facts:** Non-items filed under `belonging` (`F143` armor nickname `'Bob'`, `F614` ledger river-toll clue) had no non-destructive lane; `F143` was forced into an item and `F614` was silently dropped.
4. **Shared `replyReserve` clamp throttling all logic stages:** `ScribeService.mjs:1305`, `BookPassService.mjs:514`, and `WorldStateMigrationService.mjs:944` all computed `Math.min(storeSettings.replyReserve, 6500)`, so a `2500`-token prose `replyReserve` silently capped every logic call to `2500` output tokens.
5. **Overloaded Scribe/BookPass grammar + silent partial drops:** Bolting 15 pipe/delimiter ops (`=== ITEMS`, `=== RELATIONS`, `=== PACTS`, `::`, `;;`, `storage:Owner:Container`) onto Scribe's 121-line prompt (which still listed `belonging` and `relation to <Label>` in examples) caused high cognitive load, while `FormatRepair` only fired when `parsed.rows.size === 0` — silently dropping malformed structured rows and hallucinated `I#`/`R#`/`P#` codes whenever any other row parsed.
6. **`apply()` scaling bug:** `WorldStateMigrationService.apply()` ran full `ScribeReplay.run()` once per retired fact (`O(N * turns)`).

### What stays untouched

The RP #36 storage, query, prompt-slice, Pedant, and CRUD UI layers are solid and remain the foundation:
- Schema v24 tables (`campaign_items`, `character_relationships`, `character_pacts`, `*_knowers`, `world_state_counters`, `turns.world_state_before_json`, `campaigns.world_state_migrated_at`, `findings.speaker_kind/ref/label`)
- `WorldStateStore` CRUD, `WorldStateEntityResolver`, `WorldStateSlice`, `StorySlice` legacy suppression, `PedantService` `I#`/`R#`/`P#` parity
- `Book -> Memory` `ItemsSubTab.mjs` and `RelationsSubTab.mjs` CRUD UI and REST CRUD endpoints

---

## 2. Locked Brainstorm Decisions (Forks 1–5)

| Fork | Decision |
|---|---|
| **Fork 1 (A + B)** | Keep SQLite tables/`WorldStateStore`/`WorldStateSlice`/UI CRUD; split structured world-state extraction (`Items`, `Relationships`, `Pacts`) out of Scribe & BookPass into a dedicated focused service; decouple logic output budgets from prose `replyReserve`; stop silent partial drops; rebuild migration as code-first + bounded small batches with a `Keep in Scribe` lane and real error surfacing. |
| **Fork 2 (A)** | Dedicated `WorldStateExtractorService` runs per turn/batch alongside Scribe (reusing the campaign's `scribe` model/sampling slot) and at scene-end audit alongside BookPass (reusing the `bookPass` slot), with zero new settings slot migration. |
| **Fork 3 (A)** | Small readable structured JSON with explicit fields (`holderKind: "character" \| "npc" \| "place" \| "storage"`, `holder`, optional `container`, `branches: [...]`) instead of pipe/colon/semicolon micro-syntax; 1 targeted repair retry on any malformed op or unknown `I#`/`R#`/`P#` code (even partial) + log to `worlds.log` & surface warnings instead of silently dropping; strip `=== ITEMS`/`=== RELATIONS`/`=== PACTS` and contradictory legacy examples from Scribe & BookPass prompts. |
| **Fork 4 (A)** | Code-owned deterministic metadata (`visibility`, `knowers`, `pinned`, canonical entity refs) + deduplicated roster + bounded batches (`15` belongings per batch with compact read-only cross-reference index; `8` independent `(from -> to)` relation pairs per batch); 100% fact coverage with explicit **Migrate / Retire (Superseded) / Keep in Scribe** lanes; SSE live batch progress + `Cancel` + exact batch/truncation error surfacing in the modal (reusing `Router.#runSseStream` & `WorldsApi.consumeSseStream`); single-replay `apply()`. |
| **Fork 5 (A)** | Per-stage fixed logic output budgets completely decoupled from prose `replyReserve`: `ScribeService` (`6500` + `8000`), `BookPassService` (`6500` + `8000`), `WorldStateExtractorService` (`4000` + `6000`), `WorldStateMigrationService` (`4000` + `6000` per batch); `replyReserve` remains prose-only. |

---

## 3. Shared-Contract Matrix (Producer -> Consumer -> Persistence/Migration -> Templates/Importers/UI -> Verification)

| Contract | Producer | Consumer | Persistence / Migration | Templates / Importers / UI | Verification |
|---|---|---|---|---|---|
| `campaigns.world_state_last_turn_seq` & `SqliteStore` rollback/query helpers | `SchemaUpgrades` (`Latest = 25`), `SqliteStore` (`getMaxTurnSeq`, `setCampaignWorldStateLastTurnSeq`, `deleteLastAssistantTurn`, `deleteLastTurnPair`, `replaceStandaloneAssistantTurn`, `replaceAssistantBeatSegment`), `WorldStateExtractorService`, `WorldStateMigrationService` (`apply`/`dismiss`) | `WorldStateExtractorService.extractPendingTurns()`, `Router` (`POST /memory/book-pass`) | Schema v25 `ALTER TABLE campaigns ADD COLUMN world_state_last_turn_seq INTEGER NOT NULL DEFAULT 0` + backfill from `scribe_books.last_turn_seq`; `replaceStandaloneAssistantTurn` also restores `world_state_before_json` | Exposed on campaign DTO (`worldStateLastTurnSeq`); no new Settings UI controls | Schema v24->v25 upgrade & backfill test, delete/regenerate/standalone-replace/beat-replace rewind & snapshot tests, migration advance test |
| Logic output budgets (`MaxOutputTokens` / `MaxReasoningHeadroom`) | `ScribeService`, `BookPassService`, `WorldStateExtractorService`, `WorldStateMigrationService` | `OpenRouterClient.complete()`, `RequestBudget.create()`, `FormatRepair.run()` | None (stage constants; `settings.replyReserve` untouched for prose stages) | Settings `replyReserve` governs prose only; update stale `"reply length cap"` error copy in Scribe & BookPass | Unit tests proving `replyReserve: 1200` does NOT clamp Scribe (`6500`), BookPass (`6500`), Extractor (`4000`), or Migration (`4000`) |
| `ReplyLogAction` values | `ReplyLogAction.mjs` (`WorldStateExtract`, `WorldStateExtractRepair`, `WorldStateAudit`, `WorldStateAuditRepair`, `WorldStateMigration`, `WorldStateMigrationRepair`, `AllValues`, Title Case `label()`) | `WorldStateExtractorService`, `WorldStateMigrationService`, `ReplyLog`, `ReplyLogReader`, `scripts/read-replies.mjs` | JSONL reply logs (`local/reply-logs/*.jsonl`) | CLI `read-replies.mjs --action` accepts all 6 new values | Unit tests checking `AllValues` and `label()` for every new `ReplyLogAction` |
| Lean Scribe & BookPass contracts | `ScribeAnalyzer.storyPrompt({ forbidCategories })`, `BookPassService.prompt({ forbidCategories })`, `ScribeRepairFeedback`, `ScribeAnswer` | `ScribeService`, `BookPassService`, `ScribeOperationFilter` | `scribe_books.book_json` | No UI change on Book facts; migrated campaigns never show `belonging`/`relation` guidance in Scribe/BookPass | Unit tests verifying Scribe/BookPass prompts & `ScribeRepairFeedback` omit `=== ITEMS`/`=== RELATIONS`/`=== PACTS`, migrated prompts omit `belonging`/`relation`, legacy prompts retain them |
| Dedicated JSON World-State Extractor contract | `WorldStateExtractorService` (`extractPendingTurns`, `auditScene`) wired via `WorldsServer.create()`, `TurnEngine`, `Router` | `WorldStateStore.applyStructuredDeltas()`, `WorldStateStore.getRelationshipByPair()`, `TurnEngine.#runPostTurnBookkeeping`, `Router` (`POST /memory/update`, `POST /memory/book-pass`), `ServerLog` | `campaign_items`, `character_relationships`, `character_pacts`, `*_knowers`, `turns.world_state_before_json`, `campaigns.world_state_last_turn_seq` | Async bookkeeping warnings surface via `bookkeepingStatus.lastError` & `#logTurnSummary`; manual `Update Memory` & `Run Book Pass` return and render `warnings[]` & `worldStateApplied`/`worldStateAuditApplied` in `InspectorDrawer` | Unit + integration tests: full CRUD + `split` + `character`/`npc`/`place`/`storage` holders, pinned `RelationSet` & inactive-row validation, partial-failure 1-shot repair, `skippedBudget`/truncation handling, post-repair warning & log (zero silent drops), flashback isolation, rollback snapshot preservation |
| Batched Migration Preview + SSE + `keptInScribe` contract | `WorldStateMigrationService.preview(campaignId, { signal, onProgress })`, `Router.mjs` (`POST /world-state/migrate/preview` JSON or SSE via `Accept: text/event-stream`) | `WorldsApi.previewWorldStateMigrationStream()`, `WorldsApp`, `InspectorDrawer` migration modal | `apply()` writes tables + single-batch `ScribeLogCore.fileBatch` retirement + single `ScribeReplay.run()` + sets `world_state_migrated_at` & `world_state_last_turn_seq` | Modal handles `running` / `error` / `review` states with native `<progress>` bar, `Cancel` abort, `Retry`, **Flagged Duplicates**, **Kept in Scribe**, **Items/Relationships/Pacts** (`place`/`storage` badges), and **Legacy facts to retire** with readable fact snippets | Unit + HTTP + UI tests: 60+ fact multi-batch preview, cross-owner dedup (`F287->F472`, `F575->F618/F621/F626`), `S5` -> Cast `character.id` resolution, `F143`/`F614`/`F479` `keep_in_scribe`, empty-array `.every()` guard, 100% coverage fallback, truncation error wording, SSE `progress`/`done`/`error`/abort, single-replay `apply()` |

---

## 4. Detailed Component Designs

### 4.1 Decoupled Logic Output Budgets & `ReplyLogAction`

1. Remove `Math.min(storeSettings.replyReserve, ...)` from all four logic services:
   - **`ScribeService`** (`updateMemory` and `tellPreview`): `maxTokens = ScribeService.Settings.MaxOutputTokens` (`6500`), `maxReasoningHeadroom = ScribeService.Settings.MaxReasoningHeadroom` (`8000`).
   - **`BookPassService`** (`runForScene`): `maxTokens = BookPassService.Settings.MaxTokensCap` (`6500`), `maxReasoningHeadroom = BookPassService.Settings.MaxReasoningHeadroom` (`8000`).
   - **`WorldStateExtractorService`** (`extractPendingTurns` and `auditScene`): `maxTokens = 4000`, `maxReasoningHeadroom = 6000`.
   - **`WorldStateMigrationService`** (every bounded batch): `maxTokens = 4000`, `maxReasoningHeadroom = 6000`.
2. In each service, `RequestBudget.create({ contextLength, replyReserve: stageMaxTokens, charsPerToken })` receives the stage's own `stageMaxTokens` (never `storeSettings.replyReserve`).
3. Update stale error copy in `ScribeService.mjs:1382, 1497` and `BookPassService.mjs:678` so messages reference the stage's fixed output ceiling (not `"reply length cap"`).
4. `PedantService` (`1500` + `4000`) and prose stages (`Narrator`, `CharacterBrain`, `MuseService`, generators) remain untouched.
5. Add six new `ReplyLogAction` enum members to `src/openrouter/ReplyLogAction.mjs` (both enum constants, `AllValues`, and Title Case `label()` cases):
   - `WorldStateExtract: 'world_state_extract'` -> `'World-State Extract'`
   - `WorldStateExtractRepair: 'world_state_extract_repair'` -> `'World-State Extract Repair'`
   - `WorldStateAudit: 'world_state_audit'` -> `'World-State Audit'`
   - `WorldStateAuditRepair: 'world_state_audit_repair'` -> `'World-State Audit Repair'`
   - `WorldStateMigration: 'world_state_migration'` -> `'World-State Migration'`
   - `WorldStateMigrationRepair: 'world_state_migration_repair'` -> `'World-State Migration Repair'`

### 4.2 Schema v25, `SqliteStore` Watermark & `WorldStateStore` Helpers

1. **`SchemaUpgrades.mjs` (`static Latest = 25`) & `schema.sql`:**
   - Add `world_state_last_turn_seq INTEGER NOT NULL DEFAULT 0` to `campaigns` in `schema.sql`.
   - Upgrade step v24 -> v25:
     - If column `world_state_last_turn_seq` does not exist on `campaigns`, run `ALTER TABLE campaigns ADD COLUMN world_state_last_turn_seq INTEGER NOT NULL DEFAULT 0`.
     - Backfill existing rows in the same migration transaction:
       ```sql
       UPDATE campaigns
       SET world_state_last_turn_seq = COALESCE(
         (SELECT last_turn_seq FROM scribe_books WHERE scribe_books.campaign_id = campaigns.id),
         0
       )
       WHERE world_state_last_turn_seq = 0
       ```
     - Result: existing campaigns (e.g., *Finally Unsealed* at `#265`) initialize to their current Scribe `last_turn_seq` so they never re-extract old turns; brand-new campaigns start at `0` so Turn `#1` onwards are extracted automatically.
2. **`SqliteStore.mjs` wiring:**
   - Expose `worldStateLastTurnSeq: Number(row.world_state_last_turn_seq ?? 0)` on mapped campaign DTOs (`#mapCampaign`).
   - Add `getMaxTurnSeq(campaignId)`: returns `Number(row?.max_seq ?? 0)` using existing `SelectMaxTurnSeqSql` (`SqliteStore.mjs:306`).
   - Add `setCampaignWorldStateLastTurnSeq(campaignId, seq)`: validates non-empty `campaignId` and non-negative integer `seq`, updates `campaigns.world_state_last_turn_seq` and `updated_at`, and bumps change seq.
   - Automatic rewind (and standalone snapshot restore) inside existing turn-mutation transactions:
     - `deleteLastAssistantTurn(campaignId)` (`SqliteStore.mjs:5985`): clamp `world_state_last_turn_seq = MIN(world_state_last_turn_seq, remainingMaxSeq)`.
     - `deleteLastTurnPair(campaignId)` (`SqliteStore.mjs:6070`): clamp `world_state_last_turn_seq = MIN(world_state_last_turn_seq, remainingMaxSeq)`.
     - `replaceStandaloneAssistantTurn(...)` (`SqliteStore.mjs:5213`): read `world_state_before_json` from `rows[0]` before deleting `previousAssistantTurnId`, call `this.worldState.restoreCampaignSnapshot(campaignId, rows[0].world_state_before_json)` when non-null, AND clamp `world_state_last_turn_seq = MIN(world_state_last_turn_seq, targetSeq - 1)`.
     - `replaceAssistantBeatSegment(campaignId, beatId, ...)` (`SqliteStore.mjs:5787`): clamp `world_state_last_turn_seq = MIN(world_state_last_turn_seq, latestRegenerable.assistantTurn.seq - 1)`.
   - `WorldStateMigrationService.apply()` and `dismiss()`: inside their atomic transaction, call `this.#store.setCampaignWorldStateLastTurnSeq(cleanCampaignId, this.#store.getMaxTurnSeq(cleanCampaignId))`. Update `WorldStateMigrationService` constructor validation to require `getMaxTurnSeq` and `setCampaignWorldStateLastTurnSeq` on `store`.
3. **`WorldStateStore.mjs` lookup helper:**
   - Add public `getRelationshipByPair(campaignId, fromKind, fromRef, toKind, toRef)` using existing `Sql.SelectRelationshipByPair` (`WorldStateStore.mjs:522`), returning the mapped relationship DTO or `null`. Used by `WorldStateExtractorService` to validate pinned `RelationSet` ops before apply.

### 4.3 Lean Scribe & BookPass Cleanup (Exact Module Boundary)

1. **Concrete module layout (no ambiguity):**
   - **New `src/scribe/WorldStateRoster.mjs`:** Shared deterministic roster & Scribe-entity resolution helpers used by both `WorldStateExtractorService` and `WorldStateMigrationService`:
     - `buildLines({ characters, encounterNpcs, subjects, state, filterSubjectIds = null })`: Deduplicated entity roster (Cast -> Encounter NPCs -> unlinked Subjects).
     - `resolveSubjectIdToEntityRef(subjectId, { state, characters, encounterNpcs, subjects })`: Resolves a Scribe subject ID (`S5`) through `ScribeKnowledge.survivor(state, subjectId)` -> `characters` (matching `character.scribeSubjectId` first!) -> `encounterNpcs` (normalized name/handle match) -> `subjects` (`{ kind: 'subject', ref: survivorId, label }`). Prevents Cast knowers/subjects from being misclassified as `{ kind: 'subject', ref: 'S5' }`.
   - **Retained lean `src/scribe/ScribeWorldStateBridge.mjs`:** Keeps ONLY the three actively shared helpers (deleting `partitionOperations` and `toStoreDelta`, which belonged to Scribe's pipe-delta path):
     - `forbidCategoriesForCampaign(campaign)`
     - `collectSceneAttendees({ turns, charactersById, encounterNpcs })`
     - `buildScopedWorldStateText({ store, campaignId, characters, encounterNpcs, subjects, chosenSubjectIds, turns, sceneLocations, transcriptText })` (used by `WorldStateExtractorService` for transcript mention indexing + `WorldStateSlice.select` formatting).
2. **Strip structured world-state blocks from Scribe & BookPass:**
   - **`ScribeAnalyzer.mjs`:**
     - Remove `=== ITEMS`, `=== RELATIONS`, `=== PACTS` block syntax and the `SPLIT` example from `PromptLines` (`159-179`).
     - Remove `worldStateText` parameter from BOTH `ScribeAnalyzer.opening()` (`543`) and `ScribeAnalyzer.input()` (`639`) and remove `WorldStateTextTypeError` (`44`).
     - Add `ScribeAnalyzer.storyPrompt({ forbidCategories = [] } = {})` (keeping `ScribeAnalyzer.StoryPrompt` as the legacy `forbidCategories: []` getter/constant):
       - When `forbidCategories` includes `'belonging'` and `'relation'`, omit:
         - `belonging (something they own and keep)` (`189`)
         - `relation to <Label> (...)` (`183`)
         - `Halvard | relation to Kira | she slapped him` (`215`)
         - `(check: the other side has changed)` from line `134` and Rule 9 (`236`)
         - `a belonging` and `or a changed relation` from Rule 2 (`220`)
         - Replace Rule 7's structured-block sentence (`225`) with: *"Physical belongings, standing relationships, and oaths/pacts are tracked by a separate World-State updater; do not file them in `=== FACTS`."*
       - When `forbidCategories` is empty (un-migrated legacy campaigns), retain legacy `belonging` and `relation to <Label>` rules and omit any mention of `=== ITEMS` / `=== RELATIONS` / `=== PACTS` from Rule 7 (`225`).
   - **`ScribeService.mjs`:**
     - Switch `ScribeService.mjs:1409` from `ScribeAnalyzer.StoryPrompt` to `ScribeAnalyzer.storyPrompt({ forbidCategories })`.
     - Remove `=== ITEMS, === RELATIONS, === PACTS` from `Settings.RepairLines` (`37`).
     - Remove `ScribeWorldStateBridge.buildScopedWorldStateText`, `partitionOperations`, `toStoreDelta`, and `store.worldState.applyStructuredDeltas` from `updateMemory()`.
   - **`BookPassService.mjs`:**
     - Remove `=== ITEMS`, `=== RELATIONS`, `=== PACTS` blocks (`136-153`), `ACTIVE ITEMS / ACTIVE RELATIONSHIPS / ACTIVE PACTS` prompt references (`117, 157, 159`), `ScribeAnswer.StructuredTypes` from `Settings.AllowedTypes` (`62`), structured block names from `Settings.RepairLines` (`78`), `snapshotTurnId` from `AllowedRunForSceneOptionKeys` (`70`), and all `ScribeWorldStateBridge` / `applyStructuredDeltas` calls from `runForScene()`.
     - Add `BookPassService.prompt({ forbidCategories = [] } = {})` (keeping `BookPassService.Prompt` as default): when `forbidCategories` includes `'belonging'` and `'relation'`, Rule 4 instructs BookPass not to file `belonging` or `relation` in `=== FACTS` because the separate World-State auditor tracks them; when empty, omits the prohibition so un-migrated campaigns keep working.
   - **`ScribeAnswer.mjs` & `ScribeOperationFilter.mjs`:**
     - Remove dead `=== ITEMS`, `=== RELATIONS`, `=== PACTS` block parsers (`StructuredTypes`, `ItemAdd`..`PactConceal`) from `ScribeAnswer.mjs` and `ScribeOperationFilter.mjs`.
     - Keep `forbidCategories` enforcement in `ScribeAnswer.parseStory()` and `ScribeOperationFilter`.
   - **`ScribeRepairFeedback.mjs`:**
     - Update `ReasonHints[Shape]` (`31`) to list ONLY the active Scribe/BookPass blocks (`=== SUBJECTS`, `=== NAMES`, `=== FACTS`, `=== CHANGES`, `=== TOLD`, `=== NIGHTS`, `=== THREADS`) — zero mention of `=== ITEMS`/`=== RELATIONS`/`=== PACTS`.
     - Update `MigratedCategoryHint` (`40`) to tell Scribe/BookPass to omit `belonging` and `relation` lines on migrated campaigns because the separate World-State updater handles them (instead of telling it to emit removed `=== ITEMS`/`=== RELATIONS`/`=== PACTS` blocks).

### 4.4 Shared Deduplicated Roster (`WorldStateRoster.mjs`)

1. Start with all Cast `characters` (non-archived first, plus archived if referenced by a fact/turn). Resolve each character's `scribeSubjectId` via `ScribeKnowledge.survivor(state, character.scribeSubjectId)` and mark those subject IDs as covered. Union `character.aliases` + linked Subject `aka` (case-insensitive deduped, excluding exact canonical name). Emit: `Cast: <Name> (aliases: ...)` (omit `(aliases: ...)` if empty).
2. Next, all `encounterNpcs` (active/remote, plus departed if referenced). Match against remaining uncovered Scribe Subjects by normalized name or handle; mark matched subject IDs as covered. Emit: `NPC: <Name> (@<handle>)` (+ aliases if any).
3. Finally, emit only remaining uncovered active Scribe Subjects (`mergedInto === null`), optionally filtered by `filterSubjectIds` when scoping a prompt: `Subject: <Label> | <kind>` (+ aliases if any).

### 4.5 Dedicated `WorldStateExtractorService` (`src/scribe/WorldStateExtractorService.mjs`)

#### Constructor, Settings & Model Resolution
- Constructor: `{ store, client = null, scribeService, modelProvider = null, modelCatalog = null, serverLog = null }` (strict plain-object key check -> `TypeError` on unknown keys).
- Expose `usesCustomModelProvider()` (`return this.#modelProvider !== null;`), matching `BookPassService`.
- Settings:
  - `MaxBatchTurns: 10`
  - `MaxOutputTokens: 4000`
  - `MaxReasoningHeadroom: 6000`
  - `MaxRepairDiagnostics: 8`
  - `SpendStage: SpendStage.Scribe` (satisfies `spend_log` CHECK constraint `schema.sql:178`)
  - `HolderKinds`: `Object.freeze(['character', 'npc', 'place', 'storage'])`
- Model resolution:
  - `extractPendingTurns`: resolves via `modelProvider({ stage: SpendStage.Scribe, campaignId })` when `modelProvider !== null`, else campaign's `scribe` slot (`CampaignModelSettings.resolveForCampaign`). If model is blank/unconfigured -> returns `{ ran: false, skippedReason: 'model_not_configured', appliedCount: 0, rejectedCount: 0, warnings: [], lastTurnSeq: campaign.worldStateLastTurnSeq }`. If `client === null` -> throws `Error('OpenRouterClient is required for WorldStateExtractorService.')`.
  - `auditScene`: resolves via `modelProvider({ stage: SpendStage.Scribe, campaignId })` when `modelProvider !== null`, else campaign's `bookPass` slot. If model is blank/unconfigured -> returns `{ ran: false, sceneNumber, skippedReason: 'model_not_configured', appliedCount: 0, rejectedCount: 0, warnings: [] }`.
  - Both use `RefusalRouter.run` with `logicFallback` model/sampling, `expectXmlTags: false`, `stage: SpendStage.Scribe`.

#### Readable JSON Wire Contract (Exact Per-Op Field Rules)

Top-level object: `{ "items": [...], "relationships": [...], "pacts": [...] }`. All three keys are optional if at least one is present (defaulting omitted arrays to `[]`); unknown top-level keys are rejected. Empty no-op response is `{ "items": [], "relationships": [], "pacts": [] }`.

- **`items[]` ops (`turnSeq` required positive int inside batch for `extractPendingTurns`, omitted/ignored in `auditScene`):**
  - `add`: required `name`, `holderKind` (`character|npc|place|storage`), `holder`; required `container` when `holderKind === 'storage'` (forbidden/ignored otherwise); optional `quantityText` (string, default `''`), `description` (string, default `''`), `hidden` (boolean, default `false`).
  - `move`: required `code` (`I#`), `holderKind`, `holder`; required `container` when `holderKind === 'storage'`; optional `description` (string).
  - `split`: required `code` (`I#`), `remaining` (string or non-negative number coerced to trimmed string, e.g. `"0"` or `"50 silver"`), `branches` (non-empty array of `{ holderKind, holder, container? (required for storage), quantityText (required non-empty string), description? }`).
  - `update`: required `code` (`I#`), plus at least one non-empty string among `name`, `quantityText`, `description`.
  - `remove`: required `code` (`I#`), `status` (`consumed|destroyed|lost`); optional `reason` (string, default `''`).
  - `reveal`: required `code` (`I#`), `target` (`"public"` or entity name).
  - `conceal`: required `code` (`I#`); optional `reason` (string, default `''`).
- **`relationships[]` ops:**
  - `set`: required `from`, `to`, `stance`; optional `hidden` (boolean, default `false`).
  - `reveal`: required (`code` (`R#`) OR both `from` and `to`), plus `target` (`"public"` or entity name).
  - `conceal`: required (`code` (`R#`) OR both `from` and `to`); optional `reason` (string, default `''`).
- **`pacts[]` ops:**
  - `add`: required `from`, `to`, `summary`; optional `hidden` (boolean, default `false`).
  - `update`: required `code` (`P#`), `summary`.
  - `end`: required `code` (`P#`), `status` (`fulfilled|broken|ended`); optional `reason` (string, default `''`).
  - `reveal`: required `code` (`P#`), `target` (`"public"` or entity name).
  - `conceal`: required `code` (`P#`); optional `reason` (string, default `''`).

#### Holder Resolution Rules (No Silent Prefix Drift)
- `holderKind === 'character'` or `holderKind === 'npc'`: reject if `holder` starts with `place:` or `storage:`; resolve via `WorldStateEntityResolver.resolveEntity(holder, context)` (maps to `ItemHolderKind.Character` / `ItemHolderKind.Npc` / subject fallback).
- `holderKind === 'place'`: strip accidental leading `place:` if repeated, require non-empty place name, resolve via `WorldStateEntityResolver.resolveHolder('place:' + placeName, context)`.
- `holderKind === 'storage'`: require non-empty `holder` and non-empty `container`, resolve via `WorldStateEntityResolver.resolveHolder('storage:' + holder + ':' + container, context)`.

#### Strict Validation, Partial-Failure 1-Shot Repair & Loud Warning Surfacing
1. Strip optional Markdown JSON fence, parse JSON object.
2. Validate **every** entry in `items`, `relationships`, `pacts`:
   - Schema/type/allowed-key/enum validation and `turnSeq` batch-membership validation (in `extractPendingTurns`).
   - **Live DB state validation:**
     - `I#` ops: `store.worldState.getItem(campaignId, code)` must exist; mutating ops (`move`/`split`/`update`/`remove`) reject if `item.pinned === true` OR `item.status !== ItemStatus.Active` (catches attempts to re-split or update already-consumed piles!).
     - `R#` `set`: resolve `(from, to)` and check `store.worldState.getRelationshipByPair(...)`; reject if existing row has `pinned === true`.
     - `R#` `reveal`/`conceal`: verify target relationship exists via `getRelationship` or `getRelationshipByPair`.
     - `P#` ops: `store.worldState.getPact(campaignId, code)` must exist; mutating ops (`update`/`end`) reject if `pact.pinned === true` OR `pact.status !== PactStatus.Active`.
3. **Truncation & multi-turn batch halving:**
   - In `extractPendingTurns`: if `completion.truncated === true` and `batchTurns.length > 1`, halve `batchCeiling = Math.max(1, Math.floor(batchTurns.length / 2))` and retry the smaller batch (matching `ScribeService.mjs:1500`); if `batchTurns.length === 1` (or in `auditScene`), throw explicit `RangeError`: `"World-state <extract|audit> was truncated at 4000 tokens on <model>."`.
4. **Partial-failure 1-shot targeted repair (zero silent drops):**
   - If `parsedJson === null` **OR** `rejectedOps.length > 0` (even when `validOps.length > 0`!):
     - Run 1 `FormatRepair.run()` call (`ReplyLogAction.WorldStateExtractRepair` / `WorldStateAuditRepair`, `stage: SpendStage.Scribe`, `maxTokens: 4000`, `maxReasoningHeadroom: 6000`) with up to `8` exact diagnostic bullets (e.g., `- items[1]: Unknown item code "I99"; active scoped item codes are I1, I4.` or `- items[0]: Item I4 is already consumed and cannot be split.`).
     - **Explicit `skippedBudget` & post-repair truncation checks:**
       - If `repairResult.skippedBudget === true`: if initial response had valid JSON + valid ops, proceed with initial `validOps` and append a warning explaining repair was skipped due to context budget; if initial response was unparseable JSON, throw `Error('World-state repair prompt exceeds model context budget.')`.
       - Else if `repairResult.completion === null || repairResult.completion.truncated === true`: throw `RangeError('World-state repair output was truncated at 4000 tokens on <model>.')`.
       - Else re-parse & re-validate the repaired JSON; if unparseable, throw `Error('World-state returned invalid JSON after repair retry.')`.
   - After repair:
     - Apply all `validOps` inside a single SQLite transaction (grouped by ascending `turnSeq` in `extractPendingTurns` with per-turn `snapshotTurnId: turn.id` + `setCampaignWorldStateLastTurnSeq(campaignId, batchLastSeq)`).
     - For every still-rejected op (and any `skippedPinnedCount` / `skippedMissingCount`), append a concise human-readable warning to `warnings[]` and log `this.#serverLog?.warn('world_state.rejected_ops', { campaignId, mode, rejectedCount, warnings })`.
5. **Flashback-only pending turns:**
   - If pending turns with `seq > worldStateLastTurnSeq` exist up to `upToSeq` and ALL of them have `turn.flashbackId !== null`, advance `world_state_last_turn_seq` to the last flashback turn's `seq` without calling the LLM and return `{ ran: false, skippedReason: 'no_present_turns', appliedCount: 0, rejectedCount: 0, warnings: [], lastTurnSeq: maxFlashbackSeq }`.

#### DI Wiring & Orchestration Rules (`server.mjs`, `TurnEngine.mjs`, `Router.mjs`)

1. **`src/server.mjs` (`WorldsServer.create`):** Instantiate `worldStateExtractorService = new WorldStateExtractorService({ store, client, scribeService, modelCatalog, serverLog })` and pass it into both `new TurnEngine({ ..., worldStateExtractorService })` and `new Router({ ..., worldStateExtractorService })`.
2. **`src/engine/TurnEngine.mjs`:**
   - Add optional `worldStateExtractorService = null` constructor option (validated with plain-object check: `extractPendingTurns` and `auditScene` functions).
   - Exact `#runPostTurnBookkeeping` (`TurnEngine.mjs:4668-4978`) rules:
     - `willRunWorldStateExtract = worldStateExtractorService !== null && willRunScribe && campaign.worldStateMigratedAt !== null` (shares `willRunScribe`'s `profile.runsScribe` / `scribeInterval` / `skipSceneBreakPasses` cadence AND receives the exact same `upToSeq` on `sceneChanged` so it never extracts the new scene's turn before `auditScene(completedSceneNumber)` runs).
     - `willRunWorldStateAudit = worldStateExtractorService !== null && willRunBookPass && campaign.worldStateMigratedAt !== null`.
     - Include `willRunWorldStateExtract || willRunWorldStateAudit` in the outer bookkeeping guard (`TurnEngine.mjs:4774`).
     - Run `extractPendingTurns` right after `ScribeService.updateMemory` (even if Scribe threw a non-abort error, as long as `!jobController.signal.aborted`), tracking `extractError = null`. Push any returned `warnings[]` or caught non-abort error into `turnWarnings` and `serverLog.warn` (which `TurnEngine` already persists to `bookkeepingStatus.lastError` and `#logTurnSummary` — never writing to the already-closed turn SSE stream).
     - Run `auditScene({ campaignId: campaign.id, sceneNumber: completedSceneNumber, force: false, snapshotTurnId: committedAssistantTurnId, logContext: scribeLogContext, signal: jobController.signal })` right after `BookPassService.runForScene` whenever `willRunWorldStateAudit && !jobController.signal.aborted && extractError === null` (gated on `extractError === null`, independent of whether `BookPassService` threw), pushing `warnings[]` or caught non-abort error into `turnWarnings` and `serverLog.warn`.
3. **`src/http/Router.mjs`:**
   - Add optional `worldStateExtractorService = null` constructor option; when omitted (`null`) and `store.worldState` is available alongside `scribeService`, auto-instantiate `new WorldStateExtractorService({ store, client, scribeService, modelCatalog, serverLog })` (matching `worldStateMigrationService` at `Router.mjs:1240-1258`) so existing `new Router(...)` unit tests keep working without breaking.
   - `POST /api/campaigns/:id/memory/update` (`Router.mjs:3750-3775`): after `scribeService.updateMemory()`, if `worldStateExtractorService !== null && campaign.worldStateMigratedAt !== null`, call `worldStateExtractorService.extractPendingTurns({ campaignId, signal })`; include `worldStateApplied` and `warnings` in the HTTP 200 JSON response.
   - `POST /api/campaigns/:id/memory/book-pass` (`Router.mjs:3777-3935`):
     - Compute `needsWorldStateCatchUp = campaign.worldStateMigratedAt !== null && campaign.worldStateLastTurnSeq < sceneMaxSeq`.
     - Include `slotNames.Scribe` in `requiredSlots` (`3908-3911`) when `hasUnreadUpToScene() || needsWorldStateCatchUp`.
     - Inside the lock: run Scribe catch-up if `hasUnreadUpToScene()`, then `worldStateExtractorService.extractPendingTurns({ campaignId, upToSeq: sceneMaxSeq, signal })` if `needsWorldStateCatchUp`, then `bookPassService.runForScene(...)`, then `worldStateExtractorService.auditScene({ campaignId, sceneNumber: targetSceneNumber, force: true, signal })` if `worldStateExtractorService !== null && campaign.worldStateMigratedAt !== null`.
     - Return combined JSON summary with `worldStateAuditApplied` and `warnings[]`.
   - `public/app.mjs` & `public/components/InspectorDrawer.mjs`: surface `warnings[]` and `worldStateApplied` / `worldStateAuditApplied` from manual `Update Memory` and `Run Book Pass` actions so `InspectorDrawer` never says `"Scene #N already clean"` when world-state audit updated rows or reported warnings.

### 4.6 Rebuilt Batched Code-First `WorldStateMigrationService`

#### Core Invariants
1. **Code owns all deterministic metadata:**
   - Before calling the LLM, code builds `factMetaById` for every active/disputed legacy `belonging` and `relation` fact:
     - `factId`, `category`, `text`
     - `subjectEntity`: resolved via `WorldStateRoster.resolveSubjectIdToEntityRef(fact.subject, resolverContext)` (Cast `scribeSubjectId` first, then NPC, then Subject!)
     - `targetEntity` (for relations): resolved via `resolveSubjectIdToEntityRef(fact.target, ...)` when `fact.target !== null`, else `WorldStateEntityResolver.resolveEntity(fact.targetText, ...)` when `fact.targetText` is non-empty, else `null` (unresolvable legacy relation facts with missing target are deterministically routed straight to `keptInScribe` with a warning instead of crashing preview!)
     - `visibility`: `'hidden'` if `ScribeKnowledge.audience(state, fact) !== ScribeKnowledge.Everyone`, else `'public'`
     - `knowers`: each Scribe subject ID in `audience` resolved via `WorldStateRoster.resolveSubjectIdToEntityRef(...)`
     - `pinned`: `fact.pinned === true`
   - The LLM **never** emits `visibility`, `knowers`, or `pinned`.
2. **Zero-legacy-facts early return:**
   - Returns frozen `{ items: [], relationships: [], pacts: [], retiredFactIds: [], retiredFactDetails: [], flaggedDuplicates: [], keptInScribe: [], warnings: [] }`.
3. **Bounded Batching (`BelongingBatchSize: 15`, `RelationPairBatchSize: 8`, `MaxOutputTokens: 4000`, `MaxReasoningHeadroom: 6000`):**
   - Deduplicated roster via `WorldStateRoster.buildLines(resolverContext)` (Cast + Encounter NPCs + referenced Subjects & places).
   - **Phase 1 — Belongings:**
     - Split into `Math.ceil(belongings.length / 15)` batches.
     - Each batch sends: deduplicated `ENTITY ROSTER`, compact `ALL LEGACY BELONGINGS (read-only cross-reference index for duplicate/split detection)`, and `TARGET BATCH (classify ONLY these N fact IDs)`.
     - LLM returns compact JSON:
       ```json
       {
         "decisions": [
           { "factId": "F618", "action": "migrate", "name": "replicated silver", "quantityText": "150 silver", "holderKind": "storage", "holder": "Frost Stormcrown", "container": "void", "description": "Held in Frost's void to salt salvage chests." },
           { "factId": "F575", "action": "superseded", "supersededBy": ["F618", "F621", "F626"], "reason": "Split into three holdings in F618, F621, F626." },
           { "factId": "F143", "action": "keep_in_scribe", "reason": "Armor nickname/quirk, not an inventory row." }
         ],
         "warnings": []
       }
       ```
     - Accepts `holderKind` values `'character' | 'npc' | 'place' | 'storage'` (same holder resolution rules as `WorldStateExtractorService`).
     - **Duplicate / out-of-batch / missing `factId` handling:**
       - Out-of-batch `factId`s, duplicate `factId`s, or malformed decisions trigger 1 targeted batch `FormatRepair` call.
       - Post-repair: ignore out-of-batch `factId`s with a warning; if duplicate `factId` persists, keep first valid decision and warn; for every target `factId` still missing, auto-route to `keptInScribe` (`reason: 'Not classified by model; kept in Scribe for review.'`) with an explicit warning (100% coverage, zero silent drops!).
     - Metadata hydration: `migrate` attaches `visibility`, `knowers`, `pinned` from `factMetaById.get(factId)` and adds `factId` to `retiredFactIds`; `superseded` adds to `flaggedDuplicates` and `retiredFactIds`; `keep_in_scribe` adds to `keptInScribe` and NOT to `retiredFactIds`.
   - **Phase 2 — Relationships & Pacts:**
     - Deterministically group resolvable legacy `relation` facts by canonical `(fromEntity -> toEntity)` pair key (`PAIR1`, `PAIR2`, ... — avoids visual collision with Pact codes `P1`/`P2`).
     - Split pairs into `Math.ceil(pairs.length / 8)` batches.
     - LLM returns compact JSON:
       ```json
       {
         "pairs": [
           {
             "pairKey": "PAIR1",
             "stance": "One concise sentence summarizing current standing attitude (or null if no standing relation).",
             "stanceSourceFactIds": ["F306", "F333", "F418"],
             "pacts": [
               { "summary": "Sworn mutual oath ('Fidem do') to break Halloway's noose in return for lessons.", "sourceFactIds": ["F420", "F421"] }
             ],
             "keepInScribe": [
               { "factId": "F479", "reason": "Private hidden inner feeling kept secret in Scribe so it does not leak into the public stance." }
             ]
           }
         ],
         "warnings": []
       }
       ```
     - Prompt explicitly guides mixed public/hidden pairs (like `Lysandra -> Frost` with 6 public facts + hidden `F479`) to place private inner feelings in `keepInScribe` so secrets do not leak into a public standing stance.
     - **Deterministic metadata hydration (with empty-array guard!):**
       - `from`/`to` entity refs come directly from the deterministic pair group.
       - For each emitted `stance` or `pact`, resolve valid `sourceFacts` belonging to that pair; if `sourceFacts.length === 0`, fall back to all non-kept facts of that pair for metadata derivation. Compute:
         - `allHidden = sourceFacts.length > 0 && sourceFacts.every((meta) => meta.visibility === WorldStateVisibility.Hidden)` (explicit `length > 0` guard prevents `[].every(...) === true` bug!).
         - `visibility = allHidden ? 'hidden' : 'public'`; `knowers = allHidden ? unionKnowers(sourceFacts) : []`; `pinned = sourceFacts.some((meta) => meta.pinned)`.
     - **100% coverage guarantee:** Any `pairKey` out-of-batch or duplicate triggers 1 batch repair; post-repair, every fact in the pair referenced by `stance`/`pacts` (and not in `keepInScribe`) enters `retiredFactIds`, while any omitted or malformed fact enters `keptInScribe` with a warning (never silently dropped or retired).
4. **Per-batch repair, `skippedBudget`, & exact error messages:**
   - All batch calls use `stage: SpendStage.Scribe`, `ReplyLogAction.WorldStateMigration`, and `ReplyLogAction.WorldStateMigrationRepair`.
   - On truncation: throw `RangeError("Migration preview truncated on <phase> batch <n>/<total> (limit 4000 tokens on <model>).")`.
   - On invalid JSON / malformed batch: run 1 targeted `FormatRepair` for that batch only; check `repairResult.skippedBudget` (`Error("Migration preview repair exceeded context budget on <phase> batch <n>/<total>.")`) and `repairResult.completion.truncated` (`RangeError("Migration preview repair truncated on <phase> batch <n>/<total> (limit 4000 tokens on <model>).")`); if still invalid JSON, throw `Error("Migration preview returned invalid JSON on <phase> batch <n>/<total> after repair retry.")`.
5. **Progress callback contract (`onProgress`):**
   - `preview(campaignId, { signal = null, onProgress = null } = {})` (update `AllowedPreviewOptionKeys` to `['signal', 'onProgress']`, validate `onProgress === null || typeof onProgress === 'function'`).
   - Emits before each batch starts AND after each batch completes:
     ```js
     {
       phase: 'belongings' | 'relations',
       batchIndex: 1,       // 1-based current batch in phase
       totalBatches: 2,     // total batches in phase
       processedFacts: 0,   // facts completed across all phases so far
       totalFacts: 58,      // total legacy facts across both phases
       label: 'Analyzing belongings (batch 1 of 2)...',
     }
     ```
6. **Single-Replay `apply()`:**
   - Inside one atomic `store.runTransaction()`:
     - Insert items, upsert relationships, insert pacts.
     - If `uniqueRetiredFactIds.length > 0`:
       - Build `retireOps` by running `ScribeLogCore.Rulers.RetireMigratedFact` against `loaded.state` for each unique `factId` (throwing `RangeError` on any rejected ruling).
       - Call `ScribeLogCore.fileBatch(workingLog, retireOps)` once.
       - Run **one** `ScribeReplay.run(...)` to verify replay integrity, then `saveScribeBook()`.
     - Call `store.worldState.clearTurnSnapshots(cleanCampaignId)`, `store.setCampaignWorldStateMigratedAt(cleanCampaignId, nowIso)`, and `store.setCampaignWorldStateLastTurnSeq(cleanCampaignId, store.getMaxTurnSeq(cleanCampaignId))`.

### 4.7 HTTP SSE Preview Endpoint & Migration Modal UX

1. **`Router.mjs` (`POST /api/campaigns/:id/world-state/migrate/preview` — already in `isLlmRoute`):**
   - Exact lock/header/SSE order:
     1. Read empty body, validate keys, `#requireEnsembleCampaign`, check service available, `#requireIdleCampaign(campaignId)` (returns HTTP `409` JSON before opening SSE if busy).
     2. Detect `wantsSse = typeof request.headers.accept === 'string' && request.headers.accept.toLowerCase().includes('text/event-stream')`.
     3. Acquire `this.#withCampaignLock(campaignId, { exclusive: true }, async () => { ... })` (exclusive lock prevents duplicate concurrent migration previews on the same campaign).
     4. If `wantsSse`: call `this.#runSseStream(request, response, async (signal, emit) => { ... }, { sendTurnDone: false, campaignId })`:
        - Inside the SSE executor (so `signal` cancels immediately on client disconnect/Cancel!): `#requireIdleCampaign(campaignId)`, `await this.#awaitCampaignBookkeeping(campaignId, { signal })`, then `const preview = await this.#worldStateMigrationService.preview(campaignId, { signal, onProgress: async (progress) => { await emit({ event: 'progress', data: progress }); } })`, then `await emit({ event: 'done', data: { preview } })`.
        - Errors automatically flow through `#runSseStream`'s redacted `event: error` (`{ statusCode, message }`) and `ServerLog.error`.
     5. If `!wantsSse`: preserve existing HTTP `200` JSON `{ preview }` path for non-streaming clients/tests.
2. **`public/api.mjs`:**
   - Add `previewWorldStateMigrationStream(campaignId, { onProgress = null, signal = null } = {})`:
     - `POST`s to `/api/campaigns/:id/world-state/migrate/preview` with `#buildHeaders({ includeJsonContentType: true, extra: { Accept: 'text/event-stream' } })` (explicitly sending `Accept: text/event-stream` and `X-CSRF-Token`).
     - Consumes SSE via existing `WorldsApi.consumeSseStream(response, { onEvent, signal })`: invokes `onProgress(data)` on `event === 'progress'`, captures `donePayload = data` on `event === 'done'`, and throws if stream closes without `done` (unless aborted).
     - Returns `{ preview: donePayload.preview }` — matching `previewWorldStateMigration()`'s exact `{ preview }` return shape!
3. **`public/app.mjs` & `public/components/InspectorDrawer.mjs`:**
   - `app.mjs`: `onPreviewWorldStateMigration: async ({ onProgress = null, signal = null } = {}) => { ... return await this.#api.previewWorldStateMigrationStream(campaignId, { onProgress, signal }); }`.
   - `InspectorDrawer.mjs` modal state machine (`modalOpen: boolean`, `phase: 'idle' | 'running' | 'error' | 'review'`, `progress: object | null`, `previewError: string`, `preview: object | null`, `abortController: AbortController | null`):
     - Render guard changes from `modalOpen && preview !== null` to `modalOpen` so all three active states (`running`, `error`, `review`) render cleanly inside the modal.
     - `#closeMigrationModal()` (invoked by `setCampaign`, `Cancel`, `Close`, backdrop click) aborts any in-flight `abortController` and clears it.
     - Clicking **Preview migration** opens the modal immediately in `running` state with `switchSeq = this.#castRequestSeq`, a live status label (`progress.label`), a native `<progress class="migration-progress-bar" max="..." value="...">` element (zero inline `style`, styled via CSS tokens in `public/styles.css` with `prefers-reduced-motion` support), and a **Cancel** button left-aligned.
     - Every `onProgress` / `done` / `error` handler checks `switchSeq === this.#castRequestSeq`; `AbortError` on cancel/close/switch is suppressed cleanly without flashing an error banner.
     - On non-abort error, transitions modal to `error` state showing the exact error message in `AlertBanner` (`danger`), with **Close** (left) and **Retry** (right).
     - On `done`, transitions modal to `review` state displaying:
       1. **Warnings** (`AlertBanner` warning)
       2. **Flagged duplicates / superseded** (`factId`, `supersededBy`, `reason`)
       3. **Kept in Scribe (untouched)** — read-only review list of `keptInScribe` (`factId`, `subjectLabel`, fact snippet, `reason`)
       4. **Proposed Items / Relationships / Pacts** checklists — Items show a `place` or `storage` badge when `holderKind === 'place'` or `'storage'` (matching `ItemsSubTab.mjs:333-340`).
       5. **Legacy facts to retire** checklist — each row displays `F575 — Frost Stormcrown: three hundred replicated silver...` using `retiredFactDetails` (falling back to bare `factId` if absent).
       6. Footer: **Cancel** (left) and **Apply migration** (right, disabled/busy while applying; backdrop/Close disabled while applying).

---

## 5. Verification Strategy (Real-Scale & Real-Shape Coverage)

1. **Isolated unit/integration tests (`node --test` with temp/in-memory SQLite):**
   - **Budget decoupling tests:** With `storeSettings.replyReserve = 1200`, prove `ScribeService` (`6500`), `BookPassService` (`6500`), `WorldStateExtractorService` (`4000`), and `WorldStateMigrationService` (`4000`) all send their own stage `maxTokens` + `maxReasoningHeadroom`.
   - **Schema v25 & watermark tests:** Upgrade from v24 DB with `scribe_books.last_turn_seq = 265` -> `world_state_last_turn_seq === 265`; verify `deleteLastAssistantTurn`, `deleteLastTurnPair`, `replaceStandaloneAssistantTurn` (including snapshot restore!), and `replaceAssistantBeatSegment` rewind `world_state_last_turn_seq`; verify `apply()`/`dismiss()` advance it to `getMaxTurnSeq(campaignId)`.
   - **Lean Scribe/BookPass tests:** Verify `=== ITEMS`/`=== RELATIONS`/`=== PACTS` are absent from Scribe, BookPass, and `ScribeRepairFeedback`; migrated Scribe/BookPass prompts omit `belonging`/`relation`; legacy prompts retain them.
   - **Dedicated `WorldStateExtractorService` tests:** Full CRUD + `split` + `character`/`npc`/`place`/`storage` holder resolution, pinned `RelationSet` & inactive-row validation, flashback-only watermark advance, per-turn rollback snapshots (`turns.world_state_before_json`), **partial-failure 1-shot repair** (1 valid op + 1 invalid/unknown `I99` triggers targeted repair!), `skippedBudget` & post-repair truncation handling, post-repair warning & `serverLog.warn` (zero silent drops), multi-turn truncation batch halving, and `auditScene` parity.
   - **Real-scale Migration tests (60+ facts shaped like *Finally Unsealed* `#265`):**
     - 30+ belongings + 28+ relations -> multi-batch execution (2+ belonging batches + 2+ relation batches), deduplicated roster (zero Cast/NPC duplication under `Subject:`), `S5` -> Cast `character.id` resolution, cross-owner duplicate detection (`F287 -> F472`, `F575 -> F618/F621/F626`), explicit `holderKind: "storage"` (`F618`, `F617`) and `"place"` (`F323`), `keep_in_scribe` (`F143`, `F614`, mixed-visibility hidden `F479`, unresolvable relation target), empty-array `.every()` guard, 100% coverage fallback on omitted `factId`, per-batch repair without restarting prior batches, exact truncation error wording (never `"invalid JSON"`), and single-replay `apply()` (verifying `ScribeReplay.run` runs once, not `N` times).
   - **HTTP SSE & UI tests:** `POST /world-state/migrate/preview` with `Accept: text/event-stream` (`progress` + `done` + `error` + client abort + `409` busy before SSE open) and JSON fallback, `POST /memory/update` & `POST /memory/book-pass` calling `WorldStateExtractorService` (including `requiredSlots` `scribe` check and `warnings[]`), and `InspectorDrawer` modal `running`/`error`/`review` transitions, `<progress>` rendering, `Cancel` abort, `Kept in Scribe`, retired snippets, and campaign-switch race guards.
2. **Post-implementation live smoke check:** Operator runs **Migrate to Tables** live on *Finally Unsealed* (`#265`) and plays turns to confirm `F575` / `F287` retire cleanly, `F143` / `F614` / `F479` stay safely in Scribe, `F618` / `F617` resolve to `storage:Frost Stormcrown:void`, and `WorldStateExtractorService` updates live turns cleanly.
