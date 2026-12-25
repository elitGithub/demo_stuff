# UI & Workspace Overhaul — Phase 2C, Stage 1: Campaigns Page & the Builder as the Campaign Editor — Plan

Date: 2026-12-20
Spec: `docs/superpowers/specs/2026-12-20-campaigns-page-builder-editing-design.md` (approved 2026-12-20; plan-time amendments in its section 12)
Scope: `universe/worlds`
Status: Awaiting operator approval. Nothing is built.

**Goal:** one Campaigns page for running campaigns and drafts, and one Builder that creates a campaign from a draft and edits a running campaign with an explicit Save; the `New` and `Edit` buttons and `CampaignModal.mjs` are removed.

**Architecture:** the server gains a read of a campaign's setup and one atomic save for it. The Builder keeps its draft; for a running campaign it also holds a running-state object built from that setup, hands both to its sections, and sends only what changed. Duplicate reads the same setup, turns it into a draft in the browser and stores it through the existing draft create.

**Tech:** Node (`node:sqlite`, `node --test`), vanilla ES modules in `public/`. No new dependency.

## Global constraints (every task)

- Code first, then the tests that try to break it. The implementer writes code and tests and runs no test; the reviewer runs the task's listed test files once, one file at a time, as `NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/<file>`.
- "No database access without the operator's approval: no queries, no tinker, no migrations, no database CLI, and no ad-hoc inline scripts (`node -e`, `php -r`, `python -c`) that bootstrap app configs, stores, or servers." Tests use `:memory:` or a temporary directory the test removes, never `local/worlds.sqlite`.
- Git is read-only for agents. The operator commits, one task per commit. No file is deleted except `public/components/CampaignModal.mjs` (Task 10, operator-approved 2026-12-20).
- Code laws: one declaration per file; frozen `Settings` constants, no magic strings or numbers; tag-only JSDoc (`@param` with `[optional]` brackets, `@returns`, `@throws`) on every method; braces always; no single-letter or `_` names; no private method with one caller; no unused symbol; no verbatim repeat inside a class or across classes; unknown option or payload keys are refused loudly. The same laws apply to tests.
- Before reporting, the implementer runs `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed` until it reports 0 hits and reads its own diff line by line.
- Screen laws: phone-first; an immediate loading state on every request; Save rightmost and Cancel left; required fields marked; confirmation only for destructive actions; no inline `style`, no raw colours; lists paginate; counts on screen agree with the records.
- No number, cap, timeout or guard is added beyond those named here. Existing values are reused by name (`StorePagination.Settings`, `BuilderDraft.Settings.MaxTitleLength`, `GlossaryTab.Limits`).
- Every new file under `public/components/` is added to the two asset lists in `tests/ui.test.mjs` (`:1667` and `:2987`) in the task that creates it.

## New files (approved with this plan)

`src/store/CampaignSetupReader.mjs`, `public/components/BuilderCampaignState.mjs`, `public/components/BuilderRulesPanel.mjs`, `public/components/BuilderSceneStylesPanel.mjs`, `public/components/BuilderRunningCastSection.mjs`, `public/components/BuilderRunningWorldSection.mjs`, `public/components/CampaignsView.mjs`, `tests/campaign-setup.test.mjs`, `tests/campaigns-ui.test.mjs`.

## Review focus

Five conditions the design implies and that are most likely to bite; each is pinned by a test in the task named.

1. The campaign changes elsewhere between opening the Builder and Save (a hook becomes Active in play). Editing only that hook's text must not send its status back. Task 5 (`toSave` sends only changed keys per hook) and Task 4.
2. A stored value breaks the Builder's stricter field rules (a title over 120 characters, a prose sample holding `<`). Opening must show it unchanged, and an untouched value must not be sent as a change. Task 5.
3. A draft stored before this change (no Brain Rounds, rule text or scene styles) loads, auto-saves and launches. Task 5.
4. Duplicating a campaign too large for a draft (over `BuilderDraft.Settings.MaxDraftJsonBytes`) shows the server's refusal and leaves no draft behind. Task 9.
5. After a Delete on the Campaigns page the section's count and its cards agree, including when the deleted card was the last one loaded. Task 9.

---

## Task 1 — Campaign list title search

### Modify
1. `src/store/SqliteStore.mjs` `listCampaigns` (`:1457-1491`) -> `listCampaigns({ limit = 25, after = null, q = null } = {})`. `q` goes through `StorePagination.normalizeSearchQuery(q)`; when it is not null, both the page query and the count query gain `lower(title) LIKE ? ESCAPE '\'` with `StorePagination.buildLikePattern(...)`, the clause `BuilderDraftStore.listBuilderDrafts` uses (`BuilderDraftStore.mjs:88`). `total` is the number of matches. Order and cursor are unchanged.
2. `src/http/Router.mjs` `GET /api/campaigns` (`:1936-1952`): pass `q: searchParams.get('q')`.
3. `public/api.mjs` `listCampaigns` (`:545`) -> `listCampaigns({ limit = 25, after = null, q: query = null, signal = null } = {})`, building the query string as `listBuilderDrafts` does (`:2214`).

