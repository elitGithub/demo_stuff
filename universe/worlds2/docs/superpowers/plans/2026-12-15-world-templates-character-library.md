# UI & Workspace Overhaul — Phase 2A: World Templates & Character Library Plan

Date: 2026-12-15
Spec: `docs/superpowers/specs/2026-12-15-world-templates-character-library-design.md`
Scope: `universe/worlds`
Test command: `npm --prefix /var/www/demo_stuff/universe/worlds test`

> **Code-law & workflow constraints for every task:**
> - One declaration per file; frozen `Settings` constants (no magic strings/numbers); tag-only JSDoc (`@param` with `[optional]` brackets, `@returns`, `@throws`) on every method/function; braces always; no single-letter or `_` identifiers; no single-caller private helpers; zero unused symbols; reuse shared helpers across routes/components.
> - Tests follow all code laws too and use isolated temporary or `:memory:` SQLite databases only (never `local/worlds.sqlite`).
> - Zero edits to `public/components/CampaignBuilderModal.mjs`.
> - Run `.agents/skills/code-law-audit/scripts/audit-js-diff.mjs` and inspect `git diff` line by line before reporting back.

---

## Task 1 — Schema v15, Domain Models, Starter Seeds & `LibraryStore`

### Files to Create
1. `src/store/enums/CharacterTemplateRole.mjs`
   - Frozen enum: `Player: 'player'`, `Cast: 'cast'`, `AllValues: Object.freeze(['player', 'cast'])`, `label(value)`, `fromName(text)`.
2. `src/store/enums/TemplateVariableType.mjs`
   - Frozen enum: `Text: 'text'`, `Select: 'select'`, `Multiline: 'multiline'`, `AllValues: Object.freeze(['text', 'select', 'multiline'])`, `label(value)`, `fromName(text)`.
3. `src/store/WorldTemplate.mjs`
   - Static frozen `Settings` reusing `SqliteStore.Settings.GlossaryForbiddenPattern`, `SqliteStore.Settings.MultilineForbiddenPattern`, `EncounterConfig.Settings.MaxWeightedEntries` (`30`), `MaxLabelLength` (`80`), `MinWeight` (`1`), `MaxWeight` (`10000`), `MaxRegionNotesLength` (`1000`), and limits:
     - `MaxNameLength: 120`, `MaxDescriptionLength: 1000`, `MaxTags: 12`, `MaxTagLength: 40`
     - `MaxVariables: 30`, `MaxVariableLabelLength: 80`, `MaxVariableDefaultLength: 400`, `MaxVariableOptions: 20`, `MinSelectOptions: 2`, `MaxVariableOptionLength: 120`, `MaxVariableHelpLength: 200`
     - `VariableKeyPattern: /^[a-z][a-z0-9_]{0,39}$/`
     - `PlaceholderPattern: /\[\[([a-z][a-z0-9_]{0,39})\]\]/g`
     - `MaxEntries: 80`, `MaxEntryTermLength: 120`, `MaxEntryAliases: 20`, `MaxEntryDefinitionLength: 4000`, `MaxEntrySecretNotesLength: 2000`
     - `MaxRuleToggles: 60`, `AllowedDefaultKeys: Object.freeze(['encounterDefaults', 'ruleToggles'])`, `AllowedEncounterDefaultKeys: Object.freeze(['species', 'genders', 'ageBrackets', 'stances', 'regionNotes'])`
   - Static methods:
     - `WorldTemplate.validateInput(raw, { ruleDefaults, partial = false })` -> normalized frozen DTO `{ builtinKey, name, description, tags, variables, entries, defaults }` (assigning UUIDs to entry items missing `id`, normalizing `\r\n?` -> `\n` on multiline fields, rejecting duplicate variable keys, duplicate case-insensitive entry terms, unknown `defaults` keys, or unknown `ruleId`s).
     - `WorldTemplate.resolve(template, { variableValues = {}, selectedEntryIds = null } = {})` -> frozen `{ entries, defaults, resolvedVariables, warnings, errors }`:
       - Prototype-safe `Map` built from `template.variables` + `Object.hasOwn` checks on `variableValues`.
       - Single-pass `PlaceholderPattern` replacement across `term`, `aliases`, `definition`, `secretNotes` (no recursive expansion).
       - Unknown `[[key]]` tokens stay literal and emit structured warnings.
       - Post-resolution check against full glossary limits (`term` `1..120`, non-empty `aliases` `1..120` <= 20, `definition` `1..4000`, `secretNotes` `0..2000`, forbidden-char compliance, no duplicate case-insensitive resolved `term`s); populates `errors` on overflow/invalidity.
