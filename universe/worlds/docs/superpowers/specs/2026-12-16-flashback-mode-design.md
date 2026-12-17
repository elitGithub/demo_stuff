# Flashback Mode (Suspend-and-Resume Interludes) — Design

**Date:** 2026-12-16
**Scope:** `/var/www/demo_stuff/universe/worlds/` (Schema v23 — builds on Schema v21 `2026-12-16-relational-character-knowledge-design.md` and Schema v22 `2026-12-16-scene-image-generation-design.md`)
**Status:** Approved (implementation plan at `docs/superpowers/plans/2026-12-16-flashback-mode.md`; Task 1 starting)

---

## 1. Problem & Goal

Today, every campaign has one live `scene_state_json` and one live `encounter_npcs` roster, and every turn stamps `witnessIds = [...presentIds, ...remoteIds]` onto user and assistant beats. Running a flashback (e.g. Frost arguing with Yeralina 8,000 years ago, or a War-of-Elune battle) while Lysandra, Taryn, Morwen, and Sylphira are standing in the present scene breaks four invariants:

1. **Witness leakage:** Present bystanders inherit the flashback's beats in `WitnessFilter`, `CharacterBrain` history, and `BrainRoundService` summaries even on a `narrator_only` turn.
2. **Scene-state corruption:** Moving location/cast overwrites the active scene, wipes non-carried `facts`, advances the forward-only `Clock`, injects historical walk-ons into present-day `encounter_npcs`, and fires a scene-break Brain Round.
3. **Timeline confusion in Scribe & Pedant:** Scribe treats beats as present-day timeline changes and Pedant flags dead/missing characters, wrong locations, and era gaps as contradictions.
4. **No epistemic handoff on return:** There is no distinction between a flashback told aloud to present company versus a private memory/dream.

**Goal:** Add an operator-triggered **Flashback Mode** (`Flashback` button -> `End flashback` button) that suspends the present scene and its participants without removing them, runs Director + Narrator + flashback cast/NPCs in an isolated flashback frame (with `@Name:` auto-join), and swaps back cleanly on exit — propagating knowledge to the suspended listeners (bridge beat + `EntryKind.Knowledge` `"Knows about..."` card entries + Scribe `Widen`) when `"as told by"`, or keeping it completely private when `"remembering / dreaming / thinking"`.

---

## 2. Core Data Model & Schema (v23)

### 2.1 Enum: `FlashbackMode`

New frozen enum at `src/store/enums/FlashbackMode.mjs`:
- `Told: 'told'` -> `label()` returns `'Told to present company'`
- `Private: 'private'` -> `label()` returns `'Private memory / dream'`

### 2.2 Active Flashback Frame on `campaigns.scene_state_json`

Add an optional nullable `flashback` object inside `scene_state_json` (always `null` during normal play). Update `SqliteStore.#normalizeSceneState` (`src/store/SqliteStore.mjs`) to explicitly validate and preserve `flashback: FlashbackState | null` (instead of dropping unknown keys):

```json
{
  "id": "uuid",
  "mode": "told | private",
  "povCharacterId": "char-id-or-null",
  "povName": "Frost Stormcrown",
  "eraLabel": "Year 3465 — Before the Schism",
  "startedAfterSeq": 42,
  "listenerIds": ["char-lysandra", "char-taryn", "char-morwen", "char-sylphira"],
  "suspendedScene": {
    "sceneNumber": 3,
    "day": 1,
    "timeLabel": "afternoon",
    "slotMinutes": 30,
    "dayOfWeek": "Monday",
    "location": "The Glass-Fissure Vault",
    "sceneType": "private",
    "presentIds": ["char-frost", "char-lysandra", "char-taryn", "char-morwen", "char-sylphira"],
    "remoteIds": [],
    "offscreenNotes": {},
    "busyLevel": "empty",
    "setting": "indoors",
    "facts": [],
    "style": "none",
    "pinnedStyle": null
  },
  "suspendedEncounterNpcs": []
}
```

Key invariants:
- `suspendedScene` never nests another `flashback` (`suspendedScene.flashback` is always omitted/`null`; starting a flashback while `sceneState.flashback !== null` throws `ConflictError` / `409`).
- `povCharacterId` is required in Ensemble (must be a non-archived character in the campaign); in Solo it defaults to `campaign.playerCharacterId` (may be `null` only if Solo campaign has no player character, in which case `povName` is required).
- `listenerIds` captures the suspended present and remote non-archived cast IDs **excluding `povCharacterId`** at flashback start (always `[]` in `Private` mode or Solo campaigns). When `povCharacterId` is a non-player cast member and the player character is present/remote, `playerCharacterId` **is** included in `listenerIds` (for `witnessIds` and Scribe `Widen`), but is filtered out before creating `EntryKind.Knowledge` card entries because `SqliteStore.createCardEntry` enforces that the player character has no lorebook (`PlayerHasNoLorebook`).
- `suspendedEncounterNpcs` captures the full pre-flashback `encounter_npcs` rows for the campaign (active, remote, and departed) so swapping `encounter_npcs` on enter/exit produces zero handle collisions and restores every present-day NPC verbatim.
- Keeping `flashback` inside `scene_state_json` gives automatic snapshot parity on `turns.scene_state_before_json` and `turns.scene_state_after_json` for Regenerate and Delete/Rewind.

