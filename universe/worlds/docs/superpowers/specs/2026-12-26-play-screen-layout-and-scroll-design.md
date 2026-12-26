# Play Screen Layout, Mobile Chrome & Chat Scroll — Design Specification

Date: 2026-12-26
Scope: `universe/worlds` (Play screen desktop reading column, `< 640px` phone chrome, and chat jump-to-bottom / non-hijacking stream scroll)
Status: Draft 1 — awaiting builder-check review and operator approval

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
| Fork 2: Phone / A55 (`< 640px`) Layout | **Option A:** Collapsible mobile chrome on `< 640px` while leaving `>= 640px` desktop/tablet untouched: 1-row top bar + `Menu` tray, 1-row scene ribbon + `Details` expand toggle (keeping flashback badge and `End flashback` visible), and compact composer with `Tools` toggle for the 8 meta buttons + `44px` resting auto-grow textarea. Target resting chrome ~212px (~588px / ~73% left for `#chat-view` on `360 x 800`). |
| Fork 3: Jump-to-Bottom & Stream Scroll | **Option A + Operator No-Forced-Jump Streaming Rule:** Floating `Jump to bottom` / `New reply` button pinned bottom-right of the chat viewport (hidden within `80px` of bottom). Never force-scroll to the bottom during `appendStreamDelta`, `resetStreamFromBeat`, `commitStream`, or regeneration (`beginTurnStream({ regenerating: true })`); scroll once only on campaign load (`setTurnsPage`) and on sending a new turn (`beginTurnStream({ regenerating: false })`), then let the user scroll at their own pace and click the floating button whenever ready. |

