# RP Tuning Wave 2 Implementation Plan

Date: 2026-12-06
Spec: `docs/superpowers/specs/2026-12-06-rp-tuning-wave-2-design.md`
Scope: `universe/worlds`

Execution rule: one task at a time, implementer -> adversarial reviewer -> orchestrator claim check -> operator commit before next task. Every implementer runs a mechanical `git diff` code-law audit across all touched `src/`, `public/`, and `tests/` files before reporting done.

---

## Task 1: Solo Book Prose & Ensemble Cast Isolation

### Files
- Edit: `src/engine/HistoryWindow.mjs`
- Edit: `src/engine/RuleLines.mjs`
- Edit: `src/engine/Narrator.mjs`
- Edit: `src/engine/Director.mjs`
- Edit: `src/engine/TurnEngine.mjs`
- Edit: `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`

### Exact Changes
1. **`src/engine/HistoryWindow.mjs` (`buildMessages`, line 331–333):**
   - For non-Narrator beats inside an assistant turn: when `wrapAllAssistantBeats && !onlyNarratorAssistant` (regardless of `wrapAssistantNarration`), assign `beatText = beat.text.trim()` instead of `SpeakerLabel.line(beat, turn.role, false)` so imported Solo opening beats do not carry synthetic `Mirra: ` prefixes into Solo Narrator's `assistant` history.
2. **`src/engine/RuleLines.mjs`:**
   - Import `CampaignType` from `../store/enums/CampaignType.mjs`.
   - Add `SoloOnlyIds: Object.freeze(new Set(['D10', 'N14']))` and `OptionsTypeMessage: 'RuleLines options must be a plain object.'` to `RuleLines.Settings`.
   - Extend `RuleLines.core(rules, stage, options = {})`:
     - Validate `options` is a plain object (`TypeError` otherwise); extract `{ campaignType = null } = options`.
     - If `campaignType !== null`, validate via `CampaignType.label(campaignType)` (`RangeError` on invalid value).
     - Forward `campaignType` to `#lines(rules, stage, null, campaignType)`; when `campaignType === CampaignType.Ensemble`, exclude rules where `RuleLines.Settings.SoloOnlyIds.has(rule.ruleId)`.
3. **`src/engine/Narrator.mjs`:**
   - Add `EmptyCastNames: Object.freeze([])` and `CastNamesTypeError: 'castNames must be an array of strings.'` to `Narrator.Settings`.
   - Accept optional `castNames = settings.EmptyCastNames` in `Narrator.buildMessages` and `Narrator.narrate`:
     - Validate `Array.isArray(castNames)` and every element is a string (`TypeError` otherwise); trim and drop empty entries.
   - Update Solo Rule 3 (`:173`) to:
     `'3. Speaking & walk-ons: When active NPCs or walk-ons are present or enter the scene, weave their spoken dialogue in double quotes ("...") directly into continuous third-person book prose (for example, "Another curiosity," she says, tilting her head as the chain clanks). Never prefix lines with Name: speaker labels and never wrap narration or actions in *asterisks*. Give active NPCs a distinct spoken voice, attitude, and physical continuity; let walk-ons speak and react in grounded lines when present.'`
   - Update Ensemble Rule 2 (`:181`):
     - When `normalizedCastNames.length > 0`:
       `` `2. Cast boundary: Never write dialogue, choices, actions, or private thoughts for named cast members (${normalizedCastNames.join(', ')})—they have their own turns right after yours. Never use @Name: for them.` ``
     - When `normalizedCastNames.length === 0`:
       `'2. Cast boundary: Never decide a named cast member\'s choices, dialogue, or private thoughts.'`
