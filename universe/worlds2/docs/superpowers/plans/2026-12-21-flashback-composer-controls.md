# Flashback Composer Controls & Muse/Preview Parity Implementation Plan (`GF-36`)

Date: 2026-12-21
Status: Adversarially reviewed (`Gemini Carbon (High)`, 7 findings folded in) — awaiting operator approval to start Task 1
Spec: `docs/superpowers/specs/2026-12-21-flashback-composer-controls-design.md`
Finding: `GF-36` (`docs/GAMEPLAY-FINDINGS-LEDGER.md`)
Scope: `universe/worlds`
Schema changes: None

---

## Seam Matrix (`Producer -> Consumer -> Persistence/Rollback -> UI -> Verification`)

| Contract | Producer | Consumer | Persistence / Rollback | UI | Verification |
|---|---|---|---|---|---|
| Open flashback draft auto-start on `Send` / `Enter` and `Go on...` | `ComposerBar` (`#startFlashbackFromDraft`, `#submitTurn`, `Go on...` click) | `WorldsApp.onStartFlashback` -> `POST /api/campaigns/:id/flashback/start` -> `TurnEngine.startFlashback` -> `POST /api/campaigns/:id/turns` | Zero schema changes. Failed `startFlashback` leaves DB untouched and draft/text/OOC intact. If `POST /turns` fails or aborts after `startFlashback`, `End flashback` performs a zero-LLM reversible cancel. | `Send` relabels to `Start & Send`, shows `Starting flashback...` with `BtnPrimaryLoading`; `#renderFlashbackCue()` called inside `#updateControls()`; `Encounter` disabled; draft NPC-only suffix & flashback empty-message warning; `#flashbackCampaignEpoch` + `loadSeq` guard `A -> B -> A` switches; `onStartFlashback` always refreshes `SceneRibbon` + composer suggestions. | Task 2: `tests/flashback-ui.test.mjs`, `tests/ui.test.mjs`, real browser check against scratch DB copy. |
| `Suggest event` blocked during flashback | `Router` (`POST /api/campaigns/:id/memory/muse`, `:4317-4350`) & `MuseService.suggestDevelopment` (`:736-850`) | `ComposerBar.#suggestEventButton` (`:610-619`) & `#requestEventSuggestion` (`:1505-1545`) | Zero schema changes. Present-day `suggestDevelopment` excludes `flashbackId !== null` turns/messages (`limit: 50` cursor pagination) and `scene.flashback === true` Scribe scenes (`findLast`). | Button disabled and tray cleared while `#flashbackOpen || inFlashback`; server returns `409 Conflict` before `#assertModelsAvailable` and before LLM lock. | Task 1: `tests/muse.test.mjs`, `tests/flashback-http.test.mjs`. Task 2: `tests/flashback-ui.test.mjs`. |
| `Preview` `flashbackDraft` read-only contract | `ComposerBar` (`:453-560`) -> `WorldsApp.onPreview` (`:1180-1185`) -> `WorldsApi.previewTurn` (`:1237-1242`) | `Router` `POST /api/campaigns/:id/turns/preview` (`:3400-3420`) -> `#readCampaignPlayerMessage` (`:6213-6246`) -> `FlashbackDraft.resolve` | Zero DB writes. Strict `TypeError` (`400`) on unknown keys/bad types; `RangeError` (`400`) on `isWellFormed()`, `GlossaryForbiddenPattern`, codepoint length `> 120`, invalid character IDs, or NPC-only bare text; `ConflictError` (`409`) on draft when already in flashback. | Non-archived `@CastName:` previews as `character` (auto-join parity); present-day encounter NPCs preview as `walkOn`; unmarked bare player text in NPC-only active/draft rejects `400`. Toggling panel, `Start`/`End flashback`, or editing POV/cast clears stale `#cachedPreview` and discards in-flight responses via `#flashbackDraftRevision`. | Task 1: `tests/flashback-http.test.mjs`, `tests/http.test.mjs`. Task 2: `tests/flashback-ui.test.mjs`. |
| `Suggest my reply` flashback & `flashbackDraft` parity + Private isolation | `ComposerBar` (`:1317-1398`) -> `WorldsApp.onSuggestReplies` (`:1186-1198`) -> `WorldsApi.museSuggestReplies` (`:1461-1470`) | `Router` `POST /api/campaigns/:id/muse/replies` (`:4352-4379`) -> `MuseService.suggestPlayerReplies` (`:954-1201`) -> `FlashbackDraft.resolve` & `FlashbackFrame` | Zero DB writes. Strict `TypeError` (`400`) on unknown option/draft keys; `ConflictError` (`409`) on active flashback + draft or NPC-only active/draft Ensemble flashback before `#assertModelsAvailable` / `#resolveExecutionConfig`; archived `playerCharacter` treated as `null`; present-day excludes `flashbackId !== null` turns. | Active and draft flashbacks send `<flashback_frame>` + `Era:`; blank draft `location` falls back to `'Flashback scene'`; Branch 2 resets `style: SceneStyle.None` / `pinnedStyle: null`; zero present-day turns/NPCs leak; disabled in UI on active or draft NPC-only Ensemble flashback. | Task 1: `tests/muse.test.mjs`, `tests/flashback-http.test.mjs` (wired with real `new MuseService`), `tests/flashback-engine.test.mjs`, `tests/http.test.mjs`. Task 2: `tests/flashback-ui.test.mjs`. |

---

## Code-Law & Verification Rules (Apply to Every Task)

