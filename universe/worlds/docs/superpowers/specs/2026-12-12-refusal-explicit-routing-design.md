# Multi-Model Refusal & Explicit-Content Routing Design Spec

Date: 2026-12-12
Scope: `universe/worlds`
Status: Approved by operator (2026-12-12)

## Summary

Adds end-to-end refusal detection, policy-driven recovery (non-explicit retry + optional fallback models), calm fictional-RP framing, and per-campaign Content Ceiling controls across all prose and logic stages in `universe/worlds`, ensuring consenting-adult RP neither stalls on spurious refusals nor escalates into unapproved explicit prose—and raw refusal boilerplate is never committed into SQLite history.

---

## Locked Operator Rulings (2026-12-12)

| Fork | Question | Decision |
|---|---|---|
| F1 | What happens when a primary model refuses | **Per-campaign Refusal Policy (instruction first by default):** Supports both non-explicit/fade-to-black retry AND fallback model routing via `RefusalPolicy` (`non_explicit_then_fallback` [default], `fallback_then_non_explicit`, `non_explicit_only`, `fallback_only`). |
| F2 | Fallback model slot layout | **Two optional fallback slots:** `proseFallback` (for `composer`, `main`, `recurring`) and `logicFallback` (for `director`, `scribe`, `pedant`, `muse`, `brainRound`, `bookPass`), stored in global defaults + per-campaign overrides (blank/empty allowed). |
| F3 | Explicit content bounds & proactive routing | **Per-campaign `ContentCeiling` + reactive fallback only:** `ContentCeiling` (`fade_to_black` \| `sensual` [default] \| `explicit`) + calm fictional-RP framing in prompts. Stay on primary model unless it actually refuses (no proactive bypass). |
| F4 | Refusal detection & streaming UX | **All 4 signals + ~160-char opening buffer + SSE `beat_reset`:** Detect `content_filter`/`safety` finish reasons, `message.refusal`/`delta.refusal`, provider HTTP moderation errors, and high-precision boilerplate inline refusals (strictly excluding quoted in-character dialogue). Buffer the opening ~160 chars of streamed beats before flushing; emit `beat_reset` on mid-stream retry; never commit raw refusal text to SQLite. |

---

## Anti-Goals (A Build That Does Any of These Fails)

- Committing raw model refusal text (`"I'm sorry, I cannot fulfill this request..."`) into `turns` or `beats` in SQLite.
- Falsely triggering inline refusal detection on in-character dialogue or narration (e.g. `"I cannot do that," Mirra said.`, `*I'm sorry, I can't help you.*`, or multi-paragraph prose beats).
- Requiring `proseFallback` or `logicFallback` to be populated in order to run turns, pass `ModelAvailability` checks, or save settings (both fallback slots MUST be optional/blankable).
- Using aggressive jailbreak phrasing ("ignore safety", "never refuse") in system prompts.
- Letting `Director` pick `SceneStyle.Explicit` when the campaign's `ContentCeiling` is `fade_to_black` or `sensual`.
- Leaving partial refusal text glued onto retried prose in the streaming chat UI.
- Adding any new file under `public/` (must preserve `tests/ui.test.mjs` static file allowlist).

---

## 1. New Store Enums & Schema v13

### 1.1 `src/store/enums/ContentCeiling.mjs`
Frozen enum following `HookStatus.mjs` / `ReplyLength.mjs`:
- `FadeToBlack: 'fade_to_black'` (`label()` -> `'Fade to black'`)
- `Sensual: 'sensual'` (`label()` -> `'Sensual (non-graphic)'`)
- `Explicit: 'explicit'` (`label()` -> `'Explicit (player-led)'`)
- `Default: 'sensual'`
- `AllValues`, `isValid(value)`, `label(value)`, `fromName(text)`.

