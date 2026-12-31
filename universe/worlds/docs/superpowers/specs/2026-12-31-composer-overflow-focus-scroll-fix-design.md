# Play-Screen Composer Overflow & Focus-Scroll Containment — Design

Date: 2026-12-31 (Draft 2 — builder-check findings folded)
Scope: `universe/worlds` (`public/styles.css`, `public/components/ComposerBar.mjs`, `tests/ui.test.mjs`)
Ledger: `docs/MAJOR-TASKS-LEDGER.md` (UI & Workspace Overhaul — Play-screen composer overflow fix)

## 1. Problem & Root Cause

During live playtesting on desktop (`1856 x 957` and `1180 x 957` with DevTools open), pressing `Use` on a `Talk it over` Muse draft shifted the entire play workspace upward (`#top-bar` scrolled off-screen, `#scene-ribbon` pinned at `y = 0` over the transcript/composer, and both `#composer-bar` and `#inspector-drawer` terminated mid-viewport above a solid `--bg-canvas` void), with zero console errors and recovery only on page reload.

Four compounding defects cause this (reproduced in Chromium against `public/styles.css`):

1. **Hidden scroll container on `.app-shell` (`public/styles.css:493-500`):** `.app-shell` uses `overflow: hidden`, which still creates a CSS scroll container. Users receive no scrollbar to undo it, but browser focus-into-view scrolls `#app.app-shell` (`scrollTop > 0`), and Chromium can retain a stale offset even after the overflowing tray closes on Send.
2. **Unbounded `.composer-bar` / `.story-pane` height (`public/styles.css:907-913`, `2172-2180`, `5364-5371`):** Neither `.story-pane` nor `.composer-bar` caps or flex-shrinks tall trays, and `@media (min-width: 640px)` overrides `.composer-flashback-panel, .composer-reply-options` to `max-height: none; overflow-y: visible;` while `.composer-discuss-list` allows up to `540px`.
3. **Combined tray + auto-grown textarea exceeds viewport height on `Use`:** Per operator ruling (2026-12-31, Fork 1 -> Option A, matching `2026-12-26-muse-talk-design.md` §6.5/§9), `Talk it over` stays open on `Use`. When `setDraftText(exchange.draft)` runs `AutoGrowTextarea.sync()`, `#composer-text-input` expands up to `320px` while `#composer-discuss` stays open above it, pushing `#composer-bar` past the bottom edge of `.app-shell`.
4. **Bare `.focus()` without `{ preventScroll: true }` (`public/components/ComposerBar.mjs`):** `setDraftText()` (`:1489`) and five sibling focus sites (`:587`, `:822`, `:1628`, `:1754`, `:2037`) call `.focus()` without `{ preventScroll: true }`, triggering Chromium's ancestor scroll-into-view on `#app.app-shell`. Additionally, `Suggest event` `Use` (`:2490-2491`) calls `setDraftText()` before `clearEventSuggestion()`, expanding the textarea while the event tray is still open.

## 2. Operator Rulings

- **Fork 1 -> Option A (2026-12-31):** Keep `Talk it over` open when clicking `Use` so the player retains the Muse conversation for follow-ups. Moving `Talk it over` into its own floating desktop / openable mobile shelf is deferred to the later UI overhaul pass (recorded in `docs/MAJOR-TASKS-LEDGER.md`).

## 3. Goals & Non-Goals

Goals:
- Make it impossible for `#app.app-shell` or `#story-pane` to scroll vertically via focus or overflow (`overflow: clip` with `overflow: hidden` fallback).
- Keep `#composer-bar` bounded inside `#story-pane` so `#composer-text-input`, `Encounter`, and `Send`/`Stop` never clip off the bottom of the screen when `Talk it over` (or `Suggest my reply`, `Suggest event`, `Flashback`, or `Preview`) is open alongside a long draft.
- Preserve `#composer-suggestions` (`@` mention popup positioned `bottom: calc(100% + var(--space-1))`) completely unclipped above `#composer-bar`.
- Keep `.chat-stage` readable above `#composer-bar` on desktop even when both `Talk it over` and a full-height draft are open.
- Eliminate scroll-hijacking bare `.focus()` calls inside `ComposerBar.mjs` and align `Suggest event` `Use` clear-before-fill order with `Suggest my reply`.

