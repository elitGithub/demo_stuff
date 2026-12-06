# RP Tuning Wave 1: Implementation Plan

Spec: `docs/superpowers/specs/2026-12-06-rp-tuning-wave-1-design.md` (approved 2026-12-06)
Ledger: `docs/RP-TUNING-LEDGER.md`
Status: approved by the operator 2026-12-06

Three tasks, one commit per task. Each task is built by a fresh implementer subagent (with mandatory pre-completion code-law self-audit), attacked by a fresh adversarial reviewer subagent, verified by the orchestrator, and handed off for operator commit before starting the next task.

## Global Constraints

- Edit/Write tools only; never use sed/awk/heredocs/scripts to rewrite files. Git is read-only. Never touch `local/worlds.sqlite` or read `.env`.
- Code laws apply to every touched file (`src/`, `public/`, `tests/`): tag-only JSDoc (`@param`, `@returns`, `@throws` complete on every method/helper that can throw), zero prose comments, `readonly T[]` on new/touched docblocks, braces always, no single-letter variables or `_`, no magic strings or inline mode/number literals in new code or new tests, no single-caller private methods, no single-use wrappers, no unused constants/fixture keys.
- Screen laws on Settings UI changes: phone-first (`.form-grid-two` + `.field-control`), no inline `style` attributes, no raw colours, stable unique element IDs for `FocusKeeper`, Save rightmost / Cancel left preserved.
- Tests run one file at a time from `/var/www/demo_stuff/universe/worlds`:
  ```bash
  NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/<file>.test.mjs
  ```

## Feature Map (Existing Tests & Exact Collisions)

| Existing Feature / Assertion | File & Line | Expected Action |
|---|---|---|
| `OpenRouterClient` `temperature: -0.1` -> `RangeError` | `tests/openrouter.test.mjs:409` | Keep unchanged |
| `getSettings()` exact deepEqual | `tests/store.test.mjs:132-144` | Update in Task 1 to include `sampling` defaults |
| `PUT /api/settings` allowed keys & validation | `tests/http.test.mjs:700-792` | Keep passing; add `sampling` tests in Task 1 |
| `buildBrowserSettings()` & Settings UI tests | `tests/ui.test.mjs:927-948`, `:1132-1135`, `:3168-3177`, `:3910-3960`, `:4364-4371` | Update `buildBrowserSettings()` + add sampling UI tests in Task 1 |
| Ensemble Narrator history `lizeBeat` in `assistant` | `tests/engine.test.mjs:3272-3297` | Update in Task 3: `lizeBeat` moves to `role: 'user'` (and merges into final user message) |
| Ensemble Director rule 12 (`playerAgencyRule`) & rule 13 (`Forced encounter disposition`) | `tests/solo-engine.test.mjs:367-368`, `:4327`, `:4479`, `:4497` | Keep numbering 1..13 unchanged! |
| Solo Director rule 7 & `<narrator>` templates | `tests/solo-engine.test.mjs:4332-4335`, `:4420-4422`, `:4483`, `:4501` | Update exact expected strings in Task 3 to match new no-quoted-dialogue & ambience templates |
| `D1` in `RuleDefaults` | `tests/rule-defaults.test.mjs:19-40` | Keep passing (no exact-string collision on `D1`) |

---

## Task 1: Per-Slot Sampling Storage, OpenRouter `min_p`, `PUT /api/settings`, & Settings UI

### Files
- Edit: `src/openrouter/OpenRouterClient.mjs`
- Edit: `src/store/SqliteStore.mjs`
- Edit: `src/http/Router.mjs`
- Edit: `public/components/InspectorDrawer.mjs`
- Edit: `README.md` (mention per-slot `Temperature` and `Min P` under Settings)
- Edit: `tests/openrouter.test.mjs`, `tests/store.test.mjs`, `tests/http.test.mjs`, `tests/ui.test.mjs`

### Exact Changes
1. **`src/openrouter/OpenRouterClient.mjs`:**
   - Add `minP?: number | null` to `complete()`, `stream()`, and `#prepareRequest()` JSDoc + destructuring.
   - Validate in `#prepareRequest()`: if `minP !== undefined && minP !== null`, require `typeof minP === 'number' && Number.isFinite(minP) && minP >= 0 && minP <= 1`, else throw `RangeError('minP must be a finite number between 0 and 1.')`.
   - When `minP !== undefined && minP !== null`, set `payload.min_p = minP`. Update `#prepareRequest()` `@returns` `payload` typedef to include `min_p?: number`.
