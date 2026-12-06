# RP Tuning Wave 1: Per-Slot Sampling, Narrator History Hygiene, and Director Ambience

Date: 2026-12-06
Scope: `universe/worlds`
Ledger: `docs/RP-TUNING-LEDGER.md` (Items 1, 2, 3)
Status: approved by the operator 2026-12-06

## Why

Side-by-side Turn 1 playtesting of *The Unchained Princess* (`local/model-replies.log:4891-5369`) against Zeta exposed three immediate engine defects:

1. **Missing sampling controls (`temperature`, `min_p`):** No engine stage passes `temperature`, and `OpenRouterClient` does not support `min_p`. Smaller RP tunes like `thedrummer/cydonia-24b-v4.1` run at provider default `temperature: 1.0` with no `min_p`, causing gibberish (`"Bolt replins"`, `"let himstick"`), hallucinated details, and broken XML tags (`</thought>`, missing `</narration>`).
2. **Ensemble Narrator history bleed:** `HistoryWindow.buildMessages` places `SpeakerType.Character` beats (`Mirra: *...*`) inside `role: 'assistant'` for Ensemble Narrator requests. Seeing `assistant` open with `Mirra:`, the Narrator impersonated Mirra before Mirra's `CharacterBrain` ran, causing Mirra to speak twice.
3. **Director dialogue leak and empty scenes:** Solo Director wrote verbatim quoted dialogue (`"Another gawker, then,"`) into `<narrator>`, causing the Narrator to treat it as already spoken (`"she continues..."`). Meanwhile, Director rules forbidding unprompted arrivals without an encounter roll prevented putting place-native inhabitants (a slaver in a slaver's hall) into the scene, and Ensemble Director had no clear instruction to include ambience beats when they fit.

## Operator Decisions (2026-12-06)

1. **Per-slot `temperature` and `min_p` editable in Settings**, prefilled with defaults per slot (`director`, `composer`, `main`, `recurring`, `scribe`, `brainRound`). Blank/`null` omits the field from OpenRouter requests so providers that reject `min_p` stay unaffected.
2. **Split Ensemble Narrator history by speaker type:** only `SpeakerType.Narrator` beats appear in `role: 'assistant'` (wrapped in `<narration>...</narration>`); `SpeakerType.Character` beats appear in `role: 'user'` as observed scene dialogue alongside player turns. In Solo mode, wrap assistant opening beats inside `<narration>...</narration>` so Solo Narrator sees clean `<narration>` assistant turns.
3. **Director-driven Ensemble ambience + no quoted dialogue in `<narrator>` + place-native inhabitants:** Ensemble Director decides per turn whether `<narrator>` fits (emitting it for ambience, setting texture, or walk-ons; omitting it on tight rapid dialogue). Both Solo and Ensemble Directors are forbidden from writing quoted dialogue or finished prose inside `<narrator>`, and allowed to place people who naturally belong to the current location without an encounter roll.

## Design

### Part 1 — Per-Slot Sampling Controls (`temperature`, `min_p`)

#### 1.1 `src/openrouter/OpenRouterClient.mjs`
- Accept optional `minP?: number | null` alongside `temperature?: number | null` in `complete()`, `stream()`, and `#prepareRequest()`.
- Validation in `#prepareRequest()`:
  - Keep existing `temperature` check (`typeof temperature === 'number' && Number.isFinite(temperature) && temperature >= 0`).
  - Add `minP` check: when `minP !== undefined && minP !== null`, require `typeof minP === 'number' && Number.isFinite(minP) && minP >= 0 && minP <= 1`, else throw `RangeError('minP must be a finite number between 0 and 1.')`.
- Payload serialization: when `minP !== undefined && minP !== null`, set `payload.min_p = minP`. When `null` or `undefined`, omit `min_p` from `payload`.

#### 1.2 `src/store/SqliteStore.mjs`
- Store sampling settings under `settings` table row `key = 'sampling'` (JSON object). No SQLite schema migration is required; existing databases fall back seamlessly to defaults in `getSettings()`.
- Default `sampling` object returned by `getSettings()` (frozen template cloned per call):
  - `director`: `{ temperature: 0.3, minP: null }`
  - `composer`: `{ temperature: 0.7, minP: 0.06 }`
  - `main`: `{ temperature: 0.7, minP: 0.06 }`
  - `recurring`: `{ temperature: 0.7, minP: 0.06 }`
  - `scribe`: `{ temperature: 0.2, minP: null }`
  - `brainRound`: `{ temperature: 0.3, minP: null }`
- Parsing in `getSettings()`: when row `key === 'sampling'` is present and a plain object, merge each known slot's valid `temperature` (`null` or finite number in `[0, 2]`) and `minP` (`null` or finite number in `[0, 1]`) over defaults.
- Validation in `updateSettings(patch)`:
  - Allow `'sampling'` in `updateSettings` patch keys.
  - Require `patch.sampling` to be a plain object with keys subset of the 6 slots (`director`, `composer`, `main`, `recurring`, `scribe`, `brainRound`).
  - Each provided slot value must be a plain object with keys subset of `['temperature', 'minP']`.
  - `temperature`: `null` or finite number `0 <= value <= 2` (`TypeError` / `RangeError` otherwise).
  - `minP`: `null` or finite number `0 <= value <= 1` (`TypeError` / `RangeError` otherwise).
  - Persist merged `nextSampling` under `['sampling', JSON.stringify(nextSampling)]`.

#### 1.3 `src/http/Router.mjs`
- Add `'sampling'` to the allowed keys array in `PUT /api/settings` (`Router.mjs:611-629`).
- `GET /api/settings` already returns `this.#store.getSettings()`, so it automatically includes `sampling`.

#### 1.4 Engine & Service Plumbing
Pass `{ temperature, minP }` from `settings.sampling[slot]` through every model call:
- `src/engine/ReplyStream.mjs`: accept optional `temperature = null`, `minP = null` in `ReplyStream.run(...)` and forward to `client.stream(...)`.
- `src/engine/Director.mjs`: accept optional `temperature = null`, `minP = null` in `Director.planTurn(...)` and forward to `client.complete(...)`.
- `src/engine/Narrator.mjs`: accept optional `temperature = null`, `minP = null` in `Narrator.narrate(...)` and forward to `ReplyStream.run(...)`.
- `src/engine/CharacterBrain.mjs`: accept optional `temperature = null`, `minP = null` in `CharacterBrain.reply(...)` and forward to `ReplyStream.run(...)`.
- `src/engine/TurnEngine.mjs`:
  - Pass `settings.sampling.director` to `Director.planTurn`.
  - Pass `settings.sampling.composer` to `Narrator.narrate`.
  - Pass `character.tier === CharacterTier.Recurring ? settings.sampling.recurring : settings.sampling.main` to `CharacterBrain.reply`.
- `src/scribe/ScribeService.mjs`, `src/scribe/PedantService.mjs`, `src/scribe/MuseService.mjs`: read `this.#store.getSettings().sampling.scribe` and pass `temperature`, `minP` to `this.#client.complete(...)`.
- `src/brain/BrainRoundService.mjs`: include `sampling` in `plan()` (from `this.#store.getSettings().sampling`), pass `brainRound` sampling to the round `complete()` call and `scribe` sampling to `#summarise()` `complete()`.
- `src/generator/CampaignGeneratorService.mjs`: read `storeSettings.sampling.director` in `#callModel()` and pass `temperature`, `minP` to `this.#client.complete(...)`.

#### 1.5 Settings UI (`public/components/InspectorDrawer.mjs`)
- Hydrate `draft.sampling` for all 6 slots from `settings.sampling` (formatting `null` as `''`, numbers as `String(value)`), falling back safely to defaults when `settings.sampling` or a slot is absent (keeps Cancel/dirty reset and partial stubs safe). `#applyBlankModelDefaults()` and **Apply suggested defaults** touch only `draft.models`, leaving `draft.sampling` unchanged.
- Inside each model slot group in the Settings tab (`InspectorDrawer.mjs:2585-2607`), render a `.form-grid-two` row with two inputs using existing `.field-control` styling (phone-first, no inline styles, stable unique `id`s for `FocusKeeper`):
  - `Temperature` (`id="settings-temp-${slot.key}"`, `type="number"`, `min="0"`, `max="2"`, `step="0.05"`, `placeholder="Blank = default"`).
  - `Min P` (`id="settings-minp-${slot.key}"`, `type="number"`, `min="0"`, `max="1"`, `step="0.01"`, `placeholder="Blank = omit"`).
- On Save, trim each string first (blank -> `null`, never `Number('') === 0`), parse finite numbers in `[0, 2]` for `temperature` and `[0, 1]` for `minP`; show clear inline error and abort save if out of range or non-numeric. Send `sampling` in `PUT /api/settings`.

---

### Part 2 — Narrator Multi-Turn History Hygiene (`HistoryWindow.mjs` + `TurnEngine.mjs`)

#### 2.1 `src/engine/HistoryWindow.mjs`
Add two optional boolean flags to `HistoryWindow.buildMessages(options = {})` (both default `false`, preserving full backward compatibility for existing callers):
- `onlyNarratorAssistant = false`:
  - Validate boolean (`TypeError` if not boolean).
  - Keep `renderedTurns` strictly 1-to-1 with source turns (`{ items: [{ role, content }], sceneNumber, sceneStateAfter }`) so `slice(-maxTurns)`, whole-turn oldest-first budget trimming, and `turnCount` always count and drop **whole source turns** (never splitting one turn in half).
  - When `true`, emit each beat of an assistant turn as a sub-item with its own role:
    - `SpeakerType.Narrator` beats -> `role: TurnRole.Assistant` (wrapped in `<narration>\n...\n</narration>` when `wrapAssistantNarration` is true).
    - Non-Narrator beats (`SpeakerType.Character`, `SpeakerType.Player`) -> `role: TurnRole.User`, rendered via `SpeakerLabel.line(beat, turn.role, false)`.
  - Inside the merging loop, flatten `turn.items` in order, applying `includeSceneHeaders` only to the first sub-item of each source turn (no duplicate scene header on a split turn). Consecutive same-role sub-items merge via the existing role-merging logic, and trailing `role: 'user'` messages already carry the extra `ParagraphSeparator` budget allowance (`HistoryWindow.mjs:351-355`) for `Narrator.buildMessages` merging.
- `wrapAllAssistantBeats = false`:
  - Validate boolean (`TypeError` if not boolean).
  - When `true` and `onlyNarratorAssistant` is `false` and `wrapAssistantNarration` is `true`, strip any redundant outer `<narration>` tag on individual beats, join all beats of the assistant turn with `ParagraphSeparator`, and wrap the whole turn once in `<narration>\n...\n</narration>` so Solo Narrator always sees single-`<narration>` assistant turns even for multi-beat imported openings.

#### 2.2 `src/engine/TurnEngine.mjs`
- In Solo Narrator (`TurnEngine.mjs:1404`), pass `wrapAllAssistantBeats: true` to `HistoryWindow.buildMessages`.
- In Ensemble Narrator (`#assembleBudgetedContext` when `historyMode === HistoryMode.Messages`, `TurnEngine.mjs:789`), pass `onlyNarratorAssistant: true` to `HistoryWindow.buildMessages`.

---

### Part 3 — Director Dialogue Leak, Ensemble Ambience, & Place-Native Inhabitants

#### 3.1 `src/engine/Director.mjs`
- **Solo Director (`Director.mjs:582, 587, 616`):**
  - Rule 2: after player-authored and rolled encounters, explicitly allow adding people who naturally belong to the current place (e.g., a slaver in a slaver's hall, a barkeep in a tavern, a merchant in a shop) when a scene starts or changes, without requiring `encounterRoll.triggered === true`; keep the ban on unprompted external arrivals or random strangers when neither applies.
  - Rule 7 & `<narrator>` format description: explicitly state that `<narrator>` MUST be a concise 1–2 sentence action/beat brief (what active NPCs want, do, or press on, plus key environmental beats) and MUST NEVER contain quoted dialogue (`"..."`) or finished narrative prose.
- **Ensemble Director (`Director.mjs:813, 861`):**
  - Rule 4: clarify that people who naturally belong to the current place (e.g., a slaver in a slaver's hall, a barkeep in a tavern, guards at a gate) may be introduced via `<walkons enter="..."/>` when a scene starts or changes without requiring `encounterRoll.triggered === true`; still forbid unprompted cast arrivals or outside interruptions when `encounterRoll.triggered` is false.
  - Keep existing Ensemble rule numbering (1..11, `playerAgencyRule` at 12, `Forced encounter disposition:` at 13) by updating the `<narrator>` format line (`Director.mjs:861`): emit a concise `<narrator>` beat brief (1–2 sentences, NO quoted dialogue or finished prose, NO named cast dialogue) whenever ambience, setting details, location transitions, or walk-on reactions enrich the turn; leave `<narrator>` empty only during rapid 1-on-1 cast exchanges where narration would slow the pace.

#### 3.2 `src/store/roleplay-rules.json`
- Update `D1` default text to keep banning unrolled external events while noting that people who naturally belong to the current place are not unrolled events:
  `"Bring in no unrolled external event (alarms, quakes, ambushes, flickering lights, surprise messages, attacks) unless the encounter roll triggered or the player brought it in; people who naturally belong to the current place (such as a shopkeeper, barkeep, or slaver) may be present."`
  (Note: existing campaigns keep their saved `campaign_rules` copy and can be edited in **Edit Campaign**; new campaigns pick up the updated default.)

## Verification Plan

All tests run on isolated in-memory/temp SQLite DBs and mocked clients (never touching `local/worlds.sqlite` or making live API calls):
1. `tests/openrouter.test.mjs`: `minP` validation (`< 0`, `> 1`, `NaN`, non-number), payload includes `min_p` when set and omits `min_p` when `null`/`undefined` on both `complete()` and `stream()`.
2. `tests/store.test.mjs` & `tests/http.test.mjs`: update default settings exact-equality check (`tests/store.test.mjs:132-144`); verify `getSettings()` returns default 6-slot `sampling` on fresh and legacy DBs; `updateSettings` & `PUT /api/settings` validate slot names, `temperature` `[0, 2]` / `null`, `minP` `[0, 1]` / `null`, and persist partial slot patches cleanly.
3. `tests/ui.test.mjs`: update `buildBrowserSettings()` (`:927-948`), verify Settings tab renders per-slot `Temperature` and `Min P` inputs prefilled with defaults, saves edited values and blank (`null`) clears via `PUT /api/settings`, rejects invalid out-of-range inputs cleanly, and preserves `FocusKeeper` focus.
4. `tests/engine.test.mjs` & `tests/solo-engine.test.mjs`:
   - Update `tests/engine.test.mjs:3272-3297` (Ensemble Narrator history now puts `Character` beats into `role: 'user'` instead of `role: 'assistant'`).
   - Update exact Solo rule 7 and `<narrator>` template assertions in `tests/solo-engine.test.mjs:4332-4335` while keeping Ensemble rule 12/13 numbering intact.
   - `HistoryWindow.buildMessages` with `onlyNarratorAssistant: true` puts `Character` beats into `role: 'user'` and only `Narrator` beats into `role: 'assistant'` wrapped in `<narration>`, preserves whole-turn budget trimming and scene headers without duplication, and prevents `Mirra:` assistant bleed on Turn 1 of an Ensemble campaign.
   - `HistoryWindow.buildMessages` with `wrapAllAssistantBeats: true` wraps multi-beat Solo opening turns once in `<narration>`.
   - `TurnEngine` forwards `settings.sampling` (`director`, `composer`, `main`, `recurring`) to `Director`, `Narrator`, and `CharacterBrain`.
   - Director prompts include the no-quoted-dialogue rule, place-native inhabitants rule, and Ensemble ambience guidance.
5. `tests/scribe.test.mjs` & `tests/generator.test.mjs`: verify `ScribeService`, `PedantService`, `MuseService`, `BrainRoundService`, and `CampaignGeneratorService` forward their slot sampling parameters without breaking any existing test.