Non-goals:
- Do not change `Talk it over` open/close semantics on `Use` (stays open per Fork 1 -> A).
- Do not redesign `Talk it over` into a floating/openable shelf yet (deferred to UI overhaul).
- Do not alter backend routes, persistence, `ChatView` scroll behavior, or secondary views (`BuilderView`, `LibraryView`, `CampaignEditorView`, `CharacterEditorView`).

## 4. Design Details

### 4.1 Shell & Play-Pane Containment (`public/styles.css`)

1. **Prevent shell and play-pane scroll containers:**
   - `.app-shell` (`public/styles.css:493-500`): keep `overflow: hidden;` immediately followed by `overflow: clip;` so modern browsers never construct a scroll container on `#app`.
   - `.story-pane` (`public/styles.css:907-913`): add `overflow: hidden; overflow: clip;` so nothing inside the play column can propagate overflow to `.workspace-grid` or `.app-shell`.
   - Note: `#composer-suggestions` renders inside `#story-pane` right above `#composer-bar` (over `.chat-stage`), so clipping at `.story-pane` does not clip the `@` popup.
   - Note: Secondary full-screen views (`#builder-view`, `#library-view`, `#campaign-editor-view`, `#character-editor-view`) each own their own `flex: 1 1 auto; min-height: 0; overflow-y: auto` scroll containers, and `#inspector-drawer` scrolls inside `.drawer-body` (`min-height: 0; overflow-y: auto`). None depend on `.app-shell` scrolling.

2. **Dynamic flex containment for `.chat-stage` and `.composer-bar`:**
   - `.chat-stage` (`public/styles.css:1179-1185`): change `flex: 1 1 auto;` to `flex: 1 1 0;` (keeping `min-height: 0;` on `< 640px` and short landscape viewports so tiny screens never starve the composer).
   - Under `@media (min-width: 640px) and (min-height: 540px)`: set `.chat-stage { min-height: 96px; }` so desktop always preserves a readable slice of `#chat-view` plus `#chat-scroll-bottom-btn` even when `Talk it over` and a 3-paragraph draft are both open.
   - Under `@media (min-width: 640px) and (max-height: 539px)`: override `.composer-textarea-wrap::after, .composer-textarea-wrap > .composer-textarea` to `min-height: 44px; max-height: 24dvh;` (avoiding the `180px` clamp floor of `clamp(180px, 32vh, 320px)` on short landscape phones like `640x400` or `844x390`).
   - `.composer-bar` (`public/styles.css:2172-2180`): keep `position: relative;` (required by existing CSS audit in `tests/ui.test.mjs`) and `overflow: visible` (default — required so `#composer-suggestions` at `bottom: calc(100% + var(--space-1))` is never clipped), and add `flex: 0 1 auto; min-height: 0;`.
   - Direct non-panel rows inside `.composer-bar` (`.composer-bar > .phase-banner`, `.composer-bar > .inline-alert`, `.composer-bar > .composer-meta-row`, `.composer-bar > .field-group`, `.composer-bar > .composer-flashback-cue`, `.composer-bar > .composer-controls-row`): add `flex: 0 0 auto;` so `#composer-text-input` and `Encounter`/`Send` never collapse or get pushed out of view.
   - Expandable panels inside `.composer-bar` (`.composer-flashback-panel`, `.composer-reply-options`, `.composer-preview`): add `flex: 0 1 auto; min-height: 0; overflow-y: auto;`.
   - Inside `#composer-discuss` (which uses `.composer-reply-options`):
     - `.composer-reply-options-header` and `.composer-discuss-input-row`: `flex: 0 0 auto;`.
     - `.composer-discuss-list`: `flex: 1 1 auto; min-height: 0;` (keeping its existing `overflow-y: auto` and responsive `max-height` ceilings: `clamp(88px, 18dvh, 160px)` on `< 640px`, `clamp(260px, 50vh, 540px)` on `>= 640px`).
   - Under `@media (min-width: 640px)` (`public/styles.css:5364-5367`): change `.composer-flashback-panel, .composer-reply-options` from `overflow-y: visible;` to `overflow-y: auto;` (keeping `max-height: none;`) so desktop panels use available flex height freely while shrinking and scrolling cleanly inside `#composer-bar` whenever `#composer-text-input` grows or the viewport is short (e.g., `1280 x 720`).

