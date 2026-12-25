# Warm Ink / Warm Paper Themes, Scrollbars & Appearance Controls — Implementation Plan

Date: 2026-12-13
Spec: `docs/superpowers/specs/2026-12-13-warm-themes-appearance-controls-design.md`
Scope: `universe/worlds` (Frontend-only polish — 1 commit-sized task)
Status: Complete (2026-12-13)

## Code-Law & Verification Checklist

- Every touched JS/MJS file (including `tests/` and `public/`) passes `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed` with zero hits.
- Static Screen-Law audit (`tests/ui.test.mjs` across `public/**`): zero `style=`, zero `.style`, zero `innerHTML`, zero raw hex/`rgb`/`hsl` in `.html`/`.mjs` or outside `:root` / `:root[data-theme="light"]` in `styles.css`, zero `//` comments, zero emojis, 1 export per `.mjs`.
- Tag-only JSDoc (`@param` with `[optional]` brackets, `@returns`, `@throws`), braces always, no single-letter or `_` variables, no unused constants.

---

## Task 1 — Warm Ink / Warm Paper Themes, Custom Scrollbars & Browser-Local Appearance Controls

### Files & Exact Signatures

1. **`public/components/AppearancePrefs.mjs`** (new, 1 export `export class AppearancePrefs`)
   - `static Theme = Object.freeze({ Dark: 'dark', Light: 'light', Default: 'dark', AllValues: Object.freeze(['dark', 'light']) })`
   - `static ProseFont = Object.freeze({ Sans: 'sans', Serif: 'serif', Default: 'sans', AllValues: Object.freeze(['sans', 'serif']) })`
   - `static ProseSize = Object.freeze({ Min: 14, Max: 20, Step: 1, Default: 16, AllValues: Object.freeze([14, 15, 16, 17, 18, 19, 20]) })`
   - `static StorageKeys = Object.freeze({ Theme: 'worlds.uiTheme', ProseFont: 'worlds.proseFont', ProseSize: 'worlds.proseSize' })`
   - `static Attr = Object.freeze({ Theme: 'data-theme', ProseFont: 'data-prose-font', ProseSize: 'data-prose-size' })`
   - `static defaults()` -> `Readonly<{ theme: string, proseFont: string, proseSize: number }>`
   - `static normalize(rawPrefs)` -> `Readonly<{ theme: string, proseFont: string, proseSize: number }>`
   - `static load(storage)` -> `Readonly<{ theme: string, proseFont: string, proseSize: number }>`
   - `static save(storage, prefs)` -> `Readonly<{ theme: string, proseFont: string, proseSize: number }>`
   - `static applyToDocument(documentRef, prefs)` -> `Readonly<{ theme: string, proseFont: string, proseSize: number }>` (guards `documentRef?.documentElement`, writes `data-theme`, `data-prose-font`, `data-prose-size` — zero `.style`)

2. **`public/styles.css`**
   - Update `:root` tokens to **Warm Ink & Royal Plum** (`color-scheme: dark`), add `--status-danger-solid-text: #ffffff`, `--player-bubble-muted`, `--player-bubble-ghost-border`, `--player-bubble-ghost-hover`, `--player-bubble-pill-bg`, `--scrollbar-track`, `--scrollbar-thumb`, `--scrollbar-thumb-hover`, `--font-serif-editorial`, and `--prose-*` tokens.
   - Add `:root[data-theme="light"]` complete **Warm Paper** light-mode token block (`color-scheme: light`, all surfaces, borders, text, focus ring `#3b5ccc`, buttons, status banners, chat bubbles, ribbons/dividers/change pills, shadows, scrollbars, and >= 4.5:1 light-adapted avatar/accent tokens).
   - Add `:root[data-prose-font="serif"]` and `:root[data-prose-size="14"]`..`:root[data-prose-size="20"]` token overrides.
   - Update `.btn.is-danger` to `color: var(--status-danger-solid-text);`.
   - Add scoped `.turn-card.beat-card-player` rules for `.turn-meta`, `.btn-ghost`, `.btn-ghost:hover`, `.turn-ooc-pill` so controls stay high-contrast on purple in both Dark and Light modes.
   - Update `.chat-view`, `.turn-card.beat-card-player/.beat-card-npc/.beat-card-walkon`, and `.beat-text` for phone-first generous spacing (`14px 16px` / `16px` mobile, `16px 20px` / `20px` `>= 640px`), `var(--prose-font-family)`, `var(--prose-font-size)`, `var(--prose-line-height)`, `var(--prose-letter-spacing)`, `font-weight: 400`.
   - Add sleek `8px` arrowless theme-matched scrollbars (`::-webkit-scrollbar*` + `@supports not selector(::-webkit-scrollbar)` Firefox `scrollbar-width: thin; scrollbar-color: var(--scrollbar-thumb) var(--scrollbar-track)`).
   - Style Settings -> Appearance card (`.appearance-slider`, `min-height: 44px; accent-color: var(--accent-primary);`, `.appearance-size-row`).