4. **`src/engine/Director.mjs`:**
   - Update Ensemble `<narrator>` format line (`:863`) to:
     `'<narrator>{concise 1-2 sentence beat brief ONLY for ambience, setting details, location transitions, arrivals, or walk-on actions (leave empty on tight rapid 1-on-1 exchanges); NEVER put named cast reactions, posture, or dialogue here—those belong strictly in <direction>; NPC and world beats only, never the player character\'s choices or actions; NEVER write quoted dialogue ("...") or finished prose}</narrator>'`
5. **`src/engine/TurnEngine.mjs`:**
   - At `:991-993`, pass `{ campaignType: profile.type }` to `RuleLines.core` for `RuleStage.Director`, `RuleStage.Narrator`, and `RuleStage.Character`.
   - In the Ensemble Narrator branch (before `#assembleBudgetedContext` around `:1455`), compute `ensembleCastNames` once from `nextState.presentIds` + `nextState.remoteIds` excluding both `campaign.playerCharacterId` and any character with `character.isPlayer === true`, deduplicated in order; pass `castNames: ensembleCastNames` to **both** `#assembleBudgetedContext`'s `buildMessages` callback (`:1460`) and `narratorPayload` (`:1495`).

### Task 1 Break-It Tests
- `tests/engine.test.mjs`:
  - Update `:4671-4722` (`HYGIENE_SUITE` `wrapAllAssistantBeats: true`) to assert non-Narrator beats omit `SpeakerLabel` prefix for both `wrapAssistantNarration: true` and `false`.
  - Update `:13465-13474` and `:13585-13590` to pass `{ campaignType: CampaignType.Ensemble }` and verify `D10` and `N14` are excluded from Ensemble prompts while retained for Solo / default `RuleLines.core`.
  - Update `:18979` (`NARRATOR_DIALOGUE_SUITE.SoloRuleThree`) and Ensemble `<narrator>` template assertions (`HYGIENE_SUITE`).
  - Add break-it tests for `RuleLines.core` (`campaignType: 'ensemble' | 'solo' | null`, invalid `campaignType` -> `RangeError`, non-object `options` -> `TypeError`), `Narrator.buildMessages` `castNames` (non-empty list, empty list, player excluded by `TurnEngine`, non-array / non-string `castNames` -> `TypeError`), and Ensemble `TurnEngine` verifying `D10`/`N14` are absent and present/remote non-player cast names appear in Narrator Rule 2.
- `tests/solo-engine.test.mjs`:
  - Update `:4335` (`DirectorNarratorTemplateEnsemble`), `:4357` (`SpeakingRule`), and `:5160-5205` (Solo imported opening `Character` beat reaches Solo Narrator wrapped in `<narration>` with NO `Mirra: ` prefix).

---

## Task 2: Ensemble Narrator `@Name:` / `@:` Walk-On Beat Splitting

### Files
- Create: `src/engine/NarratorBeatSplitter.mjs`
- Edit: `src/engine/Narrator.mjs`
- Edit: `src/engine/TurnEngine.mjs`
- Edit: `tests/engine.test.mjs`

