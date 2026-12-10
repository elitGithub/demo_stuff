# Story Drive Stage 4 Implementation Plan

Date: 2026-12-10
Scope: `universe/worlds`
Design Spec: `docs/superpowers/specs/2026-12-10-story-drive-stage-4-design.md` (approved 2026-12-10)
Status: Approved by operator (2026-12-10) — Tasks 1–2 complete (Task 2 commit-ready); Task 3 pending

## Code-Law & Gate Checklist (Applies to Every Task)

- Run `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed` before reporting back (0 hits required before adversarial review).
- One declaration per file; frozen classes/settings; tag-only JSDoc (`@param` with `[optional]` brackets, `@returns`, `@throws`) on every touched/new function and class method; zero prose comments anywhere.
- Braces always; zero single-letter or `_` identifiers; zero inline magic strings/numbers in `src/`, `public/`, and new/touched `tests/`; zero unused symbols/constants; zero single-caller private helpers.
- Zero new files under `public/components/` (preserves `tests/ui.test.mjs` static audit).
- Tests use isolated `:memory:` SQLite only. Full suite `node --test universe/worlds/tests/*.test.mjs` must stay 100% green after every task.

---

## Task 1: Schema v8, Store Personality & Standalone Turns, Roster Personality Gate & Scene-Aware Roller

**Goal:** Land the complete storage, roster-gating, and encounter-rolling foundation without flipping Ensemble's `CampaignTypeProfile` yet so all existing Ensemble tests remain green.

### Files & Exact Changes

1. **`src/store/schema.sql`**
   - Add `manner TEXT NOT NULL DEFAULT ''`, `wants TEXT NOT NULL DEFAULT ''`, `npc_limit TEXT NOT NULL DEFAULT ''` to `CREATE TABLE IF NOT EXISTS encounter_npcs (...)` (right after `status`).
2. **`src/store/SchemaUpgrades.mjs`**
   - Bump `SchemaUpgrades.Latest = 8`.
   - Add SQL/column constants in `SchemaUpgrades.Settings` (`EncounterNpcsTable: 'encounter_npcs'`, `MannerColumn: 'manner'`, `WantsColumn: 'wants'`, `LimitColumn: 'npc_limit'`, `AddMannerSql`, `AddWantsSql`, `AddLimitSql`, `SelectCampaignSceneSql`, `SelectEncounterNpcsSql`, `SelectMaxTurnSeqSql`, `InsertMigratedNpcSql`, `UpdateCampaignSceneSql`, `DefaultSceneNumber: 1`, `ActiveFlag: 1`, `EmptyText: ''`).
   - Add `version: 8` step in `SchemaUpgrades.steps`:
     - Add `manner`, `wants`, `npc_limit` columns to `encounter_npcs` when absent (`SchemaUpgrades.hasColumn`).
     - Scan `campaigns` for rows whose `scene_state_json` parses to an object with a non-empty `activeWalkOns` array.
     - Preload existing `handle` and lowercase `name` values from `encounter_npcs` for that `campaign_id` into `takenHandles` / `existingNames`.
     - Deduplicate `activeWalkOns` case-insensitively (`trimmed.toLowerCase()`), skipping empty strings and names already in `existingNames`.
     - Allocate unique handles via `EncounterNpcRoster.normalizeHandle(walkOnName)` + `EncounterNpcRoster.disambiguateHandle(baseHandle, takenHandles)`, insert active `encounter_npcs` rows (`manner/wants/npc_limit: ''`, `introduced_scene: sceneState.sceneNumber ?? 1`, `introduced_turn_seq: maxTurnSeq`, `left_turn_seq: null`), and update `scene_state_json` with `activeWalkOns: []`.
