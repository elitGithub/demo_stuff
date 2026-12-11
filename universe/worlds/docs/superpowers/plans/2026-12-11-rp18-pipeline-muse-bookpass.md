# RP #18 Implementation Plan: Dedicated Slots (`pedant`, `muse`, `bookPass`), Shared `FormatRepair`, Upgraded Muse + `Go on...` + `Suggest a reply`, Project 3 Book Pass & UI

Date: 2026-12-11
Scope: `universe/worlds`
Design Spec: `docs/superpowers/specs/2026-12-11-rp18-pipeline-muse-bookpass-design.md` (Approved 2026-12-11)
Status: In progress — Task 1 Done (`acccfe1`), Task 2 Done (`3ff7964`), Task 3 Done (`52b0b30`), Task 4 Commit-ready (2026-12-11)

Execution rule: One task at a time, each leaving the full `node --test` suite green and commit-ready. No task starts until the operator commits the previous task. Code laws and `.agents/skills/code-law-audit/scripts/audit-js-diff.mjs` apply to every touched source and test file.

---

## Task 1 — Nine Model Slots (`pedant`, `muse`, `bookPass`), Schema v11, `bookPassInterval` & Dedicated `PedantService` Slot

### Files
- `src/openrouter/recommended-models.json`
- `src/openrouter/ReplyLogAction.mjs`
- `src/openrouter/ModelCatalog.mjs`
- `src/openrouter/ModelAvailabilityService.mjs`
- `src/store/CampaignModelSettings.mjs`
- `src/store/schema.sql`
- `src/store/SchemaUpgrades.mjs`
- `src/store/SqliteStore.mjs`
- `src/server.mjs`
- `src/scribe/PedantService.mjs`
- `src/engine/TurnEngine.mjs`
- `src/http/Router.mjs`

### Exact Changes & Signatures

1. **`src/openrouter/recommended-models.json`:**
   - Add `"pedant": "deepseek/deepseek-v4.1-flash-1017"`, `"muse": "google/gemini-3.8-flash"`, `"bookPass": "google/gemini-3.8-flash"` inside `defaultSlots`.

2. **`src/openrouter/ReplyLogAction.mjs`:**
   - Add constants, `AllValues` entries, and `label()` cases:
     - `DirectorRepair: 'director_repair'` -> `'Director Repair'`
     - `PedantRepair: 'pedant_repair'` -> `'Pedant Repair'`
     - `MuseSuggestRepair: 'muse_suggest_repair'` -> `'Muse Suggest Repair'`
     - `MuseReplyOptions: 'muse_reply_options'` -> `'Muse Reply Options'`
     - `MuseReplyOptionsRepair: 'muse_reply_options_repair'` -> `'Muse Reply Options Repair'`
     - `BookPass: 'book_pass'` -> `'Book Pass'`
     - `BookPassRepair: 'book_pass_repair'` -> `'Book Pass Repair'`
     - `BrainRoundRepair: 'brain_round_repair'` -> `'Brain Round Repair'`

3. **`src/store/CampaignModelSettings.mjs`:**
   - Expand `Settings.Slots` & `Settings.SlotSet` to 9 frozen entries: `['director', 'composer', 'main', 'recurring', 'scribe', 'pedant', 'muse', 'bookPass', 'brainRound']`.
   - Expand `emptyModels()` to include `pedant`, `muse`, `bookPass` (`''`).
   - Add `DefaultSampling` entries:
     - `pedant`: `{ temperature: 0.2, minP: null, frequencyPenalty: null, presencePenalty: null, reasoning: ReasoningEffort.Minimal }`
     - `muse`: `{ temperature: 0.7, minP: 0.06, frequencyPenalty: 0.15, presencePenalty: 0.15, reasoning: ReasoningEffort.Minimal }`
     - `bookPass`: `{ temperature: 0.2, minP: null, frequencyPenalty: null, presencePenalty: null, reasoning: ReasoningEffort.Low }`

4. **`src/openrouter/ModelCatalog.mjs` & `src/openrouter/ModelAvailabilityService.mjs`:**
   - `ModelCatalog.#DefaultSlots`: derive from `CampaignModelSettings.Settings.Slots` (all 9 slots validated when loading `recommended-models.json`).
   - `ModelAvailabilityService.#Slots`: derive from `CampaignModelSettings.Settings.Slots` (keeps `TurnSlots` at `['director', 'composer', 'main', 'recurring', 'scribe']`).

5. **`src/store/schema.sql` & `src/store/SchemaUpgrades.mjs` (`Latest = 11`):**
   - `schema.sql`:
     - `scribe_books`: add `last_book_pass_scene INTEGER NOT NULL DEFAULT 0 CHECK (last_book_pass_scene >= 0)`.
     - `brain_round_characters`: add `repair_spend_id TEXT REFERENCES spend_log(id) ON DELETE SET NULL`.
   - `SchemaUpgrades` step `version: 11`:
     - Add `last_book_pass_scene` to `scribe_books` if missing; add `repair_spend_id` to `brain_round_characters` if missing.
     - Read recommended slots from `recommended-models.json` via existing helper pattern.
     - Backfill global `settings` (`key = 'models'`): ONLY if parsed object is non-empty AND at least one existing slot value is non-empty (`Object.values(parsed).some((val) => typeof val === 'string' && val.trim().length > 0)`). Add missing keys ONLY when `!Object.hasOwn(parsed, slotKey)`: `pedant` -> non-empty `parsed.scribe` else `recommended.pedant`; `muse` -> `recommended.muse`; `bookPass` -> `recommended.bookPass`.
     - Backfill `campaigns.models_json`: iterate rows; SKIP any row whose parsed object has `Object.keys(parsed).length === 0` (`'{}'` global inheritance). For non-empty overrides, fill missing `pedant`/`muse`/`bookPass` keys using the same `!Object.hasOwn` rule.

