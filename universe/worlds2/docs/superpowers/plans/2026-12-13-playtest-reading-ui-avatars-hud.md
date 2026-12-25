# Playtest Reading UI, Image Avatars & Live HUD — Implementation Plan

Date: 2026-12-13
Spec: `docs/superpowers/specs/2026-12-13-playtest-reading-ui-avatars-hud-design.md`
Scope: `universe/worlds` (Phase 1 of **UI & Workspace Overhaul**)
Status: Complete (Tasks 1–4 finished 2026-12-13; Tasks 1–3 committed `a08a08a`, `5eec6d4`, `a4c5dee`; Task 4 ready to commit)

## Code-Law & Verification Checklist (Applies to Every Task)

- Every touched JS/MJS file (including `tests/` and `public/`) passes `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed` with zero hits before reporting back.
- Tag-only JSDoc on every touched function/method (`@param` with `[optional]` brackets for defaults, `@returns`, `@throws`), zero prose `//` comments, braces always, no single-letter or `_` identifiers, no unused symbols/constants, no inline magic strings/numbers outside frozen `Settings`/fixture/enum declarations, no single-caller private helpers, no defensive `??` on guaranteed values.
- One declaration per file; enums use TitleCase cases with `label()`.
- `tests/ui.test.mjs` static audit across `public/**`: zero `style=`, zero `.style`, zero `innerHTML`/`outerHTML`, zero raw hex/`rgb`/`hsl` colors in `.html`/`.mjs` or outside `:root` in `styles.css`, zero emojis, zero `//` comments, exactly 1 top-level `export` per `.mjs` file, and exact `public/**` allowlist updated whenever a new component module is added.
- Tests use isolated databases only (in-memory SQLite or temporary files removed in cleanup).

---

## Task 1 — Avatar Storage (Schema v14), Image Validation, OpenRouter Image Generation & API Routes

### Files & Exact Signatures

1. **`src/store/AvatarImage.mjs`** (new)
   - `static Settings`: `MaxBytes: 256 * 1024`, `MaxGeneratedBytes: 8 * 1024 * 1024`, `MaxPromptChars: 2000`, `AllowedMimeTypes: Object.freeze(['image/webp', 'image/jpeg', 'image/png'])`, `AllowedMimeTypeSet`, `DataUriPattern`.
   - `static isAllowedMimeType(mimeType)` -> `boolean`
   - `static matchesMagicBytes(mimeType, buffer)` -> `boolean` (checks WebP `RIFF....WEBP`, JPEG `FF D8 FF`, PNG `89 50 4E 47 0D 0A 1A 0A`).
   - `static decodeAndValidate(mimeType, dataBase64, { maxBytes = AvatarImage.Settings.MaxBytes } = {})` -> `Readonly<{ mimeType: string, imageBlob: Buffer, byteLength: number }>` (throws `RangeError` with `statusCode = 400` on invalid MIME/base64/magic mismatch, `statusCode = 413` on oversized decoded buffer).
   - `static parseDataUri(dataUri, { maxBytes = AvatarImage.Settings.MaxGeneratedBytes } = {})` -> `Readonly<{ mimeType: string, dataBase64: string, imageBlob: Buffer, byteLength: number }>` (strictly requires `data:image/(webp|jpeg|png);base64,...`; rejects `http:`, `https:`, `file:`, SVG, or mismatched magic bytes).
   - `static normalizePrompt(rawPrompt)` -> `string` (trimmed string, `<= 2000` chars, no NUL characters).

2. **`src/store/schema.sql` & `src/store/SchemaUpgrades.mjs`**
   - `schema.sql`: add `character_avatars` table (`character_id TEXT PRIMARY KEY REFERENCES characters(id) ON DELETE CASCADE`, `mime_type TEXT NOT NULL CHECK (mime_type IN ('image/webp', 'image/jpeg', 'image/png'))`, `image_blob BLOB NOT NULL`, `prompt TEXT NOT NULL DEFAULT ''`, `updated_at TEXT NOT NULL`).
   - `SchemaUpgrades.mjs`: bump `Latest = 14`; add step `14` running `CREATE TABLE IF NOT EXISTS character_avatars (...)` cleanly without touching `local_change_seq`.