4. `src/store/CharacterTemplate.mjs`
   - Static frozen `Settings`: `MaxLabelLength: 120`, `MaxNameLength: ScribeAnswer.Settings.MaxLabel` (`60`), `SlugPattern: /^[a-z0-9][a-z0-9_-]{0,47}$/`, `MaxAliases: 20`, `MaxLorebookEntries: 40`, `FallbackPlayerSlug: 'player-character'`, `FallbackCastSlug: 'character'`.
   - Static methods:
     - `CharacterTemplate.deriveSlug(name, role)` -> valid lowercase ASCII slug matching `SlugPattern`, never `'narrator'`.
     - `CharacterTemplate.validateInput(raw, { partial = false })` -> normalized frozen DTO `{ role, label, name, slug, aliases, tier, card, lorebookEntries, avatarToken, avatarInitials }`:
       - Enforces `CharacterTemplateRole`, `CharacterTier` (forced to `CharacterTier.Main` when `role === CharacterTemplateRole.Player`), rejects `ScribeText.normaliseName(name) === ScribeAnswer.Settings.NarratorName` and `slug === 'narrator'`.
       - Validates `card` via `new CharacterCard({ ...rawCard, filedFactIds: {} })` (always stripping `filedFactIds`).
       - Validates `lorebookEntries` via `CardEntryRules` (`kind` in `RoundKinds`, `about` required iff `relationship`, `text` non-empty within `MaxTextLength`).
5. `src/store/world-template-seeds.json`
   - 6 curated starter templates distilled cleanly from `docs/sourcebook examples/` (`grounded-medieval-fantasy`, `guild-dungeon-expedition`, `module-tactical-magic`, `module-multi-guild-politics`, `module-biome-encounters`, `module-feudal-marriage-polygyny`) with zero yen references, zero `{{user}}`, zero `<`/`>`, zero Fate `"servant"` / `"Elyndor"` leftovers, and valid `[[key]]` variables + optional `defaults`.
6. `src/store/WorldTemplateSeeds.mjs`
   - `WorldTemplateSeeds.load({ ruleDefaults, seedsPath })` -> loads, validates through `WorldTemplate.validateInput` (ensuring every seed obeys every production limit and resolves cleanly with zero warnings/errors), and returns frozen starter list.
