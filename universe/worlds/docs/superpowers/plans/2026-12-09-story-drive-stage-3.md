# Story Drive Stage 3 Implementation Plan

Date: 2026-12-09
Scope: `universe/worlds`
Design Spec: `docs/superpowers/specs/2026-12-08-story-drive-stage-3-design.md` (approved & amended 2026-12-09)
Status: Approved by operator (2026-12-09) — Tasks 1–2 + Option A complete (commit-ready); Task 3 pending

## Code-Law & Gate Checklist (Applies to Every Task)

- Run `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed` before reporting back (0 hits required before adversarial review).
- One declaration per file; frozen enums with TitleCase cases, `AllValues`, `label(value)` throwing `RangeError`, and `fromName(text)` via `EnumNames.find`.
- Tag-only JSDoc (`@param` with `[optional]` brackets, `@returns`, `@throws`) on every touched/new class method and function; zero prose comments anywhere.
- Braces always; zero single-letter or `_` identifiers; zero magic strings/numbers in `src/`, `public/`, and `tests/`; zero unused symbols/constants; zero single-caller private helpers.
- Zero new files under `public/components/` (preserves `tests/ui.test.mjs:1369-1393`).
- Tests use isolated `:memory:` SQLite / temp dirs only.

---

## Task 1: Enums, 24h `Clock` Methods, `PlayerSceneHeader`, 16-Cell `EncounterConfig` & `SqliteStore`/`Router` State + `autoAdvanceClock`

### Goal
Build all Stage 3 data contracts, pure clock/header parsers, 16-cell encounter table persistence, `sceneState` extensions (`slotMinutes`, `dayOfWeek`, `busyLevel`, `setting`, `facts`), and `autoAdvanceClock` API/store support while keeping the full existing test suite green (keeping `Clock.rollSteps` intact for one commit until Task 2 replaces it in `TurnEngine`).

### Files
- **Create:**
  - `src/store/enums/BusyLevel.mjs` (`Empty`, `Sparse`, `Busy`, `Packed`)
  - `src/store/enums/SceneSetting.mjs` (`Indoors`, `Outdoors`)
  - `src/store/enums/Daylight.mjs` (`Day`, `Night`, `fromTimeOfDay(timeOfDay)`)
  - `src/store/enums/TurnDuration.mjs` (`Moment` 2m, `Short` 10m, `Medium` 30m, `Long` 60m, `Default`, `NarrationMinimum`, `minutes(value)`, `fromName(text)`)
  - `src/engine/PlayerSceneHeader.mjs` (`parse(rawText)` supporting `*[HH:MM, DayofWeek, Location]*`, `[14:30, Market]`, `*[9:15 PM, Friday, Harbor Dock]*`, `*[Day 3, Dawn, North Gate]*`, rejecting non-time brackets `[quietly]` and `<`/`>`/control chars)
  - `tests/story-drive-stage3-core.test.mjs` (break-it tests for all 4 enums, `Clock` 24h methods, `PlayerSceneHeader.parse`, `EncounterConfig` 16-cell table, `SqliteStore` scene fields + `autoAdvanceClock`, and HTTP API CRUD)
- **Modify:**
  - `src/engine/Clock.mjs`: add 24-hour slot durations (`Dawn` 60, `Morning` 300, `Noon` 120, `Afternoon` 240, `Dusk` 60, `Evening` 180, `Night` 180, `Midnight` 300), `slotDurationMinutes(timeOfDay)`, `of(day, timeLabel, slotMinutes = 0)`, updated `compare` including `slotMinutes`, `addMinutes(clock, minutes)`, `fromWallClock({ currentClock, hours, minutes, explicitDay = null })` (honoring `explicitDay` verbatim; incrementing day +1 when `explicitDay === null` and wall time < `currentClock`), `advanceWeekday(dayOfWeek, dayDelta)`. *(Keep `rollSteps` until Task 2 removes it together with `TurnEngine`.)*
  - `src/store/EncounterConfig.mjs`: add optional `encounterTable` (16 cells `0..10000` with approved defaults), `defaultEncounterTable()`, `oddsFor({ busyLevel, setting, daylight })`.
  - `src/generator/CampaignGeneratorService.mjs`: preserve custom `encounterTable` from `currentConfig` in `generateEncounterConfig`.
  - `src/store/SqliteStore.mjs`: extend `#normalizeSceneState` & `#parseSceneState` with `slotMinutes` (reset to `0` on manual `timeLabel` change, clamp legacy overflow to `0`), `dayOfWeek`, `busyLevel`, `setting`, `facts` (max 20, key 1..40 no `<`/`>`/`:`/ctrl, text 1..200 no `<`/`>`/ctrl, reject case-insensitive duplicate keys); expose `autoAdvanceClock` (`time_roll_odds > 0`) in campaign DTOs, `createCampaign`, `createCampaignFromWizard`, and `updateCampaign` (with `autoAdvanceClock` boolean validation overriding `timeRollOdds` when both passed).
  - `src/http/Router.mjs`: add `autoAdvanceClock` to `#Solo.CampaignCreateKeys` and validate `sceneState` / `autoAdvanceClock` cleanly on create/wizard/update.
  - `tests/solo-store.test.mjs`: update `EncounterConfig.empty().toObject()` key assertion (`:301-310`) to include `encounterTable`.

