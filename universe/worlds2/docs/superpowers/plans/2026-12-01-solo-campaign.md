# Solo Campaign Mode, Encounter System, Glossary & Campaign Builder Implementation Plan

Date: 2026-12-01
Spec: [2026-12-01-solo-campaign-design.md](../specs/2026-12-01-solo-campaign-design.md)
Scope: `universe/worlds`

Eight sequential, independently verifiable tasks (one task per commit). Tasks 1-3 are already committed; Tasks 4-8 reflect the 2026-12-01 re-review forks (playable Solo first, forced encounter relations across all campaigns, strict `solo` UI/API boundaries while preserving `Brain` on `ensemble`, solo Narrator `@-lines` canon + `maxTurns: 100`, and 3-mode Step 5 Opening Scene with `openingEncounterNpcs`). Every task follows `AGENTS.md` code laws (one declaration per file, tag-only docblocks with `@param`/`@return`/`@throws`, braces always, no single-letter variables, no magic strings, no inline styles, isolated in-memory/temp SQLite in tests).

---

## Task 1 — Schema v2, Enums, `EncounterConfig`, and `SqliteStore` Persistence `[Committed]`

### Files
- `src/store/enums/CampaignType.mjs` (new)
- `src/store/EncounterConfig.mjs` (new)
- `src/store/schema.sql` (modify)
- `src/store/SchemaUpgrades.mjs` (modify)
- `src/store/SqliteStore.mjs` (modify)
- `tests/solo-store.test.mjs` (new)

### Exact Signatures & Values
1. **`src/store/enums/CampaignType.mjs`:**
   - Frozen object exporting:
     - `Ensemble: 'ensemble'`
     - `Solo: 'solo'`
     - `AllValues: Object.freeze(['ensemble', 'solo'])`
     - `label(value)`: `'Ensemble'` for `'ensemble'`, `'Solo'` for `'solo'`, throws `RangeError` otherwise.
2. **`src/store/EncounterConfig.mjs`:**
   - Class `EncounterConfig` with frozen `static Settings`:
     - `MaxWeightedEntries: 30`, `MaxLabelLength: 80`, `MinWeight: 1`, `MaxWeight: 10000`, `MinGroupSize: 1`, `MaxGroupSize: 12`, `DefaultGroupSizeMin: 1`, `DefaultGroupSizeMax: 3`, `MaxRegionNotesLength: 1000`, `ControlOrTagPattern: /[\p{Cc}<>]/u`.
   - `static empty()`: returns frozen `EncounterConfig` with `{ species: [], genders: [], ageBrackets: [], stances: [], groupSizeMin: 1, groupSizeMax: 3, regionNotes: '' }`.
   - `static fromObject(raw = {})`: validates plain object; normalizes each weighted array (`species`, `genders`, `ageBrackets`, `stances`) rejecting non-array, length > 30, non-string/empty/too-long/tag-or-control label, duplicate case-insensitive label, or non-integer/out-of-range weight; validates `groupSizeMin` (`1..12`), `groupSizeMax` (`groupSizeMin..12`), `regionNotes` (`<= 1000`, no `<`, `>`, or control chars). Returns frozen instance.
   - `static fromJson(rawJson)`: parses JSON string (treating `''` or `'{}'` as empty) and delegates to `EncounterConfig.fromObject`.
   - `toObject()` / `toJson()`: returns plain object / serialized JSON string.
3. **`src/store/schema.sql` & `src/store/SchemaUpgrades.mjs`:**
   - `SchemaUpgrades.Latest = 2`.
   - `schema.sql`:
     - On `campaigns`: `campaign_type TEXT NOT NULL DEFAULT 'ensemble' CHECK (campaign_type IN ('ensemble', 'solo'))`, `encounter_config_json TEXT NOT NULL DEFAULT '{}'`.
     - On `turns`: `encounter_npcs_before_json TEXT`.
     - New table `glossary_entries` + `idx_glossary_campaign_pos (campaign_id, always_active DESC, position ASC, id ASC)`.
     - New table `encounter_npcs` + `UNIQUE (campaign_id, handle)` + `idx_encounter_npcs_campaign_active (campaign_id, active DESC, introduced_turn_seq ASC, id ASC)`.
   - `SchemaUpgrades.steps`: add frozen step `version: 2` guarded by `SchemaUpgrades.hasColumn` for `campaigns.campaign_type`, `campaigns.encounter_config_json`, and `turns.encounter_npcs_before_json` (`CREATE TABLE IF NOT EXISTS` in `schema.sql` creates the two new tables cleanly on existing v1 databases).
4. **`src/store/SqliteStore.mjs`:**
   - Extend `SqliteStore.Settings` with glossary & encounter NPC bounds (`MaxGlossaryTermLength: 120`, `MaxGlossaryAliases: 20`, `MaxGlossaryDefinitionLength: 1000`, `MaxNpcHandleLength: 48`, `MaxNpcNameLength: 80`, `MaxNpcFieldLength: 120`, `MaxNpcAppearanceLength: 600`, `MaxNpcStatusLength: 300`, `GlossaryForbiddenPattern: /[\p{Cc}<>]/u`).
   - `#mapCampaign(row)`: adds `campaignType: row.campaign_type`, `encounterConfig: EncounterConfig.fromJson(row.encounter_config_json).toObject()`.
   - `#mapTurn(row, beats)`: adds `encounterNpcsBefore: row.encounter_npcs_before_json === null ? null : JSON.parse(row.encounter_npcs_before_json)`.
   - `createCampaign(dto)`:
     - Validates optional `campaignType` via `CampaignType.label(...)` (default `CampaignType.Ensemble`).
     - Validates optional `encounterConfig` via `EncounterConfig.fromObject(...)` (default `EncounterConfig.empty()`).
     - When `campaignType === CampaignType.Solo` and `dto.scribeInterval === undefined`, defaults `scribeInterval` to `0`.
   - `updateCampaign(campaignId, patch)`:
     - If `Object.hasOwn(patch, 'campaignType')`, throw `RangeError('campaignType cannot be changed after creation.')`.
     - Supports `encounterConfig` (validated via `EncounterConfig.fromObject`).
     - When `campaign.campaignType === CampaignType.Solo` and `patch.playerCharacterId` is set to a non-null ID and `sceneState.presentIds.length === 0`, adds `playerCharacterId` to `sceneState.presentIds`.
   - `createCharacter(campaignId, dto)`:
     - When `campaign.campaignType === CampaignType.Solo` and `isPlayer === true` and `campaign.sceneState.presentIds.length === 0`, adds the created character's ID to `campaign.sceneState.presentIds`.
   - Glossary methods (every mutation calls `this.#bumpChangeSeq()`):
     - `listGlossaryEntries(campaignId, { query = null, limit = 25, after = null } = {})`: cursor `{ alwaysActive, position, id }` over `(always_active DESC, position ASC, id ASC)`; parameterized `LIKE ... ESCAPE '\'` over `lower(term)`, `lower(definition)`, and `json_each(aliases_json)`.
     - `listAllGlossaryEntries(campaignId)`: returns ordered array of all mapped entries.
     - `getGlossaryEntry(campaignId, entryId)`
     - `createGlossaryEntry(campaignId, { term, aliases = [], definition, alwaysActive = false })`: validates bounds/forbidden chars, enforces case-insensitive uniqueness of `term` per campaign (throws `RangeError`), assigns `position = MAX(position) + 1`.
     - `updateGlossaryEntry(campaignId, entryId, patch)`: updates `term`, `aliases`, `definition`, `alwaysActive`; enforces uniqueness on `term`.
     - `deleteGlossaryEntry(campaignId, entryId)`: returns boolean.
   - Encounter NPC methods (every mutation calls `this.#bumpChangeSeq()`):
     - `listEncounterNpcs(campaignId, { active = null, limit = 25, after = null } = {})`: optional `active` filter (`boolean | null`), ordered `(active DESC, introduced_turn_seq ASC, id ASC)`.
     - `listAllEncounterNpcs(campaignId)`: returns all mapped rows ordered `(active DESC, introduced_turn_seq ASC, id ASC)`.
     - `getEncounterNpc(campaignId, npcId)`
     - `createEncounterNpc(campaignId, dto)`: requires at least one of `name`, `species`, or `appearance` non-empty; normalizes/disambiguates `handle` (`[a-z0-9-]+`, fallback `'npc'`, max 48 chars); sets `introducedScene = campaign.sceneState.sceneNumber`, `introducedTurnSeq = MAX(turns.seq) || 0`.
     - `updateEncounterNpc(campaignId, npcId, patch)`: allows operator to update `name`, `species`, `gender`, `age`, `appearance`, `role`, `demeanor`, `status`, `active` (sets `left_turn_seq` when toggling `active` to `false`, clears when `true`).
     - `deleteEncounterNpc(campaignId, npcId)`: returns boolean.
     - `replaceEncounterNpcs(campaignId, npcRows)`: internal/transactional helper replacing all `encounter_npcs` rows for `campaignId` preserving exact `id`, `createdAt`, `updatedAt`.
   - Turn commit & rollback updates:
     - `commitTurnPair({ ..., encounterNpcsBefore = null, nextEncounterNpcs = null })`: stores `encounter_npcs_before_json` on user turn when non-null; calls `replaceEncounterNpcs` when `nextEncounterNpcs !== null`.
     - `commitAssistantTurn({ ..., nextEncounterNpcs = null })`: calls `replaceEncounterNpcs` when `nextEncounterNpcs !== null`.
     - `deleteLastAssistantTurn(campaignId)` and `deleteLastTurnPair(campaignId)`: if `userTurn.encounterNpcsBefore !== null`, restores `encounter_npcs` via `replaceEncounterNpcs` inside the transaction and returns `restoredEncounterNpcs` alongside `restoredSceneState`; when `null`, leaves `encounter_npcs` untouched (`restoredEncounterNpcs: null`).
   - `createCampaignFromWizard(payload)`:
     - Single transaction creating: campaign, optional player character (linked as `player_character_id` and added to `sceneState.presentIds`), `0..N` main cast characters + `card_entries` (author `operator`, validated with `CardEntryRules`), `glossary_entries`, and optional opening Turn #1 (`seq: 1`, `role: 'assistant'`, `mode: 'narrator'`, `sceneNumber: 1`, `sceneStateBefore: sceneState`, `sceneStateAfter: sceneState`, `encounterNpcsBefore: campaignType === 'solo' ? [] : null`, single Narrator beat with `witnessIds: sceneState.presentIds`). Returns `{ campaign, characters, glossaryCount, hasOpeningTurn }`.

