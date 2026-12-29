# Plan: Explicit Flow, ReplyLength-Scaled Beats, and Scene-Style Craft Rules (`GF-69`)

Spec: [2026-12-29-explicit-flow-turn-size-and-craft-design.md](file:///var/www/demo_stuff/universe/worlds/docs/superpowers/specs/2026-12-29-explicit-flow-turn-size-and-craft-design.md) (Draft 2, approved 2026-12-29).
Base commit: `ca18f7e`.
Status: Approved by operator 2026-12-29; Task 1 Done (`982c75f`), Task 2 Commit-ready (Fix Round 1 clean `0H / 0M / 0L / 0N / 0 CL`).

Two self-contained tasks (one task per commit). All tests use isolated temp/in-memory SQLite DBs only; zero live DB access.

---

## Task 1 — Engine Prompt & Pacing Layer (`ProseGuidance`, `ToneBlock`, `ContentGuidance`, `Director`, `Narrator`, `CharacterBrain`, `TurnEngine`)

### Files to edit
1. `src/engine/ProseGuidance.mjs`
2. `src/engine/ToneBlock.mjs`
3. `src/engine/ContentGuidance.mjs`
4. `src/engine/Director.mjs`
5. `src/engine/Narrator.mjs`
6. `src/engine/CharacterBrain.mjs`
7. `src/engine/TurnEngine.mjs`
8. `tests/engine.test.mjs`
9. `tests/solo-engine.test.mjs`
10. `tests/refusal-routing.test.mjs`
11. `tests/beat-regenerate.test.mjs`

### Exact signatures, constants, and values

1. **`src/engine/ProseGuidance.mjs`:**
   - Add to `ProseGuidance.Settings`:
     - `BeatSpanKey: 'beatSpan'`
     - `SoloBeatSpans`:
       - `[ReplyLength.Compact]`: `'a short paragraph'`
       - `[ReplyLength.Standard]`: `'a short paragraph or two'`
       - `[ReplyLength.Detailed]`: `'two to three full paragraphs'`
       - `[ReplyLength.Novelistic]`: `'three to four rich paragraphs'`
     - `EnsembleNarratorWithCastBeatSpans`:
       - `[ReplyLength.Compact]`: `'a short paragraph'`
       - `[ReplyLength.Standard]`: `'a short paragraph'`
       - `[ReplyLength.Detailed]`: `'a paragraph'`
       - `[ReplyLength.Novelistic]`: `'a short paragraph or two'`
     - `CharacterBrainBeatSpans`:
       - `OneSpeaker`: `{ [Compact]: 'a short paragraph', [Standard]: 'a short paragraph', [Detailed]: 'one to two full paragraphs', [Novelistic]: 'two to three rich paragraphs' }`
       - `TwoSpeakers`: `{ [Compact]: 'a short paragraph', [Standard]: 'a short paragraph', [Detailed]: 'a full paragraph', [Novelistic]: 'one to two paragraphs' }`
       - `ThreePlusSpeakers`: `{ [Compact]: 'a short paragraph', [Standard]: 'a short paragraph', [Detailed]: 'a crisp paragraph', [Novelistic]: 'a full paragraph' }`
   - Remove unused `NarratorSpans` from `ProseGuidance.Settings`.
   - Update templates:
     - `SoloSizeLines[TurnSize.Beat]`: `'Turn size — beat: write {named} and let the place move once, in {span} of {voice} prose, and {stop}.{tail}'`
     - `CharacterSizeLines[TurnSize.Beat]`: `'Turn size — beat: give {name}\'s answer or reaction{aside} and one thing of {name}\'s own—a move, a remark, a look—in {span} of {voice} prose, and {stop}.'`
     - Leave `Answer` and `Scene` templates unchanged.
   - Update size option keys:
     - `NarratorSizeKeys`: `Object.freeze(['size', 'isSolo', 'continueScene', 'includePlayer', 'hasIntent', 'voice', 'beatSpan', 'target', 'playerShort'])`
     - `NarratorSizeFlags`: `Object.freeze(['isSolo', 'continueScene', 'includePlayer', 'hasIntent'])`
     - `CharacterSizeKeys`: `Object.freeze(['size', 'hasIntent', 'characterName', 'voice', 'beatSpan', 'target'])`
   - In `#requireSizeOptions(options, allowedKeys, flagKeys)`:
     - Keep `ProseGuidance.#requirePlainObject(options, settings.SizeOptionsObjectError)` (maintaining 2 callers: `resolve` + `#requireSizeOptions`).
     - Iterate `Reflect.ownKeys(options)` instead of `Object.keys(options)` so symbol keys throw `new TypeError(\`${settings.UnknownSizeOptionError}${String(key)}\`)`.
     - Validate `key === settings.BeatSpanKey` with `ArgumentCheck.requireNonEmptyString(options[key], key)` (other string keys keep `ArgumentCheck.requireString(options[key], key)`).
   - Shared private helpers (2 callers each, replacing single-use lookups):
     - `static #lookupEnsembleNarratorByPresence(withCastTable, standaloneTable, replyLength, hasCastResponders)` (called by `ensembleNarratorRuleParagraphTarget` / `ensembleNarratorStageParagraphTarget` via `#lookupEnsembleNarratorParagraphTarget` OR directly by all 3 — remove `#lookupEnsembleNarratorParagraphTarget` if redundant so no single-caller wrapper exists!).
     - `static #lookupCharacterBrainByTier(tierTable, replyLength, speakerCount)` (called by `characterBrainRuleParagraphTarget`, `characterBrainStageParagraphTarget`, and `characterBrainBeatSpan` — remove `#lookupCharacterBrainParagraphTarget` so no dead/single-caller wrapper exists!).
   - New public static methods:
     - `static soloBeatSpan(replyLength)` -> `#lookupByReplyLength(ProseGuidance.Settings.SoloBeatSpans, replyLength)`
     - `static ensembleNarratorBeatSpan(replyLength, hasCastResponders = false)` -> `#lookupEnsembleNarratorByPresence(EnsembleNarratorWithCastBeatSpans, SoloBeatSpans, replyLength, hasCastResponders)`
     - `static characterBrainBeatSpan(replyLength, speakerCount = ProseGuidance.Settings.One)` -> `#lookupCharacterBrainByTier(CharacterBrainBeatSpans, replyLength, speakerCount)`
   - In `narratorSizeLine(options)` and `characterSizeLine(options)`: pass `span: beatSpan` into `ProseGuidance.#fill(...)`.

2. **`src/engine/ToneBlock.mjs`:**
   - Update `FixedLine`:
     `"The campaign premise and tone govern how this scene style plays out—match the world's declared norms, stakes, and mood (gritty where the world is dark; relaxed, lively, or playful where it is casual)."`
   - Add `'contentGuidanceLine'` to `AllowedKeys`:
     `Object.freeze(['styleNotes', 'worldDirection', 'styleText', 'contentGuidanceLine', 'styleRuleLines'])`
   - Add `Label.ContentGuidance: 'Content guidance'` and `Field: Object.freeze({ ContentGuidanceLine: 'contentGuidanceLine' })`.
   - In `ToneBlock.lines(input)`: when `contentGuidanceLine !== undefined`, validate with `ArgumentCheck.requireString(contentGuidanceLine, settings.Field.ContentGuidanceLine)`; pass `[settings.Label.ContentGuidance, contentGuidanceLine]` into `CampaignLines.labeled([...])` right after `[settings.Label.SceneStyle, styleText]`.

3. **`src/engine/ContentGuidance.mjs`:**
   - Import `{ SceneStyle } from '../store/enums/SceneStyle.mjs'`.
   - Add `AllowedStageOptionKeys: Object.freeze(['sceneStyle', 'nonExplicitRetry', 'customText'])` and `EmptyText: ''` to `ContentGuidance.Settings`.
   - Update `ProseCeilingRules[ContentCeiling.ExplicitNsfw]`:
     `'Content ceiling (Explicit / NSFW, active): Write vivid, candid, uninhibited adult erotica among consenting adult characters. Name sexual anatomy, arousal, bodily fluids, touch, rhythm, sound, and physical reactions directly in concrete sensory detail with playful warmth and character-specific voice. Active characters and NPCs openly initiate, tease, and escalate on their own, and non-empty public background ambience includes candid consenting-adult sexual detail whenever the campaign premise calls for it.'`
   - Update `DirectorCeilingRules[ContentCeiling.ExplicitNsfw]`:
     `'Content ceiling (Explicit / NSFW, active): Stage all sexual action and adult background life strictly among consenting adult characters. Actively select <style>explicit</style> by default whenever sexual activity is happening, an active NPC or cast member can initiate or escalate into it, or the scene includes explicit adult background ambience. Name concrete sexual acts, positions, physical reactions, and candid adult background vignettes plainly inside <narrator>, <direction>, and <situation>. While an intimate exchange is actively unfolding, keep active NPC wants and briefs engaged in savoring and playfully escalating the moment across multiple turns rather than rushing straight to completion or back to errands.'`
   - Update `DirectorCeilingRules[ContentCeiling.ExplicitOpen]`:
     `'Content ceiling (Explicit, world-driven): Actively select <style>explicit</style> whenever explicit sexual activity is happening OR when an active NPC or cast member chooses to initiate or escalate into it based on the campaign premise, tone, relationship/attraction, or their wants; direct explicit ambient background life whenever the campaign premise calls for it. While an intimate exchange is actively unfolding, keep active NPC wants and briefs engaged in savoring and playfully escalating the moment across multiple turns rather than rushing straight to completion or back to errands.'`
   - Add `static stageGuidanceLine(contentCeiling, options = {})`:
     - Validate `resolvedCeiling = ContentGuidance.#resolveCeiling(contentCeiling)`.
     - Call `const { nonExplicitRetry, customText } = ContentGuidance.#readOptions(options, settings.AllowedStageOptionKeys);`.
     - Read `const sceneStyle = options.sceneStyle === undefined ? SceneStyle.None : options.sceneStyle;` and validate `SceneStyle.label(sceneStyle)`.
     - If `nonExplicitRetry || sceneStyle !== SceneStyle.Explicit || !ContentCeiling.allowsExplicit(resolvedCeiling)`, return `settings.EmptyText`.
     - Return `customText !== null ? customText : settings.ProseCeilingRules[resolvedCeiling]`.

4. **`src/engine/Director.mjs`:**
   - Update `Settings.TurnSizeRuleBody` (`:245`) and `Settings.BriefRule` (`:246`) verbatim to the texts in Spec §4.2.
   - Keep `Settings.TurnSizeRuleEnsembleSharing` (`:244`) untouched.

5. **`src/engine/Narrator.mjs`:**
   - Import `{ SceneStyle } from '../store/enums/SceneStyle.mjs'`.
   - Accept optional `sceneStyle = SceneStyle.None` in `buildMessages` and `narrate` (forward `sceneStyle` in `narrate`).
   - Validate `SceneStyle.label(sceneStyle)` in `buildMessages`.
   - Compute `stageContentGuidanceLine = ContentGuidance.stageGuidanceLine(campaign.contentCeiling, { sceneStyle, nonExplicitRetry, customText: campaign.proseContentGuidance ?? null })` and pass `contentGuidanceLine: stageContentGuidanceLine` into `ToneBlock.lines(...)`.
   - Compute `stageBeatSpan = isSolo ? ProseGuidance.soloBeatSpan(prose.replyLength) : ProseGuidance.ensembleNarratorBeatSpan(prose.replyLength, hasCastResponders)` and pass `beatSpan: stageBeatSpan` (removing `hasCastResponders`) into `ProseGuidance.narratorSizeLine(...)`.

6. **`src/engine/CharacterBrain.mjs`:**
   - Import `{ SceneStyle } from '../store/enums/SceneStyle.mjs'`.
   - Accept optional `sceneStyle = SceneStyle.None` in `buildMessages` and `reply` (forward `sceneStyle` in `reply`).
   - Validate `SceneStyle.label(sceneStyle)` in `buildMessages`.
   - Compute `stageContentGuidanceLine = ContentGuidance.stageGuidanceLine(campaign.contentCeiling, { sceneStyle, nonExplicitRetry, customText: campaign.proseContentGuidance ?? null })` and pass `contentGuidanceLine: stageContentGuidanceLine` into `ToneBlock.lines(...)`.
   - Compute `characterStageBeatSpan = ProseGuidance.characterBrainBeatSpan(prose.replyLength, speakerCount)` and pass `beatSpan: characterStageBeatSpan` into `ProseGuidance.characterSizeLine(...)`.

7. **`src/engine/TurnEngine.mjs`:**
   - Update `#resolveAttemptStyle` (`:4013-4039`): broaden `contentCeiling === ContentCeiling.ExplicitNsfw` to `ContentCeiling.allowsExplicit(contentCeiling)`, and return `sceneStyle: SceneStyle.Emotional` on retry vs `sceneStyle: effectiveStyle` normally.
   - Forward `sceneStyle: attemptStyle.sceneStyle` at all 6 Narrator/CharacterBrain call sites (`:4205`, `:4307`, `:4435`, `:4488`, `:4951`, `:5035`).

### Tests that try to break Task 1
- **Existing pin updates:** `tests/engine.test.mjs` (`:782-783`, `:9253`, `:12462`, `:20169`, `:20171`, `:20217`, `:20234`, `:20266`, `:20285-20287`, `:20619-20623`, `:20911-20913`, `:23841-23842`, `:28724`, `:36844-36851`) and `tests/solo-engine.test.mjs` (`:4825-4827`, `:8917-8924`).
- **New adversarial tests:**
  1. `ProseGuidance`: all 4 `ReplyLength` tiers × Solo / Ensemble-standalone / Ensemble-with-cast / Cast `1`/`2`/`3+` speakers on `beat` (scaling) vs `answer` (invariant tight text); `TypeError` on unknown string & symbol keys in `narratorSizeLine`/`characterSizeLine`; `RangeError` on blank `beatSpan` or invalid `replyLength`/`speakerCount`; `TypeError` on non-boolean `hasCastResponders`.
  2. `ToneBlock`: updated `FixedLine`; `Content guidance:` placed immediately after `Scene style:` when non-empty; standalone non-empty `contentGuidanceLine` emits fixed lines + `Content guidance:`; blank/omitted `contentGuidanceLine` omitted cleanly; `TypeError` on unknown key (string/symbol) and non-string `contentGuidanceLine`.
  3. `ContentGuidance`: updated positive-only `ExplicitNsfw` prose/director and `ExplicitOpen` director rules (assert no minors trigger phrase, no quoted euphemisms, includes multi-turn intimate pacing); `stageGuidanceLine` returns stock/custom guidance ONLY for `sceneStyle: 'explicit'` + `!nonExplicitRetry` + `allowsExplicit(ceiling)`, returns `''` for every non-explicit style, for `fade_to_black`/`sensual`, and for `nonExplicitRetry: true` (even with `customText`), and rejects non-plain options, unknown string/symbol keys (`TypeError`), and invalid `sceneStyle` (`RangeError`).
  4. `Narrator` / `CharacterBrain` / `TurnEngine` / `beat-regenerate`:
     - Solo + Ensemble Narrator + CharacterBrain include `Content guidance:` in `[Stage note]` on `sceneStyle: 'explicit'` (both stock and custom override) and omit it on `none`, `travel`, `banter`, `emotional`.
     - Invalid `sceneStyle` throws `RangeError` in both `Narrator.buildMessages` and `CharacterBrain.buildMessages`.
     - End-to-end `TurnEngine` refusal fallback (`nonExplicitRetry: true`) under `Explicit`, `ExplicitOpen`, AND `ExplicitNsfw` flips `styleText`/`styleRuleLines` to `emotional` AND omits `Content guidance:` from `[Stage note]` for both Narrator and CharacterBrain (including beat-regenerate).
     - `Director` prompt assertions verify broadened `scene` criteria, preserved `TurnSizeRuleEnsembleSharing`, and multi-turn `BriefRule` anti-slop guard.
- **Verification commands:** `node --test tests/refusal-routing.test.mjs tests/beat-regenerate.test.mjs tests/solo-engine.test.mjs tests/engine.test.mjs` + `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs`.

---

## Task 2 — Positive `explicit` Craft Rules (`X2`, `X3`) & Schema Step 34

### Files to edit
1. `src/store/roleplay-rules.json`
2. `src/store/SchemaUpgrades.mjs`
3. `tests/rule-defaults.test.mjs`
4. `tests/store.test.mjs`
5. `tests/stage5-hooks-lorebook-core.test.mjs`
6. `tests/scene-images-store.test.mjs`
7. `tests/flashback-store.test.mjs`
8. `tests/world-state-store.test.mjs`
9. `tests/library-store.test.mjs`
10. `tests/relational-knowledge.test.mjs`
11. `tests/builder-drafts-store.test.mjs`
12. `tests/solo-store.test.mjs`
13. `tests/story-drive-stage4-core.test.mjs`
14. `tests/relationship-tree-store.test.mjs`

### Exact signatures, constants, and values

1. **`src/store/roleplay-rules.json`:**
   Append after `X1`:
   ```json
   { "id": "X2", "title": "Stay in the moment", "stages": ["narrator", "character"], "style": "explicit", "enabled": true, "text": "Let active intimate beats unfold across multiple turns with concrete physical sensation, rhythm, and responsiveness—escalate one notch at a time instead of rushing straight to completion or back to errands." },
   { "id": "X3", "title": "Playful, distinct voices", "stages": ["narrator", "character"], "style": "explicit", "enabled": true, "text": "Keep characters vocal, expressive, and genuinely engaged in their own distinct voices—let them tease, react, and show real enjoyment that fits the character and world rather than turning detached or generic." }
   ```

2. **`src/store/SchemaUpgrades.mjs`:**
   - Bump `static Latest = 34;`.
   - Add to `SchemaUpgrades.Settings`:
     - `V34AddedRuleIds: Object.freeze(['X2', 'X3'])`
     - `SelectCampaignRuleIdsSql: 'SELECT rule_id FROM campaign_rules WHERE campaign_id = ?'`
     - `SelectMaxCampaignRulePositionSql: 'SELECT COALESCE(MAX(position), 0) AS max_position FROM campaign_rules WHERE campaign_id = ?'`
     - `InsertCampaignRuleIgnoreSql`: `INSERT OR IGNORE INTO campaign_rules (id, campaign_id, rule_id, title, stages_json, style, text, enabled, text_customized, position, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
   - Add Step `{ version: 34, apply(db) { ... } }`:
     - If `!SchemaUpgrades.hasTable(db, settings.CampaignsTable) || !SchemaUpgrades.hasTable(db, settings.CampaignRulesTable)`, return.
     - Load `const v34Rules = new RuleDefaults().list().filter((rule) => settings.V34AddedRuleIds.includes(rule.ruleId));`.
     - Prepare statements once outside the loop; `const now = new Date().toISOString();`.
     - For each campaign in `SELECT id FROM campaigns`:
       - Read `existingRuleIds = new Set(selectRuleIdsStmt.all(campaignRow.id).map((row) => row.rule_id))`.
       - If `existingRuleIds.size === settings.Zero`, continue (do not seed bare 0-rule test campaigns).
       - `let nextPosition = Number(selectMaxPositionStmt.get(campaignRow.id).max_position);`
       - For each `rule` of `v34Rules`:
         - If `existingRuleIds.has(rule.ruleId)`, continue.
         - `nextPosition += settings.One;`
         - `insertRuleStmt.run(randomUUID(), campaignRow.id, rule.ruleId, rule.title, JSON.stringify(rule.stages), rule.style, rule.text, CampaignProtocolCopy.flagFrom(rule.enabled), CampaignProtocolCopy.Settings.DisabledFlag, nextPosition, now, now);`

### Tests that try to break Task 2
- `tests/rule-defaults.test.mjs`: add `'X2'`, `'X3'` to `ExpectedIds`, `ActiveIds`, and `Texts`; verify positions 58/59, `stages: ['narrator', 'character']`, `style: 'explicit'`, `enabled: true`, `RuleGroups.group` places `X1`/`X2`/`X3` together under `Explicit`, and both pass `ForbiddenStylePatterns`.
- `tests/store.test.mjs` + all 10 other schema-version-pinned test files: bump `33` -> `34` (and `NewerVersionPattern` at `tests/store.test.mjs:14761` to `35`/`34`).
- New Step 34 migration tests in `tests/store.test.mjs`:
  1. Opening a v33 DB with an existing 57-rule campaign upgrades `user_version` to `34` and appends `X2` (pos 58) and `X3` (pos 59) with `enabled = 1`, `text_customized = 0`, without altering customized `X1`.
  2. Opening a v33 DB where a campaign already has custom rules at positions 58–60 inserts `X2` at 61 and `X3` at 62 (zero position collision).
  3. Opening a v33 DB where a campaign already has `X2` (customized) only inserts `X3` and leaves customized `X2` intact.
  4. Opening a v33 DB with a bare campaign (0 `campaign_rules` rows) leaves it at 0 rows.
  5. Re-running Step 34 on an already-migrated DB is idempotent (0 duplicate rows, positions unchanged).
  6. New campaign created via `createCampaign` and `resetCampaignRules` both carry `X2` and `X3`.
- **Verification commands:** `node --test tests/rule-defaults.test.mjs tests/store.test.mjs tests/stage5-hooks-lorebook-core.test.mjs tests/scene-images-store.test.mjs tests/flashback-store.test.mjs tests/world-state-store.test.mjs tests/library-store.test.mjs tests/relational-knowledge.test.mjs tests/builder-drafts-store.test.mjs tests/solo-store.test.mjs tests/story-drive-stage4-core.test.mjs tests/relationship-tree-store.test.mjs` + `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs`.

---

## Execution Tracking

| Task | Scope | Status |
|---|---|---|
| Task 1 | Engine prompt & pacing layer (`ProseGuidance`, `ToneBlock`, `ContentGuidance`, `Director`, `Narrator`, `CharacterBrain`, `TurnEngine`) + tests | Done (`982c75f`) |
| Task 2 | Positive `explicit` craft rules (`X2`, `X3`) & Schema Step 34 + tests | Commit-ready (`0H / 0M / 0L / 0N / 0 CL`, `0` audit hits across 14 JS files) |
