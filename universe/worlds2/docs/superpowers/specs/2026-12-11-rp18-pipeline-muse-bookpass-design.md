# Scribe / Pedant / Muse Pipeline, `Go on...`, `Suggest a reply`, Format-Miss Retries & Project 3 Book Pass (`RP #18`) — Design Spec

Date: 2026-12-11
Scope: `universe/worlds`
Status: Approved by operator (2026-12-11; builder-checked)
Ledger items covered: `RP #18` remainder (`docs/MAJOR-TASKS-LEDGER.md`, `docs/RP-TUNING-LEDGER.md`)

---

## 1. Locked Operator Decisions (2026-12-11)

| Fork | Question | Decision |
|---|---|---|
| Q1 | Scope of this `RP #18` pass | **Option B:** Full `RP #18` in one spec (dedicated Pedant slot, upgraded Muse + Composer actions, Project 3 periodic scene-scoped Book Pass, and shared format-miss reformat retries). |
| Q2 | Pedant model slot & verification flow | **Option A:** Dedicated `pedant` model & sampling slot, single-stage LLM call + existing deterministic code guards + format-miss retry. |
| Q3 | Muse model slot & upgrade scope | **Option B:** Dedicated `muse` model & sampling slot, enabled in both Solo & Ensemble, reading Stage 5 `campaign_hooks` + Scribe `threads`, `RequestBudget` + `maxTokens`, rich scene/tone context, and strict tagged parser. |
| Q4 | `Go on...` & `Suggest a reply` split | **Two distinct Composer actions (Solo & Ensemble):** (1) **`Go on...`** with **`Include me`** checkbox (default OFF) — live turn continuing the scene naturally; OFF never speaks/acts for the player, ON allows a brief, natural player reaction/short response; (2) **`Suggest a reply`** — calls `models.muse` to draft 1–3 candidate messages from the player's perspective using chat history + player card (clickable to fill composer, never auto-sent). Inspector **`Suggest development`** stays upgraded for plot nudges. |
| Q5 | Project 3 periodic scene-scoped book pass trigger & authority | **Option A:** Auto-run inside async post-turn bookkeeping every `N` completed scenes (configurable global setting `bookPassInterval`, default `1`, `0` = manual only) + manual **Run book pass** button in Ensemble Memory tab; appends directly to the Scribe log. |
| Q6 | Book Pass model slot | **Option A:** Dedicated `bookPass` model & sampling slot (9 slots total: `director`, `composer`, `main`, `recurring`, `scribe`, `pedant`, `muse`, `bookPass`, `brainRound`). |
| Q7 | Format-miss reformat retry coverage | **Option A:** All non-streaming structured-output logic stages (`Director`, `Pedant`, `Muse`, `BookPass`, `BrainRound`, plus refactoring `Scribe`) share one budgeted 1-shot format-miss repair helper. Streaming prose stages (`Narrator`, `CharacterBrain`) keep single-shot soft fallbacks. |

---

## 2. Goals & Anti-Goals

### Goals
1. Decouple **Pedant**, **Muse**, and **Book Pass** into independent per-campaign & global model/sampling slots with seamless upgrade migration for existing SQLite databases.
2. Eliminate context overflows and parser fragility in **Muse**, connect it to Stage 5 `campaign_hooks` in both Solo and Ensemble, and deliver **`Suggest a reply`** (1–3 player-perspective drafts) and **`Go on...` + `Include me`** (live continue-scene turns) in the Composer.
3. Ship **Project 3 periodic scene-scoped Book Pass** (`BookPassService`) on a dedicated heavier-model slot to audit completed scenes, close/update Scribe threads, and retire stale/duplicate facts without blocking play.
4. Centralize budgeted 1-shot **format-miss reformat retries** (`FormatRepair`) across all 6 structured-output logic stages.

### Anti-Goals (A Build That Does Any of These Fails)
- Rebuilding `turns` or `spend_log` tables in SQLite (no destructive table migrations; `turns.mode` and `spend_log.stage` CHECK constraints stay intact).
- Upgrading an existing DB with blank `pedant` / `muse` / `bookPass` slots that silently break Pedant on the very next turn.
- Blocking normal turns because an unserved `muse` or `bookPass` model is configured (only turn-relevant slots block turn routes).
- Leaking `secretPremise`, hidden Scribe facts, `glossary_entries.secretNotes`, or `<thoughts>` into **`Suggest a reply`** (player-perspective drafts must know only what the player knows).
- Auto-sending a `Suggest a reply` or `Suggest development` draft without the player clicking **Send**.
- Letting `Go on...` with `Include me` OFF speak or act for the player, or letting multiple Ensemble cast brains puppeteer the player when `Include me` is ON.
- Triggering a format-miss repair retry on a legitimate empty / no-op response (e.g. Pedant finding nothing, Book Pass finding nothing, Scribe returning no changes, or a truncated reply).
- Allowing Book Pass to modify or end `pinned` facts or violate absent-cast collision guards.
- Adding new files under `public/components/` (keep UI edits inside existing `ComposerBar.mjs`, `InspectorDrawer.mjs`, `GlossaryTab.mjs`, `api.mjs`, `app.mjs`, `styles.css` so the pinned public file audit stays tight).

---

## 3. Part 1 — Model Slots (`pedant`, `muse`, `bookPass`), Settings & Schema v11

### 3.1 Nine Model & Sampling Slots

Add `pedant`, `muse`, and `bookPass` to the canonical slot list everywhere slots are enumerated:

1. **`src/openrouter/recommended-models.json`:**
   ```json
   {
     "defaultSlots": {
       "director": "deepseek/deepseek-v4.1-flash-1017",
       "composer": "google/gemini-3.8-flash",
       "main": "google/gemini-3.8-flash",
       "recurring": "deepseek/deepseek-v4.1-flash-1017",
       "scribe": "deepseek/deepseek-v4.1-flash-1017",
       "pedant": "deepseek/deepseek-v4.1-flash-1017",
       "muse": "google/gemini-3.8-flash",
       "bookPass": "google/gemini-3.8-flash",
       "brainRound": "deepseek/deepseek-v4.1-flash-1017"
     }
   }
   ```
