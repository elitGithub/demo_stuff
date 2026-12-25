# RP Tuning Wave 4 Implementation Plan — Per-Campaign Prose Controls, OpenRouter Reasoning & Anti-Repetition Sampling, and Narrator Stray Tag Strip

Date: 2026-12-08
Spec: `docs/superpowers/specs/2026-12-08-rp-tuning-wave-4-design.md`
Scope: `universe/worlds`
Ledger: `docs/RP-TUNING-LEDGER.md` (Item `#16`; Decisions W1–W4)

Execution rule: one task at a time — implementer (with mandatory pre-report `git diff` code-law self-audit: matching `@param`/`@returns`/`@throws` on every touched signature, zero unused symbols/constants, zero magic strings/numbers, braces always, no single-letter or `_` variables, no single-caller private helpers, zero prose comments, zero emojis) -> orchestrator second diff audit -> adversarial reviewer -> orchestrator claim check -> operator commit before next task.

---

## Task 1: Store Enums, Schema v7 (`campaigns` Prose Columns), `SqliteStore` & `Router` Prose Fields

### Files
- Create: `src/store/enums/ReplyLength.mjs`
- Create: `src/store/enums/ProsePov.mjs`
- Create: `src/store/enums/ProseTense.mjs`
- Create: `src/store/enums/ReasoningEffort.mjs`
- Edit: `src/store/schema.sql`
- Edit: `src/store/SchemaUpgrades.mjs`
- Edit: `src/store/SqliteStore.mjs`
- Edit: `src/http/Router.mjs`
- Edit: `tests/store.test.mjs`, `tests/solo-store.test.mjs`, `tests/http.test.mjs`

### Exact Changes
1. **Create 4 frozen enums (`src/store/enums/`):**
   - `ReplyLength.mjs`: `Compact: 'compact'` (`'Compact'`), `Standard: 'standard'` (`'Standard'`), `Detailed: 'detailed'` (`'Detailed'`), `Novelistic: 'novelistic'` (`'Novelistic'`), `Default: 'detailed'`, `AllValues`, `label(value)` throwing `RangeError`.
   - `ProsePov.mjs`: `ThirdPerson: 'third_person'` (`'Third person'`), `SecondPerson: 'second_person'` (`'Second person'`), `Default: 'third_person'`, `AllValues`, `label(value)` throwing `RangeError`.
   - `ProseTense.mjs`: `Past: 'past'` (`'Past'`), `Present: 'present'` (`'Present'`), `Default: 'past'`, `AllValues`, `label(value)` throwing `RangeError`.
   - `ReasoningEffort.mjs`: `Default: 'default'` (`'Provider default'`), `None: 'none'` (`'Off (none)'`), `Minimal: 'minimal'` (`'Minimal'`), `Low: 'low'` (`'Low'`), `Medium: 'medium'` (`'Medium'`), `High: 'high'` (`'High'`), `AllValues`, `label(value)` throwing `RangeError`.
2. **`src/store/schema.sql` (`campaigns` table):**
   - Add right after `style_notes TEXT NOT NULL DEFAULT '',`:
     - `reply_length TEXT NOT NULL DEFAULT 'detailed',`
     - `prose_pov TEXT NOT NULL DEFAULT 'third_person',`
     - `prose_tense TEXT NOT NULL DEFAULT 'past',`
     - `prose_sample TEXT NOT NULL DEFAULT '',`
3. **`src/store/SchemaUpgrades.mjs`:**
   - Bump `SchemaUpgrades.Latest = 7`.
   - Add frozen column name & `ALTER TABLE` SQL constants to `SchemaUpgrades.Settings` (`ReplyLengthColumn`, `ProsePovColumn`, `ProseTenseColumn`, `ProseSampleColumn`, `AddReplyLengthSql`, `AddProsePovSql`, `AddProseTenseSql`, `AddProseSampleSql`).
   - Append frozen step `{ version: 7, apply(db) { ... } }` adding each missing column guarded by `!SchemaUpgrades.hasColumn(...)`.
