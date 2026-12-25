# UI & Workspace Overhaul — Phase 2B: Dedicated Campaign Builder Screen & R2-Synced Drafts Plan

Date: 2026-12-15
Spec: `docs/superpowers/specs/2026-12-15-dedicated-campaign-builder-drafts-design.md`
Scope: `universe/worlds`
Test command: `npm --prefix /var/www/demo_stuff/universe/worlds test`

> **Code-law & workflow constraints for every task:**
> - One declaration per file; frozen `Settings` constants (no magic strings/numbers); tag-only JSDoc (`@param` with `[optional]` brackets, `@returns`, `@throws`) on every method/function; braces always; no single-letter or `_` identifiers; no single-caller private helpers; zero unused symbols; reuse shared helpers (`PlainObjectCheck`, `WorldTemplate.validateRuleToggles`, `AlertBanner`, `ConfirmModal`).
> - Tests follow all code laws and use isolated temporary or `:memory:` SQLite databases only (never `local/worlds.sqlite`).
> - Deletion of `public/components/CampaignBuilderModal.mjs` is explicitly operator-approved (executed in Task 4 once its full replacement is wired and tested).
> - Run `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed` until exit `0` before reporting back.

---

## Task 1 — Schema v16, `BuilderSection`, `BuilderDraft`, `BuilderDraftStore` & `createCampaignFromWizard` Extensions

### Files to Create
1. `src/store/enums/BuilderSection.mjs`
   - Frozen enum: `Scenario: 'scenario'`, `Player: 'player'`, `Cast: 'cast'`, `World: 'world'`, `Opening: 'opening'`, `AllValues`, `label(value)`, `fromName(text)`.
2. `src/store/BuilderDraft.mjs`
   - Static frozen `Settings`: `MaxTitleLength: 120`, `MaxDraftJsonBytes: 900 * 1024`, `AllowedCreatePatchKeys: Object.freeze(['title', 'campaignType', 'activeSection', 'draft'])`, `AllowedDuplicateKeys: Object.freeze(['title'])`, `AllowedDraftKeys: Object.freeze(['campaignType', 'generatorModelOverride', 'scenario', 'playerIncluded', 'playerNameHint', 'playerConcept', 'player', 'cast', 'world', 'opening', 'cadence', 'models', 'ruleToggles'])`.
   - `BuilderDraft.emptyDraft()` -> clean default draft object.
   - `BuilderDraft.validateInput(raw, { partial = false })` -> uses `PlainObjectCheck.assert`, validates `title` (0..120, single-line no `<`/`>`/control chars), `campaignType` (`CampaignType`), `activeSection` (`BuilderSection`), and `draft` (plain object, allowed keys, container types, UTF-8 serialized byte length `<= MaxDraftJsonBytes`).
3. `src/store/BuilderDraftStore.mjs`
   - Constructor `{ db, runTransaction, bumpChangeSeq, clock }`; every mutation wraps in `runTransaction(() => { ...; bumpChangeSeq(); })`.
   - Methods:
     - `listBuilderDrafts({ limit = 25, after = null, q = '' } = {})` -> `{ items, total, nextCursor }` (keyset pagination `updated_at DESC, id DESC`, escaped `LIKE` on `lower(title)`, strict base64url + exact key cursor decoding; summaries include `id`, `title`, `campaignType`, `activeSection`, `castCount`, `glossaryCount`, `hookCount`, `createdAt`, `updatedAt`).
     - `getBuilderDraft(id)` -> `{ id, title, campaignType, activeSection, draft, createdAt, updatedAt }` or `null`.
     - `createBuilderDraft(input = {})` / `updateBuilderDraft(id, patch)` (auto-syncing `title` from `draft.scenario.title` and `campaign_type` from `draft.campaignType` when `draft` is provided and explicit `title`/`campaignType` omitted) / `duplicateBuilderDraft(id, { title } = {})` / `deleteBuilderDraft(id)` (bumps seq only when a row was deleted).
4. `tests/builder-drafts-store.test.mjs`

