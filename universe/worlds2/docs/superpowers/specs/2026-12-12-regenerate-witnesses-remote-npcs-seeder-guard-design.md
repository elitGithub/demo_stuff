# Regenerate Scene & Witness Retention, Unified Encounter NPC `remote` Presence, and Zeta Seeder Guard Design Spec

Date: 2026-12-12
Scope: `universe/worlds`
Status: Approved by operator (2026-12-12)

## Summary

Three focused items from `docs/MAJOR-TASKS-LEDGER.md` packaged in one cohesive spec:

1. **Item 1 — Regenerate Scene & Witness Retention:** When regenerating a normal turn pair (`TurnEngine.regenerateLastTurn`), atomically update the existing player `userTurn`'s `scene_number`, its beats' `witness_ids_json`, `turns.witness_ids_json`, Brain Round staleness, and (only when scene or witnesses actually changed) Scribe book withdrawal so Regenerate matches fresh-Send scene/witness semantics.
2. **Item 2 — Unified `encounter_npcs` `remote` Presence Tier:** Upgrade `encounter_npcs` across **both Solo and Ensemble** from a 2-state `active` boolean to a schema-v12 table-backed `presence` enum (`active` | `remote` | `departed`, designed for future states), with dedicated `<npc_remote>` Director protocol, `<remote_encounters>` prompt block, scene-change drop unless `<npc_stay>`, API/store pagination, and Inspector UI controls.
3. **Item 4 — Zeta Seeder Malformed-Subject Guard:** Detect column-shifted `assumed` (`kind: null`) fact-ID subjects (`/^F\d+$/i`, e.g. `F220`–`F226`) in `scripts/seed-from-export.mjs` and emit a clear warning to `stderr` while still importing them unchanged so existing counts stay intact.

---

## Locked Operator Rulings (2026-12-12)

| Fork | Question | Decision |
|---|---|---|
| F1 (Item 2) | Scope for `encounter_npcs` `remote` presence tier | **Unified (Solo & Ensemble) with table column support:** Add `presence` column to `encounter_npcs` (`active` \| `remote` \| `departed`), backed by a frozen enum so additional presence states can be added later cleanly. |
| F2 (Item 2) | Behavior of `remote` NPCs on `<scene changed="yes">` | **Drop to `departed` unless `<npc_stay>` carries them over** (matching physical `active` NPCs). |
| F3 (Item 2) | Director XML protocol & prompt block | **Dedicated `<npc_remote>` tag + optional `presence="remote"` on `<npc_add>` + separate `<remote_encounters>` prompt block.** `<npc_return>` brings `departed` or `remote` physically into `active`; `<npc_leave>` moves `active` or `remote` to `departed`. |
| F4 (Item 1) | Scribe handling when Regenerate changes user turn scene or witnesses | **Withdraw & re-read `userTurn.id` in Scribe ONLY when `sceneNumber` or `witnessIds` actually changed.** If neither changed, leave `userTurn.id` untouched in Scribe. |
| F5 (Item 4) | Seeder action on malformed `kind: null` fact-ID subjects | **Warn to `stderr` only — still import unchanged** so existing counts remain intact. |

---

## Anti-Goals (A Build That Does Any of These Fails)

- Rewriting or deleting `userTurn.rawText`, `userTurn.beats[].text`, `userTurn.mode`, `userTurn.oocNudge`, or `userTurn.sceneStateBefore` during Regenerate.
- Dropping away `@Name:` beats' single-character `[beat.characterId]` witness isolation during Regenerate (an away beat must keep `[beat.characterId]`, never expand to `sceneUserWitnessIds`).
- Withdrawing `userTurn.id` from Scribe during Regenerate when neither `userTurn.sceneNumber` nor any of `userTurn`'s witness lists changed.
- Treating a `remote` encounter NPC as physically present in the room (`active === true`, included in `<active_encounters>`, or suppressing `EnsembleQuietRoomNote`).
- Breaking rollback/regenerate of pre-v12 turns whose `encounter_npcs_before_json` snapshots contain `active: boolean` without a `presence` property.
- Breaking legacy API callers passing `?active=true` / `?active=false` or `{ active: boolean }` when `presence` is omitted.
- Letting Ensemble `<npc_remote>` or `<npc_add presence="remote">` create or hijack a named cast member (cast members use `<remote>`).
- Filtering out or changing dry-run/seed counts for malformed `kind: null` fact-ID subjects in `scripts/seed-from-export.mjs`, or falsely warning on legitimate `assumed` (`kind: null`) subjects such as `Dara`.

---

## Part A — Regenerate Scene & Witness Retention (Item 1)

### A.1 `SqliteStore.commitAssistantTurn` (`src/store/SqliteStore.mjs`)

Extend `commitAssistantTurn` options with optional `userTurnUpdate = null`:

```js
commitAssistantTurn({
  campaignId,
  userTurnId,
  assistantTurn,
  assistantBeats,
  nextSceneState,
  spendIds,
  nextEncounterNpcs = null,
  sceneStateBefore = null,
  hooksBefore = null,
  nextHooks = null,
  userTurnUpdate = null,
})
```

