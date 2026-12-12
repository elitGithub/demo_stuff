# Regenerate Scene & Witness Retention, Unified Encounter NPC `remote` Presence, and Zeta Seeder Guard — Implementation Plan

Date: 2026-12-12
Spec: `docs/superpowers/specs/2026-12-12-regenerate-witnesses-remote-npcs-seeder-guard-design.md`
Scope: `universe/worlds`
Status: Approved by operator (2026-12-12) — Tasks 1–2 complete (Task 2 awaiting commit); Task 3 pending

## Code-Law & Verification Checklist (Applies to Every Task)

- Every touched JS/MJS file (including test files and test helpers) passes `.agents/skills/code-law-audit/scripts/audit-js-diff.mjs` with zero hits before reporting back.
- Tag-only JSDoc on every touched function/method (`@param` with `[optional]` brackets, `@return`/`@returns`, `@throws`), zero prose comments, braces always, no single-letter or `_` identifiers, no unused symbols/constants, no magic strings/numbers, no single-caller private helpers.
- One declaration per file; enums use TitleCase cases with `label()`.
- Tests use isolated databases only (in-memory SQLite or temp files removed in cleanup).
- Never modify unrelated files; never touch git write commands.

---

## Task 1 — Regenerate Scene & Witness Retention (Item 1) + Zeta Seeder Guard (Item 4)

### Files & Exact Signatures

1. **`src/store/SqliteStore.mjs`**
   - Add frozen keys/messages in `SqliteStore.Settings`:
     - `UserTurnUpdateKeys: Object.freeze(['sceneNumber', 'witnessIds', 'beatUpdates'])`
     - `BeatWitnessUpdateKeys: Object.freeze(['beatId', 'witnessIds'])`
     - `UserTurnUpdateMessages` (frozen error strings for invalid object/keys, invalid `sceneNumber`, non-empty `beatUpdates`, duplicate/missing/foreign `beatId`).
   - Extend `commitAssistantTurn({ campaignId, userTurnId, assistantTurn, assistantBeats, nextSceneState, spendIds, nextEncounterNpcs = null, sceneStateBefore = null, hooksBefore = null, nextHooks = null, userTurnUpdate = null })`:
     - Pre-transaction validation when `userTurnUpdate !== null`:
       - Plain object with exact keys `UserTurnUpdateKeys`.
       - `sceneNumber` positive integer (`>= 1`).
       - `witnessIds` validated with `#validateStringArray(userTurnUpdate.witnessIds, 'userTurnUpdate.witnessIds')`.
       - `beatUpdates` non-empty array of plain objects (`BeatWitnessUpdateKeys`) with unique non-empty `beatId` and validated `witnessIds`.
     - Inside transaction (after checking `latestRow.id === userTurnId && latestRow.role === TurnRole.User`):
       - Load existing beat IDs (`SELECT id FROM beats WHERE turn_id = ?`) and assert exact coverage (`beatUpdates.length === existingBeatIds.size` and every `beatId` exists on `userTurnId`, else `RangeError`).
       - Capture `priorWitnessSet = new Set(JSON.parse(latestRow.witness_ids_json))`.
       - `UPDATE turns SET scene_number = ?, witness_ids_json = ?, scene_state_after_json = ? WHERE id = ? AND campaign_id = ?` (using `JSON.stringify(normalizedNextSceneState)`).
       - For each `{ beatId, witnessIds }`: `UPDATE beats SET witness_ids_json = ? WHERE id = ? AND turn_id = ?`.
       - Compute `newlyAddedWitnessIds = validatedWitnessIds.filter((witnessId) => !priorWitnessSet.has(witnessId))`.
       - If `newlyAddedWitnessIds.length > 0`, rewind `brain_reads` strictly for newly added witnesses:
         `UPDATE brain_reads SET read_seq = ? WHERE campaign_id = ? AND read_seq >= ? AND character_id IN (SELECT value FROM json_each(?))`
         with `(Number(latestRow.seq) - 1, campaignId, Number(latestRow.seq), JSON.stringify(newlyAddedWitnessIds))`.
       - Keep `raw_text`, `mode`, `ooc_nudge`, `scene_state_before_json`, `encounter_npcs_before_json`, `hooks_before_json`, and beat `text`/`speaker_*` untouched.

