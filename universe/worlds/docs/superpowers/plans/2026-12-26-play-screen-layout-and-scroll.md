# Play Screen Layout, Mobile Chrome & Chat Scroll — Implementation Plan

Date: 2026-12-26
Spec: `docs/superpowers/specs/2026-12-26-play-screen-layout-and-scroll-design.md` (Approved 2026-12-26)
Scope: `universe/worlds` (2 tasks, strictly frontend `public/` + UI tests)

---

## Execution Rules

- **One task at a time:** Implement Task 1 -> `code-law-audit` (0 hits) -> bounded serial test run -> adversarial code review (`Gemini Carbon (High)`) -> operator reviews & commits -> then Task 2.
- **No database access or inline scripts:** All automated verification runs via `NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/<file>` one file at a time.
- **Code & Screen Laws:** Zero emojis, zero inline `style=` / `.style`, zero raw hex/`rgb`/`hsl` outside `:root` / `:root[data-theme="light"]`, zero `//` prose comments, 1 top-level `export` per `.mjs` file, tag-only JSDoc (`@param` with `[optional]` brackets, `@return`/`@returns`, `@throws`), braces always, no single-letter or `_` identifiers, no unused symbols, no single-caller private helpers, strict plain-object (`Object.getPrototypeOf` + `Reflect.ownKeys`) `TypeError` validation on constructor/method option bags.

---

## Task 1 — Centered `.chat-stream`, Bubble Width Caps, Floating `Jump to bottom` & Non-Hijacking Stream Scroll

**Goal:** Fix Issue 1 (desktop bubble sprawl) and Issue 3 (floating `Jump to bottom` / `New reply` button + zero forced scroll jumps while streaming or regenerating).

### Files & Exact Changes

1. **`public/index.html`**
   - Wrap `<section id="chat-view" ...>` inside `<div class="chat-stage">` and add sibling `<button id="chat-scroll-bottom-btn" type="button" class="btn btn-secondary btn-compact chat-scroll-bottom-btn is-hidden" aria-label="Jump to bottom">Jump to bottom</button>` immediately after `#chat-view`.

2. **`public/styles.css`**
   - Replace `.chat-view` flex layout with:
     - `.chat-stage { position: relative; flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; }`
     - `.chat-view { flex: 1 1 auto; min-height: 0; overflow-y: auto; padding: var(--space-3); }`
     - `.chat-stream { display: flex; flex-direction: column; gap: var(--space-4); width: 100%; max-width: 860px; min-height: 100%; margin: 0 auto; }`
   - Base bubble widths (`< 640px`):
     - Keep `.turn-card.beat-card-player { max-width: 92%; }`, `.turn-card.beat-card-npc { max-width: 94%; }`, `.turn-card.beat-card-walkon, .turn-card.beat-card-continuation.beat-card-walkon { max-width: 94%; }`.
     - Change `.turn-card.beat-card-narrator, .turn-card.beat-card-continuation.beat-card-narrator` base `max-width` from `94%` to `100%`.
     - Keep `.turn-card.turn-card-editing { width: 100%; max-width: 100%; }` as a standalone base rule (preserving `tests/ui.test.mjs:37299`), followed by a separate high-specificity rule:
       `.turn-card.beat-card-player.turn-card-editing, .turn-card.beat-card-npc.turn-card-editing, .turn-card.beat-card-walkon.turn-card-editing, .turn-card.beat-card-continuation.beat-card-walkon.turn-card-editing, .turn-card.beat-card-narrator.turn-card-editing, .turn-card.beat-card-continuation.beat-card-narrator.turn-card-editing { width: 100%; max-width: 100%; }`.
   - Floating jump button styles (token-only, zero raw colors):
     - `.chat-scroll-bottom-btn { position: absolute; right: var(--space-3); bottom: var(--space-2); z-index: 12; border-radius: var(--radius-pill); box-shadow: var(--shadow-md); background-color: var(--bg-surface-elevated); border-color: var(--border-strong); }`
     - `.chat-scroll-bottom-btn.is-has-new { background-color: var(--accent-primary); border-color: var(--accent-primary); color: var(--accent-primary-text); }`
     - `.chat-scroll-bottom-btn.is-has-new:hover:not(:disabled) { background-color: var(--accent-primary-hover); border-color: var(--accent-primary-hover); }`
   - Inside `@media (min-width: 640px)`:
     - `.chat-view { padding: var(--space-4); }`
     - `.chat-stream { gap: 20px; }`
     - `.chat-scroll-bottom-btn { right: var(--space-4); bottom: var(--space-3); }`
     - `.turn-card.beat-card-player { max-width: min(78%, 68ch); padding: 16px 20px; }`
     - `.turn-card.beat-card-npc, .turn-card.beat-card-walkon, .turn-card.beat-card-continuation.beat-card-walkon { max-width: min(85%, 72ch); padding: 16px 20px; }`
     - `.turn-card.beat-card-narrator, .turn-card.beat-card-continuation.beat-card-narrator { max-width: min(100%, 72ch); }`
     - Repeat the full-specificity speaker editing override `{ width: 100%; max-width: 100%; }` after those speaker rules.
   - Inside `@media (min-width: 960px)`:
     - Remove `.workspace-grid.is-sidebar-collapsed .story-pane { max-width: 860px; margin: 0 auto; width: 100%; }`.

