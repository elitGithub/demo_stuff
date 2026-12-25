# Warm Ink / Warm Paper Themes & Appearance Controls — Design Specification

Date: 2026-12-13
Scope: `universe/worlds` (Frontend-only polish follow-up to Phase 1 Playtest Reading UI)
Status: Approved with scrollbar addition (2026-12-13)

---

## 1. Problem Statement

Playtesting the Phase 1 UI surfaced two remaining reading-comfort issues:

1. **Low surface contrast (navy fog):** The current dark palette packs `--bg-canvas` (`#0b0f16`), `--npc-card-bg` (`#171e2b`), `--walkon-card-bg` (`#141a24`), `--bg-drawer-solid` (`#161c26`), and `--player-bubble-bg` (`#2c2144`) into a narrow cool-navy luminance band (`NPC vs Canvas` ~1.13:1), and lacks a daytime light mode.
2. **Cramped prose feel:** `Literata` rendered at `19px` (`1.1875rem`) with tight `12px` card padding and `12px` gaps between beats feels heavy and crowded on dark backgrounds, and prose font size / font family are hardcoded with no user control.

---

## 2. Locked Decisions (2026-12-13 Studio Review)

| Decision | Choice |
|---|---|
| Dark theme | **Warm Ink & Royal Plum** (`#121113` obsidian canvas, `#252329` stone NPC card, `#5b318c` royal plum Player bubble, `#ece7de` warm off-white Narrator prose, `#18171b` sidebar, `#232126` side card) |
| Light theme | **Warm Paper** (`#f2efe9` paper canvas, `#ffffff` crisp white NPC card, `#5639c6` vivid purple Player bubble with pure white text, `#23262e` dark ink Narrator prose, `#f8f6f2` sidebar, `#ffffff` side card) |
| Typography & spacing | Default **Clean Humanist Sans** (`system-ui`, `line-height: 1.72`, `16px`), toggleable **Editorial Serif** (`Georgia, Cambria, "Literata", serif`, `font-weight: 400`, `line-height: 1.78`, `letter-spacing: 0.01em`), adjustable **Prose Font Size** (`14px`–`20px`, `1px` steps, default `16px`), generous bubble padding (`14px 16px` mobile / `16px 20px` `>= 640px`) and beat spacing (`16px` mobile / `20px` `>= 640px`) |
| Persistence & controls | Browser-local (`localStorage`), zero backend/DB changes. Controls in **Settings -> Appearance** (`Theme`, `Prose font`, `Prose font size`, `Reset`) plus a compact quick **Light / Dark** toggle button (`#theme-toggle-btn`) in `#top-bar`. |

---

## 3. Architecture & Contracts

### 3.1 Appearance Preferences Helper (`public/components/AppearancePrefs.mjs`)

Single-export pure browser-preferences module (`export class AppearancePrefs`):

- **Enums / Frozen Constants:**
  - `Theme`: `Dark: 'dark'`, `Light: 'light'`, `Default: 'dark'`, `AllValues`
  - `ProseFont`: `Sans: 'sans'`, `Serif: 'serif'`, `Default: 'sans'`, `AllValues`
  - `ProseSize`: `Min: 14`, `Max: 20`, `Step: 1`, `Default: 16`, `AllValues: Object.freeze([14, 15, 16, 17, 18, 19, 20])`
  - `StorageKeys`: `Theme: 'worlds.uiTheme'`, `ProseFont: 'worlds.proseFont'`, `ProseSize: 'worlds.proseSize'`
  - `Attr`: `Theme: 'data-theme'`, `ProseFont: 'data-prose-font'`, `ProseSize: 'data-prose-size'`
