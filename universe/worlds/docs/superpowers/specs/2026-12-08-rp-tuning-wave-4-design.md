# RP Tuning Wave 4 Design Spec — Per-Campaign Prose Controls, OpenRouter Reasoning & Anti-Repetition Sampling, and Narrator Stray Tag Strip

Date: 2026-12-08
Scope: `universe/worlds`
Ledger: `docs/RP-TUNING-LEDGER.md` (Item `#16`; Decisions W1–W4)

## Goals

Squeeze maximum RP prose quality, voice control, and token efficiency out of the engine and OpenRouter integration before moving on to Story Drive Stages 3–5:

1. **Per-campaign prose controls (`SchemaUpgrades` v7):** Give every campaign configurable **Reply Length** (`compact` / `standard` / `detailed` / `novelistic`, default `detailed`), **POV** (`third_person` / `second_person`, default `third_person`), **Tense** (`past` / `present`, default `past`), and an optional **Prose Sample** (`proseSample`, max 2,000 chars, default `''`, overriding Story Drive Decision 9). Wire them end-to-end through SQLite, HTTP routes, `CampaignModal`, `CampaignBuilderModal`, `Narrator`, `CharacterBrain`, and `CampaignGeneratorService.generateOpening`.
2. **Per-slot OpenRouter `reasoning` suppression:** Add a per-slot `reasoning` effort enum (`default` / `none` / `minimal` / `low` / `medium` / `high`) to `CampaignModelSettings`, `OpenRouterClient`, all LLM stage callers, and `InspectorDrawer` (both Campaign Settings and Global Default Editor). Default prose slots (`composer`, `main`, `recurring`) to `none` and logic slots (`director`, `scribe`, `brainRound`) to `minimal`, sending `reasoning: { effort, exclude: true }` on all non-`default` values so reasoning models stop burning thousands of hidden thinking tokens or exhausting output budgets on RP and Scribe calls.
3. **Per-slot anti-repetition sampling (`frequencyPenalty`, `presencePenalty`):** Add `frequencyPenalty` and `presencePenalty` (`-2` to `2`, nullable) to `CampaignModelSettings`, `OpenRouterClient` (`frequency_penalty`, `presence_penalty`), all LLM stage callers, and `InspectorDrawer`. Default gently to `0.15` / `0.15` on prose slots (`composer`, `main`, `recurring`) and `null` / `null` on logic slots (`director`, `scribe`, `brainRound`) to curb consecutive-turn motif echo without distorting diction.
4. **Narrator stray tag-only line strip (Narrator Dialogue Decision 8):** On `Narrator.narrate` finalize, drop standalone tag-only lines matching `/^<[^<>]*>$/` (after trimming line whitespace) and collapse runs of 3+ newlines to `\n\n` while preserving inline `<` (e.g. `"I <3 you"`) and `@Name:` / `@:` beat markers.

## Anti-Goals (A Build That Does Any of These Fails)

- Sending `reasoning` when a slot's setting is `'default'`, or sending `reasoning` without `exclude: true` when non-`'default'`.
- Sending `frequency_penalty` or `presence_penalty` when a slot's value is `null`.
- Overwriting existing campaigns' saved `temperature` or `minP` overrides during schema upgrade or normalization.
- Injecting `proseSample` into `CharacterBrain` (which uses per-character `speechExamples` instead), or injecting `proseSample` into `Narrator` as a mid-conversation `system` message (must be a native `user`/`assistant` few-shot pair right before live history).
- Stripping inline `<` expressions (such as `"I <3 you"` or `"a < b"`), multi-tag prose lines, or `@Name:` / `@:` walk-on lines during Narrator finalize.
- Breaking strict alternating `user` / `assistant` role ordering in `Narrator.buildMessages` when `proseSample` is non-empty (both with empty history and with opening/multi-turn history).
- Failing to migrate existing v6 SQLite databases cleanly or losing existing campaign rows.

## Locked Brainstorm Decisions (2026-12-07 & 2026-12-08)