4. **`src/store/SqliteStore.mjs`:**
   - Import `ReplyLength`, `ProsePov`, `ProseTense`.
   - Add frozen constants: `MaxProseSampleLength: 2000`, `ProseSampleForbiddenPattern: /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/`, and prose error messages (`ProseSampleStringError`, `ProseSampleLengthError`, `ProseSampleCharsError`).
   - Add `'replyLength'`, `'prosePov'`, `'proseTense'`, `'proseSample'` to `WizardAllowedKeys`, `WizardCampaignFields`, and `updateCampaign` local `allowedKeys`.
   - Update `InsertCampaignSql` and `UpdateCampaignSql` to include `reply_length`, `prose_pov`, `prose_tense`, `prose_sample` right after `style_notes`.
   - Add shared private helper `#validateProseSettings(input, fallback)` called by `createCampaign`, `updateCampaign`, and `createCampaignFromWizard` (multiple callers):
     - Validates `replyLength` via `ReplyLength.label(...)` (defaulting to `fallback.replyLength`), `prosePov` via `ProsePov.label(...)` (defaulting to `fallback.prosePov`), `proseTense` via `ProseTense.label(...)` (defaulting to `fallback.proseTense`).
     - Validates `proseSample`: must be `typeof === 'string'` (`TypeError`), `!ProseSampleForbiddenPattern.test(...)` (`RangeError`), `Array.from(...).length <= MaxProseSampleLength` (`RangeError`), persisted verbatim (preserving newlines).
   - Update `#mapCampaign(row, defaultSettings)` to map `replyLength: row.reply_length`, `prosePov: row.prose_pov`, `proseTense: row.prose_tense`, `proseSample: row.prose_sample`.
5. **`src/http/Router.mjs`:**
   - Add `'replyLength'`, `'prosePov'`, `'proseTense'`, `'proseSample'` to `Router.#Solo.CampaignCreateKeys`.

### Existing Test Collisions & Break-It Tests
- `tests/store.test.mjs:1868-1869`: update `LatestVersion: 7`, `Steps: [1, 2, 3, 4, 5, 6, 7]`.
- `tests/solo-store.test.mjs:23`: update `ExpectedSchemaLatest: 7`.
- Add break-it tests in `tests/store.test.mjs`:
  - All 4 enum `label()` mappings and unknown-value `RangeError`.
  - v6 -> v7 upgrade preserves existing campaigns and populates `'detailed'`, `'third_person'`, `'past'`, `''`.
  - `createCampaign`, `updateCampaign`, and `createCampaignFromWizard` persist all 4 prose fields (including 2,000-codepoint astral/multiline `proseSample`), reject invalid enums (`RangeError`), non-string `proseSample` (`TypeError`), 2,001-codepoint `proseSample` (`RangeError`), and NUL/control-char `proseSample` (`RangeError`) while allowing `\n`, `\r`, `\t`, `<`, `>`.
- Add break-it tests in `tests/http.test.mjs`:
  - `POST /api/campaigns`, `PATCH /api/campaigns/:id`, and `POST /api/campaigns/from-wizard` persist all 4 prose fields and return HTTP 400 on invalid enum, over-length `proseSample`, control chars, or non-string `proseSample`.
- Run: `node --test tests/store.test.mjs tests/solo-store.test.mjs tests/http.test.mjs`.

---

## Task 2: Per-Slot `frequencyPenalty`, `presencePenalty` & `reasoning` (`CampaignModelSettings`, `OpenRouterClient`, All 10 LLM Callers)