2. **`src/engine/TurnEngine.mjs`**
   - Add private static helper `#sameStringSet(left, right)` (used across turn witnesses, beat witnesses, `presentIds`, and `remoteIds` — 4 callers).
   - Add private static helper `#hasScribeSceneAfterChanged(beforeSceneAfter, nextSceneState)` (Wait: single-caller private helper law! Inline directly inside `#executePipeline` or check if reused; do NOT create a single-caller private helper!).
   - In `#executePipeline`:
     - When `!isStandalone && existingUserTurn !== null`:
       - Compute `regenBeatUpdates = regenBeatEntries.map(({ beat, isAway }) => ({ beatId: beat.id, witnessIds: isAway ? [beat.characterId] : sceneUserWitnessIds }))`.
       - Compute `userTurnWitnessIds = this.#unionBeatWitnessIds({ beats: regenBeatUpdates })`.
       - Compute `userSceneOrWitnessesChanged`:
         - `existingUserTurn.sceneNumber !== nextState.sceneNumber`
         - OR `!TurnEngine.#sameStringSet(existingUserTurn.witnessIds, userTurnWitnessIds)`
         - OR `regenBeatEntries.some(({ beat }, beatIndex) => !TurnEngine.#sameStringSet(beat.witnessIds, regenBeatUpdates[beatIndex].witnessIds))`
         - OR `sceneAfterChanged` (comparing `existingUserTurn.sceneStateAfter` vs `nextState` on `location`, `day`, `timeLabel`, `sceneType`, plus `#sameStringSet` on `presentIds` and `remoteIds`).
       - Pass `{ userSceneOrWitnessesChanged, updatedUserTurnWitnessIds: userTurnWitnessIds }` into `beforeCommit(...)`.
       - Pass `userTurnUpdate: { sceneNumber: nextState.sceneNumber, witnessIds: userTurnWitnessIds, beatUpdates: regenBeatUpdates }` into `this.#store.commitAssistantTurn(...)`.
   - In `regenerateLastTurn`:
     - Update `beforeCommit` signature to `({ userSceneOrWitnessesChanged = false, updatedUserTurnWitnessIds = [] } = {})`:
       - Keep `deleteLastAssistantTurn` and `reportChangedTurns` for `assistantTurn` (`removed: true`).
       - If `!isStandalone && userSceneOrWitnessesChanged`:
         - Call `this.#store.reportChangedTurns(campaignId, { turns: [{ seq: userTurn.seq, witnessIds: [...new Set([...this.#unionBeatWitnessIds(userTurn), ...updatedUserTurnWitnessIds])] }], removed: false })`.
       - If `profile.runsScribe`:
         - When `!isStandalone && userSceneOrWitnessesChanged`:
           `this.#withdrawFromSavedBook(campaignId, [userTurn.id, assistantTurn.id], priorTurns, snapshot.allCharacters, snapshot.campaign)`.
         - Otherwise:
           `this.#withdrawFromSavedBook(campaignId, [assistantTurn.id], remainingTurns, snapshot.allCharacters, snapshot.campaign)`.

3. **`scripts/seed-from-export.mjs`**
   - Add frozen constants:
     - `MALFORMED_FACT_ID_LABEL_PATTERN = /^F\d+$/i`
     - `MALFORMED_SUBJECT_WARNING_PREFIX = 'Warning: found '`
     - `MALFORMED_SUBJECT_WARNING_MIDDLE = ' malformed kind:null fact-ID subject(s) imported unchanged: '`
     - `MALFORMED_SUBJECT_WARNING_SEPARATOR = ', '`
     - `MALFORMED_SUBJECT_WARNING_SUFFIX = '.\n'`
   - Add static method `ZetaSeeder.isMalformedFactIdSubject(subject, name)`:
     - Returns `Boolean(subject && subject.assumed === true && typeof name === 'string' && MALFORMED_FACT_ID_LABEL_PATTERN.test(name))`.
   - In `ZetaSeeder.parseExport(rawExport, options)`:
     - Collect `malformedSubjects = []`; when `ZetaSeeder.isMalformedFactIdSubject(subject, name)` is true, push `{ id: subject.id, label: name }` while STILL keeping the subject and all facts/threads unchanged.
     - Include `malformedSubjects` in the returned object from `parseExport`.
   - In `ZetaSeeder.run(options = {})`:
     - Accept optional `stderr = process.stderr` (defaulting to `process.stderr`).
     - When `parsedExport.malformedSubjects.length > 0` and `stderr !== null && typeof stderr.write === 'function'`, emit the single formatted warning line naming the count and each `id (label)` pair.
     - Keep the returned `summary` object keys and counts 100% identical to today (zero regression on `assert.deepEqual`).

