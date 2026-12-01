# Solo Campaign Mode, Encounter System, Glossary & Campaign Builder Wizard

Date: 2026-12-01
Scope: `universe/worlds`

## Why

Worlds currently assumes an ensemble campaign with a pre-built cast of `CharacterBrain`-driven characters, scene-scoped Narrator history, automatic Scribe extraction on scene changes, and no structured world glossary or campaign-creation wizard.

The operator wants to run a lightweight, single-player, Narrator-driven AI RPG campaign right away—with no imports or seed plots—where:
- there is 1 player character and no required non-player main cast;
- all encounters come either from player prompts ("I see 4 people approaching...") or from Narrator/Director-rolled random encounters driven by world-premise demographics;
- encounter NPCs stay physically consistent (species, gender, age, appearance never drift once established);
- user direction has complete authority;
- a Glossary holds canonical plot rules and definitions that the Director can draw from and the Narrator must obey;
- no character brains, `<thoughts>`, or running Scribe relations are required;
- a Tavern Scenario Builder (TSB)-style Campaign Builder wizard drafts premises, player character, optional main cast (0..N), demographics, glossary, and opening scene with context accumulation across steps;
- the campaign-type foundation cleanly supports future campaign types (`one_scene`, `survival`, `horde`, etc.) by swapping Director/Narrator type profiles.

## Operator decisions (2026-12-01, revised after Tasks 1-3 re-review)

1. **Campaign types on `campaigns` (Fork 1 -> Option A):** Add `campaign_type` on the existing `campaigns` table, starting with `ensemble` (default, unchanged behavior) and `solo`, structured as an extensible type registry so future types (`one_scene`, `survival`, `horde`, etc.) supply distinct Director/Narrator prompts and pipeline rules.
2. **Dedicated locked `encounter_npcs` roster (Fork 2 -> Option A):** Random and player-prompted encounter NPCs in `solo` campaigns are stored in a dedicated `encounter_npcs` table managed by the solo Director and voiced by the Narrator. Fixed physical traits (`species`, `gender`, `age`, `appearance`) are locked in code on creation; subsequent Director outputs may update mutable state (`role`, `demeanor`, `status`, active/left) or fill an unnamed NPC's `name` once, never silently overwrite fixed traits. Only the operator (via Inspector edit or explicit player narration) can override fixed traits.
3. **Structured weighted Encounter Configs rolled in JS + forced encounter relations for all campaigns (Fork 3 -> Option A; Re-review Forks 3 & 3B -> Option A):**
   - Each campaign stores an editable `EncounterConfig` (`species`, `genders`, `ageBrackets`, `stances`/attitudes, `forcedRelation`, `groupSizeMin`/`groupSizeMax`, `regionNotes`). Weights can reflect the world premise and player character (e.g., `female: 90, male: 10`, attitude biased positive or negative toward a male player).
   - Automatic `1/odds` rolls on `normal` solo turns set `plausibilityRequired: true` (matching `ensemble`), so the Director may decline an absurd interruption; the forced **Encounter** button (`mode: 'encounter'`) sets `plausibilityRequired: false`; explicit player prompts always override rolled specs unconditionally.
   - Optional `forcedRelation` text (with quick presets like `"Hostile"`, `"Friendly"`, `"Friendly + attracted to the player"`, `"Wary / guarded"`) applies to **both `ensemble` and `solo` campaigns**: when non-empty, both `rollEncounter` and `rollSoloEncounter` emit that exact stance, and Director/Narrator treat it as the default starting attitude for all newly arriving encounter NPCs/walk-ons unless the player overrides it.
4. **Per-campaign Glossary with `Always include` vs `On mention` (Fork 4 -> Option A):** Structured glossary entries (`term`, `aliases`, `definition`, `alwaysActive`) managed directly in the Inspector and seeded optionally by the wizard. Both Director and Narrator receive full definitions of `Always include` entries and matched `On mention` entries; Director also receives a compact index of remaining `On mention` term names so it can draw from them, and any term the Director invokes automatically has its full definition injected into the Narrator's prompt.
5. **Cross-scene Narrator history (`maxTurns: 100`), strict `solo` boundaries, and `@-lines` compatibility (Fork 5 -> Option A; Re-review Forks 2, 4, 5 -> Option A):**
   - In `solo` campaigns, Narrator receives a rolling cross-scene history window up to `100` turns (with scene headers, newest-first under `RequestBudget`). Neither `Scribe` (including scene-change auto-runs) nor `Pedant` nor `CharacterBrain` runs on `solo` turns.
   - `ensemble` Inspector keeps the `Brain` tab (`Scene`, `Cast`, `Glossary`, `Memory`, `Findings`, `Brain`, `Settings`). `solo` Inspector shows `Scene`, `Encounters`, `Glossary`, `Cast`, `Settings` (omitting `Memory`, `Findings`, `Brain`, top-bar findings/brain indicators, `Active Walk-Ons`, `Cast Presence`, and `Scribe interval` in `CampaignModal`), and `Router` rejects `memory/*`, `findings/*`, and `brain/*` requests on `solo` campaigns with `400`.
   - Solo Director and Narrator treat player-written NPC/walk-on lines in `<this_turn>` (matching `@-lines`) as established canon and continue forward from them; Narrator uses one strict player-agency rule (no softer "major decisions" loophole).
6. **Playable Solo first, then Generators & TSB-style Campaign Builder wizard (Fork 6 -> Option A + Fork 7; Re-review Forks 1 & 6 -> Option A):**
   - Ship playable Solo CRUD HTTP and Inspector/Modal/ChatView UI first (Tasks 4-6), followed by the stateless generator service + in-play Inspector generators (Task 7), then the 5-step `CampaignBuilderModal` overlay (Task 8).
   - Generators reuse the `director` model slot (with an optional per-run override picker; no new mandatory slot in Settings).
   - Step 5 (**Opening Scene**) supports **3 modes** — **Automatic** (AI generates from Steps 1-4), **Player written** (multi-turn list of `Narrator`/`Player` opening turns, `seq: 1..N`, with server-parsed `@:`/`@Name:` beats, zero LLM call), and **Player written with AI help** (iterative prompt/suggestion until accepted) — plus optional `openingEncounterNpcs` on `solo` locked from Turn #1 and created atomically in `createCampaignFromWizard`.

## Goals, non-goals, anti-goals

### Goals
- Existing `ensemble` campaigns keep identical turn execution, Scribe, Pedant, CharacterBrain, and UI behavior (plus optional Glossary support in Director and Narrator).
- A `solo` campaign works end-to-end with 1 player character (or 0 characters if not yet created), 0 non-player cast, and only `director` + `composer` models configured (never crashing with zero boxes even on Director format misses).
- Every active `encounter_npc` retains immutable `species`, `gender`, `age`, and `appearance` across turns; new `<npc_add>` tags never collide with or silently resurrect departed NPCs; and turn rollback (Regenerate / Delete last turn pair) restores exact pre-turn `encounter_npcs` rows and IDs.
- JS dice rolling enforces configured demographic and attitude weights accurately; player-authored encounter details and directions override rolls and defaults unconditionally.
- Glossary definitions are enforced as canon in both Director and Narrator within `RequestBudget`, and Director can discover and draw from `On mention` terms.
- The Campaign Builder wizard lets the operator go from a short plot seed to a ready-to-play `solo` or `ensemble` campaign in one guided flow without imports.

