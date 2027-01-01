# Implementation Plan: Director Pacing Restraint, Cache Boundary Hardening & Telemetry (`RP #45`)

**Date:** 2027-01-01
**Spec:** [2027-01-01-pacing-restraint-and-cache-refinements-design.md](file:///var/www/demo_stuff/universe/worlds/docs/superpowers/specs/2027-01-01-pacing-restraint-and-cache-refinements-design.md) (Draft 2 — approved 2027-01-01)
**Ledgers:** `RP #45` (`docs/RP-TUNING-LEDGER.md`, `docs/MAJOR-TASKS-LEDGER.md`), `GF-42` (`docs/GAMEPLAY-FINDINGS-LEDGER.md`)
**Status:** Approved by operator 2027-01-01 — **Task 1 Done** (`751b63a`); **Task 2 Commit-ready** (Fix Round 1 scoped re-review clean `0H / 0M / 0L / 0N / 0 CL`, `audit-js-diff.mjs` 0 hits across 5 files, `170/170` targeted tests pass). **RP #45 All 2 Tasks Complete.**

---

## Task Overview

Two independent, commit-sized tasks executed one at a time with `code-law-audit` + adversarial review:

1. **Task 1 — Engine Layer: Director Pacing Restraint, `<scene_roster>` Quiet-Streak, A2-Ready Cast Split & Zone 1 Cache Invariance**
   - `src/engine/SceneRoster.mjs`, `src/engine/Director.mjs`, `src/engine/TurnEngine.mjs`, `src/engine/Narrator.mjs`, `src/engine/CharacterBrain.mjs`
   - Tests: `tests/scene-roster.test.mjs`, `tests/engine.test.mjs`, `tests/beat-regenerate.test.mjs`, `tests/solo-engine.test.mjs`
2. **Task 2 — OpenRouter & Logging Layer: `session_id` Sticky Routing & `ReplyLogReader` Cache Telemetry**
   - `src/openrouter/OpenRouterClient.mjs`, `src/openrouter/ReplyLogReader.mjs`
   - Tests: `tests/openrouter.test.mjs`, `tests/reply-log-reader.test.mjs`, `tests/reply-log.test.mjs`

---

## Task 1 — Director Pacing Restraint, `<scene_roster>` Quiet-Streak, A2-Ready Cast Split & Zone 1 Cache Invariance

### Files & Exact Signatures / Values

1. **`src/engine/SceneRoster.mjs`**
   - Imports: add `SpeakerType` (`../store/enums/SpeakerType.mjs`) and `TurnRole` (`../store/enums/TurnRole.mjs`).
   - Add frozen constants to `SceneRoster.Settings`:
     - `AllowedComputeQuietOptionKeys: Object.freeze(['preRoster', 'recentTurns'])`
     - `AllowedFormatOptionKeys: Object.freeze(['budget', 'usedTokens', 'isSolo', 'castQuietTurnsById'])`
     - `SpokeLastTurnSuffix: ' (spoke last turn)'`
     - `QuietOneTurnSuffix: ' (quiet: 1 turn)'`
     - `QuietTurnsPrefix: ' (quiet: '`
     - `QuietTurnsSuffix: ' turns)'`
     - `Errors.ComputeQuietOptionsObject: 'computeCastQuietTurns options must be a plain object.'`
     - `Errors.UnknownComputeQuietOptionPrefix: 'Unsupported computeCastQuietTurns option: '`
     - `Errors.RecentTurnsArray: 'recentTurns must be an array.'`
     - `Errors.UnknownFormatOptionPrefix: 'Unsupported formatForDirector option: '`
     - `Errors.CastQuietTurnsMap: 'castQuietTurnsById must be null or a Map of non-empty string ids to non-negative safe integers.'`
   - Add static method `SceneRoster.computeCastQuietTurns(options = {})`:
     - `@param {{preRoster: SceneRoster, recentTurns?: ReadonlyArray<object>}} [options]`
     - `@returns {Map<string, number>}`
     - `@throws {TypeError}`
     - Validates plain object & `AllowedComputeQuietOptionKeys` via `Reflect.ownKeys`, `preRoster instanceof SceneRoster`, and `Array.isArray(recentTurns)` (default `[]`).
     - Collects prior assistant turns in reverse array order (`recentTurns.length - 1` down to `0`) keeping entries where `turn !== null && typeof turn === 'object' && turn.role === TurnRole.Assistant`.
     - If 0 assistant turns exist, returns empty `new Map()`.
     - For each entry in `[...preRoster.presentEntries, ...preRoster.remoteEntries]` where `entry.kind === SceneRoster.Kind.Cast && !entry.isPlayer`:
       - Walks assistant turns newest-to-oldest (`turnIndex = 0..assistantTurns.length - 1`) with `quietCount = 0` and `spokeOnNewestTurn = false`:
         - `spoke`: `Array.isArray(turn.beats) && turn.beats.some((beat) => beat !== null && typeof beat === 'object' && beat.speakerType === SpeakerType.Character && beat.characterId === entry.id)`.
         - If `spoke`: if `turnIndex === 0`, set `spokeOnNewestTurn = true`; `break`.
         - Else check presence on `turn`:
           - If `SceneRoster.#isPlainObject(turn.sceneStateAfter)` and (`Array.isArray(turn.sceneStateAfter.presentIds)` || `Array.isArray(turn.sceneStateAfter.remoteIds)`): if `entry.id` is in neither array, `break`.
           - Else if `Array.isArray(turn.witnessIds)` && `turn.witnessIds.length > 0`: if `!turn.witnessIds.includes(entry.id)`, `break`.
         - Increment `quietCount += 1`.
       - Record in `resultMap`:
         - `spokeOnNewestTurn === true` -> `resultMap.set(entry.id, 0)`
         - Else if `quietCount > 0` -> `resultMap.set(entry.id, quietCount)`
         - Else (absent on newest assistant turn and did not speak) -> omit `entry.id`.
   - Extend `formatForDirector(options = {})`:
     - Validate `AllowedFormatOptionKeys` via `Reflect.ownKeys` (rejecting unknown string/symbol keys with `TypeError`).
     - Accept optional `castQuietTurnsById = null`; if non-null, require `castQuietTurnsById instanceof Map` and every `[castId, quietCount]` satisfies `typeof castId === 'string' && castId.trim().length > 0` and `typeof quietCount === 'number' && Number.isSafeInteger(quietCount) && quietCount >= 0` (else `TypeError` / `RangeError`).
     - In `formatCastLine(entry)`: when `!isSolo && entry.kind === SceneRoster.Kind.Cast && !entry.isPlayer && castQuietTurnsById !== null && castQuietTurnsById.has(entry.id)`, append:
       - `0` -> `' (spoke last turn)'`
       - `1` -> `' (quiet: 1 turn)'`
       - `N >= 2` -> `' (quiet: ' + N + ' turns)'`

2. **`src/engine/Director.mjs`**
   - Update `Director.Settings.EnsemblePacingRule` to the exact restrained pacing rule in Spec Section 3.A2.
   - Update `Director.#packSceneRosterBlocks` to accept optional `castQuietTurnsById = null` and pass it to `preRoster.formatForDirector({ budget, usedTokens, isSolo, castQuietTurnsById })`.
   - In Ensemble `Director.planTurn` (inside `buildAttemptRequest` / ahead of `#packSceneRosterBlocks`): compute `ensembleCastQuietTurns = SceneRoster.computeCastQuietTurns({ preRoster, recentTurns })` and pass `castQuietTurnsById: ensembleCastQuietTurns` to `#packSceneRosterBlocks` (Solo passes `castQuietTurnsById: null`).

3. **`src/engine/TurnEngine.mjs`**
   - Add `EmptyResponderCharacterIds: Object.freeze([])` (or reuse `EmptyCastIds`) to `TurnEngine.Settings`.
   - Update `TurnEngine.#prepareNarratorRunnerContext` to accept optional `responderCharacterIds = TurnEngine.Settings.EmptyCastIds`:
     - Build `responderCharacterIdSet = new Set(responderCharacterIds)`.
     - Partition `inSceneCastChars` into `respondingStageCastNames` (deduplicated canonical names where `responderCharacterIdSet.has(participantChar.id)`) and `silentStageCastNames` (deduplicated canonical names where `!responderCharacterIdSet.has(participantChar.id)`).
     - Keep `ensembleCastNames` covering all `inSceneCastChars` + merged walk-on labels for `NarratorBeatSplitter` blocked speakers.
     - Pass `stageCastNames: respondingStageCastNames` and `silentCastNames: silentStageCastNames` to **both** the Ensemble budget probe (`Narrator.buildMessages`) and the returned `buildEnsemblePayload` object.
   - Update callers of `#prepareNarratorRunnerContext`:
     - `#executePipeline`: pass `responderCharacterIds: finalRosterResult.responders.map((entry) => entry.characterId)`.
     - `regenerateBeat`: pass `responderCharacterIds: assistantTurn.beats.slice(firstCastIndex).filter((beat) => beat.speakerType === SpeakerType.Character && typeof beat.characterId === engineSettings.StringType && beat.characterId.trim().length > engineSettings.Zero).map((beat) => beat.characterId)`.

4. **`src/engine/Narrator.mjs`**
   - Add `SilentCastNamesTypeError: 'silentCastNames must be an array of strings.'` to `Narrator.Settings`.
   - Accept optional `silentCastNames = settings.EmptyCastNames` on `Narrator.buildMessages` and `Narrator.narrate` (update `@param` JSDoc on both and forward from `narrate` to `buildMessages`).
   - Normalize `normalizedSilentCastNames = Narrator.#normalizeNameList(silentCastNames, settings.SilentCastNamesTypeError, true)` and combine `blockedStageCastNames = Narrator.#normalizeNameList([...normalizedStageCastNames, ...normalizedSilentCastNames], settings.StageCastNamesTypeError, true)` for `[Stage note]` `In-scene cast` boundary line (Option A1 strict lock, zero unused parameters).
   - Remove unused `proseSample: campaign.proseSample` from `ProseGuidance.resolve(...)` (`Narrator.mjs:290-295`).
   - In Ensemble `Narrator.buildMessages`:
     - Rule 5 (`Narrator.mjs:391`): remove literal leading space AND `${ProseGuidance.ceilingSentence(...)}` so Rule 5 ends cleanly with `...walk-on beats).${secondPersonHint}`.
     - Remove `...(hasCastResponders ? [settings.CastHandoffBoundaryRule] : [])` from Zone 1 `rulesLines` (`Narrator.mjs:424`).
     - Push `[ProseGuidance.ceilingSentence(ProseGuidance.Settings.CeilingSubject.Part, ensembleRuleParagraphTarget), ...(hasCastResponders ? [settings.CastHandoffBoundaryRule] : [])].join(settings.LineSeparator)` as the **first** item of Ensemble `zone2Sections` (ahead of `<active_encounters>` / `<remote_encounters>` / `<glossary>` / `<story_state>`).

5. **`src/engine/CharacterBrain.mjs`**
   - Remove `<active_encounters>` and `<remote_encounters>` from `zone1Sections` (`CharacterBrain.mjs:492-497`).
   - Push `<active_encounters>` and `<remote_encounters>` to the **start of `zone2Sections`** (immediately before the per-character role anchor `You are playing ${characterName}.` + paragraph ceiling).

### Tests That Try to Break Task 1

- **`tests/scene-roster.test.mjs`:**
  - `computeCastQuietTurns`: Turn 1 (0 assistant turns) returns empty `Map`; character who spoke on newest assistant turn gets `0` (`(spoke last turn)`); quiet 1 turn -> `(quiet: 1 turn)`; quiet 3 turns -> `(quiet: 3 turns)`; character absent on prior assistant turn stops counting at arrival; **newly arrived cast member absent on newest assistant turn is omitted** (never labeled `(spoke last turn)`); walk-on NPCs and player character never get suffixes; synthetic turns missing `role` or `beats` do not throw; invalid option keys / symbol keys / non-`SceneRoster` / non-array `recentTurns` throw `TypeError`.
  - `formatForDirector`: rejects unknown option keys / symbol keys / non-`Map` / invalid entries in `castQuietTurnsById`; Solo (`isSolo: true`) omits all suffixes even when `castQuietTurnsById` is passed.
- **`tests/engine.test.mjs`:**
  - Update the 3 documented existing contract assertions:
    - `NARRATOR_DIALOGUE_SUITE` (`:20302`, `:20618`): Ensemble Rule 5 without ceiling sentence + ceiling sentence verified in Zone 2.
    - `WAVE_4_PROSE_ENGINE_SUITE` (`:25184`): verify Ensemble `ensembleNarratorRuleParagraphTarget` in Zone 2 (`systemContent.slice(cacheBreakpoint)`) and no trailing/double space on Rule 5 in ThirdPerson and SecondPerson.
    - `RP44_TASK3_CACHE_SUITE` (`:39994–39995`): verify `narratorWithZone2Wire[1]` starts with the Ensemble ceiling line followed by `<story_state>` and `narratorZone1OnlyWire.length === 2` with byte-identical `[0]`.
  - Add new break tests:
    - Ensemble `Director` prompt includes restrained `EnsemblePacingRule` and `<scene_roster>` quiet-streak tags while Solo `Director` emits none.
    - Ensemble `Narrator` Zone 1 (`content.slice(0, cacheBreakpoint)`) is **byte-identical** when `hasCastResponders` flips `true <-> false`, while Zone 2 reflects both the paragraph ceiling change and `CastHandoffBoundaryRule`.
    - `Narrator` strict A1 `silentCastNames` validation (`TypeError` on non-array/non-string) and inclusion of both responding and silent cast in `[Stage note]` `In-scene cast` (via `TurnEngine` end-to-end and direct `Narrator.buildMessages`/`narrate`).
    - `CharacterBrain` Zone 1 (`content.slice(0, cacheBreakpoint)`) is **byte-identical** across mutating `<active_encounters>` / `<remote_encounters>`, AND in Zone 2 `<active_encounters>` / `<remote_encounters>` appear **before** `You are playing <Name>.` so within-turn cast calls 1..N share the encounter prefix too.
- **`tests/beat-regenerate.test.mjs` & `tests/solo-engine.test.mjs`:**
  - Verify `regenerateBeat` splits responding vs silent cast without breaking Narrator handoff boundary, and Solo Director/Narrator behavior stays completely unchanged.

---

## Task 2 — OpenRouter `session_id` Sticky Routing & `ReplyLogReader` Cache Telemetry

### Files & Exact Signatures / Values

1. **`src/openrouter/OpenRouterClient.mjs`**
   - Add constants to `OpenRouterClient.Settings` (reusing existing `ControlCharPattern` at line 56):
     - `MaxSessionIdLength: 256`
     - `SessionIdSeparator: ':'`
     - `SessionIdTypeError: 'sessionId must be null or a string.'`
     - `SessionIdRangeError: 'sessionId must be a non-empty single-line string of at most 256 characters.'`
   - Update `@param` JSDoc on `complete()`, `#completeInternal()`, `stream()`, and `#prepareRequest()` to include `sessionId?: string | null`.
   - In `#prepareRequest(requestOptions, isStream)`:
     - Destructure `sessionId` (default `undefined`).
     - Resolve `candidateSessionId`:
       - If `sessionId !== undefined`:
         - If `sessionId === null`: `candidateSessionId = null`.
         - Else if `typeof sessionId !== clientSettings.StringType`: throw `TypeError(clientSettings.SessionIdTypeError)`.
         - Else `candidateSessionId = sessionId.trim()`.
       - Else:
         - `candidateSessionId = normalizedCampaignId !== null ? `${normalizedCampaignId}${clientSettings.SessionIdSeparator}${stage}` : null`.
     - If `candidateSessionId !== null`:
       - Validate `candidateSessionId.length === 0 || candidateSessionId.length > clientSettings.MaxSessionIdLength || clientSettings.ControlCharPattern.test(candidateSessionId)` -> throw `RangeError(clientSettings.SessionIdRangeError)`.
       - Set `payload.session_id = candidateSessionId`.
   - Leave `generateImage()` untouched (no `session_id` on `/api/v1/images`).

2. **`src/openrouter/ReplyLogReader.mjs`**
   - Add frozen constants to `ReplyLogReader.Settings`:
     - `CachedTokensPrefix: ' cached='`
     - `CacheWriteTokensPrefix: ' write='`
     - `CachePercentOpen: ' ('`
     - `CachePercentClose: '%)'`
     - `PercentMultiplier: 100`
     - `CacheWriteSummaryPrefix: ' w='`
     - `Columns.Cache: 'Cache'`
   - In `#formatCallCells(call)` (`ReplyLogReader.mjs:1619`):
     - Inside the `if (call.usage !== null && typeof call.usage === settings.TypeNames.Object)` block (immediately after `promptTokens/completionTokens tok`, before `think=` and `via <provider>`):
       - Compute `validPrompt = typeof call.usage.promptTokens === settings.TypeNames.Number && Number.isFinite(call.usage.promptTokens) && call.usage.promptTokens > settings.Zero ? call.usage.promptTokens : settings.Zero`.
       - If `typeof call.usage.cachedTokens === settings.TypeNames.Number && Number.isFinite(call.usage.cachedTokens) && call.usage.cachedTokens >= settings.Zero`:
         - If `validPrompt > settings.Zero`: append `${settings.CachedTokensPrefix}${call.usage.cachedTokens}${settings.CachePercentOpen}${Math.round((call.usage.cachedTokens / validPrompt) * settings.PercentMultiplier)}${settings.CachePercentClose}`.
         - Else: append `${settings.CachedTokensPrefix}${call.usage.cachedTokens}`.
       - If `typeof call.usage.cacheWriteTokens === settings.TypeNames.Number && Number.isFinite(call.usage.cacheWriteTokens) && call.usage.cacheWriteTokens >= settings.Zero`:
         - Append `${settings.CacheWriteTokensPrefix}${call.usage.cacheWriteTokens}`.
   - In `#indexCampaigns`:
     - Track `totalPromptTokens`, `measuredPromptTokens`, `totalCachedTokens`, `totalCacheWriteTokens`, and `hasCacheTelemetry` per campaign.
     - On each `call` record with plain-object `record.usage`:
       - Compute `validPrompt = typeof record.usage.promptTokens === settings.TypeNames.Number && Number.isFinite(record.usage.promptTokens) && record.usage.promptTokens >= settings.Zero ? record.usage.promptTokens : settings.Zero`; add to `totalPromptTokens`.
       - If `typeof record.usage.cachedTokens === settings.TypeNames.Number && Number.isFinite(record.usage.cachedTokens) && record.usage.cachedTokens >= settings.Zero`:
         - Add `record.usage.cachedTokens` to `totalCachedTokens`, add `validPrompt` to `measuredPromptTokens`, set `hasCacheTelemetry = true`.
       - If `typeof record.usage.cacheWriteTokens === settings.TypeNames.Number && Number.isFinite(record.usage.cacheWriteTokens) && record.usage.cacheWriteTokens >= settings.Zero`:
         - Add `record.usage.cacheWriteTokens` to `totalCacheWriteTokens`, set `hasCacheTelemetry = true`.
     - Expose all 5 fields on each frozen campaign object in `listCampaigns()` (update `@returns` JSDoc).
   - In `formatCampaignList`:
     - Insert `settings.Columns.Cache` between `settings.Columns.Cost` and `settings.Columns.Size`.
     - Format `cacheCell` with defensive nullish/non-finite guards (for raw hand-built arrays):
       - If `campaign.hasCacheTelemetry !== true`: `settings.Dash`.
       - Else extract `safeCached`, `safeMeasured`, `safeWrite` (defaulting non-finite/negative to `0`), format `${safeCached}/${safeMeasured} (${pct}%)` (or `${safeCached}` when `safeMeasured === 0`), appending ` w=${safeWrite}` when `safeWrite > 0`.

### Tests That Try to Break Task 2

- **`tests/openrouter.test.mjs`:**
  - `complete()` and `stream()` send `session_id: "${campaignId}:${stage}"` automatically when `campaignId` is set, and omit `session_id` when `campaignId` is `null` or omitted.
  - Explicit `sessionId` overrides the derived value; explicit `sessionId: null` suppresses `session_id` even when `campaignId` is set.
  - Rejects non-string `sessionId` (`TypeError`), empty/whitespace `sessionId` (`RangeError`), `> 256` chars (`RangeError`), `\r`/`\n`/`\0` on **both** explicit `sessionId` AND derived `campaignId` (`RangeError`), and derived `${campaignId}:${stage}` exceeding `256` chars (`RangeError`).
  - Preserves `session_id` across `complete()` reasoning-fallback retry and `stream()` mandatory-reasoning retry.
  - `generateImage()` does not include `session_id`.
- **`tests/reply-log-reader.test.mjs` & `tests/reply-log.test.mjs`:**
  - Per-call formatting renders `cached=<N> (<P>%)` and `write=<M>` before `think=` and `via <provider>`, omits `%` when `promptTokens === 0`, ignores `Infinity` / string `promptTokens`, and omits both completely on legacy records where `cachedTokens` / `cacheWriteTokens` are `null` or absent.
  - `listCampaigns()` aggregates `totalPromptTokens`, `measuredPromptTokens`, `totalCachedTokens`, `totalCacheWriteTokens`, and `hasCacheTelemetry`; mixed legacy (no `cachedTokens`) + new campaign computes hit % strictly from `measuredPromptTokens` (not diluted by legacy `totalPromptTokens`).
  - `formatCampaignList` renders `Cache` column in both plain and markdown tables (`-` for legacy-only campaigns, `<cached>/<measured> (<pct>%)` + optional ` w=<write>` for measured campaigns), and handles hand-built raw campaign arrays with missing/null/non-finite cache fields without throwing or emitting `NaN`.

---

## Verification Gate (Per Task)

1. Run `.agents/skills/code-law-audit/scripts/audit-js-diff.mjs` -> `0` hits on every touched file.
2. Run affected `node --test` suites serially (`0` failures).
3. Fresh adversarial reviewer attacks the diff ("Assume this code has defects and try to prove it").
4. Hand off Task 1 for operator review and commit before dispatching Task 2.