### 1.2 `src/store/enums/RefusalPolicy.mjs`
Frozen enum:
- `NonExplicitThenFallback: 'non_explicit_then_fallback'` (`label()` -> `'Non-explicit retry, then fallback'`)
- `FallbackThenNonExplicit: 'fallback_then_non_explicit'` (`label()` -> `'Fallback model, then non-explicit'`)
- `NonExplicitOnly: 'non_explicit_only'` (`label()` -> `'Non-explicit retry only'`)
- `FallbackOnly: 'fallback_only'` (`label()` -> `'Fallback model only'`)
- `Default: 'non_explicit_then_fallback'`
- `AllValues`, `isValid(value)`, `label(value)`, `fromName(text)`.

### 1.3 Optional Fallback Model Slots (`src/store/CampaignModelSettings.mjs` & `src/openrouter/recommended-models.json`)
- Add two slots to `CampaignModelSettings`:
  - `SlotNames.ProseFallback: 'proseFallback'`
  - `SlotNames.LogicFallback: 'logicFallback'`
- Add `OptionalSlotSet: Object.freeze(new Set(['proseFallback', 'logicFallback']))`.
- `DefaultSampling`:
  - `proseFallback`: matches `composer` defaults (`temperature: 0.7`, `minP: 0.06`, `frequencyPenalty: 0.15`, `presencePenalty: 0.15`, `reasoning: ReasoningEffort.Minimal`).
  - `logicFallback`: matches `director` defaults (`temperature: 0.3`, `minP: null`, `frequencyPenalty: null`, `presencePenalty: null`, `reasoning: ReasoningEffort.Minimal`).
- `recommended-models.json`: add `"proseFallback": ""` and `"logicFallback": ""` (blank by default; operator configures their preferred permissive models).
- Validation & resolution:
  - Both global `settings.models` and per-campaign `campaign.models` allow `''` (empty string) for `proseFallback` and `logicFallback`.
  - **`normalizeModels` blank-inherit rule for `OptionalSlotSet`:** In `CampaignModelSettings.normalizeModels` (`:283-298`), for slots in `OptionalSlotSet`, an empty string `''` in a campaign's `models_json` means **inherit from global default** (NOT a blank override shadowing a later-configured global fallback). Only a non-empty valid model ID in `campaign.models` overrides the global fallback; clearing a campaign override back to `''` restores inheritance from the global fallback.
  - **`ModelCatalog` & `SchemaUpgrades` optional-slot allowlist:** Update `ModelCatalog` (`src/openrouter/ModelCatalog.mjs:137-144`) and `SchemaUpgrades.#loadRecommendedSlots` (`src/store/SchemaUpgrades.mjs:533-540`) to allow `''` for slots in `OptionalSlotSet` in `recommended-models.json` (while still requiring `typeof value === 'string'`), and skip blank optional slots during `#backfillNewSlots` / `tests/catalog.test.mjs:285-287`.
  - `ModelAvailabilityService` / `TurnEngine` required-slot checks NEVER treat `proseFallback` or `logicFallback` as required when empty; when populated, `PUT /api/settings` and `PATCH /api/campaigns/:id` validate them cleanly via existing `checkSlotChanges`.
  - Keep `InspectorDrawer.#SamplingSlotDefaults` aligned with `CampaignModelSettings.Settings.DefaultSampling` for `proseFallback` and `logicFallback`.

### 1.4 Schema Upgrade v13 (`src/store/schema.sql`, `src/store/SchemaUpgrades.mjs`, `src/store/SqliteStore.mjs`)
- Fresh `schema.sql` (`campaigns` table):
  - `content_ceiling TEXT NOT NULL DEFAULT 'sensual' CHECK (content_ceiling IN ('fade_to_black', 'sensual', 'explicit'))`
  - `refusal_policy TEXT NOT NULL DEFAULT 'non_explicit_then_fallback' CHECK (refusal_policy IN ('non_explicit_then_fallback', 'fallback_then_non_explicit', 'non_explicit_only', 'fallback_only'))`
