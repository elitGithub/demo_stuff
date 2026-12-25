# Flashback Composer Controls & Muse/Preview Parity Design (`GF-36`)

Date: 2026-12-21
Status: Builder-checked (`Gemini Carbon (High)`, 10 findings folded in) — awaiting operator approval
Scope: `universe/worlds`

---

## 1. Problem Statement (`GF-36`)

In `public/components/ComposerBar.mjs`, clicking **Flashback** (`#flashbackToggleButton`, `:621-649`) opens the inline setup panel (`#composer-flashback-panel`, `#flashbackOpen = true`), which requires a separate **Start flashback** form submit (`:2087-2128`) to invoke `POST /api/campaigns/:id/flashback/start`. Because **Flashback** sits beside **OOC Nudge** (which applies automatically on **Send** / **Enter**), the current UI creates a silent trap:

- While `#flashbackOpen === true`, `#updateControls` (`:2146-2205`) leaves `#textarea`, **Send**, **Encounter**, **Go on...**, **Preview**, **Suggest my reply**, and **Suggest event** enabled and wired to the present-day scene.
- `#submitTurn` (`:2211-2241`) never checks `#flashbackOpen`.
- `setStreaming(true)` (`:951-955`) silently sets `#flashbackOpen = false` and clears the panel.
- Live proof (`local/reply-logs/finally-unsealed-6cc6fbfa.jsonl:58-62,71`, *Finally Unsealed* `#371`): operator clicked **Flashback** and sent `#370`/`#371` via **Enter** / **Send**. Turn `#371` ran with present-day Scene 33 `preState` (no `<flashback_frame>`), created normal Scene 34 (`The Summer Home Gallery (Flashback)`), evicted all four party members via `<npc_leave>`, and executed full present-day scene-close bookkeeping (`book_pass`, `world_state_audit`, `brain_round`, and `brain_summary` for all four cast members).

Auditing every composer control for flashback parity exposed four additional seams:

1. **Suggest event** (`POST /api/campaigns/:id/memory/muse` -> `MuseService.suggestDevelopment`) is not blocked during flashbacks in either UI or server.
2. **Suggest my reply** (`POST /api/campaigns/:id/muse/replies` -> `MuseService.suggestPlayerReplies`) ignores `campaign.sceneState.flashback`, mixes present-day and flashback turns, omits `<flashback_frame>` and `Era:`, does not reject NPC-only flashbacks on the server, and does not accept a pre-start `flashbackDraft`.
3. **Preview** (`POST /api/campaigns/:id/turns/preview` -> `Router.#readCampaignPlayerMessage`) handles active flashbacks (`:6232-6245`), but has no `flashbackDraft` support while the setup panel is open and does not enforce the NPC-only bare-input `RangeError` (`400`) guard.
4. Present-day `MuseService.suggestDevelopment` (`:769`, `:810-837`) and `MuseService.suggestPlayerReplies` (`:999`) do not filter out `flashbackId !== null` turns/messages (or `scene.flashback === true` Scribe scenes), allowing Private flashback turns to leak into present-day Muse prompts.

---

## 2. Settled Operator Rulings & Inherited Invariants

### Inherited from `docs/superpowers/specs/2026-12-16-flashback-mode-design.md`

- Inline collapsible setup panel directly above the composer (no heavy modal).
- `Location *` is required to start a flashback (`POST /api/campaigns/:id/flashback/start`).
- Exiting a 0-turn flashback via **End flashback** is a free, reversible restore with zero LLM calls and zero bridge turn.
- Ensemble `castIds` fallback in `TurnEngine.startFlashback` (`:1780-1783`): when `castIds` is empty and `povCharacterId !== null`, `castIds` defaults to `[povCharacterId]`; Solo (`:1784-1790`) always includes `playerCharacterId` when present.

### New Rulings (operator 2026-12-21)

- **Fork 1 = Option A (auto-start on Send / Enter):** While `#flashbackOpen === true`, **Send** relabels to **Start & Send**. Pressing **Send** or **Enter** validates `Location *` (plus non-empty message text and draft NPC-only bare-input guard) first, calls `POST /api/campaigns/:id/flashback/start`, and immediately sends the turn inside the flashback (carrying `oocNudge`). **Start flashback** stays in the panel for entering flashback mode without sending yet.
- **Fork 2 = Option A + full composer control parity:** When flashback mode is active (`inFlashback === true`) **or** the setup panel is open (`#flashbackOpen === true`), every composer control operates in flashback mode:
  - **Send / Enter:** validates first, auto-starts flashback if `#flashbackOpen`, then sends inside flashback.
  - **Go on...:** validates `Location *` first, auto-starts flashback if `#flashbackOpen`, respects draft NPC-only `Include me` disable, then continues inside flashback.
  - **OOC Nudge:** remains editable and forwards into flashback **Send** / **Go on...**.
  - **Preview:** previews against active flashback or pre-start `flashbackDraft` (read-only, zero DB writes).
  - **Suggest my reply:** drafts flashback-framed replies against active flashback or pre-start `flashbackDraft` (read-only, zero present-day turn leakage; disabled in UI and rejected `409` on server for NPC-only flashbacks).
  - **Encounter:** disabled in UI while `#flashbackOpen || inFlashback`; rejected `409` on server during active flashback (existing `TurnEngine.mjs:5218-5220`).
  - **Suggest event:** blocked for flashback in both UI (disabled and cleared while `#flashbackOpen || inFlashback`) and server (`ConflictError` / HTTP `409` in `Router` and `MuseService.suggestDevelopment` when `campaign.sceneState.flashback !== null`).

