# Play-Screen Composer Overflow & Focus-Scroll Containment — Implementation Plan

Date: 2026-12-31
Design spec: `docs/superpowers/specs/2026-12-31-composer-overflow-focus-scroll-fix-design.md` (Draft 2, approved by operator 2026-12-31)
Scope: `universe/worlds` (`public/styles.css`, `public/components/ComposerBar.mjs`, `tests/ui.test.mjs`)

## Task 1: Shell/Play-Pane Containment, Composer Flex-Shrinking, Non-Scrolling Focus & Tests — Done (Commit-ready 2026-12-31, Fix Rounds 1–2 verified `0H / 0M / 0L / 0N`)

### Exact files to modify
1. `universe/worlds/public/styles.css`
2. `universe/worlds/public/components/ComposerBar.mjs`
3. `universe/worlds/tests/ui.test.mjs`

### 1. CSS changes (`universe/worlds/public/styles.css`)

- **`.app-shell` (`:493-500`):** Keep `overflow: hidden;` and add `overflow: clip;` immediately after it.
- **`.story-pane` (`:907-913`):** Add `overflow: hidden;` and `overflow: clip;`.
- **`.chat-stage` (`:1179-1185`):** Change `flex: 1 1 auto;` to `flex: 1 1 0;` (keeping `min-height: 0;` for `< 640px` and short landscape viewports).
- **`.composer-bar` (`:2172-2180`):** Keep `position: relative;` (and default `overflow: visible` so `#composer-suggestions` is never clipped) and add:
  - `flex: 0 1 auto;`
  - `min-height: 0;`
- **Direct non-panel children of `.composer-bar`** (right after `.composer-bar`):
  ```css
  .composer-bar > .phase-banner,
  .composer-bar > .inline-alert,
  .composer-bar > .composer-meta-row,
  .composer-bar > .field-group,
  .composer-bar > .composer-flashback-cue,
  .composer-bar > .composer-controls-row {
    flex: 0 0 auto;
  }
  ```
- **Expandable panels inside `.composer-bar`:**
  - `.composer-reply-options` (`:2241`): add `flex: 0 1 auto; min-height: 0; overflow-y: auto;`.
  - `.composer-reply-options-header` (`:2251`): add `flex: 0 0 auto;`.
  - `.composer-discuss-list` (`:2312`): add `flex: 1 1 auto; min-height: 0;` (keeping `max-height: clamp(88px, 18dvh, 160px); overflow-y: auto;`).
  - `.composer-discuss-input-row` (`:2354`): add `flex: 0 0 auto;`.
  - `.composer-preview` (`:2453`): add `flex: 0 1 auto; min-height: 0;` (keeping `max-height: 180px; overflow-y: auto;`).
  - `.composer-flashback-panel` (`:2522`): add `flex: 0 1 auto; min-height: 0;` (keeping `max-height: 40dvh; overflow-y: auto;` at `:2530-2534`).
- **Desktop `@media (min-width: 640px)` (`:5364-5367`):**
  - Change `.composer-flashback-panel, .composer-reply-options` from `overflow-y: visible;` to `overflow-y: auto;` (keeping `max-height: none;`).
- **Desktop tall-enough viewport guard `@media (min-width: 640px) and (min-height: 540px)`** (placed immediately after the `@media (min-width: 640px)` block):
  ```css
  @media (min-width: 640px) and (min-height: 540px) {
    .chat-stage {
      min-height: 96px;
    }
  }
  ```
- **Short landscape viewport guard `@media (min-width: 640px) and (max-height: 539px)`** (placed right alongside the guard above):
  ```css
  @media (min-width: 640px) and (max-height: 539px) {
    .composer-textarea-wrap::after,
    .composer-textarea-wrap > .composer-textarea {
      min-height: 44px;
      max-height: 24dvh;
    }
  }
  ```

### 2. JS changes (`universe/worlds/public/components/ComposerBar.mjs`)

- Add frozen static constant:
  ```js
  static #FocusOptions = Object.freeze({
    preventScroll: true,
  });
  ```
- Add shared private helper (7 callers across `ComposerBar.mjs`, tag-only JSDoc):
  ```js
  /**
   * @param {HTMLElement | null | undefined} element
   * @returns {void}
   */
  #focusElement(element) {
    if (
      element !== undefined &&
      element !== null &&
      typeof element.focus === ComposerBar.#OptionValidation.FunctionType
    ) {
      element.focus(ComposerBar.#FocusOptions);
    }
  }
  ```