3. **`src/store/SqliteStore.mjs`**
   - Add `'manner'`, `'wants'`, `'limit'` to `Settings.NpcCreateKeys`, `Settings.NpcUpdateKeys`, and `Settings.WizardOpeningNpcKeys`.
   - Update `#normalizeNpcCreateDto`, `#insertEncounterNpcRow`, `#mapEncounterNpc` (`limit: row.npc_limit ?? ''`), `#validateEncounterNpcRows`, `#replaceEncounterNpcsInTx`, and `updateEncounterNpc` to validate/store/return `manner`, `wants`, `limit` (`MaxNpcAppearanceLength = 600`, control/angle-bracket strip).
   - Remove the `OpeningNpcsSoloOnly` rejection in `createCampaignFromWizard` (`SqliteStore.mjs:4991-4993`) so both Solo and Ensemble may supply opening `encounterNpcs`.
   - Make `activeWalkOns` optional in `#parseSceneState` and `#normalizeSceneState` (defaulting missing `activeWalkOns` to `[]` instead of throwing).
   - Update `#validateAssistantTurn` and `#storeAssistantTurn` to accept optional `oocNudge = null` (string or null, validated) and persist `validated.oocNudge` in `turns.ooc_nudge`.
   - Add `commitStandaloneAssistantTurn({ campaignId, assistantTurn, assistantBeats, nextSceneState, spendIds = [], sceneStateBefore, encounterNpcsBefore = null, nextEncounterNpcs = null })`:
     - Validates inputs, inserts a single `assistant` turn at `seq = max_seq + 1` with `scene_state_before_json`, `scene_state_after_json`, `encounter_npcs_before_json`, `ooc_nudge`, updates `campaigns.scene_state_json` and `encounter_npcs`, links `spend_log`, bumps `changeSeq`, returns `{ userTurn: null, assistantTurn }`.
   - Add `replaceStandaloneAssistantTurn({ campaignId, previousAssistantTurnId, assistantTurn, assistantBeats, nextSceneState, spendIds = [], sceneStateBefore, encounterNpcsBefore = null, nextEncounterNpcs = null })`:
     - Runs in one transaction: verifies latest turn matches `previousAssistantTurnId` and is a standalone `TurnMode.Encounter` assistant turn (`rows.length === 1 || rows[1].role !== TurnRole.User`), deletes `previousAssistantTurnId`, inserts replacement at the same `seq`, updates `campaigns.scene_state_json` and `encounter_npcs`, links `spend_log`, bumps `changeSeq`, returns `{ userTurn: null, assistantTurn }`.
   - Add `getLatestRegenerableTurn(campaignId)`:
     - Returns `{ kind: 'pair', userTurn, assistantTurn }` when latest 2 turns are `(user, assistant)`.
     - Returns `{ kind: 'standalone_encounter', userTurn: null, assistantTurn }` when latest turn is `assistant`, `mode === TurnMode.Encounter`, `scene_state_before_json !== null`, and not preceded by a `user` turn.
     - Returns `null` otherwise (protecting opening turns which use `narrator`/`normal`).
   - Extend `deleteLastTurnPair(campaignId)`:
     - When tail matches standalone encounter (`role === 'assistant'`, `mode === 'encounter'`, `scene_state_before_json !== null`, and not preceded by `user`), delete only that single row, restore `scene_state_before_json` + `encounter_npcs_before_json`, roll back `scribe_books.last_turn_seq`, bump `changeSeq`, and return `{ deletedUserTurnId: null, deletedAssistantTurnId: row.id, deletedSeqs: [Number(row.seq)], restoredSceneState, restoredEncounterNpcs }`.
     - Keep existing `(user, assistant)` pair deletion and opening-turn protection unchanged.