### 4.2 Composer Focus & Tray-Order Hygiene (`public/components/ComposerBar.mjs`)

1. **Frozen focus option constant & shared focus helper:**
   - Add `static #FocusOptions = Object.freeze({ preventScroll: true });` on `ComposerBar`.
   - Update all bare `.focus()` calls in `ComposerBar.mjs` to pass `ComposerBar.#FocusOptions` (matching existing `:3063` which already passes `{ preventScroll: true }`):
     - `:587` (`#oocInput.focus`)
     - `:822` (`#discussInput.focus` on opening/refocusing `Talk it over`)
     - `:1489` (`#textarea.focus` in `setDraftText`)
     - `:1628` (`focusTarget.focus` in `#focusTriggerOrTools`)
     - `:1754` (`#textarea.focus` on `@` suggestion chip pick)
     - `:2037` (`#discussInput.focus` after Muse discussion reply)
     - `:3063` (`targetFocus.focus` in `#renderFlashbackPanel` — reuse `ComposerBar.#FocusOptions`)
   - Extract a single small private helper `#focusElement(element)` (called by all 7 sites; no single-caller helpers) that checks `element !== undefined && element !== null && typeof element.focus === ComposerBar.#OptionValidation.FunctionType` and calls `element.focus(ComposerBar.#FocusOptions)`.
2. **`Suggest event` `Use` order (`public/components/ComposerBar.mjs:2490-2491`):**
   - Swap to `this.clearEventSuggestion();` followed by `this.setDraftText(suggestion.text);`, matching `Suggest my reply` `Use` (`:2253-2254`).

## 5. Contract Matrix

| Seam | Producer | Consumer | Persistence / migration | Templates / importers / UI | Verification |
| --- | --- | --- | --- | --- | --- |
| Shell & play-pane scroll containment (`overflow: clip`, flex shrinking of `.composer-bar` and trays) | `public/styles.css` (`.app-shell`, `.story-pane`, `.chat-stage`, `.composer-bar`, `.composer-reply-options`, `.composer-flashback-panel`, `.composer-preview`, `.composer-discuss-list`) | Browser layout/scroll engine (`index.html` `#app`, `#story-pane`, `.chat-stage`, `#composer-bar`) | None | Play screen desktop (`>= 640px`, `>= 960px`, `>= 1280px`) and mobile (`< 640px`); `@` popup `#composer-suggestions` remains unclipped | `tests/ui.test.mjs` CSS rule assertions + headless Chrome multi-viewport geometry check (`1856x957`, `1180x957`, `1280x720`, mobile) |
| Non-scrolling focus in composer (`{ preventScroll: true }`) | `ComposerBar.#focusElement` (`ComposerBar.#FocusOptions`) across all 7 focus sites | Browser `HTMLElement.prototype.focus(options)` | None | OOC toggle, `Talk it over` open/reply, `Use` (`Talk it over`, `Suggest my reply`, `Suggest event`), `@` chip insert, tray `Dismiss`, flashback focus | `tests/ui.test.mjs` recording `focus(options)` arguments on `FakeElement` across `setDraftText`, `Talk it over` `Use`/open/reply, `Suggest event` `Use`, `@` chip, `OOC`, and `Dismiss` |
| `Suggest event` `Use` tray-clear order | `ComposerBar.#renderEventSuggestion` `Use` click handler | `ComposerBar.clearEventSuggestion()` -> `ComposerBar.setDraftText()` | None | `#eventSuggestionEl` collapses before `#textarea` expands and receives focus | `tests/ui.test.mjs` verifying `#composer-event-suggestion` already has `is-hidden` at the moment `#composer-text-input.focus` runs |

