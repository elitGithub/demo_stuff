# Unified In-Memory SceneRoster, Explicit-Delta Director Presence & Scene Participant UI Design Spec

Date: 2026-12-13
Scope: `universe/worlds`
Status: Approved by operator (2026-12-13)

## Summary

Fixes the critical scene-presence architecture defect observed on *Echoes of Eldoria* (`4782dac5`) Turns #31–#32, where leaving *The Broken Ward* for Scene 4 silently wiped both Captain Alric and Tobin out of `<active_encounters>` and injected `Encounter NPCs leaving: Captain Alric (alric)` into the Narrator's prompt even while Director explicitly placed them in the column.

Replaces the split Cast-vs-Walk-on presence architecture with a single authoritative in-memory **`SceneRoster`** over the existing `characters` and `encounter_npcs` tables (zero DB schema migration):

1. **Zero `sceneChanged` auto-wipe & removal of `<npc_stay>`:** Moving to a new scene never auto-departs any Cast member or Encounter NPC. Everyone stays in `SceneRoster` until explicitly removed via `<npc_leave>` (or edited in UI).
2. **Single in-memory `SceneRoster` (`src/engine/SceneRoster.mjs`):** Built before every Director call from `characters`, `preState` (`presentIds`/`remoteIds`), and `preEncounterNpcs`. Feeds Director one unified `<scene_roster>` block (Present + Remote Cast and Walk-ons together) and resolves every handle/slug/unique-name uniformly across Cast and Walk-ons (fixing `tobin` vs `runner`).
3. **Uniform explicit-delta Director presence protocol:** Drop `<present>`, `<remote>`, and `<npc_stay>` from Director's output contract. Both Cast and Walk-ons use `<npc_leave>`, `<npc_return>`, and `<npc_remote>` uniformly; `<npc_add>` is for brand-new Walk-ons; `<npc_update>` updates Walk-on mutable fields; `<direction to="...">` works for both Cast (`CharacterBrain`) and Walk-ons (forwarded to Ensemble Narrator's `[Stage note]` instead of silently discarded).
4. **Code-level `SceneRoster` validation & 1-shot `SceneGate` Director re-plan:** Validate Director's presence deltas and `<direction>` targets against `SceneRoster`. On actionable mismatches (unknown/ambiguous handle, directing an absent participant, unprompted absent-Cast arrival, `<npc_add>` colliding with Cast, or `<npc_leave>` on an active in-scene player), feed the exact roster diff into TurnEngine's existing 1-shot `DirectorGateReplan`, falling back to preserving `SceneRoster` deterministically if the retry still misses.
5. **Unified Scene Participant UI (Edit scene & Here Now):** Add unified Cast + Encounter NPC presence controls and an inline **+ Add NPC** quick-add form inside **Edit scene** (atomic save via `PATCH /api/campaigns/:id`), and give Walk-ons full `Present` / `Remote` / `Absent` controls in **Here Now** (including departed Walk-ons inside `Absent (N)` for 1-click summon in both Ensemble and Solo).

---

## Locked Operator Rulings (2026-12-13)

- **Fork 1 — Option A:** Unified in-memory `SceneRoster` over the two existing SQLite tables (`characters` + `encounter_npcs`, zero schema migration). Zero `sceneChanged` auto-wipe; `<npc_stay>` removed.
- **Fork 2 — Option B:** Uniform explicit-delta presence model for **both** Cast and Walk-ons. Code hands Director `<scene_roster>`; nobody leaves by omission or scene change; Director explicitly calls `<npc_leave>` / `<npc_return>` / `<npc_remote>` for Cast slugs and Walk-on handles/names alike, `<npc_add>` for new Walk-ons, and `<direction to="...">` for both Cast and Walk-ons.
- **Fork 3 — Option A:** Deterministic code resolution + reuse `SceneGate`'s 1-shot Director re-plan (`ReplyLogAction.DirectorGateReplan`) on actionable `SceneRoster` mismatches, falling back to preserving `SceneRoster` intact if the retry still misses.
- **Fork 4 — Option A:** Unified Cast + Walk-on participants inside **Edit scene** (atomic presence save + inline **+ Add NPC** form) AND full `Present` / `Remote` / `Absent` controls for Walk-ons in **Here Now** (with departed Walk-ons listed under `Absent (N)` in both Ensemble and Solo).

---

## Anti-Goals (A Build That Does Any of These Fails)