2. **`src/store/CampaignModelSettings.mjs`:**
   - `Settings.Slots`: `['director', 'composer', 'main', 'recurring', 'scribe', 'pedant', 'muse', 'bookPass', 'brainRound']` (and matching `SlotSet`, `emptyModels()`, JSDoc).
   - `Settings.DefaultSampling` additions:
     - `pedant`: `{ temperature: 0.2, minP: null, frequencyPenalty: null, presencePenalty: null, reasoning: ReasoningEffort.Minimal }`
     - `muse`: `{ temperature: 0.7, minP: 0.06, frequencyPenalty: 0.15, presencePenalty: 0.15, reasoning: ReasoningEffort.Minimal }`
     - `bookPass`: `{ temperature: 0.2, minP: null, frequencyPenalty: null, presencePenalty: null, reasoning: ReasoningEffort.Low }`
   - Existing `normalizeSampling` already fills missing slot sampling keys from `DefaultSampling` on read without destructive migration.
3. **`src/openrouter/ModelCatalog.mjs`:**
   - Update `#DefaultSlots` (or derive directly from `CampaignModelSettings.Settings.Slots`) to include all 9 slots.
4. **`src/openrouter/ModelAvailabilityService.mjs`:**
   - `TurnSlots`: stays `['director', 'composer', 'main', 'recurring', 'scribe']`.
   - `#Slots`: `CampaignModelSettings.Settings.Slots` (all 9 slots checked on `checkSlotChanges`).
   - Route-scoped availability enforcement in `Router.mjs`:
     - Turn routes (`POST /turns`, `POST /turns/regenerate`): keep `profile.requiredModelSlots` (Solo stays `['director', 'composer']`, `includeOverrides: false`; Ensemble uses `TurnSlots` + overrides), appending `'pedant'` ONLY when `profile.runsPedant && settings.pedantEnabled && resolvedModels.pedant.trim().length > 0`. Never blocked by `muse`, `bookPass`, or `brainRound`.
     - Muse routes (`POST /memory/muse`, `POST /muse/replies`): check `#requireCampaign(campaignId)` and `slots: ['muse'], includeOverrides: false`. Both routes belong in `isLlmRoute`.
     - Manual Book Pass route (`POST /memory/book-pass`): add to `isLlmRoute`, check `#requireEnsembleCampaign(campaignId)`, `#requireIdleCampaign(campaignId)`, and check `slots: ['bookPass']` plus `'scribe'` when unread turns exist in the target scene (`includeOverrides: false`).
     - Existing Brain Round route: unchanged (`['brainRound']` + optional `['scribe']`).
     - Existing Scribe update / Tell routes: unchanged (`TurnSlots` or `['scribe']`).
5. **`src/server.mjs`:**
   - `seedDefaultModelsIfEmpty`: iterate `CampaignModelSettings.Settings.Slots` instead of a hardcoded 6-slot array.
   - Wire `BookPassService` (optional `bookPassService = null` on `TurnEngine` and `Router` constructors so existing test harnesses stay compatible) and pass `modelCatalog` into `MuseService`.
6. **`src/openrouter/ReplyLogAction.mjs`:**
   - Add enum entries and `label()` cases for:
     - `DirectorRepair: 'director_repair'`
     - `PedantRepair: 'pedant_repair'`
     - `MuseSuggestRepair: 'muse_suggest_repair'`
     - `MuseReplyOptions: 'muse_reply_options'`
     - `MuseReplyOptionsRepair: 'muse_reply_options_repair'`
     - `BookPass: 'book_pass'`
     - `BookPassRepair: 'book_pass_repair'`
     - `BrainRoundRepair: 'brain_round_repair'`
   - `SpendStage` stays unchanged (`director`, `mind`, `composer`, `scribe`, `pedant`, `muse`); `BookPass` logs spend under `SpendStage.Scribe`.

### 3.2 Global Setting `bookPassInterval` & Schema v11 (`src/store/SchemaUpgrades.mjs`, `src/store/schema.sql`, `src/store/SqliteStore.mjs`)

