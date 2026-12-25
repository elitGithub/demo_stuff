# Degenerate Prose Output Guard & Single-Beat Regeneration — Implementation Plan

**Date:** 2026-12-17  
**Design Spec:** `docs/superpowers/specs/2026-12-17-degenerate-output-guard-and-beat-regenerate-design.md`  
**Status:** Done (Tasks 1–3; Task 1: `4327fc3`, Task 2: `14450e4`, Task 3 commit-ready)

## Ground Rules & Code-Law Checklist (Applies to Every Task)

- Code first, then adversarial tests that try to break it (no TDD).
- Isolated temp/in-memory SQLite databases only (`node --test`); zero access to `local/worlds.sqlite` and zero inline app-bootstrapping scripts.
- One declaration per file; tag-only JSDoc (`@param`, `@returns`, `@throws`, matching `[optional]` brackets) on every touched method/function; braces always; no prose comments; no magic strings/numbers; no single-letter or `_` identifiers; no single-caller private helpers; reject unknown/invalid option keys loudly (`TypeError` / `RangeError`).
- Run `.agents/skills/code-law-audit/scripts/audit-js-diff.mjs` and inspect full `git diff` line by line before reporting back.
- Ledger sync: update `docs/MAJOR-TASKS-LEDGER.md` upon completion of each wave/task (defer touching `MAJOR-TASKS-LEDGER.md` until implementation starts so parallel uncommitted work is not disturbed).

---

## Task 1 — Degenerate Prose Output Guard (`DegenerateOutputDetector`, `DegenerateOutputError`, `ProseRecoveryRunner`, `ReplyLogAction`, `TurnEngine` Prose Wiring)

### Files to Create

1. **`src/openrouter/DegenerateOutputDetector.mjs`**
   - Class `DegenerateOutputDetector` with frozen `Settings`:
     - `Zero: 0`
     - `EmptyText: ''`
     - `MinUntaggedChars: 25`
     - `MaxUntaggedStubWords: 3`
     - `PlaceholderTokenPattern: /^(?:\[[a-z0-9_./:-]{1,40}(?:\s+[a-z0-9_./:-]{1,20}){0,2}\]|<\|?[a-z0-9_./:-]{1,40}\|?>)(?:\s*(?:\[[a-z0-9_./:-]{1,40}(?:\s+[a-z0-9_./:-]{1,20}){0,2}\]|<\|?[a-z0-9_./:-]{1,40}\|?>))*$/i`
     - `XmlReplyTagPattern: /<reply(?:\s|>)/i`
     - `WhitespaceSplitPattern: /\s+/`
     - `Reason: Object.freeze({ EmptyVisibleText: 'empty_visible_text', PlaceholderToken: 'placeholder_token', UntaggedShortStub: 'untagged_short_stub' })`
     - `Types: Object.freeze({ String: 'string', Object: 'object', Boolean: 'boolean' })`
   - Method:
     - `static detect(options = {})`: accepts `{ text?: string, rawText?: string, expectXmlTags?: boolean }`, returns `Object.freeze({ degenerate: boolean, reason: string | null })`.
       1. Non-plain/null `options` -> `{ degenerate: false, reason: null }`.
       2. `trimmedText.length === 0` -> `{ degenerate: true, reason: Reason.EmptyVisibleText }`.
       3. `PlaceholderTokenPattern.test(trimmedText)` -> `{ degenerate: true, reason: Reason.PlaceholderToken }`.
       4. `expectXmlTags === true && !XmlReplyTagPattern.test(normalizedRaw)`: compute `wordCount = trimmedText.split(WhitespaceSplitPattern).length`; if `trimmedText.length < MinUntaggedChars || wordCount <= MaxUntaggedStubWords` -> `{ degenerate: true, reason: Reason.UntaggedShortStub }`.
       5. Otherwise `{ degenerate: false, reason: null }`.

2. **`src/openrouter/DegenerateOutputError.mjs`**
   - Class `DegenerateOutputError extends Error` mirroring `ContentRefusalError`:
     - Frozen `Settings` (`Name: 'DegenerateOutputError'`, `StatusCode: 502`, message fragments, `Types`).
     - Constructor `constructor(options = {})` accepting `{ message?: string | null, stage?: string | null, model?: string | null, reason?: string | null, attemptedModels?: ReadonlyArray<string>, spendIds?: ReadonlyArray<string> }`.
     - Instance fields: `name`, `retryable: false`, `isDegenerateOutput: true`, `statusCode: 502`, `stage`, `model`, `reason`, `attemptedModels` (frozen), `spendIds` (frozen).
     - `static is(error)` -> `boolean`.