---

## 3. Shared `flashbackDraft` Contract & Validation (`src/engine/FlashbackDraft.mjs`)

Used read-only on:

- `POST /api/campaigns/:id/turns/preview` (`Router.#Turn.PreviewKeys = Object.freeze(['text', 'flashbackDraft'])`)
- `POST /api/campaigns/:id/muse/replies` (`Router.#Muse.RepliesKeys = Object.freeze(['flashbackDraft'])`)

When `flashbackDraft` is omitted or `null`, both endpoints behave identically to today (plus the active-flashback / non-flashback filtering fixes in Section 4).

`FlashbackDraft.resolve(options)` is a single-declaration helper shared verbatim by `Router.#readCampaignPlayerMessage`, `Router`'s `/muse/replies` preflight check, and `MuseService.suggestPlayerReplies` so validation and cast resolution cannot drift between endpoints:

1. **Strict options validation** (per `universe/worlds/AGENTS.md` `TypeError` law):
   - `options` must be a plain object with allowed keys `['rawDraft', 'campaign', 'characters']`; reject non-plain objects or unknown keys with explicit `TypeError`.
2. **Conflict guard:**
   - If `campaign.sceneState?.flashback !== null && campaign.sceneState?.flashback !== undefined`, throw `new ConflictError('Campaign is already in flashback mode.')` (HTTP `409`).
3. **Strict draft plain object & key allowlist:**
   - Must satisfy `CharacterCard.isPlainObject(rawDraft)`; otherwise throw `TypeError` (HTTP `400`).
   - Allowed keys: `['mode', 'povCharacterId', 'eraLabel', 'location', 'castIds']`. Any unknown key throws `TypeError` (HTTP `400`).
4. **Field validation (exact parity with `TurnEngine.startFlashback:1688-1709` and `SqliteStore:6311-6320, 10971-10987, 11523-11538`):**
   - `mode`: must be a string (`TypeError`); validated via `FlashbackMode.label(mode)` (`'told' | 'private'`).
   - `povCharacterId`: `null` (or omitted -> `null`), or a non-empty string (`RangeError` on non-string or empty/whitespace, matching `TurnEngine.startFlashback:1692-1697`). Required non-null for Ensemble campaigns (`RangeError`, matching `TurnEngine.startFlashback:1740-1741`). If non-null, must match an active non-archived character in `characters` (`RangeError`).
   - `eraLabel`: optional string (default `''`; non-string throws `TypeError`), must pass `value.isWellFormed()` (`RangeError`), reject `SqliteStore.Settings.GlossaryForbiddenPattern` (`/[<>\u0000-\u001F\u007F]/`, `RangeError`), trim, and enforce `Array.from(trimmed).length <= SqliteStore.Settings.FlashbackMaxEraLength` (`120`, `RangeError`). Prevents XML tag injection into `<flashback_frame>` and `<scene>` (`TagBlock.wrap` does not escape `<`/`>`).
   - `location`: optional string on read-only `preview` / `replies` (default `''`; non-string throws `TypeError`), must pass `value.isWellFormed()` (`RangeError`), reject `GlossaryForbiddenPattern` (`RangeError`), trim, and enforce `Array.from(trimmed).length <= SqliteStore.Settings.FlashbackMaxLocationLength` (`120`, `RangeError`). When blank, `MuseService` uses `'Flashback scene'` in `<flashback_frame>` and `<scene>` so the player can brainstorm reply ideas before typing a location. (`POST /flashback/start` and `ComposerBar` **Start flashback** / **Start & Send** / **Go on...** keep `Location *` strictly required.)
   - `castIds`: optional array (default `[]`). If not an array or any element is not a non-empty string, throw `RangeError` (matching `TurnEngine.startFlashback:1704-1709`). Every entry must match an active non-archived character in `characters` (`RangeError`).
5. **Effective cast resolution (exact `TurnEngine.startFlashback:1768-1790` parity):**
   - Deduplicate `castIds` preserving order.
   - **Ensemble:** if `effectiveCastIds.length === 0 && resolvedPovCharacterId !== null`, set `effectiveCastIds = [resolvedPovCharacterId]`.
   - **Solo:** always include `campaign.playerCharacterId` (when present and non-archived) if not already included.
   - Compute `povName`: matched POV character name in Ensemble; matched non-archived player character name (or `'Player'`) in Solo.
   - Return frozen `{ mode, povCharacterId, povName, eraLabel, location, castIds: Object.freeze(effectiveCastIds) }`.

