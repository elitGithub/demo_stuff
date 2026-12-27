# Full-Screen Campaign Editor, One-Click World Defaults Copy, Director Background-Scenery Guard, and Ceiling-Aware Generator Style Notes — Design

Date: 2026-12-27
Status: Draft 2 (builder-checked by `Gemini Carbon (High)` — all 4 Blockers, 4 Mediums, and 2 Lows folded in; **approved by operator 2026-12-27 including deleting `public/components/CampaignModal.mjs` in Task 2**)
Scope: `universe/worlds`
Related findings: `GF-61`, `GF-62`, `GF-41` in `docs/GAMEPLAY-FINDINGS-LEDGER.md`; Batch 5 in `docs/RP-TUNING-LEDGER.md`.

---

## 1. Problem & Live Evidence

Live playtest of *Everyday Ecstasy* (`a086edf3`, `#164`–`#205` on 2026-12-27 in `local/reply-logs/everyday-ecstasy-a086edf3.jsonl`) exposed four connected defects right after the ambience pools and `explicit_open` release:

1. **`Edit Campaign` `World default` -> `Copy defaults` trap (`GF-62`):** On an existing campaign starting with `worldDefault: null` (`None`), selecting `Modern day` in `CampaignModal` kept `Copy defaults into this campaign` disabled (`"Save a world default first to copy it."`) and left **Street life** empty (`0` pools). Saving left *Everyday Ecstasy* with `ambienceGuard: "no_pool"` and zero `<glossary>` entries on both non-empty public scenes (`#203`, `#205`).
2. **Cramped `CampaignModal` dialog:** `CampaignModal` (`2,561` lines) now holds 7 distinct configuration domains (Basics, Prose & Ambience, Street Life pools, Visual style, Encounters & Play, Rules & Scene styles, Story Hooks) inside one scrollable modal card. It no longer fits as a modal popup.
3. **Background bystanders promoted to active `<npc_add>` records (`GF-62`):** Solo Director Rule 2 (`src/engine/Director.mjs:1216`) instructs the model to emit `<npc_add>` for every person the player explicitly describes in the scene, with no carve-out for passing background scenery. On `#203` (`x-ai/grok-4.7`) this added `hallway-maint` and `hallway-attorney`; on `#205` (`dolphin-mistral-24b-venice-edition`) this added 5 street passersby (`city-lawyer`, `city-courier`, `city-businessman`, `city-woman-1`, `city-woman-2`) into `<scene_roster>` and Narrator's `Encounter NPCs arriving:`.
4. **Contradictory generator `<style_notes>` (`GF-41` / `GF-62`):** `CampaignGeneratorService.generateScenario` (`src/generator/CampaignGeneratorService.mjs:284`) asks for `"Tone, prose style, pacing, and boundaries"` without receiving `contentCeiling`, producing `"avoid explicit descriptions beyond necessary narrative context"` even on explicit premises.

---

## 2. Settled Operator Rulings (2026-12-27)

- **Fork 1 (Option A):** Fix all three backend/engine/UX defects AND move campaign editing out of a modal into a full-screen workspace view.
- **Fork 2 (Option A):** Replace `CampaignModal` with a **full-page workspace view** (`#campaign-editor-view` / `CampaignEditorView`) matching `BuilderView` and `LibraryView` — top bar remains visible with `Back to Play`, left section rail on desktop / compact horizontal rail on phone (**Basics**, **Prose & Ambience**, **Street Life**, **Encounters & Visuals**, **Rules & Styles**, **Hooks**), sticky bottom bar (`Cancel` left, `Save` / `Create` rightmost), and unsaved-changes guard (`ConfirmModal`). Use the same full-page view for both `Edit` and `New` so there is one editor and zero duplicated form logic.
- **Fork 3 (Option A):**
  1. `POST /api/campaigns/:id/world-defaults` accepts an optional `{ worldDefault }` body field, persisting `campaigns.world_default` and copying missing glossary headings + empty street-life pools in one atomic transaction — enabling **one-click `Copy defaults into this campaign`** immediately whenever any non-`None` set is selected in Edit mode.
  2. In Edit mode, when a campaign opened with **0 street-life pools** (`!poolsCustomized`), selecting a `World default` auto-fills the draft **Street life** pools immediately (matching Create mode) so picking `Modern day` + clicking **Save** activates its pools right away without overwriting existing pools on campaigns that already have them.