### Tests
- `tests/store.test.mjs` (beside `:386`): a substring matches in any ASCII case; `%` and `_` in `q` match literally; `total` equals the matches; paging a filtered list with `limit: 1` returns every match once; a blank or whitespace `q` is the unfiltered list; a 101-character `q` and a control character throw `RangeError`; a non-string throws `TypeError`.
- `tests/http.test.mjs`: `GET /api/campaigns?q=` returns the filtered page and total; the two invalid cases answer 400; a call without `q` is unchanged.

## Task 2 — The wizard carries rule text, scene styles and source portraits

### Modify `src/store/SqliteStore.mjs`
1. `Settings.WizardAllowedKeys` (`:251`) gains `'ruleTexts'` and `'sceneStyles'`. New `Settings.WizardRuleTextKeys: Object.freeze(['ruleId', 'text'])`. `Settings.WizardPlayerKeys` (`:338`) and `Settings.WizardCastKeys` (`:351`) gain `'sourceCampaignId'` and `'sourceCharacterId'`.
2. `createCampaignFromWizard` (`:8324`):
   - `ruleTexts`, when defined, must be an array (`TypeError 'ruleTexts must be an array.'`) of plain objects with exactly `WizardRuleTextKeys`.
   - Inside the transaction, right after `createCampaign(campaignDto)`: when `ruleTexts` is non-empty or `sceneStyles` is defined, call `this.updateCampaign(campaignId, { rules: <ruleTexts as { ruleId, text }>, sceneStyles })` with only the keys that are present. `updateCampaign` keeps its own validation and messages; a refusal rolls the whole launch back.
   - `#validateWizardCharacter`: `sourceCampaignId` and `sourceCharacterId` are both absent or null, or both non-empty strings; otherwise `RangeError 'sourceCampaignId and sourceCharacterId must be given together.'`. Neither is passed on to `createCharacter`.
   - Replace `#copyTemplateAvatarIfPresent(campaignId, character)` (`:11795`, called at `:8506` and `:8527`) with `#copyWizardAvatar(campaignId, character, sourceRef)`, `sourceRef` being `{ sourceCampaignId, sourceCharacterId } | null`. When `sourceRef` is not null and `this.getCharacterAvatar(sourceRef.sourceCampaignId, sourceRef.sourceCharacterId)` returns a portrait, that portrait is upserted for the new character. Otherwise the existing template copy runs. A missing source campaign, character or portrait never fails the launch.

### Tests
- `tests/builder-drafts-store.test.mjs` (beside `:651` and `:730`): `ruleTexts` sets the text and `textCustomized`; `sceneStyles` sets the text and the customized flag; an unknown rule id, an empty rule text, an unknown style key and a non-string style each roll the whole launch back (no campaign row, the draft named by `draftId` still there); a source portrait is copied for player and cast; the source portrait wins over a template portrait; unknown source ids fall back to the template portrait, or to none, and the launch succeeds; only one of the two ids throws.
- `tests/builder-drafts-http.test.mjs` (beside `:643`): the route accepts the four new keys and still refuses an unknown key.
- Run also, unchanged: `tests/zeta-plot-import.test.mjs`, `tests/solo-store.test.mjs`.

## Task 3 — Reading a campaign's setup

### Create `src/store/CampaignSetupReader.mjs`
`class CampaignSetupReader`: `constructor({ store, ruleDefaults })` (`TypeError` when either is missing); `read(campaignId)` -> the setup object, or `null` when the campaign does not exist. It only reads.

```
{ campaign,      // store.getCampaign(campaignId), unchanged
  copyTitle,     // StorePagination.clampCopyLabel(campaign.title, StorePagination.Settings.CopySuffix, BuilderDraft.Settings.MaxTitleLength)
  settings: { ruleToggles: [{ ruleId, enabled }], ruleTexts: [{ ruleId, text }], sceneStyles: { <style>: text } },
  player,        // a character (below) or null
  cast,          // characters, in listCharacters order
  glossary,      // [{ term, category, aliases, definition, deepNotes, knowledgeDomains, knownBy, secretNotes, alwaysActive }]
  hooks,         // store.listCampaignHooks(campaignId)
  protocol }     // { groups, sceneStyles, customizedStyles }, the body of GET /api/campaigns/:id/protocol
```

- A character is `{ sourceCampaignId, sourceCharacterId, sourceTemplateId, slug, name, aliases, tier, card, knowledgeDomains, avatarToken, avatarInitials, hasAvatar, avatarUpdatedAt, lorebookEntries }`. `sourceCampaignId` and `sourceCharacterId` are the campaign's and the character's own ids; `card` is `character.card.toObject()`; `lorebookEntries` are the character's current card entries with `author === EntryAuthor.Operator`, each `{ kind, about: entry.aboutName, text }`, read with `store.loadCurrentCardEntries`.
- Characters are every non-archived character, read by paging `store.listCharacters(campaignId, { includeArchived: false, limit: StorePagination.Settings.MaxLimit, after })` until `nextCursor` is null. `player` is the one with `isPlayer === true`; the rest are `cast`.
- `glossary` comes from `store.listAllGlossaryEntries(campaignId)`; `knownBy` is the slugs of the listed knowers that are in `player` or `cast`.
- `settings.ruleToggles` lists the campaign rules whose `enabled` differs from `ruleDefaults.byId(ruleId).enabled`; a rule with no default is left out. `settings.ruleTexts` lists the rules with `textCustomized === true`. `settings.sceneStyles` holds the customized styles only.