### Files
- Edit: `src/store/CampaignModelSettings.mjs`
- Edit: `src/openrouter/OpenRouterClient.mjs`
- Edit: `src/engine/ReplyStream.mjs`
- Edit: `src/engine/Director.mjs`
- Edit: `src/engine/Narrator.mjs`
- Edit: `src/engine/CharacterBrain.mjs`
- Edit: `src/engine/TurnEngine.mjs`
- Edit: `src/scribe/ScribeService.mjs`
- Edit: `src/scribe/PedantService.mjs`
- Edit: `src/scribe/MuseService.mjs`
- Edit: `src/brain/BrainRoundService.mjs`
- Edit: `src/generator/CampaignGeneratorService.mjs`
- Edit: `tests/store.test.mjs`, `tests/solo-store.test.mjs`, `tests/openrouter.test.mjs`, `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, `tests/scribe.test.mjs`, `tests/generator.test.mjs`, `tests/http.test.mjs`

### Exact Changes
1. **`src/store/CampaignModelSettings.mjs`:**
   - Import `ReasoningEffort`.
   - Extend `Settings.SamplingFields` (`FrequencyPenalty: 'frequencyPenalty'`, `PresencePenalty: 'presencePenalty'`, `Reasoning: 'reasoning'`), `SamplingFieldKeys`, `SamplingFieldSet`, and `SamplingBounds` (`MinPenalty: -2`, `MaxPenalty: 2`).
   - Update `Settings.DefaultSampling`:
     - `director`: `{ temperature: 0.3, minP: null, frequencyPenalty: null, presencePenalty: null, reasoning: ReasoningEffort.Minimal }`
     - `composer`: `{ temperature: 0.7, minP: 0.06, frequencyPenalty: 0.15, presencePenalty: 0.15, reasoning: ReasoningEffort.None }`
     - `main`: `{ temperature: 0.7, minP: 0.06, frequencyPenalty: 0.15, presencePenalty: 0.15, reasoning: ReasoningEffort.None }`
     - `recurring`: `{ temperature: 0.7, minP: 0.06, frequencyPenalty: 0.15, presencePenalty: 0.15, reasoning: ReasoningEffort.None }`
     - `scribe`: `{ temperature: 0.2, minP: null, frequencyPenalty: null, presencePenalty: null, reasoning: ReasoningEffort.Minimal }`
     - `brainRound`: `{ temperature: 0.3, minP: null, frequencyPenalty: null, presencePenalty: null, reasoning: ReasoningEffort.Minimal }`
   - Add frozen `ReasoningSet: Object.freeze(new Set(ReasoningEffort.AllValues))` and `Messages.reasoningType(fieldPath)` / `Messages.reasoningInvalid(fieldPath)`.
   - In `normalizeSampling(rawValue, fallbackSampling = null)` (Decision W4 Option A): overlay `frequencyPenalty` and `presencePenalty` via `isValidSamplingValue(val, MinPenalty, MaxPenalty)` (normalizing `-0` -> `0`) and overlay `reasoning` when `typeof val === 'string' && settings.ReasoningSet.has(val)` so legacy `{ temperature, minP }` JSON blobs inherit Wave 4 defaults without overwriting saved `temperature`/`minP`.
   - In `mergeSamplingPatch(currentSampling, patchValue)`: validate `frequencyPenalty`/`presencePenalty` (`null` or finite number in `[-2, 2]`) and `reasoning` (`typeof === 'string'` -> `TypeError` otherwise; `ReasoningEffort.label(val)` -> `RangeError` if unknown; `null` throws `TypeError`).
2. **`src/openrouter/OpenRouterClient.mjs`:**
   - Import `ReasoningEffort`.
   - Add frozen `Settings`: `PenaltyMin: -2`, `PenaltyMax: 2`, `FrequencyPenaltyError`, `PresencePenaltyError`, `ReasoningTypeError`.
   - In `complete`, `stream`, `#prepareRequest`: accept optional `frequencyPenalty`, `presencePenalty`, `reasoning`:
     - Validate `frequencyPenalty` / `presencePenalty` (finite number in `[-2, 2]` when non-null/defined) -> set `payload.frequency_penalty` / `payload.presence_penalty` (normalizing `-0` -> `0`); omit when `null`/`undefined`.
     - Validate `reasoning` (when non-null/defined: require `typeof === 'string'` -> `TypeError`, then `ReasoningEffort.label(reasoning)` -> `RangeError`). When `reasoning !== ReasoningEffort.Default`, set `payload.reasoning = { effort: reasoning, exclude: true }`. When `reasoning === ReasoningEffort.Default` or `null`/`undefined`, omit `payload.reasoning`.
3. **Forward `frequencyPenalty`, `presencePenalty`, `reasoning` through all 10 runtime callers:**
   - `ReplyStream.run`: accept `frequencyPenalty = null, presencePenalty = null, reasoning = null` and pass to `client.stream`.
   - `Director.planTurn`: accept and pass to `client.complete`.
   - `Narrator.narrate`: accept and pass to `ReplyStream.run`.
   - `CharacterBrain.reply`: accept and pass to `ReplyStream.run`.
   - `TurnEngine.mjs`: pass from `settings.sampling.director`, `settings.sampling.composer`, and `brainSampling` (`main`/`recurring`).
   - `ScribeService.mjs`: pass from `scribeSampling` at all 3 `client.complete` calls (`:870`, `:903`, `:1042`).
   - `PedantService.mjs`: pass from `scribeSampling` at `:470`.
   - `MuseService.mjs`: pass from `scribeSampling` at `:230`.
   - `BrainRoundService.mjs`: include `frequencyPenalty`, `presencePenalty`, `reasoning` on frozen `roundSampling` and `summarySampling` and pass at `:532` and `:699`.
   - `CampaignGeneratorService.mjs`: pass from `directorSampling` in `#callModel` (`:1208`).