6. **`src/store/SqliteStore.mjs`:**
   - `Settings`: add `BookPassIntervalKey: 'bookPassInterval'`, `BookPassIntervalDefault: 1`, `BookPassIntervalMin: 0`, `BookPassIntervalMax: 50`.
   - `getSettings()` / `updateSettings()`: expose and validate `bookPassInterval` (integer `0..50`, throws `RangeError` otherwise).
   - `getScribeBook(campaignId)`: include `lastBookPassScene: Number(row.last_book_pass_scene ?? 0)`.
   - Add `updateScribeBookPassScene(campaignId, sceneNumber)`: validates non-empty string + non-negative safe integer, updates `scribe_books.last_book_pass_scene` (and `updated_at`), fires `#notifyChange()` when a row changed.
   - Rollback clamp: in `deleteLastAssistantTurn`, `deleteLastTurnPair`, and `replaceStandaloneAssistantTurn` rollback (or via shared private helper `#clampScribeBookPassScene(campaignId, restoredSceneNumber)`), execute `UPDATE scribe_books SET last_book_pass_scene = MIN(last_book_pass_scene, ?) WHERE campaign_id = ?` with `Math.max(0, restoredSceneNumber - 1)`.
   - `finishBrainRoundCharacter` & `failBrainRoundCharacter`: accept optional `repairSpendId = null` (persisted to `brain_round_characters.repair_spend_id`), and include `SELECT repair_spend_id FROM brain_round_characters WHERE round_id = ? AND repair_spend_id IS NOT NULL` in `getLastBrainRound`'s spend `UNION`.

7. **`src/server.mjs`:**
   - `seedDefaultModelsIfEmpty`: iterate `CampaignModelSettings.Settings.Slots` instead of hardcoded 6-slot list.

8. **`src/scribe/PedantService.mjs`:**
   - Switch `CampaignModelSettings.resolveForCampaign(this.#store, campaignId).models.scribe` -> `.models.pedant`, and `.sampling.scribe` -> `.sampling.pedant` (keep `this.#modelProvider` override unchanged).

9. **`src/engine/TurnEngine.mjs`:**
   - Gate `willRunPedant` on `(this.#pedantService.hasCustomModelProvider === true || resolvedModels.pedant.trim().length > 0)` (or check resolved `pedant` model cleanly via `CampaignModelSettings.resolveForCampaign` alongside existing `pedantEnabled` check — wait: if tests inject a fake `pedantService` with custom `modelProvider`, only skip when `resolvedModels.pedant.trim().length === 0 && !this.#pedantService.usesCustomModelProvider()`).

10. **`src/http/Router.mjs`:**
    - Add `'bookPassInterval'` to `#SettingsAllowedKeys`.
    - In turn routes (`POST /turns`, `POST /turns/regenerate`): keep `profile.requiredModelSlots` and `includeOverrides: profile.usesCharacterBrains`, appending `'pedant'` to `slots` ONLY when `profile.runsPedant && settings.pedantEnabled && resolvedModels.pedant.trim().length > 0`.

### Break-It Tests (Task 1)
- Update existing hardcoded schema v10 / `ReplyLogAction.AllValues.length` / Pedant slot fixtures (`tests/store.test.mjs`, `tests/solo-store.test.mjs`, `tests/story-drive-stage4-core.test.mjs`, `tests/stage5-hooks-lorebook-core.test.mjs`, `tests/reply-log.test.mjs`, `tests/scribe.test.mjs`, `tests/http.test.mjs`, `tests/turn-engine-reply-log.test.mjs`, `tests/private-thoughts.test.mjs`).
- Add break-it tests in `tests/store.test.mjs`, `tests/catalog.test.mjs`, `tests/scribe.test.mjs`, `tests/http.test.mjs`:
  - v10 -> v11 migration adds `last_book_pass_scene` & `repair_spend_id`, preserves `'{}'` campaign inheritance, skips blank global `settings.models` so `seedDefaultModelsIfEmpty` still seeds all 9 slots, backfills `pedant` from existing `scribe` on populated global/campaign models without overwriting explicit `''`.
  - `bookPassInterval` rejects `-1`, `51`, `1.5`, `'1'`, `NaN`; accepts `0` and `50`.
  - `updateScribeBookPassScene` persists + clamps down on `deleteLastTurnPair` / `deleteLastAssistantTurn` when rolling back across a scene boundary.
  - `getLastBrainRound` sums `repair_spend_id` alongside `spend_id`.
  - `PedantService` reads `models.pedant` & `sampling.pedant` independently of `scribe`.
  - Dead `muse` / `bookPass` model NEVER blocks `POST /turns`; dead `pedant` model blocks Ensemble `POST /turns` only when `pedantEnabled === true` and `models.pedant` is non-empty, and NEVER blocks Solo `POST /turns`.

