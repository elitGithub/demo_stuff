# UI & Workspace Overhaul — Phase 2B: Dedicated Campaign Builder Screen & R2-Synced Drafts Design

Date: 2026-12-15
Scope: `universe/worlds`
Status: Builder-reviewed (pending operator approval)

## 1. Goal & Strategic Context

Replace the legacy 5,251-line popup [CampaignBuilderModal.mjs](file:///var/www/demo_stuff/universe/worlds/public/components/CampaignBuilderModal.mjs) with a modular, full-page **Builder** workspace screen (`Play` / `Builder` / `Library` in `#top-bar`), backed by multiple SQLite/R2-synced drafts (`campaign_builder_drafts`, Schema v16) and integrated natively with Wave 2A's **World Templates** and **Character Templates** (both cloning into drafts and saving back to the Library).

This is **Wave 2B** of the UI & Workspace Overhaul Phase 2 roadmap (`2A -> 2B -> 2C`):
- **Wave 2A (Done):** `world_templates`, unified `character_templates` (`player` | `cast`), `character_template_avatars`, full-page `LibraryView`, `WorldTemplateEditor`, `CharacterTemplateEditor`.
- **Wave 2B (this spec):** Multiple named SQLite/R2-synced drafts, dedicated full-page free-jump 5-section Builder screen, stackable World Template application + save-back, Character Template cloning + cross-role picker + atomic avatar copy on launch + save-back, one-time legacy `localStorage` draft import, and deletion of `CampaignBuilderModal.mjs`.
- **Wave 2C (next):** Dedicated Campaign Management workspace screen, Direct Book Editing (`RP #17`), and UI component deduplication.

---

## 2. Locked Brainstorm Decisions

| Fork | Decision |
|---|---|
| 1. Synced drafts model | **Option A:** Multiple named SQLite drafts (`campaign_builder_drafts`, Schema v16, R2-synced via `local_change_seq`), debounced auto-save with live Saved/Saving indicator, duplicate/delete drafts, atomic draft deletion on campaign launch. |
| 2. Builder navigation | **Option A:** Dedicated full-page 5-section free-jump workspace (desktop left rail / phone horizontal pill bar + bottom `Back`/`Next` buttons + per-section status indicators), zero modals except `ConfirmModal` for destructive deletes. Clicking **Create Campaign** validates the full draft, jumps to the first invalid section/field, and auto-expands any collapsed encounter table on error. |
| 3. World Templates in Builder | **Option A:** Inline stackable **Load World Template** panel in Section 4 (variable overrides, entry checkboxes, skip/replace matching terms, optional `encounterDefaults` & `ruleToggles` opt-in wired into `createCampaignFromWizard`) + inline **Save World as Template** action. |
| 4. Character Templates in Builder | **Option A:** Inline **Load from Library** (Section 2 Player, defaulting to Player Personas with cross-role toggle) and **Add from Library** (Section 3 Cast, defaulting to Cast Cards with cross-role toggle), **Save to Library** actions on Player and Cast members, and atomic `character_template_avatars` -> `character_avatars` blob copy inside `createCampaignFromWizard` via `sourceTemplateId`. |
| 5. Legacy modal & `localStorage` | **Option A (deletion approved):** Delete `public/components/CampaignBuilderModal.mjs` (`universe/worlds/public/components/`); auto-import any legacy `worlds_campaign_builder_draft_v1` from `localStorage` into `campaign_builder_drafts` once on first Builder open and clear the `localStorage` key **only after** `POST /api/builder/drafts` succeeds. |

---

## 3. Data Model & Schema Upgrade (v15 -> v16)

Bump `SchemaUpgrades.Latest` from `15` to `16` in `src/store/SchemaUpgrades.mjs` and mirror the new table/index in `src/store/schema.sql`.

### 3.1 New Table: `campaign_builder_drafts`
```sql
CREATE TABLE IF NOT EXISTS campaign_builder_drafts (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL DEFAULT '',
  campaign_type TEXT NOT NULL DEFAULT 'ensemble' CHECK (campaign_type IN ('ensemble', 'solo')),
  active_section TEXT NOT NULL DEFAULT 'scenario' CHECK (active_section IN ('scenario', 'player', 'cast', 'world', 'opening')),
  draft_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_campaign_builder_drafts_updated_at
  ON campaign_builder_drafts (updated_at DESC, id DESC);
```

- `title`: mirrored from `draft.scenario.title` (trimmed, max 120 chars; empty string allowed for untitled in-progress drafts, displayed as `"Untitled draft"` in the UI).
- `campaign_type`: mirrored from `draft.campaignType` (`CampaignType.Ensemble` | `CampaignType.Solo`).
- `active_section`: validated via new `BuilderSection` enum (`scenario`, `player`, `cast`, `world`, `opening`).
- `draft_json`: validated JSON object storing the complete in-progress builder state within `MaxDraftJsonBytes: 900 * 1024`.
- **R2 Sync:** Every mutating draft operation runs through `SqliteStore.#runTransaction` + `#bumpChangeSeq()`, so Cloudflare R2 snapshots include all saved builder drafts automatically.
- **No pre-`schemaSql` guard required for v16:** Step 16 creates a brand-new table + index with `CREATE TABLE IF NOT EXISTS` / `CREATE INDEX IF NOT EXISTS`, touching zero existing tables.

### 3.2 New Enum & Domain Validator (`src/store/`)
- **`src/store/enums/BuilderSection.mjs`**: `Scenario: 'scenario'`, `Player: 'player'`, `Cast: 'cast'`, `World: 'world'`, `Opening: 'opening'`, `AllValues`, `label(value)`, `fromName(text)`.
- **`src/store/BuilderDraft.mjs`** (server-side validator):
  - Validates and normalizes draft create/patch payloads (`title`, `campaignType`, `activeSection`, `draft` plain object within `MaxDraftJsonBytes: 900 * 1024`).
  - Allowed top-level keys inside `draft` (`BuilderDraft.Settings.AllowedDraftKeys`):
    - `campaignType` (`'ensemble' | 'solo'`)
    - `generatorModelOverride` (string — single generator model override for `/api/generator/*`)
    - `scenario` (plain object: `title`, `plotIdea`, `premise`, `secretPremise`, `styleNotes`, `replyLength`, `prosePov`, `proseTense`, `proseSample`, `contentCeiling`, `refusalPolicy`, `hooks`, `hooksCount`)
    - `playerIncluded` (boolean), `playerNameHint` (string), `playerConcept` (string)
    - `player` (plain object: player card draft + optional `sourceTemplateId`, `hasAvatar`, `avatarUpdatedAt`)
    - `cast` (array of cast member draft objects, each with optional `sourceTemplateId`, `hasAvatar`, `avatarUpdatedAt`, `present`, `lorebookEntries`)
    - `world` (plain object: `encounterRegionPrompt`, `encounterConfig`, `glossary`)
    - `opening` (plain object: `location`, `day`, `timeLabel`, `sceneType`, `busyLevel`, `setting`, `facts`, `mode`, `automaticMessage`, `playerTurns`, `assistedPrompt`, `assistedDraft`, `assistedTurns`, `openingEncounterNpcs`)
    - `cadence` (plain object: `scribeInterval`, `timeRollOdds`, `encounterPublicOdds`, `encounterPrivateOdds`)
    - `models` (plain object: optional per-slot model overrides)
    - `ruleToggles` (array of `{ ruleId, enabled }`)
  - Permits partially filled/empty values inside in-progress drafts while enforcing strict top-level key whitelists, basic container types, and `MaxDraftJsonBytes` (strict campaign validation runs at `createCampaignFromWizard` launch time).
- **Browser normalization (`public/components/BuilderDraftState.mjs`):**
  - Pure browser module (zero `node:*` imports, served from `public/components/`) providing `createEmptyDraft()`, `normalizeDraft(raw)`, `fromLegacyDraft(raw)` (mapping legacy `worlds_campaign_builder_draft_v1` top-level `encounterConfig`/`glossary`/`encounterRegionPrompt` into `world.*`, `modelOverride` into `generatorModelOverride`, `step` `1..5` into `activeSection`, `opening.*`, `playerIncluded`, `player`, `cast`, `scenario`), and `toWizardPayload(draft, { draftId })` (stripping UI-only fields like `hasAvatar`, `avatarUpdatedAt`, `lorebookEntries` on player, and never sending `autoAdvanceClock` alongside explicit `timeRollOdds`).

### 3.3 `createCampaignFromWizard` Extensions (`src/store/SqliteStore.mjs`)
Add two optional fields to `SqliteStore.Settings.WizardAllowedKeys` plus atomic avatar copying:
1. **`ruleToggles`**: optional array of `{ ruleId: string, enabled: boolean }` (validated via a shared `WorldTemplate.validateRuleToggles(raw, { ruleDefaults, fieldLabel })` helper so error messages use `'ruleToggles'` rather than `'defaults.ruleToggles'`). Converted into `ruleSwitches` (`Record<string, boolean>`) and passed directly into `this.createCampaign(campaignDto)` (which already supports `ruleSwitches` at `SqliteStore.mjs:1081-1096`).
2. **`draftId`**: optional nullable string (`campaign_builder_drafts.id`). When non-null, validated as a non-empty string and deleted inside the same `createCampaignFromWizard` transaction (`DELETE FROM campaign_builder_drafts WHERE id = ?`) — no-op if already deleted, guaranteeing atomic campaign creation + draft cleanup (and zero draft loss if validation/transaction fails).
3. **Atomic avatar copy from `character_template_avatars`**: Inside `createCampaignFromWizard`'s transaction, after creating `createdPlayer` and each `castCharacter`, if `character.sourceTemplateId !== null`, look up `this.getCharacterTemplateAvatar(character.sourceTemplateId)`. If an avatar blob exists, call `this.upsertCharacterAvatar(campaignId, character.id, { mimeType, imageBlob, prompt })` and replace the DTO in the returned `characters` array with the refreshed character (so `hasAvatar`, `avatarUpdatedAt`, `avatarPrompt` are immediately accurate in the HTTP response).

---

## 4. Store Architecture (`src/store/BuilderDraftStore.mjs` + `SqliteStore.mjs`)

Following the clean Wave 2A `LibraryStore` pattern, place draft persistence in `src/store/BuilderDraftStore.mjs` owned by `SqliteStore` (instantiated with `{ db, runTransaction, bumpChangeSeq, clock }`) and exposed via delegating methods on `SqliteStore`:
- `listBuilderDrafts({ limit = 25, after = null, q = '' } = {})` -> `{ items, total, nextCursor }` (keyset-paginated `updated_at DESC, id DESC`; each summary includes `id`, `title`, `campaignType`, `activeSection`, `castCount`, `glossaryCount`, `hookCount`, `createdAt`, `updatedAt`; search matches `title` case-insensitively with escaped `LIKE`).
- `getBuilderDraft(id)` -> `{ id, title, campaignType, activeSection, draft, createdAt, updatedAt }` or `null`.
- `createBuilderDraft(input = {})` -> creates a new draft (blank or seeded from legacy import), bumps `local_change_seq`, returns full draft DTO.
- `updateBuilderDraft(id, patch)` -> partial update of `title`, `campaignType`, `activeSection`, `draft` (auto-syncing `title` from `draft.scenario.title` and `campaign_type` from `draft.campaignType` when `draft` is provided and explicit `title`/`campaignType` are omitted), bumps `local_change_seq`, returns full draft DTO or `null`.
- `duplicateBuilderDraft(id, { title } = {})` -> copies draft with fresh UUID and `"<Title> (Copy)"` (or `"Untitled draft (Copy)"`), bumps `local_change_seq`, returns full draft DTO or `null`.
- `deleteBuilderDraft(id)` -> deletes row, bumps `local_change_seq` only when a row was deleted, returns boolean.

---

## 5. HTTP API (`src/http/Router.mjs` & `public/api.mjs`)

All write endpoints require CSRF (`#requireCsrf`) and pass through existing rate limits.

### 5.1 New `Router.#Builder` Constants & Draft Routes (`/api/builder/drafts`)
Define frozen `Router.#Builder` constants (`Segment: 'builder'`, `DraftsSegment: 'drafts'`, `DuplicateSegment: 'duplicate'`, `MaxBodyBytes: 1024 * 1024`, `CreatePatchKeys: Object.freeze(['title', 'campaignType', 'activeSection', 'draft'])`, `DuplicateKeys: Object.freeze(['title'])`, pagination `LimitRule` `1..50`, default `25`):
- `GET /api/builder/drafts?limit=&after=&q=` -> `200 { items, total, nextCursor }`
- `POST /api/builder/drafts` (`maxBytes: Router.#Builder.MaxBodyBytes`, `allowEmpty: true`) -> `201 { draft }`
- `GET /api/builder/drafts/:id` -> `200 { draft }` (or `404`)
- `PATCH /api/builder/drafts/:id` (`maxBytes: Router.#Builder.MaxBodyBytes`) -> `200 { draft }` (or `404`)
- `DELETE /api/builder/drafts/:id` -> `200 { deleted: true, id }` (or `404`)
- `POST /api/builder/drafts/:id/duplicate` (`allowEmpty: true`) -> `201 { draft }` (or `404`)

### 5.2 Wizard Launch Route Updates (`POST /api/campaigns/from-wizard`)
- Raise `Security.readJsonBody(request, { maxBytes: Router.#Builder.MaxBodyBytes })` (`1024 * 1024`) so campaigns carrying up to 80 template glossary entries + full cast + opening turns never hit the 256 KB default limit.
- Allow `'ruleToggles'` and `'draftId'` via `SqliteStore.Settings.WizardAllowedKeys`.
- `#syncCharacterInBook` (`Router.mjs:1514-1529`) re-reads characters via `getCharacter` (joining `character_avatars`), so atomically copied template avatars remain present on the returned `characters` DTOs.

### 5.3 `public/api.mjs` (`WorldsApi`)
Add Builder Draft client methods:
- `listBuilderDrafts({ limit, after, q, signal } = {})`
- `getBuilderDraft(id, { signal } = {})`
- `createBuilderDraft(payload = {}, { signal } = {})`
- `updateBuilderDraft(id, payload, { signal } = {})`
- `deleteBuilderDraft(id, { signal } = {})`
- `duplicateBuilderDraft(id, payload = {}, { signal } = {})`

Existing `createCampaignFromWizard(payload, { signal })` and `/api/generator/*` methods are reused directly.

---

## 6. Frontend UI Architecture (`public/`)

### 6.1 Workspace Shell (`public/index.html`, `public/app.mjs`, `public/styles.css`)
- Expand `#activeWorkspaceView` in `WorldsApp` to a 3-mode workspace enum: `'play' | 'builder' | 'library'`.
- In `public/index.html`: add `aria-pressed="false"` to `#campaign-builder-btn` and add `<section id="builder-view" class="builder-view is-hidden" aria-label="Campaign builder"></section>` beside `.workspace-grid` and `#library-view`.
- Workspace toggle behavior in `WorldsApp`:
  - `#campaign-builder-btn` (`Builder`) and `#library-view-btn` (`Library`) stay **enabled** across all workspace views (disabled only when `isTurnRunning === true`) so you can switch directly between Play <-> Builder <-> Library.
  - Play-only top-bar controls (`#inspector-toggle-btn`, `#campaign-select`, `#load-more-campaigns-btn`, `#new-campaign-btn`, `#edit-campaign-btn`) are disabled whenever `#activeWorkspaceView !== 'play'`.
  - `#setWorkspaceView(nextView, options)` uses an async re-entrancy guard:
    - Leaving `'library'` respects `libraryView.requestDiscardIfDirty(...)` and calls `libraryView.close()`.
    - Leaving `'builder'` calls `await builderView.flushAndClose()` (flushing any pending debounced draft save cleanly before hiding `#builder-view`).
    - Entering `'builder'` calls `inspectorDrawer.setOpen(false)`, hides `.workspace-grid` and `#library-view`, shows `#builder-view`, sets `document.title = 'Campaign Builder — Worlds'` (guarded in `#syncDocumentIdentity` against the 10s health poll), and calls `builderView.open(options)`.
    - Returning to `'play'` restores `.workspace-grid` without disturbing `ChatView` DOM, scroll position, or unsent `ComposerBar` draft.
  - Wire `CampaignModal`'s `onOpenBuilder` callback (`app.mjs:587-589`) to close `CampaignModal` and call `#setWorkspaceView('builder')`.
  - `#approval-banner-review` checks `#activeWorkspaceView !== 'play'` and switches back to Play cleanly (flushing Builder or guarding Library dirty state) before opening Inspector Brain tab.
  - Pass `api`, `confirmModal`, `getCatalog: () => this.#modelCatalog`, `getSettings: () => this.#settings`, `onCampaignCreated`, and `onBackToPlay` into `BuilderView`.
- **Retire `CampaignBuilderModal.mjs`:** Remove import/instantiation from `app.mjs` and delete `public/components/CampaignBuilderModal.mjs` (deletion approved by operator).

### 6.2 Modular Builder Components (`public/components/`)
Replace the 5,251-line monolith with 6 focused ES modules (one class per file):

1. **`public/components/BuilderDraftState.mjs`**:
   - Pure state helper (`createEmptyDraft`, `normalizeDraft`, `fromLegacyDraft`, `computeSectionStatuses`, `validateFullDraft`, `toWizardPayload`).
2. **`public/components/BuilderView.mjs`** (Shell, Drafts Switcher, Auto-Save, Free-Jump Rail & Launch):
   - **One-time legacy `localStorage` import:** On first `open()`, reads `localStorage.getItem('worlds_campaign_builder_draft_v1')` inside `try/catch` (handles absent/throwing `localStorage` cleanly). If valid JSON exists, normalizes via `BuilderDraftState.fromLegacyDraft`, persists via `await api.createBuilderDraft(...)`, removes the `localStorage` key **only after** the server save succeeds, opens the imported draft, and shows a dismissible info `AlertBanner`.
   - **Drafts bar / switcher (inline, zero modal):**
     - Toggleable inline drafts panel (`Saved Drafts (N)` with search, **Load more**, `Resume`, `Duplicate`, `Delete` via `ConfirmModal`, `+ New Draft`).
     - Live auto-save indicator (`Saved` / `Saving...` / `Save failed — Retry`), debounced (`800ms`) `PATCH /api/builder/drafts/:id` (creating the draft on first edit if none exists yet), monotonic save-version sequence guard, and `flushAndClose()` on workspace exit.
   - **Free-Jump 5-Section Rail:**
     - Desktop sticky left rail / phone horizontal pill bar:
       1. `1. Scenario & Hooks`
       2. `2. Player`
       3. `3. Cast`
       4. `4. World & Encounters`
       5. `5. Opening & Launch`
     - Live per-section status indicator (`ready` / `needs attention` / `optional`), plus bottom `Back` (left) and `Next` / `Create Campaign` (rightmost).
   - **Full-Draft Validation & Launch:**
     - Validates all 5 sections via `BuilderDraftState.validateFullDraft`; on error jumps straight to the first invalid section, **auto-expands collapsed `#builder-table-section`** when any encounter table cell is invalid, sets `aria-invalid="true"`, focuses the first offending field, and renders a dismissible danger `AlertBanner`.
     - On valid submit: calls `api.createCampaignFromWizard(BuilderDraftState.toWizardPayload(draft, { draftId }))` with loading state (`"Creating campaign..."`), then notifies `WorldsApp` to select the created campaign, enter Play view, and surface any model warnings.
3. **`public/components/BuilderScenarioSection.mjs`** (Section 1 — Scenario, Prose, Policy, Hooks & Models):
   - Campaign Type (`Ensemble` / `Solo`), Title `*`, Public Premise, Secret Premise (`secretPremise` — isolated to `generatePlayer`, `generateOpening`, and final wizard payload), Style Notes.
   - Prose Controls (`replyLength`, `prosePov`, `proseTense`, `proseSample` max 2,000 chars — isolated to `generateOpening` and final wizard payload).
   - Content & Refusal Policy (`contentCeiling`, `refusalPolicy`).
   - Story Hooks (`1..50` hooks, inline **AI Generate Scenario & Hooks** via `api.generateScenario`).
   - Generator model override input (`#builder-model-options` datalist filtered to exclude image-only models via `ModelCatalogView`, preserving existing Builder parity) + collapsible **Models & Cadence** card (`scribeInterval`, `timeRollOdds`, `encounterPublicOdds`, `encounterPrivateOdds`, optional per-slot `models` filtered against image-only models).
4. **`public/components/BuilderCharactersSection.mjs`** (Sections 2 & 3 — Player Persona & Cast Cards):
   - Shared card-field rendering across Section 2 (**Player**, optional/skippable) and Section 3 (**Cast**).
   - **Inline Library Pickers (Zero Modal):**
     - Section 2 (**Player**): **Load from Library** collapsible panel (`api.listCharacterTemplates`, default `role: 'player'`, toggle `"Include Cast Cards"`, search, **Load more**). Cloning copies card fields, aliases, avatar token/initials, `sourceTemplateId`, `hasAvatar`, `avatarUpdatedAt` (dropping `lorebookEntries` so `WizardPlayerKeys` stays clean), renders `<img>` only when `hasAvatar === true` (falling back to token/initials badge), and supports **Save Player to Library** (`api.createCharacterTemplate({ role: 'player', ... })`).
     - Section 3 (**Cast**): **Add from Library** collapsible panel (default `role: 'cast'`, toggle `"Include Player Personas"`, search, **Load more**). Cloning appends a cast member (auto-deduplicating `slug` if taken in the draft, copying `card`, `aliases`, `tier`, `lorebookEntries`, `sourceTemplateId`, `hasAvatar`, `avatarUpdatedAt`), shows portrait thumbnail only when `hasAvatar === true`, and provides per-member **Save to Library**, `Present in opening scene` checkbox, and `Lorebook entries` list (fixing the Step 3 Remove-button alignment!).
   - **AI Generation Help:** **AI Generate Player** (`api.generatePlayer` with `secretPremise`), **AI Generate Cast Member** (`api.generateCharacter` without `secretPremise`), and per-field regen (`api.regenerateCharacterField`), passing `generatorModelOverride` cleanly.
5. **`public/components/BuilderWorldSection.mjs`** (Section 4 — World Templates, World Lore, Encounters & Rule Toggles):
   - **Inline Stackable World Template Picker:**
     - **Load World Template** expands an inline panel listing `api.listWorldTemplates` (search + **Load more**).
     - Selecting a template loads full details (`api.getWorldTemplate`) and renders editable inputs for each `[[variable]]` (`text`, `select`, `multiline`), entry inclusion checkboxes (`defaultIncluded`), collision mode (**Skip matching terms** default vs **Replace matching terms**), and optional opt-in checkboxes when the template defines `encounterDefaults` and/or `ruleToggles`.
     - **Apply to Draft** calls `api.previewWorldTemplate(id, { variableValues, selectedEntryIds })`; blocks apply if `resolved.errors` is non-empty, otherwise stamps resolved entries (skipping/replacing matching terms), merges checked `encounterDefaults` and `ruleToggles`, and displays exact added/replaced/skipped counts + any `warnings`.
   - **Inline Save World as Template:** Compact inline form (`Name *`, `Description`, `Include encounter defaults`, `Include rule toggles`) that validates glossary rows, strips non-template encounter fields (`forcedRelation`, `groupSizeMin`, `groupSizeMax`, `encounterTable`) so `WorldTemplate.validateInput` accepts `defaults.encounterDefaults` cleanly, and calls `api.createWorldTemplate(...)`.
   - **World Lore Entries editor:** Add/edit/remove entries + inline **AI Generate Entries** (`api.generateGlossary`, omitting `secretPremise`).
   - **Encounter Config & 16-Cell Odds Table:** Single-line `regionNotes`, weighted pools (`species`, `genders`, `ageBrackets`, `stances`), group size, forced relation, inline **AI Generate Encounter Config** (`api.generateEncounterConfig`), and collapsible 16-cell `#builder-table-section` that **auto-expands automatically on table validation error**.
   - **Rule Toggles (collapsible):** Tri-state (`Inherit` / `Force On` / `Force Off`) list loaded from `api.getProtocolDefaults()`.
6. **`public/components/BuilderOpeningSection.mjs`** (Section 5 — Opening Scene, Turns, Opening NPCs & Launch Summary):
   - Opening Scene: `location`, `day`, `timeLabel`, `sceneType`, `setting` (`indoors`/`outdoors`), `busyLevel`, and `facts` (`key` / `text` rows — e.g. weather, lighting, atmosphere; no non-existent `sceneState.weather` field).
   - Opening prose/turns editor (auto or assisted **AI Generate Opening** via `api.generateOpening`, passing `secretPremise` and `proseSample`).
   - Opening Encounter NPCs list (add/edit/remove).
   - Compact **Launch Readiness Summary** with active counts and one-click section jump links.

### 6.3 Styling & Screen Laws (`public/styles.css`)
- Reuse Warm Ink & Warm Paper CSS tokens exclusively — zero raw colors, zero inline `style` attributes.
- Clean desktop 2-column shell (240px sticky section rail + generous main column) collapsing smoothly to phone-first single-column + horizontal scrollable pill bar below `900px`.
- Update existing `.builder-*` rules (`.builder-card`, `.builder-layout`, `.builder-workspace`, `.builder-steps`, `.builder-step-pill`, etc.) for the full-page screen, remove obsolete popup-only rules, and fix `.builder-hook-row` lorebook Remove-button alignment (`flex: 1 1 auto; min-width: 0` on `.item-copy`).

---

## 7. Security & Edge Cases

1. **CSRF & Body Bounds:** All `/api/builder/drafts/*` mutations and `POST /api/campaigns/from-wizard` enforce `#requireCsrf`, existing rate limits, and `1 MB` max body limit (`MaxDraftJsonBytes: 900 * 1024`).
2. **XSS Safety:** Zero `innerHTML`, `textContent` everywhere, safe DOM APIs only.
3. **Auto-Save Race & Unmount Safety:** Debounced auto-save uses `AbortController` + monotonic save-version sequence; `flushAndClose()` and `destroy()` cancel timers and abort in-flight generation/list requests.
4. **Template Resolution Parity:** Stamping a World Template into a draft ALWAYS resolves through `POST /api/library/world-templates/:id/preview` (`WorldTemplate.resolve`).
5. **Atomic Launch & Rollback:** If `createCampaignFromWizard` fails validation, avatar copy, or any FK check, the entire SQLite transaction rolls back — neither partial campaign rows nor deleted builder drafts are committed.
6. **Secret & Prose Sample Isolation:** `secretPremise` is never sent to `generateCharacter`, `generateGlossary`, or `generateEncounterConfig` (only `generatePlayer`, `generateOpening`, and final wizard payload); `proseSample` is only sent to `generateOpening` and final wizard payload.

---

## 8. Verification & Test Plan

- **Store tests (`tests/builder-drafts-store.test.mjs`):**
  - Schema v15 -> v16 upgrade on existing DB + fresh DB boot + idempotency.
  - `BuilderDraftStore` CRUD, `after` pagination (`{ items, total, nextCursor }`), `?q=` wildcard-escaped search, duplicate, commit-safe `local_change_seq`, oversized draft rejection, invalid `activeSection`/`campaignType` rejection.
  - `createCampaignFromWizard`: `ruleToggles` overrides `campaign_rules` (via `ruleSwitches`), rejects unknown/duplicate `ruleId`; `sourceTemplateId` atomically copies `character_template_avatars` into `character_avatars` for player and cast with post-launch isolation; `draftId` deletes draft atomically on success and preserves draft on rollback.
- **HTTP API tests (`tests/builder-drafts-http.test.mjs`):**
  - All `/api/builder/drafts/*` routes (CSRF 403, 405 enforcement, CRUD, pagination, search, duplicate, 404, 413 past 1 MB).
  - `POST /api/campaigns/from-wizard` with `ruleToggles`, `draftId` atomic deletion, `sourceTemplateId` avatar copy (verifying `GET /api/campaigns/:id/characters/:charId/avatar` serves copied blob immediately), and large payload (>256 KB, <=1 MB).
- **UI tests (`tests/builder-ui.test.mjs` + `tests/ui.test.mjs` updates):**
  - Full-page `Play` / `Builder` / `Library` 3-way workspace switching (including direct Library <-> Builder), `document.title` `"Campaign Builder — Worlds"` poll guard, mobile Inspector close, Play DOM/draft preservation, and `#approval-banner-review` routing.
  - One-time `localStorage` legacy draft import (key cleared only after server create succeeds) + graceful handling when `localStorage` throws/is null.
  - Multi-draft switcher (create, switch, debounced auto-save, flush on exit, duplicate, `ConfirmModal` delete, atomic cleanup on Launch).
  - Free-jump 5-section navigation, full-draft validation jump-to-first-error, and **auto-expanding collapsed `#builder-table-section` on table validation error**.
  - World Template stackable apply (variable overrides, entry toggles, skip vs replace, optional `encounterDefaults` + `ruleToggles`, resolution errors blocked) and **Save World as Template** (stripping non-template encounter fields).
  - Character Template load/add (Player Persona + Cast Card + cross-role toggle, `lorebookEntries` stripped on Player, portrait `<img>` only when `hasAvatar === true`, duplicate slug handling, `sourceTemplateId` in wizard payload) and **Save to Library**.
  - Full preservation of retired `CampaignBuilderModal` test invariants: `secretPremise` isolation, `proseSample` isolation & validation, Stage 3 16-cell table, `contentCeiling`/`refusalPolicy`, image-only model filtering, and dismissible alerts.
  - Update `tests/ui.test.mjs`: remove legacy `CampaignBuilderModal` import/tests (now covered by `tests/builder-ui.test.mjs`) and update the alphabetically sorted `public/**` static audit list to replace `components/CampaignBuilderModal.mjs` with `components/BuilderCharactersSection.mjs`, `components/BuilderDraftState.mjs`, `components/BuilderOpeningSection.mjs`, `components/BuilderScenarioSection.mjs`, `components/BuilderView.mjs`, and `components/BuilderWorldSection.mjs`.
