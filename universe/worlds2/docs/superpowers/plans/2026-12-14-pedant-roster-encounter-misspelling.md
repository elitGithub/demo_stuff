# Implementation Plan: Pedant Scoped Roster, Encounter NPC Awareness & Misspelling Distance Tightening

Date: 2026-12-14
Spec: `universe/worlds/docs/superpowers/specs/2026-12-14-pedant-roster-encounter-misspelling-design.md`

## Task 1 (Single Task): Scope Pedant `SUBJECT ROSTER` / `MISSPELLINGS`, Wire `SCENE ENCOUNTER NPCS:`, Token-Aware `knownNames`, and Tighten `MisspellingDistanceRatio`

### Files
- `universe/worlds/src/scribe/PedantService.mjs`
- `universe/worlds/tests/scribe.test.mjs`
- `universe/worlds/docs/RP-TUNING-LEDGER.md`

### Exact Changes

1. **`universe/worlds/src/scribe/PedantService.mjs`**
   - **Rule 6 (`PedantService.Prompt`, `:52`):**
     `'6. Judge from context whether a name in the REPLY is a misspelling of a known subject. The written spelling must appear verbatim in the REPLY, must NOT already appear as any subject name or alias in SUBJECT ROSTER or as an established name in SCENE ENCOUNTER NPCS, and must map to the roster ID of the subject whose name was actually misspelled—never the speaker addressing them. Give the written name and intended roster ID, one pair per line.'`
   - **`PedantService.Settings` (`:74-116`):**
     - Append to `MentionStopTokens` (preserving exact existing order, appending at end):
       `'sergeant', 'corporal', 'lieutenant', 'general', 'guard', 'guards', 'watchman', 'officer', 'chief', 'doctor', 'brother', 'sister', 'father', 'mother', 'old', 'young'`
     - Add `KnownNameMaxTokenCount: 4`
     - Change `MisspellingDistanceRatio: 0.3` (was `0.4`)
     - Add `SceneEncounterNpcs: 'SCENE ENCOUNTER NPCS:'` inside `Heading` (immediately after `Roster`).
   - **Private static helper `PedantService.#addKnownName(knownNames, rawName, stopTokenSet, includeTokens)`:**
     - Tag-only JSDoc (`@param {Set<string>} knownNames`, `@param {unknown} rawName`, `@param {ReadonlySet<string>} stopTokenSet`, `@param {boolean} includeTokens`, `@returns {void}`).
     - Uses `PedantService.Settings` and `PedantService.#Defaults`.
     - If `typeof rawName !== defaults.StringType`, return.
     - Normalize `const normalized = ScribeText.normaliseName(rawName)`. If `normalized.length === settings.Zero`, return.
     - `knownNames.add(normalized)`.
     - If `includeTokens`:
       - Strip parenthetical via `ScribeLogCore.name(rawName)`.
       - Normalize via `ScribeText.normaliseName(...)`, split on `settings.TokenSplitPattern`, filter `token.length > settings.Zero`.
       - If `tokens.length > settings.Zero && tokens.length <= settings.KnownNameMaxTokenCount`:
         - For each `token` of `tokens`: if `token.length >= settings.MisspellingMinLength && !stopTokenSet.has(token)`, `knownNames.add(token)`.
   - **`checkTurn` encounter NPC & walk-on lists (`:623-628`):**
     - `allEncounterNpcs = typeof this.#store.listAllEncounterNpcs === defaults.FunctionType ? this.#store.listAllEncounterNpcs(campaignId) : []`
     - `activeEncounterNpcs = allEncounterNpcs.filter((npc) => npc.presence === EncounterNpcPresence.Active || npc.presence === EncounterNpcPresence.Remote)`
     - Build `encounterHandleSet = new Set()`: for each `npc` of `allEncounterNpcs`, if `typeof npc.handle === defaults.StringType`, `const trimmedHandle = npc.handle.trim()`; if `trimmedHandle.length > settings.Zero`, `encounterHandleSet.add(trimmedHandle.toLowerCase())`.
   - **`rosterLines`, `sceneEncounterNpcLines`, and `buildUserPrompt` (`:816-848`):**
     - `rosterLines`: filter `subject.mergedInto === null && relevantSubjectIds.has(subject.id)`.
     - Build `sceneEncounterNpcLines = []` and `seenEncounterNames = new Set()`:
       - From `activeEncounterNpcs`: skip non-strings / empty after `.trim()`, skip if `this.#findSubject(state, trimmedName) !== null`, deduplicate on `ScribeText.normaliseName(trimmedName)` (skip if empty or seen), format with `PedantService.#Parse.PipeJoin` when `typeof npc.role === defaults.StringType && npc.role.trim().length > settings.Zero`.
       - From `sceneState?.activeWalkOns ?? []`: skip non-strings / empty after `.trim()`, skip if `encounterHandleSet.has(trimmedWalkOn.toLowerCase())`, skip if `this.#findSubject(state, trimmedWalkOn) !== null`, deduplicate on `ScribeText.normaliseName(trimmedWalkOn)` (skip if empty or seen), push `trimmedWalkOn`.
     - In `buildUserPrompt`: right after `ScribeAnalyzer.section(heading.Roster, rosterLines)`, push `ScribeAnalyzer.section(heading.SceneEncounterNpcs, sceneEncounterNpcLines)` only when `sceneEncounterNpcLines.length > settings.Zero`.
   - **`knownNames` & `MISSPELLINGS` loop (`:1185-1208`):**
     - Populate `knownNames` via `PedantService.#addKnownName(knownNames, ..., stopTokenSet, includeTokens)` across:
       1. unmerged `state.subjects` (`includeTokens = subjectEntry.kind === ScribeCategory.SubjectKinds.Character`, for `label`, `name`, `aka`)
       2. `allCharacters` (`includeTokens = true`, for `name`, `aliases`)
       3. `allEncounterNpcs` (`includeTokens = true`, for `name`)
       4. `sceneState?.activeWalkOns ?? []` (non-handle trimmed strings, `includeTokens = true`)
     - In `parsedMisspellings` loop: reject when `subject === null || subject === undefined || !relevantSubjectIds.has(subject.id)`.

