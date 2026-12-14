# Campaign Favicon, Top-Bar Emblem & Dynamic Page Title — Implementation Plan

Date: 2026-12-14
Spec: `docs/superpowers/specs/2026-12-14-campaign-favicon-and-title-design.md`
Scope: `universe/worlds`
Status: Approved (2026-12-14; Task 1 complete, awaiting operator commit before Task 2)

## Task 1 — `CampaignIcon` Module, Static `/favicon.svg` & Unit Tests

### Exact Files & Changes

1. **`public/favicon.svg`** (new)
   - Standalone `64x64` (`viewBox="0 0 64 64"`, `xmlns="http://www.w3.org/2000/svg"`) Warm Ink & Royal Plum default Worlds emblem:
     - Rounded tile (`x="2" y="2" width="60" height="60" rx="14" fill="#211936"`).
     - Subtle outer ring and orbital arcs (`#b78bfa`) framing a stylized armillary sphere (`#efe5ff`) with a crisp central 4-point north star (`#efe5ff`).
     - Presentation attributes only: zero `<style>`, zero `style=`, zero `<script>`, zero external references, zero emojis.

2. **`public/components/CampaignIcon.mjs`** (new)
   - Single top-level export: `export class CampaignIcon`.
   - Frozen public constants:
     - `CampaignIcon.DefaultTitle = 'Worlds'`
     - `CampaignIcon.DefaultFaviconHref = '/favicon.svg'`
     - `CampaignIcon.DefaultStyle = 'celestial'`
     - `CampaignIcon.Styles = Object.freeze({ Celestial: 'celestial' })`
     - `CampaignIcon.Kind = Object.freeze({ Default: 'default', Procedural: 'procedural', Custom: 'custom' })`
     - `CampaignIcon.Dom = Object.freeze({ FaviconId: 'app-favicon', FaviconSelector: 'link[rel="icon"]', BadgeKindAttr: 'data-campaign-icon-kind', BadgeStyleAttr: 'data-campaign-icon-style' })`
   - Frozen private tables/constants (zero magic strings/numbers, zero unused keys, zero raw hex/rgb/hsl literals, zero single-letter variables, zero prose `//` comments):
     - 8 palette slot descriptors mapping `--campaign-icon-{0..7}-{bg,fg,accent}` CSS custom property names to valid SVG 1.1 named color fallbacks (`indigo`/`lavender`/`violet`, `darkslategray`/`lightcyan`/`turquoise`, `saddlebrown`/`cornsilk`/`gold`, `maroon`/`mistyrose`/`lightcoral`, `navy`/`aliceblue`/`cornflowerblue`, `darkgreen`/`honeydew`/`mediumseagreen`, `sienna`/`papayawhip`/`coral`, `slategray`/`whitesmoke`/`lightskyblue`).
     - Safe color validation patterns: `/^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i` and `/^[a-z]{3,24}$/i` (must NOT contain any literal hex color or functional `rgb`/`hsl` call syntax anywhere in code or JSDoc).
     - Safe same-origin `iconUrl` check: trimmed non-empty string starting with `'/'`, NOT starting with `'//'`, rejecting backslashes `'\\'`, whitespace, and ASCII control chars `/[\u0000-\u001f\u007f\s\\]/`.
     - FNV-1a 32-bit unsigned hash helper (`#hashSeed(seedText)`), called with `normalizedSeed` (primary hash) and `${normalizedSeed}|sigil` (secondary hash) — using descriptive loop variables (`charIndex`, `hashValue`), never single letters.
     - Frozen style registry `#StyleRenderers = Object.freeze({ [CampaignIcon.Styles.Celestial]: CampaignIcon.#renderCelestialSvg })`.
     - `celestial` renderer combining 8 palettes × 8 bold `64x64` motifs (`compassStar`, `crescentOrbit`, `astrolabe`, `hexCrystal`, `shieldChevron`, `sunburst`, `twinDiamonds`, `archGate`) × 4 frames (`ring`, `doubleRing`, `octagon`, `cornerArcs`) × 4 secondary accents (`cardinalDots`, `diagonalSparks`, `orbitNodes`, `crownTriple`) = 1,024 deterministic SVG emblems.
   - Public static methods (complete tag-only JSDoc `@param`, `@returns`, `@throws` on every method):
     - `static listStyles()` -> `ReadonlyArray<string>`
     - `static resolveTitle(campaign = null)` -> `string`
     - `static resolvePalettes(documentRef = null, windowRef = null)` -> `ReadonlyArray<Readonly<{bg: string, fg: string, accent: string}>>` (resolves view via `windowRef ?? documentRef?.defaultView ?? null`, safely catches `getComputedStyle` errors)
     - `static renderSvg(seed, options = {})` -> `string` (throws `TypeError` when `seed` is not a non-empty trimmed string; accepts `{ style, palettes, documentRef, windowRef }`; validates custom `palettes` entries through the same safe-color validator)
     - `static toDataUri(svgMarkup)` -> `string` (throws `TypeError` when `svgMarkup` is not a non-empty trimmed string; returns `data:image/svg+xml;charset=utf-8,${encodeURIComponent(trimmed)}`)
     - `static resolveIcon(campaign = null, options = {})` -> `Readonly<{href: string, kind: string, style: string, seed: string, svg: string | null}>`
     - `static applyTitle(documentRef = null, campaign = null)` -> `string`
     - `static applyIcon(options = {})` -> `Readonly<{href: string, kind: string, style: string, seed: string, svg: string | null}>` (updates favicon via `setAttribute`/`removeAttribute` using `getElementById('app-favicon') ?? querySelector('#app-favicon') ?? querySelector('link[rel="icon"]')`, creates `<link id="app-favicon" rel="icon">` in `documentRef.head` when absent, updates `badgeElement` via `setAttribute('src', ...)`, `setAttribute('data-campaign-icon-kind', ...)`, `setAttribute('data-campaign-icon-style', ...)`)
     - `static applyToDocument(options = {})` -> `Readonly<{title: string, href: string, kind: string, style: string, seed: string}>`

