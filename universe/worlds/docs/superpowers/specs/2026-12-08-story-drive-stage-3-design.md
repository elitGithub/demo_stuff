# Story Drive Stage 3: Scene Facts, Busy/Setting, Encounter Table, The Gate & Accumulating Clock

Date: 2026-12-08
Scope: `universe/worlds`
Status: Approved by operator (2026-12-09; amended with manual Scene Save persistence on Regenerate and binding explicitDay headers)
Parent spec: `docs/superpowers/specs/2026-12-05-story-drive-design.md` (Parts B, C amendment, D, and H)

## Why & Locked Operator Rulings (2026-12-08)

Playtests after Wave 4 (`local/model-replies-2026-12-08-pre-rp4.log`) confirmed two core gaps:
1. Random scene drift: scenes have no persistent keyed facts, busy level, or indoor/outdoor setting, and encounter odds ignore how busy a place is, light (day/night), and indoors vs. outdoors.
2. Random clock jumps: Stage 2's memoryless `1 in 4` activity dice roll jumped 3-hour steps on 1-minute beats (`Morning -> Noon` on a glance, `Night -> Midnight` on pure dialogue, `Midnight -> Dawn of day 2` while standing up at the bar), while the Director emitted `<time cause="player">` as a per-turn summary tag with no code gate.

Locked operator rulings (2026-12-08):
1. **Build order:** Original order — **Stage 3 -> Stage 4 -> Stage 5**.
2. **Accumulating 24-hour clock (replaces random time roll):** Deterministic elapsed-minute bucket in `sceneState` using realistic 24-hour slot durations (`1440m` total), keeping named `TimeOfDay` labels in UI/prompts. Legacy `campaigns.time_roll_odds` column remains in SQLite (no destructive column drop); UI replaces `Time roll (1/N, 0=off)` in both `CampaignModal` and `EncountersTab` with an `Auto-advance clock` checkbox (`autoAdvanceClock: boolean`, stored via `time_roll_odds > 0`).
3. **Deterministic player scene-header parser + strict `<time>` gate:** Code parses leading/standalone bracketed player headers like `*[HH:MM, DayofWeek, Location]*` / `[HH:MM, Location]` before `EncounterRoller` and `Director` run (binding player input); free-text `<time cause="player|story">` is gated by code.
4. **UI scope (Option A):** Editable `Busy level`, `Setting`, optional `Day of week`, and `Scene facts` (add/edit/remove) in the Inspector Scene tab; collapsible 16-cell encounter odds table (with reset-to-defaults) in Builder Step 4 and Inspector Encounters tab; `Auto-advance clock` switch in `CampaignModal` and `EncountersTab`.
5. **Saved scenario time is authoritative (2026-12-09 ruling):** When the operator edits and saves Scene state (especially `day`, `timeLabel`, `dayOfWeek`, `location`, `sceneType`, `busyLevel`, `setting`, `facts`, or `pinnedStyle`) in the Inspector Scene tab, that saved state MUST survive both the next turn AND `TurnEngine.regenerateLastTurn` (by diffing `campaign.sceneState` against `assistantTurn.sceneStateAfter` and applying any operator-edited fields onto `preState`, resetting `slotMinutes` to `0` when `day` or `timeLabel` was edited). Likewise, an explicit `Day N` in `PlayerSceneHeader` (`explicitDay !== null`) is applied verbatim rather than clamped back to a stale clock.

## Non-Goals & Anti-Goals

Non-goals:
- Stage 4 (NPC personality `manner`/`wants`/`limit` and Ensemble `encounter_npcs` records) and Stage 5 (saved/editable campaign hooks) remain separate stages after Stage 3.
- Encounter Regions (multi-region tables) and Large Encounter Groups (removing cap of 12) remain separate ledger items.
- No SQLite schema version bump (`v7` stays intact: new scene fields live in `campaigns.scene_state_json`, 16-cell table lives in `campaigns.encounter_config_json`, and `autoAdvanceClock` maps cleanly onto `campaigns.time_roll_odds`).

Anti-goals:
- A Director reply changing a locked scene fact, busy level, setting, or clock without passing the code gate is applied.
- A random dice roll advances the clock.
- A player bracketed header `*[HH:MM, DayofWeek, Location]*` is ignored or overwritten by the Director.
- A scene-fact key or value containing `<`, `>`, or control characters reaches prompts or storage.
- New files are added under `public/components/` (which violates `tests/ui.test.mjs:1369-1393`).

---

## 1. Enums & Data Contracts