- **Fork 4 (Option A):**
  1. Director `<npc_add>` is **participants only (Solo + Ensemble)** — never emit `<npc_add>` for passing background bystanders, crowd couples, or ambient vignettes that neither the player nor any cast member engages; keep them as scenery in `<situation>` / `<narrator>` and promote one to `<npc_add>` only if someone engages them on a later turn.
  2. `CampaignGeneratorService.generateScenario` accepts optional `contentCeiling` (wired from `BuilderScenarioSection` -> `WorldsApi` -> `Router` -> `CampaignGeneratorService`) and removes content-boundary/explicitness-limit rules from `<style_notes>` so generated style notes never contradict or freeze the campaign's content ceiling.

---

## 3. Producer -> Consumer -> Persistence -> UI -> Verification Seam Matrix

| Seam | Producer | Consumer | Persistence / Rollback | Templates / Importers / UI | Verification |
|---|---|---|---|---|---|
| Full-screen Campaign Editor (`#campaign-editor-view`) | `CampaignEditorView` (`public/components/CampaignEditorView.mjs`), `public/index.html`, `public/styles.css` | `WorldsApp` (`public/app.mjs` 4-way `#WorkspaceView`: `Play`, `Builder`, `Library`, `CampaignEditor`) | Uses existing `POST /api/campaigns`, `PATCH /api/campaigns/:id`, `DELETE`, `reset-to-turn-one`, hooks CRUD, and protocol routes (zero schema change) | Replaces `CampaignModal` for both `#new-campaign-btn` and `#edit-campaign-btn`; active-section-only DOM mounting (`#campaign-editor-section-host`); sticky topbar (`Back to Play` + live `Unsaved changes` pill), 6-section rail (5 in Create) with Street Life & Hooks count pills, sticky footer (`Cancel` left / `Save` rightmost), `ConfirmModal` unsaved-changes guard on Cancel/Back/workspace switch (no `Escape`-to-exit collision with mobile menu) | Updated & new tests in `tests/ui.test.mjs`, `tests/builder-ui.test.mjs`, `tests/beat-regenerate-ui.test.mjs`; alphabetical static manifest (`CampaignEditorView.mjs` before `CampaignIcon.mjs`), CSS token audit keeping `.campaign-field-pair`, zero inline styles / raw colors |
| One-click `World default` copy & Edit-mode empty-pool auto-fill | `SqliteStore.copyWorldDefaults(campaignId, options)`, `Router` `POST /api/campaigns/:id/world-defaults`, `WorldsApi.copyWorldDefaults(campaignId, options)` | `WorldsApp.onCopyWorldDefaults(campaignId, worldDefault)`, `CampaignEditorView` | Single SQLite transaction updates `campaigns.world_default` (exact `requireSetKey`, no trim), copies missing glossary headings, copies default pools iff `campaign.streetLifePools.length === 0` + runs `#clearMismatchedSceneAmbience`, bumps `updated_at` & `#bumpChangeSeq()` even on `world_default`-only change; protected by `#requireIdleCampaign` (`409`) | Copy button enabled whenever any non-`None` set is selected in Edit mode; switching `World default` on an existing campaign that started with 0 pools (`!poolsCustomized`) auto-fills/swaps draft pools until edited; existing non-empty pools and unsaved custom draft pools are never clobbered | `tests/world-defaults.test.mjs`, `tests/http.test.mjs`, `tests/ui.test.mjs` (omitted-body compatibility, `{ worldDefault }` atomic save+copy, `#bumpChangeSeq()`, `#clearMismatchedSceneAmbience`, busy `409`, unknown/non-string/whitespace key `400`, existing & unsaved custom pools preserved) |
| Director participants-only `<npc_add>` rule | `Director.mjs` (Solo Rule 2, Ensemble Rule 11) | Solo & Ensemble `Director.planTurn` LLM prompts | Zero schema or parser change (`SceneRoster` / `EncounterNpcRoster` unchanged) | Prevents background passersby (`#203`, `#205`) from polluting `Encounters` tab and Narrator `Encounter NPCs arriving:` | `tests/solo-engine.test.mjs` (preserving existing pinned rule fragments + new participants-only prompt check), `tests/engine.test.mjs` (Ensemble Rule 11 prompt check preserving Rule 5 verbatim) |
| Ceiling-aware scenario `<style_notes>` | `BuilderScenarioSection` -> `WorldsApi.generateScenario` -> `Router` `POST /api/generate/scenario` -> `CampaignGeneratorService.generateScenario` | Scenario generator LLM prompt (`<style_notes>` + `CONTENT CEILING:` user section) | Zero schema change (persisted through existing `BuilderDraft` / `createCampaignFromWizard`) | `BuilderScenarioSection` forwards `draft.scenario.contentCeiling` when clicking Generate scenario; `<style_notes>` omits all content-boundary/explicitness-limit rules; omitted `contentCeiling` defaults to `ContentCeiling.Default` (`sensual`) | `tests/generator.test.mjs` (default & `explicit_open`, unknown/symbol key `TypeError`, invalid ceiling `RangeError`, `<style_notes>` prompt forbids content-boundary rules), `tests/http.test.mjs`, `tests/builder-ui.test.mjs` |