3. **`public/index.html`, `public/components/InspectorDrawer.mjs`, `public/app.mjs`**
   - `index.html`: add `<button id="theme-toggle-btn" type="button" class="btn btn-secondary btn-compact" aria-label="Switch color theme">Light</button>` inside `.top-bar-status`.
   - `InspectorDrawer.mjs`:
     - Accept optional `appearancePrefs` and `onChangeAppearance` callback; add `setAppearancePrefs(prefs)` (re-renders via `#renderKeepingFocus()` ONLY when Settings tab is active).
     - Render **Appearance** card at the top of `Settings` `body` **outside and before** `settingsForm`:
       - Theme buttons (`#appearance-theme-dark`, `#appearance-theme-light`)
       - Prose font buttons (`#appearance-font-sans`, `#appearance-font-serif`)
       - Prose font size slider (`#appearance-font-size`, `min="14"`, `max="20"`, `step="1"`) + `#appearance-font-size-value` (`16px`), mutating `#appearancePrefs.proseSize` + readout **in place on `input` without calling `this.render()`** so pointer dragging never resets
       - Reset button (`#appearance-reset-btn`)
   - `app.mjs`:
     - Load & apply `AppearancePrefs` on construction (`AppearancePrefs.load` + `AppearancePrefs.applyToDocument`), sync `#theme-toggle-btn` label (`Light` when dark, `Dark` when light) + `aria-pressed` + `title`, wire `#theme-toggle-btn` click & `InspectorDrawer` `onChangeAppearance` cleanly (without calling `setAppearancePrefs` back down during slider `input`).

4. **Break-It Tests (`tests/appearance-prefs.test.mjs` & `tests/ui.test.mjs`)**
   - `tests/appearance-prefs.test.mjs` (new): tests `AppearancePrefs.normalize`, `load` (missing, corrupt, out-of-range, throwing storage), `save`, and `applyToDocument` (valid & null `documentElement`).
   - `tests/ui.test.mjs`:
     - Add `documentElement = new FakeElement('html')` in `createFakeDomEnvironment()`, `['button', 'theme-toggle-btn']` in `createRootShell()`, `'components/AppearancePrefs.mjs'` in `public/**` allowlist (before `AvatarEditorModal.mjs`), `'/components/AppearancePrefs.mjs'` in `staticAssets`, and permit `:root` + `:root[data-theme="light"]` as CSS token declaration blocks.
     - Add DOM tests: `#theme-toggle-btn` toggles Dark <-> Light, updates `<html>` `data-theme`, persists to `localStorage`, and syncs Settings -> Appearance without stealing focus; Settings -> Appearance switches Theme, Prose Font, Prose Font Size (verifying `#appearance-font-size` element identity is preserved across `input` events — no mid-drag DOM replacement!), and Reset with zero `PUT /api/settings` calls; verify `styles.css` defines custom scrollbar rules and light-mode tokens.

### Verification Commands
- `cd /var/www/demo_stuff/universe/worlds && node --test tests/appearance-prefs.test.mjs tests/ui.test.mjs`
- `cd /var/www/demo_stuff && node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed`