3. **`src/store/SqliteStore.mjs`**
   - Settings: add `avatarImageModel: ''` to `getSettings()` defaults and `allowedKeys` in `updateSettings(patch)` (must be a string without CR/LF/NUL; trimmed; bumps `local_change_seq` only when changed).
   - Character projections: update all 6 SQL queries feeding `#mapCharacter` (`listCharacters`, `getCharacter`, `createCharacter`, `updateCharacter`, `setCardFiledFactIds`, `listBrainCharacters`) to `LEFT JOIN character_avatars ca ON ca.character_id = c.id` with table-qualified `c.*` and `ca.updated_at AS avatar_updated_at, ca.prompt AS avatar_prompt` (never selecting `ca.image_blob`).
   - `#mapCharacter(row)`: include `hasAvatar: row.avatar_updated_at !== null && row.avatar_updated_at !== undefined`, `avatarUpdatedAt: row.avatar_updated_at ?? null`, `avatarPrompt: typeof row.avatar_prompt === 'string' ? row.avatar_prompt : ''`.
   - New avatar methods (transactional, bumping `sync_meta.local_change_seq` on mutation):
     - `getCharacterAvatar(campaignId, characterId)` -> `{ characterId: string, mimeType: string, imageBlob: Buffer, prompt: string, updatedAt: string } | null`
     - `upsertCharacterAvatar(campaignId, characterId, { mimeType, imageBlob, prompt = '' })` -> `object | null` (returns updated `#mapCharacter` DTO, or `null` if campaign/character does not exist)
     - `deleteCharacterAvatar(campaignId, characterId)` -> `object | null` (idempotent if avatar already absent; returns updated `#mapCharacter` DTO, or `null` if campaign/character does not exist)

4. **`src/openrouter/ModelCatalog.mjs` & `src/server.mjs`**
   - `ModelCatalog.mjs`:
     - Bump `#CacheVersion = 3`.
     - Parse `rawEntry.architecture?.output_modalities` in `refresh()` (lowercase trimmed string array, deduplicated; fallback `['text']`), storing `outputModalities`, `supportsImageOutput` (`outputModalities.includes('image')`), and `isImageOnly` (`supportsImageOutput && !outputModalities.includes('text')`).
     - Copy `outputModalities`, `supportsImageOutput`, `isImageOnly` in disk-cache hydration (constructor).
     - Add instance method `getModel(modelId)` -> cached frozen model object or `null`.
   - `src/server.mjs`: include non-empty `settings.avatarImageModel` in `configuredIdsProvider()`.

5. **`src/openrouter/ReplyLogAction.mjs` & `src/openrouter/OpenRouterClient.mjs`**
   - `ReplyLogAction.mjs`: add `GenerateAvatar: 'generate_avatar'` to enum, `AllValues`, and `label()` (`'Generate Avatar'`).
   - `OpenRouterClient.mjs`:
     - Add `async generateImage({ model, prompt, modalities, aspectRatio = '1:1', campaignId = null, signal = null, logContext = null })` -> `Promise<Readonly<{ mimeType: string, dataBase64: string, byteLength: number, model: string, usage: object, spendId: string | null }>>`.
     - Posts to `${baseUrl}/chat/completions` with `{ model, messages: [{ role: 'user', content: prompt }], modalities, image_config: { aspect_ratio: aspectRatio }, stream: false }`.
     - Extracts first image URL from `message.images[0].image_url.url`, `message.images[0].url`, or `message.content` array part `{ type: 'image_url', image_url: { url } }`; validates via `AvatarImage.parseDataUri`; throws clear non-retryable error on refusal or missing image.
     - Records spend via `onSpend` using `SpendStage.Muse`; logs `ReplyLogAction.GenerateAvatar` with compact metadata summary (`Generated <mime> (<bytes> bytes), promptChars=<n>`) in `reply` — never logging base64 blobs (and stripping `data:image/...;base64,...` strings if an error body contains one).