3. **`src/openrouter/ProseRecoveryRunner.mjs`**
   - Class `ProseRecoveryRunner` with frozen `Settings`:
     - `RecoveryKind: Object.freeze({ DegenerateRetry: 'degenerate_retry', DegenerateFallback: 'degenerate_fallback' })`
     - Validation error messages, `Zero: 0`, `One: 1`, `EmptyText: ''`, `Types`.
   - Method:
     - `static async run(options = {})`:
       - Accepts `{ refusalPolicy, primaryModel, primarySampling, fallbackModel = null, fallbackSampling = null, expectXmlTags = false, stage, executeAttempt, extractDetection = null, isExtraDegenerate = null, onResetStream = null, onDegenerateRetry = null, signal = null }`.
       - Rejects invalid options/types loudly (`TypeError` / `RangeError`).
       - Step 1: delegates initial execution + safety-refusal routing to `RefusalRouter.run(...)`. Tracks executed attempt models/nonExplicit flags.
       - Step 2: runs `DegenerateOutputDetector.detect(...)` (plus `isExtraDegenerate(result)` if provided, e.g. Ensemble `NarratorBeatSplitter` zero-beat check returning `DegenerateOutputDetector.Settings.Reason.EmptyVisibleText`).
       - If not degenerate -> returns frozen `{ result, spendIds, recovered, recoveryKind, degenerateReason: null, finalModel }`.
       - Step 3 (degenerate recovery, bounded to <= 2 calls):
         - If `routed.result.flushed === true && onResetStream !== null`, awaits `onResetStream({ model: routed.finalModel, reason: firstReason, action: null })`.
         - Computes `routedNonExplicit = routed.recoveryKind === RefusalRouter.Settings.StepKind.RetryNonExplicit`.
         - Builds recovery steps:
           - If `routed.finalModel === normalizedPrimary`:
             1. `{ kind: RecoveryKind.DegenerateRetry, model: normalizedPrimary, sampling: primarySampling, nonExplicit: routedNonExplicit, action: ReplyLogAction.DegenerateRetry }`
             2. If `normalizedFallback !== null`: `{ kind: RecoveryKind.DegenerateFallback, model: normalizedFallback, sampling: fallbackSampling, nonExplicit: false, action: ReplyLogAction.DegenerateFallback }`
           - Else (`RefusalRouter` already fell back to `fallbackModel`):
             1. `{ kind: RecoveryKind.DegenerateRetry, model: routed.finalModel, sampling: fallbackSampling, nonExplicit: false, action: ReplyLogAction.DegenerateRetry }`
         - Loops steps:
           - Checks `AbortError.throwIfAborted(signal)`.
           - Invokes `onDegenerateRetry?.({ stage, model: step.model, action: step.action, reason: lastReason })`.
           - Executes `executeAttempt({ attemptIndex, model: step.model, sampling: step.sampling, nonExplicit: step.nonExplicit, action: step.action })`.
           - On thrown error: rethrows `AbortError`; if `RefusalDetector.isHttpModerationError(error.statusCode ?? null, error.message)` collects `error.spendId` / `error.spendIds`, resets stream if `error.streamFlushed === true`, continues if a distinct-model fallback step remains, else throws `new ContentRefusalError({ stage, reason: RefusalRouter.Settings.HttpModerationReason, attemptedModels, attemptedNonExplicit, spendIds })`; rethrows non-moderation errors.
           - Collects `spendId` from attempt result.
           - Checks `RefusalDetector.detect(...)` first: if refused, resets stream if `attempt.flushed`, continues if a distinct-model fallback step remains, else throws `new ContentRefusalError(...)` with combined `attemptedModels`, `attemptedNonExplicit`, and `spendIds`.
           - Checks `DegenerateOutputDetector.detect(...)` + `isExtraDegenerate`:
             - If clean -> returns frozen `{ result: attempt, spendIds, recovered: true, recoveryKind: step.kind, degenerateReason: firstReason, finalModel: step.model }`.
             - If still degenerate -> resets stream if `attempt.flushed`, updates `lastModel` and `lastReason`, continues.
         - If all steps remain degenerate -> throws `new DegenerateOutputError({ stage, model: lastModel, reason: lastReason, attemptedModels, spendIds })`.

### Files to Modify

4. **`src/openrouter/ReplyLogAction.mjs`**
   - Add `DegenerateRetry: 'degenerate_retry'`, `DegenerateFallback: 'degenerate_fallback'`, `RegenerateBeat: 'regenerate_beat'` to `ReplyLogAction`, `AllValues`, and `label(value)` (`'Degenerate Retry'`, `'Degenerate Fallback'`, `'Regenerate Beat'`).

