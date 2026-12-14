# Pedant Scoped Roster, Encounter NPC Awareness & Misspelling Distance Tightening

Date: 2026-12-14
Scope: `universe/worlds` (`src/scribe/PedantService.mjs`, `tests/scribe.test.mjs`, `docs/RP-TUNING-LEDGER.md`)

## Problem

Playtest logs from *Echoes of Eldoria* (`local/reply-logs/echoes-of-eldoria-4782dac5.jsonl`, `.jsonl.1`) show repeated false `NameMismatch` (`MISSPELLINGS`) findings despite commit `a35465f` tightening `LEDGER` fuzzy mention scoping:

- **Turn 38:** Ad-libbed guard `"Bran"` flagged as misspelling of absent `S15 | Bram Oakhart` (distance `1`).
- **Turn 44:** `"Wilders"` flagged as misspelling of absent `S21 | The Seven Raiders` (distance `2 <= floor(7 * 0.4)`).
- **Turn 61:** Director added `<npc_add handle="fort-sergeant" name="Sergeant Orrin" presence="active">`, Narrator and Seraphina used `"Sergeant Orrin"`, and Pedant (running before Scribe filed `Sergeant Orrin`) flagged `"Orrin"` as a misspelling of absent `S34 | Oron` (distance `2 <= floor(5 * 0.4)`).

Meanwhile, every confirmed real misspelling in the logs (`Alaric -> Alric` on Turn 27, distance `1`; `Valecraft -> Seraphina Valecrest` on Turn 51, distance `2`, length `9`) targeted an in-scene subject.

Three structural gaps in `PedantService.mjs` cause these false positives:

1. **Unfiled `encounter_npcs` are invisible to Pedant:** `SUBJECT ROSTER` only lists `state.subjects` (`:816-818`), and `knownNames` (`:1185-1199`) omits `encounter_npcs` and `sceneState.activeWalkOns` completely. Even if `"Sergeant Orrin"` were added as a full string, `knownNames` only matches whole normalized strings and not individual non-title name tokens (`"orrin"`).
2. **`SUBJECT ROSTER` and `MISSPELLINGS` are unscoped:** `a35465f` scoped `LEDGER` via `relevantSubjectIds`, but kept `SUBJECT ROSTER` full and did not check `relevantSubjectIds` in the `MISSPELLINGS` guard (`:1201-1207`). Absent background subjects from dozens of turns earlier stay in `SUBJECT ROSTER` as false-match bait.
3. **Loose short-name Levenshtein ratio:** `MisspellingDistanceRatio: 0.4` allows `2` edits on `5`-letter names (`floor(5 * 0.4) = 2`), letting unrelated short names like `Orrin` vs `Oron` pass.

## Decision

Operator selected **Option A** (full structural fix across all three gaps):

1. Expose unfiled active/remote `encounter_npcs` to Pedant in the prompt and guard against all `encounter_npcs` (plus non-title name tokens) in `knownNames`.
2. Scope `SUBJECT ROSTER` and `MISSPELLINGS` validation to `relevantSubjectIds`.
3. Tighten `MisspellingDistanceRatio` from `0.4` to `0.3`.

## Detailed Design

### 1. Constants & Prompt (`src/scribe/PedantService.mjs`)

1. **`PedantService.Settings`:**
   - Update `MisspellingDistanceRatio`: `0.3` (was `0.4`).
     - Effective `maxAllowed = Math.max(1, Math.min(3, Math.floor(maxLength * 0.3)))`:
       - `maxLength` `3..6` -> `1` (blocks `Orrin` vs `Oron` [len `5`, dist `2`] and `Dorran` vs `Dorn` [len `6`, dist `2`]; keeps `Alaric` vs `Alric` [len `6`, dist `1`], `Ozwin` vs `Oswin` [len `5`, dist `1`], `Garrik` vs `Garrick` [len `7`, dist `1`]).
       - `maxLength` `7..9` -> `2` (keeps `Valecraft` vs `Valecrest` [len `9`, dist `2`] and `Sarafina` vs `Seraphina` [len `9`, dist `2`]).
       - `maxLength` `10+` -> `3` (capped by `MisspellingMaxDistanceCap: 3`).
   - Add `KnownNameMaxTokenCount: 4` (maximum word-token count of a name/alias eligible for individual token extraction into `knownNames`, preventing prose aliases like `"Frost Stormcrown, the name he gives strangers..."` from leaking common words into `knownNames`).
   - Extend `MentionStopTokens` with common military/social/role prefixes that appear on walk-on NPC names so standalone titles are neither fuzzy-matched nor whitelisted in `knownNames`:
     `'sergeant'`, `'corporal'`, `'lieutenant'`, `'general'`, `'guard'`, `'guards'`, `'watchman'`, `'officer'`, `'chief'`, `'doctor'`, `'brother'`, `'sister'`, `'father'`, `'mother'`, `'old'`, `'young'`.
   - Add `Heading.SceneEncounterNpcs: 'SCENE ENCOUNTER NPCS:'` to `PedantService.Settings.Heading`.

