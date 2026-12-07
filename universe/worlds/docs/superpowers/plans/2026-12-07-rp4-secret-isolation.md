# RP #4 Implementation Plan — Secret Premise Isolation, Glossary in CharacterBrain, Solo Player Privacy & Hidden Card Features

Date: 2026-12-07
Spec: `docs/superpowers/specs/2026-12-07-rp4-secret-isolation-design.md`
Scope: `universe/worlds`
Ledger: `docs/RP-TUNING-LEDGER.md` (Item #4; Decisions R1–R4)

Execution rule: one task at a time — implementer (with mandatory pre-report `git diff` code-law self-audit: matching `@param`/`@returns`/`@throws` on every touched signature, zero unused symbols/constants, zero magic strings/numbers, braces always, no single-letter or `_` variables, no single-caller private helpers, zero prose comments, zero emojis) -> orchestrator second diff audit -> adversarial reviewer -> orchestrator claim check -> operator commit before next task.

---

## Task 1: Schema v6 (`secret_premise`), `SqliteStore`, `Router` & `CardFiling` Hidden `features`

### Files
- Edit: `src/store/schema.sql`
- Edit: `src/store/SchemaUpgrades.mjs`
- Edit: `src/store/SqliteStore.mjs`
- Edit: `src/http/Router.mjs`
- Edit: `src/scribe/CardFiling.mjs`
- Edit: `tests/store.test.mjs`, `tests/solo-store.test.mjs`, `tests/http.test.mjs`, `tests/scribe.test.mjs`

### Exact Changes
1. **`src/store/schema.sql` (`:13-30`):**
   - Add `secret_premise TEXT NOT NULL DEFAULT '',` right after `premise TEXT NOT NULL DEFAULT '',` in `CREATE TABLE IF NOT EXISTS campaigns`.
2. **`src/store/SchemaUpgrades.mjs` (`:7`, `:9-27`, `:120-159`):**
   - Set `SchemaUpgrades.Latest = 6`.
   - Add frozen constants to `SchemaUpgrades.Settings`:
     - `SecretPremiseColumn: 'secret_premise'`
     - `AddSecretPremiseSql: "ALTER TABLE campaigns ADD COLUMN secret_premise TEXT NOT NULL DEFAULT ''"`
   - Append frozen step `{ version: 6, apply(db) { ... } }` adding `secret_premise` when `!SchemaUpgrades.hasColumn(db, settings.CampaignsTable, settings.SecretPremiseColumn)`.
3. **`src/store/SqliteStore.mjs`:**
   - Add `'secretPremise'` to `SqliteStore.Settings.WizardAllowedKeys` (`:85`), `SqliteStore.Settings.WizardCampaignFields` (`:142`), and local `allowedKeys` in `updateCampaign` (`:804-819`).
   - Update `InsertCampaignSql` (`:352-356`) and `UpdateCampaignSql` (`:357-362`) to include `secret_premise` right after `premise`.
   - In `createCampaign(input = {})`: accept `secretPremise = ''`, validate `typeof secretPremise === 'string'` (`TypeError('secretPremise must be a string.')`), bind right after `premise`.
   - In `updateCampaign(campaignId, patch)` (`:839-845`): mirror `premise` — `let secretPremise = existing.secretPremise; if (patch.secretPremise !== undefined) { if (typeof patch.secretPremise !== 'string') { throw new TypeError('secretPremise must be a string.'); } secretPremise = patch.secretPremise; }`, bind right after `premise`.
   - In `createCampaignFromWizard(input = {})`: accept optional `secretPremise = ''`, validate string (`TypeError`), pass into campaign insert.
   - In `#mapCampaign(row, defaultSettings)` (`:5522-5541`): include `secretPremise: row.secret_premise` right after `premise: row.premise`.
4. **`src/http/Router.mjs` (`:146-160`):**
   - Add `'secretPremise'` to `Router.#Solo.CampaignCreateKeys` so `POST /api/campaigns` accepts optional `secretPremise` (and rejects non-string with HTTP 400).
5. **`src/scribe/CardFiling.mjs` (`:11-48`, `:145`):**
   - Add explicit boolean `hidden` to every slot in `CardFiling.Slots`:
     - `age`, `hair`, `eyes`, `build`, `face`: `hidden: false`
     - `features`: `hidden: true`
   - In `CardFiling.operations(...)` (`:145`): set `hidden: slot.hidden`.

### Existing Test Collisions & Break-It Tests
- `tests/store.test.mjs:1868-1869`: update `LatestVersion: 6`, `Steps: [1, 2, 3, 4, 5, 6]`; add v5 -> v6 upgrade test proving existing campaign keeps `premise` and gets `secretPremise === ''`; verify `createCampaign` / `updateCampaign` / `createCampaignFromWizard` persist `secretPremise` and reject non-string with `TypeError`.
- `tests/solo-store.test.mjs:23`: update `ExpectedSchemaLatest: 6`.
- `tests/http.test.mjs`: verify `POST /api/campaigns`, `PATCH /api/campaigns/:id`, and `POST /api/campaigns/from-wizard` accept/persist `secretPremise` and reject non-string with `400`.
- `tests/scribe.test.mjs:4964`: update `feature` slot expectation from `hidden: false` to `hidden: true`; add real-flow integration test proving:
  1. Card-filed `features` are visible to the owner's `StorySlice` (`ScribeKnowledge.listeners`), invisible to another cast member's `StorySlice` on Turn 1, and trigger a `PedantService` `LEAKS` finding if another cast member mentions them prematurely.
  2. Re-editing a previously card-filed `features` field replaces the old tracked `hidden: false` fact with `hidden: true` while leaving untracked public story `feature` facts intact.
- Run under memory/time limits: `tests/store.test.mjs`, `tests/solo-store.test.mjs`, `tests/http.test.mjs`, `tests/scribe.test.mjs`.

---

## Task 2: Engine Secret Isolation (`Director`, `Narrator`, `CharacterBrain`, `TurnEngine`) & Scribe `secretPremise`

### Files
- Edit: `src/engine/Director.mjs`
- Edit: `src/engine/Narrator.mjs`
- Edit: `src/engine/CharacterBrain.mjs`
- Edit: `src/engine/TurnEngine.mjs`
- Edit: `src/scribe/ScribeAnalyzer.mjs`
- Edit: `src/scribe/ScribeService.mjs`
- Edit: `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, `tests/scribe.test.mjs`
- Leave `src/engine/CampaignLines.mjs` and `src/brain/BrainRoundRequest.mjs` untouched.

### Exact Changes
1. **`src/engine/Director.mjs`:**
   - Split `Director.Settings.PlayerSummaryFields` (`:169-181`) into two frozen arrays:
     - `PlayerVisibleFields`: `age`, `hair`, `eyes`, `height`, `body`, `face` (`Age`, `Hair`, `Eyes`, `Height`, `Body`, `Face`)
     - `PlayerPrivateFields`: `features`, `personalitySummary`, `traits`, `scenario`, `characterNote` (`Features`, `Personality`, `Traits`, `Background`, `Notes`)
   - Add frozen constants:
     - `PlayerPrivateHeading: 'Private player details (hidden from NPCs unless revealed in play):'`
     - `SecretPremiseHeading: 'SECRET PREMISE (GM / player-only — do NOT reveal to NPCs or cast unless revealed in play):'`
   - In `Director.formatPlayerSummary(playerChar)` (`:237-270`):
     - Collect `visibleLines` (`Name: ...` + non-empty `PlayerVisibleFields`) and `privateLines` (non-empty `PlayerPrivateFields`).
     - Build `sections`: push `visibleLines.join('\n')` if non-empty; push `${PlayerPrivateHeading}\n${privateLines.join('\n')}` if `privateLines.length > 0`.
     - Return `sections.join('\n')` (never a leading newline when `visibleLines` is empty; returns `''` when both are empty).
   - In `Director.planTurn` (`:483`, `:627`, `:862`):
     - Compute `const secretPremiseBody = typeof campaign.secretPremise === 'string' && campaign.secretPremise.trim().length > 0 ? campaign.secretPremise.trim() : settings.EmptyText;`.
     - In BOTH Solo (`:627`) and Ensemble (`:862`), right after `CAMPAIGN PREMISE:\n${premiseBody}`, push `${settings.SecretPremiseHeading}\n${secretPremiseBody}` when `secretPremiseBody.length > 0`.
2. **`src/engine/Narrator.mjs`:**
   - Add frozen `Tag.SecretPremise: 'secret_premise'`, `Field.CampaignSecretPremise: 'campaign.secretPremise'`, `SoloSecretRule: 'Secret boundaries: Treat <secret_premise> and private <player> details as GM-only knowledge—NPCs and walk-ons NEVER know, suspect, or reference them unless explicitly revealed in play.'`, `EnsembleSecretRule: 'Secret boundaries: Treat <secret_premise> as GM-only knowledge—walk-ons and non-cast NPCs NEVER know, suspect, or reference anything in <secret_premise> unless explicitly revealed in play.'`.
   - Update JSDoc on `buildMessages` (`:77`) and `narrate` (`:261`) to include `secretPremise?: string` on `campaign`.
   - Validate `if (campaign.secretPremise !== undefined) { ArgumentCheck.requireString(campaign.secretPremise, settings.Field.CampaignSecretPremise); }`.
   - Immediately after `<campaign>` (`:164`), emit `TagBlock.wrapTextIfAny(settings.Tag.SecretPremise, trimmedSecretPremise)` when non-empty.
   - Insert `SoloSecretRule` / `EnsembleSecretRule` inside `<rules>` **immediately before `6. Output:`** (after `RIGHT:` in Solo; after `Forced encounter disposition:` in Ensemble).
3. **`src/engine/CharacterBrain.mjs`:**
   - Add frozen `Tag.Glossary: 'glossary'`, `Field.GlossaryText: 'glossaryText'`, `CanonRuleWithGlossary: 'Act only on what is in your story state, world glossary, and what you witnessed.'`, `CanonRuleWithoutGlossary: 'Act only on what is in your story state and what you witnessed.'`.
   - Accept optional `glossaryText = settings.EmptyText` on `buildMessages` and `reply` (update both JSDoc types and forward `glossaryText` from `reply` -> `buildMessages`).
   - Validate `const trimmedGlossaryText = ArgumentCheck.requireString(glossaryText, settings.Field.GlossaryText).trim();`.
   - Emit `TagBlock.wrapIfNeeded(settings.Tag.Glossary, trimmedGlossaryText)` in `systemSections` right before `<story_state>` (after `<rules>`) when `trimmedGlossaryText.length > 0`.
   - Use `trimmedGlossaryText.length > settings.Zero ? settings.CanonRuleWithGlossary : settings.CanonRuleWithoutGlossary` in `rulesLines`.
   - NEVER read or emit `campaign.secretPremise`.
4. **`src/engine/TurnEngine.mjs`:**
   - Add `import { CharacterCard } from '../store/CharacterCard.mjs';`.
   - In the `CharacterBrain` stage (`:1751-1815`):
     - Build `characterGlossaryHaystack` from strictly character-witnessed inputs only: `[sliceScene.location, characterNamedText, playerNote, brainDirection.beatGoal, CharacterCard.requestValue(character.card.scenario)].filter((part) => part.trim().length > 0).join(engineSettings.LineSeparator)` (note: `characterNamedText` already includes `characterThisTurnLines`; NEVER include `campaign.secretPremise`, unwitnessed turns, or other characters' cards/thoughts).
     - Pass `glossaryEntries` and `glossaryHaystack: characterGlossaryHaystack` to `#assembleBudgetedContext(...)`.
     - Rename `unusedGlossaryText` -> `glossaryText` and pass `glossaryText` to `CharacterBrain.buildMessages` and `glossaryText: brainContext.glossaryText` to `CharacterBrain.reply`.
5. **`src/scribe/ScribeAnalyzer.mjs` & `src/scribe/ScribeService.mjs`:**
   - In `ScribeAnalyzer.mjs`:
     - Add frozen `Headings.SecretPremise: 'SECRET PREMISE (GM / player-only — mark any facts derived from here hidden unless revealed in-scene):'`.
     - Update `premised(premise, secretPremise = ScribeAnalyzer.Settings.Nothing)` to emit `Headings.Premise` when `premise.trim()` is non-empty and `Headings.SecretPremise` when `secretPremise.trim()` is non-empty.
     - Accept optional `secretPremise = ScribeAnalyzer.Settings.Nothing` on `input(...)` and `notesInput(...)` (update JSDoc) and pass to `premised(premise, secretPremise)`.
   - In `ScribeService.mjs`:
     - Update `loadState` JSDoc (`:98`) and return `secretPremise: campaign.secretPremise` (`:162`).
     - Destructure `secretPremise` at `:626` and forward to `ScribeAnalyzer.input(...)` (`:846`) and `ScribeAnalyzer.notesInput(...)` (`:1029`).

### Break-It Tests
- `tests/engine.test.mjs`:
  - `CharacterBrain.buildMessages` & `TurnEngine` Ensemble: `campaign.secretPremise` NEVER appears anywhere in `CharacterBrain` messages; an `On mention` Glossary entry whose keyword appears ONLY in `campaign.secretPremise` is NOT injected into `CharacterBrain`; an `Always` Glossary entry and an `On mention` Glossary entry matched from character-witnessed text ARE injected inside `<glossary>` within `RequestBudget`, switching the canon line to `CanonRuleWithGlossary`.
  - `BrainRoundRequest.buildMessages`: `campaign.secretPremise` NEVER appears in system or user messages.
  - `Director` & `Narrator` (Ensemble): receive `SECRET PREMISE` / `<secret_premise>` only when non-empty, omit when blank, and `Narrator` includes `EnsembleSecretRule` right before `6. Output:`.
- `tests/solo-engine.test.mjs`:
  - `Director.formatPlayerSummary`: splits visible fields vs. private fields (`PlayerPrivateHeading`), handles private-only player with zero leading newline, returns `''` when empty.
  - Solo `Director` & `Narrator`: emit `SECRET PREMISE` / `<secret_premise>` when non-empty and include `SoloSecretRule` before `6. Output:`.
- `tests/scribe.test.mjs`:
  - `ScribeAnalyzer.input` & `notesInput` + `ScribeService`: emit `Headings.SecretPremise` when `campaign.secretPremise` is non-empty and omit when blank.
- Run under memory/time limits: `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, `tests/scribe.test.mjs`.

---

## Task 3: Scenario Generator & Zeta Plot Importer `secretPremise`

### Files
- Edit: `src/generator/CampaignGeneratorService.mjs`
- Edit: `src/import/ZetaPlotStructurer.mjs`
- Edit: `tests/generator.test.mjs`, `tests/zeta-plot-import.test.mjs`, `tests/http.test.mjs`

### Exact Changes
1. **`src/generator/CampaignGeneratorService.mjs`:**
   - Add frozen `Tag.SecretPremise: 'secret_premise'` and `SecretPremisePrefix: 'Secret premise (GM / player-only — do NOT reveal through NPCs unless revealed in play): '`.
   - In `generateScenario` (`:219-280`):
     - Update JSDoc return type to include `secretPremise: string`.
     - Update prompt lines: clarify `<premise>` is public world setting/institutions/open starting situation (visible to cast), and add `<secret_premise>Optional hidden GM/player secrets, private motivations, secret tips, or unrevealed plot truths that NPCs do not know yet; leave blank if none</secret_premise>`.
     - Parse `const secretPremise = this.#readFirstTagBody(rawReply, settings.Tag.SecretPremise);` directly (matching `premise` at `:268`; preserves newlines; defaults to `''` when omitted).
     - Return `secretPremise` on the frozen DTO.
   - In `#buildContextSections({ scenario = null, player = null, cast = [], includeSecretPremise = false } = {})` (`:1515-1536`):
     - Update JSDoc to document `includeSecretPremise?: boolean`.
     - When `includeSecretPremise === true && typeof scenario.secretPremise === 'string' && scenario.secretPremise.trim().length > 0`, append `${settings.SecretPremisePrefix}${scenario.secretPremise.trim()}` to `scenarioLines`.
   - Pass `includeSecretPremise: true` ONLY at `generatePlayer` (`:332`) and `generateOpening` (`:910`). Leave default `false` at `generateCharacter` (`:408`), `regenerateCharacterField` (`:519`), `generateEncounterConfig` (`:588`), `generateGlossary` (`:735`), and `generateEncounterNpcs` (`:1041`).
2. **`src/import/ZetaPlotStructurer.mjs`:**
   - Add frozen `Tag.SecretPremise: 'secret_premise'`.
   - Update `PlotSystemTags` (`:111-117`): clarify `<premise>` is public world setting/institutions/open starting situation visible to cast, and add `<secret_premise>Private player/GM secrets, hidden backstory, secret tips, or plot twists that NPCs and cast members do not know at the start; leave blank if none.</secret_premise>`.
   - In `buildDeterministicPayload` (`:580-586`): include `secretPremise: settings.EmptyString`.
   - In LLM plot structuring parse: extract `<secret_premise>` (defaulting to `settings.EmptyString` when absent) and include `secretPremise` on the returned frozen wizard payload.

### Break-It Tests
- `tests/generator.test.mjs`:
  - `generateScenario` parses `<secret_premise>` (preserving multiline text) and defaults to `''` when tag is omitted.
  - `generatePlayer` and `generateOpening` include `scenario.secretPremise` in the prompt; `generateCharacter`, `regenerateCharacterField`, `generateEncounterConfig`, `generateGlossary`, and `generateEncounterNpcs` NEVER include `scenario.secretPremise` even when passed in `scenario` (server-side isolation proof).
- `tests/zeta-plot-import.test.mjs`:
  - `ZetaPlotStructurer` emits `<secret_premise>` instructions, parses `<secret_premise>` into `secretPremise`, defaults to `''` when omitted or on `--no-parse` / empty reply.
  - `ZetaPlotImporter` end-to-end imports a structured plot with `secretPremise` into SQLite via `createCampaignFromWizard` and verifies `store.getCampaign(id).secretPremise`.
- `tests/http.test.mjs`:
  - `POST /api/generator/scenario` returns `secretPremise`.
- Run under memory/time limits: `tests/generator.test.mjs`, `tests/zeta-plot-import.test.mjs`, `tests/http.test.mjs`.

---

## Task 4: UI (`CampaignModal` & `CampaignBuilderModal`), Ledgers & Full Verification Sweep

### Files
- Edit: `public/components/CampaignModal.mjs`
- Edit: `public/components/CampaignBuilderModal.mjs`
- Edit: `docs/RP-TUNING-LEDGER.md`
- Edit: `docs/MAJOR-TASKS-LEDGER.md`
- Edit: `tests/ui.test.mjs`

### Exact Changes
1. **`public/components/CampaignModal.mjs`:**
   - Add frozen constants:
     - `#Ids.SecretPremiseInput: 'campaign-secret-premise-input'`
     - `#Text.SecretPremiseLabel: 'Secret premise (hidden from cast)'`
     - `#Text.SecretPremisePlaceholder: 'Private player setup, hidden backstory, or GM secrets NPCs do not know yet'`
   - In `open(...)`: initialize `values.secretPremise: isEdit ? String(campaign.secretPremise ?? CampaignModal.#Empty) : CampaignModal.#Empty`.
   - In `#render(...)`: render `<textarea id="campaign-secret-premise-input">` right after `Premise` (rows = `TitleRows`, `disabled = isBusy`, updating `state.values.secretPremise` on input).
   - In submit handler: include `secretPremise: state.values.secretPremise` on `payload` (both Create and Edit).
2. **`public/components/CampaignBuilderModal.mjs`:**
   - Add frozen constants:
     - `#Ids.ScenarioSecretPremiseInput: 'builder-scenario-secret-premise'`
     - `#Text.SecretPremiseLabel: 'Secret premise (hidden from cast)'`
     - `#Text.SecretPremisePlaceholder: 'Private player setup, hidden backstory, or GM secrets NPCs do not know yet'`
   - Add `secretPremise: CampaignBuilderModal.#Empty` to initial `scenario` state (`:849`), legacy-safe draft restore (`:2066`, defaulting missing `draft.scenario.secretPremise` to `''` without bumping draft key), `generateScenario` result hydration (`:2376`), Step 1 UI textarea right below `Premise` (`:2404-2416`), and final `createCampaignFromWizard` payload (`:4476`).
   - Update `#buildScenarioContext({ includeSecretPremise = false } = {})` (`:1212-1222`): include `secretPremise: scenario.secretPremise` ONLY when `includeSecretPremise === true`; pass `{ includeSecretPremise: true }` ONLY at `generatePlayer` (`:2553`) and `buildOpeningContext` (`:4136`), leaving all other 5 generator call sites public-only.
3. **`docs/RP-TUNING-LEDGER.md` & `docs/MAJOR-TASKS-LEDGER.md`:**
   - Mark RP #4 `Done (2026-12-07)` in `RP-TUNING-LEDGER.md` and promote Wave 4 (`#16`) back to **Next**.
   - Add RP #4 to `Completed Foundations` in `MAJOR-TASKS-LEDGER.md` and update the Upcoming Wave 4 section.

### Break-It Tests & Full Sweep
- `tests/ui.test.mjs`:
  - `CampaignModal`: Create mode submits `secretPremise`; Edit mode hydrates `campaign.secretPremise`, respects `isBusy`, and submits edits cleanly.
  - `CampaignBuilderModal`: Step 1 renders `#builder-scenario-secret-premise`, hydrates `secretPremise` from `generateScenario`, restores legacy drafts missing `secretPremise` cleanly as `''`, forwards `secretPremise` ONLY on `generatePlayer` and `generateOpening` (NOT on `generateCharacter`, `regenerateCharacterField`, `generateEncounterConfig`, `generateGlossary`), and sends `secretPremise` in `createCampaignFromWizard`.
- Run `tests/ui.test.mjs` and then the full 16-suite verification sweep across `universe/worlds/tests/*.test.mjs`.