7. `src/store/LibraryStore.mjs`
   - Constructor takes `{ db, runTransaction, bumpChangeSeq, ruleDefaults, clock, getCampaign, listAllGlossaryEntries, getCharacter, getCharacterAvatar, loadCurrentCardEntries, listCampaignRules }`.
   - Never opens raw `BEGIN`/`COMMIT` transactions or calls `onChange` directly; wraps every mutation in `runTransaction(() => { ...; bumpChangeSeq(); })`.
   - Methods:
     - `seedStarterWorldTemplatesIfNeeded()`
     - `listWorldTemplates({ limit = 25, after = null, q = '' } = {})` -> `{ items, total, nextCursor }`
     - `getWorldTemplate(id)` -> full template or `null`
     - `createWorldTemplate(input)` / `updateWorldTemplate(id, patch)` / `deleteWorldTemplate(id)` / `duplicateWorldTemplate(id, { name } = {})`
     - `restoreStarterWorldTemplates({ builtinKey = null, overwriteExisting = false } = {})` -> `{ restoredIds, skippedKeys }`
     - `saveWorldTemplateFromCampaign(campaignId, { name, description = '', tags = [], includeEncounters = false, includeRules = false } = {})` (fails loudly with `RangeError` if glossary count > 80)
     - `listCharacterTemplates({ role = null, limit = 25, after = null, q = '' } = {})` -> `{ items, total, nextCursor }` (joins `character_template_avatars` metadata without blobs)
     - `getCharacterTemplate(id)` -> full character template + `hasAvatar`, `avatarUpdatedAt`, `avatarPrompt`, or `null`
     - `createCharacterTemplate(input)` / `updateCharacterTemplate(id, patch)` / `deleteCharacterTemplate(id)` / `duplicateCharacterTemplate(id, { label, role } = {})`
     - `getCharacterTemplateAvatar(templateId)` / `upsertCharacterTemplateAvatar(templateId, { mimeType, imageBlob, prompt })` / `deleteCharacterTemplateAvatar(templateId)`
     - `saveCharacterTemplateFromCampaign(campaignId, characterId, { label = '', role = null } = {})` (fails loudly with `RangeError` if current `card_entries` > 40; copies avatar blob if present; strips `filedFactIds`)

### Files to Modify
1. `src/store/schema.sql`
   - Add `world_templates`, `character_templates` (placed **before** `characters`), `character_template_avatars`, `characters.source_template_id TEXT REFERENCES character_templates(id) ON DELETE SET NULL`, and indexes `idx_world_templates_updated_at`, `idx_character_templates_role_updated`, `idx_characters_source_template_id`.
2. `src/store/SchemaUpgrades.mjs`
   - Bump `SchemaUpgrades.Latest = 15`; add `LibraryStepVersion: 15`, `SourceTemplateIdColumn: 'source_template_id'`, and DDL constants; add step 15 creating `world_templates`, `character_templates`, `character_template_avatars`, idempotently adding `characters.source_template_id` (`!hasColumn`), and creating all 3 indexes.
3. `src/store/SqliteStore.mjs`
   - Add pre-`schemaSql` v15 guard alongside the existing `PresenceStepVersion` guard (if `existedBefore && storedVersion < SchemaUpgrades.Latest && !SchemaUpgrades.hasColumn(db, 'characters', 'source_template_id')`, run step 15 before `schemaSql`).
   - Instantiate `#libraryStore = new LibraryStore(...)` and call `#libraryStore.seedStarterWorldTemplatesIfNeeded()` after schema setup.
   - Expose clean delegating methods on `SqliteStore` for all `LibraryStore` operations.
   - Add `'sourceTemplateId'` to `WizardPlayerKeys`, `WizardCastKeys`, `WizardCharacterOptionalFields`, `createCharacter`, `createCampaignFromWizard`, and `#mapCharacter` (validating non-null `sourceTemplateId` exists in `character_templates`).