---

## 4. Backend Design

### 4.1 `src/scribe/MuseService.mjs`

Import `ConflictError` (`../store/ConflictError.mjs`), `FlashbackDraft` (`../engine/FlashbackDraft.mjs`), and `FlashbackFrame` (`../engine/FlashbackFrame.mjs`).

**Strict options validation** (`TypeError` law):
- Validate `options` objects with a private `#assertPlainOptions(options, allowedKeys, label)` helper (throwing explicit `TypeError` on non-plain objects or unknown keys) in:
  - `suggestDevelopment` (`allowedKeys: ['campaignId', 'excludeThreadIds', 'signal']`)
  - `suggestPlayerReplies` (`allowedKeys: ['campaignId', 'flashbackDraft', 'signal']`)

**Private helpers:**
- `#loadRecentNonFlashbackTurns(campaignId, targetCount)`:
  - Pages backwards via `this.#store.listTurns(campaignId, { limit: pageSize, beforeSeq })` with `pageSize = 50` (respecting `SqliteStore.#validateLimit` hard cap of `50` at `:9306-9310`).
  - Filters to `turn.flashbackId === null || turn.flashbackId === undefined`.
  - Stops the inner loop immediately once `collected.length >= targetCount`, or outer loop when `nextCursor === null`.
  - Returns `collected.reverse()` (ascending `seq` order).
- `#listAllCharacters(campaignId)`:
  - Calls `this.#scribeService.listAllCharacters(campaignId)` when `typeof this.#scribeService.listAllCharacters === types.Function`.
  - Otherwise (e.g. Solo test doubles without `listAllCharacters`), pages `this.#store.listCharacters(campaignId, { includeArchived: true, limit: 50, after })` until `nextCursor === null` (since `SqliteStore.listCharacters` returns `{ items, total, nextCursor }`, default `limit = 25`, `includeArchived = false`).
- `#formatSceneBlock`:
  - When `sceneState.flashback !== null && typeof sceneState.flashback === types.Object`, trim `sceneState.flashback.eraLabel` and emit `Era: <trimmed || 'Past'>` instead of `Day N (Weekday), timeLabel`.

#### `suggestDevelopment(options = {})`

1. Validate `options` (`TypeError` on unknown keys), `campaignId`, `excludeThreadIds`, and `signal`; load `campaign`.
2. Immediately if `campaign.sceneState?.flashback !== null && campaign.sceneState?.flashback !== undefined`, throw `new ConflictError(settings.Messages.FlashbackSuggestEventDisabled)` (`'Story event suggestions are disabled during a flashback.'`).
3. **Solo present-day (`:768-792`):** replace `this.#store.listTurns(campaignId, { limit: settings.SuggestRecentLimit })` with `this.#loadRecentNonFlashbackTurns(campaignId, settings.SuggestRecentLimit)`.
4. **Ensemble present-day (`:810-837`):**
   - Replace `state.scenes.at(-settings.One)` at `:811` and `:829` with `state.scenes.findLast((scene) => scene.flashback !== true) ?? null` so Private flashback scene summaries and attendees never leak when all prior turns were flashbacks or the latest present-day turn has `directorPlan === null`.
   - Resolve `latestTurn` from `this.#loadRecentNonFlashbackTurns(campaignId, settings.One)` instead of `listTurns({ limit: 1 })`.
   - Filter `loaded.messages` with `message.flashbackId === null || message.flashbackId === undefined` (already populated on every message by `ScribeIntakeAdapter.fromTurns:222`) before `.slice(-settings.SuggestRecentLimit)`.

#### `suggestPlayerReplies(options = {})`

1. Validate `options` (`TypeError` on unknown keys), `campaignId`, and `signal`; load `campaign`.
2. Resolve `rawPlayer` and treat archived player characters as absent (matching `TurnEngine`, `Router:6216`, and `ComposerBar:838,846`):
   `const playerCharacter = rawPlayer !== null && rawPlayer.archived !== true ? rawPlayer : null;`
3. Check `activeFlashback = campaign.sceneState?.flashback ?? null`.
4. **Pre-execution validation (all `TypeError` / `RangeError` / `ConflictError` checks run before `#resolveExecutionConfig`, zero LLM calls on rejection):**
   - If `flashbackDraft !== null && flashbackDraft !== undefined`:
     - Load `allCharacters = this.#listAllCharacters(campaignId)` and call `resolvedDraft = FlashbackDraft.resolve({ rawDraft: flashbackDraft, campaign, characters: allCharacters })` (throws `409 ConflictError` if `activeFlashback !== null`, `400 TypeError/RangeError` on invalid draft).
     - If Ensemble and `playerCharacter !== null` and `!resolvedDraft.castIds.includes(playerCharacter.id)`, throw `new ConflictError(settings.Messages.FlashbackPlayerAbsentRepliesDisabled)` (`'The player character is not in this flashback and cannot suggest replies.'`).
   - Else if `activeFlashback !== null && campaign.campaignType !== CampaignType.Solo && playerCharacter !== null`:
     - Check active `presentIds` and `remoteIds`; if neither includes `playerCharacter.id`, throw `new ConflictError(settings.Messages.FlashbackPlayerAbsentRepliesDisabled)`.