### Exact Changes
1. **`src/engine/NarratorBeatSplitter.mjs` (new frozen class):**
   - `Settings`: `LineSplitPattern`, `DirectivePattern = /^[ \t]*@([^:\r\n]*):(.*)$/`, `MaxLabelLength = 80`, `NarratorName = SpeakerType.label(SpeakerType.Narrator)`, `NarratorSlug = 'narrator'`, `FallbackWalkOnSlug = 'walk-on'`, `LineSeparator = '\n'`, `CarriageReturn = '\r'`, `EmptyText = ''`, `BaseIndexError`, `OptionsError`, `ChunkTypeError`.
   - `constructor(options = {})`: validates plain object and non-negative integer `baseBeatIndex = 0`.
   - `push(chunk)`: validates `typeof chunk === 'string'`; normalizes `\r\n` -> `\n` (and treats standalone `\r` before `:` as non-directive); buffers only at line start while text could still be `[ \t]*@<0..80 chars>:`; immediately flushes non-matching prefixes on `currentSpeaker`; on matched directive:
     - `@:` or `@Narrator:` (case-insensitive) -> `{ speakerType: SpeakerType.Narrator, slug: 'narrator', speakerName: 'Narrator' }`.
     - `@Name:` -> `{ speakerType: SpeakerType.Character, slug: slugify(label) || 'walk-on', speakerName: label }`.
     - Same-speaker directive strips the `@...:` prefix and merges inline text (if non-whitespace) into the active beat (inserting `\n` only if the active beat already has content).
     - Speaker change increments `currentBeatIndex` only if the active beat has emitted non-whitespace text; otherwise switches `currentSpeaker` in place without allocating an empty beat or emitting an empty delta.
     - Suppresses leading blank lines/whitespace until the beat's first non-whitespace character.
     - Returns frozen array of frozen `{ beatIndex, speakerType, slug, speakerName, delta }` packets.
   - `finish()`: flushes any buffered partial line; returns frozen `{ deltas, beats, nextBeatIndex }` where each item in `beats` is frozen `{ beatIndex, speakerType, slug, speakerName, text }` (non-empty trimmed beats only) and `nextBeatIndex` is `maxEmittedOrBeatIndex + 1` (or `baseBeatIndex` if nothing emitted).
   - `static parse(text, options = {})`: runs `push(text)` + `finish()` and returns `result.beats`.
2. **`src/engine/Narrator.mjs` (Ensemble `<rules>`):**
   - Update Ensemble Rule 1 (`:180`), Rule 5 (`:184`), and Rule 6 shape (`:201`) to instruct continuous third-person book prose (no `Name:` inside prose, no `*asterisk*` stage-direction blocks) and starting a new line with `@Name:` for walk-on/unnamed NPC beats and `@:` to return to scene narration, all inside `<narration>...</narration>`.
3. **`src/engine/TurnEngine.mjs` (Ensemble Narrator stage, `:1510-1580`):**
   - Solo (`!profile.usesCharacterBrains`): unchanged single-beat path.
   - Ensemble (`profile.usesCharacterBrains`):
     - Instantiate `new NarratorBeatSplitter({ baseBeatIndex: nextStreamBeatIndex })`.
     - Stream deltas from `beatSplitter.push(delta)` via `BeatDelta` SSE events.
     - On error after partial deltas, advance `nextStreamBeatIndex = Math.max(nextStreamBeatIndex, beatSplitter.finish().nextBeatIndex)`.
     - On success: call `beatSplitter.finish()`, emit any flushed `deltas`, select `splitFinish.beats` when non-empty else fall back to `NarratorBeatSplitter.parse(narratorResult.narration, { baseBeatIndex: nextStreamBeatIndex })` when `narratorResult.narration.trim().length > 0`.
     - If finalized beats is empty, advance `nextStreamBeatIndex = Math.max(nextStreamBeatIndex, splitFinish.nextBeatIndex)` and emit empty narration warning.
     - Otherwise advance `nextStreamBeatIndex = Math.max(splitFinish.nextBeatIndex, finalizedBeats[finalizedBeats.length - 1].beatIndex + 1)`, push each finalized beat onto `assistantBeats` (`characterId: null`, `witnessIds: witnessIdsList`, `mindPacket: null`) and push `SpeakerLabel.line(beat, TurnRole.Assistant, false)` onto `earlierBoxes`.

