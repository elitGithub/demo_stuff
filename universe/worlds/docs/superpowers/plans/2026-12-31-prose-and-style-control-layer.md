# Prose & Style Control Layer (`RP #43`) — Implementation Plan

Status: Draft 2 (2026-12-31), after mandatory fresh adversarial plan review (`Gemini Carbon (High)` — all 4 Blockers, all 3 Mediums, and all 3 Lows folded in; see Section 4). **Approved by operator 2026-12-31.** **All 3 Tasks Complete — Task 3 Commit-ready (2026-12-31):** **Tasks 1 & 2 Committed (`c734bd4`)** (`Task 1`: `0H/0M/0L/0N/0CL`, `19/19` suites; `Task 2`: `0H/0M/1L/1N/0CL`, `8/8` suites); **Task 3 Done / Commit-ready** (Fix Round 2 scoped `Gemini Carbon (High)` re-review clean `0H / 0M / 0L / 0N / 0 CL`; `code-law-audit` `0` hits across `10` files; `5/5` serial UI suites pass [`ui` `679/679`, `builder-ui` `36/36`, `beat-regenerate-ui` `4/4`, `flashback-ui` `13/13`, `library-ui` `17/17`]; live browser visual verification deferred to operator playtest because `server.mjs` has no DB-path env override without inline bootstrap).