5. Call `this.#resolveExecutionConfig(campaignId, settings.RepliesMaxTokensCap)`.
6. Three mutually exclusive context branches:
   - **Branch 1 — Active flashback (`activeFlashback !== null`):**
     - Load turns via `this.#store.listFlashbackTurns(campaignId, activeFlashback.id).slice(-settings.RepliesRecentLimit)`.
     - Use active `campaign.sceneState`, active `encounterNpcs` (`npc.active === true`), and `charactersById` from flashback `presentIds`/`remoteIds`.
     - Build `FlashbackFrame.formatBlock({ mode: activeFlashback.mode, povName: activeFlashback.povName, eraLabel: activeFlashback.eraLabel, location: campaign.sceneState.location.trim() || labels.FlashbackLocationFallback })`.
   - **Branch 2 — Pre-start draft (`activeFlashback === null && resolvedDraft !== null`):**
     - `recentTurns = []`, `latestSituation = ''`, `activeNpcs = []`.
     - `effectiveLocation = resolvedDraft.location || labels.FlashbackLocationFallback`.
     - Build synthetic `sceneState` resetting present-day `style` / `pinnedStyle` (matching `SqliteStore.startFlashback:6396-6397` so present-day `Tone:` never leaks through `#formatCampaignBlock`):
       `{ ...campaign.sceneState, location: effectiveLocation, sceneType: SceneType.Private, busyLevel: null, setting: null, facts: [], presentIds: resolvedDraft.castIds, remoteIds: [], style: SceneStyle.None, pinnedStyle: null, flashback: { mode: resolvedDraft.mode, povName: resolvedDraft.povName, eraLabel: resolvedDraft.eraLabel } }`.
     - Pass `effectiveCampaign = { ...campaign, sceneState: effectiveSceneState }` into `#formatCampaignBlock`.
     - Populate `charactersById` solely from `resolvedDraft.castIds`.
     - Build `FlashbackFrame.formatBlock({ mode: resolvedDraft.mode, povName: resolvedDraft.povName, eraLabel: resolvedDraft.eraLabel, location: effectiveLocation })`.
   - **Branch 3 — Present-day (`activeFlashback === null && resolvedDraft === null`):**
     - Load `recentTurns = this.#loadRecentNonFlashbackTurns(campaignId, settings.RepliesRecentLimit)`.
     - Existing `charactersById`, `activeNpcs`, `sceneState`, and `latestSituation` logic (no `FlashbackFrame` block).
7. In `fixedSections` (`:1126-1136`), prepend `flashbackFrameBlock` (when non-empty) right after `#formatCampaignBlock`.
8. Keep existing `witnessIds` and `PlayerMessageReader.isAwayStoredBeat` filtering intact on `recentTurns`.

### 4.2 `src/http/Router.mjs`

- `POST /api/campaigns/:id/memory/muse` (`:4317-4350`):
  - Right after `this.#requireCampaign(campaignId)` and body validation, if `campaign.sceneState?.flashback !== null && campaign.sceneState?.flashback !== undefined`, throw `new ConflictError(Router.#Muse.FlashbackSuggestEventDisabled)` (`409`) **before** `#assertModelsAvailable` and before acquiring the LLM lock.
- `POST /api/campaigns/:id/turns/preview` (`:3400-3420`):
  - Expand `Router.#Turn.PreviewKeys` to `Object.freeze(['text', 'flashbackDraft'])`.
  - Forward `flashbackDraft: body.flashbackDraft ?? null` to `this.#readCampaignPlayerMessage(campaign, body.text, TurnMode.Normal, { flashbackDraft })`.
- `#readCampaignPlayerMessage(campaign, text, mode, { flashbackDraft = null } = {})` (`:6213-6246`):
  - Resolve `player` ignoring archived characters (`!character.archived`, already done at `:6216`).
  - When `flashbackDraft !== null`:
    - Resolve via `FlashbackDraft.resolve({ rawDraft: flashbackDraft, campaign, characters })` (throws `ConflictError` `409` if already in flashback, `TypeError` / `RangeError` `400` if invalid).
    - Pass `presentIds: resolvedDraft.castIds`, `remoteIds: []`, `activeEncounterNpcs: []` to `PlayerMessageReader.read`.
  - When effective flashback is active (either `campaign.sceneState?.flashback` or `resolvedDraft !== null`):
    - Determine `effectiveParticipantIds` (`presentIds`/`remoteIds` or `resolvedDraft.castIds`).
    - **NPC-only bare-input parity (matching `TurnEngine.mjs:5309-5313`):** if `player !== null && !effectiveParticipantIds.includes(player.id) && parsed.beats.some((beat) => !beat.explicit && beat.kind === PlayerBeatKind.Player)`, throw `new RangeError(TurnEngine.Settings.FlashbackPlayerAbsentBareInputError)` (`400`).
    - Apply the existing flashback `PlayerBeatKind.Absent -> PlayerBeatKind.Character` promotion (`:6235-6245`).
