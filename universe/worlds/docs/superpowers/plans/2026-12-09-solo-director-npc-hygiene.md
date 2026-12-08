# Solo Director Physical-Presence Rules, NPC Deduplication & Configurable History Window Plan

Date: 2026-12-09
Scope: `universe/worlds`
Design Spec: `docs/superpowers/specs/2026-12-09-solo-director-npc-hygiene-design.md` (approved 2026-12-09)
Status: Approved by operator (2026-12-09) — Complete (commit-ready)

## Code-Law Checklist (Applies to Every File, Including Tests)

- One declaration per file.
- Tag-only JSDoc docblocks (`@param`, `@returns`, `@throws`) on every touched/new method matching exact signature; zero prose comments anywhere.
- Braces always on every `if`/`else`/`for`/`while`.
- Zero single-letter or `_` throwaway variable names.
- Zero magic strings or inline numbers (use frozen `Settings` / private static constants / test fixture constants).
- Zero single-caller private helpers and zero single-use wrappers.
- Zero unused symbols, imports, or constants (verify every new fixture/settings key is used).

---

## Task 1: Solo NPC Deduplication, Physical-Presence Rules, Configurable Solo Director History & Ledgers

### Goal
Eliminate `<npc_add>` duplication of active/departed named NPCs, tighten Solo Director Rules 2 & 3 so remote phone/group-chat mentions never trigger `<npc_add>`/`<npc_return>`, add global `soloDirectorHistoryTurns` setting (`2..100`, default `24`) end-to-end across Store, HTTP API, Engine, and Inspector UI, and sync both ledgers.

### Files & Exact Changes

1. **`src/engine/EncounterNpcRoster.mjs`**
   - Add two shared private static helpers:
     - `static #namesMatch(existingName, candidateName, { allowPrefix = false } = {})` (3 callers: Steps 2, 3, 4):
       - Guard `typeof existingName === 'string'` and `typeof candidateName === 'string'`; trim & lowercase both; return `false` if either is empty.
       - Return `true` on exact match; if `allowPrefix === true`, also return `true` if `left.startsWith(right + settings.Space)` or `right.startsWith(left + settings.Space)`.
     - `static #updateMutableFields(targetNpc, { name = '', role = '', demeanor = '', status = '' }, nowIso, { forceTimestamp = false } = {})` (5 callers: `npcReturns`, active re-add Steps 1–2, departed reactivation Steps 3–4, and `npcUpdates`):
       - Fills `targetNpc.name` once only when `targetNpc.name.length === 0 && name.length > 0`.
       - Updates `role`, `demeanor`, `status` only when non-empty and different.
       - Sets `targetNpc.updatedAt = nowIso` if `forceTimestamp === true` or any field changed.
   - Update `applyPlan()` `npcAdds` loop (`:347-417`):
     1. Active match by explicit handle (`!createdThisTurnIds.has(npc.id)`) -> `#updateMutableFields(..., { forceTimestamp: false })`, `continue`.
     2. Active match by unique case-insensitive `name` (`cleanName.length > 0`, includes NPCs created/activated earlier in this turn) -> `#updateMutableFields` (without overwriting `name`), `continue`.
     3. Departed match by explicit handle + `#namesMatch(npc.name, cleanName, { allowPrefix: true })` (`explicitHandleSlug.length > 0 && cleanName.length > 0 && !createdThisTurnIds.has(npc.id)`) -> flip `active = true`, `leftTurnSeq = null`, `#updateMutableFields(..., { forceTimestamp: true })`, `arrivedIds.add(targetNpc.id)`, `leftIds.delete(targetNpc.id)`, `continue`.
     4. Departed match by unique case-insensitive `name` (`cleanName.length > 0 && !createdThisTurnIds.has(npc.id)`) -> reactivate identically to Step 3, `continue`.
     5. Otherwise create new NPC with disambiguated handle.
   - Update `npcReturns` (`:330-342`) and `npcUpdates` (`:427-451`) to reuse `#updateMutableFields(...)`.