All new enums follow project conventions: TitleCase keys, frozen `AllValues`, `label(value)` throwing `RangeError`, and `fromName(text)` via `EnumNames.find`.

1. **`src/store/enums/BusyLevel.mjs`:**
   - Cases: `Empty: 'empty'`, `Sparse: 'sparse'`, `Busy: 'busy'`, `Packed: 'packed'`.
   - Labels: `'Empty'`, `'Sparse'`, `'Busy'`, `'Packed'`.
2. **`src/store/enums/SceneSetting.mjs`:**
   - Cases: `Indoors: 'indoors'`, `Outdoors: 'outdoors'`.
   - Labels: `'Indoors'`, `'Outdoors'`.
3. **`src/store/enums/Daylight.mjs`:**
   - Cases: `Day: 'day'`, `Night: 'night'`.
   - Labels: `'Day'`, `'Night'`.
   - `fromTimeOfDay(timeOfDay)`: `Dawn`, `Morning`, `Noon`, `Afternoon`, `Dusk` -> `Daylight.Day`; `Evening`, `Night`, `Midnight` -> `Daylight.Night` (per Dec 5/6 ruling).
4. **`src/store/enums/TurnDuration.mjs`:**
   - Cases: `Moment: 'moment'` (`2` min), `Short: 'short'` (`10` min), `Medium: 'medium'` (`30` min), `Long: 'long'` (`60` min).
   - `Default: 'moment'`, `NarrationMinimum: 'short'` (10m minimum on `TurnMode.Narrator` turns).
   - `minutes(value)` returning frozen minute integer (`2`, `10`, `30`, `60`).
   - `fromName(text)` case-insensitive lookup.

### `sceneState` (`campaigns.scene_state_json` & turn snapshots)

Extend BOTH `SqliteStore.#normalizeSceneState` and `SqliteStore.#parseSceneState` (`SqliteStore.mjs:5442, 5539`) so legacy rows and turn snapshots hydrate safely with defaults:
- `slotMinutes`: integer `>= 0` and `< Clock.slotDurationMinutes(timeOfDay)` (default `0`). In `#normalizeSceneState`: when `baseState !== null`, `input.timeLabel !== undefined`, `input.slotMinutes === undefined`, and `TimeOfDay.fromText(input.timeLabel) !== TimeOfDay.fromText(baseState.timeLabel)`, reset `slotMinutes` to `0` (so manual Time edits start cleanly at the start of the chosen slot). If `slotMinutes` exceeds or equals the target slot duration on legacy load in `#parseSceneState`, clamp to `0`.
- `dayOfWeek`: `null` or trimmed string (1..32 codepoints, well-formed, no `<`, `>`, or control chars; default `null`).
- `busyLevel`: `null` or valid `BusyLevel` value (default `null`).
- `setting`: `null` or valid `SceneSetting` value (default `null`).
- `facts`: frozen array of `{ key: string, text: string }` (default `[]`):
  - Max `20` facts per scene (`MaxSceneFacts: 20`).
  - `key`: trimmed lowercase slug/phrase, 1..40 codepoints, well-formed, no `<`, `>`, `:`, or control chars.
  - `text`: trimmed string, 1..200 codepoints, well-formed, no `<`, `>`, or control chars.
  - `#normalizeSceneState` uniformly rejects duplicate keys (case-insensitive) with `RangeError`; `SceneGate` deduplicates (last write wins) before constructing `nextSceneState`.

Because `turns.scene_state_before_json` and `turns.scene_state_after_json` already snapshot full `sceneState`, turn Regenerate and Delete automatically restore `slotMinutes`, `dayOfWeek`, `busyLevel`, `setting`, and `facts`.

### `autoAdvanceClock` (`campaigns.time_roll_odds`)

- Campaign DTO gains `autoAdvanceClock: boolean` (`row.time_roll_odds > 0`).
- Add `autoAdvanceClock` to allowlists in `Router.#Solo.CampaignCreateKeys` (`Router.mjs:147-166`), `SqliteStore.Settings.WizardAllowedKeys` (`SqliteStore.mjs:110-134`), `SqliteStore.Settings.WizardCampaignFields` (`SqliteStore.mjs:172-189`), and `SqliteStore.updateCampaign` `allowedKeys` (`SqliteStore.mjs:856-876`).
- Validation: when `autoAdvanceClock !== undefined`, require `typeof autoAdvanceClock === 'boolean'` (throwing `TypeError` -> HTTP 400 otherwise).
- Mapping to `time_roll_odds`:
  - If `autoAdvanceClock` is explicitly provided: `true` -> `this.#ruleDefaults.timeRollOdds()` (`4`), `false` -> `0`. (Overrides `timeRollOdds` if both are present.)
  - If `autoAdvanceClock` is omitted and `timeRollOdds` is provided: validate non-negative int as before (`> 0` -> `autoAdvanceClock: true`, `0` -> `false`).
  - If both are omitted on create: default `time_roll_odds = this.#ruleDefaults.timeRollOdds()` (`4`, so `autoAdvanceClock: true` and existing `timeRollOdds` default assertions stay intact).