### Modify
1. `src/http/Router.mjs`: build one `CampaignSetupReader` in the constructor. In the campaign block (`:2086`) add `GET /api/campaigns/:id/setup` (`segments.length === 4`, `segments[3] === 'setup'`): `#requireCampaign`, then 200 with `read(campaignId)`. Refactor the protocol route (`:4443-4455`) and the reader to share the one place that builds `{ groups, sceneStyles, customizedStyles }`.
2. `public/api.mjs`: `getCampaignSetup(campaignId, { signal = null } = {})`.

### Tests — `tests/campaign-setup.test.mjs` (new; harness as `tests/builder-drafts-http.test.mjs:230`)
Every scalar equals the campaign's; a `round`-authored card entry and an archived character are absent; `knownBy` holds slugs; `ruleToggles`, `ruleTexts` and `sceneStyles` list only what differs from the defaults; `copyTitle` of a 120-character title is 120 characters and ends in ` (Copy)`; an unknown id is `null` in the store and 404 over HTTP; a read leaves the store's change sequence unchanged; `GET /api/campaigns/:id/protocol` answers as before.

## Task 4 — Saving a campaign's setup in one go

### Modify `src/http/Router.mjs`
1. Extract the `updated = ...` expression of `PATCH /api/campaigns/:id` (`:2184-2217`, the player switch and `updateCampaign`) together with its not-found check (`:2218-2223`) into `#applyCampaignPatch(campaignId, body)` -> the updated campaign. `PATCH /api/campaigns/:id` calls it and behaves as before.
2. Add `PATCH /api/campaigns/:id/setup`:
   - `Security.readJsonBody(request)`, `#requireCampaign`, `#requireIdleCampaign` on every request.
   - Frozen key lists in a new `Router.#Setup`: `SaveKeys ['campaign', 'hooks']`; `CampaignKeys ['title', 'premise', 'secretPremise', 'styleNotes', 'replyLength', 'prosePov', 'proseTense', 'proseSample', 'contentCeiling', 'refusalPolicy', 'visualStyle', 'encounterPublicOdds', 'encounterPrivateOdds', 'scribeInterval', 'brainAutoApply', 'timeRollOdds', 'playerCharacterId', 'rules', 'sceneStyles']`; `HookOpKeys ['create', 'update', 'delete']`; `HookUpdateItemKeys ['id', 'text', 'status', 'consequence']`.
   - `#assertAllowedKeys` on the body, on `campaign`, on `hooks`, on each `hooks.create` item (`SqliteStore.Settings.HookCreateKeys`) and on each `hooks.update` item. `create`, `update` and `delete` must be arrays; each `update` item needs a non-empty string `id`; each `delete` item is a non-empty string; `playerCharacterId` is null or a non-empty string.
   - Inside one `this.#store.runTransaction`: `#applyCampaignPatch(campaignId, body.campaign)` when `campaign` is present; then deletes, updates and creates, in that order, through `deleteCampaignHook`, `updateCampaignHook` and `createCampaignHook`. A hook id that is not in the campaign answers 404 `Router.#Entry.NotFound`.
   - 200 with `this.#campaignSetupReader.read(campaignId)`.
3. `public/api.mjs`: `saveCampaignSetup(campaignId, save, { signal = null } = {})`.

### Tests — `tests/campaign-setup.test.mjs`
- One save that changes the title, a rule text, a scene style and the player character, edits one hook, adds one and deletes one: all applied; the reply equals a fresh read.
- The same save with one refused part, once for each of: an empty rule text, an unknown hook id in `update`, an unknown hook id in `delete`, a 51st hook, an archived player character. Each answers 400 or 404 and leaves title, rules, styles, hooks, player and the change sequence as they were.
- A title-only save is refused with 409 while the campaign is busy (the idle lock as exercised at `tests/http.test.mjs:13729`).
- An unknown key at each of the four levels answers 400; `campaignType`, `sceneState`, `encounterConfig`, `models` and `sampling` inside `campaign` answer 400.
- A hook update carrying only `text` leaves that hook's status and consequence untouched.
- A Solo campaign saved without `scribeInterval` keeps its stored interval.
- CSRF is required (403). The existing `PATCH /api/campaigns/:id` tests pass unchanged.

## Task 5 — Draft state: the three additions, portrait sources, and the running-campaign state

### Modify
1. `src/store/BuilderDraft.mjs`: `Settings.AllowedDraftKeys` and `Settings.PlainObjectDraftKeys` gain `'sceneStyles'`; `emptyDraft()` gains `sceneStyles: {}`.
2. `public/components/BuilderDraftState.mjs`:
   - `createEmptyDraft` (`:561`): `cadence.brainAutoApply: null`; top-level `sceneStyles: {}`. `createEmptyCharacter` (`:632`): `sourceCampaignId: null`, `sourceCharacterId: null`.
   - `normalizeDraft` (`:710`): `cadence.brainAutoApply` is kept when boolean, else null; `sceneStyles` keeps string values under the seven `SceneStyleOptions` values; `ruleToggles` entries become `{ ruleId, enabled, text }` with `enabled` a boolean or null and `text` a string, kept when `enabled` is a boolean or the trimmed text is non-empty; `#normalizeCharacter` (`:2006`) keeps the two source ids when both are non-empty strings, and `hasAvatar` may be true when a `sourceTemplateId` or both source ids exist.
   - `toWizardPayload` (`:1771`): `brainAutoApply` when the type is not Solo and the value is not null; `ruleToggles` from entries with a boolean `enabled`; `ruleTexts` `[{ ruleId, text }]` from entries with non-empty trimmed text; `sceneStyles` from entries with non-empty trimmed text; `#buildWizardCharacter` (`:2257`) emits the two source ids when both are set.
   - `computeSectionStatuses` (`:1186`): a non-empty `sceneStyles` counts as world content.