Validation (before opening the transaction):
- When `userTurnUpdate !== null`:
  - Assert plain object with exact allowed keys (`sceneNumber`, `witnessIds`, `beatUpdates`).
  - `sceneNumber`: positive integer (`Number.isInteger(sceneNumber) && sceneNumber >= 1`), else `RangeError`.
  - `witnessIds`: validated via `this.#validateStringArray(userTurnUpdate.witnessIds, 'userTurnUpdate.witnessIds')`.
  - `beatUpdates`: non-empty array of plain objects with exact keys (`beatId`, `witnessIds`), where `beatId` is a non-empty unique string and `witnessIds` is validated via `this.#validateStringArray`.

Transaction execution (after confirming `latestRow.id === userTurnId && latestRow.role === TurnRole.User`):
- Query existing beat IDs for `userTurnId`: `SELECT id FROM beats WHERE turn_id = ?`.
- Assert `beatUpdates.length === existingBeatIds.size` and every `beatUpdate.beatId` is in `existingBeatIds`; otherwise throw `RangeError('userTurnUpdate.beatUpdates must cover every beat of the target user turn.')`.
- Execute:
  - `UPDATE turns SET scene_number = ?, witness_ids_json = ?, scene_state_after_json = ? WHERE id = ? AND campaign_id = ?` (using `JSON.stringify(normalizedNextSceneState)` so `userTurn.sceneStateAfter` stays in sync with `assistantTurn` just like `commitTurnPair`, ensuring `ScribeService.synthesizeSceneOperations` reads the regenerated scene state).
  - For each `beatUpdate`: `UPDATE beats SET witness_ids_json = ? WHERE id = ? AND turn_id = ?`
- If any witness ID was newly added to `userTurn` compared to its prior `witness_ids_json` (`newlyAddedWitnessIds`), rewind `brain_reads.read_seq` for ONLY those newly added character IDs where `read_seq >= userTurn.seq` back to `userTurn.seq - 1` so their next Character Brain round reads the newly witnessed player turn.
- All other columns on the user turn (`raw_text`, `mode`, `ooc_nudge`, `scene_state_before_json`, `encounter_npcs_before_json`, `hooks_before_json`, and beat `text`/`speaker_*`) stay untouched (preserving delete/rollback baselines; Inspector edits continue to live on `assistantTurn.scene_state_before_json`).

### A.2 `TurnEngine.#executePipeline` & `TurnEngine.regenerateLastTurn` (`src/engine/TurnEngine.mjs`)

1. **Compute updated user-turn witnesses in `#executePipeline` when `!isStandalone && existingUserTurn !== null`:**
   - Using the already-computed `nextState.sceneNumber`, `sceneUserWitnessIds`, and `regenBeatEntries` (`{ beat, isAway }`):
     - Build `regenBeatUpdates = regenBeatEntries.map(({ beat, isAway }) => ({ beatId: beat.id, witnessIds: isAway ? [beat.characterId] : sceneUserWitnessIds }))`.
     - Compute `userTurnWitnessIds = this.#unionBeatWitnessIds({ beats: regenBeatUpdates })`.
   - Detect actual change (`userSceneOrWitnessesChanged`) using a small private static helper `#sameStringSet(left, right)`:
     - `sceneChanged`: `existingUserTurn.sceneNumber !== nextState.sceneNumber`.
     - `turnWitnessesChanged`: `!TurnEngine.#sameStringSet(existingUserTurn.witnessIds, userTurnWitnessIds)`.
     - `beatWitnessesChanged`: `regenBeatEntries.some(({ beat }, index) => !TurnEngine.#sameStringSet(beat.witnessIds, regenBeatUpdates[index].witnessIds))`.
     - `sceneAfterChanged`: compare `existingUserTurn.sceneStateAfter` vs `nextState` across the scene fields `ScribeService.synthesizeSceneOperations` reads (`location`, `day`, `timeLabel`, `sceneType`, plus set-equality on `presentIds` and `remoteIds`).
     - `userSceneOrWitnessesChanged = sceneChanged || turnWitnessesChanged || beatWitnessesChanged || sceneAfterChanged`.
   - Note on `previewState`: before Director runs, `regenerateLastTurn` continues to withdraw only `[assistantTurn.id]` from `previewLog` because whether `userTurn` changes is only known after Director + `SceneGate` finish; once known, `beforeCommit` withdraws `[userTurn.id, assistantTurn.id]` atomically if `userSceneOrWitnessesChanged` is true.
2. **Pass metadata into `beforeCommit` inside the commit transaction:**
   - Call `beforeCommit({ userSceneOrWitnessesChanged, updatedUserTurnWitnessIds: userTurnWitnessIds })` instead of `beforeCommit()`.
   - In `regenerateLastTurn`'s `beforeCommit` callback:
     - Delete the old assistant turn (`deleteLastAssistantTurn`) for non-standalone regenerates (unchanged).
     - Call `reportChangedTurns(campaignId, { turns: [{ seq: assistantTurn.seq, witnessIds: this.#unionBeatWitnessIds(assistantTurn) }], removed: true })` (unchanged).
     - If `!isStandalone && userSceneOrWitnessesChanged`:
       - Compute union of prior and updated user-turn witnesses:
         `const affectedUserWitnessIds = [...new Set([...this.#unionBeatWitnessIds(userTurn), ...updatedUserTurnWitnessIds])]`.
       - Call `reportChangedTurns(campaignId, { turns: [{ seq: userTurn.seq, witnessIds: affectedUserWitnessIds }], removed: false })` so any open/stale Character Brain rounds covering `userTurn.seq` for old or new witnesses are invalidated without treating `userTurn` as deleted.
     - If `profile.runsScribe`:
       - If `!isStandalone && userSceneOrWitnessesChanged`:
         call `this.#withdrawFromSavedBook(campaignId, [userTurn.id, assistantTurn.id], priorTurns, snapshot.allCharacters, snapshot.campaign)` so Scribe rolls back `userTurn.id` as well as `assistantTurn.id` and re-reads the user turn under its updated `sceneNumber` and `witnessIds` during post-turn Scribe sync.
       - Otherwise:
         keep existing `this.#withdrawFromSavedBook(campaignId, [assistantTurn.id], remainingTurns, snapshot.allCharacters, snapshot.campaign)` (zero extra Scribe work).
