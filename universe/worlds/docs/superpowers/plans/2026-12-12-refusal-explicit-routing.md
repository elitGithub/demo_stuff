# Multi-Model Refusal & Explicit-Content Routing — Implementation Plan

Date: 2026-12-12
Spec: `docs/superpowers/specs/2026-12-12-refusal-explicit-routing-design.md`
Scope: `universe/worlds`
Status: Approved by operator (2026-12-12) — Tasks 1–2 complete (Task 2 awaiting commit); Tasks 3–4 pending

## Code-Law & Verification Checklist (Applies to Every Task)

- Every touched JS/MJS file (including `tests/` and `public/`) passes `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed` with zero hits before reporting back.
- Tag-only JSDoc on every touched function/method (`@param` with `[optional]` brackets for defaults, `@returns`, `@throws`), zero prose comments, braces always, no single-letter or `_` identifiers, no unused symbols/constants, no inline magic strings/numbers outside frozen `Settings`/fixture/enum declarations, no single-caller private helpers, no defensive `??` on guaranteed values.
- One declaration per file; enums use TitleCase cases with `label()`.
- Zero new files under `public/` (preserves `tests/ui.test.mjs` static allowlist).
- Tests use isolated databases only (in-memory SQLite or temp files removed in cleanup).

---

## Task 1 — Store Enums, Schema v13, Optional Fallback Model Slots & Campaign API

### Files & Exact Signatures

1. **`src/store/enums/ContentCeiling.mjs`** (new)
   - Frozen enum: `FadeToBlack: 'fade_to_black'` (`'Fade to black'`), `Sensual: 'sensual'` (`'Sensual (non-graphic)'`), `Explicit: 'explicit'` (`'Explicit (player-led)'`), `Default: 'sensual'`, `AllValues`, `isValid(value)`, `label(value)`, `fromName(text)`.

2. **`src/store/enums/RefusalPolicy.mjs`** (new)
   - Frozen enum: `NonExplicitThenFallback: 'non_explicit_then_fallback'` (`'Non-explicit retry, then fallback'`), `FallbackThenNonExplicit: 'fallback_then_non_explicit'` (`'Fallback model, then non-explicit'`), `NonExplicitOnly: 'non_explicit_only'` (`'Non-explicit retry only'`), `FallbackOnly: 'fallback_only'` (`'Fallback model only'`), `Default: 'non_explicit_then_fallback'`, `AllValues`, `isValid(value)`, `label(value)`, `fromName(text)`.

3. **`src/store/CampaignModelSettings.mjs` & `src/openrouter/recommended-models.json` & `src/openrouter/ModelCatalog.mjs`**
   - Add `SlotNames.ProseFallback: 'proseFallback'` and `SlotNames.LogicFallback: 'logicFallback'` to `CampaignModelSettings.Settings.Slots` / `SlotSet` (11 slots total).
   - Add `OptionalSlotSet: Object.freeze(new Set(['proseFallback', 'logicFallback']))`.
   - Add `DefaultSampling.proseFallback` (matching `composer`: `temperature: 0.7`, `minP: 0.06`, `frequencyPenalty: 0.15`, `presencePenalty: 0.15`, `reasoning: ReasoningEffort.Minimal`) and `DefaultSampling.logicFallback` (matching `director`: `temperature: 0.3`, `minP: null`, `frequencyPenalty: null`, `presencePenalty: null`, `reasoning: ReasoningEffort.Minimal`).
   - Update `CampaignModelSettings.normalizeModels(rawValue, fallbackModels)`: for slots in `OptionalSlotSet`, an empty string `''` in `rawValue` inherits `fallbackModels[slotKey]` (never shadows a global fallback configured later); non-empty string overrides.
   - Add `"proseFallback": ""` and `"logicFallback": ""` to `src/openrouter/recommended-models.json`.
   - Update `ModelCatalog` (`:137-144`) to allow `''` for slots in `CampaignModelSettings.Settings.OptionalSlotSet` (still validating `typeof value === 'string'` and `isValidModelId` when non-empty).