- **No DB access / no inline bootstrap scripts:** All runtime checks run via isolated `node --test` files using temp/in-memory databases. Never touch `local/worlds.sqlite` from code or tests.
- **Git is read-only.** Do not stage, commit, checkout, reset, or stash.
- **Every touched file passes `code-law-audit`:**
  - `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs` -> 0 hits before reporting back.
  - One declaration per file; frozen `Settings` constants (no magic strings/numbers); braces always; no single-letter or `_` identifiers; no single-caller private helpers; tag-only JSDoc (`@param` with `[optional]` brackets, `@return`/`@returns` matching audit script, `@throws`), no prose comments anywhere.
  - Note: in `tests/` files, same code laws apply (no magic strings, no single-letter/`_` names, tag-only JSDoc).
- **Strict `TypeError` law:** Reject non-plain option objects and unknown keys with explicit `TypeError` (following `CampaignKnowledgeDomains.collect` / `ScribeRepairFeedback.#assertPlainOptions`).
- **Bounded serial verification:** Run target + sibling suites **one file at a time** under `NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test <file>`. Never run parallel `npm test`.
- **No emojis** anywhere in code, copy, or tests.

---

## Task 1 — Backend (`FlashbackDraft`, `MuseService`, `Router`, Tests)

**Model seat:** `Gemini Neon (High)`

### 1.1 Create `universe/worlds/src/engine/FlashbackDraft.mjs`

Single exported class `FlashbackDraft` with frozen `Settings`:
- Imports:
  - `CharacterCard` from `../store/CharacterCard.mjs`
  - `ConflictError` from `../store/ConflictError.mjs`
  - `CampaignType` from `../store/enums/CampaignType.mjs`
  - `FlashbackMode` from `../store/enums/FlashbackMode.mjs`
  - `WorldTemplate` from `../store/WorldTemplate.mjs` (uses `WorldTemplate.Settings.GlossaryForbiddenPattern` `/[\p{Cc}\u2028\u2029<>]/u` — exact parity with `SqliteStore.Settings.GlossaryForbiddenPattern` without circular import!)
- Frozen `Settings`:
  - `AllowedOptionKeys: Object.freeze(['rawDraft', 'campaign', 'characters'])`
  - `AllowedDraftKeys: Object.freeze(['mode', 'povCharacterId', 'eraLabel', 'location', 'castIds'])`
  - `MaxEraLength: 120` (matches `SqliteStore.Settings.FlashbackMaxEraLength`)
  - `MaxLocationLength: 120` (matches `SqliteStore.Settings.FlashbackMaxLocationLength`)
  - `EmptyText: ''`, `Zero: 0`, `StringType: 'string'`, `ObjectType: 'object'`, `PlayerFallback: 'Player'`
  - `ForbiddenPattern: WorldTemplate.Settings.GlossaryForbiddenPattern`
  - Frozen `Messages` for every `TypeError`, `RangeError`, and `ConflictError`.
- `static resolve(options)`:
  1. Strict plain-object check on `options` (`CharacterCard.isPlainObject(options)`) + reject unknown keys with explicit `TypeError`.
  2. Validate `campaign` is a plain object (`TypeError`) and `characters` is an array (`TypeError`).
  3. Conflict guard: if `campaign.sceneState?.flashback !== null && campaign.sceneState?.flashback !== undefined`, throw `new ConflictError(settings.Messages.AlreadyInFlashback)`.
  4. Validate `rawDraft` is a plain object (`TypeError`) + reject unknown keys with explicit `TypeError`.
  5. Build `activeCharsById = new Map()` of characters where `character !== null && typeof character === 'object' && character.archived !== true && typeof character.id === 'string' && character.id.length > 0`.
  6. `mode`: `typeof rawDraft.mode === 'string'` (`TypeError`) -> `FlashbackMode.label(rawDraft.mode)` (`RangeError`).
  7. `povCharacterId`: default `null` if `undefined`; when non-null, must be non-empty trimmed string (`RangeError`). For `campaign.campaignType === CampaignType.Ensemble`, `null` throws `RangeError(settings.Messages.PovRequiredForEnsemble)`. When non-null, must exist in `activeCharsById` (`RangeError`). For Solo when `povCharacterId === null` and a non-archived `playerChar` exists, resolve `resolvedPovCharacterId = playerChar.id` (exact `TurnEngine.startFlashback:1748` parity).
  8. `eraLabel` and `location` validated via shared static/private helper `#normalizeTextField(rawValue, fieldName, maxLength)`:
     - Default `''` if `undefined`; non-string throws `TypeError`.
     - If `!rawValue.isWellFormed()` throw `RangeError`.
     - If `settings.ForbiddenPattern.test(rawValue)` throw `RangeError`.
     - Trim; if `Array.from(trimmed).length > maxLength` throw `RangeError`.
  9. `castIds`: default `[]` if `undefined`; if `!Array.isArray(rawCastIds)` throw `RangeError`. For each item, must be non-empty string (`RangeError`), trimmed, present in `activeCharsById` (`RangeError`), deduplicated preserving order.
  10. Effective cast resolution (exact `TurnEngine.startFlashback:1768-1790` parity):
      - If `campaign.campaignType === CampaignType.Ensemble`: if `effectiveCastIds.length === 0 && resolvedPovCharacterId !== null`, push `resolvedPovCharacterId`.
      - Else (Solo): if `typeof campaign.playerCharacterId === 'string' && activeCharsById.has(campaign.playerCharacterId)` and not already in `effectiveCastIds`, push `campaign.playerCharacterId`.
  11. `povName`:
      - If `resolvedPovCharacterId !== null`: `activeCharsById.get(resolvedPovCharacterId).name`.
      - Else if Solo and non-archived `playerChar` exists: `playerChar.name`.
      - Else: `settings.PlayerFallback`.
  12. Return `Object.freeze({ mode: rawDraft.mode, povCharacterId: resolvedPovCharacterId, povName, eraLabel, location, castIds: Object.freeze(effectiveCastIds) })`.