Inherited rulings preserved verbatim:
- **2026-12-13 Playtest Reading UI:** Zeta-purple right-aligned Player bubbles, left-aligned Cast NPC `avatarToken` cards, dashed Walk-on cards, borderless Narrator prose, sticky Scene Ribbon, collapsible desktop Inspector sidebar.
- **2026-12-21 Flashback Composer Controls:** Active flashback badge and `End flashback` button remain unmissable in the Scene Ribbon even when collapsed on mobile.
- **2026-12-26 Muse Talk Task 3:** `AutoGrowTextarea` powers the composer textarea and Muse question input; `Send` remains the rightmost primary action.
- **Root Screen & Code Laws:** Phone-first, zero inline `style=` / `.style`, zero raw colors outside `:root` / `:root[data-theme="light"]`, zero emojis, `min-height: 44px` touch targets on `pointer: coarse`, `:focus-visible` rings, `prefers-reduced-motion`, 1 top-level `export` per `.mjs` file, strict `TypeError` on unknown constructor option keys.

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
| Centered reading column & bubble caps | `ChatView.render()` wraps transcript nodes in `<div class="chat-stream">`; `appendStreamDelta()` appends continuation cards into `#streamElement` | Browser layout engine inside `#chat-view` scroll box | `ChatView.#streamElement` (rebuilt on `render()`) | `.chat-view` scroll host; `.chat-stream` centered `max-width: 860px`; `@media (min-width: 640px)` bubble caps (`min(78%, 68ch)`, `min(85%, 72ch)`, `min(100%, 72ch)`); full-width `.turn-card-editing`; remove `.workspace-grid.is-sidebar-collapsed .story-pane` `max-width: 860px` | Unit DOM assertions in `tests/ui.test.mjs`, `tests/flashback-ui.test.mjs`, `tests/beat-regenerate-ui.test.mjs`; browser check at `1920x1080` (Inspector open + collapsed) and `360x800` |
| Mobile top bar (`< 640px`) | `#top-bar-menu-btn` click, `Escape` key, view/campaign/Inspector actions in `WorldsApp` | `WorldsApp.#setMobileMenuOpen(open, { restoreFocus })` | `WorldsApp.#mobileMenuOpen` (boolean, default `false`; not persisted) | `index.html` adds `#top-bar-menu` wrapper + `#top-bar-menu-btn` inside `.top-bar-primary-actions`; `< 640px` hides `#top-bar-menu` unless `.top-bar.is-mobile-menu-open`; `>= 640px` sets `.top-bar-menu { display: contents; }` and hides `#top-bar-menu-btn` | `tests/ui.test.mjs` toggle, `aria-expanded`, auto-close on `New`/`Builder`/`Library`/`Edit`/`Inspector`/`Escape`; browser check at `360x800` and `1440x900` |
| Mobile scene ribbon (`< 640px`) | `#scene-ribbon-toggle-btn` click, `SceneRibbon.setMobileExpanded(open)`, campaign switch in `SceneRibbon.setState` | `SceneRibbon.render()` + optional `onMobileExpandedChange` callback to `WorldsApp` for mobile mutual exclusion | `SceneRibbon.#mobileExpanded` (boolean, default `false`; reset to `false` when active campaign ID changes or clears) | `.scene-ribbon-top` compact 1-line summary + `#scene-ribbon-toggle-btn` (`Details`/`Hide`) + always-visible `#scene-ribbon-end-flashback-btn`; `.scene-ribbon-secondary-actions` and `#scene-ribbon-details` (`.scene-ribbon-presence`) hidden on `< 640px` unless `.scene-ribbon.is-mobile-expanded` | `tests/ui.test.mjs` + `tests/flashback-ui.test.mjs` expand/collapse, `aria-expanded`, campaign-switch reset, flashback End button always present; browser check at `360x800` |
| Mobile composer chrome (`< 640px`) | `#composer-tools-btn` click, `ComposerBar.setMobileToolsOpen(open)`, meta-row button clicks, campaign switch | `ComposerBar.#updateControls()` + optional `onMobileToolsOpenChange` callback to `WorldsApp` | `ComposerBar.#mobileToolsOpen` (boolean, default `false`; reset on campaign switch/inactive; auto-closes when a tool button triggers an action or opens a sub-panel) | `#composer-tools-btn` left of `Encounter`/`Send` in `.composer-button-row` with `#composer-tools-badge` active indicator (shown when OOC text, `Include me`, or any sub-panel is active); `#composer-meta-row` hidden on `< 640px` unless `.composer-bar.is-mobile-tools-open`; `< 640px` resting textarea `min-height: 44px` and mobile panel `max-height: 45dvh` | `tests/ui.test.mjs` + `tests/flashback-ui.test.mjs` toggle, `aria-expanded`, active indicator, auto-collapse on tool pick, disabled state when campaign inactive; browser check at `360x800` |
| Floating `Jump to bottom` & non-hijacking stream scroll | `#chat-view` `scroll` events, `#chat-scroll-bottom-btn` click, `ChatView` mutations (`setTurnsPage`, `prependTurnsPage`, `beginTurnStream`, `appendStreamDelta`, `resetStreamFromBeat`, `commitStream`, `scrollToTurn`, `clear`), window `resize` | `ChatView.#syncScrollBottomButton({ markUnreadIfAway })` & `ChatView.scrollToBottom({ smooth })` | `ChatView.#hasUnreadBelow` (boolean, default `false`), `#containerScrollHandler`, `#scrollBottomClickHandler` (cleaned up in `destroy()`) | `index.html` wraps `#chat-view` + `#chat-scroll-bottom-btn` inside `<div class="chat-stage">`; `.chat-scroll-bottom-btn` positioned bottom-right with `.is-hidden` and `.is-has-new` token states; `prefers-reduced-motion` instant scroll | `tests/ui.test.mjs` tests: scrolled-up visibility, click-to-bottom smooth/reduced-motion, zero forced `scrollTop` change on `appendStreamDelta`/`resetStreamFromBeat`/`commitStream`/`beginTurnStream(regenerating=true)`, `New reply` label transition, `destroy()` listener removal; browser check on real streaming turn |

---

## 5. Detailed Design

### 5.1 Desktop Reading Column & Bubble Width Caps (`ChatView.mjs`, `styles.css`)

