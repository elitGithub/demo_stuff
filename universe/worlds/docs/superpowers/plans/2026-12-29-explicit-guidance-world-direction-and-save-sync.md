# Plan: Explicit Content Guidance, Creative World Direction, and World-Default Save Sync (`GF-66`)

Design spec: [2026-12-29-explicit-guidance-world-direction-and-save-sync-design.md](file:///var/www/demo_stuff/universe/worlds/docs/superpowers/specs/2026-12-29-explicit-guidance-world-direction-and-save-sync-design.md) (Draft 2, approved 2026-12-29).
Ledger: `GF-66` in [GAMEPLAY-FINDINGS-LEDGER.md](file:///var/www/demo_stuff/universe/worlds/docs/GAMEPLAY-FINDINGS-LEDGER.md).
Baseline HEAD: `8f8e1b7`.

---

## Global Implementer Laws (carry verbatim into every task brief)

- **No database access:** no queries, no migrations on live DBs, no `sqlite3` CLI, no ad-hoc inline scripts (`node -e`, `python -c`) that bootstrap app configs, stores, or servers. All runtime checks must run through `node --test` using isolated temp/in-memory SQLite databases.
- **Git is read-only** (`status`, `diff`, `log`, `show` only). Never add/commit/checkout/stash/reset.
- **Code laws:** Code first, then adversarial tests that try to break it. Tag-only JSDoc (`@param` with `[optional]` brackets, `@return`/`@returns`, `@throws`) on every touched function/method; no prose comments; braces always; no magic strings/numbers; no single-letter or `_` variable names; no single-caller private helpers; reject unknown option keys loudly with `TypeError` (or `RangeError` where matching `PlainObjectCheck.assert` conventions). Run `.agents/skills/code-law-audit/scripts/audit-js-diff.mjs` and inspect `git diff` line by line before reporting back (`0` audit hits).

---

## Task 1: Core Engine, Prompt Chain & `SceneStyle` (`ContentGuidance`, `ToneBlock`, `SceneStyle`, `Director`, `Narrator`, `CharacterBrain`, `CampaignGeneratorService`)

### Files to modify
1. `universe/worlds/src/engine/ContentGuidance.mjs`
2. `universe/worlds/src/store/enums/SceneStyle.mjs`
3. `universe/worlds/src/engine/ToneBlock.mjs`
4. `universe/worlds/src/engine/Director.mjs`
5. `universe/worlds/src/engine/Narrator.mjs`
6. `universe/worlds/src/engine/CharacterBrain.mjs`
7. `universe/worlds/src/generator/CampaignGeneratorService.mjs`

### Exact changes & signatures

1. **`src/engine/ContentGuidance.mjs`**
   - Add `Settings.ExplicitNsfwDirectorFramingLine`:
     `'Context: You are directing continuity and scene staging for a private fictional consenting-adult erotic roleplay; state sexual acts, physical positions, and adult background life plainly and concisely in tagged planning terms (no finished prose or dialogue).'`
   - Update `Settings.ProseCeilingRules[ContentCeiling.ExplicitNsfw]`:
     `'Content ceiling (Explicit / NSFW, active): Write frank, un-euphemistic adult erotica exclusively among consenting adult characters (strictly adults only; never depict, involve, or place minors or children anywhere in or near sexual scenes, and keep all sexual interactions consensual). Name sexual anatomy, arousal, bodily fluids, and physical acts plainly and directly in concrete sensory detail—never hide explicit moments behind vague pronouns or soft euphemisms ("into her", "what is left", "each one", "intimate sounds", "sensuality"). Active characters and NPCs openly initiate and escalate into explicit sexual activity on their own, and non-empty public background ambience includes candid consenting-adult sexual detail whenever the campaign premise calls for it.'`
   - Update `Settings.DirectorCeilingRules[ContentCeiling.ExplicitNsfw]`:
     `'Content ceiling (Explicit / NSFW, active): All sexual staging and background life is strictly consenting adults only (never place children or minors anywhere in or near explicit scenes, and keep all sexual interactions consensual). Actively select <style>explicit</style> by default whenever explicit sexual activity is happening, an active NPC or cast member can initiate or escalate into it, or the scene includes explicit adult background ambience. Name the concrete sexual acts, positions, physical reactions, and candid consenting-adult background vignettes directly inside <narrator>, <direction>, and <situation> without softening or skipping past them.'`
   - Add strict option validation helper `#readOptions(options, allowedKeys)` checking plain object (`Object.getPrototypeOf(options)` is `Object.prototype` or `null`) and every `Reflect.ownKeys(options)` key against `allowedKeys` (throwing `TypeError` with `UnknownOptionPrefix` on unknown string/symbol keys):
     - `AllowedCeilingOptionKeys: Object.freeze(['nonExplicitRetry', 'customText'])` (used by `proseLines` and `directorLines`).
     - `AllowedLogicOptionKeys: Object.freeze(['nonExplicitRetry'])` (used by `logicLines`, rejecting `customText` with `TypeError`).
     - Validate `nonExplicitRetry` is boolean (`default: false`) and `customText` is `null`, `undefined`, or `string` (`default: null`; throw `TypeError` otherwise).
   - `ContentGuidance.proseLines(contentCeiling, options = {})`:
     - If `nonExplicitRetry === true`: ignore `customText`; use `effectiveCeiling = resolvedCeiling === ContentCeiling.ExplicitNsfw ? ContentCeiling.FadeToBlack : resolvedCeiling`, return `[ProseFramingLine, ProseCeilingRules[effectiveCeiling], ProseNonExplicitRetryLine]`.
     - If `!nonExplicitRetry`: if `typeof customText === 'string' && customText.trim().length > 0`, return `[ProseFramingLine, customText.trim()]`; else `[ProseFramingLine, ProseCeilingRules[resolvedCeiling]]`.
   - `ContentGuidance.directorLines(contentCeiling, options = {})`:
     - If `nonExplicitRetry === true`: ignore `customText`; use `effectiveCeiling = resolvedCeiling === ContentCeiling.ExplicitNsfw ? ContentCeiling.FadeToBlack : resolvedCeiling`, return `[LogicFramingLine, DirectorCeilingRules[effectiveCeiling], LogicNonExplicitRetryLine]`.
     - If `!nonExplicitRetry`: framing line is `resolvedCeiling === ContentCeiling.ExplicitNsfw ? ExplicitNsfwDirectorFramingLine : LogicFramingLine`; body line is `typeof customText === 'string' && customText.trim().length > 0 ? customText.trim() : DirectorCeilingRules[resolvedCeiling]`; return `[framingLine, bodyLine]`.
   - Add static methods:
     - `ContentGuidance.defaultProseText(contentCeiling)` -> `string` (throws `RangeError` on invalid ceiling).
     - `ContentGuidance.defaultDirectorText(contentCeiling)` -> `string` (throws `RangeError` on invalid ceiling).
     - `ContentGuidance.defaultRulesMap()` -> frozen `{ prose: ProseCeilingRules, director: DirectorCeilingRules }`.

2. **`src/store/enums/SceneStyle.mjs`**
   - Append every previous `SceneStyle.Defaults[style]` string (all 7 editable styles) to `SceneStyle.LegacyDefaults[style]` so `isStockDefaultText()` and Schema Step 33 upgrade existing uncustomized rows cleanly.
   - Update `SceneStyle.Defaults` and `SceneStyle.PlainText` to the approved crisp literary cues:
     - `explicit`: `"Write physical intimacy plainly and directly—naming bodies, arousal, fluids, and acts in concrete sensory detail without euphemism. Keep characters in their own voices and let the mood follow the world: casual where it is everyday, charged or tender where it is not."`
     - `combat`: `"Crisp, kinetic blow-by-blow prose grounded in distance, footing, weight, pain, and shifting openings. Let every heavy clash cost stamina, balance, or position."`
     - `tension`: `"Taut and spare. Let subtext, timing, and what is at stake carry the pressure through concrete shifts in the room rather than melodrama."`
     - `emotional`: `"Plain, unhurried prose that lets moments breathe. Show feeling through behavior, hesitation, and what goes unsaid rather than naming it."`
     - `banter`: `"Quick, light-footed exchanges built directly off the last line spoken, letting each character's own cadence and small gestures carry the timing."`
     - `travel`: `"Steady rhythm anchored in distance, weather, light, and fatigue, surfacing concrete roadside details and people with business of their own."`
     - `investigation`: `"Patient, exact observation. Present what can be seen, overheard, or found plainly, one concrete detail at a time, leaving conclusions to the player."`
     - `PlainText`: `"Plain, natural prose grounded in what was just said and what each person is in the middle of. Match the scale of the moment—ordinary greetings get ordinary replies."`

3. **`src/engine/ToneBlock.mjs`**
   - Add `AllowedKeys: Object.freeze(['styleNotes', 'worldDirection', 'styleText', 'styleRuleLines'])`, `Label.WorldDirection: 'World direction'`, and strict plain-object + `Reflect.ownKeys` validation throwing `TypeError` on non-plain object or unknown keys.
   - Emit `[settings.Label.WorldDirection, worldDirection]` right after `[settings.Label.Tone, styleNotes]` in `CampaignLines.labeled(...)`.

4. **`src/engine/Director.mjs`**
   - Import `ArgumentCheck` from `./ArgumentCheck.mjs`.
   - Validate `campaign.worldDirection` (optional string) and `campaign.directorContentGuidance` (optional `string | null`).
   - Add `Settings.WorldDirectionRule`:
     `'World direction: When WORLD DIRECTION is present, follow its world-building norms, NPC attitudes, initiation habits, and ambient style when staging <situation>, <narrator>, <direction>, and new NPCs—below player input and player overrules.'`
   - Include `Settings.WorldDirectionRule` in both Solo and Ensemble Director system prompts (right before `...directorGuidanceLines`).
   - Pass `customText: campaign.directorContentGuidance ?? null` into `ContentGuidance.directorLines(campaign.contentCeiling, { nonExplicitRetry, customText })`.
   - Compute `worldDirectionBody = typeof campaign.worldDirection === 'string' ? campaign.worldDirection.trim() : ''`. When non-empty, insert `WORLD DIRECTION:\n${worldDirectionBody}`:
     - Solo (`Director.mjs:1351-1357`): immediately after `STYLE NOTES:`.
     - Ensemble (`Director.mjs:1621-1628`): immediately after `SECRET PREMISE` (or after `CAMPAIGN PREMISE:` when `SECRET PREMISE` is omitted), before `PLAYER OVERRULES`.

5. **`src/engine/Narrator.mjs` & `src/engine/CharacterBrain.mjs`**
   - Validate `campaign.worldDirection` (optional string) and `campaign.proseContentGuidance` (optional `string | null`).
   - Pass `customText: campaign.proseContentGuidance ?? null` into `ContentGuidance.proseLines(campaign.contentCeiling, { nonExplicitRetry, customText })`.
   - Pass `worldDirection: campaign.worldDirection` into `ToneBlock.lines({ styleNotes: campaign.styleNotes, worldDirection: campaign.worldDirection, styleText: trimmedStyleText, styleRuleLines })`.

6. **`src/generator/CampaignGeneratorService.mjs`**
   - In `#buildContextSections` (`:1915-1940`), when `typeof scenario.worldDirection === 'string' && scenario.worldDirection.trim().length > 0`, append `World direction: ${scenario.worldDirection.trim()}` right after `Style notes:`.

### Tests to add/update (Task 1)
- `tests/refusal-routing.test.mjs`:
  - `ContentGuidance.directorLines` uses `ExplicitNsfwDirectorFramingLine` only for `explicit_nsfw` + `!nonExplicitRetry`; falls back to `LogicFramingLine` + `FadeToBlack` + `LogicNonExplicitRetryLine` on `nonExplicitRetry: true` even when `customText` is set.
  - `ContentGuidance.proseLines` applies trimmed `customText` on `!nonExplicitRetry`, falls back to stock default on blank/whitespace/`null`, ignores `customText` on `nonExplicitRetry: true`.
  - `ContentGuidance.proseLines`, `directorLines`, `logicLines` throw `TypeError` on unknown keys (including `logicLines({ customText: 'x' })`) and invalid `customText` types (e.g. number).
  - `defaultProseText`, `defaultDirectorText`, `defaultRulesMap` cover all 5 ceilings and reject unknown ceiling with `RangeError`.
- `tests/rule-defaults.test.mjs`: update `SceneStyle.Defaults.explicit` and `SceneStyle.LegacyDefaults.explicit.at(-1)` assertions (`:75-77, 92-94, 300, 318`).
- `tests/engine.test.mjs` & `tests/solo-engine.test.mjs`:
  - `ToneBlock.lines` emits `World direction:` after `Campaign tone:`, omits when blank, throws `TypeError` on unknown keys.
  - Director (Solo & Ensemble) injects `WORLD DIRECTION:` in exact slot, omits when blank, injects `ExplicitNsfwDirectorFramingLine` + custom `directorContentGuidance`, and rejects non-string `worldDirection` / invalid `directorContentGuidance`.
  - Narrator & `CharacterBrain` inject `World direction:` in `[Stage note]` and custom `proseContentGuidance` in system prompt, and bypass custom guidance on `nonExplicitRetry: true`.
  - Update explicit style assertions (`tests/engine.test.mjs:36853, 36988, 36996`; `tests/solo-engine.test.mjs:8927-8929, 9104-9105, 9118`) if needed.
- `tests/generator.test.mjs`: `CampaignGeneratorService` includes `World direction:` in scenario context when provided and omits when empty.

### Review attack list (Task 1)
- Can `nonExplicitRetry: true` ever emit custom `proseContentGuidance` / `directorContentGuidance` or `ExplicitNsfwDirectorFramingLine`?
- Does `ContentGuidance.logicLines({ customText: 'abc' })` throw `TypeError`?
- Does `ToneBlock.lines({ worldDirection: 'x', unknown: 1, styleText: '', styleRuleLines: [] })` throw `TypeError`?
- Does Ensemble Director emit `WORLD DIRECTION:` even when `secretPremise` is blank, and without breaking budget trimming?

### Task 1 Review Status (2026-12-29)
- **Built & audited:** `1,027/1,027` tests passing (`0` code-law audit hits across 14 files).
- **Adversarial review (`0H / 1M / 0L / 3N / 3 CL`):**
  - **M1:** `CampaignGeneratorService.generateEncounterNpcs` (`src/generator/CampaignGeneratorService.mjs:1280-1286`) drops `campaign.worldDirection` when building `scenario` for `#buildContextSections`.
  - **CL1:** Unused `guidanceSuite.Three` in `tests/refusal-routing.test.mjs:1242`.
  - **CL2:** Verbatim plain-object + `Reflect.ownKeys` validator duplicated in `ContentGuidance.mjs:86-97` and `ToneBlock.mjs:29-40` -> extract `ArgumentCheck.requirePlainOptions`.
  - **CL3:** Nullable-string guard duplicated across `Narrator.mjs:281-290`, `CharacterBrain.mjs:333-342`, and `Director.mjs:854-863` -> extract `ArgumentCheck.requireNullableString`.
  - **Nits 1–3 (fold into Fix Round 1):** tighten `>= 0` / upper-bound `indexOf` checks in `tests/engine.test.mjs:37466-37495` & `tests/solo-engine.test.mjs:9488-9490`, add `ToneBlock` worldDirection-only and `ContentGuidance` `nonExplicitRetry: 'true'` / `null` assertions.
- **Task 1 Done (`1333bd9`, 2026-12-29).** **Task 2 In Progress (2026-12-29).**

---

## Task 2: Schema Step 33, `SqliteStore` Save Sync, `BuilderDraft` & `Router` API

### Files to modify
1. `universe/worlds/src/store/schema.sql`
2. `universe/worlds/src/store/SchemaUpgrades.mjs`
3. `universe/worlds/src/store/SqliteStore.mjs`
4. `universe/worlds/src/store/BuilderDraft.mjs`
5. `universe/worlds/src/http/Router.mjs`

### Exact changes & signatures

1. **`src/store/schema.sql`**
   - In `campaigns` table after `style_notes TEXT NOT NULL DEFAULT '',`:
     ```sql
     world_direction TEXT NOT NULL DEFAULT '',
     prose_content_guidance TEXT,
     director_content_guidance TEXT,
     ```

2. **`src/store/SchemaUpgrades.mjs`**
   - Bump `SchemaUpgrades.Latest = 33`.
   - Add Step 33 settings constants (`WorldDirectionColumn`, `ProseContentGuidanceColumn`, `DirectorContentGuidanceColumn`, `AddWorldDirectionSql`, `AddProseContentGuidanceSql`, `AddDirectorContentGuidanceSql`, `SelectAllCampaignStylesWithCustomizedSql: 'SELECT campaign_id, style, text, customized FROM campaign_scene_styles'`, `UpdateCampaignStyleWithTimestampSql: 'UPDATE campaign_scene_styles SET text = ?, customized = ?, updated_at = ? WHERE campaign_id = ? AND style = ?'`).
   - Add Step 33 (`version: 33`):
     - If `SchemaUpgrades.hasTable(db, 'campaigns')`: add each of the 3 columns if `!SchemaUpgrades.hasColumn(db, 'campaigns', col)`.
     - If `SchemaUpgrades.hasTable(db, 'campaign_scene_styles')`: select `campaign_id, style, text, customized`; for every row where `Object.hasOwn(SceneStyle.Defaults, row.style)` and (`Number(row.customized) === 0 || SceneStyle.isStockDefaultText(row.style, row.text)`): if `row.text !== SceneStyle.Defaults[row.style] || Number(row.customized) !== 0`, update `text = SceneStyle.Defaults[row.style]`, `customized = 0`, `updated_at = now`.

3. **`src/store/SqliteStore.mjs`**
   - Add constants: `MaxWorldDirectionLength: 2000`, `MaxContentGuidanceLength: 2000`, field names & error messages for `worldDirection`, `proseContentGuidance`, `directorContentGuidance`.
   - Add shared validation helpers:
     - `#validateWorldDirection(value, fallback)` -> `string` (must be string, `Array.from(value).length <= 2000`, `!ProseSampleForbiddenPattern.test(value)`).
     - `#validateContentGuidanceOverride(value, fallback, defaultText, fieldLabel)` -> `string | null`:
       - If `value === undefined`: if `fallback !== null && fallback.trim() === defaultText`, return `null`; else return `fallback`.
       - If `value === null`: return `null`.
       - Must be string, `Array.from(value).length <= 2000`, `!ProseSampleForbiddenPattern.test(value)`.
       - Trim: if empty or `trimmed === defaultText`, return `null`; else return `trimmed`.
   - Wire `'worldDirection'`, `'proseContentGuidance'`, `'directorContentGuidance'` through:
     - `InsertCampaignSql`, `UpdateCampaignSql`, `createCampaign`, `#mapCampaign`
     - `WizardAllowedKeys` (`:298-336`) AND `WizardCampaignFields` (`:463-490`)
     - `updateCampaign` local `allowedKeys` Set (`:2080-2114`); validate guidance AFTER resolving next `contentCeiling` from `#validateProseSettings` using `ContentGuidance.defaultProseText(contentCeiling)` / `ContentGuidance.defaultDirectorText(contentCeiling)`.
   - **World-default Save sync & ambience-cache fix in `SqliteStore.updateCampaign(campaignId, patch)`:**
     - Compute `worldDefaultChanged = worldDefault !== existing.worldDefault` and `worldDefaultExplicitChanged = worldDefaultExplicit !== existing.worldDefaultExplicit`.
     - If `(worldDefaultChanged || worldDefaultExplicitChanged) && worldDefault !== null && patch.streetLifePools === undefined`:
       - Run stock-pool eligibility check (reusing a shared helper `#shouldReplaceStockPools(existingPools, targetPools)` with `copyWorldDefaults` so there is zero duplication!); if eligible, set `streetLifePools = targetPools`.
     - Compute `poolsChanged = !WorldDefaults.poolsEqual(existing.streetLifePools, streetLifePools)`.
     - If `patch.streetLifePools !== undefined || poolsChanged || worldDefaultChanged || worldDefaultExplicitChanged`:
       - `sceneState = this.#clearMismatchedCampaignSceneState(sceneState, streetLifePools, poolsChanged || worldDefaultChanged || worldDefaultExplicitChanged)`.
     - Inside the transaction, after `UpdateCampaignSql`, if `(worldDefaultChanged || worldDefaultExplicitChanged) && worldDefault !== null`:
       - Call `this.#copyWorldDefaultHeadings(campaignId, worldDefault, this.#worldDefaults.requireVariants(worldDefault, undefined), worldDefaultExplicit, true)`.

4. **`src/store/BuilderDraft.mjs`**
   - Allow `scenario.worldDirection` (default `''`, string, `<= 2000` code points, multiline control-char regex `[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]` allowing `<` and `>`).

5. **`src/http/Router.mjs`**
   - `GET /api/protocol/defaults` (`:1954-1959`) AND `GET /api/campaigns/:id/protocol` (`:4886-4891`): include `contentGuidance: ContentGuidance.defaultRulesMap()`.
   - `Router.#Solo.CampaignCreateKeys` (`:313-345`): add `'worldDirection'`, `'proseContentGuidance'`, `'directorContentGuidance'`.
   - `PATCH /api/campaigns/:id` (`:2412-2421`): add `body.worldDefault !== undefined || body.worldDefaultExplicit !== undefined` to `#requireIdleCampaign(campaignId)`.
   - `Router.#loadCampaignGeneratorContext` (`:6977-6981`): include `worldDirection: campaign.worldDirection`.
   - Ensure `POST /api/campaigns`, `PATCH /api/campaigns/:id`, and `POST /api/campaigns/from-wizard` map validation errors for the 3 new fields to HTTP `400`.

### Tests to add/update (Task 2)
- `tests/store.test.mjs`:
  - Schema Step 33 idempotency, column additions, `campaign_scene_styles` refresh (`customized = 0` & archived-stock `customized = 1` refreshed; custom `customized = 1` preserved).
  - `worldDirection`, `proseContentGuidance`, `directorContentGuidance` create/update/from-wizard round-trip, normalization (blank or stock-matching -> `null`, including when `contentCeiling` changes in same patch), and rejection (`> 2000` chars, NUL/control chars, non-string).
  - `updateCampaign` Save sync: swapping `worldDefaultExplicit` / `worldDefault` upgrades unedited `World default:*` glossary entries, inserts `World default: Intimacy`, preserves customized glossary entries, swaps unedited stock pools when omitted, and clears cached ambience decks (active + `flashback.suspendedScene`) even when `patch.streetLifePools` is passed with matching place labels (`Suburb`, `Shop / Mall`).
  - Update `twoStep` test (`tests/store.test.mjs:16750-16762`) and all `user_version` / `NewerVersionSql` (`33 -> 34`) assertions (`tests/store.test.mjs:2053, 9398, 9521, 9974, 10890, 11874, 12211, 13663, 13973, 14314, 14758-14760, 15121, 15506, 16272`).
- `tests/world-defaults.test.mjs`: update `:72` (`version 33`) and `:779-785` (reflecting new Save-sync contract + verifying clearing to `null` does not delete glossary entries and customized glossary entries survive Save sync).
- Update Schema v33 pinned assertions in the remaining 10 suites: `tests/solo-store.test.mjs:26`, `tests/builder-drafts-store.test.mjs:25`, `tests/scene-images-store.test.mjs:74`, `tests/story-drive-stage4-core.test.mjs:26`, `tests/relational-knowledge.test.mjs:64`, `tests/flashback-store.test.mjs:38`, `tests/world-state-store.test.mjs:41`, `tests/stage5-hooks-lorebook-core.test.mjs:25`, `tests/library-store.test.mjs:36`, `tests/relationship-tree-store.test.mjs:48`.
- `tests/builder-drafts-store.test.mjs` & `tests/builder-drafts-http.test.mjs`: `scenario.worldDirection` round-trip, `<` / `>` allowed, control chars / `> 2000` chars rejected.
- `tests/http.test.mjs`: `GET /api/protocol/defaults` and `GET /api/campaigns/:id/protocol` include `contentGuidance`; `PATCH /api/campaigns/:id` enforces `409` idle-campaign lock on `worldDefault` / `worldDefaultExplicit`; `POST /api/campaigns`, `PATCH /api/campaigns/:id`, `POST /api/campaigns/from-wizard` persist & validate all 3 fields (`400` on bad input).

### Review attack list (Task 2)
- Does `from-wizard` persist `worldDirection`, `proseContentGuidance`, `directorContentGuidance` (both `WizardAllowedKeys` AND `WizardCampaignFields`)?
- Does `PATCH /api/campaigns/:id` with `{ worldDefaultExplicit: true, streetLifePools: modernDayExplicitPools }` clear cached vanilla `dealtStreetLife` / `ambienceDeck` / `lastTurnAmbience` / `flashback.suspendedScene` AND update `World default: Strangers` / `What draws eyes` / `The day` + insert `World default: Intimacy`?
- Does `PATCH /api/campaigns/:id` with `{ worldDefaultExplicit: true }` return `409` while a turn is running?
- Does `PATCH /api/campaigns/:id` with `{ contentCeiling: 'explicit_nsfw', proseContentGuidance: <stock explicit_nsfw text> }` normalize `proseContentGuidance` to `null`?

### Task 2 Review Status (2026-12-29)
- **Built & audited:** `538/538` tests passing (`0` code-law audit hits across 18 files).
- **Adversarial review (`0H / 1M / 0L / 2N / 2 CL`):**
  - **M1 & CL2:** `SqliteStore.updateCampaign` (`src/store/SqliteStore.mjs:2335-2355`) omitted `poolsChanged` from the 3rd arg of `#clearMismatchedCampaignSceneState`, leaving deleted/vanilla strokes cached when `streetLifePools` changes without a `worldDefault`/`worldDefaultExplicit` toggle. Fix: pass `poolsChanged || worldDefaultChanged || worldDefaultExplicitChanged`, and update `tests/store.test.mjs:15938` (`keptOnLineEdit` -> verify `placeType` stays intact while `ambienceDeck` clears on line edits and stays intact on no-op pool saves).
  - **CL1:** Remove defensive `??` on guaranteed columns `row.world_direction`, `row.prose_content_guidance`, `row.director_content_guidance` in `SqliteStore.#mapCampaign` (`src/store/SqliteStore.mjs:11605-11607`).
  - **Nits 1–2 (fold into Fix Round 1):** query `strangers` instead of `money` in `tests/world-defaults.test.mjs:789-795`; add direct `eyes`/`day` explicit-definition assertions in `tests/store.test.mjs` and `duplicateBuilderDraft` `worldDirection` check in `tests/builder-drafts-store.test.mjs`.
- **Task 2 Done (`fb3e5e2`, 2026-12-29).** **Task 3 In Progress (2026-12-29).**

---

## Task 3: Frontend UI (`CampaignEditorView`, `BuilderDraftState`, `BuilderScenarioSection`, `app.mjs`)

### Files to modify
1. `universe/worlds/public/components/CampaignEditorView.mjs`
2. `universe/worlds/public/components/BuilderDraftState.mjs`
3. `universe/worlds/public/components/BuilderScenarioSection.mjs`
4. `universe/worlds/public/app.mjs`

### Exact changes & signatures

1. **`public/components/CampaignEditorView.mjs`**
   - **Basics (`Section.Basics`):**
     - Add **World direction (optional)** textarea (`id="campaign-world-direction-input"`, `maxLength = 2000`, live counter `0/2000`, placeholder with concrete examples) directly below `Style notes`.
     - Track `state.values.worldDirection` and `state.baseline.values.worldDirection`; include in dirty check and Save payload when changed; validate `Array.from(...).length <= 2000` and `ProseSampleForbiddenPattern` via `#failValidation()` (focusing Basics section).
   - **Rules & Styles (`Section.Protocol`):**
     - Add **Content guidance** subsection rendered with `#createProtocolSection` directly **after** Scene styles (section index 2, keeping Rules at index 0 and Scene styles at index 1):
       - Two textareas: **Prose content guidance** (`id="campaign-prose-content-guidance-input"`, `maxLength = 2000`) and **Director content guidance** (`id="campaign-director-content-guidance-input"`, `maxLength = 2000`), each with a concise status hint (`Using default for <Ceiling label>` vs `Custom override`).
       - **Reset content guidance to defaults** button (`id="campaign-reset-content-guidance-btn"`): uses `#runProtocolReset` lazily (ONLY when clicked, calling `loadDefaultProtocol()` when provided, updating `state.defaultContentGuidance` from `defaults.contentGuidance ?? state.defaultContentGuidance`, resetting both textareas to current `state.values.contentCeiling`'s defaults, and marking both uncustomized).
     - **State & loading:**
       - `loadDefaultProtocol` is NEVER called on `open()`.
       - When `loadProtocol()` resolves: set `state.defaultContentGuidance = protocol.contentGuidance ?? null`. Seed uncustomized textareas from `state.defaultContentGuidance.{prose,director}[state.values.contentCeiling]` (current draft ceiling, handling ceiling switches that occurred before `loadProtocol()` resolved). If `state.defaultContentGuidance` is `null` (minimal test stubs), fall back to stored custom text or empty string without crashing.
       - When `Content ceiling` select changes in `Section.Prose`: if `!state.proseGuidanceCustomized && state.defaultContentGuidance !== null`, update `state.values.proseContentGuidance` to `state.defaultContentGuidance.prose[nextValue] ?? ''`; same for `directorContentGuidance`. Customized text is untouched.
       - On textarea input: recompute `proseGuidanceCustomized` (`trimmed.length > 0 && trimmed !== currentDefault`); same for Director.
     - **Validation & Save payload:**
       - Validate both textareas on Save (`Array.from(...).length <= 2000` and `ProseSampleForbiddenPattern`, allowing `<` and `>`), focusing `Section.Protocol` on failure.
       - Omit `proseContentGuidance` / `directorContentGuidance` from Save payload unless `state.protocolPhase === CampaignEditorView.#ProtocolPhase.Loaded`.
       - Compute effective nullable value (`trimmed.length === 0 || trimmed === currentCeilingDefault ? null : trimmed`); include in payload only when it differs from `state.storedProseContentGuidance` / `state.storedDirectorContentGuidance`.
       - Dirty check compares effective nullable values against stored values (so switching `Content ceiling` while uncustomized never marks Content Guidance dirty).

2. **`public/app.mjs` (`CampaignEditorView` `onSave`, `:946-955`)**
   - After `const updated = await this.#api.updateCampaign(existingCampaign.id, payload);`, run `#requestBrainRefresh`, `#applyUpdatedCampaign(updated)`, close the editor, and switch back to Play.
   - Then, if `(payload.worldDefault !== undefined && payload.worldDefault !== null) || payload.worldDefaultExplicit !== undefined`, run `void this.#refreshAfterGlossaryChange(existingCampaign.id).catch((refreshError) => { this.#setGlobalBanner(ErrorText.of(refreshError)); })` so a transient glossary fetch error never leaves the editor stuck open with a stale baseline.

3. **`public/components/BuilderDraftState.mjs` & `public/components/BuilderScenarioSection.mjs`**
   - Add `scenario.worldDirection` (default `''`, max `2000` code points, validated with a multiline control-char regex `[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]` that allows `<` and `>`).
   - Forward `worldDirection` in `buildScenarioContext()` and in the `from-wizard` launch payload.
   - Render **World direction (optional)** textarea with live `0/2000` counter in `BuilderScenarioSection` right below `Style notes`.

### Tests to add/update (Task 3)
- `tests/ui.test.mjs`:
  - Update `:20319` (`sections.length === 3`, verifying Rules = 0, Scene styles = 1, Content guidance = 2).
  - Verify `loadDefaultProtocol()` is NOT called on `open()` (keeping all 6 existing lazy-load tests green).
  - Test `World direction` edit, live counter, `<`/`>` allowed, `> 2000` / control-char validation error, and Save payload.
  - Test `Content guidance` renders current ceiling defaults, updates uncustomized textareas when `Content ceiling` changes (including before `loadProtocol()` resolves), preserves customized text on ceiling change, resets to current ceiling default and sends `null` on **Reset content guidance to defaults**, omits guidance from Save when `protocolPhase !== Loaded`, and does not send spurious overrides on untouched Save.
  - Test `WorldsApp` closes editor and calls glossary refresh when `worldDefault` (non-null) or `worldDefaultExplicit` is saved, skips refresh when `worldDefault: null`, and surfaces a banner without reopening editor if refresh rejects.
- `tests/builder-ui.test.mjs`:
  - `BuilderScenarioSection` renders `World direction`, validates control chars & length while allowing `<`/`>`, persists in draft, forwards in `buildScenarioContext` and `from-wizard` launch payload.

### Review attack list (Task 3)
- Does `CampaignEditorView.open()` call `loadDefaultProtocol()`? (Must be NO.)
- If `Content ceiling` is changed before `loadProtocol()` resolves, do uncustomized guidance textareas seed from the NEW ceiling?
- If Save is clicked while `protocolPhase !== Loaded`, are existing custom guidance overrides preserved (omitted from payload)?
- Does `directorContentGuidance` containing `<style>explicit</style>` pass client validation without triggering `<`/`>` rejection?
- Does `WorldsApp` `onSave` still close the editor cleanly if `#refreshAfterGlossaryChange` throws?

### Task 3 Review Status (2026-12-29)
- **Built & audited:** `709/709` UI/Builder tests passing (`0` code-law audit hits across 6 files; pre-review orchestrator check caught and cleaned a stray `payload.worldDirection` multi-match edit in `Section.Encounters`).
- **Adversarial review (`0H / 0M / 2L / 2N / 2 CL`):**
  - **CL1:** Remove unused `Method.Patch` and `Status.Ok` in `tests/ui.test.mjs:58058, 58064`.
  - **CL2:** Extract shared `#createCountedTextareaField(...)` in `public/components/BuilderScenarioSection.mjs` to eliminate the duplicated 30-line counted-textarea DOM block (`:499-530` vs `:717-748`).
  - **L1 (operator-visible):** Compute rendered guidance status hint in `CampaignEditorView.mjs:2540-2544` from `CampaignEditorView.#effectiveContentGuidance(state, fieldDef.kind) !== null` so switching `Content ceiling` onto a ceiling whose stock default matches the saved text displays `"Using default for <Ceiling>"` accurately.
  - **L2 (operator-visible):** Pass `WorldsApp.#BannerLevel.Danger` to `this.#setGlobalBanner(...)` in `public/app.mjs:958-960` and test `/characters` `500` so the `.catch` danger alert path is genuinely exercised.
  - **Nits 1–2 (fold into Fix Round 1):** Add `contentGuidance?: object` to `CampaignEditorView.open()` JSDoc, plus astral code-point boundary, whitespace-clear, and missing-`contentGuidance` reset assertions in `tests/ui.test.mjs`.
- **Task 3 Commit-ready (2026-12-29):** Fix Round 1 closed CL1/CL2 (`#createCountedTextareaField` reuse, removed unused test constants), L1 (effective guidance status hint), L2 (`WorldsApp.#BannerLevel.Danger` + `/characters` `500` test), and N1/N2. `audit-js-diff.mjs` `0` hits across 6 files; `709/709` UI/Builder tests pass; scoped re-review clean (`0H / 0M / 0L / 0N / 0 CL`). **All 3 tasks complete.**