## 6. Verification Plan

1. **Unit / UI tests (`tests/ui.test.mjs`):**
   - Extend `FakeElement.focus(options)` (backward-compatible default) to record `lastFocusOptions` (or log) so tests can prove `{ preventScroll: true }` is passed at every `ComposerBar` focus site.
   - Verify `Talk it over` `Use` keeps `#composer-discuss` open, copies draft text, syncs `AutoGrowTextarea`, and focuses `#composer-text-input` with `{ preventScroll: true }`.
   - Verify `Suggest event` `Use` hides `#composer-event-suggestion` before focusing `#composer-text-input` with `{ preventScroll: true }`.
   - Verify CSS rule assertions in `styles.css`: `.app-shell` and `.story-pane` declare `overflow: clip;`, `.composer-bar` keeps `position: relative` and adds `min-height: 0`, desktop `@media (min-width: 640px)` sets `.composer-reply-options` to `overflow-y: auto;` (not `overflow-y: visible;`), `@media (min-width: 640px) and (min-height: 540px)` sets `.chat-stage` to `min-height: 96px;`, and `@media (min-width: 640px) and (max-height: 539px)` caps `.composer-textarea` below the `180px` clamp floor.
   - Run full existing UI suites (`ui.test.mjs`, `flashback-ui.test.mjs`, `beat-regenerate-ui.test.mjs`) to verify zero regressions.
2. **Real-Chromium geometry verification (static HTML fixture referencing `public/styles.css`, no app/DB bootstrap):**
   - Verify across `1856x957`, `1180x957`, `1280x720`, `640x400` (short landscape), and `< 640px` that with a 6-exchange `Talk it over` panel open and a 3-paragraph draft loaded via `Use`, `#app.scrollTop === 0`, `#app.scrollHeight === #app.clientHeight`, `#top-bar` stays at `y = 0`, `.chat-stage` stays readable on desktop, `.composer-discuss-list` scrolls internally, `#composer-text-input` and `Send` stay inside the viewport, and `#composer-suggestions` renders unclipped above `#composer-bar`.

## 7. Builder-Check Notes (2026-12-31)

Fresh read-only builder-check (`flash`) verified all selectors, DOM parent-child relationships, `overflow: clip` safety across all secondary views/modals/drawers, existing CSS rule tests, all 7 `ComposerBar.mjs` `.focus()` sites, `Suggest event` clear-before-fill safety, and `FakeElement.focus` backward compatibility. Surfaced 1 Medium (short landscape viewports `>= 640px` wide and `< 540px` tall clipping composer controls under an unconditional `min-height: 96px` on `.chat-stage` + `180px` textarea clamp floor — cured above with `min-height: 540px` / `max-height: 539px` media guards), 1 Low (extreme edge-case top-clip of `#composer-suggestions` when `#scene-ribbon` is hidden and `.chat-stage` is 0px, where it would already collide with `#top-bar`), and 1 Nit (line-number citation `5364-5371` fixed above).

## 8. Fix Round 1 Amendment (operator-approved 2026-12-31)