### 16-Cell Encounter Table (`EncounterConfig.mjs`)

- Add `encounterTable` to `EncounterConfig.Settings.AllowedKeys` (optional in input JSON; omitted legacy JSON hydrates with the operator-approved defaults).
- Shape (nested plain object keyed by `BusyLevel` -> `SceneSetting` -> `Daylight`, each an integer `0..10000`, where `0` = never):
  - `empty`: `{ indoors: { day: 30, night: 40 }, outdoors: { day: 20, night: 30 } }`
  - `sparse`: `{ indoors: { day: 15, night: 20 }, outdoors: { day: 12, night: 15 } }`
  - `busy`: `{ indoors: { day: 8, night: 12 }, outdoors: { day: 6, night: 10 } }`
  - `packed`: `{ indoors: { day: 5, night: 6 }, outdoors: { day: 4, night: 5 } }`
- `EncounterConfig.defaultEncounterTable()` returns a deep copy of the 16-cell defaults; `encounterConfig.oddsFor({ busyLevel, setting, daylight })` returns the validated cell integer (or `null` when `busyLevel` or `setting` is `null`).
- `CampaignGeneratorService.generateEncounterConfig`: when `currentConfig` is passed and contains a valid `encounterTable`, preserve `normalizedCurrent.encounterTable` on the generated `EncounterConfig` so regenerating demographics/region notes never wipes custom table odds.
- `Director.mjs` (`:669`): strip `encounterTable` from the Solo `ENCOUNTER CONFIG` JSON blob so the 16 odds cells do not bloat every Solo Director prompt.
- `EncounterRoller.rollEncounter` and `EncounterRoller.rollSoloEncounter` accept optional `busyLevel`, `setting`, and `timeLabel` (resolved via `Daylight.fromTimeOfDay(TimeOfDay.fromText(timeLabel))`). When both `busyLevel` and `setting` are non-null, the roller reads the matching cell from `encounterConfig.encounterTable` (`0` means never trigger); otherwise it falls back to `publicOdds` / `privateOdds`.

---

## 2. Accumulating 24-Hour Clock (`Clock.mjs`) & Player Scene Header Parser (`PlayerSceneHeader.mjs`)

### 24-Hour Slot Schedule (`Clock.mjs`)

Exact `1440`-minute (24-hour) wall-clock schedule, ordered monotonically from `Dawn` to `Midnight`:

| Step | Start (`HH:MM`) | End (`HH:MM`) | Duration (min) | Daylight |
|---|---|---|---|---|
| `Dawn` | `05:00` | `05:59` | `60` | `day` |
| `Morning` | `06:00` | `10:59` | `300` | `day` |
| `Noon` | `11:00` | `12:59` | `120` | `day` |
| `Afternoon` | `13:00` | `16:59` | `240` | `day` |
| `Dusk` | `17:00` | `17:59` | `60` | `day` |
| `Evening` | `18:00` | `20:59` | `180` | `night` |
| `Night` | `21:00` | `23:59` | `180` | `night` |
| `Midnight` | `00:00` | `04:59` | `300` | `night` |

Clock DTO: `{ day: number, timeOfDay: string, slotMinutes: number }`.
- `Clock.slotDurationMinutes(timeOfDay)` returns the step's duration in minutes (`RangeError` on unknown `timeOfDay`).
- `Clock.of(day, timeLabel, slotMinutes = 0)` validates `day >= 1` and `0 <= slotMinutes < slotDurationMinutes`.
- `Clock.compare(first, second)` compares `(day, slotIndex, slotMinutes)`.
- `Clock.addMinutes(clock, minutes)`: adds non-negative integer `minutes`, carrying over into subsequent `TimeOfDay` slots (incrementing `day` whenever wrapping past `Midnight` into `Dawn`).
- `Clock.fromWallClock({ currentClock, hours, minutes, explicitDay = null })`:
  - Maps `hours` (`0..23`) and `minutes` (`0..59`) to `{ timeOfDay, slotMinutes }` via the 24h table (`00:00..04:59` maps to `Midnight`, index `7`).
  - If `explicitDay !== null`: uses `(explicitDay, timeOfDay, slotMinutes)` verbatim (an explicit player day/time header is authoritative and never silently clamped back to a stale clock).
  - If `explicitDay === null`: starts at `currentClock.day`; if `(currentClock.day, timeOfDay, slotMinutes) < currentClock`, increments `day` by `+1` (e.g. `day 1, Night` + `08:30` -> `day 2, Morning, slotMinutes: 150`; `day 1, Night` + `01:30` -> `day 1, Midnight, slotMinutes: 90`).