4. **`src/engine/EncounterNpcRoster.mjs`**
   - Add `MaxPersonalityLength: 600`, `MannerPrefix: 'Manner: '`, `WantsPrefix: 'Wants: '`, `LimitPrefix: 'Limit: '`, `PersonalityRejectionKind: 'npc_personality'`, `PersonalityRejectionReason: 'npc_personality_blocked'`, `PersonalityFields: Object.freeze(['manner', 'wants', 'limit'])`, `MinMatchTokenLength: 3` in `Settings`.
   - Preserve `manner`, `wants`, `limit` (default `''`) when cloning `preNpcs` and creating new NPCs on `<npc_add>`.
   - Extend `applyPlan({ preNpcs, plan, sceneNumber, turnSeq, playerText = '', nowIso })`:
     - Shared helper `#applyPersonalityFields(targetNpc, incoming, playerText, rejectedChanges, nowIso)` called for both `<npc_update>` and `<npc_add>` deduplication against an existing active/departed NPC.
     - Empty -> non-empty applies unconditionally. Non-empty -> different applies only if `#playerNamesNpc(playerText, targetNpc)` matches (name phrase OR content token >= 3 non-stop-word of `name`, `handle`, or `role` using `GlossaryMatcher.tokenize` / `SceneGate.Settings.StopWords`); otherwise leaves existing value untouched and pushes `Object.freeze({ kind: 'npc_personality', reason: 'npc_personality_blocked', handle: targetNpc.handle, field })` to `rejectedChanges`.
     - Return `Object.freeze({ nextNpcs, arrivedNpcs, leftNpcs, rejectedChanges: Object.freeze(rejectedChanges) })`.
   - Extend `formatActiveBlock({ npcs, budget, usedTokens = 0, includePrivatePersonality = true })`:
     - Appends `Manner: ...` when non-empty in both modes.
     - Appends `Wants: ...` and `Limit: ...` ONLY when `includePrivatePersonality === true`.
5. **`src/engine/EncounterRoller.mjs`**
   - Add `PrivateEnemyWeightFactor: 0.25`, `HostileStancePattern: /\b(?:enemy|enemies|hostile|ambush|attacker|bandit|raider|assassin)\b/i`, `PrivateEnsembleStances` in `Settings`.
   - In `rollEncounter`: when `forcedRelation.length === 0`, use `PrivateEnsembleStances` (`enemy: 0.25`, `friendly: 1`, `chatter: 1`) via `pickWeighted` if `sceneType === SceneType.Private`; keep `1:1:1` for `Public`.
   - In `rollSoloEncounter`: when `forcedRelation.length === 0` and `sceneType === SceneType.Private`, map `stances` (or `DefaultStances`) scaling weight by `0.25` for any label matching `HostileStancePattern` before `pickWeighted`.

### Adversarial Tests (`tests/story-drive-stage4-core.test.mjs`)

- Schema v7 -> v8 upgrade: adds `manner`/`wants`/`npc_limit`, migrates Ensemble `activeWalkOns` with case-insensitive dedup against pre-existing handles/names, clears `activeWalkOns`, keeps existing Solo rows intact with empty personality strings.
- Store CRUD: `createEncounterNpc`, `updateEncounterNpc`, `createCampaignFromWizard` (Ensemble & Solo) validate 600-char cap, strip `<`/`>`/control chars, map SQL `npc_limit` <-> JS `limit`; missing `activeWalkOns` in `sceneState` defaults to `[]`.
- Standalone encounter store lifecycle: `commitStandaloneAssistantTurn` (with `oocNudge`), `getLatestRegenerableTurn` (returns `pair`, `standalone_encounter`, or `null` for opening `narrator`/`normal` turn), `replaceStandaloneAssistantTurn` (atomic seq preservation + rejects non-tail/non-encounter), `deleteLastTurnPair` (deletes 1 row on standalone encounter, restores `sceneStateBefore` + `encounterNpcsBefore`, still rejects opening turn).
- Roster personality gate: `<npc_add>` saves `manner`/`wants`/`limit`; `<npc_update>` & `<npc_add>` dedup fill empty fields without player mention; changing non-empty fields passes on name/handle-word/role-word match and blocks + records `rejectedChanges` when unmentioned or stop-word-only; `formatActiveBlock({ includePrivatePersonality: false })` emits `Manner` and never emits `Wants` or `Limit`.
- Scene-aware roller: deterministic `random` sweeps prove `Private` drops `enemy` from `1/3` to `1/9` in `rollEncounter` and scales hostile labels by `0.25x` in `rollSoloEncounter`; `Public` keeps full weight; `forcedRelation` overrides both.