6. **`src/http/Security.mjs`, `src/http/Router.mjs`, `public/api.mjs`**
   - `Security.mjs`: update `SecurityHeaders['Content-Security-Policy']` to `"default-src 'self'; img-src 'self' blob: data:; frame-ancestors 'none'; form-action 'none'"`.
   - `Router.mjs`:
     - Add `'avatarImageModel'` to `#SettingsAllowedKeys`; on `PUT /api/settings`, validate non-empty `avatarImageModel` via `ModelCatalog.isValidModelId` (`400` if invalid).
     - Add 7-segment `POST /api/campaigns/:id/characters/:charId/avatar/generate` to `isLlmRoute()` (`RateLimiter.Bucket.Llm`).
     - Implement routes:
       - `GET /api/campaigns/:id/characters/:charId/avatar`: `404` if missing, `ETag: "avatar-<charId>-<updatedAt>"`, `304` on `If-None-Match` match, merges `Security.SecurityHeaders` then overrides `Cache-Control` (`private, max-age=31536000, immutable` when `?v=` matches `updatedAt`, else `no-store`), raw binary body with `Content-Type` & `Content-Length`.
       - `PUT /api/campaigns/:id/characters/:charId/avatar` (CSRF): `Security.readJsonBody(request, { maxBytes: 384 * 1024 })`, strict keys `['mimeType', 'dataBase64', 'prompt']`, `AvatarImage.decodeAndValidate`, returns `200 { character }`.
       - `DELETE /api/campaigns/:id/characters/:charId/avatar` (CSRF): returns `200 { character }` (`404` if campaign/character missing).
       - `POST /api/campaigns/:id/characters/:charId/avatar/generate` (CSRF, LLM rate limit): strict keys `['model', 'prompt']`; explicit `503` if OpenRouter API key missing; validates `ModelCatalog.isValidModelId(model)` and rejects cached model with `!entry.supportsImageOutput` (`400`); selects `modalities: entry?.isImageOnly ? ['image'] : ['image', 'text']`; returns `200 { mimeType, dataBase64, model, prompt, usage }`.
   - `public/api.mjs`: add `characterAvatarUrl(campaignId, characterId, updatedAt)`, `saveCharacterAvatar(campaignId, characterId, payload)`, `deleteCharacterAvatar(campaignId, characterId)`, `generateCharacterAvatar(campaignId, characterId, payload)`.

### Task 1 Break-It Tests
- Update schema-version assertions (`13 -> 14`) across existing store tests and `ReplyLogAction` count (`29 -> 30`) in `tests/openrouter.test.mjs` and `tests/reply-log.test.mjs`.
- New `tests/avatars.test.mjs`:
  - `SchemaUpgrades` v13 -> v14 idempotency and `ON DELETE CASCADE` when character or campaign is deleted.
  - `AvatarImage`: valid WebP/JPEG/PNG pass; MIME/magic mismatch (`image/png` with JPEG bytes), SVG/HTML payload, corrupted base64, oversized (> 256 KB) -> `413`, `http://` / `https://` / `file://` SSRF URI in `parseDataUri` rejected.
  - `SqliteStore`: `upsertCharacterAvatar` / `getCharacterAvatar` / `deleteCharacterAvatar`, `hasAvatar` / `avatarUpdatedAt` / `avatarPrompt` returned on all character queries without leaking `imageBlob`, `local_change_seq` incremented on upsert & delete (for R2 sync), `avatarImageModel` settings persistence.
  - `ModelCatalog`: v3 cache parses `output_modalities` (`supportsImageOutput`, `isImageOnly`), disk cache round-trip preserves flags, stale v2 cache ignored cleanly, `getModel(modelId)` works.
  - `OpenRouterClient.generateImage`: multimodal `['image', 'text']`, image-only `['image']`, `message.images` + `message.content` array part extraction, refusal / no-image throws clear error, `SpendStage.Muse` logged, `ReplyLogAction.GenerateAvatar` logged with zero base64 payload in log file.
  - `Router` HTTP tests: `GET` binary + `ETag` + `304` + `?v=` immutable vs `no-store` + `404`; `PUT` CSRF + size cap + magic mismatch `400` + happy path; `DELETE` idempotent; `POST .../generate` CSRF + missing API key `503` + non-image model `400` + happy path (without overwriting stored avatar); `PUT /api/settings` `avatarImageModel`; CSP includes `img-src 'self' blob: data:`.