1. **Inner `.chat-stream` rail (`ChatView.mjs`):**
   - `ChatView.render()` builds `const streamEl = this.#documentRef.createElement('div'); streamEl.className = 'chat-stream'; streamEl.append(...nodes); this.#streamElement = streamEl; this.#container.replaceChildren(streamEl);`.
   - When `appendStreamDelta()` appends a new Ensemble continuation card incrementally (without full re-render), it appends to `this.#streamElement ?? this.#container` so streamed cards stay aligned inside the `860px` column.
   - `clear()` and empty-state renders still render inside `.chat-stream` (`min-height: 100%`) so `.empty-state { margin: auto 0; }` stays vertically centered.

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
     - `.turn-card.beat-card-npc`, `.turn-card.beat-card-walkon`: `max-width: 94%;`
     - `.turn-card.beat-card-narrator`, `.turn-card.beat-card-continuation.beat-card-narrator`: `max-width: 100%;`
   - `@media (min-width: 640px)`:
     - `.chat-view`: `padding: var(--space-4);`
     - `.chat-stream`: `gap: 20px;`
     - `.turn-card.beat-card-player`: `max-width: min(78%, 68ch); padding: 16px 20px;`
     - `.turn-card.beat-card-npc`, `.turn-card.beat-card-walkon`: `max-width: min(85%, 72ch); padding: 16px 20px;`
     - `.turn-card.beat-card-narrator`, `.turn-card.beat-card-continuation.beat-card-narrator`: `max-width: min(100%, 72ch);`
   - Inline editing override (placed after speaker width rules, and reiterated in `@media (min-width: 640px)` so specificity always wins):
     - `.turn-card.turn-card-editing, .turn-card.beat-card-player.turn-card-editing, .turn-card.beat-card-npc.turn-card-editing, .turn-card.beat-card-walkon.turn-card-editing, .turn-card.beat-card-narrator.turn-card-editing { width: 100%; max-width: 100%; }`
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
      <button id="inspector-toggle-btn" type="button" class="btn btn-primary btn-compact" aria-controls="inspector-drawer" aria-expanded="false">
        <span>Inspector</span>
        <span id="findings-badge" class="count-badge is-hidden">0</span>
      </button>
    </div>
  </header>
  ```
- **Responsive CSS:**
  - `< 640px` (base):
    - `.top-bar`: `padding: var(--space-1) var(--space-2); gap: var(--space-1);`
    - `.brand-mark`: hidden below `480px` (`display: none;`, shown at `@media (min-width: 480px)`) so the campaign dropdown retains readable width on `360px` screens.
    - `.top-bar-campaign`: `order: 1; flex: 1 1 0; min-width: 0; flex-wrap: nowrap; gap: var(--space-1);`
    - `.campaign-select`: `flex: 1 1 0; min-width: 0; max-width: none; padding: var(--space-1) var(--space-2);`
    - `.top-bar-primary-actions`: `order: 2; flex: 0 0 auto; flex-wrap: nowrap; gap: var(--space-1);`
    - `.top-bar-primary-actions .btn-compact`: `padding: 0 var(--space-2);` (keeps `min-height: 44px` touch target).
    - `.top-bar-menu`: `order: 3; flex: 1 0 100%; display: none; flex-direction: column; gap: var(--space-2); padding-top: var(--space-2); border-top: 1px solid var(--border-subtle); max-height: 45dvh; overflow-y: auto;`
    - `.top-bar.is-mobile-menu-open .top-bar-menu`: `display: flex;`
  - `@media (min-width: 640px)`:
    - `.top-bar`: `padding: var(--space-2) var(--space-3); gap: var(--space-2);`
    - `.top-bar-menu-btn`: `display: none;`
    - `.top-bar-menu`: `display: contents;`
    - `.top-bar-campaign`: `order: 1; flex: 0 1 auto; flex-wrap: wrap; gap: var(--space-2);`
    - `.campaign-select`: `flex: 1 1 160px; min-width: 140px; max-width: 280px; padding: var(--space-2) var(--space-3);`
    - `.top-bar-campaign-actions`: `order: 2; flex: 1 1 auto;`
    - `.top-bar-status-actions`: `order: 3; flex: 0 1 auto; margin-left: auto; justify-content: flex-end;`
    - `.top-bar-primary-actions`: `order: 4; flex: 0 0 auto;`
    - `.top-bar-primary-actions .btn-compact`: `padding: 0 var(--space-3);`
- **Behavior (`public/app.mjs`):**
  - Query `#top-bar`, `#top-bar-menu`, and `#top-bar-menu-btn` (optional / null-safe for minimal test shells).
  - Track `#mobileMenuOpen = false` and `#documentKeydownListener` (cleaned up in `destroy()`).
  - Clicking `#top-bar-menu-btn` toggles `#mobileMenuOpen`, updates `is-mobile-menu-open` on `#top-bar`, updates `aria-expanded` on `#top-bar-menu-btn`, and when opening, closes mobile SceneRibbon details and ComposerBar tools (mutual exclusion on `< 640px`) and calls `this.#chatView.syncScrollIndicator()`.
  - Auto-close `#mobileMenuOpen` (without stealing focus from the opened view/modal/drawer) when clicking `#new-campaign-btn`, `#campaign-builder-btn`, `#library-view-btn`, `#edit-campaign-btn`, `#inspector-toggle-btn`, or switching campaign (`#campaignSelect` change).
  - Pressing `Escape` while `#mobileMenuOpen` is true (and no modal is open) closes `#mobileMenuOpen` and returns focus to `#top-bar-menu-btn`.