### Task 1 Break-It Tests

- **`tests/store.test.mjs`**:
  - `commitAssistantTurn` with `userTurnUpdate` updates `turns.scene_number`, `turns.witness_ids_json`, `turns.scene_state_after_json`, and every beat's `witness_ids_json` while leaving `raw_text`, `beats.text`, `scene_state_before_json`, and `encounter_npcs_before_json` intact.
  - `commitAssistantTurn` rejects partial `beatUpdates`, duplicate `beatId`, or foreign `beatId` from another turn without mutating DB state.
  - `commitAssistantTurn` rewinds `brain_reads.read_seq` to `userTurn.seq - 1` ONLY for newly added `userTurn` witnesses whose `read_seq >= userTurn.seq`, leaving unchanged witnesses' `read_seq` intact.
- **`tests/engine.test.mjs`**:
  - Regenerating a turn where Director flips `sceneChanged: false -> true` (or location/presence changes) updates `userTurn.sceneNumber`, `userTurn.witnessIds`, `userTurn.sceneStateAfter`, and in-scene beat `witnessIds`, keeps an away `@Name:` beat scoped strictly to `[beat.characterId]`, marks Brain Rounds stale for affected witnesses, and withdraws+re-reads `userTurn.id` in Scribe.
  - Regenerating a turn where `sceneNumber`, `witnessIds`, and `sceneStateAfter` are unchanged leaves `userTurn.id` in `scribeLog.read` untouched (verifying zero redundant withdrawal).
- **`tests/seed.test.mjs`**:
  - Export containing `kind: null` subjects `F220` and `F226`, legitimate `kind: null` subject `Dara`, and typed `kind: 'item'` subject `F100`: `parseExport` flags ONLY `F220` and `F226` in `malformedSubjects`; `ZetaSeeder.run({ ..., dryRun: true, stderr })` writes one warning to `stderr` naming `F220` and `F226`, does not warn on `Dara` or `F100`, keeps `summary` keys and all entity counts identical, and leaves `stdout` untouched.

### Task 1 Verification Commands
- `node --test tests/store.test.mjs tests/engine.test.mjs tests/seed.test.mjs`
- `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs`

---

## Task 2 — Unified `encounter_npcs` `remote` Presence Tier: Backend, Engine & HTTP API (Item 2, Part 1)

### Files & Exact Signatures

1. **`src/store/enums/EncounterNpcPresence.mjs`** (new file)
   - Frozen enum following `HookStatus.mjs`:
     - `Active: 'active'` (`label()` -> `'In scene'`)
     - `Remote: 'remote'` (`label()` -> `'Remote'`)
     - `Departed: 'departed'` (`label()` -> `'Departed'`)
     - `AllValues: Object.freeze(['active', 'remote', 'departed'])`
     - `OrderRank: Object.freeze({ active: 2, remote: 1, departed: 0 })`
     - `isValid(value)`, `label(value)`, `fromName(text)`.

2. **`src/store/SchemaUpgrades.mjs`**
   - Bump latest version to `12` (`Latest: 12`).
   - Add v12 upgrade step:
     - If `!SchemaUpgrades.hasColumn(db, 'encounter_npcs', 'presence')`:
       - `ALTER TABLE encounter_npcs ADD COLUMN presence TEXT NOT NULL DEFAULT 'active' CHECK (presence IN ('active', 'remote', 'departed'))`
       - `UPDATE encounter_npcs SET presence = CASE WHEN active = 1 THEN 'active' ELSE 'departed' END`
     - `CREATE INDEX IF NOT EXISTS idx_encounter_npcs_campaign_presence ON encounter_npcs (campaign_id, presence, introduced_turn_seq, id)`

