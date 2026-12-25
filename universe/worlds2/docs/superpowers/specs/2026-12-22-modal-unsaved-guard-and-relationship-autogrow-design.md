# Modal Unsaved-State Guards and Auto-Growing Relationship Textareas — Design

**Date:** 2026-12-22  
**Status:** Approved 2026-12-22 — implementation plan drafted (`docs/superpowers/plans/2026-12-22-modal-unsaved-guard-and-relationship-autogrow.md`)  
**Scope:** `universe/worlds/public/` (UI components, stylesheet, and UI regression tests; no schema or HTTP API changes)

---

## 1. Problem

1. **Modals silently discard unsaved work.**
   - `CharacterModal` (`public/components/CharacterModal.mjs`) has no dirty tracking and no close confirmation. Clicking the backdrop (including dragging a text selection out past the modal edge), pressing `Escape`, clicking **Close**, or clicking **Cancel** immediately calls `close()` or returns to View mode, wiping unsaved edits in the character card and any open inline **Character Lorebook** or **Relationships** draft.
   - Clicking `CharacterModal`'s outer **Save** submits only the character card and closes/returns to View, silently dropping any open unsaved inline Lorebook or Relationship draft.
   - The **Restructure Relationships** modal in `RelationsSubTab` (`public/components/RelationsSubTab.mjs`) immediately aborts an in-flight preview or discards all reviewed/edited `draftPairs` on backdrop click, `Escape`, **Close**, or **Cancel**.
   - **Pre-existing stacking bug:** `ConfirmModal`, `CharacterModal`, and `RelationsSubTab` all mount into `#modal-root` via `replaceChildren()`, so opening `ConfirmModal` on top of `CharacterModal` (even for existing delete confirmations) erases `CharacterModal` from `#modal-root`.

2. **Long relationship text requires scrolling instead of expanding.**
   - In `RelationshipsSection` (`public/components/RelationshipsSection.mjs`, shared by `CharacterModal`, `RelationsSubTab`, `CharacterTemplateEditor`, and `BuilderCharactersSection`), **Standing bond**, **Current temperature**, **Facet description**, and **Milestone summary** are single-line `<input type="text">` fields that scroll horizontally.
   - In `RelationsSubTab` (`public/components/RelationsSubTab.mjs`), **Pact summary** and the **Restructure Relationships** modal's **Standing bond** are fixed 2-row `<textarea>` fields (`min-height: 84px`) that scroll vertically inside a tiny box instead of growing with their content.

---

## 2. Settled Operator Rulings