- **Methods:**
  - `static normalize(rawPrefs)` -> `Readonly<{ theme: string, proseFont: string, proseSize: number }>` (clamps/rounds/defaults unknown or out-of-range values cleanly)
  - `static load(storage)` -> `Readonly<{ theme: string, proseFont: string, proseSize: number }>` (guarded `try/catch` for environments where `localStorage` is absent or throws)
  - `static save(storage, prefs)` -> `Readonly<{ theme: string, proseFont: string, proseSize: number }>` (normalizes, writes to `storage` inside `try/catch`, returns normalized prefs)
  - `static applyToDocument(documentRef, prefs)` -> `Readonly<{ theme: string, proseFont: string, proseSize: number }>` (guards `documentRef?.documentElement`, sets `data-theme`, `data-prose-font`, and `data-prose-size` on `documentElement` — **zero `.style` DOM property usage**, preserving `tests/ui.test.mjs` static Screen-Law compliance)

### 3.2 Complete CSS Token Architecture (`public/styles.css`)

All raw hex/`rgba` values live strictly inside `:root` and `:root[data-theme="light"]`.

#### 3.2.1 `:root` (Dark Default — Warm Ink & Royal Plum)
- `color-scheme: dark;`
- **Canvas & surfaces:** `--bg-canvas: #121113`, `--bg-surface: #232126`, `--bg-surface-elevated: #2c2930`, `--bg-surface-hover: #35313a`, `--bg-input: #17151a`, `--bg-user-turn: #241f2d`, `--bg-assistant-turn: #201e24`, `--bg-drawer-solid: #18171b`, `--bg-drawer-glass: rgba(24, 23, 27, 0.94)`, `--bg-topbar-solid: #18161b`, `--bg-topbar-glass: rgba(24, 22, 27, 0.94)`, `--bg-backdrop-solid: rgba(10, 9, 12, 0.84)`, `--bg-backdrop-glass: rgba(10, 9, 12, 0.68)`, `--bg-modal-solid: #211f25`, `--bg-modal-glass: rgba(33, 31, 37, 0.97)`.
- **Borders & text:** `--border-subtle: #3c3842`, `--border-strong: #544e5d`, `--border-accent: #9b6fd6`, `--text-primary: #f5f1ea`, `--text-secondary: #cfc8be`, `--text-muted: #a9a299`, `--text-inverse: #121113`, `--focus-ring: #c4a6ff`.
- **Buttons & status:** `--accent-primary: #9368d4`, `--accent-primary-hover: #a57ce3`, `--accent-primary-text: #ffffff`, `--accent-secondary: #312d38`, `--accent-secondary-hover: #3d3846`, `--status-danger-solid: #c94747`, `--status-danger-solid-hover: #da5757`, `--status-danger-solid-text: #ffffff` (replaces `--text-primary` on `.btn.is-danger` so danger buttons always keep crisp white text in both themes).
- **Chat surfaces:**
  - Player bubble: `--player-bubble-bg: #5b318c`, `--player-bubble-border: #8553bf`, `--player-bubble-text: #fcf9ff`, `--player-bubble-name: #ead8ff`, `--player-bubble-action: #dec8f7`, `--player-bubble-muted: #e2d3f7`, `--player-bubble-ghost-border: rgba(255, 255, 255, 0.28)`, `--player-bubble-ghost-hover: rgba(255, 255, 255, 0.14)`, `--player-bubble-pill-bg: rgba(255, 255, 255, 0.14)`.
  - NPC / Walk-on / Narrator: `--npc-card-bg: #252329`, `--npc-card-border: #403b47`, `--walkon-card-bg: #1d1b20`, `--walkon-card-border: #47424f`, `--narrator-text: #ece7de`, `--narrator-action: #c2bab0`.
  - Chrome: `--ribbon-bg: #1a181c`, `--ribbon-border: #3c3842`, `--ribbon-glass: rgba(26, 24, 28, 0.94)`, `--change-pill-bg: #1f1d23`, `--change-pill-border: #3c3842`, `--change-pill-text: #b7b0a6`, `--divider-line: #3c3842`, `--divider-bg: #1c1a20`, `--divider-text: #cfc8be`, `--scrollbar-track: transparent`, `--scrollbar-thumb: #3c3842`, `--scrollbar-thumb-hover: #5a5366`.