3. **`tests/campaign-icon.test.mjs`** (new)
   - Break-it unit tests (following all code laws: frozen test constants, no magic strings, no single-letter variables, tag-only JSDoc):
     - Determinism & uniqueness: identical `campaign.id` yields byte-identical SVG and data URI; 16 distinct campaign IDs span multiple palettes, motifs, frames, and accents with zero collisions.
     - Style registry: `listStyles()` includes `'celestial'`; unknown/empty/non-string `style` falls back cleanly to `'celestial'`.
     - Input guards: `renderSvg` and `toDataUri` throw `TypeError` on `null`, `undefined`, numbers, `''`, and `'   '`.
     - `resolveTitle`: trims valid title, falls back to `'Worlds'` on `null`, `undefined`, missing `title`, non-string `title`, or whitespace-only `title`.
     - `iconUrl` security: safe relative path (`/api/campaigns/camp-1/icon?v=2`) returns `kind: 'custom'` (and `seed: ''` when `id` is absent); unsafe URLs (`javascript:alert(1)`, `//evil.example/x.png`, `/\\evil.example/x.png`, `https://evil.example/x.png`, `data:image/svg+xml,<svg/>`, `/bad path`, `/bad\npath`) are rejected and fall back to procedural SVG (or default when `id` is absent).
     - CSS token palette resolution: reads valid hex/named tokens from `windowRef.getComputedStyle(documentElement)` and falls back to `documentRef.defaultView`; rejects malicious CSS values (`" onload="alert(1)`, `url(https://evil.example)`, `red; fill:blue`) back to safe named defaults; degrades gracefully when `getComputedStyle` throws or is absent.
     - SVG output hygiene: zero `<script`, zero `<style`, zero `style=`, zero `on*=` attributes, starts with `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">` and ends with `</svg>`, decoded data URI matches rendered SVG.
     - `applyTitle`, `applyIcon`, and `applyToDocument`: updates `documentRef.title`, updates existing `#app-favicon`, falls back to `link[rel="icon"]`, creates `<link id="app-favicon" rel="icon">` in `documentRef.head` when missing, removes `type` attribute on `kind: 'custom'` and restores `image/svg+xml` on `procedural`/`default`, updates `badgeElement` `src`/`data-campaign-icon-kind`/`data-campaign-icon-style`, and no-ops safely on null `documentRef`/`badgeElement`.

4. **`tests/ui.test.mjs`** (allowlist & static asset registration for Task 1)
   - Add `'components/CampaignIcon.mjs'` (alphabetically between `'components/CampaignBuilderModal.mjs'` and `'components/CampaignModal.mjs'`) and `'favicon.svg'` (alphabetically between `...BundledFontFiles` and `'index.html'`) to the `public/**` `relativePaths` allowlist (`:1560-1590`).
   - Add `['/favicon.svg', 'image/svg+xml']` and `['/components/CampaignIcon.mjs', 'application/javascript; charset=utf-8']` to `staticAssets` (`:2865-2890`).

### Verification Commands (Task 1)
- `cd /var/www/demo_stuff/universe/worlds && node --test tests/campaign-icon.test.mjs tests/ui.test.mjs`
- `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed`

---

## Task 2 — Top-Bar Badge, `<link rel="icon">`, CSS Tokens, `WorldsApp` Wiring, Integration Tests & Ledger

### Exact Files & Changes

1. **`public/index.html`**
   - Add `<link id="app-favicon" rel="icon" type="image/svg+xml" href="/favicon.svg">` directly after `<title>Worlds</title>` (`:7`).
   - Add `<img id="campaign-icon-badge" class="campaign-icon-badge" src="/favicon.svg" alt="" width="24" height="24" aria-hidden="true">` inside `.top-bar-campaign` directly before `<select id="campaign-select" ...>` (`:17`).

2. **`public/styles.css`**
   - Inside `:root` (right after `--accent-coral: #a65749;` at `:161`), add the 24 `--campaign-icon-{0..7}-{bg,fg,accent}` CSS custom properties with the exact hex values from Spec 3.1.
   - Right after `.brand-mark` (`:500`), add `.campaign-icon-badge` using only CSS variables (`width: 24px; height: 24px; flex: 0 0 auto; display: block; border-radius: var(--radius-sm); border: 1px solid var(--border-subtle); background-color: var(--bg-surface-elevated); object-fit: cover;`).