- `POST /api/campaigns/:id/muse/replies` (`:4352-4379`):
  - Replace `Router.#Muse.NoKeys` (`:507`, sole caller `:4363`) with `Router.#Muse.RepliesKeys = Object.freeze(['flashbackDraft'])`.
  - Before `#assertModelsAvailable`, validate `flashbackDraft` and NPC-only `409` guards:
    - If `flashbackDraft !== null`: call `FlashbackDraft.resolve(...)` (`409` if already in flashback, `400` if invalid) and reject Ensemble NPC-only draft with `ConflictError` (`409`).
    - Else if `campaign.sceneState?.flashback !== null && campaign.campaignType !== CampaignType.Solo`: check non-archived `playerCharacter`; if missing from `presentIds`/`remoteIds`, throw `ConflictError` (`409`).
  - Forward `flashbackDraft: body.flashbackDraft ?? null` to `this.#museService.suggestPlayerReplies`.
  - Wire real `new MuseService(...)` in `tests/flashback-http.test.mjs` (`:227-230`) so HTTP flashback reply tests exercise both `Router` and `MuseService`.
- `ConflictError` maps to HTTP `409` (`Router.mjs:7231-7233`); `TypeError` and `RangeError` map to HTTP `400` (`:7240-7242`).

---

## 5. Frontend Design

### 5.1 `public/api.mjs`

Use strict plain-options validation (`TypeError` on non-plain object or unknown keys):
- `previewTurn(campaignId, text, options = {})` — allowed keys `['flashbackDraft', 'signal']`; sends `{ text }` when `flashbackDraft === null`, or `{ text, flashbackDraft }` when non-null.
- `museSuggestReplies(campaignId, options = {})` — allowed keys `['flashbackDraft', 'signal']`; sends `{}` when `flashbackDraft === null`, or `{ flashbackDraft }` when non-null.

### 5.2 `public/app.mjs`

- `onPreview` (`:1180-1185`): capture `campaignId` and `loadSeq = this.#campaignLoadSeq`, accept `{ signal, flashbackDraft = null }`, forward `flashbackDraft` to `this.#api.previewTurn`, and return `null` if `this.#activeCampaignId !== campaignId || this.#campaignLoadSeq !== loadSeq`.
- `onSuggestReplies` (`:1186-1198`): accept `{ signal, flashbackDraft = null }` and forward `flashbackDraft` to `this.#api.museSuggestReplies`.
- `onStartFlashback` (`:1212-1231`):
  - Capture `const loadSeq = this.#campaignLoadSeq;` before awaiting `this.#api.startFlashback(campaignId, payload)`.
  - If `this.#activeCampaignId !== campaignId || this.#campaignLoadSeq !== loadSeq`, return `false` (protects against `A -> B -> A` campaign switches mid-flight).
  - Always call `this.#renderSceneRibbon()` and `this.#syncComposerSuggestions()` whenever `result?.campaign` is applied (outside `if (Array.isArray(result?.encounterNpcs))`).
  - Return `true`.

### 5.3 `public/components/ComposerBar.mjs`

New class constants:
- `ComposerBar.#Class.BtnPrimaryLoading = 'btn btn-primary is-loading'` (both `.btn-primary` and `.is-loading` already exist in `public/styles.css:488, 619`).
- `ComposerBar.#Label.FlashbackStartAndSend = 'Start & Send'`.
- `ComposerBar.#Label.FlashbackDraftNpcOnlySuffix = ' is not selected in Cast in flashback — use @: narration, @Name: lines, or Go on..., or check them above / click Cancel.'` (keeping `FlashbackNpcOnlySuffix` untouched for `inFlashback === true` so existing assertions stay intact).
- `ComposerBar.#Error.EmptyFlashbackMessage = 'Write a message before sending, or click Go on....'`.

New private fields:
- `#flashbackCampaignEpoch = 0` — incremented whenever `campaignChanged` in `setFlashbackContext` or `setCampaignActive(false)`.
- `#flashbackDraftRevision = 0` — incremented on any draft edit (`mode`, `pov`, `eraLabel`, `location`, `castIds`) and on draft reset.

New private helpers:
- `#isFlashbackModeActive()`: `return this.#flashbackContext.inFlashback || this.#flashbackOpen;`.
- `#effectiveDraftCastIds()`:
  - Solo: `playerCharacter !== null ? [playerCharacter.id] : []`.
  - Ensemble: `[...this.#flashbackDraft.castIds]`; if empty and `this.#flashbackDraft.povCharacterId !== null`, `[this.#flashbackDraft.povCharacterId]`.
