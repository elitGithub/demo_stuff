# Campaign Favicon, Top-Bar Emblem & Dynamic Page Title — Design Specification

Date: 2026-12-14
Scope: `universe/worlds` (Frontend-only polish; zero backend or DB changes)
Status: Approved (2026-12-14)

---

## 1. Problem Statement

Two small polish gaps in `universe/worlds`:

1. **No favicon or per-campaign visual mark:** `public/index.html` declares no `<link rel="icon">`, so browser tabs show a generic blank icon and multiple open tabs or campaigns look identical. Mobile viewports also lack any visual mark beside the active campaign selector.
2. **Static page title:** `public/index.html` hardcodes `<title>Worlds</title>` and `public/app.mjs` never updates `document.title`, so every open tab reads `Worlds` instead of the active campaign name.

---

## 2. Locked Decisions (2026-12-14 Brainstorm)

| Decision | Choice |
|---|---|
| Generation mechanism | **Procedural deterministic SVG (client-side)** for now, behind a clean module contract so stored/AI campaign icons (`iconUrl`) or alternate generators can be plugged in later without touching callers. |
| Visual style | **Pure geometric sigil / celestial emblem (no letters)**, built on a style registry (`celestial` default) so additional styles can be added or configured later. Matching default **Worlds** emblem when no campaign is active. |
| `document.title` format | Exact trimmed **`<Campaign Title>`** when a campaign is active; **`Worlds`** when no campaign is active (initial load, empty list, or after deleting the last campaign). |
| Surface placement | **Both** dynamic browser `<link rel="icon">` (plus static `/favicon.svg` fallback) **and** a compact `24px` emblem badge (`#campaign-icon-badge`) next to `#campaign-select` in `#top-bar`. |

---

## 3. Architecture & Contracts

### 3.1 Campaign Icon & Title Helper (`public/components/CampaignIcon.mjs`)

Single-export pure browser helper (`export class CampaignIcon`) following the same pattern as `public/components/AppearancePrefs.mjs`:

#### Frozen Constants & Registry
- `CampaignIcon.DefaultTitle = 'Worlds'`
- `CampaignIcon.DefaultFaviconHref = '/favicon.svg'`
- `CampaignIcon.DefaultStyle = 'celestial'`
- `CampaignIcon.Styles = Object.freeze({ Celestial: 'celestial' })`
- `CampaignIcon.Kind = Object.freeze({ Default: 'default', Procedural: 'procedural', Custom: 'custom' })`
- `CampaignIcon.Dom = Object.freeze({ FaviconId: 'app-favicon', FaviconSelector: 'link[rel="icon"]', BadgeKindAttr: 'data-campaign-icon-kind', BadgeStyleAttr: 'data-campaign-icon-style' })`
- Internal frozen style registry mapping `styleId -> rendererFunction({ palette, primaryHash, secondaryHash })`, starting with `celestial`. Unknown style IDs fall back deterministically to `CampaignIcon.DefaultStyle`.

#### Palette Resolution (Zero Raw Colors in `.mjs`)
To satisfy `tests/ui.test.mjs` Screen-Law static checks (zero `#hex`, `rgb(...)`, or `hsl(...)` literals in `.html`/`.mjs`):
- All curated jewel-tone palette colors live strictly inside `:root` in `public/styles.css` as CSS custom properties:
  - 8 campaign palettes (`--campaign-icon-0-bg`, `--campaign-icon-0-fg`, `--campaign-icon-0-accent` through `--campaign-icon-7-*`), aligned with Worlds' existing color families (`plum`, `teal`, `amber`, `rose`, `indigo`, `sage`, `coral`, `slate`) with high contrast (`>= 7:1` foreground on deep jewel backdrop) so icons pop on both dark and light tabs and top bars:
    - `0` (Royal Plum): bg `#2a1940`, fg `#f3e8ff`, accent `#c084fc`
    - `1` (Deep Teal): bg `#113038`, fg `#dcf8fa`, accent `#5eead4`
    - `2` (Burnished Amber): bg `#382610`, fg `#fef3c7`, accent `#fbbf24`
    - `3` (Crimson Rose): bg `#3d1726`, fg `#ffe4ec`, accent `#fb7185`
    - `4` (Midnight Indigo): bg `#19244a`, fg `#e0e7ff`, accent `#818cf8`
    - `5` (Forest Sage): bg `#163326`, fg `#dcfce7`, accent `#6ee7b7`
    - `6` (Terracotta Coral): bg `#3d1f19`, fg `#ffedd5`, accent `#fb923c`
    - `7` (Storm Slate): bg `#222c3a`, fg `#e2e8f0`, accent `#93c5fd`
  - Default Worlds emblem (`public/favicon.svg`) uses the matching Warm Ink & Royal Plum palette (`#211936` tile, `#efe5ff` primary, `#b78bfa` accent) directly inside the standalone `.svg` file — no unused `--campaign-icon-default-*` CSS custom properties are declared in `:root`.
