# Flashback Mode (Suspend-and-Resume Interludes) — Implementation Plan

**Date:** 2026-12-16
**Spec:** [2026-12-16-flashback-mode-design.md](file:///var/www/demo_stuff/universe/worlds/docs/superpowers/specs/2026-12-16-flashback-mode-design.md)
**Scope:** `/var/www/demo_stuff/universe/worlds/` (Schema v23 — builds on Schema v21 `2026-12-16-relational-character-knowledge` and Schema v22 `2026-12-16-scene-image-generation`, 3 Tasks)
**Status:** Complete (Tasks 1–3: Task 1 `f24f50a`, Task 2 `ace9c39`, Task 3 commit-ready)

---

## Task 1: Schema v23, Store Flashback Lifecycle, Scribe Batch/Union & `FlashbackSummarizer`

### Exact Files & Changes

1. **[src/store/enums/FlashbackMode.mjs](file:///var/www/demo_stuff/universe/worlds/src/store/enums/FlashbackMode.mjs)** *(new)*
   - Frozen enum with `Told: 'told'`, `Private: 'private'`, `AllValues: Object.freeze(['told', 'private'])`, `isValid(value)`, and `label(value)`:
     - `'told'` -> `'Told to present company'`
     - `'private'` -> `'Private memory / dream'`
     - Unknown -> throws `RangeError`.

2. **[src/store/schema.sql](file:///var/www/demo_stuff/universe/worlds/src/store/schema.sql)**
   - In `turns` table definition, add nullable columns after `ooc_nudge`:
     ```sql
     flashback_id TEXT,
     flashback_mode TEXT CHECK (flashback_mode IS NULL OR flashback_mode IN ('told', 'private')),
     ```
   - Add index:
     ```sql
     CREATE INDEX IF NOT EXISTS idx_turns_campaign_flashback
       ON turns (campaign_id, flashback_id, seq);
     ```

3. **[src/store/SchemaUpgrades.mjs](file:///var/www/demo_stuff/universe/worlds/src/store/SchemaUpgrades.mjs)**
   - Bump `SchemaUpgrades.Latest` from `22` to `23`.
   - Add Step `version: 23` using `SchemaUpgrades.hasColumn(db, 'turns', 'flashback_id')` and `SchemaUpgrades.hasColumn(db, 'turns', 'flashback_mode')` guards:
     - `ALTER TABLE turns ADD COLUMN flashback_id TEXT`
     - `ALTER TABLE turns ADD COLUMN flashback_mode TEXT CHECK (flashback_mode IS NULL OR flashback_mode IN ('told', 'private'))`
     - `CREATE INDEX IF NOT EXISTS idx_turns_campaign_flashback ON turns (campaign_id, flashback_id, seq)`

4. **[src/store/SqliteStore.mjs](file:///var/www/demo_stuff/universe/worlds/src/store/SqliteStore.mjs)**
   - **Scene-state normalization (`#normalizeSceneState`):**
     - Add explicit `flashback` validation & preservation (`null` when absent/null; when non-null, validate plain object with strict allowlisted keys `['id', 'mode', 'povCharacterId', 'povName', 'eraLabel', 'startedAfterSeq', 'listenerIds', 'suspendedScene', 'suspendedEncounterNpcs']`):
       - `id`: non-empty string.
       - `mode`: `FlashbackMode.label(mode)`.
       - `povCharacterId`: `null` or non-empty string.
       - `povName`: non-empty trimmed string (max 120 chars).
       - `eraLabel`: string (trimmed, max 120 chars).
       - `startedAfterSeq`: non-negative integer.
       - `listenerIds`: deduplicated array of non-empty strings.
       - `suspendedScene`: recursively normalized via `#normalizeSceneState(rawSuspended, null)` with `allowNestedFlashback = false` (throws `RangeError` if `rawSuspended.flashback` is non-null).
       - `suspendedEncounterNpcs`: validated array via `#validateEncounterNpcRows(...)`.
   - **Turn persistence & hydration:**
     - Add `flashbackId = null` and `flashbackMode = null` to `commitTurnPair`, `commitAssistantTurn`, `commitStandaloneAssistantTurn`, `replaceLatestAssistantTurn`, `replaceLatestStandaloneAssistantTurn`, `importTurns`, and `#hydrateTurn` (enforcing invariant: both null or both valid).
     - Add `listFlashbackTurns(campaignId, flashbackId)` returning all turns (`SELECT * FROM turns WHERE campaign_id = ? AND flashback_id = ? ORDER BY seq ASC`) hydrated with beats.
     - Add `getMaxSceneNumber(campaignId)` returning `Math.max(campaign.sceneState.sceneNumber, COALESCE(MAX(turns.scene_number), 0))` for globally unique `sceneNumber` allocation.
   - **Standalone exit tail detection (`#isStandaloneAssistantTail`):**
     - Return `true` when `latestRow.mode === TurnMode.Narrator && typeof latestRow.director_plan_json === 'string'` and `parsedPlan?.flashbackExit` is a plain object (with non-empty string `flashbackId`).
   - **Flashback lifecycle store methods:**
     - `startFlashback({ campaignId, flashbackId, mode, povCharacterId, povName, eraLabel, location, castIds, listenerIds, initialNpcs })`:
       - Inside `#runTransaction`: verifies campaign exists, throws `ConflictError` if `existing.sceneState.flashback !== null`, validates every `castIds` / `listenerIds` / `povCharacterId` belongs to `campaignId` and is not archived, computes `flashbackSceneNumber = Math.max(existing.sceneState.sceneNumber, maxTurnSceneNumber) + 1`, snapshots `suspendedScene` (with `flashback: null`) and `suspendedEncounterNpcs = this.listAllEncounterNpcs(campaignId)`, constructs active flashback `sceneState` (preserving present `day`/`timeLabel`/`slotMinutes`/`dayOfWeek`, `sceneType: SceneType.Private`, `location`, `presentIds: castIds`, `remoteIds: []`, `offscreenNotes: {}`, `busyLevel: null`, `setting: null`, `facts: []`, `style: SceneStyle.None`, `pinnedStyle: null`, `flashback`), updates `campaigns.scene_state_json`, replaces `encounter_npcs` via `#replaceEncounterNpcsInTx` with validated `initialNpcs` (`presence: EncounterNpcPresence.Active`, `introducedScene: flashbackSceneNumber`, `introducedTurnSeq: maxSeq`), bumps `local_change_seq`, returns `{ campaign, encounterNpcs }`.
     - `restoreSuspendedFlashback(campaignId)` *(for 0-turn cancel or `Private` exit)*:
       - Inside `#runTransaction`: throws `ConflictError` if `existing.sceneState.flashback === null`, restores `campaigns.scene_state_json` to `suspendedScene` (`flashback: null`) and restores `encounter_npcs` to `suspendedEncounterNpcs`, bumps `local_change_seq`, returns `{ campaign, encounterNpcs }`.
     - `commitFlashbackExit({ campaignId, bridgeText, knowledgeText, spendIds, scribeBookUpdate })` *(for `Told` exit with >= 1 turn)*:
       - Inside one `#runTransaction`:
         1. Verifies `existing.sceneState.flashback !== null` and `flashback.mode === FlashbackMode.Told`.
         2. Restores `campaigns.scene_state_json = restoredPresentScene` (`suspendedScene` with `flashback: null`) and replaces `encounter_npcs` with `flashback.suspendedEncounterNpcs`.
         3. For Ensemble campaigns, for every non-archived character in `flashback.listenerIds` where `!character.isPlayer && character.id !== flashback.povCharacterId`, inserts one `card_entries` row via `#insertCardEntry` (`kind: EntryKind.Knowledge`, `aboutName: trimmedPovName` capped to `CardEntryRules.Settings.MaxAboutLength`, `aboutCharacterId: flashback.povCharacterId`, `text: CardEntryRules.checkText(knowledgeText)`, `author: EntryAuthor.Operator`, `state: EntryState.Current`), collecting `knowledgeEntryIds`.
         4. Inserts standalone resumed-scene assistant turn (`role: TurnRole.Assistant`, `mode: TurnMode.Narrator`, `sceneNumber: suspendedScene.sceneNumber`, `flashbackId: null`, `flashbackMode: null`, `witnessIds: [povCharacterId, ...listenerIds]` deduplicated non-null, `sceneStateBefore: existing.sceneState`, `sceneStateAfter: restoredPresentScene`, `encounterNpcsBefore: currentFlashbackNpcs`, `directorPlan: { flashbackExit: { flashbackId, mode: FlashbackMode.Told, povCharacterId, povName, eraLabel, listenerIds, knowledgeEntryIds } }`) with one `SpeakerType.Narrator` beat (`text: bridgeText`, same `witnessIds`), and links `spendIds` to the new turn ID.
         5. If `scribeBookUpdate !== null`, updates `scribe_books` inside the **same** transaction.
         6. Bumps `local_change_seq`, returns `{ campaign, encounterNpcs, exitTurn, knowledgeEntryIds }`.
   - **Delete / Rewind cleanup (`deleteLastTurnPair` & `deleteLastAssistantTurn`):**
     - When the deleted standalone assistant turn has `directorPlan.flashbackExit`:
       - Deletes every `card_entries` row in `directorPlan.flashbackExit.knowledgeEntryIds` scoped to `campaignId` inside the same transaction.
       - Returns `deletedFlashbackExitId: directorPlan.flashbackExit.flashbackId` on the delete result so `Router` / `TurnEngine` withdraws the matching `flashbackExitId` Scribe `Widen` batch.

5. **[src/scribe/ScribeReplay.mjs](file:///var/www/demo_stuff/universe/worlds/src/scribe/ScribeReplay.mjs)**
   - In `Widen` replay (`1875-1915`): when `Array.isArray(widenedValue)` and `Array.isArray(targetFact.widened)`, set `targetFact.widened = [...new Set([...targetFact.widened, ...widenedValue])]` (union instead of overwrite) across direct, refined, and mark-matched facts. When `widenedValue === ScribeLogCore.Settings.Everyone`, keep `Everyone`.

6. **[src/scribe/ScribeLogCore.mjs](file:///var/www/demo_stuff/universe/worlds/src/scribe/ScribeLogCore.mjs)**
   - Add `fileBatch(log, operations, meta = {})` creating one `Kind.Operator` / `Origin.Operator` entry with `operations: [...operations]` and optional validated `flashbackExitId: string` property.
   - Add `withdrawFlashbackExit(log, flashbackExitId)` marking any non-withdrawn `Kind.Operator` entry where `entry.flashbackExitId === flashbackExitId` as `withdrawn = true` (returns count withdrawn).

7. **[src/scribe/ScribeService.mjs](file:///var/www/demo_stuff/universe/worlds/src/scribe/ScribeService.mjs)**
   - In `synthesizeSceneOperations`: detect `turn.flashbackId !== null`; force `reach: ScribeAnswer.Reach.Private`, prefix scene summary with `[Flashback — ${eraLabel || 'Past'}]`, and set `present` strictly to the flashback witnesses' `scribeSubjectId`s.
   - Add `prepareFlashbackExitWidening({ campaignId, flashbackId, firstSeq, lastSeq, povSubjectId, listenerSubjectIds })`:
     - Loads current log + replayed `state`.
     - Filters `state.facts` to non-removed facts with `firstSeq <= fact.position <= lastSeq` where `ScribeKnowledge.heard(ScribeKnowledge.audience(state, fact), povSubjectId)` is `true` and `ScribeKnowledge.audience(state, fact) !== ScribeKnowledge.Everyone`.
     - Builds validated `{ type: ScribeLogCore.Ruling.Widen, fact: fact.id, to: mergedKnowers, exact: true }` operations (unioning current audience + `listenerSubjectIds`).
     - If empty, returns `{ scribeBookUpdate: null, widenedFactCount: 0 }`.
     - Files them via `ScribeLogCore.fileBatch(clonedLog, ops, { flashbackExitId: flashbackId })`, verifies via `ScribeReplay.run(clonedLog)`, and returns `{ scribeBookUpdate: { bookJson, lastTurnSeq, lastBookPassScene, dirty }, widenedFactCount: ops.length }`.
   - Add `withdrawFlashbackExit(campaignId, flashbackId)`: loads Book, calls `ScribeLogCore.withdrawFlashbackExit(log, flashbackId)`, replays and saves if withdrawn > 0.

8. **[src/engine/FlashbackSummarizer.mjs](file:///var/www/demo_stuff/universe/worlds/src/engine/FlashbackSummarizer.mjs)** *(new)*
   - Stateless class with frozen `Settings` (tags `<bridge>`, `<knowledge>`, `MaxKnowledgeLength: 450`, prompt lines, fallback builders).
   - `static async summarize({ povName, listenerNames, eraLabel, flashbackLocation, presentLocation, prosePov, proseTense, turns, model, fallbackModel, fallbackSampling, sampling, refusalPolicy, client, modelCatalog, store, campaignId, budget, signal, logContext })`:
     - Budgets flashback transcript with `RequestBudget`, calls LLM via `RefusalRouter` + `FormatRepair` (`SpendStage.Scribe`), parses `<bridge>` and `<knowledge>`, normalizes/sanitizes `<knowledge>` for `CardEntryRules.checkText` (single-line, angle brackets stripped, max 450 chars).
     - Deterministic fallback if model misses format after repair so exit never leaves a campaign stuck in flashback mode.
     - Returns frozen `{ bridgeText, knowledgeText, spendIds, usedFallback }`.

### Task 1 Tests (Try to Break It) — `tests/flashback-store.test.mjs`
- Schema v22 -> v23 upgrade on an existing temp SQLite DB with existing turns preserves all rows with `flashbackId: null, flashbackMode: null` and creates `idx_turns_campaign_flashback`. (Also update any existing store tests that assert `SchemaUpgrades.Latest === 22` to `23`.)
- `startFlashback` snapshots full `sceneState` + `active`/`remote`/`departed` `encounter_npcs`; rejects nested `startFlashback` with `ConflictError`; rejects unknown/cross-campaign/archived cast IDs with `RangeError`.
- Unique `sceneNumber` allocation across two consecutive flashbacks inside `Scene #3` yields `Scene #4` and `Scene #5` while both restore `Scene #3` on exit.
- `commitFlashbackExit` (Ensemble, NPC POV with `playerCharacterId` in `listenerIds`) inserts `EntryKind.Knowledge` ONLY for non-player listeners (does NOT throw `PlayerHasNoLorebook`), keeps `playerCharacterId` in `exitTurn.witnessIds`, saves `scribeBookUpdate` atomically, and fails/rolls back cleanly if any step throws.
- `ScribeReplay` `Widen` union test: widening fact `F1` to `[S2]` then later to `[S3]` preserves both `S2` and `S3` in `ScribeKnowledge.audience` (never erases `S2`).
- `prepareFlashbackExitWidening` epistemic guard: a `hidden` flashback fact NOT known by `povSubjectId` is NOT widened to `listenerSubjectIds`; a fact known by `povSubjectId` IS widened to `listenerSubjectIds` and remains hidden from a non-listener absent cast member.
- `deleteLastTurnPair` on a `flashbackExit` tail (detected via `#isStandaloneAssistantTail`) restores active `flashback` state + flashback `encounter_npcs`, deletes every `knowledgeEntryIds` row, and `withdrawFlashbackExit` reverts the `Widen` rulings cleanly.
- `FlashbackSummarizer.summarize` parses `<bridge>`/`<knowledge>`, runs `FormatRepair` on malformed output, strips angle brackets/newlines to satisfy `CardEntryRules.checkText`, and falls back deterministically when both attempts fail.

---

## Task 2: TurnEngine, SceneGate, Prompts, Isolation & HTTP API

### Exact Files & Changes

1. **[src/engine/PlayerMessageReader.mjs](file:///var/www/demo_stuff/universe/worlds/src/engine/PlayerMessageReader.mjs)**
   - In `isAwayStoredBeat(turn, beat)`: return `false` immediately whenever `typeof turn.flashbackId === 'string' && turn.flashbackId.length > 0`.

2. **[src/engine/WitnessFilter.mjs](file:///var/www/demo_stuff/universe/worlds/src/engine/WitnessFilter.mjs)**
   - Preserve `flashbackId: turn.flashbackId ?? null` and `flashbackMode: turn.flashbackMode ?? null` on every returned turn object.

3. **[src/engine/SceneGate.mjs](file:///var/www/demo_stuff/universe/worlds/src/engine/SceneGate.mjs)**
   - Accept optional boolean `inFlashback = false` on `SceneGate.evaluate(options)` (validate boolean).
   - When `inFlashback === true`: force `nextClock = preClock`, `clockMoved = false`, `clockLine = ''`, `nextDayOfWeek = preState.dayOfWeek ?? null`, emit zero clock rejections, while continuing to gate `location`, `facts`, `busyLevel`, and `setting` normally.

4. **[src/engine/StorySlice.mjs](file:///var/www/demo_stuff/universe/worlds/src/engine/StorySlice.mjs)**, **[src/engine/HistoryWindow.mjs](file:///var/www/demo_stuff/universe/worlds/src/engine/HistoryWindow.mjs)** & **[src/engine/SceneImageService.mjs](file:///var/www/demo_stuff/universe/worlds/src/engine/SceneImageService.mjs)**
   - `StorySlice.build`: accept optional `flashbackEraLabel = null` on `scene`; when non-empty string, emit `Time: Flashback (${flashbackEraLabel})` instead of `Time: Day ${dayDisplay}, ${timeLabel}`.
   - `HistoryWindow.#formatSceneHeader`: when `turn.flashbackId !== null` (or `sceneState.flashback !== null`), render `Flashback (${eraLabel || 'Past'})` instead of `Day N, timeLabel`.
   - `SceneImageService.draftPrompt`: when `sceneState.flashback !== null`, emit `Flashback (${eraLabel || 'Past'})` in `sceneLines` instead of present `Day N, timeLabel`, and filter scene turns to `turn.flashbackId === sceneState.flashback.id` (and in present play, exclude `turn.flashbackId !== null`). Because flashbacks get a unique `sceneNumber`, `getLatestSceneImageForScene(campaignId, sceneNumber)` automatically isolates flashback images from present-scene images.

5. **[src/engine/Director.mjs](file:///var/www/demo_stuff/universe/worlds/src/engine/Director.mjs)**, **[src/engine/Narrator.mjs](file:///var/www/demo_stuff/universe/worlds/src/engine/Narrator.mjs)**, **[src/engine/CharacterBrain.mjs](file:///var/www/demo_stuff/universe/worlds/src/engine/CharacterBrain.mjs)**
   - Accept optional `flashbackFrame = null` (`{ mode, povName, eraLabel, location }`).
   - When non-null, inject a compact `<flashback_frame>` block instructing the model to play the past scene directly in its own era without referencing suspended present-day bystanders or future events.
   - In `Director`: use optional `nextUniqueSceneNumber` (passed by `TurnEngine`) when `sceneChanged === true` instead of `preState.sceneNumber + 1`.

6. **[src/scribe/ScribeIntakeAdapter.mjs](file:///var/www/demo_stuff/universe/worlds/src/scribe/ScribeIntakeAdapter.mjs)**, **[src/scribe/ScribeAnalyzer.mjs](file:///var/www/demo_stuff/universe/worlds/src/scribe/ScribeAnalyzer.mjs)**, **[src/scribe/PedantService.mjs](file:///var/www/demo_stuff/universe/worlds/src/scribe/PedantService.mjs)**, **[src/brain/BrainRoundService.mjs](file:///var/www/demo_stuff/universe/worlds/src/brain/BrainRoundService.mjs)**
   - `ScribeIntakeAdapter.fromTurns`: preserve `flashbackId: turn.flashbackId ?? null` and `flashbackMode: turn.flashbackMode ?? null` on adapted messages.
   - `ScribeAnalyzer`: when any message in the batch has `flashbackId !== null`, inject explicit flashback framing instructions (`[FLASHBACK — past event]`: record historical facts in past tense; never end or overwrite present-day `status` or `location` facts).
   - `PedantService.checkTurn`: filter out `message.flashbackId !== null` before constructing `earlierUnread`, `scanWindow`, and `candidateRecentMessages`.
   - `BrainRoundService`: exclude turns where `turn.flashbackId !== null` from automatic `brain_summaries` consolidation; in manual Brain Rounds, skip unwitnessed flashback turns and prefix witnessed flashback turns with `[Past flashback — do not overwrite present-day status/wants]`.

7. **[src/engine/TurnEngine.mjs](file:///var/www/demo_stuff/universe/worlds/src/engine/TurnEngine.mjs)**
   - Add frozen `InertEncounterRoll = Object.freeze({ triggered: false, forced: false, targetKind: null, stance: null, plausibilityRequired: false })`.
   - Add `startFlashback(options)` and `endFlashback(options)` implementing Spec §3.1 and §3.3 (including `awaitBookkeeping`, Scribe catch-up, missing `scribeSubjectId` sync via `ScribeService.syncCharacterSubject`, `FlashbackSummarizer.summarize`, `ScribeService.prepareFlashbackExitWidening`, and `store.commitFlashbackExit`).
   - In `#runPipeline` / `runTurn` / `regenerateLastTurn`:
     - Detect `inFlashback = preState.flashback !== null`.
     - Reject `regenerateLastTurn` with `ConflictError` (`409`) when the latest tail has `directorPlan.flashbackExit`.
     - When `inFlashback === true`:
       - Reject `mode === TurnMode.Encounter` with `ConflictError`.
       - When `playerChar !== null` and `!preParticipantSet.has(playerChar.id)`: reject `includePlayer === true` (`RangeError`) and reject implicit bare `PlayerBeatKind.Player` beats (`RangeError`).
       - **`@Name:` auto-join (both new turns and `regenerateLastTurn`):**
         - Promote explicit `@CastName:` beats (`PlayerBeatKind.Absent`) into `PlayerBeatKind.Character`, collect `autoJoinedCastIds`, and merge them into `effectivePreState.presentIds`.
         - Auto-seed explicit `@WalkOn:` beats not yet in `effectivePreEncounterNpcs` as active flashback walk-on NPCs (`EncounterNpcRoster.normalizeHandle(beat.speakerName)`, `presence: EncounterNpcPresence.Active`, `introducedScene: preState.sceneNumber`, `introducedTurnSeq: targetTurnSeq`).
         - Exclude `autoJoinedCastIds` from `arrivingNonPlayerSet` so they receive `inSceneUserTurnLines` in `thisTurn`.
       - Suppress `parsedPlayerHeader` clock/day/weekday mutations (`suppressHeaderClock = true`).
       - Skip `EncounterRoller` (pass `InertEncounterRoll`) and pass `campaignHooks: []` (skip `CampaignHookRoster.applyPlan`).
       - Pass `inFlashback: true` to `SceneGate.evaluate`, `flashbackFrame` to `Director`/`Narrator`/`CharacterBrain`, and `flashbackEraLabel` to `StorySlice.build` / `sceneAnchor` / `BindingSceneAnchorPrefix` / Solo `sceneStateLines`.
       - Persist `flashbackId: preState.flashback.id` and `flashbackMode: preState.flashback.mode` on committed user & assistant turns.
       - Suppress `willRunPedant`, `willRunBookPass`, and `willRunSceneBrainRound` during flashbacks.
     - **Timeline filtering of `priorTurns` & `priorSituation`:**
       - `inFlashback === true` -> `timelineTurns = priorTurns.filter((turn) => turn.flashbackId === preState.flashback.id)`.
       - `inFlashback === false` -> `timelineTurns = priorTurns.filter((turn) => turn.flashbackId === null)`.
       - Feed `timelineTurns` to `Director`, `priorSituation`, Solo `Narrator`, `HistoryWindow`, and `CharacterBrain`.
     - **Globally unique `sceneNumber` & `BookPassService` fix:**
       - Compute `nextUniqueSceneNumber = Math.max(preState.sceneNumber, this.#store.getMaxSceneNumber(campaign.id)) + 1` for all `sceneChanged === true` paths (`attemptSceneNumber`, `headerLocationChanged`, final `nextSceneNumber`, `Director`).
       - Set `candidateCompletedScene = preState.sceneNumber` in `BookPassService` trigger (instead of `nextState.sceneNumber - 1`).

8. **[src/http/Router.mjs](file:///var/www/demo_stuff/universe/worlds/src/http/Router.mjs)**
   - Add `POST /api/campaigns/:id/flashback/start` (idle check, strict allowlist `['mode', 'povCharacterId', 'eraLabel', 'location', 'castIds', 'initialNpcs']`, returns `200 { campaign, encounterNpcs }`).
   - Add `POST /api/campaigns/:id/flashback/end` (idle check, marked `isLlmRoute`, strict allowlist `[]`, returns `200 { campaign, encounterNpcs, exitTurn, knowledgeEntryIds, widenedFactCount }`).
   - In `PATCH /api/campaigns/:id`: reject `Object.hasOwn(patch.sceneState, 'flashback')` with `400`; when `existing.sceneState.flashback !== null`, reject **changed** `day`/`timeLabel`/`slotMinutes`/`dayOfWeek`/`sceneNumber` with `409` (allowing unchanged values).
   - In `POST /api/campaigns/:id/turns/regenerate`: return `409` when `TurnEngine.regenerateLastTurn` throws `ConflictError` on a `flashbackExit` tail.
   - In `DELETE /api/campaigns/:id/turns/last`: when `deleteLastTurnPair` returns `deletedFlashbackExitId`, call `this.#scribeService.withdrawFlashbackExit(campaignId, deletedFlashbackExitId)`.

### Task 2 Tests (Try to Break It) — `tests/flashback-engine.test.mjs` & `tests/flashback-http.test.mjs`
- Full Ensemble `Told` flashback flow: 4 present elves suspended -> Frost + `@Yeralina:` (auto-seeded walk-on) + `@Tralliska:` (auto-joined existing cast, receives `thisTurn`, NOT away-beat) -> exit -> verifies bridge beat in resumed `Scene #3`, `EntryKind.Knowledge` added to the 4 elves (not Frost), Scribe `Widen` applied only to Frost-known facts, and absent character (Inquisitor Clara) still sees nothing.
- Full Ensemble `Private` flashback flow: exit restores `Scene #3` silently; next present turn's `Director`, `CharacterBrain`, `PedantService`, and `StorySlice` contain zero traces of the `Private` flashback or its `priorSituation`.
- Full Solo `Told` & `Private` flashback flow: active/remote/departed present `encounter_npcs` suspended and restored verbatim; Solo `Narrator` never receives `Private` flashback turns or present `Day N` inside the flashback.
- NPC-only flashback (Lysandra POV, Frost absent): `@:` narration, `@Lord Edric:`, and `Go on...` succeed; bare Frost input, `includePlayer: true`, and `mode: 'encounter'` all fail loudly with `400`/`409`.
- `parsedPlayerHeader` `*[Day 5, Night, Great Hall]*` inside a flashback updates location to `Great Hall` while keeping present `day`/`timeLabel`/`dayOfWeek` frozen.
- `regenerateLastTurn` inside a flashback preserves auto-joined `@CastName:` and auto-seeded `@WalkOn:`; `regenerateLastTurn` on a `flashbackExit` turn returns `409`.
- `BookPassService` after `Scene #3` -> flashback `Scene #4` -> resumed `Scene #3` -> new `Scene #5` runs Book Pass for `Scene #3`, NOT `Scene #4`.
- HTTP tests: `/flashback/start` allowlist & nested `409`, `/flashback/end` 0-turn cancel vs `Private` vs `Told`, `PATCH /api/campaigns/:id` direct `flashback` `400` & changed-clock `409` vs unchanged-clock `200`, `DELETE /turns/last` on `flashbackExit` turn restores flashback + removes `knowledgeEntryIds` + withdraws Scribe `Widen`.

---

## Task 3: Frontend UI (Composer Setup, Flashback Ribbon, Dividers & Inspector Guards)

### Exact Files & Changes

1. **[public/api.mjs](file:///var/www/demo_stuff/universe/worlds/public/api.mjs)**
   - Add `startFlashback(campaignId, payload)` (`POST /api/campaigns/:id/flashback/start`) and `endFlashback(campaignId)` (`POST /api/campaigns/:id/flashback/end`).

2. **[public/components/ComposerBar.mjs](file:///var/www/demo_stuff/universe/worlds/public/components/ComposerBar.mjs)**
   - Add **`Flashback`** button in composer actions (disabled when streaming or `campaign.sceneState.flashback !== null`).
   - Inline collapsible Flashback setup panel above the composer:
     - Mode segmented/radio toggle at top (`Told to present company` with listener preview vs `Private memory / dream`).
     - Teller/Viewer select (Ensemble: present/remote cast defaulting to player; omitted in Solo).
     - Optional `Era / Time` input + required `Location` input (visible `*` marker).
     - Optional `Cast in flashback` checkboxes (Ensemble) + `@Name:` auto-join helper text.
     - `Cancel` (left) and `Start flashback` (rightmost, loading state).
   - While `flashback !== null`:
     - Disable `Encounter` button.
     - When `playerCharacterId` is not in flashback `presentIds`/`remoteIds`: disable `Include me` and `Suggest my reply`, render non-dismissible inline cue, and disable bare-player Send unless input contains `@:` or `@Name:`.

3. **[public/components/SceneRibbon.mjs](file:///var/www/demo_stuff/universe/worlds/public/components/SceneRibbon.mjs)**
   - When `sceneState.flashback !== null`, render Flashback Ribbon (`Flashback` badge, `Told by <povName>` / `Private memory · <povName>`, `eraLabel`, `location`, keeping **`Show scene`** and **`Edit scene`** available for the flashback, plus **`End flashback`** button with immediate loading state and no confirmation dialog).

4. **[public/components/SceneChangeSummary.mjs](file:///var/www/demo_stuff/universe/worlds/public/components/SceneChangeSummary.mjs)** & **[public/components/ChatView.mjs](file:///var/www/demo_stuff/universe/worlds/public/components/ChatView.mjs)**
   - `SceneChangeSummary`: detect `flashbackId` transitions and `directorPlan.flashbackExit` in `formatSceneDividerLabel` / `buildTimelineAnnotations` (`Flashback — <eraLabel> · <location>` and `Back to present — <location>`); suppress cross-boundary diff noise in `summarizeMidSceneChanges`.
   - `ChatView`:
     - Apply `.turn-card-flashback` class on turns with `turn.flashbackId !== null`.
     - Update `#isStandaloneAssistantTail` to recognize `turn.mode === 'narrator' && turn.directorPlan?.flashbackExit != null`.
     - In `#createTurnActionBar`: hide `Regenerate` and keep `Delete` on `flashbackExit` tails.

5. **[public/components/InspectorDrawer.mjs](file:///var/www/demo_stuff/universe/worlds/public/components/InspectorDrawer.mjs)** & **[public/app.mjs](file:///var/www/demo_stuff/universe/worlds/public/app.mjs)** & **[public/styles.css](file:///var/www/demo_stuff/universe/worlds/public/styles.css)**
   - `InspectorDrawer` Now HUD: render Flashback badge, `eraLabel`, and flashback `location` instead of present `Day N · timeLabel` while in flashback.
   - `InspectorDrawer` `Here Now` / `Scene` tab: show read-only suspended present-scene summary, disable/omit clock inputs (`day`, `timeLabel`, `dayOfWeek`) and encounter-odds/hook edits while in flashback.
   - `app.mjs`: wire `onStartFlashback`, `onEndFlashback` (refreshing campaign, characters/lorebook, Book, and `encounter_npcs`), and `onRequestDelete` confirmation copy for `flashbackExit` tails.
   - `styles.css`: add theme-aware CSS tokens (`--flashback-bg`, `--flashback-border`, `--flashback-accent`) in both Warm Ink (dark) and Warm Paper (light) themes, phone-first responsive setup panel, `.scene-ribbon-flashback`, and `.turn-card-flashback` (no raw colors, no inline styles, keyboard focus visible, reduced-motion safe).

### Task 3 Tests (Try to Break It) — `tests/flashback-ui.test.mjs`
- `ComposerBar`: opening setup panel defaults to `Told` + player POV, validates required `Location`, submits `onStartFlashback` with loading state, disables `Encounter` during flashback, and disables `Include me` / `Suggest my reply` / bare-player Send during NPC-only flashbacks while allowing `@:` and `@Name:`.
- `SceneRibbon`: switches to Flashback Ribbon showing `eraLabel` + `location` + `End flashback` button (immediate loading state, zero confirm modal).
- `ChatView` & `SceneChangeSummary`: renders `Flashback` start and `Back to present` dividers without noisy mid-scene diff pills across boundaries, marks flashback turns `.turn-card-flashback`, hides `Regenerate` and keeps `Delete` on `flashbackExit` tails.
- `InspectorDrawer`: Now HUD shows Flashback era instead of `Day N`; Scene edit omits/disables present clock fields during flashback so saving flashback `location` succeeds.

---

## Verification Gate (Per Task, Once Implementation Unholds)

1. Run task-specific tests + full relevant suite via `node --test`:
   - Task 1: `node --test tests/flashback-store.test.mjs tests/store.test.mjs tests/scribe.test.mjs tests/relational-knowledge.test.mjs tests/scene-images-store.test.mjs`
   - Task 2: `node --test tests/flashback-engine.test.mjs tests/flashback-http.test.mjs tests/engine.test.mjs tests/solo-engine.test.mjs tests/http.test.mjs tests/brain.test.mjs tests/scene-image-service.test.mjs`
   - Task 3: `node --test tests/flashback-ui.test.mjs tests/ui.test.mjs`
2. Run deterministic code-law audit on touched files:
   `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs`
3. Dispatch adversarial reviewer after orchestrator diff check; one task per commit.