4. **`src/store/schema.sql`, `src/store/SchemaUpgrades.mjs`, `src/store/SqliteStore.mjs`, `src/http/Router.mjs`**
   - `schema.sql` (`campaigns` table): add `content_ceiling TEXT NOT NULL DEFAULT 'sensual' CHECK (content_ceiling IN ('fade_to_black', 'sensual', 'explicit'))` and `refusal_policy TEXT NOT NULL DEFAULT 'non_explicit_then_fallback' CHECK (refusal_policy IN ('non_explicit_then_fallback', 'fallback_then_non_explicit', 'non_explicit_only', 'fallback_only'))`.
   - `SchemaUpgrades.mjs`:
     - Bump `Latest = 13`.
     - Update `#loadRecommendedSlots` to allow `''` for `OptionalSlotSet` slots.
     - Add v13 step: add `content_ceiling` and `refusal_policy` columns if absent; backfill missing `proseFallback: ''` / `logicFallback: ''` keys into existing global `settings.models` and per-campaign `models_json` without bumping `local_change_seq`.
   - `SqliteStore.mjs`:
     - Map `contentCeiling` and `refusalPolicy` on `#mapCampaign`.
     - Validate & persist both in `createCampaign`, `updateCampaign`, and `createCampaignFromWizard` (adding both to `WizardAllowedKeys` and `WizardCampaignFields`).
     - Ensure `settings.models` validation allows `''` for `OptionalSlotSet` slots.
   - `Router.mjs`:
     - Add `'contentCeiling'` and `'refusalPolicy'` to `Router.#Solo.CampaignCreateKeys`.
     - Verify `PUT /api/settings`, `POST /api/campaigns`, `PATCH /api/campaigns/:id`, and `POST /api/campaigns/from-wizard` accept/validate `contentCeiling`, `refusalPolicy`, and optional blank/populated `proseFallback`/`logicFallback`.

### Task 1 Break-It Tests
- Update schema-version assertions (`12 -> 13`) in `tests/store.test.mjs`, `tests/solo-store.test.mjs`, `tests/story-drive-stage4-core.test.mjs`, `tests/stage5-hooks-lorebook-core.test.mjs`; update `tests/catalog.test.mjs` to skip `isValidModelId` on intentionally blank `OptionalSlotSet` defaults while asserting non-empty defaults remain valid.
- Add break-it tests in `tests/store.test.mjs` and `tests/http.test.mjs`:
  - `ContentCeiling` / `RefusalPolicy` enum labels, `isValid`, `fromName`, invalid `RangeError`.
  - v12 -> v13 migration adds `content_ceiling` / `refusal_policy` defaults and optional fallback slot keys without bumping `local_change_seq`.
  - Campaign created while global `proseFallback` is `''` inherits a global `proseFallback` configured later (proving no blank-override shadow bug!), and an explicit campaign `proseFallback` overrides global until cleared back to `''`.
  - `POST`/`PATCH` `/api/campaigns`, `/api/campaigns/from-wizard`, and `PUT /api/settings` persist valid values, reject invalid enums (`400`), and accept blank `proseFallback`/`logicFallback` without blocking `ModelAvailability`.

### Task 1 Verification Commands
- `node --test tests/store.test.mjs tests/solo-store.test.mjs tests/story-drive-stage4-core.test.mjs tests/stage5-hooks-lorebook-core.test.mjs tests/catalog.test.mjs tests/http.test.mjs`
- `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed`

---

## Task 2 — Refusal Detection, `OpenRouterClient`, `ReplyStream`, `RefusalStreamBuffer` & `RefusalRouter`

### Files & Exact Signatures