---

## 4. Detailed Component Specifications

### 4.1 One-Click `World default` Copy (`SqliteStore`, `Router`, `WorldsApi`)

1. **`SqliteStore.copyWorldDefaults(campaignId, options = {})`** (`src/store/SqliteStore.mjs`):
   - Validate `options` via `this.#assertOptionKeys(options, settings.CopyWorldDefaultsOptionKeys, settings.CopyWorldDefaultsOptionsMessage)` where `CopyWorldDefaultsOptionKeys = Object.freeze(['worldDefault'])` (non-plain object, unknown key, or symbol key throws `TypeError`).
   - Resolve `setKey`:
     - If `options.worldDefault !== undefined`: require `typeof options.worldDefault === settings.StringType` (`TypeError`), then validate via `this.#worldDefaults.requireSetKey(options.worldDefault)` (`RangeError`, exact un-trimmed match consistent with `createCampaign` and `updateCampaign`).
     - Otherwise: read `campaign.worldDefault`; if `null`, throw `RangeError(settings.NoWorldDefaultMessage)` (preserving exact legacy behavior).
   - Inside a single `#runTransaction(...)`:
     - Track `worldDefaultChanged = setKey !== campaign.worldDefault`.
     - If `worldDefaultChanged`: run `Settings.UpdateCampaignWorldDefaultSql` (`UPDATE campaigns SET world_default = ?, updated_at = ? WHERE id = ?`) and call `this.#bumpChangeSeq()`.
     - Run `this.#copyWorldDefaultHeadings(campaignId, setKey, this.#worldDefaults.requireVariants(setKey, undefined))`.
     - If `campaign.streetLifePools.length === 0`: copy `this.#worldDefaults.setByKey(setKey).pools` via `UpdateCampaignStreetLifePoolsSql`, run `this.#clearMismatchedSceneAmbience(...)` (covering active scene and `flashback.suspendedScene` if a stale `placeType` existed), bump `#bumpChangeSeq()`, and set `poolsCopied = defaultPools.length`.
   - Return `{ copied, skippedWorldDefaultHeadings, poolsCopied, campaign: this.getCampaign(campaignId) }`.