### Create `public/components/BuilderCampaignState.mjs` (static class)
- `static toDraft(setup, { settings = null } = {})` -> a draft through `BuilderDraftState.normalizeDraft`. Scenario, cadence and models come from `setup.campaign`; `ruleToggles` merges `setup.settings.ruleToggles` and `ruleTexts` by rule id; `sceneStyles` from `setup.settings.sceneStyles`; the player, cast and glossary from the setup; `scenario.hooks` is the hook texts; the opening keeps its defaults. Values are copied as stored: the title and prose sample are not sanitised, cut or trimmed.
- `static toDuplicateDraft(setup, { settings = null } = {})` -> `toDraft` with `scenario.title` set to `setup.copyTitle`.
- `static createRunning(setup)` -> `{ campaignId, campaignType, playerCharacterId, characters: [{ id, name, slug }], hooks, ruleGroups, styleEntries, openGroups: new Set(), ruleErrors: new Set(), baseline }`. `characters` is the player and cast as `{ id: sourceCharacterId, name, slug }`, for the player pick. `hooks` is `GlossaryTab.createEmptyHooksState()` with `items` a copy of `setup.hooks` and `loaded: true`. `ruleGroups` and `styleEntries` are built from `setup.protocol` in the shapes `CampaignModal` builds from a protocol (`CampaignModal.mjs:579-597`). `baseline` holds what Save compares against: the campaign field values, the hook records and `playerCharacterId`.
- `static toSave(draft, running)` -> `{ campaign?, hooks? }`, or `null` when nothing changed. `campaign` holds only the fields whose value differs from the baseline, under the `CampaignKeys` names of Task 4; `rules` as `CampaignModal.mjs:1528-1559` builds them; `sceneStyles` as `:1560-1565`. `hooks.create` is the new items as `{ text, status, consequence }`; `hooks.update` is `{ id, ...only the keys that differ from the baseline record }`; `hooks.delete` is the baseline ids no longer present. For Solo, `scribeInterval` and `brainAutoApply` are never sent.
- `static validate(draft, running)` -> `{ valid, errors: [{ section, fieldId, message }] }`: the Scenario errors of `BuilderDraftState.validateFullDraft(draft)`; public odds, private odds, time roll odds and (not Solo) scribe interval may not be blank; every rule entry with empty trimmed text is added to `running.ruleErrors`, its group key to `running.openGroups`, and yields one World error with the message `'Rule text cannot be empty. Switch the rule off instead.'`.

| Campaign field | Draft key | Save key |
|---|---|---|
| `title`, `premise`, `secretPremise`, `styleNotes` | `scenario.*` | same names |
| `replyLength`, `prosePov`, `proseTense`, `proseSample`, `contentCeiling`, `refusalPolicy` | `scenario.*` | same names |
| `visualStyle` | `scenario.visualStyle` | `visualStyle` |
| `scribeInterval`, `timeRollOdds`, `encounterPublicOdds`, `encounterPrivateOdds` | `cadence.*` (strings) | same names (integers) |
| `brainAutoApply` | `cadence.brainAutoApply` | `brainAutoApply` |
| `playerCharacterId` | `running.playerCharacterId` | `playerCharacterId` |
| `models`, `encounterConfig` | `models`, `world.encounterConfig` | not saved from the Builder in this stage |

### Duplicate: what a duplicated campaign's draft holds (for the operator to check)

- **Carried:** the title as a copy; campaign type; premise, secret premise, style notes; reply length, POV, tense, prose sample, content ceiling, refusal policy; visual style (preset, aspect ratio, notes); scribe interval, time roll odds, public and private encounter odds; Scene-break Brain Rounds; model slots; encounter settings (forced relation, group size, region notes, the four weighted pools, the odds table); rules switched away from their default and custom rule texts; customized scene styles; story hooks as text. For the player and each cast member: name, slug, aliases, tier, the card's 21 fields and speech examples, knowledge domains, avatar token and initials, the Library card it came from, the portrait source, and the card entries written by the operator. For each lore entry: term, category, aliases, definition, deep notes, knowledge domains, who knows it, secret notes, always-active.
- **Not carried, because a draft has no field for it:** a card's hidden features and who knows them; a character's own model override; sampling values; hook status, consequence and code.
- **Not carried, because it is the play:** turns, the Book, findings, items, relationships and pacts, brain summaries and proposals, card entries written by brain rounds, encounter NPCs, scene images, the scene state, archived characters. The opening starts empty and every cast member starts as present in it.