### Break-It Tests (`tests/solo-store.test.mjs`)
- Opening an existing v1 SQLite database upgrades cleanly to `user_version = 2`; pre-existing campaigns have `campaignType === 'ensemble'`, empty `encounterConfig`, and legacy turns have `encounterNpcsBefore === null`.
- `EncounterConfig.fromObject` rejects duplicate case-insensitive labels, weight `0` or `-1` or `10001`, `groupSizeMax < groupSizeMin`, `groupSizeMax > 12`, `<`/`>`/control chars, and >30 entries.
- `updateCampaign` throws `RangeError` if `campaignType` is passed (even if equal to current value).
- Creating a `solo` campaign defaults `scribeInterval` to `0`; adding a player character populates `sceneState.presentIds`.
- Glossary CRUD rejects duplicate case-insensitive `term`, `<`/`>` characters, >20 aliases, empty `definition`; search escapes `%`, `_`, `\`; pagination over `(always_active DESC, position ASC, id ASC)` returns exact counts and non-overlapping pages; deleting campaign cascades.
- Encounter NPC CRUD enforces at least one of `name`/`species`/`appearance`, disambiguates duplicate handles (`orc-1` -> `orc-1-2`), falls back to `npc` on non-ASCII names, and bumps `local_change_seq`.
- `commitTurnPair` -> `deleteLastAssistantTurn` and `deleteLastTurnPair` restore exact pre-turn `encounter_npcs` rows and IDs for `solo`, and do not touch `encounter_npcs` when `encounterNpcsBefore === null`.
- `createCampaignFromWizard` rolls back completely (0 campaigns, 0 characters, 0 glossary entries, 0 turns) if a cast lorebook entry violates `CardEntryRules` or a glossary term duplicates.

### Verification
- `NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/solo-store.test.mjs`
- `NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/store.test.mjs`

---

## Task 2 — Core Solo Engine Primitives `[Committed]`

### Files
- `src/engine/CampaignTypeProfile.mjs` (new)
- `src/engine/EncounterRoller.mjs` (modify)
- `src/engine/EncounterNpcRoster.mjs` (new)
- `src/engine/GlossaryMatcher.mjs` (new)
- `src/engine/HistoryWindow.mjs` (modify)
- `tests/solo-engine.test.mjs` (new)

### Exact Signatures & Values
1. **`src/engine/CampaignTypeProfile.mjs`:**
   - Frozen registry `CampaignTypeProfile` with `for(campaignType)` returning frozen profile:
     - `CampaignType.Ensemble`: `{ type: 'ensemble', alwaysRunNarrator: false, usesCharacterBrains: true, runsScribe: true, runsPedant: true, crossSceneNarratorHistory: false, usesEncounterNpcs: false, enforcePlayerCompliance: false, requiredModelSlots: Object.freeze(['director', 'composer', 'main', 'recurring', 'scribe']) }`.
     - `CampaignType.Solo`: `{ type: 'solo', alwaysRunNarrator: true, usesCharacterBrains: false, runsScribe: false, runsPedant: false, crossSceneNarratorHistory: true, usesEncounterNpcs: true, enforcePlayerCompliance: true, requiredModelSlots: Object.freeze(['director', 'composer']) }`.
   - Throws `RangeError` for unknown `campaignType`.
2. **`src/engine/EncounterRoller.mjs`:**
   - Keep `rollEncounter` unchanged for `ensemble`.
   - Add `pickWeighted(entries, random)`: deterministic cumulative-weight draw using `EncounterRoller.rollUnit(random)`; returns `null` if `entries.length === 0`.
   - Add `rollSoloEncounter({ mode, sceneType, publicOdds, privateOdds, encounterConfig, random = Math.random })`:
     - Validates via `TurnMode.label`, `SceneType.label`, `EncounterConfig.fromObject`, non-negative integer odds.
     - `mode === 'narrator'` or normal roll miss or `odds === 0` -> returns frozen `{ triggered: false, forced: false, plausibilityRequired: false, targetKind: null, stance: null, slots: Object.freeze([]) }`.
     - Hit or `mode === 'encounter'` -> draws `count` uniformly in `[groupSizeMin, groupSizeMax]`, draws `stance` from `encounterConfig.stances` (falling back to equal-weight `['enemy', 'friendly', 'chatter']`), and for `slotIndex = 1..count` draws `{ index: slotIndex, species, gender, ageBracket }`. Returns frozen `{ triggered: true, forced: mode === 'encounter', plausibilityRequired: false, targetKind: 'stranger', stance, slots: Object.freeze(slots) }`.
3. **`src/engine/EncounterNpcRoster.mjs`:**
   - Static helper class:
     - `normalizeHandle(rawHandle, fallbackSeed = '')`: lowercase ASCII `[a-z0-9-]+`, max 48 chars, fallback `'npc'`.
     - `disambiguateHandle(baseHandle, takenHandles)`: appends `-2`, `-3`, ... (respecting 48-char limit) until not in `takenHandles`.
     - `applyPlan({ preNpcs, plan, sceneNumber, turnSeq, nowIso })`:
       - Clones `preNpcs`.
       - Step 1: if `plan.sceneChanged`, marks active NPCs not in `plan.npcStayHandles` as `active: false, leftTurnSeq: turnSeq`.
       - Step 2: processes `plan.npcReturns` (`<npc_return>`) — reactivates matching `active === false` handle (`active: true, leftTurnSeq: null`) preserving all locked traits, applying non-empty mutable updates (`role`, `demeanor`, `status`).
       - Step 3: processes `plan.npcAdds` (`<npc_add>`):
         - If normalized handle matches an already-active NPC from `preNpcs` (not newly created in this turn), preserves locked `species`/`gender`/`age`/`appearance`, updates non-empty mutable fields, fills `name` only if currently empty.
         - Otherwise disambiguates handle against ALL handles in the campaign (active + departed + earlier adds this turn) and creates a new active row with locked traits and `id: randomUUID()`.
       - Step 4: processes `plan.npcUpdates` (`<npc_update>`) — matches ONLY `active === true` NPCs (handle match, else unique active case-insensitive name match); updates only non-empty `role`/`demeanor`/`status` and fills `name` only if empty; ignores any fixed trait keys.
       - Step 5: processes `plan.npcLeaves` (`<npc_leave>`) — marks matching active NPC as `active: false, leftTurnSeq: turnSeq`.
       - Returns frozen `{ nextNpcs, arrivedNpcs, leftNpcs }`.
     - `formatActiveBlock({ npcs, budget, usedTokens })`: formats `<active_encounters>...</active_encounters>` packing active NPCs (newest `introducedTurnSeq` first on tight budgets, rendered in introduction order) under `budget.fits(usedTokens, wrappedBlock)`.
     - `formatDepartedIndex({ npcs, budget, usedTokens, maxEntries = 20 })`: formats `<departed_encounters>...</departed_encounters>` with up to 20 most recent departed handles/names under `budget.fits`.
4. **`src/engine/GlossaryMatcher.mjs`:**
   - `tokenize(text)`: `text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()` split on whitespace (preserves `"the"` and suffixes).
   - `matchesEntry(haystackTokens, entry)`: contiguous token subsequence match against `entry.term` or any item in `entry.aliases`.
   - `selectForDirector({ entries, haystackText, budget, usedTokens })`:
     - Computes glossary token cap: when `budget.limitTokens !== null`, `effectiveLimit = usedTokens + Math.floor(Math.max(0, budget.limitTokens - usedTokens) * 0.3)` using a capped view of `budget`.
     - Packs inside `<glossary>\n...\n</glossary>`: (1) `alwaysActive` entries in `position` order, (2) matched `on_mention` entries in `position` order, (3) single-line index of remaining unmatched `on_mention` term names trimmed term-by-term to fit.
     - Returns frozen `{ text, tokens, matchedIds, alwaysIds, indexedTerms }`.
   - `selectForNarrator({ entries, haystackText, budget, usedTokens })`:
     - Same 30% cap and wrapper-tag accounting; packs (1) `alwaysActive` entries, (2) matched `on_mention` entries. No unmatched term index.
     - Returns frozen `{ text, tokens, matchedIds, alwaysIds }`.
5. **`src/engine/HistoryWindow.mjs`:**
   - Extend `HistoryWindow.build({ turns, characterId = null, maxTurns, budget, usedTokens = 0, includeSceneHeaders = false })`:
     - When `characterId === null`, retain `sceneNumber` and `sceneStateAfter` on candidate turn objects.
     - When `includeSceneHeaders === true`, format scene divider `[Scene #{sceneNumber}: {location} | Day {day}, {timeLabel}]` (omitting blank parts; `[Scene #{sceneNumber}]` if `sceneStateAfter` is null) whenever `sceneNumber` changes (and before the first turn), re-rendering inside the newest-first selection loop before calling `budget.fits(usedTokens, candidateRendered)`.

### Break-It Tests (`tests/solo-engine.test.mjs`)
- `EncounterRoller.rollSoloEncounter`: exact boundary draws (`0`, `0.8999`, `0.9`, `0.9999`) on `Female: 90, Male: 10`; `odds: 0` never triggers; `mode: 'narrator'` never triggers; `mode: 'encounter'` always triggers with `plausibilityRequired: false`; empty species/gender tables return `null` slot traits and equal-weight default stances.
- `EncounterNpcRoster.applyPlan`:
  - Re-adding an active handle cannot change `species`, `gender`, `age`, or `appearance`.
  - Adding a handle that collides with a departed NPC (`active: false`) auto-disambiguates (`orc-1` -> `orc-1-2`) instead of resurrecting the departed NPC.
  - Two `<npc_add handle="guard">` in the same turn create `guard` and `guard-2`.
  - `<npc_return handle="orc-1">` revives the departed NPC with locked traits untouched.
  - `<npc_update>` cannot mutate fixed traits and never matches `active: false` NPCs.
  - `sceneChanged: true` clears active NPCs except handles listed in `<npc_stay>`.
- `GlossaryMatcher`:
  - `"The Watcher"` matches `"saw the Watcher!"` and does NOT match bare `"watcher"`.
  - `"Second Age"` matches `"the Second Age."` and does NOT match `"second"` or `"age"` alone.
  - Respects 30% budget cap + wrapper tags so `<glossary>` never overflows or starves `<history>`.
  - Unmatched `on_mention` terms appear in Director's index line and are absent from Narrator's output until mentioned.
- `HistoryWindow.build(..., { includeSceneHeaders: true })`:
  - Emits scene headers on transitions, handles `sceneStateAfter === null`, and accurately accounts for header tokens inside `budget.fits`.

### Verification
- `NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/solo-engine.test.mjs`
- `NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/engine.test.mjs`

---

## Task 3 — Solo & Glossary Turn Pipeline (`Director`, `Narrator`, `TurnEngine`, `ModelAvailabilityService`) `[Committed]`

### Files
- `src/engine/Director.mjs` (modify)
- `src/engine/Narrator.mjs` (modify)
- `src/engine/TurnEngine.mjs` (modify)
- `src/openrouter/ModelAvailabilityService.mjs` (modify)
- `tests/solo-engine.test.mjs` (extend)
- `tests/engine.test.mjs` (verify no regressions)

### Exact Signatures & Values
1. **`src/engine/Director.mjs`:**
   - Extend `Director.Settings.Tag` with `NpcAdd: 'npc_add'`, `NpcUpdate: 'npc_update'`, `NpcLeave: 'npc_leave'`, `NpcStay: 'npc_stay'`, `NpcReturn: 'npc_return'`, and `SoloRecognisedTags`.
   - Extend `Director.planTurn(options)` with optional `glossaryEntries = []`, `encounterNpcs = []`, `encounterConfig = null`, `priorSituation = ''`.
   - Branch prompt construction by `campaign.campaignType` (`CampaignTypeProfile.for(campaign.campaignType ?? CampaignType.Ensemble)`):
     - **`ensemble`:** Preserves existing prompt & tag parsing verbatim, plus injects `<glossary>` (via `GlossaryMatcher.selectForDirector`) before `RECENT TURNS` when `glossaryEntries.length > 0`.
     - **`solo`:**
       - System prompt carries Solo Director rules (Complete Compliance, Player-Authored vs Rolled Encounter slots, Locked Trait Immutability, Glossary canon + index usage, `<pacing>narrator_only</pacing>`, `<npc_add>`/`<npc_update>`/`<npc_leave>`/`<npc_stay>`/`<npc_return>`, no `<direction>`/`<walkons>`).
       - User prompt mandatory sections: `CAMPAIGN PREMISE`, `STYLE NOTES`, `PLAYER CHARACTER` (omitted if `playerChar === null`), `CURRENT SCENE STATE`, `ENCOUNTER CONFIG`, `ENCOUNTER ROLL` (including rolled `slots`), `CURRENT TURN INPUT`.
       - Budgeted sections in strict order: `<active_encounters>`, `<departed_encounters>`, `<glossary>`, `RECENT TURNS`.
       - Parses `npcAdds`, `npcUpdates`, `npcLeaves`, `npcStayHandles`, `npcReturns` into `plan`.
       - Encounter acceptance check uses `encounterRoll.plausibilityRequired` (so `!plausibilityRequired && triggered` always accepts).
       - Forces `plan.responders = []` and `plan.pacing = Director.Settings.Pacing.NarratorOnly`.
       - On `directorMissed` in `solo`: preserves `preState`, ensures `playerChar.id` stays in `presentIds` if `playerChar !== null`, and leaves NPC tag arrays empty.
2. **`src/engine/Narrator.mjs`:**
   - Extend `Narrator.Settings.Tag` with `Player: 'player'`, `SceneState: 'scene_state'`, `Glossary: 'glossary'`, `ActiveEncounters: 'active_encounters'`.
   - Extend `Narrator.buildMessages(options)` and `Narrator.narrate(options)` with optional `campaignType = CampaignType.Ensemble`, `playerSummary = ''`, `sceneStateText = ''`, `glossaryText = ''`, `activeEncountersText = ''`.
   - When `campaignType === CampaignType.Solo`:
     - Uses Solo GM system prompt (full-turn GM prose + dialogue for all active encounter NPCs, Complete Compliance, Locked NPC trait fidelity, player agency, binding Glossary canon, `<narration>...</narration>` output shape).
     - User prompt order: `<player>` (if non-empty), `<scene_state>` (if non-empty), `<active_encounters>` (if non-empty), `<glossary>` (if non-empty), `<history>` (if non-empty), `<this_turn>`, `<style>`, `<direction>`.
   - When `campaignType === CampaignType.Ensemble`: existing prompt unchanged, with optional `<glossary>` block inserted right before `<story_state>` when `glossaryText` is non-empty.
3. **`src/engine/TurnEngine.mjs`:**
   - Load `profile = CampaignTypeProfile.for(campaign.campaignType)` and `glossaryEntries = this.#store.listAllGlossaryEntries(campaignId)`.
   - On `runTurn`: if `profile.usesEncounterNpcs`, load `preEncounterNpcs = this.#store.listAllEncounterNpcs(campaignId)`.
   - On `regenerateLastTurn`: if `profile.usesEncounterNpcs`, pass `preEncounterNpcs = userTurn.encounterNpcsBefore ?? []` into `#executePipeline` (never reading post-turn DB rows).
   - Encounter roll: call `EncounterRoller.rollSoloEncounter` when `profile.usesEncounterNpcs`, else `EncounterRoller.rollEncounter`.
   - Pass `glossaryEntries`, `encounterNpcs: preEncounterNpcs`, `encounterConfig: campaign.encounterConfig`, `priorSituation` into `Director.planTurn`.
   - When `profile.usesEncounterNpcs`:
     - Compute `targetTurnSeq = existingUserTurn !== null ? existingUserTurn.seq + 1 : (priorTurns.at(-1)?.seq ?? 0) + 2`.
     - If `plan.directorMissed`, keep `nextEncounterNpcs = preEncounterNpcs`; else run `EncounterNpcRoster.applyPlan(...)`.
     - Force `shouldRunNarrator = true`.
     - Build Solo Narrator context in priority order: mandatory -> `<active_encounters>` -> `<glossary>` (haystack includes `directorUserText`, `directorNarrationText`, `normalizedOocNudge`, last 2 turns of `priorTurns`, `nextState.location`, `plan.situation`, active `nextEncounterNpcs`, `plan.narratorDirective`, `plan.encounterBrief`) -> cross-scene `HistoryWindow` (`includeSceneHeaders: true`, `maxTurns: 25`).
     - Pass `encounterNpcsBefore: preEncounterNpcs` (on `runTurn`) and `nextEncounterNpcs` into `commitTurnPair` / `commitAssistantTurn`.
     - Emit `encounterNpcs: nextEncounterNpcs` on `committed` SSE event.
     - Skip Pedant (`!profile.runsPedant`) and Scribe (`!profile.runsScribe`).
   - On `ensemble`: also inject `GlossaryMatcher.selectForNarrator` before `StorySlice` when `glossaryEntries.length > 0`; keep all existing behavior intact.
   - `deleteLastTurnPair`: returns `restoredEncounterNpcs` from store alongside `restoredSceneState`.
4. **`src/openrouter/ModelAvailabilityService.mjs`:**
   - Add `async checkResolvedModel(modelId, { isOverride = false, signal = null } = {})`:
     - Validates format when `isOverride` (`ModelCatalog.isValidModelId`), checks cached `modelStatus`, and for uncached overrides calls `modelCatalog.checkModel(modelId, { signal })`.
     - Returns `{ ok: boolean, statusCode: 400 | 409 | null, message: string | null }`.

### Break-It Tests (`tests/solo-engine.test.mjs`)
- Full solo turn with 1 player, 0 NPCs: `Director` rolls & adds 2 orcs + 2 elves -> `Narrator` receives `<scene_state>`, `<active_encounters>`, `<glossary>`, and streams narration -> committed to DB; Scribe/Pedant/CharacterBrain never called.
- Full solo turn with 0 characters (`playerCharacterId === null`) runs cleanly without throwing.
- `directorMissed` on solo turn still runs Narrator and commits a valid turn (never throws zero-box error).
- Turn 2 where Director tries to mutate an existing orc's `gender`/`appearance` via `<npc_add>` or `<npc_update>`: locked traits remain untouched in DB and in Narrator's prompt.
- Scene change (`<scene changed="yes">`): Narrator receives prior scene's turns under `[Scene #1: ...]` header; Scribe is NOT called; active NPCs not in `<npc_stay>` become `active: false`.
- Glossary term present only in Director's `<narrator>` output (drawn from `Available glossary terms`) is automatically injected with its full definition into Narrator's `<glossary>` block.
- `regenerateLastTurn` feeds `userTurn.encounterNpcsBefore` (NOT post-turn NPCs) into Director, and commits cleanly; `deleteLastTurnPair` restores pre-turn NPCs and returns `restoredEncounterNpcs`.
- `ModelAvailabilityService.blockingMessage` with `CampaignTypeProfile.for('solo').requiredModelSlots` allows solo turns when `main`/`recurring`/`scribe` are unserved, and blocks when `director` or `composer` is unserved.

### Verification
- `NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/solo-engine.test.mjs`
- `NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/engine.test.mjs`

---

## Task 4 — Re-Review Engine & Store Deltas (`forcedRelation`, Plausibility, Solo Narrator/History, Opening NPCs & Multi-Turn Opening)

### Files
- `src/store/EncounterConfig.mjs` (modify)
- `src/engine/OpeningTurnParser.mjs` (new — server-side `@:` / `@Narrator:` / `@Name:` parser used by `SqliteStore.createCampaignFromWizard`)
- `src/store/SqliteStore.mjs` (modify)
- `src/engine/EncounterRoller.mjs` (modify)
- `src/engine/Director.mjs` (modify)
- `src/engine/Narrator.mjs` (modify)
- `src/engine/TurnEngine.mjs` (modify)
- `tests/solo-store.test.mjs` (extend & update existing `EncounterConfig` assertions for `forcedRelation: ''`)
- `tests/solo-engine.test.mjs` (extend & update existing `normalHit.plausibilityRequired` assertion)
- `tests/engine.test.mjs` (extend/verify)

### Exact Signatures & Values
1. **`src/store/EncounterConfig.mjs`:**
   - Extend `EncounterConfig.Settings`:
     - Add `MaxForcedRelationLength: 200` and `ForcedRelationPresets: Object.freeze(['Hostile', 'Friendly', 'Friendly + attracted to the player', 'Wary / guarded'])`.
     - Add `'forcedRelation'` to `AllowedKeys`.
   - Validate optional `raw.forcedRelation` (default `''`): string, `isWellFormed()`, fails `ControlOrTagPattern`, trimmed length `<= 200`. Expose frozen `this.forcedRelation`, include in `toObject()` and `toJson()`.
2. **`src/engine/OpeningTurnParser.mjs`:**
   - Static `parse({ role, text, player = null, cast = [], openingEncounterNpcs = [], witnessIds = [] })`:
     - Validates `role` (`'assistant' | 'user'`), `text` (string).
     - Uses the same `@` line rule as `at-lines`: optional leading spaces/tabs + `@` + speaker name + `:` on the same line.
     - `@:` or `@Narrator:` (any case) -> narration beat (`SpeakerType.Narrator`, `characterId: null`, `speakerName: 'Narrator'`).
     - `@Name:` resolves against `player` + `cast` + `openingEncounterNpcs` in priority order: (1) exact trimmed name, (2) case-insensitive name, (3) case-insensitive aliases (player/cast), (4) normalized handle (for `openingEncounterNpcs`). Refuses ambiguous matches (>1 candidate at the matching tier) with `RangeError` naming every match. For a matched `openingEncounterNpcs` row with empty `name`, uses `trimmedName` as `speakerName` (non-empty) and `characterId: null`. Unmatched names become walk-ons (`SpeakerType.Character`, `characterId: null`, `speakerName: trimmedName`).
     - Plain text before the first `@` marker defaults to `Narrator` when `role === 'assistant'` or `player === null`, and `Player` (`player.id`, `player.name`) when `role === 'user'` and `player !== null`.
     - Drops empty beats after trim; throws `RangeError` if no non-empty beats remain.
     - Derives `mode`: `TurnMode.Narrator` when `role === 'assistant'` or every beat is `SpeakerType.Narrator`, else `TurnMode.Normal`.
     - Assigns `witnessIds` to every parsed beat and returns frozen `{ role, rawText: text, mode, beats }`.
3. **`src/engine/EncounterRoller.mjs`:**
   - `rollEncounter({ mode, sceneType, publicOdds, privateOdds, absentCast = [], encounterConfig = null, random = Math.random })`:
     - When `encounterConfig !== null`, normalize via `EncounterConfig.fromObject(encounterConfig)`; else `EncounterConfig.empty()`.
     - When triggered and `normalizedConfig.forcedRelation.length > 0`, use `stance = normalizedConfig.forcedRelation` (preserving existing random `enemy`/`friendly`/`chatter` when empty).
   - `rollSoloEncounter({ mode, sceneType, publicOdds, privateOdds, encounterConfig, random = Math.random })`:
     - Set `plausibilityRequired: mode === TurnMode.Normal` when triggered (`false` on `mode === TurnMode.Encounter`).
     - When triggered and `normalizedConfig.forcedRelation.length > 0`, set `stance = normalizedConfig.forcedRelation` instead of drawing from `stances`.
4. **`src/engine/Director.mjs`:**
   - Both `solo` and `ensemble`: resolve `forcedRelation` from explicit `encounterConfig` option if non-null, else `campaign.encounterConfig` when defined (defaulting to `EncounterConfig.empty()` on legacy/ensemble test fixtures without `encounterConfig`, while still validating `campaign.encounterConfig` strictly on `solo`).
   - When `forcedRelation.length > 0`, append a mandatory disposition rule to the system prompt (both `solo` and `ensemble`): *"Forced encounter disposition: every newly arriving encounter NPC or walk-on starts with this attitude toward the player unless the player explicitly overrides it: {forcedRelation}."*
   - In `solo` system prompt:
     - Update rule 2 to reflect `plausibilityRequired`: when `encounterRoll.triggered` is true and `encounterRoll.plausibilityRequired` is true, accept (`<encounter accepted="yes">`) only if plausible in the current scene, else `<encounter accepted="no"></encounter>`; when `plausibilityRequired` is false, accept unconditionally.
     - Add rule for player-written NPC/walk-on lines: any non-player character or walk-on line in `CURRENT TURN INPUT` is established canon already spoken or performed — never undo or contradict it; direct the scene forward from it.
5. **`src/engine/Narrator.mjs`:**
   - In `buildMessages` / `narrate`, accept optional `forcedRelation = ''` (validated string). When non-empty (both `solo` and `ensemble`), include a rule line in `<rules>`: *"Forced encounter disposition: every newly arriving encounter NPC or walk-on starts with this attitude toward the player unless the player explicitly overrides it: {forcedRelation}."*
   - In `solo` `<rules>` (single strict player-agency rule already in place): add canon rule for player-written NPC/walk-on lines: `'Treat any non-player character or walk-on line in <this_turn> as already spoken or performed canon: never undo, contradict, or repeat it verbatim; react and continue the scene forward from it.'`
6. **`src/engine/TurnEngine.mjs`:**
   - Add `SoloNarratorHistoryMaxTurns: 100` to `TurnEngine.Settings` and use it in the solo Narrator `HistoryWindow.build` call (keeping `ensemble` at `NarratorHistoryMaxTurns: 25`).
   - Pass `encounterConfig: campaign.encounterConfig` into `EncounterRoller.rollEncounter` (for `ensemble`) and into `Director.planTurn` (for both `ensemble` and `solo`).
   - Pass `forcedRelation: campaign.encounterConfig.forcedRelation` into ALL `Narrator.buildMessages` budgeting calls (`soloMandatoryMessages`, `withActiveMessages`, `withGlossaryMessages`, and `#assembleBudgetedContext` for `ensemble`) as well as `Narrator.narrate` so token budgeting never undercounts the system prompt.
7. **`src/store/SqliteStore.mjs` (`createCampaignFromWizard`):**
   - Extend `SqliteStore.Settings.WizardAllowedKeys` with `'openingEncounterNpcs'` and `'openingTurns'`, and add `MaxWizardOpeningTurns: 50`, `MaxWizardOpeningNpcs: 30`, `WizardOpeningTurnKeys: Object.freeze(['role', 'text'])`, `WizardOpeningNpcKeys: Object.freeze(['handle', 'name', 'species', 'gender', 'age', 'appearance', 'role', 'demeanor', 'status'])`.
   - Reject passing both non-empty `openingMessage` and non-empty `openingTurns` with `RangeError`.
   - Reject non-empty `openingEncounterNpcs` when `campaignType !== CampaignType.Solo` with `RangeError`.
   - Inside the transaction, after creating player, cast, and `updatedCampaign` (with `presentIds`):
     - Insert `openingEncounterNpcs` (`0..30`, active, normalized/disambiguated handles, explicitly setting `introducedScene = updatedCampaign.sceneState.sceneNumber` and `introducedTurnSeq = openingTurnCount > 0 ? 1 : 0` rather than reading `MAX(turns.seq)`), capturing `initialEncounterNpcs`.
     - If `openingTurns` (`1..50`) is provided: parse each item via `OpeningTurnParser.parse({ role, text, player: createdPlayer, cast: createdCast, openingEncounterNpcs: initialEncounterNpcs, witnessIds: updatedCampaign.sceneState.presentIds })` so real `characterId`s and `witnessIds` are resolved inside the transaction! Store each turn in sequence `seq = 1..N` (`sceneNumber = updatedCampaign.sceneState.sceneNumber`, `sceneStateBefore = sceneState`, `sceneStateAfter = sceneState`, `witnessIds = updatedCampaign.sceneState.presentIds`; on `solo`, store `encounterNpcsBeforeJson = JSON.stringify(initialEncounterNpcs)` on `user` turns and `'[]'` on Turn #1 `assistant` turns with no prior user turn).
     - Else if `trimmedOpening.length > 0`: keep single Turn #1 assistant insert unchanged (`encounterNpcsBeforeJson: campaignType === 'solo' ? '[]' : null`).
   - Return `{ campaign: finalCampaign, characters, glossaryCount: rawGlossary.length, encounterNpcCount: initialEncounterNpcs.length, openingTurnCount, hasOpeningTurn: openingTurnCount > 0 }`.

### Break-It Tests (`tests/solo-store.test.mjs`, `tests/solo-engine.test.mjs`, `tests/engine.test.mjs`)
- `EncounterConfig.fromObject` accepts `forcedRelation` up to 200 chars, rejects `<`/`>`/control chars and >200 chars, defaults to `''`.
- `OpeningTurnParser.parse` resolves `@Frost:` to player `characterId`, `@Elara:` to cast `characterId`, `@orc-1:` (unnamed NPC) to non-empty `speakerName`, unknown `@Stranger:` to walk-on (`characterId: null`), refuses ambiguous alias collisions with `RangeError`, and drops empty beats.
- `EncounterRoller.rollSoloEncounter`: `mode: 'normal'` returns `plausibilityRequired: true`; `mode: 'encounter'` returns `plausibilityRequired: false`; `forcedRelation` overrides weighted `stances` on `solo` AND overrides random `enemy`/`friendly`/`chatter` on `ensemble` `rollEncounter`.
- `Director.planTurn` on `solo` normal roll with `plausibilityRequired: true` honors `<encounter accepted="no">` (does not force acceptance), while `mode: 'encounter'` still forces acceptance.
- `Director` and `Narrator` prompts include `forcedRelation` rule when non-empty on BOTH `ensemble` and `solo`, omit it when blank, and `TurnEngine` accounts for `forcedRelation` in all Narrator token-budget calculations.
- Solo `Narrator.buildMessages` includes the player-written NPC/walk-on canon line and keeps the single strict player-agency rule.
- Solo `TurnEngine` passes up to `100` prior turns into Narrator `HistoryWindow` (bounded by `RequestBudget`) while `ensemble` stays capped at `25`.
- `SqliteStore.createCampaignFromWizard`:
  - Inserts `openingEncounterNpcs` (`introducedTurnSeq: 1` when opening turns exist, `0` otherwise) atomically on `solo` and rejects them on `ensemble`.
  - Stores multi-turn `openingTurns` (`seq: 1..N`) with real resolved `characterId`s and `witnessIds` (never `NULL` / `[]` for created player/cast), and rejects passing both `openingMessage` and `openingTurns`.
  - Deleting the trailing `user`+`assistant` pair from a seeded multi-turn solo opening restores `openingEncounterNpcs` cleanly instead of wiping them.

### Verification
- `NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/solo-store.test.mjs`
- `NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/solo-engine.test.mjs`
- `NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/engine.test.mjs`

---

## Task 5 — Playable Solo HTTP API & Frontend Client (`Router`, `api.mjs`)

### Files
- `src/http/Router.mjs` (modify)
- `public/api.mjs` (modify)
- `tests/http.test.mjs` (extend)

### Exact Signatures & Values
1. **`src/http/Router.mjs`:**
   - Route ordering: match `POST /api/campaigns/from-wizard` BEFORE the `/api/campaigns/:id/...` branch (`segments.length >= 3 && segments[1] === 'campaigns' && segments[2].length > 0`) so `'from-wizard'` is never captured as a `campaignId`.
   - Scope `#assertModelsAvailable` on `POST /api/campaigns/:id/turns` and `POST /api/campaigns/:id/turns/regenerate` using `CampaignTypeProfile.for(campaign.campaignType).requiredModelSlots` and `includeOverrides: profile.usesCharacterBrains`.
   - Enforce campaign-type boundary guards:
     - `#requireEnsembleCampaign(campaign)`: reject `memory/*`, `findings/*`, and `brain/*` routes under `/api/campaigns/:id/...` with `400` (`Not available for solo campaigns.`) when `campaign.campaignType === CampaignType.Solo`.
     - `#requireSoloCampaign(campaign)`: reject `encounter-npcs*` routes under `/api/campaigns/:id/...` with `400` (`Not available for ensemble campaigns.`) when `campaign.campaignType !== CampaignType.Solo`.
   - `POST /api/campaigns`: accept optional `campaignType` and `encounterConfig`.
   - `PATCH /api/campaigns/:id`: accept optional `encounterConfig`, adding `|| body.encounterConfig !== undefined` to `#requireIdleCampaign(campaignId)`; reject any `campaignType` key with `400`.
   - `POST /api/campaigns/from-wizard`: validate payload (all character name/slug/card/lorebook/glossary/config/openingEncounterNpcs/openingTurns rules; strip/reject `card.filedFactIds`), call `store.createCampaignFromWizard(...)` (which resolves `openingTurns` via `OpeningTurnParser` inside the transaction with real character IDs and `witnessIds`), and for `ensemble` sync created characters into Scribe book (`#syncCharacterInBook`). Return `201`.
   - Glossary routes (all campaigns):
     - `GET /api/campaigns/:id/glossary` (`q`, `limit`, `after`)
     - `POST /api/campaigns/:id/glossary`
     - `PATCH /api/campaigns/:id/glossary/:entryId`
     - `DELETE /api/campaigns/:id/glossary/:entryId`
   - Encounter NPC routes (`solo` campaigns only; all mutations enforce `#requireIdleCampaign(campaignId)`):
     - `GET /api/campaigns/:id/encounter-npcs` (`active`, `limit`, `after`)
     - `POST /api/campaigns/:id/encounter-npcs`
     - `PATCH /api/campaigns/:id/encounter-npcs/:npcId`
     - `DELETE /api/campaigns/:id/encounter-npcs/:npcId`
   - Include `encounterNpcs` on SSE `done` event (when present) and `restoredEncounterNpcs` on `DELETE /api/campaigns/:id/turns/last`.
2. **`public/api.mjs`:**
   - Add client methods for `createCampaignFromWizard`, `listGlossary`, `createGlossaryEntry`, `updateGlossaryEntry`, `deleteGlossaryEntry`, `listEncounterNpcs`, `createEncounterNpc`, `updateEncounterNpc`, `deleteEncounterNpc`.

### Break-It Tests (`tests/http.test.mjs`)
- CSRF required on all new POST/PATCH/DELETE routes (missing token -> `403`).
- `PATCH /api/campaigns/:id` with `campaignType` returns `400`; `PATCH` with `encounterConfig.forcedRelation` succeeds on both `ensemble` and `solo` and returns `409` while a turn is in flight.
- `memory/*`, `findings/*`, and `brain/*` routes return `400` on `solo` campaigns and keep working on `ensemble`; `encounter-npcs*` routes return `400` on `ensemble` campaigns.
- `POST /api/campaigns/from-wizard`:
  - Route is not shadowed by `/api/campaigns/:id`.
  - Creates `solo` campaign with `openingEncounterNpcs` + multi-turn `@:`/`@Name:` `openingTurns` (`201`) with real `characterId`s and `witnessIds`.
  - Creates `ensemble` campaign with Scribe-filed cast (`201`).
  - Rejects invalid slug / reserved `"narrator"` / bad lorebook / `card.filedFactIds` / `openingEncounterNpcs` on `ensemble` / both `openingMessage` and `openingTurns` with `400` and zero leftover DB rows.
- Glossary CRUD routes paginate, search, reject duplicate term (`400`), and 404 on cross-campaign IDs.
- Encounter NPC CRUD routes reject mutations while a turn is in flight (`409`), reject blank `name`+`species`+`appearance` (`400`), and return `restoredEncounterNpcs` on `DELETE /turns/last`.
- `POST /api/campaigns/:id/turns` succeeds on a `solo` campaign even when `main`/`recurring`/`scribe` models are marked `Unserved`, and streams `encounterNpcs` on SSE `done`.

### Verification
- `NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/http.test.mjs`

---

## Task 6 — Playable Solo UI (`InspectorDrawer`, `GlossaryTab`, `EncountersTab`, `CampaignModal`, `ChatView`)

### Files
- `public/components/GlossaryTab.mjs` (new)
- `public/components/EncountersTab.mjs` (new)
- `public/components/InspectorDrawer.mjs` (modify)
- `public/components/CampaignModal.mjs` (modify)
- `public/components/ChatView.mjs` (modify)
- `public/app.mjs` (modify)
- `public/styles.css` (modify)
- `tests/ui.test.mjs` (extend & add `components/GlossaryTab.mjs`, `components/EncountersTab.mjs` to the `relativePaths` file-inventory assertion)

### Exact Signatures & Values
1. **`public/components/CampaignModal.mjs`:**
   - Constructor accepts optional `onOpenBuilder = null` (used in Task 8 without breaking existing callers).
   - On New Campaign: adds `Campaign type` selector (`Ensemble` / `Solo`); selecting `Solo` sets `scribeInterval` draft to `'0'` and hides the `Scribe interval` field; switching back to `Ensemble` restores the default `settings.scribeInterval`.
   - On Edit Campaign: renders `Campaign type` as a read-only pill/badge, hides `Scribe interval` when `Solo`, and omits `campaignType` from `PATCH` payload.
   - On **all** campaigns (New & Edit): adds `Forced encounter relation` text input with quick-preset chips (`Hostile`, `Friendly`, `Friendly + attracted to the player`, `Wary / guarded`, `Clear`), merging `forcedRelation` into `encounterConfig` on save (preserving other `encounterConfig` fields on edit).
2. **`public/components/ChatView.mjs`:**
   - Renders **Regenerate** and **Delete** buttons on the latest assistant turn ONLY when it is the final visible turn (`latestAssistantTurn === visibleTurns.at(-1)`) AND the immediately preceding turn exists with `role === 'user'`. Standalone opening Turn #1 and any opening sequence ending on a `user` turn show **Edit** only.
3. **`public/components/GlossaryTab.mjs`:**
   - Self-contained tab renderer mounted by `InspectorDrawer`: search form, Add Entry form (`Term*`, `Aliases`, `Definition*`, `Always include` checkbox; Cancel left, Save right), paginated cards (`Showing X of Y`, `Load more`), inline Edit, Delete via `ConfirmModal`. (Exposes optional generator hook wired in Task 7.)
4. **`public/components/EncountersTab.mjs`:**
   - Self-contained tab renderer for `solo` campaigns:
     - **Demographics, Forced Relation & Odds** editor: `Forced encounter relation` input with preset chips, `encounterPublicOdds` / `encounterPrivateOdds`, add/remove weighted rows for Species, Genders, Age Brackets, Stances, Group Size min-max, Region Notes, Cancel/Save (saves via `PATCH /api/campaigns/:id`).
     - **Active Encounter NPCs**: cards displaying locked traits (`Species`, `Gender`, `Age`, `Appearance`) distinctly from mutable state (`Role`, `Demeanor`, `Status`), inline Edit, **Mark Left**, Delete (`ConfirmModal`), Manual Add form.
     - **Past / Left NPCs**: collapsible paginated `<details>` section with **Re-enter Scene** button.
     - (Exposes optional generator hooks for **Derive from Region Prompt** and **Roll & Generate NPC(s)** wired in Task 7.)
5. **`public/components/InspectorDrawer.mjs` & `public/app.mjs`:**
   - Dynamic tab list based on `campaign.campaignType`:
     - `solo`: `Scene`, `Encounters`, `Glossary`, `Cast`, `Settings` (hides top-bar `findings-badge` and `brain` indicators; hides `Active Walk-Ons` and `Cast Presence` sections on the `Scene` tab).
     - `ensemble`: `Scene`, `Cast`, `Glossary`, `Memory`, `Findings`, `Brain`, `Settings` (preserves `Brain` tab unchanged).
   - In `InspectorDrawer.setCampaign`: validate `#activeTab` against the new campaign's allowed tabs BEFORE triggering any tab-load callback (`onLoadBrain`, etc.) — auto-switching `memory`/`findings`/`brain` -> `scene` on `solo`, and `encounters` -> `scene` on `ensemble` or `null`.
   - In `WorldsApp` (`public/app.mjs`): guard EVERY `#refreshFindings`, `#refreshMemory`, `#refreshRulings`, and `#reloadBrainWhenShown` call (`selectCampaign`, `onSaveEdit`, `onRequestDelete`, SSE `Done`) so they NEVER fire on `solo` campaigns (avoiding `400` errors), and refresh `Encounters` tab state on SSE `committed`/`done`, after `deleteLastTurnPair`, and on campaign switch.
6. **`public/styles.css`:**
   - Tokenized classes using `:root` custom properties only (no raw hex/rgb colors outside `:root`, no inline `style` attributes, no `//` prose comments — passing existing `tests/ui.test.mjs` static guards).

### Break-It Tests (`tests/ui.test.mjs`)
- `ChatView` hides Regenerate and Delete on standalone opening assistant Turn #1 AND when an opening turn list ends on a `user` turn (`[user, assistant, user]`), while showing Regenerate/Delete when ending on a `user`+`assistant` pair.
- `CampaignModal` sends `campaignType: 'solo'`, hides `scribeInterval` on Solo, restores default `scribeInterval` when switching back to `Ensemble`, sends `encounterConfig.forcedRelation` on both `ensemble` and `solo`, preserves existing `encounterConfig` weights on edit, and omits `campaignType` on Edit.
- `InspectorDrawer` + `WorldsApp`:
  - `solo` shows `Encounters` + `Glossary`, omits `Memory`/`Findings`/`Brain` + `Active Walk-Ons` + `Cast Presence`, and makes zero HTTP calls to `memory/*`, `findings/*`, or `brain/*` on campaign switch (even from `Brain` tab), turn commit, edit, or delete.
  - Switching `solo` (`Encounters` active) -> `ensemble` resets active tab to `Scene` and keeps `Brain` + `Glossary` + `Memory`/`Findings`.
- `GlossaryTab` creates, searches, edits, paginates (`Showing X of Y` agrees with records), and confirms before deleting.
- `EncountersTab` saves weighted encounter config + `forcedRelation` + odds, manually adds/edits NPCs, marks left, re-enters, deletes via `ConfirmModal`, and updates live after turn commit/delete.

### Verification
- `NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/ui.test.mjs`

---

## Task 7 — `CampaignGeneratorService`, Generator HTTP Routes & In-Play Inspector Generators

### Files
- `src/generator/CampaignGeneratorService.mjs` (new)
- `src/http/Router.mjs` (modify)
- `src/server.mjs` (modify)
- `public/api.mjs` (modify)
- `public/components/GlossaryTab.mjs` (modify — wire **Generate Entries** panel)
- `public/components/EncountersTab.mjs` (modify — wire **Derive from Region Prompt** and **Roll & Generate NPC(s)** panels)
- `public/app.mjs` (modify — pass generator callbacks into `InspectorDrawer`)
- `tests/generator.test.mjs` (new)
- `tests/http.test.mjs` (extend)
- `tests/ui.test.mjs` (extend)

### Exact Signatures & Values
1. **`src/generator/CampaignGeneratorService.mjs`:**
   - Constructor: `constructor({ store, client, modelCatalog })` (validates `store`, `client.complete`, `modelCatalog.contextLength`).
   - All LLM calls pass `stage: SpendStage.Director`, `maxTokens: store.getSettings().replyReserve`, `campaignId: campaignId ?? null`, and `signal`.
   - Parses structured XML tags via `TagReader` (never `JSON.parse` on fragile raw prose), throwing descriptive `Error` on empty or completely unparseable replies.
   - Methods (all stateless — write nothing to SQLite):
     1. `async generateScenario({ campaignType = CampaignType.Solo, plotIdea, hooksCount = 4, modelOverride = null, signal = null })` -> frozen `{ title, premise, styleNotes, hooks }`
     2. `async generatePlayer({ scenario, nameHint = '', concept = '', modelOverride = null, signal = null })` -> frozen `{ name, slug, aliases, card }` (card normalized via `CharacterCard.fromObject`, `filedFactIds` omitted)
     3. `async generateCharacter({ scenario, player = null, existingCast = [], concept = '', tier = CharacterTier.Main, modelOverride = null, signal = null })` -> frozen `{ name, slug, aliases, tier, card, lorebookEntries }` (card normalized via `CharacterCard.fromObject` with **`filedFactIds` omitted** so payloads pass `createCampaignFromWizard`/`Router`; each lorebook entry sanitized & deduplicated against `CardEntryRules`)
     4. `async regenerateCharacterField({ scenario, player = null, characterDraft, fieldName, guidance = '', modelOverride = null, signal = null })` -> frozen `{ fieldName, value }` (supports every editable `CharacterCard` field plus `'speechExample'`)
     5. `async generateEncounterConfig({ scenario, player = null, cast = [], regionPrompt = '', currentConfig = null, campaignId = null, modelOverride = null, signal = null })` -> frozen `EncounterConfig.toObject()` (supports `forcedRelation`, translates demographic/attitude premises + player traits into integer weights)
     6. `async generateGlossary({ scenario, player = null, cast = [], existingEntries = [], guidance = '', count = 5, campaignId = null, modelOverride = null, signal = null })` -> frozen array of `{ term, aliases, definition, alwaysActive }` (validated and deduplicated case-insensitively against `existingEntries`)
     7. `async generateOpening({ campaignType = CampaignType.Solo, scenario, player = null, cast = [], encounterConfig = null, glossary = [], scenePrompt = '', draftText = '', modelOverride = null, signal = null })` -> frozen `{ location, day, timeLabel, sceneType, openingMessage, openingEncounterNpcs }` (`openingEncounterNpcs` parsed from `<npc_add>` tags on `solo`, empty array on `ensemble`; supports both Automatic when `scenePrompt`/`draftText` blank and AI-assisted revision when provided)
     8. `async generateEncounterNpcs({ campaign, encounterConfig, rolledSlots = null, customPrompt = '', activeNpcs = [], glossary = [], modelOverride = null, signal = null })` -> frozen array of `{ handle, name, species, gender, age, appearance, role, demeanor, status }` (when `customPrompt` is blank and `rolledSlots` is null, rolls forced slots via `EncounterRoller.rollSoloEncounter` and enforces rolled species/gender/ageBracket/stance).
2. **`src/server.mjs`, `src/http/Router.mjs`, `public/api.mjs`:**
   - `Router` constructor accepts optional `campaignGeneratorService = null` (so existing tests omitting it continue passing; generator routes return `503` if null).
   - Instantiate `campaignGeneratorService` in `server.mjs` and pass into `Router`.
   - Extend `isLlmRoute` to include `/api/generator/*` and `/api/campaigns/:id/generator/*` (`Llm` rate-limit bucket: 30/min).
   - Guard `POST /api/campaigns/:id/generator/encounter-npcs` with `#requireSoloCampaign(campaign)` (`400` on `ensemble`).
   - Resolve model via `modelOverride || settings.models.director`, validate with `modelAvailability.checkResolvedModel`, return `400`/`409` on missing/invalid/unserved model:
     - `POST /api/generator/scenario`
     - `POST /api/generator/player`
     - `POST /api/generator/character`
     - `POST /api/generator/character-field`
     - `POST /api/generator/encounter-config`
     - `POST /api/generator/glossary`
     - `POST /api/generator/opening`
     - `POST /api/campaigns/:id/generator/encounter-config`
     - `POST /api/campaigns/:id/generator/encounter-npcs`
     - `POST /api/campaigns/:id/generator/glossary`
   - Expose all 10 methods in `public/api.mjs`.
3. **In-Play Inspector Generators (`GlossaryTab`, `EncountersTab`):**
   - `GlossaryTab`: **Generate Entries** panel (optional guidance + count + model override -> preview list with Add/Discard).
   - `EncountersTab`: **Derive from Region Prompt** panel (prompt -> preview diff -> Apply/Cancel) and **Roll & Generate NPC(s)** panel (optional custom prompt or weight roll -> editable preview -> Add to Scene / Cancel).

### Break-It Tests (`tests/generator.test.mjs`, `tests/http.test.mjs`, `tests/ui.test.mjs`)
- Each of the 8 generator methods parses valid tagged output into normalized frozen DTOs and writes nothing to SQLite.
- Neither `generatePlayer` nor `generateCharacter` includes `filedFactIds` in `card`, and both payloads pass `SqliteStore.createCampaignFromWizard` directly.
- Unparseable/empty model reply throws a clear `Error`.
- `generateCharacter` sanitizes lorebook entries so output always passes `CardEntryRules`.
- `generateEncounterConfig` normalizes bad/zero weights, enforces `groupSizeMin <= groupSizeMax`, preserves/parses `forcedRelation`, and passes player traits + `regionPrompt`.
- `generateGlossary` deduplicates case-insensitively against `existingEntries` and drops invalid entries containing `<`/`>`.
- `generateOpening` parses `<npc_add>` into locked-trait `openingEncounterNpcs` for `solo`, returns `[]` for `ensemble`, and passes `scenePrompt`/`draftText` in AI-assisted mode.
- `generateEncounterNpcs` without `customPrompt` rolls deterministic slots from `encounterConfig` (including `forcedRelation`); with `customPrompt` honors custom prompt.
- `regenerateCharacterField` rejects unknown `fieldName` with `RangeError`.
- Spend logs under `SpendStage.Director` (`campaignId: null` pre-creation, `campaign.id` in-play).
- Generator HTTP routes hit `Llm` rate limit, return `400` on blank director slot without override, return `409` on `Unserved` override, reject `generator/encounter-npcs` on `ensemble` (`400`), and require CSRF.
- UI tests verify **Generate Entries** preview/add, **Derive from Region** preview without saving until Apply, and **Roll & Generate NPC(s)** preview/add.

### Verification
- `NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/generator.test.mjs`
- `NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/http.test.mjs`
- `NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/ui.test.mjs`

---

## Task 8 — TSB-Style 5-Step Campaign Builder Overlay (`CampaignBuilderModal`)

### Files
- `public/components/CampaignBuilderModal.mjs` (new)
- `public/index.html` (modify)
- `public/components/CampaignModal.mjs` (modify — add shortcut to open Builder)
- `public/app.mjs` (modify)
- `public/styles.css` (modify)
- `tests/ui.test.mjs` (extend & add `components/CampaignBuilderModal.mjs` to `relativePaths`)

### Exact Signatures & Values
1. **`public/index.html`:**
   - Add `<button id="campaign-builder-btn" type="button" class="btn btn-secondary btn-compact">Builder</button>` beside `#new-campaign-btn`.
2. **`public/components/CampaignBuilderModal.mjs`:**
   - Full-viewport modal overlay with two-panel desktop layout (`>= 960px`: workspace left, collapsible **Accepted Entries** panel right) and phone-first single-column layout (`< 960px`: collapsible summary `<details>` on top).
   - Header: step indicator (`1..5`), Campaign Type selector (`Solo` / `Ensemble`), optional Model override selector (defaults to `Director slot`), Reset draft (`ConfirmModal`), Close button.
   - Draft persistence in `localStorage` (`worlds_campaign_builder_draft_v1`), guarded with `typeof localStorage !== 'undefined'` + `try/catch`; shows **Resume** / **Start New** banner when an existing draft is found on open; clears draft on Create.
   - Five context-accumulating steps (each with loading state, error alert, Edit / Regenerate / Accept):
     1. **Scenario:** Campaign Type, Plot Idea*, Hooks count, **Generate** / **Regenerate** -> editable Title*, Premise, Style notes, Hooks -> **Accept & Next**.
     2. **Player:** Optional Name + Concept -> **Generate** / **Regenerate** -> editable Name, Slug, Aliases, `CharacterCard` fields (`age`, `hair`, `eyes`, `height`, `body`, `face`, `features`, `personalitySummary`, `traits`, `scenario`, `characterNote`) -> **Accept & Next** or **Skip**.
     3. **Main Cast:** For `solo`, shows prominent notice + **Skip & Continue** (0 cast default), while still allowing optional cast; for `ensemble`, supports adding/generating `0..N` characters with full 23-field card, per-field **Regenerate**, Speech Examples (add/generate/remove), and Lorebook entries (add/remove) -> **Accept Character** -> **Continue**.
     4. **World & Encounters:** `Forced encounter relation` input with presets, Encounter Config weighted editor + **Generate from Scenario** / **Regenerate**; Glossary entries + **Generate Glossary** / **Add Entry** / per-entry **Regenerate** (with guidance) / **Remove** -> **Accept & Next**.
     5. **Opening Scene:** Editable Location, Day, Time label, Visibility (`public`/`private`), plus **Opening Mode selector**:
        - **Automatic:** Click **Generate Opening** / **Regenerate** (no prompt required) -> populates opening narration and (`solo`) editable `openingEncounterNpcs`.
        - **Player written:** Multi-turn opening list (**Add Narrator Turn** / **Add Player Turn**, reorder up/down, remove, `@:` / `@Name:` speaker-line syntax hint) + (`solo`) manual `openingEncounterNpcs` add/edit/remove — zero LLM call.
        - **Player written with AI help:** Scene prompt / rough draft box + **Suggest / Revise with AI** -> calls `generateOpening({ ..., scenePrompt, draftText })`, wrapping `result.openingMessage` into an editable opening turn `[{ role: 'assistant', text: result.openingMessage }]` (plus `openingEncounterNpcs` on `solo`) so the user can edit, add turns, or revise until accepted.
        - Footer: **Cancel** (left) / **Create Campaign** (rightmost primary).
   - Clicking **Create Campaign** strips any `filedFactIds` from character cards, calls `api.createCampaignFromWizard(...)` (Mode 1 sends `openingMessage`; Modes 2 and 3 always send `openingTurns` so even a 1-turn player-written opening preserves `role` and `@:`/`@Name:` beats; `openingEncounterNpcs` sent on `solo`), closes modal, clears draft, refreshes campaign list, and selects the new campaign (displaying opening turn(s) and opening encounter NPCs immediately).
3. **`public/app.mjs` & `public/styles.css`:**
   - Wire `#campaign-builder-btn` and `CampaignModal` shortcut to open `CampaignBuilderModal`.
   - Responsive two-panel / phone-first builder CSS tokens using `:root` variables only (zero inline styles, zero raw hex/rgb colors outside `:root`).

### Break-It Tests (`tests/ui.test.mjs`)
- Opening Builder with a saved `localStorage` draft displays Resume / Start New banner; Resume restores accepted steps; Start New clears it.
- Stepping through `Scenario -> Player -> Main Cast (skip for solo) -> World & Encounters -> Opening Scene -> Create Campaign` calls each generator endpoint with accumulated prior context and submits one atomic `createCampaignFromWizard` payload with no `filedFactIds` on any card.
- Step 5 tests all 3 opening modes:
  - **Automatic** calls `generateOpening` without prompt and populates `openingEncounterNpcs` on `solo`.
  - **Player written** creates single-turn and multi-turn `openingTurns` (`Narrator` + `Player` with `@:`/`@Name:` lines) + manual `openingEncounterNpcs` with zero generator calls, always submitting `openingTurns`.
  - **Player written with AI help** passes `scenePrompt` + `draftText` to `generateOpening`, wraps `openingMessage` into editable turns, allows editing/revising, and submits `openingTurns` + `openingEncounterNpcs`.
- Ensemble path adds 2 Main Cast characters, triggers per-field regeneration on one field without clobbering other fields, and submits both characters.
- Per-entry Glossary regenerate replaces only the targeted entry; `localStorage` missing/throwing does not crash the modal.
- Required field validation (`Title`, `Plot Idea` on Generate) and loading states disable double-submission; Escape closes when not busy.

### Verification
- `NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/ui.test.mjs`
- Full regression pass (one file at a time under resource limits): `tests/solo-store.test.mjs`, `tests/solo-engine.test.mjs`, `tests/generator.test.mjs`, `tests/store.test.mjs`, `tests/engine.test.mjs`, `tests/http.test.mjs`, `tests/ui.test.mjs`.