| Fork | Question | Decision |
|---|---|---|
| Prior | Per-campaign prose controls | Add **Reply Length** (`Compact` / `Standard` / `Detailed` / `Novelistic`, default `Detailed`), **POV** (`Third person` / `Second person`, default `Third person`), **Tense** (`Past` / `Present`, default `Past`), and optional **Prose Sample** (overrides Story Drive Decision 9). |
| Prior | Anti-repetition defaults | Per-slot `frequencyPenalty` & `presencePenalty` defaulting to `0.15` / `0.15` on prose slots (`composer`, `main`, `recurring`) and `null` / `null` on logic slots (`director`, `scribe`, `brainRound`). |
| Prior | Narrator Decision 8 | Strip standalone lines matching `/^<[^<>]*>$/` and collapse triple blank lines on finalize; preserve inline `<`. |
| W1 | OpenRouter `reasoning` enum & defaults | **Option A:** Enum `default` (omit field) / `none` / `minimal` / `low` / `medium` / `high`; non-`default` sends `reasoning: { effort, exclude: true }`. Defaults: prose slots (`composer`, `main`, `recurring`) -> `none`; logic slots (`director`, `scribe`, `brainRound`) -> `minimal`. |
| W2 | `proseSample` injection & `generateOpening` | **Option A:** Native few-shot `user`/`assistant` style-calibration pair in `Narrator` right before live history (budgeted under `RequestBudget`, omitted when blank, max 2,000 chars), plus style exemplar section in `CampaignGeneratorService.generateOpening`. Never sent to `CharacterBrain`. |
| W3 | `POV` in Ensemble `CharacterBrain` & length tiers | **Option A:** `CharacterBrain` applies campaign `Tense` and `Reply Length`; under `Second person`, `CharacterBrain` keeps third-person narration for the cast member's own actions while referring to the player character as `"you"`. Confirmed 4 paragraph tiers (see Section 4). |
| W4 | Existing campaigns' sampling defaults | **Option A:** `CampaignModelSettings.normalizeSampling` fills any missing new sampling keys (`frequencyPenalty`, `presencePenalty`, `reasoning`) from the new Wave 4 defaults on read while preserving every saved `temperature`/`minP` override; no destructive JSON migration. |

---

## Component Design

### 1. New Store Enums (`src/store/enums/`)

Create four frozen enum modules matching existing conventions (one declaration per file, TitleCase cases, `AllValues`, `label(value)` throwing `RangeError` on unknown value):

1. **`src/store/enums/ReplyLength.mjs`:**
   - `Compact: 'compact'` -> `'Compact'`
   - `Standard: 'standard'` -> `'Standard'`
   - `Detailed: 'detailed'` -> `'Detailed'`
   - `Novelistic: 'novelistic'` -> `'Novelistic'`
   - `Default: 'detailed'`
   - `AllValues: Object.freeze(['compact', 'standard', 'detailed', 'novelistic'])`
2. **`src/store/enums/ProsePov.mjs`:**
   - `ThirdPerson: 'third_person'` -> `'Third person'`
   - `SecondPerson: 'second_person'` -> `'Second person'`
   - `Default: 'third_person'`
   - `AllValues: Object.freeze(['third_person', 'second_person'])`
3. **`src/store/enums/ProseTense.mjs`:**
   - `Past: 'past'` -> `'Past'`
   - `Present: 'present'` -> `'Present'`
   - `Default: 'past'`
   - `AllValues: Object.freeze(['past', 'present'])`
4. **`src/store/enums/ReasoningEffort.mjs`:**
   - `Default: 'default'` -> `'Provider default'`
   - `None: 'none'` -> `'Off (none)'`
   - `Minimal: 'minimal'` -> `'Minimal'`
   - `Low: 'low'` -> `'Low'`
   - `Medium: 'medium'` -> `'Medium'`
   - `High: 'high'` -> `'High'`
   - `AllValues: Object.freeze(['default', 'none', 'minimal', 'low', 'medium', 'high'])`

---

### 2. Storage, Schema v7 (`campaigns` Prose Columns), `SqliteStore` & HTTP Routes

#### `src/store/schema.sql` & `src/store/SchemaUpgrades.mjs`
- **`src/store/schema.sql` (`campaigns` table):** Add four columns right after `style_notes TEXT NOT NULL DEFAULT ''`:
  - `reply_length TEXT NOT NULL DEFAULT 'detailed',`
  - `prose_pov TEXT NOT NULL DEFAULT 'third_person',`
  - `prose_tense TEXT NOT NULL DEFAULT 'past',`
  - `prose_sample TEXT NOT NULL DEFAULT '',`
- **`src/store/SchemaUpgrades.mjs`:**
  - Bump `SchemaUpgrades.Latest` from `6` to `7`.
  - Add frozen constants to `SchemaUpgrades.Settings` for the 4 column names and `ALTER TABLE campaigns ADD COLUMN ...` statements.
  - Append frozen step `{ version: 7, apply(db) { ... } }` adding each missing column guarded by `!SchemaUpgrades.hasColumn(...)`. Existing campaigns automatically receive `'detailed'`, `'third_person'`, `'past'`, `''`.