---

## Task 2 — Shared `FormatRepair` Helper Wired into `ScribeService`, `PedantService`, `Director`, & `BrainRoundService`

### Files
- `src/openrouter/FormatRepair.mjs` (new)
- `src/scribe/ScribeService.mjs`
- `src/scribe/PedantService.mjs`
- `src/engine/Director.mjs`
- `src/brain/BrainRoundService.mjs`
- `tests/format-repair.test.mjs` (new)
- Updates in `tests/scribe.test.mjs`, `tests/engine.test.mjs`, `tests/brain-round.test.mjs`

### Exact Changes & Signatures

1. **`src/openrouter/FormatRepair.mjs`:**
   - Frozen class `FormatRepair` with `static Settings = Object.freeze({...})`, `static { Object.freeze(this); }`.
   - `static buildUserPrompt({ repairInstructions, invalidOutput, originalUserPrompt, previousOutputHeading, originalInputHeading })`:
     - Validates types (`TypeError`), joins `repairInstructions` with `\n`, outputs:
       ```
       <instructions>

       <previousOutputHeading>
       <invalidOutput>

       <originalInputHeading>
       <originalUserPrompt>
       ```
     - Default headings: `Previous invalid output:` and `Original input:` (matching `ScribeService.Settings`).
   - `static async run({ client, model, systemPrompt, originalUserPrompt, invalidOutput, repairInstructions, budget, sampling, maxTokens, stage, campaignId, logContext, previousOutputHeading, originalInputHeading, signal = null })`:
     - Validates arguments (`TypeError`).
     - If `budget.limitTokens !== null`:
       - Computes `systemTokens = budget.estimate(systemPrompt)`.
       - Checks `budget.fits(systemTokens, fullPrompt)`.
       - If not: checks `budget.fits(systemTokens, emptyInvalidPrompt)`; if false, returns `Object.freeze({ completion: null, skippedBudget: true })`.
       - Binary-searches `[0, invalidOutput.length]` for the maximum prefix length fitting `budget.fits(systemTokens, candidatePrompt)`, stripping any trailing lone UTF-16 lead surrogate (`/[\uD800-\uDBFF]$/u`).
     - Calls `client.complete({ model, messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: fittedPrompt }], temperature, minP, frequencyPenalty, presencePenalty, reasoning, maxTokens, stage, campaignId, logContext, signal })` and returns `Object.freeze({ completion, skippedBudget: false })`.

2. **`src/scribe/ScribeService.mjs`:**
   - Replace inline repair prompt builder & trimming loop in `#analyzeRange` with `FormatRepair.buildUserPrompt` and `FormatRepair.run` (preserving exact existing behavior, batch-sizing estimate, `ReplyLogAction.ScribeRepair`, and exact error messages when budget-skipped or still unparseable).

3. **`src/scribe/PedantService.mjs`:**
   - Add `PedantService.Settings.RepairLines` and explicit no-findings classifier (`PedantService.isExplicitNoFindings(text)` recognizing `""`, `(none)`, `NONE`, `No findings.`, or valid `===` headers with only `(none)`/`none`).
   - Track `{ hasValidBlock, totalValidRows, unrecognizedContentLines }` during reply parsing.
   - When `completion.truncated !== true && trimmed.length > 0 && !isExplicitNoFindings && totalValidRows === 0 && (!hasValidBlock || unrecognizedContentLines > 0)`:
     - Call `FormatRepair.run` once with `ReplyLog.mergeContext(logContext, ReplyLogAction.PedantRepair, { overrideAction: true })`, `SpendStage.Pedant`, `PedantService.Prompt`, `userPrompt`, `budget`, `pedantSampling`, `replyReserve`, `signal`.
     - If repair returns a non-truncated completion, parse it with the same guards; otherwise return `[]`.

4. **`src/engine/Director.mjs`:**
   - Add `Director.Settings.SoloRepairLines` and `Director.Settings.EnsembleRepairLines`.
   - When `directorMissed === true && completion.truncated !== true && rawReply.trim().length > 0`:
     - Call `FormatRepair.run` once with `ReplyLog.mergeContext(logContext, ReplyLogAction.DirectorRepair, { overrideAction: true })`, `SpendStage.Director`, `systemPrompt`, `originalUserPrompt`, `rawReply`, `budget`, `sampling`, `replyReserve`, `signal`.
     - If repair returns a completion: append `repairCompletion.spendId` to `spendIds` (when non-empty), re-read tags from `repairCompletion.text`; if still `0` tags or `skippedBudget`, keep existing safe `directorMissed` default plan.