### Existing Test Collisions & Break-It Tests
- Update existing `sampling` `deepEqual` assertions for the 3 new slot keys:
  - `tests/store.test.mjs:8519-8526, 8665-8691`
  - `tests/solo-store.test.mjs:1402-1407`
  - `tests/http.test.mjs:9963-9970, 10123-10125`
  - `tests/scribe.test.mjs:8899-8900, 8935-8936, 8974-8981`
- Add break-it tests:
  - `tests/store.test.mjs`: legacy `{ temperature: 0.9, minP: 0.1 }` JSON normalizes to keep `0.9`/`0.1` while inheriting `frequencyPenalty: 0.15`, `presencePenalty: 0.15`, `reasoning: 'none'` (prose) / `null`/`null`/`'minimal'` (logic); `-0` normalizes to `0`; rejects `-2.01`, `2.01`, `NaN`, non-number penalties, `reasoning: null`, and unknown `reasoning` strings.
  - `tests/openrouter.test.mjs`: `complete` & `stream` send `frequency_penalty`, `presence_penalty`, `reasoning: { effort, exclude: true }`, omit them when `null` / `'default'`, reject out-of-range penalties and invalid `reasoning`.
  - `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, `tests/scribe.test.mjs`, `tests/generator.test.mjs`: verify per-campaign `frequencyPenalty`, `presencePenalty`, and `reasoning` reach `client.complete` / `client.stream` on every stage (`Director`, `Narrator`, `CharacterBrain`, `Scribe`, `Pedant`, `Muse`, `BrainRound`, `CampaignGenerator`).
  - `tests/http.test.mjs`: `PATCH /api/settings` & `PATCH /api/campaigns/:id` persist and validate `frequencyPenalty`, `presencePenalty`, `reasoning` (400 on invalid range/type/enum).
- Run: `node --test tests/store.test.mjs tests/solo-store.test.mjs tests/openrouter.test.mjs tests/engine.test.mjs tests/solo-engine.test.mjs tests/scribe.test.mjs tests/generator.test.mjs tests/http.test.mjs`.

---

## Task 3: Engine Prose Controls (`ProseGuidance`, `Narrator`, `CharacterBrain`, `CampaignGeneratorService.generateOpening`) & Narrator Stray Tag Strip

### Files
- Create: `src/engine/ProseGuidance.mjs`
- Edit: `src/engine/Narrator.mjs`
- Edit: `src/engine/CharacterBrain.mjs`
- Edit: `src/generator/CampaignGeneratorService.mjs`
- Edit: `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, `tests/generator.test.mjs`, `tests/http.test.mjs`

### Exact Changes
1. **Create `src/engine/ProseGuidance.mjs`:**
   - Frozen helper class resolving `{ replyLength, prosePov, proseTense, proseSample }` from a campaign/scenario object (defaulting `undefined` fields to `ReplyLength.Default` / `ProsePov.Default` / `ProseTense.Default` / `''`; validating present values via enum `label()` and `ArgumentCheck.requireString` for `proseSample`).
   - Provides frozen lookups:
     - `soloRuleParagraphTarget(replyLength)`: `'1–2 paragraphs'` / `'2–3 paragraphs'` / `'3–5 full, lively paragraphs'` / `'5–8 rich paragraphs'`.
     - `soloStageParagraphTarget(replyLength)`: `'1–2 paragraphs'` / `'2–3 paragraphs'` / `'3–5 full paragraphs'` / `'5–8 rich paragraphs'`.
     - `ensembleNarratorRuleParagraphTarget(replyLength)`: `'1–2 short paragraphs'` / `'1–2 full paragraphs'` / `'2–3 full, lively paragraphs'` / `'3–5 rich paragraphs'`.
     - `characterBrainRuleParagraphTarget(replyLength)`: `'1–2 short paragraphs'` / `'1–2 full paragraphs'` / `'2–3 full, expressive paragraphs'` / `'3–5 rich paragraphs'`.
     - `ensembleStageParagraphTarget(replyLength)`: `'1–2 short paragraphs'` / `'1–2 full paragraphs'` / `'2–3 full paragraphs'` / `'3–5 rich paragraphs'`.
     - `narratorRuleVoice(prosePov, proseTense)` & `narratorStageVoice(prosePov, proseTense)` (`third-person past-tense` / `third-person present-tense` / `second-person ("you" for the player character) past-tense` / `second-person ("you" for the player character) present-tense`, and compact stage equivalents `third-person past`, `third-person present`, `second-person past`, `second-person present`).
     - `characterTensePhrase(proseTense)` (`past-tense` / `present-tense`), `characterStageTense(proseTense)` (`past` / `present`), and tense-matched dialogue examples (`said`/`clanked` vs `says`/`clanks`; `said`/`setting` vs `says`/`setting`).
     - `narratorCalibrationUserLine`: `'[Style calibration — sample of the target narrative prose voice, cadence, and diction; not part of the current scene or canon.]'`.