3. **`public/components/ChatView.mjs`**
   - Frozen constants for scroll indicator (`#ScrollUi`: `StreamClass: 'chat-stream'`, `ButtonClass: 'btn btn-secondary btn-compact chat-scroll-bottom-btn'`, `ButtonHiddenClass: 'btn btn-secondary btn-compact chat-scroll-bottom-btn is-hidden'`, `ButtonHasNewClass: 'btn btn-secondary btn-compact chat-scroll-bottom-btn is-has-new'`, `JumpLabel: 'Jump to bottom'`, `NewReplyLabel: 'New reply'`, `NewReplyAriaLabel: 'Jump to bottom — new reply'`, `ThresholdPx: 80`, `ReducedMotionQuery: '(prefers-reduced-motion: reduce)'`, `SmoothBehavior: 'smooth'`, `ScrollEvent: 'scroll'`).
   - Strict option validation in `constructor(options = {})` via `Object.getPrototypeOf(options)` (`Object.prototype` or `null`) + `Reflect.ownKeys(options)` rejecting symbol or unknown keys with `TypeError`. Allowed keys: existing 13 keys + `scrollBottomButton` + `windowRef`. Validate `scrollBottomButton` (`null` or non-array object) and `windowRef` (`null` or non-array object) with `TypeError`.
   - New private fields: `#streamElement = null`, `#scrollBottomButton = null`, `#windowRef = null`, `#hasUnreadBelow = false`, `#smoothScrollTargetTop = null`, `#lastSmoothScrollTop = 0`, `#containerScrollHandler = null`, `#scrollBottomClickHandler = null`.
   - Attach `#containerScrollHandler` (`'scroll'` on `#container`) and `#scrollBottomClickHandler` (`'click'` on `#scrollBottomButton`) when `#scrollBottomButton !== null`; remove both in `destroy()`.
   - Add public `isLightboxOpen()` returning `this.#lightboxOverlay !== null`.
   - Route all 3 `render()` exits (`!this.#hasCampaign`, empty turns + `openingSceneImages`, populated turns + streaming) through one shared `.chat-stream` container (`#renderStreamNodes(nodes)` called by all 3 paths -> `>= 2` callers, zero single-caller private helpers) storing `this.#streamElement`.
   - In `appendStreamDelta()`, append incremental Ensemble continuation cards into `this.#streamElement ?? this.#container` (instead of `this.#container` directly).
   - Add `#distanceFromBottom()` (called from both `#containerScrollHandler` and `#syncScrollBottomButton`), `#applyHiddenScrollButtonState()` (called from `scrollToBottom` and `#syncScrollBottomButton`), `#syncScrollBottomButton({ markUnreadIfAway = false } = {})`, public `syncScrollIndicator()`, and public `scrollToBottom(options = {})` (strict plain-object check for `['smooth']`, boolean `smooth` check, `prefers-reduced-motion` check, `#smoothScrollTargetTop` / `#lastSmoothScrollTop` tracking during smooth scroll so frame-1 scroll events never blink the button back on, immediate cancellation when user scrolls upward or arrives within `80px`).
   - Scroll contract across all methods:
     - `setCampaignActive(hasCampaign)`: clears `#smoothScrollTargetTop = null`, `#hasUnreadBelow = false`, renders, calls `#syncScrollBottomButton()`.
     - `setTurnsPage(...)`: clears `#smoothScrollTargetTop = null`, renders, calls `this.scrollToBottom({ smooth: false })`.
     - `prependTurnsPage(...)`: clears `#smoothScrollTargetTop = null`, keeps existing height-delta scroll preservation, calls `#syncScrollBottomButton()`.
     - `startStreaming(options)`: if `options.regenerating === true`, calls `#renderPreservingScroll()` and `#syncScrollBottomButton({ markUnreadIfAway: true })`; otherwise renders and calls `this.scrollToBottom({ smooth: false })` once.
     - `appendStreamDelta(deltaPacket)`: **never** scrolls; calls `#syncScrollBottomButton({ markUnreadIfAway: true })`.
     - `resetStreamFromBeat(beatIndex)`: calls `#renderPreservingScroll()` (never scrolls to bottom) and `#syncScrollBottomButton({ markUnreadIfAway: true })`.
     - `commitStream(...)`: calls `#renderPreservingScroll()` (never scrolls to bottom) and `#syncScrollBottomButton({ markUnreadIfAway: true })`.
     - `startBeatRegenerating`, `updateBeatRegeneratingPhase`, `appendBeatRegeneratingDelta`, `resetBeatRegenerating`, `commitBeatRegenerating`: keep scroll preservation / in-place updates and call `#syncScrollBottomButton({ markUnreadIfAway: true })`; `clearBeatRegenerating()` calls `#syncScrollBottomButton()`.
     - `clearStreaming()`, `replaceTurn()`, `removeLastTurns()`, `appendSceneImage()`, `updateSceneImage()`, `removeSceneImage()`: call `#syncScrollBottomButton()`.
     - `scrollToTurn(turnId, options)`: clears `#smoothScrollTargetTop = null`, calls `scrollIntoView`, then calls `#syncScrollBottomButton()`.