3. **Pass `userTurnUpdate` to `commitAssistantTurn`:**
   - Whenever `existingUserTurn !== null`, pass:
     ```js
     userTurnUpdate: {
       sceneNumber: nextState.sceneNumber,
       witnessIds: userTurnWitnessIds,
       beatUpdates: regenBeatUpdates,
     }
     ```
   - `this.#store.getTurn(campaign.id, existingUserTurn.id)` immediately returns the updated `userTurn` (with the new `sceneNumber` and `witnessIds`), which is emitted in `Event.Committed` and passed to post-turn Scribe/Pedant bookkeeping.

---

## Part B — Unified `encounter_npcs` `remote` Presence Tier (Item 2)

### B.1 Enum: `src/store/enums/EncounterNpcPresence.mjs`

Create one frozen enum file following `HookStatus.mjs` conventions:
- Cases (TitleCase):
  - `Active: 'active'` -> `label()` returns `'In scene'`
  - `Remote: 'remote'` -> `label()` returns `'Remote'`
  - `Departed: 'departed'` -> `label()` returns `'Departed'`
- `AllValues: Object.freeze(['active', 'remote', 'departed'])`
- `OrderRank: Object.freeze({ active: 2, remote: 1, departed: 0 })` (used for deterministic DB/cursor ordering: in-scene first, remote second, departed last; easy to extend if new states are added later).
- Methods: `isValid(value)`, `label(value)`, `fromName(text)`.

### B.2 Schema Migration v12 & `SqliteStore` (`src/store/SchemaUpgrades.mjs`, `src/store/SqliteStore.mjs`)

1. **Schema version bump (`11 -> 12`):**
   - Fresh DDL for `encounter_npcs` includes:
     `presence TEXT NOT NULL DEFAULT 'active' CHECK (presence IN ('active', 'remote', 'departed'))`
     and index `idx_encounter_npcs_campaign_presence ON encounter_npcs (campaign_id, presence, introduced_turn_seq, id)`.
   - `SchemaUpgrades` v12 `apply(db)`:
     - If `!SchemaUpgrades.hasColumn(db, 'encounter_npcs', 'presence')`:
       - `ALTER TABLE encounter_npcs ADD COLUMN presence TEXT NOT NULL DEFAULT 'active' CHECK (presence IN ('active', 'remote', 'departed'))`
       - `UPDATE encounter_npcs SET presence = CASE WHEN active = 1 THEN 'active' ELSE 'departed' END`
     - `CREATE INDEX IF NOT EXISTS idx_encounter_npcs_campaign_presence ON encounter_npcs (campaign_id, presence, introduced_turn_seq, id)`
   - The `active` INTEGER column remains synchronized on every write (`active = presence === 'active' ? 1 : 0`) so physical-presence queries and older diagnostics stay consistent.

2. **DTO & Snapshot Normalization (`SqliteStore`):**
   - `#mapEncounterNpc(row)` returns:
     - `presence: row.presence` (`'active' | 'remote' | 'departed'`)
     - `active: row.presence === EncounterNpcPresence.Active` (strictly `true` only for physically in-scene NPCs; `false` for `remote` and `departed`).
   - `#validateEncounterNpcRows(npcRows, fieldName)` (used by live writes AND rollback/regenerate of historical `encounter_npcs_before_json` snapshots):
     - If `rawNpc.presence !== undefined`: validate `EncounterNpcPresence.isValid(rawNpc.presence)` (else `RangeError`). If `rawNpc.active !== undefined`, validate `typeof rawNpc.active === 'boolean'` and require `rawNpc.active === (rawNpc.presence === EncounterNpcPresence.Active)` (else `RangeError`).
     - If `rawNpc.presence === undefined` (pre-v12 snapshot compatibility): require `typeof rawNpc.active === 'boolean'` (else `TypeError`) and infer `presence = rawNpc.active ? EncounterNpcPresence.Active : EncounterNpcPresence.Departed`.
     - Output object always contains both `presence` and `active: presence === EncounterNpcPresence.Active`.
   - `#replaceEncounterNpcsInTx` writes both `presence` and `active` (`presence === 'active' ? 1 : 0`).