2. **`Router` `POST /api/campaigns/:id/world-defaults`** (`src/http/Router.mjs`):
   - Update `Router.#Solo.CopyWorldDefaultsKeys` from `Object.freeze([])` to `Object.freeze(['worldDefault'])`.
   - Keep `#requireCampaign(campaignId)` and `#requireIdleCampaign(campaignId)` (`409` when busy).
   - Pass `body.worldDefault !== undefined ? { worldDefault: body.worldDefault } : {}` into `this.#store.copyWorldDefaults(...)`. `TypeError`/`RangeError` maps to `400`.
3. **`WorldsApi.copyWorldDefaults(campaignId, options = {})`** (`public/api.mjs`):
   - Validate `options` as a plain object with `Reflect.ownKeys(options)` subset of `['worldDefault', 'signal']` (non-plain, unknown, or symbol key throws `TypeError`).
   - If `options.worldDefault !== undefined`: require `typeof options.worldDefault === 'string'` (`TypeError`) and non-empty (`RangeError`); never silently coerce invalid values to `{}`.
   - Extend `#postCampaignAction(campaignId, segment, signal, body = {})` so both `copyWorldDefaults` and `resetCampaign` continue sharing it (zero single-caller private helper).
4. **`WorldsApp.onCopyWorldDefaults(campaignId, worldDefault)`** (`public/app.mjs`):
   - Accepts `(campaignId, worldDefault)` and calls `this.#api.copyWorldDefaults(campaignId, worldDefault !== undefined ? { worldDefault } : {})`, applies `result.campaign`, and calls `await this.#refreshAfterGlossaryChange(campaignId)`.

### 4.2 Full-Page `CampaignEditorView` (`public/components/CampaignEditorView.mjs`)

