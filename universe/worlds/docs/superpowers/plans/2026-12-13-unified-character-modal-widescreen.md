# Unified Character Popup, Widescreen Modals, Drawer-Tabs Fix & Dismissible Alerts — Implementation Plan

Date: 2026-12-13
Design Spec: [2026-12-13-unified-character-modal-widescreen-design.md](../specs/2026-12-13-unified-character-modal-widescreen-design.md)
Status: Approved — Task 1 complete (`6e51420`); Task 2 complete (commit-ready); Task 3 pending

---

## Task Breakdown

This work is split into three small, independently reviewable and commit-ready tasks:

1. **Task 1 — Crushed Drawer-Tabs Fix, `Encounters & Walk-ons` Label, Widescreen Modals (`AvatarEditorModal` / `CampaignModal` / `ConfirmModal`), and Avatar Editor Top Alerts & Empty-Model Validation**
2. **Task 2 — Unified Character Popup (`CharacterModal` View/Edit Toggle), `Cast -> Open`, `WorldsApp` Wiring & Deletion of `CharacterSheetModal.mjs`**
3. **Task 3 — Dismissible Alerts Across the App (`AlertBanner` Helper + 5s Auto-Dismiss on `success` Notices)**

---

## Task 1: Crushed Tabs Fix, `Encounters & Walk-ons` Label, Widescreen Modals & Avatar Editor Top Alerts

### Files
- `universe/worlds/public/styles.css`
- `universe/worlds/public/components/InspectorDrawer.mjs`
- `universe/worlds/public/components/AvatarEditorModal.mjs`
- `universe/worlds/public/components/CampaignModal.mjs`
- `universe/worlds/public/components/ConfirmModal.mjs`
- `universe/worlds/tests/ui.test.mjs`

### Exact Changes
1. **Crushed Inspector Tabs (`public/styles.css`):**
   - Add `flex: 0 0 auto;` to `.drawer-header`, `.drawer-tabs`, and `.drawer-subtabs`.
   - Keep `.drawer-body` scrolling (`flex: 1 1 auto; min-height: 0; overflow-y: auto;`).