#### 5.2.2 Scene Ribbon (`public/components/SceneRibbon.mjs`, `public/styles.css`)

- **Constructor & state (`SceneRibbon.mjs`):**
  - Add optional `onMobileExpandedChange = null` to constructor options (strictly validating plain object + allowed keys with `TypeError` per `AGENTS.md` security law: `container`, `documentRef`, `avatarUrlBuilder`, `onShowScene`, `onEditScene`, `onEndFlashback`, `onOpenCharacterSheet`, `onOpenWalkOns`, `onMobileExpandedChange`).
  - Track `#mobileExpanded = false` and `#activeCampaignId = null`.
  - When `setState({ campaign, ... })` sees a different campaign ID (or `null`), reset `#mobileExpanded = false`.
  - Add public `setMobileExpanded(expanded)` method (updates `#mobileExpanded`, toggles `is-mobile-expanded` and `aria-expanded` cleanly without losing focus when unnecessary, or re-renders only if changed).
- **DOM layout (`SceneRibbon.render()`):**
  - Root `#scene-ribbon` classes: `scene-ribbon` + optional `scene-ribbon-flashback` + optional `is-mobile-expanded`.
  - `.scene-ribbon-top`:
    - `.scene-ribbon-summary`:
      - `.scene-ribbon-headline`: holds optional `.scene-ribbon-flashback-badge`, `.scene-ribbon-location`, and `.scene-ribbon-time` (kept on 1 compact line with `overflow: hidden; text-overflow: ellipsis; white-space: nowrap;` on `< 640px` when collapsed!).
      - `.scene-ribbon-conditions`: holds flashback mode chip (when in flashback) + `Public`/`Private`, `BusyLevel`, `Setting` chips. Hidden on `< 640px` unless `.is-mobile-expanded`; visible inline on `>= 640px`.
    - `.scene-ribbon-actions`:
      - `#scene-ribbon-end-flashback-btn` (when in flashback — always visible on both mobile and desktop!).
      - `#scene-ribbon-toggle-btn` (`type="button"`, `class="btn btn-ghost btn-compact scene-ribbon-toggle-btn"`, `aria-controls="scene-ribbon-details"`, `aria-expanded="${String(this.#mobileExpanded)}"`, label `Details` when collapsed / `Hide` when expanded; visible only on `< 640px`, hidden via `display: none` on `>= 640px`).
      - `.scene-ribbon-secondary-actions`: wraps `#scene-ribbon-show-scene-btn` and `#scene-ribbon-edit-btn` (`display: contents` on `>= 640px`; hidden on `< 640px` unless `.is-mobile-expanded`, where it renders cleanly inside the expanded ribbon!).
  - `#scene-ribbon-details` (`.scene-ribbon-details`):
    - Wraps `.scene-ribbon-presence` (`Here` + `Remote` cast/walk-on chips).
    - On `< 640px`: hidden (`display: none`) unless `.scene-ribbon.is-mobile-expanded`, where `.scene-ribbon.is-mobile-expanded .scene-ribbon-details` displays with `max-height: 36dvh; overflow-y: auto;`.
    - On `>= 640px`: always visible (`display: block`), preserving exact existing desktop layout.
  - Clicking `#scene-ribbon-toggle-btn` flips `#mobileExpanded`, calls `onMobileExpandedChange?.(this.#mobileExpanded)`, re-renders, and restores focus to `#scene-ribbon-toggle-btn`.

#### 5.2.3 Composer Bar (`public/components/ComposerBar.mjs`, `public/styles.css`)

