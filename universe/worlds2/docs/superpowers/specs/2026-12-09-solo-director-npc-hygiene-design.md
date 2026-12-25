# Solo Director Physical-Presence Rules, NPC Deduplication & Configurable History Window Design Spec

Date: 2026-12-09
Scope: `universe/worlds`
Status: Approved by operator (2026-12-09)
Triggered by: Playtest defect (`local/model-replies.log:3661, 4618-4646, 5133`) where sending a group-chat message in a private Solo bedroom caused the Director to guess all five departed women from `<departed_encounters>` (including Maya and the CEO, who were never in the group chat), emit five `<npc_add>` tags that cloned departed records (`talia` vs `student1`, `shira` vs `student2`, `noor` vs `soldier-woman`, `maya` vs `waitress`, `ceo1-2` vs `ceo1`), and inject `Encounter NPCs arriving: Talia, Shira, Noor, Maya, CEO` into the Narrator's `[Stage note]`.

## Goals

1. **Deduplicate `<npc_add>` against existing active and departed NPCs (`EncounterNpcRoster.applyPlan`):** Stop `<npc_add>` from cloning named active or departed NPCs under new/disambiguated handles (`ceo1-2`, `talia` alongside `student1`), while preserving disambiguation for genuinely new differently-named or unnamed NPCs (e.g. `Theren` vs departed `Lyra`, or two unnamed `guard`s).
2. **Restrict Solo `<npc_add>` and `<npc_return>` to physical presence (`Director.mjs`):** Make Solo Rules 2 & 3 explicit that `<npc_add>` and `<npc_return>` are strictly for NPCs physically present in or entering the current location—never for phone calls, texts, group chats, letters, or people merely mentioned—and direct the Director never to guess off-screen group/chat membership from `<departed_encounters>` (leaving remote membership to the Narrator's full conversation history).
3. **Configurable Solo Director history window (`soloDirectorHistoryTurns`, default `24`):** Replace Solo Director's hardcoded `HistoryMaxTurns: 8` with a configurable global setting (`soloDirectorHistoryTurns`, integer `2..100`, default `24`, budgeted under `RequestBudget`) exposed through `SqliteStore`, `GET/PUT /api/settings`, and the Inspector Settings tab, while keeping Ensemble Director at `8` (Ensemble has Scribe).
4. **Record parked future idea:** Record Option C (adding a `remote` presence state to Solo `encounter_npcs`) as a parked backlog item in `docs/RP-TUNING-LEDGER.md` / `docs/MAJOR-TASKS-LEDGER.md`.

## Anti-Goals (A Build That Does Any of These Fails)

- Merging two genuinely distinct NPCs that happen to share a generic handle with different names (e.g., departed `elf-1` named `Lyra` vs new `<npc_add handle="elf-1" name="Theren">` MUST still create `elf-1-2`, preserving `tests/solo-engine.test.mjs:1045`).
- Merging unnamed generic NPCs (e.g., two unnamed `guard`s or consecutive handleless `elf` adds MUST still create `guard-2` / `elf-2`, preserving `tests/solo-engine.test.mjs:1152`).
- Altering locked traits (`species`, `gender`, `age`, `appearance`, `handle`, or existing non-empty `name`) when deduplicating `<npc_add>` onto an existing active or departed NPC.
- Adding a hard input-mention gate that blocks legitimate physical arrivals where the player omits names (e.g., *"I unlock the door and let them in"*).
- Changing Ensemble Director's `HistoryMaxTurns: 8` or adding a SQLite schema migration (`settings` is already a key-value JSON table).

## Locked Brainstorm Decisions (2026-12-09)

| Fork | Question | Decision |
|---|---|---|
| F1 | How to stop Solo Director from pulling off-screen/remote NPCs into the scene and duplicating them | **Option A:** Physical-presence prompt rules + `EncounterNpcRoster.applyPlan` deduplication + wider Solo Director history (no hard mention gate). Park Option C (`remote` presence state on Solo `encounter_npcs`) for later. |
| F2 | Solo Director history window size | **Configurable, defaulting to Option A (`24` turns = 12 exchanges):** Global `soloDirectorHistoryTurns` setting (integer `2..100`, default `24`, strictly bounded by `RequestBudget`); Ensemble stays at `8`. |

---

## Component Design

### 1. Smart Active & Departed Deduplication (`src/engine/EncounterNpcRoster.mjs`)

In `EncounterNpcRoster.applyPlan()` (`npcAdds` loop, currently `:347-417`):

Add two shared private static helpers (each with 3+ callers):
- `#namesMatch(existingName, candidateName, { allowPrefix = false } = {})` (called in Steps 2, 3, and 4 — 3 callers):
  - Checks `typeof existingName === 'string'` and `typeof candidateName === 'string'`; trims and lowercases both (`left`, `right`). If either is empty, returns `false`.
  - Exact match: `left === right` -> `true`.
  - When `allowPrefix === true` (used in Step 3 when `explicitHandleSlug` ALSO matches `npc.handle`): returns `true` if one is a whole-word prefix of the other (`left.startsWith(right + ' ')` or `right.startsWith(left + ' ')`), so departed `shaked (Shaked Bar-Sinai)` matches `<npc_add handle="shaked" name="Shaked">` while `elf-1 (Lyra)` does NOT match `<npc_add handle="elf-1" name="Theren">`.
- `#updateMutableFields(targetNpc, { name = '', role = '', demeanor = '', status = '' }, nowIso, { forceTimestamp = false } = {})` (called by `npcReturns`, active re-add Steps 1–2, departed reactivation Steps 3–4, and `npcUpdates` — 5 callers):
  - Fills `targetNpc.name` once only when `targetNpc.name` is empty and `name.length > 0`.
  - Updates `role`, `demeanor`, `status` when non-empty and changed.
  - Sets `targetNpc.updatedAt = nowIso` if `forceTimestamp === true` (used on reactivations where `active` flips `false -> true`) OR any field changed.

Resolution order for each `rawAdd` in `npcAdds`:
1. **Active match by explicit handle** (existing behavior, excluding same-turn newly created NPCs so two unnamed `guard`s stay distinct):
   - `explicitHandleSlug.length > 0` and `workingNpcs.find((npc) => npc.handle === baseHandle && npc.active === true && !createdThisTurnIds.has(npc.id))`.
   - If found: call `#updateMutableFields(existingActive, { name: cleanName, role: cleanRole, demeanor: cleanDemeanor, status: cleanStatus }, nowIso)`; preserve locked traits (`species`, `gender`, `age`, `appearance`); do NOT add to `arrivedIds`; `continue`.
2. **Active match by unique case-insensitive `name`** (new — includes NPCs activated or created earlier in the same turn so same-turn duplicate named `<npc_add>` tags also merge cleanly):
   - When `cleanName.length > 0`, find all `npc` where `npc.active === true && EncounterNpcRoster.#namesMatch(npc.name, cleanName)`.
   - If `matches.length === 1`: call `#updateMutableFields(matches[0], { role: cleanRole, demeanor: cleanDemeanor, status: cleanStatus }, nowIso)`; preserve locked traits and existing handle/name; do NOT add to `arrivedIds`; `continue`.
3. **Departed match by explicit handle + compatible name** (new):
   - When `explicitHandleSlug.length > 0 && cleanName.length > 0`, find `npc` where `npc.active === false && !createdThisTurnIds.has(npc.id) && npc.handle === baseHandle && EncounterNpcRoster.#namesMatch(npc.name, cleanName, { allowPrefix: true })`.
   - If found: reactivate `targetNpc` (`active = true`, `leftTurnSeq = null`, `#updateMutableFields(targetNpc, { role: cleanRole, demeanor: cleanDemeanor, status: cleanStatus }, nowIso, { forceTimestamp: true })`, preserve ALL locked traits including `species`/`gender`/`age`/`appearance`/`name`/`handle`, `arrivedIds.add(targetNpc.id)`, `leftIds.delete(targetNpc.id)`); `continue`.
4. **Departed match by unique case-insensitive `name`** (new):
   - When `cleanName.length > 0`, find all `npc` where `npc.active === false && !createdThisTurnIds.has(npc.id) && EncounterNpcRoster.#namesMatch(npc.name, cleanName)`.
   - If `matches.length === 1`: reactivate `matches[0]` identically to Step 3 (`active = true`, `leftTurnSeq = null`, `#updateMutableFields(..., { forceTimestamp: true })`, preserve ALL locked traits, `arrivedIds.add(targetNpc.id)`, `leftIds.delete(targetNpc.id)`); `continue`.
5. **Otherwise create new NPC** (existing behavior):
   - Disambiguate handle against `allTakenHandles`, push new active NPC, record in `createdThisTurnIds` and `arrivedIds`.

Verification against edge cases:
- Departed `student1 (name: "Talia")` + `<npc_add handle="talia" name="Talia">` -> Step 4 matches `student1`, reactivates it with locked traits intact, zero duplicate.
- Departed `ceo1 (name: "CEO")` + `<npc_add handle="ceo1" name="CEO">` -> Step 3 matches `ceo1`, reactivates it with locked traits intact, zero `ceo1-2`.
- Departed `shaked (name: "Shaked Bar-Sinai")` + `<npc_add handle="shaked" name="Shaked">` -> Step 3 matches `shaked` (handle + first-word prefix), reactivates it.
- Departed `elf-1 (name: "Lyra")` + `<npc_add handle="elf-1" name="Theren">` -> Step 3 fails (different names), Step 4 fails (`Theren` not found) -> Step 5 creates `elf-1-2` (`tests/solo-engine.test.mjs:1045` passes unchanged).
- Two unnamed `<npc_add handle="guard" ...>` or handleless unnamed elves -> `cleanName` is `''`, Steps 2–4 skipped -> Step 5 creates `guard` and `guard-2` (`tests/solo-engine.test.mjs:1094-1102, 1152` pass unchanged).
- Same-turn `<npc_return handle="student1"/>` followed by `<npc_add handle="talia" name="Talia"/>` -> `npcReturns` already activated `student1`, so Step 2 catches `Talia` on the active NPC and updates mutable fields without creating a duplicate.
- Same-turn duplicate named `<npc_add handle="talia" name="Talia"/>` emitted twice for a new NPC -> Step 2 catches the second copy on the active NPC created in this turn and merges mutable fields without creating `talia-2`.

### 2. Solo Director Physical-Presence Prompt Rules & Configurable History Window (`src/engine/Director.mjs`)

1. **Settings constants (`Director.Settings`):**
   - Keep `HistoryMaxTurns: 8` (used for Ensemble).
   - Add `SoloHistoryMaxTurns: 24`, `SoloHistoryMinTurns: 2`, `SoloHistoryMaxTurnsCap: 100`.
2. **`Director.planTurn(options)` (`src/engine/Director.mjs:325, 362, 449`):**
   - Destructure `soloHistoryMaxTurns = null` (matching `replyReserve = null`) and add `soloHistoryMaxTurns?: number | null` to `Director.planTurn`'s `@param` JSDoc.
   - Validate only when `soloHistoryMaxTurns !== null`: `typeof soloHistoryMaxTurns !== 'number'` -> `TypeError`; `!Number.isInteger(soloHistoryMaxTurns) || soloHistoryMaxTurns < SoloHistoryMinTurns || soloHistoryMaxTurns > SoloHistoryMaxTurnsCap` -> `RangeError`.
   - Resolve `const resolvedSoloHistoryMaxTurns = soloHistoryMaxTurns === null ? settings.SoloHistoryMaxTurns : soloHistoryMaxTurns;`
   - In the Solo branch (`Director.mjs:758-765`), pass `maxTurns: resolvedSoloHistoryMaxTurns` to `HistoryWindow.build(...)` instead of `settings.HistoryMaxTurns`.
   - Ensemble branch (`Director.mjs:1008-1015`) remains `maxTurns: settings.HistoryMaxTurns` (`8`).
3. **Solo Strict Rules tightening (`Director.mjs:598-609`):**
   - **Rule 2** (append physical-presence boundary while preserving existing `PlaceNativeRuleFragment` and `NoExternalArrivalFragment` substrings asserted in `tests/solo-engine.test.mjs:5179-5180`):
     - Append sentence clarifying that `<npc_add>` is ONLY for people **physically present in or entering the current location**—never emit `<npc_add>` for people communicating remotely (phone calls, texts, group chats, letters, radio) or merely mentioned in conversation.
   - **Rule 3** (append physical-presence & no-guessing boundary for `<npc_return>` and `<departed_encounters>`):
     - Clarify that `<npc_return handle="..."/>` is ONLY for bringing a listed handle from `<departed_encounters>` **physically back into the current location**—never for phone calls, texts, group chats, or off-screen mentions.
     - Append explicit anti-hallucination sentence: NEVER guess or pull unlisted people from `<departed_encounters>` into an off-screen group, phone call, or group chat; when the player addresses an existing group/chat without naming everyone, leave membership to the Narrator (which holds the full story history) and keep `<narrator>` free of guessed participant lists.
   - **Rule 7:** Keep verbatim (exact full-string assertions exist in `tests/engine.test.mjs:21934` and `tests/solo-engine.test.mjs:4363`).

### 3. Global Settings Storage, API & UI (`SqliteStore`, `Router`, `TurnEngine`, `InspectorDrawer`)

1. **`src/store/SqliteStore.mjs`:**
   - Add frozen constants in `SqliteStore.Settings`:
     - `SoloDirectorHistoryTurnsKey: 'soloDirectorHistoryTurns'`
     - `SoloDirectorHistoryTurnsDefault: 24`
     - `SoloDirectorHistoryTurnsMin: 2`
     - `SoloDirectorHistoryTurnsMax: 100`
   - Include `soloDirectorHistoryTurns: SqliteStore.Settings.SoloDirectorHistoryTurnsDefault` in `getSettings()` defaults and JSDoc `@returns` of `getSettings()` / `updateSettings()`.
   - Add `SqliteStore.Settings.SoloDirectorHistoryTurnsKey` to `allowedKeys` in `updateSettings()` and validate:
     - Must be an integer from `SoloDirectorHistoryTurnsMin` (`2`) to `SoloDirectorHistoryTurnsMax` (`100`); otherwise throw `RangeError('soloDirectorHistoryTurns must be an integer from 2 to 100.')`.
   - Persist via existing `settings` key-value table (zero schema upgrade needed; automatically included in R2 SQLite snapshot sync).
2. **`src/http/Router.mjs`:**
   - Add `'soloDirectorHistoryTurns'` (or `SqliteStore.Settings.SoloDirectorHistoryTurnsKey`) to `#SettingsAllowedKeys` (`:42-47`) so `PUT /api/settings` accepts it and `GET /api/settings` returns it.
3. **`src/engine/TurnEngine.mjs`:**
   - Pass `soloHistoryMaxTurns: settings.soloDirectorHistoryTurns` into `Director.planTurn(...)` (`TurnEngine.mjs:1032-1060`).
4. **`public/components/InspectorDrawer.mjs`:**
   - Mirror `brainRoundTurns` in the global Settings tab (`oddsGrid`, right beside `brainRoundTurns`):
     - Static private constants: `#SoloDirectorHistoryTurnsInputId = 'settings-solo-director-history-turns'`, `#SoloDirectorHistoryTurnsLabel = 'Solo Director history (turns)'`, `#DefaultSoloDirectorHistoryTurns = 24`, `#SoloDirectorHistoryTurnsMin = 2`, `#SoloDirectorHistoryTurnsMax = 100`.
     - Add `soloDirectorHistoryTurns` to initial `draft`, `#hydrateGlobalNonModelDraft(settings)` (`String(settings.soloDirectorHistoryTurns ?? InspectorDrawer.#DefaultSoloDirectorHistoryTurns)`), input rendering (`type="number"`, `min="2"`, `max="100"`, `step="1"`, `className="field-control"`, disabled when `busy`), client-side integer range validation before `PUT /api/settings`, and `globalNonModelPatch.soloDirectorHistoryTurns`.
     - Obeys all Screen Laws (no inline styles, phone-first responsive `oddsGrid`, immediate loading/disabled state on save).
5. **Ledgers (`docs/RP-TUNING-LEDGER.md` & `docs/MAJOR-TASKS-LEDGER.md`):**
   - Record this fix in `docs/RP-TUNING-LEDGER.md` (new tracked item `#20`: Solo Director physical-presence rules, `<npc_add>` deduplication & configurable Solo Director history window) and record the parked idea (**Solo `encounter_npcs` `remote` presence tier**, Option C) in `docs/MAJOR-TASKS-LEDGER.md` under **Parked Backlog & Known Limits**.

---

## Verification & Break-It Tests

1. **`tests/solo-engine.test.mjs`:**
   - `EncounterNpcRoster.applyPlan` deduplication break-it tests:
     - Departed `student1 (name: "Talia")` + `<npc_add handle="talia" name="Talia">` reactivates `student1` (locked traits preserved, no `talia` duplicate, appears in `arrivedNpcs`).
     - Departed `ceo1 (name: "CEO")` + `<npc_add handle="ceo1" name="CEO">` reactivates `ceo1` (no `ceo1-2` duplicate).
     - Departed `shaked (name: "Shaked Bar-Sinai")` + `<npc_add handle="shaked" name="Shaked">` reactivates `shaked` (handle + first-word prefix).
     - Active `shaked (name: "Shaked")` + `<npc_add handle="shaked-alt" name="Shaked">` updates active `shaked` without creating a duplicate or re-adding to `arrivedNpcs`.
     - Two departed NPCs sharing the same name `"Merchant"` + `<npc_add handle="merchant-new" name="Merchant">` (ambiguous name, new handle) does NOT guess blindly and creates a new disambiguated NPC.
     - Same-turn `<npc_return handle="student1"/>` + `<npc_add handle="talia" name="Talia"/>` produces exactly 1 active `student1` with no duplicate.
     - Same-turn duplicate named `<npc_add handle="talia" name="Talia"/>` emitted twice produces 1 active `talia` with no `talia-2`.
     - Existing tests (`:1045` `Theren` vs `Lyra` -> `elf-1-2`; `:1152` unnamed handleless elves -> `elf-2`) continue to pass unchanged.
   - `Director.planTurn` Solo prompt & history window tests:
     - Verify Solo system prompt includes the physical-presence restriction for `<npc_add>` / `<npc_return>` and the no-guessing rule for `<departed_encounters>`, while preserving Rule 7 and Rule 2's existing fragments.
     - Verify Solo `Director.planTurn` defaults to `24` recent turns (both when `soloHistoryMaxTurns` is omitted and when explicitly `null`), respects custom `soloHistoryMaxTurns` (e.g., `6` vs `30`), validates invalid `soloHistoryMaxTurns` (`TypeError` for non-number, `RangeError` for `< 2`, `> 100`, float), and leaves Ensemble `Director.planTurn` at `8`.
   - `TurnEngine.runTurn` Solo integration test:
     - Verify `TurnEngine` forwards `settings.soloDirectorHistoryTurns` from `SqliteStore` into `Director.planTurn`.
2. **`tests/store.test.mjs`, `tests/http.test.mjs` & `tests/ui.test.mjs`:**
   - Update `store.getSettings()` default snapshot in `tests/store.test.mjs` to include `soloDirectorHistoryTurns: 24`.
   - Add validation tests in `tests/store.test.mjs` and `tests/http.test.mjs` (`GET /api/settings` default `24`, `PUT /api/settings` accepts `2`, `24`, `100`, rejects `1`, `101`, `12.5`, `'24'`, `null`, keeps previous saved value on refusal).
   - Update `buildBrowserSettings()` in `tests/ui.test.mjs` to include `soloDirectorHistoryTurns: 24`, and add a test verifying `settings-solo-director-history-turns` rendering, client-side `2..100` validation, `PUT /api/settings` save payload, and Cancel draft reset.
3. **Full sweep:** Run `node --test tests/solo-engine.test.mjs tests/engine.test.mjs tests/store.test.mjs tests/http.test.mjs tests/ui.test.mjs` and full `node --test tests/*.test.mjs`.

## Files

- `src/engine/EncounterNpcRoster.mjs`
- `src/engine/Director.mjs`
- `src/engine/TurnEngine.mjs`
- `src/store/SqliteStore.mjs`
- `src/http/Router.mjs`
- `public/components/InspectorDrawer.mjs`
- `docs/RP-TUNING-LEDGER.md`
- `docs/MAJOR-TASKS-LEDGER.md`
- `tests/solo-engine.test.mjs`
- `tests/store.test.mjs`
- `tests/http.test.mjs`
- `tests/ui.test.mjs`
