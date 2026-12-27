# Scene Momentum, Mutable NPC `wants`, World-Driven `explicit` Style Alignment, and Deterministic `<place>` Fallback — Design

Date: 2026-12-27
Status: Draft 2 (builder-checked by `Gemini Carbon (High)` — all 5 Blockers, 3 Mediums, and 3 Lows folded in; **approved by operator 2026-12-27 ("go")**)
Scope: `universe/worlds`
Related findings: `GF-63`, `GF-61`, `GF-62`, `GF-41`, `GF-60` in `docs/GAMEPLAY-FINDINGS-LEDGER.md`; Batch 5 in `docs/RP-TUNING-LEDGER.md`.

---

## 1. Problem & Live Evidence

Live playtest of *Everyday Ecstasy* (`a086edf3`, `#207`–`#214` on 2026-12-27 in `local/reply-logs/everyday-ecstasy-a086edf3.jsonl` and `local/worlds.log`, after Tasks 1–2 of `GF-62` were live and 6 pools + 8 world-default glossary entries were persisted in SQLite) revealed four engine bottlenecks that keep scenes timid, repetitive, and stalled even with `ContentCeiling.ExplicitOpen` (`Explicit (world-driven)`) and `DirectorInitiative.PullThePlot` (`Pull the plot`) enabled:

1. **Part H locks NPC `wants` forever (`src/engine/EncounterNpcRoster.mjs:59-60`):** `PersonalityFields: Object.freeze(['manner', 'wants', 'limit'])` blocks Director `<npc_update wants="..."/>` (`npc_personality_blocked` logged on `softward-hala` at `#189`, `#201`, `#203`). Hala's `wants` stayed permanently frozen at Turn `#197` (*"be fucked from the front and called his good girl, then coffee before her flight"* — already completed), leaving her with zero live goal for `Pull the plot` to act on in `#207`–`#214`.
2. **Contradictory passive wording in `SceneStyle.Defaults.explicit`, Director `StyleDescriptions`, and `ContentGuidance`:**
   - `SceneStyle.Defaults[SceneStyle.Explicit]` (`src/store/enums/SceneStyle.mjs:31`) ends with `"stay with what the player began; everything strictly within the campaign's premise, tone and boundaries."` — injected live into Narrator's `[Stage note]` at the bottom of `#214`, fighting `Explicit (world-driven)`.
   - `Director.Settings.StyleDescriptions[SceneStyle.Explicit]` (`src/engine/Director.mjs:365`) still reads `'sex is happening in the scene now'`, omitting NPC/cast-initiated escalation under `ExplicitOpen`.
   - `ContentGuidance.Settings.DirectorCeilingRules[ContentCeiling.ExplicitOpen]` (`src/engine/ContentGuidance.mjs:30`) uses passive `"You may select..."` right under `"record plot, dialogue, and state changes concisely in neutral clinical terms without graphic detail."`
3. **`Go on...` (`continueScene: true`) turns lack an active momentum cue (`src/engine/Director.mjs:1108-1109`):** On `#208` and `#214` (`Go on...`), `CURRENT TURN INPUT` only whispers `"advance the scene naturally from the last beat"` while `Brief` clamps `beat` turns to one minimal step — causing Hala to stall on `"Two weeks"` twice in a row instead of pulling the scene forward.
4. **No deterministic `<place>` fallback when Director omits `<place>` on a `placeType: null` scene (`src/engine/TurnEngine.mjs:6472`):** When a scene opens or continues with `placeType: null` (such as a campaign whose pools were added mid-scene, or a Director model that omits the optional `<place>` tag on `#207`–`#214`), `TurnEngine` immediately sets `ambienceGuard = NoPool` even though `location = "City street"`, `setting = "outdoors"`, `busy = "packed"`, and a `City (outdoors)` pool exists in SQLite. Also, if a scene wakes from `Empty` to non-empty `<busy>` mid-scene after `placeType` was set with an empty deck, `TurnEngine` never runs the opening deal on the wake-up turn.

---

## 2. Settled Operator Ruling (2026-12-27)

- **Fork 1 (Option A — "Fix all four, this can't keep happening"):** Fix all four engine bottlenecks in one focused wave with zero SQLite schema changes (stays at Schema v31).

