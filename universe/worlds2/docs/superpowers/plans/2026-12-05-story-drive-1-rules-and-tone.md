# Story Drive, Plan 1: Rules Protocol and Tone - Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan
> task-by-task, inside the execution loop of `/var/www/demo_stuff/CLAUDE.md` ("How work is run"). Steps use checkbox
> (`- [ ]`) syntax for tracking.

**Goal:** Every campaign carries its own switchable, editable rules and scene style texts; every Director, Narrator
and character request carries the order of authority and its stage's rules; the campaign's tone sits with the scene
style at the end of the Narrator and character requests; the player's narration is marked; the player note reaches
characters; the Scribe records player overrules of the premise and every stage receives them.

**Architecture:** A JSON defaults file is copied per campaign into two SQLite child tables on creation (both paths) and
by a schema upgrade for existing campaigns. The campaign window edits the copy. `TurnEngine` loads the copy with the
campaign snapshot and hands each request builder only the lines for its stage. Shared text building lives in small
engine helpers so the Director, Narrator, `CharacterBrain`, `HistoryWindow` and the Scribe use one source.

**Tech Stack:** Node 24 ESM, `node:sqlite` (`DatabaseSync`), `node:test`, vanilla JS DOM classes under `public/`.

**Spec:** `docs/superpowers/specs/2026-12-05-story-drive-design.md` (stage 1 of its "Order of building": the role-play
rules design plus Parts F and G), which absorbs `docs/superpowers/specs/2026-11-30-roleplay-rules-design.md`
(Parts 1-6). Executors read both. Line numbers in both designs are stale; the ones in this plan were checked
2026-12-05.

## Global Constraints

- No new dependency. Storage is `node:sqlite`; JSON is read with `fs.readFileSync` + `JSON.parse` (the
  `ModelCatalog` pattern), never an import attribute.
- Code laws of `/var/www/demo_stuff/CLAUDE.md`, tests included: one declaration per file; enums with `label()`;
  frozen `Settings` constants, no magic strings or inline literals; tag-only docblocks (`@param`, `@returns`,
  `@throws`); braces always; no single-letter or `_` names; no single-use wrappers or one-caller private methods;
  readonly DTOs between layers; a block written verbatim twice becomes one helper.
- Tests use isolated databases only: `new SqliteStore(':memory:')` or a temp file the test removes.
- The builder runs no tests. The reviewer runs each touched test file once with:
  `NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/<name>.test.mjs`
- Screen laws: phone-first; immediate loading state on every round-trip; Save rightmost, Cancel left; no inline
  `style`, colours as stylesheet tokens; keyboard focus visible; no unbounded list; text through DOM text nodes only.
- Git is read-only for agents. The operator commits, one task per commit.
- Stage words: `director`, `narrator`, `character` (`character` is the per-character request in
  `src/engine/CharacterBrain.mjs`).
- Fixed text in this plan is exact copy: use it verbatim.

## Calls made in this plan (operator may overrule at review)

1. Builder creations (`createCampaignFromWizard`) get every rule switched on; the switches are shown only in
   `CampaignModal`. The operator switches rules in the campaign window afterwards.
2. A campaign's scene style text may be empty (sends no style text), as the global Settings texts may be today. Rule
   text may not be empty (role-play rules design Part 2).
3. Player overrules exist only where the Scribe runs (Ensemble). Solo has no book (`CampaignTypeProfile`
   `runsScribe: false`), so Solo requests carry the order-of-authority line but no overrule block.
4. The Ensemble Director has no style notes today (only Solo has `STYLE NOTES:`, `Director.mjs:601`); it stays so.
5. Editing rules or styles does not require an idle campaign: the copy is read when a turn loads its snapshot.

## Review Focus

1. A campaign whose every rule is switched off: each request carries only the order-of-authority line; no empty
   tagged block, no crash. Test in Task 5.
2. Two campaigns: an edit to one campaign's rule or style text never changes the other's; another campaign's rule id
   is refused. Test in Task 2.
3. The global Settings scene style text edited after a campaign was created: that campaign's turns keep sending its
   own copy. Test in Task 6.
4. A regenerated turn keeps its player note for every character; the next turn without a note sends none. Test in
   Task 7.