1. **`schema.sql` (`scribe_books` & `brain_round_characters`):**
   - `scribe_books`: add column `last_book_pass_scene INTEGER NOT NULL DEFAULT 0 CHECK (last_book_pass_scene >= 0)`.
   - `brain_round_characters`: add nullable column `repair_spend_id TEXT REFERENCES spend_log(id) ON DELETE SET NULL` (included in `getLastBrainRound`'s spend `UNION` so Brain Round repair spend is counted accurately in `costUsd`).
2. **`SchemaUpgrades` v11 (`SchemaUpgrades.Latest = 11`):**
   - Add `last_book_pass_scene` to `scribe_books` if missing.
   - Add `repair_spend_id` to `brain_round_characters` if missing.
   - Backfill missing `pedant`, `muse`, `bookPass` keys in global `settings` (`key = 'models'`) and per-campaign `campaigns.models_json` ONLY when `!Object.hasOwn(parsedModels, slotKey)` AND with two preservation guards:
     - **Skip empty `'{}'` campaign overrides** (`Object.keys(parsedModels).length === 0`) so campaigns inheriting from global settings keep `'{}'` inheritance intact.
     - **Skip global `settings.models` if empty or all existing slot values are blank (`''`)** so `WorldsServer.seedDefaultModelsIfEmpty` still seeds all 9 slots on first boot.
     - When eligible: `pedant` defaults to existing non-empty `parsedModels.scribe` else `recommendedSlots.pedant`; `muse` defaults to `recommendedSlots.muse`; `bookPass` defaults to `recommendedSlots.bookPass`. Never overwrites any existing key (even an explicit `''`).
3. **`SqliteStore`:**
   - Add `BookPassIntervalKey: 'bookPassInterval'`, `BookPassIntervalDefault: 1`, `BookPassIntervalMin: 0`, `BookPassIntervalMax: 50`.
   - Expose `bookPassInterval` in `getSettings()` and accept/validate integer `0..50` in `updateSettings()` and `Router.#SettingsAllowedKeys`.
   - Extend `getScribeBook(campaignId)` to include `lastBookPassScene` (number, default `0`), and add `updateScribeBookPassScene(campaignId, sceneNumber)` that updates `last_book_pass_scene` and triggers `onChange` for R2 auto-sync (`saveScribeBook`'s `ON CONFLICT DO UPDATE` leaves `last_book_pass_scene` untouched).
   - **Rollback clamp:** In `deleteLastAssistantTurn`, `deleteLastTurnPair`, and `regenerateLastTurn` rollback, clamp `last_book_pass_scene = MIN(last_book_pass_scene, MAX(0, restoredSceneState.sceneNumber - 1))` so deleting or regenerating a scene-transition turn back into Scene `N` allows Scene `N` to be audited again when it next closes.

---

## 4. Part 2 — Shared Budgeted Format-Miss Repair Helper (`src/openrouter/FormatRepair.mjs`)

One frozen utility class `FormatRepair` (`static Settings = Object.freeze({...})`, `static { Object.freeze(this); }`) shared across all 6 structured-output logic stages (eliminating duplicated repair-budget trimming).

### 4.1 Contract: `FormatRepair.buildUserPrompt` & `FormatRepair.run`

```js
/**
 * @param {{
 *   repairInstructions: ReadonlyArray<string>,
 *   invalidOutput: string,
 *   originalUserPrompt: string,
 *   previousOutputHeading?: string,
 *   originalInputHeading?: string,
 * }} options
 * @returns {string}
 */
FormatRepair.buildUserPrompt(options)

/**
 * @param {{
 *   client: {complete: Function},
 *   model: string,
 *   systemPrompt: string,
 *   originalUserPrompt: string,
 *   invalidOutput: string,
 *   repairInstructions: ReadonlyArray<string>,
 *   budget: {limitTokens: number | null, estimate: (text: string) => number, fits: (used: number, text: string) => boolean},
 *   sampling: Readonly<{temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string}>,
 *   maxTokens: number,
 *   stage: string,
 *   campaignId: string,
 *   logContext: object,
 *   previousOutputHeading?: string,
 *   originalInputHeading?: string,
 *   signal?: AbortSignal | null,
 * }} options
 * @returns {Promise<{completion: object | null, skippedBudget: boolean}>}
 */
FormatRepair.run(options)
```

- Preserves `ScribeService`'s existing prompt layout (`Previous invalid output:` BEFORE `Original input:`) so all existing Scribe repair tests stay verbatim-compatible:
  ```
  <repairInstructions joined by \n>

  Previous invalid output:
  <trimmedInvalidOutput>

  Original input:
  <originalUserPrompt>
  ```
  (Allowing custom heading overrides if needed; `ScribeService` can also call `FormatRepair.buildUserPrompt` during batch sizing.)
- Budget fitting (does NOT require `charsPerToken`, working identically with `Director.planTurn`'s `{ limitTokens, estimate, fits }` budget):
  - If `budget.limitTokens !== null`: compute `systemTokens = budget.estimate(systemPrompt)` and check `budget.fits(systemTokens, fullPrompt)`.
  - If it does not fit: check `budget.fits(systemTokens, promptWithEmptyInvalidOutput)`. If false, return `{ completion: null, skippedBudget: true }`.
  - Otherwise binary-search the longest prefix of `invalidOutput` (`0..invalidOutput.length`) that satisfies `budget.fits(systemTokens, candidatePrompt)` and strip any trailing lone UTF-16 lead surrogate (`/[\uD800-\uDBFF]$/u`).
- Calls `client.complete(...)` once with the provided `model`, `sampling`, `maxTokens`, `stage`, `campaignId`, `logContext`, `signal`, and returns `{ completion, skippedBudget: false }`.

### 4.2 Trigger Matrix Across All 6 Stages

Format repair **NEVER** runs when `completion.truncated === true` or `completion.text.trim().length === 0`.

| Stage | Trigger condition (non-truncated, non-empty reply) | Repair `ReplyLogAction` | Behavior if repair also fails or budget-skipped |
|---|---|---|---|
| **Scribe** (`ScribeService.#analyzeRange`) | `parsed.rows.size === 0 && parsed.refused.length > 0` | `ScribeRepair` | Throws existing `'Scribe returned unparseable output after repair retry.'` (or budget message if skipped). |
| **Pedant** (`PedantService.checkTurn`) | `!isExplicitNone && totalValidRows === 0 && (!hasValidBlock || unrecognizedContentLines > 0)` | `PedantRepair` | Returns `[]` (no corrupt findings filed). |
| **Muse** (`MuseService.suggestDevelopment` & `suggestPlayerReplies`) | Missing/empty `<suggestion>` body (or `0` valid `<option>` tags for replies) | `MuseSuggestRepair` / `MuseReplyOptionsRepair` | Throws clear error (`'Muse returned an invalid suggestion format.'` / `'Muse could not draft reply options.'`). |
| **Book Pass** (`BookPassService.runForScene`) | `parsed.rows.size === 0 && parsed.refused.length > 0 && !isExplicitNone` | `BookPassRepair` | Throws clear error caught by async bookkeeping warning path (manual route surfaces error cleanly). |
| **Director** (`Director.planTurn`) | `parsedPlan.directorMissed === true` (zero recognized XML tags in non-empty output); appends `repairCompletion.spendId` to `spendIds` and merges `ReplyLogAction.DirectorRepair` with `{ overrideAction: true }` | `DirectorRepair` | Falls back to existing safe `directorMissed` default plan (never kills the turn). |
| **Brain Round** (`BrainRoundService.run`) | `answer.proposals.length === 0 && !answer.none`; persists primary `spendId` + optional `repairSpendId` on `brain_round_characters` | `BrainRoundRepair` | Fails that character's row with existing `messages.nothingUsable(name)` and keeps both spend rows recorded. |

---

## 5. Part 3 — Dedicated `pedant` Slot (`src/scribe/PedantService.mjs`)

1. **Model & sampling resolution:**
   - Replace `CampaignModelSettings.resolveForCampaign(this.#store, campaignId).models.scribe` with `.models.pedant`.
   - Replace `.sampling.scribe` with `.sampling.pedant`.
   - Keep `this.#modelProvider` override intact for test injection.
   - If `models.pedant` is blank, throw `'Pedant model is not configured.'` (existing message).
2. **Parser, no-op detection & blank-slot gate:**
   - Add a small static parser classification helper so `PedantService` distinguishes:
     - Legitimate empty / no-findings outputs (`""`, `(none)`, `NONE`, `No findings.`, or valid `===` block headers containing only `(none)`/`none`) -> `[]` with **zero repair call**.
     - Unstructured prose or malformed lines with `totalValidRows === 0 && (!hasValidBlock || unrecognizedContentLines > 0)` -> triggers `FormatRepair.run` once with `ReplyLogAction.PedantRepair` and `SpendStage.Pedant`.
   - In `TurnEngine`, gate `willRunPedant` on non-empty `resolvedModels.pedant` (unless a custom `modelProvider` is injected) so explicitly clearing the `pedant` slot cleanly disables Pedant without logging a warning every turn.
3. **Existing deterministic guards:**
   - All existing contradiction/leak/misspelling guards (`#isPassingFact`, `#appearsInReply`, `#stripOuterQuotes`, Levenshtein check, roster exclusion) stay 100% intact.

---

## 6. Part 4 — Upgraded Muse, `Suggest a reply`, and `Go on...` + `Include me`

### 6.1 `MuseService` Constructor & Slot Resolution (`src/scribe/MuseService.mjs`)

- Constructor accepts optional `modelCatalog = null` (alongside `store`, `client`, `scribeService`, `modelProvider`).
- Model & sampling resolution:
  - Uses `CampaignModelSettings.resolveForCampaign(this.#store, campaignId).models.muse` and `.sampling.muse` (unless `modelProvider` is passed).
  - Throws `'Muse model is not configured.'` if blank.
  - Spend stage: `SpendStage.Muse`.

### 6.2 `MuseService.suggestDevelopment` (Solo & Ensemble Plot Nudge)

- **Route:** `POST /api/campaigns/:id/memory/muse`
  - Replace `#requireEnsembleCampaign(campaignId)` with `#requireCampaign(campaignId)` so **both Solo and Ensemble** campaigns work while unknown IDs still return `404`.
  - Availability check: `slots: ['muse'], includeOverrides: false`.
  - When Ensemble: await active bookkeeping inside `#withCampaignLock(campaignId, { exclusive: false })` before reading Scribe state.
  - On Solo campaigns: skip `scribeService.loadState` (avoid paginating all turns from seq 1) and read only `listCampaignHooks(campaignId)` + latest 12 turns via `store.listTurns(campaignId, { limit: 12 })`.
  - Request body: `{ excludeThreadIds?: string[] }` (unchanged key name for backward compatibility; accepts both raw Scribe thread IDs like `T3` and prefixed hook IDs `hook:<hookId>`).
- **Candidate pool & prioritization:**
  1. Load `campaignHooks = this.#store.listCampaignHooks(campaignId)`.
     - Candidate hook entries (`status === HookStatus.Active` first, then `status === HookStatus.Unused`), each identified as `hook:${hook.id}`, carrying `code`, `text`, `status`, `consequence`.
  2. When Ensemble (`campaign.campaignType !== CampaignType.Solo`): also load Scribe book `state.threads` (open threads `closed === null`), prioritizing threads mentioning a currently present subject first, then remaining open threads.
  3. Unified priority order (filtering out `excludeThreadIds`):
     1. Active `campaign_hooks` (`status === 'active'`)
     2. Scene-relevant open Scribe `threads` (Ensemble)
     3. Unused `campaign_hooks` (`status === 'unused'`)
     4. Remaining open Scribe `threads` (Ensemble)
  4. If none remain, return `null`.
- **Rich context & `RequestBudget`:**
  - Builds `<scene>` from `campaign.sceneState` (day, timeLabel, location, setting, busyLevel, sceneType, situation, active scene facts, present/remote cast or active encounter NPCs), `<campaign>` (`premise`, `secretPremise` if non-empty, `styleNotes`, `tone`), `<target>` (the chosen Hook with its status/consequence OR the chosen Scribe Thread), and budgeted `<recent_messages>` (up to 12 recent messages fitted newest-first under `RequestBudget`, passing `maxTokens: Math.min(replyReserve, 600)`).
  - Prompt instructs Muse to output strictly:
    ```xml
    <suggestion>One vivid narrator event (at most 40 words) that pulls the target hook/thread into the current scene without speaking or acting for the player.</suggestion>
    ```
  - Parser reads `<suggestion>...</suggestion>` via `TagReader`, strips any leading `@:` / `Narrator:` / outer quotes, enforces non-empty text; on format miss triggers `FormatRepair.run` once (`ReplyLogAction.MuseSuggestRepair`).
  - Returns `{ threadId: candidate.id, threadTitle: candidate.title, sourceKind: 'hook' | 'thread', text: '@: ' + body }` (backwards-compatible with existing `{ threadId, threadTitle, text }` consumers).
- **UI placement:**
  - **Ensemble:** Existing Muse card in Inspector **Memory** tab (updated empty-state text: `'No open hooks or threads available for Muse.'`).
  - **Solo:** Compact Muse **Suggest development** section inside Inspector **World Lore & Story Hooks** (`GlossaryTab.mjs`) directly under the Story Hooks list, wired to the same `onMuseSuggest` / `onUseMuse` callbacks.

### 6.3 `MuseService.suggestPlayerReplies` (`Suggest a reply` — Solo & Ensemble)

- **Route:** `POST /api/campaigns/:id/muse/replies`
  - CSRF-protected, `Llm` rate bucket (`isLlmRoute`), `exclusive: false` campaign lock, awaits bookkeeping on Ensemble, checks `slots: ['muse'], includeOverrides: false`.
  - Accepts empty body or `{}` (rejects unknown keys with `400`).
  - Returns `200 { options: Array<{ label: string, text: string }> }` (1 to 3 options).
- **Privacy & Epistemic Isolation (Hard Invariant):**
  - **NEVER** includes `campaign.secretPremise`, `glossary_entries.secretNotes`, hidden Scribe facts, other characters' private cards/lorebooks, or saved `<thoughts>`.
  - **Includes ONLY what the player knows:**
    - Campaign public `premise`, `styleNotes`, `tone`, `prosePov`, `proseTense`.
    - Full **Player character card** (all non-empty fields: name, appearance, personality, traits, habits, behavior, likes, dislikes, speakingStyle, speakingQuirks, scenario/notes); if `campaign.playerCharacterId === null`, omit `<player>` gracefully and draft options from the protagonist/player perspective based on chat history and scene.
    - Current observable `sceneState` (day, time, location, setting, busyLevel, situation, visible scene facts, who is currently present/remote or active encounter NPCs — observable fields only).
    - Recent chat transcript (up to 16 turns fetched directly via `store.listTurns(campaignId, { limit: 16 })`, formatted directly from `beat.text` — NEVER reading `beat.mindPacket` and NEVER routing through `ScribeIntakeAdapter`, which strips player `((...))` thoughts — so the player retains their own `((...))` private thoughts while cast `<thoughts>` are strictly excluded). Fitted newest-first under `RequestBudget`.
- **Prompt & Output:**
  - Instructs Muse to write **3 distinct candidate messages FROM THE PLAYER'S PERSPECTIVE** (varying approach/tone — e.g. direct/inquisitive, cautious/observant, bold/action-oriented — grounded strictly in the player's card and speaking style), matching the campaign's chat format (`"spoken dialogue"` and `*actions*`), strictly concise (1–4 sentences each):
    ```xml
    <option label="2-4 word label">Candidate player message</option>
    <option label="2-4 word label">Candidate player message</option>
    <option label="2-4 word label">Candidate player message</option>
    ```
  - Parser reads `<option>` tags via `TagReader`, validates non-empty text and trims/defaults label (`Option 1..3`), caps at 3 distinct non-empty options.
  - If `0` valid options parsed on a non-truncated, non-empty reply -> triggers `FormatRepair.run` once (`ReplyLogAction.MuseReplyOptionsRepair`). If still 0 -> throws `'Muse could not draft reply options.'`.
  - Uses `maxTokens: Math.min(replyReserve, 1200)`.
- **UI (`public/components/ComposerBar.mjs`, `public/app.mjs`, `public/api.mjs`, `public/styles.css`):**
  - Add **`Suggest a reply`** button in `ComposerBar`'s meta row (alongside `OOC Nudge` and `Preview`, visible in both Solo and Ensemble).
  - Disabled while streaming, when no campaign is active, or while already suggesting (`busyLabel: 'Drafting...'`).
  - Renders a compact dismissible suggestion tray above the textarea with 1–3 cards: each displays `label`, `text`, and a **Use** button (loads `option.text` into the composer textarea, focuses textarea, closes tray — **never auto-sends**), plus **Refresh** and **Dismiss** controls.
  - Switching campaigns or starting a turn aborts any in-flight suggestion request and clears the tray.

### 6.4 `Go on...` + `Include me` Checkbox (Solo & Ensemble)

- **API (`POST /api/campaigns/:id/turns` in `Router.mjs`):**
  - Add optional booleans `continueScene` (default `false`) and `includePlayer` (default `false`) to allowed turn request keys.
  - Validation:
    - Both must be booleans when provided (`400` otherwise).
    - `includePlayer === true` without `continueScene === true` -> `400 'includePlayer can only be used with continueScene.'`.
    - `continueScene === true` with non-empty `text` -> `400 'continueScene turns must not include player message text.'` (when `continueScene === true` and `body.text === undefined`, default `text` to `''` and skip `#readCampaignPlayerMessage(...)`).
    - `continueScene === true` with `mode !== TurnMode.Normal` (when `mode` is provided) -> `400 'continueScene requires normal mode.'`.
  - Passes `{ continueScene, includePlayer }` into `TurnEngine.runTurn(...)`.
- **Storage & Rollback (`SqliteStore.mjs` — Zero Schema Table Rebuild):**
  - Commits via existing `commitStandaloneAssistantTurn` (and regenerates via `replaceStandaloneAssistantTurn`) with:
    - `mode: TurnMode.Normal`
    - `sceneStateBefore`, `encounterNpcsBefore`, `hooksBefore` populated (just like standalone empty `Encounter` turns).
    - `directorPlan` includes `{ ...plan, continueScene: true, includePlayer: Boolean(includePlayer) }`.
  - Update `SqliteStore.#validateStandaloneCommitPayload` to accept `TurnMode.Encounter` OR (`TurnMode.Normal` with `assistantTurn.directorPlan?.continueScene === true`).
  - Generalize `SqliteStore.#isStandaloneEncounterTail(rows)` -> `#isStandaloneAssistantTail(rows)`:
    - Matches when `latestRow.role === TurnRole.Assistant && latestRow.scene_state_before_json !== null && (latestRow.mode === TurnMode.Encounter || (latestRow.mode === TurnMode.Normal && parsedPlan?.continueScene === true)) && (rows.length === 1 || rows[1].role !== TurnRole.User)`.
    - Opening turns have `scene_state_before_json === null` (`directorPlan === null`) and paired assistant turns have `scene_state_before_json === null` (before-state lives on the paired user turn), so only genuine standalone Encounter and standalone Continue turns match!
  - In `TurnEngine`: split `isStandaloneEmptyEncounter` into `isStandalone` (shared by standalone Encounter and standalone Continue for skipping user-beat parsing/committing, preserving `oocNudge`, and standalone persistence) vs `isStandaloneEmptyEncounter` (Encounter-only branches like forcing `effectiveMode = TurnMode.Encounter` and encounter roll behavior).
  - `TurnEngine.regenerateLastTurn` detects standalone turns via `getLatestRegenerableTurn`:
    - If `assistantTurn.mode === TurnMode.Encounter`: regenerates as standalone empty Encounter (existing behavior).
    - If `assistantTurn.mode === TurnMode.Normal` (with `assistantTurn.directorPlan?.continueScene === true`): regenerates with `mode: TurnMode.Normal, continueScene: true, includePlayer: assistantTurn.directorPlan?.includePlayer === true`, preserving `oocNudge` and rolling back `sceneState`, `encounterNpcs`, and `hooks` identically.
  - `deleteLastTurnPair` deletes the standalone assistant turn cleanly and restores all pre-turn state.
- **Engine Prompts (`TurnEngine.mjs`, `Director.mjs`, `Narrator.mjs`, `CharacterBrain.mjs`):**
  - `Director.planTurn` accepts `{ continueScene = false, includePlayer = false }`:
    - When `continueScene === true && includePlayer === false`:
      - Keeps strict `playerAgencyRule`.
      - Passes synthetic turn cue: `[Continue scene: the player yielded the floor without acting. Advance the scene, NPCs, or cast naturally from the last beat without speaking or acting for ${playerLabel}.]`
    - When `continueScene === true && includePlayer === true`:
      - Replaces `playerAgencyRule` for this turn with a bounded opt-in rule allowing a brief, natural reaction or short response from `${playerLabel}` grounded in their card while advancing the scene.
      - Passes synthetic turn cue: `[Continue scene (Include me): advance the scene naturally from the last beat and allow a brief, natural in-character reaction or short response from ${playerLabel}.]`
      - In Ensemble, `TurnEngine` forces `shouldRunNarrator = true` when `continueScene === true && (includePlayer === true || plan.responders.length === 0)` so the **Narrator** delivers the brief player reaction (preventing multiple cast brains from conflicting) AND an empty-cast or `directorMissed` continue turn never hits `ZeroBoxesMessage`.
  - `Narrator.buildMessages` / `Narrator.narrate` accepts `{ continueScene = false, includePlayer = false, playerCardSummary = null }`:
    - `continueScene === true && includePlayer === false`: keeps strict `playerOwnershipRule`, adapts `[Stage note]` (`Narrator.mjs:320-324`) for continue mode instead of referencing a player move, and appends `Continue the scene naturally from the previous beat; do not speak, act, or decide for ${playerShort}.`
    - `continueScene === true && includePlayer === true`: swaps `playerOwnershipRule` for this turn only, suppresses the Solo `WRONG:` anti-player-action example (`Narrator.mjs:269`), adapts `[Stage note]` (`Narrator.mjs:320-324`), and instructs Narrator to weave a brief, natural in-character reaction or short response (1–2 sentences) from `${playerShort}` grounded in `<player_voice>` (supplied from the player card's personality/speaking style) while advancing the scene and ending on an open beat.
  - `CharacterBrain.buildMessages` / `reply` accepts `{ continueScene = false, includePlayer = false }`:
    - Individual cast members ALWAYS keep their strict non-puppeteering boundary (never speak/act for the player); when `continueScene === true`, receives a concise `[Stage note]` line noting the scene is continuing from the previous beat (and if Narrator opened with a brief player reaction, react naturally to it).
- **UI (`ComposerBar.mjs`, `ChatView.mjs`, `app.mjs`, `api.mjs`):**
  - `ComposerBar`: add **`Go on...`** secondary button + compact **`Include me`** checkbox (`checked: false` by default, `id: 'composer-include-me'`). Visible in Solo & Ensemble; disabled while streaming or when no campaign is active. Clicking **`Go on...`** sends `{ text: '', mode: 'normal', continueScene: true, includePlayer, oocNudge }`.
  - `ChatView.mjs`: generalize `#isStandaloneEncounterTail` -> `#isStandaloneAssistantTail` (`turn.mode === 'encounter' || (turn.mode === 'normal' && turn.directorPlan?.continueScene === true)`) so Regenerate & Delete buttons and committed OOC pills work for `Go on...` turns, and pass `continueScene` to `startStreaming` so no blank optimistic User card renders during streaming.
  - `app.mjs` & `api.mjs`: forward `continueScene` and `includePlayer` in `api.runTurn`, generalize `isLastTurnStandaloneEncounter()` -> `isLastTurnStandalone()` for Regenerate/Delete dialogs, and preserve any unsent textarea draft when clicking `Go on...` (clearing only `oocNudge`).

---

## 7. Part 5 — Project 3 Periodic Scene-Scoped Book Pass (`src/scribe/BookPassService.mjs`)

New dedicated service `BookPassService` (Ensemble-only; Solo campaigns have no Scribe book).

### 7.1 What a Book Pass Audits

Given a completed scene `targetSceneNumber` (or latest scene with turns on manual trigger):
1. Loads the current Scribe book (`scribeService.loadState(campaignId)`), all characters, and turns belonging to `targetSceneNumber`.
2. If the scene has zero turns (or unread turns in `targetSceneNumber` have not been processed by Scribe yet in manual mode -> manual route runs `scribeService.updateMemory({ campaignId, upToSeq: sceneMaxSeq })` first so Book Pass audits an up-to-date book rather than raw unread prose!).
3. Selects subjects active in or mentioned in that scene (`ScribeAnalyzer.select` + scene attendees), builds:
   - `SUBJECTS` roster (relevant + cast subjects)
   - `LEDGER` for those subjects (including `pinned` and `hidden` markers)
   - `OPEN THREADS` (ALL currently open Scribe threads with IDs, e.g. `T1 | ... | opened #14`, so any thread touched by this scene can be closed/updated!)
   - `CAMPAIGN HOOKS` (read-only list of active/resolved Stage 5 `campaign_hooks` for continuity awareness)
   - `SCENE TRANSCRIPT` (all turns of `targetSceneNumber`, fitted under `RequestBudget` on `models.bookPass` + `sampling.bookPass`, with `maxTokens: Math.min(replyReserve, 3000)`).
4. **System Prompt (`BookPassService.Prompt`):**
   - Instructs the heavier model to perform a **scene-end audit** of the completed scene and emit ONLY changes needed to keep the Scribe book clean and accurate, using Scribe's existing pipe-delimited blocks:
     - `=== CHANGES`: `F12 | Label | category | FULLER: ... | #n`, `F12 | Label | category | ENDED: reason | #n` (retiring obsolete temporary conditions, resolved statuses, or duplicate facts from this scene), or value updates. Strictly forbids altering or ending any `pinned` fact.
     - `=== THREADS`: `CLOSE T3 | reason | #n` (matching `ScribeAnswer.Settings.CloseThread = /^close\s+(T\d+)$/i`) for any open thread resolved or superseded in this scene, and `OPEN | ... | #n` (at most 2) for any major unresolved plot thread missed by incremental Scribe.
     - `=== FACTS`: only major durable facts or relation shifts missed during the scene (strictly following anti-bloat rules).
     - `=== TOLD`: missed reveals of hidden facts witnessed in this scene.
     - Or `(none)` if the book already reflects the scene accurately.
5. **Parsing, Safety Guards & Application:**
   - Parses with `ScribeAnswer.parseStory(completion.text)`.
   - Recognizes explicit `(none)` / `<none/>` cleanly with zero repair call.
   - On non-truncated, non-empty reply with `parsed.rows.size === 0 && parsed.refused.length > 0 && !isExplicitNone` -> calls `FormatRepair.run` once (`ReplyLogAction.BookPassRepair`, `SpendStage.Scribe`).
   - Filters operations through a shared helper extracted from `ScribeService` (zero duplication across `ScribeService` and `BookPassService`):
     - Allowed operation types (`Change`, `Refine`, `End`, `Fact`, `Told`, `ThreadOpen`, `ThreadClose` — never `Scene` or `Night`).
     - **Explicit `pinned` fact guard:** Drop any `Change`/`Refine`/`End` operation targeting a fact in `state.facts` where `fact.pinned === true` (`ScribeLogCore.Resolvers` does not reject pinned facts on its own).
     - Anti-bloat filters (quoted-dialogue trait rejection, bare `F\d+` label guard).
     - `CastNameMatcher.filterAbsentCastOperations` (absent-cast collision safety using per-turn presence across the target scene's turns).
   - **`ScribeLogCore.append` non-duplicate-read mode (`recordRead = false`):**
     - Add optional `recordRead = true` flag on `stretch` in `ScribeLogCore.append(log, state, operations, stretch)` for `Origin.Story`. Because incremental Scribe runs before Book Pass, scene turn IDs are already in `log.read`. When `recordRead === false`, `ScribeLogCore.append` skips the `AlreadyRead` check, still populates `context.cites` from `stretch.messages` so `#n` citations resolve to turn IDs, sets `entry.messageIds = []`, and leaves `log.read` untouched — preserving automatic turn-delete/edit citation withdrawal via `withdrawSources`.
   - If kept operations > 0: appends via `ScribeLogCore.append(log, state, keptOps, { origin: ScribeLogCore.Origin.Story, messages: sceneMessages, recordRead: false })`, replays via `ScribeReplay.run(log, order, null, fingerprints, null, null, messages)`, persists updated book via `saveScribeBook`, and updates `last_book_pass_scene = Math.max(previousLastBookPassScene, targetSceneNumber)`.
   - Even if kept operations === 0 (book was already clean): updates `last_book_pass_scene = Math.max(previousLastBookPassScene, targetSceneNumber)` via `updateScribeBookPassScene` so the same scene is not re-audited repeatedly.
   - Spend recorded under `SpendStage.Scribe`, `ReplyLogAction.BookPass` / `ReplyLogAction.BookPassRepair`.

### 7.2 Automatic Trigger in `TurnEngine` Async Bookkeeping

Inside `TurnEngine.#executePipeline` post-commit bookkeeping (`#startBookkeeping`):
- Compute `completedSceneNumber = gateResult.sceneChanged ? preState.sceneNumber : null` (more precisely: when `gateResult.sceneChanged`, the scene that just closed is `nextState.sceneNumber - 1`, verified to have turns in `postCommitTurns`).
- Check `willRunBookPass`:
  - `profile.runsScribe === true`
  - `this.#bookPassService !== null`
  - `settings.bookPassInterval > 0`
  - `gateResult.sceneChanged === true`
  - `completedSceneNumber !== null && completedSceneNumber >= 1`
  - `resolvedModels.bookPass.trim().length > 0`
  - `(completedSceneNumber - currentLastBookPassScene) >= settings.bookPassInterval`
- Execution order inside `#startBookkeeping`:
  1. `Pedant` (if `willRunPedant`)
  2. `Scribe` (if `willRunScribe` — brings the book up to `priorSceneMaxSeq` BEFORE Book Pass!)
  3. `BookPass` (if `willRunBookPass` and `!jobController.signal.aborted` and Scribe did not error — runs `this.#bookPassService.runForScene({ campaignId, sceneNumber: completedSceneNumber, logContext, signal: jobController.signal })`)
- If `willRunPedant || willRunScribe || willRunBookPass`, background bookkeeping launches and `done` reports `bookkeepingPending: true` as today; any Book Pass error is caught, logged to `serverLog`, added to `turnWarnings` / `bookkeepingStatus.lastError`, and never crashes the turn or blocks play.

### 7.3 Manual Trigger (API & UI)

- **Route:** `POST /api/campaigns/:id/memory/book-pass`
  - Ensemble-only (`#requireEnsembleCampaign`), idle-campaign guarded (`#requireIdleCampaign(campaignId)` so it cannot race an active Brain Round), CSRF-protected, `Llm` rate bucket (`isLlmRoute`).
  - Checks `slots: ['bookPass']` availability — plus `'scribe'` if unread turns exist in the target scene (`includeOverrides: false`).
  - Acquires `#withCampaignLock(campaignId, { exclusive: true })`, awaits any active bookkeeping.
  - Accepts optional `{ sceneNumber?: number }` (defaults to the latest completed scene `< currentSceneNumber`, or `currentSceneNumber` if still in Scene 1).
  - If unread turns exist up to that scene's max seq, runs `scribeService.updateMemory({ campaignId, upToSeq: sceneMaxSeq, signal })` first, then `bookPassService.runForScene({ campaignId, sceneNumber, force: true, signal })`.
  - Returns `200 { ran: boolean, sceneNumber: number | null, operationsAdded: number, threadsClosed: number, threadsOpened: number, factsEnded: number, skippedReason: string | null }`.
- **UI (`InspectorDrawer.mjs` Memory tab + Settings tab):**
  - **Memory tab header:** Add **`Run book pass`** secondary button beside **`Update memory`** (immediate busy state `Auditing...`, disables during run, shows inline summary alert e.g. `"Book pass (Scene 2): 1 thread closed, 2 facts updated."` or `"Book pass (Scene 2): Book already clean."`, and refreshes Memory data).
  - **Settings tab:**
    - Update `#ModelSlots` to 9 rows (`Director model`, `Narrator model`, `Main character model`, `Recurring character model`, `Scribe model`, `Pedant model`, `Muse model`, `Book pass model`, `Brain round model`) and add `pedant`, `muse`, `bookPass` entries to `#SamplingSlotDefaults` so per-campaign and global editors match backend defaults.
    - Add **`Book pass interval (scenes)`** numeric input (`0`–`50`, default `1`, `0 = manual only`) in Global Settings beside `Scribe interval` / `Brain round turns`.

---

## 8. Compatibility, Security & Screen-Law Checks

- **Zero breaking API changes:**
  - `POST /api/campaigns/:id/memory/muse` keeps `{ excludeThreadIds }` input and `{ suggestion: { threadId, threadTitle, text, sourceKind } | null }` response (additive `sourceKind`, now enabled for Solo too).
  - `POST /api/campaigns/:id/turns` adds optional `continueScene` and `includePlayer` booleans defaulting to `false`.
  - `GET /api/settings` & `PUT /api/settings` add `bookPassInterval` and the 3 new slot keys in `models`/`sampling`.
  - New routes (`POST /api/campaigns/:id/muse/replies`, `POST /api/campaigns/:id/memory/book-pass`) are CSRF-protected, rate-limited under `Llm`, and strictly validate inputs/types.
- **Security & epistemic boundaries:**
  - `Suggest a reply` never accesses `secretPremise`, hidden Scribe facts, glossary `secretNotes`, or cast private thoughts.
  - `Go on...` with `Include me: OFF` enforces player agency; `Include me: ON` is an explicit per-turn opt-in checkbox defaulting to OFF.
- **Screen laws:**
  - Phone-first responsive flex/wrap layout for new Composer meta controls (`Go on...`, `Include me`, `Suggest a reply`) and suggestion tray; zero inline `style` attributes; all tokens in `public/styles.css`; immediate loading states on every round-trip; focus moves predictably on **Use** / **Dismiss**.
  - Zero new files added under `public/components/`.

---

## 9. Verification & Break-It Test Coverage

1. **Schema & Slots (`tests/store.test.mjs`, `tests/catalog.test.mjs`, `tests/http.test.mjs`):**
   - Schema v11 migration adds `scribe_books.last_book_pass_scene` and backfills missing `pedant`/`muse`/`bookPass` keys without clobbering existing saved slots or explicit `""` values.
   - `bookPassInterval` bounds validation (`0..50`), 9-slot `CampaignModelSettings` normalization/patching, route-scoped `ModelAvailabilityService` (dead `muse` or `bookPass` model refuses only its own route and never blocks turns).
2. **Format Repair (`tests/format-repair.test.mjs` or stage test suites):**
   - Shared `FormatRepair` trims oversized `invalidOutput` safely within `RequestBudget` (including UTF-16 surrogate pairs), skips cleanly on overflow, and runs on all 6 stages (`Scribe`, `Pedant`, `Muse`, `BookPass`, `Director`, `BrainRound`) ONLY on non-truncated, non-empty parse misses — never on valid `(none)` / `<none/>` or truncated replies.
3. **Pedant Slot (`tests/scribe.test.mjs`):**
   - `PedantService` resolves `models.pedant` and `sampling.pedant` independently of `scribe`, handles explicit `(none)` without repair retry, and retries once on garbled non-empty prose.
4. **Muse & Composer Actions (`tests/muse.test.mjs`, `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, `tests/http.test.mjs`, `tests/ui.test.mjs`):**
   - `suggestDevelopment` works in both Solo (hooks) and Ensemble (hooks + threads), cycles cleanly via `excludeThreadIds`, enforces `RequestBudget`, and repairs malformed output.
   - `suggestPlayerReplies` returns 1–3 options grounded in player card + history, and **proves zero leakage** of `secretPremise`, hidden Scribe facts, glossary `secretNotes`, and cast `<thoughts>`.
   - `Go on...` (`continueScene: true`): `includePlayer: false` enforces no-player-action cue; `includePlayer: true` relaxes Narrator agency rule with player card voice and forces Narrator in Ensemble; commits as standalone assistant turn (`mode: 'normal'`, `sceneStateBefore !== null`), survives consecutive `Go on...` turns, Regenerate (preserving `includePlayer`), and Delete last turn.
   - Validation rejects `includePlayer: true` without `continueScene`, rejects `continueScene` with non-empty text, rejects `continueScene` with `mode: 'encounter'`.
5. **Project 3 Book Pass (`tests/book-pass.test.mjs`, `tests/engine.test.mjs`, `tests/http.test.mjs`, `tests/ui.test.mjs`):**
   - Auto-runs in async post-turn bookkeeping on scene change when `(completedScene - lastBookPassScene) >= bookPassInterval` (after Scribe finishes); respects `bookPassInterval = 0` (manual only); skips cleanly when `models.bookPass` is blank.
   - Closes resolved Scribe threads, ends stale facts, respects `pinned` facts, enforces `CastNameMatcher` absent-cast guard, repairs malformed output once, and records `lastBookPassScene` even on clean `(none)` pass.
   - Manual `POST /api/campaigns/:id/memory/book-pass` updates unread turns in scene first, runs Book Pass, returns structured summary, and UI renders result + refreshes Memory view.

6. **Existing test suites updated in plan:**
   - Schema version `10 -> 11` assertions (`tests/store.test.mjs`, `tests/solo-store.test.mjs`, `tests/story-drive-stage4-core.test.mjs`, `tests/stage5-hooks-lorebook-core.test.mjs`).
   - `ReplyLogAction.AllValues.length` (`tests/reply-log.test.mjs`).
   - Route-scoped Muse availability assertions (`tests/http.test.mjs:3453, 3567`) and Pedant/Muse fixtures setting dedicated slots or tagged Muse output (`tests/scribe.test.mjs`, `tests/http.test.mjs`, `tests/turn-engine-reply-log.test.mjs`, `tests/private-thoughts.test.mjs`).

---

## 10. Builder Check (2026-12-11, Folded In)

A fresh adversarial builder-reviewer audited this spec against the codebase and reported 5 High, 6 Medium, 5 Low, and 1 Nit findings; all 17 were folded directly into §§3–9:
- Added `recordRead = false` on `ScribeLogCore.append` (`Origin.Story`), real `ScribeReplay.run` call signature, explicit `pinned` fact filtering, and `CLOSE T3 | reason | #n` thread syntax for `BookPassService`.
- Fixed standalone `Go on...` across `SqliteStore.#validateStandaloneCommitPayload`, `TurnEngine` `isStandalone` vs `isStandaloneEmptyEncounter` split, `ChatView` standalone detection/streaming/OOC pills, and `app.mjs` / `api.mjs` draft preservation and forwarding.
- Protected `{}` campaign model inheritance and `WorldsServer.seedDefaultModelsIfEmpty` in Schema v11 backfill; added `brain_round_characters.repair_spend_id` and `last_book_pass_scene` rollback clamping.
- Kept `profile.requiredModelSlots` on turn routes (preserving Solo availability), added `#requireIdleCampaign` + conditional `'scribe'` check on manual Book Pass, `#requireCampaign` on Muse, and `isLlmRoute` entries.
- Aligned `FormatRepair.buildUserPrompt` ordering (`Previous invalid output:` before `Original input:`) and binary-search budget trimming (no `charsPerToken` dependency); routed `suggestPlayerReplies` directly over `store.listTurns` `beat.text` (preserving player `((...))`, excluding cast `<thoughts>`, handling `playerCharacterId === null`) and skipped `loadState` on Solo `suggestDevelopment`; tightened Pedant repair trigger + blank `models.pedant` gate, Narrator `continueScene` prompts + Ensemble empty-cast guard, and shared Scribe/BookPass filter extraction.

---

## 11. Ledger Sync (Included in Implementation)

- Update `docs/MAJOR-TASKS-LEDGER.md` and `docs/RP-TUNING-LEDGER.md` to mark `RP #18` Done upon completion.