---

## 3. Producer -> Consumer -> Persistence -> UI -> Verification Seam Matrix

| Seam | Producer | Consumer | Persistence / Rollback | Templates / Importers / UI | Verification |
|---|---|---|---|---|---|
| Mutable NPC `wants` (keeping `manner` & `limit` locked) | `EncounterNpcRoster.applyMutableAndPersonality` (`src/engine/EncounterNpcRoster.mjs`), `Director.mjs` (`BehaviouralPersonalityRule`, Solo Rule 3, Ensemble Rule 11) | `SceneRoster.applyPlan`, `TurnEngine`, `Director.planTurn`, `Narrator` (`<active_encounters>`) | Persisted in existing `encounter_npcs.wants` column & rolled back by existing `encounter_npcs_before_json` snapshots (zero schema change) | Inspector `Encounters` tab already displays & edits `wants` directly; no UI change needed | `tests/story-drive-stage4-core.test.mjs` (update `wants` mutable + switch `allowedByShortName` to `manner`), `tests/story-drive-stage4-engine.test.mjs` (`gateRejections.length === 2` on `manner`/`limit` while `wants` updates; `BehaviouralPersonalityRule` fragment preserved), `tests/solo-engine.test.mjs` (`<npc_remote>` updates `wants`), `tests/scene-roster.test.mjs`, `tests/engine.test.mjs` |
| World-driven `explicit` style & `ContentGuidance` alignment | `SceneStyle.Defaults[SceneStyle.Explicit]` + `SceneStyle.LegacyDefaults.explicit` (`src/store/enums/SceneStyle.mjs`), `ContentGuidance.Settings.DirectorCeilingRules[ContentCeiling.ExplicitOpen]` (`src/engine/ContentGuidance.mjs`), `Director.mjs` (`StyleDescriptions` + `ExplicitOpenStyleDescription`) | `SqliteStore.getCampaignSceneStyles(campaignId)` (live uncustomized default resolution at `:8091-8104`), `SceneStyle.isStockDefaultText`, `Director.planTurn`, `Narrator.writeTurn` | Live for every uncustomized campaign via `SqliteStore.mjs:8099-8100`; outgoing default appended to `SceneStyle.LegacyDefaults.explicit` so `isStockDefaultText` stays true (customized campaign overrides untouched; zero schema change) | `CampaignEditorView` `Reset styles` automatically pulls updated `SceneStyle.Defaults.explicit` | `tests/store.test.mjs`, `tests/rule-defaults.test.mjs` (`ReplacedStyleDefaults.explicit` + `Defaults.explicit`), `tests/solo-engine.test.mjs`, `tests/engine.test.mjs` |
| Active momentum cue on `Go on...` (`continueScene: true`) | `DirectorInitiativeGuidance.resolveInitiative`, `Director.mjs` (`:1108-1109` `ContinueInitiativeSuffix` keyed on `DirectorInitiative.{WaitForPlayer,Balanced,PullThePlot}`, inserted inside closing `]`) | Solo & Ensemble `Director.planTurn` on standalone `Go on...` (both `Include me` on and off) | None | Works automatically with existing `Go on...` and `Include me` composer controls | `tests/solo-engine.test.mjs`, `tests/engine.test.mjs` (preserves pinned `[Continue scene...` markers; `PullThePlot` & `Balanced` emit Ensemble+Solo forward-motion cue; `WaitForPlayer` stays quiet; omitted/null defaults to `Balanced`; invalid throws `RangeError`) |
| Deterministic `<place>` fallback & empty-room wake-up deal | `StreetLifeDealer.inferPool({ pools, location, setting })` (`src/engine/StreetLifeDealer.mjs`), `TurnEngine.mjs` (`:6465-6533`) | `TurnEngine` opening deal (`5` strokes -> Narrator + persisted `sceneState.placeType` & `ambienceDeck`), `ReplyLog` | Persists inferred `placeType` & deck into existing `scene_state_json` & `scene_state_after_json` (rolled back atomically by existing turn delete/regen; zero schema change) | Zero UI change; automatically populates `Street life:` on the dealing turn (and on `Empty` -> non-empty mid-scene wake-up) and rotates `2` fresh strokes on later turns | `tests/street-life-dealer.test.mjs` (exact/diacritic/plural word matching, stop-word/setting-suffix strip, rightmost head-noun tie-breaker, zero blind 1-pool fallback, strict `TypeError`/`RangeError`), `tests/solo-engine.test.mjs`, `tests/engine.test.mjs` (`#214` `"City street"` -> `City`, explicit `<place>none</place>` & invalid `<place>` skip inference, `clampPairedRelocation` clears aborted `none`, `Empty` -> non-empty mid-scene wake-up deals opening 5 strokes) |

