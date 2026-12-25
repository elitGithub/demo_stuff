# Modal Unsaved-State Guards and Auto-Growing Relationship Textareas — Implementation Plan

**Date:** 2026-12-22  
**Spec:** `docs/superpowers/specs/2026-12-22-modal-unsaved-guard-and-relationship-autogrow-design.md` (approved 2026-12-22)  
**Status:** Approved 2026-12-23 — Task 1 Done (`161b79d` + staged `AutoGrowTextarea.mjs`/`ModalLayer.mjs`); Task 2 Commit-ready (Fix Round 1 clean `0H/0M/0L/1N`)  
**Scope:** 2 tasks, frontend UI + stylesheet + unit/integration tests (zero schema/API/dependency changes).

---

## Code-Law & Verification Rules for Every Task

- Zero inline `style` attributes and zero `.style` property accesses anywhere in `public/` (enforced by `tests/ui.test.mjs`).
- Tag-only JSDoc (`@param` with `[optional]` brackets, `@return`/`@returns`, `@throws`) on every touched class method and function; zero prose comments.
- Braces always; no single-letter or `_` identifiers; no magic strings or inline numbers (extract frozen constants/enums); no single-caller private helpers; reject invalid options with `TypeError`.
- Before reporting back, run `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs` (0 hits) and inspect `git diff` line by line.
- Run tests via `node --test` only (no live DB queries, no inline `node -e` scripts).

---

## Task 1 — Shared `ModalLayer`, Stacked `ConfirmModal`, `AutoGrowTextarea`, CSS, and Relationship Auto-Grow + Section Dirty Tracking

### Goal
Establish the shared non-destructive modal stacking and drag-safe backdrop primitive, make `ConfirmModal` stack safely above underlying modals, convert all relationship narrative inputs to zero-inline-style CSS-grid auto-growing `<textarea>`s, and expose `hasUnsavedChanges()` + `discardDraft()` on `LorebookSection` and `RelationshipsSection`.

### Exact Files & Signatures

1. **Create `universe/worlds/public/components/ModalLayer.mjs`**
   - Export class `ModalLayer` with frozen constants (event names, type checks, error messages):
     - `static mount(modalRoot, previousBackdrop, nextBackdrop)`:
       - Validates `modalRoot` and `nextBackdrop` are non-null objects (`TypeError`).
       - If `previousBackdrop !== null && previousBackdrop.parentNode === modalRoot`:
         - If `typeof previousBackdrop.replaceWith === 'function'`, calls `previousBackdrop.replaceWith(nextBackdrop)`.
         - Else replaces in-place via `modalRoot.replaceChildren(...Array.from(modalRoot.children).map((child) => (child === previousBackdrop ? nextBackdrop : child)))`.
       - Else calls `modalRoot.append(nextBackdrop)`.
       - Returns `nextBackdrop`.
     - `static unmount(modalRoot, backdrop)`:
       - If `modalRoot === null || backdrop === null` or `backdrop.parentNode !== modalRoot`, returns without modifying `modalRoot`.
       - If `typeof backdrop.remove === 'function'`, calls `backdrop.remove()`.
       - Else calls `modalRoot.replaceChildren(...Array.from(modalRoot.children).filter((child) => child !== backdrop))`.
     - `static bindBackdropDismiss(backdrop, options)`:
       - Validates `backdrop` and plain-object `options` with `onDismiss` function (`TypeError`); optional `shouldDismiss` function (defaults to `() => true`).
       - Tracks `let pointerDownInside = false`.
       - Listener `mousedown` on `backdrop`: `pointerDownInside = event.target !== backdrop`.
       - Listener `click` on `backdrop`:
         - If `event.target !== backdrop`, returns.
         - If `pointerDownInside`, resets `pointerDownInside = false` and returns (blocks drag-from-inside-onto-backdrop dismiss).
         - Resets `pointerDownInside = false`.
         - If `shouldDismiss() === true`, calls `onDismiss()`.

