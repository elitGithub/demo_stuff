# RP #4 Design Spec — Campaign Secret Premise, Glossary in CharacterBrain, Solo Player Privacy & Hidden Card Features

Date: 2026-12-07
Scope: `universe/worlds`
Ledger: `docs/RP-TUNING-LEDGER.md` (Item #4 — scheduled ahead of Wave 4)

## Goals

Eliminate premature secret leaks observed in *The Unchained Princess* playtest while preserving shared world knowledge (magic, guilds, contracts) for cast members:

1. **Separate public world premise from hidden GM/player secrets:** Campaigns gain a `secretPremise` field (`campaigns.secret_premise`, `SchemaUpgrades` v6). Public world/setting context (`premise`) reaches every stage; private plot/player secrets (`secretPremise`) reach ONLY `Director`, `Narrator`, and `Scribe`, and NEVER `CharacterBrain` or `BrainRoundRequest`.
2. **Give `CharacterBrain` access to `<glossary>`:** Wire per-campaign `Always` / `On mention` Glossary entries into `CharacterBrain` under `RequestBudget` using a character-witnessed haystack (never `secretPremise` or unwitnessed turns), so cast characters know world institutions and lore (Adventurer's Guild, Slaver's Guild, magical contracts) without needing secrets dumped into public `premise`.
3. **Protect hidden player details in Solo mode:** Split `Director.formatPlayerSummary(playerChar)` into clearly labeled visible appearance vs. private player details (`Features`, `Personality`, `Traits`, `Background`, `Notes`), and add a non-telepathy rule in `Narrator` (Solo & Ensemble) forbidding NPCs/walk-ons from referencing `<secret_premise>` or private `<player>` details unless revealed in play.
4. **File character card `features` as hidden in the Scribe book:** Update `CardFiling.Slots` so `features` files with `hidden: true` (keeping `age`, `hair`, `eyes`, `build`, and `face` public `hidden: false`), letting `ScribeKnowledge` hide concealed scars/tattoos from other cast members on Turn 1 and letting `Pedant` catch premature leaks automatically.
5. **End-to-end creation, generation & Zeta import support:** Wire `secretPremise` through SQLite, HTTP routes, `CampaignModal` (Create/Edit), `CampaignBuilderModal` Step 1, `CampaignGeneratorService.generateScenario`, and `ZetaPlotStructurer` / `ZetaPlotImporter` so clean-slate seed imports and newly generated campaigns separate public world context from hidden secrets automatically.

## Anti-Goals (A Build That Does Any of These Fails)

- `campaign.secretPremise` EVER appears in `CharacterBrain.buildMessages` / `CharacterBrain.reply` or `BrainRoundRequest.buildMessages` (even when non-empty).
- `campaign.secretPremise` is concatenated into `CharacterBrain`'s `glossaryHaystack` (which would leak secret keywords by triggering `On mention` Glossary entries).
- `CardFiling.operations` files a `features` slot with `hidden: false`.
- `Narrator` mixes `secretPremise` inside `<campaign>` without a distinct `<secret_premise>` boundary and non-telepathy rule.
- Existing SQLite databases fail to migrate or lose existing `premise` text on upgrade to schema v6.

## Locked Brainstorm Decisions (2026-12-07)

| Fork | Question | Decision |
|---|---|---|
| R1 | Campaign Premise & world data for cast | **Option 1 (Two fields + Glossary in `CharacterBrain`):** Keep `campaign.premise` as Public World / Premise (visible to all stages including `CharacterBrain` and `BrainRoundRequest`), add `campaign.secretPremise` (Hidden / Secret Premise, visible ONLY to `Director`, `Narrator`, and `Scribe`), and wire `<glossary>` into `CharacterBrain`. |
| R2 | Card `features` visibility in `CardFiling.mjs` | **Option A:** File `features` with `hidden: true`; keep immediately visible appearance slots (`age`, `hair`, `eyes`, `build`, `face`) public (`hidden: false`). Zero card schema/UI changes; `Pedant` catches premature leaks automatically. |
| R3 | Solo `<player>` summary & `Narrator` secret guard | **Option A:** Split `Director.formatPlayerSummary` into visible appearance (`Name`, `Age`, `Hair`, `Eyes`, `Height`, `Body`, `Face`) vs. private player details (`Features`, `Personality`, `Traits`, `Background`, `Notes`), and add an explicit non-telepathy rule in `Narrator` (Solo & Ensemble) covering `<secret_premise>` and private `<player>` details. |
| R4 | Existing campaigns, Generator, and Zeta Plot Importer | **Option A:** `SchemaUpgrades` v6 adds `secret_premise TEXT NOT NULL DEFAULT ''` (no destructive rewrite of existing `premise` values); wire `secretPremise` through `CampaignModal`, `CampaignBuilderModal` Step 1, `CampaignGeneratorService.generateScenario`, and `ZetaPlotStructurer` / `ZetaPlotImporter`. |

---

## Component Design

### 1. Storage, Schema Upgrade (v6), Store & HTTP Routes

#### `src/store/schema.sql` & `src/store/SchemaUpgrades.mjs`
- **`src/store/schema.sql` (`campaigns` table):**
  - Add `secret_premise TEXT NOT NULL DEFAULT ''` immediately after `premise TEXT NOT NULL DEFAULT ''`.
- **`src/store/SchemaUpgrades.mjs`:**
  - Bump `SchemaUpgrades.Latest` from `5` to `6`.
  - Add frozen constants to `SchemaUpgrades.Settings`:
    - `SecretPremiseColumn: 'secret_premise'`
    - `AddSecretPremiseSql: "ALTER TABLE campaigns ADD COLUMN secret_premise TEXT NOT NULL DEFAULT ''"`
  - Add step `version: 6`: if `!SchemaUpgrades.hasColumn(db, settings.CampaignsTable, settings.SecretPremiseColumn)`, execute `db.exec(settings.AddSecretPremiseSql)`. Existing campaigns keep their `premise` intact and receive `secret_premise = ''`.

#### `src/store/SqliteStore.mjs`
- Add `'secretPremise'` to:
  - `SqliteStore.Settings.WizardAllowedKeys`
  - `SqliteStore.Settings.WizardCampaignFields`
  - Local `allowedKeys` `Set` inside `updateCampaign` (`SqliteStore.mjs:804-819`) — without this, `updateCampaign` and `PATCH /api/campaigns/:id` throw `RangeError('Unsupported campaign field: secretPremise')`.
- Update SQL constants:
  - `InsertCampaignSql`: include `secret_premise` column and bind parameter right after `premise`.
  - `UpdateCampaignSql`: include `secret_premise = ?` right after `premise = ?`.
- **`createCampaign(input = {})`:**
  - Accept `secretPremise = ''`; validate `typeof secretPremise === 'string'` (`TypeError`, matching `premise`); persist verbatim identically to `premise`.
- **`updateCampaign(campaignId, patch = {})`:**
  - Accept optional `secretPremise`: if `patch.secretPremise !== undefined`, validate `typeof patch.secretPremise === 'string'` (`TypeError`), else keep `existing.secretPremise`.
- **`#mapCampaign(row, defaultSettings)` (`SqliteStore.mjs:5522`):**
  - Map `secretPremise: row.secret_premise` on the returned campaign object.
- **`createCampaignFromWizard(input = {})`:**
  - Forward `secretPremise` alongside `premise` into the campaign creation insert (defaulting to `''` when omitted).

#### `src/http/Router.mjs`
- Add `'secretPremise'` to `Router.#Solo.CampaignCreateKeys` (`Router.mjs:146-160`) so `POST /api/campaigns` (`:986`) accepts optional `secretPremise` (string; non-string rejected with 400).
- `POST /api/campaigns/from-wizard` (`:1021`) reuses `SqliteStore.Settings.WizardAllowedKeys`, and `PATCH /api/campaigns/:id` (`:1180`) delegates to `store.updateCampaign`.
- `POST /api/generator/scenario`: returns `secretPremise` in the JSON DTO returned by `CampaignGeneratorService.generateScenario`.

---

### 2. Card Appearance Filing (`src/scribe/CardFiling.mjs`)

- Add an explicit boolean `hidden` property to every slot in `CardFiling.Slots`:
  - `age`: `hidden: false`
  - `hair`: `hidden: false`
  - `eyes`: `hidden: false`
  - `build` (`height` + `body`): `hidden: false`
  - `face`: `hidden: false`
  - `features`: **`hidden: true`**
- In `CardFiling.operations(...)` (`:145`):
  - Replace hardcoded `hidden: false` with `hidden: slot.hidden`.
- Impact:
  - `ScribeKnowledge.listeners` (`ScribeKnowledge.mjs:101-129`) restricts `hidden: true` facts to `[fact.subject]` until widened or shared via `TOLD`.
  - `PedantService` automatically includes `hidden: true` `feature` facts in its `LEAKS` check when another character replies.
  - Existing `CardFiling` duplicate/replace logic (`ListFields`, `filedFactIds`) works unchanged: re-editing a previously card-filed `features` field replaces the old tracked `hidden: false` fact with `hidden: true`, while untracked public story `feature` facts stay preserved via `duplicated`.

---

### 3. Prompt Isolation & `<glossary>` in `CharacterBrain`

#### `src/engine/CampaignLines.mjs`
- Leave `CampaignLines.mjs` **untouched**: `CampaignLines.premise(campaign)` returns ONLY `Premise: ...` and `CampaignLines.of(campaign)` returns ONLY `Premise` + `Style`, guaranteeing `CharacterBrain` (`:274`) and `BrainRoundRequest` (`:141`) never see `secretPremise` and avoiding any unused constant.

#### `src/engine/Director.mjs`
- **Secret premise in Director prompts:**
  - Read `const secretPremiseBody = typeof campaign.secretPremise === 'string' && campaign.secretPremise.trim().length > 0 ? campaign.secretPremise.trim() : '';` (matching `premise` at `:483` and `styleNotes` at `:614`).
  - In **both Solo (`:627`) and Ensemble (`:862`)** prompts: right after `CAMPAIGN PREMISE:\n${premiseBody}`, when `secretPremiseBody.length > 0`, emit a distinct block:
    ```text
    SECRET PREMISE (GM / player-only — do NOT reveal to NPCs or cast unless revealed in play):
    ${secretPremiseBody}
    ```
  - In Ensemble `<direction>` / Solo `<narrator>` guidance: Director already knows GM truth so it can steer stakes/hooks without telling an NPC to mention an unrevealed secret.
- **Split Solo `<player>` summary (`Director.formatPlayerSummary(playerChar)` at `:169-181`, `:237-270`):**
  - Split `Director.Settings.PlayerSummaryFields` into two frozen arrays:
    - `PlayerVisibleFields`: `age`, `hair`, `eyes`, `height`, `body`, `face` (`Age`, `Hair`, `Eyes`, `Height`, `Body`, `Face`)
    - `PlayerPrivateFields`: `features`, `personalitySummary`, `traits`, `scenario`, `characterNote` (`Features`, `Personality`, `Traits`, `Background`, `Notes`)
  - Format output in `formatPlayerSummary(playerChar)`:
    - Build `visibleLines` (`Name: ...` plus any non-empty `PlayerVisibleFields`) and `privateLines` (non-empty `PlayerPrivateFields`).
    - When `privateLines.length > 0`, format the private section as `Private player details (hidden from NPCs unless revealed in play):\n${privateLines.join('\n')}`.
    - Combine non-empty sections (`visibleLines.join('\n')`, private section) with `\n` so there is never a leading blank line when `visibleLines.length === 0`.
    - If both are empty, return `''` (unchanged).

#### `src/engine/Narrator.mjs`
- Accept optional `campaign.secretPremise` (validate `ArgumentCheck.requireString(campaign.secretPremise, settings.Field.CampaignSecretPremise)` when `campaign.secretPremise !== undefined`, matching `campaign.premise` at `:124-126`; update JSDoc at `:77` and `:261`).
- Add frozen tag `Tag.SecretPremise: 'secret_premise'` and field `Field.CampaignSecretPremise: 'campaign.secretPremise'`.
- In `Narrator.buildMessages`:
  - Right after `<campaign>` (`:164`), emit `<secret_premise>` via `TagBlock.wrapTextIfAny(settings.Tag.SecretPremise, trimmedSecretPremise)` when non-empty.
  - Insert one concise unnumbered `Secret boundaries:` rule line inside `<rules>` **immediately before `6. Output:`** (after `RIGHT:` in Solo, after `Forced encounter disposition:` in Ensemble — preserving rule numbers `1.`–`6.`, `ForcedLineFrost < WrongFrost`, and `tests/scribe.test.mjs:6502` with zero test collisions):
    - **Solo:** `Secret boundaries: Treat <secret_premise> and private <player> details as GM-only knowledge—NPCs and walk-ons NEVER know, suspect, or reference them unless explicitly revealed in play.`
    - **Ensemble:** `Secret boundaries: Treat <secret_premise> as GM-only knowledge—walk-ons and non-cast NPCs NEVER know, suspect, or reference anything in <secret_premise> unless explicitly revealed in play.`

#### `src/engine/CharacterBrain.mjs`
- **Hard secret isolation:**
  - `CharacterBrain.buildMessages` MUST NEVER read or emit `campaign.secretPremise` (even when present on the `campaign` object passed by `TurnEngine`).
  - Keep `<campaign>` emitting ONLY `CampaignLines.premise(campaign)` (public world/setting).
- **Add `<glossary>` support:**
  - Add optional `glossaryText = settings.EmptyText` to `CharacterBrain.buildMessages` and `CharacterBrain.reply` (forwarded from `reply` -> `buildMessages`).
  - Validate `const trimmedGlossaryText = ArgumentCheck.requireString(glossaryText, settings.Field.GlossaryText).trim();` (matching `Narrator.mjs:142`).
  - Add frozen `Tag.Glossary: 'glossary'` and `Field.GlossaryText: 'glossaryText'`.
  - Emit `TagBlock.wrapIfNeeded(settings.Tag.Glossary, trimmedGlossaryText)` in `systemSections` right before `<story_state>` (after `<rules>`, matching Ensemble `Narrator.mjs:220-225`) when `trimmedGlossaryText.length > 0`.
  - Update `<rules>` canon line (`:298`) conditionally when `trimmedGlossaryText.length > 0`:
    `'Act only on what is in your story state, world glossary, and what you witnessed.'` (keeping `'Act only on what is in your story state and what you witnessed.'` when no glossary is injected, preserving all existing non-glossary assertions).

#### `src/engine/TurnEngine.mjs`
- Add `import { CharacterCard } from '../store/CharacterCard.mjs';` (not currently imported in `TurnEngine.mjs`).
- In the `CharacterBrain` stage (`:1751-1815`):
  - Build a strictly character-witnessed `characterGlossaryHaystack` joining only what this character can legitimately see: `[sliceScene.location, characterNamedText, playerNote, brainDirection.beatGoal, CharacterCard.requestValue(character.card.scenario)]` (filtered non-empty, joined by newline; note `characterNamedText` at `:1725` already includes `characterThisTurnLines`, so do not duplicate `characterThisTurn`). **NEVER** include `campaign.secretPremise`, unwitnessed turns, or other characters' cards/thoughts!
  - Pass `glossaryEntries` and `glossaryHaystack: characterGlossaryHaystack` into `this.#assembleBudgetedContext(...)` (`:1751`) — `GlossaryMatcher.selectForNarrator` emits only `<glossary>\n- Term: Definition\n</glossary>` (`includeUnmatchedIndex = false`), safe as-is for `CharacterBrain`.
  - Rename callback param `unusedGlossaryText` -> `glossaryText` and pass `glossaryText` into `CharacterBrain.buildMessages({ ..., glossaryText })` (`:1755-1772`) and `glossaryText: brainContext.glossaryText` into `CharacterBrain.reply({ ..., glossaryText: brainContext.glossaryText })` (`:1794-1815`).

#### `src/brain/BrainRoundRequest.mjs`
- Already calls `CampaignLines.of(campaign)` (`:141`), which emits ONLY `premise` + `styleNotes` and NEVER `secretPremise`. Add an explicit break-it test proving `secretPremise` on `campaign` never appears in `BrainRoundRequest.buildMessages`.

#### `src/scribe/ScribeAnalyzer.mjs` & `src/scribe/ScribeService.mjs`
- **`ScribeAnalyzer.mjs`:**
  - Add frozen heading `Headings.SecretPremise: 'SECRET PREMISE (GM / player-only — mark any facts derived from here hidden unless revealed in-scene):'`.
  - Update `ScribeAnalyzer.premised(premise, secretPremise = ScribeAnalyzer.Settings.Nothing)`: emit `Headings.Premise` when `premise.trim()` is non-empty AND `Headings.SecretPremise` when `secretPremise.trim()` is non-empty.
  - Accept optional `secretPremise = ScribeAnalyzer.Settings.Nothing` on `ScribeAnalyzer.input(...)` (after `premise`) and `ScribeAnalyzer.notesInput(...)` (after `premise`), forwarding both to `ScribeAnalyzer.premised(premise, secretPremise)`.
- **`ScribeService.mjs`:**
  - Include `secretPremise: campaign.secretPremise` in `loadState(campaignId)` (`:162`) and update `loadState` JSDoc (`:98`).
  - Destructure `secretPremise` at `:626` and forward `secretPremise` into `ScribeAnalyzer.input(...)` (`:846`) and `ScribeAnalyzer.notesInput(...)` (`:1029`).

---

### 4. Generator, Zeta Plot Importer & UI

#### `src/generator/CampaignGeneratorService.mjs` (`generateScenario` & `#buildContextSections`)
- Add frozen tag `Tag.SecretPremise: 'secret_premise'` to `CampaignGeneratorService.Settings.Tag`.
- Update `generateScenario` (`:219-280`):
  - Clarify `<premise>` is **public world setting, shared institutions, and open starting situation** (visible to cast characters).
  - Add `<secret_premise>Optional hidden GM/player secrets, private motivations, secret tips, or unrevealed plot truths that NPCs do not know yet; leave blank if none</secret_premise>`.
  - Parse optional `secretPremise` via `this.#readFirstTagBody(rawReply, settings.Tag.SecretPremise)` directly (matching `premise` at `:268` and `styleNotes` at `:269` — do NOT call `#sanitizeText`, which collapses newlines; defaults to `''` when omitted).
  - Return `secretPremise` in the frozen result DTO alongside `title`, `premise`, `styleNotes`, `hooks` and update JSDoc (`:219`).
- Update `#buildContextSections({ scenario, player, cast, includeSecretPremise = false })` (`:1518-1536`):
  - Only emit `Secret premise (GM / player-only — do NOT reveal through NPCs unless revealed in play): ${trimmedSecretPremise}` when `includeSecretPremise === true` and `scenario.secretPremise` is a non-empty trimmed string.
  - Pass `includeSecretPremise: true` ONLY in `generatePlayer` (`:332`) and `generateOpening` (`:910`). Leave `includeSecretPremise: false` (default) in `generateCharacter` (`:408`), `regenerateCharacterField` (`:519`), `generateEncounterConfig` (`:588`), `generateGlossary` (`:735`), and `generateEncounterNpcs` (`:1041`) so server-side isolation holds even on direct API calls.

#### `src/import/ZetaPlotStructurer.mjs` & `src/import/ZetaPlotImporter.mjs`
- **`ZetaPlotStructurer.mjs`:**
  - Add frozen tag `Tag.SecretPremise: 'secret_premise'`.
  - Update `PlotSystemTags` (`:111-117`):
    - `<premise>Public world setting, shared institutions/rules of the world, and open starting situation visible to cast characters (exclude private player/GM secrets).</premise>`
    - `<secret_premise>Private player/GM secrets, hidden backstory, secret tips, or plot twists that NPCs and cast members do not know at the start; leave blank if none.</secret_premise>`
  - Add `secretPremise: settings.EmptyString` in `buildDeterministicPayload` (`:580-586`) so `--no-parse` and empty-reply fallbacks always include `secretPremise: ''`.
  - Parse `<secret_premise>` (defaulting to `''` when absent) and include `secretPremise` on the structured wizard payload.
- **`ZetaPlotImporter.mjs`:**
  - Already forwards `wizardPayload` directly into `createCampaignFromWizard` (`:544`, `:579`) and returns `builderPayload: wizardPayload` on `--dry-run`, so no extra wiring is required unless adding `secretPremise` to `baseSummary` (not needed since `builderPayload` already carries it).

#### `public/components/CampaignModal.mjs` & `public/components/CampaignBuilderModal.mjs`
- **`CampaignModal.mjs`:**
  - Add frozen constants (`#Ids.SecretPremiseInput: 'campaign-secret-premise-input'`, `#Text.SecretPremiseLabel: 'Secret premise (hidden from cast)'`, `#Text.SecretPremisePlaceholder: 'Private player setup, hidden backstory, or GM secrets NPCs do not know yet'`).
  - Initialize `values.secretPremise` in `open(...)` (`isEdit ? String(campaign.secretPremise ?? '') : ''`), render a `<textarea>` right after `Premise` (respecting `isBusy`), and send `secretPremise: state.values.secretPremise` in the submit `payload` (both Create and Edit).
- **`CampaignBuilderModal.mjs`:**
  - Add `secretPremise` to Step 1 `scenario` state, `localStorage` draft save/restore (defaulting cleanly to `''` on legacy `worlds_campaign_builder_draft_v1` drafts without bumping the key), `generateScenario` result hydration, Step 1 UI textarea right below `Premise` (`id="builder-scenario-secret-premise"`), and final `createCampaignFromWizard` payload.
  - Extend `#buildScenarioContext({ includeSecretPremise = false } = {})` (`:1214-1222`): include `secretPremise` ONLY when `includeSecretPremise === true` (`generatePlayer` at `:2553` and `buildOpeningContext` at `:4136`), keeping `generateCharacter`, `regenerateCharacterField`, `generateEncounterConfig`, `generateGlossary`, and `generateEncounterNpcs` public-only.

---

## Existing Test Collisions & Required Updates

1. **`tests/store.test.mjs` (`:1868-1869`) & `tests/solo-store.test.mjs` (`:23`):**
   - Update `LatestVersion: 5` / `Steps: [1..5]` and `ExpectedSchemaLatest: 5` -> `6` / `[1..6]`, and verify v5 -> v6 upgrade preserves existing `premise` and defaults `secret_premise` to `''`.
   - Verify `createCampaign`, `updateCampaign`, `createCampaignFromWizard` persist/validate `secretPremise` (non-string -> `TypeError`).
2. **`tests/scribe.test.mjs` (`:4964`):**
   - Update `CardFiling` row expectation `['feature', false, 0, null, false, null]` -> `hidden: true` while `age`/`hair`/`eyes`/`build`/`face` stay `hidden: false`.
   - Add real-flow `ScribeKnowledge` + `PedantService` test proving a character's `features` filed via `CardFiling` are NOT visible in another character's `StorySlice` on Turn 1 AND trigger a Pedant `LEAKS` finding if another character mentions them prematurely.
   - Verify `ScribeAnalyzer.input` and `ScribeAnalyzer.notesInput` emit `Headings.SecretPremise` when non-empty and omit it when blank.
3. **`tests/engine.test.mjs` & `tests/solo-engine.test.mjs`:**
   - Update `Director.formatPlayerSummary` assertions for the visible vs. private player details split.
   - Update `Narrator.buildMessages` assertions for the `Secret boundaries:` line and `<secret_premise>` block.
   - Add break-it tests proving:
     - `CharacterBrain.buildMessages` / `TurnEngine` NEVER include `campaign.secretPremise` anywhere in `CharacterBrain` messages, even when `secretPremise` contains a glossary keyword (`On mention` entry is NOT triggered by `secretPremise`).
     - `CharacterBrain` DOES receive `<glossary>` (`Always` entries and `On mention` entries matched from character-witnessed text) budgeted cleanly within `RequestBudget`.
     - `BrainRoundRequest.buildMessages` NEVER includes `campaign.secretPremise`.
     - `Director` and `Narrator` receive `<secret_premise>` / `SECRET PREMISE` in its own boundary block and Solo `<player>` separates visible appearance from private details.
4. **`tests/generator.test.mjs` & `tests/zeta-plot-import.test.mjs`:**
   - Update `generateScenario` and `ZetaPlotStructurer` prompt/output tests for `<secret_premise>` (both present and omitted/blank fallback).
   - Verify `ZetaPlotImporter` forwards `secretPremise` into `createCampaignFromWizard` and persists it in SQLite.
5. **`tests/http.test.mjs` & `tests/ui.test.mjs`:**
   - Verify `POST /api/campaigns`, `PATCH /api/campaigns/:id`, `POST /api/campaigns/from-wizard`, and `POST /api/generator/scenario` handle `secretPremise` (and reject non-string with 400).
   - Verify `CampaignModal` (Create/Edit) and `CampaignBuilderModal` Step 1 render, edit, draft-restore, hydrate from `generateScenario`, and submit `secretPremise`.

## Verification Plan

- Run every touched suite individually under memory/time limits (`store`, `solo-store`, `scribe`, `engine`, `solo-engine`, `generator`, `zeta-plot-import`, `http`, `ui`), followed by the full 16-suite regression sweep at task close.