2. **Ensemble Encounter Sub-Tab Copy (`public/components/InspectorDrawer.mjs`):**
   - Change `InspectorDrawer.#SubTabCopy.WalkOns` from `'Walk-ons'` to `'Encounters & Walk-ons'` (preserving `#drawer-subtab-encounters` and Solo's `'Encounters'` label).
3. **`AvatarEditorModal` Top Alerts, Validation & Widescreen 2-Column Layout (`public/components/AvatarEditorModal.mjs`, `public/styles.css`):**
   - Move `errorBox` and `statusBox` to the **top** of `.avatar-editor-body` (immediately below `.modal-header`, before `.avatar-editor-layout`) so clicking `Generate` or `Set as default` with an empty model immediately displays the error above the controls rather than below the 256×256 crop canvas.
   - Wrap `tabsRow` + active panel (`uploadPanel` / `generatePanel`) in `<div class="avatar-editor-controls">` alongside `.avatar-crop-stage` inside `<div class="avatar-editor-layout">`.
   - Add `invalidField: null | 'model' | 'prompt'` to `AvatarEditorModal` active state:
     - Mark `Image model ID` and `Portrait prompt` field labels with `<span class="required-marker" aria-hidden="true">*</span>` (matching `CharacterModal` / `CampaignModal`).
     - When `Generate` or `Set as default` fails empty-model validation, set `state.invalidField = 'model'`, set `aria-invalid="true"` and `.is-invalid` on `#avatar-model-input`, and show the error at the top.
     - When `Generate` fails empty-prompt validation, set `state.invalidField = 'prompt'`, set `aria-invalid="true"` and `.is-invalid` on `#avatar-prompt-input`.
     - Clear `state.invalidField` (and `aria-invalid` / `.is-invalid`) when the user types/selects a non-empty value in that field or switches source tabs (`Upload` / `Generate`).
     - When `state.catalog !== null && !state.catalogLoading` and `ModelCatalogView.matchingModels(state.catalog, '', { imageCapableOnly: true }).length === 0`, render a clear inline warning notice inside the model group (`"No image-capable models in the current catalog. Click Refresh OpenRouter models or enter a model ID manually."`).
   - CSS (`public/styles.css`):
     - `.avatar-editor-layout`: `display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--space-4);` on mobile; inside `@media (min-width: 960px)`: `.avatar-editor-card { width: min(92vw, 820px); }`, `.avatar-editor-layout { grid-template-columns: minmax(0, 1fr) 300px; align-items: start; }`, `.avatar-editor-controls { min-width: 0; display: flex; flex-direction: column; gap: var(--space-3); }`, `.avatar-crop-stage { position: sticky; top: 0; align-self: start; }`.
     - `.field-control.is-invalid, .field-control[aria-invalid="true"] { border-color: var(--status-danger); }`.
4. **`CampaignModal` Widescreen Layout (`public/components/CampaignModal.mjs`, `public/styles.css`):**
   - Add `.campaign-modal-card` class to `CampaignModal`'s `.modal-card`.
   - Use `.campaign-field-pair` (`grid-template-columns: minmax(0, 1fr)` below `640px`, `repeat(2, minmax(0, 1fr))` at `>= 640px`) on `proseRow` and `oddsRow` instead of `.form-grid-two` (preventing 5 cramped columns at `900px`).
   - At `@media (min-width: 960px)`: `.campaign-modal-card { width: min(92vw, 900px); }`.
5. **`ConfirmModal` Compact Width (`public/components/ConfirmModal.mjs`, `public/styles.css`):**
   - Add `.confirm-modal-card` class to `ConfirmModal`'s `.modal-card`.
   - CSS: `.confirm-modal-card { width: min(100%, 460px); }`.

### Tests That Try to Break Task 1 (`tests/ui.test.mjs`)
- Assert `.drawer-header`, `.drawer-tabs`, and `.drawer-subtabs` in `public/styles.css` all declare `flex: 0 0 auto`.
- Assert Ensemble `Cast` encounter sub-tab `#drawer-subtab-encounters` renders `'Encounters & Walk-ons'` while Solo keeps `'Encounters'`.
- Assert `AvatarEditorModal` clicking `Generate` or `Set as default` with no model renders `.inline-alert.is-danger` **before** `.avatar-editor-layout` (top of modal body, DOM index `<` layout), sets `aria-invalid="true"` + `.is-invalid` on `#avatar-model-input`, and clears invalid state as soon as a model is entered or selected.
- Assert `AvatarEditorModal` clicking `Generate` with a model and empty prompt renders the top error alert and sets `aria-invalid="true"` on `#avatar-prompt-input`.
- Assert `AvatarEditorModal` shows the 0-image-capable-models warning when catalog is loaded with only text models, and wraps controls + crop stage inside `.avatar-editor-layout` > `.avatar-editor-controls` + `.avatar-crop-stage`.
- Assert `CampaignModal` applies `.campaign-modal-card` and `.campaign-field-pair`, and `ConfirmModal` applies `.confirm-modal-card`.
- Assert full `public/**` static Screen-Law/Code-Law audit passes with `0` hits and `code-law-audit --git-changed` exits `0`.

---

## Task 2: Unified Character Popup (`CharacterModal`), `Cast -> Open`, `WorldsApp` Wiring & Deletion of `CharacterSheetModal.mjs`

### Files
- `universe/worlds/public/components/CharacterModal.mjs`
- `universe/worlds/public/components/InspectorDrawer.mjs`
- `universe/worlds/public/app.mjs`
- `universe/worlds/public/styles.css`
- **Delete** `universe/worlds/public/components/CharacterSheetModal.mjs` (authorized by operator)
- `universe/worlds/tests/ui.test.mjs`

### Exact Changes
1. **Upgrade `CharacterModal` (`public/components/CharacterModal.mjs`):**
   - Constructor adds optional `onSetPresence = null` (`((characterId: string, mode: string) => Promise<void>) | null`).
   - `open({ character = null, campaignId = null, mode = 'edit', presence = 'absent', showPresence = false, triggerElement = null, bookHints = null, modelCatalog = null, modelCatalogLoading = false, modelCatalogError = null, onRefreshModels = null })`:
     - Calls `this.close({ restoreFocus: false })` before installing new state.
     - Records `openedInView: mode === 'view' && character !== null`.
     - When `mode === 'view'`, auto-loads Character Lorebook entries via `this.#api.listCardEntries(campaignId, character.id, { state: 'current', limit: 50 })` guarded by `typeof this.#api?.listCardEntries === 'function'`, omitted when `character.isPlayer === true`, protected by monotonic `#viewLoreSeq`.
   - New public methods:
     - `isOpen()` -> `boolean`
     - `getOpenCharacterId()` -> `string | null`
     - `updateCharacter(character, { presence } = {})` -> `void` (updates portrait, presence, and View-mode fields live when open for that character without clobbering unsaved Edit drafts if currently in `'edit'` mode).
     - `close({ restoreFocus = true } = {})` -> `void` (increments `#viewLoreSeq`, removes `keydown` Escape listener, cleans up Lorebook state, clears `#modalRoot`, restores focus to `triggerElement` only if connected).
   - Persistent Header (`.sheet-modal-header`) in both `'view'` and `'edit'` modes:
     - Portrait (`96px` desktop / `76px` mobile; `<img class="char-avatar-preview-img">` with `onerror` fallback to initials badge), `#character-modal-title` (`character.name` in `'view'`, `'Edit Character'` / `'Add Character'` in `'edit'`), `@slug` + tier/player/archived pills, and `Aliases` line.
     - In `'view'` mode: `#char-view-edit-btn` (`Edit`), `#char-change-avatar-btn` (`Change avatar`), 1-click `#char-presence-present` / `#char-presence-remote` / `#char-presence-absent` pills (when `showPresence && !character.archived`), and `#char-modal-close` (`Close`).
     - In `'edit'` mode: `#char-change-avatar-btn` (`Change avatar`, disabled with hint for unsaved new characters), `#char-modal-close` (`Close`), and bottom footer (`#char-modal-cancel` left, `#char-modal-save` rightmost).
   - Mode Transitions:
     - `Edit` (`#char-view-edit-btn`) switches `state.mode = 'edit'` in place, opens `Basics`, and mounts `LorebookSection` (when `!character.isPlayer`).
     - `Cancel` in `'edit'` mode: if `state.openedInView && state.character !== null`, discards unsaved draft, switches back to `'view'` mode, and reloads View-mode lorebook entries; otherwise calls `this.close()`.
     - `Save` in `'edit'` mode: runs `onSave(payload, state.character)`:
       - On warnings: stays in `'edit'` mode displaying warnings.
       - On warning-free success: if `state.openedInView && savedCharacter !== null && typeof savedCharacter === 'object'`, updates `state.character = savedCharacter`, resets drafts, switches back to `'view'` mode, and reloads View-mode lorebook entries; otherwise calls `this.close()` (preserving `Add Character` and all legacy unit tests with `onSave: async () => {}`).
   - Widescreen 2-Column Grids (`.character-modal-card`, `width: min(94vw, 1080px)` at `>= 960px`, 1 column on `< 960px`):
     - View mode (`.character-view-grid`): Left `360px` (`Appearance`, `Voice & Speech`); Right `minmax(0, 1fr)` (`Personality & Behavior`, `Context & Notes`, collapsed-by-default `#char-view-intimate-section` when non-empty, `Character Lorebook` when `!isPlayer`).
     - Edit mode (`.character-edit-grid`): Preserves exact 7 `<details>` groups in exact DOM order and summary titles (`Basics` + `Appearance` in left `400px` column; `Personality`, `Intimacy`, `Voice`, `Role and portrayal`, `Lorebook` in right `minmax(0, 1fr)` column; `Lorebook` omitted for saved `isPlayer === true`; `.required-marker` count remains `2`).
2. **`Cast` Tab Unified Action (`public/components/InspectorDrawer.mjs`):**
   - Replace the separate `View` (`#cast-view-*`) + `Edit` (`#cast-edit-*`) buttons on each Cast card with a single **`Open`** button (`id="cast-open-${character.id}"`, busy label `'Opening...'`, inline per-card error alert + focus recovery) alongside `Archive` / `Delete`.
3. **`WorldsApp` Wiring & Cleanup (`public/app.mjs`):**
   - Remove `CharacterSheetModal` import and instance.
   - Route ALL character clicks — Chat portrait/name, Scene Ribbon chip, `Now` HUD row, AND `Cast -> Open` — through `#openCharacterPopup(characterId, triggerElement, { throwOnError = false } = {})` guarded by `#characterPopupRequestSeq`, opening `this.#characterModal.open({ ..., mode: 'view' })`.
   - Keep `Add Character` opening `this.#characterModal.open({ character: null, campaignId, mode: 'edit', ... })`.
   - Wire `Change avatar` from `CharacterModal` to close `CharacterModal` (`{ restoreFocus: false }`), open `AvatarEditorModal`, and reopen `CharacterModal` in `'view'` mode on close/save/delete.
   - Ensure `#cancelCampaignLoads()` increments `#characterPopupRequestSeq` and closes `#characterModal`; `WorldsApp.destroy()` closes `#characterModal` (`{ restoreFocus: false }`); `#refreshCast()`, `#setCharacterPresence()`, and `#applyUpdatedCharacter()` call `#characterModal.updateCharacter(...)`.
4. **Delete `public/components/CharacterSheetModal.mjs`** and remove it from `tests/ui.test.mjs` imports and `relativePaths` allowlist.

### Tests That Try to Break Task 2 (`tests/ui.test.mjs`)
- Verify Chat portrait/name, Scene Ribbon chip, `Now` HUD row, and `Cast -> Open` ALL open the exact same `CharacterModal` in `'view'` mode (never a separate modal).
- Verify `Cast` cards have `#cast-open-${id}` (and no duplicate `#cast-view-*` / `#cast-edit-*` buttons), inline per-card failure + focus recovery on fetch error, and stale campaign-switch rejection.
- Verify in-place `Edit` -> `Cancel` discards draft edits, switches back to `'view'` mode, and reloads View lorebook; `Edit` -> `Save` persists `PATCH /characters/:id`, updates character state, and switches back to `'view'` mode; `Add Character` opens in `'edit'` mode and closes on warning-free `Save` or `Cancel`.
- Verify Edit mode preserves exact 7 `<details>` order & summary titles, `.required-marker` count (`2`), `isPlayer` omitting Lorebook in both `'view'` and `'edit'` modes, `FocusKeeper` scroll/focus preservation, presence toggle in `'view'` mode, `Change avatar` round-trip back to `'view'` mode, and `WorldsApp.destroy()` closing `CharacterModal` with 0 leaked `keydown` listeners.
- Verify `CharacterSheetModal.mjs` is gone and `public/**` static audit + `code-law-audit --git-changed` pass with `0` hits.

---

## Task 3: Dismissible Alerts Across the App (`AlertBanner` Helper + 5s Auto-Dismiss on `success`)

### Files
- `universe/worlds/public/components/AlertBanner.mjs` (new — 1 export `AlertBanner`)
- `universe/worlds/public/styles.css`
- `universe/worlds/public/app.mjs`
- `universe/worlds/public/components/ComposerBar.mjs`
- `universe/worlds/public/components/InspectorDrawer.mjs`
- `universe/worlds/public/components/EncountersTab.mjs`
- `universe/worlds/public/components/GlossaryTab.mjs`
- `universe/worlds/public/components/BrainTab.mjs`
- `universe/worlds/public/components/LorebookSection.mjs`
- `universe/worlds/public/components/CharacterModal.mjs`
- `universe/worlds/public/components/AvatarEditorModal.mjs`
- `universe/worlds/public/components/CampaignModal.mjs`
- `universe/worlds/public/components/CampaignBuilderModal.mjs`
- `universe/worlds/public/components/ConfirmModal.mjs`
- `universe/worlds/public/components/ChatView.mjs`
- `universe/worlds/tests/alert-banner.test.mjs` (new)
- `universe/worlds/tests/ui.test.mjs`

### Exact Changes
1. **Create `public/components/AlertBanner.mjs`:**
   - Frozen constants: `DefaultSuccessAutoDismissMs = 5000`, `Css` (`AlertBanner`, `InlineAlert`, `Dismissible`, `Text`, `DismissButton`, `IsHidden`, `IsWarning`, `IsDanger`, `IsSuccess`), `Attr`, `Role`, `Tag`, `Event`, `Copy` (`DismissLabel: 'Dismiss'`).
   - `static build({ documentRef, message, className, isAlertRole = false, onDismiss = null, dismissLabel = AlertBanner.#Copy.DismissLabel })`:
     - Renders `<div class="${className}${hasDismiss ? ' is-dismissible' : ''}">` containing `<span class="alert-message-text">${message}</span>` and optional `<button type="button" class="alert-dismiss-btn" aria-label="${dismissLabel}"></button>` (empty `textContent` so `alertBox.textContent === message` verbatim; CSS `::before` draws `×`).
   - `static populate({ documentRef, container, message, baseClassName, levelClass = '', isAlertRole = false, onDismiss = null, dismissLabel = AlertBanner.#Copy.DismissLabel })`:
     - Populates or clears/hides persistent containers (`#global-status-banner`, `#spend-warning-banner`, `ComposerBar.#alertBox`).
   - `static scheduleAutoDismiss(callback, delayMs = AlertBanner.DefaultSuccessAutoDismissMs)`:
     - Schedules `setTimeout`, calls `timer.unref()` if available, and returns a cancel closure `() => void`.
2. **CSS (`public/styles.css`):**
   - Add `.alert-banner.is-dismissible`, `.inline-alert.is-dismissible`, `.alert-message-text`, `.alert-dismiss-btn`, `.alert-dismiss-btn::before { content: '\00d7'; }`, hover/focus-visible states, and `@media (pointer: coarse)` 44×44 touch target rule for `.alert-dismiss-btn`.
3. **Top Banners & Composer (`app.mjs`, `ComposerBar.mjs`):**
   - `WorldsApp`:
     - `#global-status-banner` uses `AlertBanner.populate(...)` with `onDismiss: () => this.#setGlobalBanner(null)` (preserving `#lastSyncBannerKey` so periodic health polls do not resurrect a dismissed sync banner). When `level === 'success'`, auto-dismisses after `successAutoDismissMs` (default `AlertBanner.DefaultSuccessAutoDismissMs`, injectable via constructor option for deterministic tests); cancels timer on dismiss/replace/`destroy()`.
     - `#spend-warning-banner` uses `AlertBanner.populate(...)` with `onDismiss` storing `#dismissedSpendBannerKey = `${spendLabel}|${warnThreshold}`` so background polls stay suppressed until spend/threshold changes (resets when spend drops below threshold).
   - `ComposerBar`:
     - `setAlert(...)` renders via `AlertBanner.populate(...)` with `onDismiss: () => this.setAlert(null)`, plus 5s auto-dismiss for `level === 'success'`; cancels timer on clear/replace/`destroy()` (and `WorldsApp.destroy()` calls `composerBar.destroy()`).
4. **Transient Inline Alerts Across Inspector Tabs & Modals:**
   - Use `AlertBanner.build(...)` with state-clearing `onDismiss` callbacks for every transient `success` / `warning` / `error` alert in:
     - `InspectorDrawer` (`#sceneError`, `#castData.error`, `#castData.editFailure`, `#memoryData.bookPassNotice` [auto-dismiss on `'success'`], `#memoryData.error`, `#memoryData.tellError`, `#memoryData.museError`, `#findingsData.error`, `#settingsData.modelCatalogError`, `#settingsData.error`, `#settingsData.success` [auto-dismiss], settings warning; add `destroy()` / timer cleanup called by `WorldsApp.destroy()`).
     - `EncountersTab` (`#deriveError`, `#configError`, `#configSuccess` [auto-dismiss], `#npcsError`, `#npcGenError`, card/row errors; timer cleanup on `destroy()`).
     - `GlossaryTab` (`#error`, `#generateError`, `#museError`, story-hook errors, form errors).
     - `BrainTab` (error/warning alerts).
     - `LorebookSection` (`#alertMessage`).
     - `CharacterModal` (`errorMessage`, `saveWarnings`, `catalogError`, `presenceError`).
     - `AvatarEditorModal` (`errorMessage`, `statusMessage` [auto-dismiss], cleared on `close()`).
     - `CampaignModal` (`errorMessage`, `resetRulesError`, `resetStylesError`).
     - `CampaignBuilderModal` (error/warning alerts).
     - `ConfirmModal` (`errorMessage`).
     - `ChatView` (inline turn edit/action error alert).
   - Neutral empty-state / loading info placeholders (`No characters found.`, `Loading cast...`, etc.) pass `onDismiss: null` and remain non-dismissible.

### Tests That Try to Break Task 3 (`tests/alert-banner.test.mjs`, `tests/ui.test.mjs`)
- `tests/alert-banner.test.mjs`:
  - Verify `AlertBanner.build` and `AlertBanner.populate` preserve `alertEl.textContent === message` verbatim while rendering `.alert-dismiss-btn[aria-label="Dismiss"]`, fire `onDismiss` on click, omit dismiss button when `onDismiss === null`, and hide cleanly on empty/null message.
  - Verify `AlertBanner.scheduleAutoDismiss` fires after delay and does NOT fire after cancel.
- `tests/ui.test.mjs`:
  - Update `relativePaths` allowlist to include `components/AlertBanner.mjs` in alphabetical order.
  - Verify dismissing `#global-status-banner` hides it and background health poll with identical sync warning does NOT resurrect it, while a new sync warning DOES appear.
  - Verify `#global-status-banner` with `success` auto-dismisses after configured delay, while `danger` / `warning` do NOT auto-dismiss, and `WorldsApp.destroy()` cancels pending timers cleanly.
  - Verify dismissing `#spend-warning-banner` hides it across subsequent health polls for the same spend/threshold and re-shows only if spend/threshold changes.
  - Verify `ComposerBar` error/warning/success alerts dismiss via `.alert-dismiss-btn` and `success` auto-dismisses cleanly.
  - Verify dismissing transient inline alerts in `InspectorDrawer`, `EncountersTab`, `GlossaryTab`, `LorebookSection`, `CharacterModal`, `AvatarEditorModal`, `CampaignModal`, `ConfirmModal`, and `ChatView` clears underlying state so subsequent renders do not resurrect them, while neutral empty-state info boxes have no `.alert-dismiss-btn`.
  - Verify `public/**` static audit and `code-law-audit --git-changed` exit `0` with `0` hits.