- **Prose tokens:**
  - `--font-serif-editorial: Georgia, Cambria, "Literata", "Times New Roman", serif`
  - `--prose-font-family: var(--font-sans)` (`:root[data-prose-font="serif"]` sets `var(--font-serif-editorial)`)
  - `--prose-font-size: 16px` (`:root[data-prose-size="14"]` .. `:root[data-prose-size="20"]` set `14px` .. `20px`)
  - `--prose-line-height: 1.72` (`:root[data-prose-font="serif"]` sets `1.78`)
  - `--prose-letter-spacing: 0.005em` (`:root[data-prose-font="serif"]` sets `0.01em`)

#### 3.2.2 `:root[data-theme="light"]` (Warm Paper Light Mode)
Complete override of every color/shadow token so zero dark navy/obsidian colors bleed through:
- `color-scheme: light;`
- **Canvas & surfaces:** `--bg-canvas: #f2efe9`, `--bg-surface: #ffffff`, `--bg-surface-elevated: #f7f4ee`, `--bg-surface-hover: #ece7de`, `--bg-input: #ffffff`, `--bg-user-turn: #ede8f9`, `--bg-assistant-turn: #ffffff`, `--bg-drawer-solid: #f8f6f2`, `--bg-drawer-glass: rgba(248, 246, 242, 0.95)`, `--bg-topbar-solid: #faf8f5`, `--bg-topbar-glass: rgba(250, 248, 245, 0.95)`, `--bg-backdrop-solid: rgba(24, 22, 28, 0.56)`, `--bg-backdrop-glass: rgba(24, 22, 28, 0.42)`, `--bg-modal-solid: #ffffff`, `--bg-modal-glass: rgba(255, 255, 255, 0.98)`.
- **Borders, text & focus:** `--border-subtle: #d6d1c7`, `--border-strong: #b8b1a4`, `--border-accent: #5639c6`, `--text-primary: #1c1e24`, `--text-secondary: #454a57`, `--text-muted: #5d6370`, `--text-inverse: #ffffff`, `--focus-ring: #3b5ccc` (>= 5:1 on paper/white).
- **Buttons & status:** `--accent-primary: #5639c6`, `--accent-primary-hover: #462ba8`, `--accent-primary-text: #ffffff`, `--accent-secondary: #ebe7df`, `--accent-secondary-hover: #dfd9ce`; `--status-info: #1e56a0`, `--status-info-bg: #e7f0fc`, `--status-warning: #8a5600`, `--status-warning-bg: #fdf2dc`, `--status-danger: #a82424`, `--status-danger-bg: #fdeaea`, `--status-danger-solid: #c43636`, `--status-danger-solid-hover: #a82828`, `--status-danger-solid-text: #ffffff`, `--status-success: #1b6b3e`, `--status-success-bg: #e4f5ec`.
- **Chat surfaces:** `--player-bubble-bg: #5639c6`, `--player-bubble-border: #462ba8`, `--player-bubble-text: #ffffff`, `--player-bubble-name: #efeaff`, `--player-bubble-action: #e4dcff`, `--player-bubble-muted: #e6dfff`, `--player-bubble-ghost-border: rgba(255, 255, 255, 0.35)`, `--player-bubble-ghost-hover: rgba(255, 255, 255, 0.16)`, `--player-bubble-pill-bg: rgba(255, 255, 255, 0.18)`; `--npc-card-bg: #ffffff`, `--npc-card-border: #dcd7ce`, `--walkon-card-bg: #faf8f4`, `--walkon-card-border: #c5bfb4`, `--narrator-text: #23262e`, `--narrator-action: #525866`.
- **Chrome & shadows:** `--ribbon-bg: #faf8f5`, `--ribbon-border: #d6d1c7`, `--ribbon-glass: rgba(250, 248, 245, 0.95)`, `--change-pill-bg: #eae5dc`, `--change-pill-border: #d0c9bc`, `--change-pill-text: #4c525f`, `--divider-line: #d4cec2`, `--divider-bg: #eae5dc`, `--divider-text: #4c525f`, `--scrollbar-track: transparent`, `--scrollbar-thumb: #c9c3b8`, `--scrollbar-thumb-hover: #a79f91`, `--shadow-md: 0 8px 24px rgba(28, 30, 36, 0.12)`, `--shadow-lg: 0 16px 40px rgba(28, 30, 36, 0.18)`.
- **Avatars & Accents (all >= 4.5:1 foreground on BOTH soft pastel badge AND `#ffffff` NPC cards):**
  - `sage`: bg `#e1f0e7`, fg `#1e593a`, border `#76ad8d`, accent `#2e7d52`
  - `rose`: bg `#f9e4ec`, fg `#8f254b`, border `#d38aa4`, accent `#b8426b`
  - `amber`: bg `#faeed8`, fg `#7d4e08`, border `#cfa45c`, accent `#a86c14`
  - `slate`: bg `#e6ebf2`, fg `#334359`, border `#9aa9be`, accent `#4f627d`
  - `plum`: bg `#efe4f7`, fg `#662c8a`, border `#b88fd1`, accent `#8242ab`
  - `teal`: bg `#dff1f3`, fg `#195c63`, border `#76b2b8`, accent `#257b84`
  - `indigo`: bg `#e5e9fa`, fg `#2e3d8f`, border `#8e9bd6`, accent `#4457b8`
  - `coral`: bg `#fae7e2`, fg `#8f3422`, border `#d69587`, accent `#b84b36`
  - `narrator`: bg `#ebe6f5`, fg `#453670`, border `#aba0c7`
  - `player`: bg `#e5e0fa`, fg `#3c288f`, border `#9d8ce0`