- **Constructor & state (`ComposerBar.mjs`):**
  - Add optional `onMobileToolsOpenChange = null` to constructor `AllowedKeys` (strictly validated as `null` or `function`, throwing `TypeError` on unknown keys as `ComposerBar` already does).
  - Track `#mobileToolsOpen = false`. Reset `#mobileToolsOpen = false` when `setCampaignActive(false)` or campaign changes in `setFlashbackContext(...)`.
  - Add public `setMobileToolsOpen(open)` method (updates `#mobileToolsOpen`, toggles `is-mobile-tools-open` on `#container`, updates `aria-expanded` on `#composer-tools-btn`).
- **DOM layout (`ComposerBar.mjs`):**
  - Give `metaRow` `id="composer-meta-row"`.
  - Create `#toolsToggleButton` (`id="composer-tools-btn"`, `type="button"`, `class="btn btn-secondary btn-compact composer-tools-btn"`, `aria-controls="composer-meta-row"`, `aria-expanded="false"`) containing label `Tools` and a `<span id="composer-tools-badge" class="composer-tools-badge is-hidden" aria-hidden="true"></span>` (plus accessible `aria-label` when active, e.g. `Tools (active options)`).
  - Place `#toolsToggleButton` inside `.composer-button-row` before `#encounterButton` and `#sendButton` (CSS `margin-right: auto` on `.composer-tools-btn` keeps `Tools` on the left and `Encounter` / `Send` rightmost per Screen Laws).
  - `#toolsToggleButton` is disabled when `!this.#campaignActive || this.#streaming || this.#flashbackSubmitting`.
  - `#updateControls()` computes `hasActiveToolState`: `this.#oocOpen || this.#oocInput.value.trim().length > 0 || this.#includeMeInput.checked || this.#flashbackOpen || this.#replyOptionsOpen || this.#eventSuggestionOpen || this.#discussOpen || previewVisible`, toggling `.is-active` on `#toolsToggleButton` and showing/hiding `#composer-tools-badge` (`*` or active count pill — text-only, no emojis!).
  - When `#oocInput` changes or `#includeMeInput` toggles, call `#updateControls()` so the active badge updates live.
  - When a button inside `#composer-meta-row` is clicked (`OOC Nudge`, `Flashback`, `Preview`, `Go on...`, `Suggest my reply`, `Suggest event`, `Talk it over`), set `#mobileToolsOpen = false` before updating controls so on `< 640px` the 8-button toolbar tucks away immediately and gives the newly opened panel (or chat stream after `Go on...`) full vertical space.
- **Responsive CSS (`styles.css`):**
  - `< 640px` (base):
    - `.composer-bar`: `padding: var(--space-2); gap: var(--space-2);`
    - `.composer-meta-row`: `display: none; max-height: 34dvh; overflow-y: auto;`
    - `.composer-bar.is-mobile-tools-open .composer-meta-row`: `display: flex;`
    - `.composer-tools-btn`: `display: inline-flex; margin-right: auto;`
    - `.composer-textarea-wrap::after, .composer-textarea-wrap > .composer-textarea`: `min-height: 44px; max-height: clamp(110px, 24dvh, 180px);`
    - Mobile tray height caps so open panels never push `Send` off an 800px screen:
      - `.composer-flashback-panel, .composer-reply-options`: `max-height: 40dvh; overflow-y: auto;`
      - `.composer-discuss-list`: `max-height: clamp(120px, 24dvh, 220px);`
  - `@media (min-width: 640px)`:
    - `.composer-bar`: `padding: var(--space-3);`
    - `.composer-meta-row`: `display: flex; max-height: none; overflow-y: visible;`
    - `.composer-tools-btn`: `display: none;`
    - `.composer-textarea-wrap::after, .composer-textarea-wrap > .composer-textarea`: `min-height: 76px; max-height: clamp(180px, 32vh, 320px);`
    - `.composer-flashback-panel, .composer-reply-options`: `max-height: none; overflow-y: visible;`
    - `.composer-discuss-list`: `max-height: clamp(260px, 50vh, 540px);`

#### 5.2.4 Mobile Resting Height Budget (`360 x 800`, Samsung Galaxy A55)