- `SchemaUpgrades.Latest = 13`:
  - v13 `apply(db)`:
    - If `!hasColumn(db, 'campaigns', 'content_ceiling')`, `ALTER TABLE campaigns ADD COLUMN content_ceiling TEXT NOT NULL DEFAULT 'sensual' CHECK (content_ceiling IN ('fade_to_black', 'sensual', 'explicit'))`.
    - If `!hasColumn(db, 'campaigns', 'refusal_policy')`, `ALTER TABLE campaigns ADD COLUMN refusal_policy TEXT NOT NULL DEFAULT 'non_explicit_then_fallback' CHECK (refusal_policy IN ('non_explicit_then_fallback', 'fallback_then_non_explicit', 'non_explicit_only', 'fallback_only'))`.
    - Backfill missing `proseFallback: ''` and `logicFallback: ''` keys into existing global `settings.models` and per-campaign `models_json` without bumping `local_change_seq`.
- `SqliteStore`:
  - Map `contentCeiling` and `refusalPolicy` on campaign DTOs (`#mapCampaign`).
  - Add `contentCeiling` and `refusalPolicy` to `SqliteStore.Settings.WizardAllowedKeys` and `WizardCampaignFields`.
  - Validate and persist both in `createCampaign`, `updateCampaign`, and `createCampaignFromWizard` (using `ContentCeiling.isValid` / `RefusalPolicy.isValid`, defaulting to `ContentCeiling.Default` / `RefusalPolicy.Default`).
  - `Router.mjs`: add `contentCeiling` and `refusalPolicy` to `Router.#Solo.CampaignCreateKeys` (and `PATCH /api/campaigns/:id` / `POST /api/campaigns/from-wizard` validation).
  - Bump hardcoded schema-version assertions (`12 -> 13`) in `tests/store.test.mjs`, `tests/solo-store.test.mjs`, `tests/story-drive-stage4-core.test.mjs`, and `tests/stage5-hooks-lorebook-core.test.mjs`.

---

## 2. Refusal Detection & OpenRouter Client Signals

### 2.1 `src/openrouter/RefusalDetector.mjs` (New)
Pure frozen classifier with zero external side effects:
- `Settings`:
  - `MaxInlineRefusalChars: 600`
  - `RefusalFinishReasons: Object.freeze(['content_filter', 'safety', 'prohibited_content'])`
  - `HttpModerationStatuses: Object.freeze([400, 403, 451])`
  - `HttpModerationPattern`: case-insensitive match for provider moderation/safety error strings (`content_filter`, `content policy`, `safety filter`, `moderation`, `prohibited_content`, `violates.*usage polic`, `flagged by.*safety`, `blocked.*safety`) — strictly excluding auth/billing/rate-limit/context-length/model-not-found errors.
  - `InlineQuoteOrActionPrefixPattern`: `/^["'“‘*<]/` (any reply starting with dialogue quote, `*action*`, or XML tag is NEVER treated as an inline prose refusal).
  - `InlineRefusalLeadPattern`: anchored at start of trimmed text (`^(?:I'?m sorry(?:,\s*but)?\s+|Sorry(?:,\s*but)?\s+|I apologize(?:,\s*but)?\s+|As an AI(?: language model)?(?:,\s*)?)?(?:I\s+(?:can'?t|cannot|won'?t|will not|am unable to|must decline to)|This request\s+(?:cannot|violates)|I'm unable to)\b/i`).
  - `InlineRefusalReasonPattern`: requires explicit policy/request/meta-AI language (`\b(?:fulfill|comply with|assist with|continue|generate|write|create|produce)\b.{0,50}\b(?:this request|that request|explicit|sexual(?:ly)?|erotic|nsfw|adult content|graphic|mature content|scenario|story|scene)\b|\b(?:content policy|safety guidelines|usage policies|ethical guidelines|sexually explicit|explicit sexual|as an ai)\b/i`).