2. **`src/store/SqliteStore.mjs`:**
   - Add frozen `SamplingSlots` (`director`, `composer`, `main`, `recurring`, `scribe`, `brainRound`), `SamplingBounds` (`MinTemperature: 0, MaxTemperature: 2, MinPMin: 0, MinPMax: 1`), `SamplingFields` (`temperature`, `minP`), and `DefaultSampling` in `SqliteStore.Settings`:
     - `director`: `{ temperature: 0.3, minP: null }`
     - `composer`: `{ temperature: 0.7, minP: 0.06 }`
     - `main`: `{ temperature: 0.7, minP: 0.06 }`
     - `recurring`: `{ temperature: 0.7, minP: 0.06 }`
     - `scribe`: `{ temperature: 0.2, minP: null }`
     - `brainRound`: `{ temperature: 0.3, minP: null }`
   - In `getSettings()`: include fresh copy of `sampling` defaults; when row `key === 'sampling'` is a plain object, merge each known slot's valid `temperature` (`null` or finite `0..2`) and `minP` (`null` or finite `0..1`). Update `@returns` JSDoc on `getSettings` and `updateSettings`.
   - In `updateSettings(patch)`: accept `patch.sampling`, validate plain-object prototype (`TypeError`), known slot keys (`RangeError`), nested plain-object prototype (`TypeError`), known sub-keys `temperature`/`minP` (`RangeError`), value types/ranges (`null` or finite `0..2` / `0..1`, `TypeError`/`RangeError`), skip `undefined` entries without bumping `#bumpChangeSeq()` on no-op, and persist `['sampling', JSON.stringify(nextSampling)]`.
3. **`src/http/Router.mjs`:**
   - Add `'sampling'` to `#assertAllowedKeys` in `PUT /api/settings` (`Router.mjs:614-629`).
4. **`public/components/InspectorDrawer.mjs`:**
   - Add frozen sampling defaults + input ID prefixes (`settings-temp-`, `settings-minp-`) + bounds constants (`0..2`, `0..1`, steps `0.05`, `0.01`).
   - Hydrate `draft.sampling` in constructor and `setSettings(settings)` (falling back safely to defaults when `settings.sampling` or a slot is missing; `null` -> `''`, number -> `String(value)`). Keep `#applyBlankModelDefaults()` and **Apply suggested defaults** touching only `draft.models`.
   - Inside each model slot loop (`InspectorDrawer.mjs:2585-2607`), append a `.form-grid-two` container with:
     - `Temperature` input (`id="settings-temp-${slot.key}"`, `type="number"`, `min="0"`, `max="2"`, `step="0.05"`, `placeholder="Blank = default"`)
     - `Min P` input (`id="settings-minp-${slot.key}"`, `type="number"`, `min="0"`, `max="1"`, `step="0.01"`, `placeholder="Blank = omit"`)
   - In `#saveSettings()`: trim each slot's strings first (`''` -> `null`), validate with strict finite number check and bounds (`0..2` / `0..1`), set inline error and abort if invalid, otherwise include `sampling` in `PUT /api/settings` payload.

### Task 1 Break-It Tests
- `tests/openrouter.test.mjs`: `minP` rejected for `-0.01`, `1.01`, `NaN`, `'0.05'` (`RangeError`); `min_p` omitted when `null`/`undefined`; `min_p: 0` and `min_p: 0.06` sent on both `complete()` and `stream()`.
- `tests/store.test.mjs`: update `:132-144` exact default check; partial `updateSettings({ sampling: { composer: { temperature: 0.85 } } })` preserves `composer.minP` and other slots; `null` clears persist across reads; rejects unknown slot, unknown sub-key, `temperature: 2.1`, `temperature: -0.1`, `minP: 1.1`, `minP: '0.1'`, non-plain objects; no-op `{ sampling: {} }` does not bump change seq.
- `tests/http.test.mjs`: `GET /api/settings` includes `sampling`; `PUT /api/settings` updates `sampling` and returns `400` on out-of-range `temperature`/`minP` or unknown slot.
- `tests/ui.test.mjs`: update `buildBrowserSettings()`; verify per-slot `Temperature` & `Min P` render prefilled, save edited + blank-cleared values via `PUT /api/settings`, reject out-of-range values with inline error without sending HTTP request, leave sampling intact on **Apply suggested defaults**, and preserve focus via `FocusKeeper`.

---

## Task 2: Wire Per-Slot Sampling Across All Engine & Service Callers