- Replace all 7 `.focus(...)` blocks in `ComposerBar.mjs` with `this.#focusElement(...)`:
  1. `:586-588` (`#oocToggleButton` click -> `if (this.#oocExpanded) { this.#focusElement(this.#oocInput); }`)
  2. `:821-823` (`#discussButton` click -> `this.#focusElement(this.#discussInput);`)
  3. `:1488-1490` (`setDraftText` -> `this.#focusElement(this.#textarea);`)
  4. `:1623-1629` (`#focusTriggerOrTools` -> `this.#focusElement(focusTarget);`)
  5. `:1753-1755` (`#syncSuggestions` chip click -> `this.#focusElement(this.#textarea);`)
  6. `:2036-2038` (`#requestDiscussion` finally -> `if (succeeded) { this.#focusElement(this.#discussInput); }`)
  7. `:3061-3064` (`#renderFlashbackPanel` -> `this.#focusElement(targetFocus);`)
- In `#renderEventSuggestion` `Use` click handler (`:2486-2492`):
  - Swap lines `:2490-2491` so `this.clearEventSuggestion();` runs **before** `this.setDraftText(suggestion.text);` (the local `suggestion` reference is already captured at `:2412` and is not mutated by `clearEventSuggestion()`).
- Leave `Talk it over` `Use` click handler (`:2106-2111`) keeping `#discussPanelEl` open (Fork 1 -> Option A).

### 3. Tests that try to break the fix (`universe/worlds/tests/ui.test.mjs`)

- Update `FakeElement` (`:791-796`) to initialize `lastFocusOptions = undefined;` and accept `focus(focusOptions = undefined)` storing `this.lastFocusOptions = focusOptions;` when focused (backward-compatible with all existing tests).
- Add a focused test suite (all constants frozen, zero magic strings/numbers, no single-letter or `_` identifiers, tag-only JSDoc) covering:
  1. **CSS containment audit:**
     - `.app-shell` and `.story-pane` declare `overflow: clip;` after `overflow: hidden;`.
     - `.chat-stage` declares `flex: 1 1 0;` and `min-height: 0;`.
     - `.composer-bar` keeps `position: relative;` (no `overflow: hidden`/`overflow: auto` that would clip `#composer-suggestions`) and declares `flex: 0 1 auto;` and `min-height: 0;`.
     - Direct non-panel children of `.composer-bar` declare `flex: 0 0 auto;`.
     - `.composer-reply-options`, `.composer-flashback-panel`, `.composer-preview` declare `flex: 0 1 auto;` and `min-height: 0;`.
     - `.composer-discuss-list` declares `flex: 1 1 auto;` and `min-height: 0;`.
     - `@media (min-width: 640px)` sets `.composer-flashback-panel, .composer-reply-options` to `overflow-y: auto;` (asserts `overflow-y: visible;` is absent from that rule).
     - `@media (min-width: 640px) and (min-height: 540px)` sets `.chat-stage` `min-height: 96px;`.
     - `@media (min-width: 640px) and (max-height: 539px)` caps `.composer-textarea` to `min-height: 44px;` and `max-height: 24dvh;`.
  2. **`ComposerBar` non-scrolling focus & `Talk it over` `Use` behavior:**
     - Opening `Talk it over`, receiving a Muse reply with a multi-paragraph draft, and clicking `Use` keeps `#composer-discuss` open (does NOT add `is-hidden`), copies the draft into `#composer-text-input`, syncs `data-replicated-value`, moves caret to end, and focuses `#composer-text-input` with `{ preventScroll: true }`.
     - Opening `Talk it over`, receiving a Muse reply, toggling `OOC Nudge`, picking an `@` mention chip, and clicking `Dismiss` all pass `{ preventScroll: true }` to `focus(...)` (zero bare `undefined` focus options).
  3. **`Suggest event` `Use` clear-before-focus ordering:**
     - Spy on `#composer-text-input.focus` while clicking `#composer-event-use-btn`: assert that `#composer-event-suggestion` ALREADY has `is-hidden` at the exact instant `focus` is called, and that `focus` received `{ preventScroll: true }`.

### 4. Verification gates

- Run `.agents/skills/code-law-audit/scripts/audit-js-diff.mjs` -> `0` hits.
- Run serial test suites:
  - `node --test universe/worlds/tests/ui.test.mjs`
  - `node --test universe/worlds/tests/flashback-ui.test.mjs`
  - `node --test universe/worlds/tests/beat-regenerate-ui.test.mjs`
- Run headless Chrome multi-viewport geometry verification against a static HTML fixture linking `universe/worlds/public/styles.css` (no app/DB bootstrap) at `1856x957`, `1180x957`, `1280x720`, `640x400`, and `< 640px`, confirming `#app.scrollTop === 0`, `#app.scrollHeight === #app.clientHeight`, `#top-bar` at `y = 0`, `.composer-discuss-list` scrolling internally, `#composer-text-input` and `Send` fully inside the viewport, and `#composer-suggestions` unclipped above `#composer-bar`.