2. **Create `universe/worlds/public/components/AutoGrowTextarea.mjs`**
   - Export class `AutoGrowTextarea` with frozen constants (`Tag`, `Css`, `Attr`, `Event`, `Numbers`, `Errors`, `Type`):
     - `static build(doc, options)`:
       - Validates `doc` and plain-object `options` (`TypeError`).
       - Options: `{ id = '', value = '', placeholder = '', required = false, disabled = false, ariaLabel = '', onInput = null }`.
       - Creates `<div class="auto-grow-wrap">` and sets `data-replicated-value` to `normalizedValue` (`String(value ?? '')`).
       - Creates `<textarea class="field-control auto-grow-textarea" rows="1">`, sets `id`, `placeholder`, `value`, `required`, `disabled`, optional `aria-label`.
       - Listener `input` on `textarea`: updates `wrapper.setAttribute('data-replicated-value', textarea.value)` and invokes `onInput(textarea.value)` if function.
       - Appends `textarea` to `wrapper` and returns `{ wrapper, textarea }`.

3. **Edit `universe/worlds/public/styles.css`**
   - After `.modal-backdrop` (~line 2395), add:
     ```css
     .confirm-modal-backdrop {
       z-index: 70;
     }
     ```
   - After `textarea.field-control` (~line 570), add:
     ```css
     .auto-grow-wrap {
       display: grid;
       grid-template-columns: minmax(0, 1fr);
       width: 100%;
     }

     .auto-grow-wrap::after {
       content: attr(data-replicated-value) " ";
       white-space: pre-wrap;
       overflow-wrap: anywhere;
       visibility: hidden;
       pointer-events: none;
       grid-area: 1 / 1 / 2 / 2;
       width: 100%;
       min-height: 44px;
       padding: var(--space-2) var(--space-3);
       border: 1px solid transparent;
       border-radius: var(--radius-sm);
       font: inherit;
       line-height: 1.4;
     }

     .auto-grow-wrap > .auto-grow-textarea {
       grid-area: 1 / 1 / 2 / 2;
       min-height: 44px;
       resize: none;
       overflow: hidden;
       overflow-wrap: anywhere;
     }
     ```
   - Zero raw colors, zero inline styles, tokens only.

4. **Edit `universe/worlds/public/components/ConfirmModal.mjs`**
   - Import `ModalLayer` from `./ModalLayer.mjs`.
   - Add `#backdropElement = null`.
   - Extract frozen constants for CSS classes (`Backdrop: 'modal-backdrop confirm-modal-backdrop'`), event names, keys, button labels, and element tags/IDs (eliminating any touched raw literals).
   - Add `isOpen()` returning `this.#activeState !== null`.
   - In `open()`: in `#keyHandler`, on `Escape` when `!this.#activeState.busy`, call `event.preventDefault()`, call `if (typeof event.stopImmediatePropagation === 'function') { event.stopImmediatePropagation(); }`, and call `this.close()`.
   - In `close()`: call `ModalLayer.unmount(this.#modalRoot, this.#backdropElement); this.#backdropElement = null;` instead of `this.#modalRoot.replaceChildren()`.
   - In `#render()`:
     - Give `backdrop.className = ConfirmModal.#Css.Backdrop`.
     - Bind backdrop dismiss via `ModalLayer.bindBackdropDismiss(backdrop, { shouldDismiss: () => !state.busy, onDismiss: () => { this.close(); } })`.
     - Mount via `this.#backdropElement = ModalLayer.mount(this.#modalRoot, this.#backdropElement, backdrop)`.

5. **Edit `universe/worlds/public/components/LorebookSection.mjs`**
   - When opening `#editor` (~line 1269): store `initialText: entry.text` alongside `{ entryId: entry.id, text: entry.text, busy: false }`.
   - Add `hasUnsavedChanges()`:
     - Returns `true` if `this.#form !== null && (this.#form.text.trim().length > 0 || this.#form.about.trim().length > 0)`.
     - Returns `true` if `this.#editor !== null && this.#editor.text !== this.#editor.initialText`.
     - Returns `false` otherwise.
   - Add `discardDraft()`:
     - Sets `this.#form = null;` and `this.#editor = null;`.

