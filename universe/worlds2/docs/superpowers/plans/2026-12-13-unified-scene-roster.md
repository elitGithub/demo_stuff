# Unified In-Memory SceneRoster, Explicit-Delta Director Presence & Scene Participant UI — Implementation Plan

Date: 2026-12-13
Spec: `docs/superpowers/specs/2026-12-13-unified-scene-roster-design.md` (Approved 2026-12-13)
Scope: `universe/worlds`

## Execution Strategy

Three independently committable tasks, each ending with the full relevant test suite green and zero code-law violations (`audit-js-diff.mjs` clean before review):

1. **Task 1 — `SceneRoster` Domain Engine & `EncounterNpcRoster` Shared Helpers:** Build `src/engine/SceneRoster.mjs`, extract shared static helpers on `src/engine/EncounterNpcRoster.mjs` (plus unique name fallback on `npcReturns`), and cover every resolution/delta/validation invariant with `tests/scene-roster.test.mjs`. Keeps existing `EncounterNpcRoster.applyPlan` signature intact until Task 2 swaps callers so Task 1 lands cleanly with zero test churn.
2. **Task 2 — Switch `EncounterNpcRoster`, `Director`, & `TurnEngine` to Unified `SceneRoster`:** Delete the `sceneChanged` auto-wipe and `npcStayHandles` / `<npc_stay>` / `<present>` / `<remote>` tags, wire unified `<scene_roster>` and explicit-delta parsing in `Director.mjs`, wire non-circular evaluation, full `rosterResult` projection, 1-shot `DirectorGateReplan` on roster mismatches, and Ensemble Narrator `Walk-on beats:` forwarding in `TurnEngine.mjs`, and update all impacted engine/HTTP tests plus new Turn 31 & re-plan tests.
3. **Task 3 — Atomic Scene + Walk-On Presence API & Unified `Edit scene` / `Here Now` UI:** Extend `SqliteStore.updateCampaign` and `Router.mjs` (`PATCH /api/campaigns/:id`) with atomic `encounterNpcPresence` + `#requireIdleCampaign`, update `public/app.mjs`, `public/components/InspectorDrawer.mjs`, and `public/styles.css` for unified Cast + Walk-on presence controls in **Here Now** (with paginated `Absent (N)` in Ensemble & Solo) and **Edit scene** (atomic save + inline `+ Add NPC`), and add Store, HTTP, and UI break-it tests.

---

## Task 1: `SceneRoster` Domain Engine & `EncounterNpcRoster` Shared Helpers

### Files

- Modify: `src/engine/EncounterNpcRoster.mjs`
- Create: `src/engine/SceneRoster.mjs`
- Create: `tests/scene-roster.test.mjs`

### Exact Changes & Signatures