3. **Store Query & CRUD Methods (`SqliteStore`):**
   - Add both `active` and `presence` to `SqliteStore.Settings.NpcCreateKeys`, and add `presence` to `SqliteStore.Settings.WizardOpeningNpcKeys` and `SqliteStore.Settings.NpcUpdateKeys`.
   - `listEncounterNpcs(campaignId, { active = null, presence = null, limit = 25, after = null } = {})`:
     - Validate: `active` must be `null | boolean`; `presence` must be `null | EncounterNpcPresence`; if both `active !== null && presence !== null`, throw `RangeError('Cannot filter encounter NPCs by both active and presence.')`.
     - Effective presence filter (single-value filter in all filtered modes):
       - `presence !== null` -> `WHERE presence = ?`
       - `active === true` -> `WHERE presence = 'active'` (rank `2`)
       - `active === false` -> `WHERE presence = 'departed'` (rank `0`, preserving exact legacy Past/Departed pagination without mixing Remote contacts into Past)
       - both `null` -> unfiltered.
     - Ordering expression (`CASE presence WHEN 'active' THEN 2 WHEN 'remote' THEN 1 ELSE 0 END`):
       `ORDER BY presence_rank DESC, introduced_turn_seq ASC, id ASC`.
     - Cursor carries `{ presenceRank, introducedTurnSeq, id }` (validated against allowed rank digits `'0'|'1'|'2'`, and matching the single expected rank whenever `presence !== null` or `active !== null`).
   - `listAllEncounterNpcs(campaignId)`: orders by `presence_rank DESC, introduced_turn_seq ASC, id ASC`.
   - `createEncounterNpc(campaignId, dto)`:
     - Resolve `presence`: if both `presence` and `active` provided and conflict (`active !== (presence === 'active')`), throw `RangeError`; if only `presence` provided, validate with `EncounterNpcPresence.isValid`; if only `active` provided, map `true -> 'active'`, `false -> 'departed'`; if neither provided, default `'active'`.
     - If created with `presence === 'departed'`, set `leftTurnSeq = introducedTurnSeq`; for `'active'` or `'remote'`, `leftTurnSeq = null`.
   - `updateEncounterNpc(campaignId, npcId, patch)`:
     - Reject conflicting `presence` + `active` (`RangeError`).
     - Resolve next `presence`:
       - Moving to `'active'` or `'remote'` clears `leftTurnSeq = null`.
       - Moving to `'departed'` sets `leftTurnSeq = maxTurnSeq` when previously non-departed or `leftTurnSeq === null`.
     - Persist both `presence` and `active = presence === 'active' ? 1 : 0`.
   - **Existing schema-version test assertions to bump (`11 -> 12`):** `tests/solo-store.test.mjs`, `tests/story-drive-stage4-core.test.mjs`, and `tests/stage5-hooks-lorebook-core.test.mjs`.

### B.3 HTTP API (`src/http/Router.mjs`)

- `GET /api/campaigns/:id/encounter-npcs`:
  - Accept optional `?presence=active|remote|departed` query param alongside legacy `?active=true|false`.
  - Return `400` if `presence` is invalid or if both `active` and `presence` are supplied.
- `POST /api/campaigns/:id/encounter-npcs` & `PATCH /api/campaigns/:id/encounter-npcs/:npcId`:
  - Forward `presence` (and legacy `active`) through existing payload validation to `SqliteStore`.
- `POST /api/campaigns/:id/generator/encounter-npcs` (`src/http/Router.mjs:3081`): include both `Active` and `Remote` NPCs (all non-departed NPCs) in the `activeNpcs` context passed to `CampaignGeneratorService.generateEncounterNpcs` so generated handles do not collide with existing remote contacts.
- `POST /api/campaigns/:id/turns/preview` (`src/http/Router.mjs:3268`): include both `Active` and `Remote` NPCs when passing encounter NPCs to `PlayerMessageReader.read` so `@RemoteNpc:` preview lines resolve to the remote NPC.

### B.4 Director XML Protocol & Prompts (`src/engine/Director.mjs`)

1. **XML Tags Parsed in `Director.parsePlan`:**
   - `<npc_add handle="..." name="..." presence="active|remote" species="..." gender="..." age="..." role="..." demeanor="..." status="..." manner="..." wants="..." limit="...">appearance</npc_add>`:
     - Parse optional `presence` attribute (case-insensitive trimmed). If `'remote'`, set `presence: EncounterNpcPresence.Remote`; otherwise default `EncounterNpcPresence.Active` (never `'departed'`).
   - `<npc_remote handle="..." name="..." role="..." demeanor="..." status="..." manner="..." wants="..." limit="..."/>` (self-closing or paired):
     - Parsed into `plan.npcRemotes` (frozen array of `{ handle, name, role, demeanor, status, manner, wants, limit }`).
     - Requires non-empty `handle` or non-empty `name` (empty tags ignored, matching `<npc_return>` / `<npc_leave>`).
   - `plan` returned by `Director.parsePlan` and `Director.planTurn` includes `npcRemotes: Object.freeze(npcRemotes)`.

2. **Director Input Context Blocks (both Solo and Ensemble):**
   - Pass `activeBlock` (`EncounterNpcRoster.formatActiveBlock`), `remoteBlock` (`EncounterNpcRoster.formatRemoteBlock`), and `departedBlock` (`EncounterNpcRoster.formatDepartedIndex`) into the Director prompt under `<active_encounters>`, `<remote_encounters>`, and `<departed_encounters>` (each omitted when empty, budgeted under `RequestBudget`).
   - Update Director's glossary haystack builder (`src/engine/Director.mjs:805`) to include both `Active` and `Remote` NPCs (`presence !== Departed`) so lorebook terms on remote contacts match in Director prompts too.