| Fork | Ruling |
| --- | --- |
| **Fork 1 — Modal close behavior on unsaved changes** | **A:** Block backdrop dismiss when dirty (and ignore click-after-drag from inside the modal onto the backdrop); confirm via `ConfirmModal` ("Discard unsaved changes?") on `Escape`, **Close**, and **Cancel** when dirty. Applies to `CharacterModal` (main fields + open Lorebook/Relationship inline drafts) and the Restructure Relationships modal in `RelationsSubTab`. |
| **Fork 2 — Relationship fields & auto-grow sizing** | **A:** Uncapped auto-grow `<textarea>` for all relationship narrative fields (**Standing bond**, **Current temperature**, **Facet description**, **Milestone summary**, **Pact summary**, and Restructure modal's **Standing bond**). Expands vertically on open and on input to show full text with no inner scrollbar; the modal/drawer scrolls instead. Short metadata inputs (`From`, `To`, `Additional knowers`, `Day`, `Scene`, `Turn`) remain single-line `<input type="text">`. |
| **Fork 3 — Outer `CharacterModal` Save while inline sub-form is dirty** | **A:** Clicking `CharacterModal`'s outer **Save** while an inline Lorebook or Relationship sub-form has unsaved edits opens `ConfirmModal` asking whether to save the character and discard those open inline edits. |

---

## 3. Architecture & Component Design

### 3.1 Shared Modal Layering & Backdrop Guard (`public/components/ModalLayer.mjs`)

Introduce a small stateless helper class `ModalLayer` so stacked modals (`ConfirmModal` over `CharacterModal` or over `RelationsSubTab`'s Restructure modal) coexist cleanly inside `#modal-root` without breaking existing `#modal-root` queries in tests.

- `ModalLayer.mount(modalRoot, previousBackdrop, nextBackdrop)`:
  - If `previousBackdrop !== null` and `previousBackdrop.parentNode === modalRoot`: replaces `previousBackdrop` in-place (`previousBackdrop.replaceWith(nextBackdrop)` if available, otherwise `modalRoot.replaceChildren(...Array.from(modalRoot.children).map(...))`), preserving sibling backdrops such as an active `ConfirmModal`.
  - Otherwise appends `nextBackdrop` to `modalRoot`.
- `ModalLayer.unmount(modalRoot, backdrop)`:
  - Removes only `backdrop` from `modalRoot` (`backdrop.remove()` if available, otherwise `modalRoot.replaceChildren(...Array.from(modalRoot.children).filter(...))`). No-op if `backdrop === null` or not attached to `modalRoot`.
- `ModalLayer.bindBackdropDismiss(backdrop, { shouldDismiss, onDismiss })`:
  - Tracks `pointerDownInside = false`.
  - On `mousedown` (bubbles from card children to `backdrop`): sets `pointerDownInside = event.target !== backdrop`.
  - On `click`: if `event.target === backdrop`, checks `pointerDownInside`. If `true`, resets `pointerDownInside = false` and returns without dismissing (prevents text-selection drag from inside the modal out onto the backdrop from closing the modal). Otherwise resets `pointerDownInside = false` and, if `shouldDismiss()` returns `true`, invokes `onDismiss()`.
  - Synthetic unit tests that dispatch `click` directly on `backdrop` without a prior `mousedown` have `pointerDownInside === false` and continue to work as expected.

### 3.2 Stacked `ConfirmModal` (`public/components/ConfirmModal.mjs`)

- Add `#backdropElement = null` and mount/unmount it via `ModalLayer.mount` / `ModalLayer.unmount` instead of `this.#modalRoot.replaceChildren()`.
- Give its backdrop class `'modal-backdrop confirm-modal-backdrop'` (`.confirm-modal-backdrop { z-index: 70; }` in `styles.css`, painting above sibling `.modal-backdrop` elements inside `.modal-root`).
- Add `isOpen()` returning `this.#activeState !== null`.
- Use `ModalLayer.bindBackdropDismiss` for backdrop click dismissal (`shouldDismiss: () => !state.busy`).
- On `Escape`, call `event.preventDefault()`, call `event.stopImmediatePropagation?.()`, and call `this.close()`.
- When `ConfirmModal` closes (via Cancel, Escape, backdrop click, or after `onConfirm`), only its own `#backdropElement` is removed; any underlying modal (`CharacterModal` or Restructure modal) stays mounted with its DOM, scroll position, and unsaved input state intact.

### 3.3 Auto-Growing Textarea Helper (`public/components/AutoGrowTextarea.mjs`)

To satisfy the Screen Law ("No inline `style` attributes") and work reliably even when rendered inside a initially closed `<details>` element (where `scrollHeight` is `0`), use the CSS Grid mirror pattern:

- `AutoGrowTextarea.build(doc, options)`:
  - Options: `{ id, value, placeholder, required, disabled, ariaLabel, onInput }`.
  - Creates:
    - `<div class="auto-grow-wrap" data-replicated-value={initialValue}>`
    - `<textarea class="field-control auto-grow-textarea" rows="1" ...>`
  - On `input`: updates `wrapper.setAttribute('data-replicated-value', textarea.value)` and calls `onInput(textarea.value)`.
  - Returns `{ wrapper, textarea }`.
- CSS in `public/styles.css`:
  - `.auto-grow-wrap`: `display: grid; grid-template-columns: minmax(0, 1fr); width: 100%;` (explicit `minmax(0, 1fr)` prevents long unbroken strings from blowing out flex/grid parent widths).
  - `.auto-grow-wrap::after`: `content: attr(data-replicated-value) " "; white-space: pre-wrap; overflow-wrap: anywhere; visibility: hidden; pointer-events: none; grid-area: 1 / 1 / 2 / 2;` with identical font, padding, border, line-height, and `min-height: 44px` as `.field-control`.
  - `.auto-grow-wrap > .auto-grow-textarea`: `grid-area: 1 / 1 / 2 / 2; resize: none; overflow: hidden; min-height: 44px; overflow-wrap: anywhere;` (overrides `textarea.field-control { min-height: 84px }` cleanly so single-line entries start compact at 1 row).
- **Label association (`RelationshipsSection.buildField`):**
  - Update `RelationshipsSection.buildField` (`public/components/RelationshipsSection.mjs`) from `<label class="field-group">` (which cannot legally wrap a `<div>` and would skip `for` when `control` is `.auto-grow-wrap`) to `<div class="field-group">` containing `<label class="field-label" for={forId}>` + `control`, matching `CharacterModal.#createField` and `LorebookSection.#buildField`. Accept an optional `forId` parameter (defaulting to `control.id`), passing `textarea.id` when wrapping `AutoGrowTextarea`.
- **Fields converted to `AutoGrowTextarea`:**
  1. `RelationshipsSection.buildRootForm`: **Standing bond** (`bond`), **Current temperature** (`temperature`) — in both Live and Draft modes (`CharacterModal`, `RelationsSubTab`, `CharacterTemplateEditor`, `BuilderCharactersSection`). In Draft mode, `BuilderDraftState.#findSingleLineError` continues rejecting explicit `\n` characters on submit; long single-line bonds wrap visually without horizontal scrolling. Update `tests/builder-ui.test.mjs:4381` from `INPUT` to `TEXTAREA` while keeping the multiline rejection assertion intact.
  2. `RelationshipsSection.buildFacetForm`: **Facet description** (`text`).
  3. `RelationshipsSection.buildMilestoneForm`: **Milestone summary** (`summary`).
  4. `RelationsSubTab`: **Pact summary** (`summary` in Pact form) and **Standing bond** (`bond` in Restructure Relationships modal).
- **Fields kept as single-line `<input type="text">`:** `From`, `To`, `Additional knowers`, `Day`, `Scene`, `Turn`, and `Pact end reason`.
- All existing element IDs (`#relations-form-bond`, `#relations-form-temperature`, `#char-rel-bond`, `#relations-restructure-bond-*`, etc.) remain unchanged on the `<textarea>` elements so focus preservation and existing tests continue to target them directly.

### 3.4 Dirty Tracking in Nested Sections

- **`LorebookSection` (`public/components/LorebookSection.mjs`)**:
  - When opening `#editor` for an existing entry, store `initialText: entry.text` alongside `entryId`, `text`, and `busy`.
  - Expose `hasUnsavedChanges()`:
    - Returns `true` if `this.#form !== null` and (`this.#form.text.trim().length > 0` or `this.#form.about.trim().length > 0`).
    - Returns `true` if `this.#editor !== null` and `this.#editor.text !== this.#editor.initialText`.
    - Returns `false` otherwise.
  - Expose `discardDraft()`: clears `this.#form = null` and `this.#editor = null` (called when the user confirms "Save & discard" on `CharacterModal` so a save-with-warnings does not leave the discarded inline form open).
- **`RelationshipsSection` (`public/components/RelationshipsSection.mjs`)**:
  - Whenever `#draft` is created (Add/Edit root, Add/Edit facet, Add/Edit milestone), capture `#initialDraftSnapshot = RelationshipsSection.#serializeDraft(this.#draft)`. `#serializeDraft` normalizes all optional fields (`selectedKnowers ?? []`, `customKnowers ?? ''`, `status ?? ''`, `facetId ?? ''`, `day ?? ''`, `sceneNumber ?? ''`, `turnSeq ?? ''`, etc.) so differing mode shapes never cause false dirty states. Clear `#initialDraftSnapshot = null` when `#draft` is cleared (Cancel or Save).
  - Expose `hasUnsavedChanges()`:
    - Returns `this.#draft !== null && RelationshipsSection.#serializeDraft(this.#draft) !== this.#initialDraftSnapshot`.
  - Expose `discardDraft()`: clears `this.#draft = null`, `this.#initialDraftSnapshot = null`, and `this.#formError = ''`.
  - Opening an Add or Edit form and closing without changing any field is treated as clean; typing or toggling hidden/pinned/knowers/kind/strength/status/weight/timing marks it dirty.

### 3.5 `CharacterModal` Unsaved Guard & Outer-Save Guard (`public/components/CharacterModal.mjs`)

- Add optional constructor callbacks (all optional for standalone callers; wired by `WorldsApp`):
  - `onConfirmAction`: `({ title, message, confirmLabel, busyLabel, onConfirm }) => void`
  - `isConfirmOpen`: `() => boolean`
- Track `#backdropElement = null` and mount/unmount via `ModalLayer.mount` / `ModalLayer.unmount`.
- Snapshot `state.initialValuesSnapshot = CharacterModal.#serializeValues(state.values)` whenever:
  - `open()` initializes Edit mode,
  - View mode switches into Edit mode,
  - A save completes with warnings and refreshes `state.values` while keeping Edit mode open.
- Expose:
  - `hasUnsavedMainChanges()`: `this.#state !== null && this.#state.mode === 'edit' && CharacterModal.#serializeValues(this.#state.values) !== this.#state.initialValuesSnapshot`.
  - `hasUnsavedSubformChanges()`: `(this.#lorebook?.hasUnsavedChanges() === true) || (this.#relationships?.hasUnsavedChanges() === true)`.
  - `hasUnsavedChanges()`: `this.hasUnsavedMainChanges() || this.hasUnsavedSubformChanges()`.
- **Close paths:**
  - **Backdrop click** (`ModalLayer.bindBackdropDismiss`): `shouldDismiss: () => !this.#isBusy() && !this.hasUnsavedChanges() && !this.#isConfirmOpen()`. When dirty, clicking the backdrop does nothing (Fork 1 Option A).
  - **`Escape` key**: if `this.#isConfirmOpen()`, return immediately (let `ConfirmModal` handle `Escape`). Otherwise if `!this.#isBusy()`, call `#requestDismiss({ returnToView: false })`.
  - **Header Close button**: if `!this.#isBusy()`, call `#requestDismiss({ returnToView: false })`.
  - **Footer Cancel button**: if `!this.#isBusy()`, call `#requestDismiss({ returnToView: state.openedInView && state.character !== null })`.
  - **`#requestDismiss({ returnToView })`**:
    - If `!this.hasUnsavedChanges()` or `this.#onConfirmAction === null`: immediately call `#returnToView(null)` (when `returnToView`) or `this.close()`.
    - Otherwise call `this.#onConfirmAction` with:
      - `title`: `'Discard unsaved changes?'`
      - `message`: `'You have unsaved changes in this character form. Discard them?'`
      - `confirmLabel`: `'Discard'`
      - `busyLabel`: `'Discarding...'`
      - `onConfirm`: performs `#returnToView(null)` (when `returnToView`) or `this.close()`.
- **Outer Save submit (Fork 3 Option A):**
  - After client-side validation passes and payload is built:
    - If `this.hasUnsavedSubformChanges()` and `this.#onConfirmAction !== null`: call `this.#onConfirmAction` with:
      - `title`: `'Discard open draft?'`
      - `message`: `'An inline Lorebook or Relationship form has unsaved edits. Save the character and discard those edits?'`
      - `confirmLabel`: `'Save & discard'`
      - `busyLabel`: `'Saving...'`
      - `onConfirm`: `async () => { this.#lorebook?.discardDraft(); this.#relationships?.discardDraft(); await this.#submitCharacterSave(state, payload); }`
    - Otherwise call `await this.#submitCharacterSave(state, payload)` directly.
  - Note: `#submitCharacterSave` is extracted from the submit listener so both paths run the exact same save, warning-handling, and error-handling logic. Discarding the inline drafts on confirm ensures that if the server returns save warnings and keeps Edit mode open (`keepsLorebook` / `keepsRel`), the confirmed-discarded drafts are genuinely cleared.

### 3.6 `RelationsSubTab` Restructure Modal Guard (`public/components/RelationsSubTab.mjs`)

- Accept optional `onConfirmAction` and `isConfirmOpen` in `RelationsSubTab` callbacks (wired from `WorldsApp` -> `InspectorDrawer` -> `RelationsSubTab`).
- Track `#restructureBackdropElement = null` and mount/unmount via `ModalLayer.mount` / `ModalLayer.unmount` in BOTH `renderRestructureModal()` (when `!modalOpen`) and `#closeRestructureModal()`, guarded by `this.#modalRoot !== null` (preserving the `#modalRoot === null` fallback path).
- `#hasUnsavedRestructureState()`:
  - Returns `true` when `this.#restructureState.modalOpen === true` and (`phase === 'running'` or (`phase === 'review'` and `draftPairs.length > 0`)).
  - Returns `false` in `idle`, `error`, or empty-proposal `review` phases.
- **Close paths:**
  - **Backdrop click** (`ModalLayer.bindBackdropDismiss`): `shouldDismiss: () => !state.applying && !this.#hasUnsavedRestructureState() && !this.#isConfirmOpen()`. Blocked while running or reviewing pairs (Fork 1 Option A).
  - **`Escape` (`handleEscape()`), Close button, Cancel button**:
    - In `handleEscape()`: if `this.#isConfirmOpen()`, return `true` (so `InspectorDrawer` does not close behind `ConfirmModal`).
    - Call `#requestCloseRestructureModal()`:
      - If `state.applying`: no-op.
      - If `!this.#hasUnsavedRestructureState()` or `onConfirmAction` is not provided: call `#closeRestructureModal(); this.#notifyRender();`.
      - Otherwise call `onConfirmAction` with:
        - `title`: `'Discard restructure preview?'`
        - `message`: in-flight analysis message when `phase === 'running'`, or proposed/edited relationship changes message when `phase === 'review'`.
        - `confirmLabel`: `'Discard'`
        - `busyLabel`: `'Discarding...'`
        - `onConfirm`: `() => { this.#closeRestructureModal(); this.#notifyRender(); }`.

### 3.7 `InspectorDrawer`, `AvatarEditorModal` & `WorldsApp` Wiring

- `WorldsApp` (`public/app.mjs`):
  - Passes `onConfirmAction` (delegating to `this.#confirmModal.open(...)`) and `isConfirmOpen: () => this.#confirmModal.isOpen()` into `CharacterModal` and `InspectorDrawer` callbacks, and passes `isConfirmOpen: () => this.#confirmModal.isOpen()` into `AvatarEditorModal` (so `Escape` on a stacked `ConfirmModal` over `AvatarEditorModal` closes only `ConfirmModal`, not both).
- `InspectorDrawer` (`public/components/InspectorDrawer.mjs`):
  - In `#escapeHandler`: if `this.#callbacks.isConfirmOpen?.() === true`, return immediately so `Escape` closes only `ConfirmModal` and never closes the drawer or migration modal behind it.
- Note on `Escape` ordering: because `CharacterModal`, `AvatarEditorModal`, and `InspectorDrawer` register their `keydown` listeners before `ConfirmModal` opens, the `isConfirmOpen()` guards are the authoritative protection against `Escape` fall-through in both real browsers and `FakeDocument` tests.

---

## 4. Producer -> Consumer -> Persistence/Migration -> Templates/Importers/UI -> Verification Matrix

| Layer | Affected Files | Contract / Behavior |
| --- | --- | --- |
| **Shared UI Primitives** | `public/components/ModalLayer.mjs` (new), `public/components/AutoGrowTextarea.mjs` (new) | Non-destructive stacked modal mount/unmount; drag-safe backdrop dismiss; CSS-grid auto-grow textarea (`data-replicated-value`, zero inline `style`). |
| **Confirm Dialog** | `public/components/ConfirmModal.mjs`, `public/styles.css` | Stacks above sibling modals in `#modal-root` via `.confirm-modal-backdrop` (`z-index: 70`), exposes `isOpen()`, stops `Escape` propagation, removes only its own backdrop. |
| **Nested Editors** | `public/components/LorebookSection.mjs`, `public/components/RelationshipsSection.mjs` | Expose `hasUnsavedChanges()`; `RelationshipsSection` root/facet/milestone narrative fields use `AutoGrowTextarea` across `CharacterModal`, `RelationsSubTab`, `CharacterTemplateEditor`, and `BuilderCharactersSection`. |
| **Live Modals & Drawer** | `public/components/CharacterModal.mjs`, `public/components/RelationsSubTab.mjs`, `public/components/InspectorDrawer.mjs`, `public/components/AvatarEditorModal.mjs`, `public/app.mjs` | Dirty-state close guards (Fork 1A), outer-Save sub-form guard with `discardDraft()` (Fork 3A), Restructure modal guard + auto-grow Standing bond & Pact summary (Fork 2A), `Escape` coordination with `ConfirmModal`. |
| **Persistence / API / Schema** | None | No schema, store, or HTTP API changes. |
| **Verification** | `tests/ui.test.mjs`, `tests/builder-ui.test.mjs`, `tests/library-ui.test.mjs` | Update `public/` file manifest in `tests/ui.test.mjs` for `AutoGrowTextarea.mjs` & `ModalLayer.mjs`; update `tests/builder-ui.test.mjs:4381` (`INPUT` -> `TEXTAREA`) while keeping multiline rejection; add unit/integration tests for stacked `ConfirmModal`, drag-onto-backdrop no-close (dispatching `mousedown` on `backdrop` with `{ target: card }`), dirty backdrop block, dirty Escape/Close/Cancel confirm + Cancel-keeps-edits + Discard-closes, outer Save with dirty Lorebook/Relationship sub-form (including save-with-warnings draft clearing), Restructure modal running/review close guards, and auto-grow `data-replicated-value` sync across all 6 relationship narrative fields. |

---

## 5. Edge Cases & Failure Modes

1. **Delete confirmation inside `CharacterModal`:** With `ModalLayer`, clicking Delete on a relationship/facet/milestone inside `CharacterModal` opens `ConfirmModal` on top; clicking Cancel keeps `CharacterModal` visible and intact; confirming Delete deletes the item and refreshes `CharacterModal` in place.
2. **Switching View -> Edit -> Cancel with no edits:** Clean, returns to View immediately without prompting.
3. **Editing a field then reverting it back to its original value:** Snapshot matches, so `hasUnsavedChanges()` returns `false` and closing does not falsely prompt.
4. **Opening Add Relationship / Add Lorebook and immediately clicking Cancel/Close without typing:** `hasUnsavedChanges()` is `false`, so no false prompt.
5. **Outer Save with validation error while sub-form is dirty:** Validation runs first; invalid main fields show the inline error without prompting to discard the sub-form.
6. **Restructure modal in `error` phase or empty review:** Nothing to lose; Escape, Close, Cancel, and backdrop click close immediately without prompting.
7. **`CharacterModal` View mode with open Relationship form?** In View mode, `RelationshipsSection` is read-only (`readOnly: true`), and `LorebookSection` is read-only, so `hasUnsavedChanges()` is always `false` in View mode; backdrop click closes normally.
8. **Newlines in relationship textareas:** Existing backend validation trims strings and accepts multi-line text; `AutoGrowTextarea` preserves newlines via `white-space: pre-wrap` and expands cleanly.