4. **`public/app.mjs`**
   - Query `#chat-scroll-bottom-btn` (null-safe) and pass `scrollBottomButton` and `windowRef: this.#windowRef` into `new ChatView(...)`.
   - Call `this.#chatView.syncScrollIndicator()` inside `#resizeListener` alongside `this.#syncInspectorLayout()`.

5. **`tests/ui.test.mjs`**
   - Extend `FakeElement` with `this.clientHeight = 0;` and `scrollTo(scrollOptions)` (recording `{ top, behavior }` into `this.scrollLog` and updating `this.scrollTop` when `behavior !== 'smooth'`, or recording without jumping so tests can step intermediate `'scroll'` events deterministically).
   - Add `['button', 'chat-scroll-bottom-btn']` to `createRootShell()`.
   - Add `.chat-stage`, `.chat-stream`, `.chat-scroll-bottom-btn`, `.chat-scroll-bottom-btn.is-has-new` to the static CSS rule audit; verify `.turn-card.beat-card-player` uses `min(78%, 68ch)` and `.turn-card.beat-card-narrator` uses `min(100%, 72ch)` under `@media (min-width: 640px)`.
   - Add breaking tests:
     1. All 3 `ChatView.render()` states (no campaign, empty campaign + opening scene image, populated turns + Ensemble streaming continuation) mount inside `.chat-stream`.
     2. `ChatView` constructor and `scrollToBottom` reject non-plain objects, symbol keys, unknown keys, and bad `smooth` types with `TypeError`.
     3. Floating `Jump to bottom` button stays hidden when non-overflowing or within `80px` of bottom, appears when scrolled up `> 80px`, hides on scroll back within `80px`.
     4. Zero forced scroll jumps: `appendStreamDelta`, `resetStreamFromBeat`, `commitStream`, `startStreaming({ regenerating: true })`, and `appendBeatRegeneratingDelta` keep `scrollTop` unchanged when overflowing and switch the visible button to `New reply` (`is-has-new`), while `setTurnsPage` and `startStreaming({ regenerating: false })` jump once to bottom.
     5. Smooth-scroll click suppresses intermediate downward `'scroll'` frames (zero flicker), cancels and re-shows button if user scrolls upward mid-animation, clears on arrival, and falls back to instant assignment when `windowRef.matchMedia('(prefers-reduced-motion: reduce)').matches === true`.
     6. `destroy()` removes both `'scroll'` and `'click'` listeners; `isLightboxOpen()` reflects lightbox open/close state.