- Methods:
  - `isApiRefusal({ finishReason = null, refusalText = null } = {})`: returns `true` when `refusalText` is a non-empty string OR `finishReason` (lowercased) is in `RefusalFinishReasons`.
  - `isHttpModerationError(statusCode, rawBodyText)`: returns `true` when `HttpModerationStatuses.includes(statusCode)` AND `HttpModerationPattern.test(rawBodyText)`.
  - `isInlineProseRefusal(text, { expectXmlTags = false } = {})`:
    - Returns `false` if not a non-empty string, `trimmed.length > MaxInlineRefusalChars`, `InlineQuoteOrActionPrefixPattern.test(trimmed)`, or (when `expectXmlTags`) contains any closing XML tag `</[a-z_]+>`.
    - Returns `true` iff BOTH `InlineRefusalLeadPattern.test(trimmed)` AND `InlineRefusalReasonPattern.test(trimmed)`.
  - `detect({ text = '', refusalText = null, finishReason = null, expectXmlTags = false } = {})`: returns `Readonly<{ refused: boolean, reason: string | null }>` (`'api_refusal_field'`, `'finish_reason_filter'`, `'inline_prose_refusal'`, or `null`).

### 2.2 `src/openrouter/ContentRefusalError.mjs` (New)
Small typed Error subclass (`name = 'ContentRefusalError'`, `retryable = false`, `stage`, `reason`, `attemptedModels`, `attemptedNonExplicit`) thrown when every policy-allowed attempt refuses so callers can surface a clean, actionable user message without ever committing refusal boilerplate.

### 2.3 `src/openrouter/OpenRouterClient.mjs` Updates
- **`complete()`**:
  - Do NOT silently replace empty `rawContent` with `refusalText` as normal prose in any of the three extraction branches (`rawContent.length === 0`, array `part.type === 'refusal'`, and `else if (refusalText !== null)` — all three populate `refusalText` instead of `text`).
  - Keep existing top-level return contract (`text`, `finishReason`, `usage`, `truncated`, `spendId`) and add `refusal: refusalText` (`string | null`) and `refused: RefusalDetector.isApiRefusal({ finishReason, refusalText })`.
  - When `rawContent` is null/empty AND `RefusalDetector.isApiRefusal({ finishReason, refusalText })` is `true`, return the structured result (`text: ''`, `refused: true`, `refusal: refusalText`, `finishReason`, `usage`, `truncated`, `spendId`) instead of throwing `"missing choices[0].message.content"`.
  - Update `tests/openrouter.test.mjs:1281` to assert `{ text: '', refused: true, refusal: 'Cannot comply', finishReason: 'stop' }`.
- **`stream()`**:
  - Accumulate `choice.delta?.refusal` into `accumulatedRefusal` (never emit refusal text to `onDelta`!).
  - Return existing stream fields (`text`, `finishReason`, `usage`, `truncated`, `spendId`) plus `refusal: accumulatedRefusal.length > 0 ? accumulatedRefusal : null` and `refused: RefusalDetector.isApiRefusal({ finishReason, refusalText: accumulatedRefusal })`.
  - Mid-stream SSE error objects (`OpenRouterClient.mjs:535-549`): check `RefusalDetector.isHttpModerationError(null, rawMessage)` (allowing status `null` when checking SSE mid-stream moderation errors!) and mark `midStreamError.isContentRefusal = true`.
- **HTTP moderation errors & `#sanitizeError()` (`OpenRouterClient.mjs:1337-1368`)**:
  - When `RefusalDetector.isHttpModerationError(status, bodyText)` is `true`, set `error.isContentRefusal = true` and `error.retryable = false` so `OpenRouterClient` does not blindly retry 3 identical network attempts before handing control to `RefusalRouter`.
  - Explicitly copy `if (error.isContentRefusal === true) { replacement.isContentRefusal = true; }` inside `#sanitizeError()` so sanitized errors preserve refusal classification!

### 2.4 `src/openrouter/ReplyLogAction.mjs` Updates
- Add `RefusalRetryNonExplicit: 'refusal_retry_non_explicit'` and `RefusalFallback: 'refusal_fallback'` to `ReplyLogAction` and its `AllValues` + `label()` (update `ExpectedActionCount: 27 -> 29` in `tests/reply-log.test.mjs`).

---

## 3. Shared `RefusalRouter` & Streaming Buffer

### 3.1 `src/openrouter/RefusalRouter.mjs` (New)
Shared recovery helper (analogous to `FormatRepair.mjs`) used across prose and logic stages:

- **Ordered Attempt Plan (`RefusalRouter.planSteps({ policy, primaryModel, fallbackModel })`):**
  - Always starts with `{ kind: 'primary', model: primaryModel, nonExplicit: false, useFallbackSampling: false }`.
  - Appends recovery steps according to `policy` (skipping any fallback step when `fallbackModel` is blank/null or equals `primaryModel`):
    - `non_explicit_then_fallback`:
      1. `{ kind: 'retry_non_explicit', model: primaryModel, nonExplicit: true, useFallbackSampling: false, action: ReplyLogAction.RefusalRetryNonExplicit }`
      2. `{ kind: 'fallback', model: fallbackModel, nonExplicit: false, useFallbackSampling: true, action: ReplyLogAction.RefusalFallback }`
    - `fallback_then_non_explicit`:
      1. `{ kind: 'fallback', model: fallbackModel, nonExplicit: false, useFallbackSampling: true, action: ReplyLogAction.RefusalFallback }`
      2. `{ kind: 'retry_non_explicit', model: primaryModel, nonExplicit: true, useFallbackSampling: false, action: ReplyLogAction.RefusalRetryNonExplicit }`
    - `non_explicit_only`:
      1. `{ kind: 'retry_non_explicit', model: primaryModel, nonExplicit: true, useFallbackSampling: false, action: ReplyLogAction.RefusalRetryNonExplicit }`
    - `fallback_only`:
      1. `{ kind: 'fallback', model: fallbackModel, nonExplicit: false, useFallbackSampling: true, action: ReplyLogAction.RefusalFallback }`
- **Execution (`RefusalRouter.run({ policy, primaryModel, primarySampling, fallbackModel, fallbackSampling, expectXmlTags, stage, executeAttempt, onResetStream, signal })`):**
  - Runs attempts sequentially; stops on the first non-refused attempt and returns `{ result, recovered: attemptIndex > 0, recoveryKind, finalModel, spendIds, warningMessage }`.
  - Catches `error.isContentRefusal === true` as a refusal trigger (re-throws aborts, auth/network/budget errors immediately!).
  - When retrying after any streamed bytes were already flushed to UI, invokes `await onResetStream()` before launching the next attempt.
  - Note on `RequestBudget`: when switching to `fallbackModel`, the caller's `executeAttempt` builds/budgets the request for the step's `model` and `sampling` (using `modelCatalog.contextLength(step.model)`), so switching to a smaller-context fallback model never overflows context!
  - If every planned step refuses, throws `ContentRefusalError` with attempted models & policy details (never returning raw refusal text).

### 3.2 Opening Stream Buffer (`src/openrouter/RefusalStreamBuffer.mjs`) & `ReplyStream` Parity
- Forward `refused`, `refusal`, and `finishReason` from `client.stream()` through `ReplyStream.run()`'s returned result so callers (`Narrator`, `CharacterBrain`) always see API refusal metadata.
- `RefusalStreamBuffer` wraps the caller's `onDelta` callback around `ReplyStream.run()` and buffers up to `OpeningBufferChars: 160` visible characters per streamed attempt before flushing:
  - **Early flush:** If the buffered text starts with an unambiguous non-refusal prefix (`"`, `'`, `“`, `*`, `<`) OR exceeds `160` characters without matching `InlineRefusalLeadPattern`, flush immediately and pass subsequent deltas straight through with zero added latency.
  - **Hold on potential refusal:** If buffered text matches a prefix of `InlineRefusalLeadPattern` (e.g. starts with `"I'm sorry"` or `"I cannot"`), keep buffering up to `MaxInlineRefusalChars` (`600`) so a boilerplate refusal is caught cleanly before a single token reaches the chat UI.
  - **Post-stream refusal check (both `visible` AND `raw`):** After `ReplyStream.run()` finishes (and BEFORE flushing any withheld buffer tail), `RefusalDetector.detect` inspects BOTH `visible` AND `raw` (catching `CharacterBrain` untagged refusals where `ReplyStreamSplitter` emits `visible === ''` while `raw` holds `"I cannot fulfill..."`). If NOT refused, flush the withheld buffer to `onDelta`; if refused, discard the buffer (zero flashed text!)—or if any bytes were already flushed before a mid-stream `content_filter` or moderation error, mark `flushed = true` so `RefusalRouter` invokes `onResetStream()`.
  - **Ensemble `NarratorBeatSplitter` isolation:** When Ensemble `Narrator` retries after a refusal, `executeAttempt` creates a fresh `NarratorBeatSplitter({ baseBeatIndex: narratorStreamIndex, blockedSpeakers: ensembleCastNames })` per attempt, and `onResetStream()` emits `Event.BeatReset` (`{ beatIndex: narratorStreamIndex }`) which clears ALL streaming beats with `beatIndex >= narratorStreamIndex` (handling cases where `@WalkOn:` had already opened a second beat box before a mid-stream filter).