- `#buildFlashbackDraftPayload()`: returns `{ mode, povCharacterId, eraLabel, location, castIds }` matching `POST /flashback/start` (with Solo `povCharacterId`/`castIds` resolution matching `:2100-2110`).
- `#startFlashbackFromDraft()`:
  - Shared by the panel form `submit` handler (`Start flashback`), `#submitTurn` (`Start & Send`), and `Go on...` click handler.
  - Validates `trimmedLocation.length > 0`; if empty, sets `#flashbackLocationInvalid = true`, `#flashbackError = FlashbackLocationRequired`, calls `#renderFlashbackPanel({ focusElementId: FlashbackLocation })`, and returns `false`.
  - Captures `const expectedEpoch = this.#flashbackCampaignEpoch;` and `const expectedCampaignId = this.#flashbackContext.campaignId;`.
  - Sets `#flashbackSubmitting = true`, clears `#flashbackError` / `#flashbackLocationInvalid`, cancels pending preview/reply suggestions, re-renders panel and calls `#updateControls()`.
  - Calls `const startResult = await this.#onStartFlashback(payload);`.
  - If `startResult === false || !this.#campaignActive || this.#flashbackCampaignEpoch !== expectedEpoch || this.#flashbackContext.campaignId !== expectedCampaignId`, returns `false` (no turn sent to a switched/stale campaign).
  - On success: sets `#flashbackOpen = false`, calls `#resetFlashbackDraft()`, returns `true`.
  - On failure: sets `#flashbackError = ErrorText.of(startError)`, returns `false` (leaving `#flashbackOpen = true`, textarea text, and OOC nudge untouched).
  - `finally`: sets `#flashbackSubmitting = false`, calls `#renderFlashbackPanel()` and `#updateControls()`.

Control behavior & synchronization updates:
- **`#updateControls()` (`:2146-2205`):**
  - Calls `this.#renderFlashbackCue()` inside `#updateControls()` so every state transition (panel open, cancel, toggle off, `setStreaming(true)`, `#startFlashbackFromDraft` finish, POV/cast change) keeps `#composer-flashback-cue` strictly synchronized with `#isNpcOnlyFlashback()`.
  - `const inputDisabled = !this.#campaignActive || this.#streaming || this.#flashbackBusy || this.#flashbackSubmitting;`
  - `const flashbackModeActive = this.#isFlashbackModeActive();`
  - `this.#encounterButton.disabled = inputDisabled || flashbackModeActive;`
  - `this.#suggestEventButton.disabled = inputDisabled || flashbackModeActive || this.#onSuggestEvent === null || this.#eventSuggestionLoading || this.#replyOptionsLoading;`
  - When not streaming:
    - If `this.#flashbackSubmitting`: `sendButton.disabled = true`, `className = ComposerBar.#Class.BtnPrimaryLoading`, `textContent = ComposerBar.#Label.FlashbackStarting`.
    - Else if `this.#flashbackOpen`: `sendButton.disabled = inputDisabled || this.#isBarePlayerInputBlocked()`, `className = ComposerBar.#Class.BtnPrimary`, `textContent = ComposerBar.#Label.FlashbackStartAndSend`.
    - Else: existing `'Send'` state.
  - `Enter` keydown (`:728-735`): guard also checks `!this.#flashbackSubmitting`.
- **Listener guards while `#flashbackSubmitting === true`** (preventing programmatic `dispatchEvent` bypasses even when `.disabled = true`):
  - Add `this.#flashbackSubmitting` check to `#previewButton` click (`:454`), `#requestReplySuggestions` (`:1318`), `#syncSuggestions` (`:1216, 1231, 1241`), and reply/event tray action buttons (`:1416, 1482, 1607, 1671`).
- **`#isNpcOnlyFlashback()` (`:1691-1697`):**
  - If `this.#flashbackContext.inFlashback`: existing check (`playerCharacter !== null && !playerInFlashback`).
  - Else if `this.#flashbackOpen && !this.#flashbackContext.isSolo && this.#flashbackContext.playerCharacter !== null`: `!this.#effectiveDraftCastIds().includes(this.#flashbackContext.playerCharacter.id)`.
- **`#renderFlashbackCue()` (`:1780-1797`):**
  - Uses `FlashbackNpcOnlySuffix` when `this.#flashbackContext.inFlashback === true`, and `FlashbackDraftNpcOnlySuffix` when `this.#flashbackOpen && !this.#flashbackContext.inFlashback`.
- **Opening the panel (`#flashbackToggleButton` click, `:628-649`):**
  - Clears `eventSuggestion`, `preview`, and `replySuggestions`, then calls `#renderFlashbackPanel()` and `#updateControls()`.
- **Closing the panel (`Cancel` or toggle off):**
  - Clears `preview` and `replySuggestions`, then calls `#renderFlashbackPanel()` and `#updateControls()`.