### Task 2 Break-It Tests
- `tests/engine.test.mjs`:
  - Update `NARRATOR_DIALOGUE_SUITE` (`:18985`, `:18988`) to match the updated Ensemble Rules 1 and 6.
  - Add dedicated `NarratorBeatSplitter` unit suite: 1-char chunked streaming across `@Slaver:` and `@:`, CRLF `\r\n` directives and non-directives, opening directly with `@Slaver:` (no empty leading Narrator beat), empty `@Slaver:\n\n@:` emitting zero empty deltas, same-speaker consecutive `@Slaver:` merging without leaking prefix, inline vs next-line text, whitespace-only inline text (`@Slaver:   \n"Move."`), mid-line `@` (e.g. `foo@bar: baz`) NOT splitting, `> 80`-char `@` line without `:` flushing cleanly, Unicode/punctuation `@---:` -> slug `'walk-on'`, `parse()` parity with streaming, invalid constructor/chunk inputs throwing `TypeError`/`RangeError`.
  - Add Ensemble `TurnEngine` integration tests: streamed `@Slaver:` walk-on splits live `BeatDelta` packets (`beatIndex: 0` Narrator, `beatIndex: 1` Slaver, `beatIndex: 2` Mirra brain with no index collision), persists walk-on beat (`speakerType: 'character', characterId: null, speakerName: 'Slaver'`), feeds both `Narrator:` and `Slaver:` into Mirra's `<this_turn>`, handles `<narration>   </narration>` outside-tag fallback, and leaves Solo untouched even if Solo prose contains `@Name:`.

---

## Task 3: Ensemble Separate Beat Cards in Chat UI

### Files
- Edit: `public/components/ChatView.mjs`
- Edit: `public/app.mjs`
- Edit: `public/styles.css`
- Edit: `tests/ui.test.mjs`

### Exact Changes
1. **`public/components/ChatView.mjs`:**
   - Add `#campaignType = 'ensemble'` (`'solo' | 'ensemble'`), `#editingBeatIndex = null`, `#streamingPlaceholderList = null`, `#streamingCards = new Map()`.
   - Add `setCampaignType(campaignType)`: normalizes `'solo'` -> `'solo'`, `'ensemble' | null | undefined` -> `'ensemble'`, throws `RangeError` on unknown strings, re-renders if changed. Reset `#campaignType = 'ensemble'` on `setCampaignActive(false)`.
   - Extract `#clearEditState()` clearing `#editingTurnId`, `#editingBeatId`, `#editingBeatIndex`, `#editingText`, `#editError` and call at every reset site (`setCampaignActive(false)`, `setTurnsPage`, `startStreaming`, `replaceTurn`, `Cancel`, post-`Save`).
   - In `render()` when `#campaignType === 'ensemble'`:
     - Committed turns: render one `<article class="turn-card beat-card turn-role-{user|assistant}" data-turn-id="{turn.id}" data-beat-id="{beat.id ?? ''}">` per beat (continuation cards add `.beat-card-continuation`). Beat `0` renders turn meta (`#seq · Scene N`, mode/truncated pills) and OOC pill (user turns); each card has its own direct `Edit` button opening inline edit on `turn.id` + `beatIndex` (no `#edit-beat-select-*` dropdown); last card of last visible turn renders `Regenerate` / `Delete`.
     - Streaming user preview: render one `.turn-card.beat-card.turn-role-user.turn-streaming` per preview beat (header + OOC pill on beat 0).
     - Streaming assistant: if zero beats arrived yet, render one placeholder `.turn-card.beat-card.turn-role-assistant.turn-streaming` (`Replying...` / `Regenerating reply...`) with `#streamingPlaceholderList`. On first arriving beat in `appendStreamDelta` (any `beatIndex`, including non-zero when Narrator failed), populate `#streamingPlaceholderList` and set `#streamingPlaceholderList = null`. On each subsequent new `beatIndex`, append a new `.turn-card.beat-card.beat-card-continuation.turn-role-assistant.turn-streaming` live to `#container`. Mid-stream `render()` reconstructs one streaming card per entry in `streamState.beats`.
   - When `#campaignType === 'solo'`: keep existing single `.turn-card` per turn layout (including `#edit-beat-select-*` fallback for multi-beat imported turns).
2. **`public/app.mjs`:**
   - At `:1324` (campaign selection/load), call `this.#chatView.setCampaignType(this.#isSoloCampaign(activeCampaign) ? 'solo' : 'ensemble')`.
