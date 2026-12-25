# Story Drive, Plan 2: The Clock - Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan
> task-by-task, inside the execution loop of `/var/www/demo_stuff/CLAUDE.md` ("How work is run"). Steps use checkbox
> (`- [ ]`) syntax for tracking.

**Goal:** The code holds the clock. Time of day is one of eight steps; the clock moves only forward, only when the
player's text or the story moves it (the Director names the cause) or when the time roll hits; every place that shows
the time shows a step; the Narrator and the characters are told when time moves this turn.

**Architecture:** A `TimeOfDay` enum and a pure `Clock` helper hold the sequence, the mapping of old free text, the
order and the roll. The store maps every scene state it writes or reads onto a step, so old campaigns and turn
snapshots read as steps everywhere. The Director reports a clock move with a cause and counts the turn's activities;
`TurnEngine` rolls, takes the later of the roll and the report, writes the next scene state and hands the Narrator and
characters a clock line. The roll odds are a campaign column with their default in the defaults file.

**Tech Stack:** Node 24 ESM, `node:sqlite` (`DatabaseSync`), `node:test`, vanilla JS DOM classes under `public/`.

**Spec:** `docs/superpowers/specs/2026-12-05-story-drive-design.md`, stage 2 of "Order of building": Part C (time),
with the operator rulings of 2026-12-06 recorded there (eight steps, 1 in 4, Dusk is day light, the later of roll and
report wins, old text mapped, Regenerate re-rolls). Line numbers below were checked 2026-12-06 at `f04f685`.

## Global Constraints

- No new dependency. JSON is read with `fs.readFileSync` + `JSON.parse` (the `RuleDefaults` pattern).
- Code laws of `/var/www/demo_stuff/CLAUDE.md`, tests included: one declaration per file; enums with `label()`;
  frozen `Settings` constants, no magic strings or inline literals (`''`, `[]`, `0` included); tag-only docblocks
  (`@param`, `@returns`, `@throws`); braces always; no single-letter or `_` names; no single-use wrappers or one-caller
  private methods; no defensive fallbacks on guaranteed values; a block written verbatim twice becomes one helper,
  across classes too.
- Tests use isolated databases only: `new SqliteStore(':memory:')` or a temp file the test removes.
- The builder runs no tests. The reviewer runs each touched test file once with:
  `NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/<name>.test.mjs`
- Screen laws: phone-first; immediate loading state on every round-trip; Save rightmost, Cancel left; no inline
  `style`, colours as stylesheet tokens; keyboard focus visible; text through DOM text nodes only.
- Git is read-only for agents. The operator commits, one task per commit.
- The eight steps, in order, exactly: `Dawn`, `Morning`, `Noon`, `Afternoon`, `Dusk`, `Evening`, `Night`,
  `Midnight`. After Midnight comes Dawn of the next day (the day number goes up on that step).
- The time roll default: 1 in 4 per counted item. 0 means the roll never moves the clock (as the encounter odds).
- Fixed text in this plan is exact copy: use it verbatim.

## Calls made in this plan (operator may overrule at review)

1. `sceneState.timeLabel` keeps its name and holds the step's label (`Evening`). Every reader (history lines, the
   Scribe, the story slice, the Solo scene line, the generator, the Inspector, 90 test sites) already reads it as
   display text; a renamed field would touch all of them for no change in behaviour.