### Verification
- `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed` -> 0 hits
- `node --test tests/story-drive-stage3-core.test.mjs tests/clock.test.mjs tests/solo-store.test.mjs tests/store.test.mjs tests/http.test.mjs`
- Full `node --test tests/*.test.mjs`

---

## Task 2: `SceneGate`, 16-Cell `EncounterRoller`, Director Protocol, `TurnEngine` Wiring (Deleting `Clock.rollSteps` + Authoritative Manual Scene Saves on Regenerate) & Prompt Delivery

### Goal
Eliminate random time jumps permanently by deleting `Clock.rollSteps`, installing `SceneGate` + `PlayerSceneHeader` + deterministic minute accumulation in `TurnEngine`, preserving manual Inspector Scene edits across `regenerateLastTurn`, switching `EncounterRoller` to the 16-cell table, updating `Director` tags (`<duration>`, `<busy>`, `<setting>`, `<fact>`, `<fact_drop>`), delivering scene facts to `Narrator` and `CharacterBrain`, and wiring `ServerLog` gate-rejection observability.

### Files
- **Create:**
  - `src/engine/SceneGate.mjs`: pure frozen gate evaluating clock (`playerHeader` binding, gated `<time cause="player|story">`, minute accumulation when `autoAdvanceClock === true`, skip passive accumulation when `false`), scene facts (`MaxSceneFacts: 20`, carry/add/update/drop with `StopWords` + `GlossaryMatcher.tokenize`), busy level & setting gate (`environmentChangeAllowed`), returning frozen result + `rejectedChanges`.
  - `tests/story-drive-stage3-engine.test.mjs`: break-it tests covering `SceneGate` (real playtest regressions `"I eat quietly"` / `"share a laugh"` / `"I rise and stretch"` at `Midnight` blocked from jumping; gated `<time cause="player|story">`; `autoAdvanceClock: false`; scene facts add/update/drop/carry/clear; busy/setting gate), `EncounterRoller` 16-cell lookup + `0` = never + fallback, `TurnEngine` end-to-end (player header applied before `EncounterRoller` and `Director`; manual Scene save of `Morning` surviving both next turn AND `regenerateLastTurn`; `ServerLog` rejection logging), and `StorySlice`/`Narrator`/`CharacterBrain` scene facts + binding rule line.