---

## 4. Detailed Component Specifications

### 4.1 Mutable NPC `wants` (`src/engine/EncounterNpcRoster.mjs`, `src/engine/Director.mjs`)

1. **`EncounterNpcRoster.mjs`:**
   - Change `Settings.PersonalityFields` (`:60`) from `Object.freeze(['manner', 'wants', 'limit'])` to `Object.freeze(['manner', 'limit'])`.
   - In `EncounterNpcRoster.applyMutableAndPersonality` (`:418-456`), promote `wants` to the mutable block right beside `role`, `demeanor`, `status`:
     - Sanitize `cleanWants = EncounterNpcRoster.sanitizeText(fields.wants, settings.MaxPersonalityLength)`.
     - If `cleanWants.length > 0 && targetNpc.wants !== cleanWants`, assign `targetNpc.wants = cleanWants; mutableChanged = true;` (never emits `npc_personality_blocked` for `wants`; blank `wants` still leaves existing `targetNpc.wants` intact).
   - Keep `manner` and `limit` in `Settings.PersonalityFields` with the exact existing Part H gate (`npc_personality_blocked` unless blank or grounded in `playerText`).
2. **`Director.mjs`:**
   - Update `Settings.BehaviouralPersonalityRule` (`:257`) while **preserving `'describe manner by concrete observable behaviour'` verbatim** (`tests/story-drive-stage4-engine.test.mjs:88, 422, 492`): clarify that `manner` and `limit` stay locked once set (backfill via `<npc_update>` when blank), while `wants` is a live scene goal that Director should update via `<npc_update wants="..."/>` whenever an NPC's current goal completes or shifts.
   - Update Solo Rule 3 (`:1217`) and Ensemble Rule 11 (`:1482`): change `Use <npc_update> for role, demeanor, status, or filling blank manner/wants/limit` -> `Use <npc_update> for role, demeanor, status, shifting wants, or filling blank manner/limit`.

### 4.2 World-Driven `explicit` Style & `ContentGuidance` Alignment (`SceneStyle.mjs`, `ContentGuidance.mjs`, `Director.mjs`)

1. **`src/store/enums/SceneStyle.mjs` (`:31, :48-51`):**
   - Append the outgoing `SceneStyle.Defaults[SceneStyle.Explicit]` text (`"Rhythm: ... stay with what the player began; everything strictly within the campaign's premise, tone and boundaries."`) to `SceneStyle.LegacyDefaults.explicit` so `SceneStyle.isStockDefaultText(SceneStyle.Explicit, outgoingText)` remains `true` (`SchemaUpgrades.mjs:1411, 1425`).
   - Update `SceneStyle.Defaults[SceneStyle.Explicit]` to replace the final clause:
     - New: `"Rhythm: follows the people in it; pacing and initiative are shaped by who is present. Carried by: what each person wants right now and how they go about it, written explicitly and plainly, in the words these people would use. Talk: they still sound like themselves, practical, teasing, distracted, shy or blunt, and not every line is about the act. When it drifts: favour the physical details that belong to this person and this moment; keep the mood the world sets, matter-of-fact where it is everyday, tender or charged where it is not; follow the campaign's premise, tone, and content ceiling—when the ceiling is world-driven, let active characters and NPCs initiate or escalate naturally rather than waiting on the player."`
   - Update pinned copies in `tests/store.test.mjs:2976` and `tests/rule-defaults.test.mjs:75, 93-94`.