2. **`src/engine/Director.mjs`**
   - Add frozen settings in `Director.Settings`:
     - `SoloHistoryMaxTurns: 24`
     - `SoloHistoryMinTurns: 2`
     - `SoloHistoryMaxTurnsCap: 100`
     - `SoloHistoryTypeError: 'soloHistoryMaxTurns must be null or an integer.'`
     - `SoloHistoryRangeError: 'soloHistoryMaxTurns must be an integer from 2 to 100.'`
   - Update `Director.planTurn` `@param` JSDoc (`:325`) to include `soloHistoryMaxTurns?: number | null`.
   - Destructure `soloHistoryMaxTurns = null` (beside `replyReserve = null`), validate when `soloHistoryMaxTurns !== null` (`TypeError` for non-number, `RangeError` if `!Number.isInteger(...) || < 2 || > 100`), resolve `const resolvedSoloHistoryMaxTurns = soloHistoryMaxTurns === null ? settings.SoloHistoryMaxTurns : soloHistoryMaxTurns;`, and pass `maxTurns: resolvedSoloHistoryMaxTurns` to `HistoryWindow.build` in the Solo branch (`:761`). Leave Ensemble branch (`:1011`) at `settings.HistoryMaxTurns` (`8`).
   - Tighten Solo Strict Rules 2 & 3 (`:600-601`):
     - Rule 2: preserve exact existing text (including `PlaceNativeRuleFragment` and `NoExternalArrivalFragment`) and append: `<npc_add> is ONLY for people physically present in or entering the current location—never emit <npc_add> for people communicating remotely (phone calls, texts, group chats, letters, radio) or merely mentioned in conversation.`
     - Rule 3: preserve locked-trait rule and append: `<npc_return handle="..."/> is ONLY for bringing a listed handle from <departed_encounters> physically back into the current location—never for phone calls, texts, group chats, or off-screen mentions. NEVER guess or pull unlisted people from <departed_encounters> into an off-screen group, phone call, or group chat; when the player addresses an existing group or chat without naming everyone, leave membership to the Narrator and keep <narrator> free of guessed participant lists.`
     - Rule 7 (`:605`): keep untouched verbatim.

3. **`src/store/SqliteStore.mjs`**
   - Add to `SqliteStore.Settings`:
     - `SoloDirectorHistoryTurnsKey: 'soloDirectorHistoryTurns'`
     - `SoloDirectorHistoryTurnsDefault: 24`
     - `SoloDirectorHistoryTurnsMin: 2`
     - `SoloDirectorHistoryTurnsMax: 100`
   - Add `soloDirectorHistoryTurns: SqliteStore.Settings.SoloDirectorHistoryTurnsDefault` to `getSettings()` defaults (`:519`) and JSDoc `@returns` of `getSettings()` / `updateSettings()`.
   - Add `SqliteStore.Settings.SoloDirectorHistoryTurnsKey` to `allowedKeys` (`:557`) and validate integer in `[2, 100]` (`RangeError('soloDirectorHistoryTurns must be an integer from 2 to 100.')`).

4. **`src/http/Router.mjs`**
   - Add `SqliteStore.Settings.SoloDirectorHistoryTurnsKey` (or `'soloDirectorHistoryTurns'`) to `#SettingsAllowedKeys` (`:46`).

5. **`src/engine/TurnEngine.mjs`**
   - Pass `soloHistoryMaxTurns: settings.soloDirectorHistoryTurns` into `Director.planTurn(...)` (`:1059`).

6. **`public/components/InspectorDrawer.mjs`**
   - Add private static constants:
     - `#SoloDirectorHistoryTurnsInputId = 'settings-solo-director-history-turns'`
     - `#SoloDirectorHistoryTurnsLabel = 'Solo Director history (turns)'`
     - `#DefaultSoloDirectorHistoryTurns = 24`
     - `#SoloDirectorHistoryTurnsMin = 2`
     - `#SoloDirectorHistoryTurnsMax = 100`
   - Add `soloDirectorHistoryTurns` to initial `draft` (`:475`), `#hydrateGlobalNonModelDraft(settings)` (`:3650`), `oddsGrid` number input (`type="number"`, `min="2"`, `max="100"`, `step="1"`, `className="field-control"`, disabled when `busy`), client-side integer `2..100` validation before `PUT /api/settings`, and `globalNonModelPatch.soloDirectorHistoryTurns` (`:3300`).