### Break Tests (`tests/library-store.test.mjs`)
- Fresh DB boots cleanly at v15 with all 6 starter templates seeded and every starter resolving with zero warnings/errors.
- Upgrade from an existing v14 DB (with campaigns, characters, avatars) succeeds without `no such column: source_template_id`, preserves existing rows, sets `sourceTemplateId: null`, and is idempotent on reopen.
- Starter seed persistence: deleting a starter template and reopening the DB does NOT resurrect it; `restoreStarterWorldTemplates()` restores only missing starters by default, and `overwriteExisting: true` / targeted `builtinKey` resets modified starters while preserving `id`.
- `WorldTemplate` break cases: invalid variable key (`Bad-Key`, `1abc`), `select` with < 2 options or default outside options, duplicate case-insensitive entry terms, `<`/`>`/`\t`/`\u2028` forbidden chars, unknown `defaults` key, unknown `ruleId`, `EncounterConfig` weight > 10000 or label > 80.
- `WorldTemplate.resolve` break cases: single-pass non-recursive substitution (`a = "[[b]]"` does not expand `b`), prototype-safe keys (`constructor`, `toString`, `__proto__`), unknown `[[typo]]` reported in `warnings` and left literal, override pushing `definition` > 4000 or emptying an alias reported in `errors`.
- `CharacterTemplate` break cases: `name` > 60 chars, `"Narrator"` name or slug, invalid slug chars, non-ASCII name falls back cleanly to valid slug, `role: 'player'` forces `tier: 'main'`, `filedFactIds` stripped on create/update, invalid `lorebookEntries` rejected.
- Provenance & isolation: creating campaign character with valid `sourceTemplateId` stores FK; unknown `sourceTemplateId` throws; deleting the `character_template` sets `characters.source_template_id = NULL` without deleting campaign character or avatar.
- Save from campaign: `saveWorldTemplateFromCampaign` copies glossary + optional `encounterDefaults` + rule diff and throws `RangeError` when campaign has 81 glossary entries; `saveCharacterTemplateFromCampaign` strips `filedFactIds`, copies avatar blob + `card_entries`, throws `RangeError` when character has 41 current `card_entries`, and subsequent template edits do not mutate the campaign character.
- Keyset pagination (`after`, `{ items, total, nextCursor }`), `?q=` search, and commit-safe `local_change_seq` / `onChange` notifications (zero premature `onChange` on rolled-back transaction; no-op boot does not bump seq).

---

## Task 2 — Library HTTP API, Shared Avatar Helpers & `WorldsApi` Client

### Files to Modify
1. `src/http/Router.mjs`
   - Extract shared private helpers used by both campaign character avatars and library character template avatars:
     - `#sendAvatarBlob(request, response, { entityId, avatar, searchParams })` (ETag, weak-ETag/`*` `If-None-Match` -> `304`, `Cache-Control`, `SecurityHeaders`).
     - `#readValidatedAvatarUpload(request)` (reads JSON body with `PutMaxBodyBytes`, validates `PutKeys`, normalizes `prompt`, runs `AvatarImage.decodeAndValidate`).
     - `#generateAvatarImage(request, response, { campaignId, campaignTitle, characterName })` (validates `model`/`prompt`/catalog `supportsImageOutput`/API key, calls `this.#client.generateImage`, returns `{ mimeType, dataBase64, model, prompt, usage }`).
   - Include `POST /api/library/characters/:id/avatar/generate` in `isLlmRoute` (30/min `llm` rate-limit bucket).
   - Add `'sourceTemplateId'` to `POST /api/campaigns/:id/characters` allowed keys.
   - Mount World Template routes under `/api/library/world-templates`:
     - `GET /api/library/world-templates` (`limit`, `after`, `q`) -> `200 { items, total, nextCursor }`
     - `POST /api/library/world-templates` -> `201 { template }`
     - Static `/api/library/world-templates/restore-starters` matched **before** `:id` (`POST` -> `200 { restoredIds, skippedKeys }`, other methods -> `405`)
     - `GET / PATCH / DELETE /api/library/world-templates/:id`
     - `POST /api/library/world-templates/:id/duplicate` -> `201 { template }`
     - `POST /api/library/world-templates/:id/preview` -> `200 { resolved }`
     - `POST /api/campaigns/:id/save-as-world-template` -> `201 { template }`
   - Mount Character Template routes under `/api/library/characters`:
     - `GET /api/library/characters` (`role`, `limit`, `after`, `q`) -> `200 { items, total, nextCursor }`
     - `POST /api/library/characters` -> `201 { characterTemplate }`
     - `GET / PATCH / DELETE /api/library/characters/:id`
     - `POST /api/library/characters/:id/duplicate` -> `201 { characterTemplate }`
     - `GET / PUT / DELETE /api/library/characters/:id/avatar`
     - `POST /api/library/characters/:id/avatar/generate` -> `200 { mimeType, dataBase64, model, prompt, usage }`
     - `POST /api/campaigns/:id/characters/:charId/save-to-library` -> `201 { characterTemplate }`