### Tests
- `tests/builder-ui.test.mjs` (state tests, beside `:1130`): a draft without the new keys normalises to their defaults and its wizard payload carries none of the new keys; the payload carries each new key when set and omits `brainAutoApply` for Solo; `toDraft` of a setup followed by `toWizardPayload` reproduces the setup's scalars, rule toggles, rule texts, scene styles, hook texts and source ids; a 130-character title and a prose sample holding `<` survive `toDraft` unchanged and `toSave` of the untouched result is `null`; `toSave` after one field change holds that field only; editing a hook's text yields `{ id, text }` and nothing else; an added hook lands in `create`, a removed one in `delete`; `validate` reports blank odds and an emptied rule text.
- `tests/builder-drafts-store.test.mjs` (beside `:291`): a draft with `sceneStyles` is stored and read back; a non-object `sceneStyles` and an unknown top-level key are refused.

## Task 6 — The Builder with a draft: Brain Rounds, rule text, scene styles, source portraits

### Create
1. `public/components/BuilderRulesPanel.mjs` (static class):
   - `static buildDraftPanel({ documentRef, groups, ruleToggles, openKeys, disabled, onMutated, onRerender })` -> `HTMLElement`. It is the rule toggles block of `BuilderWorldSection.mjs:2155-2253` moved here, each rule gaining a textarea labelled `Custom rule text (optional)` whose placeholder is the default rule text.
   - `static buildRunningPanel({ documentRef, running, disabled, loadDefaults, onMutated, onRerender })` -> `HTMLElement`. It is the rules editor of `CampaignModal.mjs:1102-1232` over `running.ruleGroups`: a checkbox and a required textarea per rule, the inline error from `running.ruleErrors`, and `Reset rules to defaults` with the reset steps of `:1106-1159` and the failure text `'Could not load default rules: '`.
2. `public/components/BuilderSceneStylesPanel.mjs` (static class):
   - `static buildDraftPanel({ documentRef, sceneStyles, defaults, disabled, onMutated })`: seven textareas labelled from `SceneStyleOptions`, the default text as placeholder; an emptied textarea removes the key.
   - `static buildRunningPanel({ documentRef, running, disabled, loadDefaults, onMutated, onRerender })`: the editor of `CampaignModal.mjs:1271-1319` over `running.styleEntries`, with `Reset scene styles to defaults` and the failure text `'Could not load default scene styles: '`.

### Modify
1. `BuilderScenarioSection.mjs`: in "Models & Cadence" (`:730-814`), a select `builder-cadence-brain-auto-apply` labelled `Scene-break Brain Rounds` with the options of `CampaignModal.mjs:136-149` (`Inherit global setting`, `Auto-apply at scene breaks`, `Queue proposals for review`) writing null, true or false to `draft.cadence.brainAutoApply`; not rendered for Solo.
2. `BuilderWorldSection.mjs`: replace `:2155-2253` with `BuilderRulesPanel.buildDraftPanel`, followed by `BuilderSceneStylesPanel.buildDraftPanel`; `#ensureProtocolDefaultsLoaded` (`:2320`) also keeps `response.sceneStyles`.
3. `BuilderCharactersSection.mjs` `#buildPortraitElement` (`:2230`) takes `sourceCampaignId` and `sourceCharacterId`; when both are set and `hasAvatar` is true the image URL is `api.characterAvatarUrl(sourceCampaignId, sourceCharacterId, avatarUpdatedAt)`; otherwise the template URL as today.

### Tests — `tests/builder-ui.test.mjs`
The Brain Rounds select writes the three values and is absent for Solo; a custom rule text is stored on its toggle entry, survives a re-render and reaches the wizard payload; a rule set back to Inherit with no text leaves no entry, and with a text keeps `{ enabled: null, text }`; the live rule count (`:3252`) still updates; a scene-style text is stored and an emptied one removed; a character with source ids and `hasAvatar` renders the campaign portrait URL, and a template character the template URL; an end-to-end launch through a real `:memory:` store (as `:3074`) lands the rule text, the scene style and the Brain Rounds value on the campaign.

## Task 7 — The Builder with a running campaign: the shell and the Scenario step

### Modify `public/components/BuilderView.mjs`
1. New options: `onCampaignSaved = null`, `onOpenInspectorTab = null`, `onOpenCharacterSheet = null`, `runningCastSection = null`, `runningWorldSection = null`.
2. `open({ draftId = null, campaignId = null } = {})`. With a `campaignId` it calls `api.getCampaignSetup(campaignId)`, shows a loading state, then sets `#draft = BuilderCampaignState.toDraft(setup, { settings })` and `#running = BuilderCampaignState.createRunning(setup)`. Giving both ids throws `TypeError`. With a draft, or with neither, it behaves as today and `#running` is null.
3. With `#running` set:
   - `#markDraftMutated` marks the state changed and updates the header; it starts no timer and `#flushSave` is never called. `flushAndClose()` closes without saving.
   - Header: the campaign title and a pill `Running campaign` in place of the auto-save group.
   - The rail and the section host leave out `Section.Opening`.
   - Footer: `Cancel` (`builder-campaign-cancel-btn`, left) and `Save` (`builder-campaign-save-btn`, rightmost, busy label `Saving...`) replace Back / Next / Create Campaign.
   - Save: `BuilderCampaignState.validate`; on an error, jump to its section, mark and focus the field and show the message, as launch validation does (`:1353-1395`). Otherwise `BuilderCampaignState.toSave`; `null` shows the info banner `No changes to save.`; else `api.saveCampaignSetup(campaignId, save)`, rebuild `#draft` and `#running` from the reply, show the success banner `Campaign saved.` and call `onCampaignSaved(setup)`. A refusal shows the server's message in the alert host and keeps the edits.
   - Public `hasUnsavedChanges()` -> `#running !== null && BuilderCampaignState.toSave(#draft, #running) !== null`. Public `requestDiscardIfDirty(onProceed)`: with unsaved changes it opens `confirmModal` (title `Discard changes?`, message `Your changes to "<title>" have not been saved.`, confirm label `Discard`, busy label `Discarding...`) and calls `onProceed` on confirm; without them it calls `onProceed` at once. `Cancel` calls `requestDiscardIfDirty(() => onBackToPlay())`.