- **Draft field edits inside the panel:**
  - Any edit to `mode`, `povCharacterId`, `eraLabel`, `location`, or `castIds` increments `#flashbackDraftRevision`.
  - Changing `povCharacterId` or `castIds` calls `this.clearPreview()` and `this.#updateControls()`; if `#isNpcOnlyFlashback()` becomes `true`, unchecks `Include me` and calls `this.clearReplySuggestions()`.
- **`setFlashbackContext()` (`:816-932`):**
  - Track `const wasInFlashback = this.#flashbackContext.inFlashback;`.
  - If `campaignChanged`: increment `#flashbackCampaignEpoch`.
  - Whenever `campaignChanged || inFlashback !== wasInFlashback`: call `this.clearPreview()` and `this.clearReplySuggestions()`.
  - Whenever `campaignChanged || inFlashback`: call `this.clearEventSuggestion()`.
  - When `this.#flashbackOpen && !campaignChanged && !inFlashback`: prune any archived/removed IDs from `#flashbackDraft.castIds` and clamp `#flashbackDraft.povCharacterId` to `povChoices` (falling back to `defaultPovId`).
- **`setCampaignActive(false)` (`:797-808`):**
  - Increment `#flashbackCampaignEpoch`.
- **`#submitTurn(requestedMode)` (async, `:2211-2241`):**
  - Return immediately if `this.#flashbackBusy || this.#flashbackSubmitting`.
  - Reject `Encounter` if `this.#isFlashbackModeActive()`.
  - Reject if `#isBarePlayerInputBlocked()`.
  - Validate non-empty `rawText` (unless `Encounter`), using `EmptyFlashbackMessage` when `this.#isFlashbackModeActive()` is `true`.
  - Capture `rawText` and `oocNudge` before awaiting.
  - Call `this.setAlert(null)` *before* awaiting `this.#startFlashbackFromDraft()` so no stale top-level banner stacks above the panel's inline error.
  - If `this.#flashbackOpen`, `const started = await this.#startFlashbackFromDraft(); if (!started) { return; }`.
  - Clear preview/reply/event trays and invoke `void this.#onSend({ text: rawText, mode: requestedMode, oocNudge })`.
- **`Go on...` click handler (async, `:567-584`):**
  - Return immediately if `!this.#campaignActive || this.#streaming || this.#flashbackBusy || this.#flashbackSubmitting`.
  - Capture `includePlayer = !this.#isNpcOnlyFlashback() && this.#includeMeInput.checked === true` and `oocNudge`.
  - Call `this.setAlert(null)` *before* awaiting `this.#startFlashbackFromDraft()`.
  - If `this.#flashbackOpen`, `const started = await this.#startFlashbackFromDraft(); if (!started) { return; }`.
  - Clear preview/reply/event trays and invoke `void this.#onSend({ text: '', mode: 'normal', continueScene: true, includePlayer, oocNudge })`.
- **Preview button (`:452-560`):**
  - Capture `snapshotFlashbackOpen = this.#flashbackOpen`, `snapshotEpoch = this.#flashbackCampaignEpoch`, and `snapshotDraftRevision = this.#flashbackDraftRevision`.
  - Pass `flashbackDraft = snapshotFlashbackOpen ? this.#buildFlashbackDraftPayload() : null` to `this.#onPreview(snapshotText, { signal: controller.signal, flashbackDraft })`.
  - Discard response if `snapshotEpoch`, `snapshotFlashbackOpen`, or `snapshotDraftRevision` changed while in flight.
- **`#requestReplySuggestions()` (`:1317-1380`):**
  - Capture `snapshotFlashbackOpen`, `snapshotEpoch`, and `snapshotDraftRevision`.
  - Pass `flashbackDraft = snapshotFlashbackOpen ? this.#buildFlashbackDraftPayload() : null` to `this.#onSuggestReplies({ signal: controller.signal, flashbackDraft })`.
  - Discard response if `snapshotEpoch`, `snapshotFlashbackOpen`, or `snapshotDraftRevision` changed while in flight.
- **`#requestEventSuggestion()` (`:1505-1545`):**
  - Return immediately if `this.#isFlashbackModeActive() || this.#flashbackSubmitting`.

---

## 6. Contract Matrix (`Producer -> Consumer -> Persistence/Migration -> Templates/Importers/UI -> Verification`)