### 1.2 Edit `universe/worlds/src/scribe/MuseService.mjs`

- Imports to add:
  - `ConflictError` from `../store/ConflictError.mjs`
  - `FlashbackDraft` from `../engine/FlashbackDraft.mjs`
  - `FlashbackFrame` from `../engine/FlashbackFrame.mjs`
- Constants to add in `MuseService.Settings`:
  - `NonFlashbackPageSize: 50` (matches `SqliteStore.#validateLimit` hard max `50` at `:9306-9310`)
  - `OptionKeys`:
    - `SuggestDevelopment: Object.freeze(['campaignId', 'excludeThreadIds', 'signal'])`
    - `SuggestPlayerReplies: Object.freeze(['campaignId', 'flashbackDraft', 'signal'])`
  - `Labels`:
    - `EraPrefix: 'Era: '`
    - `FlashbackDefaultEra: 'Past'`
    - `FlashbackLocationFallback: 'Flashback scene'`
  - `SuggestContextLabel: 'suggestDevelopment'`
  - `RepliesContextLabel: 'suggestPlayerReplies'`
  - `Messages`:
    - `FlashbackSuggestEventDisabled: 'Story event suggestions are disabled during a flashback.'`
    - `FlashbackPlayerAbsentRepliesDisabled: 'The player character is not in this flashback and cannot suggest replies.'`
    - `OptionsObjectPrefix: 'Options must be a plain object for '`
    - `UnknownOptionKeyPrefix: 'Unexpected option key for '`
- Private helpers to add:
  - `#assertPlainOptions(options, allowedKeys, contextLabel)`:
    - Reject non-plain objects (`!CharacterCard.isPlainObject(options)`), unknown string keys, and symbol keys (`Object.getOwnPropertySymbols(options).length > 0`) with explicit `TypeError` (matching `ScribeRepairFeedback:78`).
  - `#loadRecentNonFlashbackTurns(campaignId, targetCount)`:
    - Loop with `beforeSeq = null`, calling `this.#store.listTurns(campaignId, { limit: settings.NonFlashbackPageSize, beforeSeq })`.
    - For each turn in `page.items`, if `turn.flashbackId === null || turn.flashbackId === undefined`, push into `collected` and break inner loop when `collected.length >= targetCount`.
    - Stop outer loop when `collected.length >= targetCount || page.nextCursor === null`; otherwise set `beforeSeq = page.nextCursor`.
    - Return `collected.reverse()` (ascending `seq`).
  - `#listAllCharacters(campaignId)`:
    - If `typeof this.#scribeService?.listAllCharacters === types.Function`, return `this.#scribeService.listAllCharacters(campaignId)`.
    - Otherwise page `this.#store.listCharacters(campaignId, { includeArchived: true, limit: settings.NonFlashbackPageSize, after })` until `nextCursor === null`, concatenating `page.items`.
- Update `#formatSceneBlock` (`:620-641`):
  - When `sceneState.flashback !== null && typeof sceneState.flashback === types.Object`:
    - `const rawEra = typeof sceneState.flashback.eraLabel === types.String ? sceneState.flashback.eraLabel.trim() : settings.EmptyText;`
    - Push `${labels.EraPrefix}${rawEra.length > settings.Zero ? rawEra : labels.FlashbackDefaultEra}` instead of `Day N...`.
- Update `suggestDevelopment(options = {})` (`:736-850`):
  - Call `this.#assertPlainOptions(options, settings.OptionKeys.SuggestDevelopment, settings.SuggestContextLabel)` first.
  - Validate `campaignId`, `excludeThreadIds`, `signal`; load `campaign`.
  - If `campaign.sceneState?.flashback !== null && campaign.sceneState?.flashback !== undefined`, throw `new ConflictError(settings.Messages.FlashbackSuggestEventDisabled)`.
  - Solo branch (`:768-792`): `const recentTurns = this.#loadRecentNonFlashbackTurns(campaignId, settings.SuggestRecentLimit);` (already ascending).
  - Ensemble branch (`:796, :810-837`):
    - Replace `this.#scribeService.listAllCharacters(campaignId)` at `:796` with `this.#listAllCharacters(campaignId)` (gives `#listAllCharacters` 2 call sites, satisfying `code-law-audit` `[single-caller-private]`).
    - Compute `const latestPresentScene = state.scenes.findLast((scene) => scene.flashback !== true) ?? null;` once; replace `else if (state.scenes.length > settings.Zero)` at **both** `:810` and `:828` with `else if (latestPresentScene !== null)` (prevents `TypeError` dereferencing `null` when every recorded scene has `flashback: true`), and read `latestPresentScene.present` / `latestPresentScene.summary`.
    - Resolve `latestTurn` via `const latestTurnSlice = this.#loadRecentNonFlashbackTurns(campaignId, settings.One); const latestTurn = latestTurnSlice.at(-settings.One) ?? null;`.
    - Filter `loaded.messages` with `(message) => message.flashbackId === null || message.flashbackId === undefined` before `.slice(-settings.SuggestRecentLimit)`.
