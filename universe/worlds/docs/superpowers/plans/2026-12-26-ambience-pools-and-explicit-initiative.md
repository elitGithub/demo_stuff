# Ambience Pools, Place Types, Multi-Turn Rotation, and World-Driven Explicit Ceiling — Plan

Status: Draft 2 (2026-12-26), after mandatory `Gemini Carbon (High)` adversarial plan review (all 4 Blockers, 4 Mediums, and 1 Low folded in — see Section "Corrections After Adversarial Plan Review"). Spec: [2026-12-26-ambience-pools-and-explicit-initiative-design.md](file:///var/www/demo_stuff/universe/worlds/docs/superpowers/specs/2026-12-26-ambience-pools-and-explicit-initiative-design.md) (Draft 2 + plan-time amendment for Blocker 3, approved 2026-12-26). **Approved by operator 2026-12-26 ("Go"). Rebased to Schema v31 (32-column `campaigns_v31` preserving `director_initiative` from `ca859bb` Schema v30) and `GF-61`. Task 1 Done (`fc08a3f`). Task 2 Done (`311f599`). Task 3 Commit-ready (2026-12-27 — `code-law-audit` 0 hits across 13 files; 7/7 serial suites green; `Gemini Carbon (High)` adversarial review `0H / 0M / 1L / 2N / 0 CL`; live scratch-server browser smoke check skipped because `server.mjs` has no DB-path env override without inline bootstrap).**

Scope: 3 sequential tasks (one task per commit). Every task follows `AGENTS.md` and `universe/worlds/AGENTS.md` code laws (one declaration per file, tag-only JSDoc with `@param`/`@return`/`@throws`, braces always, no single-letter or `_` names, no magic strings/numbers, no single-caller private helpers, strict `TypeError` on unknown/symbol option/object keys, isolated in-memory/temp SQLite in tests, zero inline `style` attributes or raw colors, `audit-js-diff.mjs` 0 hits, bounded serial tests).

---

## Seam Matrix

| Seam | Task | Producer | Consumer | Persistence / Rollback | UI / API | Verification |
|---|---|---|---|---|---|---|
| Stock pools, counts, `AmbienceCadence`, `ContentCeiling.ExplicitOpen`, Schema v30 | 1 | `world-defaults.json`, `WorldDefaultPool`, `WorldDefaults`, `AmbienceCadence`, `ContentCeiling` | `SqliteStore`, `BuilderDraft` | Schema v30 guarded 31-col `campaigns` rebuild + `idx_campaigns_updated_at` + scene state 4 fields (incl. `flashback.suspendedScene` & `resetCampaignToTurnOne`) | N/A (Task 3 wires routes/UI) | `tests/world-defaults.test.mjs`, `tests/store.test.mjs`, `tests/builder-drafts-store.test.mjs`, `tests/campaign-reset.test.mjs`, + all 12 schema-version-pinned suites |
| `StreetLifeDealer`, `ContentGuidance`, `<place>`, `SceneGate`, `TurnEngine`, `ReplyLog` | 2 | `StreetLifeDealer`, `ContentGuidance`, `Director` (`Place` tag, `isSolo` Steady/Occasional) | `SceneGate`, `TurnEngine` (Solo + Ensemble, regen, clamp, flashback, header), `Narrator`, `CharacterBrain`, `ReplyLog` / `ReplyLogReader` | `scene_state_{before,after}_json` & `director_plan_json` snapshots restore exact deck on delete/regen; `SettingMismatch`/`NoPool` clears `nextPlaceType` | N/A | New `tests/street-life-dealer.test.mjs`, real-shape *Everyday Ecstasy* office fixture in `tests/solo-engine.test.mjs`, `tests/engine.test.mjs`, `tests/story-drive-stage3-engine.test.mjs`, `tests/rp22-hygiene.test.mjs`, `tests/beat-regenerate.test.mjs`, `tests/flashback-engine.test.mjs`, `tests/turn-engine-reply-log.test.mjs`, `tests/reply-log.test.mjs`, `tests/reply-log-reader.test.mjs` |
| HTTP routes & Frontend UI | 3 | `Router`, `WorldsApi`, `BuilderDraftState`, `BuilderScenarioSection`, `CampaignModal`, `WorldsApp` | `SqliteStore`, `ConfirmModal` + `ModalLayer`, `styles.css` | Idle-campaign lock (`#requireIdleCampaign`) on pool/cadence/copy mutations | 4th Content ceiling, Ambience select, phone-first Street life editor, `poolsCustomized`, `WorldsApp` copy sync | `tests/http.test.mjs`, `tests/builder-ui.test.mjs`, `tests/ui.test.mjs` + scratch-DB browser check (Desktop + Phone) |

---

## Task 1 — Enums, Stock Pools, Validation, and Schema v30 Store Foundation

**Goal:** Ship the complete store/data contract: `AmbienceCadence`, `ContentCeiling.ExplicitOpen` + `allowsExplicit`, `WorldDefaultPool`, 14 expanded indoor/outdoor pools + deal counts in `world-defaults.json`, hardened `WorldDefaults.normalizePools`, Schema v30 guarded 31-column `campaigns` rebuild, `SqliteStore` persistence/copy/clearing/scene-state defaults, and `BuilderDraft` `scenario.ambienceCadence` validation.

### Exact files & changes

1. **New: `src/store/enums/AmbienceCadence.mjs`**
   - Frozen enum object `AmbienceCadence` matching `ContentCeiling.mjs` pattern (`EnumNames.find`):
     - `Off: 'off'`, `Occasional: 'occasional'`, `Steady: 'steady'`, `Default: 'occasional'`, `AllValues: Object.freeze(['off', 'occasional', 'steady'])`.
     - `Settings.Labels`: `{ Off: 'Off', Occasional: 'Occasional', Steady: 'Steady' }`.
     - Methods: `isValid(value)`, `label(value)` (`@throws {RangeError}`), `fromName(text)` (`@throws {TypeError}`).

2. **Edit: `src/store/enums/ContentCeiling.mjs`**
   - Add `ExplicitOpen: 'explicit_open'` and `Settings.Labels.ExplicitOpen: 'Explicit (world-driven)'`.
   - Extend `AllValues` to `Object.freeze(['fade_to_black', 'sensual', 'explicit', 'explicit_open'])`.
   - Add `case ContentCeiling.ExplicitOpen:` in `label(value)`.
   - Add `allowsExplicit(value)`: returns `value === ContentCeiling.Explicit || value === ContentCeiling.ExplicitOpen`.

3. **New: `src/store/WorldDefaultPool.mjs`**
   - Readonly DTO class (one declaration per file):
     - `constructor({ label, setting, lines })` setting `this.label`, `this.setting`, `this.lines = Object.freeze([...lines])`, `Object.freeze(this)`.

4. **Edit: `src/store/WorldDefaultSet.mjs`**
   - Add `pools` parameter to `constructor({ key, label, headings, pools })` (`this.pools = Object.freeze([...pools])`).

5. **Edit: `src/store/world-defaults.json`**
   - Add root keys `"openingDealCount": 5`, `"turnDealCount": 2`.
   - Add `"pools"` array to each of the 3 sets with all 14 pools (8–10 strokes each, exact content from Spec Section 3.3):
     - `modern_day`: `Suburb` (`outdoors`, 9), `City` (`outdoors`, 9), `Office` (`indoors`, 9), `Shop / Mall` (`indoors`, 8), `Transit` (`indoors`, 8), `Cafe / Bar` (`indoors`, 8).
     - `fantasy`: `Village` (`outdoors`, 8), `Town` (`outdoors`, 8), `Road` (`outdoors`, 8), `Tavern / Inn` (`indoors`, 9), `Hall / Guild` (`indoors`, 8).
     - `science_fiction`: `Ship` (`indoors`, 8), `Station` (`indoors`, 8), `Colony` (`outdoors`, 8).

6. **Edit: `src/store/WorldDefaults.mjs`**
   - Update `Settings.RootKeys` to `['entryNamePrefix', 'openingDealCount', 'turnDealCount', 'sets']`; `Settings.SetKeys` to `['key', 'label', 'headings', 'pools']`; add `PoolKeys: Object.freeze(['label', 'setting', 'lines'])`, `NormalizePoolsOptionKeys: Object.freeze(['requireNonEmpty'])`.
   - Add frozen limits & regex constants: `MaxPoolsPerCampaign: 32`, `MaxPoolLabelLength: 60`, `MaxLinesPerPool: 50`, `MaxLineLength: 240`, `LabelForbiddenPattern: /[\p{Cc}<>|]/u`, `LineForbiddenPattern: /[\p{Cc}<>]/u`, `NoneLabel: 'none'`.
   - Store `#openingDealCount`, `#turnDealCount` with getters `openingDealCount` and `turnDealCount`, validated via `#requirePositiveInteger(value, fieldName)` (`typeof !== 'number'` -> `TypeError`, `!Number.isInteger(value) || value < 1` -> `RangeError`).
   - Add `static normalizePools(rawPools, options = {})`:
     - Validates `options` as plain object with `Reflect.ownKeys(options)` subset of `NormalizePoolsOptionKeys` (unknown or symbol key -> `TypeError`; `requireNonEmpty` non-boolean -> `TypeError`).
     - Rejects non-array (`TypeError`), empty when `requireNonEmpty: true` (`RangeError`), length > `MaxPoolsPerCampaign` (`RangeError`).
     - Each pool: plain object with `Reflect.ownKeys(pool)` having zero symbol keys and exact match to `PoolKeys` (`TypeError` otherwise).
     - `label`: string (`TypeError`), well-formed (`!raw.isWellFormed()` -> `RangeError`), no `LabelForbiddenPattern` (`RangeError`), trimmed length `1..MaxPoolLabelLength` (`RangeError`), case-insensitive `!== 'none'` (`RangeError`), case-insensitive unique across list (`RangeError`).
     - `setting`: string (`TypeError`), `SceneSetting.isValid(setting)` (`RangeError` otherwise).
     - `lines`: array (`TypeError`), length `1..MaxLinesPerPool` (`RangeError`); each item string (`TypeError`), well-formed (`RangeError`), no `LineForbiddenPattern` (`RangeError`), trimmed length `1..MaxLineLength` (`RangeError`); deduplicate case-folded trimmed lines preserving first occurrence order.
     - Returns frozen array of `WorldDefaultPool` instances.
   - Constructor parses each set's `pools` via `WorldDefaults.normalizePools(set.pools, { requireNonEmpty: true })` and passes `pools` to `new WorldDefaultSet(...)`.

7. **Edit: `src/store/schema.sql` & `src/store/SchemaUpgrades.mjs`**
   - `schema.sql` (`campaigns` lines 13–44, confirmed 31 columns total after addition):
     - Line 23: `content_ceiling TEXT NOT NULL DEFAULT 'sensual' CHECK (content_ceiling IN ('fade_to_black', 'sensual', 'explicit', 'explicit_open'))`
     - Add after `world_default TEXT,`:
       - `ambience_cadence TEXT NOT NULL DEFAULT 'occasional' CHECK (ambience_cadence IN ('off', 'occasional', 'steady')),`
       - `street_life_pools_json TEXT NOT NULL DEFAULT '[]',`
   - `SchemaUpgrades.mjs`:
     - Bump `SchemaUpgrades.Latest = 30` (line 23).
     - Add Step 30 constants & step object in `Steps`:
       - Guard checks `hasAmbience = SchemaUpgrades.hasColumn(db, CampaignsTable, AmbienceCadenceColumn)`, `hasPools = SchemaUpgrades.hasColumn(db, CampaignsTable, StreetLifePoolsColumn)`, `hasExplicitOpen = typeof tableRow?.sql === 'string' && tableRow.sql.includes(ExplicitOpenCheckFragment)` (using public `SchemaUpgrades.hasColumn` at `:824` and `Settings.SelectTableSql` at `:391`).
       - Return early when `hasAmbience && hasPools && hasExplicitOpen`.
       - Rebuild `campaigns` via `CREATE TABLE campaigns_v30 (...)` (exact 31-column definition matching `schema.sql`), explicit 31-column `INSERT INTO campaigns_v30 (...) SELECT ... FROM campaigns` (reading `ambience_cadence` / `street_life_pools_json` when column exists, else `'occasional'` / `'[]'`), `DROP TABLE campaigns`, `ALTER TABLE campaigns_v30 RENAME TO campaigns`, `CREATE INDEX IF NOT EXISTS idx_campaigns_updated_at ON campaigns (updated_at DESC, id DESC)`.
       - **Zero** `PRAGMA foreign_keys` or `BEGIN`/`COMMIT` inside Step 30 `apply(db)` (`SqliteStore` constructor handles outer FK-off, transaction, `foreign_key_check`, and `finally` FK-on).

8. **Edit: `src/store/SqliteStore.mjs`**
   - Import `AmbienceCadence`.
   - Add `AmbienceCadence` & `StreetLifePools` keys to `Settings.ProseKeys` / dedicated keys, `WizardAllowedKeys` (`:263`), `WizardCampaignFields` (`:394`), `UpdateCampaignAllowedKeys` (`:1983`), `InsertCampaignSql`, `UpdateCampaignSql`.
   - `defaultSceneState` (`:1760`): add `placeType: null, dealtStreetLife: [], ambienceDeck: [], lastTurnAmbience: []`.
   - `#normalizeSceneState` (`:10116`), `#parseSceneState` (`:10398`), `#buildPresentSceneFromFlashback` (`:10385`):
     - Normalize/parse `placeType` (`string | null`, trimmed non-empty or `null`), `dealtStreetLife` (frozen array of trimmed non-empty strings), `ambienceDeck` (frozen array of trimmed non-empty strings), `lastTurnAmbience` (frozen array of trimmed non-empty strings).
     - Inside `#parseSceneState` (`:10433`), also default those 4 fields on `parsed.flashback.suspendedScene` when `parsed.flashback` is present so DBs upgraded mid-flashback hydrate cleanly.
   - `#mapCampaign` (`:10810`): map `ambienceCadence` (default `AmbienceCadence.Default` if invalid/null) and `streetLifePools` (parsed JSON -> frozen array of `WorldDefaultPool`).
   - `createCampaign(dto, options = {})` (`:1692`):
     - Validate `ambienceCadence` (`dto.ambienceCadence ?? AmbienceCadence.Default`, non-string -> `TypeError`, `!AmbienceCadence.isValid` -> `RangeError`).
     - Resolve `streetLifePools`: if `dto.streetLifePools !== undefined`, validate via `WorldDefaults.normalizePools(dto.streetLifePools)`; else if `copyWorldDefaults && worldDefault !== null`, copy `this.#worldDefaults.setByKey(worldDefault).pools`; else `[]`.
   - `createCampaignFromWizard(payload)` (`:9011`):
     - Forward `ambienceCadence` and `streetLifePools` via `WizardCampaignFields` (`:394`).
     - When `payload.streetLifePools === undefined && worldDefault !== null`, copy the set's pools into `campaigns.street_life_pools_json` inside the transaction right alongside `#copyWorldDefaultHeadings` (`:9398`) and set `finalCampaign = this.getCampaign(campaignId)` before returning so `result.campaign.streetLifePools` is fresh even without an opening turn.
   - `copyWorldDefaults(campaignId)` (`:8356`):
     - Inside the existing transaction, run `#copyWorldDefaultHeadings(...)`; if `campaign.streetLifePools.length === 0`, write the set's pools to `campaigns.street_life_pools_json`, bump `updated_at` and `#bumpChangeSeq()`, and set `poolsCopied = set.pools.length`, else `poolsCopied = 0`.
     - Return `{ copied, skippedWorldDefaultHeadings, poolsCopied, campaign: this.getCampaign(campaignId) }`.
   - `updateCampaign(campaignId, patch)` (`:1975`):
     - Validate `patch.ambienceCadence` and `patch.streetLifePools` (via `WorldDefaults.normalizePools`).
     - Scene-edit clearing: if `patch.sceneState !== undefined`, compare `sceneState.location.trim().toLowerCase() !== existing.sceneState.location.trim().toLowerCase()` or `sceneState.setting !== existing.sceneState.setting`; when either changed and `patch.sceneState.placeType === undefined`, clear `placeType: null, dealtStreetLife: [], ambienceDeck: [], lastTurnAmbience: []`.
     - Pool-removal/setting-flip clearing: if `patch.streetLifePools !== undefined && sceneState.placeType !== null`, find matching pool (case-insensitive); if missing OR (`sceneState.setting !== null && matchedPool.setting !== sceneState.setting`), clear `placeType: null, dealtStreetLife: [], ambienceDeck: [], lastTurnAmbience: []`.

9. **Edit: `src/store/BuilderDraft.mjs`**
   - Import `AmbienceCadence`.
   - Inside `validateInput` (`:205`, right beside `scenario.visualStyle`): if `raw.draft.scenario?.ambienceCadence !== undefined`, validate string (`TypeError`) and `AmbienceCadence.label(...)` (`RangeError`).

### Breaking Tests (Task 1)
- Update pinned schema version `29` -> `30` in all **12** schema-pinned suites: `tests/store.test.mjs`, `tests/world-defaults.test.mjs`, `tests/relationship-tree-store.test.mjs` (`:48, 797`), `tests/stage5-hooks-lorebook-core.test.mjs`, `tests/scene-images-store.test.mjs`, `tests/flashback-store.test.mjs`, `tests/world-state-store.test.mjs`, `tests/library-store.test.mjs`, `tests/relational-knowledge.test.mjs`, `tests/builder-drafts-store.test.mjs`, `tests/solo-store.test.mjs`, `tests/story-drive-stage4-core.test.mjs`.
- Update existing pinned assertions affected by Task 1:
  - `tests/store.test.mjs:14748-14749`: `NewerVersionSql: 'PRAGMA user_version = 31'` and `NewerVersionPattern: /Database schema version 31 is newer than this app supports \(30\)\./`.
  - `tests/store.test.mjs:12220-12224`: add `[ContentCeiling.ExplicitOpen]: 'Explicit (world-driven)'` to `ExpectedContentCeilingLabels`.
  - `tests/store.test.mjs:101-120`: add `placeType: null, dealtStreetLife: [], ambienceDeck: [], lastTurnAmbience: []` to `buildSceneState`.
  - `tests/world-defaults.test.mjs:46, 180`: change `ExtraSetKey` from `'pools'` to `'extraKey'`; update `:471-474` `copyWorldDefaults` expectation for `{ copied, skippedWorldDefaultHeadings, poolsCopied, campaign }`.
- New breaking tests:
  - `tests/world-defaults.test.mjs`: all 14 stock pools load (8–10 lines, indoor + outdoor across all 3 sets), `openingDealCount === 5`, `turnDealCount === 2`; non-number/non-positive deal counts, empty `set.pools` in JSON vs allowed `[]` in `normalizePools`, symbol keys (`Reflect.ownKeys`), unknown keys (`TypeError`), `'none'` label, duplicate labels (case-insensitive), duplicate lines deduplication, `<`/`>`/`|` and control/newline/ill-formed UTF-16 rejection, max bounds.
  - `tests/store.test.mjs`: v29 -> v30 upgrade on isolated DB with child FK rows (`characters`, `turns`, `beats`, `glossary_entries`, `campaign_hooks`, `campaign_rules`, `campaign_scene_styles`) verifying all 31 columns in order, zero `PRAGMA foreign_key_check` rows, `idx_campaigns_updated_at` recreated, existing `explicit` campaigns untouched, `explicit_open` inserts succeed, and downgrade-reopen (`user_version = 27` / `29`) preserves `ambienceCadence` and `streetLifePools`; `ContentCeiling.allowsExplicit`; `AmbienceCadence` & `streetLifePools` CRUD across `createCampaign`, `createCampaignFromWizard` (with AND without opening turn), `updateCampaign`, `copyWorldDefaults` (copies when empty, never overwrites); `updateCampaign` clearing on location/setting edit and pool deletion/setting flip; mid-flashback `#parseSceneState` `suspendedScene` defaults.
  - `tests/campaign-reset.test.mjs`: explicit assertion that `resetCampaignToTurnOne` restores Turn 1 `placeType`/`dealtStreetLife`/`ambienceDeck`/`lastTurnAmbience`.
  - `tests/builder-drafts-store.test.mjs`: valid `scenario.ambienceCadence` persists; invalid type/value rejected (`TypeError`/`RangeError`).

---

## Task 2 — Engine: `StreetLifeDealer`, `ContentGuidance` (`GF-41`), `Director`, `SceneGate`, `TurnEngine`, and `ReplyLog`

**Goal:** Wire the complete runtime engine loop for `<place>`, per-scene shuffled deck opening & multi-turn rotation, Solo vs. Ensemble `Occasional`/`Steady` cadence, `ContentCeiling.ExplicitOpen` across Director/Narrator/CharacterBrain, rollback/regenerate/clamp/flashback safety, and reply-log recording.

### Exact files & changes

1. **New: `src/engine/StreetLifeDealer.mjs`**
   - Single exported class `StreetLifeDealer` with `static GuardReason = Object.freeze({ Ok: 'ok', Disabled: 'disabled', Flashback: 'flashback', NoPool: 'no_pool', EmptyScene: 'empty_scene', SettingMismatch: 'setting_mismatch' })`.
   - Strict option-object plainness + `Reflect.ownKeys` unknown/symbol key check throwing `TypeError` on `evaluateGuard`, `dealOpening`, `dealTurn`.
   - Methods: `matchPool(pools, placeType)`, `evaluateGuard({ pool, setting, busyLevel })`, `dealOpening({ pool, setting, busyLevel, count, random })`, `dealTurn({ pool, setting, busyLevel, remainingDeck, lastTurnStrokes, count, random })`.
   - Shared private `#shuffle(items, random)` Fisher-Yates helper.
   - `dealTurn`: prunes `remainingDeck` against `pool.lines`; draws up to `target = Math.min(count, pool.lines.length)`; when refilling, excludes strokes already drawn this turn and orders non-`lastTurnStrokes` (shuffled) ahead of `lastTurnStrokes` (shuffled) so consecutive turns never repeat whenever `pool.lines.length > count + lastTurnStrokes.length`.

2. **Edit: `src/engine/ContentGuidance.mjs`**
   - Add `ProseCeilingRules[ContentCeiling.ExplicitOpen]` and `DirectorCeilingRules[ContentCeiling.ExplicitOpen]` matching Spec Section 4.1 verbatim.

3. **Edit: `src/engine/Director.mjs`**
   - Add `Place: 'place'` to `#TagNames`, `RecognisedTags` (`:102`), and `SoloRecognisedTags` (`:126`).
   - Add `streetLifePools = []`, `ambienceCadence = AmbienceCadence.Default`, `turnAmbienceStrokes = []` to `planTurn` (`:698`), validating at entry (`streetLifePools` array -> `TypeError`, `ambienceCadence` string -> `TypeError` & `AmbienceCadence.label` -> `RangeError`, `turnAmbienceStrokes` array of strings -> `TypeError`). Use existing `const inFlashback = flashbackFrame !== null;` (`:2285` / derive early before prompt assembly).
   - Build format lines via shared helper `#buildClockFormatLines(streetLifePools, ambienceCadence, inFlashback)` splicing `<place>{... | none — OPTIONAL: set when a scene opens, moves, or has no place type yet; omit otherwise}</place>` **immediately after `<setting>`** when `!inFlashback && ambienceCadence !== AmbienceCadence.Off && streetLifePools.length > 0` (omitted otherwise, leaving `ClockFormatLines` byte-identical when no pools, `Off`, or flashback).
   - Parse `<place>` beside `<busy>` / `<setting>` (`:1909`):
     - Missing or empty/whitespace body (`<place></place>`, `<place/>`) -> `{ placeType: null, placeTypeExplicitNone: false, placeTypeInvalid: false }`.
     - Case-insensitive `'none'` -> `{ placeType: null, placeTypeExplicitNone: true, placeTypeInvalid: false }`.
     - Match raw trimmed text against `streetLifePools` (case-insensitive) FIRST; if no match, strip trailing `\s*\((?:indoors|outdoors)\)\s*$` and match again -> `{ placeType: matched.label, placeTypeExplicitNone: false, placeTypeInvalid: false }`.
     - Otherwise -> `{ placeType: null, placeTypeExplicitNone: false, placeTypeInvalid: true }`.
   - Default `placeType: null, placeTypeExplicitNone: false, placeTypeInvalid: false` on `directorMissed` plans (`:1765, 2185`).
   - Update `#formatSceneStateSection(preState, extraFields)` (`:396`) with `isSolo`, `ambienceCadence`, `turnAmbienceStrokes`:
     - Show `Place type: ${preState.placeType}` when non-null and `ambienceCadence !== AmbienceCadence.Off`.
     - Append `Occasional`, Solo `Steady`, or Ensemble `Steady` stroke block matching Spec Section 4.3 verbatim when `turnAmbienceStrokes.length > 0 && ambienceCadence !== AmbienceCadence.Off`.

4. **Edit: `src/engine/SceneGate.mjs`**
   - Add `AllowedOptionKeys` check with `Reflect.ownKeys` throwing `TypeError` on unknown/symbol keys in `SceneGate.evaluate`.
   - Add `RejectionKind.Place: 'place'` and `RejectionReason.InvalidPlaceType: 'invalid_place_type'`.
   - Gate `placeType`:
     - `placeChangeAllowed = effectiveSceneChanged || locationChanged` (clock/arrival/fact do NOT allow changing place type).
     - `basePlaceType = placeChangeAllowed ? null : (effectivePreState.placeType ?? null)`.
     - Handle `plan.placeTypeInvalid`, `plan.placeTypeExplicitNone`, and `#gateEnvironmentField`.
     - Return `nextPlaceType` in frozen result.

5. **Edit: `src/engine/TurnEngine.mjs`**
   - Hold `#worldDefaults = new WorldDefaults()` for `openingDealCount` and `turnDealCount`.
   - Replace both `contentCeiling !== ContentCeiling.Explicit` checks (`:1099`, `:6328`) with `!ContentCeiling.allowsExplicit(contentCeiling)`.
   - Player scene header (`:5787-5805`): on `headerLocationChanged`, reset `placeType: null`, `dealtStreetLife: Object.freeze([])`, `ambienceDeck: Object.freeze([])`, `lastTurnAmbience: Object.freeze([])`.
   - `regenerateLastTurn` (`:739-788`): add `SettingField: 'setting'` and track `let settingEdited = false` alongside `locationEdited`; whenever `locationEdited || settingEdited || ((currentState.placeType ?? null) === null && (afterState.placeType ?? null) !== null)`, reset `clonedPreState.placeType = null`, `clonedPreState.dealtStreetLife = Object.freeze([])`, `clonedPreState.ambienceDeck = Object.freeze([])`, `clonedPreState.lastTurnAmbience = Object.freeze([])`.
   - `clampPairedRelocation` (`:6215-6240`): override `placeType: effectivePreState.placeType ?? null, placeTypeExplicitNone: false, placeTypeInvalid: false` on the clamped plan passed to the second `SceneGate.evaluate`.
   - Pre-Director turn deal (before `baseDirectorOptions` at `:5876`): when `!inFlashback && ambienceCadence !== AmbienceCadence.Off && effectivePreState.placeType !== null && streetLifePools.length > 0`, call `StreetLifeDealer.dealTurn(...)` with `this.#worldDefaults.turnDealCount` and `this.#random`; pass `streetLifePools`, `ambienceCadence`, `turnAmbienceStrokes` on `baseDirectorOptions` (reused automatically by `director_gate_replan`).
   - Post-Gate opening deal & continuation state (after final `gateResult`, before `gatedPlan` / `nextState` at `:6315`):
     - Compute `nextPlaceType`, `openingDealt`, `effectiveTurnAmbience`, `nextDeck`, `nextLastTurn`, `ambienceGuard`:
       - Flashback: `nextPlaceType = null`, empty arrays, `ambienceGuard = 'flashback'`.
       - `AmbienceCadence.Off`: `nextPlaceType = null`, empty arrays, `ambienceGuard = 'disabled'`.
       - `gateResult.nextPlaceType === null`: `nextPlaceType = null`, empty arrays, `ambienceGuard = 'no_pool'`.
       - Opening/move/first-set/place-change (`gateResult.sceneChanged || locationChanged || effectivePreState.placeType === null || gateResult.nextPlaceType !== effectivePreState.placeType`): run `StreetLifeDealer.dealOpening(...)` with `openingDealCount`; `effectiveTurnAmbience = Object.freeze([])`; if `opening.guardReason === SettingMismatch || opening.guardReason === NoPool`, clear `nextPlaceType = null` (so a mis-tagged pool never locks the scene on Turn 2+), else keep `nextPlaceType = gateResult.nextPlaceType`; set `openingDealt = opening.dealt`, `nextDeck = opening.remainingDeck`, `nextLastTurn = opening.dealt`, `ambienceGuard = opening.guardReason`.
       - Continuing same scene & `placeType`: re-check `postGuard = StreetLifeDealer.evaluateGuard(...)`; if `postGuard === 'ok' && turnDeal !== null && turnDeal.guardReason === 'ok'`, set `nextPlaceType = gateResult.nextPlaceType`, `openingDealt = []`, `effectiveTurnAmbience = turnDeal.dealt`, `nextDeck = turnDeal.remainingDeck`, `nextLastTurn = turnDeal.dealt`, `ambienceGuard = 'ok'`; else if `postGuard === SettingMismatch || postGuard === NoPool`, clear `nextPlaceType = null`, empty arrays, `ambienceGuard = postGuard`; else (`EmptyScene` etc.) keep `nextPlaceType = gateResult.nextPlaceType`, `openingDealt = []`, `effectiveTurnAmbience = []`, `nextDeck = effectivePreState.ambienceDeck ?? []`, `nextLastTurn = effectivePreState.lastTurnAmbience ?? []`, `ambienceGuard = postGuard !== 'ok' ? postGuard : (turnDeal?.guardReason ?? 'no_pool')`.
   - `#buildNarratorDirection` (`:3744`): accept `openingAmbienceStrokes = []` (passed `openingDealt` live at `:6542` and `storedPlan?.dealtStreetLife ?? []` on `regenerateBeat` at `:1374`); append ambient details block when non-empty WITHOUT setting `addsWorldEvent = true`.
   - Store `placeType: nextPlaceType`, `dealtStreetLife: openingDealt`, `turnAmbience: effectiveTurnAmbience`, `ambienceGuard` on `gatedPlan`; store `placeType: nextPlaceType`, `dealtStreetLife`, `ambienceDeck: nextDeck`, `lastTurnAmbience: nextLastTurn` on `nextState`.
   - `loggedScene` (main turn `:6354`): add `placeType: nextState.placeType`, `ambienceGuard`, `dealtStreetLife: openingDealt.length > 0 ? openingDealt : effectiveTurnAmbience`.
   - `regenerateBeat` (`:1142`): null-guard `directorPlan`: `placeType: nextState.placeType ?? directorPlan?.placeType ?? null`, `ambienceGuard: directorPlan?.ambienceGuard ?? null`, `dealtStreetLife` from `directorPlan?.dealtStreetLife` (if non-empty) else `directorPlan?.turnAmbience ?? []`.

6. **Edit: `src/openrouter/ReplyLog.mjs` & `src/openrouter/ReplyLogReader.mjs`**
   - Update `ReplyLog.appendTurn` JSDoc/handling to accept optional `placeType`, `ambienceGuard`, `dealtStreetLife` on `scene`.
   - Update `ReplyLogReader` turn header formatting (`:715-734`) to append ` | place=${scene.placeType}` when `typeof scene.placeType === 'string' && scene.placeType.length > 0`.

### Breaking Tests (Task 2)
- Update existing `tests/turn-engine-reply-log.test.mjs:569` `playTurnRecord.scene` expectation to include `placeType: null`, `ambienceGuard: 'no_pool'`, `dealtStreetLife: []`.
- **New `tests/street-life-dealer.test.mjs`:** `matchPool`, `evaluateGuard` (all guard reasons, unknown `setting === null` passes), `dealOpening` (5 of 9, whole pool if <5, no repeats, deterministic with injected `random`), `dealTurn` (2 unseen per turn, prunes edited/deleted strokes, reshuffle places `lastTurnStrokes` at back -> zero consecutive-turn repeats across 6+ turns), unknown/symbol option keys throw `TypeError`.
- **`tests/solo-engine.test.mjs` (real-shape *Everyday Ecstasy* multi-turn office fixture):**
  - Modeled on `#152`–`#162` (`Softward Inc., Frost's office`, `Private`, `Sparse`, `Indoors`, custom 9-stroke `Office` pool, `AmbienceCadence.Steady`, `ContentCeiling.ExplicitOpen`):
    - Turn 1 (scene open, `<place>Office</place>`): deals 5 opening strokes to Narrator stage note, stores 4 remaining in `ambienceDeck`; `ExplicitOpen` keeps `style=explicit` unclamped and sends world-driven explicit rule to Director & Narrator.
    - Turns 2–5 (same scene, `<place>` omitted or `<place></place>`): each turn deals 2 fresh unseen strokes to Director with Solo `Steady` guidance, Narrator does NOT get raw opening strokes again, zero stroke repeats between consecutive turns even across Turn 4 reshuffle.
    - Turn 6 (`deleteLastTurnPair` rollback + replay): restores exact pre-turn `ambienceDeck` and `lastTurnAmbience`.
    - Setting mismatch (`outdoors` pool tagged indoors): clears `nextPlaceType = null` so Turn 2 can cleanly self-correct to `<place>Office</place>` without `environment_change_blocked`.
    - `Empty` scene: suppresses dealing, preserves `nextPlaceType`, `ambienceDeck`, `lastTurnAmbience`, logs empty `turnAmbience` / `dealtStreetLife`, and resumes dealing when scene becomes `Sparse`.
    - `AmbienceCadence.Off`: omits `<place>` from Director prompt and deals nothing.
- **`tests/engine.test.mjs` (Ensemble + `ExplicitOpen` + `CharacterBrain` + `regenerateLastTurn` + `clampPairedRelocation`):**
  - Ensemble `Steady` turn with pure cast dialogue (`<narrator size="beat"/>` empty): verifies Ensemble `Steady` prompt forbids filling `<narrator/>` solely for ambience, and Narrator stays skipped (`composer` call count 0).
  - Ensemble `CharacterBrain` receives `ContentCeiling.ExplicitOpen` prose line; `Explicit` style is not clamped to `Emotional`.
  - `clampPairedRelocation` overrides aborted destination's `<place>` so destination pool is never dealt.
  - `regenerateLastTurn` after `updateCampaign` location edit, setting edit, or active pool removal clears `clonedPreState.placeType` and allows Director to set new `<place>`.
  - `Director` parses raw pool label before stripping `(indoors)`/`(outdoors)`, treats `<place></place>` as missing (not invalid), and splices `<place>` right after `<setting>`.
- **`tests/story-drive-stage3-engine.test.mjs` & `tests/rp22-hygiene.test.mjs`:** `SceneGate.evaluate` unknown/symbol option key `TypeError`; `<place>` accepted on scene/location change, blocked on clock/arrival/fact, invalid label rejected (`invalid_place_type`), explicit `none` accepted on move and blocked mid-scene; player scene header clears `placeType` & deck.
- **`tests/beat-regenerate.test.mjs`:** single-beat regenerate of opening turn preserves `dealtStreetLife` from stored plan; single-beat regenerate of turn 2 does NOT inject opening strokes; null `directorPlan` guard does not throw.
- **`tests/flashback-engine.test.mjs`:** flashbacks hide `<place>`, deal nothing, and preserve suspended scene's `placeType`/`ambienceDeck` on flashback exit.
- **`tests/reply-log.test.mjs` & `tests/reply-log-reader.test.mjs`:** `scene.placeType` / `ambienceGuard` / `dealtStreetLife` round-trip and formatted display.

---

## Task 3 — HTTP API & Frontend UI (`Router`, `WorldsApi`, Builder, `CampaignModal`, `WorldsApp`, CSS)

**Goal:** Expose `Explicit (world-driven)`, `AmbienceCadence`, and campaign `Street life` pools cleanly over HTTP and in Builder + Campaign Window with full `ModalLayer`/`ConfirmModal` stacking safety, phone-first token-only CSS, and live scratch-DB browser verification.

### Exact files & changes

1. **Edit: `src/http/Router.mjs`**
   - `GET /api/protocol/world-defaults` (`:1936`): return `{ sets: this.#worldDefaults.list(), openingDealCount: this.#worldDefaults.openingDealCount, turnDealCount: this.#worldDefaults.turnDealCount }`.
   - `CampaignCreateKeys` (`:309`): add `ambienceCadence`, `streetLifePools`.
   - `PATCH /api/campaigns/:id` (`:2376`): call `this.#requireIdleCampaign(campaignId)` when `body.streetLifePools !== undefined || body.ambienceCadence !== undefined` (beside existing `sceneState` / `encounterNpcPresence` guard).
   - `POST /api/campaigns/:id/world-defaults` (`:4901`): call `this.#requireIdleCampaign(campaignId)`; return `store.copyWorldDefaults(campaignId)` (`{ copied, skippedWorldDefaultHeadings, poolsCopied, campaign }`).

2. **Edit: `public/api.mjs`**
   - Update JSDoc/forwarding on `createCampaign`, `createCampaignFromWizard`, `updateCampaign`, `getWorldDefaultSets`, `copyWorldDefaults` for `ambienceCadence`, `streetLifePools`, and `explicit_open`.

3. **Edit: `public/components/BuilderDraftState.mjs` & `public/components/BuilderScenarioSection.mjs`**
   - `BuilderDraftState.mjs`:
     - Add `ExplicitOpen: 'explicit_open'` to public `static ContentCeiling` / `static ContentCeilingOptions` (`'Explicit (world-driven)'`) and `#Sets.ContentCeiling`.
     - Add public `static AmbienceCadence` / `static AmbienceCadenceOptions` (`Off`, `Occasional`, `Steady`, default `'occasional'`) and `#Sets.AmbienceCadence`.
     - Include `ambienceCadence: 'occasional'` in `createEmptyDraft().scenario`, normalize in `normalizeDraft`, and include `ambienceCadence` in the wizard launch payload (`:2034`).
   - `BuilderScenarioSection.mjs`:
     - Render 4th `Explicit (world-driven)` option in Content ceiling select (`:552`).
     - Hoist `worldGrid` outside `if (typeof this.#api.getWorldDefaultSets === 'function')` (`:318`) so `Ambience` cadence select + hint render cleanly even on bare mounts without `getWorldDefaultSets` while `World default` stays gated on `getWorldDefaultSets`.

4. **Edit: `public/components/CampaignModal.mjs` & `public/app.mjs` & `public/styles.css`**
   - `CampaignModal.mjs`:
     - Accept optional `onRequestConfirm` and `isConfirmOpen` callbacks in constructor options (default `null`); validate allowed keys + zero symbol keys (`Reflect.ownKeys` -> `TypeError`) on constructor `options` and `open(options)`.
     - Migrate mount/unmount from `this.#modalRoot.replaceChildren(...)` to `ModalLayer.mount` / `ModalLayer.unmount` (matching `CharacterModal` / `ConfirmModal`), guarding `Escape` and backdrop dismiss on `!this.#isConfirmOpen?.()`.
     - Add `ExplicitOpen` (`'Explicit (world-driven)'`) to `#ContentCeiling` / `#ContentCeilingOptions`.
     - Place `Ambience` cadence select (`Off` / `Occasional` / `Steady`) and the phone-first **Street life** section **after `proseSampleInput`** (so `styleIndex + 1 === proseGrid` and `styleIndex + 2 === proseSampleInput` stay intact when `loadWorldDefaults === null` — `tests/ui.test.mjs:25551-25552`), rendered independently of `loadWorldDefaults !== null`.
     - **Street life** section details:
       - Draft state holds `streetLifePools` (array of `{ label, setting, linesText }`) and `poolsCustomized: false`.
       - In Create mode, switching `World default` when `!state.poolsCustomized` swaps draft `streetLifePools` to the chosen set's `pools` (guarding `Array.isArray(set?.pools)`), or `[]` when `None`.
       - Editing/adding/removing a pool sets `state.poolsCustomized = true`.
       - Each pool card: required `Place name` input, `Setting` select (`Indoors` / `Outdoors`), required multiline `Strokes (one per line)` textarea, `Remove` button.
       - `+ Add place type` button; `Reset to default` button (shown only when `worldDefault` has pools AND `this.#onRequestConfirm !== null`; calls `onRequestConfirm` with `confirmLabel: 'Reset pools'`, `busyLabel: 'Resetting...'`, replaces draft pools with selected set's pools and resets `poolsCustomized = false`).
       - Copy button (`Copy defaults into this campaign`): updates draft `streetLifePools` when `Number.isInteger(result.poolsCopied) && result.poolsCopied > 0`; appends the copied-pools sentence ONLY when `poolsCopied > 0` (keeping existing notice wording exact when `poolsCopied` is `0` or omitted).
       - Submit payload: includes `ambienceCadence`; in Edit mode includes parsed `streetLifePools`; in Create mode includes `streetLifePools` ONLY when `state.poolsCustomized === true || parsedPools.length > 0` (omitting `streetLifePools` when `!state.poolsCustomized && parsedPools.length === 0` so server-side `worldDefault` pool copying is never overwritten with `[]`). Client-side validation shows clear error on blank pool label or zero non-empty lines.
   - `public/app.mjs` (`:845, 880`):
     - Pass `onRequestConfirm` and `isConfirmOpen` to `CampaignModal` constructor.
     - Inside `onCopyWorldDefaults` (`:880`), call `if (result && result.campaign) { this.#applyUpdatedCampaign(result.campaign); }` so `WorldsApp` state stays synced even if the modal is closed without saving.
   - `public/styles.css`:
     - Add token-only phone-first styles for `.street-life-section`, `.street-life-pool-card`, `.street-life-pool-header`, `.street-life-actions` (zero raw colors, zero inline styles, clean stacking at 390px and side-by-side header row on desktop).

### Breaking Tests & Verification (Task 3)
- Update existing `tests/ui.test.mjs:31033` `RefusalRoutingUiSuite.ContentCeilingLabels` to include `'Explicit (world-driven)'`.
- `tests/http.test.mjs`:
  - `GET /api/protocol/world-defaults` returns `openingDealCount: 5`, `turnDealCount: 2`, and 14 pools across 3 sets.
  - `POST /api/campaigns`, `POST /api/campaigns/from-wizard`, `PATCH /api/campaigns/:id` accept `explicit_open`, `ambienceCadence`, `streetLifePools`, and return 400 on invalid cadence/pools (`none`, duplicate labels, forbidden `<`/`>`, unknown keys).
  - `PATCH /api/campaigns/:id` with `streetLifePools`/`ambienceCadence` and `POST /api/campaigns/:id/world-defaults` return `409` when campaign has an active turn (`#requireIdleCampaign`).
  - `POST /api/campaigns/:id/world-defaults` returns `{ copied, skippedWorldDefaultHeadings, poolsCopied, campaign }` and returns `poolsCopied: 0` when pools already exist.
- `tests/builder-ui.test.mjs`: 4th `Explicit (world-driven)` option, `Ambience` cadence select (including bare mount without `getWorldDefaultSets`), draft save/reload round-trip, wizard launch payload includes `ambienceCadence` and `explicit_open`.
- `tests/ui.test.mjs`:
  - `CampaignModal`: 4th ceiling, `Ambience` select, Create-mode World default switch swaps pools cleanly (`Fantasy` -> `Modern day` saves Modern Day pools; Create without loaded `.pools` omits `streetLifePools` so server copies defaults), editing a pool sets `poolsCustomized`, `+ Add place type`, `Remove`, `Reset to default` opens `ConfirmModal` stacked via `ModalLayer` where `Escape` closes only `ConfirmModal` without wiping `CampaignModal`, `Copy defaults` updates modal pools AND `WorldsApp` cached campaign even if modal is closed without Save, unknown/symbol option keys throw `TypeError`, works cleanly when `loadWorldDefaults` is omitted or mock sets lack `.pools`, zero inline `style` attributes and zero raw colors.
- **Browser check (Task 3, scratch DB copy):** Start server against a temp copy of DB (no live DB mutation), verify `CampaignModal` Street life editor, `Reset to default` `ConfirmModal` + `Escape`, `Ambience` select, and `Explicit (world-driven)` at Desktop (`1280x800`) and Phone (`390x844`) with zero console errors and zero horizontal overflow.

---

## Corrections After Adversarial Plan Review (`Gemini Carbon (High)`, 2026-12-26)

1. **Blocker 1:** Added 12th schema-version-pinned suite (`tests/relationship-tree-store.test.mjs:48, 797`) and 4 pinned assertions in `tests/store.test.mjs` (`NewerVersionSql`/`Pattern` -> `31`/`(30)`, `ExpectedContentCeilingLabels` adding `ExplicitOpen`, `buildSceneState` adding the 4 new scene fields) and `tests/world-defaults.test.mjs:471` (`copyWorldDefaults` expectation).
2. **Blocker 2:** Added `tests/turn-engine-reply-log.test.mjs:569` to Task 2; scoped `effectiveTurnAmbience` strictly to continuing turns with `ambienceGuard === 'ok'` so scene moves or suppressed turns never log stale pre-dealt strokes; null-guarded `directorPlan` in `regenerateBeat`.
3. **Blocker 3 (spec amended):** Cleared `nextPlaceType = null` on `SettingMismatch` and `NoPool` post-gate so a mis-tagged outdoor pool in an indoor scene never permanently locks out valid `<place>` tags on later turns (while `EmptyScene` keeps `nextPlaceType`).
4. **Blocker 4:** Placed `Ambience` + `Street life` after `proseSampleInput` in `CampaignModal` (keeping `tests/ui.test.mjs:25551-25552` green), updated `RefusalRoutingUiSuite.ContentCeilingLabels` (`:31033`), and emitted the copied-pools notice only when `poolsCopied > 0` (keeping `WorldDefaultWindowUiSuite` `:51086, :51151` green).
5. **Medium 5–8:** Fixed `SchemaUpgrades.hasColumn` and public `BuilderDraftState` static names; omitted empty uncustomized `streetLifePools` in Create mode so server-side pool copy is never clobbered; enforced `Reflect.ownKeys` `TypeError` in `WorldDefaults.normalizePools` and `CampaignModal` constructor/open; specified `Director.planTurn` entry validation and `TurnEngine` `SettingField`/`settingEdited`; hoisted `worldGrid` in `BuilderScenarioSection` and gated `Reset to default` on `onRequestConfirm !== null`.
6. **Low 9:** Added explicit `resetCampaignToTurnOne` assertion and explicit ledger-sync + mandatory serial cross-suite verification steps below.

---

## Execution, Ledger Sync & Serial Verification Rule

For every task (one task at a time, never back-to-back without operator commit):
1. Implementer runs `node .agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed` and eliminates every hit before reporting back.
2. Orchestrator re-runs `audit-js-diff.mjs`, inspects `git diff` line by line, and runs the task's target suites plus mandatory serial sibling suites (`tests/http.test.mjs`, `tests/book-pass.test.mjs`, `tests/stage5-hooks-lorebook-engine.test.mjs`, `tests/ui.test.mjs`) **one file at a time** under `NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/<file>`.
3. Dispatch `Gemini Carbon (High)` adversarial review; resolve any Medium+ findings via operator-approved fix round + scoped re-review.
4. Update `docs/RP-TUNING-LEDGER.md`, `docs/GAMEPLAY-FINDINGS-LEDGER.md` (`GF-41`, `GF-60`), `docs/MAJOR-TASKS-LEDGER.md`, and this plan's task status on every state change before handing off.
5. Hand off to operator with `"Commit-ready."` or `"NOT commit-ready: ..."` and wait for commit before proposing the next task.