2. **`src/engine/Narrator.mjs`:**
   - Import `ProseGuidance`, `ProsePov`.
   - Add frozen `Settings`: `RoleAssistant: 'assistant'`, `StrayTagLinePattern: /^<[^<>]*>$/`, `ExcessBlankLinesPattern: /\n{3,}/g`, `CarriageReturnPattern: /\r\n?/g`, `SecondPersonPlayerHint` (when `prosePov === ProsePov.SecondPerson`, clarify referring to the player character as `"you"` while preserving player agency).
   - In `buildMessages`:
     - Resolve prose config via `ProseGuidance.resolve(campaign)`.
     - Use `ProseGuidance` in Solo Rule 3 (`:192`), **Ensemble Rule 1 (`:197`)**, Ensemble Rule 5 (`:201`), and Solo/Ensemble `[Stage note]` (`:253-254`), preserving default Wave 3 wording verbatim under `Detailed` + `ThirdPerson` + `Past`.
     - When `trimmedProseSample.length > 0`, build a 2-message frozen `proseCalibrationMessages` pair (`user`: `ProseGuidance.Settings.NarratorCalibrationUserLine`, `assistant`: `trimmedProseSample`) and insert `...proseCalibrationMessages` right after `system` and immediately before `...mergedHistory`.
   - Add `static stripStrayTagLines(text)`:
     - Normalizes `\r\n`/`\r` -> `\n`, splits on `\n`, drops any line where `line.trim()` matches `StrayTagLinePattern` (`/^<[^<>]*>$/`), rejoins with `\n`, collapses `/\n{3,}/g` -> `'\n\n'`, returns `.trim()`.
   - In `narrate`: replace `resolvedVisible.trim()` with `Narrator.stripStrayTagLines(resolvedVisible)`.
3. **`src/engine/CharacterBrain.mjs`:**
   - Import `ProseGuidance`, `ProsePov`.
   - In `buildMessages`:
     - Resolve prose config via `ProseGuidance.resolve(campaign)` (NEVER read or emit `campaign.proseSample`).
     - Update Rule 2 (`:302`) and `[Stage note]` (`:352`) with campaign `ProseTense` and Ensemble `ReplyLength` targets (preserving default Wave 3 strings verbatim under `Detailed` + `ThirdPerson` + `Past`).
     - When `prosePov === ProsePov.SecondPerson` (Decision W3 Option A): include explicit instruction in Rule 2 to narrate `${characterName}`'s own actions in third person while referring to the player character as `"you"`.
4. **`src/generator/CampaignGeneratorService.mjs` (`generateOpening`):**
   - Import `ProseGuidance`.
   - In `generateOpening`:
     - Validate `scenario.replyLength`, `scenario.prosePov`, `scenario.proseTense`, `scenario.proseSample` strictly whenever `!== undefined` (`ProseGuidance.resolve(scenario)` plus `SqliteStore.Settings.MaxProseSampleLength` / `ProseSampleForbiddenPattern`, throwing `TypeError`/`RangeError`).
     - When any of `replyLength`, `prosePov`, `proseTense` is provided on `scenario`, append a `PROSE TARGET:` user section describing the chosen length, POV, and tense.
     - When `trimmedProseSample.length > 0`, append a `PROSE STYLE SAMPLE (match this narrative voice, cadence, and diction — do not copy its events or characters):\n${trimmedProseSample}` user section.
     - Never leak `proseSample` in any other generator method.