1. **`src/openrouter/RefusalDetector.mjs`** (new)
   - `Settings`: `MaxInlineRefusalChars: 600`, `RefusalFinishReasons`, `HttpModerationStatuses`, `HttpModerationPattern`, `InlineQuoteOrActionPrefixPattern`, `InlineRefusalLeadPattern`, `InlineRefusalReasonPattern`, `ClosingXmlTagPattern`, `Reason` (`ApiRefusalField`, `FinishReasonFilter`, `InlineProseRefusal`).
   - `static isApiRefusal({ finishReason = null, refusalText = null } = {})` -> `boolean`
   - `static isHttpModerationError(statusCode, rawBodyText)` -> `boolean` (accepts `statusCode === null` for mid-stream SSE error payloads as well as HTTP `400`/`403`/`451`).
   - `static isInlineProseRefusal(text, { expectXmlTags = false } = {})` -> `boolean`
   - `static detect({ text = '', rawText = '', refusalText = null, finishReason = null, expectXmlTags = false } = {})` -> `Readonly<{ refused: boolean, reason: string | null }>` (checks API signals first, then inline prose refusal on `text` and, when non-empty and different, `rawText`).

2. **`src/openrouter/ContentRefusalError.mjs`** (new)
   - `class ContentRefusalError extends Error`: `name = 'ContentRefusalError'`, `retryable = false`, `isContentRefusal = true`, `stage`, `reason`, `attemptedModels`, `attemptedNonExplicit`.

3. **`src/openrouter/ReplyLogAction.mjs`**
   - Add `RefusalRetryNonExplicit: 'refusal_retry_non_explicit'` and `RefusalFallback: 'refusal_fallback'` to `ReplyLogAction`, `AllValues`, and `label()`.

4. **`src/openrouter/OpenRouterClient.mjs`**
   - `complete()`: extract `refusalText` from `firstChoice.message.refusal` and array `part.type === 'refusal'` WITHOUT folding into `text`; keep existing return fields (`text`, `finishReason`, `usage`, `truncated`, `spendId`) and add `refusal: refusalText` and `refused: RefusalDetector.isApiRefusal({ finishReason, refusalText })`; allow null/empty `rawContent` when `refused === true` instead of throwing `missingContentError`.
   - `stream()`: accumulate `choice.delta?.refusal` into `accumulatedRefusal` (never emitting refusal text to `onDelta`); check `RefusalDetector.isHttpModerationError(null, rawMessage)` on mid-stream SSE `error` objects and set `midStreamError.isContentRefusal = true`; return `refusal` and `refused` alongside existing stream return fields.
   - `#createHttpError`: when `RefusalDetector.isHttpModerationError(status, bodyText)` is `true`, set `error.isContentRefusal = true` and `error.retryable = false`.
   - `#sanitizeError`: explicitly preserve `if (error.isContentRefusal === true) { replacement.isContentRefusal = true; }`.

5. **`src/engine/ReplyStream.mjs`**
   - Forward `refused: Boolean(streamResult.refused)`, `refusal: streamResult.refusal ?? null`, and `finishReason: streamResult.finishReason ?? null` on the frozen return object of `ReplyStream.run(...)`.

6. **`src/openrouter/RefusalStreamBuffer.mjs`** (new)
   - `RefusalStreamBuffer.create({ onDelta, maxOpeningChars = 160, maxHoldChars = 600 })`:
     - `push(chunk)`: holds chunks until unambiguous non-refusal prefix (`"`, `'`, `“`, `‘`, `*`, `<`) or `buffer.length >= maxOpeningChars` without matching potential refusal lead prefix; holds up to `maxHoldChars` when text starts like a refusal lead (`I'm sorry`, `I cannot`, `As an AI`, etc.).
     - `flushRemaining()`: flushes withheld text if not already flushed.
     - `discard()`: clears withheld buffer without emitting.
     - `hasFlushed()`: returns `boolean` (whether any chunk was already sent to downstream `onDelta`).

