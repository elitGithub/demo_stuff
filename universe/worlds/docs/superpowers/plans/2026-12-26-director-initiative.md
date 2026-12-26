# Director initiative and in-world momentum: implementation plan

Status: Draft 2 (2026-12-26), after mandatory `Gemini Carbon (High)` adversarial plan review (1 Blocking, 2 Medium, 3 Low folded in; all seams verified against working tree). **Approved by operator 2026-12-26 ("Begin"). Task 1 Done** (`510cf58`; `Gemini Carbon (High)` Fix Round 1 scoped re-review clean `0H/0M/0L/0N`); **Task 2 Commit-Ready** (`Gemini Neon (Medium)` implementer; `audit-js-diff.mjs` 0 hits across 5 files; 7/7 serial suites green; `Gemini Neon (High)` adversarial code review approved as fallback after `Carbon` 429 quota: `0H/0M/2L/1N`, 0 functional defects, 0 code-law hits; 2 test-rigor Lows + 1 Nit dropped; visual browser check deferred to operator playtest).
Design: `docs/superpowers/specs/2026-12-26-director-initiative-design.md` (Draft 2, approved by operator 2026-12-26: "Go").
Tracked as: `GF-60` in `docs/GAMEPLAY-FINDINGS-LEDGER.md` and `RP #42` ("Director momentum & in-world initiative") in `docs/RP-TUNING-LEDGER.md`.

## Shared invariants and code laws

- **No database access without the operator's approval:** no queries, no tinker, no migrations, no database CLI, and no ad-hoc inline scripts (`node -e`, `php -r`, `python -c`) that bootstrap app configs, stores, or servers. All runtime debugging must go through isolated test files (`node --test`) using explicit temp or in-memory databases; carry this ban verbatim into every implementer brief. Never read or copy live `local/worlds.sqlite` or `.env`.
- Code first, then tests that try to break it. Isolated databases only (in-memory SQLite or temp directory cleaned in `finally`).
- One declaration per file; TitleCase enum cases with `label()`, `isValid()`, `fromName()`, `Default`, `AllValues`; tag-only docblocks (`@param` with `[optional]` brackets, `@returns`, `@throws`) on every touched class method and function (including inline test/UI callbacks and helpers); braces always; no magic strings/numbers; no single-letter or `_` throwaway names; no single-caller private helpers; no unused symbols.
- `PlainObjectCheck` vs. `TypeError` law (`universe/worlds/AGENTS.md`): validate plain objects and unknown option keys in `DirectorInitiativeGuidance` with explicit `TypeError` (strict prototype check `Object.getPrototypeOf(options) === Object.prototype || Object.getPrototypeOf(options) === null` and allowed-key loop).
- Run `.agents/skills/code-law-audit/scripts/audit-js-diff.mjs` (0 hits inside `universe/worlds/`) before reporting back.
- Run target and sibling test suites serially, one file at a time, under:
  `NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/<file>`
- Ledger sync: update `docs/GAMEPLAY-FINDINGS-LEDGER.md`, `docs/RP-TUNING-LEDGER.md`, and this plan file on every state change (task start, review findings, fix rounds, completion).

---

## Task 1 — `DirectorInitiative` enum, schema v30, `SqliteStore`, `Router`, `DirectorInitiativeGuidance`, and `Director` prompts

### Files to create

1. **`universe/worlds/src/store/enums/DirectorInitiative.mjs`**
   - Mirror `src/store/enums/ContentCeiling.mjs`:
     - Cases: `WaitForPlayer: 'wait_for_player'`, `Balanced: 'balanced'`, `PullThePlot: 'pull_the_plot'`.
     - `Default: 'balanced'`.
     - `AllValues: Object.freeze(['wait_for_player', 'balanced', 'pull_the_plot'])`.
     - `Settings`: `StringType`, `UnknownMessage: 'Unknown DirectorInitiative: '`, `Labels: Object.freeze({ WaitForPlayer: 'Wait for player', Balanced: 'Balanced', PullThePlot: 'Pull the plot' })`.
     - Methods: `isValid(value)`, `label(value)` (throws `RangeError`), `fromName(text)` (delegates to `EnumNames.find`).