3. **`src/store/SqliteStore.mjs`**
   - Fresh DDL for `encounter_npcs` includes `presence TEXT NOT NULL DEFAULT 'active' CHECK (presence IN ('active', 'remote', 'departed'))` and `idx_encounter_npcs_campaign_presence`.
   - Add `'active'` and `'presence'` to `NpcCreateKeys`; add `'presence'` to `NpcUpdateKeys` and `WizardOpeningNpcKeys`.
   - Shared helper `#resolveNpcPresenceInput({ presence, active, defaultPresence })` (called by `#normalizeNpcCreateDto`, `updateEncounterNpc`, and `#validateEncounterNpcRows` — 3 callers):
     - Validates `presence` against `EncounterNpcPresence.isValid`, `active` as boolean, rejects conflicting pairs (`active !== (presence === EncounterNpcPresence.Active)`), falls back `active: true -> Active`, `active: false -> Departed`, or `defaultPresence`.
   - `#mapEncounterNpc(row)`: returns `presence: row.presence` and `active: row.presence === EncounterNpcPresence.Active`.
   - `#validateEncounterNpcRows`: accepts both v12 rows (`presence`) and pre-v12 snapshot rows (`active` only), outputting normalized `presence` + synchronized `active`.
   - `#replaceEncounterNpcsInTx` & `#insertEncounterNpcRow`: persist both `presence` and `active = presence === EncounterNpcPresence.Active ? 1 : 0`.
   - `listEncounterNpcs(campaignId, { active = null, presence = null, limit = 25, after = null } = {})`:
     - Rejects specifying both `active !== null && presence !== null` (`RangeError`).
     - Filters: `presence !== null` -> `presence = ?`; `active === true` -> `presence = 'active'`; `active === false` -> `presence = 'departed'`.
     - Orders by `CASE presence WHEN 'active' THEN 2 WHEN 'remote' THEN 1 ELSE 0 END DESC, introduced_turn_seq ASC, id ASC`.
     - Cursor keys: `Object.freeze(['presenceRank', 'introducedTurnSeq', 'id'])`; validates `presenceRank` against `'0'|'1'|'2'` and exact expected rank when filtered.
   - `listAllEncounterNpcs`: orders by the same `presence_rank DESC, introduced_turn_seq ASC, id ASC`.
   - `createEncounterNpc` / `updateEncounterNpc`: handle `presence` and legacy `active`, clearing `leftTurnSeq` on `Active`/`Remote` and setting `leftTurnSeq = maxSeq` on `Departed`.

4. **`src/http/Router.mjs`**
   - `GET /api/campaigns/:id/encounter-npcs`: accept `?presence=active|remote|departed` alongside `?active=1|0|true|false`; return `400` if invalid or if both `active` and `presence` are passed.
   - `POST /api/campaigns/:id/encounter-npcs` & `PATCH /api/campaigns/:id/encounter-npcs/:npcId`: already validate against `SqliteStore.Settings.NpcCreateKeys` / `NpcUpdateKeys` (now including `presence`).
   - `POST /api/campaigns/:id/generator/encounter-npcs` (`:3081`): filter non-departed (`npc.presence !== EncounterNpcPresence.Departed`) instead of `npc.active === true`.
   - `POST /api/campaigns/:id/turns/preview` (`:3268`): filter non-departed (`npc.presence !== EncounterNpcPresence.Departed`) so `@RemoteNpc:` resolves in preview.