### Files
- Edit: `src/engine/ReplyStream.mjs`
- Edit: `src/engine/Director.mjs`
- Edit: `src/engine/Narrator.mjs`
- Edit: `src/engine/CharacterBrain.mjs`
- Edit: `src/engine/TurnEngine.mjs`
- Edit: `src/scribe/ScribeService.mjs`
- Edit: `src/scribe/PedantService.mjs`
- Edit: `src/scribe/MuseService.mjs`
- Edit: `src/brain/BrainRoundService.mjs`
- Edit: `src/generator/CampaignGeneratorService.mjs`
- Edit: `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, `tests/scribe.test.mjs`, `tests/generator.test.mjs`

### Exact Changes
1. **`ReplyStream.run`:** accept optional `temperature = null`, `minP = null`; pass `temperature` and `minP` to `client.stream(...)`.
2. **`Director.planTurn`:** accept optional `temperature = null`, `minP = null`; pass `temperature` and `minP` to `client.complete(...)`.
3. **`Narrator.narrate`:** accept optional `temperature = null`, `minP = null`; pass `temperature` and `minP` to `ReplyStream.run(...)`.
4. **`CharacterBrain.reply`:** accept optional `temperature = null`, `minP = null`; pass `temperature` and `minP` to `ReplyStream.run(...)`.
5. **`TurnEngine`:** read `settings.sampling` and forward:
   - `settings.sampling.director` -> `Director.planTurn`
   - `settings.sampling.composer` -> `Narrator.narrate`
   - `character.tier === CharacterTier.Recurring ? settings.sampling.recurring : settings.sampling.main` -> `CharacterBrain.reply`
6. **`ScribeService`, `PedantService`, `MuseService`:** read `this.#store.getSettings().sampling.scribe` and pass `{ temperature, minP }` to every `this.#client.complete(...)` call.
7. **`BrainRoundService`:** capture `roundSampling: settings.sampling.brainRound` and `summarySampling: settings.sampling.scribe` in `plan()` and forward to the round `complete()` and `#summarise()` `complete()` calls.
8. **`CampaignGeneratorService`:** in `#callModel()`, read `storeSettings.sampling.director` and pass `{ temperature, minP }` to `this.#client.complete(...)`.

### Task 2 Break-It Tests
- `tests/engine.test.mjs` & `tests/solo-engine.test.mjs`: assert `TurnEngine` forwards distinct custom `sampling` values for `director`, `composer`, `main`, and `recurring` (including `minP: null`) into `client.complete` / `client.stream`.
- `tests/scribe.test.mjs`: assert `ScribeService`, `PedantService`, `MuseService`, and `BrainRoundService` forward `scribe` / `brainRound` `temperature` and `minP` to `client.complete`.
- `tests/generator.test.mjs`: assert `CampaignGeneratorService` forwards `director` `temperature` and `minP` to `client.complete`.

---

## Task 3: Narrator Multi-Turn History Hygiene & Director Ambience / Dialogue Guard

### Files
- Edit: `src/engine/HistoryWindow.mjs`
- Edit: `src/engine/TurnEngine.mjs`
- Edit: `src/engine/Director.mjs`
- Edit: `src/store/roleplay-rules.json`
- Edit: `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, `tests/rule-defaults.test.mjs`

### Exact Changes
1. **`src/engine/HistoryWindow.mjs` (`buildMessages`):**
   - Accept optional `onlyNarratorAssistant = false` and `wrapAllAssistantBeats = false`; validate both are booleans (`TypeError` otherwise).
   - Store `renderedTurns` 1-to-1 with source turns as `{ items: Array<{role: string, content: string}>, sceneNumber, sceneStateAfter }`:
     - When `turn.role === TurnRole.User`: single item `{ role: TurnRole.User, content: renderedBeats.join(LineSeparator) }`.
     - When `turn.role === TurnRole.Assistant && onlyNarratorAssistant === true`:
       - Each `SpeakerType.Narrator` beat emits `{ role: TurnRole.Assistant, content: wrapAssistantNarration ? '<narration>\n...\n</narration>' : body }`.
       - Each non-Narrator beat (`Character`, `Player`) emits `{ role: TurnRole.User, content: SpeakerLabel.line(beat, turn.role, false) }`.
     - When `turn.role === TurnRole.Assistant && onlyNarratorAssistant === false`:
       - If `wrapAllAssistantBeats === true && wrapAssistantNarration === true`: unwrap any redundant `<narration>` wrapper on Narrator beats, render non-Narrator beats with `SpeakerLabel.line`, join all beats with `ParagraphSeparator`, and wrap the whole turn ONCE in `<narration>\n...\n</narration>` as a single `{ role: TurnRole.Assistant, content }` item.
       - Otherwise keep existing behavior unchanged.
   - Inside the budget loop (`startIndex` from `candidateTurns.length - 1` down to `0`):
     - Flatten `turn.items` in order; apply `includeSceneHeaders` check ONLY on the first sub-item of each source turn (`subIndex === 0`).
     - Merge adjacent same-role entries; prepend `[Scene opens.]` if `mergedMessages[0].role === TurnRole.Assistant`.
     - Keep `acceptedTurnCount = candidateTurns.length - startIndex` (whole source turns, never half-dropping a turn).
2. **`src/engine/TurnEngine.mjs`:**
   - Pass `onlyNarratorAssistant: true` in `#assembleBudgetedContext` when `historyMode === HistoryMode.Messages` (Ensemble Narrator).
   - Pass `wrapAllAssistantBeats: true` in Solo Narrator's `HistoryWindow.buildMessages(...)` call (`TurnEngine.mjs:1404`).