3. **Director Rules & Format Contract (Solo & Ensemble):**
   - Update `<npc_add>` contract line to document optional `presence="active|remote"` (default `active`).
   - Add `<npc_remote handle="{slug}" role="{optional}" demeanor="{optional}" status="{optional}" manner="{optional}" wants="{optional}" limit="{optional}"/>` to the shared NPC tag block and repair guidance strings (`SoloRepairGuidance`, `EnsembleRepairGuidance`).
   - Update Solo Rules 2 & 3 and Ensemble Rule 9 (preserving `PlaceNativeRuleFragment`, `NoExternalArrivalFragment`, and verbatim Solo Rule 7; update `tests/solo-engine.test.mjs:6060` `NpcReturnPhysicalFragment` to cover `<departed_encounters>` or `<remote_encounters>`):
     - Physical `<npc_add>` (without `presence="remote"`) is strictly for people physically present in or entering the current location.
     - `<npc_add presence="remote" ...>` is ONLY for a **new** non-cast NPC actively communicating remotely (phone call, text, group chat, radio, message) — never for people merely mentioned.
     - `<npc_remote handle="..."/>` switches an existing handle from `<active_encounters>` or `<departed_encounters>` to remote contact without placing them physically in the room — NEVER guess or pull unlisted people from `<departed_encounters>` into an off-screen group, phone call, or group chat.
     - `<npc_return handle="..."/>` brings a listed handle from `<departed_encounters>` or `<remote_encounters>` **physically** into the current location (`active`).
     - `<npc_leave handle="..."/>` moves an `<active_encounters>` or `<remote_encounters>` handle to `departed`.
     - `<npc_stay handle="..."/>` on `<scene changed="yes">` keeps an active NPC physically with the player OR keeps a remote NPC connected across the scene change (preserving their current presence).
     - `<npc_update handle="..."/>` updates mutable fields on either `<active_encounters>` or `<remote_encounters>`.
     - Ensemble Rule 9 explicitly forbids `<npc_add presence="remote">` and `<npc_remote>` for named cast members (named cast use `<remote>`).
   - Update `BehaviouralPersonalityRule` to mention filling blank `manner`/`wants`/`limit` on active or remote NPCs via `<npc_update>`.
   - Update `EnsembleWalkOnIntentRule` to cover both `<active_encounters>` and `<remote_encounters>` walk-ons in `<narrator>`.

### B.5 Roster State Machine & Prompt Formatters (`src/engine/EncounterNpcRoster.mjs`)

1. **Helper `#presenceOf(npc)`:**
   - Returns `npc.presence` if valid `EncounterNpcPresence`, else `npc.active === true ? EncounterNpcPresence.Active : EncounterNpcPresence.Departed`.

2. **`EncounterNpcRoster.applyPlan({ preNpcs, plan, sceneNumber, turnSeq, playerText })`:**
   - Clone `preNpcs` with normalized `presence` and synchronized `active = presence === EncounterNpcPresence.Active`.
   - Track `arrivedIds = new Set()`, `remoteConnectedIds = new Set()`, `leftIds = new Set()`, `createdThisTurnIds = new Set()`, `rejectedChanges = []`.
   - **Step 1 — Scene change (`plan.sceneChanged === true`):**
     - For every NPC with `presence === Active || presence === Remote` whose handle is NOT in `stayHandleSet`:
       - Set `presence = Departed`, `active = false`, `leftTurnSeq = turnSeq`, `updatedAt = nowIso`, add to `leftIds`.
     - NPCs in `stayHandleSet` keep their current `presence` (`Active` stays `Active`, `Remote` stays `Remote`).
   - **Step 2 — `npcReturns` (physical return to `Active`):**
     - Match by `lookupHandle` where `presence !== Active` (`Departed` or `Remote`).
     - Set `presence = Active`, `active = true`, `leftTurnSeq = null`, update mutable fields (with Part H personality gate), `arrivedIds.add(id)`, `leftIds.delete(id)`, `remoteConnectedIds.delete(id)`.
   - **Step 3 — `npcRemotes` (connect/move to `Remote`):**
     - For each entry in `plan.npcRemotes ?? []`:
       - Match by `lookupHandle` (any presence) first; if `lookupHandle` empty and `cleanName` non-empty, match unique case-insensitive name across all NPCs.
       - If not found: skip (cannot fabricate a new NPC from `<npc_remote>`; new NPCs use `<npc_add presence="remote">`).
       - If already `Remote`: update mutable fields (with Part H personality gate), do NOT add to `remoteConnectedIds`.
       - If `Active` or `Departed`: set `presence = Remote`, `active = false`, `leftTurnSeq = null`, update mutable fields (with Part H personality gate, `forceTimestamp: true`), `remoteConnectedIds.add(id)`, `leftIds.delete(id)`, `arrivedIds.delete(id)`.
   - **Step 4 — `npcAdds` (create or deduplicate into `targetPresence = Active | Remote`):**
     - `targetPresence = rawAdd.presence === EncounterNpcPresence.Remote ? EncounterNpcPresence.Remote : EncounterNpcPresence.Active`.
     - Resolution order (preserving all 2026-12-09 dedup invariants, including `createdThisTurnIds` semantics: Step 1 excludes `createdThisTurnIds` so two unnamed `guard`s stay distinct, while Step 2 includes `createdThisTurnIds` so same-turn duplicate named `<npc_add>` tags merge cleanly):
       1. Non-departed (`Active` or `Remote`) match by explicit handle (excluding `createdThisTurnIds`).
       2. Non-departed (`Active` or `Remote`) match by unique case-insensitive `name` (including `createdThisTurnIds`).
          - For (1) or (2): update mutable fields (with Part H gate) and preserve locked traits. If `matchedNpc.presence !== targetPresence`, transition `presence = targetPresence`, `active = targetPresence === Active`, and record in `arrivedIds` (if `Active`) or `remoteConnectedIds` (if `Remote`), clearing from the opposite set.
       3. `Departed` match by explicit handle + compatible name (`allowPrefix: true`, excluding `createdThisTurnIds`).
       4. `Departed` match by unique case-insensitive `name` (excluding `createdThisTurnIds`).
          - For (3) or (4): reactivate to `targetPresence`, `active = targetPresence === Active`, `leftTurnSeq = null`, update mutable fields (`forceTimestamp: true`, Part H gate), preserve all locked traits, record in `arrivedIds` (if `Active`) or `remoteConnectedIds` (if `Remote`), `leftIds.delete(id)`.
       5. Otherwise create a new NPC with `presence: targetPresence`, `active: targetPresence === Active`, `leftTurnSeq: null`, add to `createdThisTurnIds` and `arrivedIds` (if `Active`) or `remoteConnectedIds` (if `Remote`).
   - **Step 5 — `npcUpdates`:**
     - Match non-departed (`Active` or `Remote`) by handle (or unique name), update mutable fields with Part H personality gate.
   - **Step 6 — `npcLeaves`:**
     - Match non-departed (`Active` or `Remote`) by handle (or unique name), set `presence = Departed`, `active = false`, `leftTurnSeq = turnSeq`, `updatedAt = nowIso`, `leftIds.add(id)`, `arrivedIds.delete(id)`, `remoteConnectedIds.delete(id)` (ensuring a same-turn add/remote + leave never leaves the NPC in both `leftNpcs` and `arrivedNpcs`/`remoteConnectedNpcs`).
   - Return `Object.freeze({ nextNpcs, arrivedNpcs, remoteConnectedNpcs, leftNpcs, rejectedChanges })`.