- `Clock.advanceWeekday(dayOfWeek, dayDelta)`: if `dayOfWeek` matches a standard English weekday (`Monday`..`Sunday`, case-insensitive) and `dayDelta > 0`, returns the weekday advanced by `dayDelta % 7` (TitleCase); otherwise returns `dayOfWeek` unchanged.
- Remove dead `Clock.rollSteps` (no longer used once random time rolls are replaced by deterministic accumulation; update `tests/clock.test.mjs`).

### Deterministic Player Scene Header (`src/engine/PlayerSceneHeader.mjs`)

Parses an intentional leading or standalone bracketed header at the start of the player's turn `rawText`, e.g.:
- `*[09:15, Tuesday, Laura's Inn]*`
- `[14:30, Market Square]`
- `*[9:15 PM, Friday, Harbor Dock]*`
- `*[22:00, The Rusty Anchor]*`
- `*[08:00]*`
- `*[Day 3, Dawn, North Gate]*`

Rules:
- Matches ONLY a leading bracketed header line at the very start of trimmed `rawText` (optional surrounding `*` or `_` emphasis markers, `[ ... ]`, followed by newline or end-of-string), so normal brackets mid-prose are never misparsed.
- Splits the bracket interior on `,` (trimmed non-empty segments, 1..5 segments; ignored if it contains `<`, `>`, or control chars).
- Classification of segments:
  - **Time token (required — at least one):** at most one wall-clock token (`HH:MM`, 24-hour `00:00`–`23:59`, or 12-hour `1:00 AM`–`12:59 PM`) AND at most one exact `TimeOfDay` name (`Dawn`..`Midnight`); both may appear together (e.g. `*[09:15, Morning, Tuesday, Haifa University]*`, with exact wall-clock driving `slotMinutes`). Requiring at least one recognized time token ensures non-time bracketed notes like `[quietly]` or `[OOC: pause]` are never misparsed as scene headers.
  - **Explicit day token (optional, at most one):** `Day N` (case-insensitive positive integer).
  - **Day-of-week token (optional, at most one):** standard English weekday (`Monday`..`Sunday` or 3-letter `Mon`..`Sun`, normalized to full TitleCase `'Monday'`..`'Sunday'`).
  - **Location token (optional):** remaining non-time, non-day, non-weekday segment(s) joined with `, ` (1..120 codepoints).
- Weekday day-bump rule: when `header.dayOfWeek !== null` AND `header.explicitDay === null` AND `preState.dayOfWeek !== null`:
  - If `headerClock.day === preClock.day` and both weekdays are standard English weekdays and `header.dayOfWeek !== preState.dayOfWeek`, advance `headerClock.day` by the forward weekday distance `((targetIdx - currentIdx + 7) % 7)` (1..6 days).
  - If `preState.dayOfWeek === null`, simply adopt `header.dayOfWeek` without bumping `day`.
- Output DTO: `null` (no valid header) or frozen `{ hours: number | null, minutes: number | null, timeOfDay: string | null, explicitDay: number | null, dayOfWeek: string | null, location: string | null, rawHeader: string }`.
- **Execution order in `TurnEngine`:**
  1. Parse `playerHeader = PlayerSceneHeader.parse(rawPlayerText)` (using `existingUserTurn !== null ? existingUserTurn.rawText : rawText`; empty string on empty-text `TurnMode.Encounter` yields `null`).
  2. Build `effectivePreState` BEFORE `EncounterRoller` and `Director.planTurn`:
     - Apply `playerHeaderClock` (`day`, `timeLabel`, `slotMinutes`), `dayOfWeek` (advanced if day moved), and if `playerHeader.location` changed (case-insensitive trimmed diff from `preState.location`), set `location = playerHeader.location`, `sceneNumber = preState.sceneNumber + 1`, `busyLevel = null`, `setting = null`, `facts = []`, and `headerSceneChanged = true`.
  3. Run `EncounterRoller` against `effectivePreState` (so a player header cutting to `*[23:00, Dark Alley]*` rolls under `Night` and fallback odds rather than stale `Morning` / `Indoors` / `Empty`).
  4. Pass `effectivePreState` and a binding `PLAYER SCENE HEADER (already applied — keep this time/location): ...` line to `Director.planTurn`.
  5. After `Director.planTurn`, `SceneGate` locks the player header's clock, `dayOfWeek`, `location`, and `sceneChanged = true` (when location changed) so the Director cannot overwrite them.