### Verification (Task 1)
- `node .agents/skills/code-law-audit/scripts/audit-js-diff.mjs` -> `0` hits.
- Serial test runs (`NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test <file>`):
  - `tests/ui.test.mjs` (`638/638`)
  - `tests/flashback-ui.test.mjs` (`13/13`)
  - `tests/beat-regenerate-ui.test.mjs` (`4/4`)
- Adversarial code review (`Gemini Carbon (High)`, 2026-12-26): `1H/1M/2L/1N` verified.
- **Task 1 Fix Round 1 (Done — committed `af33245`, 2026-12-26):**
  1. **(High)** Guarded `ChatView.scrollToBottom({ smooth: true })` against `distanceFromBottom() === 0`; cleared `#smoothScrollTargetTop` + settle timer on `#renderPreservingScroll()`, `'scrollend'`, settle timeout (`1000ms`, `.unref?.()`), and `destroy()`.
  2. **(Medium)** Called `this.#chatView?.syncScrollIndicator()` in `WorldsApp.#syncInspectorLayout()`; switched `ChatView.setSceneContext`, `setCharacters`, `Edit`/`Cancel`, `Thoughts`, and scene-image `Prompt` paths to `#renderPreservingScroll()`.
  3. **(Low, code-law)** Removed unused `TurnFourId` and moved `'auto'`/`'smooth'` literals in `FakeElement.scrollTo` into `FakeDomConstants` (`tests/ui.test.mjs`).
  4. **(Low + Nit, folded)** Initialized `#scrollBottomButton` hidden in `ChatView` constructor; added tests for `WorldsApp` wiring + desktop sidebar toggle, per-mutation `IsHasNew`, arrival/`scrollend`/mid-smooth-render un-wedge, `distanceFromBottom === 0`, and Solo-mode non-hijacking scroll.
  - **Verification:** `code-law-audit` `0` hits across 3 files; `tests/ui.test.mjs` `640/640`, `tests/flashback-ui.test.mjs` `13/13`, `tests/beat-regenerate-ui.test.mjs` `4/4`; `Gemini Carbon (High)` scoped re-review clean (`0H/0M/0L/0N`).

---

## Task 2 — Collapsible `< 640px` Mobile Chrome (Top Bar, Scene Ribbon, Composer Bar) & Real-Browser Verification

**Goal:** Fix Issue 2 (Samsung Galaxy A55 `360 x 800` crushing `#chat-view` to ~14px) by collapsing secondary top-bar, scene-ribbon, and composer controls cleanly on `< 640px` while preserving `>= 640px` desktop layout, immediate loading states, and mobile navigation (`Back to Play` in Library/Builder).

### Files & Exact Changes

1. **`public/index.html`**
   - Restructure `<header id="top-bar" class="top-bar">` into:
     - `.top-bar-group.top-bar-campaign` (`brand-mark`, `campaign-icon-badge`, `#campaign-select`)
     - `<div id="top-bar-menu" class="top-bar-menu">` holding `.top-bar-group.top-bar-campaign-actions` (`#load-more-campaigns-btn`, `#new-campaign-btn`, `#campaign-builder-btn`, `#library-view-btn`, `#edit-campaign-btn`) and `.top-bar-group.top-bar-status-actions` (`#theme-toggle-btn`, `#spend-badge`, `#sync-badge`, `#sync-save-btn`)
     - `.top-bar-group.top-bar-primary-actions` (`#top-bar-menu-btn` `Menu`, `#top-bar-back-btn` `Back to Play` `.is-hidden`, `#inspector-toggle-btn` with `#findings-badge`).

