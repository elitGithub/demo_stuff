# Prose & Style Control Layer (`RP #43`)

Status: Draft 2 (2026-12-31), after fresh adversarial builder-check review (`Gemini Carbon (High)` — all 6 Blockers, all 8 Mediums, and all 4 Lows folded in; see Section 6). **Approved by operator 2026-12-31** with UI/UX layout amendment (compact pill-switcher scene editor, color-differentiated cards/pills using Warm Ink & Warm Paper semantic tokens, no long vertical scrolls or monochrome walls). Plan: `docs/superpowers/plans/2026-12-31-prose-and-style-control-layer.md`.

Addresses `RP #43` in [RP-TUNING-LEDGER.md](file:///var/www/demo_stuff/universe/worlds/docs/RP-TUNING-LEDGER.md) (building on `RP #25` lorebook extractions, `RP #42` / `GF-66` / `GF-69`, the Reddit *8 prose dials* mixing-board framework, and Yumina's short-prompt / recency-anchoring guidance).

Line numbers verified against HEAD `86306a8`.

---

## 1. Evidence and Problem Statement

Worlds already controls turn length (`TurnSize` scaled by `ReplyLength` and `speakerCount` in `ProseGuidance.mjs`), basic perspective (`prosePov`, `proseTense`), world-building direction (`worldDirection`), and explicit ceilings (`ContentGuidance.mjs`). Four concrete gaps keep prose and style control unfinished across normal scenes (`none`/plain, `combat`, `banter`, `tension`, `emotional`, `travel`, `investigation`) and `explicit` scenes:

1. **No structured prose mixing-board dials (Reddit 8 prose dials):**
   - Style anchoring (author/voice/vibe), prose density (sparse vs. dense), vocabulary register (plain/hardboiled/literary/ornate), show-vs-tell ratio, POV tightness (psychic distance), genre flavor, personal avoid-words, and live session focus all collapse into one unstructured `styleNotes` textarea.
   - Changing density or session focus mid-campaign requires editing `styleNotes` manually in `Edit Campaign` instead of flipping a live knob in `Inspector -> Settings`.
2. **Incomplete and asymmetric per-scene style profiles (`SceneStyle.mjs`, `Director.mjs`, `roleplay-rules.json`):**
   - `SceneStyle.EditableValues` ([SceneStyle.mjs](file:///var/www/demo_stuff/universe/worlds/src/store/enums/SceneStyle.mjs#L10-L18)) excludes `'none'` (Normal / plain scenes), leaving normal everyday prose hardcoded as `SceneStyle.PlainText` and unpinnable from `SceneStyleOptions` in [InspectorDrawer.mjs](file:///var/www/demo_stuff/universe/worlds/public/components/InspectorDrawer.mjs#L4112-L4155).
   - Each style stores only a single 2-sentence `text` string with no per-scene `proseDensity` or `showTell` override (so switching from `combat` to `emotional` or `explicit` cannot automatically shift density or show/tell).
   - [Director.mjs](file:///var/www/demo_stuff/universe/worlds/src/engine/Director.mjs#L373-L382) only sees a 1-line `StyleDescriptions` picker list and has no concise staging cue for how to direct `combat`, `banter`, `explicit`, or `none` turns.
   - [roleplay-rules.json](file:///var/www/demo_stuff/universe/worlds/src/store/roleplay-rules.json) is heavily unbalanced across scene styles (`emotional` has 6 rules, `banter` 4, `explicit` 3, `combat` 2, `investigation` 2, `travel` 1, `none` 0) and lacks dedicated positive anti-slop guardrails extracted under `RP #25`.
3. **Single campaign `proseSample` buried at the start of history and invisible to `CharacterBrain`:**
   - [Narrator.mjs](file:///var/www/demo_stuff/universe/worlds/src/engine/Narrator.mjs#L513-L528) injects one campaign-wide `proseSample` before `mergedHistory`. One sample cannot model both normal/combat/banter prose and `explicit` prose; placing it at history-start buries it behind 15–20 turns of drift (and varying a prefix sample per scene would bust KV prefix caching on `mergedHistory`).
   - [CharacterBrain.mjs](file:///var/www/demo_stuff/universe/worlds/src/engine/CharacterBrain.mjs) never sees `proseSample` (only per-card `speechExamples`), so Ensemble cast beats cannot match the active scene's prose texture.
4. **No built-in anti-slop craft rules or history-drift precedence anchor:**
   - Playtest logs (`RP #25`, `RP #42`) repeatedly show narrator hedging, tell-after-show, recycled physical ticks, `"not X, but Y"` parallelisms, synthetic transitions (`"Suddenly"`, `"At that moment"`), passive `"What should we do?"` endings, and cadence drift when models mirror their own recent history turns.

**Goals.**
1. Add optional per-campaign **Prose Dials** (`styleAnchor`, `proseDensity`, `vocabularyRegister`, `showTell`, `povTightness`, `genreFlavor`, `avoidWords`, `sessionFocus`), all `unset`/blank by default (zero prompt bloat when unused), compiled compactly into `[Stage note]` (`ToneBlock`) for Narrator and `CharacterBrain` (with `sessionFocus` also sent to `Director`), editable in `Campaign Editor -> Prose` (with 1-click starter presets), `Builder -> Scenario` (collapsible group), and a live quick-switch card in `Inspector -> Settings`.
2. Upgrade all **8 `SceneStyle` profiles** (adding `none` / Normal to `SceneStyle.EditableValues` alongside the 7 existing styles) with upgraded prose & pacing defaults, optional per-scene `proseDensity` & `showTell` overrides (`'inherit'` by default), optional per-scene `proseSample` override, and concise per-style `Director` staging cues.
3. Move the active `proseSample` (per-scene override falling back to campaign `proseSample`) out of history-start into `[Stage note]` (`ToneBlock`) for both `Narrator` and `CharacterBrain` (cadence/texture only for cast; omitted on `nonExplicitRetry: true` for refusal safety), preserving 100% KV prefix caching on `system` + `mergedHistory`.
4. Add 3 toggleable positive anti-slop rules + balanced positive scene craft rules for `none`, `combat`, `travel`, and `investigation` in `roleplay-rules.json` (raising `WorldTemplate.Settings.MaxRuleToggles` to `120`), plus an automatic single style-anchor precedence sentence in `[Stage note]` whenever any dial, `avoidWords`, or active `proseSample` is set.
5. Upgrade **all running campaigns immediately** via idempotent Schema Step 35 (`SchemaUpgrades.Latest = 35`) — seeding new columns, upgrading uncustomized/stock scene style rows (and inserting `none`), and seeding new rules without touching customized user text or breaking pre-v3 / bare 0-rule test DB upgrades.

**Non-goals.**
- No tabletop dice, HP, gold, or mechanical combat resolution (excluded in Fork 1 Option A).
- No changes to `TurnSize` (`answer` / `beat` / `scene`) scaling, `ReplyLength` targets, `TurnSizeRuleEnsembleSharing`, or `ContentGuidance` / `refusalPolicy` retry state machines.
- No extra composer toggle for manual drift-reset (excluded in Fork 5 Option A).
- No changes to `Scribe`, `Pedant`, `BookPass`, `BrainRound`, `WorldStateExtractor`, `MuseService` (which intentionally skips `SceneStyle.None` at `MuseService.mjs:829`), `CampaignGeneratorService`, or `SceneImageService`.

**Failure conditions.**
- A campaign with all new prose dials `unset`/blank emits extra prose-dial lines or a history-drift precedence line in `[Stage note]`.
- `ToneBlock.lines` drops `dialLines` or `proseSample` when `styleText` and `styleRuleLines` are empty.
- Switching `<style>` between turns mutates the prefix before `mergedHistory` (active `proseSample` MUST live in `[Stage note]`, never as a prepended `user`/`assistant` history pair).
- `nonExplicitRetry: true` under any explicit ceiling leaks `explicit` scene style text, `explicit` dial overrides, `X1`–`X3` rules, `Content guidance:`, OR ANY `proseSample` (per-scene or campaign-level) into the retry prompt.
- A per-scene `proseDensity` or `showTell` override set to `'inherit'` fails to inherit the campaign dial, OR a non-`'inherit'` per-scene override fails to override the campaign dial.
- `PATCH /api/campaigns/:id` or `PUT /api/settings` accepts both `sceneStyles` and `sceneStyleProfiles` simultaneously (must throw `RangeError` / HTTP `400`).
- Legacy `PUT /api/settings` `{ sceneStyles }` wipes saved `proseDensity` / `showTell` / `proseSample` overrides in `settings`, OR `getSettings().sceneStyles` drops custom `.text` stored as profile objects.
- Any option-bag helper (`ToneBlock.lines`, `ProseGuidance.*`, `ProseDials.*`, `SceneStyleProfile.*`, `SqliteStore.*`, `BuilderDraft.*`, `Router.*`) silently ignores unknown string/symbol keys instead of throwing `TypeError` / `RangeError` (or HTTP `400`).
- Upgrading a pre-v3 / v0 DB through Schema Step 3 -> Step 17 -> Step 33 -> Step 35 crashes on missing `prose_density` column or mismatched `insertStyles` shape; OR Schema Step 35 fails to immediately upgrade uncustomized/stock `campaign_scene_styles` rows (or insert missing `'none'`), overwrites user-customized scene styles or rules, collides on `campaign_rules.position`, seeds bare 0-rule test DBs, or fails idempotency on re-run.
- `WorldTemplate.validateRuleToggles` rejects a 69-rule toggle set (`MaxRuleToggles` must be `>= 120`).
- `CampaignEditorView` or `InspectorDrawer` throws when a test stub returns `{ groups, sceneStyles }` without `sceneStyleProfiles`.
- Any new `SceneStyle.Defaults` entry or `roleplay-rules.json` entry triggers Wave 3 `ForbiddenStylePatterns` (`tests/rule-defaults.test.mjs`).

---

## 2. Settled Operator Rulings (2026-12-30 / 2026-12-31)

### Inherited from prior specs (not reopened)
- `2026-12-29-explicit-flow-turn-size-and-craft-design.md`: `TurnSize` scaled by `ReplyLength` + `speakerCount` owns turn size; `X2`/`X3` positive explicit rules, de-deadpanned `ToneBlock.FixedLine`, positive stock `ContentGuidance`, and `style === explicit` `[Stage note]` mirroring stay intact.
- `2026-12-29-explicit-guidance-world-direction-and-save-sync-design.md`: `worldDirection` and per-campaign editable `proseContentGuidance` / `directorContentGuidance` with safe `nonExplicitRetry` fallback stay intact.
- `RP #42`: Positive framing over long negative lists; recency placement in `[Stage note]`.

### Newly ruled (`RP #43`, 2026-12-30 – 2026-12-31)
- **Fork 1 (Option A):** Full Prose & Style Control Layer (global mixing-board dials + per-scene style profiles across all 8 scene types including Normal/`none` and `explicit` + positive anti-slop guardrails; no dice/stat mechanics).
- **Fork 2 (Option A):** All 6 optional dials (`styleAnchor`, `proseDensity`, `vocabularyRegister`, `showTell`, `povTightness`, `genreFlavor`) + capped `avoidWords` + `sessionFocus`, all `unset`/blank by default, compiled compactly into `ToneBlock` (`[Stage note]`) for Narrator + `CharacterBrain` (`sessionFocus` also to `Director`), full editor + 1-click starter presets in `Campaign Editor -> Prose`, and live quick-switch strip (`Density`, `Show/Tell`, `POV Tightness`, `Session focus`) in `Inspector -> Settings`.
- **Fork 3 (Option A):** Uniform per-scene profiles for all 8 scene types (including editable `none` / Normal), upgraded prose & pacing text, optional per-scene `proseDensity` & `showTell` overrides (`'inherit'` default), concise `Director` staging cue per style, and balanced positive craft rules for thin styles (`none`, `combat`, `travel`, `investigation`).
- **Fork 4 (Option A):** Optional per-scene `proseSample` overriding campaign `proseSample`, moved from history-start into `[Stage note]` (recency + KV prefix-cache safe), sent to both `Narrator` and `CharacterBrain` (prose cadence/texture only for cast), omitted on `nonExplicitRetry: true`.
- **Fork 5 (Option A):** 3 toggleable positive-replacement anti-slop craft rules in `roleplay-rules.json` (enabled by default, synced via migration) + automatic single style-anchor precedence sentence in `[Stage note]` whenever any dial, `avoidWords`, or active `proseSample` is set (no extra composer toggle).
- **Fork 6 (Option A — "All running campaigns get it immediately"):** Full-seam parity in one multi-task wave across `campaigns`, `campaign_scene_styles`, global `settings.sceneStyleProfiles` / `settings.sceneStyles`, `BuilderDraft` / `BuilderScenarioSection`, `CampaignEditorView`, `InspectorDrawer`, and Schema Step 35 immediately upgrading all running campaigns.

---

## 3. Shared-Contract Seam Matrix

| Seam | Producer | Consumer | Persistence / Migration | Templates / Importers / UI | Verification |
|---|---|---|---|---|---|
| Prose dial enums & compilation (`ProseDensity`, `VocabularyRegister`, `ShowTell`, `PovTightness`, `ProseDials`) | `src/store/enums/{ProseDensity,VocabularyRegister,ShowTell,PovTightness}.mjs`, `src/engine/ProseDials.mjs`, `public/components/ProseDialOptions.mjs` (UI options + 5 starter presets) | `ToneBlock.mjs`, `Narrator.mjs` (`buildMessages` + `narrate`), `CharacterBrain.mjs` (`buildMessages` + `reply`), `Director.mjs` (`sessionFocus`), `SqliteStore.mjs`, `BuilderDraft.mjs`, `Router.mjs` | `campaigns` columns (`style_anchor`, `prose_density`, `vocabulary_register`, `show_tell`, `pov_tightness`, `genre_flavor`, `avoid_words`, `session_focus`) in `schema.sql` & Schema Step 35 (`Latest = 35`) | `CampaignEditorView -> Prose` (full mixing board + 1-click presets + Reset dials), `InspectorDrawer -> Settings` (live **Campaign prose dials** card with Cancel left / Save right, guarded on callback & `externalBusy`), `BuilderScenarioSection` (collapsible **Prose dials** group), `BuilderDraftState` (including `validateFullDraft`) | `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, `tests/store.test.mjs`, `tests/builder-drafts-store.test.mjs`, `tests/http.test.mjs`, `tests/builder-drafts-http.test.mjs`, `tests/ui.test.mjs`, `tests/builder-ui.test.mjs` |
| Upgraded 8-style `SceneStyle` profiles (including `none` / Normal) & `Director` staging cues | `src/store/enums/SceneStyle.mjs` (`EditableValues` with `'none'` first; `AllValues` keeping `'none'` last for Director; `Defaults` all 8; `PlainText` alias to `Defaults.none`; `LegacyDefaults` updated; `label('none') === 'Normal'`), `src/store/SceneStyleProfile.mjs` (`defaultProfile`, `fromText`, `isStockDefault`, `validatePatch`), `src/engine/Director.mjs` (`StyleDescriptions` + explicit variants) | `Director.mjs`, `TurnEngine.mjs` (`#buildSceneContextBundle`, `#resolveAttemptStyle`, all 6 Narrator/CharacterBrain call sites), `Narrator.mjs`, `CharacterBrain.mjs`, `CampaignProtocolCopy.mjs`, `SqliteStore.mjs`, `CampaignRule.mjs`, `RuleGroups.mjs` | `campaign_scene_styles` (`prose_density`, `show_tell`, `prose_sample` columns; legacy 6-col `insertStyles` preserved for Step 3; new 9-col `insertStyleProfiles` for `createCampaign`; Step 35 inserts `'none'` & upgrades stock text); `settings` `key = 'sceneStyles'` unified object/string reader & lossless writer | `SceneStyleOptions.mjs` (adds `{ value: 'none', label: 'Normal' }`), `CampaignEditorView -> Rules & Styles -> Scene styles` (with fallback to `sceneStyles` on minimal test stubs), `InspectorDrawer -> Scene` (`Pin style` gains `Normal`, `#StyleNoneLabel = 'Normal'`) & `InspectorDrawer -> Settings -> Scene styles` (with fallback to `sceneStyles`) | `tests/rule-defaults.test.mjs`, `tests/store.test.mjs`, `tests/zeta-plot-import.test.mjs`, `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, `tests/beat-regenerate.test.mjs`, `tests/refusal-routing.test.mjs`, `tests/http.test.mjs`, `tests/ui.test.mjs`, `tests/beat-regenerate-ui.test.mjs`, plus all 11 Schema-v35 pinned suites |
| Per-scene `proseSample`, `[Stage note]` recency/KV-cache placement & style-anchor precedence | `ProseDials.resolveEffective(...)`, `ToneBlock.lines(...)` (updated empty check), `Narrator.mjs` (removes prefix `proseCalibrationMessages`), `CharacterBrain.mjs` (adds cadence-only `proseSample` in `ToneBlock`) | Narrator & `CharacterBrain` LLMs (Solo + Ensemble, play / continue / regenerate / beat-regenerate / flashback), `TurnEngine.#resolveAttemptStyle` (`nonExplicitRetry` omits `proseSample` and flips `explicit` profile to `emotional`) | `campaign_scene_styles.prose_sample`, `campaigns.prose_sample`, `settings` global profile overrides | Per-style `Prose sample (optional)` textarea in `CampaignEditorView -> Rules & Styles` and `InspectorDrawer -> Settings -> Scene styles` | `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, `tests/beat-regenerate.test.mjs`, `tests/refusal-routing.test.mjs` |
| Balanced positive scene craft rules (`none`, `combat`, `travel`, `investigation`) + 3 positive anti-slop rules | `src/store/roleplay-rules.json` (10 new enabled rules: `A1`–`A3`, `P1`–`P2`, `K3`–`K4`, `V2`, `I3`–`I4`), `src/store/RuleDefaults.mjs`, `src/store/RuleGroups.mjs` (core stage groups sorted before style groups), `src/store/WorldTemplate.mjs` (`MaxRuleToggles: 120`) | `SqliteStore`, `LibraryStore`, `RuleLines.core` & `RuleLines.style`, `Narrator`, `CharacterBrain`, `RuleGroups.group` | Schema Step 35 idempotently inserts missing new rules into `campaign_rules` for every existing campaign with rules (`MAX(position) + 1`, skipping 0-rule bare test DBs) | `CampaignEditorView -> Rules & Styles` renders `A1`–`A3` under `Narrator, Character` (with core rules above style groups) and `P1`–`P2`/`K3`–`K4`/`V2`/`I3`–`I4` under their style groups (including `Normal`) | `tests/rule-defaults.test.mjs`, `tests/store.test.mjs`, `tests/library-store.test.mjs`, `tests/engine.test.mjs` |
| HTTP API & `WorldsApi` wire contracts | `src/http/Router.mjs` (`GET/PUT /api/settings`, `GET /api/protocol/defaults`, `GET /api/campaigns/:id/protocol`, `POST /api/campaigns`, `PATCH /api/campaigns/:id`, `POST /api/campaigns/from-wizard`, `POST/PATCH /api/builder/drafts`) | `public/api.mjs`, `public/app.mjs` (`#applyUpdatedCampaign(updated, { forceSettingsHydrate: true })` from `CampaignEditorView` `onSave` and `onSaveCampaignProseDials`), `CampaignEditorView.mjs`, `InspectorDrawer.mjs`, `BuilderView.mjs` | SQLite via `SqliteStore` / `BuilderDraftStore` | Live `Inspector -> Settings` campaign prose dials save via `PATCH /api/campaigns/:id` with immediate loading state and cross-surface hydration sync | `tests/http.test.mjs`, `tests/builder-drafts-http.test.mjs`, `tests/ui.test.mjs`, `tests/builder-ui.test.mjs` |

---

## 4. Detailed Design

### 4.1 New Prose Dial Enums (`src/store/enums/`)

Create 4 frozen enum files following Worlds' one-declaration-per-file + `label()` convention (`AllValues`, `Default`, `isValid(value)`, `label(value)` throwing `RangeError` on invalid values):

1. **`src/store/enums/ProseDensity.mjs`:**
   - Values: `Unset: 'unset'`, `Sparse: 'sparse'`, `Balanced: 'balanced'`, `Dense: 'dense'`; `Default: 'unset'`.
   - Labels: `'Default (unset)'`, `'Sparse (lean)'`, `'Balanced'`, `'Dense (atmospheric)'`.
   - Per-scene override support: `Inherit: 'inherit'`, `OverrideValues: Object.freeze(['inherit', 'sparse', 'balanced', 'dense'])`, `isValidOverride(value)`, `overrideLabel(value)` (returns `'Inherit campaign'` for `'inherit'`, delegates to `label(value)` otherwise, throws `RangeError` on invalid values).
2. **`src/store/enums/VocabularyRegister.mjs`:**
   - Values: `Unset: 'unset'`, `Plain: 'plain'`, `Conversational: 'conversational'`, `Hardboiled: 'hardboiled'`, `Literary: 'literary'`, `Ornate: 'ornate'`; `Default: 'unset'`.
   - Labels: `'Default (unset)'`, `'Plain (modern everyday)'`, `'Conversational'`, `'Hardboiled (punchy)'`, `'Literary'`, `'Ornate (high fantasy)'`.
3. **`src/store/enums/ShowTell.mjs`:**
   - Values: `Unset: 'unset'`, `StrictShow: 'strict_show'`, `Balanced: 'balanced'`, `DirectTell: 'direct_tell'`; `Default: 'unset'`.
   - Labels: `'Default (unset)'`, `'Strict show (action & dialogue)'`, `'Balanced'`, `'Direct tell (brisk summary ok)'`.
   - Per-scene override support: `Inherit: 'inherit'`, `OverrideValues: Object.freeze(['inherit', 'strict_show', 'balanced', 'direct_tell'])`, `isValidOverride(value)`, `overrideLabel(value)`.
4. **`src/store/enums/PovTightness.mjs`:**
   - Values: `Unset: 'unset'`, `Tight: 'tight'`, `Balanced: 'balanced'`, `Loose: 'loose'`; `Default: 'unset'`.
   - Labels: `'Default (unset)'`, `'Tight limited (observable only)'`, `'Balanced'`, `'Loose omniscient (brief glances)'`.

### 4.2 Prose Dial Validation & Prompt Compilation (`src/engine/ProseDials.mjs`)

New frozen helper class `ProseDials`:
- **Limits & character validation:**
  - Single-line dials (`styleAnchor` max `200` code points, `genreFlavor` max `300`, `sessionFocus` max `300`): require `typeof value === 'string'`, `value.isWellFormed()`, and `!WorldTemplate.Settings.GlossaryForbiddenPattern.test(value)` (`/[\p{Cc}\u2028\u2029<>]/u` — catches ASCII & C1 controls, line/paragraph separators, `<`, `>`).
  - `avoidWords`: require `typeof value === 'string'`, `value.isWellFormed()`, `Array.from(value).length <= 400`, and `!AvoidWordsForbiddenPattern.test(value)` where `AvoidWordsForbiddenPattern = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u2028\u2029<>]/u` (allows `\t`, `\r`, `\n` as separators before splitting while rejecting NUL, other ASCII/C1 controls, `<`, `>`).
  - `ProseDials.normalizeAvoidWords(raw)`: validates raw string with the rules above, splits on `/[,;\r\n\t]+/`, trims each term, drops empties, deduplicates case-insensitively preserving first spelling, enforces `<= 20` terms and `<= 40` code points per term, and returns canonical `', '`-joined string (empty string when none). `SqliteStore` persists the normalized string returned by `normalizeAvoidWords(raw)`.
- **Compact positive prompt descriptors (emitted ONLY for active / non-`unset` dials — exact deterministic labeled-line format with no wrapper header):**
  - `ProseDensity`:
    - `sparse`: `'Prose density: Sparse—lean sentences, one concrete sensory detail per beat, zero padding.'`
    - `balanced`: `'Prose density: Balanced—grounded sensory detail proportional to the beat without clutter.'`
    - `dense`: `'Prose density: Dense—rich, layered sensory atmosphere that lingers on physical texture, light, and environment.'`
  - `VocabularyRegister`:
    - `plain`: `'Vocabulary register: Plain modern everyday vocabulary at a crisp, natural reading level.'`
    - `conversational`: `'Vocabulary register: Conversational, natural spoken cadence with lived-in contractions and phrasing.'`
    - `hardboiled`: `'Vocabulary register: Hardboiled—short concrete words, punchy verbs, direct unsentimental phrasing.'`
    - `literary`: `'Vocabulary register: Literary—precise imagery, deliberate sentence rhythm, and restrained eloquence.'`
    - `ornate`: `'Vocabulary register: Ornate—elevated, period-flavored diction and classical cadence suited to high fantasy.'`
  - `ShowTell`:
    - `strict_show`: `'Show / tell: Strict show—convey emotion and state purely through physical behavior, action, timing, and dialogue; trust the reader to infer feelings without naming them.'`
    - `balanced`: `'Show / tell: Balanced—show key emotional beats through behavior while stating minor transitions plainly.'`
    - `direct_tell`: `'Show / tell: Direct tell allowed—state minor moods, intent, and transitions briskly in plain narration to keep momentum moving.'`
  - `PovTightness`:
    - **Narrator descriptors:**
      - `tight`: `'POV tightness: Tight limited—render other characters purely through observable behavior, speech, and posture; never peek into unspoken heads or reveal facts unavailable in the scene.'`
      - `balanced`: `'POV tightness: Grounded third-person POV anchored in the immediate room and observable cues.'`
      - `loose`: `'POV tightness: Loose omniscient—brief, selective glimpses of an NPC\'s immediate unspoken thought or reaction are welcome when they sharpen irony or tension.'`
    - **`CharacterBrain` descriptors:**
      - `tight`: `'POV tightness: Tight personal POV—perceive others strictly through what you can see and hear; never narrate another character\'s unspoken thoughts.'`
      - `balanced`: `'POV tightness: Personal POV grounded in what you observe and feel in the moment.'`
      - `loose`: `'POV tightness: Expressive POV—freely read the room and color your narration with sharp, subjective impressions of the others without deciding their actions.'`
  - `styleAnchor` (when non-empty): `'Style anchor: Match the cadence, sentence rhythm, and aesthetic voice of ${trimmedStyleAnchor}.'`
  - `genreFlavor` (when non-empty): `'Genre flavor: ${trimmedGenreFlavor}'`
  - `sessionFocus` (when non-empty): `'Session focus: ${trimmedSessionFocus}'`
  - `avoidWords` (when non-empty): `'Avoid stale words: ${normalizedAvoidWords} (choose fresher, concrete alternatives).'`
- **`ProseDials.resolveEffective(options)`** (strict `ArgumentCheck.requirePlainOptions` with `Reflect.ownKeys` rejecting unknown string/symbol keys with `TypeError`):
  - Allowed keys: `['campaign', 'sceneProfile', 'stage', 'nonExplicitRetry']` (`stage` in `'narrator' | 'character'`, `nonExplicitRetry` boolean).
  - Validates all campaign dial fields (treating `undefined` as `Unset` / `''` so legacy test fixtures without new keys remain valid, while throwing `TypeError`/`RangeError` on bad types or unknown enum values).
  - Computes effective density: `sceneProfile.proseDensity !== ProseDensity.Inherit ? sceneProfile.proseDensity : campaignDensity`.
  - Computes effective show/tell: `sceneProfile.showTell !== ShowTell.Inherit ? sceneProfile.showTell : campaignShowTell`.
  - Computes effective `proseSample`:
    - If `nonExplicitRetry === true`: `''` (never send ANY prose sample during refusal retry).
    - Else if `sceneProfile.proseSample.trim().length > 0`: `sceneProfile.proseSample.trim()`.
    - Else: `(campaign.proseSample ?? '').trim()`.
  - Builds `dialLines` in fixed deterministic order (`styleAnchor`, `proseDensity`, `vocabularyRegister`, `showTell`, `povTightness`, `genreFlavor`, `sessionFocus`, `avoidWords` — zero lines when every dial is `unset`/blank).
  - Returns frozen `{ dialLines, proseSample: effectiveProseSample }`.

### 4.3 Upgraded 8-Style `SceneStyle` Profiles & `Director` Staging Cues

1. **`src/store/enums/SceneStyle.mjs`:**
   - Expand `EditableValues` to all 8 styles with `'none'` first (matching UI order in `SceneStyleOptions.mjs`):
     `Object.freeze(['none', 'explicit', 'combat', 'tension', 'emotional', 'banter', 'travel', 'investigation'])`.
   - Keep `AllValues` with `'none'` **last** (`['explicit', 'combat', 'tension', 'emotional', 'banter', 'travel', 'investigation', 'none']`) so `Director.mjs:1147` (`SceneStyle.AllValues.map(...)`) keeps `none` (`"plain conversation or everyday business; none of the others fits"`) at the bottom of the Director's `<style>` picker list.
   - Update `label('none')` to `'Normal'` (keeping `'Explicit'`, `'Combat'`, `'Tension'`, `'Emotional'`, `'Banter'`, `'Travel'`, `'Investigation'`).
   - Archive ALL 7 previous `SceneStyle.Defaults` strings plus the previous `SceneStyle.PlainText` (`'Plain, natural prose grounded in what was just said...'`) into `SceneStyle.LegacyDefaults` (adding `none: Object.freeze([...])`).
   - Define upgraded pacing-aware `SceneStyle.Defaults` for all 8 styles (each 2 crisp sentences, verified free of `ForbiddenStylePatterns`):
     - `none`: `'Plain, grounded everyday prose that matches the scale of what was just said—ordinary remarks get direct, natural answers without artificial drama. Keep sentence rhythm relaxed and conversational, anchored in what each person is actually doing right now.'`
     - `explicit`: `'Write physical intimacy plainly and directly—naming bodies, arousal, fluids, touch, and acts in concrete sensory detail without euphemism. Let rhythm follow the moment with lingering physical responsiveness and distinct, vocal character voices that match the world\'s mood.'`
     - `combat`: `'Crisp, kinetic blow-by-blow prose in short, punchy sentences grounded in distance, footing, weight, pain, and shifting openings. Keep introspection minimal during exchanges and let every heavy clash visibly cost stamina, balance, or position.'`
     - `tension`: `'Taut, economical prose with sharp timing and concrete physical pressure—glances, shifting weight, interruptions, and what hangs unsaid. Carry the stakes through specific changes in the room and pointed dialogue rather than melodrama.'`
     - `emotional`: `'Unhurried, plain-spoken prose that gives weight and breathing room to what passes between people. Convey feeling through posture, hesitation, silences, and what goes unsaid rather than naming or lecturing the emotion.'`
     - `banter`: `'Quick, light-footed back-and-forth built directly off the last line spoken, with lean staging and snappy conversational timing. Let each character\'s own cadence, wit, and small physical gestures carry the rhythm.'`
     - `travel`: `'Steady, forward-moving rhythm anchored in distance, terrain, weather, light, and physical fatigue. Surface concrete roadside details and passing people with business of their own, keeping routine transitions brisk unless something earns a closer look.'`
     - `investigation`: `'Patient, exact observation in clear, uncluttered sentences. Present what can be seen, read, overheard, or found one concrete detail at a time, letting characters speak only from what they actually know while leaving conclusions to the player.'`
   - Keep `PlainText` as an alias equal to `SceneStyle.Defaults.none`.

2. **`src/store/SceneStyleProfile.mjs` (new frozen value/validator helper):**
   - Shape per style: `Readonly<{ text: string, proseDensity: string, showTell: string, proseSample: string }>`.
   - Limits & patterns:
     - `MaxTextLength: 2000`, `MaxProseSampleLength: 2000`, multiline forbidden control-char pattern `/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/` (matching campaign `proseSample` and `worldDirection`, allowing newlines/tabs/`<`/`>`), plus `isWellFormed()`.
   - Public static methods:
     - `defaultProfile(style)`: validates `SceneStyle.label(style)`; returns frozen `{ text: SceneStyle.Defaults[style], proseDensity: ProseDensity.Inherit, showTell: ShowTell.Inherit, proseSample: '' }`.
     - `fromText(style, text)`: validates `style` and `text` (`string`, `isWellFormed()`, `<= 2000`, no forbidden control chars); returns frozen `{ text, proseDensity: ProseDensity.Inherit, showTell: ShowTell.Inherit, proseSample: '' }`.
     - `isDefaultProfile(style, profile)`: checks `profile.text === SceneStyle.Defaults[style] && profile.proseDensity === ProseDensity.Inherit && profile.showTell === ShowTell.Inherit && profile.proseSample.trim().length === 0`.
     - `isCustomized(style, profile)`: `!SceneStyleProfile.isDefaultProfile(style, profile)` (or `textCustomized || non-default override/sample`).
     - `validate(style, raw, fallback = SceneStyleProfile.defaultProfile(style))`: accepts a plain object with allowed keys `['text', 'proseDensity', 'showTell', 'proseSample']` (validated via `Reflect.ownKeys` throwing `TypeError` on unknown string/symbol keys), validates `text`, `ProseDensity.overrideLabel(proseDensity)`, `ShowTell.overrideLabel(showTell)`, and `proseSample`, returning a frozen normalized profile.

3. **`src/engine/Director.mjs`:**
   - Upgrade `StyleDescriptions` (`Director.mjs:373-382`) and explicit variants (`Director.mjs:383-386`) into concise **picker + 1-sentence staging cue** entries:
     - `explicit`: `'sex is happening in the scene now — stage concrete physical acts and playful escalation one notch at a time across turns rather than rushing to finish'`
     - `combat`: `'people are fighting — stage one crisp exchange, positional shift, or tactical opening with real physical cost, pausing before player-contested hits resolve'`
     - `tension`: `'something is at stake and could go wrong: a standoff, argument, sneaking, or threat — stage concrete pressure, leverage, or a move that tightens the room'`
     - `emotional`: `'what matters this turn is how these people feel about each other — stage grounded vulnerability, silence, or a truthful behavioral beat without forcing melodrama'`
     - `banter`: `'people are trading lines for the fun of it — stage a snappy conversational riff, tease, or callback off the last line without inventing plot drama'`
     - `travel`: `'the group is on the move between places — keep routine stretches brisk and stage one concrete roadside detail, weather shift, or traveller with business of their own'`
     - `investigation`: `'someone is looking for answers: searching, questioning, working something out — hand over one concrete clue or honest partial answer at a time and leave conclusions to the player'`
     - `none`: `'plain conversation or everyday business; none of the others fits — stage a grounded, proportional beat matching what the player actually did'`
     - `ExplicitOpenStyleDescription`: `'sex is happening in the scene now, or an active NPC or cast member is initiating or escalating into it — stage concrete physical acts and playful escalation one notch at a time across turns rather than rushing to finish'`
     - `ExplicitNsfwStyleDescription`: `'active default when sexual activity is happening, an active NPC or cast member initiates or escalates into it, or explicit consenting-adult background ambience is part of the scene — stage concrete physical acts, positions, and playful escalation one notch at a time across turns rather than rushing to finish'`
   - In `Director.plan` (`Director.mjs:854-857`): validate `campaign.sessionFocus !== undefined` via `ArgumentCheck.requireString(campaign.sessionFocus, settings.Field.CampaignSessionFocus)`.
   - Inject `SESSION FOCUS:\n${trimmedSessionFocus}` when non-empty:
     - **Solo:** right after `WORLD DIRECTION:` (or `STYLE NOTES:` when `worldDirection` is empty).
     - **Ensemble:** right after `WORLD DIRECTION:` (or `SECRET PREMISE` / `CAMPAIGN PREMISE:` when `worldDirection` is empty), before `PLAYER OVERRULES`.
   - Add a 1-line Director system rule: `'Session focus: When SESSION FOCUS is present, steer pacing, beat selection, and openings toward that arc focus while honoring player input and overrules.'`

### 4.4 `[Stage note]` Compilation, Recency `proseSample` & Style-Anchor Precedence (`ToneBlock.mjs`, `Narrator.mjs`, `CharacterBrain.mjs`, `TurnEngine.mjs`)

1. **`ToneBlock.mjs`:**
   - Expand `AllowedKeys` to `['styleNotes', 'worldDirection', 'styleText', 'contentGuidanceLine', 'dialLines', 'proseSample', 'proseSampleStage', 'styleRuleLines']`.
   - Validate via `ArgumentCheck.requirePlainOptions` (rejecting unknown string/symbol keys with `TypeError`):
     - `dialLines` (optional, default `[]`): array of strings.
     - `proseSample` (optional, default `''`): string.
     - `proseSampleStage` (optional, default `'narrator'`): `'narrator'` or `'character'` (`RangeError` otherwise).
   - **Fixed empty-guard (`ToneBlock.mjs:49`):** return `TagBlock.Settings.NoLines` ONLY when `labeled.length === 0 && activeDialLines.length === 0 && trimmedProseSample.length === 0 && styleRuleLines.length === 0`.
   - Deterministic output order inside `[Stage note]`:
     1. `FixedLine`
     2. `LengthHierarchyLine`
     3. Labeled lines (`Campaign tone:`, `World direction:`, `Scene style:`, `Content guidance:`) when non-empty
     4. `...activeDialLines` (zero lines when all dials are unset)
     5. **Style-anchor precedence line** (emitted ONLY when `activeDialLines.length > 0 || trimmedProseSample.length > 0`):
        `'Style anchor precedence: Match the active prose dials, scene style, and sample cadence here over any drifted phrasing or repetitive rhythm in earlier turns.'`
     6. **Active `proseSample`** (emitted ONLY when `trimmedProseSample.length > 0`):
        - When `proseSampleStage === 'character'`:
          `Style reference (target prose texture, rhythm, and diction only—not part of the current scene; preserve this character's own voice from <identity> and voice calibration):\n"""\n${trimmedProseSample}\n"""`
        - Otherwise (`'narrator'`):
          `Style reference (target narrative prose voice, cadence, and diction only—not part of the current scene or canon):\n"""\n${trimmedProseSample}\n"""`
     7. `...styleRuleLines`
2. **`Narrator.mjs`:**
   - Remove the history-start `proseCalibrationMessages` block (`Narrator.mjs:513-528`) and remove unused `NarratorCalibrationUserLine` from `ProseGuidance.mjs`.
   - Accept optional `sceneStyleProfile` in BOTH `Narrator.buildMessages` AND `Narrator.narrate` (explicitly forwarding `sceneStyleProfile` from `narrate` to `buildMessages`!), defaulting to `SceneStyleProfile.fromText(sceneStyle, trimmedStyleText)`.
   - Call `ProseDials.resolveEffective({ campaign, sceneProfile: resolvedProfile, stage: 'narrator', nonExplicitRetry })` and pass `dialLines`, `proseSample`, `proseSampleStage: 'narrator'` into `ToneBlock.lines(...)`.
3. **`CharacterBrain.mjs`:**
   - Accept optional `sceneStyleProfile` in BOTH `CharacterBrain.buildMessages` AND `CharacterBrain.reply` (explicitly forwarding `sceneStyleProfile` from `reply` to `buildMessages`!), defaulting to `SceneStyleProfile.fromText(sceneStyle, trimmedStyleText)`.
   - Call `ProseDials.resolveEffective({ campaign, sceneProfile: resolvedProfile, stage: 'character', nonExplicitRetry })` and pass `dialLines`, `proseSample`, `proseSampleStage: 'character'` into `ToneBlock.lines(...)`.
   - Keep per-card `voiceFewShotMessages` (`speechExamples`) intact for character voice calibration.
4. **`TurnEngine.mjs`:**
   - Load `sceneStyleProfiles: this.#store.getCampaignSceneStyleProfiles(campaignId)` alongside `sceneStyles` on the turn's campaign snapshot (`TurnEngine.mjs:2514`).
   - In `#buildSceneContextBundle` (`TurnEngine.mjs:3725-3727`): resolve `sceneStyleProfile = campaign.sceneStyleProfiles?.[effectiveStyle] ?? SceneStyleProfile.fromText(effectiveStyle, campaign.sceneStyles?.[effectiveStyle] ?? SceneStyle.Defaults[effectiveStyle])` and `styleText = sceneStyleProfile.text` (so customized `'none'` / Normal text is actually used instead of hardcoded `SceneStyle.PlainText`!).
   - In `#resolveAttemptStyle` (`TurnEngine.mjs:4017-4039`): accept and return `sceneStyleProfile` alongside `sceneStyle`, `styleText`, `styleRuleLines`. When `nonExplicitRetry && ContentCeiling.allowsExplicit(contentCeiling) && effectiveStyle === SceneStyle.Explicit`, switch `sceneStyleProfile` to `campaign.sceneStyleProfiles?.[SceneStyle.Emotional] ?? SceneStyleProfile.fromText(SceneStyle.Emotional, campaign.sceneStyles?.[SceneStyle.Emotional] ?? SceneStyle.Defaults[SceneStyle.Emotional])` (and `ProseDials.resolveEffective` omits `proseSample` whenever `nonExplicitRetry === true`).
   - Forward `sceneStyleProfile: attemptStyle.sceneStyleProfile` at all 6 Narrator/CharacterBrain build & run call sites (`TurnEngine.mjs:4207, 4310, 4439, 4493, 4957, 5042`) AND in `#prepareNarratorRunnerContext` / `#runCharacterBrain` / `regenerateBeat` (`1339`, `1492`, `6878`, `6971`, `7184`), automatically covering play, continue, regenerate, beat-regenerate, and flashback.

### 4.5 Balanced Scene Craft Rules, Anti-Slop Rules, `RuleGroups` & `WorldTemplate` Cap

1. **Append 10 enabled positive-replacement rules to `src/store/roleplay-rules.json` (positions 60–69; verified free of `ForbiddenStylePatterns`):**
   - **Anti-Slop Core (`style: null`, `stages: ["narrator", "character"]`, `enabled: true`):**
     - `A1` — *Direct observable prose*: `"State physical actions, expressions, and sensory facts directly—drop hedging fillers ('it seems', 'apparently', 'as if') and let shown behavior stand without explaining the emotion afterward."`
     - `A2` — *Fresh cadence and phrasing*: `"Vary sentence openings, structures, and physical tells across turns—drop recycled ticks, 'not X, but Y' contrast loops, and filler transitions ('suddenly', 'at that moment') in favor of specific in-scene movement."`
     - `A3` — *Live concrete endings*: `"Close each reply on a concrete physical beat, remark, or live shift in the room so the player has something vivid to answer instead of an NPC asking what to do next."`
   - **Normal (`style: "none"`, `stages: ["narrator", "character"]`, `enabled: true`):**
     - `P1` — *Proportional everyday scale*: `"Match everyday moments with natural, proportional replies—ordinary greetings, errands, and routine exchanges stay grounded without manufacturing sudden crises or heavy subtext."`
     - `P2` — *Lived-in business*: `"Show people engaged in their own ordinary tasks, habits, and small reactions so quiet scenes feel naturally inhabited while leaving space for the player."`
   - **Combat (`style: "combat"`, `stages: ["narrator", "character"]`, `enabled: true`):**
     - `K3` — *Clear space and momentum*: `"Track who stands where, what lies between fighters, and how each exchange shifts balance, cover, or weapon reach so every beat reads clearly in space."`
     - `K4` — *Terse fight speech*: `"Keep spoken lines during active clashes short and functional—warnings, orders, curses, or taunts delivered on the move rather than speeches."`
   - **Travel (`style: "travel"`, `stages: ["narrator", "character"]`, `enabled: true`):**
     - `V2` — *Brisk routine stretches*: `"Move smoothly through uneventful stretches of road or corridor, slowing down only when terrain, weather, a landmark, or a person met on the way gives the scene something concrete to play off."`
   - **Investigation (`style: "investigation"`, `stages: ["narrator", "character"]`, `enabled: true`):**
     - `I3` — *One piece at a time*: `"Surface clues, records, and answers one concrete piece at a time from what the character actually examined or asked, letting the player connect the dots."`
     - `I4` — *Partial and fallible witnesses*: `"Let witnesses answer from their own limited vantage, biases, or hesitation—people may be vague, mistaken, or guarded in ways that fit who they are."`
2. **`src/store/RuleGroups.mjs`:**
   - Partition grouped buckets so all style-less stage groups (`director`, `narrator`, `character`, `director+narrator+character`, `narrator+character`) appear ahead of scene-style groups (`none`, `tension`, `emotional`, `banter`, `combat`, `travel`, `investigation`, `explicit`) in deterministic order, keeping `A1`–`A3` (`Narrator, Character`) with core rules rather than buried below `Explicit`.
3. **`src/store/WorldTemplate.mjs` (`:42`):**
   - Raise `MaxRuleToggles` from `60` to `120` so `WorldTemplate.validateRuleToggles`, `LibraryStore.saveCampaignWorldAsTemplate`, and `SqliteStore.createCampaignFromWizard` cleanly support all 69 rules (plus future growth).

### 4.6 Persistence & Schema Step 35 (`schema.sql`, `SchemaUpgrades.mjs`, `CampaignProtocolCopy.mjs`, `SqliteStore.mjs`, `BuilderDraft.mjs`)

1. **`schema.sql`:**
   - Add 8 columns to `campaigns` (after `prose_sample`):
     ```sql
     style_anchor TEXT NOT NULL DEFAULT '',
     prose_density TEXT NOT NULL DEFAULT 'unset' CHECK (prose_density IN ('unset', 'sparse', 'balanced', 'dense')),
     vocabulary_register TEXT NOT NULL DEFAULT 'unset' CHECK (vocabulary_register IN ('unset', 'plain', 'conversational', 'hardboiled', 'literary', 'ornate')),
     show_tell TEXT NOT NULL DEFAULT 'unset' CHECK (show_tell IN ('unset', 'strict_show', 'balanced', 'direct_tell')),
     pov_tightness TEXT NOT NULL DEFAULT 'unset' CHECK (pov_tightness IN ('unset', 'tight', 'balanced', 'loose')),
     genre_flavor TEXT NOT NULL DEFAULT '',
     avoid_words TEXT NOT NULL DEFAULT '',
     session_focus TEXT NOT NULL DEFAULT '',
     ```
   - Add 3 columns to `campaign_scene_styles` (after `customized`):
     ```sql
     prose_density TEXT NOT NULL DEFAULT 'inherit' CHECK (prose_density IN ('inherit', 'sparse', 'balanced', 'dense')),
     show_tell TEXT NOT NULL DEFAULT 'inherit' CHECK (show_tell IN ('inherit', 'strict_show', 'balanced', 'direct_tell')),
     prose_sample TEXT NOT NULL DEFAULT '',
     ```
2. **`CampaignProtocolCopy.mjs` (preserving pre-v3 Step 3 compatibility + lossless dual-format settings):**
   - **Keep legacy 6-column `insertStyles(db, campaignId, styleTexts, now)` untouched** so `SchemaUpgrades` Step 3 (`SchemaUpgrades.mjs:1015, 1021`) continues to upgrade pre-v3 / v0 DBs cleanly before Step 35 adds the 3 new columns!
   - **Add 9-column `insertStyleProfiles(db, campaignId, styleProfiles, now)`** for `SqliteStore.createCampaign` (`SqliteStore.mjs:1987`), inserting all 8 `SceneStyle.EditableValues` with `text`, `customized` (`text !== SceneStyle.Defaults[style]`), `prose_density`, `show_tell`, `prose_sample`.
   - **`styleProfilesFrom(storedValue)`:** builds all 8 default profiles from `SceneStyleProfile.defaultProfile(style)`. If `storedValue` is a plain object, for each style in `SceneStyle.EditableValues`:
     - Legacy string value: if `!SceneStyle.isStockDefaultText(style, value)`, overrides `.text = value`.
     - Plain object value: validates/merges `text` (only overriding default when `!SceneStyle.isStockDefaultText(style, value.text)`), `proseDensity` (when valid override), `showTell` (when valid override), and `proseSample` (when valid string).
   - **`styleTextsFrom(storedValue)`:** derives `{ [style]: profile.text }` directly from `styleProfilesFrom(storedValue)` (so object-format settings never drop custom `.text`!).
   - **`styleProfileOverridesFrom(profiles)`:** persists into `settings` (`key = 'sceneStyles'`) ONLY styles where `!SceneStyleProfile.isDefaultProfile(style, profile)`.
3. **`SchemaUpgrades.mjs` (Step 35, `SchemaUpgrades.Latest = 35`) — immediate upgrade for ALL running campaigns:**
   - Guarded idempotently with `hasTable` / `hasColumn`:
     1. On `campaigns`: `ALTER TABLE campaigns ADD COLUMN ...` for each of the 8 dial columns if missing.
     2. On `campaign_scene_styles`: `ALTER TABLE campaign_scene_styles ADD COLUMN ...` for `prose_density`, `show_tell`, `prose_sample` if missing.
     3. For every campaign in `campaigns` that has existing rows in `campaign_scene_styles`:
        - `INSERT OR IGNORE INTO campaign_scene_styles (campaign_id, style, text, customized, prose_density, show_tell, prose_sample, created_at, updated_at) VALUES (?, 'none', ?, 0, 'inherit', 'inherit', '', ?, ?)` with `SceneStyle.Defaults.none`.
        - For every row across all 8 styles where `Number(row.customized) === 0 || SceneStyle.isStockDefaultText(row.style, row.text)`: update `SET text = ?, customized = 0, updated_at = ? WHERE campaign_id = ? AND style = ?` to `SceneStyle.Defaults[row.style]` (never touching `prose_density`, `show_tell`, `prose_sample`, or user-customized text).
     4. On `campaign_rules`: using the exact Step 34 pattern, load the 10 new rule IDs (`A1`, `A2`, `A3`, `P1`, `P2`, `K3`, `K4`, `V2`, `I3`, `I4`) from `new RuleDefaults().list()`. For each campaign with `existingRuleIds.size > 0`, insert missing rules at `MAX(position) + 1` via `INSERT OR IGNORE` (skipping bare 0-rule test DBs; preserving existing rules; fully idempotent).
4. **`SqliteStore.mjs`:**
   - `getSettings()` returns both `sceneStyles` (8-key `{ [style]: text }`) and `sceneStyleProfiles` (8-key `{ [style]: { text, proseDensity, showTell, proseSample } }`), both derived from `CampaignProtocolCopy.styleProfilesFrom`.
   - `updateSettings(patch)`:
     - Allow `sceneStyleProfiles` alongside `sceneStyles`. Reject sending both `sceneStyles` and `sceneStyleProfiles` in the same patch with `RangeError`.
     - If `patch.sceneStyles` is passed (legacy text-only callers), merge `.text` changes into `current.sceneStyleProfiles` (preserving existing `proseDensity`, `showTell`, `proseSample`!) and persist via `CampaignProtocolCopy.styleProfileOverridesFrom(nextProfiles)`.
     - If `patch.sceneStyleProfiles` is passed, validate every style entry with `SceneStyleProfile.validate(style, entry, current.sceneStyleProfiles[style])` and persist via `CampaignProtocolCopy.styleProfileOverridesFrom(nextProfiles)`.
   - `campaign_scene_styles.customized` semantics:
     - `customized` in SQLite strictly tracks `text !== SceneStyle.Defaults[style]` so `getCampaignSceneStyleProfiles` and future schema upgrades continue to refresh uncustomized stock `text` without overwriting `prose_density`/`show_tell`/`prose_sample`.
     - `getCampaignSceneStyleProfiles(campaignId)` returns all 8 frozen profiles (resolving `customized === 0` rows to `SceneStyle.Defaults[style]`), and `getCampaignSceneStyles(campaignId)` derives `{ [style]: profile.text }` from it.
     - `listCampaignCustomizedSceneStyles(campaignId)` returns styles where `row.customized === 1 || row.prose_density !== 'inherit' || row.show_tell !== 'inherit' || row.prose_sample.trim().length > 0`.
   - `createCampaign`, `createCampaignFromWizard` (`WizardAllowedKeys` + `WizardCampaignFields`), `updateCampaign` (`allowedKeys`), and `#mapCampaign`:
     - Wire all 8 global dial fields (`styleAnchor`, `proseDensity`, `vocabularyRegister`, `showTell`, `povTightness`, `genreFlavor`, `avoidWords` [persisted normalized], `sessionFocus`).
     - In `createCampaign` (`SqliteStore.mjs:1987`): call `CampaignProtocolCopy.insertStyleProfiles(this.#db, campaignId, settings.sceneStyleProfiles, now)`.
     - In `updateCampaign`: accept `sceneStyles` OR `sceneStyleProfiles` (reject both in one patch with `RangeError`); `sceneStyles` updates `text` + `customized` only (preserving `prose_density`/`show_tell`/`prose_sample`); `sceneStyleProfiles` updates `text`, `customized` (`text !== SceneStyle.Defaults[style]`), `prose_density`, `show_tell`, `prose_sample`.
5. **`BuilderDraft.mjs`:**
   - Validate all 8 optional prose dial fields inside `draft.scenario` with the exact same `ProseDials` enum/length/character rules (`isWellFormed()`, forbidden patterns, `normalizeAvoidWords` cap).

### 4.7 HTTP API (`src/http/Router.mjs` & `public/api.mjs`)

- `GET /api/protocol/defaults` (`Router.mjs:1954-1968`): return `sceneStyles: settings.sceneStyles` (all 8) AND `sceneStyleProfiles: settings.sceneStyleProfiles` (all 8 global defaults — consistent with `sceneStyles` when global settings are customized).
- `GET /api/campaigns/:id/protocol` (`Router.mjs:4893-4898`): return `sceneStyles` (all 8), `sceneStyleProfiles` (all 8 campaign profiles), `customizedStyles`, `groups`, `contentGuidance`.
- `GET /api/settings` & **`PUT /api/settings`** (`Router.mjs:1823`): return/accept `sceneStyleProfiles` (add `'sceneStyleProfiles'` to `Router.#SettingsAllowedKeys`; return `400` if both `sceneStyles` and `sceneStyleProfiles` are sent or any field is invalid).
- `POST /api/campaigns`, `POST /api/campaigns/from-wizard`, `POST/PATCH /api/builder/drafts`: add all 8 global prose dial keys (returning `400` on invalid enum/length/control chars); new campaigns automatically inherit `settings.sceneStyleProfiles` from `SqliteStore.createCampaign`.
- `PATCH /api/campaigns/:id`: add all 8 global prose dial keys + `sceneStyleProfiles` (mutually exclusive with `sceneStyles`, returning `400` if both sent or invalid).

### 4.8 Frontend UI (`public/components/`, `public/app.mjs`, `public/styles.css`)

*(Amended 2026-12-31 per operator UI/UX directive: eliminate long scrolls, lengthy stacked lists, and monochrome same-color walls across both Warm Ink and Warm Paper themes.)*

1. **`public/components/SceneStyleOptions.mjs`:**
   - Prepend `Object.freeze({ value: 'none', label: 'Normal', token: 'slate' })` and tag all 8 styles with their dedicated existing semantic color token (`none -> slate`, `explicit -> rose`, `combat -> coral`, `tension -> amber`, `emotional -> plum`, `banter -> teal`, `travel -> sage`, `investigation -> indigo` — mapping 1-to-1 onto existing `--avatar-{token}-{bg,fg,border}` Warm Ink & Warm Paper tokens in `public/styles.css`). Update `InspectorDrawer.#StyleNoneLabel` (`InspectorDrawer.mjs:584`) to `'Normal'`.
2. **`public/components/ProseDialOptions.mjs` (new file — add alphabetically to `relativePaths` in `tests/ui.test.mjs`):**
   - Frozen option lists for `ProseDensity`, `VocabularyRegister`, `ShowTell`, `PovTightness`, per-scene override options (`Inherit campaign` + values), active-dial counter helper `countActiveDials(values)`, and **5 color-coded 1-click starter presets** (each tagged with a semantic token: `slate`, `coral`, `indigo`, `sage`, `rose`; filling the 6 mixing-board dials without overwriting `styleNotes`, `worldDirection`, `contentCeiling`, or `proseSample`):
     1. *Plain Modern* (`slate` — `proseDensity: 'balanced'`, `vocabularyRegister: 'plain'`, `showTell: 'balanced'`, `povTightness: 'tight'`, `genreFlavor: 'Contemporary everyday fiction: grounded dialogue, realistic stakes, natural pacing.'`)
     2. *Sparse Action / Noir* (`coral` — `proseDensity: 'sparse'`, `vocabularyRegister: 'hardboiled'`, `showTell: 'strict_show'`, `povTightness: 'tight'`, `genreFlavor: 'Noir & action: crisp momentum, moral ambiguity, sharp sensory cues.'`)
     3. *Lush High Fantasy* (`indigo` — `proseDensity: 'dense'`, `vocabularyRegister: 'ornate'`, `showTell: 'strict_show'`, `povTightness: 'balanced'`, `genreFlavor: 'High fantasy: atmospheric world texture, weight of history, vivid sensory detail.'`)
     4. *Cozy Slice-of-Life* (`sage` — `proseDensity: 'balanced'`, `vocabularyRegister: 'conversational'`, `showTell: 'balanced'`, `povTightness: 'tight'`, `genreFlavor: 'Cozy slice-of-life: low stakes, warm banter, found family, everyday comfort.'`)
     5. *Direct Uninhibited Explicit* (`rose` — `proseDensity: 'dense'`, `vocabularyRegister: 'plain'`, `showTell: 'strict_show'`, `povTightness: 'tight'`, `genreFlavor: 'Candid adult fiction: direct physical clarity, playful warmth, character-driven chemistry.'`)
   - Plus a **Reset dials** action clearing all 6 dials + `avoidWords` + `sessionFocus` back to `unset`/blank.
3. **`public/components/SceneStyleProfileEditor.mjs` (new shared component — add alphabetically to `relativePaths` in `tests/ui.test.mjs`):**
   - Replaces the flat 8-card vertical wall of textareas in BOTH `CampaignEditorView -> Rules & Styles` and `InspectorDrawer -> Settings -> Scene styles` with a compact **color-coded 8-pill selector bar + single active style card**:
     - Horizontal wrapping pill bar (`role="tablist"`) with one color-coded pill per style (`style-pill--{token}`), active highlight, and a subtle customized indicator dot on any style with custom text, non-`'inherit'` override, or non-empty per-scene sample.
     - Single focused editor card below the bar with a semantic left-accent stripe (`style-profile-card--{token}`), style title badge, prose/pacing `textarea` (3 rows, max 2,000), compact 2-column override row (`Density override` + `Show / tell override`), and compact optional `Prose sample override` `textarea` (2 rows, max 2,000).
     - Preserves unsaved edits across pill switches and preserves `FocusKeeper` element IDs cleanly (`{idPrefix}{style}`, `{idPrefix}{style}-density`, `{idPrefix}{style}-show-tell`, `{idPrefix}{style}-sample`, `{idPrefix}tab-{style}`).
4. **`public/components/CampaignEditorView.mjs`:**
   - **`Prose` section:** split into two visually distinct bordered cards with subtle header badges (eliminating one monochrome vertical wall):
     - **Card 1 (`Core Prose & Policy`):** existing 2-column grid (`Reply length`, `POV`, `Tense`, `Content ceiling`, `Refusal policy`, `Director initiative`) + campaign `Prose sample (optional)`.
     - **Card 2 (`Prose Mixing Board`):** header with live colored active-count badge (`N active` / `All default`), color-coded starter preset pill strip + `Reset dials`, compact 2-column enum grid (`Prose density`, `Vocabulary register`, `Show / tell`, `POV tightness`), 2-column text grid (`Style anchor` [200] + `Genre flavor` [300]), and 2-column text grid (`Session focus` [300] + `Avoid words` [400 / 20 terms]), with client-side validation matching `ProseDials`.
   - **`Rules & Styles` section -> `Scene styles`:**
     - Render via shared `SceneStyleProfileEditor` (8 color-coded pills + single active style card, defaulting to `Normal` or last selected style).
     - **Minimal-stub fallback (`loadProtocol` and `Reset` `onLoaded`):** if `source.sceneStyleProfiles?.[style]` is absent, fall back to `{ text: source.sceneStyles?.[style] ?? '', proseDensity: 'inherit', showTell: 'inherit', proseSample: '' }`.
     - Save emits `sceneStyleProfiles` (only changed styles, guarded on `protocolPhase === Loaded`, never both `sceneStyles` and `sceneStyleProfiles`); validates all 8 `text` and `proseSample` fields before submit (and auto-switches the active pill to the first invalid style on validation failure so the user sees the error immediately!).
5. **`public/components/InspectorDrawer.mjs` & `public/app.mjs`:**
   - **Live `Campaign prose dials` card in `Inspector -> Settings`** (rendered only when `this.#campaign !== null && typeof this.#callbacks.onSaveCampaignProseDials === 'function'`, outside `settingsForm` / `globalNonModelPatch`):
     - Distinct accented campaign card with live colored active-count badge (`N active` / `All default`), compact 2×2 grid (`Prose density`, `Show / tell`, `POV tightness`, `Session focus` [max 300, client-validated]), disabled when busy or `this.#externalBusy` is true.
     - Action row following Screen law: **`Cancel`** (left — resets dirty draft to current campaign values) and **`Save prose dials`** (right — `is-loading` state, calls `onSaveCampaignProseDials` -> `PATCH /api/campaigns/:id`).
     - Dirty-protected across background polls (`previousId !== nextId || forceSettingsHydrate || !proseDialsDirty`).
     - **Cross-surface sync in `public/app.mjs`:** pass `{ forceSettingsHydrate: true }` from both `CampaignEditorView`'s `onSave` (`app.mjs:949`) and `onSaveCampaignProseDials` so saving dials in either surface immediately syncs the other.
   - **Global `Settings -> Scene styles`:** render via shared `SceneStyleProfileEditor` (8 color-coded pills + single active card, cutting Settings vertical scroll by ~75%), with fallback to `settings.sceneStyles[style]` on minimal test stubs, client-side validation across all 8 styles (jumping to any failing style pill), and `PUT /api/settings` sending `sceneStyleProfiles`.
6. **`public/components/BuilderDraftState.mjs` & `public/components/BuilderScenarioSection.mjs`:**
   - Add the 8 global prose dial fields to `draft.scenario`, client-validated in `BuilderDraftState.validateFullDraft` (covering `BuilderOpeningSection.mjs:903` launch readiness), rendered inside a **collapsible** `Prose dials (optional)` section (closed by default so Builder stays short and scannable, with a live active-count badge in the summary header, color-coded starter presets, and compact 2-col grids when expanded), forwarded in the `from-wizard` launch payload.
7. **`public/styles.css`:**
   - Phone-first token-only styles for the color-coded style/preset pills (`--avatar-{slate,rose,coral,amber,plum,teal,sage,indigo}-{bg,fg,border}`), active style card left-accent stripe, prose-card visual grouping, active-count status pills, and compact 2-column grids (collapsing cleanly to 1 column on phone; zero raw hex colors, zero inline styles, keyboard focus visible, reduced-motion respected).

---

## 5. Verification Plan

1. **Serial unit, contract, migration, HTTP & UI suites (`node --test` one file at a time):**
   - `tests/rule-defaults.test.mjs`: all 8 `SceneStyle.EditableValues` & `Defaults` (including `none` / `'Normal'`), `LegacyDefaults` archive coverage, `ForbiddenStylePatterns` compliance across all 8 styles + all 10 new rules (`A1`–`A3`, `P1`–`P2`, `K3`–`K4`, `V2`, `I3`–`I4`), updated `GroupSuite.ExpectedKeys` (core stage groups including `'narrator+character'` ahead of style groups including `'none'`), and updated `style: 'none'` acceptance.
   - `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, `tests/beat-regenerate.test.mjs`, `tests/refusal-routing.test.mjs`:
     - `ProseDials.resolveEffective` (all-unset emits 0 lines and no precedence line; active dials emit labeled lines + precedence line; per-scene `proseDensity`/`showTell` override vs. `'inherit'`; per-scene `proseSample` override vs. campaign fallback; `nonExplicitRetry: true` omits `proseSample` and flips `explicit` profile to `emotional`; `avoidWords` newline/comma/semicolon normalization, dedupe, 20-term cap, control-char rejection; unknown string/symbol keys throw `TypeError`).
     - `ToneBlock.lines` empty-guard verified when only `dialLines` or `proseSample` is non-empty (with blank `styleText` and empty `styleRuleLines`).
     - `Narrator` (`buildMessages` + `narrate`) & `CharacterBrain` (`buildMessages` + `reply`): no prefix `proseCalibrationMessages` before `mergedHistory`; active `proseSample` inside `[Stage note]` (with cast voice-preservation framing on `CharacterBrain`); `Director` `SESSION FOCUS:` injection and upgraded 8-style staging cues; customized `'none'` (Normal) style text reaches Narrator and `CharacterBrain`.
     - Update pinned `ExcludedPlainTextMarker` / `ExpectedPlainTextMarker` (`tests/engine.test.mjs:36929`, `tests/solo-engine.test.mjs:8934`, `tests/beat-regenerate.test.mjs:2040, 2180`) to `'Plain, grounded everyday prose that matches the scale of what was just said'`.
   - `tests/store.test.mjs`, `tests/library-store.test.mjs`, `tests/zeta-plot-import.test.mjs` (`SceneStylesCount: 8` at `:1401, 1790`), plus all 11 Schema-v35 pinned suites (`stage5-hooks-lorebook-core`, `world-defaults`, `scene-images-store`, `flashback-store`, `world-state-store`, `library-store`, `relational-knowledge`, `builder-drafts-store`, `relationship-tree-store`, `solo-store`, `story-drive-stage4-core`):
     - Pre-v3 (`v0`) DB upgrades cleanly through Step 3 -> Step 17 -> Step 33 -> Step 35 without crashing on legacy `insertStyles`.
     - Schema Step 35 upgrades v34 DB -> v35, adds 8 `campaigns` columns + 3 `campaign_scene_styles` columns, inserts `'none'`, immediately upgrades uncustomized/stock rows across all 8 styles while preserving custom edits, seeds all 10 new rules without position collisions while skipping 0-rule bare test DBs, and is idempotent on re-run.
     - Legacy `settings.sceneStyles` strings load cleanly into `sceneStyleProfiles`, legacy `updateSettings({ sceneStyles })` preserves saved `proseDensity`/`showTell`/`proseSample`, `getSettings().sceneStyles` reads `.text` from object profiles, sending both `sceneStyles` and `sceneStyleProfiles` throws `RangeError`, and `WorldTemplate.validateRuleToggles` accepts all 69 rules (`MaxRuleToggles: 120`).
   - `tests/http.test.mjs` & `tests/builder-drafts-http.test.mjs`: full CRUD, validation (`400` on invalid dials/overrides/dual-key), `/protocol`, `/protocol/defaults`, `GET`/`PUT /api/settings`, and `from-wizard` round-trip.
   - `tests/ui.test.mjs`, `tests/builder-ui.test.mjs`, `tests/beat-regenerate-ui.test.mjs`: `relativePaths` updated with `ProseDialOptions.mjs`, `CampaignEditorView` presets/dials/8-style profiles/Reset + minimal-stub fallback, `InspectorDrawer` live `Campaign prose dials` Cancel/Save + `externalBusy` + cross-surface sync + `Pin style -> Normal` (`Active style: Normal`) + global 8-style profiles, `BuilderScenarioSection` collapsible dials + `validateFullDraft` + launch, phone-first static audit clean.
2. **Browser verification:** start isolated scratch server on temp DB and verify Desktop (`1280x800`) and Phone (`390x844`) across `Campaign Editor -> Prose`, `Campaign Editor -> Rules & Styles`, `Inspector -> Settings` live dials & global styles, `Inspector -> Scene` (`Pin style -> Normal`), and `Builder -> Scenario` with 0 console errors and 0 horizontal overflow.

---

## 6. Builder-Check Resolutions (Draft 1 -> Draft 2)

Reviewed by a fresh read-only adversarial builder-checker (`Gemini Carbon (High)`) against HEAD `86306a8` (2026-12-31); all 6 Blockers, 8 Mediums, and 4 Lows verified and folded in:
- **Blocker 1 (`WorldTemplate.mjs:42, 656`):** Raised `MaxRuleToggles` from `60` to `120` so 69 rules never overflow `validateRuleToggles` / `saveCampaignWorldAsTemplate` / `createCampaignFromWizard`.
- **Blocker 2 (`SchemaUpgrades.mjs:1015, 1021`, `CampaignProtocolCopy.mjs:63-70`):** Preserved legacy 6-column `insertStyles` for pre-v3 Schema Step 3 and added 9-column `insertStyleProfiles` for `SqliteStore.createCampaign`.
- **Blocker 3 (`CampaignProtocolCopy.mjs:75-112`, `SqliteStore.mjs:1521-1612`):** Unified `settings` (`key = 'sceneStyles'`) reader/writer so `styleProfilesFrom` handles both strings and profile objects, `styleTextsFrom` derives `.text` from `styleProfilesFrom`, and legacy `updateSettings({ sceneStyles })` merges `.text` without wiping `proseDensity`/`showTell`/`proseSample`.
- **Blocker 4 (`ToneBlock.mjs:49`):** Broadened `ToneBlock.lines` empty-guard to check `dialLines` and `trimmedProseSample` alongside `labeled` and `styleRuleLines`.
- **Blocker 5 (`Router.mjs:1823`):** Corrected `PATCH /api/settings` to `PUT /api/settings` throughout.
- **Blocker 6 (`CampaignEditorView.mjs`, `InspectorDrawer.mjs`, 11 UI test stubs):** Added mandatory per-style fallback from `sceneStyleProfiles` to `sceneStyles` so minimal test stubs never crash.
- **Mediums 1–8:** Preserved `AllValues` `'none'`-last ordering for Director while putting `'none'` first in `EditableValues`/`SceneStyleOptions`; split `POST`/`PATCH`/`PUT` endpoint contracts cleanly and aligned `/api/protocol/defaults` with `this.#store.getSettings().sceneStyleProfiles`; locked `campaign_scene_styles.customized` to `text`-only while `listCampaignCustomizedSceneStyles` checks all 4 profile fields; picked single deterministic labeled-line dial format; fixed `avoidWords` newline/tab separator vs. Unicode control-char validation (`isWellFormed()` + `GlossaryForbiddenPattern`); added `Narrator.narrate` / `CharacterBrain.reply` forwarding, `SceneStyleProfile.fromText`, `#buildSceneContextBundle` name fix, `Director.plan` `sessionFocus` check, and verbatim explicit `StyleDescriptions`; added `Cancel` (left) + `Save prose dials` (right) + callback/`externalBusy` guards + `{ forceSettingsHydrate: true }` cross-surface sync in `app.mjs`; documented all affected test pins (`zeta-plot-import.test.mjs`, `ExcludedPlainTextMarker`, `ui.test.mjs`, `rule-defaults.test.mjs`).
- **Lows 1–4:** Removed dead-end `Router.#loadCampaignGeneratorContext` note; sorted core stage groups ahead of style groups in `RuleGroups.group`; added `MuseService` to Non-goals; specified exact `SceneStyleProfile.text` bounds and client-side validation across `CampaignEditorView`, `InspectorDrawer`, and `BuilderDraftState.validateFullDraft`.