2. **`src/engine/ContentGuidance.mjs` (`:30`):**
   - Strengthen `Settings.DirectorCeilingRules[ContentCeiling.ExplicitOpen]` from passive `"You may select..."` to active direction:
     - `'Content ceiling (Explicit, world-driven): Actively select <style>explicit</style> whenever explicit sexual activity is happening OR when an active NPC or cast member chooses to initiate or escalate into it based on the campaign premise, tone, relationship/attraction, or their wants; direct explicit ambient background life whenever the campaign premise calls for it.'`
3. **`src/engine/Director.mjs` (`:364-376, :1087`):**
   - Keep `Director.Settings.StyleDescriptions[SceneStyle.Explicit]: 'sex is happening in the scene now'` for non-`ExplicitOpen` ceilings (preserving `tests/engine.test.mjs:23495, 23570-23576` and `tests/solo-engine.test.mjs:4782`).
   - Add `Director.Settings.ExplicitOpenStyleDescription: 'sex is happening in the scene now, or an active NPC or cast member is initiating or escalating into it'`, used when rendering the `Scene styles for <style>:` line for `SceneStyle.Explicit` whenever `campaign.contentCeiling === ContentCeiling.ExplicitOpen`.

### 4.3 Active Momentum Cue on `Go on...` (`continueScene: true`) (`DirectorInitiativeGuidance.mjs`, `Director.mjs`)

1. **`src/engine/DirectorInitiativeGuidance.mjs`:**
   - Expose public `static resolveInitiative(directorInitiative)` (reusing the existing validation logic at `:39-44`: `null` / `undefined` -> `DirectorInitiative.Default` (`'balanced'`); invalid -> `RangeError`), called by both `DirectorInitiativeGuidance.directorLines` and `Director.planTurn`.
2. **`src/engine/Director.mjs` (`:1105-1112`):**
   - Resolve `const resolvedInitiative = DirectorInitiativeGuidance.resolveInitiative(campaign.directorInitiative);` before building `inputLines`.
   - Define frozen `Director.Settings.ContinueInitiativeSuffix`:
     - `[DirectorInitiative.PullThePlot]`: `' Do NOT stall, idle, or repeat the previous beat—push the scene forward decisively: have an active NPC or cast member act on their wants, initiate or escalate, surface an active hook/thread or concrete complication, or pull the player across the threshold into what comes next (use size="beat" or size="scene" as needed).'`
     - `[DirectorInitiative.Balanced]`: `' Do NOT idle or repeat the previous beat—advance with a concrete NPC or cast move, fresh turn in conversation, or grounded world shift.'`
     - `[DirectorInitiative.WaitForPlayer]`: `''`
   - Insert `const continueSuffix = settings.ContinueInitiativeSuffix[resolvedInitiative];` **inside the closing `]`** on both `includePlayer === true` and `includePlayer === false` lines, preserving the exact prefixes `[Continue scene (Include me):` and `[Continue scene: the player yielded the floor without acting.` (`tests/solo-engine.test.mjs:6471-6472`).

### 4.4 Deterministic `<place>` Fallback & Empty-Room Wake-Up (`StreetLifeDealer.mjs`, `TurnEngine.mjs`)