1. **`src/engine/EncounterNpcRoster.mjs`:**
   - Expose static helpers (reused verbatim by `EncounterNpcRoster.applyPlan` and `SceneRoster.applyPlan` — zero duplicated code):
     - `static slugify(rawValue)` (wrapping/replacing `#slugify`)
     - `static namesMatch(existingName, incomingName, options = {})` (wrapping/replacing `#namesMatch`)
     - `static findByHandleOrName(workingNpcs, rawHandle, rawName, { presenceFilter = null, preferNonDeparted = false } = {})` — returns `{ status: 'matched', npc } | { status: 'ambiguous', candidates } | { status: 'unknown' }`.
     - `static applyMutableAndPersonality(targetNpc, { name = '', role = '', demeanor = '', status = '', manner = '', wants = '', limit = '' }, { playerText = '', rejectedChanges = [], nowIso, forceTimestamp = false })`
     - `static applyAddEntry({ workingNpcs, allTakenHandles, createdThisTurnIds, rawAdd, sceneNumber, turnSeq, playerText, rejectedChanges, nowIso, arrivedIds, remoteConnectedIds, leftIds })`
   - Update `npcReturns` loop in `EncounterNpcRoster.applyPlan` to use `EncounterNpcRoster.findByHandleOrName` (fixing `tobin` -> `runner` for direct `applyPlan` callers while keeping `applyPlan`'s current `sceneChanged` behavior untouched until Task 2 so all existing engine tests pass on Task 1).

2. **`src/engine/SceneRoster.mjs`:**
   - Frozen constants:
     - `SceneRoster.Kind = Object.freeze({ Cast: 'cast', Npc: 'npc' })`
     - `SceneRoster.Presence = Object.freeze({ Present: 'present', Remote: 'remote', Absent: 'absent' })`
     - `SceneRoster.RejectionKind = 'roster'`
     - `SceneRoster.RejectionReason = Object.freeze({ UnknownHandle: 'unknown_handle', AmbiguousHandle: 'ambiguous_handle', AbsentDirection: 'absent_direction', UnpromptedCastArrival: 'unprompted_cast_arrival', CastCollisionAdd: 'cast_collision_add', PlayerLeaveInScene: 'player_leave_in_scene', PlayerDirected: 'player_directed', NpcPersonalityBlocked: 'npc_personality_blocked' })`
     - `SceneRoster.ReplanReasons = Object.freeze(new Set(['unknown_handle', 'ambiguous_handle', 'absent_direction', 'unprompted_cast_arrival', 'cast_collision_add', 'player_leave_in_scene']))`
     - `SceneRoster.Settings`: frozen constants for tags (`<scene_roster>`, `</scene_roster>`), headings (`Present:`, `Remote:`), empty line (`- (none)`), kind tags (`[cast, player | key: `, `[cast | key: `, `[npc | handle: `), stop tokens/honorifics (for mention token extraction), `MinMentionTokenLength: 3`, etc.
   - `static fromState({ characters = [], playerCharacterId = null, preState, preEncounterNpcs = [], isSolo = false })` -> frozen `SceneRoster` instance with read-only getters (`entries`, `presentEntries`, `remoteEntries`, `absentEntries`, `presentCastIds`, `remoteCastIds`, `encounterNpcs`).
   - `resolve(rawIdentifier, { rawName = '', allowedKinds = null, preferNonAbsent = false } = {})` -> frozen `{ status: 'matched', entry } | { status: 'ambiguous', candidates } | { status: 'unknown' }`.
   - `formatForDirector({ budget, usedTokens, isSolo = false })` -> frozen `{ mandatoryText, text, tokens, includedNpcHandles }`:
     - Builds `<scene_roster>` with `Present:` and `Remote:` sections (Cast one-liners mandatory; NPC detail lines packed under `RequestBudget`, Present before Remote; renders `- (none)` when empty in both Ensemble and Solo).
   - `static applyPlan({ preRoster, plan, sceneChanged = false, encounterAccepted = false, playerText = '', oocNudge = null, mode, playerChar = null, userInputKind, isSolo = false, maxResponders = null, pacing, sceneNumber, turnSeq = 0, nowIso })` -> frozen `{ nextRoster, nextPresentIds, nextRemoteIds, nextEncounterNpcs, arrivedCastIds, remoteConnectedCastIds, leftCastIds, arrivedEncounterNpcs, remoteConnectedEncounterNpcs, leftEncounterNpcs, responders, walkOnDirections, rosterRejections, hasActionableRosterRejection }`:
     - **Zero `sceneChanged` auto-wipe.**
     - Applies in exact spec order: `npcLeaves` -> `npcReturns` -> `npcRemotes` -> `npcAdds` (with Cast collision rejection) -> `npcUpdates` -> player-in-scene invariant -> Ensemble `rawDirections` (resolving Cast `responders` capped by `maxResponders` and Walk-on `walkOnDirections` uncapped; `reacting` falls back silently to `'player'` when invalid/absent/self/player).
     - Mention check for `unprompted_cast_arrival`: `CastNameMatcher.isExplicitlyNamedInText(entry.character, null, playerText)` OR exact slug match OR non-honorific/non-stopword name/alias token (length >= 3) appearing as a word in `playerText`.
   - `static resolveOffscreenNotes({ preOffscreenNotes, rawOffscreenOps, nextPresentIds, nonArchivedChars })` -> plain object of canonical `offscreenNotes`, preserving prior notes for characters NOT in `nextPresentIds` and stripping forbidden prototype keys (`__proto__`, `constructor`, `prototype`).
   - `static formatGateCorrection({ preRoster, rosterRejections })` -> concise deterministic `<gate_correction>` string listing rejected actions + authoritative `Present`, `Remote`, and `Departed NPCs` handles/slugs.

### Break-It Tests (`tests/scene-roster.test.mjs`)

- `sceneChanged: true` with zero `<npc_leave>` preserves every Present/Remote Cast member AND every Active/Remote Encounter NPC (Alric + Seraphina + Frost survive unchanged).
- Explicit `<npc_leave handle="bram-oakhart"/>` removes Bram while keeping Alric and Seraphina; `<npc_leave handle="alric"/>` marks Alric departed (`leftTurnSeq: turnSeq`); `<npc_leave handle="Bram"/>` matches by alias/name.
- Handle-vs-name resolution: `<npc_return handle="tobin"/>` matches stored `handle: "runner", name: "Tobin"` and restores Tobin to `Active` with updated mutable fields; ambiguous name across two NPCs emits `ambiguous_handle` without mutating either.
- Unknown handle on `<npc_leave>`, `<npc_return>`, `<npc_remote>`, `<npc_update>`, or `<direction>` produces `unknown_handle` (`hasActionableRosterRejection: true`) with zero roster mutation.
- `<direction to="alric">` resolves into `walkOnDirections`; `<direction to="seraphina-valecrest">` resolves into `responders` (respecting `maxResponders` without capping `walkOnDirections`); `<direction to="garrick-dorn">` (absent) emits `absent_direction`; `<direction to="frost">` emits `player_directed` (`hasActionableRosterRejection: false`); invalid/absent/self `reacting` falls back to `'player'` without rejection.
- `<npc_add>` colliding with Cast name, alias, or slug emits `cast_collision_add` and creates no walk-on.
- Unprompted `<npc_return handle="garrick-dorn"/>` on unchanged scene with no encounter/mention/OOC emits `unprompted_cast_arrival`; allowed when `encounterAccepted`, `mode: 'encounter'`, `sceneChanged`, non-empty `oocNudge`, or `playerText` mentions `"Dorn"`.
- `<npc_leave handle="frost"/>` during `PlayerInScene` emits `player_leave_in_scene` and keeps player present; allowed on `NarratorDirection` cut-away.
- `resolveOffscreenNotes` keeps a character's existing offscreen note if their arrival was rejected, removes it if they are present, and blocks prototype-pollution keys.
- `formatForDirector` places Present before Remote, renders `- (none)` when empty (Solo & Ensemble), and respects tight `RequestBudget`.

### Verification Command

```bash
node --test tests/scene-roster.test.mjs tests/solo-engine.test.mjs tests/story-drive-stage4-engine.test.mjs
```

---

## Task 2: Switch `EncounterNpcRoster`, `Director`, & `TurnEngine` to Unified `SceneRoster`

### Files

- Modify: `src/engine/EncounterNpcRoster.mjs`
- Modify: `src/engine/Director.mjs`
- Modify: `src/engine/TurnEngine.mjs`
- Modify tests:
  - `tests/engine.test.mjs`
  - `tests/solo-engine.test.mjs`
  - `tests/story-drive-stage4-engine.test.mjs`
  - `tests/story-drive-stage3-engine.test.mjs`
  - `tests/stage5-hooks-lorebook-engine.test.mjs`
  - `tests/rp22-hygiene.test.mjs`
  - `tests/private-thoughts.test.mjs`
  - `tests/cast-alias-collision.test.mjs`
  - `tests/turn-engine-reply-log.test.mjs`
  - `tests/format-repair.test.mjs`
  - `tests/http.test.mjs`

### Exact Changes & Signatures

1. **`src/engine/EncounterNpcRoster.mjs`:**
   - Delete lines 493–510 (`if (sceneChanged) { ... depart ... }`).
   - Remove `npcStayHandles` parsing/validation from `applyPlan` (ignore `plan.sceneChanged` cleanly as a no-op).

2. **`src/engine/Director.mjs`:**
   - Remove `Tag.Present`, `Tag.Remote`, and `Tag.NpcStay` from `Settings.Tag`, `RecognisedTags`, `SoloRecognisedTags`, `NpcFormatLines`, `SoloRepairLines`, `EnsembleRepairLines`, and Ensemble output format lines.
   - Update `Tag.NpcReturn` parser to read `{ handle, name, role, demeanor, status, manner, wants, limit }` and update `NpcFormatLines` accordingly.
   - Update `BehaviouralPersonalityRule`, `EnsembleWalkOnIntentRule`, `responderRuleLine`, Ensemble strict rules, and Solo strict rules #3 and #7 to match the unified `<scene_roster>` + explicit `<npc_leave>` / `<npc_return>` / `<npc_remote>` + Ensemble walk-on `<direction>` contract.
   - Build `preRoster = SceneRoster.fromState(...)` in `planTurn`; omit `presentSlugs`/`remoteSlugs` from `CURRENT SCENE STATE (preState)` JSON; place `<scene_roster>` (with mandatory Cast shell + budgeted NPC lines) and `<departed_encounters>` immediately after `CURRENT SCENE STATE`.
   - Move `encounterAccepted` / `encounterBrief` computation BEFORE `SceneRoster.applyPlan`.
   - Strip `(away, not in the scene)` lines from `turnInput` before passing `playerText` into `SceneRoster.applyPlan`; pass `turnSeq: logContext?.turnSeq ?? 0`, `isSolo`, `maxResponders`, `pacing`, and `encounterAccepted`.
   - Parse `rawDirections` (`Array<Readonly<{to, reacting, beatGoal}>>`) and `rawOffscreenOps` (`Array<Readonly<{to, body}>>`); attach `rawDirections`, `rawOffscreenOps`, and `walkOnDirections` to `plan` (removing `npcStayHandles`); compute `offscreenNotes` via `SceneRoster.resolveOffscreenNotes`.
   - Remove the old `if (sceneChanged) { presentIds = [playerChar.id]; remoteIds = []; }` wipe at lines 1777–1779.

3. **`src/engine/TurnEngine.mjs`:**
   - **`#evaluateDirectorAttempt` (non-circular order):**
     1. Compute `visiblePlayerText` directly from `parsedBeats` (`beat.kind !== PlayerBeatKind.Absent`) or `regenBeatEntries` (`!isAway`).
     2. Build `preRoster` and run `SceneRoster.applyPlan` (passing `mode: initialMode`, `sceneChanged: headerSceneChanged || Boolean(plan.sceneChanged)`, `encounterAccepted: plan.encounterAccepted`, `playerText: visiblePlayerText`, `oocNudge: normalizedOocNudge`, `playerChar`, `userInputKind: plan.userInputKind`, `isSolo: !profile.usesCharacterBrains`, `maxResponders: profile.usesCharacterBrains ? settings.maxRepliesPerCharacter : null`, `pacing: plan.pacing`, `sceneNumber`, `turnSeq: targetTurnSeq`); on `plan.directorMissed`, construct deterministic pass-through `rosterResult` preserving `preState`, `preEncounterNpcs`, `plan.responders`, `walkOnDirections: []`, and `rosterRejections: []`.
     3. Derive `nextParticipantSet`, `convertUnmarkedToNarrator`, `resolvedBeats`, and `attemptMode` from `rosterResult`.
     4. Recompute `nextOffscreenNotes` via `SceneRoster.resolveOffscreenNotes`.
     5. Compute `encounterArrived` from `plan.encounterAccepted`, `rosterResult.arrivedCastIds`, `rosterResult.arrivedEncounterNpcs`, and `startedHooks`, then run `SceneGate.evaluate(...)`.
     6. Return `rosterResult`, `nextOffscreenNotes`, and `hasRosterRejection: rosterResult.hasActionableRosterRejection`.
   - **1-shot `DirectorGateReplan`:**
     - Trigger on `!attemptZero.plan.directorMissed && (attemptZero.hasClockOrLocationRejection || attemptZero.hasRosterRejection) && !aborted`.
     - Combine clock/location correction (only when `hasClockOrLocationRejection`) + `SceneRoster.formatGateCorrection` (only when `hasRosterRejection`).
     - Set `needsFallbackAnchor` **only** when clock/location rejection occurred/persisted — never for roster-only replan failures.
     - Under `clampPairedRelocation`: re-run `SceneRoster.applyPlan` with `sceneChanged: false` and `sceneNumber: preState.sceneNumber`, recompute `nextOffscreenNotes` and `encounterArrived`, then run clamped `SceneGate.evaluate`.
     - Combine `attemptZero` and `adoptedAttempt` `rosterRejections` into `allRejectedChanges` logged to `scene.gate`.
   - **Full projection of `rosterResult`:**
     - Project onto `nextState` (`presentIds`, `remoteIds`, `offscreenNotes`), `gatedPlan` (`presentIds`, `remoteIds`, `presentSlugs`, `remoteSlugs`, `offscreenNotes`, `responders`, `walkOnDirections`), `loggedDirector.responders`, `CharacterBrain` model validation & responder queue (`rosterResult.responders`), and `nextEncounterNpcs` / `arrivedEncounterNpcs` / `remoteConnectedEncounterNpcs` / `leftEncounterNpcs` (removing the duplicate `EncounterNpcRoster.applyPlan` call at `TurnEngine.mjs:2314`).
   - **Ensemble Narrator walk-on directions:**
     - Include `rosterResult.walkOnDirections.length > 0` in `shouldRunNarrator`.
     - Omit generic `DefaultSceneDirection` when `plan.narratorDirective` is empty and `walkOnDirections.length > 0`; append `Walk-on beats:\n- Name (handle): beatGoal`.
     - Suppress `EnsembleQuietRoomNote` when `walkOnDirections.length > 0`.

### Break-It Tests

- **New tests in `tests/engine.test.mjs`:**
  - *Echoes of Eldoria* Turn 31 replay: `<scene changed="yes">`, `<npc_leave handle="bram-oakhart"/>`, `<npc_return handle="tobin"/>` (stored as `runner`), `<direction to="alric">`, `<direction to="seraphina-valecrest">` -> Bram leaves, Alric stays Active, Tobin (`runner`) returns Active, Narrator `[Stage note]` has NO `Encounter NPCs leaving: Captain Alric` and DOES include `Walk-on beats:` for Alric, and Turn 32 Director `<scene_roster>` includes Frost, Seraphina, Alric, Tobin.
  - Roster-mismatch `DirectorGateReplan`: Attempt 0 directs absent Cast `garrick-dorn` -> 1-shot `DirectorGateReplan` receives exact `<scene_roster>` diff -> Attempt 1 succeeds (2 calls total).
  - Persistent roster-mismatch fallback: Attempt 0 and Attempt 1 both fail roster check -> stops at 2 calls, preserves `SceneRoster`, logs to `scene.gate`, and does NOT inject `BindingSceneAnchorPrefix` (`needsFallbackAnchor` stays false).
  - Clamped relocation re-check: Attempt 0 tries `sceneChanged: true` + `<npc_return>` of absent Cast without mention + unrequested clock jump -> clamped -> absent Cast arrival is blocked, `introducedScene` stays at `preState.sceneNumber`, and prior `offscreenNotes` for that character survive.
- Update fake Director responses and rule/tag assertions across the 11 impacted test files (`engine`, `solo-engine`, `story-drive-stage4-engine`, `story-drive-stage3-engine`, `stage5-hooks-lorebook-engine`, `rp22-hygiene`, `private-thoughts`, `cast-alias-collision`, `turn-engine-reply-log`, `format-repair`, `http`).

### Verification Command

```bash
node --test tests/scene-roster.test.mjs tests/engine.test.mjs tests/solo-engine.test.mjs tests/story-drive-stage4-engine.test.mjs tests/story-drive-stage3-engine.test.mjs tests/stage5-hooks-lorebook-engine.test.mjs tests/rp22-hygiene.test.mjs tests/private-thoughts.test.mjs tests/cast-alias-collision.test.mjs tests/turn-engine-reply-log.test.mjs tests/format-repair.test.mjs tests/http.test.mjs
```

---

## Task 3: Atomic Scene + Walk-On Presence API & Unified `Edit scene` / `Here Now` UI

### Files

- Modify: `src/store/SqliteStore.mjs`
- Modify: `src/http/Router.mjs`
- Modify: `public/app.mjs`
- Modify: `public/components/InspectorDrawer.mjs`
- Modify: `public/styles.css`
- Modify tests: `tests/store.test.mjs`, `tests/http.test.mjs`, `tests/ui.test.mjs`

### Exact Changes & Signatures

1. **`src/store/SqliteStore.mjs`:**
   - Add `'encounterNpcPresence'` to `updateCampaign`'s inline `allowedKeys` `Set` (`L1101`).
   - Add constant `MaxBatchNpcPresenceUpdates: 200` and validation helper `#validateEncounterNpcPresencePatch(rawList)` checking array, length <= 200, plain objects `{ id, presence }`, valid `EncounterNpcPresence`, no duplicate IDs (throws `TypeError`/`RangeError`).
   - Inside `updateCampaign`'s transaction: verify every `id` belongs to `campaignId` (throw `RangeError` if missing, rolling back the whole transaction including `sceneState`), update `presence`, `active`, `left_turn_seq` (preserving existing non-null `left_turn_seq` when already departed, else `MAX(seq)` on transition to departed, `NULL` on active/remote), `updated_at`, and bump `local_change_seq` once.

2. **`src/http/Router.mjs`:**
   - Extend `PATCH /api/campaigns/:id` idle guard (`L1472-L1478`) to check `body.encounterNpcPresence !== undefined`.
   - Forward `body.encounterNpcPresence` cleanly to `this.#store.updateCampaign(campaignId, body)` (mapping `TypeError`/`RangeError` to HTTP 400 as existing handler does).

3. **`public/app.mjs`:**
   - `onSaveScene: async (scenePatch, extraPatch = null)`: send ONE `PATCH /api/campaigns/:id` with `{ sceneState: scenePatch, ...(extraPatch !== null && extraPatch !== undefined ? extraPatch : {}) }`; apply updated campaign; when `Array.isArray(extraPatch?.encounterNpcPresence) && extraPatch.encounterNpcPresence.length > 0`, reload `await this.#loadEncounterNpcs(campaign.id)`.
   - `onCreateEncounterNpc: async (payload)`: capture `const createdNpc = await this.#api.createEncounterNpc(campaignId, payload);`, reload `await this.#loadEncounterNpcs(campaignId)` when active campaign unchanged, and `return createdNpc;`.

4. **`public/components/InspectorDrawer.mjs` & `public/styles.css`:**
   - Add `#liveDepartedEncounterNpcs`, `#liveDepartedEncounterNpcsTotal`, `#liveDepartedEncounterNpcsNextCursor`, `#liveDepartedLoadingMore`, `#walkOnBusyId`, `#walkOnRequestSeq`.
   - Update `setEncounterNpcsPages({ activePage, remotePage, pastPage, appendPast = false })` to hydrate departed bucket (and merge new IDs into `#sceneDraft.npcPresence` when `#sceneEditing && appendPast` without overwriting user edits); keep `setLiveActiveEncounterNpcs` updating active+remote ONLY (never clobbering departed); update `applyLiveEncounterNpcs` to refresh all 3 buckets (`active`, `remote`, `departed`) and `#liveDepartedEncounterNpcsTotal`.
   - **Here Now card (Ensemble & Solo):**
     - `#buildHereWalkOnRow`: keep `.tag-pill` (`#buildBadge(chipLabel)`) and `Walk-on` pill, add presence toggle buttons (`Present` / `Remote` / `Absent` excluding current state) calling `onUpdateEncounterNpc(npc.id, { presence })` with per-row busy state and `FocusKeeper`.
     - `Absent (N)` collapsible: open in BOTH Ensemble and Solo whenever `(isEnsemble && castReady ? absentCast.length : 0) + this.#liveDepartedEncounterNpcsTotal > 0`; render absent Cast (Ensemble) + loaded departed Walk-ons (Ensemble & Solo) + paginated **Load more** button when `#liveDepartedEncounterNpcsNextCursor !== null`.
   - **Edit scene form (Ensemble & Solo):**
     - Hydrate `#sceneDraft` (including `castPresence` and `npcPresence` Maps) in BOTH `openSceneEditor()` and the `Edit scene` click handler.
     - Render **Participants** section listing Cast (Ensemble) and loaded Walk-ons (Ensemble & Solo, with `Walk-on` badge and `Load more` pager if `#liveDepartedEncounterNpcsNextCursor !== null`), each with a 3-state presence select (`Present` / `Remote` / `Absent`).
     - Render inline `+ Add NPC` toggle + non-nested `<div>` quick-add sub-panel (`Name *`, `Role`, `Appearance / notes`, `Presence` select, `Cancel` left, `Add to scene` right `type="button"` with busy state) calling `onCreateEncounterNpc(...)` and inserting `createdNpc.id -> createdNpc.presence` into `#sceneDraft.npcPresence` without losing unsaved edits.
     - On **Save**, build `scenePatch` (including `presentIds`/`remoteIds` only when `isEnsemble && castReady` and Cast presence changed) and optional `extraPatch = { encounterNpcPresence }` (only when Walk-on presence changed), calling `onSaveScene(scenePatch, extraPatch)`.
   - Add phone-first tokenized styles in `public/styles.css` for the Edit scene Participants rows and inline `+ Add NPC` card (zero inline `style` attributes, zero raw colors).

### Break-It Tests

- **`tests/store.test.mjs`:** Atomic `updateCampaign` with `sceneState` + `encounterNpcPresence` commits both; foreign/missing `npcId` throws `RangeError` and rolls back `sceneState`; duplicate `id`, invalid `presence`, or >200 entries throw; `left_turn_seq` preserved when already departed and cleared on active/remote.
- **`tests/http.test.mjs`:** `PATCH /api/campaigns/:id` with `encounterNpcPresence` returns 200 and updates NPCs atomically; rejects with 409 when campaign turn is in flight (`#requireIdleCampaign`); rejects with 400 on foreign/invalid NPC ID without mutating `sceneState`.
- **`tests/ui.test.mjs`:**
  - `Here Now` renders presence toggle buttons on active/remote Walk-ons (preserving `.tag-pill`), shows departed Walk-ons in `Absent (N)` for both Ensemble and Solo with 1-click summon and `Load more` pagination, and `setLiveActiveEncounterNpcs` does not clobber departed Walk-ons.
  - `Edit scene` hydrates fresh Cast + Walk-on presence on open, calls `onSaveScene(scenePatch, extraPatch)` atomically when Cast/Walk-on presence changes (while keeping metadata-only saves backward-compatible), and inline `+ Add NPC` creates an active/remote NPC and inserts it into the open draft without losing unsaved scene field edits.

### Verification Command

```bash
node --test tests/store.test.mjs tests/http.test.mjs tests/ui.test.mjs
```