- Update `suggestPlayerReplies(options = {})` (`:954-1201`):
  - **Rename top-level local `let options` at `:1165` (and usages at `:1192, :1196, :1200`) to `let replyOptions`, returning `Object.freeze({ options: replyOptions })`** (prevents `SyntaxError: Identifier 'options' has already been declared` when parameter is `(options = {})`).
  - Call `this.#assertPlainOptions(options, settings.OptionKeys.SuggestPlayerReplies, settings.RepliesContextLabel)` first.
  - Destructure `{ campaignId, flashbackDraft = null, signal = null } = options`.
  - Validate `campaignId`, `signal`; load `campaign`.
  - Resolve non-archived player character:
    `const rawPlayer = typeof campaign.playerCharacterId === types.String && campaign.playerCharacterId.length > settings.Zero ? this.#store.getCharacter(campaignId, campaign.playerCharacterId) : null;`
    `const playerCharacter = rawPlayer !== null && rawPlayer.archived !== true ? rawPlayer : null;`
  - Check `const activeFlashback = campaign.sceneState?.flashback ?? null;`.
  - **Before** `#resolveExecutionConfig`:
    - If `flashbackDraft !== null && flashbackDraft !== undefined`:
      - `const allCharacters = this.#listAllCharacters(campaignId);`
      - `resolvedDraft = FlashbackDraft.resolve({ rawDraft: flashbackDraft, campaign, characters: allCharacters });`
      - If `campaign.campaignType !== CampaignType.Solo && playerCharacter !== null && !resolvedDraft.castIds.includes(playerCharacter.id)`, throw `new ConflictError(settings.Messages.FlashbackPlayerAbsentRepliesDisabled)`.
    - Else if `activeFlashback !== null && campaign.campaignType !== CampaignType.Solo && playerCharacter !== null`:
      - Build participant check from `campaign.sceneState?.presentIds` and `campaign.sceneState?.remoteIds`; if neither contains `playerCharacter.id`, throw `new ConflictError(settings.Messages.FlashbackPlayerAbsentRepliesDisabled)`.
  - Call `this.#resolveExecutionConfig(campaignId, settings.RepliesMaxTokensCap)`.
  - Three mutually exclusive branches:
    1. **Active flashback (`activeFlashback !== null`):**
       - `effectiveSceneState = campaign.sceneState`.
       - `effectiveCampaign = campaign`.
       - `recentTurns = this.#store.listFlashbackTurns(campaignId, activeFlashback.id).slice(-settings.RepliesRecentLimit)`.
       - `activeNpcs = this.#store.listAllEncounterNpcs(campaignId).filter((npc) => npc !== null && typeof npc === types.Object && npc.active === true)`.
       - `charactersById` populated from `campaign.sceneState.presentIds` and `campaign.sceneState.remoteIds`.
       - `const rawLocation = typeof effectiveSceneState.location === types.String ? effectiveSceneState.location.trim() : settings.EmptyText;`
       - `flashbackFrameBlock = FlashbackFrame.formatBlock({ mode: activeFlashback.mode, povName: activeFlashback.povName, eraLabel: activeFlashback.eraLabel, location: rawLocation.length > settings.Zero ? rawLocation : labels.FlashbackLocationFallback });`
    2. **Pre-start draft (`activeFlashback === null && resolvedDraft !== null`):**
       - `const effectiveLocation = resolvedDraft.location.length > settings.Zero ? resolvedDraft.location : labels.FlashbackLocationFallback;`
       - `effectiveSceneState = { ...campaign.sceneState, location: effectiveLocation, sceneType: SceneType.Private, busyLevel: null, setting: null, facts: [], presentIds: resolvedDraft.castIds, remoteIds: [], style: SceneStyle.None, pinnedStyle: null, flashback: { mode: resolvedDraft.mode, povName: resolvedDraft.povName, eraLabel: resolvedDraft.eraLabel } };`
       - `effectiveCampaign = { ...campaign, sceneState: effectiveSceneState };`
       - `recentTurns = []`, `latestSituation = settings.EmptyText`, `activeNpcs = []`.
       - `charactersById` populated solely from `resolvedDraft.castIds`.
       - `flashbackFrameBlock = FlashbackFrame.formatBlock({ mode: resolvedDraft.mode, povName: resolvedDraft.povName, eraLabel: resolvedDraft.eraLabel, location: effectiveLocation });`
    3. **Present-day (`activeFlashback === null && resolvedDraft === null`):**
       - `effectiveSceneState = campaign.sceneState`.
       - `effectiveCampaign = campaign`.
       - `recentTurns = this.#loadRecentNonFlashbackTurns(campaignId, settings.RepliesRecentLimit)`.
       - Existing `charactersById` & `activeNpcs` logic; `flashbackFrameBlock = settings.EmptyText`.
  - Note: in Branches 1 and 3, keep existing `latestSituation`, `witnessIds`, and `PlayerMessageReader.isAwayStoredBeat` filtering intact.
  - In `fixedSections` (`:1126-1136`), pass `effectiveCampaign` to `#formatCampaignBlock`, insert `flashbackFrameBlock` (if non-empty) right after `#formatCampaignBlock`, and pass `effectiveSceneState` to `#formatSceneBlock`.

### 1.3 Edit `universe/worlds/src/http/Router.mjs`

- Imports to add:
  - `FlashbackDraft` from `../engine/FlashbackDraft.mjs`
  - `ConflictError` from `../store/ConflictError.mjs`
- Constants to update:
  - `Router.#Turn.PreviewKeys`: `Object.freeze(['text', 'flashbackDraft'])` (`:466`).
  - Replace `Router.#Muse.NoKeys` (`:507`, sole caller `:4363`) with `Router.#Muse.RepliesKeys: Object.freeze(['flashbackDraft'])`.
  - Add to `Router.#Muse`:
    - `FlashbackSuggestEventDisabled: 'Story event suggestions are disabled during a flashback.'`
    - `FlashbackPlayerAbsentRepliesDisabled: 'The player character is not in this flashback and cannot suggest replies.'`