### Task 1 Verification Commands
- `node --test tests/avatars.test.mjs tests/store.test.mjs tests/solo-store.test.mjs tests/story-drive-stage4-core.test.mjs tests/stage5-hooks-lorebook-core.test.mjs tests/catalog.test.mjs tests/openrouter.test.mjs tests/reply-log.test.mjs tests/http.test.mjs`
- `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed`

---

## Task 2 — Chat Stream Messaging Layout, Zeta Purple Player, Borderless Narrator, Scene Markers & Sticky Scene Ribbon

### Files & Exact Signatures

1. **`public/components/SceneChangeSummary.mjs`** (new, 1 export)
   - `static formatSceneDividerLabel(sceneNumber, sceneState)` -> `string` (e.g. `Scene 2 · The Broken Ward — Loft · Day 1, Evening · Private · Sparse · Indoors`, gracefully omitting null fields).
   - `static summarizeMidSceneChanges({ turn, pairedUserTurn = null, nextTurn = null, liveEncounterNpcs = null, charactersById })` -> `ReadonlyArray<string>`:
     - Returns empty array unless `turn.role === 'assistant'`, `turn.sceneStateBefore !== null`, `turn.sceneStateAfter !== null`, and `before.sceneNumber === after.sceneNumber`.
     - Diffs day/time (`Day 1 -> Day 2, Dawn` or `Evening -> Late Night`), same-scene location move (`Moved to ...`), visibility/busy/setting shifts, cast arrivals/departures/remote transitions (resolved via `charactersById`, skipping unknown IDs), and walk-on transitions using `beforeNpcs = turn.encounterNpcsBefore ?? pairedUserTurn?.encounterNpcsBefore` vs `afterNpcs = nextTurn?.encounterNpcsBefore ?? liveEncounterNpcs` when both are non-null.
   - `static buildTimelineAnnotations(turns, { currentSceneState = null, liveEncounterNpcs = null, charactersById })` -> `Map<string, Readonly<{ sceneDivider: string | null, changeItems: ReadonlyArray<string> }>>` (computes scene divider whenever `turn.sceneNumber !== prevSceneNumber`, including the first loaded turn, and mid-scene change pills once per assistant turn).

2. **`public/components/SceneRibbon.mjs`** (new, 1 export)
   - `constructor({ container, documentRef = null, onEditScene, onOpenCharacterSheet, onOpenWalkOns })`
   - `setState({ campaign, characters, encounterNpcs })` -> `void`
   - Renders sticky live ribbon directly above `#chat-view`:
     - Top row: Location, `Day N · Time` (+ `dayOfWeek` when set), condition chips (`Public`/`Private`, `BusyLevel`, `Setting`), `Edit scene` button.
     - Presence row: clickable Present cast chips (24px avatar `<img>` or initials badge + name, `min-height: 44px` hit target on coarse pointers) + Present walk-on chips (`Walk-on` styling), plus `Remote:` group when non-empty.
     - Hidden cleanly when no campaign is active.

3. **`public/components/ChatView.mjs`**
   - Constructor adds optional `onOpenCharacterSheet = null` callback (and `setSceneContext({ sceneState, encounterNpcs })` for divider/walk-on fallback on the latest turn).
   - Messaging layout & speaker grammar:
     - **Player (`user` turn / `speakerType === 'player'`):** right-aligned row `.beat-row-player`, `.beat-bubble-player` (Zeta purple tokens), 38px Player avatar on right (opens Player Character Sheet when `playerCharacterId !== null`, non-interactive `You` fallback when `null`).
     - **Cast NPC (`speakerType === 'character' && characterId !== null`):** left-aligned row `.beat-row-npc`, 42px portrait avatar (`alt=""` `aria-hidden="true"` adjacent to visible speaker name; `onerror` falls back to color-coded initials badge), `.beat-card-npc` with `avatarToken` accent class (`.accent-sage`, `.accent-rose`, etc.) for left stripe + speaker name tint; clicking avatar or speaker name triggers `onOpenCharacterSheet(characterId)`.
     - **Walk-on NPC (`speakerType === 'character' && characterId === null`):** left-aligned `.beat-row-npc`, 38px initials badge, `.beat-card-walkon`, compact `Walk-on` pill.
     - **Narrator (`speakerType === 'narrator'`):** `.beat-row-narrator`, borderless/boxless editorial prose block, no avatar circle, no `Narrator` nameplate box (keeps `Encounter` and `Truncated` pills when relevant).
     - **Demoted turn controls:** subtle `.turn-meta-bar` (hover/focus reveal on fine pointers, unobtrusive compact row on touch devices); preserves inline editing, multi-beat edit selector, `Thoughts` toggle, `BeatTextFormatter` spans, streaming `beat_delta` / `beat_reset`, `Regenerate`, and `Delete`.
     - **Inline annotations:** renders `<div class="scene-divider" role="separator" aria-label="...">` before scene changes and `<div class="scene-change-pill" role="status">` after assistant turns with non-empty mid-scene deltas.
     - **Solo campaigns:** Narrator beats render borderless, Player turns render right-aligned Zeta purple, zero Solo engine/prompt changes.