### Non-goals
- Additional campaign types beyond `ensemble` and `solo` in this milestone (the type profile architecture is built now; `one_scene`, `survival`, `horde` come later).
- Promoting an `encounter_npc` into a full `CharacterBrain` cast row (cleanly enabled by the schema, deferred).
- Passing `<glossary>` into `CharacterBrain` in `ensemble` campaigns (Director and Narrator only in this milestone).
- Running `CharacterBrain`, `<thoughts>`, brain rounds, Scribe memory extraction, or Pedant on `solo` turns.
- Inventory/HP/stats/combat-math RPG mechanics (future layer on top of this foundation).
- Zeta plot-chat file import (remains Major Task #3).
- Dedicated `generator` settings slot or image generation.

### Anti-goals (a build that does these fails even if tests pass)
- A `solo` turn failing with `Turn produced zero non-empty boxes.` when `Director` misses tags or omits `<narrator>`.
- A Director `<npc_add>` or `<npc_update>` silently changing an existing `encounter_npc`'s locked `species`, `gender`, `age`, or `appearance`, or colliding with a departed handle to resurrect an unrelated NPC.
- A `solo` turn invoking `ScribeService.updateMemory()`, `PedantService.checkTurn()`, or `CharacterBrain.reply()`.
- A `solo` turn refusing to run because `main`, `recurring`, or `scribe` model slots are blank or unserved.
- `Director` or `Narrator` ignoring `RequestBudget` when injecting Glossary entries or `<active_encounters>`, or starving `<history>` via unbounded glossary text.
- Regenerating or deleting the last turn leaving orphaned or mutated `encounter_npcs` from the discarded turn, or `regenerateLastTurn` feeding post-turn `encounter_npcs` into the regenerated Director call.
- Rendering broken Regenerate/Delete buttons on an opening assistant Turn #1 with no preceding user turn.

## Words

- **Campaign type (`CampaignType`):** Enum on `campaigns.campaign_type`. Initial values: `ensemble`, `solo`.
- **Type profile (`CampaignTypeProfile`):** Frozen config object per `CampaignType` defining pipeline flags, required model slots, and Director/Narrator prompt sections.
- **Encounter config (`EncounterConfig`):** Campaign's weighted demographic and attitude table (`species`, `genders`, `ageBrackets`, `stances`, `forcedRelation`, `groupSizeMin`, `groupSizeMax`, `regionNotes`).
- **Encounter roll slot:** One deterministic JS-rolled NPC spec (`{ index, species, gender, ageBracket }`) produced by `EncounterRoller.rollSoloEncounter`.
- **Encounter NPC (`encounter_npc`):** Lightweight NPC tracked in `encounter_npcs` for Narrator-voiced play. Has immutable fixed traits (`species`, `gender`, `age`, `appearance`), identity (`handle`, `name`), and mutable state (`role`, `demeanor`, `status`, `active`).
- **Glossary entry (`glossary_entry`):** Canonical world rule or term mapping (`term`, `aliases`, `definition`, `alwaysActive`, `position`).
- **Wizard draft:** Client-side in-progress state across the 5 Campaign Builder steps, persisted in `localStorage` (guarded when unavailable) until created or discarded.

---

## Part 1 — Schema & Data Model (`SchemaUpgrades` v2)

Upgrade `SchemaUpgrades.Latest` from `1` to `2` in [SchemaUpgrades.mjs](file:///var/www/demo_stuff/universe/worlds/src/store/SchemaUpgrades.mjs) and add matching DDL to [schema.sql](file:///var/www/demo_stuff/universe/worlds/src/store/schema.sql).

### 1.1 Columns added to `campaigns`
- `campaign_type TEXT NOT NULL DEFAULT 'ensemble' CHECK (campaign_type IN ('ensemble', 'solo'))`
- `encounter_config_json TEXT NOT NULL DEFAULT '{}'`

Upgrade step 2 uses `SchemaUpgrades.hasColumn` guards before `ALTER TABLE`. Existing campaigns migrate automatically to `campaign_type = 'ensemble'` and `encounter_config_json = '{}'`.

### 1.2 Column added to `turns`
- `encounter_npcs_before_json TEXT`

Stores a JSON array of full mapped `encounter_npc` row objects (`id`, `handle`, `name`, `species`, `gender`, `age`, `appearance`, `role`, `demeanor`, `status`, `active`, `introducedScene`, `introducedTurnSeq`, `leftTurnSeq`, `createdAt`, `updatedAt`) immediately before a user turn executes. Populated for `solo` user turns; `null` for `ensemble` and legacy turns.

### 1.3 New table `glossary_entries`
```sql
CREATE TABLE IF NOT EXISTS glossary_entries (
  id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  term TEXT NOT NULL CHECK (length(trim(term)) > 0),
  aliases_json TEXT NOT NULL DEFAULT '[]',
  definition TEXT NOT NULL CHECK (length(trim(definition)) > 0),
  always_active INTEGER NOT NULL DEFAULT 0 CHECK (always_active IN (0, 1)),
  position INTEGER NOT NULL CHECK (position >= 1),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_glossary_campaign_pos
  ON glossary_entries (campaign_id, always_active DESC, position ASC, id ASC);
```

Validation rules (enforced in `SqliteStore` and `Router`):
- `term`: required trimmed string, `1..120` chars, no `<`, `>`, or control characters (`\p{Cc}`), unique case-insensitively per campaign.
- `aliases`: array of `0..20` strings, each `1..120` chars after trim, no `<`, `>`, or control characters, deduplicated case-insensitively (omitting entries equal to `term`).
- `definition`: required trimmed string, `1..1000` chars, no `<`, `>`, or control characters (newlines collapsed to spaces or preserved cleanly without raw tags).
- Cursor pagination over `(always_active DESC, position ASC, id ASC)` encodes `{ alwaysActive, position, id }`.

### 1.4 New table `encounter_npcs`
```sql
CREATE TABLE IF NOT EXISTS encounter_npcs (
  id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  handle TEXT NOT NULL CHECK (length(trim(handle)) > 0),
  name TEXT NOT NULL DEFAULT '',
  species TEXT NOT NULL DEFAULT '',
  gender TEXT NOT NULL DEFAULT '',
  age TEXT NOT NULL DEFAULT '',
  appearance TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT '',
  demeanor TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  introduced_scene INTEGER NOT NULL DEFAULT 1 CHECK (introduced_scene >= 1),
  introduced_turn_seq INTEGER NOT NULL DEFAULT 0 CHECK (introduced_turn_seq >= 0),
  left_turn_seq INTEGER CHECK (left_turn_seq IS NULL OR left_turn_seq >= 0),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (campaign_id, handle)
);

CREATE INDEX IF NOT EXISTS idx_encounter_npcs_campaign_active
  ON encounter_npcs (campaign_id, active DESC, introduced_turn_seq ASC, id ASC);
```

### 1.5 `spend_log` compatibility
Wizard and in-play generator calls log spend under `SpendStage.Director` (no schema change to `spend_log.stage`). Pre-creation wizard calls pass `campaignId: null` (already nullable in `spend_log`).

### 1.6 New enums, value objects & store operations
- `src/store/enums/CampaignType.mjs`: frozen enum `{ Ensemble: 'ensemble', Solo: 'solo', AllValues, label(value) }`.
- `src/store/EncounterConfig.mjs`: immutable value object / normalizer for `encounter_config_json` with validation and serialization.
- `SqliteStore`:
  - `createCampaign`: accepts `campaignType` (default `'ensemble'`) and `encounterConfig` (default `{}`); defaults `scribeInterval` to `0` when `campaignType === 'solo'` and `scribeInterval` is omitted.
  - `updateCampaign`: accepts `encounterConfig`; rejects any `campaignType` key with `RangeError`.
  - `createCharacter`: if `campaign.campaignType === 'solo'` and `isPlayer === true` and `sceneState.presentIds.length === 0`, adds the new player character ID to `sceneState.presentIds`. Same when `updateCampaign` sets `playerCharacterId` on a `solo` campaign with empty `presentIds`.
  - `commitTurnPair`: accepts optional `encounterNpcsBefore` (saved to `turns.encounter_npcs_before_json` on the user turn) and optional `nextEncounterNpcs` (when non-null, replaces campaign's `encounter_npcs` rows inside the transaction).
  - `commitAssistantTurn`: accepts optional `nextEncounterNpcs` (when non-null, replaces campaign's `encounter_npcs` rows inside the transaction).
  - `deleteLastAssistantTurn` and `deleteLastTurnPair`: if `userTurn.encounterNpcsBefore !== null`, replaces campaign's `encounter_npcs` rows with that exact snapshot (preserving `id`, `createdAt`, `updatedAt`) inside the transaction and returns `restoredEncounterNpcs` alongside `restoredSceneState`. When `null`, leaves `encounter_npcs` untouched.
  - CRUD + cursor-paginated lists for `glossary_entries` and `encounter_npcs`, plus `listAllGlossaryEntries(campaignId)` and `listAllEncounterNpcs(campaignId)` for engine use.
  - `createCampaignFromWizard(...)`: atomic transaction (Part 6.2).
  - Every mutation bumps `sync_meta.local_change_seq` so R2 sync stays consistent.

---

## Part 2 — Campaign Type Profiles & Turn Pipeline

### 2.1 `CampaignTypeProfile` (`src/engine/CampaignTypeProfile.mjs`)
Maps each `CampaignType` to a frozen profile:

| Flag / Setting | `ensemble` | `solo` |
|---|---|---|
| `alwaysRunNarrator` | `false` | `true` |
| `usesCharacterBrains` | `true` | `false` |
| `runsScribe` | `true` | `false` |
| `runsPedant` | `true` | `false` |
| `crossSceneNarratorHistory` | `false` | `true` |
| `usesEncounterNpcs` | `false` | `true` |
| `enforcePlayerCompliance` | `false` | `true` |
| `requiredModelSlots` | `['director', 'composer', 'main', 'recurring', 'scribe']` | `['director', 'composer']` |

Future campaign types (`one_scene`, `survival`, `horde`) add a new `CampaignType` value and a profile entry supplying their own Director/Narrator prompt additions and pipeline flags without altering core engine control flow.

### 2.2 `ModelAvailabilityService` scoping
- Only turn execution routes (`POST /api/campaigns/:id/turns` and `POST /api/campaigns/:id/turns/regenerate`) scope `blockingMessage` by `slots: CampaignTypeProfile.for(campaign.campaignType).requiredModelSlots` and `includeOverrides: profile.usesCharacterBrains`.
- `memory/update`, `memory/tell`, and `memory/muse` continue requiring `['scribe']`.
- Add `ModelAvailabilityService.checkResolvedModel(modelId, { isOverride, signal })` for generator routes:
  - If `modelId` is blank -> caller returns `400` (`Director model is not configured.`).
  - If `isOverride` and `!ModelCatalog.isValidModelId(modelId)` -> caller returns `400`.
  - If cached status is `ModelAvailability.Unserved` -> caller returns `409` naming the model.
  - If `isOverride` and status is not yet `Served`/`Unserved`, run `modelCatalog.checkModel(modelId, { signal })`; refuse with `409` if `Unserved`, allow if `Served` or `Unchecked`.

### 2.3 Solo turn execution in `TurnEngine`
When `profile.usesEncounterNpcs` (`campaign.campaignType === CampaignType.Solo`):
1. **Pre-turn `encounter_npcs` snapshot:**
   - On `runTurn`: load `preEncounterNpcs = this.#store.listAllEncounterNpcs(campaignId)`.
   - On `regenerateLastTurn`: use `preEncounterNpcs = userTurn.encounterNpcsBefore ?? []` (parallel to `preState = userTurn.sceneStateBefore`), NEVER loading post-turn rows from SQLite!
2. **Encounter roll:** Call `EncounterRoller.rollSoloEncounter({ mode: effectiveMode, sceneType: preState.sceneType, publicOdds: campaign.encounterPublicOdds, privateOdds: campaign.encounterPrivateOdds, encounterConfig: campaign.encounterConfig, random: this.#random })`.
3. **Solo Director call (`Director.planTurn`):**
   - Uses solo Director system prompt (Part 2.4).
   - Mandatory fixed sections: system prompt, `CAMPAIGN PREMISE`, `STYLE NOTES`, `PLAYER CHARACTER` (omitted cleanly if `playerChar === null`), `CURRENT SCENE STATE`, `ENCOUNTER CONFIG`, `ENCOUNTER ROLL`, `CURRENT TURN INPUT`.
   - Variable budgeted sections packed in strict priority order inside `Director.planTurn` after verifying mandatory tokens fit `directorBudget.limitTokens`:
     1. `<active_encounters>` (active rows of `preEncounterNpcs`, newest-introduced first if trimming is ever needed, wrapped in tags, checked via `budget.fits`).
     2. `<glossary>` (`GlossaryMatcher.selectForDirector`, capped at `Math.floor(remainingBudget * 0.3)` when `limitTokens !== null`, haystack built from `directorUserText`, `directorNarrationText`, `normalizedOocNudge`, `preState.location`, `priorTurns.at(-1)?.directorPlan?.situation ?? ''`, active `preEncounterNpcs`, and last 4 turns of `priorTurns`).
     3. `RECENT TURNS` (`HistoryWindow.build`, up to 8 turns, receiving `usedTokens` after steps 1–2).
   - Recognised tags in `solo` mode: `scene`, `situation`, `input`, `encounter`, `pacing`, `narrator`, `style`, `npc_add`, `npc_update`, `npc_leave`, `npc_stay`, `npc_return`. (`<walkons>`, `<present>`, `<remote>`, `<offscreen>`, `<direction>` are omitted from solo prompt and ignored.)
   - **Zero-box & player-presence guarantee:**
     - `responders` is always `[]`.
     - `shouldRunNarrator` is always `true`.
     - If `directorMissed` is true, `nextState` keeps `preState`, ensures `playerChar.id` is in `presentIds` if `playerChar !== null`, keeps `preEncounterNpcs` unchanged, and Narrator runs with `DefaultSceneDirection` (or `encounterBrief` if `effectiveMode === TurnMode.Encounter`).
4. **Apply Encounter NPC deltas (in memory):**
   - Compute `targetTurnSeq = existingUserTurn !== null ? existingUserTurn.seq + 1 : (priorTurns.at(-1)?.seq ?? 0) + 2`.
   - Call `EncounterNpcRoster.applyPlan({ preNpcs: preEncounterNpcs, plan, sceneNumber: nextState.sceneNumber, turnSeq: targetTurnSeq })` (Part 4) to produce `nextEncounterNpcs` and a summary of `arrivedNpcs` / `leftNpcs` for Narrator direction.
5. **Solo Narrator call (`Narrator.narrate`):**
   - Mandatory fixed sections: solo GM system prompt, `<campaign>` (`premise` + `styleNotes`), `<player>` (player character summary if `playerChar !== null`), `<scene_state>` (`Location`, `Time: Day {day}, {timeLabel}`, `{sceneType}`, `Situation: {plan.situation}`), `<this_turn>`, `<style>`, and `<direction>` (including encounter brief, arriving/leaving NPC notes, forced relation when active, and OOC nudge).
   - Variable budgeted sections packed in strict priority order inside `#assembleSoloNarratorContext` after verifying mandatory tokens fit `narratorBudget.limitTokens`:
     1. `<active_encounters>` (active rows of `nextEncounterNpcs` with `[LOCKED]` traits, newest-first if trimming needed, checked via `budget.fits`).
     2. `<glossary>` (`GlossaryMatcher.selectForNarrator`, capped at `Math.floor(remainingBudget * 0.3)` when `limitTokens !== null`, haystack built from `directorUserText`, `directorNarrationText`, `normalizedOocNudge`, last 2 turns of `priorTurns` across scenes, `nextState.location`, `plan.situation`, active `nextEncounterNpcs`, `plan.narratorDirective`, and `plan.encounterBrief`).
     3. `<history>` (`HistoryWindow.build` over all `priorTurns` with `maxTurns: 100` and `includeSceneHeaders: true`).
   - Streams `<narration>...</narration>` via `ReplyStreamSplitter` unchanged.
6. **Commit transaction & SSE events:**
   - Commits `userTurn` (with `encounterNpcsBefore: preEncounterNpcs` on `runTurn`), `assistantTurn`, `nextSceneState`, and `nextEncounterNpcs` atomically in SQLite.
   - Emits `encounterNpcs: nextEncounterNpcs` on the SSE `committed` event and `Router`'s `done` event so the Inspector **Encounters** tab updates immediately.
7. **Post-commit:** Skips Pedant (`profile.runsPedant === false`), skips Scribe (`profile.runsScribe === false`), and never invokes `CharacterBrain`.

### 2.4 Solo Director & Solo Narrator Prompt Rules

**Solo Director rules:**
- **Complete compliance:** The player's stated actions, player-introduced characters/groups, player narration, and OOC nudge are absolute canon. Never refuse, soften, or reject a player-prompted encounter or direction on plausibility grounds.
- **Player-written NPC/walk-on lines:** Any non-player character or walk-on line in the current turn input (e.g., from `@Name:` beats) is established canon already spoken or performed — never undo or contradict it; direct the scene forward from it.
- **Encounter rolling & demographics:**
  - If the player explicitly describes approaching/present people (e.g., `"I see two orcs, one female elf, and one male elf"`), emit `<npc_add>` tags matching the player's exact count, species, gender, age, and appearance; use `ENCOUNTER CONFIG` only for unspecified traits.
  - Otherwise, if `encounterRoll.triggered` is true: when `encounterRoll.plausibilityRequired` is true (`mode: 'normal'`), accept (`<encounter accepted="yes">`) only if an encounter is plausible in the current scene, otherwise decline (`<encounter accepted="no"></encounter>`); when `encounterRoll.plausibilityRequired` is false (`mode: 'encounter'`), accept unconditionally. When accepting, emit one `<npc_add>` per rolled slot matching the exact rolled `species`, `gender`, `ageBracket`, and group `stance`.
  - If neither applies, do not invent unprompted NPCs.
- **Forced encounter disposition (all campaigns — `solo` and `ensemble`):** When `encounterConfig.forcedRelation` is non-empty, both `solo` and `ensemble` Directors receive a mandatory rule that every newly introduced encounter NPC or walk-on starts with that disposition toward the player unless the player explicitly specifies another attitude.
- **Trait immutability:** For any existing active handle in `<active_encounters>`, never alter `species`, `gender`, `age`, or `appearance`. Use `<npc_update>` for demeanor/status changes, `<npc_leave>` when they depart, `<npc_stay>` on `<scene changed="yes">` if they travel with the player, and `<npc_return handle="..."/>` only to bring back a listed departed NPC. Avoid double quotes inside tag attributes; place appearance prose in the `<npc_add>` tag body.
- **Glossary:** Treat every definition in `<glossary>` as binding world canon. You may also draw from any term in `AVAILABLE GLOSSARY TERMS`; mentioning it in `<narrator>`, `<situation>`, or `<encounter>` loads its full canon for the Narrator.
- **Output:** Always emit `<pacing>narrator_only</pacing>` and a concrete `<narrator>` directive. Never emit `<direction>` or `<walkons>`.

**Solo Narrator (GM) rules:**
- **Role:** You are the Narrator and Game Master for a solo RPG campaign. Write the complete turn response: environment, world consequences, sensory grounding, and all actions and dialogue for every active encounter NPC.
- **Complete compliance:** Follow the player's actions, narration, and OOC direction faithfully without contradicting or railroading away from what the player established.
- **Player-written NPC/walk-on lines:** Treat any non-player character or walk-on line in `<this_turn>` as already spoken/performed canon; never undo, contradict, or repeat it verbatim — react and continue the scene forward from it (that NPC may act or speak again if the scene calls for it).
- **Locked NPC consistency:** Every NPC in `<active_encounters>` has locked `species`, `gender`, `age`, and `appearance`. Never alter or contradict these traits. Give each active NPC distinct voice and physical continuity across turns.
- **Forced encounter disposition (all campaigns — `solo` and `ensemble`):** When `encounterConfig.forcedRelation` is non-empty, both `solo` and `ensemble` Narrators receive the active disposition rule so newly introduced encounter NPCs/walk-ons reflect that starting attitude unless the player overrides it.
- **Player agency (single strict rule):** Never write the player's speech, actions, choices, or thoughts. Only restate what the player wrote for them this turn.
- **Glossary:** Treat every entry in `<glossary>` as binding world canon.
- **Output shape:** `<narration>...</narration>` (unchanged).

### 2.5 Cross-Scene `HistoryWindow` (`src/engine/HistoryWindow.mjs`)
Add optional `includeSceneHeaders = false` to `HistoryWindow.build`:
- When `characterId === null`, preserve `sceneNumber` and `sceneStateAfter` on each candidate turn.
- Helper formats a scene header line when `sceneNumber` changes:
  - `[Scene #{sceneNumber}: {location} | Day {day}, {timeLabel}]` (omitting blank `location`/`timeLabel` parts; falling back to `[Scene #{sceneNumber}]` if `sceneStateAfter` is null).
- Inside the newest-first selection loop, build the candidate rendered string *including* deduplicated scene headers for the currently selected slice before testing `budget.fits(usedTokens, candidateRendered)` so headers are always accurately budgeted.

---

## Part 3 — Weighted Encounter Config & Deterministic Dice Roller

### 3.1 `EncounterConfig` shape (`src/store/EncounterConfig.mjs`)
```json
{
  "species": [
    { "label": "Elf", "weight": 70 },
    { "label": "Human", "weight": 25 },
    { "label": "Goblin", "weight": 5 }
  ],
  "genders": [
    { "label": "Female", "weight": 90 },
    { "label": "Male", "weight": 10 }
  ],
  "ageBrackets": [
    { "label": "Young adult", "weight": 45 },
    { "label": "Adult", "weight": 40 },
    { "label": "Elder", "weight": 15 }
  ],
  "stances": [
    { "label": "friendly", "weight": 60 },
    { "label": "chatter", "weight": 30 },
    { "label": "enemy", "weight": 10 }
  ],
  "forcedRelation": "",
  "groupSizeMin": 1,
  "groupSizeMax": 3,
  "regionNotes": "After the war, men are rare and warmly welcomed by most townsfolk."
}
```
Validation rules:
- Each weight list has `0..30` entries; each entry has a non-empty `label` (trimmed, `1..80` chars, no `<`, `>`, or control chars) and positive integer `weight` (`1..10000`). Duplicate case-insensitive labels are rejected on save.
- `forcedRelation` optional string (`<= 200` chars after trim, no `<`, `>`, or control chars; default `''`). Applies to **all** campaigns (`ensemble` and `solo`). UI offers quick presets (`Hostile`, `Friendly`, `Friendly + attracted to the player`, `Wary / guarded`) plus free-text input.
- `groupSizeMin` integer `1..12`; `groupSizeMax` integer `groupSizeMin..12`.
- `regionNotes` string (`<= 1000` chars, no `<`, `>`, or control chars).
- Empty config (`{}`) normalizes to empty arrays (`species: []`, `genders: []`, `ageBrackets: []`, `stances: []`), `forcedRelation: ''`, `groupSizeMin: 1`, `groupSizeMax: 3`, `regionNotes: ''`.

### 3.2 `EncounterRoller` (`src/engine/EncounterRoller.mjs`)
- **`rollEncounter` (`ensemble`):** Accepts optional `encounterConfig` (default empty). When `forcedRelation` is non-empty, returns `stance: forcedRelation` instead of rolling `enemy`/`friendly`/`chatter`. All other `ensemble` trigger, targetKind, and `plausibilityRequired: mode === TurnMode.Normal` behavior is unchanged.
- **`rollSoloEncounter` (`solo`):**
  - Inputs: `{ mode, sceneType, publicOdds, privateOdds, encounterConfig, random = Math.random }`.
  - Trigger check:
    - `mode === 'narrator'` -> `{ triggered: false, forced: false, plausibilityRequired: false, targetKind: null, stance: null, slots: [] }`.
    - `mode === 'normal'` -> uses `sceneType === 'private' ? privateOdds : publicOdds`; `odds === 0` disables; hits when `rollUnit(random) < 1 / odds`.
    - `mode === 'encounter'` -> always `triggered: true, forced: true`.
  - When triggered:
    - `count = groupSizeMin + Math.floor(rollUnit(random) * (groupSizeMax - groupSizeMin + 1))`.
    - `stance`: if `encounterConfig.forcedRelation` is non-empty, use `encounterConfig.forcedRelation`; else pick via weighted draw from `encounterConfig.stances` (falling back to equal-weight `['enemy', 'friendly', 'chatter']` when empty).
    - For each `index` from `1` to `count`, independently draw `species`, `gender`, and `ageBracket` from the respective weighted lists (`null` if list is empty -> Director picks from premise).
    - Returns frozen `{ triggered: true, forced: mode === 'encounter', plausibilityRequired: mode === TurnMode.Normal, targetKind: 'stranger', stance, slots: Object.freeze([...]) }`.
- `Director.mjs` encounter acceptance check uses `encounterRoll.plausibilityRequired` on both `ensemble` and `solo`: when `triggered && !plausibilityRequired`, `encounterAccepted` is always `true`; when `triggered && plausibilityRequired`, Director may accept or decline based on scene plausibility.

---

## Part 4 — Locked Encounter NPC Roster (`EncounterNpcRoster`)

Module: `src/engine/EncounterNpcRoster.mjs`.

### 4.1 Handle normalization & collision-free disambiguation
- Normalize handles to lowercase ASCII slug (`[a-z0-9-]+`, max 48 chars). If empty after normalization (e.g. non-ASCII), fall back to `npc`.
- `disambiguateHandle(baseHandle, takenHandles)`: if `baseHandle` is not in `takenHandles`, return `baseHandle`; otherwise append `-2`, `-3`, ... (respecting 48-char limit) until unique.

### 4.2 Trait-locking & update rules (`EncounterNpcRoster.applyPlan`)
Given `preNpcs` (all campaign `encounter_npcs`, both active and left), `plan`, `sceneNumber`, `turnSeq`:
1. **Scene transition (`plan.sceneChanged === true`):**
   - Collect handles named in `<npc_stay handle="..."/>`.
   - Every previously `active = true` NPC whose handle is NOT in `stayHandles` becomes `active = false`, `leftTurnSeq = turnSeq`.
2. **`<npc_return handle="..."/>`:**
   - Finds matching `active = false` NPC by normalized handle. Reactivates it (`active = true`, `leftTurnSeq = null`) with all fixed traits untouched, optionally updating non-empty mutable `role`/`demeanor`/`status`.
3. **`<npc_add handle="..." name="..." species="..." gender="..." age="..." role="..." demeanor="...">appearance</npc_add>`:**
   - Check `activeByHandle` first: if the handle matches an **already active** NPC from `preNpcs` (not newly added on this same turn), treat as an idempotent re-mention: **never overwrite** `species`, `gender`, `age`, or `appearance`; update only non-empty `role`/`demeanor`/`status` and fill `name` if empty.
   - Otherwise, if the handle collides with a **departed** (`active = false`) NPC or with another `<npc_add>` already emitted in the **same turn**, call `disambiguateHandle(baseHandle, allExistingHandles)` so the new NPC gets a unique fresh handle and never silently resurrects an unrelated departed NPC!
   - Create new active row with `id: randomUUID()`, locked `species`, `gender`, `age`, `appearance`, `introducedScene: sceneNumber`, `introducedTurnSeq: turnSeq`, `leftTurnSeq: null`.
4. **`<npc_update handle="..." name="..." role="..." demeanor="..." status="..."/>`:**
   - Matches **only `active = true`** NPCs (by normalized handle, or unique active case-insensitive `name` fallback).
   - Updates only non-empty mutable fields (`role`, `demeanor`, `status`) and fills `name` only if currently empty. Strictly ignores any `species`, `gender`, `age`, or `appearance` attributes.
5. **`<npc_leave handle="..."/>`:**
   - Matches `active = true` NPC by normalized handle (or unique active name fallback) and sets `active = false`, `leftTurnSeq = turnSeq`.

### 4.3 Prompt formatting
Rendered inside `<active_encounters>` for both solo Director and solo Narrator:
```text
<active_encounters>
- [handle: orc-1] Grok | LOCKED: Orc, Male, Mid-30s | Appearance: Tall, scarred jaw, iron shoulder plate | Role: Mercenary | Demeanor: Hostile | Status: Blocking the bridge
- [handle: elf-1] (unnamed) | LOCKED: Elf, Female, Early 20s | Appearance: Silver braid, green cloak, yew bow | Role: Scout | Demeanor: Watchful | Status: Perched on the stone wall
</active_encounters>
```
Solo Director also receives a compact one-line `<departed_encounters>` handle/name index (up to 20 most recent departed NPCs, budgeted after `<active_encounters>`) so it knows which handles exist if the player explicitly brings a past NPC back via `<npc_return>`.

### 4.4 Operator edits & turn rollback
- Manual `POST /api/campaigns/:id/encounter-npcs`: requires at least one of `name`, `species`, or `appearance` to be non-empty; omitted fields default to `''`; sets `introducedScene = campaign.sceneState.sceneNumber` and `introducedTurnSeq = MAX(turns.seq) || 0`.
- Operator `PATCH /api/campaigns/:id/encounter-npcs/:npcId`: allows editing any field (including fixed traits if the operator wants to override them) or toggling `active`.
- All `POST/PATCH/DELETE /api/campaigns/:id/encounter-npcs` routes enforce `#requireIdleCampaign(campaignId)` to prevent races with in-flight turns.
- On `regenerateLastTurn` or `deleteLastTurnPair`, `SqliteStore` restores `userTurn.encounterNpcsBefore` (when non-null) atomically.

---

## Part 5 — Glossary Matching & Prompt Injection (`GlossaryMatcher`)

Module: `src/engine/GlossaryMatcher.mjs`.

### 5.1 Tokenization & matching
- Dedicated deterministic tokenizer: `text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(/\s+/)` (preserves leading `"the"` and suffixes so `"The Watcher"` requires the phrase `"the watcher"` rather than matching bare `"watcher"`, while ignoring punctuation and casing).
- An `On mention` entry matches when its `term` or any alias appears as a contiguous token subsequence in `haystackText`.

### 5.2 Budgeted rendering
- Wrapper tags `<glossary>\n...\n</glossary>` are always included in every `budget.fits(usedTokens, wrappedBlock)` check.
- When `budget.limitTokens !== null`, glossary budget is capped at `Math.floor(Math.max(0, budget.limitTokens - usedTokens) * 0.3)` so `<glossary>` never starves `<history>`.
- **For Director (`GlossaryMatcher.selectForDirector`):**
  1. All `alwaysActive` entries in `position` order: `- {term}{aliasesSuffix}: {definition}`.
  2. All matched `on_mention` entries in `position` order.
  3. Compact single-line index of remaining unmatched `on_mention` term names: `Available glossary terms (mention in your plan to load full canon for the Narrator): Term A, Term B, ...` (trimmed term-by-term if near budget cap).
- **For Narrator (`GlossaryMatcher.selectForNarrator`):**
  1. All `alwaysActive` entries in `position` order.
  2. All matched `on_mention` entries in `position` order (haystack includes Director's `narratorDirective`, `encounterBrief`, and `situation` so any term Director drew from arrives with its full definition).
- Applied to **both** `solo` and `ensemble` campaigns in Director and Narrator when the campaign has glossary entries. (In `ensemble`, Narrator packs `<glossary>` right before `<story_state>` and `<history>`.)

---

## Part 6 — TSB-Style Campaign Builder Wizard & In-Play Generators

### 6.1 Backend service (`src/generator/CampaignGeneratorService.mjs`)
Uses `OpenRouterClient.complete()` with `stage: SpendStage.Director`, `model: modelOverride || settings.models.director`, and `maxTokens: settings.replyReserve`. Parses tagged XML output via `TagReader` and throws a clear error on empty/unparseable replies.

Service methods (all stateless—write nothing to SQLite):
1. `generateScenario({ campaignType, plotIdea, hooksCount, modelOverride, signal })` -> `{ title, premise, styleNotes, hooks }`
2. `generatePlayer({ scenario, nameHint, concept, modelOverride, signal })` -> `{ name, slug, aliases, card }` (normalized via `CharacterCard.fromObject`, `filedFactIds` omitted)
3. `generateCharacter({ scenario, player, existingCast, concept, tier, modelOverride, signal })` -> `{ name, slug, aliases, tier, card, lorebookEntries }` (with `lorebookEntries` normalized and deduplicated against `CardEntryRules`: `<`/`>` stripped, single-line `<= 500` chars, `about` iff `relationship`, single `status` and per-person `relationship`)
4. `regenerateCharacterField({ scenario, player, characterDraft, fieldName, guidance, modelOverride, signal })` -> `{ fieldName, value }` (supports all editable `CharacterCard` text fields plus `speechExample`)
5. `generateEncounterConfig({ scenario, player, cast, regionPrompt, currentConfig, modelOverride, signal })` -> normalized `EncounterConfig` (translating world demographics and player-relative attitudes into integer weights)
6. `generateGlossary({ scenario, player, cast, existingEntries, guidance, count, modelOverride, signal })` -> `Array<{ term, aliases, definition, alwaysActive }>` (validated against Part 1.3 rules, deduplicated against `existingEntries`)
7. `generateOpening({ scenario, player, cast, encounterConfig, glossary, scenePrompt, draftText, modelOverride, signal })` -> `{ location, day, timeLabel, sceneType, openingMessage, openingEncounterNpcs }` (for `solo`, parses optional `<npc_add>` tags into locked-trait `openingEncounterNpcs`; when `scenePrompt`/`draftText` are omitted, runs in **Automatic** mode; when provided, assists/revises the player's prompt or draft)
8. `generateEncounterNpcs({ campaign, encounterConfig, rolledSlots, customPrompt, activeNpcs, glossary, modelOverride, signal })` -> `Array<{ handle, name, species, gender, age, appearance, role, demeanor, status }>`

### 6.2 Atomic campaign creation (`POST /api/campaigns/from-wizard`)
Validates full payload upfront (including `Router.mjs` character rules: `name <= 60` chars, `"narrator"` reserved for name/slug, unique slugs across player + cast, valid `CharacterCard` with no `filedFactIds`, valid `CardEntryRules` on lorebook entries, valid `EncounterConfig`, valid `Glossary` entries, `openingEncounterNpcs` only on `solo`, and `openingMessage` mutually exclusive with `openingTurns`), then executes one SQLite transaction:
1. Creates campaign with `campaignType`, `title`, `premise`, `styleNotes`, `encounterConfig`, `encounterPublicOdds`, `encounterPrivateOdds`, `scribeInterval` (`0` default for `solo`, `settings.scribeInterval` default for `ensemble`), and opening `sceneState`.
2. Creates player character (if provided), sets `player_character_id`, and adds player ID to `sceneState.presentIds`.
3. Creates any accepted main cast characters (`0..N`), inserts their `card_entries` (author `operator`), and adds starting-present cast IDs to `sceneState.presentIds`.
4. Inserts all accepted `glossary_entries` in order.
5. For `solo` campaigns, inserts any accepted `openingEncounterNpcs` (`0..30`) as active `encounter_npcs` (`introducedScene = sceneState.sceneNumber`, `introducedTurnSeq = openingTurnsCount > 0 ? 1 : 0`) with normalized, disambiguated handles and locked traits, capturing `initialEncounterNpcs`.
6. Inserts opening turns (inside the transaction, after player/cast/opening NPC IDs and `sceneState.presentIds` exist):
   - If `openingTurns` (`1..50` items) is provided: each entry specifies `{ role: 'assistant' | 'user', text }`. `OpeningTurnParser.parse` runs inside `createCampaignFromWizard` against the newly created player, cast, `initialEncounterNpcs`, and `sceneState.presentIds`, parsing `@:` / `@Narrator:` / `@Name:` speaker lines (exact name > case-insensitive name > aliases > NPC handle, refusing ambiguous matches; unmatched names become walk-ons with `speakerType: 'character', characterId: null`; plain text before the first `@` marker defaults to `Narrator` on `assistant` turns or when no player exists, and `Player` on `user` turns with a player; `mode` is `TurnMode.Narrator` on `assistant` turns or all-narration turns, else `TurnMode.Normal`). Stored in sequence `seq = 1..N` with `sceneNumber = sceneState.sceneNumber`, `sceneStateBefore = sceneState`, `sceneStateAfter = sceneState`, `witnessIds = sceneState.presentIds`. On `solo`, `encounterNpcsBefore` is `initialEncounterNpcs` on every `user` turn (so deleting/regenerating a trailing pair restores `initialEncounterNpcs`) and `[]` on Turn #1 `assistant` turns with no preceding user turn.
   - Otherwise, if `openingMessage` is non-empty, inserts Turn #1 (`seq: 1`, `role: 'assistant'`, `mode: 'narrator'`, `sceneNumber: 1`, `sceneStateBefore: sceneState`, `sceneStateAfter: sceneState`, `encounterNpcsBefore: campaignType === 'solo' ? [] : null`, single Narrator beat with `witnessIds: sceneState.presentIds`).
7. For `ensemble` campaigns, syncs created characters into `scribe_books` (`syncCharacterSubject` + `fileCardAppearance`) just like `POST /api/campaigns/:id/characters`.
8. Bumps `sync_meta.local_change_seq` and returns `{ campaign, characters, glossaryCount, encounterNpcCount, openingTurnCount, hasOpeningTurn }`.

**Opening Turn #1 compatibility in `ChatView`:**
- `ChatView` renders **Regenerate** and **Delete** buttons on the latest assistant turn ONLY when it is the final visible turn (`latestAssistantTurn === visibleTurns.at(-1)`) AND an immediately preceding `user` turn exists. When Turn #1 is a standalone opening Narrator turn—or if a seeded multi-turn opening ends on a `user` turn—**Edit** is shown and **Regenerate** / **Delete** are hidden (eliminating 404 errors). When Mode 2 seeds a multi-turn opening ending in a `user` + `assistant` pair, Regenerate/Delete work normally on that pair.

### 6.3 UI: Campaign Builder Overlay (`public/components/CampaignBuilderModal.mjs`)
- Opened via **Builder** button next to **New** in the top bar (and linked from `CampaignModal`).
- **Layout:** Desktop (`>= 960px`) two-panel workspace + collapsible **Accepted Entries** summary; phone-first (`< 960px`) single-column stacked layout with collapsible summary `<details>` at top. No inline `style` attributes or raw colors.
- **Header:** Campaign Type selector, optional Model override picker (defaults to `Director slot`), Reset draft, Close.
- **Draft persistence:** Guarded `localStorage` (`typeof localStorage !== 'undefined'` + `try/catch`) under key `worlds_campaign_builder_draft_v1` with Resume / Start New prompt on reopen; cleared on successful creation.
- **5 Steps:**
  1. **Scenario:** Campaign Type (`Solo (Narrator-led)` / `Ensemble`), Plot idea, Story hooks count, **Generate** / **Regenerate** -> editable Title, Premise, Style notes, Hooks -> **Accept & Next**.
  2. **Player:** Optional Name + Concept -> **Generate** / **Regenerate** -> editable Name, Slug, Aliases, and real `CharacterCard` fields (`age`, `hair`, `eyes`, `height`, `body`, `face`, `features`, `personalitySummary`, `traits`, `scenario`, `characterNote`) -> **Accept & Next** (or **Skip**).
  3. **Main Cast:** For `ensemble`, generate/edit/add `0..N` cast members with full 23-field `CharacterCard`, per-field **Regenerate**, Speech Examples, and Lorebook entries. For `solo`, displays clear notice *"Solo campaigns are Narrator-led and do not run Character Brains—skip this step (default: 0 cast) or switch to Ensemble if you want a brain-driven cast"* with a prominent **Skip & Continue** action (still allowing optional cast if desired, with explicit note that non-player cast are inactive in Solo mode).
  4. **World & Encounters:** Weighted Encounter Config editor + `Forced encounter relation` field (with presets) + **Generate from Scenario** / **Regenerate**; Glossary entries list + **Generate Glossary** / **Add Entry** / per-entry **Regenerate** / **Remove** -> **Accept & Next**.
  5. **Opening Scene:** Editable Location, Day, Time label, Visibility (`public`/`private`), plus **3 Opening Modes**:
     - **Automatic:** Click **Generate Opening** / **Regenerate** to draft opening narration (and `openingEncounterNpcs` on `solo`) purely from Steps 1-4.
     - **Player written:** Multi-turn opening composer (**Add Narrator Turn** / **Add Player Turn**, reorder/remove, `@:` / `@Name:` speaker-line syntax hint) + manual `openingEncounterNpcs` editor on `solo` — zero LLM call.
     - **Player written with AI help:** Enter prompt/guidance or rough draft -> **Suggest / Revise with AI** calls `generateOpening` and populates editable opening turns + `openingEncounterNpcs` (on `solo`) for iteration until accepted.
     - Footer: **Cancel** (left) / **Create Campaign** (rightmost primary).

### 6.4 UI: Inspector Tabs & Controls
- **Inspector tabs by campaign type:**
  - `solo`: `Scene`, `Encounters`, `Glossary`, `Cast`, `Settings` (omits `Memory`, `Findings`, and `Brain` tabs; hides top-bar `findings-badge` and `brain` indicators; auto-switches to `Scene` if active tab was `memory`/`findings`/`brain`; hides `Active Walk-Ons` and `Cast Presence` on the `Scene` tab).
  - `ensemble`: `Scene`, `Cast`, `Glossary`, `Memory`, `Findings`, `Brain`, `Settings`.
- **Glossary tab (all campaigns):** Search box, paginated list (`25`/page, `Showing X of Y`), `Always` / `On mention` pill, Add / Edit / Delete (`ConfirmModal`), and **Generate Entries** inline panel (wired in Task 7).
- **Encounters tab (`solo` campaigns):**
  - **Demographics, Forced Relation & Odds:** Inline `Forced encounter relation` input with quick presets, `encounterPublicOdds` / `encounterPrivateOdds`, weighted table editor for `species`, `genders`, `ageBrackets`, `stances`, `groupSizeMin/Max`, `regionNotes` + **Derive from Region Prompt** generator (wired in Task 7) with editable preview -> Save / Cancel.
  - **Active Encounter NPCs:** Cards with locked traits badge (`Species | Gender | Age`), full locked `appearance`, mutable `role`/`demeanor`/`status`, inline Edit, **Mark Left**, Delete (`ConfirmModal`), Manual Add form, and **Roll & Generate NPC(s)** panel (wired in Task 7: optional custom prompt or pure weight roll -> editable preview -> Add to Scene).
  - **Past / Left NPCs:** Collapsible paginated list with **Re-enter Scene** button (preserves locked traits).
- **`CampaignModal`:**
  - On New Campaign: adds `Campaign type` (`Ensemble` / `Solo`); selecting `Solo` defaults `scribeInterval` to `0` and hides the `Scribe interval` field.
  - On Edit Campaign: `Campaign type` displays as a read-only badge and `Scribe interval` is hidden for `Solo`.
  - On **all** campaigns (create and edit): adds `Forced encounter relation` input with quick presets (`Hostile`, `Friendly`, `Friendly + attracted to the player`, `Wary / guarded`), saved into `encounterConfig.forcedRelation`.
- **Live updates:** `WorldsApp` updates Inspector's `encounterNpcs` on SSE `committed`/`done`, after `deleteLastTurnPair`, and on campaign switch.

---

## Part 7 — HTTP API Surface

All endpoints are loopback-only, CSRF-protected on mutations, and rate-limited. All `/api/generator/*` and `/api/campaigns/:id/generator/*` routes are classified under the `Llm` rate-limit bucket (`30/min`).

### Campaign & Wizard
- `POST /api/campaigns` — accepts optional `campaignType` (`'ensemble' | 'solo'`, default `'ensemble'`) and `encounterConfig` (including `forcedRelation`).
- `PATCH /api/campaigns/:id` — accepts optional `encounterConfig`; rejects any `campaignType` key with `400`.
- `POST /api/campaigns/from-wizard` — atomic creation of campaign + player + cast + glossary + optional `openingEncounterNpcs` (`solo`) + optional `openingMessage` or multi-turn `openingTurns` (with server-side `@:` / `@Name:` parsing).
- Solo/ensemble route guards: `memory/*`, `findings/*`, and `brain/*` routes under `/api/campaigns/:id/...` reject `solo` campaigns with `400` (`Not available for solo campaigns.`), and `encounter-npcs*` / `generator/encounter-npcs` routes reject `ensemble` campaigns with `400` (`Not available for ensemble campaigns.`).

### Glossary CRUD
- `GET /api/campaigns/:id/glossary?q=&limit=&after=` — paginated list (`{ items, total, nextCursor }`).
- `POST /api/campaigns/:id/glossary` — create entry (`{ term, aliases, definition, alwaysActive }`).
- `PATCH /api/campaigns/:id/glossary/:entryId` — update entry.
- `DELETE /api/campaigns/:id/glossary/:entryId` — delete entry.

### Encounter NPCs CRUD (mutations enforce `#requireIdleCampaign`)
- `GET /api/campaigns/:id/encounter-npcs?active=1|0&limit=&after=` — paginated list (`{ items, total, nextCursor }`).
- `POST /api/campaigns/:id/encounter-npcs` — manually add locked NPC (`{ handle?, name?, species?, gender?, age?, appearance?, role?, demeanor?, status? }`; requires at least one of `name`, `species`, or `appearance`).
- `PATCH /api/campaigns/:id/encounter-npcs/:npcId` — operator edit (may edit fixed or mutable fields, or toggle `active`).
- `DELETE /api/campaigns/:id/encounter-npcs/:npcId` — delete NPC.

### Generator Endpoints (stateless previews — write nothing to SQLite, `Llm` rate limit)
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

---

## Part 8 — Verification & Testing Strategy

All tests run against isolated in-memory or temporary SQLite databases and mock `OpenRouterClient` instances:
1. **Schema & Store (`tests/solo-store.test.mjs`):**
   - Schema upgrade v1 -> v2 preserves existing campaigns as `ensemble` with `{}` encounter config and `turns.encounter_npcs_before_json = null`.
   - Glossary CRUD, uniqueness, validation, cursor pagination, cascade delete, `local_change_seq` bumping.
   - `encounter_npcs` CRUD, unique handle enforcement, snapshot restore (including exact IDs) on `deleteLastTurnPair` and `deleteLastAssistantTurn`, no-op when snapshot is `null`.
   - `createCampaignFromWizard` atomicity (rollback on invalid cast/glossary/lorebook leaves zero partial rows) and `ensemble` Scribe card-filing.
2. **Encounter Config & Dice Roller (`tests/solo-engine.test.mjs`):**
   - Weighted draw boundaries (`0`, `0.9999`, skewed `90/10`, single `100%` option, empty tables fallback).
   - Group size bounds, `plausibilityRequired: mode === TurnMode.Normal`, `mode: 'narrator'` / `'encounter'` / `odds: 0`, and `forcedRelation` overriding stance on both `ensemble` (`rollEncounter`) and `solo` (`rollSoloEncounter`).
3. **Locked Encounter NPC Roster (`tests/solo-engine.test.mjs`):**
   - `<npc_add>` creates locked traits; re-mentioning an active handle never mutates `species`, `gender`, `age`, or `appearance`.
   - `<npc_add>` colliding with a departed handle or duplicate handle in the same turn auto-disambiguates (`orc-2`) instead of resurrecting an unrelated NPC; `<npc_return>` explicitly reactivates departed NPCs with locked traits intact.
   - `<npc_update>` matches active NPCs only; `<npc_leave>` marks inactive without deleting; `<scene changed="yes">` clears active NPCs unless `<npc_stay>` names them.
   - Regenerate feeds `userTurn.encounterNpcsBefore` (not post-turn DB state) into Director and restores snapshot cleanly; Delete last turn pair restores snapshot cleanly.
4. **Glossary Matcher (`tests/solo-engine.test.mjs`):**
   - Exact phrase tokenization (preserves `"the"`, case/punctuation insensitive, no partial-word false hits).
   - Director receives always-active + matched + unmatched term index; term invoked in Director `<narrator>` or `<encounter>` triggers full definition injection into Narrator.
   - Strict `RequestBudget` accounting including wrapper tags and 30% remaining-budget cap so `<history>` is never starved.
5. **Solo Turn Pipeline (`tests/solo-engine.test.mjs`):**
   - 1 player (and 0 player) with 0 NPC cast completes cleanly; `directorMissed` still produces a Narrator beat (never zero-box crash).
   - Solo Narrator always receives `<scene_state>` (`Location`, `Day`, `Time`, `Visibility`, `Situation`) and cross-scene `HistoryWindow` with scene headers.
   - Scribe, Pedant, and CharacterBrain are never called on `solo` turns (including on `<scene changed="yes">`).
   - `ModelAvailabilityService` allows `solo` turns when `main`/`recurring`/`scribe` are blank/unserved, while blocking when `director` or `composer` is unserved.
6. **Generators & HTTP (`tests/generator.test.mjs`, `tests/http.test.mjs`):**
   - Every generator endpoint parses tagged output, validates `modelOverride`, logs spend under `director`, hits the `Llm` rate-limit bucket, and writes nothing to DB.
   - `POST /api/campaigns/from-wizard` creates complete `solo` and `ensemble` campaigns with optional opening Narrator Turn #1.
   - Idle-campaign lock on `encounter-npcs` mutations; `PATCH /api/campaigns/:id` rejects `campaignType`.
7. **UI (`tests/ui.test.mjs`):**
   - Campaign Builder 5-step flow, Main Cast skip for `solo`, per-field/per-entry regenerate, guarded `localStorage` draft save/resume, and Create Campaign submission.
   - `ChatView` hides Regenerate/Delete on standalone opening Turn #1 while keeping Edit.
   - Inspector `Encounters` and `Glossary` tabs (pagination, counts, loading states, ConfirmModal on delete, live SSE update, phone-first layout classes, no inline styles).