### Files to Modify
1. `src/store/schema.sql` — add `campaign_builder_drafts` table & `idx_campaign_builder_drafts_updated_at`.
2. `src/store/SchemaUpgrades.mjs` — bump `Latest = 16`, add step 16 creating `campaign_builder_drafts` & index.
3. `src/store/WorldTemplate.mjs` — extract public `WorldTemplate.validateRuleToggles(raw, { ruleDefaults, fieldLabel })` (reused by both `WorldTemplate` and `SqliteStore.createCampaignFromWizard` so error messages use the caller's field label).
4. `src/store/SqliteStore.mjs`
   - Instantiate `#builderDraftStore = new BuilderDraftStore(...)` and expose the 6 delegating methods.
   - Add `'ruleToggles'` and `'draftId'` to `WizardAllowedKeys`.
   - In `createCampaignFromWizard`:
     - Validate optional `ruleToggles` via `WorldTemplate.validateRuleToggles(payload.ruleToggles, { ruleDefaults: this.#ruleDefaults, fieldLabel: 'ruleToggles' })`, convert to `ruleSwitches` (`Object.fromEntries(...)`), and pass into `createCampaign(campaignDto)`.
     - Validate optional `draftId` (`null` or non-empty trimmed string).
     - After creating `createdPlayer` and each `castCharacter`, if `character.sourceTemplateId !== null`, look up `this.getCharacterTemplateAvatar(character.sourceTemplateId)` and when non-null call `this.upsertCharacterAvatar(campaignId, character.id, { mimeType, imageBlob, prompt })` and replace the DTO in `characters` with the refreshed character.
     - If `draftId !== null`, delete `DELETE FROM campaign_builder_drafts WHERE id = ?` inside the same transaction.
5. Bump schema-version pin `15 -> 16` in existing version-pinned tests (`tests/store.test.mjs`, `tests/solo-store.test.mjs`, `tests/story-drive-stage4-core.test.mjs`, `tests/stage5-hooks-lorebook-core.test.mjs`, `tests/avatars.test.mjs`, `tests/library-store.test.mjs`).

### Break Tests (`tests/builder-drafts-store.test.mjs`)
- Fresh DB boots at v16 with `local_change_seq === 0`; v15 -> v16 upgrade on existing DB with campaigns/templates succeeds idempotently without bumping `local_change_seq`.
- `BuilderDraftStore` CRUD, `after` pagination + strict cursor validation, wildcard-escaped `?q=` search (`%`, `_`, `\`), duplicate (`Untitled draft (Copy)` & clamped copy title), oversized `draft` (> 900 KB) `RangeError`, invalid `activeSection`/`campaignType`/unknown `draft` keys rejected, commit-safe `onChange` / `local_change_seq`.
- `createCampaignFromWizard`:
  - `ruleToggles` sets exact `campaign_rules.enabled` values; unknown/duplicate `ruleId` throws `RangeError` with `'ruleToggles'` label (not `'defaults.ruleToggles'`) and rolls back.
  - `sourceTemplateId` atomically copies `character_template_avatars` blob into `character_avatars` for both player and cast, sets `hasAvatar: true` on returned DTOs, and subsequent template avatar edit/delete does NOT affect the campaign character.
  - `draftId` atomically deletes the draft on success, is a no-op if already missing, and **preserves the draft intact** when `createCampaignFromWizard` throws mid-transaction.

---

## Task 2 — Builder Drafts HTTP API, `from-wizard` 1 MB Limit & `WorldsApi` Client

### Files to Modify
1. `src/http/Router.mjs`
   - Define `Router.#Builder` (`Segment: 'builder'`, `DraftsSegment: 'drafts'`, `DuplicateSegment: 'duplicate'`, `MaxBodyBytes: 1024 * 1024`, `CreatePatchKeys`, `DuplicateKeys`, `LimitRule`).
   - Mount `/api/builder/drafts` routes:
     - `GET /api/builder/drafts` (`limit`, `after`, `q`) -> `200 { items, total, nextCursor }`
     - `POST /api/builder/drafts` (`maxBytes: Router.#Builder.MaxBodyBytes`, `allowEmpty: true`) -> `201 { draft }`
     - `GET /api/builder/drafts/:id` -> `200 { draft }` (`404`)
     - `PATCH /api/builder/drafts/:id` (`maxBytes: Router.#Builder.MaxBodyBytes`) -> `200 { draft }` (`404`)
     - `DELETE /api/builder/drafts/:id` -> `200 { deleted: true, id }` (`404`)
     - `POST /api/builder/drafts/:id/duplicate` (`allowEmpty: true`) -> `201 { draft }` (`404`)
     - `405 Method Not Allowed` on unsupported methods; CSRF enforced on all mutations.
   - Update `POST /api/campaigns/from-wizard` to read body with `maxBytes: Router.#Builder.MaxBodyBytes` (`1024 * 1024`) and allow `'ruleToggles'` and `'draftId'` (already in `SqliteStore.Settings.WizardAllowedKeys`).
2. `public/api.mjs`
   - Add `WorldsApi.Builder` frozen constants and 6 methods: `listBuilderDrafts`, `getBuilderDraft`, `createBuilderDraft`, `updateBuilderDraft`, `deleteBuilderDraft`, `duplicateBuilderDraft` (reusing `#buildLibraryQuery` or shared query helper).

### Files to Create
3. `tests/builder-drafts-http.test.mjs`

### Break Tests (`tests/builder-drafts-http.test.mjs`)
- CSRF `403` on every mutating `/api/builder/drafts/*` route; `405` on unsupported methods; `404` on unknown IDs; `400` on unknown keys/bad cursor/bad `activeSection`; `413` past 1 MB.
- CRUD + `after` pagination + `?q=` search + duplicate + large draft (>256 KB, <=1 MB) round-trip.
- `POST /api/campaigns/from-wizard` with `ruleToggles` (verified via `GET /api/campaigns/:id/rules`), `draftId` (verified deleted on `201` and preserved on `400`), `sourceTemplateId` avatar copy (verified immediately via `GET /api/campaigns/:id/characters/:charId/avatar` returning `200` with exact copied blob, including Ensemble Scribe sync!), and large payload (>256 KB, <=1 MB).
- `WorldsApi` builder draft methods URL encoding & query strings.

---

## Task 3 — Modular Builder State, Full-Page `BuilderView`, Sections 1–3 (`Scenario`, `Player`, `Cast`) & 3-Way Workspace Shell

### Files to Create
1. `public/components/BuilderDraftState.mjs`
   - Pure browser state helper: `createEmptyDraft()`, `normalizeDraft(raw)`, `fromLegacyDraft(raw)` (mapping `worlds_campaign_builder_draft_v1` cleanly), `computeSectionStatuses(draft)`, `validateFullDraft(draft)`, `toWizardPayload(draft, { draftId })` (stripping `hasAvatar`, `avatarUpdatedAt`, player `lorebookEntries`, omitting `autoAdvanceClock` when explicit `timeRollOdds` is present).
2. `public/components/BuilderScenarioSection.mjs`
   - Section 1 (`scenario`): Campaign Type, Title `*`, Public Premise, Secret Premise (isolated), Style Notes, Prose Controls (`replyLength`, `prosePov`, `proseTense`, `proseSample`), Content/Refusal Policy (`contentCeiling`, `refusalPolicy`), Story Hooks + inline **AI Generate Scenario & Hooks** (`api.generateScenario`), generator `modelOverride` datalist + collapsible **Models & Cadence** (`scribeInterval`, `timeRollOdds`, `encounterPublicOdds`, `encounterPrivateOdds`, per-slot `models` filtered to exclude image-only models via `ModelCatalogView`).
3. `public/components/BuilderCharactersSection.mjs`
   - Section 2 (`player`, optional/skippable) & Section 3 (`cast`): shared card-field rendering, inline **Load from Library** (default `player` + `"Include Cast Cards"` toggle, dropping `lorebookEntries` on player clone) & **Add from Library** (default `cast` + `"Include Player Personas"` toggle, auto-deduping `slug`), conditional `<img>` portrait thumbnail ONLY when `hasAvatar === true` (token/initials badge otherwise), inline **Save to Library** on player and cast members, **AI Generate Player** (with `secretPremise`), **AI Generate Cast** (without `secretPremise`), per-field **AI Regen**, `Present in opening scene`, and cast `lorebookEntries` with fixed Remove-button alignment.
4. `public/components/BuilderView.mjs`
   - Full-page Builder workspace shell: one-time legacy `localStorage` import (clears key ONLY after `createBuilderDraft` succeeds; resilient to null/throwing `localStorage`), inline paginated **Saved Drafts (N)** switcher (`Resume`, `Duplicate`, `Delete` via `ConfirmModal`, `+ New Draft`), debounced (`800ms`) auto-save with live `Saved` / `Saving...` / `Save failed — Retry` status + monotonic sequence guard + `flushAndClose()`, free-jump 5-section desktop left rail / phone pill bar with status dots + bottom `Back` / `Next` / `Create Campaign`, hosting Sections 1–3 (and clean placeholder seam for Sections 4–5 wired in Task 4).
5. `tests/builder-ui.test.mjs`

### Files to Modify
1. `public/index.html` — add `aria-pressed="false"` to `#campaign-builder-btn`, add `<section id="builder-view" class="builder-view is-hidden" aria-label="Campaign builder"></section>`.
2. `public/app.mjs` — expand `#activeWorkspaceView` to `'play' | 'builder' | 'library'`, async re-entrancy-guarded `#setWorkspaceView` (calling `await builderView.flushAndClose()` on Builder exit and `libraryView.requestDiscardIfDirty` on Library exit), keep `#campaignBuilderBtn` and `#libraryViewBtn` enabled across non-Play views (disabled only when `isTurnRunning`), disable `#loadMoreCampaignsBtn` & Play controls outside Play, guard `document.title = 'Campaign Builder — Worlds'` in `#syncDocumentIdentity`, wire `CampaignModal.onOpenBuilder` and `#approval-banner-review`, wire `BuilderView` lifecycle & `destroy()`.
3. `public/styles.css` — token-only phone-first full-page Builder shell, sticky section rail, pill bar, draft switcher, character pickers, and `.builder-hook-row .item-copy` `flex: 1 1 auto; min-width: 0` alignment fix.

### Break Tests (`tests/builder-ui.test.mjs`)
- 3-way workspace switching (`Play` <-> `Builder` <-> `Library`, including direct `Library` <-> `Builder`), `document.title` `"Campaign Builder — Worlds"` across 10s health polls, `#loadMoreCampaignsBtn` disabled outside Play, Play DOM/draft preservation, `#approval-banner-review` flushes Builder and opens Brain tab.
- One-time legacy `localStorage` draft import (`worlds_campaign_builder_draft_v1` mapped into `world.*` / `generatorModelOverride` / `activeSection`, key removed ONLY after server create succeeds; throwing/null `localStorage` handled gracefully).
- Multi-draft switcher (create, switch, debounced auto-save, `flushAndClose()` on exit, duplicate, `ConfirmModal` delete).
- Sections 1–3: `secretPremise` & `proseSample` isolation, image-only model filtering, `contentCeiling`/`refusalPolicy`, cross-role Library load/add (`lorebookEntries` stripped on Player, duplicate slug dedup on Cast, `<img>` only when `hasAvatar === true`), Save-to-Library, and AI generate/regen abort on close.

---

## Task 4 — Sections 4–5 (`World` + Stackable Templates & `Opening` + Launch), Full Validation & Retiring `CampaignBuilderModal.mjs`

### Files to Create
1. `public/components/BuilderWorldSection.mjs`
   - Inline stackable **Load World Template** panel (search + **Load more**, variable override inputs `text`/`select`/`multiline`, entry checkboxes `defaultIncluded`, Skip vs Replace matching terms, opt-in `encounterDefaults` & `ruleToggles` checkboxes, canonical resolution via `api.previewWorldTemplate`, blocking on `resolved.errors` and reporting added/replaced/skipped counts + warnings).
   - Inline **Save World as Template** form (validates glossary rows, strips non-template encounter fields `forcedRelation`/`groupSizeMin`/`groupSizeMax`/`encounterTable`, calls `api.createWorldTemplate`).
   - World Lore entries editor + inline **AI Generate Entries** (`api.generateGlossary`, omitting `secretPremise`).
   - Encounter Config (single-line `regionNotes`, weighted pools, group size, forced relation, **AI Generate Encounter Config**) + collapsible 16-cell `#builder-table-section` that **auto-expands on table validation error**.
   - Collapsible tri-state **Rule Toggles** (`Inherit` / `Force On` / `Force Off` from `api.getProtocolDefaults()`).
2. `public/components/BuilderOpeningSection.mjs`
   - Opening Scene (`location`, `day`, `timeLabel`, `sceneType`, `setting`, `busyLevel`, `facts` key/text rows — no `weather` field).
   - Auto & assisted Opening turns + **AI Generate Opening** (`api.generateOpening`, passing `secretPremise` and `proseSample`).
   - Opening Encounter NPCs list + compact **Launch Readiness Summary** with section jump links.

### Files to Modify
1. `public/components/BuilderView.mjs` — wire `BuilderWorldSection` & `BuilderOpeningSection`, full-draft validation jumping to first invalid section/field + auto-expanding `#builder-table-section`, and **Create Campaign** launch via `api.createCampaignFromWizard` (with `ruleToggles` and `draftId`).
2. `public/app.mjs` — remove legacy `CampaignBuilderModal` import and instance completely.
3. `public/styles.css` — World/Opening/Summary token-only styles and removal of obsolete popup-only builder modal CSS.
4. `tests/builder-ui.test.mjs` — extend with World Template stackable apply (skip/replace/warnings/errors), Save World as Template, collapsible `#builder-table-section` auto-expand on invalid cell, Opening Scene `facts` + `secretPremise`/`proseSample` passing, full launch end-to-end (including atomic `draftId` & `ruleToggles`), and full coverage of all retired `CampaignBuilderModal` invariants.
5. `tests/ui.test.mjs` — remove legacy `CampaignBuilderModal` import and test blocks (superseded by `tests/builder-ui.test.mjs`), and update the alphabetically sorted `public/**` static screen-law/security audit file list (replacing `components/CampaignBuilderModal.mjs` with the 6 `components/Builder*.mjs` modules).

### File to Delete (Operator-Approved)
- `public/components/CampaignBuilderModal.mjs`

### Verification Gate
- `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed` exits `0` (`0` hits).
- Full `npm --prefix /var/www/demo_stuff/universe/worlds test` passes with zero failures (including `tests/ui.test.mjs` static audit across all `public/**` files).
