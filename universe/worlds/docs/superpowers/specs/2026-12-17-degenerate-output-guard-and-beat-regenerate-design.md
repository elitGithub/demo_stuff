# Degenerate Prose Output Guard & Single-Beat Regeneration — Design

**Date:** 2026-12-17  
**Demo:** `universe/worlds`  
**Status:** Builder-reviewed (pending operator approval)

## 1. Problem & Goals

1. **Degenerate prose glitch leak (observed on turn `#160`, *Finally Unsealed*):** `google/gemini-3.8-flash` returned `status: "ok"`, `finishReason: "stop"`, `completionTokens: 2`, and literal raw text `"\n[multimodal]"` for Taryn Greymark. Because `CharacterBrain.reply` falls back to untagged raw text and `RefusalDetector` only checks safety refusals, `[multimodal]` was committed to the transcript and fed to subsequent speakers.
2. **Single-beat regeneration (`Single-Box Regeneration` in `MAJOR-TASKS-LEDGER.md`):** On a multi-beat latest turn, the operator currently has to regenerate the entire turn (throwing away other speakers' beats and re-running Director) when only one reply needs rerolling.

## 2. Locked Operator Decisions

| Fork | Decision |
| --- | --- |
| **Fork 1 — Degenerate detection scope & rules** | **Option A:** Guard prose stages (`CharacterBrain` and `Narrator`) for (1) empty/whitespace visible text, (2) bracketed/angle-bracketed control/placeholder tokens with no prose (e.g. `[multimodal]`, `[image]`, `[audio]`, `[end]`, `<|eot_id|>`), and (3) on `CharacterBrain` only, untagged ultra-short stubs (raw output has no `<reply>` tag AND visible text is `< 25` chars or `<= 3` words). |
| **Fork 2 — Degenerate recovery flow** | **Option A:** Discard buffered stream (or emit `beat_reset` if flushed) -> 1 same-model retry with normal sampling (no non-explicit toning) -> 1 `proseFallback` retry if configured and distinct -> fail cleanly without committing garbage. Log retry/fallback actions and emit a non-blocking turn warning on recovery. |
| **Fork 3 — Beat-regenerate turn scope** | **Option A:** Latest regenerable assistant turn only (excludes opening turn and flashback-exit summary turns). |
| **Fork 4 — Later beats in a multi-beat turn** | **Option A:** Replace only the targeted beat in place; keep later beats intact and re-run Pedant/Scribe bookkeeping on the updated turn. |
| **Fork 5 — Eligible beat types & UI placement** | **Option A:** Cast (`CharacterBrain`, `characterId !== null`) beats and the Narrator beat (`speakerType === 'narrator'`) on multi-beat latest turns get a compact `Regenerate reply` button next to `Edit`. Regenerating Narrator replaces its Narrator-owned segment (Narrator + any walk-on NPC beats split from that Narrator call) while keeping Cast beats intact. Walk-on NPC beats (`characterId === null`) have no standalone button. Single-beat turns keep only the existing bottom turn-level `Regenerate` button. |

## 3. Shared-Contract Matrix (Producer -> Consumer -> Persistence/Migration -> Templates/Importers/UI -> Verification)

| Contract Seam | Producer | Consumer | Persistence / Migration | Templates / Importers / UI | Verification |
| --- | --- | --- | --- | --- | --- |
| **Degenerate prose detection & recovery** | `DegenerateOutputDetector`, `DegenerateOutputError`, `ProseRecoveryRunner` (`src/openrouter/`), `ReplyLogAction` (`degenerate_retry`, `degenerate_fallback`) | `TurnEngine` (`Narrator` + `CharacterBrain` in `runTurn`, `regenerateLastTurn`, `regenerateBeat`), `ReplyLogReader` (dynamic enum lookup via `ReplyLogAction`) | No DB schema migration. Failed attempts still link `spend_log.turn_id` when the turn commits (or stay logged as unlinked spend on total failure). | No template/importer changes. `ChatView` never displays buffered glitches (`RefusalStreamBuffer.discard()`); if flushed, `beat_reset` clears the card; `ComposerBar` displays recovery warning via existing `warning` SSE event. | Unit tests in `tests/degenerate-output.test.mjs`; engine integration tests in `tests/turn-engine.test.mjs` (both `CharacterBrain` and `Narrator`, same-model recovery, fallback recovery, total failure non-commit, valid short `<reply>` non-false-positive). |
| **Single-beat regeneration API & SSE stream** | `Router` (`POST /api/campaigns/:id/turns/latest/beats/:beatId/regenerate`), `TurnEngine.regenerateBeat`, `ReplyLogAction.RegenerateBeat` (`regenerate_beat`) | `WorldsApi.regenerateBeat` (`public/api.mjs`), `WorldsApp` (`public/app.mjs`), `ChatView` (`public/components/ChatView.mjs`), `ReplyLogReader` | `SqliteStore.replaceAssistantBeatSegment` updates `beats`, `turns.raw_text`, `turns.truncated`, deletes stale `findings` for `turn_id`, links `spend_log.turn_id` (`WHERE turn_id IS NULL`), preserves `turns.id` (keeping `scene_images` intact), calls `#bumpChangeSeq()` inside `#runTransaction`, and `TurnEngine` calls `reportChangedTurns`. Zero schema migration. | `ChatView` renders `Regenerate reply` next to `Edit` on eligible Cast/Narrator cards of multi-beat latest turns; streams in place inside the target card (surviving re-renders, disabling conflicting buttons) with loading state & `Stop` abort support; preserves untouched beats and scene images. | Store unit tests (`tests/sqlite-store.test.mjs`), engine tests (`tests/beat-regenerate.test.mjs`), HTTP SSE + auth/lock/404/409 tests (`tests/http-beat-regenerate.test.mjs`), UI + `WorldsApp` tests (`tests/ui.test.mjs`). |
| **Beat eligibility contract** | `TurnEngine` / `Router` (`speakerType === 'narrator' || (speakerType === 'character' && characterId !== null)` on latest regenerable non-flashback-exit assistant turn) | `Router` (404/409 enforcement), `ChatView` (renders `Regenerate reply` only when `showTurnActions && !hideRegenerate && isEnsemble && beats.length > 1` and beat is eligible) | Uses existing `turns.director_plan_json`, `turns.scene_state_before_json`, `beats.speaker_type`, `beats.character_id`. | Walk-on NPC cards (`characterId === null`), player cards, single-beat turns, non-latest turns, and flashback-exit turns never render `Regenerate reply`. | HTTP 409 tests for walk-on/player/flashback-exit/archived character + UI rendering matrix assertions. |

---

## 4. Part 1 — Degenerate Prose Output Guard

### 4.1 `src/openrouter/DegenerateOutputDetector.mjs`

Pure static detector mirroring `RefusalDetector`:

```js
DegenerateOutputDetector.detect({ text, rawText, expectXmlTags })
// -> Readonly<{ degenerate: boolean, reason: string | null }>
```

Frozen `Settings`:
- `Reason`:
  - `EmptyVisibleText: 'empty_visible_text'`
  - `PlaceholderToken: 'placeholder_token'`
  - `UntaggedShortStub: 'untagged_short_stub'`
- `MinUntaggedChars: 25`
- `MaxUntaggedStubWords: 3`
- `PlaceholderTokenPattern: /^(?:\[[a-z0-9_./:-]{1,40}(?:\s+[a-z0-9_./:-]{1,20}){0,2}\]|<\|?[a-z0-9_./:-]{1,40}\|?>)(?:\s*(?:\[[a-z0-9_./:-]{1,40}(?:\s+[a-z0-9_./:-]{1,20}){0,2}\]|<\|?[a-z0-9_./:-]{1,40}\|?>))*$/i`
- `XmlReplyTagPattern: /<reply(?:\s|>)/i`
- `WhitespaceSplitPattern: /\s+/`

Detection order:
1. Normalize `trimmedText = (typeof text === 'string' ? text : '').trim()`, `normalizedRaw = typeof rawText === 'string' ? rawText : ''`.
2. If `trimmedText.length === 0` -> `{ degenerate: true, reason: EmptyVisibleText }`.
3. If `PlaceholderTokenPattern.test(trimmedText)` -> `{ degenerate: true, reason: PlaceholderToken }`.
   - Matches `[multimodal]`, `[image]`, `[audio]`, `[end]`, `[redacted]`, `[end of turn]`, `<|eot_id|>`, `<multimodal>`, or repeated placeholder tokens.
   - Does NOT match quoted dialogue (`"No."`), `*actions*`, or prose sentences containing brackets alongside prose.
4. If `expectXmlTags === true` and `!XmlReplyTagPattern.test(normalizedRaw)`:
   - Compute `wordCount = trimmedText.split(WhitespaceSplitPattern).length`.
   - If `trimmedText.length < MinUntaggedChars || wordCount <= MaxUntaggedStubWords` -> `{ degenerate: true, reason: UntaggedShortStub }`.
   - Valid short in-character replies wrapped in `<reply>"No."</reply>` contain `<reply>` in `rawText`, so they pass cleanly.
   - Broken outputs that emit `<thoughts>...</thoughts>Ok.` without `<reply>` are caught because `<reply>` is absent and `"Ok."` is `< 25` chars / `<= 3` words.
   - Full untagged multi-sentence prose (`>= 25` chars and `> 3` words) passes cleanly.
5. Otherwise -> `{ degenerate: false, reason: null }`.

### 4.2 `src/openrouter/DegenerateOutputError.mjs`

Dedicated error class matching `ContentRefusalError`:
- Properties: `stage`, `model`, `reason`, `spendIds` (frozen string array), `statusCode: 502`.
- Static type guard `DegenerateOutputError.is(value)`.
- Message format: `Model <model> returned malformed output (<reason>).`

### 4.3 `src/openrouter/ReplyLogAction.mjs`

Add three frozen actions to `ReplyLogAction`, `AllValues`, and `label(value)`:
- `DegenerateRetry: 'degenerate_retry'` -> `'Degenerate Retry'`
- `DegenerateFallback: 'degenerate_fallback'` -> `'Degenerate Fallback'`
- `RegenerateBeat: 'regenerate_beat'` -> `'Regenerate Beat'`

### 4.4 `src/openrouter/ProseRecoveryRunner.mjs`

Wraps `RefusalRouter.run` so refusal handling and degenerate-output recovery compose cleanly without infinite loops or duplicated logic across `Narrator`, `CharacterBrain`, and `regenerateBeat`.

```js
await ProseRecoveryRunner.run({
  refusalPolicy,
  primaryModel,
  primarySampling,
  fallbackModel,
  fallbackSampling,
  expectXmlTags,
  stage,
  executeAttempt,     // ({ attemptIndex, model, sampling, nonExplicit, action }) => Promise<AttemptResult>
  extractDetection,   // optional; defaults to { text, rawText, refusalText, finishReason, expectXmlTags }
  onResetStream,      // async ({ model, reason, action }) => void (called when a failed attempt had flushed)
  onDegenerateRetry,  // optional hook for ServerLog.warn
  signal,
});
```

Execution flow:
1. Run `RefusalRouter.run(...)` with `primaryModel`, `primarySampling`, `fallbackModel`, `fallbackSampling`, `policy: refusalPolicy`, `expectXmlTags`, `stage`, `onResetStream`, `signal`.
   - Inside `executeAttempt`, callers check `RefusalDetector.detect(...)` first, then `DegenerateOutputDetector.detect(...)` (and for Ensemble `Narrator`, `NarratorBeatSplitter.parse(...).length === 0`) when not refused; if **any** fires, call `attemptStreamBuffer.discard()` so buffered tokens like `[multimodal]` never flush to SSE.
2. Inspect `routed.result` with `DegenerateOutputDetector.detect(...)` (plus Ensemble zero-beat check).
   - If `degenerate === false`: return `{ result: routed.result, spendIds: routed.spendIds, recovered: routed.recovered, recoveryKind: routed.recoveryKind, degenerateReason: null, finalModel: routed.finalModel }`.
3. Otherwise (`degenerate === true`):
   - Record `firstReason = detection.reason`.
   - If `routed.result.flushed === true` and `onResetStream !== null`, call `await onResetStream(...)` (clearing any output that flushed early on `<`, `"`, or `> 160` chars).
   - Collect `routed.spendIds` and track `attemptedModels` / `attemptedNonExplicit` starting from `RefusalRouter`'s executed steps.
   - Preserve `routedNonExplicit = routed.recoveryKind === RefusalRouter.Settings.StepKind.RetryNonExplicit` so a retry on a model that only passed safety via `nonExplicit: true` keeps `nonExplicit: true`.
   - Build bounded recovery steps (at most 2 extra calls):
     - If `routed.finalModel === normalizedPrimary`:
       1. `{ kind: 'degenerate_retry', model: normalizedPrimary, sampling: primarySampling, nonExplicit: routedNonExplicit, action: ReplyLogAction.DegenerateRetry }`
       2. If `normalizedFallback !== null`: `{ kind: 'degenerate_fallback', model: normalizedFallback, sampling: fallbackSampling, nonExplicit: false, action: ReplyLogAction.DegenerateFallback }`
     - Else (`RefusalRouter` already fell back to `fallbackModel` and `fallbackModel` returned degenerate output):
       1. `{ kind: 'degenerate_retry', model: routed.finalModel, sampling: fallbackSampling, nonExplicit: false, action: ReplyLogAction.DegenerateRetry }`
   - For each recovery step:
     - Check abort signal (`AbortError.throwIfAborted(signal)`).
     - Call `onDegenerateRetry?.({ stage, model: step.model, action: step.action, reason: lastReason })`.
     - Run `executeAttempt({ attemptIndex: nextAttemptIndex, model: step.model, sampling: step.sampling, nonExplicit: step.nonExplicit, action: step.action })`.
     - If `executeAttempt` throws an HTTP moderation error (detected via `RefusalDetector.isHttpModerationError`), collect `error.spendId` / `error.spendIds`, call `onResetStream` if `error.streamFlushed === true`, and if a fallback step on a different model remains continue to it; otherwise throw `ContentRefusalError` with the combined `attemptedModels`, `attemptedNonExplicit`, and `spendIds`.
     - Collect `spendId` from the attempt result.
     - Check `RefusalDetector.detect(...)` first:
       - If refused: if `attempt.flushed` call `onResetStream`; if a fallback step remains on a different model, continue to it; otherwise throw `ContentRefusalError` with combined `attemptedModels`, `attemptedNonExplicit`, and `spendIds`.
     - Check `DegenerateOutputDetector.detect(...)` (plus Ensemble zero-beat check):
       - If NOT degenerate: return `{ result: attempt, spendIds, recovered: true, recoveryKind: step.kind, degenerateReason: firstReason, finalModel: step.model }`.
       - If STILL degenerate: if `attempt.flushed` call `onResetStream`; update `lastModel` and `lastReason`; continue.
   - If all steps remain degenerate: throw `new DegenerateOutputError({ stage, model: lastModel, reason: lastReason, spendIds })`.

### 4.5 `TurnEngine` Integration for Degenerate Guard

- Extract shared prose-execution helpers in `TurnEngine` (`#executeNarratorAttempt` and `#executeCharacterBrainAttempt`) used by both `#executePipeline` and `regenerateBeat` — zero duplicate Narrator/CharacterBrain execution code.
- When `ProseRecoveryRunner` returns `recovered === true`:
  - Format warning for `degenerate_retry` (`"<Speaker> returned malformed output; recovered on retry."`) or `degenerate_fallback` (`"<Speaker> returned malformed output; recovered via fallback model <model>."`), push to `turnWarnings`, and emit SSE `warning`.
  - Log `ServerLog.warn('prose.degenerate_retry', { campaignId, stage, speaker, model, action, reason })` when retry fires.
- When `ProseRecoveryRunner` throws `DegenerateOutputError`:
  - Collect `error.spendIds` into `collectedSpendIds`.
  - If `hasUnresetOutput` is true, emit `beat_reset`.
  - In `#executePipeline` (`runTurn` / `regenerateLastTurn`): record warning + `failureReasons` and skip committing that broken beat (`continue`). If zero valid beats survive (`assistantBeats.length === 0`), throw `lastDegenerateError` / `ZeroBoxesMessage` so nothing commits.
  - In `regenerateBeat`: rethrow `DegenerateOutputError` so the SSE emits `error` and the existing persisted beat stays untouched.
- Note on `NarratorBeatSplitter` in Ensemble:
  - Both `executeAttempt` (to discard `attemptStreamBuffer` before flush) and `extractDetection` check `DegenerateOutputDetector.detect({ text: rawNarratorResult.narration, rawText: rawNarratorResult.raw, expectXmlTags: false })` AND verify `NarratorBeatSplitter.parse(rawNarratorResult.narration, ...).length > 0`; if `parse` yields zero beats (e.g. a bare `@Walkon:` header with no body), treat as `EmptyVisibleText` degenerate so recovery triggers (and if flushed, `onResetStream` emits `beat_reset`).
  - Note: `Narrator.stripStrayTagLines` strips standalone `<...>` lines like `"<|eot_id|>"` to `""`, which is caught as `EmptyVisibleText` and triggers the same recovery path.
  - Note: mid-stream transport failures in `OpenRouterClient.stream` already persist unlinked spend rows; `OpenRouterClient.mjs` does not need to be modified for this feature.

---

## 5. Part 2 — Single-Beat Regeneration

### 5.1 Eligibility & Segment Boundaries

A beat regeneration request `(campaignId, beatId)` is valid iff:
1. `latestRegenerable = store.getLatestRegenerableTurn(campaignId)` is non-null.
2. `latestRegenerable.assistantTurn` is NOT a flashback-exit summary turn (`assistantTurn.directorPlan?.flashbackExit == null`).
3. `preState = isStandalone ? assistantTurn.sceneStateBefore : (assistantTurn.sceneStateBefore ?? userTurn.sceneStateBefore)` is a non-null object.
4. `beatId` matches a beat at index `targetIndex` in `assistantTurn.beats`.
5. `targetBeat` is either:
   - **Cast beat:** `targetBeat.speakerType === SpeakerType.Character && targetBeat.characterId !== null` (and the character still exists and is not archived; otherwise `409 Conflict`).
   - **Narrator beat:** `targetBeat.speakerType === SpeakerType.Narrator`.
   - Walk-on NPC beats (`speakerType === 'character' && characterId === null`) and Player beats (`speakerType === 'player'`) are rejected with `409 Conflict`.

**Narrator-owned segment boundary:**
In `TurnEngine.#executePipeline`, `Narrator` runs at most once per turn before the `CharacterBrain` loop. All beats produced by `Narrator` (the `narrator` beat plus any walk-on NPC beats split via `NarratorBeatSplitter`) form a contiguous prefix `beats[0 .. firstCastIndex - 1]` (where `firstCastIndex` is the index of the first beat with `characterId !== null`, or `beats.length` if no cast beats exist).
- Regenerating a **Cast beat** at `targetIndex`: `replaceStartIndex = targetIndex`, `replaceCount = 1`.
- Regenerating a **Narrator beat**: `replaceStartIndex = 0`, `replaceCount = firstCastIndex` (replaces the Narrator + its split walk-on NPC beats while preserving every Cast beat at `firstCastIndex..` untouched!).

### 5.2 Persistence (`SqliteStore.replaceAssistantBeatSegment`)

New atomic transactional method on `SqliteStore`:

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
// -> updated hydrated assistantTurn (with beats & preserved sceneImages)
```

Behavior inside `#runTransaction`:
1. Re-verify `getLatestRegenerableTurn(campaignId)?.assistantTurn?.id === turnId` (throws `ConflictError` if another turn landed concurrently).
2. Load existing ordered beats for `turnId` and validate `replaceStartIndex >= 0`, `replaceCount >= 1`, `replaceStartIndex + replaceCount <= existingBeats.length`, `replacementBeats.length >= 1`.
3. **Single-beat in-place fast path (`replaceCount === 1 && replacementBeats.length === 1`):**
   - Preserve `existingBeat.id`, `existingBeat.seq`, `existingBeat.witnessIds`.
   - `UPDATE beats SET speaker_type = ?, character_id = ?, speaker_name = ?, text = ?, mind_packet_json = ? WHERE id = ? AND turn_id = ?`.
4. **Segment replacement path (Narrator segment whose split beat count may change):**
   - Build the final ordered beat list: `[...prefix, ...newSegment, ...suffix]`.
   - Reuse the original `narrator` beat's `id` on the first `SpeakerType.Narrator` beat in `newSegment` (so DOM `data-beat-id` and any references stay stable), generate fresh UUIDs for newly split walk-ons, and keep every untouched beat's exact `id`, `witnessIds`, and `mindPacket`.
   - Delete replaced rows from `beats WHERE turn_id = ? AND id IN (...)`.
   - Shift remaining rows' `seq` safely (two-pass negative `seq = -(newSeq)` then `seq = newSeq`, avoiding `UNIQUE(turn_id, seq)` collisions) and insert new rows at their final `seq`.
5. Update `turns`: `UPDATE turns SET raw_text = ?, truncated = ? WHERE id = ? AND campaign_id = ?`.
6. Clear stale Pedant findings for this turn: `DELETE FROM findings WHERE campaign_id = ? AND turn_id = ?` (so re-running `PedantService.checkTurn` on the same `turn_id` never leaves stale findings or duplicates untouched-beat findings).
7. Link `spendIds` matching `#storeAssistantTurn`: `UPDATE spend_log SET turn_id = ?, campaign_id = COALESCE(campaign_id, ?) WHERE id = ? AND turn_id IS NULL AND (campaign_id = ? OR campaign_id IS NULL)` and throw `RangeError` if `changes !== 1`.
8. Call `this.#bumpChangeSeq()` inside `this.#runTransaction(...)` (updating `sync_meta` atomically and firing `#notifyChange()` post-commit so R2 auto-sync schedules a push).
9. Return `this.getTurn(campaignId, turnId)`.

**Preserved invariants:**
- `turns.id` never changes -> `scene_images` (`ON DELETE CASCADE`) remain attached!
- `turns.scene_state_before_json`, `turns.scene_state_after_json`, `turns.director_plan_json`, `turns.encounter_npcs_before_json`, `turns.hooks_before_json` remain intact!
- Untouched beats keep their exact `id`, `text`, `mind_packet_json`, and `witness_ids_json`!

### 5.3 Engine (`TurnEngine.regenerateBeat`)

```js
async regenerateBeat({ campaignId, beatId, signal = null, emit = null })
```

Step-by-step:
1. Acquire `#acquireLock(campaignId)`, validate options/signal/emit, `await this.abortBookkeeping(campaignId)`.
2. Load `latestRegenerable`, verify eligibility (Section 5.1), load `snapshot = this.#loadCampaignSnapshot(campaignId)` and `profile`.
3. Reconstruct turn context **without calling Director**:
   - `nextState = assistantTurn.sceneStateAfter ?? snapshot.campaign.sceneState` (preserving the scene state this turn already settled into; no clock/scene/encounter/hook mutation).
   - `preState = isStandalone ? assistantTurn.sceneStateBefore : (assistantTurn.sceneStateBefore ?? userTurn.sceneStateBefore)`.
   - `directorPlan = assistantTurn.directorPlan` (nullable-safe).
   - `inFlashback = assistantTurn.flashbackId !== null`.
   - `activeFlashback = inFlashback ? (preState.flashback ?? nextState.flashback ?? snapshot.campaign.sceneState.flashback ?? null) : null`; build `flashbackFrame` via existing `TurnEngine` helper using `nextState.location` when `activeFlashback !== null` (preserving flashback context even after a `Private` flashback exited via `restoreSuspendedFlashback`).
   - `priorTurns`: all turns with `turn.seq < (userTurn ?? assistantTurn).seq`.
   - `timelineTurns` & `currentSceneTurns`: filtered identically to `#executePipeline` (same flashback isolation + `sceneNumber === nextState.sceneNumber`, computing `firstCurrentSceneSeq` from `currentSceneTurns`).
   - `scribeState`: if `profile.runsScribe`, clone Scribe log, withdraw `assistantTurn.id` via `ScribeLogCore.withdrawSources`, and run `#recoverMissingScenes` (so the regenerated beat never sees facts extracted from its own superseded text).
   - `nextEncounterNpcs = profile.usesEncounterNpcs ? this.#store.listAllEncounterNpcs(campaignId) : []`.
   - `inSceneUserTurnLines`, `userTurnText`, `playerNote`:
     - On standalone turns (`userTurn === null`): `inSceneUserTurnLines = []`, `userTurnText = ''`, `playerNote = assistantTurn.oocNudge ?? ''`.
     - On paired turns: filter out away beats via `PlayerMessageReader.isAwayStoredBeat(userTurn, beat)`, format via `SpeakerLabel.line(beat, userTurn.role, false)`, and read `playerNote = userTurn.oocNudge ?? ''`.
   - `arrivingNonPlayerSet`: computed via the same shared helper as `#executePipeline` — compare `nextParticipantSet` (`nextState.presentIds` + `nextState.remoteIds`) against `preParticipantSet` (`preState.presentIds` + `preState.remoteIds`), clear when `directorPlan?.sceneChanged === true`, and exclude `autoJoinedCastIds` (cast beats in `userTurn` when `userTurn` has a player beat) and `playerChar.id`.
   - `styleText`, `sceneAnchor`, `clockLine`, `hasSceneFacts`, `ruleLines`, `overruleLines`, `glossaryEntries`, `presentSubjectIds`, `remoteSubjectIds`, `sliceScene`, `turnsById`: built using the exact same shared helpers extracted from `#executePipeline`.
   - `turnLogContext`: `{ runId: randomUUID(), turnSeq: assistantTurn.seq, action: ReplyLogAction.RegenerateBeat, campaignTitle: snapshot.campaign.title }`.
4. **If target is a Cast (`CharacterBrain`) beat at `targetIndex`:**
   - Look up `character = nonArchivedById.get(targetBeat.characterId)` (throw `ConflictError` if archived/missing).
   - `earlierBoxes = assistantTurn.beats.slice(0, targetIndex).map((beat) => SpeakerLabel.line(beat, TurnRole.Assistant, false))`.
   - `characterThisTurn`: `arrivingNonPlayerSet.has(character.id) ? earlierBoxes : [...inSceneUserTurnLines, ...earlierBoxes]`.
   - `brainDirection`:
     1. First check `targetBeat.mindPacket?.direction` (`{ reacting, beatGoal }` — the exact persisted shape written by `TurnEngine`).
     2. Next match `directorPlan?.responders` by `characterId` / `slug` (counting occurrence index among same-character beats up to `targetIndex`).
     3. Fallback (e.g. `<next>` handoff beat or missing `directorPlan`): `{ reacting: targetIndex > 0 ? assistantTurn.beats[targetIndex - 1].speakerName : (playerName || CharacterBrain.Settings.DefaultPlayerReference), beatGoal: '' }`.
   - `speakerCount`: count of cast beats (`characterId !== null`) in `assistantTurn.beats` (min `1`).
   - Emit SSE `phase` (`{ phase: 'replying', name: character.name, slug: character.slug, targetBeatId: beatId }`).
   - Run `#executeCharacterBrainAttempt` (via `ProseRecoveryRunner`), streaming `beat_delta` with `targetBeatId: beatId` and `beatIndex: targetIndex` (and `beat_reset` with `{ beatIndex: targetIndex, targetBeatId: beatId }` on reset).
   - Persist via `store.replaceAssistantBeatSegment` (`replaceStartIndex: targetIndex, replaceCount: 1`), preserving `targetBeat.witnessIds` and setting `mindPacket: { thoughts, next, direction: brainDirection }`.
5. **If target is a Narrator beat:**
   - Compute `firstCastIndex = assistantTurn.beats.findIndex((beat) => beat.speakerType === SpeakerType.Character && beat.characterId !== null)` (or `assistantTurn.beats.length` if none).
   - Reconstruct full `narratorDirection` via shared helper extracted from `#executePipeline` (incorporating `directorPlan.narratorDirective`, `encounterBrief`, `situation`, `forcedRelation`, `style`, `continueScene`, `includePlayer`, `arrivingNonPlayerSet`, `encounterAccepted`, encounter NPC changes between `encounterNpcsBefore` and `nextEncounterNpcs`, `walkOnDirections`, `EnsembleQuietRoomNote`, and `oocNudge`).
   - For Ensemble (`profile.usesCharacterBrains`): build `ensembleCastNames` (passed as `NarratorBeatSplitter` `blockedSpeakers`) and `ensembleStageCastNames`, plus `ensembleHasCastResponders = firstCastIndex < assistantTurn.beats.length`.
   - For Solo (`!profile.usesCharacterBrains`, allowed via API): build `playerSummary`, `playerVoiceText`, `sceneStateText`, and `soloGlossaryHaystack` via shared helper.
   - Emit SSE `phase` (`{ phase: 'narrating', targetBeatId: beatId }`).
   - Run `#executeNarratorAttempt` (via `ProseRecoveryRunner`, with `NarratorBeatSplitter` when `profile.usesCharacterBrains`), streaming `beat_delta` with `targetBeatId: beatId` (and `beat_reset` with `{ beatIndex: 0, targetBeatId: beatId }` on reset).
   - Persist via `store.replaceAssistantBeatSegment` (`replaceStartIndex: 0, replaceCount: firstCastIndex`), preserving `witnessIds` from `assistantTurn.witnessIds`.
6. **Invalidate brain state, emit `committed` SSE & schedule background bookkeeping:**
   - Call `this.#store.reportChangedTurns(campaignId, { turns: [{ seq: updatedAssistantTurn.seq, witnessIds: updatedAssistantTurn.witnessIds }], removed: false })` (matching `TurnEngine.editTurn`, flagging `card_entries.needs_review`, stale `brain_summaries`, `brain_round_characters`, and interrupting active `brain_rounds`).
   - Emit `committed` with `{ userTurn, assistantTurn: updatedAssistantTurn, sceneState: nextState, hooks: currentHooks, ...(profile.usesEncounterNpcs ? { encounterNpcs: nextEncounterNpcs } : {}) }`.
   - Scribe bookkeeping (`profile.runsScribe` — runs in normal play and flashbacks, matching `#executePipeline`): check whether the persisted Scribe book already processed `assistantTurn.seq` (`lastTurnSeq >= assistantTurn.seq`).
     - If Scribe model is available (or custom provider) and Scribe had already processed `assistantTurn.seq` (or `countTurnsSinceScribe >= scribeInterval`): withdraw `assistantTurn.id` from the persisted Scribe log and set `willRunScribe = true` so background Scribe re-extracts facts from the updated turn.
     - If Scribe had processed `assistantTurn.seq` but the Scribe model is currently unconfigured: mark the Scribe book dirty instead of stranding a withdrawn turn with no re-read.
   - Pedant bookkeeping: if `!inFlashback && profile.runsPedant && settings.pedantEnabled` and Pedant model is available and book has facts/subjects, set `willRunPedant = true` (stale findings for `turn_id` were already cleared atomically in step 5.2, preventing stale or duplicate findings).
   - Do **not** re-run scene-break `BookPass` or `BrainRound` (scene number did not change).
   - Return `{ userTurn, assistantTurn: updatedAssistantTurn, sceneState: nextState, hooks: currentHooks, encounterNpcs: nextEncounterNpcs, bookkeepingPending, warnings: turnWarnings }`.

### 5.4 HTTP Route & Client API

**Route (`src/http/Router.mjs`):**
- `POST /api/campaigns/:id/turns/latest/beats/:beatId/regenerate` (8 path segments: `segments.length === 8 && segments[3] === 'turns' && segments[4] === 'latest' && segments[5] === 'beats' && segments[6].length > 0 && segments[7] === 'regenerate'`).
- Registered in `isLlmRoute` (rate-limited as LLM route).
- Validation before SSE headers open (so failures return proper JSON HTTP status codes):
  - `405` on non-`POST`.
  - `404` if campaign not found, no latest regenerable turn, or `beatId` not found on `latestRegenerable.assistantTurn`.
  - `await Security.readJsonBody(request, { allowEmpty: true })` (accepts empty body or `{}` consistently with `turns/regenerate`).
  - `409` if flashback-exit turn, walk-on NPC beat, player beat, or archived/deleted cast character.
  - Targeted model availability check via `ModelAvailabilityService.blockingMessageForModel({ modelId, label })` (checking ONLY the single resolved primary model for the target beat — `settings.models.composer` for Narrator, or `character.modelOverride ?? settings.models[tierSlot]` for Cast — avoiding false blocks on unrelated characters' overrides or optional `proseFallback`, matching `ModelAvailabilityService.TurnSlots`).
  - `#requireIdleCampaign(campaignId)` (`409` if campaign lock busy).
- Runs `this.#turnEngine.regenerateBeat({ campaignId, beatId, signal, emit })` inside `#withCampaignLock(campaignId, { exclusive: true })` and `#runSseStream(..., { sendTurnDone: true, campaignId })`.

**Client (`public/api.mjs`):**
```js
async regenerateBeat(campaignId, beatId, { onEvent, signal = null } = {})
// POST /api/campaigns/${encodeURIComponent(campaignId)}/turns/latest/beats/${encodeURIComponent(beatId)}/regenerate
```

### 5.5 Frontend UI (`ChatView.mjs`, `app.mjs`, `styles.css`)

1. **Button placement (`ChatView.mjs`):**
   - New callback option: `onRegenerateBeat` (optional async function `(beatId) => Promise<void>`).
   - On the latest regenerable assistant turn (`showTurnActions && !hideRegenerate`), when `isEnsemble && beats.length > 1`:
     - If `beat` is eligible (`(beat.speakerType === 'character' && beat.characterId !== null) || beat.speakerType === 'narrator'`) and `!isEditingBeat`:
       - Group card-header right actions inside a `.turn-header-actions` container: `[Regenerate reply] [Edit]` (compact ghost buttons, `aria-label="Regenerate <speakerName> reply"`).
       - Note: `Regenerate reply` is disabled whenever `this.#streamingState !== null || this.#regeneratingBeatState !== null || this.#actionBusy || this.#savingEdit`.
   - Bottom turn-level action bar stays unchanged (`Regenerate` + `Delete`) on the final beat card (preserving all existing selectors and giving one-click full-turn regenerate).
   - Single-beat turns (Solo or 1-beat Ensemble) do **not** show `Regenerate reply` in the header (no duplicate regenerate button).

2. **In-place streaming UX (`ChatView.mjs` + `app.mjs`):**
   - New state on `ChatView`: `#regeneratingBeatState = { turnId, beatId, speakerName, segments: [], phaseText, isNarratorSegment, replacingBeatIds: Set<string> }` (mutually exclusive with `#streamingState` and `#editingTurnId`).
   - Re-render & concurrency safety in `ChatView`:
     - `setSceneContext` guards `this.#streamingState === null && this.#regeneratingBeatState === null`.
     - `render()` renders `#regeneratingBeatState` cleanly from state whenever triggered mid-regeneration (e.g. by `setCharacters`, `toggleThoughts`), so streaming output is never wiped.
     - Disable/hide all conflicting actions while `#regeneratingBeatState !== null`: `#createEditButton`, header `Regenerate reply`, bottom `showTurnActions` (`Regenerate` / `Delete`), and `#createSceneImageCard` (`Tweak & regenerate`).
   - Methods on `ChatView`:
     - `startBeatRegenerating(turnId, beatId, { speakerName, isNarratorSegment, replacingBeatIds })`: swaps the target beat card's body in place to a streaming region showing an immediate loading indicator (`Regenerating...`) and adds `.turn-card-regenerating`; if `isNarratorSegment`, marks every walk-on beat in `replacingBeatIds` (whether before or after the Narrator beat in `0..firstCastIndex - 1`) with `.turn-card-replacing`. Keeps scroll position right where the user is looking!
     - `updateBeatRegeneratingPhase(phaseText)`: updates status text inside the target card (e.g., `Replying...`).
     - `appendBeatRegeneratingDelta({ beatIndex, speakerType, speakerName, delta })`: appends streamed prose into the matching segment inside `#regeneratingBeatState.segments` and updates the target card body (rendering speaker labels cleanly if Narrator emits split walk-on + narrator chunks during streaming, until `committed` renders the final split cards).
     - `resetBeatRegenerating()`: clears `segments` and restores `Retrying...` indicator on `beat_reset` SSE.
     - `clearBeatRegenerating()`: clears regenerating state and re-renders.
   - `WorldsApp` (`app.mjs`):
     - Adds `#handleRegenerateBeat(beatId)` using the same `AbortController` + `ComposerBar` busy/`Stop` wiring as `#runOrRegenerateTurn`:
       - Computes `replacingBeatIds` for Narrator segment (`beats[0..firstCastIndex - 1]` excluding `beatId`) and starts `this.#chatView.startBeatRegenerating(...)`.
       - Streams `this.#api.regenerateBeat(campaignId, beatId, { onEvent, signal })`, routing `phase` -> `updateBeatRegeneratingPhase`, `beat_delta` -> `appendBeatRegeneratingDelta`, `beat_reset` -> `resetBeatRegenerating`.
       - On `committed`: updates turn in place in `this.#chatView` (preserving all other turns and scroll), clears beat-regenerating state, updates scene state/hooks/NPCs.
       - On `warning`: displays warning in `ComposerBar`.
       - On `done`: polls/refreshes bookkeeping (findings/memory/rulings) if `bookkeepingPending`.
       - On abort or error: calls `this.#chatView.clearBeatRegenerating()` (restoring original beat intact!) and shows info/error alert in `ComposerBar`.
   - `styles.css`:
     - `.turn-header-actions` (`display: inline-flex; align-items: center; gap: var(--space-1);`)
     - `.turn-card-regenerating` (subtle accent border / status cue using existing design tokens, respecting `prefers-reduced-motion`)
     - `.turn-card-replacing` (reduced opacity cue for split walk-on cards being replaced with Narrator)
     - Phone-first wrapping so header meta + buttons never overflow on narrow viewports.

---

## 6. Edge Cases & Invariants

1. **Valid short in-character reply (`<reply>"No."</reply>`):** Contains `<reply>` tag in raw text -> NOT flagged as `UntaggedShortStub`; does NOT match `PlaceholderToken` -> accepted on attempt 1.
2. **Untagged multi-paragraph prose:** `>= 25` chars and `> 3` words, not bracket-only -> accepted on attempt 1.
3. **Glitch output starting with `<` (e.g. `<|eot_id|>`):** Even if `RefusalStreamBuffer` flushed on `<`, `ProseRecoveryRunner` sees `flushed === true` and invokes `onResetStream` (`beat_reset` SSE) before retrying, so the glitch is wiped cleanly from the UI.
4. **Refusal on degenerate retry:** If Attempt 1 returned `[multimodal]` and Attempt 2 (same model) returns a safety refusal, `ProseRecoveryRunner` detects the refusal first and routes to `proseFallback` (if configured) instead of treating the refusal as valid prose or looping.
5. **Same character speaks twice in one turn:** Matching `directorPlan.responders` counts occurrence index of `characterId` up to `targetIndex`, so Beat 3 (second reply by Taryn) doesn't reuse Beat 1's `beatGoal`.
6. **Flashback mode:** Beat regeneration works inside an active flashback (reconstructing `flashbackFrame` from `preState.flashback ?? nextState.flashback ?? campaign.sceneState.flashback` + `nextState.location`, keeping Pedant/BookPass/BrainRound disabled while Scribe continues running per flashback rules), and is rejected (`409`) on a flashback-exit summary turn.
7. **Scene images preserved:** Updating the beat in place keeps `turns.id` unchanged, so `scene_images` rows (`ON DELETE CASCADE`) survive single-beat regeneration untouched.
8. **Concurrent mutation race:** Both `Router` (`#requireIdleCampaign` + `#withCampaignLock`) and `SqliteStore.replaceAssistantBeatSegment` (re-checking `getLatestRegenerableTurn` inside the transaction) prevent stale beat overwrites.

---

## 7. Planned Task Breakdown

- **Task 1 — Degenerate Prose Output Guard (`DegenerateOutputDetector`, `DegenerateOutputError`, `ProseRecoveryRunner`, `ReplyLogAction`, `TurnEngine` prose wiring):**
  - Implement detector, error, recovery runner, and `ReplyLogAction` additions.
  - Extract shared Narrator/CharacterBrain attempt runners in `TurnEngine` using `ProseRecoveryRunner`.
  - Unit tests (`tests/degenerate-output.test.mjs`) + `TurnEngine` integration tests (`tests/turn-engine.test.mjs`).
- **Task 2 — Backend Single-Beat Regeneration (`SqliteStore.replaceAssistantBeatSegment`, `TurnEngine.regenerateBeat`, `Router` route + `isLlmRoute`, `WorldsApi.regenerateBeat`):**
  - Implement store atomic in-place segment replacement (preserving `turns.id` and `scene_images`, clearing stale findings).
  - Implement `TurnEngine.regenerateBeat` (Cast + Narrator/walk-on segment, Scribe withdrawal + Pedant/Scribe background bookkeeping).
  - Wire `POST /api/campaigns/:id/turns/latest/beats/:beatId/regenerate` and `WorldsApi.regenerateBeat`.
  - Store, engine, and HTTP SSE tests (`tests/beat-regenerate.test.mjs`, `tests/http-beat-regenerate.test.mjs`).
- **Task 3 — Frontend Per-Beat `Regenerate reply` UI & In-Place Streaming (`ChatView.mjs`, `app.mjs`, `styles.css`):**
  - Render `Regenerate reply` next to `Edit` on eligible Cast/Narrator cards of multi-beat latest turns.
  - Implement in-place beat streaming, `beat_reset`, Narrator-segment replacing indicator, `Stop` abort, error rollback, and phone-first CSS tokens.
  - UI & `WorldsApp` tests (`tests/ui.test.mjs`).