### 2.3 Schema v23 Migration (`schema.sql` & `SchemaUpgrades.mjs`)

Builds on Schema v22 (`SchemaUpgrades.Latest = 23`):
- Add two nullable columns to `turns`:
  - `flashback_id TEXT`
  - `flashback_mode TEXT CHECK (flashback_mode IS NULL OR flashback_mode IN ('told', 'private'))`
- Add index:
  - `CREATE INDEX IF NOT EXISTS idx_turns_campaign_flashback ON turns (campaign_id, flashback_id, seq);`
- Migration Step 23 uses `SchemaUpgrades.hasColumn` guards before `ALTER TABLE turns ADD COLUMN ...` and creates the index; existing rows default to `NULL` (normal timeline turns).
- `SqliteStore` turn DTOs hydrate `flashbackId: string | null` and `flashbackMode: string | null`.
- No changes to `card_entries` schema (Schema v21 already supports `EntryKind.Knowledge` with optional `about_name` / `about_character_id` and `author = 'operator'`).

### 2.4 Globally Unique `sceneNumber` & Completed-Scene Tracking

When resuming a suspended present scene (`Scene #3`), `campaigns.scene_state_json.sceneNumber` restores to `3` so present cast keep their uninterrupted `Scene #3` current-scene `CharacterBrain` history (Wave B) without losing mid-conversation context.

To prevent `sceneNumber` collisions and off-by-one scene-completion bugs when a present scene hosts one or more flashbacks:
- Starting a flashback allocates `flashbackSceneNumber = Math.max(currentSceneState.sceneNumber, maxTurnSceneNumber) + 1`.
- Every `sceneChanged === true` scene-number bump in `TurnEngine` (`attemptSceneNumber`, `headerLocationChanged`, final `nextSceneNumber`) and `Director` (`nextState.sceneNumber`) allocates `Math.max(preState.sceneNumber, maxPriorTurnSceneNumber) + 1` instead of `preState.sceneNumber + 1`.
- Inside a flashback, `sceneChanged` (e.g. moving from a courtyard to a throne room mid-flashback) stays within the same `flashback.id` and allocates the next unique `sceneNumber`, while `flashback.suspendedScene.sceneNumber` stays untouched until exit.
- In `TurnEngine` post-turn bookkeeping, `BookPassService` uses `candidateCompletedScene = preState.sceneNumber` (matching `willRunSceneBrainRound`) instead of `nextState.sceneNumber - 1`, so transitioning from resumed `Scene #3` to `Scene #5` (after a flashback at `Scene #4`) passes `Scene #3` — never flashback `Scene #4` — to `BookPassService.runForScene`.

---

## 3. Runtime Engine Behaviour

### 3.1 Entering Flashback Mode (`startFlashback`)

`TurnEngine.startFlashback({ campaignId, mode, povCharacterId, eraLabel, location, castIds, initialNpcs })` (called by `POST /api/campaigns/:id/flashback/start`):
1. Requires idle campaign (`#requireIdleCampaign`), awaits any pending post-turn bookkeeping, and rejects with `ConflictError` (`409`) if `campaign.sceneState.flashback !== null`.
2. Validates `FlashbackMode.label(mode)`, `povCharacterId` (must exist in campaign and not archived when provided), `eraLabel` (string, trimmed, max 120 chars), `location` (non-empty string, max 120 chars), `castIds` (array of valid non-archived cast IDs in campaign), and optional `initialNpcs` (array of `{ name, handle?, role?, demeanor?, appearance?, manner?, wants?, limit?, knowledgeDomains? }`).
3. Snapshots current `sceneState` (as `suspendedScene`, with `flashback` omitted) and `listAllEncounterNpcs(campaignId)` (as `suspendedEncounterNpcs`).
4. Computes `listenerIds`:
   - If `mode === FlashbackMode.Told` and campaign is Ensemble: deduplicated `[...suspendedScene.presentIds, ...suspendedScene.remoteIds]` minus `povCharacterId` (and excluding archived characters).
   - Otherwise: `[]`.
5. Computes flashback `presentIds`: deduplicated `castIds` (Ensemble defaults to `[povCharacterId]` if `castIds` is empty/omitted; Solo includes `playerCharacterId` when present). `remoteIds` starts `[]`.
6. Atomically updates in SQLite (`SqliteStore.startFlashback`):
   - `campaigns.scene_state_json` -> new active flashback state (`sceneNumber: nextUniqueSceneNumber`, frozen present `day`/`timeLabel`/`slotMinutes`/`dayOfWeek`, `location`, `sceneType: SceneType.Private`, `presentIds`, `remoteIds: []`, `offscreenNotes: {}`, `busyLevel: null`, `setting: null`, `facts: []`, `style: SceneStyle.None`, `pinnedStyle: null`, `flashback: frame`).
   - Replaces `encounter_npcs` with validated `initialNpcs` (each marked `presence: 'active'`, `introducedScene: flashbackSceneNumber`, `introducedTurnSeq: maxSeq`), or `[]` when none provided.
7. Does **not** create a turn, does **not** run any LLM call, and does **not** trigger a Brain Round or Book Pass.