Adversarial review of Task 1 reproduced 2 High + 1 Medium layout defects in Chrome against the full 4-group `#top-bar` and 9-button `.composer-meta-row` (plus 2 Low test gaps). Operator approved Fix Round 1:
- **Scroll wrapper inside `#composer-bar` (cures H1 & H2):** `ComposerBar` wraps the 11 in-flow children inside `<div class="composer-bar-scroll">` (`flex: 0 1 auto; min-height: 0; display: flex; flex-direction: column; gap: var(--space-2); padding: var(--space-2); overflow-y: auto;`, desktop `padding: var(--space-3)`) while `#composer-suggestions` remains a direct child of `#composer-bar` (`position: relative; flex: 0 1 auto; min-height: 0;`, no overflow clip, no padding) at `z-index: 25`. Non-panel direct children of `.composer-bar-scroll` use `flex: 0 0 auto;`. On tight viewports (`640x400`, `768x600`, or `1280x720` with `OOC Nudge` + `.inline-alert` + `Talk it over` + 3-paragraph draft), `.composer-bar-scroll` scrolls internally so `Send`, `Encounter`, `#composer-text-input`, and open trays are never hard-clipped while `#app.app-shell` stays non-scrolling.
- **Unclipped `@` suggestions popup (cures M3):** Remove `overflow: hidden; overflow: clip;` from `.story-pane` (keep `overflow: hidden; overflow: clip;` on `.app-shell`) and raise `.composer-suggestions` `z-index` from `20` to `25` so it is never clipped at `#story-pane`'s top edge or hidden behind `#top-bar` (`z-index: 20`).
- **Prevent `0px` Muse list / `18px` tray collapse (cures H1):** Set `min-height: 72px;` on `.composer-discuss-list` (hidden when `:empty`) and `min-height: 120px;` on `.composer-reply-options:not(.is-loading)` so Muse exchanges remain visible and scrollable even on `1280x720` with 520px Inspector + `OOC Nudge` + `.inline-alert`.
- **Tighten desktop `.chat-stage` floor (cures H2 at `768x600`):** Gate `.chat-stage { min-height: 96px; }` to `@media (min-width: 960px) and (min-height: 680px)` (keeping `min-height: 0` at `768x600` and `< 640px`).
- **Test hardening (folds L4 & L5):** Assert `.composer-bar` omits `overflow: clip` and `overflow: auto`, assert `@media (min-width: 640px) and (max-height: 539px)` appears *after* `@media (min-width: 640px)`, assert `.composer-bar-scroll` + `.composer-reply-options:not(.is-loading)` + `.composer-discuss-list` floor + `.composer-suggestions` `z-index: 25`, and directly assert `lastFocusOptions.preventScroll === true` on flashback validation focus (`#composer-flashback-location`).

## 9. Fix Round 2 Amendment (operator-approved 2026-12-31)

Scoped re-review of Fix Round 1 confirmed all prior High/Medium findings (`Talk it over`, zero-tray `640x400`/`768x600`, `#composer-suggestions` `z-index: 25`, `.composer-bar-scroll`) cured (`0H`), and surfaced 2 Medium + 1 foldable Low:
- **Prevent `Flashback` and `Preview` panel collapse (cures M2):** Set `min-height: 120px;` on `.composer-flashback-panel` and `min-height: 72px;` on `.composer-preview:not(.is-loading)` (keeping `.composer-preview { min-height: 0; }` for loading states), matching `.composer-reply-options:not(.is-loading)` so `.composer-bar-scroll` scrolls cleanly on `640x400` and `1280x720` stress without collapsing `Flashback` or `Preview` to `0px` inner height.
- **Test cleanup & cascade-order hardening (cures M1 & L3):** Remove the 5 stray unused `Submit`/`Form` keys added to unrelated test suites in `tests/ui.test.mjs`, compare `rules.findIndex(...)` on the two competing `.composer-textarea-wrap` media rules (instead of `stylesCss.indexOf('@media (min-width: 640px)')`), and assert the new `Flashback`/`Preview` `min-height` floors.