---

## 3. Director Protocol & The Code Gate (`src/engine/SceneGate.mjs`)

### Director Prompt & Tags (`Director.mjs`)

1. **`CURRENT SCENE STATE:`** shows:
   - `{location} | day {day}[ ({dayOfWeek})] | {timeLabel} | {sceneType}`
   - `Busy: {busyLevel label or (unset)} | Setting: {setting label or (unset)}`
   - `Scene facts:` bulleted `- {key}: {text}` (when any exist).
2. **`DayValuePattern` (`Director.mjs:208`):** widen to `/^(?:day\s+)?(\d+)(?:\s*\([^)]*\))?$/i` so echoing `day 1 (Tuesday)` still parses `1` cleanly.
3. **New / updated Director output tags:**
   - Replace `<activities>{n}</activities>` with `<duration>moment|short|medium|long</duration>`:
     - `moment` (2 min): brief dialogue exchange, glance, gesture, single reaction.
     - `short` (10 min): fuller conversation, short walk down the street, examining a room, quick drink.
     - `medium` (30 min): full meal, bath, haggling + errand, skirmish, crossing town.
     - `long` (60 min): extended search, long trek, feast, protracted negotiation.
   - `<time cause="player|story">{short reason}</time>` is moved out of the mandatory tags with explicit instruction: *"OPTIONAL — omit `<time>` unless time jumped by hours (sleep, long travel, or an explicit player time-skip). Never emit `<time>` for ordinary conversation or short actions."*
   - `<busy>empty|sparse|busy|packed</busy>` (report when establishing a scene or when a real cause changes crowd density).
   - `<setting>indoors|outdoors</setting>` (report when establishing a scene or moving indoors/outdoors).
   - `<fact key="...">{short fact}</fact>` (0..N tags to add or update a keyed scene fact; on `<scene changed="yes">`, use `<fact key="..." carry="yes"/>` to carry an existing fact unchanged, or `<fact key="..." carry="yes">{updated text}</fact>` to carry and attempt an update through the gate).
   - `<fact_drop key="..."/>` (0..N tags to drop an obsolete fact key).

### The Code Gate (`src/engine/SceneGate.mjs`)

Pure frozen class evaluating every Director mutation against `preState`, `effectivePreState`, `playerText`, `mode`, `playerHeader`, `headerSceneChanged`, `encounterArrived`, `autoAdvanceClock`, and `plan`, returning `{ nextClock, clockMoved, clockLine, nextDayOfWeek, nextLocation, sceneChanged, nextFacts, factPassedGate, nextBusyLevel, nextSetting, rejectedChanges }`:

1. **Clock Gate:**
   - `effectiveSceneChanged = headerSceneChanged || plan.sceneChanged`.
   - If `playerHeader !== null`: `nextClock = Clock.of(effectivePreState.day, effectivePreState.timeLabel, effectivePreState.slotMinutes)` (binding; Director `<time>` and minute accumulation do not overwrite it).
   - Else:
     - Evaluate `plan.clockReport` (if non-null and `reportedClock > preClock`):
       - **`cause === 'player'`:** passes ONLY if `playerText` matches `SceneGate.Settings.PlayerTimeCuePattern` (time-of-day words `dawn|morning|noon|afternoon|dusk|evening|night|midnight`, `HH:MM`, `am/pm`, `next day|next morning|hours later|later that|until|by nightfall|the next|sleep|wake|woke|nap|rest for the night|overnight|walk to|walked to|ride to|rode to|drive to|drove to|travel|head to|headed to|arrive|arrived`). Otherwise rejected.
       - **`cause === 'story'`:** passes ONLY if `effectiveSceneChanged === true` OR (`playerText` or `plan.clockReport.reason`) matches `SceneGate.Settings.SleepOrLongSkipPattern` (`sleep|slept|overnight|next day|next morning|hours later|long wait|travel|journey`). If neither `playerText` nor `reason` matches `SleepOrLongSkipPattern`, cap the accepted move to at most `+1` step from `preClock` (preventing 1-turn multi-step jumps). Otherwise rejected.
     - **Minute accumulator:** when `autoAdvanceClock === true`:
       - `turnMinutes = TurnDuration.minutes(plan.duration ?? TurnDuration.Default)`.
       - If `mode === TurnMode.Narrator`, `turnMinutes = Math.max(turnMinutes, TurnDuration.minutes(TurnDuration.NarrationMinimum))`.
       - `accumulatedClock = Clock.addMinutes(preClock, turnMinutes)`.
       - `nextClock = Clock.later(accumulatedClock, gatedDirectorClock ?? preClock)` (if `gatedDirectorClock` wins and crosses to a later step, its `slotMinutes` is `0`).
     - When `autoAdvanceClock === false`: skip passive minute accumulation only; `nextClock = gatedDirectorClock ?? preClock` (player headers and gated `<time>` still work).
   - `clockMoved = nextClock.day !== preClock.day || nextClock.timeOfDay !== preClock.timeOfDay`.
   - `nextDayOfWeek`: if `playerHeader?.dayOfWeek` is set, keep `effectivePreState.dayOfWeek`; else `Clock.advanceWeekday(preState.dayOfWeek, nextClock.day - preClock.day)`.
   - `clockLine`: `"The clock moves to {TimeLabel} of day {day} this turn."` iff `clockMoved === true`.