6. **Edit `universe/worlds/public/components/RelationshipsSection.mjs`**
   - Import `AutoGrowTextarea` from `./AutoGrowTextarea.mjs`.
   - Update `static buildField(doc, labelText, control, required, forId = RelationshipsSection.#Empty)`:
     - Change outer wrapper from `tag.Label` to `tag.Div` (`className = css.FieldGroup`).
     - Change label element from `tag.Span` to `tag.Label` (`className = css.FieldLabel`).
     - Resolve `resolvedFor = forId.length > 0 ? forId : (typeof control.id === 'string' ? control.id : '')`; if non-empty, set `labelElement.setAttribute(attr.For, resolvedFor)`.
     - Append required marker span when `required` is true, then `wrapper.append(labelElement, control)`.
   - Convert narrative inputs to `AutoGrowTextarea.build(doc, ...)` while keeping exact IDs and passing `textarea.id` as `forId` to `buildField`:
     - `buildRootForm`: `bond` (`bondId`) and `temperature` (`temperatureId`).
     - `buildFacetForm`: `text` (`${idPrefix}${suffix.Text}`).
     - `buildMilestoneForm`: `summary` (`${idPrefix}${suffix.SummaryInput}`).
   - Keep `from`, `to`, `customKnowers`, `day`, `sceneNumber`, `turnSeq` as single-line `<input type="text">`.
   - Add `#initialDraftSnapshot = null` and `static #serializeDraft(draft)` normalizing all fields (`mode`, `relId`, `relIndex`, `facetId`, `facetIndex`, `milestoneId`, `milestoneIndex`, `from`, `to`, `bond`, `temperature`, `kind`, `strength`, `status`, `text`, `summary`, `weight`, `facetLinkId`/`facetId`, `day`, `sceneNumber`, `turnSeq`, `hidden`, `pinned`, `selectedKnowers` sorted copy, `customKnowers`).
   - Capture `this.#initialDraftSnapshot = RelationshipsSection.#serializeDraft(this.#draft)` at every `#draft = { ... }` assignment; clear `this.#initialDraftSnapshot = null` at every `this.#draft = null` assignment.
   - Add `hasUnsavedChanges()` returning `this.#draft !== null && RelationshipsSection.#serializeDraft(this.#draft) !== this.#initialDraftSnapshot`.
   - Add `discardDraft()` clearing `this.#draft = null`, `this.#initialDraftSnapshot = null`, and `this.#formError = RelationshipsSection.#Empty`.

7. **Edit `universe/worlds/public/components/RelationsSubTab.mjs` (auto-grow fields)**
   - Import `AutoGrowTextarea` from `./AutoGrowTextarea.mjs`.
   - Convert Pact form `summaryInput` (`ids.SummaryInput`, ~line 1354) to `AutoGrowTextarea.build(...)` and pass `summaryField.textarea.id` as `forId` to `RelationshipsSection.buildField`.
   - Convert Restructure modal `bondArea` (`${ids.RestructurePairBondPrefix}${pair.code}`, ~line 2095) and `tempInput` (`${ids.RestructurePairTempPrefix}${pair.code}`, ~line 2107) to `AutoGrowTextarea.build(...)` and pass their `textarea.id` as `forId` to `RelationshipsSection.buildField`.
   - Remove `#TextareaRows` if unused after conversion (zero unused constants!).