3. **`public/styles.css`:**
   - Style `.turn-card.beat-card` and `.turn-card.beat-card-continuation` using design tokens only (phone-first responsive, no raw colors, no inline styles).

### Task 3 Break-It Tests
- `tests/ui.test.mjs`:
  - Update Ensemble card-count & streaming assertions at `:1749-1805`, `:1924-1963`, `:2669-2675`, `:2698`, `:4902-4907`, `:4926-4975`, `:21601-21641`.
  - Add break-it tests covering: Ensemble multi-beat turn rendering 3 separate cards (`Narrator`, `Slaver`, `Mirra`) with turn meta on first card only, direct `Edit` on beat 2 (`id == null` and non-null `id`), `Regenerate`/`Delete` on final card only, live streaming appending separate cards for `beatIndex: 0 -> 1 -> 2`, sparse first streaming `beatIndex: 1` reusing the placeholder card cleanly, mid-stream `render()` reconstruction, and Solo mode retaining single `.turn-card` per turn + `#edit-beat-select-*`.

---

## Task 4: Per-Campaign Model & Sampling Storage, Services & HTTP

### Files
- Edit: `src/store/schema.sql`
- Edit: `src/store/SchemaUpgrades.mjs`
- Edit: `src/store/SqliteStore.mjs`
- Edit: `src/openrouter/ModelAvailabilityService.mjs`
- Edit: `src/http/Router.mjs`
- Edit: `src/server.mjs`
- Edit: `src/engine/TurnEngine.mjs`
- Edit: `src/scribe/ScribeService.mjs`
- Edit: `src/scribe/PedantService.mjs`
- Edit: `src/scribe/MuseService.mjs`
- Edit: `src/brain/BrainRoundService.mjs`
- Edit: `src/generator/CampaignGeneratorService.mjs`
- Edit: `tests/store.test.mjs`, `tests/solo-store.test.mjs`, `tests/http.test.mjs`, `tests/engine.test.mjs`, `tests/scribe.test.mjs`, `tests/generator.test.mjs`, `tests/openrouter.test.mjs`, `tests/catalog.test.mjs`

### Exact Changes
1. **`src/store/schema.sql` & `src/store/SchemaUpgrades.mjs`:**
   - Add `models_json TEXT NOT NULL DEFAULT '{}'` and `sampling_json TEXT NOT NULL DEFAULT '{}'` to `campaigns` in `schema.sql`.
   - Bump `SchemaUpgrades.Latest = 5`; add step `5` that adds missing `models_json`/`sampling_json` columns and backfills existing campaign rows (`WHERE models_json = '{}' OR sampling_json = '{}'`) from normalized `settings` table rows (`models` and `sampling`, falling back to empty strings / built-in default sampling when absent).
2. **`src/store/SqliteStore.mjs`:**
   - Share model/sampling normalization & validation helpers between `updateSettings`, `createCampaign`, and `updateCampaign` (no duplicated slot validation).
   - Add `'models'` and `'sampling'` to `WizardAllowedKeys`, `WizardCampaignFields`, `createCampaign`, and `updateCampaign` (`allowedKeys`).
   - Pass single-read `defaultSettings` into `#mapCampaign(row, defaultSettings)` from `listCampaigns`, `getCampaign`, `createCampaign`, `updateCampaign` (zero N+1 queries).
   - Add `listAllCampaignModels()` returning every non-empty model ID across all rows in `campaigns.models_json`.
   - `updateSettings` updates only global `settings` (never touches existing `campaigns` rows).