2. `public/api.mjs`
   - Add `WorldsApi` methods:
     - `listWorldTemplates({ limit, after, q, signal })`, `getWorldTemplate(id, opts)`, `createWorldTemplate(payload, opts)`, `updateWorldTemplate(id, payload, opts)`, `deleteWorldTemplate(id, opts)`, `duplicateWorldTemplate(id, payload, opts)`, `previewWorldTemplate(id, payload, opts)`, `restoreStarterWorldTemplates(payload, opts)`, `saveCampaignAsWorldTemplate(campaignId, payload, opts)`.
     - `listCharacterTemplates({ role, limit, after, q, signal })`, `getCharacterTemplate(id, opts)`, `createCharacterTemplate(payload, opts)`, `updateCharacterTemplate(id, payload, opts)`, `deleteCharacterTemplate(id, opts)`, `duplicateCharacterTemplate(id, payload, opts)`, `characterTemplateAvatarUrl(templateId, version)`, `putCharacterTemplateAvatar(templateId, payload, opts)`, `deleteCharacterTemplateAvatar(templateId, opts)`, `generateCharacterTemplateAvatar(templateId, payload, opts)`, `saveCharacterToLibrary(campaignId, characterId, payload, opts)`.

### Break Tests (`tests/library-http.test.mjs`)
- CSRF enforcement: every new `POST`/`PATCH`/`PUT`/`DELETE` route rejects missing/bad CSRF token with `403`.
- World Template CRUD + `after` pagination + `?q=` search + duplicate + preview (`warnings` & `errors` returned with `200`, zero DB mutation) + `restore-starters` (`POST` succeeds; `GET /api/library/world-templates/restore-starters` returns `405`, not `404`).
- Character Template CRUD + `role` filter + duplicate with role switch + invalid `role`/`name`/`slug` -> `400`.
- Library avatar flow: `PUT` rejects spoofed/non-image bytes -> `400`; `GET` serves binary + ETag + `304` on `If-None-Match`; `DELETE` removes blob; `POST .../avatar/generate` returns `{ mimeType, dataBase64, model, prompt, usage }` with `campaignId: null` / `campaignTitle: null` and hits the `llm` rate-limit bucket (`429` past limit).
- Existing campaign avatar routes continue passing identically through shared helpers.
- `POST /api/campaigns/:id/characters` accepts valid `sourceTemplateId` and rejects nonexistent `sourceTemplateId` (`400`/`404`); `POST /api/campaigns/:id/save-as-world-template` and `POST /api/campaigns/:id/characters/:charId/save-to-library` return `201` (and `404` on missing campaign/character, `400` on >80 glossary / >40 `card_entries`).

---

## Task 3 — Full-Page Library Shell, `WorldTemplateEditor` & `GlossaryTab` Save-as-Template

### Files to Create
1. `public/components/LibraryView.mjs`
   - Full-page workspace component with 3 sub-tabs (`World Templates`, `Player Personas`, `Cast Cards`), live server `total` counts, debounced search (`?q=`, `AbortController`), `+ New`, **Restore starters** (with optional overwrite confirm via `ConfirmModal`), paginated card grid + **Load more** (`nextCursor`), `Edit`/`Duplicate`/`Delete` (`ConfirmModal`), and inline editor switching with unsaved-changes guard.
   - Exposes `open({ tab, templateId, characterTemplateId })` so external entry points (such as **Open Library** from `GlossaryTab`) can jump directly to a saved template.