8. **Tests for Task 1**
   - `universe/worlds/tests/ui.test.mjs`:
     - Add `'components/AutoGrowTextarea.mjs'` and `'components/ModalLayer.mjs'` in alphabetical order to the `public/` file manifest (~line 1654) and `staticAssets` list (~line 2981).
     - Add focused adversarial tests:
       1. `ModalLayer.mount` / `unmount` preserves sibling backdrops in `#modal-root` (both with and without `replaceWith`/`remove` methods on nodes).
       2. `ModalLayer.bindBackdropDismiss` blocks dismiss when `mousedown` starts on an inner element and `click` lands on backdrop (`mousedown` dispatched on `backdrop` with `{ target: card }`), resets state afterward so a subsequent clean click on backdrop DOES dismiss, and respects `shouldDismiss() === false`.
       3. `ConfirmModal` stacks over an existing backdrop in `#modal-root`, adds `.confirm-modal-backdrop`, exposes `isOpen()`, and on Cancel/Close/Escape removes only its own backdrop leaving the underlying modal intact.
       4. `AutoGrowTextarea` sets `data-replicated-value` on initial render and updates it on `input`, emits zero inline `style` attributes, and pairs with `RelationshipsSection.buildField` producing `<div class="field-group"><label class="field-label" for="..."><div class="auto-grow-wrap"><textarea id="...">`.
       5. `LorebookSection.hasUnsavedChanges()` / `discardDraft()`: clean when `#form` open with whitespace only, dirty when `text` or `about` typed, clean when `#editor` open unchanged, dirty when `#editor.text` edited, clean again when reverted to `initialText` or after `discardDraft()`.
       6. `RelationshipsSection.hasUnsavedChanges()` / `discardDraft()`: clean on freshly opened Add/Edit root/facet/milestone, dirty on text edit or toggle (hidden/pinned/knower/kind/strength/status/weight/day), clean when reverted back to original values or after `discardDraft()`; root bond/temperature, facet text, and milestone summary render as `TEXTAREA` inside `.auto-grow-wrap`.
       7. `RelationsSubTab`: Pact summary, Restructure Standing bond, and Restructure Current temperature render as `TEXTAREA` inside `.auto-grow-wrap` and sync `data-replicated-value` on input.
   - `universe/worlds/tests/builder-ui.test.mjs`:
     - Update line 4381 (`assert.equal(bondInput.tagName, suite.TextareaTag)` + assert parent `.auto-grow-wrap` `data-replicated-value`) while keeping `MultilineBond` `\n` rejection assertions unchanged.

### Verification Commands (Task 1)
- `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs` -> 0 hits
- `node --test universe/worlds/tests/ui.test.mjs` -> all green
- `node --test universe/worlds/tests/builder-ui.test.mjs` -> all green
- `node --test universe/worlds/tests/library-ui.test.mjs` -> all green

---

## Task 2 — Unsaved-State Close Guards, Outer-Save Sub-Form Guard & `Escape` Coordination

### Goal
Wire Fork 1A, Fork 3A, and `ModalLayer` stacking across `CharacterModal`, `RelationsSubTab` Restructure modal, `InspectorDrawer`, `AvatarEditorModal`, and `WorldsApp` so unsaved state is never silently discarded on close or outer save.

### Exact Files & Signatures