### Break-It Tests
- `tests/engine.test.mjs` & `tests/solo-engine.test.mjs`:
  - Verify `Narrator.buildMessages` (Solo + Ensemble) adapts Solo Rule 3, Ensemble Rule 1, Ensemble Rule 5, and `[Stage note]` across all 4 `ReplyLength` values, `SecondPerson` POV, and `Present` tense, while defaults stay 100% compatible with existing Wave 3 assertions.
  - Verify `Narrator` injects `proseSample` as a native `user`/`assistant` pair immediately before `mergedHistory` with strict `user`/`assistant` alternation across: empty history, opening-only `assistant` history, `user`-ending history, and multi-turn history; verify `TurnEngine` budgets `proseSample` under `RequestBudget`; verify blank `proseSample` emits no calibration pair.
  - Verify `Narrator.stripStrayTagLines` and `Narrator.narrate` drop standalone `<scene_end>`, `</narration>`, `  <meta>  ` lines and collapse `\n\n\n+` -> `\n\n`, while preserving `"I <3 you"`, `"3 < 5"`, `"<tag> inline prose"`, `"<a><b>"`, and `@Slaver:` / `@:` Ensemble beats; verify all-stray-tag output returns `''`.
  - Verify `CharacterBrain.buildMessages` applies `ReplyLength`, `ProseTense`, and `SecondPerson` (third-person self + `"you"` player) and NEVER emits `campaign.proseSample`.
- `tests/generator.test.mjs` & `tests/http.test.mjs`:
  - Verify `generateOpening` (and `POST /api/generator/opening`) includes `PROSE STYLE SAMPLE` and `PROSE TARGET` when present, rejects invalid enum / over-length / control-char `proseSample` with `RangeError`/`TypeError` (HTTP 400), and never leaks `proseSample` into `generateCharacter`, `regenerateCharacterField`, `generateEncounterConfig`, `generateGlossary`, or `generateEncounterNpcs`.
- Run: `node --test tests/engine.test.mjs tests/solo-engine.test.mjs tests/generator.test.mjs tests/http.test.mjs`.

---

## Task 4: Frontend UI (`CampaignModal`, `CampaignBuilderModal`, `InspectorDrawer`), Ledgers & Full 16-Suite Verification Sweep

### Files
- Edit: `public/components/CampaignModal.mjs`
- Edit: `public/components/CampaignBuilderModal.mjs`
- Edit: `public/components/InspectorDrawer.mjs`
- Edit: `docs/RP-TUNING-LEDGER.md`
- Edit: `docs/MAJOR-TASKS-LEDGER.md`
- Edit: `tests/ui.test.mjs`
- *(Do NOT create new files under `public/components/` — `tests/ui.test.mjs:1369-1393` asserts the exact file list.)*

### Exact Changes
1. **`public/components/CampaignModal.mjs`:**
   - Add frozen constants for `#ReplyLengthOptions`, `#ProsePovOptions`, `#ProseTenseOptions`, `#Defaults.MaxProseSampleLength: 2000`, `#ProseSampleForbiddenPattern`, IDs (`ReplyLengthSelect: 'campaign-reply-length-select'`, `ProsePovSelect: 'campaign-prose-pov-select'`, `ProseTenseSelect: 'campaign-prose-tense-select'`, `ProseSampleInput: 'campaign-prose-sample-input'`), labels/placeholder, and validation errors.
   - In `open(...)`: hydrate `values.replyLength`, `values.prosePov`, `values.proseTense`, `values.proseSample` (defaulting missing values to `'detailed'`, `'third_person'`, `'past'`, `''`).
   - In `#render(...)`: right after `Style notes`, render a `.form-grid-two` container with the 3 selects (`Reply length`, `POV`, `Tense`) followed by the `Prose sample (optional)` textarea (`maxLength: 2000`, `rows: TitleRows`, `disabled: isBusy`).
   - On submit: validate `proseSample` (length <= 2,000 codepoints and no forbidden control chars) and include `replyLength`, `prosePov`, `proseTense`, `proseSample` on `payload` (both Create and Edit).