#### `src/store/SqliteStore.mjs`
- Add frozen constants: `MaxProseSampleLength: 2000`, `ProseSampleForbiddenPattern: /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/` (rejects NUL and non-newline/tab control chars while permitting normal multiline prose with `\n`, `\r`, `\t`, quotes, and punctuation; angle brackets `<` / `>` are also allowed in prose or rejected? Rejecting NUL/control chars only while preserving normal prose punctuation avoids breaking literary text, and `proseSample` is placed in a plain `assistant` message rather than an XML tag).
- Add `'replyLength'`, `'prosePov'`, `'proseTense'`, `'proseSample'` to:
  - `SqliteStore.Settings.WizardAllowedKeys`
  - `SqliteStore.Settings.WizardCampaignFields`
  - Local `allowedKeys` `Set` inside `updateCampaign`
- Update `InsertCampaignSql` and `UpdateCampaignSql` to persist `reply_length`, `prose_pov`, `prose_tense`, `prose_sample`.
- Validation helper `#validateProseSettings(input, defaults)` (reused by `createCampaign`, `updateCampaign`, and `createCampaignFromWizard`):
  - `replyLength`: validated via `ReplyLength.label(value)` (throws `RangeError` if invalid, defaults to `ReplyLength.Default` / `existing.replyLength`).
  - `prosePov`: validated via `ProsePov.label(value)` (throws `RangeError`, defaults to `ProsePov.Default` / `existing.prosePov`).
  - `proseTense`: validated via `ProseTense.label(value)` (throws `RangeError`, defaults to `ProseTense.Default` / `existing.proseTense`).
  - `proseSample`: must be `typeof value === 'string'` (`TypeError` otherwise), must not match `ProseSampleForbiddenPattern` (`RangeError`), and `Array.from(value).length <= MaxProseSampleLength` (`RangeError`). Stored verbatim (preserving newlines).
- Update `#mapCampaign(row, defaultSettings)` to include `replyLength: row.reply_length`, `prosePov: row.prose_pov`, `proseTense: row.prose_tense`, `proseSample: row.prose_sample`.

#### `src/http/Router.mjs`
- Add `'replyLength'`, `'prosePov'`, `'proseTense'`, `'proseSample'` to `Router.#Solo.CampaignCreateKeys` so `POST /api/campaigns` accepts them (invalid enum/type/length returns HTTP 400).
- `PATCH /api/campaigns/:id` and `POST /api/campaigns/from-wizard` automatically accept and validate the 4 fields via `SqliteStore`.
- `PATCH /api/settings` and `PATCH /api/campaigns/:id` already route `sampling` through `CampaignModelSettings.mergeSamplingPatch`, automatically validating `frequencyPenalty`, `presencePenalty`, and `reasoning` (returning HTTP 400 on invalid type/range/enum).
- In `POST /api/generator/opening`: `body.scenario` already forwards to `CampaignGeneratorService.generateOpening`, so `scenario.proseSample` (plus `replyLength`, `prosePov`, `proseTense` when present on `scenario`) flows through without new top-level route keys.

---

### 3. Sampling & Reasoning Control (`CampaignModelSettings`, `OpenRouterClient`, All LLM Callers)

#### `src/store/CampaignModelSettings.mjs`
- Extend `Settings.SamplingFields`:
  - `Temperature: 'temperature'`
  - `MinP: 'minP'`
  - `FrequencyPenalty: 'frequencyPenalty'`
  - `PresencePenalty: 'presencePenalty'`
  - `Reasoning: 'reasoning'`
- Extend `Settings.SamplingFieldKeys` & `Settings.SamplingFieldSet` with `'frequencyPenalty'`, `'presencePenalty'`, `'reasoning'`.
- Extend `Settings.SamplingBounds`:
  - `MinPenalty: -2`
  - `MaxPenalty: 2`