4. **`public/index.html`, `public/app.mjs`, `public/styles.css`**
   - `index.html`: remove `#scene-pill` from `#top-bar`; add `<section id="scene-ribbon" class="scene-ribbon is-hidden" aria-label="Active scene"></section>` inside `#story-pane` directly above `#chat-view`.
   - `app.mjs`: remove `#scenePill` references; instantiate & sync `SceneRibbon` and `ChatView.setSceneContext(...)` on campaign switch, scene save, character/avatar refresh, and SSE `committed`; wire `onEditScene` to open `Now` Scene Editor.
   - `styles.css`: add `:root` tokens for `--player-bubble-bg` (`#2c2144`), `--player-bubble-border` (`#5a438a`), `--player-bubble-text` (`#f4f1ff`), `--player-bubble-name` (`#d6c4ff`), `--player-bubble-action` (`#d9cff2`), `--npc-card-bg`, `--npc-card-border`, `--walkon-card-border`, `--narrator-text`, `--narrator-action`, `--change-pill-bg`, `--accent-*` for all 8 `AvatarToken` values; add messaging alignment, borderless narrator, scene divider, change pill, sticky Scene Ribbon, and phone-first responsive rules (zero raw colors outside `:root`).

### Task 2 Break-It Tests
- New `tests/scene-change-summary.test.mjs`:
  - Scene dividers fire on Turn 1 and every `sceneNumber` change (including user-initiated scene jumps where `sceneStateBefore.sceneNumber !== sceneStateAfter.sceneNumber`).
  - Mid-scene change pills fire ONLY once per assistant turn (never duplicated on user turn), skipped when `sceneNumber` changes, accurately report day/time, location move, visibility/busy/setting, cast arrivals/departures/remote shifts, and walk-on arrivals/departures via paired `userTurn.encounterNpcsBefore` fallback.
  - Handles null snapshots, unknown character IDs, and historical turns gracefully without throwing.
- Update `tests/ui.test.mjs`:
  - Update `public/**` static allowlist with `components/SceneChangeSummary.mjs` and `components/SceneRibbon.mjs`; update `#scene-pill` legacy assertions to `#scene-ribbon`.
  - DOM tests verifying Zeta-purple right-aligned Player row (`null` player fallback too), left-aligned Cast NPC card with `avatarToken` accent + `<img>` avatar + `onerror` fallback, Walk-on card pill, borderless Narrator prose without avatar circle, inline Scene Divider (`role="separator"`), Mid-Scene Change Pill, and `SceneRibbon` rendering + clicks.

### Task 2 Verification Commands
- `node --test tests/scene-change-summary.test.mjs tests/ui.test.mjs`
- `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed`

---

## Task 3 — Collapsible `Now` Live HUD, Grouped 5-Tab/4-Tab Navigation, Read-Only Character Sheet & Modality-Filtered Pickers

### Files & Exact Signatures

