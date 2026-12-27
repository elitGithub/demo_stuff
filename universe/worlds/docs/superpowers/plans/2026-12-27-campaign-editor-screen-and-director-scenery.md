# Full-Screen Campaign Editor, One-Click World Defaults Copy, Director Background-Scenery Guard, and Ceiling-Aware Generator Style Notes — Plan

Status: Draft 2 (2026-12-27), after mandatory `Gemini Carbon (High)` adversarial plan review (all 5 Blockers, 3 Mediums, and 3 Lows folded in — see Section "Corrections After Adversarial Plan Review"). Spec: [2026-12-27-campaign-editor-screen-and-director-scenery-design.md](file:///var/www/demo_stuff/universe/worlds/docs/superpowers/specs/2026-12-27-campaign-editor-screen-and-director-scenery-design.md) (Draft 2, builder-checked by `Gemini Carbon (High)`, approved by operator 2026-12-27 including deleting `public/components/CampaignModal.mjs` in Task 2 and go-ahead to build). **Task 1 Commit-ready (`0H/0M/0L/0N/0 CL`). Task 2 Commit-ready (2026-12-27 — Fix Round 1 built, `code-law-audit` 0 hits across 15 files, 8/8 serial suites green [`ui` 656/656, `builder-ui` 27/27, `beat-regenerate-ui` 4/4, `library-ui` 15/15, `flashback-ui` 13/13, `http` 171/171, `book-pass` 19/19, `stage5-hooks-lorebook-engine` 8/8], scoped `Gemini Carbon (High)` re-review clean `0H / 0M / 0L / 0N / 0 CL`; live scratch-server browser smoke check skipped because `server.mjs` has no DB-path env override without inline bootstrap). Both tasks complete.**

Scope: 2 sequential tasks (one task per commit). Zero SQLite schema changes (stays at Schema v31). Every task follows `/var/www/demo_stuff/AGENTS.md` and `/var/www/demo_stuff/universe/worlds/AGENTS.md` code laws (one declaration per file, tag-only JSDoc with `@param`/`@return`/`@throws`, braces always, no single-letter or `_` names, no magic strings/numbers, no single-caller private helpers, strict `TypeError` on unknown/symbol option keys, isolated in-memory/temp SQLite in tests, zero inline `style` attributes or raw colors, `audit-js-diff.mjs` 0 hits, bounded serial tests).

---

## Seam Matrix

| Seam | Task | Producer | Consumer | Persistence / Rollback | UI / API | Verification |
|---|---|---|---|---|---|---|
| One-click `World default` copy (`SqliteStore` + `Router`) | 1 | `SqliteStore.copyWorldDefaults(campaignId, options)`, `SqliteStore.createCampaignFromWizard`, `Router` `POST /api/campaigns/:id/world-defaults` | `WorldsApi.copyWorldDefaults` (Task 2), `CampaignEditorView` (Task 2) | Single SQLite tx updates `campaigns.world_default` (exact `requireSetKey`, no trim), copies missing headings, copies pools iff empty + `#clearMismatchedCampaignSceneState` (`sceneState` & `flashback.suspendedScene`, shared by `updateCampaign`, `copyWorldDefaults`, and `createCampaignFromWizard`), bumps `updated_at` & `#bumpChangeSeq()` even on `world_default`-only change; `#requireIdleCampaign` (`409`) | `POST /api/campaigns/:id/world-defaults` accepts `{}` or `{ worldDefault }` | `tests/world-defaults.test.mjs`, `tests/http.test.mjs` |
| Director participants-only `<npc_add>` rule | 1 | `Director.mjs` Solo Rule 2 (`:1216`) + Ensemble Rule 11 (`:1482`) | Solo & Ensemble `Director.planTurn` LLM prompts | None | Prevents passing background extras (`#203`, `#205`) from polluting `<scene_roster>` & `Encounters` | `tests/solo-engine.test.mjs`, `tests/engine.test.mjs`, `tests/story-drive-stage4-engine.test.mjs` |
| Ceiling-aware `generateScenario` `<style_notes>` | 1 | `CampaignGeneratorService.generateScenario`, `Router` `POST /api/generate/scenario` | `BuilderScenarioSection` (Task 2) | None | Accepts optional `contentCeiling` (default `sensual`), strips content-boundary/explicitness-limit rules from `<style_notes>` | `tests/generator.test.mjs`, `tests/http.test.mjs` |
| Full-page `CampaignEditorView`, `WorldsApp` 4-way switcher, `WorldsApi`, `BuilderScenarioSection`, `CampaignModal` retirement | 2 | `CampaignEditorView.mjs`, `index.html`, `styles.css`, `api.mjs`, `app.mjs`, `BuilderScenarioSection.mjs` | `WorldsApp` (`#WorkspaceView.CampaignEditor`), `ConfirmModal`, `GlossaryTab`, `WorldDefaultChoices` | Uses existing campaign/protocol/hooks/copy endpoints; deletes `public/components/CampaignModal.mjs` | Full-page `#campaign-editor-view` with 6-section rail (5 in Create), active-section-only mounting, sticky topbar/footer (`Delete` / `Reset to turn one` left, `Cancel` / `Save` right), live `Unsaved changes` pill + callback `requestDiscardIfDirty(onProceed)` guard, 1-click `Copy defaults` (preserving custom draft pools), Edit-mode empty-pool auto-fill, cross-section validation jump + `.isWellFormed()` | `tests/ui.test.mjs`, `tests/builder-ui.test.mjs`, `tests/beat-regenerate-ui.test.mjs`, `tests/library-ui.test.mjs`, `tests/flashback-ui.test.mjs` |

---

## Task 1 — Backend & Engine Fixes (`SqliteStore`, `Router`, `Director`, `CampaignGeneratorService`)

**Goal:** Ship all three server/engine fixes cleanly behind backwards-compatible APIs with zero schema changes and full breaking test coverage.

### Exact files & changes

1. **`src/store/SqliteStore.mjs`**
   - In `SqliteStore.Settings` (near `:342, :360-366`):
     - Update `UpdateCampaignStreetLifePoolsSql` to `'UPDATE campaigns SET street_life_pools_json = ?, scene_state_json = ?, updated_at = ? WHERE id = ?'`.
     - Add `UpdateCampaignWorldDefaultSql: 'UPDATE campaigns SET world_default = ?, updated_at = ? WHERE id = ?'`.
     - Add `CopyWorldDefaultsOptionKeys: Object.freeze(['worldDefault'])`, `CopyWorldDefaultsOptionsMessage: 'copyWorldDefaults options must be a plain object with no key but worldDefault.'`, `CopyWorldDefaultsKeyTypeMessage: 'worldDefault must be a string.'`.
   - Extract shared private helper `#clearMismatchedCampaignSceneState(sceneState, streetLifePools)` (called from `updateCampaign` at `:2248-2263`, `copyWorldDefaults` at `:8546`, AND `createCampaignFromWizard` at `:9613` — 3 callers, eliminating duplicate `flashback.suspendedScene` handling).
   - Update `createCampaignFromWizard` (`:9613-9619`) where `UpdateCampaignStreetLifePoolsSql` is called:
     - Compute `const nextSceneState = this.#clearMismatchedCampaignSceneState(createdCampaign.sceneState, defaultPools)` (using the wizard campaign's scene state before `sceneJson` is serialized at `:9652`, refreshing `finalCampaign` cleanly).
     - Pass all 4 bind parameters `(JSON.stringify(defaultPools), JSON.stringify(nextSceneState), new Date().toISOString(), campaignId)` to `UpdateCampaignStreetLifePoolsSql`.
   - Update `copyWorldDefaults(campaignId, options = {})` (`:8546-8580`):
     - Validate `options` via existing `this.#assertOptionKeys(options, settings.CopyWorldDefaultsOptionKeys, settings.CopyWorldDefaultsOptionsMessage)` (verified at `:12681-12685` to check `CharacterCard.isPlainObject(options)` and `Reflect.ownKeys(options)`, throwing `TypeError` on non-plain/unknown/symbol keys).
     - Lookup `campaign = this.getCampaign(campaignId)`; return `null` if missing.
     - Resolve `setKey`:
       - If `options.worldDefault !== undefined`: require `typeof options.worldDefault === settings.StringType` (`TypeError(settings.CopyWorldDefaultsKeyTypeMessage)`), then validate `setKey = this.#worldDefaults.requireSetKey(options.worldDefault)` (`RangeError`, exact un-trimmed match — verified `requireSetKey('')` throws `RangeError`).
       - Else: `setKey = campaign.worldDefault`; if `setKey === null`, throw `new RangeError(settings.NoWorldDefaultMessage)`.
     - Inside `this.#runTransaction(() => { ... })`:
       - `const now = new Date().toISOString();`
       - If `setKey !== campaign.worldDefault`: run `UpdateCampaignWorldDefaultSql` with `(setKey, now, campaignId)` and call `this.#bumpChangeSeq()`.
       - Call `this.#copyWorldDefaultHeadings(campaignId, setKey, this.#worldDefaults.requireVariants(setKey, undefined))`.
       - If `campaign.streetLifePools.length === settings.ZeroValue`:
         - `const defaultPools = this.#worldDefaults.setByKey(setKey).pools;`
         - If `defaultPools.length > settings.ZeroValue`:
           - `const nextSceneState = this.#clearMismatchedCampaignSceneState(campaign.sceneState, defaultPools);`
           - Run `UpdateCampaignStreetLifePoolsSql` with `(JSON.stringify(defaultPools), JSON.stringify(nextSceneState), now, campaignId)`.
           - Call `this.#bumpChangeSeq()`.
           - `poolsCopied = defaultPools.length`.
       - Return `{ copied, skippedWorldDefaultHeadings, poolsCopied, campaign: this.getCampaign(campaignId) }`.

2. **`src/http/Router.mjs`**
   - Line `:274`: change `CopyWorldDefaultsKeys: Object.freeze([])` to `CopyWorldDefaultsKeys: Object.freeze(['worldDefault'])`.
   - Lines `:4977-4994` (`POST /api/campaigns/:id/world-defaults`):
     - Keep `#requireCampaign(campaignId)`, `#requireIdleCampaign(campaignId)`, `Security.readJsonBody(request)`, and `#assertAllowedKeys(body, Router.#Solo.CopyWorldDefaultsKeys, Router.#Solo.Label.CopyWorldDefaults)`.
     - Build `copyOptions = body.worldDefault !== undefined ? { worldDefault: body.worldDefault } : {}` and pass `this.#store.copyWorldDefaults(campaignId, copyOptions)`.
   - Line `:436` (`Router.#Generator.ScenarioKeys`): add `'contentCeiling'` -> `Object.freeze(['campaignType', 'plotIdea', 'hooksCount', 'contentCeiling', 'modelOverride'])`.
   - Lines `:2084-2090` (`Router.#Generator.Route.Scenario`): pass `...(body.contentCeiling !== undefined ? { contentCeiling: body.contentCeiling } : {})` into `this.#campaignGeneratorService.generateScenario(...)`.

3. **`src/engine/Director.mjs`**
   - Solo Rule 2 (`:1216`): replace the opening sentence only (preserving all existing subsequent clauses verbatim for `PlaceNativeRuleFragment`, `NoExternalArrivalFragment`, `NpcAddPhysicalFragment`, `presence="remote"`):
     - `'2. Player-authored vs rolled encounters: emit <npc_add> for scene participants who approach, address, join, or interact with the player, whom the player approaches, addresses, or names as active participants, OR a specific person the player spotlights in narration to seed an encounter—matching the player\'s exact count, species, gender, age, and appearance, using ENCOUNTER CONFIG only for unspecified traits. NEVER emit <npc_add> for passing ambient crowd, background couples, or scenery vignettes the player walks past without pausing or singling them out; keep them as background color in <situation> and <narrator>, and promote one to <npc_add> only if the player engages them on a later turn. Otherwise, if encounterRoll.triggered is true: ...'`
   - Ensemble Rule 11 (`:1482`): insert right after `actively communicating remotely (never merely mentioned).` (with a leading space, preserving Ensemble Rule 5 verbatim and keeping `NEVER emit <npc_add> for named cast members listed in CAST ROSTER` intact):
     - `' Rule 5 (Described cast) always applies via <npc_return> when a described person matches an absent Cast member, and you may <npc_add> a specific new stranger the player spotlights to seed an encounter; NEVER emit <npc_add> for passing ambient crowd, background couples, or scenery vignettes the player walks past without pausing or engaging—keep them as background color in <situation> and <narrator>, and promote one to <npc_add> only if someone engages them.'`

4. **`src/generator/CampaignGeneratorService.mjs`**
   - Import `ContentCeiling` from `'../store/enums/ContentCeiling.mjs'`.
   - In `Settings` (keep existing `StringType: 'string'` at `:69`; do NOT duplicate it):
     - Add `SymbolType: 'symbol'`.
     - Add `GenerateScenarioOptionKeys: Object.freeze(['campaignType', 'plotIdea', 'hooksCount', 'contentCeiling', 'modelOverride', 'signal'])`.
     - Add `Messages.UnknownOptionPrefix: 'Unknown CampaignGeneratorService option: '` and `Messages.InvalidContentCeilingType: 'contentCeiling must be a string.'`.
   - Update `#assertPlainOptions(options, allowedKeys = null)` (`:1357`):
     - Keep existing `#isPlainObject(options)` `TypeError`.
     - When `allowedKeys !== null`: iterate `Reflect.ownKeys(options)`; throw `new TypeError(`${settings.Messages.UnknownOptionPrefix}${String(key)}`)` if `typeof key === settings.SymbolType || !allowedKeys.includes(key)`.
   - Update `generateScenario(options = {})` (`:259-329`):
     - Call `this.#assertPlainOptions(options, settings.GenerateScenarioOptionKeys)`.
     - Destructure `contentCeiling = ContentCeiling.Default`.
     - Validate `if (typeof contentCeiling !== settings.StringType) { throw new TypeError(settings.Messages.InvalidContentCeilingType); }` and `const ceilingLabel = ContentCeiling.label(contentCeiling);` (`RangeError` on invalid value).
     - Replace line `:284` with:
       `'<style_notes>Tone, prose style, narrative voice, and pacing only—fit the premise mood and NEVER write content-boundary or explicitness-limit rules (explicitness is governed separately by CONTENT CEILING)</style_notes>'`
     - Add `` `CONTENT CEILING: ${ceilingLabel} (${contentCeiling})` `` to `userSections`.

### Breaking Tests (Task 1)
- `tests/world-defaults.test.mjs`:
  - `copyWorldDefaults(campaignId, { worldDefault: 'modern_day' })` on a campaign starting at `worldDefault: null` persists `worldDefault: 'modern_day'`, copies glossary headings + 6 pools, bumps `changeSeq`, and returns fresh `campaign`.
  - Calling `copyWorldDefaults(campaignId, { worldDefault: 'fantasy' })` when campaign already has headings & non-empty pools updates `worldDefault` to `'fantasy'`, leaves existing pools untouched (`poolsCopied: 0`), AND still bumps `changeSeq`.
  - Copying pools onto a campaign with a stale `sceneState.placeType` (and `flashback.suspendedScene.placeType`) clears mismatched `placeType`/deck fields.
  - Wizard creation with `worldDefault` (`createCampaignFromWizard`) still copies default pools cleanly with the 4-arg `UpdateCampaignStreetLifePoolsSql`.
  - Rejects unknown key (`{ foo: 1 }`), symbol key (`{ [Symbol('x')]: 1 }`), non-plain options (`null`, `[]`), non-string `worldDefault` (`42`, `null`), whitespace-padded `' modern_day '`, empty `''`, and unknown set `'unknown'` (`TypeError` / `RangeError`).
- `tests/http.test.mjs`:
  - `POST /api/campaigns/:id/world-defaults` with `{ worldDefault: 'modern_day' }` on a campaign with `worldDefault: null` returns `200` with `{ copied, skippedWorldDefaultHeadings, poolsCopied: 6, campaign }` where `campaign.worldDefault === 'modern_day'`.
  - Rejects `{ worldDefault: 'bad' }` (`400`), `{ worldDefault: 42 }` (`400`), `{ extra: true }` (`400`), and returns `409` while a turn is active.
  - `POST /api/generate/scenario` accepts `contentCeiling: 'explicit_open'` and forwards it to `CampaignGeneratorService`; rejects invalid `contentCeiling` with `400`.
- `tests/solo-engine.test.mjs` & `tests/engine.test.mjs`:
  - Solo Director system prompt contains participants-only `<npc_add>` rule + passing background bystanders exclusion (real `#203`/`#205` shape input) while keeping existing `SOLO_GUARD_SUITE` / `SOLO_HYGIENE_SUITE` assertions green.
  - Ensemble Director system prompt contains Rule 11 participants-only background-bystander exclusion (including `Described cast` qualifier) while keeping Rule 5 and `story-drive-stage4-engine` Rule 11 assertions verbatim.
- `tests/generator.test.mjs`:
  - `generateScenario` sends `CONTENT CEILING: Sensual (non-graphic) (sensual)` by default and `CONTENT CEILING: Explicit (world-driven) (explicit_open)` when specified; `<style_notes>` instruction explicitly forbids content-boundary / explicitness-limit rules and drops `"and boundaries"`.
  - Rejects unknown option key (`TypeError`), symbol option key (`TypeError`), non-string `contentCeiling` (`TypeError`), invalid `contentCeiling` (`RangeError`).
- Mandatory serial sibling suites: `tests/store.test.mjs`, `tests/book-pass.test.mjs`, `tests/stage5-hooks-lorebook-engine.test.mjs`, `tests/story-drive-stage4-engine.test.mjs`, `tests/ui.test.mjs`.

---

## Task 2 — Full-Page `CampaignEditorView`, `WorldsApp` / `BuilderScenarioSection` Integration & `CampaignModal` Retirement

**Goal:** Replace `CampaignModal` with a full-page 6-section `CampaignEditorView` workspace view matching `BuilderView` and `LibraryView`, wire 1-click `Copy defaults` + Edit-mode empty-pool auto-fill + `BuilderScenarioSection` `contentCeiling`, retire `CampaignModal.mjs`, and migrate all UI suites cleanly.

### Exact files & changes

1. **`public/index.html`**
   - Add `aria-pressed="false"` to `#new-campaign-btn` (`:24`) and `#edit-campaign-btn` (`:27`).
   - Add `<section id="campaign-editor-view" class="campaign-editor-view is-hidden" aria-label="Campaign editor"></section>` right after `#library-view` (`:65`).

2. **`public/api.mjs`**
   - Update `#postCampaignAction(campaignId, segment, signal, body = {})` (`:1751`) to send `body` instead of hardcoded `{}` (shared by both `copyWorldDefaults` and `resetCampaign` — zero single-caller helper).
   - Update `copyWorldDefaults(campaignId, options = {})` (`:1730`):
     - Strict plain-object `Reflect.ownKeys` validation allowing only `['worldDefault', 'signal']` (`TypeError` on non-plain, unknown, or symbol keys).
     - When `options.worldDefault !== undefined`: require `typeof options.worldDefault === 'string'` (`TypeError`) and `options.worldDefault.length > 0` (`RangeError`); send `{ worldDefault: options.worldDefault }`, else `{}`.

3. **`public/components/BuilderScenarioSection.mjs`**
   - In `#handleGenerateScenario` (`:769-777`), pass `contentCeiling: draft.scenario.contentCeiling` to `this.#api.generateScenario(...)`.

4. **New: `public/components/CampaignEditorView.mjs`** (and delete `public/components/CampaignModal.mjs`, approved by operator 2026-12-27)
   - Strict `Reflect.ownKeys` plain-object validation on constructor (`container`, `documentRef`, `onSave`, `onCancel`, `onRequestDelete`, `onRequestReset`, `onOpenBuilder`, `loadHooks`, `onCreateHook`, `onUpdateHook`, `onDeleteHook`, `onCopyWorldDefaults`, `onRequestConfirm`, `isConfirmOpen`) and `open(options)` (`campaign`, `settings`, `characters`, `loadProtocol`, `loadDefaultProtocol`, `loadWorldDefaults`). Derive `mode` from `campaign === null ? 'create' : 'edit'` (never accept `mode` in `open(options)`).
   - Public methods/getters: `open(options)`, `close()`, `isOpen()`, `get mode()` (`'create' | 'edit' | null`), `hasUnsavedChanges()`, `requestDiscardIfDirty(onProceed)` (callback pattern matching `LibraryView.requestDiscardIfDirty(onProceed)` at `public/components/LibraryView.mjs:577`: calls `onProceed()` immediately when clean; opens `ConfirmModal` whose `onConfirm` calls `onProceed()` when dirty — never hangs on Cancel/Escape/backdrop).
   - **Active-section-only DOM mounting** inside `#campaign-editor-section-host`:
     - Pinned rail button IDs:
       - `#campaign-editor-section-btn-basics` (`Basics`)
       - `#campaign-editor-section-btn-prose` (`Prose & Ambience`)
       - `#campaign-editor-section-btn-street_life` (`Street Life` + live count pill `N`)
       - `#campaign-editor-section-btn-encounters` (`Encounters & Visuals`)
       - `#campaign-editor-section-btn-protocol` (`Rules & Styles`)
       - `#campaign-editor-section-btn-hooks` (`Story Hooks` + count pill once loaded, Edit mode only when `loadHooks !== null`)
     - Preserves all existing semantic field/control IDs (`#campaign-title-input`, `#campaign-type-select`, `#campaign-type-badge`, `#campaign-premise-input`, `#campaign-secret-premise-input`, `#campaign-style-input`, `#campaign-world-default-select`, `#campaign-world-variant-*`, `#campaign-copy-defaults-btn`, `#campaign-open-builder-btn`, `#campaign-reply-length-select`, `#campaign-prose-pov-select`, `#campaign-prose-tense-select`, `#campaign-content-ceiling-select`, `#campaign-refusal-policy-select`, `#campaign-modal-director-initiative`, `#campaign-prose-sample-input`, `#campaign-ambience-cadence-select`, `#campaign-street-life-*`, `#campaign-visual-style-*`, `#campaign-forced-*`, `#campaign-public-odds-input`, `#campaign-private-odds-input`, `#campaign-scribe-interval-input`, `#campaign-auto-advance-clock`, `#campaign-brain-auto-apply-select`, `#campaign-player-select`, `#campaign-reset-rules-btn`, `#campaign-reset-styles-btn`, `#campaign-rule-*`, `#campaign-scene-style-*`, `#campaign-hook-*`).
   - **Topbar & sticky footer (preserving existing button labels `'Reset to turn one'`, `'Delete'`, `'Cancel'`, `'Save'`):**
     - `.campaign-editor-topbar`: `#campaign-editor-title` (`New Campaign` / `Edit Campaign`), mode badge, `#campaign-editor-dirty-pill` (live `"Unsaved changes"` status pill updated via `#syncDirtyIndicator()` wired directly onto every field's `input`/`change` listener — including controls inside `GlossaryTab.buildStoryHooksSection` — and `#render()`), and `#campaign-editor-back-btn` (`Back to Play`, calls `this.#onCancel?.()`).
     - `.campaign-editor-footer`: left destructive group (`Reset to turn one`, `Delete` in Edit mode — keep editor open while `ConfirmModal` runs; `WorldsApp` closes editor on confirm); right action group (`Cancel` left, `Save` rightmost).
   - **No `Escape`-to-exit** on `CampaignEditorView` (matches `BuilderView` and `LibraryView`, zero collision with mobile menu or `ConfirmModal`).
   - **Scroll & focus preservation:** Preserve `this.#container.scrollTop` directly across `#renderKeepingFocus()` (resetting `this.#container.scrollTop = 0` on section switches), and on cross-section validation error explicitly focus `this.#container.querySelector('#' + failingFieldId)?.focus()` after rendering the target section.
   - **1-click `Copy defaults` & Edit-mode empty-pool auto-fill:**
     - `startedWithEmptyPools = isEdit && initialPools.length === 0`, `poolsCustomized = false`.
     - On `World default` dropdown change: when `(!isEdit || state.startedWithEmptyPools) && !state.poolsCustomized`, swap draft `streetLifePools` to selected set's default pools (or `[]` for `None`); never touch existing non-empty pools.
     - In Edit mode, `#campaign-copy-defaults-btn` is enabled whenever `!isBusy && state.values.worldDefault !== ''`.
     - Clicking Copy calls `this.#onCopyWorldDefaults(state.campaign.id, state.values.worldDefault)`. On resolve: updates `state.storedWorldDefault` and baseline `worldDefault`; when `poolsCopied > 0`, always updates baseline pools and sets `state.startedWithEmptyPools = false`, and updates draft `state.streetLifePools` **only when `!state.poolsCustomized`** (preserving unsaved custom draft pools); preserves exact legacy notice wording when `poolsCopied === 0`.
   - **Cross-section validation jump:** Submit validates all sections:
     - `basics`: Title (`#campaign-title-input`)
     - `prose`: Prose sample (`#campaign-prose-sample-input`)
     - `street_life`: Street life pools (`#campaign-street-life-label-*`, `#campaign-street-life-lines-*`, including `.isWellFormed()` on labels & lines)
     - `encounters`: Visual custom style (`#campaign-visual-custom-style-input`), Forced encounter relation (`#campaign-forced-relation-input`), Public/Private odds (`#campaign-public-odds-input`, `#campaign-private-odds-input`), Scribe interval (`#campaign-scribe-interval-input`)
     - `protocol`: Rules text (`#campaign-rule-text-*`)
     - On first error: switch `state.activeSection` to failing section, set `state.errorMessage`, render top `AlertBanner`, and focus the failing element by ID.
   - **Save lifecycle:** Calls `await this.#onSave(payload, state.campaign)`. On resolve, `CampaignEditorView` clears `#state` via `this.close()` and `WorldsApp.onSave` calls synchronous `this.#enterWorkspaceView(Play)`. On rejection: keeps editor open, resets `busy = false`, renders top `AlertBanner`.
   - **Open Campaign Builder (`#campaign-open-builder-btn` in Create mode):** Calls `this.#onOpenBuilder?.()` WITHOUT calling `this.close()` first, so dirty Create drafts prompt via `requestDiscardIfDirty` before switching to `Builder`.
   - **Unsaved-changes guard (`hasUnsavedChanges()`, `requestDiscardIfDirty(onProceed)`):**
     - Compares normalized editable values + `streetLifePools` against baseline (updated on `Copy defaults` for synced `worldDefault` / pools).
     - Evaluates rules/styles dirty state ONLY when `state.protocolPhase === 'loaded'` against each loaded entry's own baseline.
     - Exact hooks dirty predicate matching `GlossaryTab.createEmptyHooksState()` (`public/components/GlossaryTab.mjs:627-646`): `(hooks.addOpen && hooks.addText.trim().length > 0)` OR `(hooks.editingId !== null && originalHook !== null && (hooks.editDraft.text !== originalHook.text || hooks.editDraft.status !== originalHook.status || hooks.editDraft.consequence !== (originalHook.consequence ?? '')))`. Persisted hook CRUD never marks dirty.

5. **`public/app.mjs`**
   - Replace `CampaignModal` import with `CampaignEditorView`.
   - Add `CampaignEditor` to `#WorkspaceView` (`CampaignEditor: 'campaign_editor'`, `CampaignEditorViewSelector: '#campaign-editor-view'`, `NewCampaignTitle`, `EditCampaignTitleSuffix`).
   - Instantiate `this.#campaignEditorView = this.#campaignEditorViewContainer !== null ? new CampaignEditorView(...) : null` and add `viewSpec.HiddenClass` to `#campaignEditorViewContainer` initially so synthetic shells start hidden.
   - Call `this.#campaignEditorView?.close()` inside `WorldsApp.destroy()` (`:2814`).
   - Wire `#setWorkspaceView`: when leaving `CampaignEditor`, use the exact callback pattern as `Library` (`:3808-3818`): call `this.#campaignEditorView.requestDiscardIfDirty(() => { this.#campaignEditorView.close(); this.#enterWorkspaceView(view, options); })`.
   - Wire `#enterWorkspaceView(targetView, options)`:
     - In `Library` (`:3848`), `Builder` (`:3861`), and `Play` (`:3874`) branches: add `viewSpec.HiddenClass` to `this.#campaignEditorViewContainer`.
     - Add `CampaignEditor` branch guarded by `if (targetView === viewSpec.CampaignEditor && this.#campaignEditorView !== null)`: hide `#workspaceGrid`, `#builder-view`, `#library-view`; close `sceneImageModal`, `storyReminderPanel`, `inspectorDrawer`; reveal `#campaign-editor-view`; call `this.#campaignEditorView.open(options)` **before** `this.#renderTopBar()` and `this.#syncDocumentIdentity(...)` so `this.#campaignEditorView.mode` is populated.
   - Update `#renderTopBar()`:
     - `#newCampaignBtn.disabled = isTurnRunning || (!isPlayView && !isCreatingCampaign)`
     - `#editCampaignBtn.disabled = isTurnRunning || activeCampaign === null || (!isPlayView && !isEditingCampaign)`
     - Set `aria-pressed` and active class on `#newCampaignBtn` / `#editCampaignBtn`.
   - Guard `#newCampaignBtn` and `#editCampaignBtn` click handlers (`:3041, :3067`) with `if (button.disabled) { return; }` (for `FakeDom` disabled-click safety); toggle back to `Play` if already in that mode, otherwise call `#setWorkspaceView(CampaignEditor, openOptions)` with the exact allowed keys (`{ campaign: null, settings, loadProtocol, loadWorldDefaults }` or `{ campaign, settings, characters, loadProtocol, loadDefaultProtocol, loadWorldDefaults }`).
   - Update `onCopyWorldDefaults(campaignId, worldDefault)` to pass `worldDefault !== undefined ? { worldDefault } : {}`.
   - Update `onSave`: after `createCampaign`/`updateCampaign` + state refresh succeed, call `this.#campaignEditorView?.close()` and synchronous `this.#enterWorkspaceView(Play)`.
   - Update `onRequestReset` & `onRequestDelete`: inside `ConfirmModal`'s `onConfirm`, after reset/delete succeeds, call `this.#campaignEditorView?.close()` and synchronous `this.#enterWorkspaceView(Play)`.
   - Update `onOpenBuilder`: call `void this.#setWorkspaceView(Builder)`.

6. **`public/styles.css`**
   - Add token-only phone-first `.campaign-editor-view`, `.campaign-editor-shell`, `.campaign-editor-topbar`, `.campaign-editor-topbar-left`, `.campaign-editor-topbar-right`, `.campaign-editor-body`, `.campaign-editor-rail`, `.campaign-editor-rail-btn` (`.is-active`, `.campaign-editor-rail-count`), `.campaign-editor-main`, `.campaign-editor-footer`, `.campaign-editor-footer-danger`, `.campaign-editor-footer-primary` rules mirroring `.builder-*` breakpoints (`< 900px` single-column + horizontal 44px touch-target rail; `>= 900px` `240px minmax(0, 1fr)` sticky rail + up to `1180px` shell).
   - Keep `.campaign-field-pair` intact (pinned at `tests/ui.test.mjs:1922`). Remove retired `.campaign-modal-card` width override.

### Breaking Tests & Migration (Task 2)
- `tests/ui.test.mjs`:
  - Update static manifest (`:1753-1755`: `'components/CampaignEditorView.mjs'` alphabetically BEFORE `'components/CampaignIcon.mjs'`, removing `'components/CampaignModal.mjs'`), MIME check (`:3109`), CSS selector check (`:1921`: `.campaign-editor-shell` / `.campaign-editor-view` instead of `.campaign-modal-card`; keep `.campaign-field-pair`), synthetic DOM shell (`:359`: add `#campaign-editor-view` & `aria-pressed="false"` on `#new-campaign-btn`/`#edit-campaign-btn`).
  - Migrate all `CampaignModal` unit suites AND all 13 `WorldsApp` integration sites (`:8331-8333`, `:17941`, `:20128-20134`, `:20313-2016`, `:24983`, `:25210-25213`, `:28566`, `:39443`, `:40951-40987`, `:51011-51155`, `:52042-52170`, `:54912-54939`, `:55386-55398`) to `CampaignEditorView` (switching rail sections via `#campaign-editor-section-btn-*`, querying `#campaign-editor-view` for editor controls while keeping `#modal-root` for `ConfirmModal`).
  - Add new breaking tests:
    - Full-page workspace switching (`Play` -> `Edit` -> `Back to Play` / toggle `Edit`; leaving `CampaignEditor` hides `#campaign-editor-view` across `Play`, `Builder`, `Library`; `Play` -> `New` -> `Open Campaign Builder` prompts when dirty; `Builder`/`Library` keep `#new-campaign-btn` & `#edit-campaign-btn` disabled; Edit disables `New` and Create disables `Edit`).
    - Unsaved-changes guard (live dirty pill updates on text input without full re-render; clean exit without confirm; dirty exit prompts `ConfirmModal` and Cancel/Escape/backdrop leaves editor open without hanging; protocol async load does not falsely mark dirty; persisted hook CRUD does not mark dirty; unsubmitted `hooks.addOpen`/`addText` and `hooks.editingId`/`editDraft` mark dirty).
    - `Delete` & `Reset to turn one`: canceling `ConfirmModal` keeps editor open with unsaved edits intact; confirming closes editor and returns to `Play` without spurious discard prompt.
    - `onSave` success returns to `Play` with zero discard prompt; `onSave` failure keeps editor open with top `AlertBanner`.
    - Cross-section validation jump across all 5 validated sections (`Basics` Title, `Prose` Prose sample, `Street Life` pool label/lines + `.isWellFormed()`, `Encounters` Visual custom / Forced relation / Odds / Scribe interval, `Protocol` Rules text) + empty `streetLifePools: []` submit test.
    - 1-click `Copy defaults` (enabled immediately on selecting `Modern day` in Edit mode, sends `{ worldDefault: 'modern_day' }`, updates baseline without false dirty, preserves unsaved custom draft pools when `poolsCustomized === true` while updating baseline pools).
    - Edit-mode empty-pool auto-fill (campaign starting with `0` pools swaps draft pools on `World default` switch; campaign starting with existing pools never overwrites them on dropdown switch).
    - `WorldsApi.copyWorldDefaults` strict option keys (`TypeError` on unknown/symbol key, `TypeError`/`RangeError` on invalid `worldDefault`, preserves `signal`).
- `tests/builder-ui.test.mjs`:
  - Add `#campaign-editor-view` to BOTH synthetic shells (`Fixtures.Dom` at `:214` AND `createShellRoot` at `:1105-1109`), update `#new-campaign-btn` -> `#campaign-open-builder-btn` test (`:1504-1508`), assert `BuilderScenarioSection` forwards `contentCeiling` in `generateScenario` payload.
- Mandatory serial sibling suites: `tests/beat-regenerate-ui.test.mjs`, `tests/library-ui.test.mjs`, `tests/flashback-ui.test.mjs`, `tests/http.test.mjs`, `tests/book-pass.test.mjs`, `tests/stage5-hooks-lorebook-engine.test.mjs`.
- Browser verification note (`universe/worlds/AGENTS.md:15`): live scratch-server browser check requires a DB-path env override without inline bootstrap (per root operator law, never touch live `local/worlds.sqlite` or run inline bootstrap scripts); record status explicitly in Task 2 hand-off.

---

## Corrections After Adversarial Plan Review (`Gemini Carbon (High)`, 2026-12-27)

1. **Blocker 1:** Updated `createCampaignFromWizard` (`src/store/SqliteStore.mjs:9613-9619`) alongside `copyWorldDefaults` for the 4-placeholder `UpdateCampaignStreetLifePoolsSql`, sharing `#clearMismatchedCampaignSceneState` across all 3 callers.
2. **Blocker 2:** Changed `CampaignEditorView.requestDiscardIfDirty` from a hanging `Promise<boolean>` to the callback signature `requestDiscardIfDirty(onProceed)` matching `LibraryView.requestDiscardIfDirty(onProceed)` (`public/components/LibraryView.mjs:577`), avoiding any deadlock when `ConfirmModal` is canceled/dismissed.
3. **Blocker 3:** Removed `mode` from `CampaignEditorView.open(options)` (deriving `mode` from `campaign === null ? 'create' : 'edit'`) and ordered `open(options)` before `#renderTopBar()` and `#syncDocumentIdentity()`.
4. **Blocker 4:** Added `HiddenClass` on `#campaignEditorViewContainer` across all 3 non-`CampaignEditor` branches (`Library`, `Builder`, `Play`) of `#enterWorkspaceView` plus constructor initialization, null-guarded `this.#campaignEditorView !== null`, and dropped `await` on synchronous `#enterWorkspaceView(Play)`.
5. **Blocker 5:** Fixed hooks dirty predicate to use real `GlossaryTab` fields (`hooks.addOpen`/`addText`, `hooks.editingId`/`editDraft.{text,status,consequence}`) and wired `#syncDirtyIndicator()` directly onto every control (including hooks controls) because `FakeDom` does not bubble `input`/`change`.
6. **Mediums 1–3 & Lows 1–3:** Kept `'Delete'` and `'Save'` labels; listed all 13 `WorldsApp` integration sites in `tests/ui.test.mjs` and both synthetic shells in `tests/builder-ui.test.mjs` (`:214` & `:1105-1109`); added `Prose sample` and `Forced encounter relation` to cross-section validation + explicit `querySelector('#' + id)?.focus()` + direct `container.scrollTop` preservation; anchored Ensemble Rule 11 insertion after `actively communicating remotely (never merely mentioned).`; kept existing `CampaignGeneratorService.Settings.StringType` without duplicating; added `button.disabled` click guards and browser-check note.

---

## Execution, Ledger Sync & Serial Verification Rule

For each task (one task at a time; operator reviews and commits Task 1 before Task 2 is dispatched):
1. Implementer runs `node .agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed` and eliminates every hit before reporting back.
2. Orchestrator re-runs `audit-js-diff.mjs`, inspects `git diff` line by line, and runs target + sibling test suites **one file at a time** under `NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/<file>`.
3. Dispatch `Gemini Carbon (High)` adversarial review; resolve any Medium+ findings via operator-approved fix round + scoped re-review.
4. Sync `docs/GAMEPLAY-FINDINGS-LEDGER.md` (`GF-62`, `GF-41`), `docs/RP-TUNING-LEDGER.md`, and this plan on every state change before handing off.
5. Hand off opening with `"Commit-ready."` or `"NOT commit-ready: ..."` and wait for operator commit before starting the next task.