- Update `Settings.DefaultSampling`:
  - `director`: `{ temperature: 0.3, minP: null, frequencyPenalty: null, presencePenalty: null, reasoning: ReasoningEffort.Minimal }`
  - `composer`: `{ temperature: 0.7, minP: 0.06, frequencyPenalty: 0.15, presencePenalty: 0.15, reasoning: ReasoningEffort.None }`
  - `main`: `{ temperature: 0.7, minP: 0.06, frequencyPenalty: 0.15, presencePenalty: 0.15, reasoning: ReasoningEffort.None }`
  - `recurring`: `{ temperature: 0.7, minP: 0.06, frequencyPenalty: 0.15, presencePenalty: 0.15, reasoning: ReasoningEffort.None }`
  - `scribe`: `{ temperature: 0.2, minP: null, frequencyPenalty: null, presencePenalty: null, reasoning: ReasoningEffort.Minimal }`
  - `brainRound`: `{ temperature: 0.3, minP: null, frequencyPenalty: null, presencePenalty: null, reasoning: ReasoningEffort.Minimal }`
- Update `normalizeSampling(rawValue, fallbackSampling = null)` (Decision W4 Option A):
  - Starts from `CampaignModelSettings.defaultSampling()` and overlays `baseSlot` then `rawSlot` per field.
  - Validates `frequencyPenalty` / `presencePenalty` with `isValidSamplingValue(value, MinPenalty, MaxPenalty)` (normalizing `-0` to `0`).
  - Validates `reasoning` against `ReasoningEffort.AllValues` (string member; ignoring invalid/missing values so legacy `{ temperature, minP }` JSON blobs inherit the new Wave 4 defaults cleanly).
- Update `mergeSamplingPatch(currentSampling, patchValue)`:
  - For `frequencyPenalty` / `presencePenalty`: allow `null` or finite number in `[-2, 2]` (`TypeError` for non-number, `RangeError` for non-finite/out-of-range; normalize `-0` -> `0`).
  - For `reasoning`: require string validated via `ReasoningEffort.label(fieldValue)` (`TypeError` if not string, `RangeError` if unknown enum value — never `null`).

#### `src/openrouter/OpenRouterClient.mjs`
- Add frozen constants to `OpenRouterClient.Settings`:
  - `PenaltyMin: -2`, `PenaltyMax: 2`
  - `FrequencyPenaltyError: 'frequencyPenalty must be a finite number between -2 and 2.'`
  - `PresencePenaltyError: 'presencePenalty must be a finite number between -2 and 2.'`
  - `ReasoningTypeError: 'reasoning must be null or a valid ReasoningEffort string.'`
- Accept optional `frequencyPenalty`, `presencePenalty`, `reasoning` in `complete(...)`, `stream(...)`, and `#prepareRequest(requestOptions, isStream)`:
  - Validate `frequencyPenalty` (when `!== undefined && !== null`): finite number in `[-2, 2]` -> set `payload.frequency_penalty = frequencyPenalty === 0 ? 0 : frequencyPenalty`.
  - Validate `presencePenalty` (when `!== undefined && !== null`): finite number in `[-2, 2]` -> set `payload.presence_penalty = presencePenalty === 0 ? 0 : presencePenalty`.
  - Validate `reasoning` (when `!== undefined && !== null`): must be a string validated via `ReasoningEffort.label(reasoning)` (`TypeError` if not string, `RangeError` if unknown). When `reasoning !== ReasoningEffort.Default`, set:
    ```js
    payload.reasoning = {
      effort: reasoning,
      exclude: true,
    };
    ```
    When `reasoning === ReasoningEffort.Default` (or `null`/`undefined`), omit `payload.reasoning` completely.

#### Forwarding Across Every LLM Stage Caller
Forward `frequencyPenalty`, `presencePenalty`, and `reasoning` from the resolved slot sampling object through every caller so no stage drops them:
1. **`src/engine/ReplyStream.mjs` (`run`):** accept optional `frequencyPenalty = null`, `presencePenalty = null`, `reasoning = null` and pass to `client.stream(...)`.
2. **`src/engine/Director.mjs` (`planTurn`):** accept optional `frequencyPenalty = null`, `presencePenalty = null`, `reasoning = null` and pass to `client.complete(...)`.
3. **`src/engine/Narrator.mjs` (`narrate`):** accept optional `frequencyPenalty = null`, `presencePenalty = null`, `reasoning = null` and pass to `ReplyStream.run(...)`.
4. **`src/engine/CharacterBrain.mjs` (`reply`):** accept optional `frequencyPenalty = null`, `presencePenalty = null`, `reasoning = null` and pass to `ReplyStream.run(...)`.
5. **`src/engine/TurnEngine.mjs`:** pass `frequencyPenalty`, `presencePenalty`, `reasoning` from `settings.sampling.director` -> `Director.planTurn`, `settings.sampling.composer` -> `Narrator.narrate`, and `brainSampling` (`main`/`recurring`) -> `CharacterBrain.reply`.
6. **`src/scribe/ScribeService.mjs`:** pass `frequencyPenalty`, `presencePenalty`, `reasoning` from `scribeSampling` at all 3 `client.complete(...)` call sites (`:870`, `:903`, `:1042`).
7. **`src/scribe/PedantService.mjs`:** pass from `scribeSampling` at `client.complete(...)` (`:470`).
8. **`src/scribe/MuseService.mjs`:** pass from `scribeSampling` at `client.complete(...)` (`:230`).
9. **`src/brain/BrainRoundService.mjs`:** include `frequencyPenalty`, `presencePenalty`, `reasoning` on frozen `roundSampling` (from `sampling.brainRound`) and `summarySampling` (from `sampling.scribe`) and pass to both `client.complete(...)` calls (`:532`, `:699`).
10. **`src/generator/CampaignGeneratorService.mjs` (`#callModel`):** pass `frequencyPenalty`, `presencePenalty`, `reasoning` from `directorSampling` (`:1208`).