1. **`public/components/CharacterSheetModal.mjs`** (new, 1 export)
   - `constructor({ container, documentRef = null, onEditCharacter, onChangeAvatar, onSetPresence, onLoadLorebook })`
   - `open({ campaign, character, presence, triggerElement = null })` -> `Promise<void>`
   - `updateCharacter(character, { presence } = {})` -> `void` (live refresh after avatar save/remove or edit without closing modal)
   - `close()` -> `void` (restores focus to `triggerElement`, handles `Escape` & backdrop click)
   - Renders read-only full sheet using actual `CharacterCard.TextFields`:
     - Header: 88px portrait (`alt="<Name> portrait"` or initials badge), Name, Player/Main/Recurring tier badge, aliases, presence badge, `Change avatar` button, `Edit character` button, 1-click `Present` / `Remote` / `Absent` presence buttons.
     - Non-empty sections (zero truncation): **Appearance** (`age`, `height`, `body`, `hair`, `eyes`, `face`, `features`), **Personality & Behavior** (`personalitySummary`, `traits`, `habits`, `behavior`, `likes`, `dislikes`), **Voice & Speech** (`speakingStyle`, `speakingQuirks`, `speechExamples`), **Context & Notes** (`scenario`, `characterNote`), collapsed-by-default **Intimate Preferences** (`sexualityOrientation`, `sexualityLikes`, `sexualityDislikes`, `sexualityKinks`), and **Character Lorebook** (`card_entries` loaded asynchronously with loading state).

2. **`public/components/GlossaryTab.mjs`**
   - Add `setViewMode(mode)` accepting `'all' | 'lore' | 'hooks' | 'muse'` so the `World` sub-tabs (`Lore`, `Hooks`, and Solo `Muse`) render only their focused section cleanly without dumping all three vertically.

3. **`public/components/ModelCatalogView.mjs` & `public/components/CharacterModal.mjs`**
   - `ModelCatalogView.matchingModels(catalog, filterQuery, { excludeImageOnly = true, imageCapableOnly = false } = {})`:
     - By default (`excludeImageOnly: true`), filters out models where `Boolean(model.isImageOnly)`.
     - When `imageCapableOnly: true`, filters strictly to `Boolean(model.supportsImageOutput)`.
   - `ModelCatalogView.populateSelect(...)`: forwards `excludeImageOnly` and `imageCapableOnly` cleanly so all text-slot dropdowns (Settings, CampaignModal, CampaignBuilderModal, CharacterModal override) exclude image-only models while Avatar pickers show only image-capable models.
   - `CharacterModal.mjs`: show current character avatar preview + `Change avatar` button (triggers `onChangeAvatar(character)`) when editing an existing character; when creating a new unsaved character (`character === null`), show avatar button disabled with helper note `Save character first to add or generate an avatar.`.

4. **`public/components/InspectorDrawer.mjs`**
   - **5-tab / 4-tab grouped navigation:**
     - Ensemble: `Now` | `Cast` (`Main & Recurring` \| `Walk-ons`) | `World` (`Lore` \| `Hooks`) | `Book` (`Memory` \| `Findings` \| `Brain`) | `Settings`.
     - Solo: `Now` | `Cast` (`Player & Cast` \| `Encounters`) | `World` (`Lore` \| `Hooks` \| `Muse`) | `Settings`.
     - State fields: `#activeTab`, `#castSubTab`, `#worldSubTab`, `#bookSubTab`, `#sceneEditing = false`, `#liveHooks = []`.
     - Backward-compatible `setTab(tabId)` maps legacy IDs (`scene` -> `Now`, `cast` -> `Cast/cast`, `encounters` -> `Cast/encounters`, `glossary` -> `World/lore`, `hooks` -> `World/hooks`, `muse` -> `World/muse`, `memory` -> `Book/memory`, `findings` -> `Book/findings`, `brain` -> `Book/brain`, `settings` -> `Settings`) and exposes `openSceneEditor()` + `isTabActive(legacyId)` for `requestRender` guards and `#approvalBannerReviewBtn`.
   - **`Now` Live HUD (default read-only view):**
     - **Alerts card** (shown only when open findings > 0 or brain approval pending; buttons jump straight to `Book -> Findings` / `Book -> Brain`).
     - **Scene card**: read-only summary (Location, Day/Time/Weekday, condition badges, **Scene Style** status `.scene-style-meta` + quick pin control, full wrapped readable **Scene Facts** key+text rows) + `Edit scene` toggle switching inline to the existing Scene Editor with `Save` + `Cancel` and Stage 3 focus fixes (focus `#scene-fact-key-{i}` on Add fact; focus `#scene-fact-add-btn` on removing the last fact).
     - **Here Right Now card**: Present cast (32px avatar + name + click -> Character Sheet) & active walk-ons, Remote cast & remote walk-ons, plus a collapsed-by-default `CollapsibleSection` **Absent cast (N)** displaying `offscreenNotes` and 1-click `Present` / `Remote` summon buttons.
     - **Active Story Hooks card**: reads `this.#liveHooks` (saved in `applyLiveHooks(items)` alongside forwarding to `GlossaryTab`), lists `active` hooks with full text + status + consequence and `unused` count link to `World -> Hooks`.
   - **Cast tab:** portrait avatars (36px) + click-to-open **View sheet** action alongside `Edit`.
   - **Findings (`Book -> Findings`):** rename `Rule it` UI button label to `Override book` with clear helper text explaining Scribe Book override behavior (keeping API `action: 'ruled'`).
   - **Settings tab:** add **Avatar Generation** section with `avatarImageModel` picker (`ModelCatalogView.populateSelect(..., { imageCapableOnly: true })`) saved via `PUT /api/settings`.