2. **Scene Facts Gate (Part H):**
   - Exact frozen stop-word set (`SceneGate.Settings.StopWords`): `the`, `and`, `for`, `with`, `that`, `this`, `from`, `have`, `has`, `had`, `was`, `were`, `are`, `not`, `but`, `you`, `your`, `his`, `her`, `its`, `our`, `their`, `they`, `them`, `she`, `him`, `who`, `what`, `when`, `where`, `into`, `onto`, `about`, `over`, `under`, `just`, `then`, `than`, `only`, `some`, `very`, `still`, `here`, `there`.
   - Content words of any text = `GlossaryMatcher.tokenize(text).filter((token) => token.length >= 3 && !StopWords.has(token))` (exact lowercased token equality).
   - `playerContentWords = new Set(contentWords(playerText))`.
   - Start `factMap` (preserving insertion order, keyed by lowercased trimmed key):
     - If `!effectiveSceneChanged`: seed from `preState.facts`.
     - If `effectiveSceneChanged`: start empty; for each `<fact key="..." carry="yes">` whose key exists in `preState.facts`, copy the existing `{ key, text }` into `factMap` (if key was absent from `preState.facts`, ignore the carry flag and treat non-empty body as a new fact; ignore empty-body carry for absent key).
   - For each `<fact key="...">{body}</fact>` with non-empty sanitized `body` (reject invalid `<`/`>`/control chars or length > 200):
     - If `key` is NOT in `factMap`: **passes unconditionally** (respecting `MaxSceneFacts: 20`; ignore overflow and record rejection). Sets `factPassedGate = true`.
     - If `key` IS in `factMap` and `body !== existing.text`: passes ONLY if `effectiveSceneChanged === true` OR `clockMoved === true` OR any content word in `body` or `key` is in `playerContentWords`. On pass: update `factMap` (last write wins) and set `factPassedGate = true`. Otherwise reject and log.
   - For each `<fact_drop key="..."/>`:
     - If `key` exists in `factMap`: passes ONLY if `effectiveSceneChanged === true` OR `clockMoved === true` OR any content word in `existing.key` or `existing.text` is in `playerContentWords`. On pass: delete from `factMap` and set `factPassedGate = true`. Otherwise reject and log.

3. **Busy Level & Setting Gate (Part H):**
   - `locationChanged = effectiveLocation.toLowerCase() !== preState.location.trim().toLowerCase()`.
   - `environmentChangeAllowed = effectiveSceneChanged || locationChanged || clockMoved || encounterArrived || factPassedGate`.
   - Base values: `baseBusy = effectiveSceneChanged ? null : preState.busyLevel`, `baseSetting = effectiveSceneChanged ? null : preState.setting`.
   - For `busyLevel` (when Director reported a valid `BusyLevel`):
     - If `baseBusy === null` (unset / new scene): **passes unconditionally**.
     - Else if `reported === baseBusy`: no-op.
     - Else if `environmentChangeAllowed`: **passes**.
     - Else: keep `baseBusy` and record rejection.
   - Same exact rule for `setting` (`Indoors`/`Outdoors`).

4. **Observability (`ServerLog`):**
   - Add optional `serverLog = null` to `TurnEngine` constructor (`TurnEngine.mjs:104-156`) and pass `serverLog` from `src/server.mjs` (`:289-295`).
   - Log rejected gate mutations via `serverLog?.info(...)` and attach a compact frozen `gateRejections` array on `directorPlan` (never sent to Narrator/CharacterBrain).