1. **Edit `universe/worlds/public/components/CharacterModal.mjs`**
   - Import `ModalLayer` from `./ModalLayer.mjs`.
   - Add optional constructor options:
     - `onConfirmAction = null`: `(config: {title: string, message: string, confirmLabel: string, busyLabel: string, onConfirm: () => Promise<void> | void}) => void`
     - `isConfirmOpen = null`: `() => boolean`
   - Store `#onConfirmAction`, `#isConfirmOpen` (defaulting to `() => false`), and `#backdropElement = null`.
   - Add `static #serializeValues(values)` returning canonical JSON of `values` (`name`, `slug`, `aliasesText`, `knowledgeDomainsText`, `knownGlossaryIds` sorted copy, `knownHiddenFeatureCharacterIds` sorted copy, `tier`, `isPlayer`, `modelOverride`, `card` keys sorted, `speechExamples`, `hiddenFeaturesKnownBy` sorted copy, `avatarToken`, `avatarInitials`).
   - Store `initialValuesSnapshot: CharacterModal.#serializeValues(values)` on `this.#state` in:
     - `open()` (both Edit mode and View mode),
     - `#enterEditMode()` / View->Edit transition,
     - `#submitCharacterSave()` when `saveWarnings.length > 0` refreshes `state.values`.
   - Add public state methods:
     - `hasUnsavedMainChanges()`: `this.#state !== null && this.#state.mode === CharacterModal.#Mode.Edit && CharacterModal.#serializeValues(this.#state.values) !== this.#state.initialValuesSnapshot`
     - `hasUnsavedSubformChanges()`: `(this.#lorebook !== null && this.#lorebook.hasUnsavedChanges()) || (this.#relationships !== null && this.#relationships.hasUnsavedChanges())`
     - `hasUnsavedChanges()`: `this.hasUnsavedMainChanges() || this.hasUnsavedSubformChanges()`
   - Add `#requestDismiss({ returnToView = false } = {})`:
     - If `this.#state === null || this.#isBusy()`, return.
     - Execute helper `performDismiss`: `if (returnToView && this.#state.openedInView && this.#state.character !== null) { this.#returnToView(null); } else { this.close(); }`.
     - If `!this.hasUnsavedChanges() || this.#onConfirmAction === null`: call `performDismiss()` directly.
     - Else invoke `this.#onConfirmAction({ title: CharacterModal.#Copy.DiscardTitle, message: CharacterModal.#Copy.DiscardMessage, confirmLabel: CharacterModal.#Copy.DiscardConfirm, busyLabel: CharacterModal.#Copy.DiscardBusy, onConfirm: performDismiss })`.
   - Wire close paths:
     - `#keyHandler` (`Escape`): if `this.#isConfirmOpen()`, return without preventing default or closing; else if `!this.#isBusy()`, `event.preventDefault(); this.#requestDismiss({ returnToView: false });`.
     - Backdrop (`#renderView` and `#renderEdit`): bind via `ModalLayer.bindBackdropDismiss(backdrop, { shouldDismiss: () => !this.#isBusy() && !this.hasUnsavedChanges() && !this.#isConfirmOpen(), onDismiss: () => { this.close(); } })`.
     - Header **Close** button: call `this.#requestDismiss({ returnToView: false })`.
     - Footer **Cancel** button: call `this.#requestDismiss({ returnToView: true })`.
   - Mount/unmount via `ModalLayer`:
     - Replace `this.#modalRoot.replaceChildren(backdrop)` in `#renderView` and `#renderEdit` with `this.#backdropElement = ModalLayer.mount(this.#modalRoot, this.#backdropElement, backdrop)`.
     - Replace `this.#modalRoot.replaceChildren()` in `close()` with `ModalLayer.unmount(this.#modalRoot, this.#backdropElement); this.#backdropElement = null;`.
   - Outer **Save** submit (Fork 3A):
     - Extract `#submitCharacterSave(state, payload)` containing the existing async `this.#onSave` / warnings / error handling (lines 2599–2659).
     - After client-side validation passes and `payload` is constructed:
       - If `this.hasUnsavedSubformChanges() && this.#onConfirmAction !== null`:
         - Call `this.#onConfirmAction({ title: CharacterModal.#Copy.DiscardSubformTitle, message: CharacterModal.#Copy.DiscardSubformMessage, confirmLabel: CharacterModal.#Copy.DiscardSubformConfirm, busyLabel: CharacterModal.#Copy.Saving, onConfirm: async () => { this.#lorebook?.discardDraft(); this.#relationships?.discardDraft(); await this.#submitCharacterSave(state, payload); } })`.
       - Else call `await this.#submitCharacterSave(state, payload)`.
   - Exact frozen copy strings:
     - `DiscardTitle: 'Discard unsaved changes?'`
     - `DiscardMessage: 'You have unsaved changes in this character form. Discard them?'`
     - `DiscardConfirm: 'Discard'`
     - `DiscardBusy: 'Discarding...'`
     - `DiscardSubformTitle: 'Discard open draft?'`
     - `DiscardSubformMessage: 'An inline Lorebook or Relationship form has unsaved edits. Save the character and discard those edits?'`
     - `DiscardSubformConfirm: 'Save & discard'`