5. **`src/engine/TurnEngine.mjs`**
   - Import `DegenerateOutputDetector`, `DegenerateOutputError`, `ProseRecoveryRunner`.
   - Add frozen warning/log constants (`LogEvent.ProseDegenerateRetry: 'prose.degenerate_retry'`, recovery warning templates).
   - Extract shared prose runners `#runNarratorProse(...)` and `#runCharacterBrainProse(...)` that:
     - Use `ProseRecoveryRunner.run(...)` instead of calling `RefusalRouter.run(...)` directly.
     - Inside `executeAttempt`, check `RefusalDetector.detect(...)`, `DegenerateOutputDetector.detect(...)`, and (for Ensemble `Narrator`) `NarratorBeatSplitter.parse(...).length === 0`, calling `attemptStreamBuffer.discard()` before returning whenever any fires.
     - Log `this.#serverLog?.warn(LogEvent.ProseDegenerateRetry, { campaignId, stage, speaker, model, action, reason })` in `onDegenerateRetry`.
     - Format recovery warnings for both refusal recoveries and degenerate recoveries (`degenerate_retry` / `degenerate_fallback`).
   - Handle `DegenerateOutputError` in `#executePipeline`'s Narrator and CharacterBrain `catch` blocks identically to `ContentRefusalError`: collect `spendIds`, reset unreset stream output via `beat_reset`, record warning + `failureReasons`, track `lastDegenerateError`, and skip committing the broken beat (`continue`). When `assistantBeats.length === 0`, throw `lastRefusalError ?? lastDegenerateError ?? ZeroBoxesError`.

### Tests (Adversarial) — Task 1

- **New `tests/degenerate-output.test.mjs`:**
  - `DegenerateOutputDetector`:
    - Reproduces exact turn `#160` payload (`"\n[multimodal]"`, `expectXmlTags: true`) -> `PlaceholderToken`.
    - Catches `[image]`, `[audio]`, `[end of turn]`, `<|eot_id|>`, repeated `[multimodal] [image]`, whitespace-only `"\n  \t"`.
    - Catches `<thoughts>She hesitates.</thoughts>Ok.` (`expectXmlTags: true`, missing `<reply>`) -> `UntaggedShortStub`.
    - Catches untagged 1–3 word / `< 25`-char stub (`"Sure."`, `"I nod."`) on `CharacterBrain`.
    - **Negative / non-false-positive proofs:**
      - `<thoughts>She bristles.</thoughts><reply>"No."</reply><next>none</next>` -> `degenerate: false`.
      - `<reply>Yes.</reply>` -> `degenerate: false`.
      - Untagged multi-sentence prose (`>= 25` chars and `> 3` words) -> `degenerate: false`.
      - Prose containing brackets mid-sentence (`He tapped [the cracked rune] and stepped back.`) -> `degenerate: false`.
      - Short Narrator beat (`expectXmlTags: false`, `"The door slams shut."`) -> `degenerate: false`.
  - `ProseRecoveryRunner`:
    - Primary emits `[multimodal]` -> retry 1 on same model (`ReplyLogAction.DegenerateRetry`, `nonExplicit: false`) succeeds -> `recovered: true`, `recoveryKind: 'degenerate_retry'`, both `spendIds` collected.
    - Primary emits `[multimodal]` twice -> falls back to `proseFallback` (`ReplyLogAction.DegenerateFallback`, `nonExplicit: false`) -> succeeds with all 3 `spendIds`.
    - Primary emits `[multimodal]` twice with no `proseFallback` (or fallback also degenerate) -> throws `DegenerateOutputError` (`statusCode: 502`, all `spendIds` attached).
    - Early-flushed output (`flushed: true`, e.g. leading `<` or `"`) triggers `onResetStream` before retrying.
    - Refusal-then-degenerate chain: `FallbackThenNonExplicit` succeeds via `retry_non_explicit`, then returns `[multimodal]` -> degenerate retry preserves `nonExplicit: true`!
    - Degenerate-then-refusal chain: attempt 1 `[multimodal]` -> attempt 2 safety refusal -> falls back to `proseFallback` if configured, else throws `ContentRefusalError` with combined `attemptedModels`, `attemptedNonExplicit`, and `spendIds`.
    - Abort signal cancels between attempts without firing extra calls.