#### 3.2.3 Scoped Player Bubble Controls & Phone-First Spacing
- Inside `.turn-card.beat-card-player`: style `.turn-meta` (`color: var(--player-bubble-muted)`), `.btn-ghost` (`color: var(--player-bubble-text); border-color: var(--player-bubble-ghost-border);`), `.btn-ghost:hover` (`background-color: var(--player-bubble-ghost-hover)`), and `.turn-ooc-pill` (`color: var(--player-bubble-text); background-color: var(--player-bubble-pill-bg); border-color: var(--player-bubble-ghost-border);`) so meta/Edit/OOC controls stay crisp and legible on purple in both Dark and Light modes.
- Phone-first spacing:
  - Base (`< 640px`): `.chat-view { padding: var(--space-3); gap: var(--space-4); }`, `.turn-card.beat-card-player, .turn-card.beat-card-npc, .turn-card.beat-card-walkon { padding: 14px 16px; }`.
  - Desktop (`@media (min-width: 640px)`): `.chat-view { padding: var(--space-4); gap: 20px; }`, `.turn-card.beat-card-player, .turn-card.beat-card-npc, .turn-card.beat-card-walkon { padding: 16px 20px; }`.
- `.beat-text` uses `var(--prose-font-family)`, `var(--prose-font-size)`, `var(--prose-line-height)`, `var(--prose-letter-spacing)`, `font-weight: 400`.

#### 3.2.4 Custom Theme-Matched Scrollbars
- **WebKit / Chromium / Safari:** Sleek `8px` arrowless floating pill scrollbar (`::-webkit-scrollbar { width: 8px; height: 8px; }`, `::-webkit-scrollbar-track { background: var(--scrollbar-track); }`, `::-webkit-scrollbar-thumb { background-color: var(--scrollbar-thumb); border-radius: var(--radius-pill); border: 2px solid transparent; background-clip: content-box; }`, `::-webkit-scrollbar-thumb:hover { background-color: var(--scrollbar-thumb-hover); }`, `::-webkit-scrollbar-button { display: none; width: 0; height: 0; }`, `::-webkit-scrollbar-corner { background: transparent; }`).
- **Firefox (scoped via `@supports not selector(::-webkit-scrollbar)` so Chromium keeps the sleek custom pill styling instead of falling back to native scrollbar-color):** `scrollbar-width: thin; scrollbar-color: var(--scrollbar-thumb) var(--scrollbar-track);`.
- Zero raw color values outside `:root` / `:root[data-theme="light"]`.