---

## Task 2: Engine — Ensemble `encounter_npcs`, Director / Narrator / CharacterBrain Wiring & Standalone Forced Encounters

**Goal:** Enable persistent `encounter_npcs` with personality in Ensemble across Director, Narrator, CharacterBrain, TurnEngine, and CampaignGeneratorService, wire standalone empty forced encounters end-to-end, and add scene-aware stance + behavioral personality prompt rules.

### Files & Exact Changes

1. **`src/engine/CampaignTypeProfile.mjs`**
   - Set `usesEncounterNpcs: true` on `CampaignType.Ensemble` as well as `CampaignType.Solo`.
   - Add `usesSoloEncounterSlots: false` on `CampaignType.Ensemble` and `usesSoloEncounterSlots: true` on `CampaignType.Solo`.
2. **`src/engine/Director.mjs`**
   - Split `const isSolo = profile.usesSoloEncounterSlots;` and `const usesEncounterNpcs = profile.usesEncounterNpcs;`.
   - Remove the `!Array.isArray(preState.activeWalkOns)` precondition throw (`Director.mjs:490-492`).
   - Add `manner`, `wants`, `limit` attribute parsing on `<npc_add>` and `<npc_update>` in `parseNpcTags` (used whenever `usesEncounterNpcs` is true).
   - Decouple `<direction>` responder parsing (`!isSolo`) from `<npc_*>` tag parsing (`usesEncounterNpcs`) at `Director.mjs:1521` so Ensemble parses both.
   - Update Solo and Ensemble Director prompts:
     - Request `manner`, `wants`, `limit` on `<npc_add>` / `<npc_update>` with the fixed behavioural-personality line (never bare adjectives; fill blank personality on existing NPCs via `<npc_update>`).
     - Add place-native NPC rule (both modes, Dec 5 decision 13): allowed on scene start/change OR when player turns to someone, up to `busyLevel`.
     - Add scene-aware stance rule (both modes, S4-3 Option A): when `forcedRelation` is empty, treat `encounterRoll.stance` as a scene-checked baseline and downgrade implausible hostility in safe/controlled spaces unless active story threats justify it.
     - Ensemble prompt: remove `<walkons .../>` and `ACTIVE WALK-ONS:`; add `<npc_add>`, `<npc_update>`, `<npc_leave>`, `<npc_stay>`, `<npc_return>`, physical-presence & locked-trait rules, explicit never-add-cast-to-`<npc_add>` rule, Ensemble walk-on macro-intent `<narrator>` line (S4-4 Option A, keeping `D10` Solo-only); pack `<active_encounters>` and `<departed_encounters>` into `beforeHistorySections` before `glossary`, `wants`/`preferences`, and `history`.
     - Standalone empty forced encounter: when `turnInput` is empty and `mode === TurnMode.Encounter`, pass neutral cue `[Forced encounter trigger — no player message; introduce the rolled encounter naturally into the current scene]` in `CURRENT TURN INPUT`.
3. **`src/engine/Narrator.mjs`**
   - Accept and render `<active_encounters>` (`activeEncountersText`) in system context for **Ensemble** as well as Solo.
   - Solo Rule 4: include `manner`, `wants`, `limit` alongside locked traits.
   - Ensemble Rules 1 & 4 (`252, 255`): treat `<active_encounters>` as binding canon alongside `<glossary>` and `<story_state>`; drive active walk-on NPCs in `<active_encounters>` from their `manner` and `wants` within their `limit` (using `@Name:` beats for distinct walk-on speech/action) while never voicing or using `@Name:` for named cast members (S4-4 Option A, keeping `N14` Solo-only).