- Auto-departing any Cast member or Encounter NPC when `sceneChanged === true` (including `Director.mjs`'s old `if (sceneChanged) { presentIds = [playerChar.id]; remoteIds = []; }` wipe).
- Keeping `<present>`, `<remote>`, or `<npc_stay>` in Director's required output tags, repair lines, or recognised-tag contracts, or allowing omission from a snapshot tag to remove a participant.
- Silently discarding a walk-on `<direction to="...">` tag in Ensemble instead of forwarding it to Narrator.
- Silently dropping `<npc_return handle="tobin"/>` when the stored Encounter NPC has `handle: "runner"` and unique `name: "Tobin"`.
- Creating a second re-plan loop (Director runs at most **2** total attempts per turn: Attempt 0 + at most 1 `DirectorGateReplan` combining clock/location and roster corrections).
- Setting `needsFallbackAnchor` (binding clock/location anchor or `clampPairedRelocation`) on a pure roster-only replan failure when no clock/location rejection occurred.
- Allowing `<npc_add>` to create a duplicate walk-on whose name/handle collides with an existing Cast member.
- Allowing unprompted absent Cast members to teleport into an unchanged scene without an accepted encounter, player mention, or OOC nudge.
- Modifying SQLite schema (`SchemaUpgrades` stays untouched; existing `scene_state_json` and `encounter_npcs` columns store the projected results).
- Breaking Solo mode (where there is no Cast responder list and `<direction>` is still forbidden) or breaking `Director.Settings.Pacing.NarratorOnly`, cut-away `<offscreen>` notes, or `regenerateLastTurn` rollback (`OperatorEditableSceneFields` remains unchanged).
- Rendering an unbounded list of departed Walk-ons in **Here Now** or **Edit scene** (must paginate with a "Load more" pager whose shown/total counts agree with stored records).

---

## Component Design

### 1. Unified In-Memory `SceneRoster` (`src/engine/SceneRoster.mjs`)

Create `SceneRoster` as the single in-memory authority for who is `present`, `remote`, or `absent` in a campaign's current scene.

#### 1.1 Data Model & Construction

- `SceneRoster.Kind`: frozen `{ Cast: 'cast', Npc: 'npc' }`.
- `SceneRoster.Presence`: frozen `{ Present: 'present', Remote: 'remote', Absent: 'absent' }`.
- `SceneRoster.RejectionKind`: `'roster'`.
- `SceneRoster.RejectionReason`: frozen map:
  - `UnknownHandle: 'unknown_handle'`
  - `AmbiguousHandle: 'ambiguous_handle'`
  - `AbsentDirection: 'absent_direction'`
  - `UnpromptedCastArrival: 'unprompted_cast_arrival'`
  - `CastCollisionAdd: 'cast_collision_add'`
  - `PlayerLeaveInScene: 'player_leave_in_scene'`
  - `PlayerDirected: 'player_directed'`
  - `NpcPersonalityBlocked: 'npc_personality_blocked'`
- `SceneRoster.ReplanReasons`: frozen `Set` of actionable mismatch reasons that trigger the 1-shot `DirectorGateReplan`:
  - `UnknownHandle`, `AmbiguousHandle`, `AbsentDirection`, `UnpromptedCastArrival`, `CastCollisionAdd`, `PlayerLeaveInScene`.
  - (`PlayerDirected` is deterministically ignored + logged without wasting a re-plan; `NpcPersonalityBlocked` preserves existing soft-block logging without triggering a re-plan.)

**Factory:** `SceneRoster.fromState({ characters = [], playerCharacterId = null, preState, preEncounterNpcs = [], isSolo = false })`
- Validates `preState` (`presentIds`, `remoteIds`), `characters`, `preEncounterNpcs`, and `isSolo`.
- Builds frozen `entries`:
  - Every non-archived character in `characters` (in Ensemble; in Solo, only the player character if present) becomes a `Cast` entry:
    - `kind: SceneRoster.Kind.Cast`, `id: character.id`, `key: character.slug`, `name: character.name`, `aliases: character.aliases ?? []`, `isPlayer: character.id === playerCharacterId || character.isPlayer === true`, `tier: character.tier`, `presence: presentSet.has(id) ? Present : remoteSet.has(id) ? Remote : Absent`, `character`.
  - Every NPC in `preEncounterNpcs` becomes an `Npc` entry:
    - `kind: SceneRoster.Kind.Npc`, `id: npc.id`, `key: npc.handle`, `name: npc.name`, `aliases: []`, `isPlayer: false`, `presence: Active -> Present, Remote -> Remote, Departed -> Absent`, `npc`.
- Exposes read-only accessors: `entries`, `presentEntries`, `remoteEntries`, `absentEntries`, `presentCastIds`, `remoteCastIds`, `encounterNpcs`.

#### 1.2 Deterministic Identifier Resolution

`roster.resolve(rawIdentifier, { rawName = '', allowedKinds = null, preferNonAbsent = false } = {})`
- Returns frozen `{ status: 'matched', entry }` | `{ status: 'ambiguous', candidates }` | `{ status: 'unknown' }`.
- Matching precedence (case-insensitive, trimmed, and ASCII-slugified via `EncounterNpcRoster.slugify`):
  1. **Exact canonical key match** (`cast.key === lowerRaw || cast.key === slugRaw` OR `npc.key === slugRaw`), filtered by `allowedKinds` if provided. If both a Cast slug and an Npc handle match, Cast wins.
  2. **Unique Cast name or alias match** (exact case-insensitive match against `entry.name` or any `entry.aliases`, or matching slugified form). If 1 match -> `matched`; if >1 -> `ambiguous`.
  3. **Unique Encounter NPC name match** via `EncounterNpcRoster.namesMatch(entry.name, candidateText)` (testing `rawName` if non-empty, then `rawIdentifier`). When `preferNonAbsent === true` and multiple NPCs share a name, check non-absent matches first; if exactly 1 non-absent match -> `matched`. Otherwise if total matches === 1 -> `matched`; if >1 -> `ambiguous`.
  4. Otherwise -> `unknown`.
- Guarantees `<npc_return handle="tobin"/>`, `<npc_leave handle="Tobin"/>`, `<npc_update handle="tobin"/>`, `<npc_remote handle="bram-oakhart"/>`, `<npc_leave handle="Bram"/>`, and `<direction to="alric"/>` all resolve identically without silent misses.

#### 1.3 Unified Director Prompt Formatting

`roster.formatForDirector({ budget, usedTokens, isSolo })`
- Replaces separate `<active_encounters>` and `<remote_encounters>` blocks in `Director.planTurn` with ONE authoritative `<scene_roster>` block placed immediately after `CURRENT SCENE STATE` (with `<departed_encounters>` directly below `<scene_roster>`):
  ```xml
  <scene_roster>
  Present:
  - [cast, player | key: frost] Frost
  - [cast | key: seraphina-valecrest] Seraphina Valecrest
  - [npc | handle: alric] Captain Alric | LOCKED: human, male, late forties | Appearance: ... | Role: ... | Status: ... | Manner: ... | Wants: ... | Limit: ...
  Remote:
  - (none)
  </scene_roster>
  ```
- **Placement & budget packing:**
  - The mandatory `<scene_roster>` shell (`Present:` / `Remote:` headers plus Cast one-liners, or `- (none)` when empty — including Solo campaigns with no player/NPCs) is placed immediately after `CURRENT SCENE STATE` and counted inside `mandatoryTokens`.
  - Present and Remote Encounter NPC detail lines are packed under `RequestBudget` into that exact same `<scene_roster>` slot (Present before Remote), and `<departed_encounters>` packs directly below `<scene_roster>` (not pushed to the end after `OPEN THREADS` / `ENCOUNTER CONFIG`).
- `CURRENT SCENE STATE (preState)` JSON drops the Cast-only `presentSlugs` / `remoteSlugs` fields (eliminating the contradictory two-list view); `CAST ROSTER` still lists all non-archived Cast cards with `presence: present | remote | absent` synchronized with `SceneRoster`.
- `Narrator` and `CharacterBrain` continue using `EncounterNpcRoster.formatActiveBlock` / `formatRemoteBlock` (`includePrivatePersonality: true` for Narrator, `false` for `CharacterBrain`) so epistemic boundaries and Narrator formatting remain untouched.

#### 1.4 Unified Delta Application & Validation (`SceneRoster.applyPlan`)

`SceneRoster.applyPlan({ preRoster, plan, sceneChanged, encounterAccepted = false, playerText = '', oocNudge = null, mode, playerChar = null, userInputKind, isSolo = false, maxResponders = null, pacing = Director.Settings.Pacing.FocusedOne, sceneNumber, turnSeq = 0, nowIso })`

Order of operations (strictly deterministic, **zero `sceneChanged` auto-wipe**):

1. **Start from `preRoster` unchanged:** Copy all Cast `presentIds`/`remoteIds` and clone all `preEncounterNpcs` with their exact prior `presence`. Nothing is departed by `sceneChanged`.
2. **Apply `<npc_leave>` tags (`plan.npcLeaves`):**
   - Resolve each `{ handle, name }` with `preferNonAbsent: true`.
   - If `unknown` or `ambiguous`: push `rosterRejection` (`unknown_handle` / `ambiguous_handle`) and continue.
   - If matched `Cast` and `entry.isPlayer && userInputKind === InputKind.PlayerInScene`: push `rosterRejection` (`player_leave_in_scene`) and keep player present.
   - If matched `Cast`: remove from `presentIds` and `remoteIds`; add to `leftCastIds` (if previously present or remote).
   - If matched `Npc`: if non-departed, set `presence = Departed`, `active = false`, `leftTurnSeq = turnSeq`; add to `leftNpcIds`.
3. **Apply `<npc_return>` tags (`plan.npcReturns`):**
   - Resolve each `{ handle, name, role, demeanor, status, manner, wants, limit }`.
   - If `unknown` or `ambiguous`: push `rosterRejection` (`unknown_handle` / `ambiguous_handle`) and continue.
   - If matched `Cast`:
     - Check arrival eligibility when currently `Absent` and `!entry.isPlayer`: allowed if ANY of `encounterAccepted`, `mode === TurnMode.Encounter`, `sceneChanged`, non-empty `oocNudge`, or `SceneRoster.#isCastMentionedInPlayerText(entry, playerText)` (uses `CastNameMatcher.isExplicitlyNamedInText` plus exact slug match and non-honorific/non-stopword name/alias tokens of length >= 3, so mentioning `"Dorn"` matches `Lord-Marshal Garrick Dorn`). Otherwise push `rosterRejection` (`unprompted_cast_arrival`) and do NOT add to `presentIds`.
     - When allowed: move to `presentIds` (remove from `remoteIds`); if previously absent, add to `arrivedCastIds`.
   - If matched `Npc`:
     - Move to `Active` (`active = true`, `leftTurnSeq = null`), apply mutable fields + Part H personality gate via shared `EncounterNpcRoster` helper (`NpcPersonalityBlocked` pushed into `rosterRejections`), add to `arrivedNpcIds` (if previously non-active), remove from `leftNpcIds`/`remoteConnectedNpcIds`.
4. **Apply `<npc_remote>` tags (`plan.npcRemotes`):**
   - Resolve each `{ handle, name, role, demeanor, status, manner, wants, limit }`.
   - If `unknown` or `ambiguous`: push `rosterRejection` (`unknown_handle` / `ambiguous_handle`) and continue.
   - If matched `Cast`:
     - Check arrival eligibility when currently `Absent` and `!entry.isPlayer` (same rule as `<npc_return>`). If blocked -> push `unprompted_cast_arrival` and skip.
     - When allowed: move to `remoteIds` (remove from `presentIds`); if previously absent, add to `remoteConnectedCastIds`.
   - If matched `Npc`:
     - Move to `Remote` (`active = false`, `leftTurnSeq = null`), apply mutable fields + Part H personality gate via shared `EncounterNpcRoster` helper, add to `remoteConnectedNpcIds` (if previously non-remote).
5. **Apply `<npc_add>` tags (`plan.npcAdds`):**
   - Check against all non-archived Cast (name, slug, aliases, and ASCII-slugified forms). If an `<npc_add>` collides with any Cast member: push `rosterRejection` (`cast_collision_add`, telling Director to use `<npc_return>` / `<npc_remote>` with the Cast slug instead) and do NOT create a walk-on.
   - Otherwise delegate to shared `EncounterNpcRoster.applyAddEntry(...)` helper (preserving active/remote dedupe, departed name/handle revival, and Part H personality gate), collecting `arrivedNpcIds`, `remoteConnectedNpcIds`, and any `npc_personality_blocked` rejections.
6. **Apply `<npc_update>` tags (`plan.npcUpdates`):**
   - Resolve with `preferNonAbsent: true`.
   - If `unknown` or `ambiguous`: push `rosterRejection` (`unknown_handle` / `ambiguous_handle`) and continue.
   - If matched `Cast`: no-op (Cast cards are not mutated by `<npc_update>`).
   - If matched non-departed `Npc`: apply mutable fields + Part H personality gate via shared `EncounterNpcRoster` helper.
7. **Ensure player-in-scene invariant:**
   - If `playerChar !== null && userInputKind === InputKind.PlayerInScene` and `playerChar.id` is neither in `nextPresentIds` nor `nextRemoteIds`: add `playerChar.id` to `nextPresentIds`.
   - *(Removes `Director.mjs:1777-1779`'s old `if (sceneChanged) { presentIds = [playerChar.id]; remoteIds = []; }` wipe.)*
8. **Resolve `<direction>` tags (`plan.rawDirections`, Ensemble only when `!isSolo && pacing !== Pacing.NarratorOnly`):**
   - For each `{ to, reacting, beatGoal }`:
     - Resolve `to` against the **resulting** `nextRoster`.
     - If `unknown` or `ambiguous`: push `rosterRejection` (`unknown_handle` / `ambiguous_handle`) and continue.
     - If `entry.isPlayer`: push `rosterRejection` (`player_directed`) and continue.
     - If `entry.presence === Absent`: push `rosterRejection` (`absent_direction`) and continue.
     - Resolve `reacting`: default `'player'`; if non-empty and !== `'player'`, resolve against `nextRoster`. If matched to a non-self, non-player, non-absent entry, store `entry.key` (Cast slug or Walk-on handle); otherwise silently fall back to `'player'` (no rejection/replan).
     - If `entry.kind === Cast`:
       - Dedupe by `entry.id`; respect `maxResponders` cap (applies to Cast `CharacterBrain` responders only, not `walkOnDirections`); push `{ characterId: entry.id, slug: entry.key, name: entry.name, beatGoal, reacting }` to `responders`.
     - If `entry.kind === Npc`:
       - Dedupe by `entry.id`; push `{ npcId: entry.id, handle: entry.key, name: entry.name || entry.key, beatGoal, reacting }` to `walkOnDirections`.

**Return value (frozen):**
`{ nextRoster, nextPresentIds, nextRemoteIds, nextEncounterNpcs, arrivedCastIds, remoteConnectedCastIds, leftCastIds, arrivedEncounterNpcs, remoteConnectedEncounterNpcs, leftEncounterNpcs, responders, walkOnDirections, rosterRejections, hasActionableRosterRejection }`

**Shared `offscreenNotes` helper (`SceneRoster.resolveOffscreenNotes({ preOffscreenNotes, rawOffscreenOps, nextPresentIds, nonArchivedChars })`):**
- Recomputes `offscreenNotes` deterministically from `preOffscreenNotes`, raw parsed `<offscreen to="...">` ops, and final `nextPresentIds`, stripping notes only for characters actually present in `nextPresentIds` (so a rejected arrival in `TurnEngine` never loses that character's prior offscreen note!).

---

### 2. `EncounterNpcRoster.mjs` Cleanup & Shared Helpers (`src/engine/EncounterNpcRoster.mjs`)

- **Delete lines 493–510** (`if (sceneChanged) { ... depart ... }`) and remove `npcStayHandles` from `applyPlan` (ignore `plan.sceneChanged` cleanly as a no-op if passed by legacy tests/callers).
- Extract and expose static helpers reused by both `EncounterNpcRoster.applyPlan` and `SceneRoster.applyPlan` (zero duplicated logic per workspace code-reuse law):
  - `EncounterNpcRoster.slugify(value)`
  - `EncounterNpcRoster.namesMatch(leftName, rightName, options)`
  - `EncounterNpcRoster.findByHandleOrName(npcs, rawHandle, rawName, options)` (used by `npcReturns`, `npcRemotes`, `npcUpdates`, `npcLeaves` so direct `EncounterNpcRoster.applyPlan` callers also get unique name fallback for `npcReturns`!)
  - `EncounterNpcRoster.applyMutableAndPersonality(targetNpc, fields, context)`
  - `EncounterNpcRoster.applyAddEntry(workingNpcs, allTakenHandles, createdThisTurnIds, rawAdd, context)`

---

### 3. Director Prompt, Tag Parsing & Rule Alignment (`src/engine/Director.mjs`)

1. **Remove `<present>`, `<remote>`, and `<npc_stay>` across Director:**
   - Remove `Tag.NpcStay` (`npc_stay`), `Tag.Present` (`present`), and `Tag.Remote` (`remote`) from `NpcFormatLines`, `SoloRepairLines`, `EnsembleRepairLines`, `RecognisedTags`, `SoloRecognisedTags`, and required output format lines.
   - Update `Tag.NpcReturn` parsing (`Director.mjs:1947-1967`) and `NpcFormatLines` so `<npc_return>` parses ALL of `{ handle, name, role, demeanor, status, manner, wants, limit }` (matching `<npc_remote>` and `<npc_update>`).
   - Update ALL prompt rules that previously referenced the old split tags:
     - **`BehaviouralPersonalityRule` (`L211`):** Reference `<scene_roster>` instead of `<active_encounters>`/`<remote_encounters>`.
     - **`EnsembleWalkOnIntentRule` (`L213`):** Replace "never emit `<direction>` for walk-ons" with the new unified contract: emit `<direction to="{handle}">` for active/remote walk-ons who should take a beat, and use `<narrator>` for room ambience, transitions, and unscripted background crowd.
     - **Ensemble `responderRuleLine` (`L1167-L1169`):** Clarify `<direction>` targets any non-player Present or Remote participant in `<scene_roster>` (Cast or Walk-on), and `maxResponders` caps named Cast responders.
     - **Ensemble strict rules (`L1171-L1183`):** Replace split Cast/Walk-on rules with one unified `<scene_roster>` rule:
       - Code gives you `<scene_roster>` (all Present and Remote Cast + Walk-ons). Everyone in `<scene_roster>` stays across turns AND across `<scene changed="yes">` unless explicitly removed via `<npc_leave handle="{slug-or-handle}"/>`.
       - When leaving someone behind on a scene change (e.g. an innkeeper staying at the tavern), emit `<npc_leave handle="{slug-or-handle}"/>`.
       - Bring absent Cast or departed Walk-ons physically in with `<npc_return handle="{slug-or-handle}"/>` (only on explicit arrival, scene transition, player/OOC cue, or accepted encounter); connect remotely with `<npc_remote handle="{slug-or-handle}"/>`; create brand-new non-cast walk-ons with `<npc_add ...>` (never for Cast members).
       - Cut-away scenes omit the player by emitting `<npc_leave handle="{playerSlug}"/>`, `<input>narrator</input>`, and `<offscreen to="{playerSlug}">...</offscreen>`.
     - **Solo strict rules #3 and #7 (`L939`, `L943`):** Update #3 to reference `<scene_roster>` and remove `<npc_stay>` (walk-ons stay across `<scene changed="yes">` until `<npc_leave>`); update #7 to remove references to deleted `<present>`/`<remote>` tags while keeping `<direction>` forbidden in Solo.
2. **Pass unified `<scene_roster>` into Director user prompt:**
   - Build `preRoster = SceneRoster.fromState({ characters: nonArchivedChars, playerCharacterId: campaign.playerCharacterId, preState, preEncounterNpcs: encounterNpcs, isSolo })`.
   - Place `<scene_roster>` (and `<departed_encounters>`) immediately below `CURRENT SCENE STATE` in both Solo and Ensemble.
   - Omit `presentSlugs` / `remoteSlugs` from `CURRENT SCENE STATE (preState)` JSON.
3. **Evaluation order inside `Director.planTurn`:**
   - Compute `encounterAccepted` and `encounterBrief` **before** calling `SceneRoster.applyPlan` (currently at `L2132-L2159`, after presence/directions).
   - Strip `(away, not in the scene)` lines from `turnInput` before passing `playerText` into `SceneRoster.applyPlan` (so away `@Name:` beats never falsely satisfy `isCastMentionedInPlayerText` in direct `Director.planTurn` calls).
   - Pass `turnSeq: logContext?.turnSeq ?? 0`, `isSolo`, `maxResponders`, `pacing`, and `encounterAccepted` into `SceneRoster.applyPlan`.
   - Expose `rawDirections` (`Array<Readonly<{to, reacting, beatGoal}>>`), `rawOffscreenOps` (`Array<Readonly<{to, body}>>`), and `walkOnDirections` on `plan` (and remove `npcStayHandles`), and compute `offscreenNotes` via `SceneRoster.resolveOffscreenNotes`.

---

### 4. `TurnEngine` Integration: Non-Circular Evaluation, Projection, 1-Shot `DirectorGateReplan` & Walk-On Directions (`src/engine/TurnEngine.mjs`)

#### 4.1 Non-Circular Evaluation Order in `#evaluateDirectorAttempt`

Avoid the circular dependency between `visiblePlayerText`/`attemptMode` and `SceneRoster.applyPlan`:

1. **Compute `visiblePlayerText` first** (directly from `parsedBeats` filtering `beat.kind !== PlayerBeatKind.Absent`, or `regenBeatEntries` filtering `!isAway` — converting an unmarked `Player` beat to `Narration` does not change `visiblePlayerText`).
2. **Build `preRoster` & apply `SceneRoster.applyPlan`** (when `!plan.directorMissed`):
   - `preRoster = SceneRoster.fromState({ characters: nonArchivedChars, playerCharacterId: campaign.playerCharacterId, preState: effectivePreState, preEncounterNpcs, isSolo: !profile.usesCharacterBrains })`.
   - Pass `mode: initialMode` (safe because `attemptMode` can only transition `Normal -> Narrator`, never into `TurnMode.Encounter`), `sceneChanged: headerSceneChanged || Boolean(plan.sceneChanged)`, `encounterAccepted: plan.encounterAccepted`, `playerText: visiblePlayerText`, `oocNudge: normalizedOocNudge`, `playerChar`, `userInputKind: plan.userInputKind`, `isSolo: !profile.usesCharacterBrains`, `maxResponders: profile.usesCharacterBrains ? settings.maxRepliesPerCharacter : null`, `pacing: plan.pacing`, `sceneNumber: (headerSceneChanged || Boolean(plan.sceneChanged)) ? preState.sceneNumber + 1 : preState.sceneNumber`, `turnSeq: targetTurnSeq`.
   - When `plan.directorMissed === true`, build a deterministic pass-through fallback `rosterResult` preserving `preState.presentIds`, `preState.remoteIds`, `preEncounterNpcs`, `plan.responders`, `walkOnDirections: []`, empty arrival/departure arrays, and `rosterRejections: []`.
3. **Compute `nextParticipantSet`, `convertUnmarkedToNarrator`, `resolvedBeats`, and `attemptMode`** from `rosterResult.nextPresentIds` and `rosterResult.nextRemoteIds`.
4. **Compute `nextOffscreenNotes`** via `SceneRoster.resolveOffscreenNotes({ preOffscreenNotes: effectivePreState.offscreenNotes, rawOffscreenOps: plan.rawOffscreenOps ?? [], nextPresentIds: rosterResult.nextPresentIds, nonArchivedChars })`.
5. **Compute `encounterArrived`** from `plan.encounterAccepted`, `rosterResult.arrivedCastIds`, `rosterResult.arrivedEncounterNpcs`, and `startedHooks`, then run `SceneGate.evaluate(...)`.
6. **Return** `rosterResult`, `nextOffscreenNotes`, `hasRosterRejection: rosterResult.hasActionableRosterRejection`, alongside existing gate outputs.

#### 4.2 1-Shot `DirectorGateReplan` & Clamped Relocation Isolation

- Trigger 1-shot `ReplyLogAction.DirectorGateReplan` when:
  `!attemptZero.plan.directorMissed && (attemptZero.hasClockOrLocationRejection || attemptZero.hasRosterRejection) && !aborted`.
- Build combined `<gate_correction>`:
  - Include clock/location correction lines **only** when `attemptZero.hasClockOrLocationRejection`.
  - Include roster correction lines **only** when `attemptZero.hasRosterRejection`:
    - Exact rejected items: `Rejected roster actions: unknown_handle("tobin"), absent_direction("garrick-dorn").`
    - Exact authoritative current roster keys: `Current <scene_roster> Present: [frost, seraphina-valecrest, alric]; Remote: [none]; Departed NPCs: [runner (Tobin), hedrik (Hedrik)].`
    - Instruction: `Use ONLY listed slugs/handles (or <npc_add> for brand-new non-cast walk-ons), use <npc_leave> only for someone leaving, and emit <direction> only for Present/Remote participants.`
- **Fallback anchor isolation:** Set `needsFallbackAnchor = true` **ONLY** when clock/location rejection occurred or persisted on `attemptOne` — NEVER when a pure roster-only replan fails or retains roster rejections.
- **Clamped relocation re-run (`clampPairedRelocation`):** If `clampPairedRelocation` clamps `sceneChanged` from `true` to `false`, re-run `SceneRoster.applyPlan` with `sceneChanged: false` and `sceneNumber: preState.sceneNumber`, recompute `nextOffscreenNotes` and `encounterArrived`, and then evaluate the clamped `SceneGate` — guaranteeing no `unprompted_cast_arrival` or wrong `introducedScene` slips through.
- **Combined rejection logging:** Merge both `attemptZero` and `adoptedAttempt` `rosterRejections` (matching `combinedGateRejections`) into `allRejectedChanges` logged under `scene.gate`.

#### 4.3 Full Projection of `rosterResult` Across `TurnEngine`

Project the final `rosterResult` and `nextOffscreenNotes` onto **every** downstream consumer (no stale `Director.planTurn` state left behind):
- `nextState`: `presentIds: rosterResult.nextPresentIds`, `remoteIds: rosterResult.nextRemoteIds`, `offscreenNotes: nextOffscreenNotes`.
- `gatedPlan`: `presentIds`, `remoteIds`, `presentSlugs`, `remoteSlugs`, `offscreenNotes: nextOffscreenNotes`, `responders: rosterResult.responders`, `walkOnDirections: rosterResult.walkOnDirections`.
- `loggedDirector.responders`: derived from `rosterResult.responders` (and optionally log `walkOnDirections` on `gatedPlan`).
- `CharacterBrain` model validation & responder queue (`TurnEngine.mjs:2406-2414, 3221`): iterate `rosterResult.responders`.
- `nextEncounterNpcs`, `arrivedEncounterNpcs`, `remoteConnectedEncounterNpcs`, `leftEncounterNpcs`: sourced directly from `rosterResult` (replacing the separate `EncounterNpcRoster.applyPlan` call at `TurnEngine.mjs:2314`).

#### 4.4 Ensemble Narrator Walk-On Directions

- Include `rosterResult.walkOnDirections.length > 0` in `shouldRunNarrator`.
- In Narrator `[Stage note]` (`directionParts`):
  - When `plan.narratorDirective` is empty and `rosterResult.walkOnDirections.length > 0`, omit generic `DefaultSceneDirection` (`Describe the scene.`) and let `Walk-on beats:` serve as the primary direction (still keeping `Encounter:` / arriving / remote / leaving lines when present).
  - Append:
    ```text
    Walk-on beats:
    - Captain Alric (alric): Reads the ground ahead and the spacing of the file...
    ```
  - Suppress `EnsembleQuietRoomNote` (`No walk-on NPCs are present...`) whenever `rosterResult.walkOnDirections.length > 0`.

---

### 5. Backend API: Atomic Scene + Walk-On Presence Save (`src/store/SqliteStore.mjs`, `src/http/Router.mjs`)

1. **`SqliteStore.updateCampaign(campaignId, patch)`:**
   - Add `'encounterNpcPresence'` to `updateCampaign`'s inline `allowedKeys` `Set` (`SqliteStore.mjs:1101`).
   - Validate `patch.encounterNpcPresence`: array of at most `200` plain objects `{ id: nonEmptyString, presence: EncounterNpcPresence }`, zero duplicate IDs (throws `TypeError`/`RangeError` -> HTTP 400).
   - Inside the **same SQLite transaction** as `UpdateCampaignSql`:
     - Verify every referenced `id` exists in `encounter_npcs` for `campaignId` (throw `RangeError` if missing, rolling back the entire transaction including `sceneState`).
     - Mirror `updateEncounterNpc`'s exact `left_turn_seq` semantics (`SqliteStore.mjs:5988-5996`): when transitioning to `departed`, preserve existing non-null `left_turn_seq` if already departed, else set to `MAX(seq)` of campaign turns; when transitioning to `active` or `remote`, clear `left_turn_seq = NULL`; set `active = presence === 'active' ? 1 : 0` and `updated_at = now`.
     - Bump `local_change_seq` once for the transaction.
2. **`Router.mjs` (`PATCH /api/campaigns/:id`):**
   - Extend the `this.#requireIdleCampaign(campaignId)` guard (`Router.mjs:1472-1478`) to also check `body.encounterNpcPresence !== undefined`.
   - Forward `body.encounterNpcPresence` through `this.#store.updateCampaign(campaignId, body)` inside the existing handler.

---

### 6. Unified Scene Participant UI (`public/components/InspectorDrawer.mjs`, `public/app.mjs`, `public/styles.css`)

#### 6.1 Encounter NPC State Hydration Without Clobbering Departed Walk-Ons

- Extend `InspectorDrawer` live state with `#liveDepartedEncounterNpcs`, `#liveDepartedEncounterNpcsTotal`, `#liveDepartedEncounterNpcsNextCursor`, `#liveDepartedLoadingMore`, and per-row busy/sequence guards (`#walkOnBusyId`, `#walkOnRequestSeq`).
- Distinguish the three update methods cleanly so departed Walk-ons are never wiped:
  1. `setEncounterNpcsPages({ activePage, remotePage, pastPage, appendPast = false })`: hydrates `#liveDepartedEncounterNpcs` (replacing or appending when `appendPast === true`), `#liveDepartedEncounterNpcsTotal`, and `#liveDepartedEncounterNpcsNextCursor`. If `#sceneEditing === true` and `appendPast === true`, merges newly loaded departed NPC IDs into `#sceneDraft.npcPresence` without overwriting any unsaved edits.
  2. `setLiveActiveEncounterNpcs(npcs)`: updates `#liveActiveEncounterNpcs` and `#liveRemoteEncounterNpcs` **only** (never clears `#liveDepartedEncounterNpcs`).
  3. `applyLiveEncounterNpcs(npcs)` (called on turn commit/regenerate with full campaign NPC array): updates all 3 live buckets (`active`, `remote`, `departed`) and `#liveDepartedEncounterNpcsTotal`, matching `EncountersTab.applyLiveNpcs`.

#### 6.2 `Here Now` Card (Read View — Ensemble AND Solo)

- Keep `.tag-pill` (`#buildBadge(chipLabel)`) inside `#buildHereWalkOnRow` (preserving existing XSS/display test assertions) and add the exact same presence action buttons as `#buildHereCastRow` (with per-row busy state and `FocusKeeper`):
  - In `Present`: `Remote`, `Absent` buttons -> calls `onUpdateEncounterNpc(npc.id, { presence: 'remote' | 'departed' })`.
  - In `Remote`: `Present`, `Absent` buttons -> calls `onUpdateEncounterNpc(npc.id, { presence: 'active' | 'departed' })`.
- `Absent (N)` collapsible renders in **both Ensemble and Solo** whenever `absentTotal > 0` (`absentTotal = (isEnsemble && castReady ? absentCast.length : 0) + this.#liveDepartedEncounterNpcsTotal`):
  - Lists Absent Cast (Ensemble) and loaded Departed Walk-ons (Ensemble & Solo), each Walk-on row showing its `.tag-pill` name, `Walk-on` pill, brief role/status meta, and `Present` + `Remote` summon buttons.
  - When `#liveDepartedEncounterNpcsNextCursor !== null`, renders a compact **Load more** button calling `onLoadMoreEncounterNpcs({ presence: 'departed', after: cursor })` with `FocusKeeper` (obeying Screen Law: paginated list, shown/total agreement).
- Keep **Manage in Encounters** shortcut in `Here Now` header for deep editing/deletion/generator.

#### 6.3 `Edit scene` Form (Unified Participants + Inline `+ Add NPC` — Ensemble AND Solo)

- **Fresh draft hydration on enter:** Both `openSceneEditor()` (`L1047`) and the `Edit scene` button click handler (`L2042`) call `#hydrateSceneDraftFromCampaign(this.#campaign)` before entering edit mode, populating `#sceneDraft.castPresence` (`Map<charId, 'present'|'remote'|'absent'>`) and `#sceneDraft.npcPresence` (`Map<npcId, 'active'|'remote'|'departed'>`) from the latest loaded Cast and Encounter NPCs.
- **Participants section inside `Edit scene`:**
  - Lists non-archived Cast (Ensemble) and loaded Encounter NPCs (Ensemble & Solo, with `Walk-on` pill + `Load more` pager when `#liveDepartedEncounterNpcsNextCursor !== null`), each with a 3-state selector (`Present` / `Remote` / `Absent`).
  - **Save contract (`onSaveScene(scenePatch, extraPatch)`):**
    - `scenePatch` includes `presentIds` and `remoteIds` ONLY when `isEnsemble && castReady` AND the user changed Cast presence (keeping backward compatibility with existing metadata-only `Edit scene` tests!).
    - `extraPatch` is `{ encounterNpcPresence }` when at least one Walk-on's presence changed from its loaded state (otherwise omitted / `undefined`).
    - In `app.mjs`, `onSaveScene(scenePatch, extraPatch)` sends ONE atomic `PATCH /api/campaigns/:id` with `{ sceneState: scenePatch, ...(extraPatch ?? {}) }`, applies the updated campaign, and reloads `#loadEncounterNpcs(campaign.id)` when `extraPatch?.encounterNpcPresence` was sent (refreshing `SceneRibbon`, `Here Now`, and `World → Encounters`).
- **Inline `+ Add NPC` quick-add sub-panel inside `Edit scene`:**
  - Toggle button `+ Add NPC` opens a compact inline panel (plain `<div>`, never a nested `<form>`) with:
    - `Name *` (required, visible `*` marker)
    - `Role` (optional)
    - `Appearance / notes` (optional)
    - `Presence` select (`Present` default | `Remote`)
    - `Cancel` button (left) and `Add to scene` `type="button"` (right, loading state while saving).
  - `app.mjs`'s `onCreateEncounterNpc(payload)` returns the created NPC object (`return createdNpc;` after reloading `#loadEncounterNpcs`).
  - On success, `InspectorDrawer` inserts `createdNpc.id -> createdNpc.presence` directly into `#sceneDraft.npcPresence`, closes/clears the quick-add panel, and restores focus cleanly while preserving all unsaved edits in **Edit scene**.

---

## Verification & Impacted Test Suite

1. **New `tests/scene-roster.test.mjs` (unit & break-it tests for `SceneRoster`):**
   - `sceneChanged === true` with zero `<npc_leave>` preserves every Present/Remote Cast member AND every Active/Remote Encounter NPC.
   - Explicit `<npc_leave handle="bram-oakhart"/>` removes Cast member Bram while keeping Alric and Seraphina; `<npc_leave handle="alric"/>` marks Alric departed.
   - Handle-vs-name resolution: `<npc_return handle="tobin"/>` matches stored `handle: "runner", name: "Tobin"` and restores Tobin to `Active`; ambiguous name across two NPCs yields `ambiguous_handle` rejection without mutating either NPC.
   - Unknown handle on `<npc_leave>`, `<npc_return>`, `<npc_remote>`, `<npc_update>`, or `<direction>` produces `unknown_handle` rejection without mutating roster.
   - `<direction to="alric">` resolves to `walkOnDirections`; `<direction to="seraphina-valecrest">` resolves to `responders`; `<direction to="garrick-dorn">` (absent) produces `absent_direction` rejection; `reacting` falls back to `'player'` when invalid/absent/self.
   - `<npc_add>` colliding with Cast name/alias/slug produces `cast_collision_add` rejection and creates no walk-on.
   - Unprompted `<npc_return handle="garrick-dorn"/>` on an unchanged scene with no encounter/player mention/OOC nudge produces `unprompted_cast_arrival`; allowed when `encounterAccepted`, `sceneChanged`, `oocNudge`, or player mentions `"Dorn"`.
   - `<npc_leave handle="frost"/>` during an in-scene player turn produces `player_leave_in_scene` and keeps player present; allowed on `mode: 'narrator'` cut-away; away `@Name:` beats do not satisfy `isCastMentionedInPlayerText`.
2. **Engine integration tests (`tests/engine.test.mjs`):**
   - Replay *Echoes of Eldoria* Turn 31: column leaves inn (`<scene changed="yes">`), Director calls `<npc_leave handle="bram-oakhart"/>`, `<npc_return handle="tobin"/>` (stored as `runner`), `<direction to="alric">`, `<direction to="seraphina-valecrest">`. Verify Bram leaves, Alric stays `Active`, Tobin (`runner`) returns `Active`, Narrator `[Stage note]` has NO `Encounter NPCs leaving: Captain Alric` and DOES have `Walk-on beats:` for Alric, and Turn 32 `<scene_roster>` includes Frost, Seraphina, Alric, and Tobin.
   - `DirectorGateReplan` on roster mismatch: Attempt 0 directs absent Cast `garrick-dorn` -> triggers 1-shot `DirectorGateReplan` with exact `<scene_roster>` diff -> Attempt 1 corrects plan -> adopted (max 2 calls), and pure roster-only failure does NOT set `needsFallbackAnchor`.
   - Clamped relocation re-check: Attempt 0 attempts `sceneChanged: true` + `<npc_return>` of absent Cast without mention -> clock/location clamped -> absent Cast arrival is blocked, `introducedScene` stays at `preState.sceneNumber`, and prior `offscreenNotes` for that character are preserved.
3. **Store & HTTP tests (`tests/store.test.mjs`, `tests/http.test.mjs`):**
   - `PATCH /api/campaigns/:id` with `sceneState` + `encounterNpcPresence` updates both atomically, preserves existing `left_turn_seq` on already-departed NPCs, enforces `#requireIdleCampaign`, and rolls back `sceneState` on invalid/foreign `npcId` (HTTP 400).
   - `EncounterNpcRoster.applyPlan` tests updated for removal of `sceneChanged` auto-wipe & `npcStayHandles`, plus unique name fallback on `npcReturns`.
4. **UI tests (`tests/ui.test.mjs`):**
   - **Here Now** renders `Present`/`Remote`/`Absent` controls on active/remote Walk-ons (preserving `.tag-pill` name badge), lists departed Walk-ons inside `Absent (N)` with 1-click summon and `Load more` pagination in both Ensemble and Solo, and verifies `setLiveActiveEncounterNpcs` does not clobber departed Walk-ons.
   - **Edit scene** hydrates fresh Cast + Walk-on presence on open, saves atomic `sceneState` + `encounterNpcPresence` via `onSaveScene(scenePatch, extraPatch)`, and inline **+ Add NPC** creates an active/remote Walk-on while preserving unsaved edits.
5. **Existing test fixture updates (12 impacted files identified by builder-review):**
   - Update fake Director responses (`<present>`/`<remote>`/`<npc_stay>` -> explicit `<npc_leave>`/`<npc_return>`/`<npc_remote>`) and updated rule/tag assertions across `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, `tests/story-drive-stage4-engine.test.mjs`, `tests/http.test.mjs`, `tests/rp22-hygiene.test.mjs`, `tests/private-thoughts.test.mjs`, `tests/story-drive-stage3-engine.test.mjs`, `tests/stage5-hooks-lorebook-engine.test.mjs`, `tests/cast-alias-collision.test.mjs`, `tests/turn-engine-reply-log.test.mjs`, `tests/format-repair.test.mjs`, and `tests/ui.test.mjs`.