5. **`public/app.mjs` & `public/styles.css`**
   - Desktop collapsible sidebar: `#inspector-toggle-btn` toggles `.is-sidebar-collapsed` on `.workspace-grid`, sets `drawerElement.inert = isCollapsed` on desktop (and when closed on mobile), persists `worlds.sidebarCollapsed` in `localStorage`, and centers `#story-pane` (`max-width: 920px`) when collapsed.
   - Wire `CharacterSheetModal` across `ChatView`, `SceneRibbon`, `Now` Live HUD, and `Cast` tab; wire `onOpenWalkOns` to `setTab('encounters')`.
   - Update `#approvalBannerReviewBtn` to call `this.#inspectorDrawer.setTab('brain')` (opening drawer / uncollapsing sidebar if needed).

### Task 3 Break-It Tests
- Update `tests/ui.test.mjs`:
  - Update `public/**` allowlist with `components/CharacterSheetModal.mjs`.
  - Test `Now` Live HUD read-only rendering (zero `<input>` elements in Scene card until `Edit scene` is clicked; Stage 3 fact focus on add/remove; `Cancel` exits editor cleanly; Present/Remote/Absent collapsible with `offscreenNotes`; live hooks card updates on `applyLiveHooks`; Alerts card appears only when non-zero).
  - Test 5-tab Ensemble vs 4-tab Solo navigation, backward-compatible `setTab('brain' | 'findings' | 'glossary' | 'encounters' | 'scene')`, desktop sidebar collapse + `inert` + `localStorage` persistence.
  - Test `CharacterSheetModal` renders actual `CharacterCard` fields untruncated, hides empty fields, loads lorebook entries, toggles presence, and restores focus on `Escape`.
  - Test `ModelCatalogView` excludes `isImageOnly` on text slots and filters strictly to `supportsImageOutput` when `imageCapableOnly: true`.
  - Test Pedant `Override book` button still submits `action: 'ruled'`.

### Task 3 Verification Commands
- `node --test tests/ui.test.mjs`
- `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed`

---

## Task 4 — Avatar Editor Modal (Upload/Paste, Canvas Zoom & Crop, AI Portrait Generation) & Visual Verification

### Files & Exact Signatures

1. **`public/components/AvatarPromptBuilder.mjs`** (new, 1 export)
   - `static StylePresets`: frozen ordered list of 6 presets (`painterly_fantasy`, `cinematic_portrait`, `anime_cel`, `dark_oil`, `photorealistic`, `custom`) with `id`, `label`, `promptSuffix`.
   - `static build({ character, campaign = null, stylePresetId = 'painterly_fantasy' })` -> `string` (pure deterministic builder composing portrait framing from real `CharacterCard` fields: `age`, `height`, `body`, `hair`, `eyes`, `face`, `features`, expression/mood cue from `personalitySummary`, optional campaign genre/tone hint, and preset suffix; clamped safely under `2000` chars).
   - `static swapStyleSuffix(currentPrompt, previousStyleId, nextStyleId)` -> `string` (replaces only the matching trailing preset suffix when changing art styles so custom user edits stay intact).

