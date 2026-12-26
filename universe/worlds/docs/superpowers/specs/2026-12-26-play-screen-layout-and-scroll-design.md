# Play Screen Layout, Mobile Chrome & Chat Scroll — Design Specification

Date: 2026-12-26
Scope: `universe/worlds` (Play screen desktop reading column, `< 640px` phone chrome, and chat jump-to-bottom / non-hijacking stream scroll)
Status: Approved (2026-12-26; builder-check complete: 4 High / 6 Medium / 2 Low / 1 Nit cured)

---

## 1. Problem Statement

Live playtesting on desktop and mobile (`Samsung Galaxy A55`, `360 x 800`, and `393 x 852` previously logged in `docs/MAJOR-TASKS-LEDGER.md` on 2026-12-20) surfaced three primary chat display defects:

1. **Sprawling desktop text bubbles:** `.story-pane` only caps its width (`max-width: 860px`) when `.is-sidebar-collapsed` is set (`public/styles.css:5203`). With the Inspector open on wide monitors, `.story-pane` fills the entire `minmax(0, 1fr)` track and bubbles use pure percentages (`78%` player, `85%` NPC/walk-on/narrator) with no character or pixel cap (the 2026-12-13 spec's `72ch` narrator cap was never applied). Lines stretch across the screen and become tiring to read.
2. **Messages crushed invisible on Galaxy A55 (`360 x 800`):** `.app-shell` locks to `height: 100dvh; overflow: hidden;` while the three stacked chrome bars wrap onto 12–13 rows (`top-bar` 4 rows ~216px, `scene-ribbon` 5 rows ~210px, `composer-bar` 8 buttons wrapping onto 4 rows + 76px textarea + Encounter/Send ~360px = ~786px of 800px), crushing `#chat-view` to ~14px (~1 clipped line) and clipping the bottom action buttons.
3. **No jump-to-bottom control & forced scroll jumps while streaming:** `ChatView` has no clickable "Jump to bottom" button when reading earlier turns, and `appendStreamDelta`, `resetStreamFromBeat`, and `commitStream` unconditionally force `scrollTop = scrollHeight`, yanking the reader away from the top of a long streaming reply.

---

## 2. Locked Brainstorm Decisions (2026-12-26)

| Fork | Decision |
|---|---|
| Fork 1: Desktop Reading Width | **Option A:** Center the transcript column inside `#chat-view` (`max-width: 860px`, centered) and cap bubbles inside it (`min(78%, 68ch)` player, `min(85%, 72ch)` NPC/walk-on, `min(100%, 72ch)` narrator). Keep top bar, scene ribbon, composer, and chat scrollbar full-width of `.story-pane` consistently whether Inspector is open or collapsed. |
| Fork 2: Phone / A55 (`< 640px`) Layout | **Option A:** Collapsible mobile chrome on `< 640px` while leaving `>= 640px` desktop/tablet untouched: 1-row top bar + `Menu` tray (with visible `Back to Play` action when in Builder or Library), 1-row scene ribbon + `Details` expand toggle (keeping flashback badge and `End flashback` visible), and compact composer with `Tools` toggle for the 8 meta buttons + `44px` resting auto-grow textarea. Target resting chrome ~214–219px (~581–586px / ~73% left for `#chat-view` on `360 x 800`). |
| Fork 3: Jump-to-Bottom & Stream Scroll | **Option A + Operator No-Forced-Jump Streaming Rule:** Floating `Jump to bottom` / `New reply` button pinned bottom-right of the chat viewport (hidden within `80px` of bottom). Never force-scroll to the bottom during `appendStreamDelta`, `resetStreamFromBeat`, `commitStream`, single-beat regeneration, or full regeneration (`startStreaming({ regenerating: true })`); scroll once only on campaign load (`setTurnsPage`) and on sending a new turn (`startStreaming({ regenerating: false })`), then let the user scroll at their own pace and click the floating button whenever ready. |

Inherited rulings preserved verbatim:
- **2026-12-13 Playtest Reading UI:** Zeta-purple right-aligned Player bubbles, left-aligned Cast NPC `avatarToken` cards, dashed Walk-on cards, borderless Narrator prose, sticky Scene Ribbon, collapsible desktop Inspector sidebar.
- **2026-12-21 Flashback Composer Controls:** Active flashback badge and `End flashback` button remain unmissable in the Scene Ribbon even when collapsed on mobile.
- **2026-12-26 Muse Talk Task 3:** `AutoGrowTextarea` powers the composer textarea and Muse question input; `Send` remains the rightmost primary action.
- **Root Screen & Code Laws:** Phone-first, every server round-trip shows an immediate loading state, zero inline `style=` / `.style`, zero raw colors outside `:root` / `:root[data-theme="light"]`, zero emojis, `min-height: 44px` touch targets on `pointer: coarse`, `:focus-visible` rings, `prefers-reduced-motion`, 1 top-level `export` per `.mjs` file, strict `TypeError` on unknown constructor/option keys (`Object.getPrototypeOf` + `Reflect.ownKeys`), no single-caller private helpers.

---

## 3. Non-Goals

- Removing the top-bar `New` button or replacing `CampaignModal` with the Campaigns page (owned by Wave 2C Stage 1 `docs/superpowers/plans/2026-12-20-campaigns-page-builder-editing.md`).
- Direct Book Editing (`RP #17`) or Inspector tab redesign.
- Backend API, SQLite schema, or TurnEngine changes (this task is strictly frontend `public/` + UI tests).
- Changing `>= 640px` desktop top bar, scene ribbon, or composer button layout (beyond removing the `max-width: 860px` sidebar-collapsed clamp on `.story-pane` in favor of centering `.chat-stream` inside `#chat-view`).

---

## 4. Producer -> Consumer -> State -> UI -> Verification Matrix

| Seam | Producer | Consumer | Ephemeral UI State | Templates / CSS / DOM | Verification |
|---|---|---|---|---|---|
| Centered reading column & bubble caps | `ChatView.render()` wraps all 3 render paths (no campaign, empty campaign + `openingSceneImages`, populated turns) in `<div class="chat-stream">`; `appendStreamDelta()` appends continuation cards into `#streamElement` | Browser layout engine inside `#chat-view` scroll box | `ChatView.#streamElement` (rebuilt on `render()`) | `.chat-view` scroll host; `.chat-stream` centered `max-width: 860px`; `@media (min-width: 640px)` bubble caps (`min(78%, 68ch)`, `min(85%, 72ch)` including `.beat-card-continuation.beat-card-walkon`, `min(100%, 72ch)`); standalone `.turn-card.turn-card-editing` plus full-specificity speaker editing override; remove `.workspace-grid.is-sidebar-collapsed .story-pane` `max-width: 860px` | `tests/ui.test.mjs`, `tests/flashback-ui.test.mjs`, `tests/beat-regenerate-ui.test.mjs`; browser check at `1920x1080` (Inspector open + collapsed) and `360x800` |
| Mobile top bar (`< 640px`) | `#top-bar-menu-btn` click, `#top-bar-back-btn` click, `Escape` key (only while open), view/campaign/Inspector/approval-banner actions in `WorldsApp` | `WorldsApp.#setMobileMenuOpen(open, { restoreFocus })` and `WorldsApp.#renderTopBar()` | `WorldsApp.#mobileMenuOpen` (boolean, default `false`), `#mobileMenuKeydownListener` (attached only while `#mobileMenuOpen === true`, removed on close and `destroy()`) | `index.html` adds `#top-bar-menu` wrapper + `#top-bar-menu-btn` + `#top-bar-back-btn` inside `.top-bar-primary-actions`; `< 640px` hides `#top-bar-menu` unless `.top-bar.is-mobile-menu-open`, shows `#top-bar-back-btn` and hides disabled `#inspector-toggle-btn` when `!isPlayView`; `>= 640px` sets `.top-bar-menu { display: contents; }`, hides `#top-bar-menu-btn` and `#top-bar-back-btn`, replaces `.top-bar-status`, uses `justify-content: flex-end` so `Inspector` never strands on the left edge | `tests/ui.test.mjs` toggle, `aria-expanded`, `Back to Play` in Library/Builder on `< 640px`, `Escape` guard against modals/drawer/lightbox without breaking `getDocumentListenerCount('keydown')`, auto-close on nav/approval/Inspector; browser check at `360x800`, `960x800`, and `1440x900` |
| Mobile scene ribbon (`< 640px`) | `#scene-ribbon-toggle-btn` click, `SceneRibbon.setMobileExpanded(open)`, campaign ID change in `SceneRibbon.setState` | `SceneRibbon` in-place class/ARIA sync + state-fingerprinted `render()` + optional `onMobileExpandedChange` callback to `WorldsApp` | `SceneRibbon.#mobileExpanded` (boolean, default `false`), `#activeCampaignId`, `#lastRenderFingerprint` (prevents 10s health-poll `replaceChildren` from wiping focus or `.scene-ribbon-details.scrollTop`) | `.scene-ribbon-top` compact 1-line summary (`.scene-ribbon-headline` block ellipsis when collapsed, `display: contents` when expanded or `>= 640px`); `.scene-ribbon-actions` moved before `@media (min-width: 640px)` in order `[.scene-ribbon-secondary-actions, #scene-ribbon-end-flashback-btn, #scene-ribbon-toggle-btn]`; `#scene-ribbon-details` hidden on `< 640px` unless `.scene-ribbon.is-mobile-expanded`; `.scene-ribbon-toggle-btn` & `.scene-ribbon-show-btn` join `36px` / `pointer: coarse` `44px` rules | `tests/ui.test.mjs` + `tests/flashback-ui.test.mjs` expand/collapse, `aria-expanded`, campaign-switch reset, no-op `setState` focus/scroll preservation, flashback End button always visible and desktop rightmost; browser check at `360x800` |
| Mobile composer chrome (`< 640px`) | `#composer-tools-btn` click, `ComposerBar.setMobileToolsOpen(open)`, meta-row button clicks, `setStreaming(true)`, `setCampaignActive(false)`, campaign switch | `ComposerBar.#updateControls()`, `#renderReplyOptions()`, `#renderEventSuggestion()`, optional `onMobileToolsOpenChange` callback to `WorldsApp` | `ComposerBar.#mobileToolsOpen` (boolean, default `false`; auto-closes on tool trigger, `setStreaming(true)`, `setCampaignActive(false)`, or campaign switch) | `#composer-tools-btn` left of `Encounter`/`Send` in `.composer-button-row` with empty-text CSS dot `#composer-tools-badge` gated by `#campaignActive`; `#composer-meta-row` hidden on `< 640px` unless `.composer-bar.is-mobile-tools-open`; `#replyOptionsEl` & `#eventSuggestionEl` unhide with `.is-loading` (`Drafting...`/`Thinking...` + `Dismiss`) while fetching so closing `#composer-meta-row` never hides the loading state; `< 640px` resting textarea `min-height: 44px`, `.composer-discuss-list` `clamp(88px, 18dvh, 160px)` | `tests/ui.test.mjs` + `tests/flashback-ui.test.mjs` toggle, `aria-expanded`, empty-text dot badge across every state transition, visible loading trays for Reply/Event suggestions, auto-collapse on tool pick and streaming, `this.#isInputBlocked()` disabled check; browser check at `360x800` |
| Floating `Jump to bottom` & non-hijacking stream scroll | `#chat-view` `scroll` events, `#chat-scroll-bottom-btn` click, `ChatView` mutations (`setTurnsPage`, `prependTurnsPage`, `startStreaming`, `appendStreamDelta`, `resetStreamFromBeat`, `commitStream`, `clearStreaming`, `startBeatRegenerating`, `updateBeatRegeneratingPhase`, `appendBeatRegeneratingDelta`, `resetBeatRegenerating`, `clearBeatRegenerating`, `commitBeatRegenerating`, `replaceTurn`, `removeLastTurns`, `appendSceneImage`, `updateSceneImage`, `removeSceneImage`, `scrollToTurn`, `setCampaignActive`), window `resize`, mobile tray open & close | `ChatView.#syncScrollBottomButton({ markUnreadIfAway })`, `ChatView.scrollToBottom(options)`, `ChatView.syncScrollIndicator()` | `ChatView.#hasUnreadBelow`, `#smoothScrollTargetTop`, `#lastSmoothScrollTop`, `#containerScrollHandler`, `#scrollBottomClickHandler` (removed in `destroy()`) | `index.html` wraps `#chat-view` + `#chat-scroll-bottom-btn` inside `<div class="chat-stage">`; `.chat-scroll-bottom-btn` pinned bottom-right with `.is-hidden` and `.is-has-new` token states; smooth-scroll target tracking prevents 1-frame button flicker; `prefers-reduced-motion` instant scroll | `tests/ui.test.mjs`: scrolled-up visibility, `New reply` label, smooth-scroll intermediate-event suppression + upward-scroll cancellation + reduced-motion instant scroll, zero forced `scrollTop` jumps during `appendStreamDelta`/`resetStreamFromBeat`/`commitStream`/`startStreaming({ regenerating: true })`/beat regen, `destroy()` listener removal; browser check on real streaming turn |

---

## 5. Detailed Design

### 5.1 Desktop Reading Column & Bubble Width Caps (`ChatView.mjs`, `styles.css`)

1. **Inner `.chat-stream` rail (`ChatView.mjs`):**
   - Route all three `ChatView.render()` exit paths (no active campaign, empty campaign + `openingSceneImages`, populated turns + streaming state) through a single `.chat-stream` wrapper (`const streamEl = this.#documentRef.createElement('div'); streamEl.className = 'chat-stream'; streamEl.append(...nodes); this.#streamElement = streamEl; this.#container.replaceChildren(streamEl);`).
   - When `appendStreamDelta()` appends a new Ensemble continuation card incrementally (without full re-render), append to `this.#streamElement ?? this.#container` so streamed cards stay aligned inside the `860px` column.
   - `.chat-stream` carries `min-height: 100%` so `.empty-state { margin: auto 0; }` stays vertically centered in an empty campaign.

2. **CSS sizing & alignment (`styles.css`):**
   - Base (`< 640px`):
     ```css
     .chat-stage {
       position: relative;
       flex: 1 1 auto;
       min-height: 0;
       display: flex;
       flex-direction: column;
     }

     .chat-view {
       flex: 1 1 auto;
       min-height: 0;
       overflow-y: auto;
       padding: var(--space-3);
     }

     .chat-stream {
       display: flex;
       flex-direction: column;
       gap: var(--space-4);
       width: 100%;
       max-width: 860px;
       min-height: 100%;
       margin: 0 auto;
     }
     ```
   - Base mobile bubble widths (`< 640px`):
     - `.turn-card.beat-card-player`: `max-width: 92%;`
     - `.turn-card.beat-card-npc`, `.turn-card.beat-card-walkon`, `.turn-card.beat-card-continuation.beat-card-walkon`: `max-width: 94%;`
     - `.turn-card.beat-card-narrator`, `.turn-card.beat-card-continuation.beat-card-narrator`: `max-width: 100%;`
     - Keep `.turn-card.turn-card-editing { width: 100%; max-width: 100%; }` as a standalone base rule (preserving `tests/ui.test.mjs:37299`), followed by a separate high-specificity speaker editing rule covering `.turn-card.beat-card-player.turn-card-editing`, `.turn-card.beat-card-npc.turn-card-editing`, `.turn-card.beat-card-walkon.turn-card-editing`, `.turn-card.beat-card-continuation.beat-card-walkon.turn-card-editing`, `.turn-card.beat-card-narrator.turn-card-editing`, `.turn-card.beat-card-continuation.beat-card-narrator.turn-card-editing { width: 100%; max-width: 100%; }`.
   - `@media (min-width: 640px)`:
     - `.chat-view`: `padding: var(--space-4);`
     - `.chat-stream`: `gap: 20px;`
     - `.turn-card.beat-card-player`: `max-width: min(78%, 68ch); padding: 16px 20px;`
     - `.turn-card.beat-card-npc`, `.turn-card.beat-card-walkon`, `.turn-card.beat-card-continuation.beat-card-walkon`: `max-width: min(85%, 72ch); padding: 16px 20px;`
     - `.turn-card.beat-card-narrator`, `.turn-card.beat-card-continuation.beat-card-narrator`: `max-width: min(100%, 72ch);`
     - Repeat the speaker editing override rule after those rules inside `@media (min-width: 640px)` so editing always spans the full `860px` column.
   - `@media (min-width: 960px)`:
     - Remove `.workspace-grid.is-sidebar-collapsed .story-pane { max-width: 860px; margin: 0 auto; width: 100%; }`. `.story-pane` fills the grid track consistently whether Inspector is open or collapsed; `.chat-stream` centers the transcript column identically in both states.

### 5.2 Collapsible Mobile Chrome (`< 640px`)

#### 5.2.1 Top Bar (`public/index.html`, `public/app.mjs`, `public/styles.css`)

- **HTML structure (`public/index.html`):**
  ```html
  <header id="top-bar" class="top-bar">
    <div class="top-bar-group top-bar-campaign">
      <span class="brand-mark">Worlds</span>
      <label class="sr-only" for="campaign-select">Campaign</label>
      <img id="campaign-icon-badge" class="campaign-icon-badge" src="/favicon.svg" alt="" width="24" height="24" aria-hidden="true">
      <select id="campaign-select" class="field-control campaign-select" aria-label="Active campaign"></select>
    </div>
    <div id="top-bar-menu" class="top-bar-menu">
      <div class="top-bar-group top-bar-campaign-actions">
        <button id="load-more-campaigns-btn" type="button" class="btn btn-secondary btn-compact is-hidden">Load more</button>
        <button id="new-campaign-btn" type="button" class="btn btn-secondary btn-compact">New</button>
        <button id="campaign-builder-btn" type="button" class="btn btn-secondary btn-compact" aria-pressed="false">Builder</button>
        <button id="library-view-btn" type="button" class="btn btn-secondary btn-compact" aria-pressed="false">Library</button>
        <button id="edit-campaign-btn" type="button" class="btn btn-secondary btn-compact" disabled>Edit</button>
      </div>
      <div class="top-bar-group top-bar-status-actions">
        <button id="theme-toggle-btn" type="button" class="btn btn-secondary btn-compact" aria-label="Switch color theme">Light</button>
        <span id="spend-badge" class="status-pill" title="Today UTC spend">$0.00</span>
        <span id="sync-badge" class="status-pill">Local only</span>
        <button id="sync-save-btn" type="button" class="btn btn-secondary btn-compact">Save to Cloud</button>
      </div>
    </div>
    <div class="top-bar-group top-bar-primary-actions">
      <button id="top-bar-menu-btn" type="button" class="btn btn-secondary btn-compact top-bar-menu-btn" aria-controls="top-bar-menu" aria-expanded="false">Menu</button>
      <button id="top-bar-back-btn" type="button" class="btn btn-primary btn-compact top-bar-back-btn is-hidden">Back to Play</button>
      <button id="inspector-toggle-btn" type="button" class="btn btn-primary btn-compact" aria-controls="inspector-drawer" aria-expanded="false">
        <span>Inspector</span>
        <span id="findings-badge" class="count-badge is-hidden">0</span>
      </button>
    </div>
  </header>
  ```
- **Responsive CSS (replacing the now-unused `.top-bar-status` selector):**
  - `< 640px` (base):
    - `.top-bar`: `padding: var(--space-1) var(--space-2); gap: var(--space-1);`
    - `.brand-mark`: `display: none;` below `480px`, restored at `@media (min-width: 480px)` so `#campaign-select` keeps readable width on `360px` screens.
    - `.top-bar-campaign`: `order: 1; flex: 1 1 0; min-width: 0; flex-wrap: nowrap; gap: var(--space-1);`
    - `.campaign-select`: `flex: 1 1 0; min-width: 0; max-width: none; padding: var(--space-1) var(--space-2);`
    - `.top-bar-primary-actions`: `order: 2; flex: 0 0 auto; flex-wrap: nowrap; gap: var(--space-1);`
    - `.top-bar-primary-actions .btn-compact`: `padding: 0 var(--space-2);` (keeps `min-height: 44px` touch target).
    - `.top-bar-menu`: `order: 3; flex: 1 0 100%; display: none; flex-direction: column; gap: var(--space-2); padding-top: var(--space-2); border-top: 1px solid var(--border-subtle); max-height: 45dvh; overflow-y: auto;`
    - `.top-bar.is-mobile-menu-open .top-bar-menu`: `display: flex;`
    - `.top-bar.is-secondary-view #inspector-toggle-btn`: `display: none;` (hides the disabled Inspector button on `< 640px` while in Builder/Library so `#top-bar-back-btn` fits cleanly on Row 1).
  - `@media (min-width: 640px)`:
    - `.top-bar`: `padding: var(--space-2) var(--space-3); gap: var(--space-2); justify-content: flex-end;`
    - `.top-bar-menu-btn`, `.top-bar-back-btn`: `display: none;`
    - `.top-bar.is-secondary-view #inspector-toggle-btn`: `display: inline-flex;`
    - `.top-bar-menu`: `display: contents;`
    - `.top-bar-campaign`: `order: 1; flex: 0 1 auto; flex-wrap: nowrap; gap: var(--space-2);`
    - `.campaign-select`: `flex: 1 1 160px; min-width: 140px; max-width: 280px; padding: var(--space-2) var(--space-3);`
    - `.top-bar-campaign-actions`: `order: 2; flex: 1 1 auto;`
    - `.top-bar-status-actions`: `order: 3; flex: 0 1 auto; justify-content: flex-end;`
    - `.top-bar-primary-actions`: `order: 4; flex: 0 0 auto;`
    - `.top-bar-primary-actions .btn-compact`: `padding: 0 var(--space-3);`
- **Behavior (`public/app.mjs`):**
  - Query `#top-bar`, `#top-bar-menu`, `#top-bar-menu-btn`, and `#top-bar-back-btn` (null-safe for minimal test shells).
  - Track `#mobileMenuOpen = false` and `#mobileMenuKeydownListener = null`.
  - `#setMobileMenuOpen(open, { restoreFocus = false } = {})`:
    - Updates `#mobileMenuOpen`, toggles `is-mobile-menu-open` on `#top-bar`, updates `aria-expanded` on `#top-bar-menu-btn`.
    - Attaches `#mobileMenuKeydownListener` to `#documentRef` **only while `#mobileMenuOpen === true`** and removes it immediately on close and in `destroy()` (zero baseline `keydown` listener overhead, preserving all `getDocumentListenerCount('keydown') === 1` modal tests).
    - When opening: closes mobile `SceneRibbon` details (`setMobileExpanded(false)`) and `ComposerBar` tools (`setMobileToolsOpen(false)`).
    - On **both** open and close: calls `this.#chatView.syncScrollIndicator()`.
    - When `restoreFocus === true`: focuses `#top-bar-menu-btn`.
  - `Escape` handler in `#mobileMenuKeydownListener`:
    - Ignores non-`Escape` keys and returns immediately if `event.defaultPrevented || (this.#modalRoot?.children.length ?? 0) > 0 || this.#inspectorDrawer.isOpen() || this.#chatView.isLightboxOpen()`.
    - Otherwise calls `event.preventDefault()` and `this.#setMobileMenuOpen(false, { restoreFocus: true })`.
  - `#renderTopBar()`: toggles `.is-secondary-view` on `#top-bar` and unhides `#top-bar-back-btn` when `!isPlayView` (clicking `#top-bar-back-btn` closes mobile menu and returns to Play view via the existing workspace-view switch).
  - Auto-close `#mobileMenuOpen` (`{ restoreFocus: false }`) when clicking `#new-campaign-btn`, `#campaign-builder-btn`, `#library-view-btn`, `#edit-campaign-btn`, `#inspector-toggle-btn`, `#approval-banner-review`, or switching campaign (`#campaignSelect` change).

#### 5.2.2 Scene Ribbon (`public/components/SceneRibbon.mjs`, `public/styles.css`)

- **Constructor & state (`SceneRibbon.mjs`):**
  - Validate constructor `options` with `Object.getPrototypeOf(options)` + `Reflect.ownKeys(options)` rejecting non-plain objects, symbol keys, and unknown keys with `TypeError`. Allowed keys: `container`, `documentRef`, `avatarUrlBuilder`, `onShowScene`, `onEditScene`, `onEndFlashback`, `onOpenCharacterSheet`, `onOpenWalkOns`, `onMobileExpandedChange`.
  - Track `#mobileExpanded = false`, `#activeCampaignId = null`, `#lastRenderFingerprint = null`, `#toggleButton = null`.
  - In `setState(state)`:
    - If active campaign ID changed (or became `null`), reset `#mobileExpanded = false`.
    - Compute a deterministic JSON fingerprint of rendered state (`campaignId`, `sceneState`, `characters` rendered fields, `encounterNpcs` rendered fields, `endingFlashback`, `busy`); if identical to `#lastRenderFingerprint`, skip `render()` so the 10-second `#refreshHealth()` poll never tears down `#scene-ribbon` DOM, drops keyboard focus, or resets `.scene-ribbon-details.scrollTop`.
  - Add public `setMobileExpanded(expanded)`:
    - Updates `#mobileExpanded = Boolean(expanded)` and updates `#container`'s `is-mobile-expanded` class and `#toggleButton`'s `aria-expanded` / text (`Details` vs `Hide`) **in place** without calling `replaceChildren` and without firing `onMobileExpandedChange` (avoids recursion during mutual exclusion).
    - Clicking `#scene-ribbon-toggle-btn` toggles `#mobileExpanded` via `setMobileExpanded(!this.#mobileExpanded)` and notifies `this.#onMobileExpandedChange?.(this.#mobileExpanded)`.
- **DOM layout (`SceneRibbon.render()`):**
  - Root `#scene-ribbon` classes: `scene-ribbon` + optional `scene-ribbon-flashback` + optional `is-mobile-expanded`.
  - `.scene-ribbon-top`:
    - `.scene-ribbon-summary`:
      - `.scene-ribbon-headline`: contains optional `.scene-ribbon-flashback-badge`, `.scene-ribbon-location`, and `.scene-ribbon-time` (with a compact separator space between location and time when collapsed).
      - `.scene-ribbon-conditions`: contains optional flashback mode chip + `Public`/`Private`, `BusyLevel`, `Setting` chips.
    - `.scene-ribbon-actions` (preserving desktop button order: `Show scene`, `Edit scene`, `End flashback`):
      - `.scene-ribbon-secondary-actions`: wraps `#scene-ribbon-show-scene-btn` and `#scene-ribbon-edit-btn`.
      - `#scene-ribbon-end-flashback-btn` (when in flashback — always visible on both mobile and desktop, rightmost on desktop).
      - `#scene-ribbon-toggle-btn` (`type="button"`, `class="btn btn-ghost btn-compact scene-ribbon-toggle-btn"`, `aria-controls="scene-ribbon-details"`, `aria-expanded="${String(this.#mobileExpanded)}"`, label `Details` when collapsed / `Hide` when expanded; hidden on `>= 640px`).
  - `#scene-ribbon-details` (`.scene-ribbon-details`): wraps `.scene-ribbon-presence` (`Here` + `Remote` cast/walk-on chips).
- **Responsive CSS (`styles.css`):**
  - Move `.scene-ribbon-actions` above `@media (min-width: 640px)` so cascade order never clobbers responsive overrides.
  - Add `.scene-ribbon-toggle-btn` and `.scene-ribbon-show-btn` to `.scene-ribbon-edit-btn`'s `min-height: 36px` rule and `@media (pointer: coarse)` `min-height: 44px` rule.
  - `< 640px` (base):
    - `.scene-ribbon`: `padding: var(--space-1) var(--space-2);`
    - `.scene-ribbon:not(.is-mobile-expanded) .scene-ribbon-top`: `flex-wrap: nowrap;`
    - `.scene-ribbon:not(.is-mobile-expanded) .scene-ribbon-summary`: `flex: 1 1 0; min-width: 0; flex-wrap: nowrap; gap: var(--space-1);`
    - `.scene-ribbon:not(.is-mobile-expanded) .scene-ribbon-headline`: `display: block; flex: 1 1 0; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;`
    - `.scene-ribbon:not(.is-mobile-expanded) .scene-ribbon-location`: `margin-right: var(--space-1);`
    - `.scene-ribbon:not(.is-mobile-expanded) .scene-ribbon-conditions`: `display: none;`
    - `.scene-ribbon:not(.is-mobile-expanded) .scene-ribbon-secondary-actions`: `display: none;`
    - `.scene-ribbon:not(.is-mobile-expanded) .scene-ribbon-details`: `display: none;`
    - `.scene-ribbon.is-mobile-expanded .scene-ribbon-headline`: `display: contents;`
    - `.scene-ribbon.is-mobile-expanded .scene-ribbon-secondary-actions`: `display: inline-flex; flex-wrap: wrap; gap: var(--space-1);`
    - `.scene-ribbon.is-mobile-expanded .scene-ribbon-details`: `display: block; max-height: 36dvh; overflow-y: auto;`
  - `@media (min-width: 640px)`:
    - `.scene-ribbon`: `padding: var(--space-2) var(--space-3);`
    - `.scene-ribbon:not(.is-mobile-expanded) .scene-ribbon-top`: `flex-wrap: wrap;`
    - `.scene-ribbon:not(.is-mobile-expanded) .scene-ribbon-summary`: `flex: 1 1 auto; flex-wrap: wrap; gap: var(--space-2);`
    - `.scene-ribbon:not(.is-mobile-expanded) .scene-ribbon-headline`: `display: contents;`
    - `.scene-ribbon:not(.is-mobile-expanded) .scene-ribbon-location`: `margin-right: 0;`
    - `.scene-ribbon:not(.is-mobile-expanded) .scene-ribbon-conditions`: `display: inline-flex;`
    - `.scene-ribbon:not(.is-mobile-expanded) .scene-ribbon-secondary-actions`, `.scene-ribbon-secondary-actions`: `display: contents;`
    - `.scene-ribbon:not(.is-mobile-expanded) .scene-ribbon-details`, `.scene-ribbon.is-mobile-expanded .scene-ribbon-details`: `display: block; max-height: none; overflow-y: visible;`
    - `.scene-ribbon-toggle-btn`: `display: none;`

#### 5.2.3 Composer Bar (`public/components/ComposerBar.mjs`, `public/styles.css`)

- **Constructor & state (`ComposerBar.mjs`):**
  - Add optional `onMobileToolsOpenChange = null` to `ComposerBar.#OptionValidation.AllowedKeys` (validated as `null` or `function`).
  - Track `#mobileToolsOpen = false`. Reset `#mobileToolsOpen = false` in `setCampaignActive(false)`, `setStreaming(true)`, and when `campaignChanged` in `setFlashbackContext(...)`.
  - Add public `setMobileToolsOpen(open)`:
    - Updates `#mobileToolsOpen = Boolean(open)`, toggles `is-mobile-tools-open` on `#container`, updates `aria-expanded` on `#composer-tools-btn` (does **not** fire `onMobileToolsOpenChange`; only user click on `#composer-tools-btn` fires `onMobileToolsOpenChange`).
- **DOM layout & state sync (`ComposerBar.mjs`):**
  - Give `metaRow` `id="composer-meta-row"`.
  - Create `#toolsToggleButton` (`id="composer-tools-btn"`, `type="button"`, `class="btn btn-secondary btn-compact composer-tools-btn"`, `aria-controls="composer-meta-row"`, `aria-expanded="false"`) with text `Tools` and an empty-text CSS token dot `<span id="composer-tools-badge" class="composer-tools-badge is-hidden" aria-hidden="true"></span>` (keeps `#composer-tools-btn.textContent === 'Tools'` clean and carries accessible `aria-label="Tools (active options)"` when active).
  - Place `#toolsToggleButton` inside `.composer-button-row` before `#encounterButton` and `#sendButton` (`margin-right: auto` on `< 640px` keeps `Tools` left and `Encounter`/`Send` rightmost).
  - `#toolsToggleButton.disabled = this.#isInputBlocked()`.
  - In `#updateControls()`, compute `hasActiveToolState`:
    ```js
    const hasActiveToolState =
      this.#campaignActive &&
      (this.#oocExpanded ||
        this.#oocInput.value.trim().length > 0 ||
        this.#includeMeInput.checked === true ||
        this.#flashbackOpen ||
        this.#replyOptionsLoading ||
        this.#replyOptions.length > 0 ||
        this.#eventSuggestionLoading ||
        this.#eventSuggestion !== null ||
        this.#discussOpen ||
        this.#previewVisible);
    ```
    Toggle `.is-active` on `#toolsToggleButton`, toggle `.is-hidden` on `#composer-tools-badge`, and update `#toolsToggleButton` `aria-label` (`'Tools (active options)'` vs `'Tools'`).
  - Ensure `#updateControls()` runs on `#oocToggleButton` click, `#oocInput` `input`, `#includeMeInput` `change`, `#previewButton` start/finish/error, `#hidePreview()`, `resetContinueOptions()`, and `clearOocNudge()` so `#composer-tools-badge` never goes stale.
  - Clicking `OOC Nudge`, `Flashback`, `Preview`, `Go on...`, `Suggest my reply`, `Suggest event`, or `Talk it over` sets `#mobileToolsOpen = false` and notifies `onMobileToolsOpenChange?.(false)` so the 8-button toolbar tucks away immediately on `< 640px`.
  - **Immediate loading state for `Suggest my reply` & `Suggest event` (Screen Law):**
    - In `#renderReplyOptions()`, when `#replyOptionsLoading === true && #replyOptions.length === 0`, unhide `#replyOptionsEl` with `.composer-reply-options.is-loading` showing heading `My reply ideas`, status text `Drafting...`, and `Dismiss` button (canceling the request cleanly).
    - In `#renderEventSuggestion()`, when `#eventSuggestionLoading === true && #eventSuggestion === null`, unhide `#eventSuggestionEl` with `.composer-reply-options.is-loading` showing heading `Story event`, status text `Thinking...`, and `Dismiss` button.
    - This guarantees an immediate visible loading state even after `#composer-meta-row` auto-collapses on `< 640px`.
- **Responsive CSS (`styles.css`):**
  - Edit the existing `.composer-bar` rule in place (`styles.css:1731` — keeping `position: relative` on the first `.composer-bar` rule so `tests/ui.test.mjs:1848` passes):
    - `< 640px` (base):
      - `.composer-bar`: `padding: var(--space-2); gap: var(--space-2);`
      - `.composer-meta-row`: `display: none; max-height: 34dvh; overflow-y: auto;`
      - `.composer-bar.is-mobile-tools-open .composer-meta-row`: `display: flex;`
      - `.composer-tools-btn`: `display: inline-flex; margin-right: auto;`
      - `.composer-tools-badge`: `width: 8px; height: 8px; border-radius: var(--radius-pill); background-color: var(--accent-primary); flex: 0 0 auto;`
      - `.composer-textarea-wrap::after, .composer-textarea-wrap > .composer-textarea`: `min-height: 44px; max-height: clamp(110px, 24dvh, 180px);`
      - `.composer-flashback-panel, .composer-reply-options`: `max-height: 40dvh; overflow-y: auto;`
      - `.composer-discuss-list`: `max-height: clamp(88px, 18dvh, 160px);` (prevents nested double scrollbars inside `#composer-discuss` on `360 x 800`).
    - `@media (min-width: 640px)`:
      - `.composer-bar`: `padding: var(--space-3);`
      - `.composer-meta-row`: `display: flex; max-height: none; overflow-y: visible;`
      - `.composer-tools-btn`: `display: none;`
      - `.composer-textarea-wrap::after, .composer-textarea-wrap > .composer-textarea`: `min-height: 76px; max-height: clamp(180px, 32vh, 320px);`
      - `.composer-flashback-panel, .composer-reply-options`: `max-height: none; overflow-y: visible;`
      - `.composer-discuss-list`: `max-height: clamp(260px, 50vh, 540px);`

#### 5.2.4 Mobile Resting Height Budget (`360 x 800`, Samsung Galaxy A55)

- `.top-bar` (1 row): `44px` control + `8px` vertical padding + `1px` border = **`~53px`**
- `.scene-ribbon` (1 row): `44px` touch toggle (or `36px` fine pointer) + `8px` padding + `1px` border = **`~45–53px`**
- `.composer-bar` (resting): `8px` top pad + `44px` textarea + `8px` gap + `44px` button row + `8px` bottom pad + `1px` border = **`~113px`**
- **Total resting chrome:** **`~211–219px`**
- **Visible `#chat-view` height:** **`~581–589px` (~73% of the 800px viewport)** — up from `~14px`.

### 5.3 Floating "Jump to bottom" Button & Non-Hijacking Stream Scroll (`index.html`, `ChatView.mjs`, `app.mjs`, `styles.css`)

1. **DOM (`public/index.html`):**
   ```html
   <div class="chat-stage">
     <section id="chat-view" class="chat-view" aria-label="Story transcript"></section>
     <button id="chat-scroll-bottom-btn" type="button" class="btn btn-secondary btn-compact chat-scroll-bottom-btn is-hidden" aria-label="Jump to bottom">Jump to bottom</button>
   </div>
   ```

2. **`ChatView` options, validation & helpers (`public/components/ChatView.mjs`):**
   - Validate constructor `options` with explicit `Object.getPrototypeOf(options)` (`Object.prototype` or `null`) + `Reflect.ownKeys(options)` check throwing `TypeError` on non-plain objects, symbol keys, or unknown keys. Allowed keys: all existing keys (`container`, `documentRef`, `onLoadEarlier`, `onRegenerate`, `onRegenerateBeat`, `onSaveEdit`, `onRequestDelete`, `avatarUrlBuilder`, `onOpenCharacterSheet`, `sceneImageUrlBuilder`, `onRegenerateSceneImage`, `onDeleteSceneImage`, `highlightDurationMs`) plus new optional `scrollBottomButton = null`, `windowRef = null`.
   - Validate `scrollBottomButton` (`null` or non-array object) and `windowRef` (`null` or non-array object) with `TypeError`.
   - Add public `isLightboxOpen()` returning `this.#lightboxOverlay !== null` (used by `WorldsApp`'s mobile menu `Escape` guard).
   - Attach `#containerScrollHandler` (`'scroll'` on `#container`) and `#scrollBottomClickHandler` (`'click'` on `#scrollBottomButton`) when `#scrollBottomButton !== null`. Remove both in `destroy()`.

3. **Smooth-scroll suppression & indicator contract (`ChatView.mjs`):**
   - Threshold constant: `ChatView.#ScrollBottomThresholdPx = 80`.
   - Private state: `#hasUnreadBelow = false`, `#smoothScrollTargetTop = null`, `#lastSmoothScrollTop = 0`.
   - `#distanceFromBottom()` (called by both `#containerScrollHandler` and `#syncScrollBottomButton`, so zero single-caller private helpers):
     - Reads `scrollHeight`, `scrollTop`, `clientHeight` from `this.#container`.
     - Returns `0` if any is non-finite, `clientHeight <= 0`, or `scrollHeight <= clientHeight`.
     - Returns `Math.max(0, scrollHeight - scrollTop - clientHeight)`.
   - `#containerScrollHandler`:
     - If `this.#smoothScrollTargetTop !== null`:
       - Reads `currentTop = Number(this.#container.scrollTop ?? 0)` and `clientHeight = Number(this.#container.clientHeight ?? 0)`.
       - Arrived or aborted when `this.#distanceFromBottom() <= ChatView.#ScrollBottomThresholdPx`, or `(this.#smoothScrollTargetTop - currentTop - clientHeight) <= ChatView.#ScrollBottomThresholdPx`, or `currentTop < this.#lastSmoothScrollTop` (user manually scrolled upward).
       - If not yet arrived and still moving downward: updates `this.#lastSmoothScrollTop = currentTop` and returns early (keeps `#scrollBottomButton` hidden throughout the smooth animation — zero 1-frame flicker).
       - Otherwise clears `this.#smoothScrollTargetTop = null` and falls through to `this.#syncScrollBottomButton()`.
     - Calls `this.#syncScrollBottomButton()`.
   - `#syncScrollBottomButton({ markUnreadIfAway = false } = {})`:
     - If `#scrollBottomButton === null`, returns.
     - If `!this.#hasCampaign`, clears `#hasUnreadBelow = false` and `#smoothScrollTargetTop = null`, applies hidden classes/default label, and returns.
     - If `#smoothScrollTargetTop !== null`: if `markUnreadIfAway` is true and distance exceeds threshold, tracks `#hasUnreadBelow = true`, but keeps the button hidden until the in-flight smooth scroll settles or cancels.
     - Computes `away = this.#distanceFromBottom() > ChatView.#ScrollBottomThresholdPx`.
     - If `!away`: clears `#hasUnreadBelow = false`, hides button (`is-hidden`), removes `is-has-new`, resets `textContent = 'Jump to bottom'` and `aria-label = 'Jump to bottom'`.
     - If `away`:
       - If `markUnreadIfAway`, sets `#hasUnreadBelow = true`.
       - Shows button (removes `is-hidden`).
       - If `#hasUnreadBelow`: adds `is-has-new`, sets `textContent = 'New reply'`, `aria-label = 'Jump to bottom — new reply'`.
       - Else: removes `is-has-new`, sets `textContent = 'Jump to bottom'`, `aria-label = 'Jump to bottom'`.
   - Public `syncScrollIndicator()`: calls `this.#syncScrollBottomButton()` (called by `WorldsApp` on window `resize` and on **both** open and close of all three mobile trays).
   - Public `scrollToBottom(options = {})`:
     - Validates `options` as plain object with allowed key `['smooth']` (`TypeError` on unknown/symbol keys or non-boolean `smooth`).
     - Clears `#hasUnreadBelow = false`.
     - Computes `targetTop = Number(this.#container.scrollHeight ?? 0)`.
     - Checks `prefersReducedMotion = this.#windowRef?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches === true`.
     - If `smooth === true && !prefersReducedMotion && typeof this.#container.scrollTo === 'function'`:
       - Sets `this.#smoothScrollTargetTop = targetTop` and `this.#lastSmoothScrollTop = Number(this.#container.scrollTop ?? 0)`.
       - Calls `this.#container.scrollTo({ top: targetTop, behavior: 'smooth' })`.
     - Else:
       - Sets `this.#smoothScrollTargetTop = null`.
       - If `typeof this.#container.scrollHeight === 'number'`, sets `this.#container.scrollTop = this.#container.scrollHeight`.
     - Immediately hides `#scrollBottomButton` (`is-hidden`, removes `is-has-new`, resets label to `'Jump to bottom'`).

4. **Exact scroll contract per `ChatView` method (zero forced jumps while streaming):**
   - `setCampaignActive(hasCampaign)`: clears `#smoothScrollTargetTop = null` and `#hasUnreadBelow = false`, renders, calls `#syncScrollBottomButton()`.
   - `setTurnsPage(...)`: clears `#smoothScrollTargetTop = null`, renders, calls `this.scrollToBottom({ smooth: false })` (initial load / campaign switch starts at latest turn).
   - `prependTurnsPage(...)`: clears `#smoothScrollTargetTop = null`, keeps existing scroll-offset compensation (`previousTop + (nextHeight - previousHeight)`), then calls `#syncScrollBottomButton()`.
   - `startStreaming(options)`:
     - If `options.regenerating === true`: calls `#renderPreservingScroll()` (no jump!) and `#syncScrollBottomButton({ markUnreadIfAway: true })`.
     - If `options.regenerating !== true` (new user turn / Encounter / Go on): renders and calls `this.scrollToBottom({ smooth: false })` **once** so the newly sent turn and `"Replying..."` card come into view.
   - `appendStreamDelta(deltaPacket)`: **never** scrolls! Updates/appends the streamed beat DOM and calls `#syncScrollBottomButton({ markUnreadIfAway: true })`.
   - `resetStreamFromBeat(beatIndex)`: calls `#renderPreservingScroll()` (never scrolls to bottom), then `#syncScrollBottomButton({ markUnreadIfAway: true })`.
   - `commitStream({ userTurn, assistantTurn })`: calls `#renderPreservingScroll()` (never scrolls to bottom), then `#syncScrollBottomButton({ markUnreadIfAway: true })`.
   - Single-beat regeneration (`startBeatRegenerating`, `updateBeatRegeneratingPhase`, `appendBeatRegeneratingDelta`, `resetBeatRegenerating`, `commitBeatRegenerating`): keep `#renderPreservingScroll()` / in-place updates and call `#syncScrollBottomButton({ markUnreadIfAway: true })`; `clearBeatRegenerating()` calls `#syncScrollBottomButton()`.
   - `clearStreaming()`, `replaceTurn()`, `removeLastTurns()`, `appendSceneImage()`, `updateSceneImage()`, `removeSceneImage()`: preserve scroll and call `#syncScrollBottomButton()`.
   - `scrollToTurn(turnId, options)`: clears `#smoothScrollTargetTop = null`, calls `scrollIntoView`, then calls `#syncScrollBottomButton()`.

5. **Floating button CSS (`styles.css`):**
   ```css
   .chat-scroll-bottom-btn {
     position: absolute;
     right: var(--space-3);
     bottom: var(--space-2);
     z-index: 12;
     border-radius: var(--radius-pill);
     box-shadow: var(--shadow-md);
     background-color: var(--bg-surface-elevated);
     border-color: var(--border-strong);
   }

   .chat-scroll-bottom-btn.is-has-new {
     background-color: var(--accent-primary);
     border-color: var(--accent-primary);
     color: var(--accent-primary-text);
   }

   .chat-scroll-bottom-btn.is-has-new:hover:not(:disabled) {
     background-color: var(--accent-primary-hover);
     border-color: var(--accent-primary-hover);
   }
   ```
   - On `@media (min-width: 640px)`: `right: var(--space-4); bottom: var(--space-3);`.
   - Uses only existing CSS tokens (`--bg-surface-elevated`, `--border-strong`, `--accent-primary`, `--accent-primary-hover`, `--accent-primary-text`, `--shadow-md`, `--radius-pill`), zero raw colors, `min-height: 44px` inherited from `.btn`, visible `:focus-visible` ring.

---

## 6. Verification Plan

1. **Static Code-Law & Screen-Law Audits:**
   - Run `.agents/skills/code-law-audit/scripts/audit-js-diff.mjs` across all touched `.mjs` files (`0` hits).
   - Existing static audit in `tests/ui.test.mjs` verifies zero emojis, zero inline `style=` / `.style`, zero raw hex/rgb/hsl colors outside `:root` / `:root[data-theme="light"]`, zero `//` comments, 1 top-level `export` per `.mjs` file, `.composer-bar` first-rule `position: relative`, standalone `.turn-card.turn-card-editing`, and new required CSS class assertions (`.chat-stage`, `.chat-stream`, `.chat-scroll-bottom-btn`, `.top-bar-menu-btn`, `.top-bar-back-btn`, `.top-bar-menu`, `.scene-ribbon-toggle-btn`, `.scene-ribbon-details`, `.composer-tools-btn`, `.composer-tools-badge`).
2. **Automated Unit & Integration Tests (bounded serial execution):**
   - `tests/ui.test.mjs` (extending `FakeElement` with `clientHeight = 0` and `scrollTo(options)` recording to `scrollLog`, updating `createRootShell()` with `#top-bar`, `#top-bar-menu`, `#top-bar-menu-btn`, `#top-bar-back-btn`, `#chat-scroll-bottom-btn`; adding tests for `.chat-stream` across all 3 `render()` paths + streaming continuation cards, `Jump to bottom` / `New reply` threshold + smooth-scroll flicker suppression + upward-scroll cancellation + `prefers-reduced-motion` instant scroll + zero forced `scrollTop` jumps during `appendStreamDelta`/`resetStreamFromBeat`/`commitStream`/`startStreaming({ regenerating: true })`/beat regen + `destroy()` cleanup + `TypeError` unknown option keys; `SceneRibbon` mobile toggle, no-op `setState` focus/scroll preservation, campaign-switch reset, flashback `End flashback` visibility, `TypeError` unknown option keys; `ComposerBar` `Tools` toggle, empty-text dot badge across all state transitions, immediate `.is-loading` trays on `Suggest my reply`/`Suggest event`, auto-collapse on tool pick & streaming, `TypeError` unknown option keys; `WorldsApp` `#top-bar-menu-btn`, `#top-bar-back-btn` in Library/Builder, `Escape` guard vs modals/drawer/lightbox without breaking `getDocumentListenerCount('keydown')`, mutual exclusion + `syncScrollIndicator()` on open & close).
   - Sibling UI suites: `tests/flashback-ui.test.mjs`, `tests/beat-regenerate-ui.test.mjs`, `tests/library-ui.test.mjs`, `tests/builder-ui.test.mjs`.
3. **Real-Browser Verification (scratch DB copy):**
   - Desktop wide (`1920 x 1080`, Inspector open and collapsed; `960 x 800` mid-width): verify centered `860px` `.chat-stream`, `68ch`/`72ch` bubble caps, docked scrollbar/ribbon/composer, top bar never stranding `Inspector`, and `Jump to bottom` button when scrolled up.
   - Samsung Galaxy A55 (`360 x 800`): verify resting chrome height (`~215px`), visible chat messages (`~585px`), expandable `Menu`, `Details`, and `Tools` trays, `Back to Play` visible in Library & Builder, `Suggest my reply`/`Suggest event` immediate loading state, and `Jump to bottom` reachability.
   - Streaming verification: verify `appendStreamDelta` and `commitStream` do not force-jump `scrollTop` while streaming, and clicking `New reply` / `Jump to bottom` scrolls smoothly without button flicker.
