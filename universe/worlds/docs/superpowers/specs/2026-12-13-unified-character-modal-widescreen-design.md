# Unified Character Popup, Widescreen Desktop Modals & Drawer-Tabs Fix — Design Specification

Date: 2026-12-13
Scope: `universe/worlds` (Frontend UX & Desktop Ergonomics follow-up to Phase 1)
Status: Approved (2026-12-13)

---

## 1. Problem Statement

Playtesting on a widescreen PC exposed four UX defects:

1. **Inconsistent Character Popups:** Clicking a character's portrait/name in Chat, Scene Ribbon, `Now` HUD, or `Cast -> View` opens `CharacterSheetModal` (read-only portrait sheet), while clicking `Cast -> Edit` jumps into a totally different popup (`CharacterModal`, cramped form with a tiny avatar buried at the bottom). Users experience two incompatible popups for the same character.
2. **Phone-Squished Modals on Widescreen PC:** `.modal-card` is capped at `540px` and `.sheet-modal-card` at `660px`, forcing long vertical scrolling inside a narrow mobile strip on `1920px+` monitors across Character, Avatar Editor, and Campaign modals.
3. **Crushed Inspector Top Tabs:** `.drawer-header` and `.drawer-tabs` omit `flex: 0 0 auto;`, and `.drawer-tabs` sets `overflow-x: auto;` (implying `min-height: 0` in flex column layout), so whenever `.drawer-body` fills with content (e.g., `Cast (15)`), flexbox crushes the `Now | Cast | World | Book | Settings` tab bar vertically to half height.
4. **Hidden Encounter Settings in Ensemble:** Renaming Ensemble's `Encounters` sub-tab under `Cast` to `Walk-ons` obscured that Encounter odds, the 16-cell table, and population settings live there.
5. **Off-Screen Avatar Editor Errors:** `AvatarEditorModal` appends `errorBox` / `statusBox` at the very bottom below the 256×256 crop stage. Clicking `Generate` or `Set as default` with no OpenRouter image model selected focuses `Image model ID` at the top, scrolling the modal up and hiding the error completely off-screen with no field error highlight.
6. **Non-Dismissible Alerts:** Top banners (`#global-status-banner`, `#spend-warning-banner`), Composer alerts, and inline `success` / `warning` / `error` notices across Inspector tabs and modals have no dismiss control, leaving stale notifications stuck on screen.

---

## 2. Locked Decisions (2026-12-13)

| Fork | Decision |
|---|---|
| F1: Character Popup Architecture | **Option A — One Unified Character Popup (View / Edit Toggle Inside the Same Wide Sheet):** Clicking any character anywhere (Chat, Scene Ribbon, `Now` HUD, or `Cast` tab) opens **one unified Character popup** (`CharacterModal` upgraded with `mode: 'view' | 'edit'`). Inside that single popup, `Edit` toggles sections cleanly into editable controls in place (`Cancel` returns to View mode on existing characters; `Save` saves and returns to View mode when opened in View mode). `Add Character` opens the same popup directly in `edit` mode. On `Cast` cards, replace the duplicate `View` + `Edit` split with one single `Open` action alongside `Archive` / `Delete`. |
| F2: Widescreen Desktop Modal Layout (`>= 960px`) | **Option A — Wide 2-Column Desktop Layout (`~1080px`):** Unified Character Popup (`min(94vw, 1080px)` 2-column grid), Avatar Editor (`min(92vw, 820px)` side-by-side controls + sticky live 256×256 crop canvas), Campaign Modal (`min(92vw, 900px)` 2-column control pairs + full-width textareas), Confirm Modal stays compact (`min(100%, 460px)`). On mobile (`< 960px`), every modal collapses cleanly to 1 column. |
| Crushed Tabs & Encounter Label | Add `flex: 0 0 auto;` to `.drawer-header`, `.drawer-tabs`, and `.drawer-subtabs`. Rename Ensemble's `Cast` encounter sub-tab from `Walk-ons` to **`Encounters & Walk-ons`**. |
| F3: Dismissible Alerts | **Option A — `×` Dismiss on All Transient Alerts + ~5s Auto-Dismiss on `success` Notices:** Add a `×` dismiss button (empty `textContent` + `aria-label="Dismiss"` + CSS `::before` `×` glyph so `alert.textContent` stays clean) to top banners (`#global-status-banner`, `#spend-warning-banner`), `ComposerBar` alerts, and transient inline `success` / `warning` / `error` notices across Inspector tabs & modals. Auto-dismiss `success` notices after `5000ms` (with clean timer cancellation + `.unref?.()`); keep warnings and errors open until dismissed. Dismissed spend/sync banners stay suppressed across background health polls until the underlying spend/sync key changes. Neutral empty-state/loading info placeholders remain non-dismissible. |
| Avatar Editor Alerts & Validation | Render `AvatarEditorModal` error/status alerts at the **top** of `.avatar-editor-body` (immediately below the modal header, above `.avatar-editor-layout`), mark `Image model ID` and `Portrait prompt` as required (`*`) with `aria-invalid="true"` + `.is-invalid` danger border on empty submit, and show an inline notice when the loaded catalog has 0 image-capable models. |
| Authorized File Deletion | Operator authorized deleting superseded `universe/worlds/public/components/CharacterSheetModal.mjs` once unified `CharacterModal` replaces it. |