- `CampaignIcon.resolvePalettes(documentRef, windowRef)` resolves the computed style source via `windowRef ?? documentRef?.defaultView ?? null`, then reads each `--campaign-icon-*` custom property from `getComputedStyle(documentRef.documentElement).getPropertyValue(tokenName).trim()`.
- Each resolved token value is validated strictly against either a 3/4/6/8-digit CSS hex color (`/^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i`) or an ASCII named color keyword (`/^[a-z]{3,24}$/i`), rejecting quotes, parentheses, angle brackets, semicolons, and whitespace before SVG interpolation.
- Note for implementation: `tests/ui.test.mjs` enforces `rawHexColorPattern`, `rawFuncColorPattern` (no functional `rgb`/`hsl` call syntax anywhere in `.mjs` code or comments), `inlineStyleAttrPattern`, `domStylePropPattern`, single top-level export, and `code-law-audit` (no single-letter variables such as `i`/`c`/`h` in the FNV-1a hash loop).
- When `getComputedStyle` is unavailable or a token is empty/invalid (e.g., headless Node unit tests), each slot falls back to a distinct, valid SVG 1.1 named color keyword (`indigo`, `lavender`, `violet`, `darkslategray`, `lightcyan`, `turquoise`, `saddlebrown`, `cornsilk`, `gold`, `maroon`, `mistyrose`, `lightcoral`, `navy`, `aliceblue`, `cornflowerblue`, `darkgreen`, `honeydew`, `mediumseagreen`, `sienna`, `papayawhip`, `coral`, `slategray`, `whitesmoke`, `lightskyblue`). None of these contain hex or functional color syntax.

#### Deterministic Celestial Sigil Generator (`celestial` style)
- **Seed:** `campaign.id` (trimmed non-empty string). Seeding by `campaign.id` rather than `title` guarantees a campaign keeps its visual identity when renamed.
- **Hash:** Two independent 32-bit unsigned FNV-1a passes (`seed` and `${seed}|sigil`) so feature selections are uncorrelated.
- **ViewBox:** `0 0 64 64`, `xmlns="http://www.w3.org/2000/svg"`. Presentation attributes only (zero `<style>` tags, zero `style="..."` attributes, zero `<script>`, zero external references) so the SVG renders cleanly under the existing CSP (`default-src 'self'; img-src 'self' blob: data:`).
- **Combinatorial Layers (8 × 8 × 4 × 4 = 1,024 distinct sigils):**
  1. **Tile (`bg`) + Frame (`accent`, 4 variants):** Rounded-square tile (`x="2" y="2" width="60" height="60" rx="14"`) plus one of 4 outer frame treatments (`ring`, `doubleRing`, `octagon`, `cornerArcs`) drawn with bold `2px`–`2.5px` strokes that stay readable at `16px`.
  2. **Primary Celestial Motif (`fg` + `accent`, 8 variants):**
     - `compassStar` (4-point compass star with diamond core and diagonal ticks)
     - `crescentOrbit` (waxing crescent with tilted orbit ring and star pip)
     - `astrolabe` (crossed ecliptic rings with central solar disc and meridian)
     - `hexCrystal` (faceted vertical crystal prism inside a hexagon)
     - `shieldChevron` (pointed heraldic shield with double chevron and crown pip)
     - `sunburst` (central solar disc with 8 radiating rays)
     - `twinDiamonds` (interlocking nested lozenges with central star core)
     - `archGate` (celestial portal arch with keystone star and horizon bar)
  3. **Secondary Accent (`accent`, 4 variants):** `cardinalDots`, `diagonalSparks`, `orbitNodes`, `crownTriple`.