2. **`public/styles.css`**
   - **Top bar:** Replace unused `.top-bar-status`; apply `< 640px` 1-row layout (`.brand-mark` hidden `< 480px`, `.top-bar-campaign` `flex: 1 1 0; min-width: 0; flex-wrap: nowrap;`, `.top-bar-primary-actions` `flex-wrap: nowrap;`, `.top-bar-menu` hidden until `.top-bar.is-mobile-menu-open` with `max-height: 45dvh; overflow-y: auto;`, `.top-bar.is-secondary-view #inspector-toggle-btn { display: none; }`) and `@media (min-width: 640px)` desktop layout (`justify-content: flex-end`, `.top-bar-menu { display: contents; }`, `.top-bar-menu-btn, .top-bar-back-btn { display: none; }`, `.top-bar.is-secondary-view #inspector-toggle-btn { display: inline-flex; }`, `.top-bar-campaign { order: 1; flex-wrap: nowrap; }`, `.top-bar-campaign-actions { order: 2; flex: 1 1 auto; }`, `.top-bar-status-actions { order: 3; flex: 0 1 auto; justify-content: flex-end; }`, `.top-bar-primary-actions { order: 4; flex: 0 0 auto; }`).
   - **Scene ribbon:** Move `.scene-ribbon-actions` above `@media (min-width: 640px)`; add `.scene-ribbon-toggle-btn` and `.scene-ribbon-show-btn` to `min-height: 36px` and `@media (pointer: coarse) { min-height: 44px; }`; add `< 640px` compact 1-line rules (`.scene-ribbon { padding: var(--space-1) var(--space-2); }`, `:not(.is-mobile-expanded)` `flex-wrap: nowrap`, `.scene-ribbon-headline` block ellipsis, hiding `.scene-ribbon-conditions`, `.scene-ribbon-secondary-actions`, and `.scene-ribbon-details`; `.is-mobile-expanded` restores `display: contents` on `.scene-ribbon-headline` and displays `.scene-ribbon-secondary-actions` and `.scene-ribbon-details` with `max-height: 36dvh; overflow-y: auto;`); restore full desktop inline layout and hide `.scene-ribbon-toggle-btn` at `@media (min-width: 640px)`.
   - **Composer bar:** Edit existing `.composer-bar` rule in place (`styles.css:1731`, preserving `position: relative` on the first `.composer-bar` rule) for `< 640px` (`padding: var(--space-2)`), hide `.composer-meta-row` until `.composer-bar.is-mobile-tools-open` (`max-height: 34dvh; overflow-y: auto;`), style `.composer-tools-btn` (`display: inline-flex; margin-right: auto;`) and `.composer-tools-badge` (`width: 8px; height: 8px; border-radius: var(--radius-pill); background-color: var(--accent-primary);`), set `< 640px` resting textarea `min-height: 44px; max-height: clamp(110px, 24dvh, 180px);`, cap `.composer-flashback-panel, .composer-reply-options` at `max-height: 40dvh; overflow-y: auto;`, and `.composer-discuss-list` at `max-height: clamp(88px, 18dvh, 160px);`. Restore desktop rules and hide `.composer-tools-btn` at `@media (min-width: 640px)`.

3. **`public/components/SceneRibbon.mjs`**
   - Strict plain-object + `Reflect.ownKeys` validation in `constructor(options = {})` rejecting unknown/symbol keys with `TypeError`; add optional `onMobileExpandedChange = null`.
   - Track `#mobileExpanded = false`, `#activeCampaignId = null`, `#lastRenderFingerprint = null`, `#toggleButton = null`.
   - In `setState(state)`: reset `#mobileExpanded = false` when campaign ID changes or clears; skip `render()` when state fingerprint is unchanged (protecting focus and `.scene-ribbon-details.scrollTop` from the 10s health poll).
   - Add public `setMobileExpanded(expanded)` that updates `#container` class and `#toggleButton` `aria-expanded` / label (`Details` / `Hide`) in place without `replaceChildren` and without invoking `onMobileExpandedChange`.
   - In `render()`: wrap badge/location/time in `.scene-ribbon-headline`; put `.scene-ribbon-secondary-actions` (`Show scene`, `Edit scene`), then `#scene-ribbon-end-flashback-btn`, then `#scene-ribbon-toggle-btn` inside `.scene-ribbon-actions`; wrap `.scene-ribbon-presence` inside `#scene-ribbon-details` (`.scene-ribbon-details`). Clicking `#scene-ribbon-toggle-btn` flips `#mobileExpanded` via `setMobileExpanded(!this.#mobileExpanded)` and calls `onMobileExpandedChange?.(this.#mobileExpanded)`.