4. Every section render call passes `{ disabled, running: this.#running }`.

### Modify `public/components/BuilderScenarioSection.mjs` (when `running` is not null)
- The campaign type select is disabled. The "AI Generate Scenario & Hooks" panel (`:526-675`) is not rendered.
- The hook rows and "+ Add Hook" (`:677-727`) are replaced by `GlossaryTab.buildStoryHooksSection({ documentRef, idPrefix: 'builder-campaign-hook-', sectionClass, state: running.hooks, isStale, requestRender, onCreate, onUpdate, onDelete })`. The three callbacks change `running.hooks.items` only: `onCreate({ text })` returns a record `{ id: 'new-<n>', code: 'New', text, status: 'unused', consequence: '', isNew: true }`; `onUpdate(hookId, patch)` returns the merged record; `onDelete(hook)` returns nothing. Each then calls `onDraftMutated()`.
- The model slot selects (`:772-813`) are replaced by the note `Models and sampling for a running campaign are edited in the Inspector.` and a button `Open Inspector settings` (`builder-open-inspector-settings-btn`) calling `onOpenInspectorTab('settings')`.
- The four cadence fields carry the required marker; scribe interval stays hidden for Solo.

### Tests — `tests/builder-ui.test.mjs`
Opening with a `campaignId` requests the setup once and never calls a draft route; edits start no timer and no draft save even after the debounce time; the rail has four steps and no Create Campaign; the type select is disabled and the generate panel absent; Save with nothing changed calls no API; Save after a title change sends `{ campaign: { title } }` only, then shows the new title and reports no unsaved changes; adding, editing and deleting hooks send nothing until Save, and Save sends the three lists; a refusal keeps the edits and shows the message; blank odds block Save and focus the field; `requestDiscardIfDirty` asks only when something changed and does nothing on dismiss; `open` with both ids throws.

## Task 8 — The Builder with a running campaign: Player, Cast and World steps

### Create
1. `public/components/BuilderRunningCastSection.mjs`: `constructor({ documentRef, api, onDraftMutated, onRerender, onAlert, isOpenCheck, onOpenCharacterSheet })`; `renderPlayer(container, draft, { disabled, running })`; `renderCast(container, draft, { disabled, running })`; `close()`; `destroy()`.
   - `renderPlayer`: a select `builder-campaign-player-select` labelled `Player character`, first option `(None - Ensemble / Spectator)`, then `name (@slug)` for each entry of `running.characters`, writing `running.playerCharacterId`; below it the chosen character's name and a button `Open character sheet` calling `onOpenCharacterSheet(characterId)`.
   - `renderCast`: the campaign's non-archived characters from `api.listCharacters(running.campaignId, { limit: 25, after })`, read-only: name, `@slug`, tier, an `Open character sheet` button each; a `Showing N of M` line and `Load more`.
2. `public/components/BuilderRunningWorldSection.mjs`: `constructor({ documentRef, api, onDraftMutated, onRerender, onAlert, isOpenCheck, onOpenInspectorTab })`; `render(container, draft, { disabled, running })`; `close()`; `destroy()`. In order: `BuilderRulesPanel.buildRunningPanel`; `BuilderSceneStylesPanel.buildRunningPanel` (both with `loadDefaults: () => api.getProtocolDefaults()`); a read-only lore list from `api.listGlossary(running.campaignId, { limit: 25, after })` (term and category, `Showing N of M`, `Load more`) with a button `Edit lore in the Inspector` calling `onOpenInspectorTab('glossary')`; a card `Encounter settings` with the note `Encounter settings for a running campaign are edited in the Inspector.` and a button `Open encounter settings` calling `onOpenInspectorTab('encounters')`.

### Modify `public/components/BuilderView.mjs`
When `#running` is not null the Player and Cast steps render through the running cast section and the World step through the running world section; otherwise the existing sections. `close()`, `destroy()` and `resetDraftUiState()` reach the new sections as they reach the old.

### Tests — `tests/builder-ui.test.mjs`
These re-establish what the `CampaignModal` rules tests proved (`tests/ui.test.mjs:19754`, `:19848`, `:19888`, `:20076`, `:20136`, `:20199`): Save sends only the changed rules and styles; an emptied rule text is refused with the message, opens its group and sends nothing; open groups survive a re-render; Reset rules keeps persisted custom rules and clears rule errors; Reset scene styles leaves the rules alone and Save compares against the stored values; a failed defaults load shows the two failure texts. Also: the player pick sends `playerCharacterId`; the cast and lore lists page with `Load more` and their counts equal the totals; no control in either list edits a character or an entry; each link calls its callback with the right argument.

## Task 9 — The Campaigns page

