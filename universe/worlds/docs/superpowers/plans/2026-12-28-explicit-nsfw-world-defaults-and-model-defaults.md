# Explicit / NSFW Mode, Explicit World Defaults Overlay, and Grok / DeepSeek Model Defaults — Plan

Status: Draft 2 (2026-12-28), after mandatory `Gemini Carbon (High)` adversarial plan review (all 4 Blockers, 4 Mediums, and 9 Lows folded in — see Section "Corrections After Adversarial Plan Review"). **All 3 Tasks Complete — Tasks 1–2 Done (`8e8a3ca`/`0e5467f`/`5b94ea4`); Task 3 Commit-ready (2026-12-28 — Fix Round 1 closed M1, L1, N1; `audit-js-diff.mjs` 0 hits across 17 files; `http` 172/172, `ui` 671/671, `flashback-ui` 13/13, `beat-regenerate-ui` 4/4; scoped `Gemini Neon (High)` re-review [after `Gemini Carbon (High)` 429] clean `0H / 0M / 0L / 0N / 0 CL`; exact post-Step-32 live SQLite update presented to operator).**
Spec: [2026-12-28-explicit-nsfw-world-defaults-and-model-defaults-design.md](file:///var/www/demo_stuff/universe/worlds/docs/superpowers/specs/2026-12-28-explicit-nsfw-world-defaults-and-model-defaults-design.md) (Draft 2, builder-checked by `Gemini Carbon (High)`, approved by operator 2026-12-28: *"Yes do it and fix the sqlite too"*).

Scope: 3 focused, commit-sized tasks (each leaving the full test suite green) followed by the operator-approved live `local/worlds.sqlite` update once the code lands:
- **Task 1 — Model Defaults, `ContentCeiling.ExplicitNsfw`, Explicit World Defaults Overlay, and Schema Step 32 Store**
- **Task 2 — Filter-Safe Active Explicit Engine & Scenario Generator**
- **Task 3 — HTTP API & Frontend UI (`Router`, `WorldDefaultChoices`, Builder, `CampaignEditorView`, `GlossaryTab`) + Post-Code Live SQLite Update**

Every task obeys `/var/www/demo_stuff/AGENTS.md` and `/var/www/demo_stuff/universe/worlds/AGENTS.md`:
- **No database access without the operator's approval:** no queries, no tinker, no migrations, no database CLI, and no ad-hoc inline scripts (`node -e`, `php -r`, `python -c`) that bootstrap app configs, stores, or servers. All runtime debugging must go through isolated test files (`node --test`) using explicit temp or in-memory databases (removing `tempRoot` in `try/finally`).
- One declaration per file; tag-only JSDoc (`@param` with `[optional]` brackets, `@returns`, `@throws`) on every touched method/function; braces always; no single-letter or `_` names; no magic strings/numbers; no single-caller private helpers; strict `TypeError` on unknown/symbol option keys (`Reflect.ownKeys`).
- `audit-js-diff.mjs` must report `0` hits before bounded serial tests (`NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/<file>`) and before `Gemini Carbon (High)` adversarial code review.

---

## Seam Matrix

| Seam | Producer | Consumer | Persistence / Rollback | Verification |
|---|---|---|---|---|
| Default model slots (Task 1) | `src/openrouter/recommended-models.json` | `ModelCatalog`, `WorldsServer.seedDefaultModelsIfEmpty`, `SchemaUpgrades.#loadRecommendedSlots`, `ZetaPlotImporter` | Fresh DB boot (`settings.models`); post-Task-3 live SQLite update | `tests/catalog.test.mjs`, `tests/store.test.mjs`, `tests/zeta-plot-import.test.mjs`, `tests/http.test.mjs`, `tests/ui.test.mjs` |
| `ContentCeiling.ExplicitNsfw` + `SceneStyle` + `CampaignProtocolCopy` (Tasks 1–2) | `src/store/enums/ContentCeiling.mjs`, `src/store/enums/SceneStyle.mjs`, `src/store/CampaignProtocolCopy.mjs`, `src/engine/ContentGuidance.mjs` | `Director`, `Narrator`, `CharacterBrain`, `SceneWants`, `TurnEngine` (play, full regen, single-beat regen), `CampaignGeneratorService` | `schema.sql` & `SchemaUpgrades` Step 32 (`campaigns.content_ceiling CHECK`), `SqliteStore`, `BuilderDraft` | `tests/rule-defaults.test.mjs`, `tests/store.test.mjs`, `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`, `tests/beat-regenerate.test.mjs`, `tests/generator.test.mjs` |
| Explicit World Defaults overlay (Tasks 1 & 3) | `src/store/world-defaults.json`, `WorldDefaultSet.mjs`, `WorldDefaults.mjs` | `SqliteStore` (`createCampaign`, `createCampaignFromWizard`, `updateCampaign`, `copyWorldDefaults`, `resetWorldDefaultEntry`), `Router` (`GET /api/protocol/world-defaults`, `POST /api/campaigns/:id/world-defaults`) | `schema.sql` & `SchemaUpgrades` Step 32 (`campaigns.world_default_explicit`), `BuilderDraft` (`worldDefaultExplicit`) | `tests/world-defaults.test.mjs`, `tests/store.test.mjs`, `tests/builder-drafts-store.test.mjs`, `tests/http.test.mjs`, `tests/builder-ui.test.mjs`, `tests/ui.test.mjs` + all 12 Schema v32 pinned suites |
| HTTP & UI controls + Glossary reset (Task 3) | `Router.mjs`, `public/api.mjs`, `WorldDefaultChoices.mjs`, `BuilderDraftState.mjs`, `BuilderScenarioSection.mjs`, `CampaignEditorView.mjs`, `InspectorDrawer.mjs`, `GlossaryTab.mjs`, `app.mjs` | Play/Builder/CampaignEditor/Glossary UI & backend endpoints | Round-trips `contentCeiling: 'explicit_nsfw'` and `worldDefaultExplicit` through REST & drafts | `tests/http.test.mjs`, `tests/builder-ui.test.mjs`, `tests/ui.test.mjs` |
| Live `local/worlds.sqlite` update (Post-Task-3) | Exact operator-approved SQL update | Running Worlds server | Updates `settings.models`, *Freeuse World V2* (`models_json`, `content_ceiling`, `world_default_explicit`, explicit glossary entries with `WHERE NOT EXISTS`, explicit pools, cleared `scene_state_json` ambience), remaining `openai/*` slots, and bumps `sync_meta.local_change_seq` | Operator playtest on *Freeuse World V2* |

---

## Task 1 — Model Defaults, `ContentCeiling.ExplicitNsfw`, Explicit World Defaults Overlay, and Schema Step 32 Store

### Exact files & changes

1. **`src/openrouter/recommended-models.json`**
   - Replace `defaultSlots`:
     - `director`: `"x-ai/grok-4.7"`
     - `composer`: `"deepseek/deepseek-v4.1-flash-1214"`
     - `main`: `"deepseek/deepseek-v4.1-flash-1214"`
     - `recurring`: `"deepseek/deepseek-v4.1-flash-1017"`
     - `scribe`: `"deepseek/deepseek-v4.1-flash-1017"`
     - `pedant`: `"deepseek/deepseek-v4.1-flash-1017"`
     - `muse`: `"x-ai/grok-4.7"`
     - `bookPass`: `"deepseek/deepseek-v4.1-flash-1214"`
     - `brainRound`: `"deepseek/deepseek-v4.1-flash-1017"`
     - `proseFallback`: `""`
     - `logicFallback`: `""`

2. **`src/store/enums/ContentCeiling.mjs`**
   - Add `ExplicitNsfw: 'explicit_nsfw'`.
   - Update `AllValues` to `Object.freeze(['fade_to_black', 'sensual', 'explicit', 'explicit_open', 'explicit_nsfw'])`.
   - Add `Settings.Labels.ExplicitNsfw: 'Explicit / NSFW'`.
   - Handle `ContentCeiling.ExplicitNsfw` in `label(value)`.
   - Update `allowsExplicit(value)` to return `value === ContentCeiling.Explicit || value === ContentCeiling.ExplicitOpen || value === ContentCeiling.ExplicitNsfw`.
   - Add `usesExplicitWorldDefaults(value)` returning `value === ContentCeiling.ExplicitOpen || value === ContentCeiling.ExplicitNsfw`.

3. **`src/store/enums/SceneStyle.mjs` & `src/store/CampaignProtocolCopy.mjs`**
   - In `SceneStyle.mjs`:
     - Append the current `Defaults.explicit` text to `LegacyDefaults.explicit`.
     - Update `Defaults.explicit` tail sentence to: `"when the ceiling is world-driven or Explicit / NSFW, let active characters and NPCs initiate or escalate naturally rather than waiting on the player, and write physical intimacy directly and concretely rather than softening it into vague euphemisms."`
   - In `CampaignProtocolCopy.mjs`:
     - In `styleTextsFrom(storedValue)` (`:78-84`): skip stored values where `SceneStyle.isStockDefaultText(style, storedValue[style])` is `true` so settings stored with legacy stock text inherit the updated `SceneStyle.Defaults[style]`.

4. **`src/store/world-defaults.json`**
   - Add the exact `explicit: { headings: [...], pools: [...] }` block from Spec Section 4.4.1 verbatim to `modern_day`, `fantasy`, and `science_fiction`:
     - `modern_day.explicit.headings`: `day` (`The day`), `strangers` (`Strangers`), `eyes` (`What draws eyes`), `intimacy` (`Intimacy`).
     - `fantasy.explicit.headings`: `strangers` (`Strangers`), `eyes` (`What draws eyes`), `intimacy` (`Intimacy`).
     - `science_fiction.explicit.headings`: `strangers` (`Strangers`), `eyes` (`What draws eyes`), `intimacy` (`Intimacy`).
     - All 14 `explicit.pools` (6 Modern Day, 5 Fantasy, 3 Science Fiction; 8 lines each = 112 strokes verbatim from Spec Section 4.4.1, exact `(label, setting)` match with base `pools`, zero minor/child/school/coercion terms).

5. **`src/store/WorldDefaultSet.mjs`**
   - Constructor accepts `{ key, label, headings, pools, explicitHeadings = [], explicitPools = [] }`; freezes `this.explicitHeadings` and `this.explicitPools`.
   - Add `headingsFor(useExplicit = false)`: when `!useExplicit`, returns `this.headings`; when `useExplicit`, returns a frozen array replacing matching base heading keys in-place with `explicitHeadings` and appending any new explicit-only headings (`intimacy`).
   - Update `headingByKey(headingKey, useExplicit = false)`: searches `this.headingsFor(useExplicit)` and returns match or `null`.
   - Add `poolsFor(useExplicit = false)`: returns `useExplicit ? this.explicitPools : this.pools`.

6. **`src/store/WorldDefaults.mjs`**
   - Update `Settings.SetKeys` to `Object.freeze(['key', 'label', 'headings', 'pools', 'explicit'])`; add `ExplicitOverlayKeys: Object.freeze(['headings', 'pools'])` and explicit validation error messages in `Settings`.
   - In constructor: parse and validate `set.explicit`:
     - Require plain object with exact keys `['headings', 'pools']`.
     - Require non-empty `explicit.headings`; every entry must match `TextHeadingKeys` (`['key', 'label', 'text']`, no `variants`); unique `key` and unique case-folded `label` within `explicit.headings`.
     - For each explicit heading whose `key` exists in base `headings`: reject overriding a variant-bearing base heading (e.g., `magic`) with `RangeError`; require exact `label` match against the base heading (`RangeError` otherwise).
     - For each explicit heading whose `key` is new: reject case-folded `label` collision against any base heading (`RangeError`).
     - Validate `explicit.pools` via `WorldDefaults.normalizePools(set.explicit.pools, { requireNonEmpty: true })`; enforce exact same length and `(label, setting)` sequence as base `pools` (`RangeError` on mismatch).
     - Pass `{ key, label, headings, pools, explicitHeadings, explicitPools }` to `new WorldDefaultSet(...)`.
   - Update `headingByKey(headingKey)`: search both `set.headings` and `set.explicitHeadings` across all sets so `requireHeadingKey('intimacy')` succeeds.
   - Add `static poolsEqual(leftPools, rightPools)`: compares two pool arrays by length, trimmed label, setting, and line-by-line equality (used by `SqliteStore.copyWorldDefaults` to detect unedited opposite-mode stock pools).

7. **`src/store/schema.sql` & `src/store/SchemaUpgrades.mjs`**
   - In `schema.sql` (`campaigns` table, 33 columns):
     - Widen `content_ceiling` `CHECK` to `('fade_to_black', 'sensual', 'explicit', 'explicit_open', 'explicit_nsfw')`.
     - Add `world_default_explicit INTEGER NOT NULL DEFAULT 0 CHECK (world_default_explicit IN (0, 1))` right after `world_default TEXT`.
   - In `SchemaUpgrades.mjs`:
     - Bump `static Latest = 32`.
     - Add `WorldDefaultExplicitColumn: 'world_default_explicit'`, `ExplicitNsfwCheckFragment: "'explicit_nsfw'"`, `DefaultWorldDefaultExplicitSql: '0'`, and Step 32 rebuild SQL constants (`CreateCampaignsV32Sql`, explicit 33-column `CampaignsV32InsertPrefixSql` / `SelectSuffixSql`, `RenameCampaignsV32Sql`).
     - Add Step `version: 32` to `SchemaUpgrades.steps` (`:873`, lowercase `steps`):
       - Idempotent guard: return early if `hasWorldDefaultExplicit && hasExplicitNsfw`.
       - Rebuild `campaigns` via `campaigns_v32` (explicit 33-column `INSERT INTO ... SELECT ...`, drop old `campaigns`, rename, recreate `idx_campaigns_updated_at`). No `PRAGMA foreign_keys` or `BEGIN`/`COMMIT` inside `apply(db)`.

8. **`src/store/SqliteStore.mjs`**
   - Update `InsertCampaignSql` (`:947-954`): add `world_default_explicit` right after `world_default` (32 columns total: `31` `?` placeholders + `1` literal `NULL` for `player_character_id`; `world_state_last_turn_seq` stays omitted using `DEFAULT 0`). Bind `worldDefaultExplicit ? 1 : 0` in `createCampaign` (`:1900`).
   - Update `UpdateCampaignSql` (`:983-991`): add `world_default_explicit = ?` right after `world_default = ?`, and bind `worldDefaultExplicit ? 1 : 0` in `updateCampaign` (`:2280-2308`).
   - Update `#mapCampaign`: expose `worldDefaultExplicit: Boolean(row.world_default_explicit)`.
   - Add `WorldDefaultExplicitKey: 'worldDefaultExplicit'` to `SqliteStore.Settings`, and add it to `WizardAllowedKeys`, `WizardCampaignFields`, and campaign patch/create allowed-key constants.
   - Update `UpdateCampaignWorldDefaultSql` (`:343`) to `'UPDATE campaigns SET world_default = ?, world_default_explicit = ?, updated_at = ? WHERE id = ?'`.
   - Update `CopyWorldDefaultsOptionKeys` (`:344`) to `Object.freeze(['worldDefault', 'worldDefaultExplicit'])` and `CopyWorldDefaultsOptionsMessage` (`:345`) to `'copyWorldDefaults options must be a plain object with only allowed keys: worldDefault, worldDefaultExplicit.'`.
   - Add `SelectWorldDefaultGlossaryRowsSql` (`SELECT id, world_default_heading, definition FROM glossary_entries WHERE campaign_id = ? AND world_default_heading IS NOT NULL`) and `UpdateGlossaryDefinitionSql` (`UPDATE glossary_entries SET definition = ?, updated_at = ? WHERE id = ? AND campaign_id = ?`).
   - Add helper `#resolveWorldDefaultExplicit(rawValue, worldDefault, contentCeiling)` called from BOTH `createCampaign` AND `createCampaignFromWizard` (or `updateCampaign` too — >= 2 callers so zero `single-caller-private` hits!):
     - If `rawValue !== undefined`: reject non-boolean with `TypeError('worldDefaultExplicit must be a boolean.')`.
     - If `rawValue === true && worldDefault === null`: throw `RangeError('worldDefaultExplicit requires a worldDefault set.')`.
     - If `rawValue === undefined`: return `worldDefault !== null && ContentCeiling.usesExplicitWorldDefaults(contentCeiling)`.
     - Return `rawValue`.
   - In `createCampaign(dto, options)`: resolve `worldDefaultExplicit`; when `copyWorldDefaults && worldDefault !== null`, pass `worldDefaultExplicit` to `#copyWorldDefaultHeadings` and default `streetLifePools` from `set.poolsFor(worldDefaultExplicit)`.
   - In `createCampaignFromWizard(payload)`: resolve `worldDefaultExplicit` via `#resolveWorldDefaultExplicit`; pass into `campaignDto`, `#copyWorldDefaultHeadings`, and default `streetLifePools` from `set.poolsFor(worldDefaultExplicit)`.
   - In `updateCampaign(campaignId, patch)`: handle `patch.worldDefaultExplicit` (`TypeError` if non-boolean); if `patch.worldDefault === null && patch.worldDefaultExplicit === undefined`, clear `worldDefaultExplicit` to `false`; if resulting `worldDefault === null && resultingWorldDefaultExplicit === true`, throw `RangeError`; persist `world_default_explicit` via `UpdateCampaignSql`.
   - In `copyWorldDefaults(campaignId, options = {})`:
     - Validate `options.worldDefaultExplicit` as boolean if provided (`TypeError`).
     - Resolve `useExplicit = options.worldDefaultExplicit !== undefined ? options.worldDefaultExplicit : campaign.worldDefaultExplicit`.
     - Persist `world_default` and `world_default_explicit` via `UpdateCampaignWorldDefaultSql` + `this.#bumpChangeSeq()` whenever either changes.
     - Copy missing headings via `set.headingsFor(useExplicit)` AND upgrade existing rows whose `world_default_heading` matches a heading in `set.headingsFor(useExplicit)` **if and only if**:
       - `oppositeHeading = set.headingByKey(heading.key, !useExplicit)` exists,
       - `oppositeHeading.variants.length === 0 && heading.variants.length === 0`,
       - `targetText !== oppositeText` (skipping unchanged base headings like `world`/`money`/`order`/`word`/`mending` so `updated` stays exact and idempotent!), AND
       - `row.definition === oppositeText` (preserving any user-edited definition untouched).
       Update `definition` via `UpdateGlossaryDefinitionSql` and increment `updated`. If `updated > 0` and no other change bumped `local_change_seq`, call `this.#bumpChangeSeq()`.
     - Copy/upgrade `streetLifePools` if `campaign.streetLifePools.length === 0` OR `WorldDefaults.poolsEqual(campaign.streetLifePools, set.poolsFor(!useExplicit))` OR (when switching from `campaign.worldDefault` to a new `setKey`, where `priorSet = this.#worldDefaults.setByKey(campaign.worldDefault)` exists) `WorldDefaults.poolsEqual(campaign.streetLifePools, priorSet.poolsFor(false)) || WorldDefaults.poolsEqual(campaign.streetLifePools, priorSet.poolsFor(true))`. Preserve user-customized pools untouched.
     - Return `{ copied, updated, skippedWorldDefaultHeadings, poolsCopied, campaign }`.
   - In `resetWorldDefaultEntry(campaignId, entryId, options = {})`: resolve heading via `set.headingByKey(entry.worldDefaultHeading, campaign.worldDefaultExplicit) ?? set.headingByKey(entry.worldDefaultHeading, !campaign.worldDefaultExplicit)`.

9. **`src/store/BuilderDraft.mjs`**
   - Add `'worldDefaultExplicit'` to `AllowedDraftKeys` and `BooleanDraftKeys`, and `worldDefaultExplicit: false` to `emptyDraft()`.

### Breaking tests & existing test updates (Task 1)
- `tests/catalog.test.mjs`: update & assert `recommended-models.json` `defaultSlots` equals Fork 1 Option A slots and validates cleanly.
- `tests/world-defaults.test.mjs`:
  - Update `:736-741` (`copyResult` shape now includes `updated: 0`) and `:814-825` (unedited stock pools now switch cleanly from Modern Day -> Fantasy -> Modern Day with `poolsCopied: 5` / `6`, plus explicit assertion that user-customized pools stay preserved with `poolsCopied: 0`).
  - Assert all 3 sets expose non-empty `explicitHeadings` and `explicitPools` with exact `(label, setting)` parity to `pools`.
  - Assert zero matches of `/\b(?:kid|kids|child|children|school|schools|teen|teens|teenager|teenagers|minor|minors|youth|youths|toddler|toddlers|baby|babies)\b/i` across all 112 explicit pool lines AND across every non-`intimacy` heading returned by `set.headingsFor(true)`.
  - Assert every `intimacy` heading explicitly states consenting-adults-only and no-children/no-minors guardrails.
  - Reject malformed `explicit` JSON (missing `explicit`, extra keys, variant-bearing explicit heading, overriding Fantasy `magic`, mismatched override `label`, mismatched explicit pool `(label, setting)` sequence) with `TypeError`/`RangeError`.
  - Verify `headingsFor(true/false)`, `poolsFor(true/false)`, `headingByKey('intimacy')`, and `WorldDefaults.poolsEqual`.
- `tests/rule-defaults.test.mjs`: update `SceneStyle.Defaults.explicit` & `SceneStyle.LegacyDefaults.explicit` assertions (`:75, 91, 298, 316`) and prove `CampaignProtocolCopy.styleTextsFrom` upgrades legacy stock explicit text to the new default while keeping genuinely custom text intact.
- `tests/store.test.mjs` & `tests/builder-drafts-store.test.mjs`:
  - Update `tests/store.test.mjs:2052-2053` (`Steps` `[1..32]`), `:2975-2976` (`EXPECTED_SPEC_DEFAULTS[SceneStyle.Explicit]`), `:12228-12233` (`ExpectedContentCeilingLabels` adding `ExplicitNsfw`), `:14757-14758, 15061` (`user_version = 33` / `(32)`), and `:15614-15648, 15793` (`ExpectedCampaignColumns` inserting `'world_default_explicit'` after `'world_default'`).
  - Add Schema Step 32 upgrade test from v31 (33 columns, FKs intact, idempotent re-run, rejects `user_version = 33`).
  - Test `ContentCeiling.ExplicitNsfw` label/allowsExplicit/usesExplicitWorldDefaults + DB persistence.
  - Test `createCampaign`, `createCampaignFromWizard`, and `updateCampaign` with `worldDefaultExplicit` (auto-default `true` for `explicit_open`/`explicit_nsfw`, `false` for `sensual`/`explicit`, `updateCampaign` persisting toggle and clearing to `false` when `worldDefault: null`, `TypeError` on non-boolean, `RangeError` on `worldDefaultExplicit: true` with `worldDefault: null`).
  - Test `copyWorldDefaults`: switching a vanilla Modern Day campaign to `{ worldDefault: 'modern_day', worldDefaultExplicit: true }` inserts `Intimacy` (`copied: 1`), upgrades unedited `The day`/`Strangers`/`What draws eyes` (`updated: 3`) and unedited vanilla pools (`poolsCopied: 6`), is idempotent on repeat call (`copied: 0, updated: 0, poolsCopied: 0`), bumps `local_change_seq` even when only `updated > 0`, and leaves user-edited `Strangers` definition and user-customized pools untouched.
  - Test `resetWorldDefaultEntry`: resets `Intimacy`, `Strangers`, `What draws eyes`, `The day` to explicit text when `worldDefaultExplicit: true`, and still succeeds on `Intimacy` after `worldDefaultExplicit` is unchecked.
  - Test `BuilderDraft` accepts/validates boolean `worldDefaultExplicit` and rejects non-boolean with `TypeError`.
- Update pinned schema version `31` -> `32` across all 12 suites (`tests/store.test.mjs`, `tests/builder-drafts-store.test.mjs`, `tests/scene-images-store.test.mjs`, `tests/story-drive-stage4-core.test.mjs`, `tests/solo-store.test.mjs`, `tests/relational-knowledge.test.mjs`, `tests/flashback-store.test.mjs`, `tests/world-state-store.test.mjs`, `tests/stage5-hooks-lorebook-core.test.mjs`, `tests/library-store.test.mjs`, `tests/world-defaults.test.mjs`, `tests/relationship-tree-store.test.mjs`) and update hardcoded `recommended-models.json` default-slot assertions in `tests/zeta-plot-import.test.mjs:1373,1607`, `tests/http.test.mjs:2516`, and `tests/ui.test.mjs:3404-3610`.

---

## Task 2 — Filter-Safe Active Explicit Engine & Scenario Generator

### Exact files & changes

1. **`src/engine/ContentGuidance.mjs`**
   - Add `Settings.ProseCeilingRules[ContentCeiling.ExplicitNsfw]` and `Settings.DirectorCeilingRules[ContentCeiling.ExplicitNsfw]` verbatim from Spec Section 4.3.1 (consenting-adults-only, zero-minors guardrail, concrete un-euphemistic erotica directive, no jailbreak wording, no raw profanity in system prompts, preserving `ProseFramingLine`, `LogicFramingLine`, and non-explicit retry lines).

2. **`src/engine/Director.mjs`**
   - Add `Settings.ExplicitNsfwStyleDescription` verbatim from Spec Section 4.3.2.
   - At `:1136-1142` (`styleLines` builder), select `ExplicitNsfwStyleDescription` when `campaign.contentCeiling === ContentCeiling.ExplicitNsfw && styleName === SceneStyle.Explicit`, `ExplicitOpenStyleDescription` for `ExplicitOpen`, and `StyleDescriptions[styleName]` otherwise.

3. **`src/engine/SceneWants.mjs`**
   - Import `ContentCeiling` from `'../store/enums/ContentCeiling.mjs'`.
   - Fix `@param {{...}} [options]` brackets and `@throws {TypeError | RangeError}` in `build(options = {})` JSDoc (`:25-27`).
   - Validate `options` with strict plain-object prototype check (`Object.prototype` / `null`) + `Reflect.ownKeys(options)` against `AllowedOptionKeys: Object.freeze(['characters', 'preState', 'entriesByCharacterId', 'playerCharacterId', 'contentCeiling'])` (`TypeError` on unknown/symbol keys).
   - Accept optional `contentCeiling = null`; validate `contentCeiling === null` or string (`TypeError`) and `ContentCeiling.isValid(contentCeiling)` (`RangeError`).
   - Include `preferenceLines` when `(preState.pinnedStyle ?? preState.style) === SceneStyle.Explicit` OR `(contentCeiling === ContentCeiling.ExplicitNsfw && (preState.pinnedStyle ?? null) === null && preState.style === SceneStyle.None)`.

4. **`src/engine/TurnEngine.mjs`**
   - At `:5974` (`SceneWants.build` call): pass `contentCeiling`.
   - At `:6596-6601` (`playTurn` / `regenerateLastTurn`): when `contentCeiling === ContentCeiling.ExplicitNsfw && carriedPin === null && effectiveStyle === SceneStyle.None`, promote `effectiveStyle = SceneStyle.Explicit`.
   - At `:1131-1135` (`regenerateSingleBeat`): read `const pinnedStyle = nextState.pinnedStyle ?? null;`; when `contentCeiling === ContentCeiling.ExplicitNsfw && pinnedStyle === null && effectiveStyle === SceneStyle.None`, promote `effectiveStyle = SceneStyle.Explicit`.

5. **`src/generator/CampaignGeneratorService.mjs`**
   - Add `ExplicitNsfwStyleNotesGuidance` to frozen `CampaignGeneratorService.Settings` (zero inline magic prompt strings).
   - In `generateScenario` (`:296-304`): when `contentCeiling === ContentCeiling.ExplicitNsfw`, append `settings.ExplicitNsfwStyleNotesGuidance` to `systemPrompt`.

### Breaking tests (Task 2)
- `tests/solo-engine.test.mjs`:
  - Real-shape *Freeuse World V2* Turn `#2` regression fixture (`freeuse-world-v2-d47a3582.jsonl` payload): with `contentCeiling: 'explicit_nsfw'` and Director omitting `<style>`, assert `nextState.style === 'explicit'`, Composer receives `SceneStyle.Defaults.explicit` (NOT `SceneStyle.PlainText`), Director + Composer both receive `Explicit / NSFW` active guidance + consenting-adults/no-minors guardrail, and `explicit` adult pool strokes are dealt cleanly; verify rollback (`deleteLastTurnPair`) & full `regenerateLastTurn` preserve behavior.
  - Assert purposeful non-`none` Director style (`combat`, `tension`) and player-pinned `'none'` (`pinnedStyle: 'none'`) are NOT promoted to `'explicit'` on `explicit_nsfw`.
  - Assert `explicit_open` does NOT auto-promote omitted `<style>` (`none` stays `none`).
- `tests/engine.test.mjs`:
  - Ensemble `explicit_nsfw` test: Director receives `ExplicitNsfw` guidance + `ExplicitNsfwStyleDescription` + `<intimate_preferences>` from `SceneWants.build` even on Turn 1 when `preState.style === 'none'` and `pinnedStyle === null`; Narrator and `CharacterBrain` both receive `ProseCeilingRules[ExplicitNsfw]`; `SceneWants.build` rejects unknown/symbol option keys with `TypeError` and invalid `contentCeiling` with `RangeError`.
- `tests/beat-regenerate.test.mjs`:
  - Single-beat regenerate on `explicit_nsfw` promotes unpinned `style: 'none'` -> `explicit` style sheet, AND preserves `pinnedStyle: 'none'` as `PlainText` without clobbering.
- `tests/generator.test.mjs`:
  - `generateScenario` with `contentCeiling: 'explicit_nsfw'` includes the active un-euphemistic adult-fiction `<style_notes>` cue and consenting-adults guardrail; `explicit_open` and `sensual` do not emit the `explicit_nsfw`-only line.

---

## Task 3 — HTTP API, Frontend UI, and Post-Code Live SQLite Update

### Exact files & changes

1. **`src/http/Router.mjs`**
   - Add `SqliteStore.Settings.WorldDefaultExplicitKey` (`'worldDefaultExplicit'`) to `Router.#Solo.CampaignCreateKeys` (`:310-341`, checked on `POST /api/campaigns` at `:2225-2229`).
   - Update `Router.#Solo.CopyWorldDefaultsKeys` (`:274`) to `Object.freeze(['worldDefault', 'worldDefaultExplicit'])`.
   - At `:4985-4991` (`POST /api/campaigns/:id/world-defaults`): build `copyOptions` forwarding both `worldDefault` and `worldDefaultExplicit` when defined; reject unknown keys with `400`.
   - Verify `PATCH /api/campaigns/:id`, `POST /api/campaigns/from-wizard`, `POST /api/generator/scenario`, and `GET /api/protocol/world-defaults` accept/return `contentCeiling: 'explicit_nsfw'`, `worldDefaultExplicit`, `explicitHeadings`, and `explicitPools`.

2. **`public/api.mjs`**
   - Update `WorldsApi.#OptionValidation.CopyWorldDefaultsKeys` (`:150`) to `Object.freeze(['worldDefault', 'worldDefaultExplicit', 'signal'])`.
   - In `copyWorldDefaults(campaignId, options = {})` (`:1736`): validate `typeof worldDefaultExplicit === 'boolean'` when defined (`TypeError`), include `worldDefaultExplicit` in the request body when defined, and update JSDoc on `createCampaign`, `createCampaignFromWizard`, `updateCampaign`, `copyWorldDefaults`.

3. **`public/components/WorldDefaultChoices.mjs`**
   - `headingOptions(sets)`: deduplicate across both `worldSet.headings` and `worldSet.explicitHeadings` (guarding `Array.isArray`).
   - `setHeading(sets, setKey, headingKey, useExplicit = false)`: when `useExplicit`, check `explicitHeadings` then `headings`; when `!useExplicit`, check `headings` then fall back to `explicitHeadings` (so `World default: Intimacy` keeps **Reset to default** even if unchecked).
   - `variantOptions(heading)`: guard `Array.isArray(heading?.variants) ? heading.variants : []`.
   - Add `poolsFor(sets, setKey, useExplicit = false)`: return `useExplicit ? (set?.explicitPools ?? []) : (set?.pools ?? [])`.
   - Add `poolsMatchStock(sets, setKey, draftPools, useExplicit)`: accept BOTH `{ linesText: string }` (as stored in `CampaignEditorView.#poolsToDraft`) AND `{ lines: string[] }`, splitting `linesText` on `/\r?\n/`, trimming, and filtering empty lines before comparing label, setting, and line sequence against `poolsFor(sets, setKey, useExplicit)`.

4. **`public/components/BuilderDraftState.mjs` & `public/components/BuilderScenarioSection.mjs`**
   - `BuilderDraftState`:
     - Add `ExplicitNsfw: 'explicit_nsfw'` to `ContentCeiling` and `{ value: 'explicit_nsfw', label: 'Explicit / NSFW' }` to `ContentCeilingOptions`.
     - Add `static usesExplicitWorldDefaults(ceiling)` (`explicit_open` or `explicit_nsfw`).
     - Add `worldDefaultExplicit: false` to default draft; forward `worldDefaultExplicit: raw.worldDefaultExplicit` in `fromLegacyDraft`; in `normalizeDraft`, default `raw.worldDefaultExplicit === undefined` to `base.worldDefault !== '' && BuilderDraftState.usesExplicitWorldDefaults(base.scenario.contentCeiling)` (for omitted-key raw/legacy drafts).
     - In `toWizardPayload`: emit `payload.worldDefaultExplicit = Boolean(draft.worldDefaultExplicit)` when `draft.worldDefault` is non-empty.
   - `BuilderScenarioSection`:
     - Track `#worldDefaultExplicitManual = false` and `#lastDraft = null`; reset `#worldDefaultExplicitManual = false` whenever `this.#lastDraft !== draft` in `render(...)` as well as in `close()`.
     - Render checkbox `Include explicit world defaults (consenting adults only)` when `draft.worldDefault !== ''`, positioned directly below `World default` select and **above** variant selects (disabled while busy).
     - Auto-sync: on `contentCeiling` change (`:585-588`), when `!this.#worldDefaultExplicitManual` and `draft.worldDefault !== ''`, set `draft.worldDefaultExplicit = BuilderDraftState.usesExplicitWorldDefaults(nextVal)` AND call `this.#onRerender(cfg.Ids.ContentCeiling)` so the checkbox updates in DOM. On `worldDefault` change to `''`, reset `draft.worldDefaultExplicit = false` and `#worldDefaultExplicitManual = false`; on change to a non-empty set, initialize `draft.worldDefaultExplicit = BuilderDraftState.usesExplicitWorldDefaults(draft.scenario.contentCeiling)` unless manually overridden.

5. **`public/components/CampaignEditorView.mjs`**
   - Add `ExplicitNsfw: 'explicit_nsfw'` (`Explicit / NSFW`) to `#ContentCeiling` and `#ContentCeilingOptions`, plus `usesExplicitWorldDefaults` helper.
   - Track `worldDefaultExplicit` in `state.values`, `state.baseline.values`, `state.storedWorldDefaultExplicit`, `#ScalarValueKeys`, and `state.worldDefaultExplicitManual = false`.
   - Render checkbox `Include explicit world defaults (consenting adults only)` when `state.values.worldDefault !== ''`, placed **above** `Copy defaults` (Edit mode) and **above** variant selects (Create mode), disabled while busy.
   - Remove `#findWorldDefaultPools` (`:2931-2946`) and replace all call sites (`:1488, :1554, :1786, :1810`) with `WorldDefaultChoices.poolsFor(...)` so zero `single-caller-private` hits occur.
   - Add helper `#maybeSwapStockPools(state, { previousSetKey, previousExplicit, nextSetKey, nextExplicit })`: when `!state.poolsCustomized` and (`state.streetLifePools.length === 0` OR `WorldDefaultChoices.poolsMatchStock(state.worldDefaultSets, previousSetKey, state.streetLifePools, previousExplicit)`), replace `state.streetLifePools` with `CampaignEditorView.#poolsToDraft(WorldDefaultChoices.poolsFor(state.worldDefaultSets, nextSetKey, nextExplicit))`.
   - Wire `#maybeSwapStockPools` on:
     - `worldDefault` `onChange` (`:1483`): capture `previousSetKey` & `previousExplicit`; if `nextValue === ''`, reset `state.values.worldDefaultExplicit = false`, `state.worldDefaultExplicitManual = false`, and clear uncustomized stock pools; else if `!state.worldDefaultExplicitManual`, initialize `state.values.worldDefaultExplicit = usesExplicitWorldDefaults(state.values.contentCeiling)` before calling `#maybeSwapStockPools`.
     - `worldDefaultExplicit` checkbox `onChange`: set `state.worldDefaultExplicitManual = true` and call `#maybeSwapStockPools`.
     - `contentCeiling` `onChange`: when `!state.worldDefaultExplicitManual && state.values.worldDefault !== ''`, update `state.values.worldDefaultExplicit = usesExplicitWorldDefaults(nextValue)` and call `#maybeSwapStockPools`.
   - Update **Reset street life pools** button (`:1786-1818`) to use `WorldDefaultChoices.poolsFor(state.worldDefaultSets, state.values.worldDefault, state.values.worldDefaultExplicit)`.
   - Update `onCopyWorldDefaults` call (`:1540`) to `this.#onCopyWorldDefaults(state.campaign.id, { worldDefault: requestedWorldDefault, worldDefaultExplicit: requestedWorldDefaultExplicit })`; on success, sync `state.storedWorldDefault`, `state.baseline.values.worldDefault`, `state.storedWorldDefaultExplicit`, `state.baseline.values.worldDefaultExplicit`, and refresh `state.streetLifePools` / `state.baseline.streetLifePools` when `poolsCopied > 0`; show updated count in notice when `updated > 0`.
   - Save payload (`:2765-2795`): Create emits `worldDefaultExplicit` when `worldDefault !== ''`; Edit emits `worldDefaultExplicit` when `worldDefault !== ''` and changed vs `state.storedWorldDefaultExplicit`.

6. **`public/components/InspectorDrawer.mjs`, `public/components/GlossaryTab.mjs`, `public/app.mjs`**
   - `InspectorDrawer.mjs:1756`: pass `worldDefaultExplicit: Boolean(campaign?.worldDefaultExplicit)` to `GlossaryTab.setCampaign(...)`.
   - `GlossaryTab.mjs`: store `#worldDefaultExplicit = false`, accept `worldDefaultExplicit = false` in `setCampaign`, re-render (`this.#requestRender()`) on same-campaign early return (`:1368`) whenever `this.#worldDefault` or `this.#worldDefaultExplicit` changed, and pass `this.#worldDefaultExplicit` to `WorldDefaultChoices.setHeading(...)` at `:3027`.
   - `app.mjs:905-907`: update `onCopyWorldDefaults` to `(campaignId, copyOptions = {})`, forwarding `{ worldDefault, worldDefaultExplicit }` to `this.#api.copyWorldDefaults(campaignId, copyOptions)`.

### Breaking tests & existing test updates (Task 3)
- `tests/http.test.mjs`:
  - `GET /api/protocol/world-defaults` returns `explicitHeadings` & `explicitPools`.
  - `POST /api/campaigns`, `PATCH /api/campaigns/:id`, `POST /api/campaigns/from-wizard`, `POST /api/generator/scenario`, and `POST /api/campaigns/:id/world-defaults` accept and persist `contentCeiling: 'explicit_nsfw'` and `worldDefaultExplicit: true/false`, reject non-boolean / unknown keys / `worldDefaultExplicit: true` without `worldDefault` with `400`, and verify `Copy defaults` upgrades unedited vanilla headings & pools in place while leaving edited ones untouched.
- `tests/builder-ui.test.mjs`:
  - `Explicit / NSFW` `<option>` asserts both `option.value === 'explicit_nsfw'` and `option.textContent === 'Explicit / NSFW'`, disabled during busy states.
  - `Include explicit world defaults (consenting adults only)` checkbox appears above variant selects when a world default is selected, auto-syncs and re-renders DOM on ceiling change (including clearing when switching down to `explicit` [player-led] or clearing `worldDefault` to `''`), resets manual override when switching drafts, respects manual toggle override, round-trips through `BuilderDraftState` (including omitted-key legacy draft default), and emits `worldDefaultExplicit` in wizard payload.
- `tests/ui.test.mjs`:
  - Update existing 4 test sites (`:31100-31105, 31541-31544` 5th ceiling label; `:51013, 51126-51133, 51165, 51241` and `:56111-56114, 56155` new `{ worldDefault, worldDefaultExplicit }` signature).
  - Add new tests for `CampaignEditorView` (`Explicit / NSFW` option `value`+`textContent`, checkbox placement above `Copy defaults` / variant selects, busy-state disabled, safe stock-pool swap on `worldDefault` init / ceiling auto-sync / checkbox toggle without clobbering customized pools, **Reset street life pools** using explicit pools, `Copy defaults` baseline dirty-state sync, Edit `PATCH` emission) and `GlossaryTab` (`World default: Intimacy` badge + **Reset to default** both checked and unchecked, plus same-campaign `setCampaign` re-render).

### Post-Task-3 Live `local/worlds.sqlite` Update (Operator-Approved)
Once Tasks 1–3 land and Schema Step 32 applies cleanly to `local/worlds.sqlite`:
1. Update `settings` (`key = 'models'`) to the Fork 1 Option A slot map.
2. Update *Freeuse World V2* (`d47a3582-356a-4bed-876b-47889c3b565a`): `models_json`, `content_ceiling = 'explicit_nsfw'`, `world_default_explicit = 1`, explicit Modern Day `The day`/`Strangers`/`What draws eyes` updates + `World default: Intimacy` insert guarded by `WHERE NOT EXISTS`, explicit Modern Day `street_life_pools_json`, and cleared `dealtStreetLife`/`ambienceDeck`/`lastTurnAmbience` in `scene_state_json`.
3. Replace any remaining `openai/*` slot values in other campaigns' `models_json` with the matching Fork 1 Option A slot model.
4. Bump `sync_meta.local_change_seq = local_change_seq + 1`.

---

## Corrections After Adversarial Plan Review (`Gemini Carbon (High)`, 2026-12-28)

All 17 findings from the mandatory adversarial plan review were folded into Draft 2:
- **Blocker 1:** Added `world_default_explicit = ?` to `UpdateCampaignSql` and `updateCampaign` `.run(...)`; fixed `InsertCampaignSql` column count to 32 (`31` `?` + `1` literal `NULL`).
- **Blocker 2:** Guarded `SqliteStore.copyWorldDefaults` opposite-mode heading upgrade with `oppositeHeading !== null && targetText !== oppositeText && row.definition === oppositeText` (idempotent `updated` count) and `this.#bumpChangeSeq()` when `updated > 0`.
- **Blocker 3:** Added all 6 Task-1 breaking test updates (`tests/world-defaults.test.mjs:736-741, 814-825`; `tests/store.test.mjs:12228-12233, 2975-2976, 15614-15648, 2052-2053, 14757-14758`).
- **Blocker 4:** Added `'worldDefaultExplicit'` to `Router.#Solo.CampaignCreateKeys` and `WorldsApi.#OptionValidation.CopyWorldDefaultsKeys` (with boolean `TypeError` check).
- **Medium 5:** Specified `WorldDefaultChoices.poolsMatchStock` accepts both `linesText: string` and `lines: string[]`.
- **Medium 6:** Added `worldDefaultExplicit` auto-init inside `CampaignEditorView` `worldDefault` `onChange` before `#maybeSwapStockPools`.
- **Medium 7:** Added `this.#onRerender(cfg.Ids.ContentCeiling)` on `BuilderScenarioSection` `contentCeiling` `onChange` and `#lastDraft` reset on draft switch.
- **Medium 8:** Listed all 4 existing `tests/ui.test.mjs` assertions impacted by the 5th ceiling option and new `onCopyWorldDefaults` object signature.
- **Lows 9–17:** Removed `#findWorldDefaultPools` to avoid `single-caller-private`; required >=2 callers for `#resolveWorldDefaultExplicit`; added `[options]` JSDoc + `Reflect.ownKeys` to `SceneWants.build`; moved generator prompt string to frozen `Settings`; corrected `SchemaUpgrades.steps` / `Director.mjs:1136-1142` citations; added same-campaign re-render in `GlossaryTab.setCampaign`; clarified `normalizeDraft` omitted-key default; updated `CopyWorldDefaultsOptionsMessage`; added `WHERE NOT EXISTS` + `sync_meta.local_change_seq` bump to post-Task-3 SQLite update.

---

## Task 1 Adversarial Code Review & Fix Round 1 Proposal (`Gemini Carbon (High)`, 2026-12-28)

Task 1 passed `audit-js-diff.mjs` (0 hits across 31 files) and 19/19 bounded serial test suites, then underwent adversarial code review (`Gemini Carbon (High)`). All 3 findings were verified directly against the code:

- **H1 (`src/store/SqliteStore.mjs:8606-8630, 12858-12913`):** `copyWorldDefaults` / `#copyWorldDefaultHeadings` only check stock headings on the target set (`!useExplicit`) and stock pools on `priorSet` when `setKey !== campaign.worldDefault`. Switching sets into explicit mode (`modern_day` -> `fantasy` + `worldDefaultExplicit: true`), or saving `updateCampaign({ worldDefault: 'fantasy', worldDefaultExplicit: true })` then calling `copyWorldDefaults(id)`, leaves unedited Modern Day vanilla headings (`The day` with `"school"`, `Strangers`, `What draws eyes`) and/or unedited kid/school-bus pools active. **Fix:** detect unedited stock pools across all sets (`poolsFor(false)` / `poolsFor(true)`) in `this.#worldDefaults.list()` and unedited non-variant stock headings across all sets in `this.#worldDefaults.list()` while preserving variant headings and user edits.
- **M1 (`src/store/SqliteStore.mjs:8631-8640, 10837-10864`):** Upgrading pools from vanilla to explicit on the same set keeps `(label, setting)` identical (`Suburb` / `outdoors`), so `#clearMismatchedSceneAmbience` leaves stale vanilla `dealtStreetLife`, `ambienceDeck`, and `lastTurnAmbience` (including `"kids weaving past on bikes"`) in `campaign.sceneState` (and `flashback.suspendedScene`). **Fix:** whenever `copyWorldDefaults` replaces `streetLifePools`, clear `dealtStreetLife`, `ambienceDeck`, and `lastTurnAmbience` to `EmptyFrozenArray` on `sceneState` and `flashback.suspendedScene` alongside `#clearMismatchedCampaignSceneState`.
- **CL1 (`tests/http.test.mjs:2516`, `tests/ui.test.mjs:3403-3404, 3471, 3577-3578, 3609`):** Inline `'x-ai/grok-4.7'` and `'deepseek/deepseek-v4.1-flash-1214'` literals on 7 touched test lines. **Fix:** extract to frozen test constants.

Status: **Fix Round 1 Complete & Task 1 Commit-ready (2026-12-28)** — `audit-js-diff.mjs` 0 hits; serial suites green (`world-defaults` 14/14, `store` 220/220, `http` 171/171, `ui` 657/657, plus all 15 sibling suites from the Task 1 run); scoped `Gemini Carbon (High)` re-review clean (`0H / 0M / 0L / 0N / 0 CL`). Awaiting operator commit before Task 2.

---

## Task 2 Adversarial Code Review & Fix Round 1 Proposal (`Gemini Carbon (High)`, 2026-12-28)

Task 2 passed `audit-js-diff.mjs` (0 hits) and 7/7 serial suites (`solo-engine` 96/96, `engine` 589/589, `beat-regenerate` 15/15, `generator` 18/18, `stage5-hooks-lorebook-engine` 8/8, `book-pass` 19/19, `http` 171/171). Adversarial review returned `0H / 3M / 1L / 1N / 0 CL` (all 3 Mediums confirmed on code):

- **M1 (`src/engine/ContentGuidance.mjs:89-115`, `src/engine/TurnEngine.mjs:3708-3715, 4131-4161, 4356-4385, 4886-4980`):** On `nonExplicitRetry: true` refusal fallback under `explicit_nsfw`, `ContentGuidance` still emits `"do not fade to black"` / `"Actively select <style>explicit</style>"` right above `ProseNonExplicitRetryLine` / `LogicNonExplicitRetryLine`, and `TurnEngine` still passes auto-promoted `SceneStyle.Defaults.explicit` + explicit `styleRuleLines` into `[Stage note]`. **Fix:** on `nonExplicitRetry: true` under `explicit_nsfw`, downgrade `ContentGuidance` ceiling rules to `ContentCeiling.FadeToBlack` and downgrade `SceneStyle.Explicit` `styleText`/`styleRuleLines` in `TurnEngine` to `SceneStyle.Emotional`.
- **M2 (`src/engine/TurnEngine.mjs:750-805, 1051, 1133-1143, 6606-6617`):** Player-set `pinnedStyle` from Play Inspector (`PATCH /api/campaigns/:id`) is wiped on `regenerateLastTurn` when `sceneChanged === true` (`inspectorEditedFields` omits `pinnedStyle`), and ignored on `regenerateBeat` because it reads stale `assistantTurn.sceneStateAfter.pinnedStyle` instead of live `campaign.sceneState.pinnedStyle` when on the same scene. **Fix:** track `pinnedStyle` in `inspectorEditedFields` on `regenerateLastTurn`, and honor live `campaign.sceneState.pinnedStyle` on `regenerateBeat` when `campaign.sceneState.sceneNumber === nextState.sceneNumber`.
- **M3 (`src/engine/TurnEngine.mjs:5893-5926, 5983-5989`):** Relocating player `[Location]` header resets `sceneNumber`/ambience/facts on `effectivePreState` but leaves prior scene's `style`/`pinnedStyle`, suppressing `<intimate_preferences>` from `SceneWants.build` on Turn 1 of the new scene under `explicit_nsfw`. **Fix:** reset `style: SceneStyle.None` and `pinnedStyle: null` when `headerLocationChanged` is `true`.
- **Folded L1 / N1 (cheap):** Default `preState.style ?? SceneStyle.None` in `SceneWants.mjs:120`; log `style: effectiveStyle` in `regenerateBeat` `loggedScene` (`TurnEngine.mjs:1197`); add `pinnedStyle: 'none'` -> `<scene changed="yes">` assertion in `tests/solo-engine.test.mjs`.

Status: **Task 2 Fix Round 2 Complete & Task 2 Commit-ready (2026-12-28)** — `R1-M1`, `R1-L1`, and `R1-N1` closed (`audit-js-diff.mjs` 0 hits; `beat-regenerate` 16/16, `solo-engine` 98/98, `generator` 18/18, `stage5-hooks-lorebook-engine` 8/8, `book-pass` 19/19, `http` 171/171, `engine` 590/591 with 4/4 `Explicit / NSFW` green and sole flake the pre-existing untouched `ReplyStreamSplitter` 150ms timing test at `:9181`); scoped `Gemini Carbon (High)` re-review clean (`0H / 0M / 0L / 0N / 0 CL`). Committed (`5b94ea4`).

---

## Task 3 Adversarial Code Review & Fix Round 1 Proposal (`Gemini Neon (High)` fallback after `Gemini Carbon (High)` 429, 2026-12-28)

Task 3 passed `audit-js-diff.mjs` (0 hits across 17 files) and all Task 3 serial tests (`http` 172/172, `flashback-ui` 13/13, `beat-regenerate-ui` 4/4, plus all Task 3 assertions in `ui.test.mjs` and `builder-ui.test.mjs`). `Gemini Carbon (High)` returned `429 RESOURCE_EXHAUSTED`, so review fell back to `Gemini Neon (High)` (`0H / 1M / 1L / 1N / 0 CL`; M1 and L1 confirmed on code):

- **M1 (`public/components/CampaignEditorView.mjs:1005-1016, 2891-2917`):** `#maybeSwapStockPools` only checks `poolsMatchStock(sets, previousSetKey, pools, previousExplicit)` instead of matching any unedited stock pool across all sets and both modes (`false`/`true`), AND `loadWorldDefaults().then(...)` does not reconcile pools if `contentCeiling` or `worldDefault` changed before sets finished loading. **Fix:** check all sets + both modes in `#maybeSwapStockPools`, and invoke `#maybeSwapStockPools` inside `loadWorldDefaults().then(...)` when `!state.poolsCustomized && state.values.worldDefault !== '' && (state.values.worldDefaultExplicit !== state.storedWorldDefaultExplicit || state.values.worldDefault !== state.storedWorldDefault)`.
- **L1 (`public/components/WorldDefaultChoices.mjs:143-153`, folded):** Return `false` in `poolsMatchStock` when `stockPools.length === 0`.
- **N1 (`tests/ui.test.mjs`, folded):** Add explicit assertions for clearing `worldDefault` to `''` and `hasUnsavedChanges() === false` after `Copy defaults` when only `worldDefaultExplicit` changed.

Status: **Task 3 Fix Round 1 Complete & Task 3 Commit-ready (2026-12-28)** — `M1`, `L1`, and `N1` closed (`audit-js-diff.mjs` 0 hits across 17 files; `ui` 671/671, `http` 172/172, `flashback-ui` 13/13, `beat-regenerate-ui` 4/4; scoped `Gemini Neon (High)` re-review [after `Gemini Carbon (High)` 429] clean `0H / 0M / 0L / 0N / 0 CL`). Live browser check against a fresh temp DB deferred to operator playtest (`server.mjs` has no DB-path env override without inline bootstrap). Live `local/worlds.sqlite` model defaults, `openai/*` campaign replacement (`0` remaining), and *Freeuse World V2* `content_ceiling = 'explicit_nsfw'` applied with operator approval (2026-12-28, `PRAGMA foreign_key_check` clean).
- **R1-M1 (`src/engine/TurnEngine.mjs:1612, 1647`):** `regenerateBeat` still emits and returns stale `sceneState: nextState` (`assistantTurn.sceneStateAfter`) instead of the resolved `{ style: effectiveStyle, pinnedStyle }`, reverting the Play UI / Inspector pin dropdown on SSE `committed`/`done`. **Fix:** construct `effectiveSceneState = Object.freeze({ ...(liveSameScene ? campaign.sceneState : nextState), style: effectiveStyle, pinnedStyle })` and emit/return `sceneState: effectiveSceneState` at `:1612` and `:1647`.
- **R1-L1 (`src/engine/TurnEngine.mjs:5985`, folded):** Guard `headerLocationChanged` `pinnedStyle` reset with `&& !inspectorEditedFields?.pinnedStyle` to match `:6675`.
- **R1-N1 (`tests/beat-regenerate.test.mjs:2217-2226`, folded):** Move `try {` immediately after `mkdtempSync`.