- **Add integration tests in `tests/turn-engine.test.mjs`:**
  - Ensemble turn where Taryn returns `"\n[multimodal]"` on attempt 1 and valid `<thoughts>/<reply>/<next>` on attempt 2: `[multimodal]` is never streamed to `beat_delta`, recovery warning emitted, valid reply committed, `ReplyLog` records `degenerate_retry`.
  - Ensemble turn where Taryn stays degenerate across retry + fallback while Lysandra succeeds: Taryn's `[multimodal]` is NOT committed to DB and NOT passed into Lysandra's `thisTurn`; Lysandra commits with warning.
  - Ensemble turn where ALL speakers stay degenerate -> throws `DegenerateOutputError`, zero turns committed.
  - Ensemble Narrator returning bare `@Guard:` (zero split beats) triggers degenerate retry and recovers cleanly.
- **Verify `ReplyLogReader` tests (`tests/reply-log.test.mjs`):**
  - Confirm `ReplyLogReader` parses and formats `degenerate_retry`, `degenerate_fallback`, and `regenerate_beat` actions cleanly.

---

## Task 2 — Backend Single-Beat Regeneration (`SqliteStore`, `ModelAvailabilityService`, `TurnEngine.regenerateBeat`, `Router`, `WorldsApi`)

### Files to Modify

1. **`src/store/SqliteStore.mjs`**
   - Add `replaceAssistantBeatSegment(options)`:
     ```js
     replaceAssistantBeatSegment({
       campaignId,
       turnId,
       replaceStartIndex,
       replaceCount,
       replacementBeats,
       rawText,
       truncated,
       spendIds = [],
     })
     ```
   - Validates all arguments strictly (`TypeError` / `RangeError`); rejects unknown option keys (`PlainObjectCheck` / explicit key check).
   - Inside `this.#runTransaction(...)`:
     1. Re-verifies `this.getLatestRegenerableTurn(campaignId)?.assistantTurn?.id === turnId` (throws `ConflictError` if stale/raced).
     2. Loads ordered existing beats for `turnId`; validates `replaceStartIndex`, `replaceCount`, `replacementBeats.length >= 1`.
     3. **Single-beat fast path** (`replaceCount === 1 && replacementBeats.length === 1`): updates `speaker_type`, `character_id`, `speaker_name`, `text`, `mind_packet_json` in place on the existing `beat.id`, keeping `seq` and `witness_ids_json`.
     4. **Multi-beat segment path** (Narrator + split walk-ons where beat count changes): reuses original `SpeakerType.Narrator` beat `id` on the first `SpeakerType.Narrator` beat in `replacementBeats`, generates UUIDs for new split beats, preserves untouched beats' `id`, `text`, `witness_ids_json`, `mind_packet_json`, deletes replaced IDs, shifts remaining rows through negative `seq` (`seq = -(finalSeq)`) then positive `seq = finalSeq` to satisfy `UNIQUE(turn_id, seq)`, and inserts new rows.
     5. Updates `turns SET raw_text = ?, truncated = ? WHERE id = ? AND campaign_id = ?`.
     6. Deletes stale findings: `DELETE FROM findings WHERE campaign_id = ? AND turn_id = ?`.
     7. Links `spendIds`: `UPDATE spend_log SET turn_id = ?, campaign_id = COALESCE(campaign_id, ?) WHERE id = ? AND turn_id IS NULL AND (campaign_id = ? OR campaign_id IS NULL)` with `changes !== 1` `RangeError` guard.
     8. Calls `this.#bumpChangeSeq()`.
     9. Returns hydrated `this.getTurn(campaignId, turnId)` (preserving `turns.id` and `sceneImages`).

2. **`src/openrouter/ModelAvailabilityService.mjs`**
   - Add `blockingMessageForModel({ modelId, label })`:
     - Checks `this.#modelCatalog.modelStatus(trimmedModelId) === ModelAvailability.Unserved` for a single resolved model ID (used by `Router` for single-beat regeneration so unrelated character overrides or optional `proseFallback` never false-block).
     - Returns `null` if served/unknown, or formatted `'Refused: <label> uses <modelId>, which no OpenRouter provider serves (checked <checkedAt>). Change it in Settings or the character window.'`.