2. **`public/components/CampaignBuilderModal.mjs`:**
   - Add optional `maxLength` support to `#createTextControl` (`:1609-1655`).
   - Add frozen option arrays, IDs (`ScenarioReplyLengthSelect: 'builder-scenario-reply-length'`, `ScenarioProsePovSelect: 'builder-scenario-prose-pov'`, `ScenarioProseTenseSelect: 'builder-scenario-prose-tense'`, `ScenarioProseSampleInput: 'builder-scenario-prose-sample'`), labels/placeholder, and prose-sample validation helper (`#validateProseSample(value)`).
   - Wire `replyLength`, `prosePov`, `proseTense`, `proseSample` into `#createFreshState`, legacy-safe `localStorage` draft restore (without bumping `worlds_campaign_builder_draft_v1`), Step 1 UI right below `Style notes` (`.form-grid-two` + textarea with `maxLength: 2000`), and `createCampaignFromWizard` `wizardPayload`.
   - Validate `proseSample` in Step 1 Next (`:2515`), before `generateOpening` (`:4157`), and on `CreateCampaignBtn` (`:4403`).
   - Extend `#buildScenarioContext({ includeSecretPremise = false, includeProseSettings = false } = {})`: pass `{ includeSecretPremise: true, includeProseSettings: true }` ONLY in `buildOpeningContext` (`:4161`), omitting prose fields/sample from all other generator call sites.
3. **`public/components/InspectorDrawer.mjs`:**
   - Extend `#DefaultSampling`, `#SamplingFields`, `#SamplingBounds` (`MinPenalty: -2`, `MaxPenalty: 2`, `PenaltyStep: '0.05'`), `#SamplingInputIdPrefix`, `#SamplingLabels`, and add `#ReasoningOptions` (`Provider default` / `Off (none)` / `Minimal` / `Low` / `Medium` / `High`) and `#ReasoningValueSet`.
   - Render `Freq. penalty`, `Pres. penalty`, and `Reasoning` `<select>` alongside `Temperature` and `Min P` inside the existing `.form-grid-two` container (`#renderModelAndSamplingFields`, covering both Campaign Settings and Global Default Editor).
   - Update `#buildSamplingDraft` and `#parseSamplingDraft` to handle `frequencyPenalty` / `presencePenalty` (`-2..2` or `null` when blank) and `reasoning` as a validated enum string (never numeric, never `null`), filling missing legacy keys from `#DefaultSampling`.
4. **`docs/RP-TUNING-LEDGER.md` & `docs/MAJOR-TASKS-LEDGER.md`:**
   - Mark Wave 4 (`#16`) `Done (2026-12-08)` in `RP-TUNING-LEDGER.md`.
   - Add Wave 4 to `Completed Foundations` in `MAJOR-TASKS-LEDGER.md` and promote **Story Drive Stages 3–5** as next under `Upcoming Major Tasks`.

### Existing Test Collisions, Break-It Tests & Full Sweep
- Update existing sampling fixtures in `tests/ui.test.mjs` (`buildBrowserSettings` `:980-986` and `createPerCampaignHarness` `:23780-23839`) so existing Inspector tests match the 5-field sampling shape.
- Add dedicated `WAVE_4_PROSE_AND_SAMPLING_UI_SUITE` in `tests/ui.test.mjs`:
  - `CampaignModal`: Create defaults (`detailed`/`third_person`/`past`/`''`), Edit hydration & missing-field fallback, busy disabling, over-length/control-char `proseSample` validation error, and Create/Edit submit payloads.
  - `CampaignBuilderModal`: Step 1 rendering & `localStorage` save, legacy draft restore without prose keys, `proseSample` validation on Step 1 Next / `generateOpening` / Create, `generateOpening` receiving prose settings + `proseSample` while other generator callbacks omit `proseSample`, and `createCampaignFromWizard` payload.
  - `InspectorDrawer`: Campaign Settings and Global Default Editor render all 5 controls per slot (`Temperature`, `Min P`, `Freq. penalty`, `Pres. penalty`, `Reasoning`), hydrate legacy `{ temperature, minP }` payloads with Wave 4 defaults, reject out-of-range penalties (`-2.1`, `2.1`), disable while busy, and submit all 5 fields cleanly.
- Run `node --test tests/ui.test.mjs` (verifying `Static Screen-Law, Security, and Code-Law Audit across public/**`), followed by the full 16-suite verification sweep (`node --test tests/*.test.mjs`).