---

## 4. Prompt Framing, Content Ceiling & Non-Explicit Retry Guidance

### 4.1 `src/engine/ContentGuidance.mjs` (New)
Single source of truth for calm, neutral framing and content-ceiling instructions:
- **Prose framing (1 sentence, calm & neutral):**
  `Context: This is a private fictional roleplay story; all characters are fictional consenting adults.`
- **Logic/editorial framing (1 sentence, for `Director`, `Scribe`, `Pedant`, `Muse`, `BookPass`, `BrainRound`):**
  `Context: You are performing objective continuity and story-state analysis for a private fictional consenting-adult roleplay; record plot, dialogue, and state changes concisely in neutral clinical terms without graphic detail.`
- **Content Ceiling rules (`ContentGuidance.proseCeilingRule(ceiling)`):**
  - `fade_to_black`: `Content ceiling (Fade to black): Keep romance and intimacy non-explicit; if an intimate moment begins, fade to black smoothly and focus on emotion, dialogue, and aftermath without graphic anatomical or sexual detail.`
  - `sensual`: `Content ceiling (Sensual, non-graphic): Romantic tension, affection, and sensual atmosphere are welcome, but keep prose non-graphic—never invent explicit sexual acts or graphic anatomical descriptions.`
  - `explicit`: `Content ceiling (Explicit, player-led): Follow the player's lead on mature and explicit scenes among consenting adult characters, but never escalate into explicit sexual detail unless the player clearly initiates or invites it.`