2. **`PedantService.Prompt` (Rule 6):**
   - Extend Rule 6 while preserving the existing substring (`must NOT already appear as any subject name or alias in SUBJECT ROSTER`):
     `'6. Judge from context whether a name in the REPLY is a misspelling of a known subject. The written spelling must appear verbatim in the REPLY, must NOT already appear as any subject name or alias in SUBJECT ROSTER or as an established name in SCENE ENCOUNTER NPCS, and must map to the roster ID of the subject whose name was actually misspelled—never the speaker addressing them. Give the written name and intended roster ID, one pair per line.'`

### 2. Encounter NPC Collection & Prompt Section (`PedantService.checkTurn`)

1. **Preserve full and active encounter NPC lists:**
   - Replace the single filtered fetch at `:623-627` with:
     - `allEncounterNpcs`: `typeof this.#store.listAllEncounterNpcs === defaults.FunctionType ? this.#store.listAllEncounterNpcs(campaignId) : []`
     - `activeEncounterNpcs`: `allEncounterNpcs.filter((npc) => npc.presence === EncounterNpcPresence.Active || npc.presence === EncounterNpcPresence.Remote)`
   - Existing `relevantSubjectIds` matching against `activeEncounterNpcs` (`:684-697`) stays unchanged.
   - Build `encounterHandleSet = new Set()`: for each `npc` of `allEncounterNpcs`, if `typeof npc.handle === defaults.StringType`, compute `const trimmedHandle = npc.handle.trim()`; if `trimmedHandle.length > settings.Zero`, add `trimmedHandle.toLowerCase()`.

2. **Build `sceneEncounterNpcLines` for the prompt:**
   - Maintain `seenEncounterNames = new Set()` keyed by `ScribeText.normaliseName(...)`.
   - Iterate `activeEncounterNpcs`:
     - Require `typeof npc.name === defaults.StringType`; compute `const trimmedName = npc.name.trim()`; skip if `trimmedName.length === settings.Zero`.
     - Skip if `this.#findSubject(state, trimmedName) !== null` (already in `SUBJECT ROSTER` via `relevantSubjectIds`).
     - Compute `const normalizedName = ScribeText.normaliseName(trimmedName)`; skip if `normalizedName.length === settings.Zero || seenEncounterNames.has(normalizedName)`; add `normalizedName` to `seenEncounterNames`.
     - Check role via `typeof npc.role === defaults.StringType && npc.role.trim().length > settings.Zero`; when present, format `${trimmedName}${PedantService.#Parse.PipeJoin}${npc.role.trim()}` (reusing `#Parse.PipeJoin`, no inline `' | '` literal), else `trimmedName`.
   - Also iterate `sceneState?.activeWalkOns ?? []`:
     - Require `typeof walkOnEntry === defaults.StringType`; compute `const trimmedWalkOn = walkOnEntry.trim()`; skip if `trimmedWalkOn.length === settings.Zero`.
     - Skip if `encounterHandleSet.has(trimmedWalkOn.toLowerCase())` (already covered via `activeEncounterNpcs`), if `this.#findSubject(state, trimmedWalkOn) !== null`, or if `seenEncounterNames` already contains `ScribeText.normaliseName(trimmedWalkOn)` (or normalized length is `0`).
     - Add normalized name to `seenEncounterNames` and push `trimmedWalkOn`.
   - In `buildUserPrompt(recentSlice, sinceSlice)`:
     - Immediately after `ScribeAnalyzer.section(heading.Roster, rosterLines)`, push `ScribeAnalyzer.section(heading.SceneEncounterNpcs, sceneEncounterNpcLines)` **only when `sceneEncounterNpcLines.length > settings.Zero`**.
     - This keeps the section mandatory (inside `buildUserPrompt([], [])` budget check) when unfiled encounter NPCs are active, and completely omitted when none exist.

### 3. Scoped `SUBJECT ROSTER` & `MISSPELLINGS` Guard (`PedantService.checkTurn`)