2. **`universe/worlds/src/engine/DirectorInitiativeGuidance.mjs`**
   - Frozen `Settings`:
     - `EnsembleRules`: frozen map keyed by `DirectorInitiative.WaitForPlayer`, `DirectorInitiative.Balanced`, `DirectorInitiative.PullThePlot` with the exact T6 Ensemble strings from `docs/superpowers/specs/2026-12-26-director-initiative-design.md` Section 4.3.
     - `SoloRules`: frozen map keyed by the same three values with the exact T6 Solo strings from Section 4.3 (zero `OPEN THREADS` mentions).
     - `AllowedOptionKeys: Object.freeze(['isSolo'])`, `Types`, `Messages` (`InvalidOptions`, `UnknownOptionPrefix`, `InvalidIsSolo`, `InvalidInitiative`).
   - No single-caller private helpers: inline both `directorInitiative` resolution and strict `options` validation directly inside `static directorLines(directorInitiative, options = {})`:
     - Docblock: `@param {string | null | undefined} directorInitiative`, `@param {{isSolo?: boolean}} [options]`, `@returns {readonly string[]}`, `@throws {TypeError | RangeError}`.
     - Resolve `directorInitiative`: `null`/`undefined` -> `DirectorInitiative.Default`; `!DirectorInitiative.isValid(directorInitiative)` -> throw `RangeError`.
     - Validate `options`: require `typeof options === 'object' && options !== null && !Array.isArray(options)` with `Object.getPrototypeOf(options) === Object.prototype || Object.getPrototypeOf(options) === null` else `TypeError`; reject any key not in `AllowedOptionKeys` with `TypeError`; validate `isSolo` (default `false`) is boolean else `TypeError`.
     - Return `Object.freeze([ruleTable[resolvedInitiative]])`.
   - Freeze the class with `static { Object.freeze(this); }`.

### Files to modify

1. **`universe/worlds/src/store/schema.sql`**
   - In `campaigns` table (after `refusal_policy` at line 24):
     `director_initiative TEXT NOT NULL DEFAULT 'balanced' CHECK (director_initiative IN ('wait_for_player', 'balanced', 'pull_the_plot')),`

2. **`universe/worlds/src/store/SchemaUpgrades.mjs`**
   - Bump `static Latest = 30;` (line 23).
   - Add Settings constants:
     - `DirectorInitiativeColumn: 'director_initiative'`
     - `AddDirectorInitiativeSql: "ALTER TABLE campaigns ADD COLUMN director_initiative TEXT NOT NULL DEFAULT 'balanced' CHECK (director_initiative IN ('wait_for_player', 'balanced', 'pull_the_plot'))"`
   - Append step 30 to `SchemaUpgrades.#Steps` after version 29 (line 2401), guarded with `SchemaUpgrades.hasTable(db, settings.CampaignsTable) && !SchemaUpgrades.hasColumn(db, settings.CampaignsTable, settings.DirectorInitiativeColumn)`. Does not bump `local_change_seq`.

3. **`universe/worlds/src/store/SqliteStore.mjs`**
   - Import `DirectorInitiative` from `./enums/DirectorInitiative.mjs`.
   - `Settings.ProseKeys` (line 177): add `DirectorInitiative: 'directorInitiative'`.
   - `Settings.ProseDefaults` (line 185): add `directorInitiative: DirectorInitiative.Default`.
   - `Settings.ProseMessages` (line 193): add `DirectorInitiativeInvalid: 'directorInitiative must be a valid DirectorInitiative.'`.
   - `Settings.WizardAllowedKeys` (around line 273) and `Settings.WizardCampaignFields` (around line 403): add `'directorInitiative'`.
   - `Settings.InsertCampaignSql` (lines 880–886): add `director_initiative` column right after `refusal_policy` and insert its `?` placeholder **before `NULL`** (12 `?`s before `NULL`, 16 `?`s after `NULL`).
   - `Settings.UpdateCampaignSql` (lines 915–922): add `director_initiative = ?` right after `refusal_policy = ?`.
   - `createCampaign` (lines 1719–1727, 1816–1845): destructure `directorInitiative` from `this.#validateProseSettings(...)` and pass it immediately after `refusalPolicy` in `InsertCampaignSql.run(...)`.
   - `updateCampaign` (lines 1985–2015, 2051–2059, 2140–2167): add `SqliteStore.Settings.ProseKeys.DirectorInitiative` to `allowedKeys`, destructure `directorInitiative` from `this.#validateProseSettings(patch, existing)`, and pass it immediately after `refusalPolicy` in `UpdateCampaignSql.run(...)`.
   - `#validateProseSettings(input, fallback)` (lines 10760–10802): validate `directorInitiative` with `DirectorInitiative.isValid(directorInitiative)` -> throw `RangeError(settings.ProseMessages.DirectorInitiativeInvalid)`; return `directorInitiative`; update `@param` and `@returns` docblock tags.
   - `#mapCampaign(row, defaultSettings)` (line 10822): add `directorInitiative: row.director_initiative`.