*(Note: offline `src/import/ZetaPlotStructurer.mjs` `#callModel` passes no sampling options and remains untouched, matching Waves 1–3.)*

---

### 4. Engine Prose Controls, `ProseSample` Few-Shot Calibration & Stray Tag Strip

#### Shared Helper: `src/engine/ProseGuidance.mjs`
Create one small frozen helper class `ProseGuidance` (avoiding duplicated length/POV/tense phrase logic across `Narrator`, `CharacterBrain`, and `CampaignGeneratorService.generateOpening`):
- Validates/resolves `replyLength` (defaults to `ReplyLength.Default` when `undefined`), `prosePov` (defaults to `ProsePov.Default` when `undefined`), `proseTense` (defaults to `ProseTense.Default` when `undefined`), and `proseSample` (defaults to `''` when `undefined`, validated as string).
- **Reply Length paragraph targets (Decision W3):**
  Provide separate `stageParagraphTarget` (used in `[Stage note]`) and `ruleParagraphTarget` (used in `<rules>`, preserving existing Wave 3 default strings verbatim for `Detailed`):
  - `ReplyLength.Compact`:
    - Solo: `'1–2 paragraphs'` (stage & rule)
    - Ensemble Narrator / CharacterBrain: `'1–2 short paragraphs'` (stage & rule)
  - `ReplyLength.Standard`:
    - Solo: `'2–3 paragraphs'` (stage & rule)
    - Ensemble Narrator / CharacterBrain: `'1–2 full paragraphs'` (stage & rule)
  - `ReplyLength.Detailed` *(default — matches Wave 3 verbatim)*:
    - Solo: stage `'3–5 full paragraphs'`, rule `'3–5 full, lively paragraphs'`
    - Ensemble Narrator: stage `'2–3 full paragraphs'`, rule `'2–3 full, lively paragraphs'`
    - CharacterBrain: stage `'2–3 full paragraphs'`, rule `'2–3 full, expressive paragraphs'`
  - `ReplyLength.Novelistic`:
    - Solo: `'5–8 rich paragraphs'` (stage & rule)
    - Ensemble Narrator / CharacterBrain: `'3–5 rich paragraphs'` (stage & rule)
- **POV & Tense descriptors:**
  - `ProsePov.ThirdPerson` + `ProseTense.Past`: `'third-person past-tense'` / `'third-person past'`
  - `ProsePov.ThirdPerson` + `ProseTense.Present`: `'third-person present-tense'` / `'third-person present'`
  - `ProsePov.SecondPerson` + `ProseTense.Past`: `'second-person ("you" for the player character) past-tense'` / `'second-person past'`
  - `ProsePov.SecondPerson` + `ProseTense.Present`: `'second-person ("you" for the player character) present-tense'` / `'second-person present'`
- **Dialogue example line per tense:**
  - Past: `'("Another curiosity," she said, tilting her head as the chain clanked)'` (Solo Narrator) / `'("Nine," she said, setting the brush down on the wet stone)'` (CharacterBrain)
  - Present: `'("Another curiosity," she says, tilting her head as the chain clanks)'` (Solo Narrator) / `'("Nine," she says, setting the brush down on the wet stone)'` (CharacterBrain)