3. **`src/engine/TurnEngine.mjs`**
   - Extract shared helpers from `#executePipeline` (avoiding any duplicated prompt/context construction):
     - `#buildFlashbackFrame(activeFlashback, location)`
     - `#computeArrivingNonPlayerSet({ preState, nextState, directorPlan, userTurn, playerChar })`
     - `#buildNarratorDirection({ directorPlan, mode, preState, nextState, arrivingNonPlayerSet, preEncounterNpcs, nextEncounterNpcs, oocNudge, isStandaloneContinue, effectiveIncludePlayer, profile })`
     - `#buildNarratorContextPayload(...)` (Ensemble + Solo)
     - `#buildCharacterBrainContext(...)`
     - `#resolveCharacterBeatDirection({ targetBeat, targetIndex, assistantBeats, directorPlan, character, playerName })` (reads `targetBeat.mindPacket?.direction`, then `directorPlan?.responders` by occurrence index, then previous-speaker/player fallback).
     - `#schedulePostTurnBookkeeping(...)` (parameterized to support `skipSceneBreakPasses: true` for beat regeneration).
   - Add `async regenerateBeat(options = {})`:
     - Parameters: `{ campaignId, beatId, signal = null, emit = null }`.
     - Acquires `#acquireLock(campaignId)`, checks signal, awaits `this.abortBookkeeping(campaignId)`.
     - Loads `latestRegenerable = this.#store.getLatestRegenerableTurn(campaignId)`:
       - Missing -> throws `Error` (mapped to `404` by `Router` pre-check).
       - Flashback-exit turn (`directorPlan?.flashbackExit != null`) -> throws `ConflictError(FlashbackExitRegenerateError)`.
       - Missing `preState` -> throws `Error`.
       - Locates `targetIndex` of `beatId` in `assistantTurn.beats` -> missing throws `Error` (`404` in `Router`).
       - Rejects walk-on NPC (`speakerType === Character && characterId === null`) and Player (`speakerType === Player`) beats with `ConflictError` and clear message.
     - Reconstructs `nextState = assistantTurn.sceneStateAfter ?? snapshot.campaign.sceneState`, `activeFlashback = inFlashback ? (preState.flashback ?? nextState.flashback ?? snapshot.campaign.sceneState.flashback ?? null) : null`, `flashbackFrame`, `priorTurns` (`turn.seq < (userTurn ?? assistantTurn).seq`), `timelineTurns`, `currentSceneTurns` (matching `nextState.sceneNumber` and flashback isolation), `scribeState` (cloned + `ScribeLogCore.withdrawSources(previewLog, new Set([assistantTurn.id]))` + `#recoverMissingScenes`), `nextEncounterNpcs`, `inSceneUserTurnLines` / `userTurnText` / `playerNote` (handling standalone vs paired turns and filtering away beats), `arrivingNonPlayerSet`, rules/overrules/glossary/sceneAnchor/clockLine.
     - **Cast beat path (`targetBeat.speakerType === Character && targetBeat.characterId !== null`):**
       - Verifies character exists in `nonArchivedById` (else `ConflictError`).
       - `earlierBoxes = assistantTurn.beats.slice(0, targetIndex).map(...)`.
       - Runs `#runCharacterBrainProse(...)` with `ReplyLogAction.RegenerateBeat`, streaming `beat_delta` (`{ beatIndex: targetIndex, targetBeatId: beatId, ... }`) and `beat_reset` (`{ beatIndex: targetIndex, targetBeatId: beatId }`).
       - Persists via `this.#store.replaceAssistantBeatSegment({ ..., replaceStartIndex: targetIndex, replaceCount: 1, replacementBeats: [{ speakerType: Character, characterId: character.id, speakerName: character.name, text: brainResult.reply, witnessIds: targetBeat.witnessIds, mindPacket: { thoughts: brainResult.thoughts, next: brainResult.next, direction: brainDirection } }], rawText, truncated, spendIds })`.
     - **Narrator beat path (`targetBeat.speakerType === Narrator`):**
       - Computes `firstCastIndex = assistantTurn.beats.findIndex((beat) => beat.speakerType === Character && beat.characterId !== null)` (or `assistantTurn.beats.length`).
       - Runs `#runNarratorProse(...)` with `ReplyLogAction.RegenerateBeat`, `NarratorBeatSplitter` (Ensemble) using `ensembleCastNames`, streaming `beat_delta` with `targetBeatId: beatId` and `beat_reset` with `{ beatIndex: 0, targetBeatId: beatId }`.
       - Persists via `this.#store.replaceAssistantBeatSegment({ ..., replaceStartIndex: 0, replaceCount: firstCastIndex, replacementBeats, rawText, truncated, spendIds })`.
     - Calls `this.#store.reportChangedTurns(campaignId, { turns: [{ seq: updatedAssistantTurn.seq, witnessIds: updatedAssistantTurn.witnessIds }], removed: false })`.
     - Emits `committed` SSE (`{ userTurn, assistantTurn: updatedAssistantTurn, sceneState: nextState, hooks: currentHooks, ...(profile.usesEncounterNpcs ? { encounterNpcs: nextEncounterNpcs } : {}) }`).
     - Schedules background bookkeeping (`skipSceneBreakPasses: true`):
       - **Scribe:** if `profile.runsScribe`, checks `book.lastTurnSeq >= updatedAssistantTurn.seq`:
         - If Scribe model available (or custom provider) and (`lastTurnSeq >= updatedAssistantTurn.seq` or `countTurnsSinceScribe >= scribeInterval`): withdraws `updatedAssistantTurn.id` from persisted Scribe log and sets `willRunScribe = true`.
         - Else if `lastTurnSeq >= updatedAssistantTurn.seq` (model unconfigured): calls `this.#store.markScribeDirty(campaignId)` without stranding a withdrawn turn.
       - **Pedant:** if `!inFlashback && profile.runsPedant && settings.pedantEnabled` and Pedant model available and book has facts/subjects -> sets `willRunPedant = true` (findings were already cleared in `replaceAssistantBeatSegment`).
     - Returns `{ userTurn, assistantTurn: updatedAssistantTurn, sceneState: nextState, hooks: currentHooks, encounterNpcs: nextEncounterNpcs, bookkeepingPending, warnings: turnWarnings }`.