### Create `public/components/CampaignsView.mjs`
`constructor({ container, documentRef = null, api, confirmModal, getSettings = null, searchDebounceMs = 250, successAutoDismissMs = AlertBanner.DefaultSuccessAutoDismissMs, onPlay, onEdit, onContinue, onNew, onDeleteCampaign })`; `async open()`; `close()`; `async refresh()`; `destroy()`. Rendering goes through `FocusKeeper.keep`. Markup and classes follow `LibraryView` (`library-shell`, `library-header`, `library-title`, `library-toolbar`, `library-grid`, `library-card`, `tag-pill`, `action-row-end`, `pager-footer`).

- Heading `Campaigns`; search input `campaigns-search-input` (placeholder `Search campaigns and drafts...`, `maxLength` 100, debounced by `searchDebounceMs`); button `+ New campaign` (`campaigns-new-btn`) calling `onNew()`.
- Section `Running campaigns (N)` from `api.listCampaigns({ limit: 25, after, q })`. Card: the emblem (`CampaignIcon.resolveIcon(campaign).href`), title, a pill `Ensemble` or `Solo`, the line `Day <day>, <timeLabel>, <location>` from `campaign.sceneState` when all three are present, the line `Changed <first ten characters of updatedAt>`, and the buttons `Play` (`campaigns-play-<id>`), `Edit` (`campaigns-edit-<id>`), `Duplicate` (`campaigns-dup-<id>`, busy `Duplicating...`) and `Delete` (`campaigns-del-<id>`, danger, rightmost).
- Section `Drafts (N)` from `api.listBuilderDrafts({ limit: 25, after, q })`. Card: title or `Untitled draft`, a pill `Draft`, the line `<type>, <castCount> cast, <glossaryCount> lore, <hookCount> hooks`, and the buttons `Continue` (`campaigns-draft-continue-<id>`), `Duplicate` (`campaigns-draft-dup-<id>`) and `Delete` (`campaigns-draft-del-<id>`, danger, rightmost).
- Each section has its own `Showing N of M` line, `Load more` button, loading note and empty note (`No campaigns found.`, `No drafts found.`). `N` in each heading is that list's `total`.
- `Play` -> `onPlay(campaign)`. `Edit` -> `onEdit(campaign)`. `Continue` -> `onContinue(draft.id)`.
- Campaign `Duplicate`: `api.getCampaignSetup(id)`, `BuilderCampaignState.toDuplicateDraft(setup, { settings: getSettings() })`, `api.createBuilderDraft({ title: setup.copyTitle, campaignType: setup.campaign.campaignType, activeSection: BuilderDraftState.Section.Scenario, draft })`, then `onContinue(created.draft.id)`. A failure at either step shows the server's message and creates nothing.
- Campaign `Delete` -> `await onDeleteCampaign(campaign)`; the caller owns the confirmation and calls `refresh()`.
- Draft `Duplicate`: `api.duplicateBuilderDraft(id, {})`, the success banner `Draft duplicated.`, `refresh()`. Draft `Delete`: `confirmModal` with the texts `BuilderView` uses today (`Text.DeleteDraftTitle`, `DeleteDraftMsgPrefix`, `DeleteDraftMsgSuffix`, `DeleteDraftConfirm`, `DeleteDraftBusy`), then `api.deleteBuilderDraft(id)`, the banner `Draft deleted.`, `refresh()`.
- `refresh()` reloads both sections from their first page with the current search.

### Modify
`public/styles.css`: `.campaigns-view` joins the `.library-view` rules (`:3439` and the 768px rule near `:4881`); add `.campaigns-section-title`. Tokens only.

### Tests — `tests/campaigns-ui.test.mjs` (new; fake DOM and shell as `tests/library-ui.test.mjs:470`, `:1082`)
Both sections render with headings equal to the totals; search sends `q` to both lists after the debounce and aborts the stale request; `Load more` appends without repeating a card; each button calls its callback or API with the right id; a campaign Duplicate sends the copy title and a draft whose scenario, rules, scene styles, hook texts and source ids come from the setup, with an empty opening, and then calls `onContinue`; a Duplicate whose draft create is refused with 413 or 400 shows the message, calls no callback and leaves the drafts section as it was (review focus 4); a failed setup read does the same; after a campaign Delete the section reloads from its first page and heading, cards and `Showing` line agree, also when the deleted card was the last one loaded and when one loaded page remains (review focus 5); draft Delete asks first and does nothing on dismiss; every request shows a loading state; the scene line is left out when the scene state lacks a part.

## Task 10 — Switch the shell over and remove the old paths