4. **`public/components/ComposerBar.mjs`**
   - Add `'onMobileToolsOpenChange'` to `#OptionValidation.AllowedKeys` (validated `null` or `function`).
   - Track `#mobileToolsOpen = false` and `#previewVisible = false`; reset `#mobileToolsOpen = false` in `setCampaignActive(false)`, `setStreaming(true)`, and on campaign change in `setFlashbackContext(...)`.
   - Give `metaRow` `id="composer-meta-row"`. Add `#toolsToggleButton` (`#composer-tools-btn`) + empty-text `#composer-tools-badge` inside `.composer-button-row` before `#encounterButton` and `#sendButton`.
   - Add public `setMobileToolsOpen(open)` (updates class + `aria-expanded` without invoking `onMobileToolsOpenChange`). Clicking `#toolsToggleButton` toggles `#mobileToolsOpen` and invokes `onMobileToolsOpenChange?.(this.#mobileToolsOpen)`.
   - In `#updateControls()`: disable `#toolsToggleButton` via `this.#isInputBlocked()`, compute `hasActiveToolState` gated by `this.#campaignActive` across `#oocExpanded`, `#oocInput.value`, `#includeMeInput.checked`, `#flashbackOpen`, `#replyOptionsLoading`, `#replyOptions.length`, `#eventSuggestionLoading`, `#eventSuggestion`, `#discussOpen`, and `#previewVisible`, toggle `.is-active` / badge `.is-hidden` / `aria-label`. Ensure `#updateControls()` runs on `#oocToggleButton` click, `#oocInput` `input`, `#includeMeInput` `change`, `#previewButton` start/finish/error, `#hidePreview()`, `resetContinueOptions()`, and `clearOocNudge()`.
   - Collapse `#mobileToolsOpen = false` (notifying `onMobileToolsOpenChange?.(false)`) when any meta-row action button (`OOC Nudge`, `Flashback`, `Preview`, `Go on...`, `Suggest my reply`, `Suggest event`, `Talk it over`) executes.
   - In `#renderReplyOptions()` and `#renderEventSuggestion()`: when loading with empty result, unhide the tray with `.composer-reply-options.is-loading`, heading, status (`Drafting...` / `Thinking...`), and `Dismiss` button so collapsing `#composer-meta-row` never hides the loading indicator.

5. **`public/app.mjs`**
   - Query `#top-bar`, `#top-bar-menu`, `#top-bar-menu-btn`, `#top-bar-back-btn` (null-safe).
   - Add `#mobileMenuOpen = false` and `#mobileMenuKeydownListener = null`, plus `#setMobileMenuOpen(open, { restoreFocus = false } = {})` that attaches/removes `#mobileMenuKeydownListener` dynamically ONLY while `#mobileMenuOpen === true` (and cleans up in `destroy()`), enforces `Escape` guard (`event.defaultPrevented || (this.#modalRoot?.children.length ?? 0) > 0 || this.#inspectorDrawer.isOpen() || this.#chatView.isLightboxOpen()`), closes SceneRibbon details & ComposerBar tools on open, and calls `this.#chatView.syncScrollIndicator()` on both open and close.
   - Wire `onMobileExpandedChange` on `SceneRibbon` (closing mobile menu & composer tools when opened, calling `syncScrollIndicator()` on both open and close) and `onMobileToolsOpenChange` on `ComposerBar` (closing mobile menu & scene ribbon when opened, calling `syncScrollIndicator()` on both open and close).
   - In `#renderTopBar()`: toggle `.is-secondary-view` on `#top-bar` and show/hide `#top-bar-back-btn` when `!isPlayView` (click returns to Play view and closes mobile menu).
   - Auto-close `#mobileMenuOpen` (`{ restoreFocus: false }`) on `#new-campaign-btn`, `#campaign-builder-btn`, `#library-view-btn`, `#edit-campaign-btn`, `#inspector-toggle-btn`, `#approval-banner-review`, and `#campaignSelect` change.

6. **`tests/ui.test.mjs`**
   - Update `createRootShell()` with `#top-bar`, `#top-bar-menu`, `#top-bar-menu-btn`, `#top-bar-back-btn`.
   - Extend static CSS audit with `.top-bar-menu-btn`, `.top-bar-back-btn`, `.top-bar-menu`, `.scene-ribbon-toggle-btn`, `.scene-ribbon-details`, `.composer-tools-btn`, `.composer-tools-badge`.
   - Add breaking tests:
     1. `SceneRibbon`: unknown option `TypeError`, toggle `Details`/`Hide` + `aria-expanded`, campaign-switch reset, no-op `setState` preserves DOM node identity & `.scene-ribbon-details.scrollTop`, flashback `End flashback` remains visible and desktop rightmost.
     2. `ComposerBar`: unknown option `TypeError`, `Tools` toggle + `aria-expanded`, empty-text `#composer-tools-badge` reflects OOC / `Include me` / Preview / Flashback / Reply / Event / Discuss and clears when campaign inactive, clicking a meta-row button auto-collapses `#mobileToolsOpen`, `Suggest my reply` & `Suggest event` immediately unhide `.is-loading` trays with `Dismiss`, `setStreaming(true)` collapses tools and disables button.
     3. `WorldsApp`: `#top-bar-menu-btn` toggles `.is-mobile-menu-open`, attaches `keydown` listener only while open (`getDocumentListenerCount('keydown') === 0` closed, `1` open, `0` after `Escape` or `destroy()`), `Escape` does not close menu when modal/drawer/lightbox is open, `#top-bar-back-btn` shows in Library & Builder and returns to Play, mutual exclusion closes sibling mobile trays and calls `syncScrollIndicator()` on both open and close.