2. The mapping of old free text lives in the store: `#normalizeSceneState` (every write) and `#parseSceneState`
   (every read of the campaign's scene state and of turn snapshots) map `timeLabel` onto a step. So old campaigns, old
   turn snapshots, imports, seeds and the Inspector edit all come out as steps, and no display site needs its own
   mapping. This is lenient on purpose; only the Director's report is strict (call 3).
3. The Director reports a move with a new tag `<time cause="player|story">{short reason}</time>` and the new clock in
   the `<scene>` line as today. The report counts only when the tag carries a valid cause, the `<scene>` time part is
   exactly one of the eight names (case and surrounding spaces ignored), and the reported clock is later than the
   current one. A day or time change in `<scene>` without that tag is ignored: the day needs a cause too. A missing
   day part keeps the current day.
4. The Director counts activities in a new tag `<activities>{n}</activities>`. A missing, negative or non-integer
   value counts 0. A narration turn (`TurnMode.Narrator`) counts at least 1.
5. No cap on counted activities: a cap would be an invented number. Open question to the operator (see the hand-off).
6. When the clock moved this turn, the Narrator and every character get a `<clock>` block in their final user
   message, right before `<tone_and_style>` (fixed text in Task 4). No block when the clock did not move.
7. The roll odds are a campaign column `time_roll_odds` (schema version 4), not part of the encounter config: the Solo
   Director is shown the encounter config (`Director.mjs:547-616`) and must not see the odds. The default lives in the
   defaults file as a top-level `"timeRollOdds": 4`. It is edited beside today's encounter odds, in the campaign
   window and the Encounters tab. Plan 3 may move it beside the new table. Unlike the encounter odds, whose default
   for new campaigns is a global Settings value (`publicOdds` / `privateOdds`), this default is not editable in
   Settings: the spec puts it in the defaults file.
8. The Inspector's Scene tab time field becomes a choice of the eight steps, like the Builder's opening time: it is
   the third place a time is set by hand.

## Review Focus

1. A Director report with the right step in another case or with spaces (`" evening "`): accepted. Test in Task 3.
2. A `<time>` tag whose `<scene>` line has no time part, an unknown time ("3pm", "Twilight"), or an earlier clock:
   nothing moves, and the turn goes on. Test in Task 3.
3. Odds 0 on a narration turn: the roll never moves the clock. Test in Task 4.
4. A database upgraded from version 3 whose campaign scene state and turn snapshots hold free text (`late afternoon`,
   `midnight`, `3pm`, empty): every read gives a step (`Afternoon`, `Midnight`, `Morning`, `Morning`). Test in Task 2.
5. Regenerate after a turn that moved the clock: the clock starts again from the turn's `sceneStateBefore`, so the
   regenerated turn never moves it twice. Test in Task 4.

---

### Task 1: `TimeOfDay` and `Clock`

**Files:**
- Create: `src/store/enums/TimeOfDay.mjs`, `src/store/enums/TimeCause.mjs`, `src/engine/Clock.mjs`
- Test: `tests/clock.test.mjs` (new file)

**Interfaces:**
- Produces:
  - `TimeOfDay` (frozen enum object, the shape of `SceneType.mjs`): cases `Dawn: 'dawn'`, `Morning: 'morning'`,
    `Noon: 'noon'`, `Afternoon: 'afternoon'`, `Dusk: 'dusk'`, `Evening: 'evening'`, `Night: 'night'`,
    `Midnight: 'midnight'`; `Order` (frozen array of the eight values in that order); `Default` (`'morning'`);
    `label(value): string` (`Dawn` ... `Midnight`, RangeError on an unknown value);
    `fromText(text: string): string`: the value whose label is the longest one contained in `text`, case ignored;
    `Default` when none is (TypeError for a non-string);
    `fromName(text: string): ?string`: the value whose label equals the trimmed `text`, case ignored; `null`
    otherwise.
  - `TimeCause` (frozen enum): `Player: 'player'`, `Story: 'story'`; `label(value)`; `fromName(text): ?string` as in
    `TimeOfDay`.
  - `Clock` (class, static methods, frozen; a clock is a frozen `{day: number, timeOfDay: string}`):
    - `Clock.of(day: number, timeLabel: string)`: `{day, timeOfDay: TimeOfDay.fromText(timeLabel)}`; RangeError for a
      day that is not a positive integer.
    - `Clock.compare(first, second): number`: negative, zero or positive, by day then by `TimeOfDay.Order` position.
    - `Clock.advance(clock, steps: number)`: moves `steps` steps through `Order`; each step from Midnight goes to Dawn
      and day + 1. `steps` 0 returns an equal clock.
    - `Clock.later(first, second)`: the later of the two (either one when equal).
    - `Clock.rollSteps({count: number, odds: number, random: () => number}): number`: one draw per counted item with
      `EncounterRoller.rollUnit(random)`; a hit when the draw is below `1 / odds`; `odds` 0 gives 0 without drawing.
    - `Clock.timeLabel(clock): string`: `TimeOfDay.label(clock.timeOfDay)`.

- [ ] **Step 1: Implement** the three files. Labels and the `fromText` rule as above; no sorting by hand where the
  `Order` position does it.
- [ ] **Step 2: Tests** (`tests/clock.test.mjs`, every value from the source constants):
  - `fromText maps by the longest contained label`: `late afternoon` gives Afternoon (not Noon), `MIDNIGHT` gives
    Midnight (not Night), `noon` gives Noon, `3pm`, `Twilight` and the empty string give Morning.
  - `fromName accepts only the eight names`: `" evening "` gives Evening; `late evening`, `3pm`, the empty string give
    `null`.
  - `advance crosses midnight into the next day`: Night + 1 is Midnight of the same day; Midnight + 1 is Dawn of
    day + 1; Evening + 10 lands on the right step and day; + 0 is equal.
  - `compare and later`: a later step on the same day, an earlier step on a later day, equal clocks.
  - `rollSteps counts hits`: a scripted `random` giving draws below and above `1 / 4` for count 0, 1 and 3; odds 0
    never draws (a `random` that throws if called); a draw outside [0, 1) throws as `rollUnit` does.
  - `label` throws on an unknown value, for both enums.

Reviewer runs: `tests/clock.test.mjs`.

---

### Task 2: Stored time is a step; the time roll odds

**Files:**
- Modify: `src/store/SqliteStore.mjs` (`#normalizeSceneState` `:5286-5378`, `#parseSceneState` `:5383-5390`,
  default scene state `:705-715`, `createCampaign` odds `:686-700`, campaign create and update key lists `:86-98`,
  `:138-145`, `updateCampaign` `:840-900`, the campaign row mapper and SELECT/UPDATE columns `:748`, `:886`,
  `:5430-5445`)
- Modify: `src/store/schema.sql` (`campaigns`), `src/store/SchemaUpgrades.mjs` (version 4, `Latest = 4`)
- Modify: `src/store/roleplay-rules.json` (top-level `"timeRollOdds": 4`), `src/store/RuleDefaults.mjs`
- Modify: `src/http/Router.mjs` (`CampaignCreateKeys` `:114-125`; the campaign PATCH at `:1097-1132` passes the body
  to `updateCampaign`, which owns the check)
- Test: `tests/store.test.mjs`, `tests/rule-defaults.test.mjs`, `tests/http.test.mjs`, `tests/solo-store.test.mjs`

**Interfaces:**
- Consumes: `TimeOfDay` (Task 1).
- Produces:
  - Every scene state the store writes or returns has `timeLabel` equal to a step label:
    `TimeOfDay.label(TimeOfDay.fromText(<raw>))`. The new-campaign default is `TimeOfDay.label(TimeOfDay.Default)`.
  - `RuleDefaults#timeRollOdds(): number`: the file's top-level `timeRollOdds`, required, a non-negative integer
    (TypeError / RangeError with messages in `Settings`, as the rule checks).
  - `campaigns.time_roll_odds INTEGER NOT NULL`; the campaign DTO gains `timeRollOdds: number`.
  - `createCampaign` (both paths) and `updateCampaign` accept `timeRollOdds` (non-negative integer, the existing
    `#validateNonNegativeInt`); a create without it stores `RuleDefaults#timeRollOdds()`.
  - Schema version 4: adds the column and sets every existing campaign to `RuleDefaults#timeRollOdds()`; scene state
    JSON is not rewritten (reads map it, call 2).

- [ ] **Step 1: Implement.** `#parseSceneState` maps `timeLabel` like `#normalizeSceneState`; the mapping expression
  is one helper used by both. `RuleDefaults` reads the new key in its constructor with the rules. The column default in
  `schema.sql` matches how `encounter_public_odds` is declared; the value for new rows always comes from
  `RuleDefaults`.
- [ ] **Step 2: Tests:**
  - store: a campaign created with `timeLabel` `late afternoon` reads back `Afternoon`; an update to `3pm` reads back
    `Morning`; an imported turn with snapshots `midnight` / empty reads back `Midnight` / `Morning`.
  - store, upgrade (Review Focus 4): a version-3 database with free-text scene state and turn snapshots, opened with
    the new code: version 4, every campaign has the default odds, every read gives a step.
  - store: `timeRollOdds` on create, update, default when omitted, refused when negative, fractional or a string;
    another campaign is not changed.
  - rule-defaults: the shipped file gives 4; a file without `timeRollOdds`, with a negative or non-integer value, is
    refused.
  - http: `POST /api/campaigns` and `PATCH /api/campaigns/:id` with `timeRollOdds`; a bad value is 400.
  - Existing tests that assert `user_version` 3 or the campaign DTO's keys are updated to the new values, not
    weakened.

Reviewer runs: `tests/store.test.mjs`, `tests/rule-defaults.test.mjs`, `tests/http.test.mjs`,
`tests/solo-store.test.mjs`, `tests/seed.test.mjs`.

---

### Task 3: The Director reports the clock with a cause

**Files:**
- Modify: `src/engine/Director.mjs` (tag names and `RecognisedTags` / `SoloRecognisedTags` `:81-108`; Solo strict
  rules and format `:550-584`; Ensemble strict rules `:777-788` and format `:812-826`; the `<scene>` parse
  `:1052-1081`; the plan and next state `:1509-1546`)
- Modify: `src/engine/TurnEngine.mjs` (where `planResult.nextState` is taken, `:1031-1035`)
- Test: `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`

**Interfaces:**
- Consumes: `TimeOfDay`, `TimeCause`, `Clock` (Task 1).
- Produces:
  - `plan.clockReport: ?{day: number, timeOfDay: string, cause: string, reason: string}`: set only by the rule of
    call 3; `null` otherwise.
  - `plan.activityCount: number` (call 4).
  - `planResult.nextState` keeps the clock of `preState`; `TurnEngine` applies `plan.clockReport` when it is later
    (Task 4 adds the roll and the later-of choice).
  - `Director.Settings.TimeRule`: the fixed rule text below, joined with the step labels from `TimeOfDay`.

- [ ] **Step 1: Implement.**
  - Both modes: the new rule is the last of the fixed strict rules (Ensemble after rule 10, Solo after rule 9; the
    rules appended after them renumber as today). Exact text, `{steps}` being the eight labels joined with `, `:
    `Time: the clock in CURRENT SCENE STATE moves only forward, and only when the player's text moves it (cause
    player) or the story takes time: travel, sleep, a long wait (cause story). When it moves, write the new day and
    time of day in <scene> and add <time cause="player|story">{short reason}</time>; otherwise keep both as they are.
    Times of day, in order: {steps}. After Midnight comes Dawn of the next day. In <activities> write how many things
    in this turn take time (walking somewhere, eating, haggling, a fight); talk alone counts 0.`
  - Both format lists: the `<scene>` line reads `<scene changed="yes|no">{place} | day {n} | {time of day} |
    public|private</scene>`, and two lines are added after it: `<time cause="player|story">{short reason, only when
    the clock moves}</time>` and `<activities>{n}</activities>`.
  - The new rule and lines are inside the system prompt the mandatory-budget checks measure.
  - Parse: `<time>` and `<activities>` join both recognised-tag lists. The `<scene>` line still sets place and scene
    type as today; its day and time parts feed only `clockReport`.
  - Fixed text, tag names, attribute names in frozen `Settings`.
- [ ] **Step 2: Tests** (Director unit tests with a scripted client, as the existing Director tests):
  - each of: a valid report (cause player, cause story) gives `clockReport`; the same step written ` evening ` is
    accepted (Review Focus 1); no `<time>` tag, an unknown cause, an unknown time, a missing time part, an earlier
    clock, an equal clock give `null` (Review Focus 2); a missing day part keeps the current day; Midnight of day 2
    to Dawn of day 3 is accepted;
  - `activityCount`: 0, 1, 3, missing, `-2`, `two`; a narration turn with 0 counts 1;
  - the rule text and the two format lines are in both prompts, once each;
  - TurnEngine: a turn whose Director reports a valid later clock stores it in the campaign's scene state and the
    turn's `sceneStateAfter`; a report without `<time>` changes nothing.
  - Solo: the same report rule on the Solo Director.

Reviewer runs: `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`.

---

### Task 4: The time roll, and the clock line for the Narrator and characters

**Files:**
- Modify: `src/engine/TurnEngine.mjs` (after the Director's plan `:1024-1035`; `sliceScene` `:1153-1159`; Solo
  Narrator payload `:1243-1300`; Ensemble Narrator and character calls)
- Modify: `src/engine/Narrator.mjs`, `src/engine/CharacterBrain.mjs` (`buildMessages` options and the final user
  message, before `<tone_and_style>`)
- Test: `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`

**Interfaces:**
- Consumes: `Clock`, `TimeOfDay` (Task 1), `campaign.timeRollOdds` (Task 2), `plan.clockReport`,
  `plan.activityCount` (Task 3).
- Produces:
  - The next scene state's clock: `Clock.later(<rolled>, <reported>)`, where rolled is
    `Clock.advance(<pre clock>, Clock.rollSteps({count: plan.activityCount, odds: campaign.timeRollOdds,
    random: this.#random}))` and reported is `plan.clockReport` when set, else the pre clock.
  - New option `clockLine: string` (default the class's empty text) on `Narrator.buildMessages` / `narrate` and
    `CharacterBrain.buildMessages` / `reply`; when non-empty, a `<clock>` block (`TagBlock.wrapIfAny`) right before
    `<tone_and_style>`.

- [ ] **Step 1: Implement.**
  - The roll draws after the Director's reply, with the engine's random source, so Regenerate (which runs the turn
    again from `sceneStateBefore`) rolls again.
  - When the next clock is later than the pre clock, every Narrator and character request of the turn gets
    `clockLine`, exact text: `The clock moves to {time} of day {n} this turn.` (`{time}` the step label, `{n}` the
    day; the spec's own example). Otherwise no block.
  - The block is part of `buildMessages`, so the budget checks count it.
- [ ] **Step 2: Tests:**
  - roll counts: 0 activities (no draw), 1 hit, 3 items with 2 hits (two steps), odds 0 on a narration turn (Review
    Focus 3);
  - a roll and a Director report on the same turn: the later of the two, each way round;
  - the clock line in the Narrator and every character request on a turn the clock moved, in the Solo Narrator too,
    right before `<tone_and_style>`; no `<clock>` block on a turn it did not move;
  - Regenerate after a clock-moving turn (Review Focus 5): the regenerated turn starts from the snapshot's clock and
    rolls again with the next scripted draws;
  - delete of the last turn restores the clock from `sceneStateBefore`.

Reviewer runs: `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`.

---

### Task 5: Choosing a time, and editing the odds

**Files:**
- Modify: `public/components/CampaignBuilderModal.mjs` (opening time field `:4048-4058`, generated value
  `:4112-4113`, draft default `:894`, create payload `:4483`)
- Modify: `src/generator/CampaignGeneratorService.mjs` (the opening prompt's time instruction; parse `:934-935`)
- Modify: `public/components/InspectorDrawer.mjs` (Scene tab time input `:999-1009`, draft defaults `:142`, `:944`)
- Modify: `public/components/EncountersTab.mjs` (odds fields and save `:740-770`, `:1165-1175`)
- Modify: `public/components/CampaignModal.mjs` (odds fields `:520-540`, values `:225-235`, validation and payload
  `:760-810`)
- Test: `tests/ui.test.mjs`, `tests/generator.test.mjs`

**Interfaces:**
- Consumes: `TimeOfDay` (Task 1), `campaign.timeRollOdds` (Task 2).
- Produces: `public/components/TimeOfDayOptions.mjs` (create): a frozen array of the eight labels in order, the page's
  own copy, as `public/components/SceneStyleOptions.mjs` is for styles (the page imports nothing from `src/`).

- [ ] **Step 1: Implement.**
  - Builder opening time and Inspector Scene time: a `<select>` of the eight step labels in order, built the way the
    Inspector builds its style select (`InspectorDrawer.mjs:1123`); a saved value that is not a label shows as
    `Morning` (the store maps it anyway).
  - Generator: the opening prompt names the eight labels as the only values for the time; the reply is mapped with
    `TimeOfDay.fromText` then `label`.
  - Encounters tab and campaign window: a field **Time roll (1/N, 0=off)** beside the encounter odds, same validation
    and save path as the odds, sent as `timeRollOdds`.
- [ ] **Step 2: Tests:** ui: `TimeOfDayOptions` equals `TimeOfDay.Order.map(TimeOfDay.label)`; both selects list
  the eight labels in order and send the chosen one; the odds field
  saves, refuses a negative or non-integer value with the existing odds message style, and shows the campaign's value.
  generator: a reply with `late evening` gives `Evening`; the prompt lists the eight labels.

Reviewer runs: `tests/ui.test.mjs`, `tests/generator.test.mjs`.

---

### Task 6: README

**Files:**
- Modify: `README.md`

- [ ] **Step 1:** From the code, as the Plan 1 README task did: Schema Upgrades names version 4; the Turn Pipeline
  bullets name `<time>`, `<activities>`, the time rule and the `<clock>` block; a short **Clock** section (the eight
  steps, the three causes, the roll and its odds, the later-of rule, Regenerate, old text mapping); the new routes
  field `timeRollOdds`; Honest Limits: the activity count and the cause are the Director model's judgment.

Reviewer checks every new sentence against the code; no tests.