5. **`src/brain/BrainRoundService.mjs`:**
   - Add `BrainRoundService.Settings.RepairLines` (plus draft `<field>` tag mention when `row.draft === true`).
   - When `answer.proposals.length === 0 && !answer.none && result.truncated !== true && result.text.trim().length > 0`:
     - Call `FormatRepair.run` once with `ReplyLogAction.BrainRoundRepair`, `SpendStage.Mind`, `roundBudget`, `planned.roundSampling`, `planned.replyReserve`, `signal`.
     - Record `repairSpendId = repairResult.completion?.spendId ?? null`.
     - Re-parse with `BrainRoundAnswer.read(...)`; persist both `spendId` and `repairSpendId` on `finishBrainRoundCharacter` / `failBrainRoundCharacter` so round cost includes repair spend on both success and failure.

### Break-It Tests (Task 2 — `tests/format-repair.test.mjs`)
- Oversized `invalidOutput` binary-search trimming within tight `RequestBudget`, including splitting right across a UTF-16 surrogate pair (`\uD83D\uDE00`) so zero malformed surrogate is emitted.
- Mandatory prompt overflow returns `{ completion: null, skippedBudget: true }` with 0 LLM calls.
- Truncated (`truncated: true`) or empty (`""`, `"   "`) replies NEVER trigger repair on any of Scribe, Pedant, Director, or BrainRound.
- Pedant: `(none)`, `NONE`, `No findings.`, and `=== CONTRADICTIONS\n(none)` trigger 0 repair calls; garbled prose triggers 1 repair call (`PedantRepair`) and files valid repaired findings; `=== CONTRADICTIONS\nbroken line` triggers 1 repair call; failing repair returns `[]`.
- Director: garbled non-empty prose triggers 1 repair call (`DirectorRepair`), records both `spendIds`, and parses repaired `<scene>`/`<narrator>`/`<direction>`; double-miss falls back cleanly to safe `directorMissed` plan without failing the turn.
- BrainRound: garbled non-empty output triggers 1 repair call (`BrainRoundRepair`), parses repaired proposals or `<none/>`, and includes `repairSpendId` in `getLastBrainRound().costUsd`; double-miss fails only that character row with both spend IDs logged.
- Existing `tests/scribe.test.mjs` repair tests continue passing verbatim.

---

## Task 3 — Upgraded `MuseService` (`suggestDevelopment` Solo+Ensemble, `suggestPlayerReplies`) & `Go on...` + `Include me` Engine/Store/Router

### Files
- `src/scribe/MuseService.mjs`
- `src/store/SqliteStore.mjs`
- `src/engine/Director.mjs`
- `src/engine/Narrator.mjs`
- `src/engine/CharacterBrain.mjs`
- `src/engine/TurnEngine.mjs`
- `src/http/Router.mjs`
- `src/server.mjs`
- `tests/muse.test.mjs` (new)
- Updates in `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, `tests/http.test.mjs`, `tests/scribe.test.mjs`

### Exact Changes & Signatures

1. **`src/scribe/MuseService.mjs`:**
   - Constructor accepts optional `modelCatalog = null` (wired in `src/server.mjs`).
   - Resolves `models.muse` and `sampling.muse` via `CampaignModelSettings.resolveForCampaign` (keeping `modelProvider` override).
   - **`suggestDevelopment({ campaignId, excludeThreadIds = [], signal = null })`:**
     - Works for BOTH Solo and Ensemble:
       - Loads `campaign = store.getCampaign(campaignId)` and `hooks = store.listCampaignHooks(campaignId)`.
       - Ensemble only: loads Scribe state via `scribeService.loadState(campaignId)` for open `threads` (`closed === null`) + scene-relevance matching.
       - Solo: skips `scribeService.loadState` completely; reads latest 12 turns via `store.listTurns(campaignId, { limit: 12 })`.
     - Unified candidate order (skipping `excludeThreadIds`):
       1. Active `campaign_hooks` (`id: 'hook:' + hook.id`)
       2. Scene-relevant open Scribe `threads` (Ensemble)
       3. Unused `campaign_hooks` (`id: 'hook:' + hook.id`)
       4. Remaining open Scribe `threads` (Ensemble)
     - Builds `<campaign>` (`premise`, optional `<storyteller_secret>` for `secretPremise`, `styleNotes`, `tone`), `<scene>` (full `sceneState` + present/remote/active encounters + scene facts), `<target>` (hook code/status/text/consequence OR thread text), and newest-first budgeted `<recent_messages>` under `RequestBudget` with `maxTokens: Math.min(replyReserve, 600)`.
     - Parses `<suggestion>...</suggestion>` via `TagReader` (strips leading `@:` / `Narrator:` / outer quotes); on format miss runs `FormatRepair.run` once (`ReplyLogAction.MuseSuggestRepair`, `SpendStage.Muse`).
     - Returns `Object.freeze({ threadId, threadTitle, sourceKind: 'hook' | 'thread', text: '@: ' + body })` (or `null` when no candidates remain).
   - **`suggestPlayerReplies({ campaignId, signal = null })`:**
     - Epistemic isolation: loads `campaign`, optional player character (`campaign.playerCharacterId`), observable `sceneState` (present/remote/active encounters, visible scene facts), and up to 16 recent turns directly via `store.listTurns(campaignId, { limit: 16 })` formatted directly from `beat.text` (NEVER `beat.mindPacket`, NEVER `secretPremise`, NEVER hidden Scribe facts, NEVER glossary `secretNotes`, NEVER `ScribeIntakeAdapter` so player's own `((...))` thoughts stay visible to the player).
     - If `playerCharacterId === null`, omits `<player>` cleanly.
     - Prompt requests 3 distinct player-perspective `<option label="...">message</option>` tags (`maxTokens: Math.min(replyReserve, 1200)`), parsed via `TagReader`, capped at 3 non-empty deduplicated options (defaulting blank label to `Option N`).
     - On 0 valid options from non-truncated non-empty output, runs `FormatRepair.run` once (`ReplyLogAction.MuseReplyOptionsRepair`, `SpendStage.Muse`); throws clear error if still 0.
     - Returns `Object.freeze({ options: Object.freeze([...]) })`.

2. **`src/store/SqliteStore.mjs`:**
   - `#validateStandaloneCommitPayload`: allow `assistantTurn.mode === TurnMode.Encounter` OR (`assistantTurn.mode === TurnMode.Normal && assistantTurn.directorPlan?.continueScene === true`).
   - Rename `#isStandaloneEncounterTail(rows)` -> `#isStandaloneAssistantTail(rows)`: match `latestRow.role === TurnRole.Assistant && latestRow.scene_state_before_json !== null && (latestRow.mode === TurnMode.Encounter || (latestRow.mode === TurnMode.Normal && parsedPlan?.continueScene === true)) && (rows.length === 1 || rows[1].role !== TurnRole.User)`.