- `POST /api/campaigns/:id/memory/muse` (`:4317-4350`):
  - After `this.#requireCampaign(campaignId)` and body allowlist/type validation, if `campaign.sceneState?.flashback !== null && campaign.sceneState?.flashback !== undefined`, throw `new ConflictError(Router.#Muse.FlashbackSuggestEventDisabled)` **before** `#assertModelsAvailable` and before `#withCampaignLock`.
- `POST /api/campaigns/:id/turns/preview` (`:3400-3420`):
  - Forward `flashbackDraft: body.flashbackDraft === undefined ? null : body.flashbackDraft` to `this.#readCampaignPlayerMessage(campaign, body.text, TurnMode.Normal, { flashbackDraft })`.
- `#readCampaignPlayerMessage(campaign, text, mode, { flashbackDraft = null } = {})` (`:6213-6246`):
  - Keep non-archived `player` lookup (`:6215-6217`).
  - If `flashbackDraft !== null`:
    - Resolve via `FlashbackDraft.resolve({ rawDraft: flashbackDraft, campaign, characters })` (throws `409` if already in flashback, `400` if invalid).
    - Pass `presentIds: resolvedDraft.castIds`, `remoteIds: []`, `activeEncounterNpcs: []` to `PlayerMessageReader.read`.
  - Else: keep existing active `presentIds`, `remoteIds`, `activeEncounterNpcs` lookup.
  - Determine `inEffectiveFlashback = (campaign.sceneState?.flashback !== null && campaign.sceneState?.flashback !== undefined) || resolvedDraft !== null`.
  - If `!inEffectiveFlashback`, return `parsed`.
  - Compute `effectiveParticipantIds = resolvedDraft !== null ? resolvedDraft.castIds : [...campaign.sceneState.presentIds, ...campaign.sceneState.remoteIds]`.
  - If `player !== null && !effectiveParticipantIds.includes(player.id) && parsed.beats.some((beat) => !beat.explicit && beat.kind === PlayerBeatKind.Player)`:
    throw `new RangeError(TurnEngine.Settings.FlashbackPlayerAbsentBareInputError)`.
  - Return `parsed` with existing `PlayerBeatKind.Absent -> PlayerBeatKind.Character` promotion (`:6235-6245`).
- `POST /api/campaigns/:id/muse/replies` (`:4352-4379`):
  - Validate body keys against `Router.#Muse.RepliesKeys`.
  - Extract `const flashbackDraft = body.flashbackDraft === undefined ? null : body.flashbackDraft;`.
  - **Before** `#assertModelsAvailable`:
    - Resolve non-archived player via `this.#scribeService.listAllCharacters(campaignId)` (only when needed for draft validation or active Ensemble NPC-only check).
    - If `flashbackDraft !== null`:
      - Call `const resolvedDraft = FlashbackDraft.resolve({ rawDraft: flashbackDraft, campaign, characters });` (`409` if already in flashback, `400` if invalid).
      - If `campaign.campaignType !== CampaignType.Solo && player !== null && !resolvedDraft.castIds.includes(player.id)`, throw `new ConflictError(Router.#Muse.FlashbackPlayerAbsentRepliesDisabled)`.
    - Else if `campaign.sceneState?.flashback !== null && campaign.sceneState?.flashback !== undefined && campaign.campaignType !== CampaignType.Solo && player !== null`:
      - If neither `campaign.sceneState.presentIds` nor `campaign.sceneState.remoteIds` includes `player.id`, throw `new ConflictError(Router.#Muse.FlashbackPlayerAbsentRepliesDisabled)`.
  - Forward `{ campaignId, flashbackDraft, signal }` to `this.#museService.suggestPlayerReplies`.

### 1.4 Tests for Task 1

1. `universe/worlds/tests/muse.test.mjs`:
   - Real-shape *Finally Unsealed* `#370`/`#371` fixture (Hearth & Crust present-day cast + active/draft flashback with Yeralina Stillspire walk-on, `eraLabel`, `location`).
   - `suggestDevelopment`:
     - Throws `ConflictError` during active flashback (Solo & Ensemble).
     - Excludes Private flashback turns from present-day Solo & Ensemble prompts, including **>50 flashback turns** pagination starvation regression (must still recover older present-day turns with `limit: 50` cursor stepping).
     - Ensemble ignores `state.scenes` entries with `flashback: true` via `findLast` when no present-day `directorPlan` exists.
     - Rejects unknown option keys with `TypeError`.
   - `suggestPlayerReplies`:
     - Active flashback uses `listFlashbackTurns`, prepends `<flashback_frame>`, emits `Era:`, excludes present-day turns.
     - Pre-start `flashbackDraft` uses synthetic empty scene (`style: SceneStyle.None`, no `Tone:` leak, zero present-day turns/NPCs), explicit blank `location` fallback to `'Flashback scene'`, rejects XML injection / lone surrogate / over-120 codepoint length / unknown keys / active-flashback conflict.
     - Rejects NPC-only active and draft Ensemble flashbacks with `ConflictError`; archived `playerCharacter` does NOT throw a false `ConflictError`.
     - Present-day path excludes Private flashback turns (Solo & Ensemble).
     - Rejects unknown option keys with `TypeError`.
2. `universe/worlds/tests/flashback-http.test.mjs`:
   - Replace stub `museService` (`:227-230`) with real `new MuseService({ store, client, scribeService, modelCatalog: catalog })`.
   - Add an `else if (request.stage === SpendStage.Muse)` branch in `createHttpHarness()`'s `client.complete` (`:153-187`) returning valid `<option label="...">...</option>` XML (and `<suggestion>...</suggestion>` when `MuseSuggest` is called) so `POST /muse/replies` returns `200` instead of failing XML parsing with `500`.
   - `POST /memory/muse` returns `409` during active flashback (Solo & Ensemble), even before model availability check.
   - `POST /turns/preview` with `flashbackDraft`: empty `castIds` defaults to `[povCharacterId]`, non-archived `@CastName:` previews as `character`, present-day encounter NPC previews as `walkOn`, unknown key / XML `<` / lone surrogate / over-120 length returns `400`, draft during active flashback returns `409`, unmarked bare text in NPC-only active or draft returns `400`.
   - `POST /muse/replies` with active flashback & `flashbackDraft`: `400` on unknown keys / invalid draft, `409` on active+draft, `409` on active or draft NPC-only Ensemble flashback, `200` on valid draft with blank `location`, `200` on Solo flashback.