4. **`src/http/Router.mjs`**
   - Add 8-segment route check in `isLlmRoute`:
     `segments.length === 8 && segments[3] === 'turns' && segments[4] === 'latest' && segments[5] === 'beats' && segments[6].length > 0 && segments[7] === 'regenerate'` (using frozen constants in `Router`).
   - Add route handler for `POST /api/campaigns/:id/turns/latest/beats/:beatId/regenerate`:
     - `405` if `method !== 'POST'`.
     - `this.#requireCampaign(campaignId)` (`404`).
     - `await Security.readJsonBody(request, { allowEmpty: true })`.
     - `latestRegenerable = this.#store.getLatestRegenerableTurn(campaignId)` -> `404` if `null`.
     - Reject flashback-exit turn with `409`.
     - Find `targetBeat` by `beatId` in `latestRegenerable.assistantTurn.beats` -> `404` if absent.
     - Reject walk-on NPC beat (`speakerType === Character && characterId === null`), Player beat (`speakerType === Player`), or archived/missing character -> `409`.
     - Resolve target primary model (`composer` slot for Narrator; `character.modelOverride ?? settings.models[tierSlot]` for Cast) and check `this.#modelAvailabilityService?.blockingMessageForModel({ modelId, label })` -> `409` if unserved.
     - `this.#requireIdleCampaign(campaignId)` (`409`).
     - Run `this.#turnEngine.regenerateBeat({ campaignId, beatId, signal, emit })` inside `this.#withCampaignLock(campaignId, { exclusive: true })` and `this.#runSseStream(..., { sendTurnDone: true, campaignId })`.

5. **`public/api.mjs`**
   - Add `async regenerateBeat(campaignId, beatId, { onEvent, signal = null } = {})` calling `this.#openSse('POST', '/api/campaigns/' + encodeURIComponent(campaignId) + '/turns/latest/beats/' + encodeURIComponent(beatId) + '/regenerate', { onEvent, signal })`.

### Tests (Adversarial) — Task 2

- **New `tests/beat-regenerate.test.mjs`:**
  - `SqliteStore.replaceAssistantBeatSegment`:
    - Single Cast beat replacement preserves `turns.id`, `beat.id`, `beat.seq`, `witnessIds`, untouched beats, and attached `scene_images` rows; clears stale `findings` for `turn_id`; links `spend_log` (`WHERE turn_id IS NULL`, rejects already-linked `spendId`); bumps `change_seq`.
    - Narrator segment replacement when beat count changes (`1 -> 3` with newly split walk-ons, and `3 -> 1` collapsing walk-ons back to 1 Narrator beat): no `UNIQUE(turn_id, seq)` violation, Narrator `beat.id` preserved, Cast beats preserved with contiguous `seq`.
    - Rejects stale/non-latest `turnId` with `ConflictError`.
  - `TurnEngine.regenerateBeat`:
    - Multi-beat Ensemble turn (`Narrator` -> `Taryn` -> `Lysandra` -> `Morwen`): regenerating `Taryn` (beat 1) passes `[userTurn, Narrator]` in `thisTurn`, uses `mindPacket.direction`, replaces ONLY `Taryn`, keeps `Lysandra` & `Morwen` verbatim, preserves `scene_images`, calls `reportChangedTurns`, re-runs Pedant (no duplicate findings) and Scribe (withdraws & re-extracts).
    - Same character speaking twice in one turn: regenerating occurrence 2 matches occurrence 2's `mindPacket.direction` / `directorPlan.responders`.
    - Regenerating `Narrator` in Ensemble when walk-on beat precedes OR follows Narrator: replaces entire `[0..firstCastIndex - 1]` prefix while keeping all Cast beats intact, passes `ensembleCastNames` as `blockedSpeakers`.
    - Regenerating Cast beat during an active flashback (and after `Private` flashback exit on a flashback turn) reconstructs `flashbackFrame` from `preState.flashback` + `nextState.location`, skips Pedant, keeps Scribe working.
    - Regenerating on a scene-change turn (`directorPlan.sceneChanged === true`) does NOT hide `inSceneUserTurnLines` from cast.
    - Standalone forced encounter / continue turn (`userTurn === null`) uses `assistantTurn.oocNudge` and empty `userTurnText`.
    - Degenerate `[multimodal]` on `regenerateBeat` triggers retry/fallback; if all attempts stay degenerate, throws `DegenerateOutputError` and leaves existing persisted beat untouched.
    - Unconfigured Scribe model on already-read turn marks Scribe book dirty instead of leaving withdrawn turn missing.
    - Rejects walk-on NPC beat, flashback-exit turn, archived character, and non-latest beat.