4. **`src/engine/CharacterBrain.mjs`**
   - Add optional `activeEncountersText = ''` parameter to **both** `CharacterBrain.buildMessages` and `CharacterBrain.reply` (forwarding it through `reply` -> `buildMessages`), placing `<active_encounters>` in system context beside `<glossary>` / `<story_state>`.
5. **`src/engine/TurnEngine.mjs`**
   - Audit every `profile.usesEncounterNpcs` branch:
     - Switch Solo-only encounter rolling (`rollSoloEncounter` vs `rollEncounter`), Solo `encounterBrief` primary fallback, and Solo vs Ensemble `Narrator.buildMessages` branching to `profile.usesSoloEncounterSlots`.
     - Keep `preEncounterNpcs` loading, `EncounterNpcRoster.applyPlan`, `encounterNpcsBefore`/`nextEncounterNpcs` commit + SSE emission, and `PlayerMessageReader` active NPCs on `profile.usesEncounterNpcs` (now both modes).
   - Strip Ensemble `<npc_add>` entries whose `name` or `handle` matches any non-archived cast character's `name`, `slug`, or `alias` (case-insensitive) before `EncounterNpcRoster.applyPlan`.
   - Fix `encounterArrived` (`1582-1586`) to preserve `profile.usesCharacterBrains && arrivingCastCount > 0` alongside `!plan.directorMissed && (plan.npcAdds.length > 0 || plan.npcReturns.length > 0)`.
   - Ordering fix (`1603-1688`): run `EncounterNpcRoster.applyPlan({ preNpcs: preEncounterNpcs, plan: interimPlan, sceneNumber: nextSceneNumber, turnSeq: targetTurnSeq, playerText: visiblePlayerText })` right after `SceneGate.evaluate`, merge `rosterResult.rejectedChanges` with `gateResult.rejectedChanges`, log once under `SceneGate`'s log scope, freeze `gatedPlan` with combined `gateRejections`, and emit `DirectorDone`.
   - Ensemble Narrator: run Narrator also when `arrivedEncounterNpcs.length > 0 || leftEncounterNpcs.length > 0`; update Ensemble quiet-room check (`1857`) to check active `nextEncounterNpcs` count === 0 && `arrivedEncounterNpcs.length === 0`; pass full `activeEncountersText` (`includePrivatePersonality: true`) through `#assembleBudgetedContext` into `Narrator.buildMessages` and include active NPC fields in Ensemble's glossary haystack.
   - Ensemble CharacterBrain: build observable-only `activeEncountersText` (`includePrivatePersonality: false`) under `charBudget` inside `#assembleBudgetedContext` and forward it to `CharacterBrain.reply`.
   - Standalone empty forced encounter:
     - Remove `EncounterFallbackText` synthesis; detect `isStandaloneEmptyEncounter`.
     - Set `targetTurnSeq = existingStandaloneTurn !== null ? existingStandaloneTurn.seq : maxPriorSeq + 1`, `visiblePlayerText = ''`, `ReplyLogAction.Regenerate` whenever `existingUserTurn !== null || existingStandaloneTurn !== null`.
     - Pass `oocNudge: isStandaloneEmptyEncounter ? normalizedOocNudge : null` on `assistantPayload`.
     - Commit via `commitStandaloneAssistantTurn` (new) or `replaceStandaloneAssistantTurn` (regenerate); guard `committedUserTurnId = committed.userTurn?.id ?? null` and exclude `null` from Scribe turn arrays.
   - `regenerateLastTurn` & `deleteLastTurnPair`: use `getLatestRegenerableTurn(campaignId)`; support both `pair` and `standalone_encounter`; filter out `null` IDs before `#withdrawFromSavedBook`.
   - Remove `activeWalkOns` fallback read at `TurnEngine.mjs:1387`.