1. **Workspace Mounting, Top Bar & Lifecycle (`public/index.html`, `public/app.mjs`, `public/styles.css`):**
   - Add `<section id="campaign-editor-view" class="campaign-editor-view is-hidden" aria-label="Campaign editor"></section>` in `public/index.html` right after `#library-view`.
   - Add `aria-pressed="false"` to `#new-campaign-btn` and `#edit-campaign-btn` in `public/index.html:24, 27`.
   - Extend `WorldsApp.#WorkspaceView` with `CampaignEditor: 'campaign_editor'`, `CampaignEditorViewSelector: '#campaign-editor-view'`, `NewCampaignTitle: 'New Campaign — Worlds'`, `EditCampaignTitleSuffix: ' — Edit Campaign — Worlds'`.
   - Instantiate `this.#campaignEditorView = this.#campaignEditorViewContainer !== null ? new CampaignEditorView(...) : null` (null-safe for synthetic DOM test shells, matching `#libraryView` and `#builderView`). Call `this.#campaignEditorView?.close()` inside `WorldsApp.destroy()`.
   - **Top-bar disabled & toggle rules in `#renderTopBar()`:**
     - `isCampaignEditorView = this.#activeWorkspaceView === CampaignEditor`, `isCreatingCampaign = isCampaignEditorView && this.#campaignEditorView?.mode === 'create'`, `isEditingCampaign = isCampaignEditorView && this.#campaignEditorView?.mode === 'edit'`.
     - `#newCampaignBtn.disabled = isTurnRunning || (!isPlayView && !isCreatingCampaign)` (stays disabled in `Builder`, `Library`, and `Edit` mode, preserving existing `builder-ui` / `library-ui` assertions and preventing Edit->New dirty clobber).
     - `#editCampaignBtn.disabled = isTurnRunning || activeCampaign === null || (!isPlayView && !isEditingCampaign)` (stays disabled in `Builder`, `Library`, and `Create` mode).
     - Both buttons keep their `"New"` / `"Edit"` labels, set `aria-pressed="true"` + active button style when active, and clicking the active button toggles back to `Play` via `#setWorkspaceView(Play)` (guarded by unsaved-changes confirm). The editor's own `.campaign-editor-topbar` also renders a `Back to Play` button visible at all widths (`#top-bar-back-btn` remains mobile-only per existing CSS).
   - **Exit lifecycle for `onSave`, `Delete campaign`, `Reset to turn one`, and `Open Campaign Builder`:**
     - `CampaignEditorView` takes `container` (not `modalRoot`) and `onCancel` (`() => void this.#setWorkspaceView(Play)`).
     - **Save (`onSave`):** When `await this.#onSave(payload, state.campaign)` resolves, `CampaignEditorView` calls `this.close()` first (clearing `#state` so `hasUnsavedChanges() === false`) and `WorldsApp.onSave` then calls `this.#enterWorkspaceView(Play)` (skipping any spurious discard prompt). On `onSave` throw, `CampaignEditorView` stays open, sets `busy = false`, and renders the top `AlertBanner`.
     - **Delete / Reset (`onRequestDelete`, `onRequestReset`):** Keep `CampaignEditorView` mounted while `ConfirmModal` is open so canceling `ConfirmModal` preserves unsaved edits. Inside `WorldsApp`'s `onConfirm` callback, after `deleteCampaign` / `resetCampaign` resolves, call `this.#campaignEditorView?.close()` and `this.#enterWorkspaceView(Play)`.
     - **Open Campaign Builder (`#campaign-open-builder-btn` in Create mode):** Calls `this.#onOpenBuilder()` (`() => void this.#setWorkspaceView(Builder)`) *without* calling `this.close()` first, so dirty Create drafts prompt before switching to `Builder`.
   - `#enterWorkspaceView(CampaignEditor, options)` closes `InspectorDrawer`, `StoryReminderPanel`, and `SceneImageModal` automatically (eliminating the prior `< 960px` `Escape`-over-drawer leak).
   - **No `Escape`-to-exit on `CampaignEditorView`** (matching `BuilderView` and `LibraryView`), so `Escape` never collides with the mobile top-bar `Menu` or nested `ConfirmModal`.
   - Delete `public/components/CampaignModal.mjs` (explicit operator deletion approval requested in Section 6).