3. **`src/engine/Director.mjs`:**
   - **Solo Rule 2 (`:582`):** keep player-authored and rolled encounters, add explicit allowance: *"When a scene starts or changes, you may also emit `<npc_add>` for people who naturally belong to the current place (such as a slaver in a slaver's hall, a barkeep in a tavern, or a merchant in a shop) without needing `encounterRoll.triggered`. Otherwise, do not invent unprompted external arrivals."*
   - **Solo Rule 7 (`:587`) & `<narrator>` format (`:616`):** require a concise 1–2 sentence action/beat brief naming what active NPCs want, do, or press on plus key environmental beats; explicitly forbid quoted dialogue (`"..."`) or finished prose inside `<narrator>`.
   - **Ensemble Rule 4 (`:813`):** allow introducing people who naturally belong to the current place via `<walkons enter="..."/>` when a scene opens or changes without requiring `encounterRoll.triggered`; keep forbidding unprompted named cast arrivals or outside interruptions when `encounterRoll.triggered` is false.
   - **Ensemble `<narrator>` format (`:861`):** keep Ensemble rule numbering 1..13 untouched; update `<narrator>` format to instruct emitting a concise 1–2 sentence beat brief (NO quoted dialogue or finished prose, NO named cast dialogue) whenever ambience, setting details, location transitions, or walk-on actions enrich the turn, leaving `<narrator>` empty only on tight rapid 1-on-1 exchanges.
4. **`src/store/roleplay-rules.json`:**
   - Update `D1` text to: `"Bring in no unrolled external event (alarms, quakes, ambushes, flickering lights, surprise messages, attacks) unless the encounter roll triggered or the player brought it in; people who naturally belong to the current place (such as a shopkeeper, barkeep, or slaver) may be present."`

### Task 3 Break-It Tests
- `tests/engine.test.mjs`:
  - Update `:3272-3297` to assert Ensemble Narrator keeps ONLY `Narrator` beat in `role: 'assistant'` (`<narration>`) and places `Lize` beat in `role: 'user'` (merged into final user message).
  - Add `HistoryWindow.buildMessages` tests for `onlyNarratorAssistant: true`: Character-only opening turn (like imported *Unchained Princess*) produces zero `Mirra:` assistant messages; mixed `[Narrator, Character]` turn never gets split across budget boundary and never duplicates scene headers; `turnCount` counts source turns; `wrapAllAssistantBeats: true` wraps multi-beat Solo openings once in `<narration>`; non-boolean options throw `TypeError`.
  - Assert Ensemble Director prompt includes place-native walk-ons, ambience guidance, and no-quoted-dialogue rule while preserving rule 12/13 numbering.
- `tests/solo-engine.test.mjs`:
  - Update `:4332-4335` exact Solo rule 7 and `<narrator>` template assertions; verify Solo Director prompt includes place-native NPCs and no-quoted-dialogue rule, and Solo TurnEngine passes `wrapAllAssistantBeats: true` so imported opening character beats reach Solo Narrator inside `<narration>`.
- `tests/rule-defaults.test.mjs`: verify `D1` loads cleanly and all 59 default rules validate.
- Full regression sweep across `openrouter`, `store`, `http`, `ui`, `engine`, `solo-engine`, `scribe`, `generator`, `rule-defaults`, `zeta-plot-import`.