3. **`src/engine/Director.mjs`, `src/engine/Narrator.mjs`, `src/engine/CharacterBrain.mjs`, `src/engine/TurnEngine.mjs`:**
   - `TurnEngine.runTurn` accepts `{ ..., continueScene = false, includePlayer = false }` (validates booleans; `includePlayer && !continueScene` -> `RangeError`; `continueScene && text.trim().length > 0` -> `RangeError`; `continueScene && mode !== TurnMode.Normal` -> `RangeError`).
   - Split `isStandaloneEmptyEncounter` into `isStandalone = isStandaloneEmptyEncounter || isStandaloneContinue` vs `isStandaloneEmptyEncounter` across all 9 branches in `TurnEngine.#executePipeline`.
   - `TurnEngine.regenerateLastTurn`: detects standalone `Go on...` turns (`mode === TurnMode.Normal && assistantTurn.directorPlan?.continueScene === true`) and replays with `mode: TurnMode.Normal, continueScene: true, includePlayer: assistantTurn.directorPlan?.includePlayer === true`, preserving `oocNudge` and rolling back `sceneState`, `encounterNpcs`, and `hooks`.
   - `Director.planTurn({ ..., continueScene = false, includePlayer = false })`:
     - `continueScene && !includePlayer`: strict `playerAgencyRule` + continue-without-acting turn cue.
     - `continueScene && includePlayer`: bounded opt-in rule allowing brief in-character player reaction/short response + continue-with-player cue.
   - `Narrator.buildMessages` / `Narrator.narrate({ ..., continueScene = false, includePlayer = false, playerCardSummary = null })`:
     - `continueScene && !includePlayer`: keeps strict `playerOwnershipRule`, adapts `[Stage note]` (`Narrator.mjs:320-324`) for continue mode.
     - `continueScene && includePlayer`: swaps `playerOwnershipRule` for bounded 1–2 sentence in-character player reaction grounded in `<player_voice>`, suppresses Solo `WRONG:` player-action line (`Narrator.mjs:269`), adapts `[Stage note]`.
   - `TurnEngine` Ensemble: forces `shouldRunNarrator = true` when `continueScene && (includePlayer || plan.responders.length === 0)` so Narrator owns any brief player reaction and empty-cast continue turns never throw `ZeroBoxesMessage`.
   - `CharacterBrain.buildMessages` / `reply({ ..., continueScene = false, includePlayer = false })`: appends concise continue `[Stage note]` cue; cast brains NEVER speak/act for the player.
   - Persist `{ ...plan, continueScene: true, includePlayer }` in `directorPlan` on standalone continue commits (`mode: TurnMode.Normal`).

4. **`src/http/Router.mjs`:**
   - `POST /api/campaigns/:id/turns`: allow optional `continueScene` and `includePlayer` booleans; when `continueScene === true`, default undefined `body.text` to `''`, skip `#readCampaignPlayerMessage`, validate constraints (`400`), forward to `TurnEngine.runTurn`.
   - `POST /api/campaigns/:id/memory/muse`: replace `#requireEnsembleCampaign` with `#requireCampaign` (404 on unknown ID), check `slots: ['muse'], includeOverrides: false`, await bookkeeping only when Ensemble.
   - `POST /api/campaigns/:id/muse/replies`: add to `isLlmRoute`, validate CSRF + `#requireCampaign` + empty/plain `{}` body + `slots: ['muse'], includeOverrides: false`, acquire `#withCampaignLock(campaignId, { exclusive: false })`, await bookkeeping on Ensemble, return `200 { options }`.