6. **`src/generator/CampaignGeneratorService.mjs`**
   - Update `generateEncounterNpcs` to accept optional `cast = []`, use mode-neutral prompt (`"for a roleplay scene"`), include `manner`/`wants`/`limit` in `<npc_add>` template + behavioural-manner guidance, include `"CAST MEMBERS TO AVOID COLLIDING WITH"` when `cast` is non-empty, and parse/sanitize `manner`/`wants`/`limit` (`MaxPersonalityLength = 600`) onto each returned NPC DTO.

### Adversarial Tests (`tests/story-drive-stage4-engine.test.mjs` + existing suite updates)

- Ensemble `Director` emits `<direction>` + `<npc_add manner="..." wants="..." limit="..."/>` without `<walkons>`, packs `<active_encounters>` / `<departed_encounters>`, includes scene-aware stance and place-native rules, and keeps `D10`/`N14` out of Ensemble `RuleLines`.
- Ensemble `TurnEngine` strips `<npc_add>` colliding with cast name/slug/alias, preserves `arrivingCastCount` in `encounterArrived`, merges personality-gate rejections into `gatedPlan.gateRejections` before `DirectorDone`, passes full `<active_encounters>` to Ensemble `Narrator`, passes observable-only `<active_encounters>` (asserting `wants`/`limit` absent!) through `CharacterBrain.reply`, snapshots `encounterNpcsBefore`, and restores NPCs on Regenerate & Delete.
- Standalone empty forced encounter: commits 1 assistant turn (`userTurn: null`, zero `*(Encounter)*` in DB/prompts/SSE, `oocNudge` persisted); non-empty encounter still commits a 2-turn pair; Regenerate logs `ReplyLogAction.Regenerate`, atomically replaces the standalone turn, and preserves the old turn on abort/failure; Delete removes 1 turn and restores state + Scribe book cleanly without passing `null` IDs.
- `CampaignGeneratorService.generateEncounterNpcs` works for Ensemble with cast-avoidance prompt and returns sanitized `manner`/`wants`/`limit`.

---

## Task 3: HTTP Routes & Frontend UI (`Router`, `InspectorDrawer`, `EncountersTab`, `ChatView`, `app.mjs`)

**Goal:** Expose Ensemble Encounter NPC CRUD + generator routes, standalone encounter Regenerate/Delete routes, Ensemble `Encounters` tab with `Manner`/`Wants`/`Limit` UI, read-only Scene active-NPC chips, and zero-bubble standalone encounter rendering in `ChatView`.

### Files & Exact Changes

1. **`src/http/Router.mjs`**
   - Update `POST /api/campaigns/:id/turns/regenerate` (`2025-2028`) and `DELETE /api/campaigns/:id/turns/last` (`2054-2057`) to check `this.#store.getLatestRegenerableTurn(campaignId)` instead of rejecting `userTurn === null`.
   - Replace `this.#requireSoloCampaign(campaignId)` with `this.#requireCampaign(campaignId)` on `/api/campaigns/:id/encounter-npcs` (`GET`, `POST`, `PATCH`, `DELETE`) and `/api/campaigns/:id/generate/encounter-npcs`.
   - In `POST /api/campaigns/:id/generate/encounter-npcs` (`2700-2715`), pass `cast` loaded via `this.#loadCampaignGeneratorContext(campaign)` into `generateEncounterNpcs`.
   - Remove unused `#requireSoloCampaign` if zero callers remain (code law: no unused private methods).
2. **`public/components/InspectorDrawer.mjs`**
   - Add `{ id: InspectorDrawer.#EncountersTabId, label: 'Encounters' }` to `#EnsembleTabs` (right after `Cast`).
   - Update `#EncountersNoCampaignMessage` to `'Select or create a campaign to manage encounters.'`.
   - Replace Ensemble Scene tab's bare-string `Active Walk-ons` editor (`1958`) with a read-only **Active Encounter NPCs (N)** chip list synced from `encounterNpcs` (with a button to open the `Encounters` tab). Remove `activeWalkOns: []` from the Scene save payload (`1306`).