2. **Section Structure, Active-Section Mounting & Dirty Tracking:**
   - **Active-section-only DOM mounting** (matching `BuilderView.mjs:1315-1324`): renders ONLY `state.activeSection` inside `#campaign-editor-section-host` so switching tabs or typing stays fast and hidden sections never trap HTML `required` validation.
   - **Pinned rail button IDs** (6 in Edit mode when `loadHooks !== null`, 5 in Create mode):
     1. `#campaign-editor-section-btn-basics` (`Basics`): Title (`*`), Campaign type (Create select / Edit badge), Premise, Secret premise, Style notes, World default (+ Create variant selectors, or Edit 1-click `Copy defaults into this campaign` + copy notice/error), `Open Campaign Builder` shortcut (Create mode).
     2. `#campaign-editor-section-btn-prose` (`Prose & Ambience`): Reply length (+ hint), POV, Tense, Content ceiling (4 tiers), Refusal policy, Director initiative (+ hint), Prose sample, Ambience cadence (`Off` / `Occasional` / `Steady` + hint).
     3. `#campaign-editor-section-btn-street_life` (`Street Life`, with live count pill `N`): Header with `+ Add place type` and `Reset to default` (via `ConfirmModal` when selected `worldDefault` has pools). Phone-first pool cards (`Place name *`, `Setting`, `Remove`, `Strokes *`).
     4. `#campaign-editor-section-btn-encounters` (`Encounters & Visuals`): Visual style preset, Aspect ratio, Custom visual style; Forced encounter relation + preset chips + Clear; Public/Private encounter odds; Scribe interval (Ensemble); Auto-advance clock checkbox; Brain auto-apply (Ensemble); Player character select (Edit).
     5. `#campaign-editor-section-btn-protocol` (`Rules & Styles`): Roleplay rules (loading/error/collapsible groups + `Reset rules`) and Scene styles (loading/error/collapsible + `Reset styles`).
     6. `#campaign-editor-section-btn-hooks` (`Story Hooks`, Edit mode only when `loadHooks !== null`, with count pill once loaded): Full `GlossaryTab` Story Hooks CRUD.
   - **Topbar & sticky footer:**
     - `.campaign-editor-topbar`: heading (`New Campaign` or `Edit Campaign`), mode badge (`Ensemble` / `Solo` in Edit), live `"Unsaved changes"` status pill (updated via lightweight `#syncDirtyIndicator()` on every `input`/`change` and `#render()`), and `Back to Play` button.
     - `.campaign-editor-footer`: left group holds Edit-mode destructive actions (`Reset to turn one`, `Delete campaign`); right group holds `Cancel` left and `Save` / `Create campaign` rightmost (screen law).
   - **Cross-section validation jump:** Submitting from any section validates all sections (Title, Visual custom style, Odds, Scribe interval, Street life pools including `.isWellFormed()` for full server parity, Rules text). On the first error, switches `state.activeSection` to the failing section, renders the top `AlertBanner`, and focuses the failing field.
   - **Edit-mode empty-pool auto-fill & 1-click `Copy defaults`:**
     - State tracks `startedWithEmptyPools = isEdit && initialPools.length === 0` and `poolsCustomized = false`.
     - On `World default` dropdown change: when `(!isEdit || state.startedWithEmptyPools) && !state.poolsCustomized`, replaces draft `streetLifePools` with the selected set's default pools (or `[]` for `None`). Existing non-empty pools (`isEdit && !state.startedWithEmptyPools`) are never overwritten by changing the dropdown.
     - In Edit mode, `Copy defaults into this campaign` is enabled whenever `!isBusy && state.values.worldDefault !== ''`.
     - On `Copy defaults` resolve: updates `state.storedWorldDefault` and baseline `worldDefault` to the saved set key; when `poolsCopied > 0`, always updates baseline pools and sets `state.startedWithEmptyPools = false`, and replaces draft `state.streetLifePools` **only when `!state.poolsCustomized`** (never clobbering unsaved custom draft pools!). Keeps legacy notice wording exact when `poolsCopied === 0`.
   - **Unsaved-changes guard (`hasUnsavedChanges()`, `requestDiscardIfDirty()`):**
     - Compares editable values and `streetLifePools` against the baseline snapshot (updated on `Copy defaults` for synced `worldDefault` / `streetLifePools`).
     - Evaluates rules/styles dirty state **only when `state.protocolPhase === 'loaded'`** against each loaded entry's own baseline (`entry.isNewFromDefaults || entry.enabled !== entry.rule.enabled || entry.text.trim() !== entry.rule.text`; `styleEntry.text !== styleEntry.loaded`).
     - Persisted hook CRUD never marks dirty; unsubmitted hook text (`hooks.addText.trim().length > 0` or edited `hooks.editText !== original`) marks dirty.
     - `requestDiscardIfDirty()` resolves `true` immediately when clean; opens `ConfirmModal` (`Discard unsaved changes?`) when dirty and resolves `true` on confirm / `false` on cancel.
   - **Strict option validation & public API:** Constructor (`#AllowedConstructorOptionKeys`: `container`, `documentRef`, `onSave`, `onCancel`, `onRequestDelete`, `onRequestReset`, `onOpenBuilder`, `loadHooks`, `onCreateHook`, `onUpdateHook`, `onDeleteHook`, `onCopyWorldDefaults`, `onRequestConfirm`, `isConfirmOpen`) and `open(options)` (`campaign`, `settings`, `characters`, `loadProtocol`, `loadDefaultProtocol`, `loadWorldDefaults`) validate plain objects with `Reflect.ownKeys` (`TypeError` on unknown/symbol keys). Public API: `open(options)`, `close()`, `isOpen()`, `mode` getter (`'create' | 'edit' | null`), `hasUnsavedChanges()`, `requestDiscardIfDirty()`.
   - **Styling (`public/styles.css`):** Token-only phone-first `.campaign-editor-*` rules mirroring `.builder-*` breakpoints (`< 900px` single-column + horizontal 44px pill rail; `>= 900px` `240px minmax(0, 1fr)` sticky rail + wide content up to `1180px`; sticky topbar & footer). Keep `.campaign-field-pair` (used inside editor sections & pinned in `tests/ui.test.mjs:1922`); retire `.campaign-modal-card` once `CampaignModal.mjs` is deleted.