### Verification (Task 2)
- `node .agents/skills/code-law-audit/scripts/audit-js-diff.mjs` -> `0` hits across 4 files.
- Serial test runs:
  - `tests/ui.test.mjs` (`643/643`)
  - `tests/flashback-ui.test.mjs` (`13/13`)
  - `tests/beat-regenerate-ui.test.mjs` (`4/4`)
  - `tests/library-ui.test.mjs` (`15/15`)
  - `tests/builder-ui.test.mjs` (`25/25`)
- Adversarial code review (`Gemini Carbon (High)`, 2026-12-26): `2H/3M/3L/1N` verified.
- **Task 2 Fix Round 1 (Done 2026-12-26; scoped re-review `Gemini Carbon (High)`: `0H/1M/1L/0N` — 8/9 cured):**
  1. **(High 1)** Added `max-width: 100%` / `flex-shrink: 1` on expanded `.scene-ribbon-actions` (`styles.css`).
  2. **(High 2)** Kept `#top-bar-back-btn` enabled during turn streaming and called `this.#setMobileMenuOpen(false)` inside `#enterWorkspaceView` (`app.mjs`).
  3. **(Medium 3)** Matched `(0,3,0)` specificity in `@media (min-width: 640px)` for `.top-bar.is-mobile-menu-open .top-bar-menu` and `.scene-ribbon.is-mobile-expanded .scene-ribbon-secondary-actions`, and auto-closed `#mobileMenuOpen` in `#resizeListener` when `innerWidth >= 640`.
  4. **(Medium 4)** Added `BtnSecondaryCompactLoading` + `'Thinking...'` to `Story event` -> `Another` while loading and `#focusTriggerOrTools(triggerBtn)` fallback on all 5 `Dismiss` buttons (`ComposerBar.mjs`).
  5. **(Medium 5 — reopened in Fix Round 2)** `justify-content: flex-start` left-aligned Row 2 `Inspector` at `726–1069px`.
  6. **(Low 6–8 + Nit 9)** Fixed `.field-control.campaign-select` padding, collapsed flashback badge margin, `SceneRibbon` effective-presence fingerprint & `campaign: null` reset, `ComposerBar.setStreaming(true)` `#collapseMobileTools()`, `createRootShell` constants, and regression/mutation tests (`code-law-audit` `0` hits; `ui` `643/643`, `flashback-ui` `13/13`, `beat-regenerate-ui` `4/4`, `library-ui` `15/15`, `builder-ui` `25/25`).
- **Task 2 Fix Round 2 (Done / Commit-ready 2026-12-26):**
  1. **(Medium)** Restored `@media (min-width: 640px)` `.top-bar { justify-content: flex-end; }` and added `.top-bar-campaign { margin-right: auto; }` (`styles.css`), updating the matching CSS assertions in `tests/ui.test.mjs`.
  2. **(Low, code-law)** Removed orphaned `FakeDomConstants.BadgeTag` and added tag-only JSDoc to all 4 inline `windowRef` methods in `MobileChromeSuite` (`tests/ui.test.mjs`).
  - **Verification:** `code-law-audit` `0` hits across 4 files; `tests/ui.test.mjs` `643/643`, `tests/flashback-ui.test.mjs` `13/13`, `tests/beat-regenerate-ui.test.mjs` `4/4`, `tests/library-ui.test.mjs` `15/15`, `tests/builder-ui.test.mjs` `25/25`; `Gemini Carbon (High)` scoped re-review clean (`0H/0M/0L/0N`). Live scratch-server browser smoke check skipped (`src/config.mjs` has no DB-path env override without banned inline bootstrap); ready for operator visual check at `1920 x 1080`, `960 x 800`, and Galaxy A55 `360 x 800`.