2. `public/components/WorldTemplateEditor.mjs`
   - Full-page inline editor (no modal):
     - Sticky header: `<- Back`, title, **Preview resolved** toggle, **Cancel** (left), **Save** (rightmost), **Duplicate**, **Delete** (`ConfirmModal`).
     - Identity fields (`Name *`, `Description`, `Tags`).
     - Editable Variables table/cards (`key`, `label`, `type`, `defaultValue`, `options` for `select`, `helpText`, `[[key]]` token pill, add/remove).
     - World Lore Entries section: collapsible inline **AI Generate Entries** (`api.generateGlossary` with `AbortController` + loading state) + manual add/edit/remove entry cards (`term *`, `category`, `aliases`, `alwaysActive`, `defaultIncluded`, `definition *` with counter, `secretNotes` with counter).
     - Collapsible **Optional World Defaults** section: `encounterDefaults` (`species`, `genders`, `ageBrackets`, `stances`, `regionNotes`) + inline **AI Generate** (`api.generateEncounterConfig`), plus tri-state `ruleToggles` (`Inherit` / `Force On` / `Force Off`) loaded from `GET /api/protocol/defaults`.
     - Inline **Resolved Preview** panel: dynamic controls for declared variables + entry checkboxes, calling `api.previewWorldTemplate` (prompting to save unsaved changes first so preview always matches server resolution) and rendering resolved entries, warnings, and length errors.

### Files to Modify
1. `public/index.html`
   - Add `<button id="library-view-btn" type="button" class="btn btn-secondary btn-compact" aria-pressed="false">Library</button>` in `#top-bar` beside `Builder`.
   - Add `<section id="library-view" class="library-view is-hidden" aria-label="Library"></section>` inside `#app` alongside `.workspace-grid`.
2. `public/app.mjs`
   - Add `#activeWorkspaceView` (`'play'` | `'library'`) state and `#setWorkspaceView(view, options)`:
     - Entering `'library'` calls `inspectorDrawer.setOpen(false)`, hides `.workspace-grid`, shows `#library-view`, disables Play-only top-bar controls (`#inspector-toggle-btn`, `#campaign-select`, `#new-campaign-btn`, `#edit-campaign-btn`), updates `#library-view-btn` `aria-pressed`, and sets `document.title = 'Library — Worlds'`.
     - `#syncDocumentIdentity` respects `#activeWorkspaceView === 'library'` so the 10-second health poll never overwrites the Library title.
     - Returning to `'play'` restores `.workspace-grid` without touching `ChatView` DOM, scroll position, or `ComposerBar` draft.
   - Wire `LibraryView` and pass `onOpenLibrary` into `InspectorDrawer` / `GlossaryTab`.
3. `public/components/GlossaryTab.mjs` & `public/components/InspectorDrawer.mjs`
   - Add compact **Save as template** button in `GlossaryTab` header toggling an inline form (`Name *`, `Description`, `Include encounter defaults`, `Include rule toggles`, **Cancel** left / **Save template** rightmost).
   - On success, show a dismissible `AlertBanner` plus an inline **Open Library** button jumping straight to the newly created World Template in `LibraryView`.
4. `public/styles.css`
   - Token-only (Warm Ink & Warm Paper) phone-first styles for `.library-view`, `.library-tabs`, `.library-grid`, `.template-editor`, `.template-var-row`, `.template-preview-panel`, and inline save-as-template bar (zero raw colors, zero inline styles, visible focus rings, reduced-motion respected).

### Break Tests (`tests/library-ui.test.mjs`)
- Play <-> Library toggle hides/shows panes without resetting `ChatView` messages or `ComposerBar` draft text, closes open Inspector drawer, disables Play-only top-bar buttons, and keeps `document.title === 'Library — Worlds'` across simulated 10-second health poll ticks.
- `LibraryView`: tab counts match `total`, debounced search cancels stale requests, **Load more** appends next page via `after`, **Restore starters** updates list, `Delete` requires `ConfirmModal`.
- `WorldTemplateEditor`: required markers + `aria-invalid` validation on empty name/entry, Save rightmost / Cancel left, adding/editing variables (`text`/`select`/`multiline`) & entries, AI glossary + encounter generation loading states & abort, Resolved Preview displays warnings & errors, dirty-state discard prompt on `<- Back`.
- `GlossaryTab` **Save as template** inline form submits `saveCampaignAsWorldTemplate` and **Open Library** switches workspace view, closes Inspector drawer, and opens the saved template.