5. **`src/engine/EncounterNpcRoster.mjs`**
   - Import `EncounterNpcPresence`.
   - Add private static `#presenceOf(npc)` (used across `applyPlan`, `#formatPresenceBlock`, `formatDepartedIndex`).
   - Update `applyPlan({ preNpcs, plan, sceneNumber, turnSeq, playerText })`:
     - Step 1 (`sceneChanged`): drop both `Active` and `Remote` to `Departed` unless in `stayHandleSet` (preserving `Active` or `Remote` for staying NPCs).
     - Step 2 (`npcReturns`): match `presence !== Active` (`Departed` or `Remote`) -> set `Active`, `active = true`, `leftTurnSeq = null`, add to `arrivedIds`, remove from `leftIds`/`remoteConnectedIds`.
     - Step 3 (`npcRemotes`): match existing NPC by handle (or unique name if handle empty) -> if already `Remote`, update mutable fields only; if `Active` or `Departed`, set `Remote`, `active = false`, `leftTurnSeq = null`, update mutable fields (Part H gate, `forceTimestamp: true`), add to `remoteConnectedIds`, remove from `leftIds`/`arrivedIds`.
     - Step 4 (`npcAdds`): `targetPresence = rawAdd.presence === EncounterNpcPresence.Remote ? EncounterNpcPresence.Remote : EncounterNpcPresence.Active`; preserve exact `createdThisTurnIds` semantics across Steps 1–5; transition `presence` and emit `arrivedIds` vs `remoteConnectedIds` cleanly.
     - Step 5 (`npcUpdates`): match non-departed (`Active` or `Remote`).
     - Step 6 (`npcLeaves`): match non-departed (`Active` or `Remote`) -> set `Departed`, `active = false`, `leftTurnSeq = turnSeq`, add to `leftIds`, delete from `arrivedIds` and `remoteConnectedIds`.
     - Return `Object.freeze({ nextNpcs, arrivedNpcs, remoteConnectedNpcs, leftNpcs, rejectedChanges })`.
   - Extract `#formatPresenceBlock({ npcs, targetPresence, openTag, closeTag, budget, usedTokens, includePrivatePersonality })` shared by `formatActiveBlock` and new `formatRemoteBlock({ npcs, budget, usedTokens = 0, includePrivatePersonality = true })` (`<remote_encounters>...</remote_encounters>`).
   - Update `formatDepartedIndex` to filter `#presenceOf(npc) === EncounterNpcPresence.Departed`.

6. **`src/engine/Director.mjs`**
   - Parse optional `presence="active|remote"` on `<npc_add>` (default `EncounterNpcPresence.Active`, never `Departed`).
   - Parse `<npc_remote handle="..." name="..." role="..." demeanor="..." status="..." manner="..." wants="..." limit="..."/>` (self-closing or paired) into `plan.npcRemotes`.
   - Render `<remote_encounters>` block in Director prompt alongside `<active_encounters>` and `<departed_encounters>` (budgeted).
   - Update Director glossary haystack (`:805`) to include both `Active` and `Remote` NPCs (`presence !== Departed`).
   - Update NPC tag contract, repair guidance strings (`SoloRepairGuidance`, `EnsembleRepairGuidance`), Solo Rules 2 & 3, Ensemble Rule 9, `BehaviouralPersonalityRule`, and `EnsembleWalkOnIntentRule` (preserving `PlaceNativeRuleFragment`, `NoExternalArrivalFragment`, and verbatim Solo Rule 7).

7. **`src/engine/Narrator.mjs`, `src/engine/CharacterBrain.mjs`, `src/engine/PlayerMessageReader.mjs`, `src/engine/CastNameMatcher.mjs`, `src/engine/TurnEngine.mjs`**
   - `Narrator`: add `remoteEncountersText = ''` option -> `<remote_encounters>` after `<active_encounters>`, and add unnumbered `RemoteEncountersRule` alongside `EpistemicRule` / `SoloSecretRule` / `EnsembleSecretRule` (leaving numbered rules 1–6 untouched).
   - `CharacterBrain`: add `remoteEncountersText = ''` option -> `<remote_encounters>` after `<active_encounters>` (observable-only via `includePrivatePersonality: false`).
   - `PlayerMessageReader.read` (`:142`): allow both `Active` and `Remote` (`presence !== Departed`, legacy `active !== false` fallback).
   - `CastNameMatcher.collectInSceneCastLabels` (`:153`): include both `Active` and `Remote` (`presence !== Departed`, legacy `active === true` fallback).
   - `TurnEngine`:
     - Pass non-departed NPCs to `PlayerMessageReader.read` (`:1653`).
     - Ensemble cast-alias guard filters `plan.npcRemotes` into `filteredNpcRemotes`, passing it to `rosterPlan` and `gatedPlanPayload`.
     - Keep `SceneGate` `encounterArrived` strictly for physical arrivals (exclude `presence === Remote` adds and `npcRemotes`).
     - Add `[Stage note]` line `Encounter NPCs on remote contact: ...` when `remoteConnectedEncounterNpcs.length > 0`, and treat it as narrator-worthy in `shouldRunNarrator`.
     - Keep `EnsembleQuietRoomNote` counting ONLY physically `Active` NPCs.
     - Include both `Active` and `Remote` NPCs in `#collectEncounterNpcHaystack`.
     - Wire budgeted `remoteEncountersText` into Solo Narrator, Ensemble Narrator, and Ensemble CharacterBrain (`#buildBudgetedScenePrompt`).