- `.top-bar` (1 row): `44px` control + `8px` vertical padding + `1px` border = **`~53px`**
- `.scene-ribbon` (1 row): `44px` touch toggle (or `36px` fine pointer) + `8px` padding + `1px` border = **`~48–53px`**
- `.composer-bar` (resting): `8px` top pad + `44px` textarea + `8px` gap + `44px` button row + `8px` bottom pad + `1px` border = **`~113px`**
- **Total resting chrome:** **`~214–219px`**
- **Visible `#chat-view` height:** **`~581–586px` (~73% of the 800px viewport)** — up from `~14px`.

### 5.3 Floating "Jump to bottom" Button & Non-Hijacking Stream Scroll (`index.html`, `ChatView.mjs`, `app.mjs`, `styles.css`)

1. **DOM (`public/index.html`):**
   ```html
   <div class="chat-stage">
     <section id="chat-view" class="chat-view" aria-label="Story transcript"></section>
     <button id="chat-scroll-bottom-btn" type="button" class="btn btn-secondary btn-compact chat-scroll-bottom-btn is-hidden" aria-label="Jump to bottom">Jump to bottom</button>
   </div>
   ```

2. **`ChatView` options & validation (`public/components/ChatView.mjs`):**
   - Validate constructor `options` with explicit plain-object prototype check and allowed-key whitelist throwing `TypeError` on unknown keys (all existing keys + new optional `scrollBottomButton = null`, `windowRef = null`).
   - Validate `scrollBottomButton` (`null` or non-array object) and `windowRef` (`null` or non-array object) with `TypeError`.
   - Attach `#containerScrollHandler` (`'scroll'` on `#container`) and `#scrollBottomClickHandler` (`'click'` on `#scrollBottomButton`) when `#scrollBottomButton !== null`. Remove both in `destroy()`.

3. **Scroll distance & indicator contract (`ChatView.mjs`):**
   - Threshold constant: `ChatView.#ScrollBottomThresholdPx = 80`.
   - `#isAwayFromBottom()`:
     - Reads `scrollHeight`, `scrollTop`, `clientHeight` from `this.#container`.
     - Returns `false` if any is non-finite, `clientHeight <= 0`, or `scrollHeight <= clientHeight`.
     - Returns `(scrollHeight - scrollTop - clientHeight) > ChatView.#ScrollBottomThresholdPx`.
   - `#syncScrollBottomButton({ markUnreadIfAway = false } = {})`:
     - If `#scrollBottomButton === null`, returns.
     - If `!this.#hasCampaign`, sets `#hasUnreadBelow = false`, ensures `is-hidden`, clears `is-has-new`, returns.
     - Computes `away = this.#isAwayFromBottom()`.
     - If `!away`, sets `#hasUnreadBelow = false`, hides button (`is-hidden`), clears `is-has-new`, resets label to `'Jump to bottom'` and `aria-label` to `'Jump to bottom'`.
     - If `away`:
       - If `markUnreadIfAway`, sets `#hasUnreadBelow = true`.
       - Shows button (removes `is-hidden`).
       - If `#hasUnreadBelow`: adds `is-has-new`, sets `textContent = 'New reply'`, `aria-label = 'Jump to bottom — new reply'`.
       - Else: removes `is-has-new`, sets `textContent = 'Jump to bottom'`, `aria-label = 'Jump to bottom'`.
   - Public `syncScrollIndicator()`: calls `this.#syncScrollBottomButton()` (called by `WorldsApp` on window `resize` and mobile tray toggles).
   - Public `scrollToBottom({ smooth = false } = {})`:
     - Clears `#hasUnreadBelow = false`.
     - If `typeof this.#container.scrollHeight === 'number'`:
       - Checks `prefersReducedMotion = this.#windowRef?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches === true`.
       - If `smooth && !prefersReducedMotion && typeof this.#container.scrollTo === 'function'`: calls `this.#container.scrollTo({ top: this.#container.scrollHeight, behavior: 'smooth' })`.
       - Else: sets `this.#container.scrollTop = this.#container.scrollHeight`.
     - Calls `this.#hideScrollBottomButton()` immediately (sets `is-hidden`, removes `is-has-new`, resets label to `'Jump to bottom'`) so the button disappears at once even before smooth scrolling finishes (and the `scroll` handler confirms on arrival).