### Modify
1. `public/index.html`: remove `#new-campaign-btn` and `#edit-campaign-btn`; replace `#campaign-builder-btn` with `<button id="campaigns-view-btn" type="button" class="btn btn-secondary btn-compact" aria-pressed="false">Campaigns</button>`; add `<section id="campaigns-view" class="campaigns-view is-hidden" aria-label="Campaigns"></section>` before `#builder-view`.
2. `public/app.mjs`:
   - `#WorkspaceView` (`:290`) gains `Campaigns: 'campaigns'`, `CampaignsTitle: 'Campaigns — Worlds'`, `CampaignsLabel: 'Campaigns'`, `CampaignsButtonSelector: '#campaigns-view-btn'`, `CampaignsViewSelector: '#campaigns-view'`. `#syncDocumentIdentity` (`:3226`) uses the new title for that view.
   - Remove the `CampaignModal` import (`:7`), field (`:382`) and construction (`:771-851`); the `New` and `Edit` fields, lookups, handlers and top-bar rules (`:356`, `:359`, `:496`, `:499`, `:2406-2412`, `:2425-2436`, `:3310`, `:3322`); `#openCampaignBuilder` (`:4561`).
   - The delete flow of `:812-849` becomes `#requestDeleteCampaign(targetCampaign)`, unchanged except that its `onConfirm` ends with `await this.#campaignsView.refresh()`.
   - Build `CampaignsView` with `onPlay: (campaign)` -> `await selectCampaign(campaign.id)`, then Play; `onEdit: (campaign)` -> `await selectCampaign(campaign.id)` when it is not the active one, then Builder with `{ campaignId }`; `onContinue: (draftId)` -> Builder with `{ draftId }`; `onNew` -> Builder with `{}`; `onDeleteCampaign` -> `#requestDeleteCampaign`.
   - Build `BuilderView` with `onBackToPlay` -> the Campaigns view; `onCampaignSaved: (setup)` -> `#applyUpdatedCampaign(setup.campaign)`, and for the active campaign `#activeHooks = setup.hooks`, `#inspectorDrawer.applyLiveHooks(setup.hooks)` and `#requestBrainRefresh(setup.campaign.id)`; `onOpenInspectorTab: (tabId)` -> `#setWorkspaceView(Play, { onEnteredPlay })` where `onEnteredPlay` runs `#ensureInspectorVisible()` and `#inspectorDrawer.setTab(tabId)`; `onOpenCharacterSheet: (characterId)` -> `#setWorkspaceView(Play, { onEnteredPlay })` where `onEnteredPlay` runs `#openCharacterPopup(characterId)`. `onCampaignCreated` stays as it is.
   - `#setWorkspaceView` (`:3132`): leaving the Builder with `#builderView.hasUnsavedChanges()` goes through `#builderView.requestDiscardIfDirty(...)`, as leaving the Library does. `#enterWorkspaceView` (`:3185`) gains the Campaigns branch (hide the grid, Builder and Library; show the container; `#campaignsView.open()`), and each other branch hides the Campaigns container.
   - `#renderTopBar` (`:3270`): the Campaigns button is disabled while a turn is running; pressed, with the active class and the text `Back to Play`, in the Campaigns view and in the Builder; otherwise `Campaigns`. A click goes to Play from either of those views and to Campaigns from Play or the Library.
3. `public/components/BuilderView.mjs`: remove the "Saved Drafts" toggle and panel, "+ New Draft", the drafts list state and `#loadDraftsList` (`:727-784`, `:1008-1053`, `:1068-1268`) and the texts only they use; `open()` with neither id shows an empty draft and no longer loads the newest one; the back button becomes `Back to Campaigns` (`builder-back-btn`). The legacy browser-draft import stays.
4. `public/api.mjs`: remove `createCampaign` (`:559`). The `POST /api/campaigns` route stays.
5. `public/styles.css`: remove `.campaign-modal-card` (`:5021`) and the `.builder-drafts-panel`, `.builder-draft-list` and `.builder-draft-card` rules (`:3900-3926`) once nothing uses them.
6. `README.md`: the paragraphs describing `New`, `Edit` and the Builder's drafts panel describe the Campaigns page and the Builder instead.

### Delete
`public/components/CampaignModal.mjs` (operator-approved 2026-12-20), with its entries in the asset lists `tests/ui.test.mjs:1667` and `:2987`.

### Tests
- `tests/ui.test.mjs`: `createRootShell()` (`:933-973`) loses the two buttons and gains `#campaigns-view-btn`, `#campaigns-view` and `#builder-view`. Removed with the modal: `:18600`, the describe at `:19539`, `:22153`, `:22177`, `:25081`, `:25125`, `:25307`, `:25388`, `:25822`, `:30927`, and the `CampaignModal` parts of `:34503`, `:38634` and `:42363`. Re-pointed to the new paths, each keeping what it asserts: `:8103`, `:24983` and `:39651` delete through the Campaigns card; `:17965`, `:24734` and `:39618` save through the Builder; `:28236` edits hooks in the Builder and checks the Inspector after Save.
- `tests/builder-ui.test.mjs`: `:1117` and `:1264` assert the new button and the four-way switching; the drafts-panel parts of `:1646` and `:2153` go, their save, retry and launch parts stay; add: the Builder opens empty with no id, opens a draft by id, and leaving a running campaign with unsaved edits asks first.
- `tests/library-ui.test.mjs`: `:1143` and `:1158` use the new button set.
- `tests/campaigns-ui.test.mjs`: through a real `WorldsApp`, Play selects and switches; Edit selects the campaign and opens the Builder on it; New opens an empty draft; a launch still ends in Play on the new campaign; deleting the last campaign empties the play state and the page.

## After the last task

The operator's check in the real app, from the design's section 11: one Save changing a title, a rule text, a scene style and a hook; a forced failure that applies none; duplicate Finally Unsealed, check setup and no story, launch and see the portraits; create from a draft; delete a draft and a throwaway campaign. Also the Campaigns page and the Builder's Save bar at 390px wide.