3. **`src/openrouter/ModelAvailabilityService.mjs`, `src/http/Router.mjs`, `src/server.mjs`:**
   - `ModelAvailabilityService.checkSlotChanges(nextModels, { signal = null, storedModels = null } = {})`: diff against `storedModels ?? this.#store.getSettings().models`.
   - `ModelAvailabilityService.blockingMessage(campaignId, ...)`: guard `typeof this.#store.getCampaign === 'function'`, use `campaign?.models ?? this.#store.getSettings().models`.
   - `Router.mjs`:
     - Add `'models'` and `'sampling'` to `#Solo.CampaignCreateKeys`; run `checkSlotChanges` on `POST /api/campaigns` when `body.models` is provided.
     - In `PATCH /api/campaigns/:id`: validate `body.models` shape before `checkSlotChanges(body.models, { signal, storedModels: existingCampaign.models })`, reject invalid/unserved models with HTTP 400, do NOT require `#requireIdleCampaign` for `models`/`sampling`, and return `{ ...updated, warnings }` when `body.models !== undefined` (bare `updated` otherwise).
     - At `:2510` (campaign-scoped generator route): check `campaign?.models?.director ?? this.#store.getSettings().models.director`.
   - `server.mjs`: include `activeStore.listAllCampaignModels()` in `configuredIdsProvider`.
4. **Stage Services (`TurnEngine`, `ScribeService`, `PedantService`, `MuseService`, `BrainRoundService`, `CampaignGeneratorService`):**
   - `TurnEngine.#loadCampaignSnapshot`: return `settings: { ...settings, models: campaign.models, sampling: campaign.sampling }`.
   - `ScribeService`, `PedantService`, `MuseService`, `BrainRoundService` (`plan` + `status(campaignId)`), and `CampaignGeneratorService.#callModel` (when `campaignId !== null`): read `campaign.models` / `campaign.sampling` from `getCampaign(campaignId)` (guarded for synthetic mocks lacking `getCampaign`, falling back to `getSettings()`).

### Task 4 Break-It Tests
- `tests/store.test.mjs` & `tests/solo-store.test.mjs`: update `SchemaUpgrades.Latest === 5` / steps `[1..5]`; verify v4->v5 upgrade backfills existing campaigns from global `settings`; creating Campaign A & B snapshots current global defaults; updating Campaign A's `models`/`sampling` leaves Campaign B and global `settings` untouched; updating global `settings` affects only newly created Campaign C (not A or B); invalid slot/range rejected with `RangeError`/`TypeError`; `listAllCampaignModels()` returns models past the 50-campaign page limit.
- `tests/http.test.mjs`: `PATCH /api/campaigns/:id` with valid/invalid/unserved `models` + `sampling` (isolated per campaign, returns `warnings` when `models` patched, works even without idle-only restriction), `POST /api/campaigns` with optional `models`/`sampling`, and generator route `:2510` checking campaign's `director` model.
- `tests/engine.test.mjs`, `tests/scribe.test.mjs`, `tests/generator.test.mjs`, `tests/openrouter.test.mjs`, `tests/catalog.test.mjs`: verify Campaign A vs Campaign B run `TurnEngine`, `ScribeService`, `PedantService`, `MuseService`, `BrainRoundService`, `CampaignGeneratorService`, and `ModelAvailabilityService.blockingMessage` with their own isolated `models` and `sampling` (and synthetic mocks without `getCampaign` still pass).

---

## Task 5: Per-Campaign Settings UI, Global Default Editor & Ledger

### Files
- Edit: `public/components/InspectorDrawer.mjs`
- Edit: `public/app.mjs`
- Edit: `public/styles.css`
- Edit: `tests/ui.test.mjs`
- Edit: `docs/RP-TUNING-LEDGER.md`