#### `src/engine/Narrator.mjs`
- Read `campaign.replyLength`, `campaign.prosePov`, `campaign.proseTense`, `campaign.proseSample` via `ProseGuidance.resolve(campaign)` (validating enum/string values when present; omitting them defaults to `detailed` / `third_person` / `past` / `''` so all existing tests without the 4 fields remain 100% compatible!).
- **Dynamic prose & length rules in `<rules>` and `[Stage note]`:**
  - Replace hardcoded `'third-person past-tense'` / `'3–5 full, lively paragraphs'` / `'2–3 full, lively paragraphs'` in Solo Rule 3 (`Narrator.mjs:192`), **Ensemble Rule 1 (`Narrator.mjs:197`)**, Ensemble Rule 5 (`Narrator.mjs:201`), and Solo/Ensemble `[Stage note]` (`Narrator.mjs:253-254`) with `ProseGuidance` phrases matching the campaign's `replyLength`, `prosePov`, and `proseTense`.
  - Under `ProsePov.SecondPerson`: explicitly instruct `Narrator` to address/refer to the player character as `"you"` while still respecting player agency (never deciding `"you"`'s words, choices, actions, or inner thoughts; only describing what happens around `"you"` and how NPCs look at/address `"you"`).
  - Under `ProsePov.ThirdPerson` + `ProseTense.Past` + `ReplyLength.Detailed` (the defaults), the generated rules and `[Stage note]` lines preserve the Wave 3 default strings verbatim (including Solo `WRONG:`/`RIGHT:` agency examples).
- **Native few-shot `proseSample` calibration pair (Decision W2 Option A):**
  - When `trimmedProseSample.length > 0`, build a 2-message frozen pair immediately before `...mergedHistory` (identical to `CharacterBrain.mjs:324-335` voice calibration):
    - `user`: `'[Style calibration — sample of the target narrative prose voice, cadence, and diction; not part of the current scene or canon.]'`
    - `assistant`: `trimmedProseSample`
  - Because `HistoryMessages.normalize` guarantees `mergedHistory` always begins with `user` (prepending `OpeningLeadIn` if the first history turn is `assistant`), `[system, ...proseCalibrationMessages, ...mergedHistory, finalUser]` always preserves strict `user` / `assistant` alternation!
  - Because `TurnEngine.#assembleBudgetedContext` measures the full `Narrator.buildMessages(...)` array against `RequestBudget`, `proseSample` is automatically budgeted alongside history and glossary.
- **Stray tag-only line strip on finalize (Decision 8):**
  - Add static method `Narrator.stripStrayTagLines(text)`:
    - Normalizes `\r\n` / `\r` to `\n`.
    - Splits on `\n` and drops any line where `line.trim()` matches `Narrator.Settings.StrayTagLinePattern` (`/^<[^<>]*>$/`).
    - Rejoins with `\n`, collapses 3+ consecutive newlines (`/\n{3,}/g`) to `'\n\n'`, and trims leading/trailing whitespace.
  - Call `const narration = Narrator.stripStrayTagLines(resolvedVisible);` inside `Narrator.narrate` before returning. In `TurnEngine.mjs`, Ensemble `NarratorBeatSplitter.parse` runs on `narratorResult.narration`, so persisted beats and `committed` receive the cleaned text (and an all-stray-tag reply yields `''` and triggers `NarratorEmptyText`). Unstripped non-`narration` stray tags emitted mid-stream are cleaned at finalize rather than buffered mid-stream.
  - Preserves inline `<` (e.g. `"I <3 you"`, `"3 < 5"`), prose containing tags with text (`"<foo> bar"`), multi-tag lines, and `@Name:` / `@:` Ensemble beat markers.

#### `src/engine/CharacterBrain.mjs`
- Read `campaign.replyLength`, `campaign.prosePov`, `campaign.proseTense` via `ProseGuidance.resolve(campaign)` (NEVER read or emit `campaign.proseSample`).
- Replace hardcoded `'third-person past-tense'` / `'2–3 full, expressive paragraphs'` / `'third-person past'` in `<rules>` and `[Stage note]` using `ProseGuidance`:
  - Uses Ensemble `ReplyLength` paragraph target (`1–2 short` / `1–2 full` / `2–3 full` / `3–5 rich`).
  - Uses campaign `ProseTense` (`past-tense` / `present-tense`) and matching example dialogue verb (`said` vs `says`).
  - Under `ProsePov.SecondPerson` (Decision W3 Option A): narrate `${characterName}`'s own actions in third person (`${characterName}` / she / he / they) and refer to the player character as `"you"` (instead of `${trimmedPlayerName}` / third-person pronouns).

#### `src/generator/CampaignGeneratorService.mjs` (`generateOpening`)
- In `generateOpening`: validate `scenario.replyLength`, `scenario.prosePov`, `scenario.proseTense`, and `scenario.proseSample` strictly whenever `!== undefined` (using `ProseGuidance.resolve` plus `SqliteStore.Settings.MaxProseSampleLength` / `ProseSampleForbiddenPattern`, throwing `TypeError`/`RangeError` -> HTTP 400 on invalid inputs).
- When `trimmedProseSample` is non-empty, append a `PROSE STYLE SAMPLE (match this narrative voice, cadence, and diction — do not copy its events or characters):\n${trimmedProseSample}` user section.
- When `scenario.replyLength`, `scenario.prosePov`, or `scenario.proseTense` are provided on `scenario`, append a concise `PROSE TARGET: ...` line in `generateOpening` user sections so generated openings match the chosen length, POV, and tense from Turn 0.
- Never pass `proseSample` into `generateCharacter`, `regenerateCharacterField`, `generateEncounterConfig`, `generateGlossary`, or `generateEncounterNpcs`.

---

### 5. Frontend UI (`CampaignModal`, `CampaignBuilderModal`, `InspectorDrawer`)

*(Note: Do NOT add new files under `public/components/` — `tests/ui.test.mjs:1369-1393` asserts the exact list of `public/**` files. Keep option tables inline in each component and reuse existing `.form-grid-two` from `public/styles.css:1082`, which already uses `repeat(auto-fit, minmax(130px, 1fr))` and stacks cleanly on phone screens.)*

#### `public/components/CampaignModal.mjs`
- Add frozen constants for IDs, labels, options (`ReplyLength`, `ProsePov`, `ProseTense`), placeholder, forbidden-char regex, and max-length validation error (`MaxProseSampleLength: 2000`).
- Place right after `Style notes` (in both Create and Edit):
  - Responsive `.form-grid-two` grid with selects for:
    - **Reply length** (`#campaign-reply-length-select`: `Compact`, `Standard`, `Detailed`, `Novelistic`; default `detailed`)
    - **POV** (`#campaign-prose-pov-select`: `Third person`, `Second person`; default `third_person`)
    - **Tense** (`#campaign-prose-tense-select`: `Past`, `Present`; default `past`)
  - Textarea **Prose sample (optional)** (`#campaign-prose-sample-input`, `maxLength: 2000`, rows `TitleRows`, placeholder `'Optional 1–2 paragraph example of the narrative style and cadence you want the Narrator to match'`).
- Hydrate from `campaign` in Edit mode (defaulting missing values to `detailed` / `third_person` / `past` / `''`), disable while `isBusy`, validate `proseSample` length & forbidden control chars before submit, and include `replyLength`, `prosePov`, `proseTense`, `proseSample` on submit `payload` (both Create and Edit).

#### `public/components/CampaignBuilderModal.mjs`
- Add optional `maxLength` parameter support to `#createTextControl` (`:1609-1655`).
- Add `replyLength: 'detailed'`, `prosePov: 'third_person'`, `proseTense: 'past'`, `proseSample: ''` to Step 1 `scenario` state, legacy-safe `localStorage` draft restore (without bumping `worlds_campaign_builder_draft_v1`), Step 1 UI right below `Style notes` (`.form-grid-two` selects `#builder-scenario-reply-length`, `#builder-scenario-prose-pov`, `#builder-scenario-prose-tense` + textarea `#builder-scenario-prose-sample` with `maxLength: 2000`), and final `createCampaignFromWizard` `wizardPayload`.
- Validate `proseSample` (length <= 2,000 & no forbidden control chars) in Step 1 Next (`:2515`), before `generateOpening` (`:4157`), and on `CreateCampaignBtn` (`:4403`) so users jumping via step pills cannot submit an invalid sample.
- Extend `#buildScenarioContext({ includeSecretPremise = false, includeProseSettings = false } = {})`:
  - Pass `{ includeSecretPremise: true, includeProseSettings: true }` in `buildOpeningContext` so `generateOpening` receives `replyLength`, `prosePov`, `proseTense`, `proseSample`.
  - Keep all other call sites omitting `proseSample`.

#### `public/components/InspectorDrawer.mjs`
- Extend per-slot sampling controls (both Campaign Settings and Global Default Editor) from 2 fields (`Temperature`, `Min P`) to 5 fields per slot inside the existing `.form-grid-two` container:
  - `Temperature` (`0`–`2`, blank = provider default)
  - `Min P` (`0`–`1`, blank = provider default)
  - `Freq. penalty` (`-2`–`2`, step `0.05`, placeholder `'Blank = omit'`)
  - `Pres. penalty` (`-2`–`2`, step `0.05`, placeholder `'Blank = omit'`)
  - `Reasoning` (`<select>`: `Provider default` / `Off (none)` / `Minimal` / `Low` / `Medium` / `High`)
- Update `InspectorDrawer.#DefaultSampling`, `#SamplingFields`, `#SamplingBounds`, `#SamplingLabels`, `#SamplingInputIdPrefix`, `#buildSamplingDraft`, and `#parseSamplingDraft` to match `CampaignModelSettings` defaults (`0.15` / `0.15` / `'none'` on prose slots; `''` / `''` / `'minimal'` on logic slots). Handle `reasoning` explicitly as an enum string (never numeric, never `null`) in both `#buildSamplingDraft` and `#parseSamplingDraft`. Zero inline `style` attributes and zero raw colors.

---

## Existing Test Collisions & Verification Plan

1. **Schema & Store (`tests/store.test.mjs`, `tests/solo-store.test.mjs`):**
   - Update schema version assertions (`tests/store.test.mjs:1868-1869`, `tests/solo-store.test.mjs:23`: `6` -> `7`, `Steps: [1..7]`); test v6 -> v7 upgrade preserves existing campaigns and populates defaults `'detailed'`, `'third_person'`, `'past'`, `''`.
   - Update existing `sampling` `deepEqual` slot expectations (`tests/store.test.mjs:8519-8526, 8665-8691`, `tests/solo-store.test.mjs:1402-1407`, `tests/http.test.mjs:9963-9970, 10123-10125`, `tests/scribe.test.mjs:8899-8900, 8935-8936, 8974-8981`, `tests/ui.test.mjs:980-986, 23780-23839`) to include `frequencyPenalty`, `presencePenalty`, and `reasoning`.
   - Test `CampaignModelSettings` defaults, legacy `{ temperature, minP }` JSON normalization picking up Wave 4 defaults without clobbering saved `temperature`/`minP` (W4), `mergeSamplingPatch` validation for `-2..2` penalties and `ReasoningEffort` enum.
2. **OpenRouter & Callers (`tests/openrouter.test.mjs`, `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, `tests/scribe.test.mjs`, `tests/brain.test.mjs`, `tests/generator.test.mjs`):**
   - Verify `OpenRouterClient` sends `frequency_penalty`, `presence_penalty`, and `reasoning: { effort, exclude: true }`, omits them when `null` / `'default'`, and rejects out-of-range/invalid values.
   - Verify every stage (`Director`, `Narrator`, `CharacterBrain`, `TurnEngine`, `ScribeService`, `PedantService`, `MuseService`, `BrainRoundService`, `CampaignGeneratorService`) forwards the 3 new sampling fields.
   - Verify `Narrator.buildMessages` and `CharacterBrain.buildMessages` apply all 4 `ReplyLength` tiers, both `ProsePov` options (including Ensemble `CharacterBrain` third-person self + `"you"` player under `Second person`), both `ProseTense` options, and `Narrator` few-shot `proseSample` calibration pair (strict role alternation with and without history, budgeted via `RequestBudget`, never in `CharacterBrain`).
   - Verify `Narrator.stripStrayTagLines` / `Narrator.narrate` strips standalone `<...>` lines and collapses `\n\n\n+` while preserving `"I <3 you"`, inline `<`, and `@Name:` / `@:` beats.
   - Verify `CampaignGeneratorService.generateOpening` includes `proseSample` & prose target when provided and never leaks `proseSample` to other generator methods.
3. **HTTP & UI (`tests/http.test.mjs`, `tests/ui.test.mjs`):**
   - Verify `POST /api/campaigns`, `PATCH /api/campaigns/:id`, `POST /api/campaigns/from-wizard`, and `PATCH /api/settings` persist and validate all 4 prose fields and all 3 new sampling fields (rejecting invalid inputs with 400).
   - Verify `CampaignModal`, `CampaignBuilderModal` (including legacy draft restore and `generateOpening` forwarding), and `InspectorDrawer` (Campaign Settings + Global Default Editor) render, edit, validate, disable while busy, and submit cleanly while passing the `public/**` Screen-Law, Security, and Code-Law static audit.
4. **Final Sweep:** Full 16-suite `node --test tests/*.test.mjs` regression sweep.