### 3.3 UI Controls & Focus-Safe Wiring (`index.html`, `InspectorDrawer.mjs`, `app.mjs`)

1. **Top Bar Quick Theme Toggle (`index.html` & `app.mjs`):**
   - Add `<button id="theme-toggle-btn" type="button" class="btn btn-secondary btn-compact" aria-label="Switch color theme">Light</button>` in `.top-bar-status`.
   - Clicking toggles Dark <-> Light immediately via `AppearancePrefs.save` + `AppearancePrefs.applyToDocument`, updates button label (`Light` when dark, `Dark` when light) + `aria-pressed`, and calls `this.#inspectorDrawer.setAppearancePrefs(prefs)` (which re-renders only if the Settings tab is currently active, preserving `#theme-toggle-btn` focus).
2. **Settings -> Appearance Card (`InspectorDrawer.mjs`):**
   - Rendered at the top of `Settings` `body` **outside and before** `settingsForm` (so browser-local buttons never submit the server settings form and stay unaffected by `setSettings()` / global-defaults toggles).
   - Controls:
     - **Theme** segmented buttons (`#appearance-theme-dark`, `#appearance-theme-light`) — re-renders via `#renderKeepingFocus(btn.id)`.
     - **Prose font** segmented buttons (`#appearance-font-sans`, `#appearance-font-serif`) — re-renders via `#renderKeepingFocus(btn.id)`.
     - **Prose font size** `<input type="range" id="appearance-font-size" min="14" max="20" step="1">` (`min-height: 44px; accent-color: var(--accent-primary);`) + `#appearance-font-size-value` (`16px`). **On `input`, updates `#appearancePrefs.proseSize` and `#appearance-font-size-value.textContent` in place and notifies `onChangeAppearance(nextPrefs)` WITHOUT calling `this.render()`** so pointer drag / thumb capture never breaks mid-drag!
     - **Reset** button (`#appearance-reset-btn`) — restores Dark / Clean Sans / 16px via `#renderKeepingFocus(btn.id)`.
3. **Test Harness Updates (`tests/ui.test.mjs`):**
   - Add `documentElement = new FakeElement('html')` to `createFakeDomEnvironment()`, `['button', 'theme-toggle-btn']` to `createRootShell()`, `'components/AppearancePrefs.mjs'` to `public/**` allowlist (alphabetically before `'components/AvatarEditorModal.mjs'`), `'/components/AppearancePrefs.mjs'` to `staticAssets`, and permit both `:root` and `:root[data-theme="light"]` as CSS token declaration blocks.

---

## 4. Verification Plan

1. Unit & DOM tests (`tests/appearance-prefs.test.mjs` + `tests/ui.test.mjs`):
   - `AppearancePrefs.normalize`, `load` (missing/corrupt/throwing `localStorage`), `save`, `applyToDocument` (including guarded null `documentElement`).
   - Top-bar `#theme-toggle-btn` toggles Dark <-> Light, persists to `localStorage`, updates button label/attributes, and syncs Settings -> Appearance without losing focus.
   - Settings -> Appearance switches Theme, Prose Font, Prose Font Size (in-place slider update without re-rendering DOM mid-drag), and Reset cleanly with zero `PUT /api/settings` requests.
   - Full `public/**` static Screen-Law/Security/Code-Law audit passes with zero hits.
2. `code-law-audit --git-changed` exits `0` with `0` hits.