- **Modify:**
  - `src/engine/Clock.mjs`: delete dead `Clock.rollSteps` and unused `EncounterRoller` import / `OddsMessage` / `RandomMessage` constants.
  - `src/engine/EncounterRoller.mjs`: accept optional `busyLevel`, `setting`, `timeLabel` in `rollEncounter` and `rollSoloEncounter`; resolve cell via `encounterConfig.oddsFor({ busyLevel, setting, daylight })` when both `busyLevel` and `setting` are set, falling back to `publicOdds` / `privateOdds` otherwise.
  - `src/engine/Director.mjs`: strip `encounterTable` from Solo `ENCOUNTER CONFIG` JSON; widen `DayValuePattern` to `/^(?:day\s+)?(\d+)(?:\s*\([^)]*\))?$/i`; render `dayOfWeek`, `Busy`/`Setting`, `Scene facts`, and optional binding `PLAYER SCENE HEADER` line in prompt; replace `<activities>` with `<duration>moment|short|medium|long</duration>`; make `<time>` optional (hours-long jumps only); add `<busy>`, `<setting>`, `<fact>`, `<fact_drop>` tags and parsers onto `plan`.
  - `src/engine/TurnEngine.mjs`: accept optional `serverLog = null` in constructor; in `regenerateLastTurn`, diff `snapshot.campaign.sceneState` against `assistantTurn.sceneStateAfter` and apply any operator-edited scene fields (`day`, `timeLabel`, `dayOfWeek`, `location`, `sceneType`, `busyLevel`, `setting`, `facts`, `pinnedStyle`) onto `preState` (resetting `slotMinutes = 0` when `day` or `timeLabel` was edited); parse `PlayerSceneHeader.parse(rawPlayerText)` to build `effectivePreState` before `EncounterRoller` and `Director.planTurn`; pass `busyLevel`, `setting`, `timeLabel` to `EncounterRoller`; run `SceneGate.evaluate(...)` instead of `Clock.rollSteps`; log rejected gate changes via `serverLog?.info(...)` and attach `gateRejections` on `directorPlan`; render `dayOfWeek`, `Busy`/`Setting`, and `Scene facts` in Solo `<scene_state>` and pass them to `StorySlice`.
  - `src/server.mjs`: pass `serverLog: activeServerLog` to `new TurnEngine(...)`.
  - `src/engine/StorySlice.mjs`: render `dayOfWeek`, `Busy`/`Setting`, and `Scene facts` under `Scene:` inside `<story_state>` budgeted under `RequestBudget`.
  - `src/engine/Narrator.mjs` & `src/engine/CharacterBrain.mjs`: append `'Scene facts are binding; a word\'s usual picture never beats what was written.'` ONLY when scene facts are present (preserving all existing verbatim assertions when absent).
  - Update Stage 2 clock assertions in `tests/clock.test.mjs`, `tests/support/ClockPromptText.mjs`, `tests/engine.test.mjs`, and `tests/solo-engine.test.mjs`.

### Verification
- `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed` -> 0 hits
- `node --test tests/story-drive-stage3-engine.test.mjs tests/clock.test.mjs tests/engine.test.mjs tests/solo-engine.test.mjs`
- Full `node --test tests/*.test.mjs`

---

## Task 3: Frontend UI (`CampaignModal`, `EncountersTab`, `CampaignBuilderModal`, `InspectorDrawer`), UI Tests & Ledger Sync

### Goal
Expose `Auto-advance clock`, the collapsible 16-cell encounter table (with reset-to-defaults), and the Inspector Scene tab editors (`Busy level`, `Setting`, `Day of week`, `Scene facts`), respecting all Screen Laws and adding zero new files under `public/components/`.

### Files
- **Modify:**
  - `public/components/CampaignModal.mjs`: replace `#campaign-time-roll-odds-input` with `#campaign-auto-advance-clock` checkbox (checked by default on Create, hydrated from `campaign.autoAdvanceClock ?? (campaign.timeRollOdds !== 0)` on Edit, disabled when busy, submits `autoAdvanceClock`).
  - `public/components/EncountersTab.mjs`: replace `#encounters-time-roll-odds` with `#encounters-auto-advance-clock` checkbox; import existing `CollapsibleSection` to add collapsed-by-default 16-cell encounter odds table + Reset table to defaults + validation before save.
  - `public/components/CampaignBuilderModal.mjs`: import `CollapsibleSection` to add collapsed-by-default 16-cell encounter odds table + Reset table to defaults in Step 4, persisted in `worlds_campaign_builder_draft_v1` with legacy default fallback, validated on Step 4 Next and Create.
  - `public/components/InspectorDrawer.mjs`: add `Busy level` (`#scene-busy-select`), `Setting` (`#scene-setting-select`), optional `Day of week` (`#scene-day-of-week-input`), and `Scene facts` editor (`#scene-fact-key-{i}`, `#scene-fact-text-{i}`, `#scene-fact-remove-{i}`, `#scene-fact-add-btn` capped at 20) with validation and PATCH payload wiring.
  - `tests/ui.test.mjs`: update `RulesSuite` / `ClockUiSuite` for `#campaign-auto-advance-clock` and `#encounters-auto-advance-clock`, and add full break-it UI tests for the 16-cell table and Scene tab editors.
  - `docs/MAJOR-TASKS-LEDGER.md`: move Story Drive Stage 3 into Completed Foundations with spec/plan paths and commit refs.

### Verification
- `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed` -> 0 hits
- `node --test tests/ui.test.mjs`
- Full `node --test tests/*.test.mjs`