4. **`universe/worlds/src/http/Router.mjs`**
   - Add `SqliteStore.Settings.ProseKeys.DirectorInitiative` to `Router.#Solo.CampaignCreateKeys` (line 319, right after `RefusalPolicy`).

5. **`universe/worlds/src/engine/Director.mjs`**
   - Import `DirectorInitiativeGuidance` from `./DirectorInitiativeGuidance.mjs`.
   - Update `Settings.TurnSizeRuleBody` (line 220) to exact T1 text from Design Section 4.3.
   - Update `Settings.BriefRule` (line 221) opening sentence to exact T2 text from Design Section 4.3 (keep remainder word for word).
   - Update `Settings.DoorwaySceneRule` (line 224) to exact T5 text from Design Section 4.3.
   - Update `Settings.SceneWantRules[0]` (line 310) to exact T4 text from Design Section 4.3.
   - Update Solo Rule 2 (line 1126) final `"Otherwise, do not invent unprompted external arrivals."` clause to exact T3 Solo text from Design Section 4.3 (no `OPEN THREADS`).
   - Update Ensemble Rule 4 (line 1379) final `"Otherwise, NEVER invent unprompted named cast arrivals..."` sentence to exact T3 Ensemble text from Design Section 4.3.
   - In `buildAttemptRequest` (line 1116): call `const initiativeGuidanceLines = DirectorInitiativeGuidance.directorLines(campaign.directorInitiative, { isSolo });`.
   - Spread `...initiativeGuidanceLines` immediately after `settings.DoorwaySceneRule` and before `settings.AntiLoopRule` in both Solo (line 1168) and Ensemble (line 1433) system prompt arrays.
   - `Director.planTurn` (`Director.mjs:688`) types `campaign` as `object`; verify docblock tags stay compliant with `audit-js-diff.mjs`.

### Tests to update and add in Task 1

1. **Schema v29 -> v30 pin updates across all 12 test files:**
   - `tests/store.test.mjs`: lines `2044` (`LatestVersion: 30`), `2045` (`Steps` append `30`), `9389`, `9512`, `9965`, `10881`, `11865`, `12202`, `13652`, `13962`, `14303`, `14747` (`30`), `14748` (`PRAGMA user_version = 31`), `14749` (`/Database schema version 31 is newer than this app supports \(30\)\./`), `15052` (test title `30`).
   - `tests/stage5-hooks-lorebook-core.test.mjs:25` (`30`)
   - `tests/world-defaults.test.mjs:69` (`30`)
   - `tests/scene-images-store.test.mjs:74` (`30`)
   - `tests/flashback-store.test.mjs:38` (`30`)
   - `tests/world-state-store.test.mjs:41` (`30`)
   - `tests/library-store.test.mjs:36` (`30`)
   - `tests/relational-knowledge.test.mjs:64` (`30`)
   - `tests/builder-drafts-store.test.mjs:24` (`30`)
   - `tests/relationship-tree-store.test.mjs:48` (`30`)
   - `tests/solo-store.test.mjs:26` (`30`)
   - `tests/story-drive-stage4-core.test.mjs:26` (`30`)
2. **Existing Director prompt pin updates:**
   - `tests/engine.test.mjs:784-785` (`SizeRuleBody`, `BriefRule`) and `:4962` (Ensemble Rule 4 text).
   - `tests/solo-engine.test.mjs:5632` (`NoExternalArrivalFragment` -> updated Solo Rule 2 clause).