4. **Exact scroll contract per `ChatView` method (zero forced jumps while streaming):**
   - `setTurnsPage(...)`: renders, calls `this.scrollToBottom({ smooth: false })` (initial load / campaign switch starts at latest turn).
   - `prependTurnsPage(...)`: keeps existing scroll-offset compensation (`previousTop + (nextHeight - previousHeight)`), then calls `this.#syncScrollBottomButton()`.
   - `beginTurnStream(options)`:
     - If `options.regenerating === true`: calls `this.#renderPreservingScroll()` (does **not** jump to bottom!) and `this.#syncScrollBottomButton({ markUnreadIfAway: true })`.
     - If `options.regenerating !== true` (new user turn / Encounter / Go on): renders and calls `this.scrollToBottom({ smooth: false })` **once** so the newly sent turn and `"Replying..."` card come into view.
   - `appendStreamDelta(deltaPacket)`: **never** scrolls! Updates/appends the streamed beat DOM and calls `this.#syncScrollBottomButton({ markUnreadIfAway: true })`. As the reply grows past the bottom edge (`> 80px`), the floating `New reply` button appears while the viewport stays locked where the user is reading.
   - `resetStreamFromBeat(beatIndex)`: calls `this.#renderPreservingScroll()` (never `#scrollToBottom()`), then `this.#syncScrollBottomButton({ markUnreadIfAway: true })`.
   - `commitStream({ userTurn, assistantTurn })`: calls `this.#renderPreservingScroll()` (never `#scrollToBottom()`), then `this.#syncScrollBottomButton({ markUnreadIfAway: true })`.
   - `clearStreaming()`, `replaceTurn()`, `truncateTail()`, `appendSceneImage()`, `updateSceneImage()`, `removeSceneImage()`, `scrollToTurn()`: preserve scroll (or jump to targeted turn) and call `this.#syncScrollBottomButton()`.
   - `clear()`: sets `#hasUnreadBelow = false` and hides button.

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
   - Existing static audit in `tests/ui.test.mjs` verifies zero emojis, zero inline `style=` / `.style`, zero raw hex/rgb/hsl colors outside `:root` / `:root[data-theme="light"]`, zero `//` comments, 1 top-level `export` per `.mjs` file, and adds required CSS class assertions (`.chat-stage`, `.chat-stream`, `.chat-scroll-bottom-btn`, `.top-bar-menu-btn`, `.top-bar-menu`, `.scene-ribbon-toggle-btn`, `.scene-ribbon-details`, `.composer-tools-btn`, `.composer-tools-badge`).
2. **Automated Unit & Integration Tests (bounded serial execution):**
   - `tests/ui.test.mjs` (new tests covering: `.chat-stream` wrapper for committed + streaming continuation cards; `ChatView` strict unknown-option `TypeError`; `Jump to bottom` visibility threshold, `New reply` indicator, smooth vs `prefers-reduced-motion` click scroll, zero forced `scrollTop` jumps during `appendStreamDelta`, `resetStreamFromBeat`, `commitStream`, and `beginTurnStream({ regenerating: true })`, `destroy()` listener cleanup; `SceneRibbon` mobile toggle, campaign-switch reset, flashback `End flashback` visibility, unknown-option `TypeError`; `ComposerBar` `Tools` toggle, active indicator badge, auto-collapse on tool action, unknown-option `TypeError`; `WorldsApp` `#top-bar-menu-btn` toggle, `Escape` close + focus restore, mutual exclusion across mobile trays).
   - Sibling UI suites: `tests/flashback-ui.test.mjs` and `tests/beat-regenerate-ui.test.mjs` (both instantiate `ChatView` / `SceneRibbon` / `ComposerBar`).
3. **Real-Browser Verification (scratch DB copy):**
   - Desktop wide (`1920 x 1080`, Inspector open and collapsed): verify centered `860px` `.chat-stream`, `68ch`/`72ch` bubble caps, docked scrollbar/ribbon/composer, and `Jump to bottom` button when scrolled up.
   - Samsung Galaxy A55 (`360 x 800`): verify resting chrome height (`~215px`), visible chat messages (`~580px`), expandable `Menu`, `Details`, and `Tools` trays, and `Jump to bottom` reachability.
   - Streaming verification: verify `appendStreamDelta` and `commitStream` do not force-jump `scrollTop` while streaming, and clicking `New reply` / `Jump to bottom` scrolls smoothly to the bottom.