- **New `tests/http-beat-regenerate.test.mjs`:**
  - `POST /api/campaigns/:id/turns/latest/beats/:beatId/regenerate`:
    - Streams `phase`, `beat_delta` (with `targetBeatId`), `beat_reset` (on degenerate flush), `committed`, `done`.
    - Returns `405` on GET, `404` on unknown campaign/no regenerable turn/unknown or non-latest `beatId`, `409` on walk-on beat / flashback-exit turn / archived character / unserved target model / busy campaign lock.
    - Verifies unserved *other* character's override or unserved optional `proseFallback` does NOT block regenerating a beat whose own primary model is served.
    - Verifies LLM rate-limiter applies (`isLlmRoute`).

---

## Task 3 — Frontend Per-Beat `Regenerate reply` UI & In-Place Streaming (`ChatView.mjs`, `app.mjs`, `styles.css`)

### Files to Modify

1. **`public/components/ChatView.mjs`**
   - Constructor accepts optional `onRegenerateBeat = null` (`(beatId) => Promise<void>`).
   - Frozen constants:
     - `#RegenerateReplyButtonText = 'Regenerate reply'`
     - `#RegeneratingReplyStatusText = 'Regenerating...'`
     - `#RetryingReplyStatusText = 'Retrying...'`
     - `#TurnHeaderActionsClass = 'turn-header-actions'`
     - `#TurnCardRegeneratingClass = 'turn-card-regenerating'`
     - `#TurnCardReplacingClass = 'turn-card-replacing'`
     - `#BeatRegeneratingStatusClass = 'beat-regenerating-status'`
   - New private state `#regeneratingBeatState`:
     `null | { turnId: string, beatId: string, speakerName: string, phaseText: string, segments: Array<{ beatIndex: number, speakerType: string, speakerName: string, text: string }>, isNarratorSegment: boolean, replacingBeatIds: Set<string> }`.
   - Public methods:
     - `startBeatRegenerating(turnId, beatId, { speakerName, isNarratorSegment = false, replacingBeatIds = [] })` (clears any open inline editor, renders in-place loading state without scrolling away).
     - `updateBeatRegeneratingPhase(phaseText)` (updates status line inside target card).
     - `appendBeatRegeneratingDelta({ beatIndex, speakerType, speakerName, delta })` (updates matching segment in `#regeneratingBeatState.segments` and updates DOM in place).
     - `resetBeatRegenerating()` (clears `segments` and restores `#RetryingReplyStatusText`).
     - `clearBeatRegenerating()` (sets state to `null` and re-renders).
     - `isRegeneratingBeat()` -> `boolean`.
   - Rendering & state guards:
     - `setSceneContext`: guard `this.#streamingState === null && this.#regeneratingBeatState === null`.
     - `render()`:
       - On latest regenerable multi-beat Ensemble turn (`showTurnActions && !hideRegenerate && isEnsemble && beats.length > 1`):
         - For each eligible beat (`beat.id !== null && ((beat.speakerType === 'character' && beat.characterId !== null) || beat.speakerType === 'narrator')`), render `.turn-header-actions` containing `[Regenerate reply] [Edit]` (compact ghost buttons; `aria-label="Regenerate <speakerName> reply"`).
         - Walk-on NPC cards (`characterId === null`) render only `Edit` (no `Regenerate reply`).
         - Single-beat turns (Solo or 1-beat Ensemble) render only `Edit` in header and keep bottom `Regenerate` + `Delete`.
       - When `#regeneratingBeatState !== null`:
         - Target beat card (`beat.id === #regeneratingBeatState.beatId`) gets `.turn-card-regenerating` and renders the live streaming body (phase/loading indicator when `segments.length === 0`, or structured per-segment prose blocks when deltas arrive) — survives `render()` calls triggered by `setCharacters` or `toggleThoughts`.
         - Any beat card with `#regeneratingBeatState.replacingBeatIds.has(beat.id)` gets `.turn-card-replacing`.
         - `showTurnActions` is `false` (hides bottom `Regenerate` / `Delete` bar while busy, matching `#streamingState !== null`).
         - `#createEditButton`, `#createRegenerateReplyButton`, and `#createSceneImageCard` (`isDisabled`) all disable when `#regeneratingBeatState !== null`.

