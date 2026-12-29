# Explicit Content Guidance, Creative World Direction, and World-Default Save Sync

Status: Draft 2 (2026-12-29), after fresh adversarial builder-check review (all 4 Blockers, 4 Mediums, and 3 Lows folded in — see Section 6). Awaiting operator approval.

Addresses `GF-66` in [GAMEPLAY-FINDINGS-LEDGER.md](file:///var/www/demo_stuff/universe/worlds/docs/GAMEPLAY-FINDINGS-LEDGER.md) from the live *Freeuse World V2* (`d47a3582`, Turns `#46`–`#62`) playtest log ([freeuse-world-v2-d47a3582.jsonl](file:///var/www/demo_stuff/universe/worlds/local/reply-logs/freeuse-world-v2-d47a3582.jsonl)) and `local/worlds.sqlite` inspection.

Line numbers verified against HEAD `8f8e1b7`.

---

## 1. Evidence and Problem Statement

In *Freeuse World V2* (`d47a3582`, Turns `#46`–`#62`), even after switching models to `x-ai/grok-4.7` (Director) + `deepseek/deepseek-v4.1-flash-1214` (Narrator) and setting `content_ceiling = 'explicit_nsfw'`, four concrete defects kept prose softened and world-building controls incomplete:

1. **Clinical Director clamp & euphemistic explicit prose:**
   - [ContentGuidance.mjs](file:///var/www/demo_stuff/universe/worlds/src/engine/ContentGuidance.mjs#L7-L8) unconditionally prepends `LogicFramingLine` (*"record plot, dialogue, and state changes concisely in neutral clinical terms without graphic detail"*) to the Director prompt, even when `contentCeiling === ContentCeiling.ExplicitNsfw`. Grok therefore produces veiled intents (`"being used"`, `"taking him"`, `"what she scooped"`, `"gives him the show"`), and on Turn `#62` ignored two explicit `Shop / Mall` background strokes to stage a plain electronics-counter scene.
   - `ContentGuidance.Settings.ProseCeilingRules.explicit_nsfw` (`ContentGuidance.mjs:19`) avoids calling for plain anatomical/physical diction, so `deepseek/deepseek-v4.1-flash-1214` (without refusing) consistently softens player-written explicit terms (`cock`, `pussy`, `balls`, `cum`, `gaping anus`) into veiled pronouns (`"into her"`, `"each one"`, `"over herself"`, `"what's left"`, `"takes every drop of it"`).
   - `ContentGuidance` framing and ceiling instructions are hardcoded in JS and cannot be viewed or edited in the UI.
2. **No dedicated creative world-direction control:**
   - Players have `Premise` (setting synopsis) and `Style notes` (prose tone), but no dedicated field for standing world-building behavioral rules directed at the AI (e.g., *"have everyone initiate casually"*, *"sex is treated as mundane so keep conversation focused on ordinary business while it happens"*, *"beastkin are generally arrogant, keep their interactions haughty"*).
3. **`SqliteStore.updateCampaign()` Save skips World Default glossary sync and stale ambience-deck clearing:**
   - [SqliteStore.mjs](file:///var/www/demo_stuff/universe/worlds/src/store/SqliteStore.mjs#L2248-L2310) persists `world_default`, `world_default_explicit`, and `street_life_pools_json` on Save (`PATCH /api/campaigns/:id`), **but never calls `#copyWorldDefaultHeadings()`** (only `createCampaign`, `createCampaignFromWizard`, and `copyWorldDefaults` call it). Checking **Use explicit world defaults** (or changing `Content ceiling` / `World defaults`) in [CampaignEditorView.mjs](file:///var/www/demo_stuff/universe/worlds/public/components/CampaignEditorView.mjs) and clicking **Save** leaves `glossary_entries` permanently vanilla unless the user also clicks the separate **Copy defaults** button.
   - Furthermore, `CampaignEditorView.mjs:2709` unconditionally sends `streetLifePools: parsedPools` on Save; because vanilla and explicit `modern_day` pools share identical place labels (`Suburb`, `Shop / Mall`, etc.), `SqliteStore.mjs:2272-2274` calls `#clearMismatchedCampaignSceneState(sceneState, streetLifePools)` with `clearAllDecks = false`, leaving vanilla strokes (`"kids weaving past on bikes"`, `"a school bus braking at the corner"`) cached in `dealtStreetLife`, `ambienceDeck`, `lastTurnAmbience`, and `flashback.suspendedScene`.
4. **Stale raw `campaign_scene_styles` rows & `explicit` style wording:**
   - While `SqliteStore.getCampaignSceneStyles()` (`SqliteStore.mjs:8121-8123`) resolves `customized === 0` rows dynamically at read time, raw `campaign_scene_styles` rows in SQLite retain pre-`GF-65` text (and any `customized = 1` row holding archived stock text stays pinned). Updating `SceneStyle.Defaults.explicit` and refreshing stock rows in Schema Step 33 keeps DB rows and runtime text aligned.

**Goal.**
1. Tighten stock `ContentGuidance.mjs` for `explicit_nsfw` (removing the Director `"without graphic detail"` clamp under `explicit_nsfw` and directing concrete anatomical/physical wording in prose while keeping consenting-adults / no-minors guardrails and safe refusal fallbacks) and refresh `SceneStyle.Defaults.explicit`.
2. Make **Prose content guidance** and **Director content guidance** editable per campaign in `Edit Campaign -> Rules & Styles` (with **Reset content guidance to defaults**, auto-following `Content ceiling` when uncustomized, preserving custom overrides until reset).
3. Add an optional per-campaign **World direction** (`worldDirection`, up to 2,000 chars) textarea in both `Campaign Editor -> Basics` and `Campaign Builder -> Scenario`, injected into **Director**, **Narrator**, **`CharacterBrain`**, and AI generator context (`CampaignGeneratorService`).
4. Fix `SqliteStore.updateCampaign()` so saving a changed `worldDefault` or `worldDefaultExplicit` automatically syncs unedited stock `World default:*` glossary entries, replaces unedited stock `streetLifePools` when omitted, and clears cached ambience decks whenever `streetLifePools` changes or world defaults switch; guard `worldDefault` / `worldDefaultExplicit` with `#requireIdleCampaign` in `Router.mjs` and refresh client glossary after Save in `app.mjs`.
5. Refresh stock `campaign_scene_styles` rows during Schema Step 33 migration.

**Non-goals.**
- No changes to `GF-67` (Solo NPC sticking/queueing/freezing or `<npc_leave>` lifecycle) or `GF-68` (World GM / Solo living-ambience engine mode); those are separate queued specs.
- No changes to `refusalPolicy` state machines or `ProseNonExplicitRetryLine` / `LogicNonExplicitRetryLine` fallback behavior.
- No changes to global `settings` schema for `ContentGuidance` (overrides are per-campaign per Fork 1 Option A).

**Failure conditions.**
- `nonExplicitRetry: true` allows a campaign's custom `proseContentGuidance` or `directorContentGuidance` to bypass the non-explicit retry clamp (refusal fallback MUST ignore custom guidance and use `FadeToBlack` + `NonExplicitRetryLine`).
- `CampaignEditorView.open()` calls `loadDefaultProtocol()` eagerly instead of keeping it lazy for Reset clicks (must read initial guidance defaults from `loadProtocol()` / `GET /api/campaigns/:id/protocol`).
- Switching `Content ceiling` in `CampaignEditorView` overwrites a user's customized `proseContentGuidance` or `directorContentGuidance`, OR fails to update uncustomized textareas to the newly selected ceiling's stock default (including when switched before `loadProtocol()` finishes).
- Saving a campaign in `CampaignEditorView` before `protocolPhase === Loaded` wipes an existing custom guidance override, OR saving without touching Content Guidance accidentally persists the stock default as a custom override (uncustomized fields MUST store `NULL`).
- Saving a changed `worldDefault` / `worldDefaultExplicit` or swapped `streetLifePools` via `PATCH /api/campaigns/:id` leaves unedited vanilla `World default:*` glossary entries or cached vanilla ambience decks stale, OR overwrites user-customized glossary entries or user-customized `streetLifePools`, OR races an active turn (must enforce `#requireIdleCampaign`).
- `ContentGuidance` system prompt copy contains jailbreak language, non-consensual cues, or minor-adjacent references.
- Schema Step 33 drops or corrupts existing `campaign_scene_styles` rows where `customized = 1` and text is non-stock, or fails idempotency when re-run.
- Any unknown option key passed to `ContentGuidance` (`proseLines`, `directorLines`, `logicLines`) or `ToneBlock.lines` fails silently instead of throwing `TypeError`; unknown keys on `SqliteStore`, `BuilderDraft`, or `Router` fail silently instead of throwing `TypeError`/`RangeError` or returning HTTP `400`.

---

## 2. Settled Operator Rulings (2026-12-29)

### Inherited from prior specs (not reopened)
- `2026-12-28-explicit-nsfw-world-defaults-and-model-defaults-design.md`: `ContentCeiling.ExplicitNsfw` (`explicit_nsfw`) is the active explicit tier; filter-safe consenting-adults / no-minors guardrails remain mandatory; `world-defaults.json` explicit overlay stays intact; `refusalPolicy` retry contracts remain untouched.
- `2026-12-27-campaign-editor-screen-and-director-scenery-design.md`: `CampaignEditorView` is the full-page editor; `Copy defaults` stays available for manual re-sync without save-close-reopen.

### Newly ruled (2026-12-29)
- **Fork 1 (Option A):**
  - Tighten stock `ContentGuidance.mjs` for `explicit_nsfw` (drop `"without graphic detail"` on Director under `explicit_nsfw`; require plain, direct anatomical/physical wording in prose).
  - Add per-campaign editable **Prose content guidance** and **Director content guidance** under `Edit Campaign -> Rules & Styles` with **Reset content guidance to defaults** (same pattern as `Scene styles`; `NULL` = inherit current `Content ceiling` stock default).
  - Fix `SqliteStore.updateCampaign()` so saving a changed `worldDefault` or `worldDefaultExplicit` automatically syncs unedited stock `World default:*` glossary entries (`#copyWorldDefaultHeadings`) and clears stale cached ambience decks.
  - Add a per-campaign **World direction** ("be creative") paragraph for player-defined world-building norms (e.g., *"have everyone initiate"*, *"sex is treated as mundane, keep conversation focused on ordinary business"*, *"beastkin are arrogant, keep their interactions haughty"*).
- **Fork 2 (Option A):**
  - Inject **World direction** into **Director + Narrator + `CharacterBrain`** (not Director only).
- **Scene style rewrite (all 7 editable styles + `PlainText`, approved 2026-12-29):**
  - Replace all 7 `SceneStyle.Defaults` entries and `SceneStyle.PlainText` with crisp 2-sentence literary cues (removing `Rhythm / Carried by / Talk / When it drifts` boilerplate and duplicated ceiling/initiative/agency clauses); archive all 7 previous `SceneStyle.Defaults` texts into `SceneStyle.LegacyDefaults` and refresh stock `campaign_scene_styles` rows in Schema Step 33.

---

## 3. Shared-Contract Seam Matrix

| Seam | Producer | Consumer | Persistence / Migration | Templates / Importers / UI | Verification |
|---|---|---|---|---|---|
| `ContentGuidance` upgraded defaults + custom overrides | `src/engine/ContentGuidance.mjs` (`ExplicitNsfwDirectorFramingLine`, updated `ExplicitNsfw` prose/director rules, `customText` option, strict `Reflect.ownKeys` checks across `proseLines`/`directorLines`/`logicLines`, `defaultProseText`, `defaultDirectorText`, `defaultRulesMap`) | `Director.mjs`, `Narrator.mjs`, `CharacterBrain.mjs`, `Router.mjs` (`GET /api/campaigns/:id/protocol` & `GET /api/protocol/defaults`) | `schema.sql` & `SchemaUpgrades` Step 33 (`campaigns.prose_content_guidance`, `campaigns.director_content_guidance`), `SqliteStore` (`createCampaign`, `createCampaignFromWizard` [`WizardAllowedKeys` + `WizardCampaignFields`], `updateCampaign` [`allowedKeys`], `#mapCampaign`) | `Router.mjs` (`CampaignCreateKeys`, `PATCH /api/campaigns/:id`, `POST /api/campaigns/from-wizard`, `GET /api/campaigns/:id/protocol`, `GET /api/protocol/defaults`), `CampaignEditorView.mjs` (`Rules & Styles -> Content guidance` + Reset) | `tests/refusal-routing.test.mjs`, `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, `tests/store.test.mjs`, `tests/http.test.mjs`, `tests/ui.test.mjs` |
| `worldDirection` (Creative world direction) | `SqliteStore`, `BuilderDraft.mjs` (`scenario.worldDirection`) | `Director.mjs` (Solo after `STYLE NOTES:`; Ensemble after `SECRET PREMISE` / `CAMPAIGN PREMISE:`), `ToneBlock.mjs` (`World direction:` line + strict key check), `Narrator.mjs`, `CharacterBrain.mjs`, `CampaignGeneratorService.mjs` (`#buildContextSections`) | `schema.sql` & `SchemaUpgrades` Step 33 (`campaigns.world_direction TEXT NOT NULL DEFAULT ''`), `BuilderDraft` JSON payload | `Router.mjs` (campaign & builder draft CRUD, `from-wizard`, `#loadCampaignGeneratorContext`), `CampaignEditorView.mjs` (`Basics`), `BuilderDraftState.mjs` (`buildScenarioContext`, launch payload), `BuilderScenarioSection.mjs` | `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, `tests/generator.test.mjs`, `tests/store.test.mjs`, `tests/builder-drafts-store.test.mjs`, `tests/http.test.mjs`, `tests/builder-drafts-http.test.mjs`, `tests/builder-ui.test.mjs`, `tests/ui.test.mjs` |
| `updateCampaign` World Default Save sync & ambience-deck clear | `SqliteStore.updateCampaign()` (`#copyWorldDefaultHeadings`, stock pool sync when `streetLifePools` omitted, `clearAllDecks = true` on `#clearMismatchedCampaignSceneState` whenever `streetLifePools` changed or `worldDefault`/`worldDefaultExplicit` changed) | `GET /api/campaigns/:id/glossary`, `Director.mjs`, `Narrator.mjs`, `CharacterBrain.mjs`, `StreetLifeDealer.mjs` | `glossary_entries`, `campaigns.street_life_pools_json`, `campaigns.scene_state_json` (in existing `updateCampaign` transaction) | `Router.mjs` (`#requireIdleCampaign` on `worldDefault` / `worldDefaultExplicit` in `PATCH /api/campaigns/:id`), `public/app.mjs` (`CampaignEditorView` `onSave` closes editor then non-fatally refreshes glossary when `worldDefault !== null` or `worldDefaultExplicit !== undefined`) | `tests/world-defaults.test.mjs`, `tests/store.test.mjs`, `tests/http.test.mjs`, `tests/ui.test.mjs` |
| `SceneStyle.Defaults.explicit` update + Step 33 refresh | `src/store/enums/SceneStyle.mjs` (`Defaults.explicit` + archived `LegacyDefaults.explicit`) | `CampaignProtocolCopy`, `SqliteStore`, `TurnEngine`, `Director`/`Narrator`/`CharacterBrain` | `SchemaUpgrades` Step 33 (`Latest = 33`) refreshes `campaign_scene_styles` stock rows (`customized = 0` or `isStockDefaultText`) | `CampaignEditorView -> Rules & Styles -> Scene styles -> Explicit`, `Inspector -> Settings -> Scene styles` | `tests/rule-defaults.test.mjs`, `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, `tests/store.test.mjs` + all 12 Schema v33 pinned suites |

---

## 4. Detailed Design

### 4.1 `ContentGuidance` (`src/engine/ContentGuidance.mjs`)

1. **New Director framing line for `explicit_nsfw`:**
   - Keep `LogicFramingLine` unchanged for `fade_to_black`, `sensual`, `explicit`, `explicit_open`, and all non-Director logic stages (`Scribe`, `Pedant`, `BookPass`, `BrainRound`, `WorldStateExtractor`, `WorldStateMigration`, and `nonExplicitRetry: true`).
   - Add `ExplicitNsfwDirectorFramingLine`:
     `'Context: You are directing continuity and scene staging for a private fictional consenting-adult erotic roleplay; state sexual acts, physical positions, and adult background life plainly and concisely in tagged planning terms (no finished prose or dialogue).'`
   - In `ContentGuidance.directorLines(contentCeiling, options = {})`:
     - When `!nonExplicitRetry && resolvedCeiling === ContentCeiling.ExplicitNsfw`, use `ExplicitNsfwDirectorFramingLine` instead of `LogicFramingLine`.
     - Otherwise (including whenever `nonExplicitRetry === true`), use `LogicFramingLine`.

2. **Upgraded `explicit_nsfw` default rules (filter-safe, consenting-adults-only, zero jailbreak wording, zero raw profanity in system prompt):**
   - `ProseCeilingRules[ContentCeiling.ExplicitNsfw]`:
     `'Content ceiling (Explicit / NSFW, active): Write frank, un-euphemistic adult erotica exclusively among consenting adult characters (strictly adults only; never depict, involve, or place minors or children anywhere in or near sexual scenes, and keep all sexual interactions consensual). Name sexual anatomy, arousal, bodily fluids, and physical acts plainly and directly in concrete sensory detail—never hide explicit moments behind vague pronouns or soft euphemisms ("into her", "what is left", "each one", "intimate sounds", "sensuality"). Active characters and NPCs openly initiate and escalate into explicit sexual activity on their own, and non-empty public background ambience includes candid consenting-adult sexual detail whenever the campaign premise calls for it.'`
   - `DirectorCeilingRules[ContentCeiling.ExplicitNsfw]`:
     `'Content ceiling (Explicit / NSFW, active): All sexual staging and background life is strictly consenting adults only (never place children or minors anywhere in or near explicit scenes, and keep all sexual interactions consensual). Actively select <style>explicit</style> by default whenever explicit sexual activity is happening, an active NPC or cast member can initiate or escalate into it, or the scene includes explicit adult background ambience. Name the concrete sexual acts, positions, physical reactions, and candid consenting-adult background vignettes directly inside <narrator>, <direction>, and <situation> without softening or skipping past them.'`

3. **Custom per-campaign text support & strict options validation:**
   - Replace `#readNonExplicitRetry` with a shared strict plain-object helper checking `Reflect.ownKeys(options)` against an allowed-key list and throwing `TypeError` on non-plain objects or unknown string/symbol keys:
     - `proseLines(contentCeiling, options = {})` and `directorLines(contentCeiling, options = {})`: allowed keys `['nonExplicitRetry', 'customText']`. Validate `nonExplicitRetry` is boolean and `customText` is `null`, `undefined`, or `string` (throw `TypeError` otherwise).
     - `logicLines(options = {})`: allowed keys `['nonExplicitRetry']` only (rejects `customText` with `TypeError`).
   - Resolution order for `proseLines` and `directorLines`:
     - If `nonExplicitRetry === true`: ignore `customText`; use `effectiveCeiling = resolvedCeiling === ContentCeiling.ExplicitNsfw ? ContentCeiling.FadeToBlack : resolvedCeiling`, standard framing line (`ProseFramingLine` / `LogicFramingLine`), stock rule for `effectiveCeiling`, plus `ProseNonExplicitRetryLine` / `LogicNonExplicitRetryLine`.
     - If `nonExplicitRetry === false` and `typeof customText === 'string' && customText.trim().length > 0`: return `[framingLine, customText.trim()]`.
     - Otherwise: return `[framingLine, stockRuleTable[resolvedCeiling]]`.
   - Add static helpers:
     - `ContentGuidance.defaultProseText(contentCeiling)` -> returns `ProseCeilingRules[resolvedCeiling]` (throws `RangeError` on invalid ceiling).
     - `ContentGuidance.defaultDirectorText(contentCeiling)` -> returns `DirectorCeilingRules[resolvedCeiling]` (throws `RangeError` on invalid ceiling).
     - `ContentGuidance.defaultRulesMap()` -> returns `Object.freeze({ prose: ProseCeilingRules, director: DirectorCeilingRules })`.

### 4.2 Clean Literary `SceneStyle` Defaults (`src/store/enums/SceneStyle.mjs`)

- Append every previous `SceneStyle.Defaults[style]` string (all 7 editable styles) to `SceneStyle.LegacyDefaults[style]` so `SceneStyle.isStockDefaultText()` and Schema Step 33 recognize and upgrade all existing uncustomized campaigns cleanly.
- Update `SceneStyle.Defaults` and `SceneStyle.PlainText` to the approved crisp literary cues:
  - `explicit`: `"Write physical intimacy plainly and directly—naming bodies, arousal, fluids, and acts in concrete sensory detail without euphemism. Keep characters in their own voices and let the mood follow the world: casual where it is everyday, charged or tender where it is not."`
  - `combat`: `"Crisp, kinetic blow-by-blow prose grounded in distance, footing, weight, pain, and shifting openings. Let every heavy clash cost stamina, balance, or position."`
  - `tension`: `"Taut and spare. Let subtext, timing, and what is at stake carry the pressure through concrete shifts in the room rather than melodrama."`
  - `emotional`: `"Plain, unhurried prose that lets moments breathe. Show feeling through behavior, hesitation, and what goes unsaid rather than naming it."`
  - `banter`: `"Quick, light-footed exchanges built directly off the last line spoken, letting each character's own cadence and small gestures carry the timing."`
  - `travel`: `"Steady rhythm anchored in distance, weather, light, and fatigue, surfacing concrete roadside details and people with business of their own."`
  - `investigation`: `"Patient, exact observation. Present what can be seen, overheard, or found plainly, one concrete detail at a time, leaving conclusions to the player."`
  - `PlainText`: `"Plain, natural prose grounded in what was just said and what each person is in the middle of. Match the scale of the moment—ordinary greetings get ordinary replies."`

### 4.3 `worldDirection` & Custom Guidance Prompt Injection

1. **Director (`src/engine/Director.mjs`):**
   - Import `ArgumentCheck` (`./ArgumentCheck.mjs`). Validate `campaign.worldDirection` (optional string) and `campaign.directorContentGuidance` (optional string or `null`).
   - Add a concise standing rule line in Director's system prompt (both Solo and Ensemble):
     `'World direction: When WORLD DIRECTION is present, follow its world-building norms, NPC attitudes, initiation habits, and ambient style when staging <situation>, <narrator>, <direction>, and new NPCs—below player input and player overrules.'`
   - Insert `WORLD DIRECTION:\n${trimmedWorldDirection}` when non-empty:
     - **Solo** (`Director.mjs:1351-1356`): immediately after `STYLE NOTES:` (which is always present).
     - **Ensemble** (`Director.mjs:1621-1628`, which has no `STYLE NOTES:` block): immediately after `SECRET PREMISE` (or after `CAMPAIGN PREMISE:` when `SECRET PREMISE` is omitted), before `PLAYER OVERRULES`.
   - Pass `customText: campaign.directorContentGuidance ?? null` into `ContentGuidance.directorLines(campaign.contentCeiling, { nonExplicitRetry, customText })`.

2. **ToneBlock (`src/engine/ToneBlock.mjs`), Narrator (`src/engine/Narrator.mjs`), and `CharacterBrain` (`src/engine/CharacterBrain.mjs`):**
   - In `ToneBlock.lines(input)`: validate `input` is a plain object with allowed keys `['styleNotes', 'worldDirection', 'styleText', 'styleRuleLines']` (throwing `TypeError` on unknown keys), and emit `World direction: <trimmed>` right after `Campaign tone:` when `worldDirection` is non-empty.
   - In `Narrator.mjs` and `CharacterBrain.mjs`: validate `campaign.worldDirection` (optional string) and `campaign.proseContentGuidance` (optional string or `null`); pass `worldDirection: campaign.worldDirection` into `ToneBlock.lines(...)` and `customText: campaign.proseContentGuidance ?? null` into `ContentGuidance.proseLines(campaign.contentCeiling, { nonExplicitRetry, customText })`.
   - `TurnEngine.mjs` (`4193, 4425, 4639, 4937, 5021, 6263, 6363`) already passes the full hydrated `campaign` object to `Director`, `Narrator`, and `CharacterBrain` across play, regenerate, beat-regenerate, continue, and flashback turns.

3. **AI Generator context (`CampaignGeneratorService.mjs`, `Router.mjs`, `BuilderDraftState.mjs`):**
   - Forward `worldDirection` in `BuilderDraftState.buildScenarioContext` (`public/components/BuilderDraftState.mjs:1265-1282`), `Router.#loadCampaignGeneratorContext` (`src/http/Router.mjs:6977-6981`), and `CampaignGeneratorService.#buildContextSections` (`src/generator/CampaignGeneratorService.mjs:1915-1940`, emitting a `WORLD DIRECTION:` section when non-empty) so AI-generated openings, cast, and lore entries match the campaign's creative world norms.

### 4.4 Persistence & Schema Step 33 (`schema.sql`, `SchemaUpgrades.mjs`, `SqliteStore.mjs`, `BuilderDraft.mjs`)

1. **`schema.sql` (`campaigns` table):**
   Add three columns after `style_notes`:
   ```sql
   world_direction TEXT NOT NULL DEFAULT '',
   prose_content_guidance TEXT,
   director_content_guidance TEXT,
   ```

2. **`SchemaUpgrades.mjs` (Step 33, `SchemaUpgrades.Latest = 33`):**
   Idempotent `apply(db)` with no table rebuild:
   - Guard `if (SchemaUpgrades.hasTable(db, 'campaigns'))`:
     - `if (!SchemaUpgrades.hasColumn(db, 'campaigns', 'world_direction'))`: `ALTER TABLE campaigns ADD COLUMN world_direction TEXT NOT NULL DEFAULT ''`
     - `if (!SchemaUpgrades.hasColumn(db, 'campaigns', 'prose_content_guidance'))`: `ALTER TABLE campaigns ADD COLUMN prose_content_guidance TEXT`
     - `if (!SchemaUpgrades.hasColumn(db, 'campaigns', 'director_content_guidance'))`: `ALTER TABLE campaigns ADD COLUMN director_content_guidance TEXT`
   - Guard `if (SchemaUpgrades.hasTable(db, 'campaign_scene_styles'))`:
     - Select `campaign_id, style, text, customized` from `campaign_scene_styles`.
     - For each row where `Object.hasOwn(SceneStyle.Defaults, row.style)` and (`Number(row.customized) === 0 || SceneStyle.isStockDefaultText(row.style, row.text)`):
       - If `row.text !== SceneStyle.Defaults[row.style] || Number(row.customized) !== 0`, update `SET text = ?, customized = 0, updated_at = ? WHERE campaign_id = ? AND style = ?`.
     - Rows with `customized = 1` whose text is non-stock are untouched.

3. **`SqliteStore.mjs`:**
   - **Shared multiline validation helper** (reusing `ProseSampleForbiddenPattern` `[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]`, which allows newlines, tabs, `<`, and `>`):
     - `MaxWorldDirectionLength: 2000`, `MaxContentGuidanceLength: 2000`.
     - `worldDirection`: string, `<= 2000` code points, no forbidden control chars; defaults to `''`.
     - `proseContentGuidance` / `directorContentGuidance`: `null`, `undefined`, or string (`<= 2000` code points, no forbidden control chars). Empty/whitespace-only normalizes to `null`. Compare against `ContentGuidance.defaultProseText(effectiveContentCeiling)` / `ContentGuidance.defaultDirectorText(effectiveContentCeiling)` using the **resolved next `contentCeiling`** (computed by `#validateProseSettings` before normalizing guidance); if trimmed text strictly equals the stock default for `effectiveContentCeiling`, normalize to `null`.
   - Wire `'worldDirection'`, `'proseContentGuidance'`, `'directorContentGuidance'` through:
     - `SqliteStore.createCampaign` (`InsertCampaignSql`, mapped columns)
     - `SqliteStore.createCampaignFromWizard` (`WizardAllowedKeys` at `SqliteStore.mjs:298-336` **and** `WizardCampaignFields` at `SqliteStore.mjs:463-490`)
     - `SqliteStore.updateCampaign` (local `allowedKeys` Set at `SqliteStore.mjs:2080-2114`, `UpdateCampaignSql`)
     - `SqliteStore.#mapCampaign` (returns `worldDirection`, `proseContentGuidance`, `directorContentGuidance`)
   - **Save sync & ambience-cache fix in `SqliteStore.updateCampaign(campaignId, patch)`:**
     - Compute `worldDefaultChanged = worldDefault !== existing.worldDefault` and `worldDefaultExplicitChanged = worldDefaultExplicit !== existing.worldDefaultExplicit`.
     - If `(worldDefaultChanged || worldDefaultExplicitChanged) && worldDefault !== null && patch.streetLifePools === undefined`:
       - Run the stock-pool eligibility check (`existing.streetLifePools.length === 0 || matchesAnyStockPools`); if eligible and `!WorldDefaults.poolsEqual(existing.streetLifePools, targetPools)`, set `streetLifePools = targetPools`.
     - Compute `poolsChanged = !WorldDefaults.poolsEqual(existing.streetLifePools, streetLifePools)`.
     - Whenever `patch.streetLifePools !== undefined || poolsChanged || worldDefaultChanged || worldDefaultExplicitChanged`:
       - Call `sceneState = this.#clearMismatchedCampaignSceneState(sceneState, streetLifePools, poolsChanged || worldDefaultChanged || worldDefaultExplicitChanged)` so swapping vanilla <-> explicit pools (which share identical place labels like `Suburb` / `Shop / Mall`) ALWAYS clears cached `dealtStreetLife`, `ambienceDeck`, `lastTurnAmbience`, and `flashback.suspendedScene` decks.
     - After `UpdateCampaignSql` inside the same transaction, if `(worldDefaultChanged || worldDefaultExplicitChanged) && worldDefault !== null`:
       - Call `this.#copyWorldDefaultHeadings(campaignId, worldDefault, this.#worldDefaults.requireVariants(worldDefault, undefined), worldDefaultExplicit, true)` (upgrades unedited stock `World default:*` glossary entries and inserts missing headings such as `World default: Intimacy`, preserving user-customized entries).
       - *(Variants note: `this.#worldDefaults.requireVariants(worldDefault, undefined)` supplies the set's default variant for any heading with variants — identical to `copyWorldDefaults` at `SqliteStore.mjs:8606` — and `#copyWorldDefaultHeadings` preserves existing custom entries.)*
     - Clearing `worldDefault` to `null` does NOT delete existing glossary entries (matching current behavior); it only sets `world_default = NULL, world_default_explicit = 0`.

4. **`BuilderDraft.mjs`:**
   - Allow `scenario.worldDirection` (optional string, default `''`, max `2000` code points, validated with the same multiline control-char regex `[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]` that allows `<` and `>`).

### 4.5 HTTP API (`src/http/Router.mjs`)

- `GET /api/protocol/defaults` (`Router.mjs:1954-1959`): include `contentGuidance: ContentGuidance.defaultRulesMap()`.
- `GET /api/campaigns/:id/protocol` (`Router.mjs:4886-4891`): include `contentGuidance: ContentGuidance.defaultRulesMap()` so `CampaignEditorView.open()` receives defaults on initial protocol load without eagerly calling `loadDefaultProtocol()`.
- `Router.#Solo.CampaignCreateKeys` (`Router.mjs:313-345`): add `'worldDirection'`, `'proseContentGuidance'`, `'directorContentGuidance'`.
- `PATCH /api/campaigns/:id` (`Router.mjs:2412-2421`): add `body.worldDefault !== undefined || body.worldDefaultExplicit !== undefined` to the `#requireIdleCampaign(campaignId)` guard (preventing concurrent glossary/pool/sceneState mutations during an active turn, matching `POST /api/campaigns/:id/world-defaults`).
- `POST /api/campaigns`, `PATCH /api/campaigns/:id`, `POST /api/campaigns/from-wizard`, and `POST/PATCH /api/builder/drafts`: validate and forward `worldDirection`, `proseContentGuidance`, `directorContentGuidance` (returning `400` on invalid type/length/control chars).
- `Router.#loadCampaignGeneratorContext` (`Router.mjs:6977-6981`): include `worldDirection: campaign.worldDirection`.

### 4.6 Frontend UI (`CampaignEditorView.mjs`, `BuilderDraftState.mjs`, `BuilderScenarioSection.mjs`, `public/app.mjs`)

1. **`CampaignEditorView.mjs`:**
   - **Basics section:** Add **World direction (optional)** multiline textarea (`id="campaign-world-direction-input"`, `maxLength = 2000`, live counter `0/2000`, placeholder with concrete examples) directly below `Style notes`. Validate `Array.from(...).length <= 2000` and `ProseSampleForbiddenPattern` via `#failValidation()` on Save.
   - **Rules & Styles (`Protocol`) section:** Add a **Content guidance** subsection (rendered with `#createProtocolSection`) **after** Scene styles (index 2, keeping Rules at index 0 and Scene styles at index 1 so existing section ordering stays intuitive and predictable) — OR update tests cleanly; placing **Content guidance** directly after **Scene styles** keeps Rules -> Scene styles -> Content guidance in logical order from general rules to style to ceiling guidance:
     - Two textareas: **Prose content guidance** (`id="campaign-prose-content-guidance-input"`, `maxLength = 2000`) and **Director content guidance** (`id="campaign-director-content-guidance-input"`, `maxLength = 2000`), each showing a subtle status hint (`Using default for <Ceiling>` vs `Custom override`).
     - **Reset content guidance to defaults** button (`id="campaign-reset-content-guidance-btn"`): when `loadDefaultProtocol` is provided, uses `#runProtocolReset` lazily (preserving `loadDefaultProtocol` lazy contract); if `defaults.contentGuidance` is returned, updates `state.defaultContentGuidance` and sets both textareas to `defaults.contentGuidance.{prose,director}[state.values.contentCeiling]` and marks both uncustomized.
     - **Loading & null-stub safety:** Initial `state.defaultContentGuidance` comes from `protocol.contentGuidance ?? null` when `loadProtocol()` resolves (`loadDefaultProtocol` is NEVER called on `open()`). If `protocol.contentGuidance` is absent (e.g., minimal test stub), fall back gracefully to showing stored custom text or empty placeholder without crashing.
     - **Ceiling-switch behavior (including before `loadProtocol()` resolves):**
       - Track `proseGuidanceCustomized = (campaign.proseContentGuidance !== null)` and `directorGuidanceCustomized = (campaign.directorContentGuidance !== null)`.
       - When `loadProtocol()` resolves, populate uncustomized textareas from `state.defaultContentGuidance.{prose,director}[state.values.contentCeiling]` (the **current draft** ceiling, not stale `campaign.contentCeiling`!).
       - When **Content ceiling** changes in `Prose` tab: if uncustomized and `state.defaultContentGuidance !== null`, update the textarea value immediately to the newly selected ceiling's default; if customized, leave custom text untouched.
       - Typing in either textarea updates `customized` (`trimmed.length > 0 && trimmed !== currentCeilingDefault`).
     - **Validation & Save payload:**
       - Validate both textareas on Save (`Array.from(...).length <= 2000` and `ProseSampleForbiddenPattern`, allowing `<` and `>`).
       - **Only** include `proseContentGuidance` / `directorContentGuidance` in Save payload when `state.protocolPhase === CampaignEditorView.#ProtocolPhase.Loaded` (matching `rules` and `sceneStyles` at `CampaignEditorView.mjs:2728`, so saving before protocol finishes loading or after a load error never wipes an existing custom override).
       - Normalize empty or stock-matching text to `null`; include in payload only when the effective nullable value differs from baseline (`storedProseContentGuidance` / `storedDirectorContentGuidance`).
     - **Dirty check:** Includes `worldDirection`, `proseContentGuidance` (effective nullable value vs stored), and `directorContentGuidance` (effective nullable value vs stored). Switching `Content ceiling` while uncustomized never falsely marks Content Guidance dirty.

2. **`public/app.mjs` (`CampaignEditorView` `onSave`, lines 946–955):**
   - Run `const updated = await this.#api.updateCampaign(existingCampaign.id, payload);`, then `#requestBrainRefresh`, `#applyUpdatedCampaign(updated)`, close the editor, and switch back to Play.
   - Afterwards, if `(payload.worldDefault !== undefined && payload.worldDefault !== null) || payload.worldDefaultExplicit !== undefined`, run `void this.#refreshAfterGlossaryChange(existingCampaign.id).catch((err) => this.#setGlobalBanner(...))` so a transient glossary-refresh failure cannot leave the editor stuck open with a stale baseline after `PATCH` already succeeded.

3. **`BuilderDraftState.mjs` & `BuilderScenarioSection.mjs`:**
   - Add `scenario.worldDirection` (default `''`, max `2000` code points, validated with a multiline control-char regex `[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]` that allows `<` and `>` — separate from `ProseSampleForbidden` which forbids `<`/`>` — live counter `0/2000`, included in `buildScenarioContext` and `from-wizard` launch payload).

---

## 5. Verification Plan

1. **New and updated unit / contract / HTTP / UI tests (`node --test`):**
   - `tests/refusal-routing.test.mjs`: `ContentGuidance.directorLines` uses `ExplicitNsfwDirectorFramingLine` only for `explicit_nsfw` when `!nonExplicitRetry`, falls back to `LogicFramingLine` + `FadeToBlack` on `nonExplicitRetry: true` even when `customText` is set; `proseLines` applies `customText` when `!nonExplicitRetry` and ignores `customText` on `nonExplicitRetry: true`; `logicLines` rejects `customText` with `TypeError`; unknown option keys throw `TypeError`; `defaultProseText`/`defaultDirectorText`/`defaultRulesMap` cover all 5 ceilings.
   - `tests/engine.test.mjs` & `tests/solo-engine.test.mjs`: `ToneBlock.lines` rejects unknown keys with `TypeError` and emits `World direction:` when non-empty; Director injects `WORLD DIRECTION:` after `STYLE NOTES:` in Solo and after `SECRET PREMISE`/`CAMPAIGN PREMISE:` in Ensemble, and uses custom `directorContentGuidance`; Narrator & `CharacterBrain` `[Stage note]` include `World direction:` and use custom `proseContentGuidance`; blank `worldDirection` emits no empty header; update `SceneStyle.Defaults.explicit` assertions (`tests/engine.test.mjs:36853, 36988, 36996`; `tests/solo-engine.test.mjs:8927-8929, 9104-9105, 9118`).
   - `tests/generator.test.mjs`: `CampaignGeneratorService` includes `WORLD DIRECTION:` section when `worldDirection` is non-empty.
   - `tests/rule-defaults.test.mjs`: update `SceneStyle.Defaults.explicit` and `LegacyDefaults.explicit.at(-1)` assertions (`75-77, 92-94, 300, 318`).
   - `tests/store.test.mjs` & `tests/world-defaults.test.mjs`:
     - Schema Step 33 upgrade adds all 3 columns idempotently (`Latest = 33`), refreshes `customized = 0` and archived-stock `customized = 1` `campaign_scene_styles` rows, and preserves custom `customized = 1` rows.
     - `SqliteStore.updateCampaign()` with changed `worldDefault` or `worldDefaultExplicit` upgrades unedited `World default:*` glossary entries, inserts `World default: Intimacy`, preserves user-customized glossary entries, swaps unedited stock pools when `streetLifePools` is omitted, and clears cached ambience decks (including `flashback.suspendedScene`) when `streetLifePools` changes even if place labels match.
     - Update the 2 existing store tests whose old assertions expected `updateCampaign` NOT to sync glossary/pools (`tests/world-defaults.test.mjs:779-785`, `tests/store.test.mjs:16750-16762`).
     - `proseContentGuidance` / `directorContentGuidance` normalize blank or next-ceiling stock text to `null`, reject `> 2000` chars or control chars, and round-trip through `createCampaign`, `createCampaignFromWizard`, and `updateCampaign`.
   - Update all 12 Schema v32 pinned suites to Schema v33 (plus `NewerVersionSql = 34` in `tests/store.test.mjs:14758-14760`): `tests/store.test.mjs`, `tests/solo-store.test.mjs`, `tests/builder-drafts-store.test.mjs`, `tests/scene-images-store.test.mjs`, `tests/story-drive-stage4-core.test.mjs`, `tests/relational-knowledge.test.mjs`, `tests/flashback-store.test.mjs`, `tests/world-state-store.test.mjs`, `tests/stage5-hooks-lorebook-core.test.mjs`, `tests/library-store.test.mjs`, `tests/world-defaults.test.mjs`, `tests/relationship-tree-store.test.mjs`.
   - `tests/builder-drafts-store.test.mjs`, `tests/builder-drafts-http.test.mjs`, `tests/http.test.mjs`: `GET /api/protocol/defaults` and `GET /api/campaigns/:id/protocol` return `contentGuidance`; `PATCH /api/campaigns/:id` enforces `#requireIdleCampaign` on `worldDefault`/`worldDefaultExplicit`; campaign & builder draft endpoints validate, persist, and reject invalid/overlong `worldDirection` / `proseContentGuidance` / `directorContentGuidance`.
   - `tests/ui.test.mjs` & `tests/builder-ui.test.mjs`: `CampaignEditorView` keeps `loadDefaultProtocol()` strictly lazy on `open()`, renders `World direction` (`Basics`) + `Content guidance` (`Rules & Styles`, index 2 after Scene styles) + Reset button, updates uncustomized guidance on `Content ceiling` change (including before `loadProtocol()` resolves), preserves customized guidance, omits guidance from Save before `protocolPhase === Loaded`, validates `<= 2000` chars + control chars while allowing `<`/`>`, sends `null` on Reset/blank, updates `tests/ui.test.mjs:20319` (`sections.length === 3`), and verifies `WorldsApp` closes editor then refreshes glossary non-fatally on Save when `worldDefault`/`worldDefaultExplicit` changes; `BuilderScenarioSection` edits, validates, and launches `worldDirection`.
2. **Post-implementation live playtest verification:**
   - Restart Worlds server against `local/worlds.sqlite` (Schema Step 33 upgrades cleanly).
   - Add a `World direction` paragraph to *Freeuse World V2* in `Edit Campaign -> Basics`, verify `Rules & Styles -> Content guidance` shows the upgraded `explicit_nsfw` text, and run a live turn checking `freeuse-world-v2-d47a3582.jsonl` for direct explicit Director intents + un-euphemistic Narrator prose.

---

## 6. Builder-Check Review Resolution (Draft 1 -> Draft 2)

Fresh adversarial builder-check (2026-12-29 against HEAD `8f8e1b7`) raised 4 Blockers, 4 Mediums, and 3 Lows; all 11 are folded into Draft 2:
- **B1 (`loadDefaultProtocol` lazy contract):** Initial `contentGuidance` defaults now ship from `GET /api/campaigns/:id/protocol` (loaded by `loadProtocol()`) as well as `GET /api/protocol/defaults`, keeping `loadDefaultProtocol()` strictly lazy for Reset clicks and resilient when `null`.
- **B2 (`updateCampaign` stale ambience cache on real Editor Save):** `#clearMismatchedCampaignSceneState` now passes `clearAllDecks = true` whenever `streetLifePools` actually changed or `worldDefault`/`worldDefaultExplicit` changed, even when `patch.streetLifePools` is present and shares identical place labels (`Suburb`, `Shop / Mall`).
- **B3 (Exact helper/key-list names & `TypeError` checks):** Replaced non-existent `PlainObjectCheck.assertPlainObject` with strict `Reflect.ownKeys` `TypeError` validation on `ContentGuidance` (`proseLines`, `directorLines`, `logicLines`) and `ToneBlock.lines`; named exact codebase whitelists (`Router.#Solo.CampaignCreateKeys`, `SqliteStore.updateCampaign` `allowedKeys`, `WizardAllowedKeys`, `WizardCampaignFields`).
- **B4 (`#requireIdleCampaign` on `PATCH /api/campaigns/:id`):** Added `worldDefault` and `worldDefaultExplicit` to the idle-campaign guard in `Router.mjs:2412-2421`.
- **M5–M8:** Added `CampaignEditorView` pre-load ceiling-switch & pre-load Save guards, client-side validation allowing `<`/`>`, Ensemble `Director.mjs` `WORLD DIRECTION:` placement + `ArgumentCheck` import, Step 33 `customized` query + `hasTable` guards + `Latest = 33`, and complete affected-test inventory in Section 5.
- **L9–L11:** Wired `worldDirection` into `CampaignGeneratorService` context, made `app.mjs` post-Save glossary refresh run after closing the editor with non-fatal error handling, and clarified `getCampaignSceneStyles()` read-time resolution vs Step 33 DB row sync.