### 4.3 Director Participants-Only `<npc_add>` Rule (`src/engine/Director.mjs`)

1. **Solo Rule 2 (`src/engine/Director.mjs:1216`):**
   - Replace the opening sentence with (amended 2026-12-27 per operator Option A ruling to preserve narration-spotlighted encounter seeds):
     - `"2. Player-authored vs rolled encounters: emit <npc_add> for scene participants who approach, address, join, or interact with the player, whom the player approaches, addresses, or names as active participants, OR a specific person the player spotlights in narration to seed an encounter—matching the player's exact count, species, gender, age, and appearance, using ENCOUNTER CONFIG only for unspecified traits. NEVER emit <npc_add> for passing ambient crowd, background couples, or scenery vignettes the player walks past without pausing or singling them out; keep them as background color in <situation> and <narrator>, and promote one to <npc_add> only if the player engages them on a later turn."`
   - Preserve all existing subsequent Solo Rule 2 clauses (`encounterRoll`, place-native, `NoExternalArrival`, `NpcAddPhysical`, `presence="remote"`) verbatim so existing contracts and pinned assertions remain green.
2. **Ensemble Rule 11 (`src/engine/Director.mjs:1482`):**
   - Append right after `actively communicating remotely (never merely mentioned).` (leaving Ensemble Rule 5 verbatim and explicitly preserving `Described cast` `<npc_return>` priority):
     - `" Rule 5 (Described cast) always applies via <npc_return> when a described person matches an absent Cast member, and you may <npc_add> a specific new stranger the player spotlights to seed an encounter; NEVER emit <npc_add> for passing ambient crowd, background couples, or scenery vignettes the player walks past without pausing or engaging—keep them as background color in <situation> and <narrator>, and promote one to <npc_add> only if someone engages them."`

### 4.4 Ceiling-Aware Scenario `<style_notes>` (`CampaignGeneratorService`, `Router`, `BuilderScenarioSection`)

1. **`CampaignGeneratorService.generateScenario(options = {})`** (`src/generator/CampaignGeneratorService.mjs`):
   - Import `ContentCeiling`.
   - Extend `#assertPlainOptions(options, allowedKeys = null)` with optional `allowedKeys` checking `Reflect.ownKeys(options)` (`TypeError` on unknown/symbol keys, zero impact on the other 10 callers). Pass `Settings.GenerateScenarioOptionKeys = Object.freeze(['campaignType', 'plotIdea', 'hooksCount', 'contentCeiling', 'modelOverride', 'signal'])` in `generateScenario`.
   - Default `contentCeiling = ContentCeiling.Default` (`'sensual'`); validate `typeof contentCeiling === 'string'` (`TypeError`) and `ContentCeiling.label(contentCeiling)` (`RangeError`).
   - Replace `<style_notes>` prompt line (`:284`) with:
     `'<style_notes>Tone, prose style, narrative voice, and pacing only—fit the premise mood and NEVER write content-boundary or explicitness-limit rules (explicitness is governed separately by CONTENT CEILING)</style_notes>'`
   - Add `CONTENT CEILING: ${ContentCeiling.label(contentCeiling)} (${contentCeiling})` to `userSections`.