3. **New breaking tests in Task 1:**
   - **Store (`tests/store.test.mjs`):**
     - `v29 -> v30` upgrade test (creates real campaign rows, drops `director_initiative`, sets `PRAGMA user_version = 29`, reopens `SqliteStore`): asserts schema version `30`, existing campaign reads `directorInitiative === DirectorInitiative.Balanced`, and `local_change_seq` is unchanged.
     - CRUD + Wizard round-trip (`createCampaign`, `updateCampaign`, `createCampaignFromWizard`) for all 3 `DirectorInitiative` values, plus `resetCampaignToTurnOne` preserving `directorInitiative`.
     - Reject invalid `directorInitiative` (misspelled string, number, null, empty string) with `RangeError` across create, update, and wizard without bumping `local_change_seq`.
     - `DirectorInitiative` enum tests (`isValid`, `label`, `fromName`, unknown throws `RangeError`).
   - **HTTP (`tests/http.test.mjs`):**
     - `POST /api/campaigns`, `POST /api/campaigns/from-wizard`, and `PATCH /api/campaigns/:id` persist and return `directorInitiative` (defaults to `'balanced'` when omitted; returns `400` on invalid value without mutating stored value).
   - **Engine (`tests/engine.test.mjs` & `tests/solo-engine.test.mjs`):**
     - `DirectorInitiativeGuidance.directorLines` tests: all 3 tiers for both Ensemble and Solo; `null`/`undefined` defaults to `Balanced`; invalid enum throws `RangeError`; non-plain options (`null`, array, `new Date()`) and unknown option keys throw `TypeError`; Solo lines contain zero `OPEN THREADS` mentions.
     - **Real-shape *Echoes of Eldoria* regression fixture** (`tests/engine.test.mjs`): multi-cast campaign shaped from *Echoes of Eldoria* `#100`/`#103`/`#115` (Frost + Seraphina + Faye + Artemis, `OPEN THREADS` including Dorn's relief patrol and sheepfold courier, `CHARACTER WANTS`, `encounterRoll.triggered: false`) verifying:
       1. Under `pull_the_plot`, `balanced`, and `wait_for_player`, the Director system prompt carries the exact tier guidance between `DoorwaySceneRule` and `AntiLoopRule` with zero `"Lead the way"` bridge-beat contradiction in `balanced`/`pull_the_plot`.
       2. A real-shape `"Lead the way to that sheep-run, Artemis."` turn tested for **both** `SceneGate`-compatible transition shapes:
          - **(a)** `<scene changed="yes">The Sheep-Run Past the Old Lime Kiln | day 2 | Morning | private</scene>` (same time-of-day, no `<time>`) passes `TurnEngine` + `SceneGate` with 0 replans and no relocation clamp.
          - **(b)** `<scene changed="yes">The Sheep-Run Past the Old Lime Kiln | day 2 | Noon | private</scene>` paired with `<time cause="story">ride out to the sheep-run</time>` (1-step `Morning` -> `Noon`, reason free of `SleepOrLongSkipPattern` words like `"travel"`) passes `TurnEngine` + `SceneGate` with 0 replans, advances the clock to `Noon`, and commits the new scene.
       3. Updating `directorInitiative` via `store.updateCampaign` before `engine.regenerateLastTurn` immediately sends the updated tier to `Director.planTurn`, and `deleteLastTurnPair` preserves `campaign.directorInitiative`.
     - **Solo parity (`tests/solo-engine.test.mjs`):** verifies all 3 tiers in Solo Director system prompt, zero `OPEN THREADS` text, and `SceneGate` acceptance of `<scene changed="yes">` with same time-of-day on `"Lead the way"`.

### Task 1 verification commands (serial, one file at a time)
1. `node .agents/skills/code-law-audit/scripts/audit-js-diff.mjs` (0 hits in `universe/worlds/`).
2. `NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/<file>` for:
   - `tests/store.test.mjs`
   - `tests/http.test.mjs`
   - `tests/engine.test.mjs`
   - `tests/solo-engine.test.mjs`
   - `tests/rp22-hygiene.test.mjs`
   - `tests/story-drive-stage3-engine.test.mjs`
   - `tests/story-drive-stage4-core.test.mjs`
   - `tests/stage5-hooks-lorebook-core.test.mjs`
   - `tests/stage5-hooks-lorebook-engine.test.mjs`
   - `tests/book-pass.test.mjs`
   - `tests/ui.test.mjs`
   - `tests/world-defaults.test.mjs`
   - `tests/campaign-reset.test.mjs`
   - `tests/scene-images-store.test.mjs`
   - `tests/flashback-store.test.mjs`
   - `tests/world-state-store.test.mjs`
   - `tests/library-store.test.mjs`
   - `tests/relational-knowledge.test.mjs`
   - `tests/builder-drafts-store.test.mjs`
   - `tests/relationship-tree-store.test.mjs`
   - `tests/solo-store.test.mjs`

---

## Task 2 — UI controls (`BuilderDraftState`, `BuilderScenarioSection`, `CampaignModal`) and UI tests

### Files to modify

1. **`universe/worlds/public/components/BuilderDraftState.mjs`**
   - Add `static DirectorInitiative = Object.freeze({ WaitForPlayer: 'wait_for_player', Balanced: 'balanced', PullThePlot: 'pull_the_plot' });`.
   - Add `static DirectorInitiativeOptions` with individually frozen entries referencing `BuilderDraftState.DirectorInitiative.*` (matching `ContentCeilingOptions` / `RefusalPolicyOptions` at lines 88–94):
     ```js
     static DirectorInitiativeOptions = Object.freeze([
       Object.freeze({ value: BuilderDraftState.DirectorInitiative.WaitForPlayer, label: 'Wait for player' }),
       Object.freeze({ value: BuilderDraftState.DirectorInitiative.Balanced, label: 'Balanced' }),
       Object.freeze({ value: BuilderDraftState.DirectorInitiative.PullThePlot, label: 'Pull the plot' }),
     ]);
     ```
   - Add `DirectorInitiative: new Set(Object.values(BuilderDraftState.DirectorInitiative))` to `#Sets` (lines 494–501).
   - In `createEmptyDraft()` (line 707): add `directorInitiative: BuilderDraftState.DirectorInitiative.Balanced`.
   - In `normalizeDraft()` (line 866): add `directorInitiative: sets.DirectorInitiative.has(src.directorInitiative) ? src.directorInitiative : BuilderDraftState.DirectorInitiative.Balanced`.
   - In `toWizardPayload()` (line 2036): add `directorInitiative: draft.scenario.directorInitiative`.

2. **`universe/worlds/public/components/BuilderScenarioSection.mjs`**
   - Add `Ids.DirectorInitiative: 'builder-scenario-director-initiative'`, `Text.DirectorInitiativeLabel: 'Director initiative'`, and `Text.DirectorInitiativeHint: 'How proactively the Director drives NPCs, active opposition, and scene transitions. Lower it as the player character takes the lead.'`.
   - Inside `proseGrid` (`cfg.Css.GridTwo`, `'form-grid-two'`, right after `RefusalPolicy` at line 576): build `directorInitiativeField = this.#createField(cfg.Text.DirectorInitiativeLabel, this.#createSelect(...))` bound to `draft.scenario.directorInitiative` + `this.#onDraftMutated()`, append `this.#createHint(cfg.Text.DirectorInitiativeHint)`, and append `directorInitiativeField` to `proseGrid` (making an even 6-field grid).

3. **`universe/worlds/public/components/CampaignModal.mjs`**
   - Add `#DirectorInitiative` frozen map (`WaitForPlayer`, `Balanced`, `PullThePlot`), `#DirectorInitiativeOptions` (individually frozen entries referencing `#DirectorInitiative.*`), and `#DirectorInitiativeSet`.
   - Add `#Ids.DirectorInitiativeSelect: 'campaign-modal-director-initiative'`, `#Text.DirectorInitiativeLabel: 'Director initiative'`, `#Text.DirectorInitiativeHint: 'How proactively the Director drives NPCs, active opposition, and scene transitions. Lower it as the player character takes the lead.'`.
   - In `state.values` initialization (line 523): add `directorInitiative: isEdit && CampaignModal.#DirectorInitiativeSet.has(campaign.directorInitiative) ? campaign.directorInitiative : CampaignModal.#DirectorInitiative.Balanced`.
   - Inside `proseRow` (`.campaign-field-pair`, right after `RefusalPolicy` at line 1079 — preserving `tests/ui.test.mjs:25550-25553` DOM order and creating an even 6-field grid): build `directorInitiativeField = this.#createField(CampaignModal.#Text.DirectorInitiativeLabel, this.#createSelect(...))` bound to `state.values.directorInitiative`, append `this.#createHintLine(CampaignModal.#Text.DirectorInitiativeHint)`, and append to `proseRow`.
   - In payload construction (line 1669): add `directorInitiative: state.values.directorInitiative`.
   - Ensure no inline `style` attributes, no raw colors, and proper disabled state during busy save round-trips.

### Tests to add in Task 2

1. **`universe/worlds/tests/ui.test.mjs`**
   - Add `CampaignModal` create & edit test using a **real-shape multi-cast campaign fixture** (4 cast members shaped after *Echoes of Eldoria*, protocol rule groups, multi-scene `sceneState`, plus Solo campaign coverage):
     - Create mode defaults `directorInitiative` to `'balanced'`, switches to `'pull_the_plot'`, submits `directorInitiative: 'pull_the_plot'`.
     - Edit mode hydrates stored `'wait_for_player'` (and falls back to `'balanced'` on unknown value), switches to `'pull_the_plot'`, submits `directorInitiative: 'pull_the_plot'` alongside the campaign's full settings without clobbering other fields.
     - Asserts `#campaign-modal-director-initiative` sits inside `proseRow` (`.campaign-field-pair`), renders the hint text, and preserves `tests/ui.test.mjs:25550-25553`.
2. **`universe/worlds/tests/builder-ui.test.mjs`**
   - Add draft normalization & real-shape multi-cast wizard submission tests (Ensemble with cast, glossary, hooks, multi-scene `sceneState`, and Solo):
     - `createEmptyDraft()` defaults `scenario.directorInitiative` to `'balanced'`.
     - `normalizeDraft()` falls back to `'balanced'` on bogus values and preserves `'pull_the_plot'` / `'wait_for_player'`.
     - `BuilderScenarioSection` renders `#builder-scenario-director-initiative` with hint inside `proseGrid`, updates `draft.scenario.directorInitiative` on change, and `toWizardPayload()` -> `SqliteStore.createCampaignFromWizard` persists the selected tier for both Ensemble and Solo.

### Task 2 verification commands (serial, one file at a time)
1. `node .agents/skills/code-law-audit/scripts/audit-js-diff.mjs` (0 hits in `universe/worlds/`).
2. `NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/<file>` for:
   - `tests/ui.test.mjs`
   - `tests/builder-ui.test.mjs`
   - `tests/builder-drafts-http.test.mjs`
   - `tests/http.test.mjs`
   - `tests/library-ui.test.mjs`
   - `tests/flashback-ui.test.mjs`
   - `tests/beat-regenerate-ui.test.mjs`
3. Browser verification: if run by the orchestrator, use ONLY a fresh temporary SQLite database in scratch (never reading or copying `local/worlds.sqlite`, no cloud sync, no API key) to verify Campaign Settings and Builder Scenario layouts on desktop and phone width (`393 x 852`), or report explicitly if deferred to operator playtest.
4. Sync `docs/GAMEPLAY-FINDINGS-LEDGER.md`, `docs/RP-TUNING-LEDGER.md`, and this plan file.

## Corrections after the adversarial plan review (`Gemini Carbon (High)`, 2026-12-26)

1. **Blocking — Removed `#resolveInitiative` and `#readOptions` single-caller private helpers** from `DirectorInitiativeGuidance.mjs`; inlined validation inside `static directorLines(directorInitiative, options = {})`, added `static { Object.freeze(this); }`, `[options]` JSDoc brackets, and `@throws {TypeError | RangeError}` so `audit-js-diff.mjs` passes with 0 hits.
2. **Medium — Strengthened `<time cause="story">` 1-step travel test** from `OR` to `AND` with exact `Morning -> Noon` `<scene changed="yes">` + `<time cause="story">ride out to the sheep-run</time>` (free of `SleepOrLongSkipPattern` keywords), plus mid-campaign `updateCampaign` + `regenerateLastTurn` tier propagation check.
3. **Medium — Closed AGENTS.md guardrails:** added verbatim database + ad-hoc inline script (`node -e`) ban to Shared Invariants, added `tests/ui.test.mjs` to Task 1's serial verification list, upgraded Task 2 tests to real-shape multi-cast fixtures, restricted browser verification to a fresh temporary SQLite file (never copying `local/worlds.sqlite`), and added explicit ledger/plan sync steps.
4. **Low — Sharpened exact code references:** removed nonexistent `Director.buildPrompt` reference (pointed to `Director.planTurn` at `:688`), specified `InsertCampaignSql` `?` placement before `NULL` (`12 ?` before `NULL`, `16 ?` after `NULL`), and matched `BuilderDraftState` individually frozen option entries + `BuilderScenarioSection` `cfg.Css.GridTwo` (`'form-grid-two'`) + `this.#createField(...)` wrapping.