Design spec: [2026-12-31-prose-and-style-control-layer-design.md](file:///var/www/demo_stuff/universe/worlds/docs/superpowers/specs/2026-12-31-prose-and-style-control-layer-design.md) (Approved by operator 2026-12-31 with UI/UX layout amendment).

Base HEAD: `86306a8`.

---

## Execution Rules & Code-Law Checklist (Applies to Every Task)

- **Code laws:** One declaration per file; frozen enums with TitleCase keys and `label()` method; tag-only JSDoc (`@param` with `[optional]` brackets, `@returns`, `@throws`) on every touched class method and function; zero prose comments anywhere; braces always; no single-letter or `_` throwaway names; no unused symbols/constants; no magic strings/numbers; no single-caller private helpers; reject non-plain option objects and unknown string/symbol keys loudly with `TypeError`; reuse shared helpers across classes.
- **No database access / no inline bootstrap scripts:** Zero queries on live `local/worlds.sqlite`, zero `node -e` / `python -c` bootstrapping app configs/stores/servers; all tests run against isolated temp or `:memory:` SQLite DBs cleaned up in `try/finally`.
- **Pre-review audit & bounded serial verification:** Run `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs` (0 hits required) and run every affected test file **one file at a time** under `NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/<file>`.
- **Every commit keeps ALL existing test suites green.**

---

## Task Overview & Seam Map

| Task | Scope | Key Files | Serial Verification Suites |
|---|---|---|---|
| **Task 1** | Core prose dial enums, `SceneStyle` (8 editable styles + `'Normal'`), `SceneStyleProfile`, `ProseDials`, 10 new positive craft & anti-slop rules, `RuleGroups`, `WorldTemplate` cap (`120`), `schema.sql`, `SchemaUpgrades` Step 35 (immediate running-campaign upgrade + Step 17 profile-object preservation), `CampaignProtocolCopy`, `SqliteStore`, `BuilderDraft`, plus `SceneStyleOptions` (`Normal` + `token` + `defaultText`) & `InspectorDrawer.#StyleNoneLabel = 'Normal'` lockstep so UI/HTTP/engine tests stay green | `src/store/enums/{ProseDensity,VocabularyRegister,ShowTell,PovTightness,SceneStyle}.mjs`, `src/store/{SceneStyleProfile,CampaignProtocolCopy,RuleGroups,WorldTemplate,SchemaUpgrades,SqliteStore,BuilderDraft}.mjs`, `src/store/{schema.sql,roleplay-rules.json}`, `src/engine/ProseDials.mjs`, `public/components/SceneStyleOptions.mjs`, `public/components/InspectorDrawer.mjs` (`#StyleNoneLabel` only) | `rule-defaults`, `store`, `solo-store`, `builder-drafts-store`, `library-store`, `world-defaults`, `stage5-hooks-lorebook-core`, `scene-images-store`, `flashback-store`, `world-state-store`, `relational-knowledge`, `relationship-tree-store`, `story-drive-stage4-core`, `zeta-plot-import`, `engine`, `solo-engine`, `beat-regenerate`, `http`, `ui` |
| **Task 2** | Engine prompt pipeline (`ToneBlock`, `ProseGuidance`, `Director`, `Narrator`, `CharacterBrain`, `TurnEngine`) & HTTP API (`Router.mjs`) | `src/engine/{ToneBlock,ProseGuidance,Director,Narrator,CharacterBrain,TurnEngine}.mjs`, `src/http/Router.mjs` | `engine`, `solo-engine`, `beat-regenerate`, `refusal-routing`, `http`, `builder-drafts-http`, `stage5-hooks-lorebook-engine` |
| **Task 3** | Compact, color-differentiated phone-first UI (`ProseDialOptions`, shared `SceneStyleProfileEditor` 8-pill switcher, `CampaignEditorView`, `InspectorDrawer` live dials & global 8-pill styles, `BuilderDraftState`, `BuilderScenarioSection`, `BuilderView`, `app.mjs`, `styles.css`) + isolated scratch-DB browser verification | `public/components/{ProseDialOptions,SceneStyleProfileEditor,CampaignEditorView,InspectorDrawer,BuilderDraftState,BuilderScenarioSection,BuilderView}.mjs`, `public/{app.mjs,styles.css}`, `tests/ui.test.mjs` (`relativePaths`) | `ui`, `builder-ui`, `beat-regenerate-ui`, `flashback-ui`, `library-ui` + Desktop (`1280x800`) & Phone (`390x844`) scratch-DB browser verification |

---

## Task 1 — Prose Dial Enums, 8-Style `SceneStyle` + Rules, `ProseDials`, Persistence & Schema Step 35

### 1.1 Exact Files to Create / Modify

1. **Create `src/store/enums/ProseDensity.mjs`:**
   - Frozen enum: `Unset: 'unset'`, `Sparse: 'sparse'`, `Balanced: 'balanced'`, `Dense: 'dense'`, `Default: 'unset'`, `Inherit: 'inherit'`, `AllValues: Object.freeze(['unset', 'sparse', 'balanced', 'dense'])`, `OverrideValues: Object.freeze(['inherit', 'sparse', 'balanced', 'dense'])`.
   - Methods: `isValid(value)`, `isValidOverride(value)`, `label(value)` (`'Default (unset)'`, `'Sparse (lean)'`, `'Balanced'`, `'Dense (atmospheric)'`; throws `RangeError`), `overrideLabel(value)` (`'Inherit campaign'` for `'inherit'`, delegates to `label(value)` for `'sparse'|'balanced'|'dense'`; throws `RangeError` for `'unset'` or unknown).
2. **Create `src/store/enums/VocabularyRegister.mjs`:**
   - Frozen enum: `Unset: 'unset'`, `Plain: 'plain'`, `Conversational: 'conversational'`, `Hardboiled: 'hardboiled'`, `Literary: 'literary'`, `Ornate: 'ornate'`, `Default: 'unset'`, `AllValues`.
   - Methods: `isValid(value)`, `label(value)` (`'Default (unset)'`, `'Plain (modern everyday)'`, `'Conversational'`, `'Hardboiled (punchy)'`, `'Literary'`, `'Ornate (high fantasy)'`; throws `RangeError`).
3. **Create `src/store/enums/ShowTell.mjs`:**
   - Frozen enum: `Unset: 'unset'`, `StrictShow: 'strict_show'`, `Balanced: 'balanced'`, `DirectTell: 'direct_tell'`, `Default: 'unset'`, `Inherit: 'inherit'`, `AllValues`, `OverrideValues: Object.freeze(['inherit', 'strict_show', 'balanced', 'direct_tell'])`.
   - Methods: `isValid(value)`, `isValidOverride(value)`, `label(value)` (`'Default (unset)'`, `'Strict show (action & dialogue)'`, `'Balanced'`, `'Direct tell (brisk summary ok)'`), `overrideLabel(value)` (`'Inherit campaign'` for `'inherit'`, throws `RangeError` for `'unset'` or unknown).
4. **Create `src/store/enums/PovTightness.mjs`:**
   - Frozen enum: `Unset: 'unset'`, `Tight: 'tight'`, `Balanced: 'balanced'`, `Loose: 'loose'`, `Default: 'unset'`, `AllValues`.
   - Methods: `isValid(value)`, `label(value)` (`'Default (unset)'`, `'Tight limited (observable only)'`, `'Balanced'`, `'Loose omniscient (brief glances)'`).
5. **Modify `src/store/enums/SceneStyle.mjs`:**
   - `EditableValues`: `Object.freeze(['none', 'explicit', 'combat', 'tension', 'emotional', 'banter', 'travel', 'investigation'])`.
   - `AllValues`: keep `'none'` **last** (`['explicit', 'combat', 'tension', 'emotional', 'banter', 'travel', 'investigation', 'none']`) so `Director.mjs:1147` preserves `<style>` picker ordering.
   - `Defaults`: all 8 upgraded 2-sentence pacing-aware strings verbatim from Spec §4.3.
   - `PlainText`: alias equal to `SceneStyle.Defaults.none`.
   - `LegacyDefaults`: archive all 7 previous `SceneStyle.Defaults` strings plus `none: Object.freeze(['Plain, natural prose grounded in what was just said and what each person is in the middle of. Match the scale of the moment—ordinary greetings get ordinary replies.'])`.
   - `label('none')`: returns `'Normal'`.
6. **Create `src/store/SceneStyleProfile.mjs`:**
   - Frozen helper class with `Settings` (`MaxTextLength: 2000`, `MaxProseSampleLength: 2000`, `MultilineForbiddenPattern: /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/`, `AllowedKeys: Object.freeze(['text', 'proseDensity', 'showTell', 'proseSample'])`).
   - Methods:
     - `defaultProfile(style)` -> frozen `{ text: SceneStyle.Defaults[style], proseDensity: ProseDensity.Inherit, showTell: ShowTell.Inherit, proseSample: '' }`.
     - `fromText(style, text)` -> validates `style` and `text` (`typeof === 'string'`, `isWellFormed()`, `Array.from(text).length <= 2000`, no forbidden multiline control chars; empty string `''` allowed per `tests/store.test.mjs:2103`); returns frozen profile with `'inherit'` overrides and `''` sample.
     - `isDefaultProfile(style, profile)` -> boolean.
     - `isCustomizedRow(row)` -> `Number(row.customized) === 1 || row.prose_density !== ProseDensity.Inherit || row.show_tell !== ShowTell.Inherit || String(row.prose_sample ?? '').trim().length > 0`.
     - `validate(style, raw, fallback = SceneStyleProfile.defaultProfile(style))` -> validates `raw` plain object via `Reflect.ownKeys` (throws `TypeError` on non-plain object or unknown string/symbol keys), validates `text`, `ProseDensity.overrideLabel(proseDensity)`, `ShowTell.overrideLabel(showTell)`, and `proseSample`, returns frozen normalized profile.
7. **Create `src/engine/ProseDials.mjs`:**
   - Frozen helper class with `Settings`:
     - `DialKeys: Object.freeze(['styleAnchor', 'proseDensity', 'vocabularyRegister', 'showTell', 'povTightness', 'genreFlavor', 'avoidWords', 'sessionFocus'])`
     - Limits: `MaxStyleAnchorLength: 200`, `MaxGenreFlavorLength: 300`, `MaxSessionFocusLength: 300`, `MaxAvoidWordsLength: 400`, `MaxAvoidWordCount: 20`, `MaxAvoidWordTermLength: 40`
     - Patterns: `SingleLineForbiddenPattern: WorldTemplate.Settings.GlossaryForbiddenPattern`, `AvoidWordsForbiddenPattern: /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u2028\u2029<>]/u`, `AvoidWordsSplitPattern: /[,;\r\n\t]+/`
     - `StageValues: Object.freeze(['narrator', 'character'])` and exact labeled prompt descriptors from Spec §4.2.
   - Methods:
     - `defaultValues()` -> frozen `{ styleAnchor: '', proseDensity: 'unset', vocabularyRegister: 'unset', showTell: 'unset', povTightness: 'unset', genreFlavor: '', avoidWords: '', sessionFocus: '' }`.
     - `validateSingleLine(value, fieldName, maxLength)` -> validates `typeof === 'string'`, `isWellFormed()`, `!SingleLineForbiddenPattern.test(value)`, `Array.from(value).length <= maxLength`, returns `value`.
     - `normalizeAvoidWords(raw)` -> validates `typeof === 'string'`, `isWellFormed()`, `Array.from(raw).length <= 400`, `!AvoidWordsForbiddenPattern.test(raw)`, splits on `AvoidWordsSplitPattern`, trims, drops empty, case-insensitive dedupe preserving first spelling, enforces `<= 20` terms and `<= 40` code points per term, returns `terms.join(', ')`.
     - `validateCampaignDials(input, fallback = ProseDials.defaultValues())` -> strictly validates a **dial-only** plain object (`ArgumentCheck.requirePlainOptions(input, ProseDials.Settings.DialKeys, ...)` rejecting unknown string/symbol keys with `TypeError`), validates each present dial field against `fallback`, returns frozen normalized 8-key object.
     - `resolveEffective(options)` -> strict `ArgumentCheck.requirePlainOptions(options, ['campaign', 'sceneProfile', 'stage', 'nonExplicitRetry'], ...)` (`Reflect.ownKeys` `TypeError` guard), validates `stage` (`'narrator'|'character'`), `nonExplicitRetry` (boolean), picks present campaign dial fields (treating `undefined` as default), validates `sceneProfile`, applies per-scene `proseDensity`/`showTell` overrides over campaign dials, omits `proseSample` whenever `nonExplicitRetry === true`, falls back `sceneProfile.proseSample -> campaign.proseSample`, builds deterministic labeled `dialLines`, returns frozen `{ dialLines, proseSample }`.
8. **Modify `src/store/roleplay-rules.json`, `src/store/RuleGroups.mjs`, `src/store/WorldTemplate.mjs`:**
   - Append the 10 enabled positive rules (`A1`, `A2`, `A3`, `P1`, `P2`, `K3`, `K4`, `V2`, `I3`, `I4`) verbatim from Spec §4.5 (positions 60–69).
   - `RuleGroups.mjs`: partition core (style-less) stage groups ahead of style groups so `Narrator, Character` (`A1`–`A3`) sits with core rules above style groups, keeping deterministic group order (`['director', 'narrator', 'character', 'director+narrator+character', 'narrator+character', 'tension', 'emotional', 'banter', 'combat', 'travel', 'investigation', 'explicit', 'none']`).
   - `WorldTemplate.mjs:42`: raise `MaxRuleToggles` from `60` to `120`.
9. **Modify `src/store/schema.sql`, `src/store/CampaignProtocolCopy.mjs`, `src/store/SchemaUpgrades.mjs`, `src/store/SqliteStore.mjs`, `src/store/BuilderDraft.mjs`:**
   - `schema.sql`: add 8 dial columns on `campaigns` (after `prose_sample`) and 3 profile columns (`prose_density`, `show_tell`, `prose_sample`) on `campaign_scene_styles` (after `customized`).
   - `CampaignProtocolCopy.mjs`:
     - **Keep legacy 6-column `insertStyles(db, campaignId, styleTexts, now)` untouched** for `SchemaUpgrades` Step 3 pre-v3 compatibility!
     - Add 9-column `insertStyleProfiles(db, campaignId, styleProfiles, now)` iterating all 8 `SceneStyle.EditableValues`.
     - Add `styleProfilesFrom(storedValue)` (accepting both legacy string values and object profiles, upgrading stock text via `SceneStyle.isStockDefaultText`), update `styleTextsFrom(storedValue)` to derive `{ [style]: profile.text }` from `styleProfilesFrom(storedValue)`, and add `styleProfileOverridesFrom(profiles)` persisting only non-default profiles.
   - `SchemaUpgrades.mjs` (`Latest = 35`):
     - Step 17 (`:1480-1493`): preserve valid profile objects alongside legacy strings in `settings` (`key = 'sceneStyles'`) if Step 17 is ever replayed on a DB with profile objects (keeping legacy string-only output when input is legacy strings so `tests/store.test.mjs:13537` stays green).
     - Step 35: idempotently adds 8 `campaigns` columns + 3 `campaign_scene_styles` columns via `hasTable`/`hasColumn`; for every campaign with rows in `campaign_scene_styles`, inserts missing `'none'` row and refreshes every row where `Number(row.customized) === 0 || SceneStyle.isStockDefaultText(row.style, row.text)` to `SceneStyle.Defaults[row.style]` with `customized = 0` (leaving `prose_density`/`show_tell`/`prose_sample` and custom text untouched); for every campaign with `existingRuleIds.size > 0` in `campaign_rules`, appends missing rules from `['A1', 'A2', 'A3', 'P1', 'P2', 'K3', 'K4', 'V2', 'I3', 'I4']` at `MAX(position) + 1` via `INSERT OR IGNORE`.
   - `SqliteStore.mjs`:
     - `getSettings()` returns both `sceneStyles` (8-key text map) and `sceneStyleProfiles` (8-key profile map), derived from `CampaignProtocolCopy.styleProfilesFrom`.
     - `updateSettings(patch)`: reject unknown string/symbol keys via `Reflect.ownKeys`; add `'sceneStyleProfiles'` to `allowedKeys`; reject sending both `sceneStyles` and `sceneStyleProfiles` with `RangeError`; validate legacy `patch.sceneStyles[style]` strings via `SceneStyleProfile.fromText(style, styleText)` and merge `.text` into `current.sceneStyleProfiles` without wiping `proseDensity`/`showTell`/`proseSample` (preserving `local_change_seq` no-op stability when unchanged); validate `patch.sceneStyleProfiles` via `SceneStyleProfile.validate` and save via `styleProfileOverridesFrom`.
     - `getCampaignSceneStyleProfiles(campaignId)` returns frozen 8-style profile map (resolving `customized === 0` rows dynamically to `SceneStyle.Defaults[style]`); `getCampaignSceneStyles(campaignId)` derives `{ [style]: profile.text }` from it; `listCampaignCustomizedSceneStyles(campaignId)` uses `SceneStyleProfile.isCustomizedRow(row)`.
     - Wire all 8 global dial fields through `createCampaign`, `createCampaignFromWizard` (`WizardAllowedKeys` + `WizardCampaignFields`), `updateCampaign` (`allowedKeys`), `#validateProseSettings` (picking only present own dial keys into a dial-only object for `ProseDials.validateCampaignDials`), and `#mapCampaign`.
     - `createCampaign` (`:1987`) calls `CampaignProtocolCopy.insertStyleProfiles(this.#db, campaignId, settings.sceneStyleProfiles, now)`.
     - `updateCampaign`: reject unknown symbol keys; add `'sceneStyleProfiles'` to `allowedKeys`, reject sending both `sceneStyles` and `sceneStyleProfiles` with `RangeError`; validate legacy `patch.sceneStyles[style]` via `SceneStyleProfile.fromText`; update `text`/`customized`/`prose_density`/`show_tell`/`prose_sample` (`customized` strictly `text !== SceneStyle.Defaults[style]`, preserving `local_change_seq` no-op stability when unchanged).
   - `BuilderDraft.mjs`: pick only present own dial keys from `raw.draft.scenario` into `dialPatch`, validate via `ProseDials.validateCampaignDials(dialPatch)`, and write back **only the dial keys that were present on `raw.draft.scenario`** (preserving `{}` on `olderDraft.scenario` per `tests/builder-drafts-store.test.mjs:418`).
10. **Lockstep `SceneStyleOptions` & `InspectorDrawer.#StyleNoneLabel` sync so Task 1 keeps `tests/ui.test.mjs` and `tests/http.test.mjs` 100% green:**
    - `public/components/SceneStyleOptions.mjs`: prepend `Object.freeze({ value: 'none', label: 'Normal', token: 'slate', defaultText: SceneStyle.Defaults.none })` (verbatim string matching `SceneStyle.Defaults` since `public/` does not import `src/`) and add `token` + `defaultText` to all 8 entries (`none: 'slate'`, `explicit: 'rose'`, `combat: 'coral'`, `tension: 'amber'`, `emotional: 'plum'`, `banter: 'teal'`, `travel: 'sage'`, `investigation: 'indigo'`).
    - `public/components/InspectorDrawer.mjs:584`: update `#StyleNoneLabel` from `'None'` to `'Normal'`.

### 1.2 Breaking Tests & Exact Pin Updates in Task 1
- `tests/rule-defaults.test.mjs`:
  - Update `ExpectedIds` / `ActiveIds` with `A1`–`A3`, `P1`–`P2`, `K3`–`K4`, `V2`, `I3`–`I4`; verify `ForbiddenStylePatterns` across all 8 `SceneStyle.Defaults` + all 69 rules.
  - Update `SceneStyle.EditableValues` (8, `'none'` first) and `AllValues` (`'none'` last); update `style: 'none'` acceptance (`:464, 479`), `isStockDefaultText('none', ...)` archive check, and `GroupSuite.ExpectedKeys` + `:671-674` grouped rule-set parity check (verifying deterministic grouped order + exact rule set equality against `defaults`).
- `tests/store.test.mjs`:
  - Update `:179-200` `store.getSettings()` expected shape with `sceneStyleProfiles`; rename `TieRuleIds` `'A1'` -> `'A0'` (`:1733-1734, 2506`) to avoid `UNIQUE` collision with seeded `A1`; update `:1718, 2423` (`NonEditableStyle` -> `'unknown_style'`), `:3001` (`[SceneStyle.None]: 'Normal'`), `:3006`, `:3022-3025`, `:3088, 3099`, and `:2059` `expectedSchema.Steps` (`[1..35]`).
  - Add dedicated unit/migration suites for `ProseDensity`, `VocabularyRegister`, `ShowTell`, `PovTightness`, `SceneStyleProfile`, `ProseDials` (including unknown string/symbol keys throwing `TypeError`, newline/semicolon/comma `avoidWords` dedupe & 20-term cap, Unicode control-char rejection), pre-v3 (`v0`) DB full upgrade Step 3 -> 17 -> 33 -> 35, Step 35 upgrade v34 -> v35 (all 8 campaign columns, 3 style columns, `'none'` row, immediate stock refresh preserving custom edits, 10 new rules appended without position collision, 0-rule DB skipped, idempotency), unified `settings.sceneStyles` / `sceneStyleProfiles` dual-format read/write + `local_change_seq` no-op + dual-key `RangeError`.
  - Update Schema v34 -> v35 pins (`NewerVersionPattern: /36.*35/`) across `store.test.mjs` and all 10 sibling Schema-pinned store suites (`stage5-hooks-lorebook-core`, `world-defaults`, `scene-images-store`, `flashback-store`, `world-state-store`, `library-store`, `relational-knowledge`, `builder-drafts-store`, `relationship-tree-store`, `solo-store`, `story-drive-stage4-core`).
- `tests/library-store.test.mjs`: verify `WorldTemplate.validateRuleToggles` accepts 69 rules (`MaxRuleToggles: 120`) and rejects 121.
- `tests/builder-drafts-store.test.mjs`: test all 8 `scenario` prose dials validation, normalization, rejection of invalid values, and preservation of empty `olderDraft.scenario === {}` (`:418`).
- `tests/zeta-plot-import.test.mjs`: bump `SceneStylesCount` `7 -> 8` (`:1401, 1790`).
- `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, `tests/beat-regenerate.test.mjs`:
  - Update `[Stage note]` exact-adjacency tests (`tests/engine.test.mjs:14857-14866, 14891-14898`, `tests/solo-engine.test.mjs:3680-3693`) to splice `...RuleLines.style(..., SceneStyle.None)` (`P1`, `P2`) before `TurnEngine.Settings.SceneAnchorPrefix`.
  - Update the 8 changed style substring markers (`tests/engine.test.mjs:36928, 36929, 36941`; `tests/solo-engine.test.mjs:8857, 8928, 8930, 8932, 8934`; `tests/beat-regenerate.test.mjs:2036, 2040, 2179, 2180`).
- `tests/http.test.mjs`: update `:2846` (remove `SceneStyle.None` from `badKey` and assert `200` for `SceneStyle.None` on `PUT /api/settings`) and `:9337-9342, 9427-9440` (look up rules by `ruleId` instead of positional index).
- `tests/ui.test.mjs`: update `:122` `ActiveNone: 'Active style: Normal'` and add parity test asserting `SceneStyleOptions` `defaultText` matches `SceneStyle.Defaults[value]` for all 8 styles.

---

## Task 2 — Engine Prompt Pipeline & HTTP API Wire Contracts

### 2.1 Exact Files to Modify

1. **`src/engine/ProseGuidance.mjs`:**
   - Remove unused `NarratorCalibrationUserLine` constant from `ProseGuidance.Settings` (no dead constants per code law).
2. **`src/engine/ToneBlock.mjs`:**
   - Expand `AllowedKeys` to `['styleNotes', 'worldDirection', 'styleText', 'contentGuidanceLine', 'dialLines', 'proseSample', 'proseSampleStage', 'styleRuleLines']`.
   - Validate via `ArgumentCheck.requirePlainOptions` (`Reflect.ownKeys` `TypeError` guard); validate `dialLines` (optional string array), `proseSample` (optional string), `proseSampleStage` (`'narrator' | 'character'`, default `'narrator'`, `RangeError` on invalid).
   - Fix empty-guard: return `TagBlock.Settings.NoLines` ONLY when `labeled.length === 0 && activeDialLines.length === 0 && trimmedProseSample.length === 0 && styleRuleLines.length === 0`.
   - Emit in exact deterministic order from Spec §4.4: `FixedLine`, `LengthHierarchyLine`, labeled lines (`Campaign tone`, `World direction`, `Scene style`, `Content guidance`), `...activeDialLines`, `StyleAnchorPrecedenceLine` (only when `activeDialLines.length > 0 || trimmedProseSample.length > 0`), formatted `proseSample` block (narrator vs. character voice-preserving framing, only when non-empty), `...styleRuleLines`.
3. **`src/engine/Director.mjs`:**
   - Update `StyleDescriptions`, `ExplicitOpenStyleDescription`, and `ExplicitNsfwStyleDescription` verbatim to the 1-sentence picker + staging cues in Spec §4.3.
   - Add `SessionFocusRule` beside `WorldDirectionRule` in Director system rules and validate `campaign.sessionFocus` (`ArgumentCheck.requireString` when `!== undefined`) in `Director.plan` (`:854-857`).
   - Emit `SESSION FOCUS:\n${trimmedSessionFocus}` when non-empty right after `WORLD DIRECTION:` (Solo & Ensemble).
4. **`src/engine/Narrator.mjs`:**
   - Remove history-start `proseCalibrationMessages` block (`Narrator.mjs:513-528`) so `mergedHistory` prefix stays 100% cache-stable across `<style>` switches.
   - Accept optional `sceneStyleProfile` in BOTH `Narrator.buildMessages` AND `Narrator.narrate` (explicitly forwarding `sceneStyleProfile` in `narrate`), defaulting to `SceneStyleProfile.fromText(sceneStyle, trimmedStyleText)`.
   - Call `ProseDials.resolveEffective({ campaign, sceneProfile: resolvedProfile, stage: 'narrator', nonExplicitRetry })` and pass `dialLines`, `proseSample`, `proseSampleStage: 'narrator'` into `ToneBlock.lines(...)`.
5. **`src/engine/CharacterBrain.mjs`:**
   - Accept optional `sceneStyleProfile` in BOTH `CharacterBrain.buildMessages` AND `CharacterBrain.reply` (explicitly forwarding `sceneStyleProfile` in `reply`), defaulting to `SceneStyleProfile.fromText(sceneStyle, trimmedStyleText)`.
   - Call `ProseDials.resolveEffective({ campaign, sceneProfile: resolvedProfile, stage: 'character', nonExplicitRetry })` and pass `dialLines`, `proseSample`, `proseSampleStage: 'character'` into `ToneBlock.lines(...)`.
6. **`src/engine/TurnEngine.mjs`:**
   - Hydrate `sceneStyleProfiles: this.#store.getCampaignSceneStyleProfiles(campaignId)` on the turn campaign snapshot (`:2514`).
   - In `#buildSceneContextBundle` (`:3725-3727`): resolve `sceneStyleProfile = campaign.sceneStyleProfiles?.[effectiveStyle] ?? SceneStyleProfile.fromText(effectiveStyle, campaign.sceneStyles?.[effectiveStyle] ?? SceneStyle.Defaults[effectiveStyle])` and `styleText = sceneStyleProfile.text` (honoring custom `'none'` / Normal prose text).
   - In `#resolveAttemptStyle` (`:4017-4039`): accept & return `sceneStyleProfile`; on `nonExplicitRetry && ContentCeiling.allowsExplicit(contentCeiling) && effectiveStyle === SceneStyle.Explicit`, flip `sceneStyleProfile` to `SceneStyle.Emotional`'s profile alongside `sceneStyle`, `styleText`, `styleRuleLines`.
   - Forward `sceneStyleProfile` through `#prepareNarratorRunnerContext`, `#runCharacterBrain`, `regenerateBeat`, and all 6 Narrator / CharacterBrain build & run call sites (`:1339, 1492, 4207, 4310, 4439, 4493, 4957, 5042, 6878, 6971, 7184`).
7. **`src/http/Router.mjs`:**
   - `Router.#SettingsAllowedKeys`: add `'sceneStyleProfiles'`. Reject dual `sceneStyles` + `sceneStyleProfiles` with `400` in `PUT /api/settings`.
   - `GET /api/protocol/defaults` (`:1961`): return `sceneStyleProfiles: settings.sceneStyleProfiles` alongside `sceneStyles: settings.sceneStyles`.
   - `GET /api/campaigns/:id/protocol` (`:4895`): return `sceneStyleProfiles: this.#store.getCampaignSceneStyleProfiles(campaignId)` alongside `sceneStyles`, `customizedStyles`, `groups`, `contentGuidance`.
   - `Router.#Solo.CampaignCreateKeys` (`:314`): add the 8 global prose dial keys (`styleAnchor`, `proseDensity`, `vocabularyRegister`, `showTell`, `povTightness`, `genreFlavor`, `avoidWords`, `sessionFocus`).
   - `POST /api/campaigns`, `POST /api/campaigns/from-wizard`, `POST/PATCH /api/builder/drafts`: accept and validate the 8 global prose dials (`400` on invalid enum/length/control chars).
   - `PATCH /api/campaigns/:id`: accept the 8 global prose dials + `sceneStyleProfiles` (`400` on dual `sceneStyles` + `sceneStyleProfiles` or invalid values).

### 2.2 Breaking Tests & Exact Pin Updates in Task 2
- `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, `tests/beat-regenerate.test.mjs`, `tests/refusal-routing.test.mjs`:
  - Update pinned `Director.Settings.StyleDescriptions` assertions (`tests/engine.test.mjs:23564-23567, 23641-23647, 23695-23696`) and old `NarratorCalibrationUserLine` / `CharacterBrain` `proseSample`-exclusion assertions (`tests/engine.test.mjs:25258-25343`, `tests/solo-engine.test.mjs:6091-6157`) to assert `[Stage note]` recency `proseSample` placement (zero prefix calibration messages, KV-cache prefix stability across `<style>` switches, and cast voice-preserving framing on `CharacterBrain`).
  - Add new breaking tests for:
    - All-unset campaign emitting 0 dial lines and 0 precedence line in Narrator and CharacterBrain.
    - Active dials emitting exact labeled lines + precedence line; per-scene `proseDensity`/`showTell` override beating campaign dial while `'inherit'` inherits campaign dial; `ToneBlock.lines` working when `styleText` and `styleRuleLines` are empty.
    - Per-scene `proseSample` overriding campaign `proseSample` in `[Stage note]` for BOTH `Narrator` (`buildMessages` + `narrate`) and `CharacterBrain` (`buildMessages` + `reply`).
    - `nonExplicitRetry: true` under `Explicit`, `ExplicitOpen`, and `ExplicitNsfw` flipping `explicit` profile to `emotional`, omitting BOTH per-scene and campaign `proseSample`, omitting `Content guidance:`, and omitting `X1`–`X3`.
    - Custom `'none'` (Normal) style text and `P1`/`P2` rules reaching `Narrator` and `CharacterBrain` on `'none'` turns (Solo + Ensemble + beat-regenerate).
    - `Director` receiving `SESSION FOCUS:` (Solo + Ensemble) and rejecting non-string `sessionFocus` with `TypeError`.
- `tests/http.test.mjs` & `tests/builder-drafts-http.test.mjs`:
  - `GET /api/protocol/defaults` and `GET /api/campaigns/:id/protocol` return 8-style `sceneStyles` + `sceneStyleProfiles` (`/protocol/defaults` reflects global `PUT /api/settings` overrides).
  - `PUT /api/settings` updates `sceneStyleProfiles`, preserves non-text overrides on legacy `sceneStyles` update, and returns `400` when both `sceneStyles` and `sceneStyleProfiles` are sent.
  - `POST /api/campaigns`, `PATCH /api/campaigns/:id`, `POST /api/campaigns/from-wizard`, and `POST/PATCH /api/builder/drafts` round-trip all 8 prose dials + `sceneStyleProfiles` and reject invalid values / dual keys with `400`.

---

## Task 3 — Compact, Color-Differentiated Phone-First UI & Browser Verification

### 3.1 Exact Files to Create / Modify

1. **Create `public/components/ProseDialOptions.mjs`** (add `'components/ProseDialOptions.mjs'` alphabetically to `relativePaths` in `tests/ui.test.mjs:1790-1825`):
   - Frozen option tables (`DensityOptions`, `RegisterOptions`, `ShowTellOptions`, `PovTightnessOptions`, `DensityOverrideOptions`, `ShowTellOverrideOptions`).
   - 5 color-coded starter presets (`StarterPresets` with `id`, `label`, `token`: `'slate'|'coral'|'indigo'|'sage'|'rose'`, and `dials` object).
   - Shared validation & count helpers (`countActiveDials(values)`, `validateProseDials(values)` matching `ProseDials` limits & forbidden-char rules, `validateSceneStyleProfile(profile)` matching `SceneStyleProfile` limits & control-char rules).
2. **Create `public/components/SceneStyleProfileEditor.mjs`** (add `'components/SceneStyleProfileEditor.mjs'` alphabetically to `relativePaths` in `tests/ui.test.mjs:1790-1825`):
   - Shared compact 8-pill color-coded switcher + single active style card used by BOTH `CampaignEditorView` and `InspectorDrawer` (zero 8-card vertical scroll, zero monochrome walls!):
     - `role="tablist"` horizontal wrapping pill strip (`style-pill style-pill--{token}`, `id="${idPrefix}tab-${style}"`, active state `aria-selected="true"`, customized indicator dot `.style-pill-dot` computed synchronously against `option.defaultText` OR `proseDensity !== 'inherit'` OR `showTell !== 'inherit'` OR `proseSample.trim().length > 0` — zero eager `loadDefaultProtocol` calls!).
     - Single active style card `.style-profile-card.style-profile-card--{token}` with matching semantic left accent stripe, header badge (`Normal`, `Explicit`, `Combat`, etc.), prose/pacing `textarea` (`id="${idPrefix}${style}"`), compact 2-col override row (`Density override` `id="${idPrefix}${style}-density"`, `Show / tell override` `id="${idPrefix}${style}-show-tell"`), and optional `Prose sample override` `textarea` (`id="${idPrefix}${style}-sample"`).
     - Strictly `FakeDomEnvironment`-safe (no `.closest()`, `.parentElement`, `.nodeType`, bare `window`, or `#NNN` hex literals).
3. **Modify `public/components/CampaignEditorView.mjs`:**
   - **`Prose` section:** two distinct bordered cards (`.prose-card-group`):
     - Card 1 (`Core Prose & Policy`): existing 2-col controls + campaign `Prose sample` (updated hint noting per-scene override precedence).
     - Card 2 (`Prose Mixing Board (Optional Dials)`): header with live colored badge (`N active` / `All default`), 5 color-coded preset pill buttons + `Reset dials`, compact 2-col enum grid, 2-col `Style anchor` + `Genre flavor`, 2-col `Session focus` + `Avoid words`.
   - **`Rules & Styles` section -> `Scene styles`:** replace flat loop with `SceneStyleProfileEditor.build(...)`; track `state.activeStyleKey` (defaults to `'none'`); minimal-stub fallback from `sceneStyleProfiles` to `{ text: source.sceneStyles?.[style] ?? option.defaultText, proseDensity: 'inherit', showTell: 'inherit', proseSample: '' }`; Save emits `sceneStyleProfiles` (changed styles only, guarded on `protocolPhase === Loaded`); validation error switches `state.activeStyleKey` to the failing style pill and reveals the error cleanly.
   - Include all 8 prose dials in dirty check, client-side validation, and Save payload.
4. **Modify `public/components/InspectorDrawer.mjs` & `public/app.mjs`:**
   - Add live **`Campaign prose dials`** card in `Inspector -> Settings` (rendered only when `this.#campaign !== null && typeof this.#callbacks.onSaveCampaignProseDials === 'function'`, outside `settingsForm` / `globalNonModelPatch`):
     - Distinct accented card with live colored active-count badge, compact 2×2 grid (`Prose density`, `Show / tell`, `POV tightness`, `Session focus`), disabled when saving or `this.#externalBusy` is true.
     - Action row: **`Cancel`** (left) + **`Save prose dials`** (right, `is-loading` state).
     - Independent dirty-guard in `InspectorDrawer.setCampaign(campaign, { resetDraft = true, skipEncounterLoad = false, forceSettingsHydrate = false, forceProseDialsHydrate = false } = {})`: hydrate prose dials on `previousId !== nextId || forceSettingsHydrate || forceProseDialsHydrate || !this.#settingsData.proseDialsDirty` (leaving `modelDraftDirty` governed solely by `previousId !== nextId || forceSettingsHydrate || !this.#settingsData.modelDraftDirty`).
   - Replace flat 8-textarea loop in `InspectorDrawer -> Settings -> Scene styles` with shared `SceneStyleProfileEditor.build(...)` (with minimal-stub fallback from `settings.sceneStyleProfiles` to `settings.sceneStyles`, client validation across all 8 styles jumping to any failing pill, and `PUT /api/settings` sending `sceneStyleProfiles`).
   - In `public/app.mjs`:
     - Expand `#applyUpdatedCampaign(updatedCampaign, { resetDraft = true, skipEncounterLoad = false, forceSettingsHydrate = false, forceProseDialsHydrate = false } = {})` (`:3837`) and forward all 4 flags to `this.#inspectorDrawer.setCampaign(...)`.
     - Wire `onSaveCampaignProseDials` (`PATCH /api/campaigns/:id` -> `#applyUpdatedCampaign(updated, { skipEncounterLoad: true, forceProseDialsHydrate: true })`) so saving live prose dials never wipes dirty Campaign Models or reloads `/encounters`.
     - Update `CampaignEditorView`'s `onSave` (`:949`) to call `#applyUpdatedCampaign(updated, { forceSettingsHydrate: true })` so edits in Campaign Editor immediately hydrate both Inspector Models and Inspector Prose Dials.
5. **Modify `public/components/BuilderDraftState.mjs`, `public/components/BuilderScenarioSection.mjs`, & `public/components/BuilderView.mjs`:**
   - Add the 8 global prose dial fields to `draft.scenario`, validate in `validateFullDraft` (tagging prose-dial errors with `expandProseDialsSection: true`), and forward in `from-wizard` launch payload.
   - Render inside a **collapsible** `Prose dials (optional)` card (closed by default, header shows active-count badge, expands to color-coded starter presets + compact 2-col grids), exposing `expandProseDials()` on `BuilderScenarioSection` and calling it in `BuilderView.mjs:1503-1522` when `validateFullDraft` flags `expandProseDialsSection: true`.
6. **Modify `public/styles.css`:**
   - Add token-only Warm Ink & Warm Paper styles for `.style-pill-bar`, `.style-pill`, `.style-pill--{slate,rose,coral,amber,plum,teal,sage,indigo}` (reusing verified `--avatar-{token}-{bg,fg,border}` tokens present in both `:root` and `[data-theme="light"]`), `.style-pill-dot`, `.style-profile-card`, `.style-profile-card--{token}`, `.prose-card-group`, `.prose-dials-badge`, `.preset-pill-bar`, `.inspector-prose-dials-card` — phone-first responsive (1-col below breakpoint, 2-col desktop), keyboard focus-visible rings, zero raw hex colors, zero inline styles.

### 3.2 Breaking Tests, Existing UI Pin Updates & Visual Verification in Task 3
- `tests/ui.test.mjs`:
  - Update `relativePaths` (`:1790-1825`) alphabetically with `'components/ProseDialOptions.mjs'` and `'components/SceneStyleProfileEditor.mjs'` (static audit passes with 0 raw colors / 0 banned DOM APIs).
  - Update the 9 existing scene-style DOM/payload test blocks (`:6233-6236`, `:6269-6277`, `:6305-6311`, `:20023`, `:20039-20066`, `:20363-20397`, `:20430-20463`, `:20485-20502`, `:25079-25081`) to click `#...-tab-${style}` before querying `#...-${style}` and assert `sceneStyleProfiles` payloads.
  - Add new tests for `CampaignEditorView` (presets, `Reset dials`, validation, multi-style pill switching, `.style-pill-dot` customized indicator without calling `loadDefaultProtocol`, Reset, minimal-stub fallback) and `InspectorDrawer` / `WorldsApp` (live `Campaign prose dials` card gated on callback, `Cancel` / `Save prose dials` + `is-loading` + `externalBusy`, independent `forceProseDialsHydrate` vs `modelDraftDirty` isolation, cross-surface `CampaignEditorView` save sync via `{ forceSettingsHydrate: true }`, global 8-pill `Settings -> Scene styles` save via `PUT /api/settings`, `FocusKeeper` on active style textarea).
- `tests/builder-ui.test.mjs`: test collapsible `Prose dials (optional)` card, starter presets, `validateFullDraft` auto-expanding `Prose dials` via `BuilderView` on invalid dial before focusing, and `from-wizard` payload forwarding.
- Sibling UI regression suites: `tests/beat-regenerate-ui.test.mjs`, `tests/flashback-ui.test.mjs`, `tests/library-ui.test.mjs` (null-safe minimal shells).
- **Isolated scratch-DB browser verification:** start `WorldsServer` against a fresh temp SQLite DB (cleaned up in teardown), verify Desktop (`1280x800`) and Phone (`390x844`) across `Campaign Editor -> Prose`, `Campaign Editor -> Rules & Styles`, `Inspector -> Settings` (live dials + global 8-pill scene styles), `Inspector -> Scene` (`Pin style -> Normal`), and `Builder -> Scenario` (collapsible prose dials) in both Warm Ink and Warm Paper themes with `0` console/page errors and `0` horizontal overflow.

---

## 4. Adversarial Plan Review Resolutions (Draft 1 -> Draft 2)

Reviewed by a fresh read-only adversarial reviewer (`Gemini Carbon (High)`) against HEAD `86306a8` (2026-12-31); all 4 Blockers, 3 Mediums, and 3 Lows folded in:
- **Blocker 1 (Task 1 green-commit invariant):** Added exact Task 1 pin updates for `tests/engine.test.mjs:14857-14898, 36928-36941`, `tests/solo-engine.test.mjs:3680-3693, 8857, 8928-8934`, `tests/beat-regenerate.test.mjs:2036-2180`, `tests/http.test.mjs:2846, 9337-9440`, `tests/rule-defaults.test.mjs:464, 479, 671-674`, and `tests/store.test.mjs:179-200, 1718, 1733-1734, 2059, 2423, 2506, 3001-3099` (`TieRuleIds` `'A1'` -> `'A0'`), and added `http` to Task 1's verification suites.
- **Blocker 2 (`app.mjs:3837` & Inspector dirty-draft isolation):** Expanded `#applyUpdatedCampaign` to accept and forward `skipEncounterLoad`, `forceSettingsHydrate`, and `forceProseDialsHydrate` so saving live Prose Dials never wipes dirty Campaign Models (or reloads `/encounters`) and saving Campaign Editor syncs both.
- **Blocker 3 (`tests/ui.test.mjs` 9 existing scene-style test blocks):** Explicitly listed all 9 DOM-query and payload-key blocks (`:6233-6311`, `:20023-20066`, `:20363-20502`, `:25079-25081`) for Task 3 updates.
- **Blocker 4 (`BuilderDraft` vs `ProseDials.validateCampaignDials`):** Restricted `validateCampaignDials` to dial-only plain objects; `SqliteStore` and `BuilderDraft` pick only present own dial keys, and `BuilderDraft` writes back only present dial keys (preserving `olderDraft.scenario === {}` at `tests/builder-drafts-store.test.mjs:418`).
- **Mediums 1–3:** Added `defaultText` on `SceneStyleOptions` entries (with `SceneStyle.Defaults` parity test) so `.style-pill-dot` works synchronously without breaking lazy `loadDefaultProtocol`; listed all Task 2 `Director.Settings.StyleDescriptions`, `NarratorCalibrationUserLine`, and `CharacterBrain` `proseSample` test pins; added `BuilderView.mjs` + `expandProseDials()` + `expandProseDialsSection: true` on launch validation failure.
- **Lows 1–3:** Preserved profile objects on Schema Step 17 replay; added `SceneStyleProfile.fromText` validation, symbol-key rejection, and `local_change_seq` no-op stability on legacy `sceneStyles` patches; fixed `relativePaths` entries to `'components/ProseDialOptions.mjs'` and `'components/SceneStyleProfileEditor.mjs'`.