7. **Ledgers (`docs/RP-TUNING-LEDGER.md` & `docs/MAJOR-TASKS-LEDGER.md`)**
   - `docs/RP-TUNING-LEDGER.md`: add Tracked Improvement `#20` documenting this fix (`Done (2026-12-09)`).
   - `docs/MAJOR-TASKS-LEDGER.md`: add parked backlog bullet for **Solo `encounter_npcs` `remote` presence tier** (Option C from 2026-12-09 brainstorm).

### Break-It Tests

1. **`tests/solo-engine.test.mjs`:**
   - `EncounterNpcRoster.applyPlan`:
     - Departed `student1 (name: "Talia")` + `<npc_add handle="talia" name="Talia">` reactivates `student1` with locked traits preserved, zero duplicate, present in `arrivedNpcs`.
     - Departed `ceo1 (name: "CEO")` + `<npc_add handle="ceo1" name="CEO">` reactivates `ceo1` with zero `ceo1-2`.
     - Departed `shaked (name: "Shaked Bar-Sinai")` + `<npc_add handle="shaked" name="Shaked">` reactivates `shaked`.
     - Active `shaked (name: "Shaked")` + `<npc_add handle="shaked-alt" name="Shaked">` updates active record with zero duplicate and not added to `arrivedNpcs`.
     - Two departed NPCs sharing the same name `"Merchant"` + `<npc_add handle="merchant-new" name="Merchant">` creates a new disambiguated NPC (no ambiguous merge).
     - Same-turn `<npc_return handle="student1"/>` + `<npc_add handle="talia" name="Talia"/>` produces 1 active `student1`.
     - Same-turn duplicate named `<npc_add handle="talia" name="Talia"/>` emitted twice produces 1 active `talia` (zero `talia-2`).
     - Existing tests (`Theren` vs `Lyra` -> `elf-1-2`; unnamed `guard` / `guard-2`; handleless unnamed elves -> `elf-2`) remain green unchanged.
   - `Director.planTurn`:
     - Solo system prompt contains physical-presence restriction for `<npc_add>` and `<npc_return>` and the no-guessing `<departed_encounters>` rule (while existing Rule 2 and Rule 7 tests pass unchanged).
     - Solo `Director.planTurn` defaults to `24` recent turns (when omitted and when `null`), honors custom `soloHistoryMaxTurns` (`6` vs `30`), rejects invalid `soloHistoryMaxTurns` (`TypeError` for `'24'`/`{}`, `RangeError` for `1`/`101`/`12.5`), and leaves Ensemble at `8`.
   - `TurnEngine.runTurn`: Solo turn forwards `settings.soloDirectorHistoryTurns` from `SqliteStore` to `Director.planTurn`.
2. **`tests/store.test.mjs` & `tests/http.test.mjs`:**
   - Update `getSettings()` default snapshot in `tests/store.test.mjs` (`soloDirectorHistoryTurns: SqliteStore.Settings.SoloDirectorHistoryTurnsDefault`).
   - Test valid (`2`, `24`, `100`) and invalid (`1`, `101`, `12.5`, `'24'`, `null`) `soloDirectorHistoryTurns` in both `SqliteStore.updateSettings()` and `PUT /api/settings` (keeping previous value on refusal).
3. **`tests/ui.test.mjs`:**
   - Add `soloDirectorHistoryTurns: 24` to `buildBrowserSettings()` (`:1031`).
   - Add test verifying `settings-solo-director-history-turns` renders, rejects out-of-range values (`1`, `101`, `12.5`), sends `soloDirectorHistoryTurns` in `PUT /api/settings`, and resets draft on Cancel.
4. **Verification commands:**
   - `cd /var/www/demo_stuff/universe/worlds && node --test tests/solo-engine.test.mjs tests/engine.test.mjs tests/store.test.mjs tests/http.test.mjs tests/ui.test.mjs`
   - `cd /var/www/demo_stuff/universe/worlds && node --test tests/*.test.mjs`
