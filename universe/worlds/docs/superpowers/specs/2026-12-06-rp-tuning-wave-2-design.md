# RP Tuning Wave 2 Design Spec

Date: 2026-12-06
Scope: `universe/worlds`
Follows: `docs/superpowers/specs/2026-12-06-rp-tuning-wave-1-design.md`
Ledger: `docs/RP-TUNING-LEDGER.md`

## Goals

Wave 1 fixed sampling (`cydonia-24b` coherence), Ensemble multi-turn history bleed, and Director quoted-dialogue leaks. Fresh Turn 1 playtests on *The Unchained Princess* (`local/model-replies.log`) surfaced four remaining issues in live turn prose and presentation:

1. **Solo book prose:** Solo's imported opening beats arrived in `assistant` history with synthetic `Mirra: ` prefixes from `SpeakerLabel.line`, causing `cydonia-24b` to imitate `Mirra: *action*` script formatting instead of continuous novel prose.
2. **Ensemble cast isolation:** Campaign rules `D10` and `N14` (written for Solo) leaked into Ensemble prompts, causing Ensemble Director to place Mirra inside `<narrator>` and Ensemble Narrator to voice Mirra before Mirra's own `CharacterBrain` ran.
3. **Ensemble Narrator `@Name:` / `@:` walk-on splitting:** When Ensemble Narrator voices a walk-on NPC (e.g., a slaver in the doorway), that line stays inside the `Narrator` beat instead of splitting into its own speaker beat/card.
4. **Ensemble separate beat cards in chat UI:** Multi-beat Ensemble turns render inside one shared `.turn-card` instead of separate chat cards per speaker beat.
5. **Per-campaign model & sampling isolation:** `models` and `sampling` currently live in one global `settings` table, so changing a model slot in one campaign (e.g., setting Solo back to `cydonia-24b`) silently overwrites all other existing campaigns (e.g., Ensemble's `grok-4.7`).

## Operator Decisions (Locked)

- **Solo vs Ensemble split:** **Solo** stays continuous third-person book prose in a single card (no `@Name:` splitting). **Ensemble** splits walk-on NPCs via `@Name:` / `@:` from Narrator and keeps named cast isolated to their own `CharacterBrain` beats.
- **Ensemble beat card layout:** Each beat renders as its own card (`<article class="turn-card beat-card ...">`). The **first** beat card of a turn carries the turn header metadata (`#seq · Scene N`, mode/truncated pills, OOC pill on user turns); **each** beat card carries its own direct `Edit` button (opening inline edit directly on that beat without a beat picker dropdown); the **last** beat card of the latest turn carries `Regenerate` / `Delete`.
- **Per-campaign model & sampling settings:** Model and sampling settings (`models`, `sampling`) are **not** shared between campaigns. Changing models/sampling inside a campaign affects **only that campaign** (never global defaults and never any other existing campaign). A **Global default editor** button lets the user edit the global defaults used for new campaigns, and the campaign's **Use defaults** button reads from those global defaults. Account-wide settings (`openRouterApiKey`, `sceneStyles`, `publicOdds`, `privateOdds`, `scribeInterval`, `maxRepliesPerCharacter`, `replyReserve`, `brainRoundTurns`, `pedantEnabled`, `dailyWarnUsd`, R2 sync) remain global.
- **Wave 2 scope:** Live turn prose, Ensemble cards/splitting, and per-campaign model/sampling isolation (Pedant sanity guards + prompt tightening stay queued for their own focused wave).

---

## Component Design

### 1. Solo Book Prose

#### `src/engine/HistoryWindow.mjs` (`buildMessages`)
- Currently (lines 331–333), inside an assistant turn, non-Narrator beats always pass through `SpeakerLabel.line(beat, turn.role, false)`, which prepends `Mirra: ` to imported Solo opening beats (`speakerType: 'character'`).
- Change: When `wrapAllAssistantBeats === true && onlyNarratorAssistant === false` (Solo Narrator history), **regardless of `wrapAssistantNarration`**:
  - For non-Narrator beats in an assistant turn, render `beat.text.trim()` directly without prepending `SpeakerLabel.line(...)`.
  - Narrator beats continue unwrapping any single outer `<narration>` tag and joining with `ParagraphSeparator`, then wrapping the whole turn once in `<narration>\n...\n</narration>` when `wrapAssistantNarration === true` (and leaving unwrapped when `wrapAssistantNarration === false`).
- Non-Solo callers (`wrapAllAssistantBeats === false` or `onlyNarratorAssistant === true`) remain unchanged.

#### `src/engine/Narrator.mjs` (`buildMessages` — Solo `<rules>`)
- Update Solo Rule 3 (`Speaking & walk-ons`, line 173):
  - Instruct continuous third-person novel prose weaving double-quoted (`"..."`) dialogue and action together (for example, `"..." she says, tilting her head...`), explicitly forbidding `Name:` speaker prefixes and `*asterisk*` stage-direction blocks.
- Keep Solo Rule 1, 2, 4, 5, 6, 7, 8 numbering and `WRONG`/`RIGHT` examples intact (note the existing `RIGHT` example at line 194 is already pure book prose).

---

### 2. Ensemble Cast Isolation

#### `src/engine/RuleLines.mjs` & `src/engine/TurnEngine.mjs`
- Add `SoloOnlyIds: Object.freeze(new Set(['D10', 'N14']))` to `RuleLines.Settings`.
- Extend `RuleLines.core(rules, stage, options = {})`:
  - Accept optional `{ campaignType = null } = options` (validate `options` is a plain object when passed; if `campaignType !== null`, validate via `CampaignType.label(campaignType)`).
  - When `campaignType === CampaignType.Ensemble`, exclude rules whose `rule.ruleId` is in `RuleLines.Settings.SoloOnlyIds` (`D10`, `N14`).
  - When `campaignType === null` or `CampaignType.Solo`, preserve existing behavior (backward compatible with all existing callers and tests).
- In `src/engine/TurnEngine.mjs` (lines 991–993):
  - Pass `{ campaignType: profile.type }` to `RuleLines.core(campaign.rules, RuleStage.Director, { campaignType: profile.type })`, `RuleLines.core(campaign.rules, RuleStage.Narrator, { campaignType: profile.type })`, and `RuleLines.core(campaign.rules, RuleStage.Character, { campaignType: profile.type })`.
- Immediate effect: applies to existing Ensemble campaigns (including already-imported *The Unchained Princess (Zeta)*) with zero database edits, while keeping `D10` and `N14` active in Solo.

#### `src/engine/Narrator.mjs`, `src/engine/Director.mjs` & `src/engine/TurnEngine.mjs`
- Add optional `castNames = Narrator.Settings.EmptyCastNames` (`readonly string[]`, default `Object.freeze([])`) to `Narrator.buildMessages` and `Narrator.narrate`:
  - Validate `castNames` is an array of strings (`TypeError` otherwise); trim and drop empty entries.
- Update Ensemble Rule 2 (`Cast boundary`, `Narrator.mjs:181`):
  - When `castNames.length > 0`:
    `2. Cast boundary: Never write dialogue, choices, actions, or private thoughts for named cast members (${castNames.join(', ')})—they have their own turns right after yours. Never use @Name: for them.`
  - When `castNames.length === 0`:
    `2. Cast boundary: Never decide a named cast member's choices, dialogue, or private thoughts.`
- In `TurnEngine.mjs` (Ensemble Narrator budget assembly at `:1460` AND `narratorPayload` at `:1495`):
  - Compute `ensembleCastNames` once from `nextState.presentIds` + `nextState.remoteIds`, excluding both `campaign.playerCharacterId` and any character with `character.isPlayer === true` (matching `Director.mjs:1072-1073`), deduplicated in order.
  - Pass `castNames: ensembleCastNames` to **both** `#assembleBudgetedContext`'s `buildMessages` callback (so `mandatoryTokens` and `historyMessagesWindow.usedTokens` include Rule 2 accurately) and `narratorPayload`.
- In `Director.mjs` (Ensemble `<narrator>` format line 863):
  - Clarify that `<narrator>` is ONLY for ambience, setting details, location transitions, arrivals, or walk-on actions — NEVER for named cast reactions, posture, or dialogue (all named cast behavior belongs strictly in `<direction to="{slug}">`).

---

### 3. Ensemble Narrator `@Name:` / `@:` Walk-On Splitting

#### New Module: `src/engine/NarratorBeatSplitter.mjs`
One frozen class per file, supporting both streaming (`push` / `finish`) and batch (`static parse`) with identical semantics:

- **Directive syntax (matches `PlayerMessageReader.mjs:11`, CRLF-safe):**
  - Line-start pattern (matched after stripping a trailing `\r` from the buffered line): `/^[ \t]*@([^:\r\n]*):(.*)$/`.
  - `@:` or `@Narrator:` (case-insensitive) switches active speaker to `{ speakerType: SpeakerType.Narrator, slug: 'narrator', speakerName: 'Narrator' }`.
  - `@Name:` (any other non-empty trimmed label, max label length `80` chars) switches active speaker to `{ speakerType: SpeakerType.Character, slug: slugify(label), speakerName: label }`, where `slugify(label)` lowercases, replaces `/[^a-z0-9]+/g` with `'-'`, trims leading/trailing `'-'`, and falls back to `'walk-on'` when empty (e.g. non-ASCII/punctuation-only labels).
  - Inline remainder after `:`: trim leading whitespace; if `inlineText.trim().length === 0`, treat as empty inline text (do not emit whitespace-only deltas) and suppress leading blank lines/whitespace until the beat's first non-whitespace character.
  - **Same-speaker directives:** when a directive resolves to the *already-active* speaker (e.g. opening with `@:` / `@Narrator:` or emitting consecutive `@Slaver:` lines), strip the directive prefix and keep accumulating into the active beat (inserting `\n` before inline text only when the active beat already has non-empty content).
  - **No hidden rewriting:** `NarratorBeatSplitter` stays pure and deterministic — named-cast prevention is enforced by Ensemble Rule 2 + `D10`/`N14` isolation rather than silently rewriting speaker labels mid-stream.
- **Streaming API (`new NarratorBeatSplitter({ baseBeatIndex = 0 })`):**
  - Validates `options` is a plain object and `baseBeatIndex` is a non-negative integer (`TypeError` / `RangeError`).
  - `push(chunk)` (validates `typeof chunk === 'string'`):
    - Buffers characters at line start ONLY while the prefix could still be a `@...:` directive (leading spaces/tabs, then `@`, then up to `MaxLabelLength` (`80`) non-`:`/`\r`/`\n` characters).
    - Immediately flushes as a normal text delta on `currentSpeaker` as soon as a non-matching character arrives (`\r`, `\n`, non-`@` first non-space char, or label length `> 80` before `:`), so normal prose streams token-by-token with zero extra buffering latency.
    - When a speaker directive matches and changes speaker (`speakerType` or `speakerName.toLowerCase()` differs from current):
      - If the current beat has emitted non-whitespace text, increments `currentBeatIndex += 1` and starts a new beat.
      - If the current beat is still empty (e.g., Narrator opens directly with `@Slaver:` on line 1, or empty `@Slaver:\n\n@:`), switches `currentSpeaker` in place without allocating an empty beat or emitting an empty delta.
    - Emits `ReadonlyArray<Readonly<{ beatIndex: number, speakerType: string, slug: string, speakerName: string, delta: string }>>`, normalizing `\r\n` to `\n` and suppressing leading blank lines at beat boundaries.
  - `finish()`:
    - Flushes any remaining buffered partial line (as a final delta if non-whitespace or mid-beat text).
    - Returns `Readonly<{ deltas: ReadonlyArray<Readonly<{ beatIndex: number, speakerType: string, slug: string, speakerName: string, delta: string }>>, beats: ReadonlyArray<Readonly<{ beatIndex: number, speakerType: string, slug: string, speakerName: string, text: string }>>, nextBeatIndex: number }>`.
    - `beats` contains only non-empty trimmed beats (each carrying its `beatIndex`); `nextBeatIndex` is `maxEmittedOrBeatIndex + 1` (or `baseBeatIndex` if nothing was emitted).
- **Batch API (`NarratorBeatSplitter.parse(text, { baseBeatIndex = 0 } = {})`):**
  - Runs `push(text)` + `finish()` and returns `result.beats`.

#### `src/engine/Narrator.mjs` (Ensemble `<rules>`)
- Update Ensemble Rule 1 (`Role & walk-ons`) and Rule 5 (`Style`) + Rule 6 (`Output format`):
  - Instruct Ensemble Narrator: write continuous third-person book prose (no `Name:` inside prose, no `*asterisk*` stage-direction blocks).
  - When a walk-on or unnamed NPC speaks or takes a distinct beat, start a new line with `@Name:` (using a short role/name like `@Slaver:` or `@Barkeep:`), and start a new line with `@:` to return to scene narration.
  - Keep `<narration>...</narration>` as the single outer XML wrapper (so `ReplyStreamSplitter` still extracts `<narration>` cleanly before `NarratorBeatSplitter` splits the visible stream).

#### `src/engine/TurnEngine.mjs` (Ensemble Narrator stage, lines 1510–1580)
- **Solo mode (`!profile.usesCharacterBrains`):** unchanged — streams straight to `narratorStreamIndex` and persists one `SpeakerType.Narrator` beat.
- **Ensemble mode (`profile.usesCharacterBrains`):**
  - Instantiates `const beatSplitter = new NarratorBeatSplitter({ baseBeatIndex: nextStreamBeatIndex })`.
  - In `Narrator.narrate`'s `onDelta`: feeds each visible `delta` into `beatSplitter.push(delta)` and emits one `BeatDelta` SSE event per returned delta packet (`{ beatIndex, speakerType, slug, speakerName, delta }`).
  - If `Narrator.narrate` throws after emitting partial deltas, advances `nextStreamBeatIndex` via `beatSplitter.finish().nextBeatIndex` so subsequent stages never collide on `beatIndex`.
  - On success:
    - Calls `const splitFinish = beatSplitter.finish()`; emits any trailing flushed `splitFinish.deltas` when `emit !== null`.
    - Determines finalized beats: if `splitFinish.beats.length > 0`, uses `splitFinish.beats`; otherwise if `narratorResult.narration.trim().length > 0` (covers both non-streaming mocks and `<narration>   </narration>` outside-tag fallback in `Narrator.mjs:335-341`), calls `NarratorBeatSplitter.parse(narratorResult.narration, { baseBeatIndex: nextStreamBeatIndex })`.
    - If finalized beats is empty (e.g., narration was only whitespace or bare `@:` tags), advances `nextStreamBeatIndex = Math.max(nextStreamBeatIndex, splitFinish.nextBeatIndex)` and treats as empty narration warning (same as `narratorResult.narration.length === 0`).
    - Otherwise advances `nextStreamBeatIndex = Math.max(splitFinish.nextBeatIndex, finalizedBeats[finalizedBeats.length - 1].beatIndex + 1)`, appends each finalized beat to `assistantBeats` (`characterId: null`, `witnessIds: witnessIdsList`, `mindPacket: null`) and appends `SpeakerLabel.line(beat, TurnRole.Assistant, false)` to `earlierBoxes` so subsequent `CharacterBrain` turns see both `Narrator:` and `Slaver:` lines in `<this_turn>`.

---

### 4. Ensemble Separate Beat Cards in UI

#### `public/components/ChatView.mjs` & `public/app.mjs` & `public/styles.css`
- **Campaign type awareness on `ChatView`:**
  - Add `setCampaignType(campaignType)` on `ChatView` (`'solo'` vs `'ensemble'`, default `'ensemble'`; normalizes `'solo'` to `'solo'` and `'ensemble'` / `null` / `undefined` to `'ensemble'`, throwing `RangeError` on unknown non-empty strings). Calling `setCampaignActive(false)` resets `#campaignType` to `'ensemble'`.
  - In `public/app.mjs`: call `this.#chatView.setCampaignType(this.#isSoloCampaign(activeCampaign) ? 'solo' : 'ensemble')` whenever an active campaign is loaded/selected (at line 1324, handling legacy/test campaign objects where `campaignType` may be `undefined`).
- **Separate cards in Ensemble (`#campaignType === 'ensemble'`):**
  - Track `#editingBeatIndex = null` alongside `#editingTurnId` and `#editingBeatId`, and clear `#editingTurnId`, `#editingBeatId`, `#editingBeatIndex`, `#editingText`, and `#editError` together via a shared `#clearEditState()` helper at every reset site (`setCampaignActive(false)`, `setTurnsPage`, `startStreaming`, `replaceTurn`, `Cancel`, and after successful `Save`) so inline editing never leaks onto stale cards or collides on beats with `id == null`.
  - For each committed turn in `visibleTurns`:
    - Normalize `beats` (same fallback single beat when `turn.beats` is empty).
    - Render one `<article class="turn-card beat-card turn-role-{user|assistant}" data-turn-id="{turn.id}" data-beat-id="{beat.id ?? ''}">` per beat (`beatIndex` from `0` to `beats.length - 1`):
      - **Card header (`.turn-header`):**
        - When `beatIndex === 0`: left `.turn-meta` renders `#seq · Scene N`, plus mode pill (`Narrator`/`Encounter`) and `Truncated at model length limit` pill when applicable.
        - When `beatIndex > 0`: left `.turn-meta` is empty (or omitted spacer) so `Edit` aligns cleanly on the right without repeating `#seq · Scene N`.
        - Right side: direct `Edit` button for this beat. Clicking `Edit` sets `this.#editingTurnId = turn.id`, `this.#editingBeatId = beat.id ?? null`, `this.#editingBeatIndex = beatIndex`, `this.#editingText = beat.text ?? ''`, `this.#editError = ''` and opens the inline editor directly inside **only** this beat card (`this.#editingTurnId === turn.id && this.#editingBeatIndex === beatIndex`, no `#edit-beat-select-*` dropdown; Cancel sits left, Save rightmost per screen laws).
      - **OOC pill:** rendered on `beatIndex === 0` only when `turn.role === 'user'` and `turn.oocNudge` is non-empty.
      - **Card body:** renders the single `#createBeatRow(...)` for this beat (avatar badge, speaker name, formatted beat text, and `Thoughts` toggle/panel if `beat.mindPacket.thoughts` is present).
      - **Turn actions (`Regenerate` / `Delete`):** rendered on the **last** beat card (`beatIndex === beats.length - 1`) of the **last** visible turn when `canRegenerateOrDeleteLast && this.#streamingState === null`.
  - **Streaming in Ensemble (`this.#streamingState !== null`):**
    - User preview card: if `previewBeats` has > 1 beat, renders one `.turn-card.beat-card.turn-role-user.turn-streaming` per preview beat (header + OOC pill on beat 0); otherwise 1 user preview card.
    - Assistant streaming cards (handles sparse or non-zero first `beatIndex`, e.g., when Narrator fails before emitting and `CharacterBrain` emits `beatIndex: 1`):
      - Before any `beat_delta` arrives (`streamState.beats` has zero entries): renders a single placeholder `<article class="turn-card beat-card turn-role-assistant turn-streaming">` with `Replying...` / `Regenerating reply...` header and empty `.beat-list` tracked as `#streamingPlaceholderList`.
      - When the **first** arriving beat enters `appendStreamDelta` while `#streamingPlaceholderList !== null`: renders its beat row inside that placeholder card and clears `#streamingPlaceholderList = null`.
      - For every subsequent new `beatIndex`: appends a **new** `<article class="turn-card beat-card beat-card-continuation turn-role-assistant turn-streaming">` card live to `#container` (so `@Slaver:` and `Mirra` each pop in as their own separate streaming card).
      - Calling `render()` mid-stream reconstructs one streaming assistant card per active `beatEntry` in `streamState.beats` (first carries `Replying...` / `Regenerating reply...` header; subsequent carry `.beat-card-continuation`).
- **Solo mode (`#campaignType === 'solo'`):**
  - Keeps existing single `.turn-card` per turn layout (continuous book prose card, existing `#edit-beat-select-*` fallback if an imported Solo turn has multiple beats).
- **CSS (`public/styles.css`):**
  - Add `.turn-card.beat-card` spacing/continuation refinements (e.g., `.beat-card-continuation` with slightly tighter top rhythm or subtle visual grouping while remaining distinct cards, phone-first responsive, tokens only — no raw colors, no inline `style` attributes).

---

### 5. Per-Campaign Model & Sampling Settings + Global Default Editor

#### Storage & Migration (`src/store/schema.sql`, `src/store/SchemaUpgrades.mjs`, `src/store/SqliteStore.mjs`)
- Add two columns to `campaigns` in `src/store/schema.sql`:
  - `models_json TEXT NOT NULL DEFAULT '{}'`
  - `sampling_json TEXT NOT NULL DEFAULT '{}'`
- Add **Schema Upgrade step `5`** in `src/store/SchemaUpgrades.mjs` and bump `SchemaUpgrades.Latest = 5`:
  - Add `models_json` and `sampling_json` columns to `campaigns` when missing (`ALTER TABLE campaigns ADD COLUMN ...`).
  - Read existing global `models` and `sampling` rows directly from `settings` on `db` (normalizing missing slots to `''` / built-in default sampling), and backfill every existing campaign row `WHERE models_json = '{}' OR sampling_json = '{}'` so existing campaigns keep their current values and are immediately isolated from future edits.
- **`SqliteStore.createCampaign(dto)`** (and `createCampaignFromWizard`, which delegates to `createCampaign`):
  - Add `'models'` and `'sampling'` as optional fields to `Router.#Solo.CampaignCreateKeys`, `SqliteStore.Settings.WizardAllowedKeys`, and `SqliteStore.Settings.WizardCampaignFields` (and run `checkSlotChanges` on `POST /api/campaigns` when `body.models` is provided).
  - Snapshots `models` from `dto.models` (validated with the same 6-slot model validator as `updateSettings`, merged over global `settings.models` for omitted slots) or `settings.models` when omitted.
  - Snapshots `sampling` from `dto.sampling` (validated with the same 6-slot sampling validator as `updateSettings`, merged over global `settings.sampling` for omitted slots) or `settings.sampling` when omitted.
  - Persists `models_json` and `sampling_json` on the new row (`scripts/import-zeta-plot.mjs` flows through `createCampaignFromWizard` -> `createCampaign` and automatically snapshots global defaults).
- **`SqliteStore.#mapCampaign(row, defaultSettings)`:**
  - Accepts a single-read `defaultSettings` fallback (passed once per call from `listCampaigns`, `getCampaign`, `createCampaign`, `updateCampaign` — zero N+1 queries).
  - Parses and normalizes `models` (all 6 slots: `director`, `composer`, `main`, `recurring`, `scribe`, `brainRound`) and `sampling` (all 6 slots: `{ temperature, minP }`), falling back per missing slot to `defaultSettings.models` / `defaultSettings.sampling`.
- **`SqliteStore.updateCampaign(campaignId, patch)`:**
  - Adds `'models'` and `'sampling'` to `allowedKeys`.
  - Validates partial or full slot patches using the exact same shared helpers used by `updateSettings` (reused, not duplicated), merges onto the campaign's existing `models` / `sampling`, persists `models_json` / `sampling_json`, and never touches global `settings` or any other campaign.
- **`SqliteStore.listAllCampaignModels()`:**
  - Dedicated lightweight query returning every non-empty model ID configured across all rows in `campaigns.models_json` (matching `listModelOverrides()`, without the 50-row page cap of `listCampaigns()`).
- **`SqliteStore.updateSettings(patch)`:**
  - Still updates global `settings.models` and `settings.sampling` (the defaults for **future** new campaigns); never modifies any existing row in `campaigns`.

#### Engine, Services & HTTP (`src/engine/TurnEngine.mjs`, `src/scribe/*`, `src/brain/BrainRoundService.mjs`, `src/generator/CampaignGeneratorService.mjs`, `src/openrouter/ModelAvailabilityService.mjs`, `src/http/Router.mjs`, `src/server.mjs`)
- **`TurnEngine.#loadCampaignSnapshot(campaignId)` (`TurnEngine.mjs:535`):**
  - Resolves `settings` with `{ ...settings, models: campaign.models, sampling: campaign.sampling }` so Director, Narrator, CharacterBrains (`main` / `recurring`), and token budgets automatically use that campaign's own models and sampling.
- **`ScribeService.mjs`, `PedantService.mjs`, `MuseService.mjs`, `BrainRoundService.mjs`:**
  - Every campaign-scoped stage (`ScribeService.updateMemory`, `ScribeService.tellPreview`, `ScribeService.#resolveModel`, `PedantService.checkTurn`, `MuseService.suggestDevelopment`, `BrainRoundService.plan`, `BrainRoundService.status(campaignId)`) resolves `models` and `sampling` from `typeof this.#store.getCampaign === 'function' ? this.#store.getCampaign(campaignId) : null` first, falling back to `this.#store.getSettings()` only if the campaign record is absent or lacks `models`/`sampling` (preserving synthetic unit-test mock safety).
- **`CampaignGeneratorService.mjs` & `Router.mjs:2510`:**
  - When `campaignId === null` (new-campaign wizard before a campaign exists), uses global `settings.models.director` and `settings.sampling.director`.
  - When `campaignId !== null` (campaign-scoped generator routes: `generateEncounterNpcs`, `generateEncounterConfig`, `generateGlossary`, `Router.mjs:2510`), resolves `campaign.models.director` and `campaign.sampling.director` from `getCampaign(campaignId)` (falling back to global `settings`).
- **`ModelAvailabilityService.mjs` & `Router.mjs` & `server.mjs`:**
  - `ModelAvailabilityService.checkSlotChanges(nextModels, { signal = null, storedModels = null } = {})`: compares against `storedModels ?? this.#store.getSettings().models`.
  - `ModelAvailabilityService.blockingMessage(campaignId, ...)`: guards `typeof this.#store.getCampaign === 'function'` and reads `campaign?.models ?? this.#store.getSettings().models` (preserving synthetic mocks in `tests/catalog.test.mjs` and `tests/solo-engine.test.mjs`).
  - `Router.mjs` (`PATCH /api/campaigns/:id`):
    - Does **not** require `#requireIdleCampaign` for `models` / `sampling` (matches `PUT /api/settings`; changes take effect on the next turn/stage).
    - When `body.models !== undefined`: validates `body.models` is a plain object with allowed slots BEFORE `checkSlotChanges` (matching `Router.mjs:669-680`), runs `checkSlotChanges(body.models, { signal, storedModels: existingCampaign.models })` BEFORE `updateCampaign`, rejects unserved/invalid models with HTTP 400, updates the campaign, and returns `{ ...updated, warnings }`. When `body.models === undefined`, returns bare `updated` unchanged.
    - In `public/app.mjs`, extracts `warnings` from the `PATCH /api/campaigns/:id` response before storing the clean campaign object in `this.#campaigns`, and forwards `warnings` to `this.#inspectorDrawer.setSettingsWarnings(warnings)`.
  - `server.mjs`: `configuredIdsProvider` collects slot models from global `settings.models` plus `activeStore.listAllCampaignModels()`.

#### UI (`public/components/InspectorDrawer.mjs`, `public/app.mjs`, `public/styles.css`)
- **Settings tab in `InspectorDrawer.mjs`:**
  - Tracks `#settingsData.editingGlobalDefaults = false`. Switching campaigns or closing/reopening resets `editingGlobalDefaults = false` and reloads the active campaign's `models` + `sampling` into the campaign draft (falling back safely to global `settings.models` / `settings.sampling` when a fixture campaign omits `models` or `sampling`).
  - **When `this.#campaign === null` (no campaign active):**
    - Renders the full Global Settings form (Models & Sampling defaults for new campaigns + `#settings-apply-defaults` filling from OpenRouter `catalog.defaults` + all non-model global settings + OpenRouter API key card), saving the full global patch via `PUT /api/settings` (zero regressions when no campaign is open).
  - **When `this.#campaign !== null` and `editingGlobalDefaults === false` (Campaign Settings view):**
    - Models & Sampling subsection heading: `Campaign models & sampling (this campaign only)`.
    - Slot inputs and `temperature`/`minP` inputs bind to the **active campaign's** draft `models` and `sampling`.
    - Action bar buttons:
      - **`Use defaults`** (`#ApplyDefaultsButtonId = 'settings-apply-defaults'`): reads directly from **global defaults** (`this.#settingsData.serverSettings.models` and `this.#settingsData.serverSettings.sampling`, falling back to `catalog.defaults` / built-in sampling defaults only for blank global slots) and fills the active campaign's draft `models` and `sampling` (does not auto-save until `Save` is clicked).
      - **`Global default editor`** (`#GlobalDefaultsEditorButtonId = 'settings-global-defaults-editor'`): switches to the Global Default Editor sub-view.
      - **`Refresh models`** (`#RefreshButtonId = 'settings-refresh-models'`).
    - Non-model global settings (`publicOdds`, `privateOdds`, `scribeInterval`, `maxRepliesPerCharacter`, `replyReserve`, `brainRoundTurns`, `pedantEnabled`, `dailyWarnUsd`, `sceneStyles`) and OpenRouter API key card render below as before.
    - Submitting `Save`:
      - Calls `onSaveCampaignModels(campaign.id, { models, sampling })` -> `PATCH /api/campaigns/:id` (updating ONLY the active campaign; captures availability `warnings`).
      - Calls `onSaveSettings(globalNonModelPatch)` -> `PUT /api/settings` for the global non-model settings (**omitting** `models` and `sampling` so global defaults and all other campaigns are untouched).
  - **When `this.#campaign !== null` and `editingGlobalDefaults === true` (Global Default Editor sub-view):**
    - Renders a focused Global Default Editor form (heading: `Global model & sampling defaults (for new campaigns)`), with all 6 model slots + pickers + `temperature`/`minP` inputs bound to `globalDraft.models` / `globalDraft.sampling` (loaded from `this.#settingsData.serverSettings`).
    - Action bar buttons:
      - **`Use catalog defaults`** (`#ApplyDefaultsButtonId = 'settings-apply-defaults'`): fills global draft models from OpenRouter `catalog.defaults` and sampling from built-in slot defaults.
      - **`Refresh models`** (`#RefreshButtonId = 'settings-refresh-models'`).
      - **`Back to campaign settings`** (`#BackToCampaignSettingsButtonId = 'settings-back-to-campaign'`): discards unsaved global draft changes and returns to Campaign Settings view.
    - Footer: `Cancel` (left, discards unsaved global draft and returns to Campaign Settings) and `Save global defaults` (rightmost, calls `onSaveSettings({ models, sampling })` -> `PUT /api/settings`, updating only global defaults for future new campaigns without modifying any existing campaign).
- **Screen laws:** Phone-first stacked layout, immediate loading states (`Saving...`), `Save` rightmost / `Cancel` left, tokens only (no raw colors, no inline `style` attributes).

---

## Existing Test Collisions & Required Updates

1. **`tests/solo-engine.test.mjs`:**
   - `:4357` (`AGENCY_SUITE.SpeakingRule`): update to match the new Solo Rule 3 book-prose text.
   - `:5160-5205` (`Solo Narrator history wrapping` from Wave 1 Task 3): update to assert imported Solo opening `Character` beat reaches Solo Narrator inside `<narration>` **without** the `Mirra: ` prefix.
2. **`tests/engine.test.mjs`:**
   - `:4671-4722` (`HYGIENE_SUITE` `wrapAllAssistantBeats: true` test): update `expectedInner` to assert non-Narrator beats omit `SpeakerLabel` prefix for both `wrapAssistantNarration: true` and `wrapAssistantNarration: false`.
   - `:13465-13474` and `:13585-13590` (Ensemble campaign-rules prompt tests): update to pass `{ campaignType: CampaignType.Ensemble }` to `RuleLines.core(...)` and verify `D10` / `N14` are excluded in Ensemble prompts while remaining included in Solo / default `RuleLines.core`.
   - `:18979-18988` (`NARRATOR_DIALOGUE_SUITE`: `SoloRuleThree`, `EnsembleRuleOne`, `EnsembleRuleTwo`, `EnsembleNarrationShape`) and Ensemble `Director.planTurn` `<narrator>` template assertions (`HYGIENE_SUITE` + `tests/solo-engine.test.mjs:4335`): update to match the exact Wave 2 prompt lines.
3. **`tests/ui.test.mjs`:**
   - `:1749-1805` (`ComposerUiSuite` multi-beat preview): 5 `previewBeats` render as 5 `.turn-streaming.turn-role-user` cards in default `'ensemble'` mode; assert across `querySelectorAll('.turn-streaming.turn-role-user')`.
   - `:1924-1963` (`ChatView` XSS + edit test): in default `'ensemble'` mode, `turn-2` (2 beats) renders 2 `.turn-card`s (`3` total); clicking the third `Edit` button edits `beat-2` directly without `#edit-beat-select-turn-2` (add explicit Solo test verifying single `.turn-card` + `#edit-beat-select-*`).
   - `:2669-2675` & `:2698` (full-app Ensemble turn + abort test): 1 user turn + 2 assistant beats = `3` `.turn-card`s.
   - `:4902-4907` & `:4926-4975` (Ensemble streaming + thoughts test): mid-stream asserts separate `.turn-streaming.turn-role-assistant` cards for `Narrator` and `Lize`; committed asserts `4` `.turn-card`s (`1` user + `3` assistant beat cards `Narrator`, `Lize`, `Yumi`).
   - `:21601-21641` (`AtLinesUiSuite` Ensemble multi-beat test): 5 user `@` beats + 2 assistant beats render as `5` streaming user cards mid-stream and `7` committed `.turn-card`s (`5` user + `2` assistant).
   - Verify `:17178` Solo tests pass `campaignType: 'solo'` and remain single `.turn-card` per turn.
   - `:3710-3867` & `:22064-22175` (`createBrowserHarness` Settings warning & sampling tests where `camp-1` is active): add default `PATCH /api/campaigns/:id` handler to `createBrowserHarness`, update `:3710-3867` for campaign-scoped `PATCH /api/campaigns/:id` warnings, update `:22141-22165` to test both campaign `Use defaults` (reading from global `settings.models` + `settings.sampling`) -> `PATCH /api/campaigns/camp-1` and `Global default editor` -> `PUT /api/settings`.
4. **`tests/store.test.mjs` & `tests/solo-store.test.mjs`:**
   - `tests/store.test.mjs:1854-1855` and `tests/solo-store.test.mjs:459`: update `SchemaUpgrades.Latest` from `4` to `5` and `steps` to `[1, 2, 3, 4, 5]`.

## Verification Plan

1. **Unit & integration tests:**
   - `NarratorBeatSplitter`: streaming chunk-by-chunk (including 1-char chunks splitting `@Slaver:` across chunk boundaries), `@:` returning to Narrator, `@Narrator:` case-insensitive, opening directly with `@Slaver:` (no empty Narrator beat), non-directive `@` mid-line (e.g., email or mention) NOT splitting, long `@` line without `:` flushing without stall, consecutive same-speaker directives merging cleanly, batch `parse()` parity, invalid option/chunk validation.
   - `HistoryWindow`: `wrapAllAssistantBeats: true` strips `Mirra: ` prefix while keeping `<narration>` single-wrap; `onlyNarratorAssistant: true` unchanged.
   - `RuleLines`: `campaignType: 'ensemble'` excludes `D10` and `N14`; `campaignType: 'solo'` and `campaignType: null` keep both; invalid `campaignType` throws `RangeError`.
   - `Narrator` + `TurnEngine`: Solo prompt forbids `Name:` / `*asterisk*`; Ensemble Narrator prompt names present cast in Rule 2 and documents `@Name:` / `@:`; Ensemble `TurnEngine` streams and persists `@Slaver:` walk-on beats as separate `SpeakerType.Character` (`characterId: null`) beats, advances `nextStreamBeatIndex` without colliding with `CharacterBrain`, and feeds both `Narrator:` and `Slaver:` into `earlierBoxes`.
   - `ChatView` + `WorldsApp` (`tests/ui.test.mjs`): Ensemble renders one `.turn-card.beat-card` per speaker beat (both committed and streaming), turn header on first card only, direct `Edit` per beat card, `Regenerate`/`Delete` on last card of last turn only, `Thoughts` toggle per card; Solo stays single `.turn-card` per turn.
2. **Full regression sweep:** All 10 suites under memory/time limits (`openrouter`, `store`, `http`, `ui`, `engine`, `solo-engine`, `scribe`, `generator`, `rule-defaults`, `zeta-plot-import`).
3. **Live playtest:** Replay Turn 1 of *The Unchained Princess (Solo)* and *The Unchained Princess (Zeta)* and inspect fresh `local/model-replies.log` + browser UI.