2. **`public/components/AvatarEditorModal.mjs`** (new, 1 export)
   - `constructor({ container, documentRef = null, windowRef = null, onSaveAvatar, onDeleteAvatar, onGenerateAvatar, onSaveDefaultImageModel, onRefreshModels, onRequestConfirm })`
   - `open({ campaign, character, catalog, settings, triggerElement = null })` -> `void`
   - `setCatalog(catalog, { loading = false } = {})` -> `void`
   - `setSettings(settings)` -> `void`
   - `close()` -> `void` (revokes active `URL.createObjectURL` blob URL, detaches `paste` listener, restores focus)
   - UI & Mechanics (strictly zero `.style`, zero raw color strings, Canvas 2D API only):
     - **Source tabs:** **Upload / Paste** (file input `accept="image/png,image/jpeg,image/webp"` with accessible `<label>`, drag-and-drop dropzone, window `paste` clipboard listener) and **Generate with AI** (filtered `imageCapableOnly: true` OpenRouter model select, `Set as default` button calling `PUT /api/settings`, `Refresh models` button, Art style preset dropdown, editable prompt `<textarea>` seeded from `character.avatarPrompt` or `AvatarPromptBuilder.build(...)`, `Reset from card` button, `Generate` button with immediate loading state calling `POST .../avatar/generate` and loading returned `data:image/...` straight into the Zoom & Crop stage).
     - **Interactive Zoom & Crop Canvas (`256×256`):**
       - Drawn via `ctx.clearRect` + `ctx.drawImage` inside a CSS-masked circular viewport frame.
       - Pointer drag pan (`pointerdown`/`pointermove`/`pointerup` with `setPointerCapture`), wheel zoom, accessible range zoom slider (`1.0` to `3.0` step `0.05`), keyboard arrow-key pan (`ArrowUp`/`Down`/`Left`/`Right` on focused canvas), and `Reset framing` button.
       - Clamps pan offsets cleanly so the image always covers the circular viewport (no empty edge gaps).
     - **Export & Save (Cancel left, Save rightmost):**
       - `Remove avatar` (shown only when `character.hasAvatar`, confirms via `ConfirmModal` -> `DELETE .../avatar`).
       - `Save avatar`: renders final 256×256 offscreen canvas -> exports `image/webp` at quality `0.86` (fallback `image/jpeg` if `toDataURL('image/webp')` unsupported), steps quality down (`0.86 -> 0.74 -> 0.62 -> 0.50`) if encoded bytes exceed `256 * 1024`, calls `PUT .../avatar` with `{ mimeType, dataBase64, prompt }`, and invokes live character update callback.

3. **`public/app.mjs`, `public/styles.css`, `tests/ui.test.mjs`**
   - Wire `AvatarEditorModal` into `WorldsApp`, triggered from `CharacterSheetModal` and `CharacterModal`; on save/delete, update the character in memory and re-render `ChatView`, `SceneRibbon`, `InspectorDrawer` (`Now` HUD + `Cast` tab), `CharacterSheetModal`, and `CharacterModal` live without reload.
   - Add CSS styles in `styles.css` (dropzone, circular canvas crop frame, zoom slider, AI generate panel, phone-first stacking).
   - Update `tests/ui.test.mjs` static allowlist with `components/AvatarPromptBuilder.mjs` and `components/AvatarEditorModal.mjs`.

### Task 4 Break-It Tests & Verification
- New `tests/avatar-prompt-builder.test.mjs`:
  - Composes prompts from real `CharacterCard` fields, omits empty fields cleanly, clamps under `2000` chars, preserves manual prompt edits when switching art styles via `swapStyleSuffix`.
- Update `tests/ui.test.mjs`:
  - Test `AvatarEditorModal` upload rejection on non-image files, `Generate` calls API with selected image-capable model & prompt and loads result into crop preview without auto-saving, `Save` exports and calls `PUT .../avatar`, `Remove avatar` routes through `ConfirmModal`, blob URL revocation and `paste` listener cleanup on close, and full static Screen-Law/Code-Law audit passes across all `public/**`.
- Full test suite: `node --test tests/*.test.mjs`.
- Code-law audit: `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed`.
- Browser visual verification on desktop (`1280×800`) and phone (`390×844`): messaging alignment, Zeta purple Player bubble, borderless Narrator, sticky Scene Ribbon, inline scene dividers, collapsible `Now` Live HUD, read-only Character Sheet, and Avatar Zoom/Crop + Generate modal.