### Break-It Tests (Task 3 — `tests/muse.test.mjs` + engine/http suites)
- `MuseService.suggestDevelopment`: Solo uses hooks without calling `scribeService.loadState`; Ensemble prioritizes active hooks -> scene-relevant threads -> unused hooks -> remaining threads; `excludeThreadIds` cycles cleanly until `null`; respects `RequestBudget`; triggers `MuseSuggestRepair` once on untagged/malformed reply.
- `MuseService.suggestPlayerReplies`: returns 1–3 options; **epistemic leak test** embeds unique sentinel tokens in `campaign.secretPremise`, hidden Scribe fact, `glossary_entries.secretNotes`, and `beat.mindPacket` and proves ZERO sentinel tokens appear in the prompt; verifies player's own `((private thought))` IS retained in prompt; works when `playerCharacterId === null`; triggers `MuseReplyOptionsRepair` on malformed reply.
- `Go on...` (`continueScene: true`) in BOTH Solo and Ensemble:
  - `includePlayer: false` keeps strict agency rules; `includePlayer: true` relaxes Narrator rule, suppresses Solo `WRONG:` example, passes `<player_voice>`, and forces Narrator in Ensemble.
  - Ensemble `Go on...` with 0 present cast or `directorMissed` still produces a Narrator beat (no `ZeroBoxesMessage`).
  - Commits standalone assistant turn (`mode: 'normal'`, `sceneStateBefore !== null`), survives two consecutive `Go on...` turns, Regenerate (preserving `continueScene: true`, `includePlayer`, `oocNudge`, and rolling back state), and Delete last turn.
  - HTTP validation rejects `includePlayer: true` without `continueScene`, rejects `continueScene` with text, rejects `continueScene` with `mode: 'encounter'`; Muse routes return `409` only on dead `muse` slot (and `404` on unknown campaign ID).

---

## Task 4 — Project 3 Periodic Scene-Scoped Book Pass (`BookPassService`, `ScribeLogCore` `recordRead`, Shared Filter, Async Bookkeeping & Manual Route)

### Files
- `src/scribe/ScribeLogCore.mjs`
- `src/scribe/ScribeOperationFilter.mjs` (new shared helper extracted from `ScribeService.mjs`)
- `src/scribe/ScribeService.mjs`
- `src/scribe/BookPassService.mjs` (new)
- `src/engine/TurnEngine.mjs`
- `src/http/Router.mjs`
- `src/server.mjs`
- `tests/book-pass.test.mjs` (new)
- Updates in `tests/engine.test.mjs`, `tests/http.test.mjs`

### Exact Changes & Signatures

1. **`src/scribe/ScribeLogCore.mjs`:**
   - In `append(log, state, operations, stretch)`: support optional `stretch.recordRead = true`. When `story && recordRead === false`:
     - Skip the `AlreadyRead` throw (`log.read` check).
     - Still populate `context.cites` from `stretch.messages` so `#n` citations resolve to turn IDs.
     - Set `entry.messageIds = []` so `log.read` is untouched while `withdrawSources` automatically withdraws cited Book Pass operations if any cited turn is later edited or deleted.

2. **`src/scribe/ScribeOperationFilter.mjs`:**
   - Extract the ~140-line anti-bloat + `CastNameMatcher.filterAbsentCastOperations` context builder from `ScribeService.mjs` into one frozen reusable helper (`ScribeOperationFilter.filter(...)`), adding optional `protectPinnedFacts = false` (dropping `Change`/`Refine`/`End` ops whose target fact in `state.facts` has `fact.pinned === true`) and `allowedTypes` filter. Used by both `ScribeService` and `BookPassService`.

3. **`src/scribe/BookPassService.mjs`:**
   - Constructor: `({ store, client = null, scribeService, modelProvider = null, modelCatalog = null })`.
   - `static Prompt`: scene-end audit prompt using `=== CHANGES` (`FULLER:`, `ENDED:`, replacement — strictly forbidding `pinned` facts), `=== THREADS` (`CLOSE T3 | reason | #n`, `OPEN | ... | #n`), `=== FACTS`, `=== TOLD`, or `(none)`.
   - `async runForScene({ campaignId, sceneNumber, force = false, signal = null, logContext = null })`:
     - Resolves `models.bookPass` & `sampling.bookPass` (throws `'Book pass model is not configured.'` if blank when `force === true`; returns `{ ran: false, skippedReason: 'model_not_configured', ... }` when `force === false`).
     - Loads `scribeService.loadState(campaignId)`, `book = store.getScribeBook(campaignId)`, `allCharacters`, scene turns (`turn.sceneNumber === sceneNumber`), and `campaignHooks = store.listCampaignHooks(campaignId)`.
     - If zero turns in `sceneNumber`: returns `{ ran: false, sceneNumber, operationsAdded: 0, threadsClosed: 0, threadsOpened: 0, factsEnded: 0, skippedReason: 'no_scene_turns' }`.
     - Builds budgeted user prompt under `RequestBudget` (`SUBJECTS`, `LEDGER`, `OPEN THREADS`, `CAMPAIGN HOOKS`, and `SCENE TRANSCRIPT` fitted to budget, `maxTokens: Math.min(replyReserve, 3000)`).
     - Calls `client.complete` (`SpendStage.Scribe`, `ReplyLogAction.BookPass`), parses via `ScribeAnswer.parseStory`, handles explicit `(none)`/`<none/>` with zero repair, triggers `FormatRepair.run` once (`ReplyLogAction.BookPassRepair`) on non-truncated non-empty parse miss.
     - Filters through `ScribeOperationFilter.filter(..., { allowedTypes, protectPinnedFacts: true })`.
     - If kept ops > 0: calls `ScribeLogCore.append(log, state, keptOps, { origin: ScribeLogCore.Origin.Story, messages: sceneMessages, recordRead: false })`, replays via `ScribeReplay.run(log, order, null, fingerprints, null, null, messages)`, saves book via `store.saveScribeBook(...)`.
     - Always advances `store.updateScribeBookPassScene(campaignId, Math.max(previousLastBookPassScene, sceneNumber))` (even on clean `(none)` pass).
     - Returns frozen `{ ran: true, sceneNumber, operationsAdded, threadsClosed, threadsOpened, factsEnded, skippedReason: null }`.