3. **Prompt Formatters (`EncounterNpcRoster`):**
   - Extract shared internal block formatter `#formatPresenceBlock({ npcs, targetPresence, openTag, closeTag, budget, usedTokens, includePrivatePersonality })` (reused by both `formatActiveBlock` and `formatRemoteBlock` — zero duplication!).
   - `formatActiveBlock({ npcs, budget, usedTokens = 0, includePrivatePersonality = true })`: formats `presence === Active` inside `<active_encounters>...</active_encounters>`.
   - `formatRemoteBlock({ npcs, budget, usedTokens = 0, includePrivatePersonality = true })`: formats `presence === Remote` inside `<remote_encounters>...</remote_encounters>` (same signature, budgeting, and `includePrivatePersonality` flag as `formatActiveBlock`).
   - `formatDepartedIndex(...)`: formats `presence === Departed` inside `<departed_encounters>...</departed_encounters>`.

### B.6 Engine Prompt Wiring (`TurnEngine.mjs`, `Narrator.mjs`, `CharacterBrain.mjs`, `PlayerMessageReader.mjs`, `CastNameMatcher.mjs`)

1. **`Narrator.mjs`:**
   - Add `Tag.RemoteEncounters: 'remote_encounters'` and `Field.RemoteEncountersText: 'remoteEncountersText'`.
   - Accept optional `remoteEncountersText = ''` in `Narrator.buildMessages` and `Narrator.narrate`.
   - Emit `<remote_encounters>...</remote_encounters>` immediately after `<active_encounters>` when non-empty (in both Solo and Ensemble system sections).
   - Add `Narrator.Settings.RemoteEncountersRule` as a separate unnumbered rule line right beside `EpistemicRule` / `SoloSecretRule` / `EnsembleSecretRule` (never altering numbered rules 1–6 or breaking existing `indexOf` / `ruleLines[outputIndex - 1]` assertions in `tests/engine.test.mjs` and `tests/solo-engine.test.mjs`): `<remote_encounters>` are off-screen contacts communicating remotely (phone, text, radio, letter)—never describe them as physically present in the room, and honor their locked traits, manner, wants, and limit.
2. **`CharacterBrain.mjs`:**
   - Add `Tag.RemoteEncounters: 'remote_encounters'` and `Field.RemoteEncountersText: 'remoteEncountersText'`.
   - Accept optional `remoteEncountersText = ''` in `CharacterBrain.buildMessages` and `CharacterBrain.reply`.
   - Emit `<remote_encounters>...</remote_encounters>` immediately after `<active_encounters>` when non-empty (formatted with `includePrivatePersonality: false` so cast brains see only observable traits/status, never hidden `manner`/`wants`/`limit`).
3. **`PlayerMessageReader.mjs` (`src/engine/PlayerMessageReader.mjs:142`) & `CastNameMatcher.mjs` (`src/engine/CastNameMatcher.mjs:153`):**
   - `PlayerMessageReader.read`: allow both `Active` and `Remote` encounter NPCs (`presence !== Departed`, falling back to `npc.active !== false` when `presence` is absent) so `@RemoteNpc: ...` in player messages resolves to the remote encounter NPC instead of an ad-hoc walk-on.
   - `CastNameMatcher.collectInSceneCastLabels`: include both `Active` and `Remote` encounter NPCs (`presence !== Departed`, falling back to `npc.active === true`) so cast-alias collision checks recognize remote walk-on names/handles too.