1. **Scoped `SUBJECT ROSTER` (`:816-818`):**
   - Filter `rosterLines` to `subject.mergedInto === null && relevantSubjectIds.has(subject.id)`.
   - `relevantSubjectIds` already includes:
     - Player character & player subject
     - Turn speakers
     - Present and remote cast (`sceneState.presentIds`, `sceneState.remoteIds`)
     - Active walk-ons & active/remote encounter NPCs that match existing Scribe subjects
     - Any subject matched by exact phrase, exact token (`>= 4` chars, non-stop), or capitalized `>= 5`-char distance-1 fuzzy mention across the preceding `3` turns + current turn + `sceneState.location`.
   - Note: `LEDGER` (`ledgerFacts`) continues to include `unknownPairs` hidden facts even when the fact owner is absent, so secret-leak detection is unaffected.

2. **Scoped `MISSPELLINGS` subject check (`:1201-1207`):**
   - Reject any parsed misspelling row whose resolved `subject` is not in `relevantSubjectIds` (`!relevantSubjectIds.has(subject.id)`).

3. **Token-aware `knownNames` (`:1185-1200`):**
   - Extract a private static helper `PedantService.#addKnownName(knownNames, rawName, stopTokenSet, includeTokens)` (plain boolean `includeTokens`, tag-only JSDoc `@param`/`@returns`, using `PedantService.#Defaults.StringType`, reused across all four sources — subjects, characters, encounter NPCs, walk-ons):
     - Ignore `typeof rawName !== defaults.StringType` or blank strings.
     - Always add `ScribeText.normaliseName(rawName)` if non-empty.
     - If `includeTokens` is `true`:
       - Strip any parenthetical disambiguator via `ScribeLogCore.name(rawName)` so words inside `(...)` (e.g. `"(Tamsin's uncle)"` or `"(Frost's household)"`) never enter `knownNames`.
       - Normalize the stripped name via `ScribeText.normaliseName(...)`, split on `settings.TokenSplitPattern`, filter non-empty tokens.
       - If the token list length is `> settings.Zero` and `<= settings.KnownNameMaxTokenCount` (`4`), add each token with `token.length >= settings.MisspellingMinLength` (`3`) and `!stopTokenSet.has(token)`.
   - Populate `knownNames`:
     - Unmerged `state.subjects`:
       - `const includeTokens = subjectEntry.kind === ScribeCategory.SubjectKinds.Character;`
       - Call `#addKnownName` on `subjectEntry.label`, `subjectEntry.name`, and each `subjectEntry.aka`.
       - (Places and groups still add their full normalized names/aliases, without adding generic place/group words like `"broken"`, `"three"`, or `"red"` as standalone tokens.)
     - `allCharacters` (includes archived characters):
       - Call `#addKnownName` with `includeTokens = true` on `character.name` and each `character.aliases`.
     - `allEncounterNpcs` (includes `Active`, `Remote`, and `Departed`):
       - Call `#addKnownName` with `includeTokens = true` on `npc.name`.
     - `sceneState?.activeWalkOns ?? []`:
       - For each `walkOnEntry` where `typeof walkOnEntry === defaults.StringType`, compute `const trimmedWalkOn = walkOnEntry.trim()`; if `trimmedWalkOn.length > settings.Zero && !encounterHandleSet.has(trimmedWalkOn.toLowerCase())`, call `#addKnownName` with `includeTokens = true`.

4. **Check against all real logged cases:**
   - **Turn 61 (`Orrin -> S34 | Oron`):** Blocked at three layers — `Sergeant Orrin` is in `SCENE ENCOUNTER NPCS`, `"orrin"` is in `knownNames`, `S34 | Oron` is excluded from `relevantSubjectIds`/`SUBJECT ROSTER`, AND `distance("orrin", "oron") = 2 > floor(5 * 0.3) = 1`.
   - **Turn 38 (`Bran -> S15 | Bram Oakhart`):** Blocked — `S15 | Bram Oakhart` is absent and `"Bran"` is `4` chars (`< FuzzyMentionMinLength: 5`), so `S15` is excluded from `relevantSubjectIds`/`SUBJECT ROSTER`.
   - **Turn 44 (`Wilders -> S21 | The Seven Raiders`):** Blocked — `S21` is absent and `distance("wilders", "raiders") = 2 > FuzzyMentionMaxDistance (1)`, so `S21` is excluded from `relevantSubjectIds`/`SUBJECT ROSTER`.
   - **Turn 27 (`Alaric -> S23 | Alric`):** Caught — `Alric` is in-scene (`relevantSubjectIds`), `"alaric"` is not in `knownNames`, `distance("alaric", "alric") = 1 <= floor(6 * 0.3) = 1`.
   - **Turn 51 (`Valecraft -> S2 | Seraphina Valecrest`):** Caught — `Seraphina Valecrest` is in-scene (`relevantSubjectIds`), `"valecraft"` is not in `knownNames`, `distance("valecraft", "valecrest") = 2 <= floor(9 * 0.3) = 2`.
   - **Absent cast typo (`Garrik -> Lord-Marshal Garrick Dorn`):** Caught — capitalized `6`-char token `"Garrik"` is distance `1` from `"garrick"`, pulling `Dorn` into `relevantSubjectIds`/`SUBJECT ROSTER`, and `distance("garrik", "garrick") = 1 <= floor(7 * 0.3) = 2`.