### 1.5 Task 1 Verification (Serial & Bounded)

```bash
node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs
NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/muse.test.mjs
NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/flashback-http.test.mjs
NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/flashback-engine.test.mjs
NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/scribe.test.mjs
NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/book-pass.test.mjs
NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/stage5-hooks-lorebook-engine.test.mjs
NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/http.test.mjs
NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/ui.test.mjs
```
(Run from `/var/www/demo_stuff/universe/worlds` one command at a time.)

---

## Task 2 — Frontend (`WorldsApi`, `WorldsApp`, `ComposerBar`, UI Tests & Browser Check)

**Model seat:** `Gemini Neon (Medium)`

### 2.1 Edit `universe/worlds/public/api.mjs`

- Add frozen option-key allowlists (`['flashbackDraft', 'signal']`) and strict plain-options `TypeError` helper (if not already present in `WorldsApi`).
- `previewTurn(campaignId, text, options = {})` (`:1237-1242`):
  - Validate `options` (reject non-plain object / unknown keys with explicit `TypeError`).
  - Destructure `{ flashbackDraft = null, signal = null } = options`.
  - Send `body: flashbackDraft === null ? { text } : { text, flashbackDraft }`.
- `museSuggestReplies(campaignId, options = {})` (`:1461-1470`):
  - Validate `options` (reject non-plain object / unknown keys with explicit `TypeError`).
  - Destructure `{ flashbackDraft = null, signal = null } = options`.
  - Send `body: flashbackDraft === null ? {} : { flashbackDraft }`.

### 2.2 Edit `universe/worlds/public/app.mjs`

- `onPreview` (`:1180-1185`):
  - Signature: `async (text, { signal, flashbackDraft = null })`.
  - Capture `campaignId = this.#activeCampaignId` and `loadSeq = this.#campaignLoadSeq`.
  - Forward `{ flashbackDraft, signal }` to `this.#api.previewTurn`.
  - Return `null` if `this.#activeCampaignId !== campaignId || this.#campaignLoadSeq !== loadSeq`.
- `onSuggestReplies` (`:1186-1198`):
  - Signature: `async ({ signal, flashbackDraft = null })`.
  - Forward `{ flashbackDraft, signal }` to `this.#api.museSuggestReplies`.
- `onStartFlashback` (`:1212-1231`):
  - Capture `const loadSeq = this.#campaignLoadSeq;` before awaiting.
  - If `campaignId === null`, return `false`.
  - After `await this.#api.startFlashback(campaignId, payload)`, if `this.#activeCampaignId !== campaignId || this.#campaignLoadSeq !== loadSeq`, return `false`.
  - Move `this.#renderSceneRibbon()` and `this.#syncComposerSuggestions()` outside `if (Array.isArray(result?.encounterNpcs))` so they always run whenever `result?.campaign` is applied.
  - Return `true`.

### 2.3 Edit `universe/worlds/public/components/ComposerBar.mjs`

- Add constants:
  - `ComposerBar.#Class.BtnPrimaryLoading = 'btn btn-primary is-loading'` (uses existing `.btn-primary` and `.is-loading` tokens in `public/styles.css:488, 619`).
  - `ComposerBar.#Label.FlashbackStartAndSend = 'Start & Send'`.
  - `ComposerBar.#Label.FlashbackDraftNpcOnlySuffix = ' is not selected in Cast in flashback — use @: narration, @Name: lines, or Go on..., or check them above / click Cancel.'`.
  - `ComposerBar.#Error.EmptyFlashbackMessage = 'Write a message before sending, or click Go on....'`.
- Add private fields:
  - `#flashbackCampaignEpoch = 0`
  - `#flashbackDraftRevision = 0`
- Update `ComposerBar` constructor JSDoc (`:356`) for `onPreview` (`flashbackDraft`), `onSuggestReplies` (`flashbackDraft`), and `onStartFlashback` (`Promise<boolean | void> | boolean | void`).
- Add private helpers:
  - `#isFlashbackModeActive()`: `return this.#flashbackContext.inFlashback || this.#flashbackOpen;`
  - `#buildFlashbackDraftPayload()`: returns `{ mode, povCharacterId, eraLabel, location, castIds }` matching `POST /flashback/start` (Solo resolution matching `:2100-2110`).
  - `#startFlashbackFromDraft()`:
    - Guard first: `if (this.#flashbackSubmitting || this.#onStartFlashback === null) { return false; }` (matching `:2089`).
    - Validates `trimmedLocation.length > 0`; if empty, sets `#flashbackLocationInvalid = true`, `#flashbackError = FlashbackLocationRequired`, calls `#renderFlashbackPanel({ focusElementId: FlashbackLocation })`, returns `false`.
    - Captures `expectedEpoch = this.#flashbackCampaignEpoch` and `expectedCampaignId = this.#flashbackContext.campaignId`.
    - Sets `#flashbackSubmitting = true`, clears `#flashbackError` / `#flashbackLocationInvalid`, cancels pending preview & reply suggestions, calls `#renderFlashbackPanel()` and `#updateControls()`.
    - Calls `const startResult = await this.#onStartFlashback(payload);`.
    - If `startResult === false || !this.#campaignActive || this.#flashbackCampaignEpoch !== expectedEpoch || this.#flashbackContext.campaignId !== expectedCampaignId`, returns `false`.
    - On success: sets `#flashbackOpen = false`, calls `#resetFlashbackDraft()`, returns `true`.
    - On error: sets `#flashbackError = ErrorText.of(startError)`, returns `false` (leaving `#flashbackOpen = true`, textarea, and OOC nudge intact).
    - `finally`: sets `#flashbackSubmitting = false`, calls `#renderFlashbackPanel()` and `#updateControls()`.