7. **`src/openrouter/RefusalRouter.mjs`** (new)
   - `static planSteps({ policy, primaryModel, fallbackModel = null })` -> `ReadonlyArray<Readonly<{ kind: string, model: string, nonExplicit: boolean, useFallbackSampling: boolean, action: string | null }>>` (skips fallback step when `fallbackModel` is null/empty or equals `primaryModel`).
   - `static async run({ policy, primaryModel, primarySampling, fallbackModel = null, fallbackSampling = null, expectXmlTags = false, stage, executeAttempt, extractDetection = null, onResetStream = null, signal = null })`:
     - Runs planned steps sequentially; catches `error.isContentRefusal === true` (re-throwing aborts/network/auth errors immediately); inspects attempt results via `RefusalDetector.detect`; calls `await onResetStream()` before next attempt ONLY if the failed/refused attempt flushed streamed output; collects all `spendIds`; returns `Readonly<{ result, recovered, recoveryKind, finalModel, finalSampling, spendIds, refusalCount }>` or throws `ContentRefusalError` when every planned step refuses.

### Task 2 Break-It Tests
- Update `tests/openrouter.test.mjs:1281` and `tests/reply-log.test.mjs:108,167` (`ExpectedActionCount: 29`).
- Add comprehensive `tests/refusal-routing.test.mjs`:
  - `RefusalDetector`: all 4 signals positive cases + zero false positives on quoted dialogue (`"I cannot fulfill your request," Mirra said.`), `*I'm sorry, I can't do this.*`, valid `<scene>`/`<reply>` XML, long prose (>600 chars), HTTP 401/429/500 errors.
  - `OpenRouterClient`: `complete()` and `stream()` return `{ refused: true, refusal, finishReason }` without folding refusal into `text`, preserve `isContentRefusal` through `#sanitizeError`, classify mid-stream SSE moderation error as `isContentRefusal` without blind network retries.
  - `RefusalStreamBuffer`: zero flushed chunks on held boilerplate refusal; immediate flush on `"..."` / `*...*` / >160-char normal prose; accurate `hasFlushed()` tracking.
  - `RefusalRouter`: verifies all 4 `RefusalPolicy` sequences (`non_explicit_then_fallback`, `fallback_then_non_explicit`, `non_explicit_only`, `fallback_only`), skips blank/identical fallback model, invokes `onResetStream` only when `hasFlushed === true`, throws `ContentRefusalError` when all steps refuse, never swallows `AbortError` or HTTP 500.

### Task 2 Verification Commands
- `node --test tests/openrouter.test.mjs tests/reply-log.test.mjs tests/refusal-routing.test.mjs`
- `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed`

---

## Task 3 — `ContentGuidance`, Prose & Logic Stage Wiring & `TurnEngine` Streaming Reset

### Files & Exact Signatures

1. **`src/engine/ContentGuidance.mjs`** (new)
   - `Settings`: calm `ProseFramingLine`, `LogicFramingLine`, `ProseCeilingRules` (by `ContentCeiling`), `DirectorCeilingRules` (by `ContentCeiling`), `ProseNonExplicitRetryLine`, `LogicNonExplicitRetryLine`.
   - `static proseLines(contentCeiling, { nonExplicitRetry = false } = {})` -> `readonly string[]`
   - `static directorLines(contentCeiling, { nonExplicitRetry = false } = {})` -> `readonly string[]`
   - `static logicLines({ nonExplicitRetry = false } = {})` -> `readonly string[]`

2. **Prose Stages (`src/engine/Narrator.mjs`, `src/engine/CharacterBrain.mjs`)**
   - Append `ContentGuidance.proseLines(campaign.contentCeiling ?? ContentCeiling.Default, { nonExplicitRetry })` as unnumbered rule lines right alongside `EpistemicRule` / `RemoteEncountersRule` (preserving `AuthorityLine` line index `1`, numbered rules `1..N`, and `indexOf` assertions!).
   - Accept optional `nonExplicitRetry = false` on `buildMessages`, `narrate`, and `reply`.
   - Return `refused`, `refusal`, `finishReason`, and `raw` alongside existing result fields from `Narrator.narrate` and `CharacterBrain.reply` so `RefusalRouter` can inspect BOTH `visible` and `raw`.