4. **`src/engine/TurnEngine.mjs` & `src/server.mjs`:**
   - Optional `bookPassService = null` on `TurnEngine` and `Router` constructors (wired in `WorldsServer.create`).
   - Inside `#executePipeline` post-commit bookkeeping (`#startBookkeeping`):
     - Compute `completedSceneNumber = gateResult.sceneChanged ? nextState.sceneNumber - 1 : null` (only when `postCommitTurns` contains at least one turn in `completedSceneNumber`).
     - Compute `willRunBookPass` when `profile.runsScribe && this.#bookPassService !== null && settings.bookPassInterval > 0 && completedSceneNumber !== null && completedSceneNumber >= 1 && resolvedModels.bookPass.trim().length > 0 && (completedSceneNumber - currentLastBookPassScene) >= settings.bookPassInterval`.
     - Launch background bookkeeping when `willRunPedant || willRunScribe || willRunBookPass`.
     - Run `BookPass` AFTER `Pedant` and AFTER `Scribe` (skipping if aborted or if `Scribe` errored); catch errors into `serverLog` + `turnWarnings` + `bookkeepingStatus.lastError`.

5. **`src/http/Router.mjs`:**
   - Add `POST /api/campaigns/:id/memory/book-pass` to `isLlmRoute`.
   - Enforce `#requireEnsembleCampaign(campaignId)`, `#requireIdleCampaign(campaignId)`, CSRF, optional `{ sceneNumber?: positiveInteger }` body validation.
   - Resolve default `targetSceneNumber`: latest scene `< currentSceneNumber` that has turns, else `currentSceneNumber` if Scene 1 has turns.
   - Determine whether unread turns exist with `seq <= sceneMaxSeq`; check availability for `['bookPass']` plus `'scribe'` if unread turns exist (`includeOverrides: false`).
   - Acquire `#withCampaignLock(campaignId, { exclusive: true })`, await active bookkeeping, run `scribeService.updateMemory({ campaignId, upToSeq: sceneMaxSeq, signal })` if unread turns exist, then `bookPassService.runForScene({ campaignId, sceneNumber: targetSceneNumber, force: true, signal })`, return `200` summary.

### Break-It Tests (Task 4 — `tests/book-pass.test.mjs` + engine/http suites)
- `ScribeLogCore.append` with `recordRead: false` succeeds on already-read turns, does NOT duplicate `log.read`, and `withdrawSources` cleanly withdraws Book Pass operations when a cited turn is deleted or edited.
- `BookPassService` closes open Scribe thread via `CLOSE T3 | reason | #n`, ends stale condition fact, refuses `Change`/`Refine`/`End` targeting a `pinned` fact, enforces `CastNameMatcher` absent-cast guard, skips repair on `(none)` / `<none/>` while still advancing `lastBookPassScene`, and repairs once on garbled output (`BookPassRepair`).
- Auto-trigger in `TurnEngine`: runs AFTER Scribe on scene change when `(completedScene - lastBookPassScene) >= bookPassInterval`; respects `bookPassInterval = 0` (no run) and `bookPassInterval = 2` (runs every 2nd completed scene); skips when `models.bookPass` is blank; skips if Scribe failed; deleting the scene-change turn clamps `lastBookPassScene` back down so the scene re-audits next time it closes.
- Manual `POST /api/campaigns/:id/memory/book-pass`: returns `409` on Solo, `409` while Brain Round is running (`#requireIdleCampaign`), `409` on dead `bookPass` (or dead `scribe` when unread turns exist), runs Scribe up to scene first when unread turns exist, and returns structured summary.

---

## Task 5 — Frontend UI (`ComposerBar`, `ChatView`, `InspectorDrawer`, `GlossaryTab`, `api.mjs`, `app.mjs`, `styles.css`) & Ledger Sync

### Files
- `public/api.mjs`
- `public/components/ComposerBar.mjs`
- `public/components/ChatView.mjs`
- `public/components/InspectorDrawer.mjs`
- `public/components/GlossaryTab.mjs`
- `public/app.mjs`
- `public/styles.css`
- `tests/ui.test.mjs`
- `docs/MAJOR-TASKS-LEDGER.md`
- `docs/RP-TUNING-LEDGER.md`