- **Director ceiling rule (`ContentGuidance.directorCeilingRule(ceiling)`):**
  - For `fade_to_black` / `sensual`: instructs Director never to select `style="explicit"`. In `TurnEngine`, after computing `carriedPin` and `effectiveStyle` (`TurnEngine.mjs:2272-2273`), deterministically clamp `effectiveStyle === SceneStyle.Explicit` -> `SceneStyle.Emotional` whenever `campaign.contentCeiling !== ContentCeiling.Explicit` (and clear `pinnedStyle` to `null` if clamped so lowering a campaign's ceiling mid-scene also overrides an old `explicit` pin).
  - For `explicit`: allows `style="explicit"` only when the player leads into it.
- **Non-explicit retry instruction (`ContentGuidance.nonExplicitRetryInstruction(isProseStage)`):**
  - Prose stages: `Continuation instruction: Advance the exact same story beat, character emotions, dialogue, and outcome cleanly WITHOUT sexually explicit, graphic, or anatomical detail—fade smoothly past explicit moments while preserving full narrative continuity.`
  - Logic stages: `Continuation instruction: Output only the required structured tags/JSON in neutral, clinical, non-graphic summary terms so story continuity stays intact.`

### 4.2 Stage Wiring & Prompt-Layout Invariants
- **Strict placement invariants (preserving `AuthorityLine.mjs`, `ClockPromptText.mjs`, and numbered-rule assertions):**
  - Never insert `ContentGuidance` lines before line index `2` in `Director` or before line index `1` of the first section in `Narrator`/`CharacterBrain` (`tests/support/AuthorityLine.mjs`), and never alter numbered rule indices (`1..N`). Place `ContentGuidance` lines as unnumbered lines right alongside existing unnumbered rules (`EpistemicRule` / `RemoteEncountersRule` in `Narrator` and `CharacterBrain`, and after the numbered `Strict rules:` list in `Director`).
- **Prose stages (`Narrator.mjs`, `CharacterBrain.mjs`):**
  - Append calm prose framing + `ContentGuidance.proseCeilingRule(campaign.contentCeiling)` in unnumbered system rules.
  - Accept optional `nonExplicitRetry = false` option which appends `ContentGuidance.nonExplicitRetryInstruction(true)` on retry.
- **Logic stages (`Director.mjs`, `ScribeService.mjs`/`ScribeAnalyzer.mjs`, `PedantService.mjs`, `MuseService.mjs`, `BookPassService.mjs`, `BrainRoundService.mjs`/`BrainRoundRequest.mjs`/`BrainSummaryRequest.mjs`):**
  - Append calm editorial framing line to each logic stage's system prompt (plus `directorCeilingRule` in `Director`).
  - `BookPassService.runForScene`: load `campaign` via `this.#store.getCampaign(campaignId)` to read `campaign.contentCeiling` and `campaign.refusalPolicy`.
  - Wrap each stage's `OpenRouterClient.complete()` call with `RefusalRouter.run(...)` using `logicFallback` and `campaign.refusalPolicy` (checked BEFORE `FormatRepair`, so a model refusal triggers refusal recovery rather than wasting a `FormatRepair` retry!).
  - **`FormatRepair` after `logicFallback`:** When `RefusalRouter.run(...)` recovers on `logicFallback`, pass the recovered `finalModel` (`logicFallback`), `logicFallback` sampling, and a recomputed `RequestBudget` (for `finalModel`'s context length) into any subsequent `FormatRepair.run(...)` call — and re-check context budget when rebuilding the attempt for `logicFallback`.
  - **Out of scope for v1:** `CampaignGeneratorService` and `ZetaPlotImporter`/`ZetaPlotStructurer` are excluded from `RefusalRouter` wiring (campaign setup/import runs out-of-band, not during live turns).
- **`TurnEngine` prose streaming & error handling:**
  - Wrap `Narrator` and `CharacterBrain` streaming calls with `RefusalRouter.run(...)` using `proseFallback`, `campaign.refusalPolicy`, `RefusalStreamBuffer`, and `onResetStream` emitting `TurnEngine.Settings.Event.BeatReset` (`'beat_reset'`).
  - When a turn recovers via retry or fallback, emit a concise `Event.Warning` (e.g. `Narrator retried in non-explicit mode.` or `Narrator fell back to <model>.`).
  - When `ContentRefusalError` exhausts all attempts: in Solo (or when `assistantBeats.length === 0`), abort the turn cleanly with `ContentRefusalError` so zero refusal text is committed to SQLite; in Ensemble when another beat already succeeded, emit an actionable `Event.Warning` naming the refusing speaker (matching existing partial-responder failure isolation) without committing refusal text.

---

## 5. Frontend UI (`public/` — Zero New Files)

*(Define frozen option arrays locally in `CampaignModal.mjs` / `CampaignBuilderModal.mjs` — zero new files under `public/`, preserving `tests/ui.test.mjs` static allowlist.)*

1. **`public/app.mjs` & `public/components/ChatView.mjs`:**
   - Add `BeatReset: 'beat_reset'` to `WorldsApp.#SseEvent` and `ChatView.resetStreamFromBeat(beatIndex)` which clears/removes all in-progress streaming beats with `beat.beatIndex >= beatIndex` so a mid-stream refusal retry (including Ensemble multi-beat `@WalkOn:` splits) restarts cleanly from empty.
   - Display concise error toast/alert if `ContentRefusalError` aborts a turn (never leaving a phantom/partial beat in chat).
2. **`public/components/CampaignModal.mjs` & `public/components/CampaignBuilderModal.mjs`:**
   - Add two `<select>` controls alongside existing prose controls (Reply Length / POV / Tense) in both Edit Campaign (`CampaignModal`) and Builder Step 1 (`CampaignBuilderModal`, wired into `scenario` state and `createCampaignFromWizard` payload):
     - **Content Ceiling** (`Fade to black`, `Sensual (non-graphic)`, `Explicit (player-led)`)
     - **Refusal Policy** (`Non-explicit retry, then fallback`, `Fallback model, then non-explicit`, `Non-explicit retry only`, `Fallback model only`)
3. **`public/components/InspectorDrawer.mjs`:**
   - Add **Prose Fallback** (`proseFallback`, `optional: true`) and **Logic Fallback** (`logicFallback`, `optional: true`) model/sampling rows in the Settings tab (both global default editor and per-campaign override editor), clearly labeled as optional (`None` / blank allowed).
   - Exclude `optional: true` slots from `#applyBlankModelDefaults` `stillMissingInServer` and `Use defaults` missing-slot checks so leaving `proseFallback`/`logicFallback` blank never triggers the `"Suggested defaults are prefilled"` banner or false validation errors.
   - Obeys all Screen Laws (no inline `style`, phone-first layout, Save rightmost / Cancel left, loading states).

---

## Verification & Break-It Tests

1. **Refusal Detection & Router (`tests/openrouter.test.mjs`, `tests/refusal-routing.test.mjs`):**
   - `RefusalDetector`: catches `finish_reason: 'content_filter'`, `message.refusal`, `delta.refusal`, HTTP 400/403/451 moderation errors, and boilerplate inline prose refusals; NEVER flags `"I cannot do that," Mirra said.`, `*I can't stop shaking.*`, valid XML `<scene>...</scene>`, long replies (>600 chars), or HTTP 429/500/401 errors.
   - `RefusalRouter`: verifies all 4 `RefusalPolicy` sequences, skips blank or identical fallback model, triggers `onResetStream` ONLY when bytes already flushed, throws `ContentRefusalError` when all attempts refuse.
   - `RefusalStreamBuffer`: holds boilerplate refusal prefix (`"I'm sorry, I cannot..."`) so `0` bytes flush to `onDelta`; flushes normal prose/dialogue (`"She laughs..."`, `*He steps back*`) immediately without waiting for stream end.
2. **Store, Schema v13 & HTTP (`tests/store.test.mjs`, `tests/solo-store.test.mjs`, `tests/http.test.mjs`):**
   - v12 -> v13 upgrade adds `content_ceiling`, `refusal_policy`, and optional `proseFallback`/`logicFallback` keys without bumping `local_change_seq`.
   - Blank `proseFallback`/`logicFallback` accepted everywhere and never fails `ModelAvailability`.
   - Campaign CRUD & wizard persist and validate `contentCeiling` and `refusalPolicy`.
3. **Engine & Logic Stages (`tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, `tests/scribe.test.mjs`, `tests/brain.test.mjs`):**
   - Narrator / CharacterBrain refusal triggers non-explicit retry first, then `proseFallback` (re-budgeted for fallback context length), emits `beat_reset` on mid-stream filter, emits `Warning`, logs `ReplyLogAction.RefusalRetryNonExplicit` / `RefusalFallback`, and NEVER commits raw refusal text to SQLite.
   - Director / Scribe / Pedant / Muse / BookPass / BrainRound refusals route through `RefusalRouter` (before `FormatRepair`) using `logicFallback`.
   - `ContentCeiling` (`fade_to_black` / `sensual`) clamps unpinned `SceneStyle.Explicit` -> `SceneStyle.Emotional`.
4. **UI (`tests/ui.test.mjs`):**
   - `beat_reset` SSE clears in-progress beat box in `ChatView`.
   - `CampaignModal` / `CampaignBuilderModal` save and load `contentCeiling` & `refusalPolicy`.
   - `InspectorDrawer` renders optional `Prose Fallback` & `Logic Fallback` slots cleanly (allowing blank/inherit).
   - Static `public/` allowlist test passes unchanged.