2. **Edit `universe/worlds/public/components/RelationsSubTab.mjs` (Restructure modal guard)**
   - Import `ModalLayer` from `./ModalLayer.mjs`.
   - Add `#restructureBackdropElement = null`.
   - Add `#isConfirmOpen()` helper checking `typeof this.#callbacks.isConfirmOpen === 'function' && this.#callbacks.isConfirmOpen() === true`.
   - Add `#hasUnsavedRestructureState()` returning:
     - `this.#restructureState.modalOpen && (this.#restructureState.phase === RelationsSubTab.#RestructurePhase.Running || (this.#restructureState.phase === RelationsSubTab.#RestructurePhase.Review && this.#restructureState.draftPairs.length > RelationsSubTab.#Zero))`.
   - Add `#requestCloseRestructureModal()`:
     - If `this.#restructureState.applying`, return.
     - If `!this.#hasUnsavedRestructureState() || typeof this.#callbacks.onConfirmAction !== 'function'`:
       - Call `this.#closeRestructureModal(); this.#notifyRender();`.
       - Return.
     - Determine message:
       - Running phase: `'Relationship restructuring is still running. Stop it and discard progress?'`
       - Review phase: `'You have unapplied relationship restructure proposals. Discard them?'`
     - Call `this.#callbacks.onConfirmAction({ title: 'Discard restructure preview?', message, confirmLabel: 'Discard', busyLabel: 'Discarding...', onConfirm: () => { this.#closeRestructureModal(); this.#notifyRender(); } })`.
   - Update `handleEscape()`:
     - If `!this.#restructureState.modalOpen`, return `false`.
     - If `this.#isConfirmOpen()`, return `true` (do not close Restructure modal or drawer while `ConfirmModal` is open).
     - If `this.#restructureState.applying`, return `true`.
     - Call `this.#requestCloseRestructureModal()` and return `true`.
   - Update `renderRestructureModal()`:
     - When `!modalOpen`: if `this.#modalRoot !== null`, call `ModalLayer.unmount(this.#modalRoot, this.#restructureBackdropElement); this.#restructureBackdropElement = null;`.
     - When `modalOpen` and `this.#modalRoot !== null`: `this.#restructureBackdropElement = ModalLayer.mount(this.#modalRoot, this.#restructureBackdropElement, this.#buildRestructureModalBackdrop())`.
   - Update `#closeRestructureModal()`:
     - Replace `this.#modalRoot.replaceChildren()` with `if (this.#modalRoot !== null) { ModalLayer.unmount(this.#modalRoot, this.#restructureBackdropElement); this.#restructureBackdropElement = null; }`.
   - Update `#buildRestructureModalBackdrop()`:
     - Bind backdrop dismiss via `ModalLayer.bindBackdropDismiss(backdrop, { shouldDismiss: () => !state.applying && !this.#hasUnsavedRestructureState() && !this.#isConfirmOpen(), onDismiss: () => { this.#closeRestructureModal(); this.#notifyRender(); } })`.
     - Wire header **Close** button and footer **Cancel** button (in both Running and Review/Error phases) to `this.#requestCloseRestructureModal()`.

3. **Edit `universe/worlds/public/components/InspectorDrawer.mjs`**
   - In `#escapeHandler` (~line 1476): before checking migration modal / `relationsSubTab.handleEscape()` / `this.setOpen(false)`, add:
     ```js
     if (typeof this.#callbacks.isConfirmOpen === 'function' && this.#callbacks.isConfirmOpen()) {
       return;
     }
     ```

4. **Edit `universe/worlds/public/components/AvatarEditorModal.mjs`**
   - Import `ModalLayer` from `./ModalLayer.mjs`.
   - Add optional `isConfirmOpen = null` constructor option (`#isConfirmOpen = typeof isConfirmOpen === 'function' ? isConfirmOpen : () => false`) and `#backdropElement = null`.
   - In `#keyHandler`: ignore `Escape` when `this.#isConfirmOpen()` is `true`.
   - In `close()`: unmount via `ModalLayer.unmount(this.#modalRoot, this.#backdropElement); this.#backdropElement = null;` instead of `this.#modalRoot.replaceChildren()`.
   - In `#render()`: bind backdrop via `ModalLayer.bindBackdropDismiss(backdrop, { shouldDismiss: () => !isLocked && !this.#isConfirmOpen(), onDismiss: () => { this.close(); } })` and mount via `this.#backdropElement = ModalLayer.mount(this.#modalRoot, this.#backdropElement, backdrop)`.

