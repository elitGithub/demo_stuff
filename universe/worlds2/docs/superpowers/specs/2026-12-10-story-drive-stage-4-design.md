# Story Drive Stage 4: NPC Personalities, Ensemble NPC Records, Standalone Forced Encounters & Scene-Aware Stance

Date: 2026-12-10
Scope: `universe/worlds`
Parent Spec: `docs/superpowers/specs/2026-12-05-story-drive-design.md` (Parts A & H)
Status: Approved by operator (2026-12-10)

---

## 1. Goal & Scope

Complete **Story Drive Stage 4** (`RP #7` in `docs/RP-TUNING-LEDGER.md`) and two companion playtest improvements ruled by the operator on 2026-12-10:

1. **NPC Personality (`manner`, `wants`, `limit`) on `encounter_npcs`:** Every encounter NPC / walk-on in both Solo and Ensemble carries a structured personality (`manner` described by observable behaviour, `wants` in the scene, `limit` they will not cross) written on `<npc_add>`, locked once non-empty, and gated on updates (`<npc_update>` and `<npc_add>` deduplication against an existing NPC) by the Part H player-mention gate.
2. **Persistent `encounter_npcs` in Ensemble (replacing bare-string `activeWalkOns` / `<walkons>`):** Ensemble walk-ons and rolled strangers become full `encounter_npcs` rows using the same `<npc_add>`, `<npc_update>`, `<npc_leave>`, `<npc_stay>`, `<npc_return>` tags, `encounter_npcs_before_json` turn snapshots, `/api/campaigns/:id/encounter-npcs` CRUD + generator routes, and `EncountersTab` Active/Departed UI as Solo.
3. **Mode-scoped visibility & cast-isolation safety:** Ensemble `Narrator` receives full `<active_encounters>` (including `manner`, `wants`, `limit`); Ensemble `CharacterBrain` receives an observable-only `<active_encounters>` (no `wants` or `limit`); `D10` and `N14` remain Solo-only in `RuleLines` while Ensemble `Director` and `Narrator` carry explicit `<active_encounters>` walk-on fixed lines that never touch named cast.
4. **Standalone assistant turn on empty forced `Encounter`:** When the operator triggers `mode: 'encounter'` with empty text, no fake `*(Encounter)*` user turn or chat bubble is created. The turn commits as a standalone `assistant` turn (`userTurn: null`) with `sceneStateBefore`, `encounterNpcsBefore`, and optional `oocNudge` stored directly on that assistant turn; Regenerate and Delete support standalone encounter turns cleanly.
5. **Scene-aware encounter stance:** When `forcedRelation` is empty, `EncounterRoller` reduces `enemy` / hostile stance weight to `0.25x` in `private` scenes (both Solo and Ensemble), and `Director` treats `encounterRoll.stance` as a scene-checked baseline rather than a rigid mandate, downgrading implausible hostility in safe/controlled spaces (e.g., the player's own castle bedroom) unless active story threats justify it.

### Non-Goals

- Story Drive Stage 5 (saved campaign hooks) and World Lorebook (`#4`) — queued next as a combined spec.
- Unified Solo `@Name:` speaker cards, Walk-On Promotion Wizard, Encounter Regions, and Large Encounter Groups — separate ledger items.
- Changing how Ensemble `EncounterRoller.rollEncounter` chooses `targetKind` (`cast` vs `stranger`) or adding Solo species/gender/age slot rolling to Ensemble.
- Adding a `remote` presence tier to `encounter_npcs` (parked backlog item).

---

## 2. Locked Operator Rulings (2026-12-05 & 2026-12-10)

| # | Decision | Choice |
|---|---|---|
| D-A1 | NPC personality fields | `manner`, `wants`, `limit` on `encounter_npcs`; max length `600` chars (matching `MaxAppearanceLength`); sanitized identically to `appearance`. |
| D-A2 | Personality gate (Part H) | Empty -> non-empty via `<npc_update>` (or `<npc_add>` dedup) always applies (initial fill for legacy/minimal rows). Changing an existing non-empty `manner`, `wants`, or `limit` applies **only** when `visiblePlayerText` (after `PrivateThoughts` stripping) names the NPC (name match or content word of handle or role); otherwise blocked and logged in `gateRejections`. |
| D-A3 | Character visibility | `CharacterBrain` sees active NPC `handle`, `name`, locked traits (`species`/`gender`/`age`), `appearance`, `role`, `demeanor`, `status`, and `manner` — **never** `wants` or `limit`. |
| D-A4 | People who belong to the place | In both Solo and Ensemble, Director may add place-native NPCs without `encounterRoll.triggered` when a scene starts/changes **or** when the player turns to someone, up to the current `busyLevel`. |
| S4-1 | Ensemble UI, API & legacy `activeWalkOns` (Option A) | Add `Encounters` tab to Ensemble Inspector (`#EnsembleTabs`), open `/encounter-npcs` CRUD + `/generate/encounter-npcs` and the full Active/Departed NPC section in `EncountersTab` (including `manner`, `wants`, `limit`) to both Solo and Ensemble, gate Solo-only slot config controls in `EncountersTab` to Solo. Replace Ensemble Scene tab's bare-string `Active Walk-ons` editor with read-only active NPC chips (pointing to Encounters to edit). Migrate non-empty `sceneState.activeWalkOns` strings into minimal active `encounter_npcs` rows on schema v8 upgrade and clear `activeWalkOns`. |
| S4-2 | Standalone empty forced `Encounter` | When `mode === 'encounter'` and `rawText.trim().length === 0`, commit a standalone `assistant` turn (no `user` turn, no `*(Encounter)*` bubble/text). Support Regenerate and Delete on standalone encounter turns. When `mode === 'encounter'` has non-empty text, keep the existing `user + assistant` pair behaviour. |
| S4-3 | Scene-aware encounter stance (Option A) | When `forcedRelation` is empty: (1) `EncounterRoller` multiplies `enemy` / `hostile` stance weight by `0.25` when `sceneType === 'private'` (both Solo and Ensemble); (2) `Director` treats `encounterRoll.stance` as a scene-checked baseline and downgrades implausible hostility in safe/controlled spaces unless active story threats justify it. |
| S4-4 | Ensemble `D10` / `N14` & cast isolation (Option A) | Keep `D10` and `N14` in `RuleLines.Settings.SoloOnlyIds`. Add explicit Ensemble-scoped fixed lines in `Director` and `Narrator` driving `<active_encounters>` walk-ons by their `manner`/`wants`/`limit` while never voicing named cast. |

---

## 3. Data Model & Schema Upgrade (v8)

### 3.1 `encounter_npcs` columns (`src/store/schema.sql`, `src/store/SchemaUpgrades.mjs`)

Add three `TEXT NOT NULL DEFAULT ''` columns to `encounter_npcs`:

- `manner` — observable behavioural traits (never bare adjectives).
- `wants` — what the NPC is after in the current scene.
- `npc_limit` — a line the NPC will not cross. *(Named `npc_limit` in SQL to avoid the `LIMIT` SQL reserved keyword; mapped to JS DTO property `limit` throughout the store, engine, HTTP API, and UI.)*

### 3.2 Schema Upgrade v8 (`SchemaUpgrades.Latest = 8`)

In `SchemaUpgrades.steps` version `8`:
1. Add `manner`, `wants`, `npc_limit` (`TEXT NOT NULL DEFAULT ''`) to `encounter_npcs` if missing (guarded via `SchemaUpgrades.hasColumn`).
2. Migrate legacy `activeWalkOns`:
   - Scan `campaigns` whose `scene_state_json` parses to an object with a non-empty `activeWalkOns` array.
   - Preload existing handles (`SELECT handle FROM encounter_npcs WHERE campaign_id = ?`) into `takenHandles`, plus existing active NPC lowercase names to avoid colliding with pre-existing rows.
   - Deduplicate `sceneState.activeWalkOns` case-insensitively (`trimmed.toLowerCase()`), skipping blanks.
   - For each unique non-empty walk-on string:
     - Allocate a unique handle via `EncounterNpcRoster.normalizeHandle(walkOnName)` + `EncounterNpcRoster.disambiguateHandle(baseHandle, takenHandles)` and add it to `takenHandles`.
     - Insert an active `encounter_npcs` row (`id: randomUUID()`, `handle`, `name: walkOnName`, `species/gender/age/appearance/role/demeanor/status/manner/wants/npc_limit: ''`, `active: 1`, `introduced_scene: sceneState.sceneNumber ?? 1`, `introduced_turn_seq: maxTurnSeq`, `left_turn_seq: null`).
   - Rewrite `scene_state_json` with `activeWalkOns: []` so the legacy list is drained cleanly.
   - In `SqliteStore.#parseSceneState` and `#normalizeSceneState`: treat `activeWalkOns` as optional (defaulting to `[]` if omitted) so older turn snapshots and newer `sceneState` objects both normalize cleanly without throwing; never populate `activeWalkOns` on new turns.

### 3.3 Store Contract (`src/store/SqliteStore.mjs`)

- Add `manner`, `wants`, `limit` (each validated with `MaxNpcAppearanceLength = 600` and control/angle-bracket sanitization) to:
  - `Settings.NpcCreateKeys`, `Settings.NpcUpdateKeys`, `Settings.WizardOpeningNpcKeys`
  - `#normalizeNpcCreateDto`, `#insertEncounterNpcRow`, `#mapEncounterNpc`, `#validateEncounterNpcRows`, `#replaceEncounterNpcsInTx`, `updateEncounterNpc`.
- Remove the `OpeningNpcsSoloOnly` guard in `createCampaignFromWizard` (`SqliteStore.mjs:4991-4993`) so both Solo and Ensemble campaigns may initialize opening `encounter_npcs`.
- Update `#validateAssistantTurn` and `#storeAssistantTurn` to accept optional `oocNudge = null` (string or null) and persist it into `turns.ooc_nudge` so standalone encounter OOC nudges survive reload and `regenerateLastTurn`.
- Add `commitStandaloneAssistantTurn({ campaignId, assistantTurn, assistantBeats, nextSceneState, spendIds = [], sceneStateBefore, encounterNpcsBefore = null, nextEncounterNpcs = null })`:
  - Inserts a single `assistant` row at `seq = max_seq + 1` with `scene_state_before_json = JSON.stringify(sceneStateBefore)`, `scene_state_after_json = JSON.stringify(normalizedNextSceneState)`, `encounter_npcs_before_json`, `ooc_nudge = assistantTurn.oocNudge ?? null`, `mode = assistantTurn.mode`, `raw_text = assistantTurn.rawText`, `director_plan_json`, `truncated`.
  - Updates `campaigns.scene_state_json`, replaces `encounter_npcs` if `nextEncounterNpcs !== null`, links `spend_log.turn_id`, bumps `sync_meta.local_change_seq`.
  - Returns `{ userTurn: null, assistantTurn }`.
- Add `replaceStandaloneAssistantTurn({ campaignId, previousAssistantTurnId, assistantTurn, assistantBeats, nextSceneState, spendIds = [], sceneStateBefore, encounterNpcsBefore = null, nextEncounterNpcs = null })`:
  - Atomically deletes `previousAssistantTurnId` (verifying it is still the latest turn and `role === 'assistant' && mode === TurnMode.Encounter`), inserts the replacement standalone `assistant` turn with the same `seq`, updates `campaigns.scene_state_json` and `encounter_npcs`, links `spend_log`, and bumps `sync_meta.local_change_seq` inside one SQLite transaction. Aborted/failed regenerations never lose the existing turn.
- Add `getLatestRegenerableTurn(campaignId)`:
  - Reads the latest 2 turns (`ORDER BY seq DESC LIMIT 2`).
  - If tail is `(user, assistant)` -> `{ kind: 'pair', userTurn, assistantTurn }`.
  - If tail is a single `assistant` turn not preceded by a `user` turn (`rows.length === 1 || rows[1].role !== 'user'`), with `row.mode === TurnMode.Encounter` and `row.scene_state_before_json !== null` -> `{ kind: 'standalone_encounter', userTurn: null, assistantTurn }`.
  - Otherwise -> `null`. *(Opening turn #1 stores `scene_state_before_json`, so protection relies on `mode === TurnMode.Encounter` — opening turns always use `narrator` or `normal`.)*
- Extend `deleteLastTurnPair(campaignId)`:
  - When `rows[0].role === TurnRole.Assistant && (rows.length === 1 || rows[1].role !== TurnRole.User) && rows[0].mode === TurnMode.Encounter && rows[0].scene_state_before_json !== null`, delete only `rows[0]`, restore `scene_state_before_json` + `encounter_npcs_before_json`, roll back `scribe_books.last_turn_seq`, bump `changeSeq`, and return `{ deletedUserTurnId: null, deletedAssistantTurnId: rows[0].id, deletedSeqs: [Number(rows[0].seq)], restoredSceneState, restoredEncounterNpcs }`.
  - Otherwise preserve exact existing `(user, assistant)` pair deletion semantics (still rejecting deletion of a standalone non-encounter opening turn).

---

## 4. Profile Split & Engine Wiring

### 4.1 `CampaignTypeProfile.mjs`

Decouple **encounter NPC roster support** from **Solo-only encounter slot rolling & Solo narrator mode**:

- Set `usesEncounterNpcs: true` on **both** `CampaignType.Ensemble` and `CampaignType.Solo`.
- Add `usesSoloEncounterSlots: boolean` (`false` for Ensemble, `true` for Solo).
- Audit every existing `profile.usesEncounterNpcs` branch across `TurnEngine.mjs`, `Director.mjs`, and `Router.mjs`:
  - **Keep on `profile.usesEncounterNpcs` (now both modes):** loading `preEncounterNpcs`, passing `encounterNpcs` to `Director.planTurn`, parsing `<npc_*>` tags, applying `EncounterNpcRoster.applyPlan`, snapshotting `encounterNpcsBefore` + saving `nextEncounterNpcs`, emitting `encounterNpcs` on `committed`/`done`, passing active NPCs to `PlayerMessageReader.read`, adding arrived/left NPC lines to `narratorDirection`, and building `<active_encounters>` for Narrator (and observable-only for CharacterBrain).
  - **Move to `profile.usesSoloEncounterSlots` (Solo only):** `isSolo` branch in `Director.mjs`, calling `EncounterRoller.rollSoloEncounter` vs `EncounterRoller.rollEncounter`, using `encounterBrief` as primary direction in Solo empty encounter mode, and building the Solo-style `<scene_state>` + Solo `Narrator.buildMessages` branch vs the Ensemble `StorySlice` + `Narrator.buildMessages` branch.

### 4.2 `EncounterNpcRoster.mjs`

1. **New fields (`manner`, `wants`, `limit`):**
   - `Settings.MaxPersonalityLength = 600` (matching `MaxAppearanceLength`).
   - Preserved when cloning `preNpcs` (`manner`, `wants`, `limit`, defaulting missing strings to `''`), sanitized on `<npc_add>` and `<npc_update>`.
2. **Personality gate (Part H) inside `applyPlan`:**
   - `applyPlan` accepts optional `playerText = ''` (the turn's `visiblePlayerText`, with `((...))` stripped).
   - Shared gating helper applies identically to both `<npc_update>` and `<npc_add>` deduplication against an existing active/departed NPC, for each field in `['manner', 'wants', 'limit']`:
     - If incoming value is empty -> no-op.
     - If incoming value equals existing value -> no-op.
     - If existing value is empty -> **apply** (initial fill for legacy/minimal rows).
     - If existing value is non-empty -> check `EncounterNpcRoster.#playerNamesNpc(playerText, targetNpc)`:
       - Tokenize `playerText` via `GlossaryMatcher.tokenize(playerText)` into `playerTokens`.
       - Match succeeds if:
         - `targetNpc.name` is non-empty and its full token phrase appears in `playerTokens` OR any content token of `name` (length >= 3, not in `SceneGate.Settings.StopWords`) appears in `playerTokens`, **OR**
         - any content token (length >= 3, non-stop-word) of `targetNpc.handle` appears in `playerTokens`, **OR**
         - any content token (length >= 3, non-stop-word) of `targetNpc.role` appears in `playerTokens`.
       - If matched -> **apply** updated value.
       - If not matched -> **reject**, leave existing value unchanged, and push frozen `{ kind: 'npc_personality', reason: 'npc_personality_blocked', handle: targetNpc.handle, field }` into `rejectedChanges`.
   - `applyPlan` returns `{ nextNpcs, arrivedNpcs, leftNpcs, rejectedChanges }`.
3. **`formatActiveBlock` visibility mode:**
   - Add option `includePrivatePersonality = true` (default `true` for Director & Narrator; `false` for `CharacterBrain`).
   - Full mode (`includePrivatePersonality: true`) appends `Manner: <manner>`, `Wants: <wants>`, `Limit: <limit>` (each when non-empty).
   - Observable-only mode (`includePrivatePersonality: false`) appends `Manner: <manner>` (when non-empty) and **omits** `Wants` and `Limit`.

### 4.3 `EncounterRoller.mjs` (Scene-Aware Stance — Option A)

- Add `Settings.PrivateEnemyWeightFactor = 0.25` and `Settings.HostileStancePattern = /\b(?:enemy|enemies|hostile|ambush|attacker|bandit|raider|assassin)\b/i`.
- When `forcedRelation.length === 0` and `sceneType === SceneType.Private`:
  - **Ensemble (`rollEncounter`):** pick via `pickWeighted` from `[ { label: 'enemy', weight: 0.25 }, { label: 'friendly', weight: 1 }, { label: 'chatter', weight: 1 } ]` (enemy drops from 33.3% to 11.1%; `Public` keeps `1:1:1`).
  - **Solo (`rollSoloEncounter`):** scale weight by `0.25` for any entry in the configured (or default) `stances` list whose `label` matches `HostileStancePattern` before `pickWeighted` (`Public` keeps configured weights unchanged).
  - When `forcedRelation` is non-empty, `forcedRelation` still takes precedence unchanged.

### 4.4 `Director.mjs`

1. **Split `isSolo` vs `usesEncounterNpcs`:**
   - `const isSolo = profile.usesSoloEncounterSlots;`
   - `const usesEncounterNpcs = profile.usesEncounterNpcs;`
   - Remove the `Array.isArray(preState.activeWalkOns)` precondition check (`Director.mjs:490-492`).
   - Decouple `<direction>` responder parsing (`!isSolo`) from `<npc_*>` tag parsing (`usesEncounterNpcs`) at `Director.mjs:1521` so Ensemble runs **both**.
2. **Tag format, packing & cast collision guard (both Solo and Ensemble):**
   - `<npc_add>` and `<npc_update>` add `manner`, `wants`, `limit` attributes (all optional on parse, requested in prompt format).
   - Ensemble Director removes `<walkons .../>` from its prompt and parser, removes `ACTIVE WALK-ONS:` from user sections, and packs `<active_encounters>` and `<departed_encounters>` in `beforeHistorySections` ahead of `glossary`, `wants`/`preferences`, and `history`.
   - Ensemble Director prompt includes `<npc_add>`, `<npc_update>`, `<npc_leave>`, `<npc_stay>`, `<npc_return>` with physical-presence and locked-trait rules, plus an explicit rule: **never** emit `<npc_add>` for named cast members listed in `CAST ROSTER` (they use `<present>`/`<remote>`).
   - **Duplicate cast guard in `TurnEngine` / `Director`:** Strip any Ensemble `<npc_add>` whose `name` or `handle` matches a non-archived cast character's `name`, `slug`, or `alias` (case-insensitive) before `EncounterNpcRoster.applyPlan`.
3. **Behavioural personality instruction (both modes):**
   - Fixed rule: when adding an NPC via `<npc_add>`, write `manner` as observable behaviour (never bare adjectives like `"sleazy"`), `wants` as what they are after in this scene, and `limit` as a concrete line they will not cross (e.g. `manner="oily flattery, upsells everything" wants="push the price up before handing over the key" limit="keeps a deal once coin is paid"`). For existing active NPCs with blank `manner`/`wants`/`limit`, fill them via `<npc_update>`.
4. **Place-native NPCs rule (both modes, Dec 5 decision 13):**
   - May emit `<npc_add>` without `encounterRoll.triggered` for people who naturally belong to the current place **when a scene starts/changes OR when the player turns to someone**, only as many as the current `busyLevel` fits. Later unprompted arrivals still require `encounterRoll.triggered` or player input.
5. **Ensemble walk-on macro intent line (Fork 3 Option A):**
   - In Ensemble Director `<narrator>` format & rules: when active walk-ons exist in `<active_encounters>`, note what those walk-ons want or press toward this turn in `<narrator>` while keeping named cast reactions strictly in `<direction>` tags.
6. **Scene-aware encounter stance rule (Fork 2 Option A, both modes):**
   - When `forcedRelation` is empty, treat `encounterRoll.stance` as a **scene-checked baseline, not a rigid mandate**: weigh current location, scene visibility (`private`/`public`), busy level, and story context. In safe or controlled spaces (such as the player's own room in their castle, a friendly home, or a guarded ally hub), downgrade an `enemy` / hostile roll to a neutral, curious, or friendly arrival unless active story threats (ongoing siege, active bounty/assassin plot, enemy territory) make hostility plausible.
7. **Empty forced encounter input:**
   - When `isStandaloneEmptyEncounter` is true, pass a neutral cue in `CURRENT TURN INPUT` (e.g. `[Forced encounter trigger — no player message; introduce the rolled encounter naturally into the current scene]`) instead of `Player: *(Encounter)*`.

### 4.5 `Narrator.mjs`, `CharacterBrain.mjs` & `TurnEngine.#assembleBudgetedContext`

1. **Solo `Narrator`:**
   - Receives `<active_encounters>` with `Manner`, `Wants`, `Limit`.
   - Rule 4 adds `manner`, `wants`, and `limit` alongside locked traits.
2. **Ensemble `Narrator`:**
   - `TurnEngine` formats full `<active_encounters>` (`includePrivatePersonality: true`) via `EncounterNpcRoster.formatActiveBlock`, accounts for it in `TurnEngine.#assembleBudgetedContext`, passes `activeEncountersText` into `Narrator.buildMessages`, and includes active NPC fields in Ensemble's glossary haystack.
   - `Narrator.buildMessages` appends `<active_encounters>` in system context for Ensemble too.
   - Ensemble rules 1 & 4 (`Narrator.mjs:252, 255`): treat `<active_encounters>` as binding canon alongside `<glossary>` and `<story_state>`; drive active walk-on NPCs in `<active_encounters>` from their `manner` and `wants` within their `limit` (using `@Name:` beats for distinct walk-on speech/action) while **never** voicing or using `@Name:` for named cast members (Fork 3 Option A).
   - Ensemble quiet-room check (`TurnEngine.mjs:1857`): triggers when active `encounter_npcs` count is `0`, `arrivedEncounterNpcs.length === 0`, `!plan.encounterAccepted`, and (`sceneType === 'private'` or `busyLevel === 'empty'`).
   - Run Narrator in Ensemble whenever `arrivedEncounterNpcs.length > 0 || leftEncounterNpcs.length > 0` (in addition to existing triggers).
3. **Ensemble `CharacterBrain`:**
   - Update **both** `CharacterBrain.reply` (`421-485`) and `CharacterBrain.buildMessages` to accept and forward `activeEncountersText = ''`.
   - `TurnEngine` builds observable-only `<active_encounters>` (`includePrivatePersonality: false` — omitting `wants` and `limit`) under `charBudget`, accounts for it in `#assembleBudgetedContext`, and inserts it into the character's system context beside `<glossary>` / `<story_state>`.
4. **Standalone empty forced encounter (`thisTurn`):**
   - When `isStandaloneEmptyEncounter` is true, `userTurnText` is `''`. `Narrator.buildMessages` and `CharacterBrain.buildMessages` already omit `thisTurn` when empty while keeping `[Stage note]...[/Stage note]` non-empty — zero `*(Encounter)*` text ever enters any prompt.

### 4.6 Ordering, Standalone Empty Forced Encounter & Route/Store Parity (`TurnEngine.mjs`, `Router.mjs`)

1. **`encounterArrived` & Gate Rejection Ordering (`TurnEngine.mjs`):**
   - `encounterArrived = plan.encounterAccepted || (!plan.directorMissed && (plan.npcAdds.length > 0 || plan.npcReturns.length > 0)) || (profile.usesCharacterBrains && arrivingCastCount > 0)`.
   - Run `EncounterNpcRoster.applyPlan` (with `playerText: visiblePlayerText`, `sceneNumber: nextSceneNumber`, `turnSeq: targetTurnSeq`) right after `SceneGate.evaluate`, merge `rosterResult.rejectedChanges` into `allRejectedChanges = Object.freeze([...gateResult.rejectedChanges, ...rosterResult.rejectedChanges])`, log `allRejectedChanges` once under `SceneGate`'s log scope, freeze `gatedPlan` with `gateRejections: allRejectedChanges`, and emit `DirectorDone` with that complete `gatedPlan`.
2. **`TurnEngine.runTurn` (Standalone Empty Forced Encounter):**
   - Detect `isStandaloneEmptyEncounter = (existingUserTurn === null && existingStandaloneTurn === null && mode === TurnMode.Encounter && rawText.trim().length === 0) || existingStandaloneTurn !== null`.
   - Never synthesize `EncounterFallbackText` (`'*(Encounter)*'`).
   - `visiblePlayerText = ''`; `targetTurnSeq = existingStandaloneTurn !== null ? existingStandaloneTurn.seq : maxPriorSeq + 1`.
   - In `ReplyLog` action selection (`1395`), log `ReplyLogAction.Regenerate` whenever `existingUserTurn !== null || existingStandaloneTurn !== null`.
   - Include `oocNudge: isStandaloneEmptyEncounter ? normalizedOocNudge : null` on `assistantPayload`.
   - Commit via `commitStandaloneAssistantTurn` (new turn) or `replaceStandaloneAssistantTurn` (regenerate), yielding `{ userTurn: null, assistantTurn }`.
   - Guard `committedUserTurnId = committed.userTurn?.id ?? null` (`2651`) and exclude `null` when building the post-commit turn array for Scribe (`2674`).
   - Emit SSE `committed` with `{ userTurn: committed.userTurn, assistantTurn: committed.assistantTurn, sceneState: nextState, encounterNpcs: nextEncounterNpcs }`.
3. **`TurnEngine.regenerateLastTurn` & `deleteLastTurnPair`:**
   - `regenerateLastTurn` uses `this.#store.getLatestRegenerableTurn(campaignId)`:
     - On `kind === 'pair'`: existing flow (now also using `encounterNpcsBefore` in Ensemble).
     - On `kind === 'standalone_encounter'`: uses `preState = assistantTurn.sceneStateBefore`, `preEncounterNpcs = assistantTurn.encounterNpcsBefore ?? currentNpcs`, `mode = TurnMode.Encounter`, `rawText = ''`, `oocNudge = assistantTurn.oocNudge`, `existingStandaloneTurn = assistantTurn`, `priorTurns` excluding `assistantTurn`.
   - `deleteLastTurnPair` uses `this.#store.getLatestRegenerableTurn(campaignId)` (instead of throwing on `userTurn === null`), builds deleted turns/IDs with non-null entries only (`[deletedResult.deletedUserTurnId, deletedResult.deletedAssistantTurnId].filter(Boolean)`), and withdraws only non-null IDs from the saved Scribe book.
4. **`Router.mjs`:**
   - Update `POST /api/campaigns/:id/turns/regenerate` (`2025-2028`) and `DELETE /api/campaigns/:id/turns/last` (`2054-2057`) to check `getLatestRegenerableTurn(campaignId)` so standalone encounter turns do not return `404`.
   - Remove `#requireSoloCampaign` from `/api/campaigns/:id/encounter-npcs` (`GET`, `POST`, `PATCH`, `DELETE`) and `/api/campaigns/:id/generate/encounter-npcs`; use `#requireCampaign(campaignId)`.
   - In `POST /api/campaigns/:id/generate/encounter-npcs` (`2700-2715`), load non-archived `cast` via `#loadCampaignGeneratorContext(campaign)` and pass `cast` to `generateEncounterNpcs`.
   - Add `'manner'`, `'wants'`, `'limit'` to allowed keys for `POST` and `PATCH` `/encounter-npcs`.

### 4.7 `CampaignGeneratorService.mjs`

- Update `generateEncounterNpcs` for both Solo and Ensemble:
  - Prompt says `"for a roleplay scene"` (not `"for a solo roleplay scene"`).
  - Prompt `<npc_add>` template includes `manner="..." wants="..." limit="..."` with the behavioural-manner / non-adjective instruction.
  - Accept optional `cast = []`; when non-empty, include `"CAST MEMBERS TO AVOID COLLIDING WITH"` in the prompt so generated walk-ons never copy named cast.
  - Parser returns `manner`, `wants`, `limit` on each generated NPC DTO (sanitized to `MaxPersonalityLength = 600`).

### 4.8 Frontend (`InspectorDrawer.mjs`, `EncountersTab.mjs`, `ChatView.mjs`, `app.mjs`)

1. **`InspectorDrawer.mjs`:**
   - Add `{ id: InspectorDrawer.#EncountersTabId, label: 'Encounters' }` to `#EnsembleTabs` (right after `Cast`).
   - Change `#EncountersNoCampaignMessage` (`20`) to `'Select or create a campaign to manage encounters.'`.
   - Replace the Ensemble Scene tab's bare-string `Active Walk-ons` editor (`1958`) with a compact read-only **Active Encounter NPCs (N)** chip list synced with `encounterNpcs` (with a button/link switching to the `Encounters` tab to add/edit). Remove `activeWalkOns: []` emission from Scene save payload (`1306`).
2. **`EncountersTab.mjs`:**
   - Gate Solo-only encounter-slot config sections (`#Ids.DeriveToggle`, `#Ids.GroupMinInput`, `#Ids.GroupMaxInput`, `#WeightedGroups`, `#Ids.RegionNotesInput`) to `campaign.campaignType === 'solo'`; render Odds, 16-cell Encounter Table, `forcedRelation`, Auto-advance clock, and the full Active/Departed Encounter NPCs roster (list, Add, Edit, Depart/Return, Delete, Generate) for **both** Solo and Ensemble.
   - Add `manner`, `wants`, and `limit` (`maxLength: 600`) to `#NpcFieldLimits`, `#emptyNpcDraft`, generated NPC mapping, `#editDraft`, `#populateNpcCardContent`, and `#appendNpcDraftFields`.
3. **`app.mjs`:**
   - Remove Solo-only guards on `InspectorDrawer` `encounters` tab activation (`494-496`), `onLoadMoreEncounterNpcs` (`1150-1154`), `selectCampaign` (`1511-1513`), `#loadEncounterNpcs` (`2329-2333`), and `#syncComposerSuggestions` (`2496`).
   - Clear `#activeEncounterNpcs = []` on every campaign switch before loading the newly selected campaign's NPCs so Solo NPCs never leak into Ensemble.
   - Remove legacy Ensemble `onAddWalkOn` / `onRemoveWalkOn` callbacks (`557-585`).
   - On SSE `committed`, handle `if (data?.assistantTurn)` passing `{ userTurn: data.userTurn ?? null, assistantTurn: data.assistantTurn }` to `ChatView.commitStream`.
   - On delete confirmation (`411-412`), adjust confirmation wording when deleting a standalone encounter turn vs a turn pair, and remove `1` turn vs `2` turns from `ChatView` based on `deletedUserTurnId === null`.
4. **`ChatView.mjs`:**
   - In `render()` while streaming: when `!streamState.regenerating && streamState.mode === 'encounter' && streamState.userText.trim().length === 0`, skip rendering the optimistic user card and render any `streamState.oocNudge` pill on the streaming assistant card/placeholder instead (both Solo and Ensemble).
   - Render `turn.oocNudge` pill on committed standalone `encounter` assistant turns (`turn.role === 'assistant' && turn.mode === 'encounter'`).
   - In `commitStream({ userTurn, assistantTurn })`: when `userTurn === null`, append `[assistantTurn]` (`#totalTurns += 1`) on normal commit, or replace the last `1` turn (`slice(0, -1)` + `assistantTurn`) on regenerate.
   - Show the Regenerate / Delete action bar on the latest turn when the tail is either `(user, assistant)` OR a standalone `assistant` turn with `mode === 'encounter'`.
   - Replace `removeLastTurnPair()` with `removeLastTurns(count = 2)` (supporting `1` for standalone encounter deletion and `2` for pair deletion).

---

## 5. Edge Cases, Security & Code Laws

- **SQL reserved keyword safety:** Column is `npc_limit`, mapped to `limit` in JS DTOs.
- **No cast duplication:** Ensemble `<npc_add>` colliding with a non-archived cast member's `name`, `slug`, or `alias` is dropped before roster application.
- **No secret leakage to `CharacterBrain`:** `formatActiveBlock({ includePrivatePersonality: false })` guarantees `wants` and `limit` never appear in any character prompt.
- **Opening turn protection:** Standalone Regenerate and Delete require `mode === TurnMode.Encounter && scene_state_before_json !== null`, so opening turns (`narrator` or `normal`) can never be regenerated or deleted.
- **Atomic regenerate on standalone encounter:** `replaceStandaloneAssistantTurn` runs in a single SQLite transaction so aborted/errored regenerations preserve the previous turn.
- **Validation & XSS:** All `manner`, `wants`, `limit` values are length-capped (`600`), stripped of control chars and `<`/`>`, validated on server routes, and rendered strictly via DOM `textContent`.
- **Code laws:** Frozen settings/DTOs, tag-only JSDoc (`@param`, `@returns`, `@throws`), braces always, no magic strings/numbers, no single-letter or `_` identifiers, no single-caller private helpers, zero new files under `public/components/`, `audit-js-diff.mjs --git-changed` 0 hits required per task.

---

## 6. Verification Plan (Adversarial Test Targets)

All tests use isolated `:memory:` SQLite databases only.

1. **Schema v8 & Store:**
   - Upgrade from v7 adds `manner`, `wants`, `npc_limit` to `encounter_npcs`; migrates legacy Ensemble `sceneState.activeWalkOns` (deduped case-insensitively against pre-existing handles/names) into active `encounter_npcs` rows and clears `activeWalkOns`; preserves existing Solo rows with empty personality strings.
   - `createEncounterNpc` / `updateEncounterNpc` / `createCampaignFromWizard` persist and validate `manner`, `wants`, `limit` (600-char cap, angle-bracket/control-char strip) in both Solo and Ensemble.
   - `commitStandaloneAssistantTurn`, `replaceStandaloneAssistantTurn`, `getLatestRegenerableTurn`, and `deleteLastTurnPair` on standalone encounter turns (including `oocNudge` persistence) vs opening turns vs normal pairs.
2. **Personality Gate & Roster (`EncounterNpcRoster`):**
   - `<npc_add>` stores `manner`, `wants`, `limit`.
   - `<npc_update>` and `<npc_add>` dedup fill empty `manner`/`wants`/`limit` even when player does not mention the NPC.
   - Changing non-empty `manner`/`wants`/`limit` passes when `visiblePlayerText` mentions NPC name, handle word, or role word; blocks and records `gateRejections` when unmentioned or mentioned only inside stripped `((...))` private thoughts.
   - `formatActiveBlock({ includePrivatePersonality: true })` includes `Manner`, `Wants`, `Limit`; `includePrivatePersonality: false` includes `Manner` and omits `Wants` and `Limit`.
3. **Scene-Aware Stance (`EncounterRoller` + `Director`):**
   - `Private` scene reduces `enemy` / hostile hit rate to `0.25x` in both `rollEncounter` and `rollSoloEncounter` when `forcedRelation` is empty; `Public` keeps full weight; `forcedRelation` overrides both.
   - Director prompts include scene-checked stance rule and behavioural personality rule; Ensemble Director uses `<npc_add>`/`<npc_update>`/`<npc_leave>`/`<npc_stay>`/`<npc_return>` alongside `<direction>` and drops `<walkons>`.
4. **Ensemble Engine & Cast Safety (`TurnEngine`, `Narrator`, `CharacterBrain`):**
   - Ensemble turn persists `encounter_npcs`, snapshots `encounterNpcsBefore`, restores them on Regenerate and Delete, passes full `<active_encounters>` to Ensemble `Narrator`, passes observable-only `<active_encounters>` (no `wants`/`limit`) to `CharacterBrain` (via both `buildMessages` and `reply`), drops `<npc_add>` colliding with cast names/aliases, preserves `arrivingCastCount` in `encounterArrived`, merges personality-gate rejections into `gatedPlan.gateRejections` before `DirectorDone`, and keeps `D10`/`N14` out of Ensemble `RuleLines`.
5. **Standalone Empty Forced Encounter (`TurnEngine`, `Router`, `ChatView`, `app.mjs`):**
   - Empty `mode: 'encounter'` commits 1 standalone assistant turn (`userTurn: null`, zero `*(Encounter)*` text in DB, prompts, or SSE `committed` payload, `oocNudge` preserved on the assistant turn).
   - Non-empty `mode: 'encounter'` still commits a normal 2-turn `user + assistant` pair.
   - Regenerate on standalone encounter logs `ReplyLogAction.Regenerate`, re-runs and atomically replaces the single assistant turn (preserving the old turn on failure/abort).
   - Delete on standalone encounter removes 1 turn, withdraws only non-null IDs from Scribe book, and restores `sceneStateBefore` + `encounterNpcsBefore`; opening turn remains protected.
   - `ChatView` renders no optimistic user card while streaming empty encounter, shows OOC pill on standalone encounter card, commits 1 turn, shows Regenerate/Delete bar, and removes 1 turn on delete.
6. **HTTP & UI (`Router`, `EncountersTab`, `InspectorDrawer`, `CampaignGeneratorService`):**
   - Ensemble campaigns can call `GET/POST/PATCH/DELETE /api/campaigns/:id/encounter-npcs` and `POST /api/campaigns/:id/generate/encounter-npcs` (with cast-collision avoidance).
   - `InspectorDrawer` shows the `Encounters` tab in Ensemble and read-only active NPC chips in Scene tab; `EncountersTab` renders Solo-only slot config controls only in Solo while rendering Active/Departed NPCs + `Manner`/`Wants`/`Limit` inputs in both Solo and Ensemble; switching campaigns clears stale `#activeEncounterNpcs`.