### Task 2 Break-It Tests

- Update schema-version assertions (`11 -> 12`) in `tests/solo-store.test.mjs`, `tests/story-drive-stage4-core.test.mjs`, `tests/stage5-hooks-lorebook-core.test.mjs`.
- Update `NpcReturnPhysicalFragment` assertion in `tests/solo-engine.test.mjs:6060` to match `<departed_encounters> or <remote_encounters>`.
- **`tests/store.test.mjs` / `tests/solo-store.test.mjs`**: v11 -> v12 migration backfill (`active=1 -> 'active'`, `active=0 -> 'departed'`), legacy pre-v12 `encounter_npcs_before_json` rollback/regenerate, `listEncounterNpcs` `presence` + legacy `active` filters + mutual-exclusion error + pagination cursor stability across `active`/`remote`/`departed`, `createEncounterNpc`/`updateEncounterNpc` `presence` transitions and conflicting `presence`+`active` rejection.
- **`tests/http.test.mjs`**: `GET /encounter-npcs?presence=remote`, `?active=true`, `?active=false`, 400 on conflicting `active`+`presence` or invalid `presence`, `POST`/`PATCH` with `presence`, `/turns/preview` matching `@RemoteNpc:`, `/generator/encounter-npcs` including remote NPCs in context.
- **`tests/solo-engine.test.mjs` & `tests/engine.test.mjs`**:
  - `Director.parsePlan` for `<npc_add presence="remote">`, `<npc_remote>`, invalid/omitted `presence` defaults to `active`.
  - `EncounterNpcRoster.applyPlan`: remote creation, `departed -> remote`, `active -> remote`, `remote -> active` via `<npc_return>`, `remote -> departed` via `<npc_leave>`, same-turn `<npc_remote>` + `<npc_leave>` cancels `remoteConnectedNpcs`, `<scene changed="yes">` drops `remote` unless `<npc_stay>` (which preserves `remote`), Part H personality gate on `<npc_remote>`, dedup across active/remote/departed.
  - Prompt wiring: `<remote_encounters>` in Director/Narrator (with personality) and Ensemble `CharacterBrain` (observable-only), `EnsembleQuietRoomNote` still fires with only a `remote` NPC in a private room, `SceneGate` `encounterArrived` stays `false` for remote-only contacts, Ensemble cast-alias guard blocks `<npc_remote>` hijacking cast members, `@RemoteNpc:` resolves to remote NPC.

### Task 2 Verification Commands
- `node --test tests/store.test.mjs tests/solo-store.test.mjs tests/story-drive-stage4-core.test.mjs tests/stage5-hooks-lorebook-core.test.mjs tests/solo-engine.test.mjs tests/engine.test.mjs tests/http.test.mjs`
- `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs`

---

## Task 3 — Unified `encounter_npcs` `remote` Presence Tier: Frontend UI (Item 2, Part 2) + Ledger Sync

### Files & Exact Signatures

*(Zero new files under `public/` — preserves `tests/ui.test.mjs` static allowlist.)*

1. **`public/api.mjs`**
   - Update `listEncounterNpcs(campaignId, { active = null, presence = null, limit = WorldsApi.EncounterNpcs.DefaultLimit, after = null, signal = null } = {})`: append `presence` param when non-null string.