- Synchronize `#isNpcOnlyFlashback()` (`:1691-1697`) and `#renderFlashbackCue()` (`:1780-1797`):
  - `#isNpcOnlyFlashback()` covers both active flashback and open Ensemble draft; inline the Ensemble draft effective-cast check directly (`const playerId = this.#flashbackContext.playerCharacter.id; return this.#flashbackDraft.castIds.size > 0 ? !this.#flashbackDraft.castIds.has(playerId) : this.#flashbackDraft.povCharacterId !== playerId;`) so no single-caller private helper is introduced (`code-law-audit` `[single-caller-private]`).
  - `#renderFlashbackCue()` uses `FlashbackNpcOnlySuffix` when `this.#flashbackContext.inFlashback`, and `FlashbackDraftNpcOnlySuffix` when `this.#flashbackOpen && !this.#flashbackContext.inFlashback`.
  - Call `this.#renderFlashbackCue()` inside `#updateControls()`.
- Update `#updateControls()` (`:2146-2205`):
  - `const inputDisabled = !this.#campaignActive || this.#streaming || this.#flashbackBusy || this.#flashbackSubmitting;`
  - `const flashbackModeActive = this.#isFlashbackModeActive();`
  - `this.#encounterButton.disabled = inputDisabled || flashbackModeActive;`
  - `this.#suggestEventButton.disabled = inputDisabled || flashbackModeActive || this.#onSuggestEvent === null || this.#eventSuggestionLoading || this.#replyOptionsLoading;`
  - When not streaming:
    - `this.#flashbackSubmitting`: `sendButton.disabled = true`, `className = ComposerBar.#Class.BtnPrimaryLoading`, `textContent = ComposerBar.#Label.FlashbackStarting`.
    - `this.#flashbackOpen`: `sendButton.disabled = inputDisabled || this.#isBarePlayerInputBlocked()`, `className = ComposerBar.#Class.BtnPrimary`, `textContent = ComposerBar.#Label.FlashbackStartAndSend`.
    - Otherwise: existing `'Send'` state.
- Listener guards for `this.#flashbackSubmitting === true` (prevents programmatic `dispatchEvent` bypasses):
  - `Enter` keydown (`:728-735`)
  - `#previewButton` click (`:453`)
  - `#requestReplySuggestions` (`:1318`)
  - `#syncSuggestions` (`:1216, 1231, 1241`)
  - Reply/event tray buttons (`refreshBtn` `:1437`, `dismissBtn` `:1446`, `useBtn` `:1481`, `anotherBtn` `:1624`, `dismissBtn` `:1633`, `useBtn` `:1670`)
- Panel open/close/edit lifecycle:
  - Toggle open (`:643-646`): clear event suggestion, preview, and reply suggestions.
  - Toggle off (`:639-643`) & `Cancel` (`:2063-2071`): clear preview and reply suggestions.
  - Panel form `submit` (`:2087-2128`): delegates to `await this.#startFlashbackFromDraft()`.
  - Any edit to `mode` (`:1878`), `povCharacterId` (`:1923`), `eraLabel` (`:1952`), `location` (`:1983`), or `castIds` (`:2017`) increments `#flashbackDraftRevision` (and `#resetFlashbackDraft()` also increments `#flashbackDraftRevision`).
  - Changing `povCharacterId` or `castIds` calls `this.clearPreview()` and `this.#updateControls()`; if `#isNpcOnlyFlashback()` is now `true`, unchecks `this.#includeMeInput` and calls `this.clearReplySuggestions()`.
- `setStreaming(true)` (`:953-959`): capture `const wasFlashbackOpen = this.#flashbackOpen;` before setting `this.#flashbackOpen = false;`, and call `if (wasFlashbackOpen) { this.clearPreview(); }` so external `Regenerate` never leaves a flashback-draft `#cachedPreview` behind.
- `setCampaignActive(false)` (`:797-808`): increment `#flashbackCampaignEpoch`.
- `setFlashbackContext()` (`:816-932`):
  - Track `const wasInFlashback = this.#flashbackContext.inFlashback;`.
  - If `campaignChanged`: increment `#flashbackCampaignEpoch`.
  - If `campaignChanged || inFlashback !== wasInFlashback`: call `this.clearPreview()` and `this.clearReplySuggestions()`.
  - If `campaignChanged || inFlashback`: call `this.clearEventSuggestion()`.
  - When `this.#flashbackOpen && !campaignChanged && !inFlashback`: prune non-active IDs from `#flashbackDraft.castIds` and clamp `#flashbackDraft.povCharacterId` to `povChoices` (falling back to `defaultPovId`); **whenever either changes, increment `this.#flashbackDraftRevision` and call `this.clearPreview()`**.