2. **`Router` `POST /api/generate/scenario`** (`src/http/Router.mjs:436, 2084`):
   - Add `'contentCeiling'` to `Router.#Solo.ScenarioKeys`.
   - Forward `contentCeiling` (when `body.contentCeiling !== undefined`) to `this.#campaignGenerator.generateScenario(...)`.
3. **`BuilderScenarioSection`** (`public/components/BuilderScenarioSection.mjs:769-777`):
   - Include `contentCeiling: draft.scenario.contentCeiling` in `this.#api.generateScenario(...)`.

---

## 5. Planned Wave / Task Breakdown

1. **Task 1 — Backend & Engine Fixes (`SqliteStore`, `Router`, `Director`, `CampaignGeneratorService`):**
   - `SqliteStore.copyWorldDefaults(campaignId, options)` atomic `{ worldDefault }` update + `#clearMismatchedSceneAmbience` + `#bumpChangeSeq()`.
   - `Router.mjs` `POST /api/campaigns/:id/world-defaults` (`CopyWorldDefaultsKeys: ['worldDefault']`) and `POST /api/generate/scenario` (`ScenarioKeys` + `'contentCeiling'`).
   - `Director.mjs` participants-only `<npc_add>` rule (Solo Rule 2 + Ensemble Rule 11).
   - `CampaignGeneratorService.mjs` ceiling-aware `generateScenario` (`contentCeiling` + `<style_notes>` prompt fix + `#assertPlainOptions` `allowedKeys`).
   - Tests: `tests/world-defaults.test.mjs`, `tests/http.test.mjs`, `tests/solo-engine.test.mjs`, `tests/engine.test.mjs`, `tests/generator.test.mjs`.
2. **Task 2 — Full-Page `CampaignEditorView`, `WorldsApp` / `BuilderScenarioSection` Integration & `CampaignModal` Retirement:**
   - New `public/components/CampaignEditorView.mjs` (6-section full-page workspace view for Edit & New, active-section-only mounting, 1-click `Copy defaults`, Edit-mode empty-pool auto-fill without clobbering custom pools, cross-section validation jump + `.isWellFormed()`, live dirty indicator + `ConfirmModal` unsaved-changes guard).
   - Update `public/index.html`, `public/api.mjs`, `public/app.mjs`, `public/components/BuilderScenarioSection.mjs`, `public/styles.css`.
   - Delete `public/components/CampaignModal.mjs` (with operator approval).
   - Migrate & expand `tests/ui.test.mjs` (including alphabetical static manifest `CampaignEditorView.mjs` before `CampaignIcon.mjs` + `:3109` + `:1921`), `tests/builder-ui.test.mjs`, `tests/beat-regenerate-ui.test.mjs`.

---

## 6. Explicit Decisions & Approvals Requested

1. **Delete `public/components/CampaignModal.mjs` in Task 2:** Required by root operator law (*"No file or directory is deleted unless the operator has allowed deletion in that specific folder"*). Approving this design approves deleting `public/components/CampaignModal.mjs` inside `/var/www/demo_stuff/universe/worlds/public/components/` when `CampaignEditorView.mjs` replaces it.
2. **Rail section grouping (6 sections in Edit / 5 in Create):** `Basics`, `Prose & Ambience`, `Street Life`, `Encounters & Visuals`, `Rules & Styles`, `Story Hooks` (Edit only), using active-section-only DOM mounting matching `BuilderView`.
3. **No `Escape`-to-exit on the full-page editor:** Matches `BuilderView` and `LibraryView` so `Escape` stays dedicated to overlays (`ConfirmModal`, mobile top-bar `Menu`). Unsaved-changes guard triggers on `Cancel`, `Back to Play`, toggling the active top-bar `New`/`Edit` button, or switching to `Builder` / `Library`.
4. **No schema change:** Stays at Schema v31.