---

## Task 4 — `CharacterTemplateEditor`, `AvatarEditorModal` Adapter & `CharacterModal` Save-to-Library

### Files to Create
1. `public/components/CharacterTemplateEditor.mjs`
   - Full-page inline editor for both Player Personas (`role: 'player'`) and Cast Cards (`role: 'cast'`):
     - Sticky header: `<- Back`, label, **Cancel** (left), **Save** (rightmost), **Duplicate**, **Delete** (`ConfirmModal`).
     - Identity & Portrait card: portrait thumbnail + **Edit Portrait** button (opens `AvatarEditorModal` with library `avatarAdapter`; disabled with inline note until saved once), `Role` selector, `Library Label *`, `In-World Name *` (max 60), `Aliases`, `Tier` (`Main` | `Recurring`, shown when `role === 'cast'`), `Avatar Token` & `Initials`.
     - Collapsible **AI Generation Help** bar: optional setting context (free text or quick-fill selector populated from saved World Templates' name + description), concept input, **Generate Card** button (`api.generatePlayer` for `player`, `api.generateCharacter` for `cast` with loading state & `AbortController`).
     - All `CharacterCard` fields in responsive 2-column desktop / 1-column phone groups, with per-field **AI Regen** buttons (`api.regenerateCharacterField`).
     - Collapsible **Initial Lorebook Entries** section (`kind`, `about` when `relationship`, `text`, add/remove).

### Files to Modify
1. `public/components/AvatarEditorModal.mjs`
   - Accept optional `avatarAdapter: { putAvatar, deleteAvatar, generateAvatar, avatarUrl }` in `open(options)` and allow `campaign = null` when `avatarAdapter` is provided.
   - Route `put`, `delete`, `generate`, and image URL building through `state.avatarAdapter` (falling back to constructor callbacks + `state.campaign.id` when omitted so all existing campaign call sites work unchanged).
   - When `campaign === null`, synthesize `{ premise: character.card?.scenario || character.card?.personalitySummary || '', styleNotes: '' }` for `AvatarPromptBuilder.build`.
2. `public/components/LibraryView.mjs`
   - Wire `+ New` / `Edit` on **Player Personas** and **Cast Cards** tabs to `CharacterTemplateEditor` and pass `avatarEditorModal` + world template list (for AI setting quick-fill).
3. `public/components/CharacterModal.mjs` & `public/app.mjs`
   - Pass `campaignTitle` into `CharacterModal.open()`.
   - Add **Save to Library** button in `CharacterModal` View mode `actionBar` (for both Player and Cast characters) toggling a compact inline label form (default `"<Name> (<Campaign>)"`, **Cancel** left / **Save** rightmost), calling `api.saveCharacterToLibrary`, and showing a dismissible `AlertBanner` confirmation.
4. `public/styles.css`
   - Token-only phone-first styles for `.character-template-editor`, portrait preview bar, AI generation bar, and `CharacterModal` inline save-to-library strip.

### Break Tests (Extend `tests/library-ui.test.mjs`)
- `CharacterTemplateEditor`: creates/edits both `player` (hides `tier`) and `cast` (shows `tier` + `lorebookEntries`), validates `name` max 60 and `"Narrator"` rejection, AI full-card generation (`generatePlayer` vs `generateCharacter`) and per-field regeneration (`regenerateCharacterField`) with loading state & abort.
- `AvatarEditorModal`: library `avatarAdapter` with `campaign: null` uploads, deletes, and generates portraits via library routes without throwing on missing `campaign.id`, while existing campaign-character opens keep working unchanged.
- `CharacterModal`: View `actionBar` **Save to Library** defaults label to `"<Name> (<Campaign>)"`, submits `saveCharacterToLibrary`, and shows dismissible `AlertBanner`.
- Full regression sweep: `npm --prefix /var/www/demo_stuff/universe/worlds test` passes with zero failures.