2. **`public/app.mjs`**
   - Wire `onRegenerateBeat: (beatId) => this.#handleRegenerateBeat(beatId)` into `new ChatView(...)`.
   - Add `#handleRegenerateBeat(beatId)`:
     - Guards active campaign, idle state (`!this.#busy`), and locates target beat in latest turn.
     - Computes `isNarratorSegment` and `replacingBeatIds` (`beats[0..firstCastIndex - 1]` excluding `beatId` when target is `narrator`).
     - Uses existing `AbortController` + `this.#composerBar.setBusy(true, { stopLabel: 'Stop' })` + `this.#chatView.setActionBusy(true)` + `this.#chatView.startBeatRegenerating(...)`.
     - Streams `this.#api.regenerateBeat(campaignId, beatId, { onEvent, signal })`:
       - `phase` -> `updateBeatRegeneratingPhase(...)`
       - `beat_delta` -> `appendBeatRegeneratingDelta(...)`
       - `beat_reset` -> `resetBeatRegenerating()`
       - `warning` -> `this.#composerBar.setAlert(warnText, { level: 'warning' })`
       - `committed` -> marks `turnCommitted = true`, clears beat-regenerating state, updates turn in place in `this.#chatView` (preserving all other turns and scene images), calls `this.#applyTurnState(...)`.
       - `done` -> updates state + starts bookkeeping poll or refreshes findings/memory/rulings.
     - Catch/finally: clears beat-regenerating state on abort/error (restoring original beat intact), shows info/error alert in `ComposerBar`, resets busy state.

3. **`public/styles.css`**
   - Add token-based, phone-first styles (no raw colors, reduced-motion respected):
     - `.turn-header-actions` (`display: inline-flex; align-items: center; flex-wrap: wrap; gap: var(--space-1);`)
     - `.turn-card-regenerating` (accent border/highlight using existing `--accent` / `--surface-*` tokens)
     - `.turn-card-replacing` (subtle dimmed opacity for walk-on cards replacing alongside Narrator)
     - `.beat-regenerating-status` (muted inline loading/status cue inside the regenerating card)

### Tests (Adversarial) — Task 3

- **Add UI + `WorldsApp` tests in `tests/ui.test.mjs`:**
  - Multi-beat latest Ensemble turn (`Walk-on`, `Narrator`, `Cast A`, `Cast B`):
    - `Narrator`, `Cast A`, and `Cast B` each render `Regenerate reply` next to `Edit` (with accessible `aria-label`).
    - `Walk-on` card (`characterId: null`) does NOT render `Regenerate reply`.
    - Non-latest turns, player turns, single-beat Solo turns, 1-beat Ensemble turns, and flashback-exit turns do NOT render `Regenerate reply`.
    - Existing bottom `Regenerate` and `Delete` buttons remain intact on the final beat card.
  - Clicking `Regenerate reply` on `Cast A`:
    - Calls `POST /api/campaigns/:id/turns/latest/beats/:beatId/regenerate`.
    - Immediately shows loading state inside `Cast A`'s card, disables `Edit` / `Regenerate reply` / scene-image `Tweak & regenerate`, and hides bottom turn action bar.
    - Streams `beat_delta` into `Cast A`'s card; `beat_reset` clears streamed text and shows `Retrying...`; mid-stream `setCharacters()` / `render()` preserves streamed text instead of wiping it.
    - `committed` updates `Cast A` in place, preserves `Cast B` verbatim and attached scene images, restores buttons.
  - Clicking `Regenerate reply` on `Narrator` when a walk-on beat precedes or follows Narrator marks those walk-on cards with `.turn-card-replacing` and renders multi-segment streaming cleanly.
  - Abort (`Stop`) and SSE `error` restore original beat text cleanly and display info/error alert in `ComposerBar`.

---

## Verification Gate (End-to-End Before Hand-Off)

- Run full `node --test` suite across `universe/worlds/tests/*.test.mjs`.
- Run `.agents/skills/code-law-audit/scripts/audit-js-diff.mjs` (zero hits).
- Scoped adversarial review after each task.
- Update `docs/MAJOR-TASKS-LEDGER.md` upon completion of each task (moving `Single-Box Regeneration` to completed work and noting Degenerate Prose Output Guard).