### 3.2 Playing Turns Inside a Flashback (`TurnEngine.runTurn`)

When `preState.flashback !== null` (`inFlashback = true`):

1. **Encounter mode & NPC-only player guards (Fork 3 & Fork 4):**
   - Reject `mode === TurnMode.Encounter` with `ConflictError` (`409`, message: `"Encounter triggers are disabled during a flashback."`).
   - When `campaign.playerCharacterId` is **not** in `preState.presentIds` or `preState.remoteIds` (e.g. Lysandra's solo memory/story where Frost was not there):
     - Reject `includePlayer === true` with `RangeError` (`400`).
     - `@:` narration, `@Name:` lines (for cast or walk-ons), and `continueScene` (`Go on...` without `includePlayer`) stay inside the flashback.
     - Unprefixed bare player text (implicit `PlayerBeatKind.Player`) is rejected with `RangeError` (`400`, message: `"The player character is not in this flashback. Use @: narration, @Name: lines, Go on..., or end the flashback to comment in the present."`).
2. **`@Name:` auto-join (Fork 1) with clean `isAwayStoredBeat` & `regenerateLastTurn` parity:**
   - When `PlayerMessageReader.read` runs during an active flashback:
     - Any explicit `@Name:` beat matching an existing non-archived cast member absent from `preState` (`PlayerBeatKind.Absent`) is promoted to `PlayerBeatKind.Character`, recorded in `autoJoinedCastIds`, and merged into `effectivePreState.presentIds` before Director & `SceneRoster` run (so their `CharacterBrain` joins the flashback directly).
     - Any explicit `@Name:` beat matching no cast member and no active flashback NPC (`PlayerBeatKind.WalkOn`) is auto-seeded into `effectivePreEncounterNpcs` as an active flashback-scoped walk-on NPC (slugified handle, `name: trimmedSpeaker`, `presence: 'active'`, `introducedScene: preState.sceneNumber`) before Director runs — so `@Gorr the Red: "I shall defeat the giant!"` immediately places Gorr in `<scene_roster>` for Director and Narrator.
   - **Downstream parity:**
     - `turns.scene_state_before_json` and `turns.encounter_npcs_before_json` continue saving the **pre-auto-join** state so `deleteLastTurnPair` restores the exact pre-turn roster.
     - `PlayerMessageReader.isAwayStoredBeat(turn, beat)` returns `false` whenever `turn.flashbackId !== null` (flashback `@Name:` lines are always in-scene, never away beats, preventing `ScribeIntakeAdapter`, `HistoryWindow`, and `regenerateLastTurn` from treating them as away).
     - `TurnEngine` excludes `autoJoinedCastIds` from `arrivingNonPlayerSet` so auto-joined cast members **do** receive `inSceneUserTurnLines` in their `thisTurn` prompt.
     - `TurnEngine.regenerateLastTurn` re-derives `autoJoinedCastIds` and auto-seeded `@WalkOn:` NPCs from `existingUserTurn.beats` whenever `preState.flashback !== null`, so regenerating a turn that introduced `@Tralliska:` or `@Gorr the Red:` preserves them identically.
3. **Timeline isolation of `priorTurns` & `priorSituation`:**
   - Before building `Director`, `HistoryWindow`, Solo `Narrator`, `CharacterBrain`, and `priorSituation` contexts in `TurnEngine`:
     - When `inFlashback === true`: filter `priorTurns` to ONLY `turn.flashbackId === preState.flashback.id` (never leaking future present-day turns or present-day `priorSituation` into the past).
     - When `inFlashback === false` (normal present play): filter `priorTurns` to exclude ALL turns with `turn.flashbackId !== null` from `Director`, Solo `Narrator`, `HistoryWindow`, and `priorSituation` (for `Private`, listeners/NPCs must never see them; for `Told`, the resumed present scene already holds the standalone `flashbackExit` bridge beat + Scribe `Widen` + `EntryKind.Knowledge`, so raw flashback turns never contaminate present-day context).
4. **Frozen Present Clock, Paused Encounters & Paused Hooks:**
   - **Player scene headers:** Suppress `parsedPlayerHeader` clock/day/weekday mutations (`suppressHeaderClock = true`) whenever `inFlashback === true` (still honoring `parsedPlayerHeader.location` within the flashback).
   - **Encounter roller & hooks:** Do not invoke `EncounterRoller`; pass a frozen inert non-triggered object `{ triggered: false, forced: false, targetKind: null, stance: null, plausibilityRequired: false }` as `encounterRoll` so `Director.planTurn`'s strict validation passes. Pass `campaignHooks: []` to `Director` and skip `CampaignHookRoster.applyPlan` so present-day hooks are never surfaced or mutated.
   - **`SceneGate.evaluate` (`inFlashback: true`):** Forces `autoAdvanceClock = false` and holds present `day`, `timeLabel`, `slotMinutes`, and `dayOfWeek` strictly immutable (ignoring `<time>` and `<duration>` without triggering clock rejections or Director gate replans). Flashback `location`, `facts`, `busyLevel`, and `setting` still update normally.
   - **Era display everywhere (including `Show scene` images):** Update `TurnEngine` (`sceneAnchor`, `BindingSceneAnchorPrefix`, Solo `sceneStateLines`), `StorySlice.build` (optional `flashbackEraLabel`), `HistoryWindow.#formatSceneHeader`, and `SceneImageService.draftPrompt` (replacing `Day N, timeLabel` with `Flashback (${eraLabel || 'Past'})` and filtering flashback turns cleanly by `flashbackId`) so neither text prompts nor `Show scene` image generation leak the present-day calendar into the flashback. Because each flashback allocates a unique `sceneNumber`, `getLatestSceneImageForScene(campaignId, sceneNumber)` automatically isolates flashback images from suspended present-scene images.
5. **Prompt Framing:**
   - `Director`, `Narrator`, and `CharacterBrain` receive a concise `<flashback_frame>` block stating:
     - Mode (`Told by <povName>` vs `Private memory / dream of <povName>`),
     - Era (`eraLabel`) and location,
     - Rule: play the past scene directly in its own era without referencing suspended present-day bystanders or present-day events that have not happened yet.
6. **Witness Isolation & Turn Tagging:**
   - User and assistant turns committed inside a flashback carry `flashbackId: preState.flashback.id` and `flashbackMode: preState.flashback.mode`.
   - `witnessIds` contains **only** the flashback's `presentIds` + `remoteIds` (never the suspended present company).
   - `WitnessFilter.selectWitnessedBeats` preserves `flashbackId` and `flashbackMode` on returned turn snapshots.
   - `CharacterBrain` history uses the flashback-filtered turns (`turn.flashbackId === preState.flashback.id`, further scoped to `turn.sceneNumber === nextState.sceneNumber` when the flashback moves locations) + `WitnessFilter`.
7. **Post-Turn Bookkeeping During Flashback (Fork 5):**
   - **Scribe:** Runs normally per `scribeInterval`, with three flashback-aware updates:
     - `ScribeIntakeAdapter.fromTurns` preserves `flashbackId` and `flashbackMode` on adapted messages.
     - `ScribeService.synthesizeSceneOperations` detects `turn.flashbackId !== null`, forces `reach: ScribeAnswer.Reach.Private`, prefixes the scene summary with `[Flashback — ${eraLabel || 'Past'}]`, and sets `present` strictly to the flashback witnesses' `scribeSubjectId`s.
     - `ScribeAnalyzer` adds a framing note when the batch contains flashback turns: record historical facts in past tense (`[Flashback]`), never end or overwrite present-day `status` or `location` facts for characters in the present timeline, and keep facts scoped to the private flashback scene.
   - **Pedant:** Skipped (`ran: false`) on turns with `flashbackId !== null`. On present-day turns, `PedantService.checkTurn` filters out `flashbackId !== null` messages when constructing `earlierUnread`, `scanWindow`, and `candidateRecentMessages`.
   - **Auto Brain Rounds & Book Pass:** Suppressed (`willRunSceneBrainRound = false`, `willRunBookPass = false`) while `inFlashback === true`. Manual Brain Rounds exclude `flashbackId !== null` turns from characters not in `witnessIds`, skip folding flashback turns into present-day `brain_summaries`, and label witnessed flashback turns `[Past flashback — do not overwrite present-day status/wants]`.

### 3.3 Exiting Flashback Mode (`endFlashback`)

`TurnEngine.endFlashback({ campaignId, signal })` (called by `POST /api/campaigns/:id/flashback/end` — plain JSON response, no SSE, no confirmation modal):

1. Requires idle campaign, rejects with `ConflictError` (`409`) if `campaign.sceneState.flashback === null`, and awaits any pending post-turn bookkeeping.
2. Queries all turns with `campaign_id = campaignId AND flashback_id = flashback.id` ordered by `seq ASC`.
3. **Case A — Zero turns played (cancel/no-op):**
   - Atomically restores `campaigns.scene_state_json = restoredPresentScene` (`suspendedScene` with `flashback: null`) and replaces `encounter_npcs` with `flashback.suspendedEncounterNpcs`.
   - Zero LLM calls, zero bridge turn, zero Scribe/lorebook writes.
4. **Case B — `FlashbackMode.Private` (>= 1 turn played):**
   - If `profile.runsScribe`, runs `scribeService.updateMemory({ campaignId, upToSeq: lastFlashbackSeq, signal, profile })` so any unread flashback turns finish filing privately.
   - Atomically restores `campaigns.scene_state_json = restoredPresentScene` (`flashback: null`) and replaces `encounter_npcs` with `flashback.suspendedEncounterNpcs`.
   - Zero bridge turn, zero `EntryKind.Knowledge` entries, zero Scribe `Widen`. Suspended present company sees nothing.
5. **Case C — `FlashbackMode.Told` (>= 1 turn played, Fork 2 + Fork 7):**
   - **Step 1 — Catch up Scribe (Ensemble):** If `profile.runsScribe`, runs `scribeService.updateMemory({ campaignId, upToSeq: lastFlashbackSeq, signal, profile })` so every flashback fact exists in `scribe_books`, and ensures `scribeSubjectId` exists for `povCharacterId` and every character in `listenerIds` (syncing missing subjects via `ScribeService.syncCharacterSubject`).
   - **Step 2 — Generate exit summary (`FlashbackSummarizer`):**
     - Dedicated stateless module `src/engine/FlashbackSummarizer.mjs` (does **not** call `Narrator.narrate`):
       - Uses campaign's `scribe` model slot (falling back to `director`, routed through `RefusalRouter` + `logicFallback` + `FormatRepair`, logged under `SpendStage.Scribe` and returning `spendIds` to link to the exit turn).
       - Inputs: `povName`, `listenerNames`, `eraLabel`, `flashbackLocation`, `presentLocation`, `prosePov`, `proseTense`, and formatted flashback turns transcript (budgeted via `RequestBudget`).
       - Required XML output:
         - `<bridge>...</bridge>`: 1–3 sentences of Narrator prose grounding the return to `presentLocation` (e.g. Frost finishing recounting his argument with Yeralina before the seal closed to Lysandra, Taryn, Morwen, and Sylphira).
         - `<knowledge>...</knowledge>`: single-line factual summary (<= 450 chars, no angle brackets or newlines, validated via `CardEntryRules.checkText`) capturing what the listeners now know from the story.
       - Deterministic fallback if format repair fails: builds a concise fallback `<bridge>` and `<knowledge>` from `povName`, `eraLabel`, `flashbackLocation`, and final beat excerpt so `endFlashback` never strands the campaign in flashback mode.
   - **Step 3 — Prepare Scribe `Widen` rulings (Ensemble, before commit):**
     - Load current Book state + log; collect every active (non-removed) fact with `firstFlashbackSeq <= fact.position <= lastFlashbackSeq`.
     - **Epistemic safety guard:** Filter strictly to facts the teller (`povSubjectId`) actually knows (`ScribeKnowledge.heard(ScribeKnowledge.audience(state, fact), povSubjectId)`), and skip facts whose audience is already `ScribeKnowledge.Everyone`. This prevents leaking `hidden` facts or closed-scene events that occurred after the teller left the flashback scene.
     - Build one batched `Operator` log entry tagged with `flashbackExitId: flashback.id` containing `{ type: ScribeLogCore.Ruling.Widen, fact: fact.id, to: mergedKnowers, exact: true }` for each qualifying fact (where `mergedKnowers` unions existing audience/widened subject IDs with `listenerSubjectIds`).
     - Update `ScribeReplay` (`src/scribe/ScribeReplay.mjs`) so array-valued `Widen` **unions** with any existing array `fact.widened` instead of overwriting earlier widened audiences.
   - **Step 4 — Single Atomic SQLite Commit (`SqliteStore.commitFlashbackExit`):**
     - Inside one `#runTransaction(...)`:
       1. Restores `campaigns.scene_state_json = restoredPresentScene` (`suspendedScene` with `flashback: null`) and replaces `encounter_npcs` with `flashback.suspendedEncounterNpcs`.
       2. Inserts standalone resumed-scene Narrator bridge turn:
          - `role: TurnRole.Assistant`, `mode: TurnMode.Narrator`, `sceneNumber: suspendedScene.sceneNumber`, `flashbackId: null`, `flashbackMode: null`
          - `witnessIds`: deduplicated `[povCharacterId, ...listenerIds]` (or `[playerCharacterId]` when present in Solo)
          - `sceneStateBefore`: active flashback `sceneState`
          - `sceneStateAfter`: `restoredPresentScene`
          - `encounterNpcsBefore`: current flashback `encounter_npcs`
          - `beats`: one `SpeakerType.Narrator` beat with `<bridge>` text and the same `witnessIds`
          - Links `spendIds` from `FlashbackSummarizer` to the new turn ID.
       3. **Ensemble `EntryKind.Knowledge` creation (Fork 7 Option A):** For each non-archived character in `listenerIds` where `!character.isPlayer` and `character.id !== povCharacterId`, inserts one `card_entries` row (`kind: EntryKind.Knowledge`, `aboutName: povName` capped to `CardEntryRules.Settings.MaxAboutLength`, `aboutCharacterId: povCharacterId`, `text: sanitizedKnowledgeSummary`, `author: EntryAuthor.Operator`, `state: EntryState.Current`) and collects `knowledgeEntryIds`.
       4. Stores `directorPlan: { flashbackExit: { flashbackId, mode: 'told', povCharacterId, povName, eraLabel, listenerIds, knowledgeEntryIds } }` on the exit bridge turn.
       5. Persists the updated `scribe_books` row (with the batched `flashbackExitId` `Widen` entry) inside the **same** transaction so exit turn, restored scene, lorebook entries, and Scribe widening succeed or roll back atomically.

### 3.4 Standalone Tail Detection, Delete / Rewind & Regenerate Symmetry

- **Standalone tail detection (`#isStandaloneAssistantTail`):**
  - Update both `SqliteStore.#isStandaloneAssistantTail` (`src/store/SqliteStore.mjs`) and `ChatView.#isStandaloneAssistantTail` (`public/components/ChatView.mjs`) to recognize a `TurnMode.Narrator` assistant turn whose `directorPlan.flashbackExit` is a plain object as a valid standalone assistant tail.
- **Delete / Rewind (`DELETE /api/campaigns/:id/turns/last` -> `SqliteStore.deleteLastTurnPair`):**
  - Deleting a flashback turn restores `scene_state_before_json` (staying inside the flashback) and flashback `encounter_npcs` as normal.
  - Deleting a standalone `flashbackExit` bridge turn atomically:
    1. Restores `campaigns.scene_state_json` back to the active flashback state (`scene_state_before_json`) and restores flashback `encounter_npcs` (`encounter_npcs_before_json`).
    2. Deletes every `card_entries` row listed in `directorPlan.flashbackExit.knowledgeEntryIds` (for that campaign).
    3. Withdraws the `scribe_books` log entry tagged `flashbackExitId === directorPlan.flashbackExit.flashbackId` and replays the Book cleanly (`ScribeService.withdrawFlashbackExit`).
- **Regenerate (`POST /api/campaigns/:id/turns/regenerate` -> `TurnEngine.regenerateLastTurn`):**
  - When the latest tail is a `flashbackExit` bridge turn, `TurnEngine.regenerateLastTurn` / `Router` returns `409 Conflict` (`ConflictError`: `"Flashback summary turns cannot be regenerated; edit the beat inline or delete it to return to the flashback."`).
  - Works normally on any turn *inside* a flashback (preserving `flashbackId`, `flashbackMode`, `@Name:` auto-joined cast/walk-ons, frozen clock, and flashback framing).

---

## 4. HTTP API & Frontend UI

### 4.1 HTTP Endpoints (`src/http/Router.mjs` + `public/api.mjs`)

- `POST /api/campaigns/:id/flashback/start`
  - Strict payload allowlist: `['mode', 'povCharacterId', 'eraLabel', 'location', 'castIds', 'initialNpcs']` (unknown keys -> `400`).
  - Returns `200 { campaign, encounterNpcs }`.
- `POST /api/campaigns/:id/flashback/end`
  - Strict payload allowlist: `[]` (empty or omitted body; unknown keys -> `400`).
  - Plain JSON route (marked `isLlmRoute` so normal LLM timeout applies while `FlashbackSummarizer` runs).
  - Returns `200 { campaign, encounterNpcs, exitTurn, knowledgeEntryIds, widenedFactCount }`.
- `PATCH /api/campaigns/:id` guardrails:
  - Reject direct `sceneState.flashback` key in `patch.sceneState` with `400` (enter/exit must go through `/flashback/start` and `/flashback/end`).
  - While `existing.sceneState.flashback !== null`, reject **changed** present-clock fields (`day`, `timeLabel`, `slotMinutes`, `dayOfWeek`) or `sceneNumber` with `409` (allowing unchanged values to pass safely when editing flashback `location` or `presentIds`).

### 4.2 Frontend UI (Phone-First, Screen Laws Compliant)

- **`ComposerBar.mjs`:**
  - Adds a compact **`Flashback`** toggle button (disabled while streaming or already in flashback).
  - Clicking **`Flashback`** opens an inline collapsible setup panel directly above the composer (no heavy modal):
    - **Mode toggle** at the top: `Told to present company` (lists listening cast names, or active NPCs in Solo) vs. `Private memory / dream`.
    - **Character (`Teller` / `Viewer`)** select (Ensemble: present/remote cast, defaulting to player; hidden/fixed in Solo).
    - **Era / Time** input (optional, placeholder e.g. `Year 3465 — Before the Schism`) and **Location** input (required, visible `*` marker).
    - **Cast in flashback** checkboxes (Ensemble: defaults to teller/viewer; helper note: `Mention @Name: in any message to pull an existing character or new flashback NPC straight into the scene.`).
    - Actions: `Cancel` (left) and `Start flashback` (rightmost, loading state on submit).
  - While in any flashback:
    - Disables the `Encounter` button.
  - While in an **NPC-only flashback** (`playerCharacterId` not in flashback `presentIds`/`remoteIds`):
    - Disables `Include me` (`includePlayer`) and `Suggest my reply` (`MuseService.suggestPlayerReplies`).
    - Displays a non-dismissible inline cue above the textarea: `<PlayerName> is not in this flashback — use @: narration, @Name: lines, or Go on..., or click End flashback to comment in the present.`
    - Disables bare-player Send when input has no `@:` / `@Name:` marker (server enforces the same rule).
- **`SceneRibbon.mjs`:**
  - When `campaign.sceneState.flashback !== null`, switches into a distinct **Flashback Ribbon** using theme CSS tokens (`--flashback-bg`, `--flashback-border`, `--flashback-accent`, Dark & Light themes):
    - Shows `Flashback` badge, mode (`Told by Frost` / `Private memory · Frost`), `eraLabel`, `location`, keeps **`Show scene`** and **`Edit scene`** available for the flashback, and shows an **`End flashback`** button that submits directly with an immediate loading state (`Ending flashback...`) and **no confirmation dialog** (reversible via `Delete`).
- **`ChatView.mjs` & `SceneChangeSummary.mjs`:**
  - `SceneChangeSummary.formatSceneDividerLabel` and `buildTimelineAnnotations` detect `flashbackId` transitions and `directorPlan.flashbackExit`:
    - Renders `Flashback — <eraLabel> · <location>` start divider on entry and `Back to present — <location>` divider on exit.
    - Suppresses cross-timeline cast/location diff pills in `summarizeMidSceneChanges` whenever adjacent turns cross a flashback boundary.
  - Applies a subtle `.turn-card-flashback` visual frame (CSS tokens only, zero inline styles, reduced-motion safe) on flashback turns.
  - In `ChatView.#createTurnActionBar`: hides `Regenerate` and shows `Delete` on a `flashbackExit` tail; `WorldsApp` `onRequestDelete` shows dedicated delete copy (`"Delete this flashback summary and return to the active flashback?"`).
- **`InspectorDrawer.mjs`:**
  - Now HUD (`InspectorDrawer.mjs`) displays the Flashback badge, `eraLabel`, and flashback `location` instead of present `Day N · timeLabel` while in flashback.
  - `Here Now` / `Scene` tab shows a read-only summary of the suspended present scene alongside the active flashback participants/NPCs, disables/omits present-clock inputs (`day`, `timeLabel`, `dayOfWeek`) and encounter-odds/hook controls while in flashback.
  - After `endFlashback`, `WorldsApp` refreshes campaign, characters/lorebook entries (so new `"Knows about..."` entries appear immediately in `CharacterModal` / `LorebookSection`), Book, and `encounter_npcs`.

---

## 5. Contract Matrix (Producer -> Consumer -> Persistence/Migration -> Templates/Importers/UI -> Verification)

| Contract | Producer | Consumer | Persistence / Migration | Templates / Importers / UI | Verification |
|---|---|---|---|---|---|
| `FlashbackMode` & `scene_state_json.flashback` frame | `POST /flashback/start`, `POST /flashback/end`, `TurnEngine.startFlashback` / `endFlashback` | `TurnEngine`, `SceneGate`, `Director`, `Narrator`, `CharacterBrain`, `StorySlice`, `SceneRibbon`, `ComposerBar`, `InspectorDrawer` | Preserved & validated in `SqliteStore.#normalizeSceneState`; snapshotted in `turns.scene_state_before_json` / `after_json`; rejects nested flashbacks | `FlashbackMode.mjs`, `Router.mjs`, `WorldsApi`, `ComposerBar`, `SceneRibbon`, `InspectorDrawer` (Now HUD + Scene tab); templates unaffected (`flashback: null`) | Unit tests: start/end/cancel round-trip, nested flashback `409`, `PATCH` direct `flashback` `400` & changed-clock `409` vs unchanged-clock pass, exact restoration of `suspendedScene` + `suspendedEncounterNpcs`, unique `sceneNumber` across 2 flashbacks in one scene + `BookPassService` completed-scene `preState.sceneNumber` |
| `turns.flashback_id` & `turns.flashback_mode` (Schema v23) | `TurnEngine.runTurn` when `preState.flashback !== null` | `ScribeService`, `ScribeIntakeAdapter`, `ScribeAnalyzer`, `PedantService`, `WitnessFilter`, `BrainRoundService`, `FlashbackSummarizer`, `HistoryWindow`, `SceneImageService`, `ChatView`, `SceneChangeSummary` | Schema v23 `ALTER TABLE turns ADD COLUMN flashback_id` + `flashback_mode` + `idx_turns_campaign_flashback` | `SqliteStore` turn hydration; `SceneImageService.draftPrompt` flashback era + turn scoping; `ChatView` & `SceneChangeSummary` dividers, `.turn-card-flashback`, suppressed cross-boundary change pills | Unit tests: v22->v23 migration preserving existing turns with `NULL`, flashback turn persistence & filtering across `TurnEngine`/`PedantService`/`WitnessFilter`/`ScribeIntakeAdapter`/`SceneImageService`, zero `Private` leakage into Director/Solo Narrator/`priorSituation` |
| `@Name:` flashback auto-join & NPC-only guards | `PlayerMessageReader.read`, `TurnEngine.runTurn` | `SceneRoster`, `Director`, `Narrator`, `CharacterBrain`, `ComposerBar`, `Router` | Pre-join state stays in `scene_state_before_json`/`encounter_npcs_before_json`; `isAwayStoredBeat` returns `false` on flashback turns; auto-joined cast excluded from `arrivingNonPlayerSet`; `regenerateLastTurn` re-derives auto-joins | `ComposerBar` disables `Encounter`, `Include me`, `Suggest my reply`, and bare-player send when player not in flashback cast; server rejects `Encounter`, `includePlayer: true`, and bare player input | Unit tests: `@CastName:` promotes into flashback `presentIds` + receives `thisTurn`, `@Gorr the Red:` seeds active flashback walk-on NPC, `regenerateLastTurn` preserves both, `deleteLastTurnPair` restores pre-join roster, NPC-only bare text / `includePlayer` / `Encounter` rejected |
| Frozen present clock, era display & paused encounters/hooks | `TurnEngine.runTurn` (`inFlashback: true`) | `SceneGate.evaluate`, `Director`, `Narrator`, `CharacterBrain`, `StorySlice`, `HistoryWindow`, `SceneRibbon`, `InspectorDrawer` | Present `day`/`timeLabel`/`slotMinutes`/`dayOfWeek` and `campaign_hooks` immutable; `parsedPlayerHeader` clock shifts suppressed; inert `encounterRoll` passed to `Director.planTurn` | `SceneRibbon` & `InspectorDrawer` Now HUD render `eraLabel` + `location`; `InspectorDrawer` disables clock/hook edits | Unit tests: `SceneGate` & `parsedPlayerHeader` ignore clock jumps in flashback, inert `encounterRoll` accepted by `Director.planTurn`, `campaign_hooks` untouched, `StorySlice`/`HistoryWindow`/`sceneAnchor` show `eraLabel` instead of `Day N` |
| 3-layer `"as told by"` handoff & standalone exit tail symmetry | `TurnEngine.endFlashback`, `FlashbackSummarizer`, `ScribeService`, `ScribeReplay`, `SqliteStore.commitFlashbackExit` | `CharacterBrain` (resumed scene + `<lorebook>` `Knows about...`), `ScribeKnowledge` / `StorySlice`, `SqliteStore.#isStandaloneAssistantTail`, `ChatView.#isStandaloneAssistantTail`, `Router`, `WorldsApp` | Atomic transaction commits bridge turn (`directorPlan.flashbackExit.knowledgeEntryIds`), `card_entries` (`kind='knowledge'`, `!isPlayer`), and `scribe_books` batched `Widen` (`exact: true`, POV-known filter, array union, `flashbackExitId` tag) | `Router.mjs` `/flashback/end` + `409` on regenerate exit tail; `ChatView` hides `Regenerate` / keeps `Delete` on exit tail; `WorldsApp` delete copy & post-exit refresh | Unit tests: `Private` exit has zero bridge/knowledge/widen; `Told` exit filters `!isPlayer` for `card_entries` (NPC POV with player listening succeeds!), filters POV-known facts only, unions prior `widened` arrays, keeps non-listeners excluded; `DELETE /turns/last` restores flashback state, removes `knowledgeEntryIds`, and withdraws `flashbackExitId` `Widen` rulings; `POST /turns/regenerate` returns `409` |

---

## 6. Implementation Wave Split

- **Task 1 (Schema v23, Store, Scribe Batch/Union & `FlashbackSummarizer`):**
  - `src/store/enums/FlashbackMode.mjs`, `src/store/schema.sql`, `src/store/SchemaUpgrades.mjs`, `src/store/SqliteStore.mjs` (`#normalizeSceneState`, `startFlashback`, `commitFlashbackExit`, `#isStandaloneAssistantTail`, `deleteLastTurnPair`/`deleteLastAssistantTurn` cleanup of `knowledgeEntryIds`), `src/scribe/ScribeReplay.mjs` (array union on `Widen`), `src/scribe/ScribeLogCore.mjs` / `src/scribe/ScribeService.mjs` (batched `flashbackExitId` `Widen` + `withdrawFlashbackExit` + flashback private scene synthesis), `src/engine/FlashbackSummarizer.mjs` + unit tests (`tests/flashback-store.test.mjs`).
- **Task 2 (TurnEngine, SceneGate, Prompts, SceneImageService, Isolation & HTTP API):**
  - `src/engine/TurnEngine.mjs` (`startFlashback`, `endFlashback`, `@Name:` auto-join + regenerate parity, NPC-only/Encounter guards, unique `sceneNumber`, `BookPassService` `preState.sceneNumber` fix, frozen clock & header clock suppression, inert `encounterRoll`, `priorTurns`/`priorSituation` isolation), `src/engine/PlayerMessageReader.mjs` (`isAwayStoredBeat`), `src/engine/SceneGate.mjs`, `src/engine/StorySlice.mjs`, `src/engine/HistoryWindow.mjs`, `src/engine/WitnessFilter.mjs`, `src/engine/SceneImageService.mjs` (flashback era line & turn isolation for `Show scene`), `src/engine/Director.mjs`, `src/engine/Narrator.mjs`, `src/engine/CharacterBrain.mjs`, `src/scribe/ScribeIntakeAdapter.mjs`, `src/scribe/ScribeAnalyzer.mjs`, `src/scribe/PedantService.mjs`, `src/brain/BrainRoundService.mjs`, `src/http/Router.mjs` + integration tests (`tests/flashback-engine.test.mjs`, `tests/flashback-http.test.mjs`).
- **Task 3 (Frontend UI — Composer Setup, Flashback Ribbon, Transcript Dividers & Inspector Guards):**
  - `public/api.mjs`, `public/app.mjs`, `public/components/ComposerBar.mjs`, `public/components/SceneRibbon.mjs`, `public/components/ChatView.mjs`, `public/components/SceneChangeSummary.mjs`, `public/components/InspectorDrawer.mjs`, `public/styles.css` + UI tests (`tests/flashback-ui.test.mjs`).

---

## 7. Non-Goals & Deferred V2 Additions

- **Deferred to V2 (operator-approved backlog):**
  - Editable exit-summary preview panel before committing `"as told by"` (allowing operator tweaks to `<bridge>` and `<knowledge>` before listeners receive them).
  - Director-triggered single-turn flashback cutaways (auto-closing before player input).
  - Inline `<flashback>...</flashback>` composer shorthand for one-turn flashbacks.
  - Historical / flashback-only persistent Cast card flag (e.g. giving Yeralina a dedicated Cast `CharacterBrain` excluded from present-day rosters).
- **Explicit non-goals in v1:**
  - Nested flashbacks (flashback inside a flashback).
  - Elapsed present-day time stepping on `"as told by"` exit (present clock resumes at the exact frozen time and advances naturally on the next present turn).