4. **`TurnEngine.mjs`:**
   - Pass both `Active` and `Remote` NPCs (`presence !== Departed`) into `PlayerMessageReader.read` (`TurnEngine.mjs:1653`).
   - Cast-alias collision guard (Ensemble): filter `plan.npcRemotes` using the same cast-name/alias collision check as `plan.npcAdds` (excluding any `<npc_remote>` whose handle/name matches a cast member rather than an existing non-cast encounter NPC), and pass `npcRemotes: filteredNpcRemotes` into both `rosterPlan` and `gatedPlanPayload` (parallel to `npcAdds: filteredNpcAdds`).
   - `SceneGate.evaluate` (`encounterArrived`, `TurnEngine.mjs:1508-1513`): keep `encounterArrived` strictly for physical arrivals (`filteredNpcAdds` where `presence !== Remote`, plus `plan.npcReturns`, plus `plan.encounterAccepted`); `filteredNpcRemotes` and `<npc_add presence="remote">` do **NOT** set `encounterArrived = true`, since remote contacts do not enter the physical room or alter physical `busyLevel`/`setting`.
   - Store `remoteConnectedEncounterNpcs = rosterResult.remoteConnectedNpcs`; when non-empty, include `Encounter NPCs on remote contact: <labels>` in `[Stage note]` (`directionParts`), distinct from `Encounter NPCs arriving: <labels>`.
   - In `EnsembleQuietRoomNote`: count ONLY physically active NPCs (`npc.presence === EncounterNpcPresence.Active`) so a remote phone/radio contact in a private room still preserves the quiet-room guard against uninvited physical walk-ins.
   - In `#collectEncounterNpcHaystack`: include both `Active` and `Remote` encounter NPCs so lorebook terms matching remote contacts trigger properly.
   - Pass budgeted `remoteEncountersText` alongside `activeEncountersText` in Solo Narrator, Ensemble Narrator, and Ensemble CharacterBrain (including `#buildBudgetedScenePrompt` helper).
   - Update `shouldRunNarrator` / standalone encounter checks to also treat `remoteConnectedEncounterNpcs.length > 0` as narrator-worthy when an NPC initiates remote contact.

### B.7 Frontend (`public/api.mjs`, `public/app.mjs`, `public/components/EncountersTab.mjs`, `public/components/InspectorDrawer.mjs`)

*(Zero new files under `public/` — preserves `tests/ui.test.mjs` static file allowlist; define frozen presence constants locally.)*

1. **`public/api.mjs`:**
   - `listEncounterNpcs(campaignId, { active = null, presence = null, limit = null, after = null } = {})`: append `presence` query param when non-null (keeping `active` param supported).
2. **`public/app.mjs`:**
   - `#loadEncounterNpcs(campaignId)`: fetch three paginated queries in parallel: `presence: 'active'`, `presence: 'remote'`, and `presence: 'departed'`, passing `{ activePage, remotePage, pastPage }` to `InspectorDrawer`.
   - `onLoadMoreEncounterNpcs({ presence, after })`: load next page for `'active'`, `'remote'`, or `'departed'` (keeping legacy `active` boolean mapped cleanly if passed).
   - `#activeEncounterNpcs` (and `@` composer suggestions): include both `active` and `remote` NPCs (`npc.presence === 'active' || npc.presence === 'remote'`, falling back to `npc.active === true` if `presence` missing).
3. **`public/components/EncountersTab.mjs`:**
   - Manage three paginated buckets: `#activeNpcs` (**Active Encounter NPCs**), `#remoteNpcs` (**Remote Encounter NPCs**), and `#pastNpcs` (**Past / Left NPCs** `<details>`), preserving existing Active and Past headings and existing `Mark Left` / `Re-enter Scene` labels.
   - `setNpcsPages`: check BOTH `this.#activeNpcs.items` AND `this.#remoteNpcs.items` for `stillVisible` so inline-editing a Remote NPC is never silently closed on refresh/pagination.
   - `applyLiveNpcs(npcs)`: partition by `presence` (`'active'`, `'remote'`, `'departed'`, with legacy `active` fallback).
   - Card presence actions (using `UpdateNpc` with `{ presence: nextPresence }` and immediate busy state):
     - Active (`active`): `Edit`, `Move to Remote`, `Mark Left`, `Delete`.
     - Remote (`remote`): `Edit`, `Enter Scene`, `Mark Left`, `Delete`.
     - Past (`departed`): `Re-enter Scene`, `Connect Remote`, `Delete`.
   - Add NPC form: add Presence `<select>` (`In scene` / `Remote`, default `In scene`) sent as `presence` on `POST /encounter-npcs`.
   - Obeys all Screen Laws (no inline styles, phone-first layout, Save rightmost / Cancel left, loading states, counts match records).