5. **Edit `universe/worlds/public/app.mjs`**
   - In `new AvatarEditorModal({ ... })`: pass `isConfirmOpen: () => this.#confirmModal.isOpen()`.
   - In `new CharacterModal({ ... })`: pass:
     - `onConfirmAction: (confirmConfig) => { this.#confirmModal.open(confirmConfig); }`
     - `isConfirmOpen: () => this.#confirmModal.isOpen()`
   - In `new InspectorDrawer({ ..., callbacks: { ... } })`: pass:
     - `onConfirmAction: (confirmConfig) => { this.#confirmModal.open(confirmConfig); }`
     - `isConfirmOpen: () => this.#confirmModal.isOpen()`

6. **Tests for Task 2 (`universe/worlds/tests/ui.test.mjs`)**
   - Add adversarial tests trying to break every guard:
     1. **`CharacterModal` backdrop dismiss:** clean Edit modal closes on clean backdrop click; dirty main field blocks backdrop click (modal stays open, edits intact); dragging from inside modal onto backdrop (`mousedown` with `{ target: card }` then `click` with `{ target: backdrop }`) does NOT close even when clean.
     2. **`CharacterModal` Escape / Close / Cancel when dirty (main field, Lorebook add, Lorebook edit, Relationship add/edit):** opens `ConfirmModal` stacked over `CharacterModal`; pressing `Escape` or clicking `Cancel` on `ConfirmModal` closes ONLY `ConfirmModal` and leaves `CharacterModal` + edits intact (and leaves `InspectorDrawer` open); clicking `Discard` closes `CharacterModal` (or returns to View when opened in View and Cancel was clicked).
     3. **`CharacterModal` revert-to-original:** edit a field then revert it back -> `hasUnsavedChanges()` is `false` -> closes without confirm prompt.
     4. **`CharacterModal` delete confirmation inside Relationships:** clicking Delete on a relationship opens `ConfirmModal` on top of `CharacterModal`; clicking Cancel keeps `CharacterModal` visible in `#modal-root`.
     5. **`CharacterModal` outer Save with dirty inline sub-form (Fork 3A):**
        - Validation error on main field (e.g. empty name) shows inline error without opening `ConfirmModal` and without calling `onSave`.
        - Valid main fields + dirty Lorebook or Relationship draft opens `ConfirmModal` ("Discard open draft?" / "Save & discard"); clicking Cancel aborts save and keeps the sub-form draft; clicking "Save & discard" calls `onSave` and clears the draft.
        - When `onSave` returns `warnings` (keeping Edit mode open), the confirmed-discarded inline draft is gone (`hasUnsavedSubformChanges() === false`).
     6. **`RelationsSubTab` Restructure modal guards:**
        - Running phase: backdrop click is blocked; `Escape`, **Close**, and **Cancel** open `ConfirmModal`; Cancel keeps preview running; Discard aborts controller and closes modal.
        - Review phase with proposed pairs: backdrop click is blocked; `Escape` / **Close** / **Cancel** open `ConfirmModal`; Cancel keeps edited `draftPairs`; Discard closes modal.
        - Error phase and empty-proposal Review phase: backdrop click and `Escape` close immediately without prompting.
     7. **`Escape` isolation:** pressing `Escape` while `ConfirmModal` is open over `InspectorDrawer` or `AvatarEditorModal` closes only `ConfirmModal` and keeps `InspectorDrawer` / `AvatarEditorModal` open.

### Verification Commands (Task 2)
- `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs` -> 0 hits
- `node --test universe/worlds/tests/ui.test.mjs` -> all green
- `node --test universe/worlds/tests/builder-ui.test.mjs` -> all green
- `node --test universe/worlds/tests/library-ui.test.mjs` -> all green
- Isolated scratch-copy browser smoke check (desktop + phone) verifying stacked `ConfirmModal`, blocked dirty backdrop, auto-growing relationship textareas with no inner scrollbar, and 0 console/page errors.