### Exact Changes
1. **`public/components/InspectorDrawer.mjs`:**
   - Accept optional `onSaveCampaignModels` callback (`(campaignId, { models, sampling }) => Promise<{ warnings?: string[] }>`).
   - Track `#settingsData.editingGlobalDefaults = false`; reset to `false` on campaign switch or drawer close/reopen.
   - Campaign draft initializes `models` and `sampling` from `this.#campaign?.models` / `this.#campaign?.sampling` (falling back safely per slot to global `serverSettings` / built-in defaults if a fixture campaign omits them).
   - **No campaign active (`this.#campaign === null`):** unchanged full Global Settings form (Models & Sampling + `#settings-apply-defaults` from `catalog.defaults` + non-model global fields + API key card -> `PUT /api/settings`).
   - **Campaign active, `editingGlobalDefaults === false`:**
     - Heading: `Campaign models & sampling (this campaign only)`.
     - Buttons: **`Use defaults`** (`#settings-apply-defaults`, copies BOTH `models` and `sampling` from global `serverSettings`, falling back to `catalog.defaults` / built-in sampling defaults only for blank global slots), **`Global default editor`** (`#settings-global-defaults-editor`), **`Refresh models`**.
     - Non-model global fields + API key card render below.
     - `Save` submits `{ models, sampling }` via `onSaveCampaignModels(campaign.id, ...)` (`PATCH /api/campaigns/:id`) AND non-model global fields via `onSaveSettings(globalNonModelPatch)` (`PUT /api/settings`, omitting `models`/`sampling`), merging warnings cleanly.
   - **Campaign active, `editingGlobalDefaults === true`:**
     - Heading: `Global model & sampling defaults (for new campaigns)` with 6 model slots + pickers + `temperature`/`minP` bound to global draft.
     - Buttons: **`Use catalog defaults`** (`#settings-apply-defaults`), **`Refresh models`**, **`Back to campaign settings`** (`#settings-back-to-campaign`).
     - Footer: `Cancel` (left, discards global draft & returns to campaign settings) and `Save global defaults` (rightmost, calls `onSaveSettings({ models, sampling })` -> `PUT /api/settings`, leaving existing campaigns untouched).
2. **`public/app.mjs`:**
   - Wire `onSaveCampaignModels` calling `PATCH /api/campaigns/:id`, stripping `warnings` before storing the updated campaign in `this.#campaigns`, calling `this.#inspectorDrawer.setCampaign(cleanCampaign)`, and calling `this.#inspectorDrawer.setSettingsWarnings(warnings)`.
   - Ensure `this.#inspectorDrawer.setCampaign(...)` refreshes campaign model/sampling draft when switching campaigns.
3. **`public/styles.css`:**
   - Style the Settings mode header/action bar with existing tokens (phone-first, no inline styles, no raw colors).
4. **`docs/RP-TUNING-LEDGER.md`:**
   - Record all Wave 2 items (Solo book prose, Ensemble cast isolation, Ensemble `@Name:` walk-on splitting, Ensemble separate beat cards, Per-campaign model & sampling settings + Global default editor) as completed.

### Task 5 Break-It Tests
- `tests/ui.test.mjs`:
  - Add default `PATCH /api/campaigns/:id` handler to `createBrowserHarness`.
  - Update `:3710-3867` and `:22064-22175` for campaign-scoped `PATCH /api/campaigns/:id` + `Use defaults` + `Global default editor`.
  - Add break-it tests proving:
    - Saving models/sampling inside Campaign A calls `PATCH /api/campaigns/camp-a` and omits `models`/`sampling` from `PUT /api/settings`; switching to Campaign B shows Campaign B's own models/sampling untouched.
    - Clicking `Global default editor` -> editing global models/sampling -> `Save global defaults` calls `PUT /api/settings` with `{ models, sampling }` and does NOT call `PATCH /api/campaigns/:id`.
    - Returning to Campaign A and clicking `Use defaults` populates Campaign A's draft inputs from the newly saved global defaults (both models AND temperature/minP).
    - No-campaign Settings view retains `#settings-apply-defaults`, non-model global fields, and OpenRouter key card.
- Full 10-suite regression sweep (`openrouter`, `store`, `solo-store`, `http`, `ui`, `engine`, `solo-engine`, `scribe`, `generator`, `rule-defaults`, `zeta-plot-import`, `catalog`).