4. **`public/components/InspectorDrawer.mjs`:**
   - Update `setEncounterNpcsPages` (handling `activePage` + `remotePage` + `appendActive` + `appendRemote`), `setEncountersLoading`, and `setLiveActiveEncounterNpcs` so `#liveEncounterNpcs` tracks both `active` and `remote` NPCs (`presence === 'active' || presence === 'remote'`, legacy `active === true` fallback) and Scene tab displays them with a clear remote label (`Name (Remote)`).
   - Update affected `GET /encounter-npcs` mock handlers in `tests/ui.test.mjs` to handle `?presence=active|remote|departed` alongside `?active=1|0`.

---

## Part C — Zeta Seeder Malformed-Subject Guard (Item 4)

### C.1 Detection & Warning (`scripts/seed-from-export.mjs`)

- Add frozen constant `MALFORMED_FACT_ID_LABEL_PATTERN = /^F\d+$/i`.
- Add static helper `ZetaSeeder.isMalformedFactIdSubject(subject, name)`:
  - Returns `true` iff `subject.assumed === true && MALFORMED_FACT_ID_LABEL_PATTERN.test(name)`.
  - Note: in `ScribeReplay`, every subject declared with `kind: null` has `subject.assumed === true` (while `ScribeReplay` defaults `subject.kind` to `'character'` unless a `kind:` fact overrides it). Checking `subject.assumed === true` accurately targets `kind: null` subjects, and `MALFORMED_FACT_ID_LABEL_PATTERN` ensures legitimate `assumed` (`kind: null`) subjects like `Dara` are never flagged.
- In `ZetaSeeder.parseExport(rawExport, options)`:
  - While iterating surviving subjects, record each matching subject into `malformedSubjects.push({ id: subject.id, label: name })`.
  - Do NOT filter or drop the subject or its facts — keep `subjects`, `facts`, `threads`, and `characters` 100% unchanged.
  - Return `malformedSubjects` (`Array<{ id: string, label: string }>`) on the object returned by `parseExport`.
- In `ZetaSeeder.run(options)` (accepting optional `stderr = process.stderr`, covering both `--dry-run`, real writes, and programmatic/test runs):
  - When `parsedExport.malformedSubjects.length > 0`, write one concise warning line to `stderr` (never `stdout`) naming the count and each `id (label)` (e.g. `Warning: found 2 malformed kind:null fact-ID subject(s) imported unchanged: S81 (F220), S82 (F221).\n`).
  - Keep the returned `summary` object from `ZetaSeeder.run(...)` 100% unchanged in keys and counts so existing `assert.deepEqual` contracts (`tests/seed.test.mjs:469-483`) and CLI JSON `stdout` remain untouched.

---

## Verification & Break-It Tests

1. **Item 1 (`tests/engine.test.mjs`, `tests/store.test.mjs`):**
   - `commitAssistantTurn` with `userTurnUpdate` atomically updates `turns.scene_number`, `turns.witness_ids_json`, and `beats.witness_ids_json`, while preserving `raw_text`, `beats.text`, `scene_state_before_json`; rejects partial or foreign `beatUpdates`.
   - Regenerating when the new Director plan changes `sceneChanged: false -> true` (or Inspector location edit) updates `userTurn.sceneNumber` and in-scene beat witnesses to match fresh-Send rules, keeps away `@Name:` beats scoped to `[beat.characterId]`, triggers `reportChangedTurns` for old+new user witnesses, and withdraws+re-reads `userTurn.id` in Scribe.
   - Regenerating when `sceneNumber` and `witnessIds` are unchanged leaves `userTurn.id` untouched in Scribe (no redundant withdrawal).
2. **Item 2 (`tests/store.test.mjs`, `tests/solo-engine.test.mjs`, `tests/engine.test.mjs`, `tests/http.test.mjs`, `tests/ui.test.mjs`):**
   - Schema v11 -> v12 upgrade backfills `active=1 -> 'active'`, `active=0 -> 'departed'`; rollback/regenerate of legacy pre-v12 `encounter_npcs_before_json` (without `presence`) works cleanly.
   - `listEncounterNpcs` filters by `presence=active|remote|departed`, preserves legacy `active=true|false`, rejects combining both, paginates with cursor stability across all three presence states.
   - `EncounterNpcRoster.applyPlan`: `<npc_add presence="remote">`, `<npc_remote>` from `departed` and `active`, `<npc_return>` from `remote` to `active`, `<npc_leave>` from `remote` to `departed`, `<scene changed="yes">` drops `remote` unless `<npc_stay>` (which preserves `remote` rather than flipping to `active`), dedup across active/remote/departed, Part H personality gate on `<npc_remote>`.
   - Prompts: `<remote_encounters>` rendered in Solo & Ensemble `Director` / `Narrator` and observable-only in Ensemble `CharacterBrain`; `EnsembleQuietRoomNote` still fires when only a `remote` NPC exists in a private room; Ensemble cast-alias guard blocks `<npc_remote>` from hijacking cast members.
   - UI (`tests/ui.test.mjs`): `EncountersTab` renders In Scene / Remote / Past sections, presence transitions (`Move to remote`, `Enter scene`, `Connect remote`, `Mark left`), Add NPC presence selector, `@` suggestions include remote NPCs, Scene tab distinguishes remote badges.
3. **Item 4 (`tests/seed.test.mjs`):**
   - Export with `kind: null` subjects `F220`, `F226` alongside legitimate `kind: null` subject `Dara` and typed `kind: 'item'` subject `F100`: warns on `stderr` ONLY for `F220` and `F226`, imports all subjects/facts unchanged with identical counts, and leaves `stdout` clean.