---

## 3. Architecture & Contracts

### 3.1 Crushed Drawer-Tabs Fix & `Encounters & Walk-ons` Label

- **`public/styles.css`:**
  - Add `flex: 0 0 auto;` to `.drawer-header`, `.drawer-tabs`, and `.drawer-subtabs`.
  - Keep `.drawer-body { flex: 1 1 auto; min-height: 0; overflow-y: auto; }` so scrolling stays strictly inside `.drawer-body` and the top tab bar never shrinks vertically.
- **`public/components/InspectorDrawer.mjs`:**
  - Update `InspectorDrawer.#SubTabCopy.WalkOns` from `'Walk-ons'` to `'Encounters & Walk-ons'` (keeping ID `#drawer-subtab-encounters` and Solo's `'Encounters'` label unchanged).

### 3.2 Unified Character Popup (`public/components/CharacterModal.mjs`)

Upgrade `CharacterModal` into the single unified Character popup supporting both `'view'` and `'edit'` modes:

- **Constructor additions (optional for full backward compatibility):**
  - `onSetPresence = null`: `((characterId: string, mode: string) => Promise<void>) | null`
  - Keeps existing `modalRoot`, `documentRef`, `onSave`, `api`, `onEntriesChanged`, `avatarUrlBuilder`, `onChangeAvatar`.
- **`open(options)` additions & defaults:**
  - Calls `this.close({ restoreFocus: false })` before resetting state (so replacing an open popup never bounces focus back to a stale trigger).
  - `mode`: `'view' | 'edit'` (defaults to `'edit'` when omitted so existing `CharacterModal` unit tests stay 100% compatible; `WorldsApp` passes `mode: 'view'` for every existing character click and `mode: 'edit'` for `Add Character`).
  - `presence = 'absent'`: `'present' | 'remote' | 'absent'`.
  - `showPresence = false`: `boolean` (shows 1-click `Present` / `Remote` / `Absent` pills for non-archived Ensemble characters).
  - `triggerElement = null`: `HTMLElement | null` (restored on `close()` only if `triggerElement.isConnected !== false`).
- **New public methods:**
  - `isOpen()` -> `boolean`
  - `getOpenCharacterId()` -> `string | null`
  - `updateCharacter(character, { presence } = {})` -> `void` (live-updates portrait, presence, and displayed view fields when open for that character without clobbering unsaved edit drafts if currently in `'edit'` mode).
  - `close({ restoreFocus = true } = {})` -> `void` (increments `#viewLoreSeq`, cleans up `Escape` listener, destroys Lorebook state, clears `#modalRoot`, restores focus to `triggerElement` when connected).
- **Mode transition & Save semantics:**
  - `state.openedInView` records `mode === 'view'` at `open()`.
  - Clicking **`Edit`** (`#char-view-edit-btn`) in `'view'` mode switches `state.mode = 'edit'` in place, opens `Basics`, and instantiates/loads `LorebookSection` (if `!character.isPlayer`).
  - Clicking **`Cancel`** in `'edit'` mode: if `state.openedInView === true && state.character !== null`, resets unsaved form draft from `state.character`, switches cleanly back to `'view'` mode, and refreshes View-mode lorebook entries (in case `LorebookSection` mutated entries while in Edit mode); otherwise closes the modal.
  - Clicking **`Save`** in `'edit'` mode: runs `onSave(payload, state.character)`:
    - If `saveWarnings.length > 0`, stays in `'edit'` mode showing warnings (existing behavior).
    - If `saveWarnings.length === 0`: when `state.openedInView === true && savedCharacter !== null && typeof savedCharacter === 'object'`, updates `state.character = savedCharacter`, resets drafts, switches cleanly back to `'view'` mode, and reloads View-mode lorebook entries; otherwise (including `Add Character` or unit tests mocking `onSave: async () => {}`) calls `this.close()`.
- **Unified Persistent Header (`.sheet-modal-header`, identical across View and Edit modes):**
  - Left: Portrait frame (`96px` desktop / `76px` mobile; `<img class="char-avatar-preview-img" alt="<Name> portrait">` with `onerror` fallback to `<span class="char-avatar-preview-badge avatar-<token>">`), `#character-modal-title` (character name in `'view'`, `'Edit Character'` / `'Add Character'` in `'edit'`), `@slug` + `Main`/`Recurring`/`Player`/`Archived` pills, and `Aliases` line (for existing characters).
  - Right / Action bar:
    - **`view` mode:** `#char-view-edit-btn` (`Edit`), `#char-change-avatar-btn` (`Change avatar`), 1-click `#char-presence-present` / `#char-presence-remote` / `#char-presence-absent` pills (when `showPresence && !character.archived`), and `#char-modal-close` (`Close`).
    - **`edit` mode:** `#char-change-avatar-btn` (`Change avatar`, disabled with `#UnsavedAvatarHint` on brand-new unsaved characters), `#char-modal-close` (`Close`), plus bottom Screen-Law footer (`#char-modal-cancel` left, `#char-modal-save` rightmost).
- **Widescreen 2-Column Desktop Layout (`.character-modal-card` -> `width: min(94vw, 1080px)` at `>= 960px`, 1 column on `< 960px`):**
  - **View Mode 2-Column Grid (`.character-view-grid`):**
    - **Left column (`360px` on `>= 960px`):** **Appearance** (`age`, `height`, `body`, `hair`, `eyes`, `face`, `features`) and **Voice & Speech** (`speakingStyle`, `speakingQuirks`, `speechExamples`).
    - **Right column (`minmax(0, 1fr)`):** **Personality & Behavior** (`personalitySummary`, `traits`, `habits`, `behavior`, `likes`, `dislikes`), **Context & Notes** (`scenario`, `characterNote`), collapsed-by-default **Intimate Preferences** (`#char-view-intimate-section`, only when non-empty), and **Character Lorebook** (omitted when `character.isPlayer === true`, matching Edit mode; auto-loaded via `this.#api.listCardEntries(campaignId, character.id, { state: 'current', limit: 50 })` guarded by `typeof this.#api?.listCardEntries === 'function'` and monotonic `#viewLoreSeq`).
  - **Edit Mode 2-Column Grid (`.character-edit-grid`):**
    - Preserves the **exact 7 `<details>` groups in exact DOM order and exact summary titles**:
      - **Left column (`400px` on `>= 960px`):** `#char-section-basics` (`Basics`, open by default) and `#char-section-appearance` (`Appearance`).
      - **Right column (`minmax(0, 1fr)`):** `#char-section-personality` (`Personality`), `#char-section-intimacy` (`Intimacy`), `#char-section-voice` (`Voice`), `#char-section-role` (`Role and portrayal`), and `#char-section-lorebook` (`Lorebook`, omitted for saved player characters).
    - Preserves all existing input IDs, `CharacterModal.fieldLabel(...)`, `.required-marker` count (`2`), book-hints display, speech-example focus preservation, and `FocusKeeper.keep` on `.modal-card`.

### 3.3 Unified `Cast` Tab Action & `WorldsApp` Wiring

- **`public/components/InspectorDrawer.mjs` (`Cast -> Main & Recurring`):**
  - Replace the separate `View` + `Edit` buttons on each Cast card with a single **`Open`** button (`id="cast-open-${character.id}"`, calling `onOpenCharacter(character, openBtn)` with inline `Opening...` busy state, per-card `editFailure` alert, and focus restoration on failure) alongside `Archive` / `Delete`.
- **`public/app.mjs`:**
  - Route ALL character clicks — Chat portrait/name, Scene Ribbon chip, `Now` HUD row, AND `Cast -> Open` — through ONE single method `#openCharacterPopup(characterId, triggerElement, { throwOnError = false } = {})` guarded by `#characterPopupRequestSeq`:
    - Fetches `GET /api/campaigns/:id/characters/:charId` (with `bookHints`), computes presence, and opens `this.#characterModal.open({ ..., mode: 'view' })`.
    - When `throwOnError: true` (used by `Cast -> Open`), rethrows fetch errors while active campaign matches so `Cast` renders inline per-card error & refocuses `#cast-open-${id}` (still dropping stale campaign switches silently).
  - `Add Character` opens `this.#characterModal.open({ character: null, campaignId, mode: 'edit', ... })`.
  - `Change avatar` from `CharacterModal` closes `CharacterModal` (`{ restoreFocus: false }`), opens `AvatarEditorModal`, and on close/save/delete reopens `CharacterModal` in `'view'` mode with the updated character.
  - `#cancelCampaignLoads()` increments `#characterPopupRequestSeq` and closes `#characterModal`; `WorldsApp.destroy()` closes `#characterModal` (`{ restoreFocus: false }`) so zero `keydown` listeners leak; `#refreshCast()`, `#setCharacterPresence()`, and `#applyUpdatedCharacter()` call `this.#characterModal.updateCharacter(...)`.
  - Remove `#characterSheetModal` usage from `WorldsApp` and delete `public/components/CharacterSheetModal.mjs` (authorized by operator on 2026-12-13) and remove it from `tests/ui.test.mjs` static allowlist.

### 3.4 Widescreen Desktop Layouts for Other Modals (`public/styles.css`, `AvatarEditorModal.mjs`, `CampaignModal.mjs`, `ConfirmModal.mjs`)

1. **`AvatarEditorModal` (`width: min(92vw, 820px)` at `>= 960px`):**
   - Render `errorBox` and `statusBox` at the **top** of `.avatar-editor-body` (immediately below `.modal-header`, above `.avatar-editor-layout`) so errors/statuses are immediately visible next to `Image model ID` and `Generate` on both desktop and mobile.
   - Wrap `tabsRow` + active panel (`uploadPanel`/`generatePanel`) inside `.avatar-editor-controls` (left column) alongside `.avatar-crop-stage` (right column, `300px`, `position: sticky; top: 0; align-self: start;`) inside `.avatar-editor-layout` (`grid-template-columns: minmax(0, 1fr) 300px; align-items: start;` at `>= 960px`, 1 column on `< 960px`).
   - Add visible required markers (`*`) to `Image model ID` and `Portrait prompt`, set `aria-invalid="true"` + `.is-invalid` danger border when submitted empty (clearing invalid state as soon as the user types/selects a non-empty value or switches source), and show a clear inline notice under the model picker when a loaded catalog contains 0 image-capable models.
2. **`CampaignModal` (`width: min(92vw, 900px)` at `>= 960px`):**
   - Add `.campaign-modal-card` class on `CampaignModal`'s `.modal-card`.
   - Use explicit 2-column `.campaign-field-pair` (`grid-template-columns: repeat(2, minmax(0, 1fr))` at `>= 640px`, 1 column below `640px`) for `proseRow` and `oddsRow` while keeping Premise, Secret Premise, Style notes, Prose sample, Rules, and Story Hooks full-width.
3. **`ConfirmModal`:**
   - Add `.confirm-modal-card` (`width: min(100%, 460px)`) so confirmation dialogs stay compact and focused.

### 3.5 Dismissible Alerts (`public/components/AlertBanner.mjs` + Banners, Composer, Tabs & Modals)

- **Shared helper (`public/components/AlertBanner.mjs`, 1 export `AlertBanner`):**
  - `AlertBanner.DefaultSuccessAutoDismissMs = 5000`
  - `AlertBanner.Css`: frozen class constants (`alert-banner`, `inline-alert`, `is-dismissible`, `alert-message-text`, `alert-dismiss-btn`, `is-hidden`, `is-warning`, `is-danger`, `is-success`).
  - `AlertBanner.build({ documentRef, message, className, isAlertRole = false, onDismiss = null, dismissLabel = 'Dismiss' })`: creates a `<div>` containing `<span class="alert-message-text">${message}</span>` and (when `onDismiss` is provided) `<button type="button" class="alert-dismiss-btn" aria-label="${dismissLabel}"></button>` with empty `textContent` and a CSS `::before { content: '\00d7'; }` cross glyph so `alertEl.textContent` equals `message` verbatim.
  - `AlertBanner.populate({ documentRef, container, message, baseClassName, levelClass = '', isAlertRole = false, onDismiss = null, dismissLabel = 'Dismiss' })`: populates or hides persistent banner containers (`#global-status-banner`, `#spend-warning-banner`, `ComposerBar.#alertBox`) using the same DOM structure (works with both real `index.html` and test mock shells).
  - `AlertBanner.scheduleAutoDismiss(callback, delayMs = AlertBanner.DefaultSuccessAutoDismissMs)`: schedules a `setTimeout`, calls `timer.unref()` when available (preventing Node test hangs), and returns a cancel function `() => void`.
- **Coverage & State Clearing:**
  - **Top banners (`WorldsApp`):**
    - `#global-status-banner`: dismissible via `×` (calls `#setGlobalBanner(null)` without clearing `#lastSyncBannerKey`, so background health polls do not re-show a dismissed sync warning until status/text changes); `level === 'success'` auto-dismisses after `5000ms` (cancelled on manual dismiss, replacement, or `destroy()`).
    - `#spend-warning-banner`: dismissible via `×`; stores `#dismissedSpendBannerKey = `${spendLabel}|${warnThreshold}`` so 15s health polls do not immediately re-pop the same threshold warning (clears automatically when spend drops below threshold or key changes).
  - **Composer (`ComposerBar`):** `#alertBox` renders via `AlertBanner.populate(...)` with `onDismiss: () => this.setAlert(null)`, plus 5s auto-dismiss for `level === 'success'` (cancelled on clear/replace/`destroy()`).
  - **Inspector tabs & Modals (transient `success` / `warning` / `error` notices only; neutral empty-state/loading `info` boxes stay non-dismissible):**
    - `InspectorDrawer` (`#sceneError`, `#castData.error`, `#castData.editFailure`, `#memoryData.bookPassNotice` [auto-dismiss when `'success'`], `#memoryData.error`, `#memoryData.tellError`, `#memoryData.museError`, `#findingsData.error`, `#settingsData.modelCatalogError`, `#settingsData.error`, `#settingsData.success` [auto-dismiss], settings warning).
    - `EncountersTab` (`#deriveError`, `#configError`, `#configSuccess` [auto-dismiss], `#npcsError`, `#npcGenError`, card/row errors).
    - `GlossaryTab` (`#error`, `#generateError`, `#museError`, story-hook `addError`/`error`/`editError`, form errors).
    - `BrainTab` (error/warning alerts).
    - `LorebookSection` (`#alertMessage`).
    - `CharacterModal` (`errorMessage`, `saveWarnings`, `catalogError`, `presenceError`).
    - `AvatarEditorModal` (`errorMessage`, `statusMessage` [auto-dismiss]).
    - `CampaignModal` (`errorMessage`, `resetRulesError`, `resetStylesError`).
    - `CampaignBuilderModal` (error/warning alerts).
    - `ConfirmModal` (`errorMessage`).
    - `ChatView` (inline turn edit/action error alert).
  - Clicking `×` clears the underlying component state property and re-renders (preserving focus where appropriate), so subsequent re-renders never resurrect a dismissed alert.
- **CSS (`public/styles.css`):**
  - `.alert-banner.is-dismissible` and `.inline-alert.is-dismissible`: flex row (`display: flex; align-items: flex-start; justify-content: space-between; gap: var(--space-2);`).
  - `.alert-message-text`: `flex: 1 1 auto; min-width: 0; overflow-wrap: anywhere;`.
  - `.alert-dismiss-btn`: compact accessible icon button (`flex: 0 0 auto; min-width: 28px; min-height: 28px;` with `44px` coarse-pointer target, `color: currentColor; background: transparent; border: 1px solid transparent; border-radius: var(--radius-sm); cursor: pointer;` + `::before { content: '\00d7'; font-size: 1.125rem; line-height: 1; }` + clear hover and `:focus-visible` ring).
  - `.field-control.is-invalid, .field-control[aria-invalid="true"]`: `border-color: var(--status-danger);`.

---

## 4. Verification Plan

1. Update/add tests in `tests/ui.test.mjs`:
   - Verify EVERY character entry point (Chat portrait/name, Scene Ribbon chip, `Now` HUD row, `Cast -> Open`) opens the exact same `CharacterModal` in `'view'` mode.
   - Verify in-place `Edit` -> `Cancel` returns to `'view'` mode discarding unsaved edits & refreshing View lorebook; `Edit` -> `Save` persists via `PATCH /characters/:id` and returns to `'view'` mode; `Add Character` opens in `'edit'` mode and closes on warning-free `Save` or `Cancel`.
   - Verify presence toggle inside unified `CharacterModal`, `Change avatar` -> `AvatarEditorModal` -> return to `'view'` mode, rapid-click sequence guard, `Cast -> Open` inline error recovery, and `WorldsApp.destroy()` closing `CharacterModal` with 0 leaked `keydown` listeners.
   - Verify `.drawer-header`, `.drawer-tabs`, and `.drawer-subtabs` define `flex: 0 0 auto;` and Ensemble's `Cast` encounter sub-tab is labeled `'Encounters & Walk-ons'`.
   - Verify widescreen modal classes/rules (`.character-modal-card`, `.avatar-editor-card`, `.avatar-editor-layout`, `.campaign-modal-card`, `.confirm-modal-card`) and full `public/**` static Screen-Law/Code-Law audit passes with 0 hits.
2. `code-law-audit --git-changed` exits `0` with `0` hits.