3. **`public/app.mjs`**
   - Import `{ CampaignIcon } from './components/CampaignIcon.mjs'` (alphabetically between `CampaignBuilderModal` and `CampaignModal`).
   - Add frozen static `#Identity` constants (`BadgeSelector: '#campaign-icon-badge'`).
   - Add private fields: `#campaignIconBadge`, `#iconStyle = CampaignIcon.DefaultStyle`, `#lastDocumentTitle = null`, `#lastCampaignIconKey = null`.
   - In `constructor`:
     - Query `this.#campaignIconBadge = this.#rootElement.querySelector(WorldsApp.#Identity.BadgeSelector);` alongside `#campaignSelect`.
     - Call `this.#syncDocumentIdentity(null);` after `AppearancePrefs.applyToDocument(...)` and element queries.
   - Add private method `#syncDocumentIdentity(activeCampaign)` (2 callers: `constructor` and `#renderTopBar()`):
     - Computes `nextTitle = CampaignIcon.resolveTitle(activeCampaign)` and `nextIconKey = JSON.stringify([typeof activeCampaign?.id === WorldsApp.#ValueType.String ? activeCampaign.id.trim() : WorldsApp.#EmptyText, typeof activeCampaign?.iconUrl === WorldsApp.#ValueType.String ? activeCampaign.iconUrl.trim() : WorldsApp.#EmptyText, this.#iconStyle])`.
     - When `nextTitle !== this.#lastDocumentTitle`: calls `CampaignIcon.applyTitle(this.#documentRef, activeCampaign)` and sets `this.#lastDocumentTitle = nextTitle`.
     - When `nextIconKey !== this.#lastCampaignIconKey`: calls `CampaignIcon.applyIcon({ documentRef: this.#documentRef, windowRef: this.#windowRef, badgeElement: this.#campaignIconBadge, campaign: activeCampaign, style: this.#iconStyle })` and sets `this.#lastCampaignIconKey = nextIconKey`.
   - In `#renderTopBar()`: call `this.#syncDocumentIdentity(activeCampaign);` right after `const activeCampaign = this.#getActiveCampaign();`.

4. **`tests/ui.test.mjs`**
   - Update `matchesSelector(element, selector)` (`:766-781`) to support general `tag[attr="val"]` (replacing the narrow `meta[name="..."]` check so both `meta[name="worlds-csrf"]` and `link[rel="icon"]` work).
   - Update `createFakeDomEnvironment()` (`:784-891`):
     - Create `headElement = new FakeElement('head')`, append `metaTag` and `faviconLink` (`<link id="app-favicon" rel="icon" type="image/svg+xml" href="/favicon.svg">`).
     - Expose `head: headElement` and `title: 'Worlds'` on `documentRef`.
     - Search `headElement.querySelector(...)` before `bodyElement.querySelector(...)` in `documentRef.getElementById` and `documentRef.querySelector`.
   - Update `createRootShell()` (`:902-930`) to include `['img', 'campaign-icon-badge']` initialized with `node.setAttribute('src', '/favicon.svg')`.
   - Add `'.campaign-icon-badge'` to the required CSS class list in the static audit (`:1635-1710`) and assert `indexHtml.includes('<link id="app-favicon" rel="icon" type="image/svg+xml" href="/favicon.svg">')`.
   - Add integration tests covering:
     - Boot with zero campaigns -> `documentRef.title === 'Worlds'`, `#app-favicon` `href === '/favicon.svg'`, `#campaign-icon-badge` `src === '/favicon.svg'`.
     - Boot / select campaign A -> `documentRef.title === campaignA.title`, `#app-favicon` `href` and `#campaign-icon-badge` `src` equal the same `data:image/svg+xml;charset=utf-8,...` URI; switching to campaign B updates `documentRef.title` to B's title and switches both favicon and badge to a distinct SVG data URI.
     - Renaming active campaign A updates `documentRef.title` immediately while preserving the exact same favicon/badge href (and without re-calling `setAttribute('href', ...)` on `#app-favicon`).
     - Deleting the last active campaign reverts `documentRef.title` to `'Worlds'` and resets both `#app-favicon` `href` and `#campaign-icon-badge` `src` to `'/favicon.svg'`.
     - Unrelated top-bar re-render (e.g., health poll / findings refresh) does not redundantly overwrite `#app-favicon` `href`.

5. **`docs/MAJOR-TASKS-LEDGER.md`** & Plan/Spec status updates
   - Record `Campaign Favicon, Top-Bar Emblem & Dynamic Page Title` under `Completed Foundations` in `docs/MAJOR-TASKS-LEDGER.md` upon Task 2 completion.

### Verification Commands (Task 2)
- `cd /var/www/demo_stuff/universe/worlds && node --test tests/campaign-icon.test.mjs tests/ui.test.mjs`
- `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed`