2. **`universe/worlds/tests/scribe.test.mjs`**
   - Update `BudgetSuite.ExpectedPedantSettings` (`:6584-6645`): `MentionStopTokens` (matching exact order), `KnownNameMaxTokenCount: 4`, `MisspellingDistanceRatio: 0.3`, `Heading.SceneEncounterNpcs: 'SCENE ENCOUNTER NPCS:'`.
   - Update `PedantGuardsSuite` (`:10192`): include `jeanLuc.id` in `presentIds`.
   - Update `PEDANT_SCOPING_CAP_SCRATCHPAD_SUITE` test (`:14610-14727`): assert absent unmentioned `Dorn` is excluded from both `SUBJECT ROSTER` and `LEDGER`, and `Dorran -> Dorn` yields `0` findings; verify capitalized `>= 5`-char distance-1 mention (`Garrik`) includes `Dorn` in `SUBJECT ROSTER` and flags `Garrik -> Dorn`.
   - Add dedicated break-it tests covering:
     1. Turn 61 replay (`Sergeant Orrin` active unfiled encounter NPC + absent `Oron`): `SUBJECT ROSTER` (sliced `Roster` -> `SceneEncounterNpcs`) excludes `Oron`, `SCENE ENCOUNTER NPCS:` (sliced `SceneEncounterNpcs` -> `Ledger`) includes `Sergeant Orrin | gate sergeant of Dadario's fort`, scripted `Orrin | S_Oron` produces `0` findings.
     2. Same-scene `Orrin` vs `Oron` (with `Oron` present alongside active/departed `Sergeant Orrin`): still `0` findings via token-level `knownNames` + `MisspellingDistanceRatio: 0.3`.
     3. Title stop-token & non-character / long-alias safety: `"sergeant"` is NOT whitelisted into `knownNames`, `"orrin"` IS whitelisted, `"The Broken Ward"` (`place`) and `> 4`-token prose aliases do NOT leak single tokens into `knownNames`.
     4. Preserved real typos: in-scene `Alaric -> Alric` (len `6`, dist `1`), in-scene `Valecraft -> Seraphina Valecrest` (len `9`, dist `2`), and absent `Garrik -> Lord-Marshal Garrick Dorn` (len `7`, dist `1`) all produce `FindingKind.NameMismatch`.
     5. Turn 38 (`Bran -> Bram Oakhart`, absent) and Turn 44 (`Wilders -> The Seven Raiders`, absent): excluded from `SUBJECT ROSTER` and yield `0` findings even if scripted.
     6. Already-filed encounter NPC (`Dadario`) is NOT duplicated under `SCENE ENCOUNTER NPCS:`, plain walk-on (non-handle) IS listed, and `SCENE ENCOUNTER NPCS:` is omitted when none are unfiled.

3. **`universe/worlds/docs/RP-TUNING-LEDGER.md`**
   - Add Tracked Improvement `#24` (Done 2026-12-14) documenting the Pedant scoped `SUBJECT ROSTER`, `SCENE ENCOUNTER NPCS:`, token-aware `knownNames`, and `MisspellingDistanceRatio: 0.3` tightening.

### Verification Gates
- `cd /var/www/demo_stuff/universe/worlds && node --test tests/scribe.test.mjs` (0 failures)
- `cd /var/www/demo_stuff && node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed` (exit 0, 0 hits)
- Orchestrator second diff check + adversarial review + real-log replay of Turn 61, Turn 38, Turn 44, Turn 27, and Turn 51.