5. An upgraded database whose stored global style text is an empty string: the copy holds the empty text and the turn
   sends no style text and does not fail. Test in Task 2 (upgrade) and Task 6 (request).

---

### Task 1: Rule defaults file, loader, enum and DTO

**Files:**
- Create: `src/store/enums/RuleStage.mjs`
- Create: `src/store/CampaignRule.mjs`
- Create: `src/store/roleplay-rules.json`
- Create: `src/store/RuleDefaults.mjs`
- Test: `tests/rule-defaults.test.mjs` (new)

**Interfaces:**
- Produces:
  - `RuleStage` (frozen, the `SceneStyle` pattern): `Director: 'director'`, `Narrator: 'narrator'`,
    `Character: 'character'`, `AllValues` (the three), `label(value): string` (`'Director'`, `'Narrator'`,
    `'Character'`; RangeError otherwise).
  - `class CampaignRule`: constructor takes one named-arguments object
    `{ruleId: string, title: string, stages: ReadonlyArray<string>, style: ?string, text: string, enabled: boolean,
    position: number}`; validates each (non-empty strings, stages non-empty and every value in `RuleStage.AllValues`
    without duplicates, style `null` or a `SceneStyle.EditableValues` value, integer position >= 1); freezes itself
    and its `stages`. Throws TypeError/RangeError.
  - `class RuleDefaults`: `constructor({rulesPath = path.resolve(import.meta.dirname, 'roleplay-rules.json')} = {})`
    reads the file synchronously; `list(): ReadonlyArray<CampaignRule>` in file order, each `enabled: true`,
    `position` = index + 1.

- [ ] **Step 1: Write `src/store/roleplay-rules.json`**

Shape: `{"rules": [{"id": "D1", "title": "...", "stages": ["director"], "style": null, "text": "..."}, ...]}`.
Content and order, verbatim:
1. Director core D1-D8 from the role-play rules design, "Core: Director" table (`Title` and `Text (draft)` columns),
   with D7's text replaced by the story-drive design Part F revised D7; then D9 and D10 from Part F.
2. Narrator core N1-N11 from "Core: Narrator"; then N12, N13, N14 from Part F.
3. Character core C1-C12 from "Core: characters", with C3's text replaced by Part F's revised C3.
4. W1 from Part F, stages `["director", "narrator", "character"]`.
5. Style rules T1-X1 from "Style rules", in table order; `style` = the `Style` column; `stages` = the `Stages`
   column.