| Contract | Producer | Consumer | Persistence / Migration | Templates / Importers / UI | Verification |
|---|---|---|---|---|---|
| Open flashback draft auto-start on `Send`/`Enter` and `Go on...` | `ComposerBar` (`#startFlashbackFromDraft`, `#submitTurn`, `Go on...`) | `WorldsApp.onStartFlashback` -> `POST /flashback/start` -> `TurnEngine.startFlashback` -> `POST /turns` | Zero schema changes; `startFlashback` failure leaves DB untouched and draft intact; post-start turn failure leaves clean 0-turn flashback cancellable via `End flashback` | `Send` relabels to `Start & Send`, shows `Starting flashback...` with `BtnPrimaryLoading`; `#renderFlashbackCue` synced via `#updateControls`; `Encounter` disabled; draft-specific NPC-only cue & empty-message warning; `A -> B -> A` epoch/`loadSeq` guards; `onStartFlashback` always refreshes `SceneRibbon` + suggestions | `tests/flashback-ui.test.mjs`: `Send`/`Enter` & `Go on...` auto-start with `oocNudge`, empty `Location *` blocks send & focuses input, start error keeps draft/text without stacked banner, `A -> B -> A` switch aborts send, draft NPC-only cue appears/clears on open/cancel/regenerate, archived cast pruned from open draft, `flashbackSubmitting` blocks `dispatchEvent` bypasses |
| `Suggest event` blocked during flashback | `Router` (`POST /memory/muse`) & `MuseService.suggestDevelopment` | `ComposerBar.#suggestEventButton` & `#requestEventSuggestion` | Zero schema changes; present-day `suggestDevelopment` excludes `flashbackId !== null` turns/messages (paginated scan capped at `50`) and `scene.flashback === true` Scribe scenes | Button disabled and tray cleared while `#flashbackOpen || inFlashback`; server returns `409 Conflict` before `#assertModelsAvailable` | `tests/flashback-http.test.mjs`, `tests/muse.test.mjs`, `tests/flashback-ui.test.mjs`: `409` on active flashback (Solo & Ensemble), Private flashback turns and `scene.flashback === true` scenes excluded from present-day Solo/Ensemble `suggestDevelopment` (including >50 flashback turns without starvation), UI button disabled & cleared |
| `Preview` `flashbackDraft` read-only contract | `ComposerBar` -> `WorldsApp.onPreview` -> `WorldsApi.previewTurn` | `Router` `POST /turns/preview` -> `#readCampaignPlayerMessage` -> `FlashbackDraft.resolve` | Zero DB writes; rejects unknown keys / invalid types / XML forbidden chars / lone surrogates / over-length strings (`TypeError`/`RangeError` `400`), active flashback + draft (`ConflictError` `409`), NPC-only bare text (`RangeError` `400`) | All non-archived `@CastName:` lines preview as `character` (auto-join parity), present-day encounter NPCs preview as `walkOn` instead of `character`, unmarked bare player text in an NPC-only flashback/draft rejects `400`; toggling panel, `Start`/`End flashback`, or editing POV/cast clears stale `#cachedPreview` and discards stale responses | `tests/flashback-http.test.mjs`, `tests/flashback-ui.test.mjs`: draft preview parity with `startFlashback` (empty `castIds` -> `[povCharacterId]`, XML/unknown-key `400`, active-flashback `409`, NPC-only bare-input `400`), UI forwards `flashbackDraft`, clears on `Start`/`End flashback`, and discards mid-flight stale responses |
| `Suggest my reply` flashback & `flashbackDraft` parity + Private isolation | `ComposerBar` -> `WorldsApp.onSuggestReplies` -> `WorldsApi.museSuggestReplies` | `Router` `POST /muse/replies` -> `MuseService.suggestPlayerReplies` -> `FlashbackDraft.resolve` & `FlashbackFrame` | Zero DB writes; strict `TypeError` on unknown option keys; rejects invalid draft (`400`), active flashback + draft (`409`), NPC-only active or draft Ensemble flashback (`409`) before `#assertModelsAvailable`/`#resolveExecutionConfig`; archived `playerCharacter` treated as `null`; present-day path excludes `flashbackId !== null` turns | Draft and active flashbacks send `<flashback_frame>` + `Era:`; blank draft `location` falls back to `'Flashback scene'`; Branch 2 resets `style: SceneStyle.None` / `pinnedStyle: null`; zero present-day turns/NPCs leak; disabled in UI on NPC-only active or draft flashback | `tests/muse.test.mjs`, `tests/flashback-http.test.mjs` (wired with real `new MuseService`), `tests/flashback-ui.test.mjs`: active flashback uses `listFlashbackTurns` + `<flashback_frame>`, draft uses synthetic empty scene with blank location fallback & no `Tone:` leak, NPC-only `409`, archived player no false `409`, Solo & Ensemble present-day exclude Private flashback turns |

---

## 7. Non-Goals & Edge Cases

- **No schema or migration changes.**
- **No auto-rollback of a newly started 0-turn flashback** if the immediately following `POST /turns` request fails or is aborted. The operator can retry immediately inside the flashback or click **End flashback** for a free 0-turn cancel.
- **No change to `Location *` requirement on start:** `Start flashback`, `Start & Send`, and `Go on...` all require a non-empty `Location *`. Only read-only `Preview` and `Suggest my reply` permit a blank draft `location` (falling back to `'Flashback scene'`).
- **Solo vs. Ensemble parity:** Solo has no cast selector and is never NPC-only, so `Include me` and `Suggest my reply` stay enabled in Solo flashbacks. Solo **Suggest event** is still blocked during active or open-draft flashbacks, and Private flashback turns are excluded from present-day Solo **Suggest event** and **Suggest my reply**.