3. **`public/components/EncountersTab.mjs`**
   - Gate Solo-only encounter-slot controls (`#Ids.DeriveToggle`, `#Ids.GroupMinInput`, `#Ids.GroupMaxInput`, `#WeightedGroups`, `#Ids.RegionNotesInput`) to `campaign.campaignType === 'solo'` while rendering Odds, 16-cell Encounter Table, `forcedRelation`, Auto-advance clock, and the Active/Departed Encounter NPCs roster for **both** Solo and Ensemble.
   - Add `manner`, `wants`, and `limit` (`maxLength: 600`) to `#NpcFieldLimits`, `#emptyNpcDraft`, generated NPC mapping, `#editDraft`, `#populateNpcCardContent`, and `#appendNpcDraftFields`.
4. **`public/components/ChatView.mjs`**
   - Skip rendering the optimistic user card during streaming when `!streamState.regenerating && streamState.mode === 'encounter' && streamState.userText.trim().length === 0`; show any `streamState.oocNudge` pill on the streaming assistant card/placeholder instead (both Solo and Ensemble).
   - Render `turn.oocNudge` pill on committed standalone `encounter` assistant turns (`turn.role === 'assistant' && turn.mode === 'encounter'`).
   - Update `commitStream({ userTurn, assistantTurn })` to handle `userTurn === null` (append 1 turn / `+1` count on commit; replace last 1 turn on regenerate).
   - Show Regenerate / Delete action bar when the tail is either `(user, assistant)` OR a standalone `assistant` turn with `mode === 'encounter'`.
   - Replace `removeLastTurnPair()` with `removeLastTurns(count = 2)`.
5. **`public/app.mjs`**
   - Remove Solo-only guards on `encounters` tab activation (`494-496`), `onLoadMoreEncounterNpcs` (`1150-1154`), `selectCampaign` (`1511-1513`), `#loadEncounterNpcs` (`2329-2333`), and `#syncComposerSuggestions` (`2496`).
   - Clear `#activeEncounterNpcs = []` on every campaign switch before loading the new campaign's NPCs.
   - Remove legacy Ensemble `onAddWalkOn` / `onRemoveWalkOn` callbacks (`557-585`).
   - On SSE `committed`, accept `if (data?.assistantTurn)` and pass `{ userTurn: data.userTurn ?? null, assistantTurn: data.assistantTurn }` to `ChatView.commitStream`.
   - Adjust delete confirmation copy (`411-412`) and call `ChatView.removeLastTurns(deleted.deletedUserTurnId === null ? 1 : 2)`.
6. **Ledgers & Plan Completion**
   - Update `docs/MAJOR-TASKS-LEDGER.md`, `docs/RP-TUNING-LEDGER.md` (`#7` -> Done), and this plan's status upon completion.

### Adversarial Tests (`tests/http.test.mjs`, `tests/ui.test.mjs`)

- HTTP: Ensemble `GET/POST/PATCH/DELETE /encounter-npcs` (with `manner`/`wants`/`limit` validation & 600-char rejection) and `POST /generate/encounter-npcs` (verifying `cast` passed); `POST /turns/regenerate` and `DELETE /turns/last` succeed on standalone empty forced encounter and still return `404` on an opening turn.
- UI (`tests/ui.test.mjs`):
  - Ensemble `InspectorDrawer` renders `Encounters` tab; Scene tab shows read-only active NPC chips (no legacy walk-on text input).
  - `EncountersTab` hides Solo-only slot config controls in Ensemble, shows them in Solo, and renders/edits/submits `manner`/`wants`/`limit` in both modes.
  - Campaign switch clears stale Solo `#activeEncounterNpcs` before loading Ensemble.
  - `ChatView` streams empty forced encounter with zero user bubble, shows OOC pill on standalone encounter card, commits 1 turn, shows Regenerate/Delete action bar on standalone encounter tail, and deletes 1 turn accurately.
  - Existing static audit (`public/components/` file list) stays green.