- **Encoding:** `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`.

#### Public Methods
- `static listStyles()` -> `ReadonlyArray<string>`
- `static resolveTitle(campaign)` -> `string`
  - Returns `campaign.title.trim()` when `campaign` is a non-null object with a non-empty trimmed string `title`; otherwise `CampaignIcon.DefaultTitle` (`'Worlds'`).
- `static resolvePalettes(documentRef = null, windowRef = null)` -> `ReadonlyArray<Readonly<{ bg: string, fg: string, accent: string }>>`
- `static renderSvg(seed, options = {})` -> `string`
  - `options`: `{ style?: string, palettes?: ReadonlyArray<{ bg: string, fg: string, accent: string }>, documentRef?: Document | null, windowRef?: Window | null }`.
  - Throws `TypeError` if `seed` is not a string or is empty/whitespace-only (`seed.trim().length === 0`).
- `static toDataUri(svgMarkup)` -> `string`
  - Throws `TypeError` if `svgMarkup` is not a string or is empty/whitespace-only (`svgMarkup.trim().length === 0`).
- `static resolveIcon(campaign, options = {})` -> `Readonly<{ href: string, kind: string, style: string, seed: string, svg: string | null }>`
  - Extracts `normalizedId = typeof campaign?.id === 'string' ? campaign.id.trim() : ''`.
  - If `campaign` is a non-null object with a safe same-origin relative `iconUrl` (trimmed string starting with `/`, not starting with `//`, containing no backslashes `\`, whitespace, or ASCII control characters `[\u0000-\u001f\u007f]`), returns `{ href: trimmedUrl, kind: 'custom', style: normalizedStyle, seed: normalizedId, svg: null }`. (Future hook for stored/AI icons.)
  - Else if `normalizedId.length > 0`, renders the procedural SVG for `normalizedId` and returns `{ href: dataUri, kind: 'procedural', style: normalizedStyle, seed: normalizedId, svg }`.
  - Else returns `{ href: CampaignIcon.DefaultFaviconHref, kind: 'default', style: normalizedStyle, seed: '', svg: null }`.
- `static applyTitle(documentRef = null, campaign = null)` -> `string`
  - Computes `title = CampaignIcon.resolveTitle(campaign)`.
  - Sets `documentRef.title = title` when `documentRef` is a non-null object, and returns `title`.
- `static applyIcon({ documentRef = null, windowRef = null, badgeElement = null, campaign = null, style = CampaignIcon.DefaultStyle } = {})` -> `Readonly<{ href: string, kind: string, style: string, seed: string, svg: string | null }>`
  - Resolves `icon = CampaignIcon.resolveIcon(campaign, { style, documentRef, windowRef })`.
  - When `documentRef` is a non-null object, locates the favicon element via `documentRef.getElementById?.('app-favicon') ?? documentRef.querySelector?.('#app-favicon') ?? documentRef.querySelector?.('link[rel="icon"]') ?? null`. If absent and `documentRef.head` supports `append` and `documentRef.createElement` is a function, creates `<link>` with `setAttribute('id', 'app-favicon')` and `setAttribute('rel', 'icon')` and appends it to `documentRef.head`.
  - Updates the favicon link strictly via `setAttribute`/`removeAttribute`: sets `href` to `icon.href`; for `kind === 'custom'` calls `removeAttribute('type')` so raster endpoints auto-detect, otherwise calls `setAttribute('type', 'image/svg+xml')`.
  - When `badgeElement` is a non-null object with `setAttribute`, sets `src` to `icon.href`, `data-campaign-icon-kind` to `icon.kind`, and `data-campaign-icon-style` to `icon.style`.
  - Returns `icon`.
- `static applyToDocument({ documentRef = null, windowRef = null, badgeElement = null, campaign = null, style = CampaignIcon.DefaultStyle } = {})` -> `Readonly<{ title: string, href: string, kind: string, style: string, seed: string }>`
  - Composes `CampaignIcon.applyTitle(documentRef, campaign)` and `CampaignIcon.applyIcon({ documentRef, windowRef, badgeElement, campaign, style })` and returns the frozen summary object.

### 3.2 Default Static Favicon (`public/favicon.svg`)

Standalone static SVG asset served at `/favicon.svg` by the existing `Router.mjs` static handler (`Security.resolveStaticFile` already maps `.svg` -> `image/svg+xml`):
- Matches the `celestial` visual language: `64x64` viewBox, Warm Ink & Royal Plum palette (`#211936` rounded tile, `#b78bfa` orbital ring and frame, `#efe5ff` stylized armillary/world arcs and central north star).
- Zero `<style>` tags, zero `style="..."` attributes, zero scripts, zero external URLs.

### 3.3 Markup & Styling (`public/index.html`, `public/styles.css`)

1. **`public/index.html`:**
   - In `<head>`, right after `<title>Worlds</title>`:
     ```html
     <link id="app-favicon" rel="icon" type="image/svg+xml" href="/favicon.svg">
     ```
   - In `#top-bar .top-bar-campaign`, directly before `#campaign-select` (after `.brand-mark` and its sr-only `<label>`):
     ```html
     <img id="campaign-icon-badge" class="campaign-icon-badge" src="/favicon.svg" alt="" width="24" height="24" aria-hidden="true">
     ```
     Using `<img>` lets the badge reuse the exact same `href` as the favicon (data URI, `/favicon.svg`, or future `/api/campaigns/:id/icon`), avoids `innerHTML`/SVG DOM injection, keeps `aria-hidden="true"` so `#campaign-select` remains the sole accessible name announcement, and works seamlessly with `FakeElement` in `tests/ui.test.mjs`.
2. **`public/styles.css`:**
   - Add `--campaign-icon-0-{bg,fg,accent}` .. `--campaign-icon-7-{bg,fg,accent}` inside `:root`.
   - Add `.campaign-icon-badge`:
     ```css
     .campaign-icon-badge {
       width: 24px;
       height: 24px;
       flex: 0 0 auto;
       display: block;
       border-radius: var(--radius-sm);
       border: 1px solid var(--border-subtle);
       background-color: var(--bg-surface-elevated);
       object-fit: cover;
     }
     ```
   - Zero raw colors outside `:root` / `:root[data-theme="light"]`. Phone-first check: `24px` fixed badge beside `.campaign-select` (`flex: 1 1 160px; min-width: 140px`) wraps cleanly inside `.top-bar-campaign` at narrow phone widths (`>= 320px`).

### 3.4 App Integration (`public/app.mjs`)

- Import `CampaignIcon` from `./components/CampaignIcon.mjs`.
- Query `this.#campaignIconBadge = this.#rootElement.querySelector('#campaign-icon-badge');` in the `WorldsApp` constructor.
- Add `#iconStyle = CampaignIcon.DefaultStyle`, `#lastDocumentTitle = null`, and `#lastCampaignIconKey = null`.
- Add `#syncDocumentIdentity(activeCampaign)`:
  - Computes `nextTitle = CampaignIcon.resolveTitle(activeCampaign)`.
  - Computes collision-free `nextIconKey = JSON.stringify([typeof activeCampaign?.id === 'string' ? activeCampaign.id.trim() : '', typeof activeCampaign?.iconUrl === 'string' ? activeCampaign.iconUrl.trim() : '', this.#iconStyle])`.
  - When `nextTitle !== this.#lastDocumentTitle`: calls `CampaignIcon.applyTitle(this.#documentRef, activeCampaign)` and updates `this.#lastDocumentTitle = nextTitle`.
  - When `nextIconKey !== this.#lastCampaignIconKey`: calls `CampaignIcon.applyIcon({ documentRef: this.#documentRef, windowRef: this.#windowRef, badgeElement: this.#campaignIconBadge, campaign: activeCampaign, style: this.#iconStyle })` and updates `this.#lastCampaignIconKey = nextIconKey`.
  - Because title and icon keys are tracked and applied independently, renaming a campaign updates `document.title` without touching the favicon `<link>`, switching between two campaigns with identical titles updates the favicon/badge without redundantly rewriting `document.title`, and unrelated `#renderTopBar()` polls touch neither.
- Call `#syncDocumentIdentity(null)` in the `WorldsApp` constructor (establishing default `Worlds` + `/favicon.svg` cleanly before `init()` resolves) and call `#syncDocumentIdentity(activeCampaign)` in `#renderTopBar()` (covering `init()`, `selectCampaign()`, campaign creation, campaign rename via `#applyUpdatedCampaign()`, and deleting either a non-active or the last active campaign).

### 3.5 Test Harness & Verification Updates

1. **`tests/campaign-icon.test.mjs`** (new focused unit test file):
   - Determinism: identical `campaign.id` yields identical SVG and data URI; distinct IDs produce varied palettes/motifs/frames/accents across a realistic sample.
   - Style registry: `listStyles()` includes `'celestial'`, unknown style gracefully falls back to `'celestial'`.
   - Future `iconUrl` hook: safe relative path (`/api/campaigns/c1/icon?v=1`) returns `kind: 'custom'` (with `seed: ''` if `id` is absent); unsafe URLs (`javascript:...`, `//evil.example/x`, `/\evil.example`, `http://...`, `data:...`, strings with whitespace/control chars) are rejected and fall back to procedural SVG.
   - CSS token palette resolution: reads `--campaign-icon-*` from `windowRef.getComputedStyle(documentRef.documentElement)` (and falls back to `documentRef.defaultView`), rejects unsafe/malformed CSS values (e.g., `" onclick="...`), and falls back cleanly to SVG named keywords when `getComputedStyle` is absent.
   - `resolveTitle`, `applyTitle`, `applyIcon`, and `applyToDocument`: updates `document.title`, updates existing `<link id="app-favicon">` via `setAttribute`/`removeAttribute` (falling back to `link[rel="icon"]` or creating one in `document.head` when absent), updates `#campaign-icon-badge` `src` and data attributes, and degrades cleanly when `documentRef` or `badgeElement` is null.
   - Input guards: `renderSvg` and `toDataUri` throw `TypeError` on non-string, empty, or whitespace-only inputs.
   - Output hygiene: generated SVG contains no `<script`, no `style=`, no `<style`, no `on*=` attributes, and parses cleanly as well-formed `<svg ...>...</svg>`.
2. **`tests/ui.test.mjs`**:
   - Update `matchesSelector()` in `createFakeDomEnvironment()` to support `tag[attr="val"]` (so `link[rel="icon"]` resolves cleanly alongside `meta[name="..."]`).
   - Update `createFakeDomEnvironment()` to include `head` (containing the CSRF `<meta>` and `<link id="app-favicon" rel="icon" type="image/svg+xml" href="/favicon.svg">`) and `title: 'Worlds'`, with `querySelector` and `getElementById` searching `head` before `body`.
   - Update `createRootShell()` to include `['img', 'campaign-icon-badge']` initialized with `setAttribute('src', '/favicon.svg')`.
   - Update the `public/**` allowlist with `'components/CampaignIcon.mjs'` and `'favicon.svg'`, the required CSS class list with `'.campaign-icon-badge'`, and `staticAssets` with `['/favicon.svg', 'image/svg+xml']` and `['/components/CampaignIcon.mjs', 'application/javascript; charset=utf-8']`.
   - Add integration tests verifying:
     - Initial boot with zero campaigns keeps `document.title === 'Worlds'` and `/favicon.svg` on both `#app-favicon` and `#campaign-icon-badge`.
     - Selecting campaign A sets `document.title` to campaign A's title and sets a `data:image/svg+xml` favicon + badge; switching to campaign B updates `document.title` to B and changes the favicon/badge to B's distinct SVG.
     - Renaming the active campaign updates `document.title` immediately while keeping the same campaign sigil (since it is seeded by `id`).
     - Deleting the last active campaign reverts `document.title` to `'Worlds'` and both `#app-favicon` and `#campaign-icon-badge` to `/favicon.svg`.
     - Re-rendering the top bar without a campaign change does not redundantly overwrite the favicon `<link>` href.
   - Static audit in `tests/ui.test.mjs` continues to pass unchanged (zero raw hex/rgb/hsl in `.html`/`.mjs`, zero inline styles, zero `innerHTML`, zero emojis, single export per `.mjs`).

---

## 4. Files Touched

- New: `public/favicon.svg`
- New: `public/components/CampaignIcon.mjs`
- New: `tests/campaign-icon.test.mjs`
- Modified: `public/index.html`
- Modified: `public/styles.css`
- Modified: `public/app.mjs`
- Modified: `tests/ui.test.mjs`

Zero changes to `src/server.mjs`, `src/http/Router.mjs`, `src/store/*`, or database schema.