3. **Turn Engine (`src/engine/TurnEngine.mjs`)**
   - Add `Event.BeatReset: 'beat_reset'` to `TurnEngine.Settings.Event`.
   - Clamp `effectiveStyle === SceneStyle.Explicit` -> `SceneStyle.Emotional` (and clear `carriedPin = null`) whenever `campaign.contentCeiling !== ContentCeiling.Explicit`.
   - Resolve `proseFallback` and `logicFallback` models & sampling from effective campaign settings.
   - Wrap `Director.planTurn` with `RefusalRouter.run` (using `logicFallback`, `campaign.refusalPolicy`, `expectXmlTags: true`, rebuilding `RequestBudget` when switching to `logicFallback` and passing the recovered model/budget/sampling to Director's `FormatRepair`).
   - Wrap Solo `Narrator`, Ensemble `Narrator`, and Ensemble `CharacterBrain` with `RefusalRouter.run` + `RefusalStreamBuffer`:
     - Recompute `RequestBudget` per step model so switching to a smaller `proseFallback` stays within context limits.
     - For Ensemble `Narrator`, create a fresh `NarratorBeatSplitter({ baseBeatIndex: narratorStreamIndex, blockedSpeakers: ensembleCastNames })` per attempt.
     - `onResetStream`: emits `Event.BeatReset` with `{ beatIndex }` (clearing all streaming beats `>= beatIndex`).
     - On recovery (`recovered === true`): emit concise `Event.Warning` naming the speaker and recovery kind (`retried in non-explicit mode` or `fell back to <model>`).
     - On `ContentRefusalError`: never push refusal text into `assistantBeats`; emit actionable `Event.Warning` (or throw `ContentRefusalError` when `assistantBeats.length === 0` so zero refusal text is ever committed to SQLite).

4. **Logic Stages (`src/engine/Director.mjs`, `src/scribe/ScribeAnalyzer.mjs`, `src/scribe/ScribeService.mjs`, `src/scribe/PedantService.mjs`, `src/scribe/MuseService.mjs`, `src/scribe/BookPassService.mjs`, `src/brain/BrainRoundRequest.mjs`, `src/brain/BrainSummaryRequest.mjs`, `src/brain/BrainRoundService.mjs`)**
   - Append `ContentGuidance.logicLines({ nonExplicitRetry })` (or `directorLines` in `Director`, placed AFTER numbered `Strict rules:` and AFTER `AuthorityLine` line index `2`!).
   - `BookPassService.runForScene`: load `campaign` via `this.#store.getCampaign(campaignId)` for `refusalPolicy` and `contentCeiling`.
   - Wrap each stage's `client.complete()` call with `RefusalRouter.run` using `logicFallback` and `campaign.refusalPolicy` BEFORE `FormatRepair.run`, and pass `finalModel`, `finalSampling`, and a recomputed `RequestBudget` (when `finalModel !== primaryModel`) into `FormatRepair.run`!

### Task 3 Break-It Tests
- **`tests/engine.test.mjs` & `tests/solo-engine.test.mjs`**:
  - Solo & Ensemble `Narrator` refusal -> non-explicit retry succeeds without flushing refusal text, emits `Warning`, logs `ReplyLogAction.RefusalRetryNonExplicit`.
  - Double refusal (primary + non-explicit retry) -> falls back to `proseFallback` with recomputed budget, logs `ReplyLogAction.RefusalFallback`.
  - Mid-stream `content_filter` after Ensemble `@WalkOn:` beat split -> emits `beat_reset` with `narratorStreamIndex`, resets fresh `NarratorBeatSplitter`, and commits clean fallback beats without duplicates.
  - Untagged `CharacterBrain` prose refusal (`visible === ''`, `raw === "I cannot..."`) -> detected and recovered via `RefusalRouter`; total exhaustion throws `ContentRefusalError` with zero DB writes when no beat succeeded.
  - `ContentCeiling` `fade_to_black` / `sensual` clamps both Director `style="explicit"` AND inherited `pinnedStyle: 'explicit'` to `emotional`.
  - `Director` refusal recovers via `RefusalRouter` before `FormatRepair` and feeds `logicFallback` + recomputed budget into `FormatRepair` if needed.
- **`tests/scribe.test.mjs` & `tests/brain.test.mjs`**:
  - `ScribeService`, `PedantService`, `MuseService`, `BookPassService`, and `BrainRoundService` recover on `complete()` refusal via `RefusalRouter` (`non_explicit_then_fallback` -> `logicFallback`) and pass `logicFallback` + recomputed budget into `FormatRepair`.

### Task 3 Verification Commands
- `node --test tests/engine.test.mjs tests/solo-engine.test.mjs tests/scribe.test.mjs tests/brain.test.mjs`
- `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed`

---

## Task 4 — Frontend UI (`beat_reset`, Campaign/Builder Controls, Optional Fallback Slots) + Full Sweep + Ledger Sync

### Files & Exact Signatures

*(Zero new files under `public/` — preserves `tests/ui.test.mjs` static allowlist.)*

1. **`public/app.mjs` & `public/components/ChatView.mjs`**
   - `WorldsApp.#SseEvent`: add `BeatReset: 'beat_reset'`, routing `{ beatIndex }` to `this.#chatView.resetStreamFromBeat(data.beatIndex)`.
   - `ChatView.resetStreamFromBeat(beatIndex)`: removes/clears all in-progress streaming beats with `beat.beatIndex >= beatIndex` and re-renders cleanly.
   - Surface clean refusal error alert if a turn aborts with `ContentRefusalError`.

2. **`public/components/CampaignModal.mjs` & `public/components/CampaignBuilderModal.mjs`**
   - Define frozen `ContentCeilingOptions` and `RefusalPolicyOptions` constants locally (no new `public/` file).
   - Add **Content Ceiling** and **Refusal Policy** `<select>` controls next to existing prose controls (Reply Length / POV / Tense) in `CampaignModal` (create & edit) and `CampaignBuilderModal` Step 1 (`scenario` state + `createCampaignFromWizard` payload).

3. **`public/components/InspectorDrawer.mjs`**
   - Add `proseFallback` (**Prose Fallback (optional)**) and `logicFallback` (**Logic Fallback (optional)**) with `optional: true` to `#ModelSlots` and aligned entries in `#SamplingSlotDefaults`.
   - Exclude `optional: true` slots from `#applyBlankModelDefaults` `stillMissingInServer` and `Use defaults` missing-slot checks so leaving fallback models blank never triggers the `"Suggested defaults are prefilled"` banner or false validation errors.
   - Support blank/clear selection (`None (inherit global)` in campaign mode, `None` in global mode) cleanly.

4. **Tests & Ledgers (`tests/ui.test.mjs`, `docs/MAJOR-TASKS-LEDGER.md`)**
   - Update `tests/ui.test.mjs` slot-list / blank-models fixtures for the 2 optional fallback slots.
   - Add break-it UI tests:
     - `ChatView.resetStreamFromBeat(0)` clears multi-beat streamed text (`0`, `1`) before retry deltas arrive.
     - `CampaignModal` & `CampaignBuilderModal` default, render, and submit `contentCeiling` and `refusalPolicy`.
     - `InspectorDrawer` renders optional `Prose Fallback` & `Logic Fallback`, allows saving blank without showing the prefilled-defaults banner, and saves explicit fallback models cleanly.
     - Static `public/**` allowlist & Screen-Law audit passes unchanged.
   - Update `docs/MAJOR-TASKS-LEDGER.md` moving **Multi-Model Refusal & Explicit-Content Routing** to Completed Foundations.

### Task 4 Verification Commands
- `node --test tests/ui.test.mjs`
- Full suite: `node --test tests/*.test.mjs`
- `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed`