---

## 4. Prompt Delivery to Narrator & CharacterBrain

- **Solo `Narrator` (`TurnEngine.mjs:1311-1325` -> `<scene_state>`):**
  - Include optional `dayOfWeek` beside day/time, optional `Busy: {label} | Setting: {label}`, and `Scene facts:` bulleted `- {key}: {text}` when non-empty.
- **Ensemble `Narrator` & `CharacterBrain` (`StorySlice.mjs:265-285, 363-382` -> `<story_state>`):**
  - Extend `StorySlice` `scene` DTO with optional `dayOfWeek`, `busyLevel`, `setting`, and `facts`.
  - Render `dayOfWeek` beside `Day {day}`, optional `Busy: {label} | Setting: {label}`, and `Scene facts:` lines right below the `Scene:` header inside `<story_state>` (budgeted cleanly under `RequestBudget`).
- **Fixed binding line (`Narrator.mjs` & `CharacterBrain.mjs`):**
  - Pass optional `hasSceneFacts = false` (or detect `Scene facts:` in scene/story state) and append a separate rule line `'Scene facts are binding; a word\'s usual picture never beats what was written.'` ONLY when scene facts are present, keeping all existing Wave 3/4 verbatim rule assertions 100% intact when a scene has no facts.
- **`[Stage note]` recency anchor (`Narrator.mjs`, `CharacterBrain.mjs`, `TurnEngine.mjs` — 2026-12-09 Option A amendment):**
  - Accept optional `sceneAnchor = ''` (string) on `Narrator` and `CharacterBrain` (`buildMessages`, `narrate`, `reply`), rendered as a single line inside `[Stage note]` right after tone lines (omitted when empty).
  - `TurnEngine` passes `Current scene: {location} | Day {day}[ ({dayOfWeek})], {timeLabel}[ ({HH:MM})]` (including zero-padded `HH:MM` when `PlayerSceneHeader` supplied wall-clock time, plus optional ` | Busy: {label}` / ` | Setting: {label}`) on every turn so current scene time sits right next to generation and beats stale prose deep in chat history.

---

## 5. Frontend UI (`CampaignModal`, `InspectorDrawer`, `EncountersTab`, `CampaignBuilderModal`)

*(Zero new files under `public/components/` — `CollapsibleSection.mjs` already exists and can be imported into `EncountersTab.mjs` and `CampaignBuilderModal.mjs` without altering `tests/ui.test.mjs:1369-1393`.)*

1. **`public/components/CampaignModal.mjs`:**
   - Replace the `Time roll (1/N, 0=off)` numeric input (`#campaign-time-roll-odds-input`) and `timeRollReady`/`timeRollLoading` wait with an **Auto-advance clock** checkbox (`#campaign-auto-advance-clock`, label `'Auto-advance clock'`, checked by default on Create, hydrated from `campaign.autoAdvanceClock ?? (campaign.timeRollOdds !== 0)` on Edit, disabled when `isBusy`).
   - Submit `autoAdvanceClock: state.values.autoAdvanceClock` on both Create and Edit payloads.
2. **`public/components/EncountersTab.mjs`:**
   - Replace the `#encounters-time-roll-odds` numeric input with an **Auto-advance clock** checkbox (`#encounters-auto-advance-clock`, hydrated from `campaign.autoAdvanceClock ?? (campaign.timeRollOdds !== 0)`, saved as `autoAdvanceClock` in `onSaveEncounterConfig`).
   - Import `CollapsibleSection` and add a collapsed-by-default `'Encounter odds table (16 cells)'` section containing 4 `.form-grid-two` groups (`Empty`, `Sparse`, `Busy`, `Packed` x `Indoors day`, `Indoors night`, `Outdoors day`, `Outdoors night`, integer `0..10000`, `0 = never`) plus a **Reset table to defaults** button. Validate all 16 cells before saving `encounterConfig`.
3. **`public/components/CampaignBuilderModal.mjs` (Step 4):**
   - Import `CollapsibleSection` and render the same collapsed-by-default 16-cell `'Encounter odds table (16 cells)'` + **Reset table to defaults** button inside Step 4 (`World & Encounters`), persisted in `worlds_campaign_builder_draft_v1` with legacy-safe default fallback when missing, validated in Step 4 Next and Create Campaign, and included on `encounterConfig.encounterTable`.