2. **`public/app.mjs`**
   - `#loadEncounterNpcs(campaignId)`: fetch `presence: 'active'`, `presence: 'remote'`, and `presence: 'departed'` in parallel, passing `{ activePage, remotePage, pastPage }` to `InspectorDrawer`.
   - `onLoadMoreEncounterNpcs({ presence = null, active = null, after })`: load next page for `'active'`, `'remote'`, or `'departed'` and append to the matching bucket.
   - `#activeEncounterNpcs` & `#syncComposerSuggestions`: include both `active` and `remote` NPCs (`npc.presence === 'active' || npc.presence === 'remote'`, legacy `npc.active === true` fallback) so `@RemoteNpc:` appears in composer suggestions.

3. **`public/components/EncountersTab.mjs`**
   - Add `#remoteNpcs = { ...EncountersTab.#EmptyPage }` bucket and `remotePage` / `appendRemote` / `remote` loading support.
   - Render three sections:
     - **Active Encounter NPCs (`N`)** — actions: `Edit`, `Move to Remote`, `Mark Left`, `Delete`.
     - **Remote Encounter NPCs (`N`)** — actions: `Edit`, `Enter Scene`, `Mark Left`, `Delete`.
     - **Past / Left NPCs (`N`)** `<details>` — actions: `Re-enter Scene`, `Connect Remote`, `Delete`.
   - `setNpcsPages`: check both `this.#activeNpcs.items` and `this.#remoteNpcs.items` for `stillVisible` so inline editing a Remote NPC stays open across refreshes.
   - `applyLiveNpcs`: partition live SSE/turn NPCs into `active`, `remote`, and `departed` buckets (with legacy `active` boolean fallback).
   - Add NPC form: add Presence `<select>` (`In scene` = `'active'` / `Remote` = `'remote'`, default `'active'`) submitted as `presence`.
   - Replace `#toggleNpcActive` with `#updateNpcPresence(npc, nextPresence, returnFocusId)` sending `{ presence: nextPresence }`.

4. **`public/components/InspectorDrawer.mjs`**
   - Update `setEncounterNpcsPages`, `setEncountersLoading`, `setLiveActiveEncounterNpcs`, and Scene tab rendering to track both `active` and `remote` NPCs (`#liveEncounterNpcs` and `#liveRemoteEncounterNpcs`, or unified list tagging remote badges as `Name (Remote)` while keeping `Active Encounter NPCs (N)` count accurate).

5. **Ledgers (`docs/MAJOR-TASKS-LEDGER.md`, `docs/RP-TUNING-LEDGER.md`)**
   - Record completion of Items 1, 2, and 4 in `docs/MAJOR-TASKS-LEDGER.md` (move from Upcoming Major Tasks to Completed Foundations) and update `Last updated` header.

### Task 3 Break-It Tests

- **`tests/ui.test.mjs`**:
  - Update existing `GET /encounter-npcs` mock handlers (`:18802`, `:28676`, `:28988`) to respond to `?presence=active|remote|departed` as well as `?active=1|0`.
  - Add break-it UI tests:
    - `EncountersTab` renders Active, Remote, and Past sections with matching counts and Load More pagers.
    - Clicking `Move to Remote` on an Active NPC sends `PATCH { presence: 'remote' }`; clicking `Enter Scene` on a Remote NPC sends `PATCH { presence: 'active' }`; clicking `Connect Remote` on a Past NPC sends `PATCH { presence: 'remote' }`.
    - Inline-editing a Remote NPC stays open across `setNpcsPages` refresh.
    - Add NPC form submits `presence: 'remote'` when Remote is selected.
    - `WorldsApp` `@` composer autocomplete suggests Remote encounter NPCs alongside Active encounter NPCs, and `InspectorDrawer` Scene tab tags remote NPC badges clearly.
    - Static `public/` file allowlist audit passes unchanged.

### Task 3 Verification Commands
- `node --test tests/ui.test.mjs`
- Full suite sweep: `npm test` (or `node --test tests/*.test.mjs`)
- `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs`
