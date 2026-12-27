# Scene Momentum, Mutable NPC `wants`, World-Driven `explicit` Style Alignment, and Deterministic `<place>` Fallback — Plan

Status: Draft 2 (2026-12-27), after mandatory `Gemini Carbon (High)` adversarial plan review (0 Blockers; all 3 Mediums and 3 Lows folded in — see Section "Corrections After Adversarial Plan Review"). Spec: [2026-12-27-scene-momentum-mutable-wants-and-place-fallback-design.md](file:///var/www/demo_stuff/universe/worlds/docs/superpowers/specs/2026-12-27-scene-momentum-mutable-wants-and-place-fallback-design.md) (Draft 2, builder-checked by `Gemini Carbon (High)`, approved by operator 2026-12-27). **Task 1 Commit-ready (2026-12-27 — test-only Fix Round 1 closed CL1, L1, and L2; `code-law-audit` 0 hits across 14 files; 14/14 serial suites green [`street-life-dealer` 6/6, `rule-defaults` 51/51, `story-drive-stage4-core` 8/8, `story-drive-stage4-engine` 9/9, `scene-roster` 35/35, `solo-engine` 91/91, `engine` 587/587, `rp22-hygiene` 24/24, `turn-engine-reply-log` 7/7, `store` 216/216, `http` 171/171, `book-pass` 19/19, `stage5-hooks-lorebook-engine` 8/8, `ui` 656/656]; scoped `Gemini Carbon (High)` re-review clean `0H / 0M / 0L / 0N / 0 CL`).**

Scope: 1 cohesive engine task (one commit, 7 source files, zero SQLite schema or UI changes). Every file follows `/var/www/demo_stuff/AGENTS.md` and `/var/www/demo_stuff/universe/worlds/AGENTS.md` code laws (one declaration per file, tag-only JSDoc with `@param`/`@returns`/`@throws`, braces always, no single-letter or `_` names, no magic strings/numbers, no single-caller private helpers, strict `TypeError` on unknown/symbol option keys, isolated in-memory/temp SQLite in tests, `audit-js-diff.mjs` 0 hits, bounded serial tests).

---

## Seam Matrix

| Seam | Producer | Consumer | Persistence / Rollback | Verification |
|---|---|---|---|---|
| Mutable NPC `wants` (keeping `manner` & `limit` locked) | `EncounterNpcRoster.applyMutableAndPersonality`, `Director.mjs` (`BehaviouralPersonalityRule`, Solo Rule 3, Ensemble Rule 11) | `SceneRoster.applyPlan`, `TurnEngine`, `Director.planTurn`, `Narrator` | Existing `encounter_npcs.wants` column + `encounter_npcs_before_json` rollback | `tests/story-drive-stage4-core.test.mjs`, `tests/story-drive-stage4-engine.test.mjs`, `tests/solo-engine.test.mjs` (incl. rollback), `tests/scene-roster.test.mjs`, `tests/engine.test.mjs` |
| World-driven `explicit` style & `ContentGuidance` | `SceneStyle.Defaults.explicit` + `SceneStyle.LegacyDefaults.explicit`, `ContentGuidance.Settings.DirectorCeilingRules[ExplicitOpen]`, `Director.mjs` (`StyleDescriptions` + `ExplicitOpenStyleDescription`) | `SqliteStore.getCampaignSceneStyles`, `SceneStyle.isStockDefaultText`, `Director.planTurn`, `Narrator.writeTurn` | Live for uncustomized campaigns via `SqliteStore.mjs:8099-8100`; outgoing default in `LegacyDefaults.explicit` | `tests/store.test.mjs`, `tests/rule-defaults.test.mjs`, `tests/solo-engine.test.mjs`, `tests/engine.test.mjs` |
| Active `Go on...` momentum cue | `DirectorInitiativeGuidance.resolveInitiative` (+ `Reflect.ownKeys` in `directorLines`), `Director.mjs` (`ContinueInitiativeSuffix` inside `[Continue scene...]`) | Solo & Ensemble `Director.planTurn` on `continueScene: true` | None | `tests/solo-engine.test.mjs`, `tests/engine.test.mjs` (Solo + Ensemble + Symbol-key `TypeError`) |
| Deterministic `<place>` fallback & empty-room wake-up | `StreetLifeDealer.inferPool({ pools, location, setting })`, `TurnEngine.mjs` (`:6465-6533`) | `TurnEngine` opening deal (`5` strokes -> Narrator + `sceneState.placeType`/`ambienceDeck`), `ReplyLog` | Persists via existing `scene_state_json` & `scene_state_after_json` rollback (incl. `regenerateLastTurn` & `deleteLastTurnPair`) | `tests/street-life-dealer.test.mjs`, `tests/solo-engine.test.mjs` (Solo + rollback/regen), `tests/engine.test.mjs` (Ensemble inference + `Empty` -> `sparse` wake-up) |

---

## Task 1 — Mutable NPC `wants`, World-Driven `explicit` Style Alignment, `Go on...` Momentum Cue, and Deterministic `<place>` Fallback

### Exact files & changes

1. **`src/engine/EncounterNpcRoster.mjs`**
   - Line `:60`: change `PersonalityFields: Object.freeze(['manner', 'wants', 'limit'])` to `PersonalityFields: Object.freeze(['manner', 'limit'])`.
   - Lines `:418-456` (`applyMutableAndPersonality`):
     - Move `wants` out of `incomingPersonality` into the mutable fields block right alongside `role`, `demeanor`, `status`:
       - `const cleanWants = EncounterNpcRoster.sanitizeText(fields.wants, settings.MaxPersonalityLength);`
       - `if (cleanWants.length > settings.Zero && targetNpc.wants !== cleanWants) { targetNpc.wants = cleanWants; mutableChanged = true; }`
     - Keep `manner` and `limit` in `incomingPersonality` and `settings.PersonalityFields` with the exact existing Part H gate (`npc_personality_blocked` unless blank or grounded in `playerText`).

2. **`src/store/enums/SceneStyle.mjs`**
   - Lines `:48-51` (`LegacyDefaults.explicit`): append the outgoing `Defaults.explicit` text (`"Rhythm: follows the people in it; pacing and initiative are shaped by who is present. Carried by: what each person wants right now and how they go about it, written explicitly and plainly, in the words these people would use. Talk: they still sound like themselves, practical, teasing, distracted, shy or blunt, and not every line is about the act. When it drifts: favour the physical details that belong to this person and this moment; keep the mood the world sets, matter-of-fact where it is everyday, tender or charged where it is not; stay with what the player began; everything strictly within the campaign's premise, tone and boundaries."`) as the last element of `LegacyDefaults.explicit`.
   - Line `:31` (`Defaults[SceneStyle.Explicit]`): update to:
     `"Rhythm: follows the people in it; pacing and initiative are shaped by who is present. Carried by: what each person wants right now and how they go about it, written explicitly and plainly, in the words these people would use. Talk: they still sound like themselves, practical, teasing, distracted, shy or blunt, and not every line is about the act. When it drifts: favour the physical details that belong to this person and this moment; keep the mood the world sets, matter-of-fact where it is everyday, tender or charged where it is not; follow the campaign's premise, tone, and content ceiling—when the ceiling is world-driven, let active characters and NPCs initiate or escalate naturally rather than waiting on the player."`

3. **`src/engine/ContentGuidance.mjs`**
   - Line `:30` (`Settings.DirectorCeilingRules[ContentCeiling.ExplicitOpen]`): update to:
     `'Content ceiling (Explicit, world-driven): Actively select <style>explicit</style> whenever explicit sexual activity is happening OR when an active NPC or cast member chooses to initiate or escalate into it based on the campaign premise, tone, relationship/attraction, or their wants; direct explicit ambient background life whenever the campaign premise calls for it.'`

4. **`src/engine/DirectorInitiativeGuidance.mjs`**
   - Add `String: 'string'` to `Settings.Types` (`:21-24`).
   - Extract public `static resolveInitiative(directorInitiative)`:
     - `if (directorInitiative === undefined || directorInitiative === null) { return DirectorInitiative.Default; }`
     - `if (!DirectorInitiative.isValid(directorInitiative)) { throw new RangeError(`${DirectorInitiativeGuidance.Settings.Messages.InvalidInitiative}${String(directorInitiative)}`); }`
     - `return directorInitiative;`
   - In `directorLines(directorInitiative, options = {})`:
     - Call `const resolvedInitiative = DirectorInitiativeGuidance.resolveInitiative(directorInitiative);`.
     - Upgrade `:54-58` from `Object.keys(options)` to `Reflect.ownKeys(options)`, throwing `new TypeError(`${settings.Messages.UnknownOptionPrefix}${String(optionKey)}`)` whenever `typeof optionKey !== settings.Types.String || !settings.AllowedOptionKeys.includes(optionKey)` (closing Symbol-key bypass).

5. **`src/engine/Director.mjs`**
   - Import BOTH `ContentCeiling` from `'../store/enums/ContentCeiling.mjs'` AND `DirectorInitiative` from `'../store/enums/DirectorInitiative.mjs'`.
   - Line `:257` (`Settings.BehaviouralPersonalityRule`): keep `'describe manner by concrete observable behaviour'` verbatim (`tests/story-drive-stage4-engine.test.mjs:88, 422, 492`) and clarify that `wants` is a live scene goal updated via `<npc_update wants="..."/>` whenever an NPC's goal completes or shifts, while `manner` and `limit` stay locked once set (backfill via `<npc_update>` when blank).
   - Line `:1217` (Solo Rule 3) and line `:1482` (Ensemble Rule 11): change `Use <npc_update> for role, demeanor, status, or filling blank manner/wants/limit` -> `Use <npc_update> for role, demeanor, status, shifting wants, or filling blank manner/limit`.
   - Near `:364-376` (`Settings.StyleDescriptions`):
     - Keep `StyleDescriptions[SceneStyle.Explicit]: 'sex is happening in the scene now'` intact.
     - Add `ExplicitOpenStyleDescription: 'sex is happening in the scene now, or an active NPC or cast member is initiating or escalating into it'`.
     - Where the `Scene styles for <style>:` bullet list is rendered (`:1085-1092`), use `campaign.contentCeiling === ContentCeiling.ExplicitOpen && styleName === SceneStyle.Explicit ? settings.ExplicitOpenStyleDescription : settings.StyleDescriptions[styleName]`.
   - Add frozen `Settings.ContinueInitiativeSuffix`:
     - `[DirectorInitiative.PullThePlot]`: `' Do NOT stall, idle, or repeat the previous beat—push the scene forward decisively: have an active NPC or cast member act on their wants, initiate or escalate, surface an active hook/thread or concrete complication, or pull the player across the threshold into what comes next (use size="beat" or size="scene" as needed).'`
     - `[DirectorInitiative.Balanced]`: `' Do NOT idle or repeat the previous beat—advance with a concrete NPC or cast move, fresh turn in conversation, or grounded world shift.'`
     - `[DirectorInitiative.WaitForPlayer]`: `''`
   - Lines `:1105-1112` (`continueScene` input lines):
     - Resolve `const resolvedInitiative = DirectorInitiativeGuidance.resolveInitiative(campaign.directorInitiative);` before building `inputLines`.
     - Insert `const continueSuffix = settings.ContinueInitiativeSuffix[resolvedInitiative];` inside the closing `]` on BOTH `includePlayer === true` and `includePlayer === false` lines:
       - `` `[Continue scene (Include me): advance the scene naturally from the last beat and allow a brief, natural in-character reaction or short response from ${playerLabel}.${continueSuffix}]` ``
       - `` `[Continue scene: the player yielded the floor without acting. Advance the scene, NPCs, or cast naturally from the last beat without speaking or acting for ${playerLabel}.${continueSuffix}]` ``

6. **`src/engine/StreetLifeDealer.mjs`**
   - Import `GlossaryMatcher` from `'./GlossaryMatcher.mjs'` and `SceneGate` from `'./SceneGate.mjs'`.
   - In `Settings`:
     - Add `NoMatchIndex: -1`, `InferPoolKeys: Object.freeze(['pools', 'location', 'setting'])`, `MinInferTokenLength: 3`, `UnicodeNfd: 'NFD'`, `DiacriticPattern: /\p{M}+/gu`, `TrailingSettingSuffixPattern: /\s*\((?:indoors|outdoors)\)\s*$/i`, `EsPluralEndingPattern: /(?:s|x|z|ch|sh)$/`, `ConsonantYEndingPattern: /[^aeiou]y$/`, `EmptyText: ''`, `PluralS: 's'`, `PluralEs: 'es'`, `PluralIes: 'ies'`, `SettingTokens: Object.freeze(new Set([...SceneSetting.AllValues, 'indoor', 'outdoor']))`.
     - Add `Errors.LocationType: 'location must be a string.'` and `Errors.PoolEntryType: 'Each pool entry must be an object with string label and setting.'`.
   - Add `static inferPool(options = {})` (keep logic inline inside `inferPool` — zero single-caller private `#helper` methods; use `settings.Zero`, `settings.One`, `settings.NoMatchIndex` everywhere — zero inline numeric literals):
     - Validate `options` via `StreetLifeDealer.#assertPlainOptions(options, settings.InferPoolKeys)`.
     - Destructure `{ pools, location, setting = null } = options`.
     - Validate `Array.isArray(pools)` (`TypeError(settings.Errors.PoolsType)`), validate every entry via indexed loop (`0..pools.length - 1`) is non-null object (not array) with `typeof entry.label === settings.StringType && typeof entry.setting === settings.StringType` (`TypeError(settings.Errors.PoolEntryType)`).
     - Validate `typeof location === settings.StringType` (`TypeError(settings.Errors.LocationType)`).
     - Validate `setting`: when `setting !== null`, require `typeof setting === settings.StringType` (`TypeError(settings.Errors.SettingType)`) and call `SceneSetting.label(setting)` (`RangeError`).
     - If `setting === null || pools.length === settings.Zero`, return `null`.
     - Filter `settingPools = pools.filter((pool) => pool.setting === setting)`; if empty return `null`.
     - Normalize + tokenize `location`: `const locationTokens = GlossaryMatcher.tokenize(location.normalize(settings.UnicodeNfd).replace(settings.DiacriticPattern, settings.EmptyText));` if `locationTokens.length === settings.Zero`, return `null`.
     - Build `lastIndexByToken = new Map()` mapping each token in `locationTokens` to its rightmost index.
     - For each pool in `settingPools`:
       - Strip `settings.TrailingSettingSuffixPattern` from `pool.label`, normalize diacritics, tokenize with `GlossaryMatcher.tokenize(...)`, and keep tokens where `token.length >= settings.MinInferTokenLength && !SceneGate.Settings.StopWords.has(token) && !settings.SettingTokens.has(token)`.
       - For each candidate token, check deterministic plural variants (`token`, `${token}${settings.PluralS}`, plus `${token}${settings.PluralEs}` if `EsPluralEndingPattern`, plus `${token.slice(settings.Zero, -settings.One)}${settings.PluralIes}` if `ConsonantYEndingPattern`) against `lastIndexByToken` to find the pool's highest (`poolBestIndex`) rightmost index in `locationTokens`.
     - Track `winningPool = null`, `winningIndex = settings.NoMatchIndex`, `tied = false`:
       - If `poolBestIndex > winningIndex`, set `winningPool = pool`, `winningIndex = poolBestIndex`, `tied = false`.
       - Else if `poolBestIndex === winningIndex && poolBestIndex >= settings.Zero`, set `tied = true`.
     - Return `!tied && winningIndex >= settings.Zero ? winningPool : null` (zero blind 1-pool fallback).

7. **`src/engine/TurnEngine.mjs`**
   - Lines `:6465-6533` (right where `gateResult.nextPlaceType` feeds `StreetLifeDealer`):
     - Compute `const placeWasOmitted = clampPairedRelocation || (plan.placeTypeExplicitNone !== true && plan.placeTypeInvalid !== true);`.
     - Resolve `let candidatePlaceType = gateResult.nextPlaceType;`:
       - If `!inFlashback && ambienceCadence !== AmbienceCadence.Off && candidatePlaceType === null && placeWasOmitted && streetLifePools.length > engineSettings.Zero`:
         - `const inferredPool = StreetLifeDealer.inferPool({ pools: streetLifePools, location: gateResult.nextLocation, setting: gateResult.nextSetting ?? null });`
         - `if (inferredPool !== null) { candidatePlaceType = inferredPool.label; }`
     - Compute `const wakingFromEmpty = effectivePreState.busyLevel === BusyLevel.Empty && gateResult.nextBusyLevel !== null && gateResult.nextBusyLevel !== BusyLevel.Empty && (!Array.isArray(effectivePreState.dealtStreetLife) || effectivePreState.dealtStreetLife.length === engineSettings.Zero) && (!Array.isArray(effectivePreState.ambienceDeck) || effectivePreState.ambienceDeck.length === engineSettings.Zero);`.
     - Use `candidatePlaceType` (in place of `gateResult.nextPlaceType`) throughout `:6471-6533`, and include `wakingFromEmpty` in the opening-deal condition (`gateResult.sceneChanged || locationChanged || prePlaceType === null || candidatePlaceType !== prePlaceType || wakingFromEmpty`).

### Breaking Tests & Pinned Assertion Updates
- **Pinned test updates (for intentional contract changes):**
  - `tests/store.test.mjs:2976` & `tests/rule-defaults.test.mjs:75, 93-94`: update pinned `SceneStyle.Defaults.explicit` and `ReplacedStyleDefaults.explicit`.
  - `tests/story-drive-stage4-core.test.mjs:941-973, 1009-1025`: update `npc_personality_blocked` count from `3` to `2` (`manner`, `limit`) and flip `blockedMan.wants` (`:942`) to `Fixture.UpdatedWants`; switch `allowedByShortName` from `wants` to `manner` so short-name grounding stays honestly tested; add explicit assertion proving `wants` updates with empty/unrelated `playerText`.
  - `tests/story-drive-stage4-engine.test.mjs:651, 715, 729, 733`: update `gateRejections.length` & `rejectedChanges.length` from `3` to `2` (`manner`, `limit`) and assert `brokerAfterTurn1.wants === WalkOnUpdatedWants`.
  - `tests/solo-engine.test.mjs:6823-6864`: add `manner` to `stepOne` `npcRemotes[0]` (`:6834-6839`) so `npc_personality_blocked` still verifies `manner` is blocked (`rejectedChanges.length === 1`) while asserting `wants` updates to `suite.AlteredWants`.
- **New breaking tests:**
  - `tests/street-life-dealer.test.mjs`: `StreetLifeDealer.inferPool` — real `#214` `"City street"` (`outdoors`) -> `City`, `"Softward Inc., Frost's office"` (`indoors`) -> `Office`, `"Corner Café"` (`indoors`) -> `Cafe / Bar`, plurals (`"Executive Offices"` -> `Office`, `"Downtown Shops"` -> `Shop / Mall`, `"Outer Cities"` -> `City`), stop-words & `(indoors)`/`(outdoors)` & `'indoor'`/`'outdoor'` ignored (`"The Harbor"` vs `"The Docks"`, `"Quiet Room (indoors)"` vs `"Mall (indoors)"`, `"Outdoor Firing Range"` / `"Quiet Clearing Outdoors"` vs `"Outdoor Market"` -> `null`), rightmost head-noun tie-breaker (`"Village Road"` -> `Road`, `"Mall Cafe"` -> `Cafe / Bar`), same-index tie returns `null`, zero blind 1-pool guess (`"Uncharted Ice Moon"` on Sci-Fi single outdoor `Colony` returns `null`), strict `TypeError`/`RangeError` on unknown/symbol keys, invalid `setting`, non-array/malformed/sparse `pools`, non-string `location`.
  - `tests/solo-engine.test.mjs`:
    - Real `#214` shape: Solo turn on `"City street"` (`outdoors`, `packed`) where Director omits `<place>` infers `City`, deals 5 opening strokes to Narrator, persists `placeType: 'City'`, and rotates 2 strokes on the next turn; verify `regenerateLastTurn` and `deleteLastTurnPair` cleanly roll back inferred `placeType` / `ambienceDeck` AND mutable `<npc_update wants="..."/>` via `encounter_npcs_before_json`.
    - Explicit `<place>none</place>` and invalid `<place>Spaceport</place>` do NOT invoke `inferPool` (`placeType === null`, `ambienceGuard === 'no_pool'`); `clampPairedRelocation` clears aborted destination `<place>none</place>` and allows inference for the clamped current room.
    - Mid-scene `Empty` -> `sparse` wake-up deals opening 5 strokes on the wake-up turn.
    - Solo `Go on...` (`continueScene: true`, both `Include me` on and off) injects `PullThePlot` / `Balanced` momentum cue inside `[Continue scene...]` and keeps `WaitForPlayer` quiet; `ContentCeiling.ExplicitOpen` uses expanded `<style>explicit</style>` description and `Actively select...` directive while `ContentCeiling.Explicit` keeps legacy `'sex is happening in the scene now'`.
  - `tests/engine.test.mjs`:
    - `DirectorInitiativeGuidance.resolveInitiative` defaults `null`/`undefined` to `Balanced`, throws `RangeError` on invalid values, and `DirectorInitiativeGuidance.directorLines` rejects Symbol option keys with `TypeError` (`:35980`).
    - Ensemble `<place>` inference on omitted `<place>`, Ensemble `Empty` -> `sparse` mid-scene wake-up opening deal, and Ensemble `Go on...` (`continueScene: true`) `ContinueInitiativeSuffix` across `PullThePlot`, `Balanced`, and `WaitForPlayer`.
- **Mandatory serial sibling suites:** `tests/street-life-dealer.test.mjs`, `tests/rule-defaults.test.mjs`, `tests/story-drive-stage4-core.test.mjs`, `tests/story-drive-stage4-engine.test.mjs`, `tests/scene-roster.test.mjs`, `tests/solo-engine.test.mjs`, `tests/engine.test.mjs`, `tests/rp22-hygiene.test.mjs`, `tests/turn-engine-reply-log.test.mjs`, `tests/store.test.mjs`, `tests/http.test.mjs`, `tests/book-pass.test.mjs`, `tests/stage5-hooks-lorebook-engine.test.mjs`, `tests/ui.test.mjs`.

---

## Corrections After Adversarial Plan Review (`Gemini Carbon (High)`, 2026-12-27)

1. **M1:** Added singular `'indoor'` and `'outdoor'` to `StreetLifeDealer.Settings.SettingTokens` (preventing `"Outdoor Market"` from false-matching `"Outdoor Firing Range"` or `"Quiet Clearing Outdoors"`).
2. **M2:** Upgraded `DirectorInitiativeGuidance.directorLines` from `Object.keys` to `Reflect.ownKeys` (rejecting Symbol option keys with `TypeError`) + Symbol-key test.
3. **M3:** Added explicit `regenerateLastTurn` / `deleteLastTurnPair` rollback tests for inferred `placeType` & mutable `wants` in `tests/solo-engine.test.mjs` and explicit Ensemble `<place>` inference, Ensemble `Empty` -> `sparse` wake-up, and Ensemble `Go on...` momentum-cue tests in `tests/engine.test.mjs`.
4. **L1–L3:** Explicitly imported `ContentCeiling` alongside `DirectorInitiative` in `Director.mjs`; added `NoMatchIndex: -1`, `options = {}`/`setting = null` defaults, zero single-caller `#helper` rule, and tightened `wakingFromEmpty` (`nextBusyLevel !== null` + `Array.isArray`); pinned exact fixture adjustments at `tests/solo-engine.test.mjs:6834` and `tests/story-drive-stage4-core.test.mjs:942`.