- Async `#submitTurn(requestedMode)` (`:2211-2241`):
  - Return if `this.#flashbackBusy || this.#flashbackSubmitting`.
  - Reject `Encounter` if `this.#isFlashbackModeActive()`.
  - Reject if `#isBarePlayerInputBlocked()`.
  - Validate non-empty text (using `EmptyFlashbackMessage` when `#isFlashbackModeActive()` is `true`).
  - Capture `rawText` and `oocNudge`; call `this.setAlert(null)` **before** awaiting `#startFlashbackFromDraft()`.
  - If `this.#flashbackOpen`, `const started = await this.#startFlashbackFromDraft(); if (!started) { return; }`.
  - Preserve `this.#cancelPendingPreview(); if (this.getPreviewForText(rawText) === null) { this.#hidePreview(); }` (do NOT wipe `#cachedPreview`, because `WorldsApp.#executeSseTurn` at `public/app.mjs:4806` reads `getPreviewForText(text)` synchronously inside `#onSend` for optimistic beats!), clear reply/event trays, and invoke `void this.#onSend({ text: rawText, mode: requestedMode, oocNudge })`.
- Async `Go on...` click handler (`:567-584`):
  - Guard against `!this.#campaignActive || this.#streaming || this.#flashbackBusy || this.#flashbackSubmitting`.
  - Capture `includePlayer = !this.#isNpcOnlyFlashback() && this.#includeMeInput.checked === true` and `oocNudge`; call `this.setAlert(null)` **before** awaiting `#startFlashbackFromDraft()`.
  - If `this.#flashbackOpen`, `const started = await this.#startFlashbackFromDraft(); if (!started) { return; }`.
  - Clear preview/reply/event trays and invoke `void this.#onSend({ text: '', mode: 'normal', continueScene: true, includePlayer, oocNudge })`.
- Preview button (`:453-560`) & `#requestReplySuggestions` (`:1317-1398`):
  - Capture `snapshotFlashbackOpen`, `snapshotEpoch`, `snapshotDraftRevision`.
  - Pass `flashbackDraft: snapshotFlashbackOpen ? this.#buildFlashbackDraftPayload() : null`.
  - Discard stale response if `snapshotEpoch`, `snapshotFlashbackOpen`, or `(snapshotFlashbackOpen && snapshotDraftRevision !== this.#flashbackDraftRevision)` changed while in flight. In `#previewButton`'s `try` and `catch` stale guards (`:483, :538`), call `if (seq === this.#previewSeq) { this.clearPreview(); }` before `return;` so `#previewEl` never freezes in `is-loading` (`"Previewing beats..."`).
- `#requestEventSuggestion` (`:1505-1545`):
  - Return early if `this.#isFlashbackModeActive() || this.#flashbackSubmitting`.

### 2.4 Tests for Task 2 (`universe/worlds/tests/flashback-ui.test.mjs`)

- Real-shape *Finally Unsealed* `#370`/`#371` multi-beat `@:` + `@Yeralina Stillspire:` + `oocNudge` sent via `Flashback` -> `Start & Send` and via `Enter`.
- Empty `Location *` blocks `Start & Send` and `Go on...`, focuses `Location`, keeps text/OOC intact, does not call `onSend`, does not stack stale top-level alert.
- `startFlashback` failure leaves panel open, text intact, OOC intact, does not call `onSend`.
- `A -> B -> A` campaign switch mid-`startFlashback` aborts chained `onSend` (both `ComposerBar` epoch and `WorldsApp` `loadSeq` coverage).
- `Go on...` auto-starts flashback with `oocNudge`, disables `Include me` on NPC-only draft, keeps `Include me` enabled on Solo flashback.
- `Preview` and `Suggest my reply` forward `flashbackDraft` when open, clear on panel toggle / `Start flashback` / `End flashback` / POV-cast edit, discard mid-flight stale responses when draft revision changes.
- `Suggest event` and `Encounter` disabled and cleared while `#flashbackOpen || inFlashback`.
- `#renderFlashbackCue()` appears on cutaway open, updates live on cast uncheck/recheck, clears on Cancel/toggle/`setStreaming(true)`, uses draft-specific suffix vs active suffix.
- Archived cast pruned and POV clamped when `setFlashbackContext` updates while panel is open.
- `#flashbackSubmitting === true` blocks programmatic `dispatchEvent('click')` bypasses on secondary controls and tray buttons.
- `WorldsApi.previewTurn` / `museSuggestReplies` reject unknown option keys with `TypeError` and omit `flashbackDraft` when `null`.

### 2.5 Task 2 Verification (Serial, Bounded & Real Browser Check)

```bash
node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs
NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/flashback-ui.test.mjs
NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/ui.test.mjs
```
Plus real browser verification against a scratch DB copy (per `universe/worlds/AGENTS.md:15` UI task rule) exercising `Flashback` -> `Start & Send`, `Go on...`, `Preview`, `Suggest my reply`, and blocked `Suggest event` before declaring Task 2 commit-ready.

---

## Recovery of Current Running Scene (`#370`/`#371` in *Finally Unsealed*)

- All Scene 33 bookkeeping (`book_pass`, `world_state_audit`, `brain_round`, `brain_summary`) triggered alongside `#371` audited Scene 33 (`#354`–`#369`) only — zero flashback content entered those records.
- Clicking **Delete** on turn `#371` in the Worlds UI (`DELETE /api/campaigns/:id/turns/last`) atomically:
  1. Removes turn pair `#370`/`#371`.
  2. Restores Scene 33 (`The Hearth & Crust`, all 5 cast present) from `scene_state_before_json`.
  3. Removes walk-on `yeralina-stillspire` via `encounter_npcs_before_json`.
  4. Restores `world_state_before_json` and clamps Scribe/world-state cursors.
- Zero manual SQL required. After Task 1 and Task 2 land, re-run the scene by clicking **Flashback**, filling `Era / Time` and `Location *`, pasting the flashback message + OOC nudge (asking Yeralina to react/speak instead of holding silent), and clicking **Start & Send** (or pressing **Enter**).