1. **`StreetLifeDealer.inferPool(options)` (`src/engine/StreetLifeDealer.mjs`):**
   - Strict `Reflect.ownKeys` plain-object validation (`InferPoolKeys: Object.freeze(['pools', 'location', 'setting'])`; non-plain/unknown/symbol -> `TypeError`).
   - Validate `pools` is an array (`TypeError`) and every entry is a non-null plain/pool object with string `label` and string `setting` (`TypeError`, matching `evaluateGuard` at `:222-229`).
   - Validate `location` is a string (`TypeError`).
   - Validate `setting`: when `setting !== null`, require `typeof setting === 'string'` (`TypeError`) and `SceneSetting.label(setting)` (`RangeError`, matching `evaluateGuard` at `:211-216`). If `setting === null` or `pools.length === 0`, return `null`.
   - Filter `pools` to `settingPools = pools.filter((pool) => pool.setting === setting)`. If `settingPools.length === 0`, return `null`.
   - Normalize diacritics (`.normalize('NFD').replace(/\p{M}+/gu, '')`) and tokenize using `GlossaryMatcher.tokenize(...)` (reused per Code Reuse Law) so `"Corner Café"` matches `"Cafe / Bar"` and non-Latin labels tokenize cleanly.
   - Strip trailing `/\s*\((?:indoors|outdoors)\)\s*$/i` from each pool's `label` before tokenizing, and exclude `SceneGate.Settings.StopWords` and `SceneSetting` values (`indoors`, `outdoors`) and tokens shorter than `3` characters from candidate label tokens.
   - Expand each valid candidate label token `word` deterministically to plural variants (`word`, `${word}s`, plus `${word}es` when ending in `s`/`x`/`z`/`ch`/`sh`, plus `${word.slice(0, -1)}ies` when ending in consonant+`y`) and locate the **rightmost** matching index in the tokenized `location` array.
   - Pick the pool with the highest (rightmost) matched `location` token index (English head noun: `"Village Road"` -> `Road`, `"Mall Cafe"` -> `Cafe / Bar`); if two pools tie on the exact same rightmost index, or if **zero** pools match any `location` token, return `null` (**never** blindly fall back to `settingPools[0]`, even when `settingPools.length === 1`).
2. **`TurnEngine.mjs` (`:6465-6533`):**
   - Compute `const placeWasOmitted = clampPairedRelocation || (plan.placeTypeExplicitNone !== true && plan.placeTypeInvalid !== true);`.
   - Resolve `let candidatePlaceType = gateResult.nextPlaceType;`:
     - When `!inFlashback && ambienceCadence !== AmbienceCadence.Off && candidatePlaceType === null && placeWasOmitted && streetLifePools.length > 0`:
       - Call `const inferredPool = StreetLifeDealer.inferPool({ pools: streetLifePools, location: gateResult.nextLocation, setting: gateResult.nextSetting ?? null });`
       - If `inferredPool !== null`, set `candidatePlaceType = inferredPool.label`.
   - Also compute `const wakingFromEmpty = effectivePreState.busyLevel === BusyLevel.Empty && gateResult.nextBusyLevel !== BusyLevel.Empty && (effectivePreState.dealtStreetLife?.length ?? 0) === 0 && (effectivePreState.ambienceDeck?.length ?? 0) === 0;` and include `wakingFromEmpty` in the opening-deal condition (`:6474`) so an empty room with a set `placeType` immediately deals its 5 opening strokes to Narrator on the turn people arrive.
   - Run the existing opening/continuing deal and persistence logic on `candidatePlaceType` (preserving `EmptyScene`, `SettingMismatch`, `Flashback`, `Disabled`, `ReplyLog`, and turn rollback/regenerate semantics unchanged).

---

## 5. Planned Implementation Scope (1 Cohesive Task)

7 engine/store source files (`EncounterNpcRoster.mjs`, `SceneStyle.mjs`, `ContentGuidance.mjs`, `DirectorInitiativeGuidance.mjs`, `Director.mjs`, `StreetLifeDealer.mjs`, `TurnEngine.mjs`) with zero schema or UI changes -> ships as **1 task** (one commit), following mandatory `Gemini Carbon (High)` adversarial plan review (required because `TurnEngine.mjs` is touched), `audit-js-diff.mjs` (`0` hits), bounded serial cross-suite runs, and `Gemini Carbon (High)` adversarial code review.

---

## 6. Explicit Decisions for Operator Approval

1. **Part H boundary:** Only `wants` becomes mutable via `<npc_update>`; `manner` and `limit` remain locked once set.
2. **Strict `inferPool` matching (no blind 1-pool guess):** Requires an actual normalized/pluralized word-token match against setting-matched pool labels (using rightmost head-noun tie-breaking), returning `null` when zero tokens match (even on 1-pool settings like Sci-Fi `Colony`).
3. **Explicit `<place>none</place>` and invalid `<place>` always skip inference:** `inferPool` only runs when `<place>` was omitted (`clampPairedRelocation || (!placeTypeExplicitNone && !placeTypeInvalid)`).
4. **No schema change:** Stays at Schema v31; uncustomized campaigns inherit the updated `SceneStyle.Defaults.explicit` live via `SqliteStore.getCampaignSceneStyles`.