4. **`public/components/InspectorDrawer.mjs` (Scene Tab):**
   - Right below `Location` / `Day` / `Time label` / `Scene type`, add:
     - `.form-grid-two` row with **Busy level** `<select id="scene-busy-select">` (`(Unset)` / `Empty` / `Sparse` / `Busy` / `Packed`) and **Setting** `<select id="scene-setting-select">` (`(Unset)` / `Indoors` / `Outdoors`).
     - Optional **Day of week** `<input id="scene-day-of-week-input">` (`maxLength: 32`, placeholder `'Optional (e.g. Tuesday)'`).
     - **Scene facts** editor: editable `{ key, text }` rows (`#scene-fact-key-{i}`, `#scene-fact-text-{i}`, `#scene-fact-remove-{i}`) + **Add fact** button (`#scene-fact-add-btn`, disabled at 20 facts or while saving).
   - Validate facts (non-empty key & text, no `<`/`>`/control chars, no `:` in key, no duplicate keys, max 20) and `dayOfWeek` before Save Scene; include `busyLevel`, `setting`, `dayOfWeek`, `facts` in the `sceneState` PATCH payload.

---

## 6. Known Existing Test Collisions & Verification Plan

Existing tests that intentionally assert Stage 2 behavior and must be updated cleanly in the Stage 3 plan:
- `tests/clock.test.mjs:211-249`: tests removed `Clock.rollSteps` -> replace with 24h `Clock.addMinutes`, `Clock.fromWallClock`, and `Clock.advanceWeekday` tests.
- `tests/support/ClockPromptText.mjs:18-20`, `tests/engine.test.mjs:6969-6975, 7960-8165`, `tests/solo-engine.test.mjs:4936-5050`: assert `<activities>` and random `timeRollOdds` rolls (including `tests/solo-engine.test.mjs:5003, 5038` where `"I step onto the stone bridge..."` carries `<time cause="player">` without a time cue) -> update to `<duration>`, accumulating minute slots, and gated `<time>`.
- `tests/solo-store.test.mjs:301-310`: asserts `EncounterConfig.empty().toObject()` has only 8 keys -> include `encounterTable`.
- `tests/ui.test.mjs:18684, 19229-19298` (`RulesSuite`) & `22263-22565` (`ClockUiSuite`): assert `#campaign-time-roll-odds-input` and `#encounters-time-roll-odds` -> update to `#campaign-auto-advance-clock` and `#encounters-auto-advance-clock`.

New break-it tests (isolated `:memory:` SQLite only) will cover:
- All 4 new enums (`BusyLevel`, `SceneSetting`, `Daylight`, `TurnDuration`, prototype-key rejection).
- `EncounterConfig` 16-cell default hydration, validation, `oddsFor`, and `generateEncounterConfig` preserving custom `encounterTable`.
- `SqliteStore` `sceneState` normalization/parsing (`slotMinutes` reset on manual `timeLabel` change, legacy hydration, `dayOfWeek`, `busyLevel`, `setting`, `facts` validation + duplicate-key rejection), `autoAdvanceClock` CRUD + legacy `timeRollOdds` compatibility, and turn Regenerate/Delete snapshot restoration.
- `Clock` 24h boundary rollover (`Dawn` 60m -> `Midnight` 300m -> `Dawn` day + 1), `Clock.fromWallClock` (including `Midnight` `00:00–04:59` edge cases and monotonic `explicitDay` clamping), and `Clock.advanceWeekday`.
- `PlayerSceneHeader.parse`: `*[09:15, Tuesday, Laura's Inn]*`, `[14:30, Market]`, `*[9:15 PM, Friday, Harbor Dock]*`, `*[Day 3, Dawn, North Gate]*`, rejecting non-time brackets `[quietly]` and `<`/`>`/control chars, binding override before `EncounterRoller` and `Director`.
- `SceneGate`: reproducing real playtest regressions (`"I eat quietly"` / `"share a laugh"` / `"I rise and stretch"` at `Midnight` blocked from jumping), gated `<time cause="player|story">`, `autoAdvanceClock: false`, scene facts add/update/drop/carry/clear-on-scene-change, busy/setting gate, and `ServerLog` rejection logging.
- `EncounterRoller`: all 16 table cells reached, `0` = never, fallback when `busyLevel`/`setting` unset, and using `effectivePreState`.
- `StorySlice`, `Narrator`, `CharacterBrain` scene facts + binding rule delivery (and verbatim default preservation when no facts exist).
- UI tests in `tests/ui.test.mjs` for `CampaignModal`, `EncountersTab`, `CampaignBuilderModal` Step 4, and `InspectorDrawer` Scene tab, plus `public/**` static audit and full 17-suite sweep.