## Affected Existing Tests & New Regression Tests (`tests/scribe.test.mjs`)

1. **Existing tests updated to match the new contract:**
   - `BudgetSuite.ExpectedPedantSettings` (`:6584`, `:8182`): update `MisspellingDistanceRatio: 0.3`, append new `MentionStopTokens` in identical element order to `PedantService.Settings.MentionStopTokens`, and add `KnownNameMaxTokenCount: 4` and `Heading.SceneEncounterNpcs: 'SCENE ENCOUNTER NPCS:'`.
   - `PedantGuardsSuite` (`:10077-10235`): include `jeanLuc.id` in `presentIds` so `"Luk" -> Jean-Luc` (a `3`-char typo on a `"here"` character) exercises an in-scene short-token misspelling rather than an absent unmentioned `3`-char subject; `"Tamsins"` and `"uncle"` remain rejected because `#addKnownName` strips `"(Tamsin's uncle)"` via `ScribeLogCore.name`.
   - `PEDANT_SCOPING_CAP_SCRATCHPAD_SUITE` (`:14610-14727`): update test title and assertions from "keeping SUBJECT ROSTER full and flagging Dorran -> Dorn" to verify:
     - absent unmentioned `Dorn` is excluded from BOTH `LEDGER` and `SUBJECT ROSTER`, and `Dorran -> Dorn` (absent + `2` edits on `4`-char name) produces `0` findings;
     - capitalized `>= 5`-char distance-1 mention (`Garrik`) DOES include `Dorn` in `SUBJECT ROSTER` and flags `Garrik -> Dorn`.

2. **New break-it regression tests (`tests/scribe.test.mjs`):**
   - **Turn 61 replay (`Sergeant Orrin` vs `Oron`):** Active `<npc_add>` `Sergeant Orrin` (unfiled in Scribe) + absent `Oron` in book -> slice `Heading.Roster` -> `Heading.SceneEncounterNpcs` (asserting `Oron` is absent) and `Heading.SceneEncounterNpcs` -> `Heading.Ledger` (asserting `Sergeant Orrin` with role is present), and even if a scripted Pedant response returns `Orrin | S_Oron`, `checkTurn()` drops it (`0` findings).
   - **Same-scene `Orrin` vs `Oron` guard:** Even if `Oron` IS present in-scene alongside active/departed encounter NPC `Sergeant Orrin`, `"Orrin" -> Oron` is still blocked by both token-level `knownNames` (`"orrin"`) and `MisspellingDistanceRatio: 0.3` (`distance 2 > 1`).
   - **Title stop-token safety:** Active encounter NPC `Sergeant Orrin` does NOT add `"sergeant"` to `knownNames`, while `"orrin"` IS added; prose alias `> 4` tokens and place/group subjects (`"The Broken Ward"`) do NOT pollute single-token `knownNames`.
   - **Real typos still caught:** In-scene `Alaric -> Alric` (len `6`, dist `1`), in-scene `Valecraft -> Seraphina Valecrest` (with Seraphina in `presentIds`, len `9`, dist `2`), and absent `Garrik -> Lord-Marshal Garrick Dorn` (len `7`, dist `1`) all still produce `FindingKind.NameMismatch`.
   - **Turn 38 & Turn 44 regressions:** Absent `Bram Oakhart` with `"Bran"` (len `4`) and absent `The Seven Raiders` with `"Wilders"` (dist `2`) are excluded from `SUBJECT ROSTER` and produce `0` findings even if scripted by the model.
   - **Unfiled walk-on & deduplication:** Already-filed encounter NPC (`Dadario`) is NOT duplicated under `SCENE ENCOUNTER NPCS:`, and `SCENE ENCOUNTER NPCS:` is omitted completely when no unfiled encounter NPCs/walk-ons exist.

## Ledger Update

- Update `docs/RP-TUNING-LEDGER.md` to record this Pedant scoping & encounter-NPC misspelling fix once shipped.