### Exact Changes

1. **`public/api.mjs`:**
   - `runTurn(campaignId, { text, mode = 'normal', oocNudge = null, continueScene = false, includePlayer = false }, options)`: include `continueScene` and `includePlayer` in body when `continueScene === true`.
   - Add `museSuggestReplies(campaignId, { signal = null } = {})` -> `POST /api/campaigns/:id/muse/replies`.
   - Add `runBookPass(campaignId, { sceneNumber = null, signal = null } = {})` -> `POST /api/campaigns/:id/memory/book-pass`.

2. **`public/components/ComposerBar.mjs` & `public/styles.css`:**
   - Add optional `onSuggestReplies` callback to `ComposerBar` constructor.
   - Add **`Go on...`** button (`id: 'composer-continue-btn'`), **`Include me`** checkbox (`id: 'composer-include-me'`, default unchecked), and **`Suggest a reply`** button (`id: 'composer-suggest-replies-btn'`) in the Composer controls/meta row (phone-first wrapping flex, zero inline styles, all styles in `styles.css`).
   - Clicking **`Go on...`** invokes `onSend({ text: '', mode: 'normal', continueScene: true, includePlayer, oocNudge })` WITHOUT clearing an unsent textarea draft (only clears `oocNudge`).
   - Clicking **`Suggest a reply`** shows immediate busy state (`Drafting...`), calls `onSuggestReplies({ signal })`, renders a compact dismissible tray (`id: 'composer-reply-options'`) showing 1–3 cards (`label`, `text`, **Use** button that loads `option.text` into textarea, focuses it, and closes tray without sending, plus **Refresh** and **Dismiss**). Campaign switch or turn start aborts in-flight suggestion and clears tray.

3. **`public/components/ChatView.mjs` & `public/app.mjs`:**
   - Generalize `ChatView.#isStandaloneEncounterTail` -> `#isStandaloneAssistantTail` matching `turn.mode === 'encounter' || (turn.mode === 'normal' && turn.directorPlan?.continueScene === true)` so Regenerate, Delete, and committed OOC pills work for `Go on...` turns.
   - `ChatView.startStreaming`: skip rendering an optimistic User card when `continueScene === true`.
   - `app.mjs`: generalize `isLastTurnStandaloneEncounter()` -> `isLastTurnStandalone()`; forward `continueScene` & `includePlayer` to `api.runTurn`; preserve unsent textarea draft on `Go on...`; wire `onSuggestReplies`, `onRunBookPass`, and Solo `onMuseSuggest`/`onUseMuse`.

4. **`public/components/InspectorDrawer.mjs` & `public/components/GlossaryTab.mjs`:**
   - `InspectorDrawer.#ModelSlots`: expand to 9 rows (`Director model`, `Narrator model`, `Main character model`, `Recurring character model`, `Scribe model`, `Pedant model`, `Muse model`, `Book pass model`, `Brain round model`).
   - `InspectorDrawer.#SamplingSlotDefaults`: add `pedant`, `muse`, `bookPass` defaults matching `CampaignModelSettings`.
   - Global Settings tab: add **`Book pass interval (scenes)`** numeric input (`id: 'settings-book-pass-interval'`, `min="0"`, `max="50"`, default `1`) with client-side validation and save wiring.
   - Memory tab (Ensemble): add **`Run book pass`** button beside **`Update memory`** (`busyLabel: 'Auditing...'`), inline result alert, and live Memory reload; update Muse empty-state copy to mention hooks or threads.
   - `GlossaryTab.mjs` (Solo campaigns): render compact **Muse** section (`Suggest development`, **Another**, **Use**) under Story Hooks when `campaignType === 'solo'`, reusing `onMuseSuggest` / `onUseMuse`.

5. **Ledger Sync:**
   - Update `docs/MAJOR-TASKS-LEDGER.md` and `docs/RP-TUNING-LEDGER.md` marking `RP #18` Done upon completion.

### Break-It Tests (Task 5 — `tests/ui.test.mjs`)
- Pinned `public/` file list, no inline styles, no raw colors, no emojis audit remains green.
- Settings tab renders all 9 model slots + sampling controls + `Book pass interval (scenes)` validation (`0..50`) and saves cleanly.
- Composer `Go on...` + `Include me` (default OFF -> toggled ON): sends `continueScene: true`, preserves unsent textarea draft, skips optimistic User card, and renders Regenerate & Delete buttons on the committed standalone `Go on...` turn.
- Composer `Suggest a reply`: renders 1–3 cards, clicking **Use** populates textarea and focuses it without calling `runTurn`, clicking **Dismiss** closes tray, switching campaign aborts & clears tray.
- Ensemble Memory tab **Run book pass**: busy state, displays result summary, refreshes book; Solo `GlossaryTab` renders Muse **Suggest development** -> **Use** inserts `@: ...` into composer.

---

## Full Verification Gate (Every Task)
1. `.agents/skills/code-law-audit/scripts/audit-js-diff.mjs` passes with 0 findings on touched files.
2. `node --test tests/*.test.mjs` passes with 0 failures.
3. Fresh adversarial reviewer verifies each task before hand-off.