Text that names a tag (D10's `<narrator>`) keeps it as written.

- [ ] **Step 2: Implement `RuleStage`, `CampaignRule`, `RuleDefaults`**

`RuleDefaults` validation (throws TypeError or RangeError, `ModelCatalog` style): the root is a plain object with a
non-empty `rules` array; every entry is a plain object with exactly the keys `id`, `title`, `stages`, `style`,
`text`; ids are unique; each entry becomes a `CampaignRule` (which validates the rest). The list is frozen.

- [ ] **Step 3: Tests in `tests/rule-defaults.test.mjs`**

- `loads the shipped defaults in file order`: ids equal, in order,
  `D1..D10, N1..N14, C1..C12, W1, T1, T2, T3, E1, E2, E3, E4, E5, E6, B1, B2, B3, B4, K1, K2, V1, I1, I2, X1`;
  every `enabled === true`; positions `1..n`; `Object.isFrozen` on the list and on each rule and its `stages`.
- `ships the story-drive texts`: D7, C3, D9, D10, N12, N13, N14, W1 texts equal the spec's Part F text exactly;
  W1 stages deep-equal `['director', 'narrator', 'character']`; T1 style `'tension'`, stages
  `['narrator', 'character']`.
- `refuses malformed files` (each a temp file, removed after): root array; missing `rules`; empty `rules`; duplicate
  id; unknown stage; duplicate stage; empty stages; unknown style; style `'none'`; empty text; extra key; non-string
  title. Each throws TypeError or RangeError.
- `RuleStage.label` returns the three labels and throws RangeError on `'narration'`.

Reviewer runs: `tests/rule-defaults.test.mjs`.

---

### Task 2: Per-campaign copy in SQLite (creation, upgrade, read, edit)

**Files:**
- Modify: `src/store/schema.sql` (after `encounter_npcs`, `:249-271`)
- Modify: `src/store/SchemaUpgrades.mjs` (`Latest` `:4`, `steps`)
- Modify: `src/store/SqliteStore.mjs` (`Settings` `:35+`, `createCampaign` `:644`, `updateCampaign` `:733`, new
  read methods beside the glossary block `:3984+`)
- Test: `tests/store.test.mjs`, `tests/solo-store.test.mjs` (the `SchemaUpgrades.Latest === 2` assertion near
  `:455`), `tests/seed.test.mjs`

**Interfaces:**
- Consumes: `RuleDefaults`, `CampaignRule`, `RuleStage` (Task 1); `SceneStyle`.
- Produces:
  - `SqliteStore#listCampaignRules(campaignId: string): ReadonlyArray<CampaignRule>` (position order; `[]` for an
    unknown campaign).
  - `SqliteStore#getCampaignSceneStyles(campaignId: string): Readonly<Record<string, string>>` (one key per
    `SceneStyle.EditableValues`; `null` for an unknown campaign).
  - `createCampaign(dto)` accepts optional `ruleSwitches: Record<ruleId, boolean>`.
  - `updateCampaign(campaignId, patch)` accepts optional `rules: Array<{ruleId: string, enabled?: boolean,
    text?: string}>` and `sceneStyles: Record<style, string>`.

- [ ] **Step 1: Schema**

```sql
CREATE TABLE IF NOT EXISTS campaign_rules (
  id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  rule_id TEXT NOT NULL CHECK (length(trim(rule_id)) > 0),
  title TEXT NOT NULL CHECK (length(trim(title)) > 0),
  stages_json TEXT NOT NULL,
  style TEXT,
  text TEXT NOT NULL CHECK (length(trim(text)) > 0),
  enabled INTEGER NOT NULL CHECK (enabled IN (0, 1)),
  position INTEGER NOT NULL CHECK (position >= 1),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (campaign_id, rule_id)
);
CREATE INDEX IF NOT EXISTS idx_campaign_rules_campaign_pos ON campaign_rules (campaign_id, position);
CREATE TABLE IF NOT EXISTS campaign_scene_styles (
  campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  style TEXT NOT NULL,
  text TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (campaign_id, style)
);
```

- [ ] **Step 2: Copy on creation**

In `createCampaign`, inside its existing transaction before `#bumpChangeSeq()`: insert one `campaign_rules` row per
`RuleDefaults#list()` entry (enabled from `ruleSwitches[ruleId]` when given, else `true`; a `ruleSwitches` key that
is not a default id, or a non-boolean value, throws RangeError before any insert) and one `campaign_scene_styles` row
per editable style from the `getSettings().sceneStyles` already read there. The store holds one `RuleDefaults`
created in its constructor. `createCampaignFromWizard` and the seeder pass no `ruleSwitches` (call 1).

- [ ] **Step 3: Upgrade step 3**

`SchemaUpgrades.Latest = 3`; step `{version: 3, apply(db)}`: for every campaign with no `campaign_rules` row, insert
the defaults all on; for every campaign, `INSERT OR IGNORE` one style row per editable style, text = the stored
`settings` row `sceneStyles` value for that style when it is a string (empty included), else `SceneStyle.Defaults`.
It reads the settings row with `SELECT value_json FROM settings WHERE key = ?` and does not bump
`local_change_seq`.

- [ ] **Step 4: Read and edit**

`updateCampaign` adds `rules` and `sceneStyles` to its allowed keys and writes them in its existing transaction
(one bump). `rules`: each item a plain object with `ruleId` and at least one of `enabled` (boolean) and `text`; a
`ruleId` not in this campaign's copy throws RangeError; empty or blank `text` throws RangeError with
`Rule text cannot be empty. Switch the rule off instead.`; text is stored trimmed. `sceneStyles`: plain object, keys
in `SceneStyle.EditableValues`, string values (empty allowed, call 2). Messages live in `SqliteStore.Settings`.

- [ ] **Step 5: Tests**

`tests/store.test.mjs`, new `describe('Campaign rules and scene style copies')`:
- `copies every default rule on and the global style texts on creation`: rule ids/positions equal `RuleDefaults`;
  styles equal `getSettings().sceneStyles` after the test first saves a changed global `tension` text.
- `applies ruleSwitches on creation and refuses unknown ids or non-booleans` (nothing inserted after a refusal: the
  campaign does not exist).
- `edits a rule's text and switch and a style text, and bumps the change sequence once`.
- `refuses an empty rule text, an unknown rule id, another campaign's rule id, and an unknown style key`; the other
  campaign's rows are unchanged (Review Focus 2).
- `deletes the copy with the campaign` (cascade).
- Upgrade (beside `describe('SqliteStore schema upgrades')`, using `buildVersionZeroDatabase` or a v2 file): an
  existing campaign gets every rule on and style rows from the stored settings; a stored empty `explicit` text stays
  empty (Review Focus 5); `local_change_seq` stays 0; `user_version` is 3; opening twice inserts nothing new.
`tests/solo-store.test.mjs`: the Latest assertion becomes 3. `tests/seed.test.mjs`: a seeded campaign has every
rule on.

Reviewer runs: `tests/store.test.mjs`, `tests/solo-store.test.mjs`, `tests/seed.test.mjs`.

---

### Task 3: HTTP routes and client methods

**Files:**
- Create: `src/store/RuleGroup.mjs` (DTO), `src/store/RuleGroups.mjs` (grouping helper)
- Modify: `src/http/Router.mjs` (`CampaignCreateKeys` `:112-122`; create route `:906-934`; PATCH `:1039-1117`; new
  GET routes beside them)
- Modify: `public/api.mjs` (beside `updateCampaign` `:413`)
- Test: `tests/http.test.mjs`

**Interfaces:**
- Consumes: Task 2 store methods.
- Produces:
  - `class RuleGroup` (DTO): `{key: string, label: string, rules: ReadonlyArray<CampaignRule>}`.
  - `RuleGroups.group(rules: ReadonlyArray<CampaignRule>): ReadonlyArray<RuleGroup>`: groups in order of first
    appearance; key = the rule's style, else its stages joined with `+`; label = `SceneStyle.label(style)`, else the
    stage labels joined with `, `.
  - `GET /api/protocol/defaults` -> `200 {groups, sceneStyles}` (defaults all on; the global Settings texts).
  - `GET /api/campaigns/:id/protocol` -> `200 {groups, sceneStyles}` from the campaign's copy; `404` unknown.
  - `POST /api/campaigns` accepts `ruleSwitches`; `PATCH /api/campaigns/:id` passes `rules` and `sceneStyles` to the
    store (call 5: no idle check for them).
  - `WorldsApi#getProtocolDefaults({signal} = {})`, `WorldsApi#getCampaignProtocol(campaignId, {signal} = {})`.
  - JSON shape of a rule in `groups`: `{ruleId, title, text, enabled, stages, style}`.

- [ ] **Step 1: Implement** the DTO, helper, routes (existing `#sendJson`, `#createHttpError`,
  `#requireCampaign`, Api rate bucket) and the two client methods (`#requestJson`).

- [ ] **Step 2: Tests in `tests/http.test.mjs`**

- `GET /api/protocol/defaults returns grouped defaults and the global style texts`: first group key `director`,
  label `Director`; the W1 group key `director+narrator+character`, label `Director, Narrator, Character`; a
  `tension` group labelled `Tension`.
- `GET /api/campaigns/:id/protocol` returns the copy after a PATCH changed a rule and a style; `404` for an unknown
  id.
- `POST /api/campaigns with ruleSwitches stores them`; an unknown rule id gives `400`.
- `PATCH` with an empty rule text gives `400` and the message from Task 2; another campaign's rule id gives `400`.
- Mutations without the CSRF header give `403` (existing guard, asserted for the new body keys).
- `WorldsApi` methods hit the two GET paths (existing fake-fetch pattern in the `WorldsApi client` describe).

Reviewer runs: `tests/http.test.mjs`.

---

### Task 4: Campaign window: rules and scene styles

**Files:**
- Modify: `public/components/CampaignModal.mjs` (open `:~1`, state, render, submit `:~560-655`)
- Modify: `public/app.mjs` (opens at `:1203`, `:1216`; `onSave` `:224-243`)
- Modify: `public/components/InspectorDrawer.mjs` (Scene styles section heading `:~2723`)
- Modify: the stylesheet that holds `CampaignModal` classes
- Test: `tests/ui.test.mjs` (CampaignModal test `:17575`; audit `describe` `:1280`)

**Interfaces:**
- Consumes: `WorldsApi#getProtocolDefaults`, `#getCampaignProtocol` (Task 3).
- Produces: `CampaignModal#open({campaign, settings, characters, loadProtocol})` where
  `loadProtocol: () => Promise<{groups, sceneStyles}>`; the modal never calls the API itself. The save payload adds
  `ruleSwitches` (create: every rule id) or `rules` (edit: changed rules only, `{ruleId, enabled?, text?}`) and
  `sceneStyles` (edit: changed styles only).

- [ ] **Step 1: Implement**

- `app.mjs` passes `loadProtocol: () => api.getProtocolDefaults()` for a new campaign and
  `() => api.getCampaignProtocol(campaign.id)` for an edit.
- The modal shows a "Rules" section and, on edit, a "Scene styles" section. While `loadProtocol` runs, each shows a
  loading line; on failure, an error line, and Save still saves the other fields without rule or style keys.
- Rules: one collapsible group per `RuleGroup` (collapsed by default: no unbounded list), each rule a labelled
  checkbox with its title; on edit, also a textarea with its text. Scene styles: one labelled textarea per style.
- An emptied rule text shows `Rule text cannot be empty. Switch the rule off instead.` beside the rule and blocks
  Save.
- Labels, ids, classes and messages in the modal's existing frozen maps (`#Ids`, `#Css`, `#Text`, `#Errors`).
- InspectorDrawer: the Scene styles heading becomes `Scene styles (defaults for new campaigns)`.

- [ ] **Step 2: Tests in `tests/ui.test.mjs`**

- `CampaignModal create shows rule groups from loadProtocol, collapsed, all checked, and sends every switch`:
  unchecking D1 sends `ruleSwitches.D1 === false` and every other id `true`.
- `CampaignModal edit sends only changed rules and styles`; untouched rules are absent from the payload.
- `CampaignModal shows a loading line while loadProtocol is pending and an error line when it rejects; Save still
  sends title and premise`.
- `CampaignModal refuses an emptied rule text with the message and does not call onSave`.
- The static audit (`:1280`) passes for the changed files (no inline style, no raw colours).

Reviewer runs: `tests/ui.test.mjs`.

---

### Task 5: Order of authority and core rules in every request

**Files:**
- Create: `src/engine/RuleLines.mjs`
- Modify: `src/engine/TurnEngine.mjs` (`#loadCampaignSnapshot` `:202`; `planTurn` call `:999`; Narrator payloads Solo
  `:1268-1400`, Ensemble closure `:~1427-1466`; character closure and reply `:1601-1643`)
- Modify: `src/engine/Director.mjs` (`planTurn` `:280-310`; Solo prompt `:545-584`, budget `:623-631`; Ensemble
  `buildEnsemblePrompt` `:787-826`, budget `:866-873`)
- Modify: `src/engine/Narrator.mjs` (`buildMessages` `:111`, system sections `:192-249`)
- Modify: `src/engine/CharacterBrain.mjs` (`buildMessages` `:207`, system sections, `<rules>` `:295-313`)
- Test: `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`

**Interfaces:**
- Consumes: `SqliteStore#listCampaignRules`, `#getCampaignSceneStyles` (Task 2); `CampaignRule`, `RuleStage`.
- Produces:
  - `RuleLines.Settings.AuthorityLine` = exactly: `What the player writes (the player's note and lines marked as the
    player's narration) wins over everything else. Then the player overrules in the story state. Then the campaign
    premise. Then the rules below.`
  - `RuleLines.core(rules: ReadonlyArray<CampaignRule>, stage: string): ReadonlyArray<string>`: the switched-on
    rules with that stage and no style, in position order, each line `- ` + text.
  - `RuleLines.style(rules, stage, style: string): ReadonlyArray<string>`: the same for rules with that style (`[]`
    for `SceneStyle.None`). Used by Task 6.
  - The snapshot campaign gains `rules: ReadonlyArray<CampaignRule>` and `sceneStyles: Readonly<Record<string,
    string>>` (read in `#loadCampaignSnapshot`).
  - New option `ruleLines: ReadonlyArray<string>` (default `[]`) on `Director.planTurn`, `Narrator.buildMessages` /
    `narrate`, `CharacterBrain.buildMessages` / `reply`.

- [ ] **Step 1: Implement**

- Director, both modes: the authority line right after the role lines; when `ruleLines` is non-empty, a
  `Campaign rules:` block after the strict rules and before `Scene styles for <style>:`, in both
  `buildEnsemblePrompt(false)` and `(true)`; both are part of the text the mandatory-budget checks measure.
- Narrator and `CharacterBrain`: the authority line in the system message right after the role line; when
  `ruleLines` is non-empty, a `<campaign_rules>` block (new `Settings.Tag` entry) placed before `<rules>`, so the
  fixed answer-shape lines stay last. Both are inside `buildMessages`, so the mandatory check counts them.
- Header text, tag names and the line prefix in each class's frozen `Settings`.

- [ ] **Step 2: Tests**

- `every stage carries the authority line, with all rules on and with all rules off` (Review Focus 1: all off sends
  no `Campaign rules:` and no `<campaign_rules>`).
- `a switched-off rule reaches no request`: switch D2, N4, C8 and W1 off; none of their texts appears in the
  Director, Narrator or any character request (`calls[i].payload.messages`); W1 on appears in all three stages.
- `style rules are not sent as core rules`: T1 text appears in no request on a turn with style `none`.
- Budget, per stage, with rules included: Director and Narrator fail the turn with the existing mandatory message; a
  character is skipped with the existing warning and the turn goes on (`createWorldFixture` with a small context
  model, `createContextCatalog`).
- Solo (`tests/solo-engine.test.mjs`): the Solo Director and Narrator carry the authority line and director /
  narrator rules.

Reviewer runs: `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`.

---

### Task 6: Tone and scene style together; Narrator fixed lines

**Files:**
- Modify: `src/engine/TurnEngine.mjs` (style text `:1030-1034`; payloads as in Task 5)
- Modify: `src/engine/Narrator.mjs` (`<campaign>` block `:199-211`; fixed lines `:221-234`; `<style>` block
  `:277-279`)
- Modify: `src/engine/CharacterBrain.mjs` (`<campaign>` block `:265-276`; `<style>` block `:334-336`)
- Create: `src/engine/ToneBlock.mjs`
- Test: `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`

**Interfaces:**
- Consumes: `RuleLines.style` (Task 5); snapshot `campaign.sceneStyles`, `campaign.rules`.
- Produces:
  - `ToneBlock.lines({styleNotes: string, styleText: string, styleRuleLines: ReadonlyArray<string>}):
    ReadonlyArray<string>`: `[]` when all three are empty; otherwise, in order: the fixed line
    `The campaign tone governs how this scene style is written.`, then `Campaign tone: ` + notes (if any), then
    `Scene style: ` + text (if any), then the style rule lines.
  - Narrator and `CharacterBrain` option `styleRuleLines: ReadonlyArray<string>` (default `[]`); the end block uses
    a new tag `<tone_and_style>` and replaces `<style>` in the same place (before `<direction>`).

- [ ] **Step 1: Implement**

- `TurnEngine`: `styleText` comes from `campaign.sceneStyles[effectiveStyle]` (`''` for `none`), no longer from
  `settings.sceneStyles`; `styleRuleLines` = `RuleLines.style(campaign.rules, stage, effectiveStyle)` per stage.
- Narrator and `CharacterBrain`: `Style:` leaves the `<campaign>` block (style notes are sent once, in the end
  block).
- Narrator fixed lines, exact new text:
  - Solo 1: `1. Role & division of labor: You narrate the world, environment, active NPCs, and walk-ons. The player controls ${playerRef}.`
  - Solo 3: the clause `let walk-ons drop short, grounded lines or reactions when present.` becomes
    `let walk-ons speak and react in grounded lines when present.`
  - Solo 4: `4. Describing the scene: Pair action and dialogue with concrete sensory detail of the current moment (light, sound, movement, spatial cues); no static scenery paragraph that stops the action.`
  - Ensemble 1: `Ground the scene with brief, concrete sensory details (light, sound, movement, arrivals)` becomes
    `Ground the scene with concrete sensory detail (light, sound, movement, arrivals)`; the rest unchanged.
  - Ensemble 5: `avoid long static scenery dumps when walk-ons are interacting.` becomes
    `no static scenery paragraph that stops the action.`

- [ ] **Step 2: Tests**

- `the end block holds tone, style text and style rules together, before direction`: on a `tension` turn the
  Narrator and character requests contain `<tone_and_style>` with the fixed line, `Campaign tone: <notes>`,
  `Scene style: <campaign tension text>`, T1's text; `<direction>` follows it; the system message has no `Style:`.
- `style none sends the tone line and notes only`; `empty notes and style none send no block`.
- `the campaign copy wins over a later global edit` (Review Focus 3): change the global `tension` text after
  creating the campaign; the request carries the campaign's text.
- `an empty campaign style text sends no Scene style line and the turn completes` (Review Focus 5).
- `the Narrator fixed lines carry no length words`: neither Solo nor Ensemble system message contains `brief`,
  `short, grounded`, or `scenery dumps`.

Reviewer runs: `tests/engine.test.mjs`, `tests/solo-engine.test.mjs`.

---

### Task 7: The player's narration marker and the player note for characters

**Files:**
- Create: `src/engine/SpeakerLabel.mjs`
- Modify: `src/engine/HistoryWindow.mjs` (`:224`, `:299`)
- Modify: `src/engine/TurnEngine.mjs` (`directorTurnInput` `:870-875`, `:906-914`; `inSceneUserTurnLines`
  `:1141-1147`; `lastSceneTurnLines` `:1407`; `characterThisTurnLines` `:1553-1556`; `latestWitnessedLines` `:1567`;
  character closure and reply `:1601-1643`)
- Modify: `src/engine/Director.mjs` (Solo rule 6 `:551`, Ensemble rule 10 `:781`)
- Modify: `src/engine/Narrator.mjs` (Solo rule 6 `:226`, Ensemble rule 4 `:231`)
- Modify: `src/engine/CharacterBrain.mjs` (`buildMessages`, `reply`)
- Modify: `src/scribe/ScribeIntakeAdapter.mjs` (`:21`, `:182`), `src/scribe/ScribeAnalyzer.mjs` (`:107-108`,
  `:508`)
- Test: `tests/engine.test.mjs`, `tests/scribe.test.mjs`

**Interfaces:**
- Produces:
  - `SpeakerLabel.Settings.PlayerSuffix = ' (player)'` (the one source; `ScribeIntakeAdapter` and `ScribeAnalyzer`
    use it instead of their own copies).
  - `SpeakerLabel.of(beat: {speakerType: string, speakerName: string}, turnRole: string): string`: `speakerName` +
    `PlayerSuffix` when `beat.speakerType === SpeakerType.Narrator` and `turnRole === TurnRole.User`, else
    `speakerName`.
  - `CharacterBrain` option `playerNote: string` (default `''`): when non-empty, a `<player_note>` block (new
    `Settings.Tag` entry) in the user message right before `<direction>`.

- [ ] **Step 1: Implement**

- Every listed place that writes `speakerName: text` for a beat whose turn role is known uses `SpeakerLabel.of`.
  Stored beats do not change; turns saved before the build are marked too.
- `ScribeIntakeAdapter`: a Narrator block from a user turn gets the suffix (`Narrator (player): ...`);
  `ScribeAnalyzer` multi-block path (`:508`) does the same.
- Fixed lines widen from `Narrator:` lines to `Narrator (player):` lines: Director Solo 6, Ensemble 10; Narrator
  Solo 6, Ensemble 4 (`Treat any Narrator (player): lines in <this_turn> as established narrator facts.`).
- `ScribeAnalyzer.Settings.PromptLines` gains, after the `"Narrator" is the storyteller's narration` line:
  `"Narrator (player)" lines are the player's own narration.`
- `TurnEngine` passes `playerNote: normalizedOocNudge` (`''` when none) to every character request; the Narrator
  keeps its `OOC nudge:` direction line and the Director its `oocNudge` option, unchanged.

- [ ] **Step 2: Tests**

- `HistoryWindow marks narration of user turns only`: text and messages modes; a user turn's Narrator beat renders
  `Narrator (player): ...`; an assistant turn's Narrator beat and a user turn's speech beat are unchanged.
- `the Director's current turn input and recent turns mark the player's narration`.
- `the Scribe intake marks the player's narration` (single and multi-block paths); the stored fingerprint is
  unchanged.
- `every character request carries the player note once on its turn; the Narrator request carries it once, as the
  direction line`; `a Regenerate carries it again; the next turn without a note carries none` (Review Focus 4);
  `the note is sent with every rule switched off`.

Reviewer runs: `tests/engine.test.mjs`, `tests/scribe.test.mjs`.

---

### Task 8: Player overrules: recorded by the Scribe, sent to every stage

**Files:**
- Create: `src/engine/PlayerOverrules.mjs`
- Modify: `src/scribe/ScribeAnalyzer.mjs` (`Headings` `:19`; `PromptLines` `:104-179`; `input` `:493`)
- Modify: `src/scribe/ScribeService.mjs` (`updateMemory` `:605`, request assembly `:826-860`)
- Modify: `src/engine/TurnEngine.mjs` (`planTurn` call `:999`; Narrator and character payloads)
- Modify: `src/engine/Director.mjs` (Ensemble `fixedBeforeHistory` `:843-860`)
- Modify: `src/engine/Narrator.mjs`, `src/engine/CharacterBrain.mjs` (system sections)
- Test: `tests/scribe.test.mjs`, `tests/engine.test.mjs`

**Interfaces:**
- Produces:
  - `PlayerOverrules.Settings.Prefix = 'Player overrule:'`.
  - `PlayerOverrules.lines(state): ReadonlyArray<string>`: from the Scribe state, the in-force, not hidden facts of
    category `rule` whose subject (after `ScribeKnowledge.survivor`) has kind `world` and whose text starts with the
    prefix, in position order, each `- ` + text; `[]` for a `null` state. Audience is ignored.
  - Option `overruleLines: ReadonlyArray<string>` (default `[]`) on `Director.planTurn`, Narrator and
    `CharacterBrain` `buildMessages` and their request methods. Director: a `PLAYER OVERRULES:` section in the
    Ensemble `fixedBeforeHistory`; Narrator and characters: a `<player_overrules>` block in the system message after
    `<campaign_rules>`.
  - `ScribeAnalyzer.input(state, player, stretch, profile = null, premise = '')`: a `CAMPAIGN PREMISE:` section
    when `premise` is non-empty.

- [ ] **Step 1: Implement**

- `ScribeService.updateMemory` reads the campaign's premise (`this.#store.getCampaign`) and passes it to
  `ScribeAnalyzer.input`; it is in the batch prompt the budget already measures.
- `ScribeAnalyzer.Settings.PromptLines` gains, near rule 10, exactly:
  `When the player's text makes something true that contradicts the CAMPAIGN PREMISE, file it as a rule fact on the world subject, with a statement that starts "Player overrule:" and says what is now true. A player correction of an earlier story fact is not an overrule.`
  (the prefix is interpolated from `PlayerOverrules.Settings.Prefix`).
- `TurnEngine` builds `PlayerOverrules.lines(scribeState)` once per turn and passes it to the Director, the
  Narrator and every character (Ensemble; Solo's state is `null`, call 3).

- [ ] **Step 2: Tests**

- `the Scribe request carries the campaign premise and the overrule instruction` (`createFakeClient`).
- `PlayerOverrules.lines` keeps in-force world rule facts with the prefix; drops a superseded one, a hidden one, a
  rule fact on a character subject, and a world fact of another category; follows a merged world subject.
- `overrules reach every stage on a later turn with nobody present and the world not named`.
- `Solo requests carry no overrule block`.

Reviewer runs: `tests/scribe.test.mjs`, `tests/engine.test.mjs`.
