# Playtest Reading UI, Image Avatars & Live HUD — Design Specification

Date: 2026-12-13
Scope: `universe/worlds` (Phase 1 of **UI & Workspace Overhaul** from `docs/MAJOR-TASKS-LEDGER.md`)
Status: Approved (2026-12-13)

---

## 1. Problem Statement

Active playtesting (`Echoes of Eldoria`) surfaced three critical readability and ergonomics defects:

1. **No visual indication of what, where, and how:** Location, day/time, room conditions (`Private`, `Sparse`, `Indoors`), who is currently Present vs. Remote, and mid-scene arrivals/departures/clock shifts are invisible in the reading column. Scene state lives only in a cramped top-bar pill and a raw edit form.
2. **Speakers are visually indistinguishable:** Every message (Player, Main Cast NPC, Walk-on NPC, and Narrator) renders as an identical full-width dark bordered card with a tiny 28px initial badge and a heavy `#N · Scene M` + `Edit` header bar. Long reading turns into an undifferentiated wall of boxes.
3. **Cluttered sidebar with no readymade info:** The right panel displays 8 cramped buttons across two rows and opens straight onto a vertical edit form (with truncated 3-column Scene Fact inputs). There is no read-first live HUD, the desktop `Inspector` toggle is a dead no-op (`>= 960px`), active story hooks are hidden in another tab, and `Cast` cards truncate `personalitySummary` (`...`) with no read-only character sheet view.

---

## 2. Locked Brainstorm Decisions (2026-12-13)

| Fork | Decision |
|---|---|
| F1: Scope & Phasing | **Option A:** Ship Phase 1 (Playtest Reading UX, Speaker Distinction, Image Avatars & Live HUD) now. Defer Phase 2 (Campaign Builder dedicated screen, Builder SQLite/R2 draft sync, Direct Book Editing `#17`, deep Builder/Lorebook refactors) until the operator defines exact Builder/Lorebook requirements. |
| F2: Chat Layout & Speaker Grammar | **Option A + Zeta Purple:** Messaging-app alignment with editorial borderless Narrator — right-aligned Zeta-purple Player bubbles, left-aligned Cast NPC cards with per-character `colorToken` left accent & larger portraits, left-aligned muted Walk-on cards with `Walk-on` pill, full-width borderless/boxless Narrator prose, and demoted subtle turn metadata/actions. |
| F3: What / Where / How Indicators | **Option B:** Sticky **Scene Ribbon** pinned above the chat scroll stream + **Inline Scene Dividers** on `sceneNumber` transitions + subtle single-line **Mid-Scene Change Pills** diffed from `sceneStateBefore` -> `sceneStateAfter` (clock, visibility/busy/setting, arrivals/departures/remote shifts). |
| F4: Image Avatars Storage & UX | **Option A + Zoom & Crop:** Local image upload / drag-drop / clipboard paste (`Ctrl+V`) into an interactive **Zoom & Crop** modal exporting 256×256 WebP (JPEG fallback), stored in SQLite (`character_avatars` table, schema v14) so avatars sync automatically inside existing Cloudflare R2 DB snapshots. Covers Player + Main/Recurring Cast uniformly; walk-ons keep color-coded initial badges. |
| F5: AI Avatar Generation | **Option A:** Filter live OpenRouter models by `architecture.output_modalities` (`image`), add an optional default `avatarImageModel` setting (overrideable in the modal), pre-fill an editable per-character portrait prompt + art style preset, call OpenRouter `/chat/completions` (`modalities`), and load the generated image directly into the **same Zoom & Crop editor** before saving. |
| F6: Right Sidebar -> Live HUD & Character Sheet | **Option A:** Collapsible desktop right sidebar (persisted in `localStorage`, fixing the dead desktop `Inspector` button), default read-first **`Now` Live HUD** (Scene summary + full readable Scene Facts + `Edit scene` toggle, Present & Remote cast/walk-ons, Active Hooks, non-zero Alerts), 5 grouped top-level tabs (`Now`, `Cast`, `World`, `Book`, `Settings`), and a dedicated **read-only Character Sheet modal** showing full portrait, card fields, lorebook, avatar actions, and `Edit` button. |
| F7: Solo Mode Speaker Cards | **Option A:** Leave Solo engine/prompts untouched in Phase 1. Solo assistant turns render as borderless Narrator prose alongside right-aligned Zeta-purple Player bubbles, Sticky Scene Ribbon, inline scene/change markers, and the `Now` Live HUD. Defer Solo `@Name:` speaker splitting to a dedicated engine unification project. |

---

## 3. Non-Goals (Explicitly Deferred)

- Campaign Builder dedicated screen and SQLite/R2 Builder draft sync (`Phase 2`).
- Direct Book Editing (`RP #17` CRUD on subjects/facts/relations/threads) (`Phase 2`).
- Solo `@Name:` walk-on beat splitting and Solo/Ensemble engine unification (`Later`).
- Single-box regeneration (`Later`).
- Bulk component deduplication in `CampaignBuilderModal.mjs` or `GlossaryTab.mjs` outside what is required by the grouped `World` tab shell.

---

## 4. Backend & Data Architecture

### 4.1 Database Schema v14 (`schema.sql` & `SchemaUpgrades.mjs`)

Add `SchemaUpgrades.Latest = 14` with table `character_avatars`:

```sql
CREATE TABLE IF NOT EXISTS character_avatars (
  character_id TEXT PRIMARY KEY REFERENCES characters(id) ON DELETE CASCADE,
  mime_type TEXT NOT NULL CHECK (mime_type IN ('image/webp', 'image/jpeg', 'image/png')),
  image_blob BLOB NOT NULL,
  prompt TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL
);
```

- `ON DELETE CASCADE` cleans up avatar binaries automatically if a character or campaign is deleted.
- `SqliteStore` bumps `sync_meta.local_change_seq` (via existing transaction helper) on every `upsertCharacterAvatar` and `deleteCharacterAvatar` so `AutoSyncScheduler` / `WorldSync` pushes updated avatars inside the standard SQLite R2 snapshot with zero `WorldSync` changes needed.
- Every `SqliteStore` character query that feeds `#mapCharacter` (`listCharacters`, `getCharacter`, `createCharacter`, `updateCharacter`, `setCardFiledFactIds`, `listBrainCharacters` — and therefore `ScribeService.listAllCharacters` and `GET /api/campaigns/:id/characters`, `POST /characters`, `GET/PATCH /characters/:charId`, `GET /campaigns/:id/bootstrap`) `LEFT JOIN character_avatars ca ON ca.character_id = c.id` (table-qualifying `c.*` so `updated_at` is unambiguous) selecting **only** `ca.updated_at AS avatar_updated_at` and `ca.prompt AS avatar_prompt` (never `ca.image_blob`) so list payloads stay fast and tiny.
- `#mapCharacter` adds three fields to the character DTO:
  - `hasAvatar: boolean` (`row.avatar_updated_at !== null && row.avatar_updated_at !== undefined`)
  - `avatarUpdatedAt: string | null`
  - `avatarPrompt: string` (`row.avatar_prompt ?? ''`)

### 4.2 Global Settings: `avatarImageModel`

- Add `avatarImageModel: ''` to `SqliteStore.getSettings()` defaults and `allowedKeys` in `updateSettings(patch)` (storing trimmed string; rejects non-string / control characters in `SqliteStore`, while `Router` validates non-empty values via `ModelCatalog.isValidModelId` and adds `'avatarImageModel'` to `Router.#SettingsAllowedKeys`).
- Add `settings.avatarImageModel` (when non-empty) to `server.mjs`'s `configuredIdsProvider` so `ModelCatalog` / `ModelAvailabilityService` tracks its served/unserved status alongside the chat model slots.
- Exposed in `GET /api/settings` and editable via `PUT /api/settings` (matching `Router.mjs` and `public/api.mjs`; surfaced in the Settings tab under an **Avatar Generation** section and optionally saved as default from the Avatar modal).

### 4.3 Image Binary Validator (`src/store/AvatarImage.mjs`)

Dedicated pure helper class (shared by upload `PUT` and OpenRouter `generate` responses):

- Allowed MIME types: `image/webp`, `image/jpeg`, `image/png`.
- Hard binary cap: `AvatarImage.MaxBytes = 256 * 1024` (256 KB) for stored avatars; `AvatarImage.MaxGeneratedBytes = 8 * 1024 * 1024` (8 MB) for raw generated images returned from OpenRouter before client-side zoom/crop downscales to 256×256.
- Magic-byte verification:
  - `image/webp`: bytes `0..3 === 'RIFF'` and `8..11 === 'WEBP'` (length >= 12).
  - `image/jpeg`: bytes `0..2 === 0xFF 0xD8 0xFF` (length >= 3).
  - `image/png`: bytes `0..7 === 0x89 0x50 0x4E 0x47 0x0D 0x0A 0x1A 0x0A` (length >= 8).
- Rejects SVG, HTML, empty buffers, invalid base64, oversized payloads, or MIME/magic mismatches with `RangeError` (mapped to HTTP `400` / `413` in `Router`).
- `parseDataUri(dataUri, { maxBytes })`: strictly accepts `data:image/(webp|jpeg|png);base64,<payload>` only — rejects `http://`, `https://`, `file://`, or non-image schemes so the server never fetches arbitrary external URLs (zero SSRF surface).

### 4.4 OpenRouter Model Catalog Modality Support (`src/openrouter/ModelCatalog.mjs`)

- Bump `ModelCatalog.#CacheVersion` from `2` to `3` so existing disk caches refresh automatically with modality data.
- When parsing OpenRouter `/api/v1/models` AND when hydrating cached entries from disk in `ModelCatalog` constructor:
  - Read `rawEntry.architecture?.output_modalities` (if array of strings, normalize lowercase & deduplicate; fallback `['text']`).
  - Persist and copy per model:
    - `outputModalities: ReadonlyArray<string>`
    - `supportsImageOutput: boolean` (`outputModalities.includes('image')`)
    - `isImageOnly: boolean` (`supportsImageOutput && !outputModalities.includes('text')`)
- Add **instance** method `modelCatalog.getModel(modelId)` (returns normalized cached model entry or `null`) so `Router` can inspect whether a selected image model is image-only (`modalities: ['image']`) vs. multimodal (`modalities: ['image', 'text']`).
- Frontend `ModelCatalogView` filters all **text-slot** dropdowns (including Settings model slots, Campaign Edit slots, and `CharacterModal` per-character `modelOverride`) to exclude `Boolean(model.isImageOnly)` models (safely tolerating cached/mock entries without modality flags), and adds an image-model picker mode (`imageCapableOnly: true`) filtering strictly to `Boolean(model.supportsImageOutput)`.

### 4.5 OpenRouter Image Generation (`src/openrouter/OpenRouterClient.mjs` & `ReplyLogAction.mjs`)

- Add `ReplyLogAction.GenerateAvatar = 'generate_avatar'` to `ReplyLogAction`, `ReplyLogAction.AllValues`, and `ReplyLogAction.label()` (`'Generate Avatar'`).
- Add `OpenRouterClient.generateImage(request)`:
  - Parameters: `{ model, prompt, modalities, aspectRatio = '1:1', campaignId = null, signal = null, logContext = null }`.
  - Posts to `${baseUrl}/chat/completions` with:
    ```json
    {
      "model": "<model>",
      "messages": [{ "role": "user", "content": "<prompt>" }],
      "modalities": ["image", "text"],
      "image_config": { "aspect_ratio": "1:1" },
      "stream": false
    }
    ```
    (Uses `modalities: ["image"]` when `isImageOnly` is true.)
  - Extracts the first image from OpenRouter's response:
    1. `choices[0].message.images[0].image_url.url` (standard OpenRouter image output format), OR
    2. `choices[0].message.images[0].url`, OR
    3. An array `choices[0].message.content` part with `type: 'image_url'` and `image_url.url`.
  - Validates the extracted `data:image/...;base64,...` URI via `AvatarImage.parseDataUri(url, { maxBytes: AvatarImage.MaxGeneratedBytes })`. If the model returns a refusal or no image, throws a descriptive error surfaced cleanly in the Avatar modal.
  - Records spend via `onSpend` using `SpendStage.Muse` (compatible with existing `spend_log` CHECK constraint, zero table rebuild).
  - Appends a structured `ReplyLog` record (`ReplyLogAction.GenerateAvatar`) using existing `ReplyLog.append` fields, placing a compact metadata summary (`Generated image/webp (48210 bytes), promptChars=312`) in `reply` — **never** writing base64 image blobs into `reply-logs/*.jsonl` (including guarding error-body logging so raw data URIs are stripped/truncated).

### 4.6 HTTP Security & API Routes (`src/http/Security.mjs`, `src/http/Router.mjs`, `public/api.mjs`)

- **CSP update (`Security.mjs`):**
  - Change `Content-Security-Policy` to:
    `default-src 'self'; img-src 'self' blob: data:; frame-ancestors 'none'; form-action 'none'`
  - `blob:` and `data:` are required for client-side File/Paste previews and `<canvas>` zoom/crop previews; all scripts, styles, connects, and frames remain strictly `'self'` / `'none'`.
- **New routes (`Router.mjs`):**
  1. `GET /api/campaigns/:id/characters/:charId/avatar`
     - Validates campaign & character ownership (`404` if character or avatar not found).
     - Computes `ETag: "avatar-${characterId}-${avatar.updatedAt}"`. Returns `304 Not Modified` if `If-None-Match` matches.
     - Merges `Security.SecurityHeaders` first, then explicitly overrides `Cache-Control` to `private, max-age=31536000, immutable` when `?v=` matches `avatar.updatedAt` (otherwise `no-store`), sending raw binary with `Content-Type: ${avatar.mimeType}`, `Content-Length`, and `X-Content-Type-Options: nosniff` (bypassing `JSON.stringify`).
  2. `PUT /api/campaigns/:id/characters/:charId/avatar` (CSRF-protected)
     - Reads JSON body via `Security.readJsonBody(request, { maxBytes: 384 * 1024 })` (room for 256 KB binary encoded as ~342 KB base64 + JSON envelope + prompt).
     - Allowed keys: `mimeType` (required string), `dataBase64` (required string), `prompt` (optional string, max 2,000 chars, default `''`).
     - Decodes and validates via `AvatarImage.decodeAndValidate(mimeType, dataBase64, { maxBytes: AvatarImage.MaxBytes })` (maps malformed base64 / invalid MIME / magic mismatch to `400`, oversized decoded binary to `413`).
     - Persists via `store.upsertCharacterAvatar(campaignId, charId, { mimeType, imageBlob, prompt })` and returns `200` with `{ character }` (updated character DTO including `hasAvatar: true`, `avatarUpdatedAt`, `avatarPrompt`).
  3. `DELETE /api/campaigns/:id/characters/:charId/avatar` (CSRF-protected)
     - Deletes stored avatar via `store.deleteCharacterAvatar(campaignId, charId)` (idempotent if already absent, `404` only if campaign or character does not exist).
     - Returns `200` with `{ character }` (`hasAvatar: false`, `avatarUpdatedAt: null`, `avatarPrompt: ''`).
  4. `POST /api/campaigns/:id/characters/:charId/avatar/generate` (CSRF-protected, explicitly added to `Router.isLlmRoute` so it uses `RateLimiter.Bucket.Llm`)
     - Allowed keys: `model` (required valid OpenRouter model ID), `prompt` (required trimmed non-empty string, max 2,000 chars).
     - Explicitly checks whether an OpenRouter API key is configured before invoking `OpenRouterClient`; if missing, throws an HTTP `503` error (`OpenRouter API key is not configured.`).
     - Checks cached `this.#modelCatalog.getModel(model)`: if present and `!entry.supportsImageOutput`, rejects with `400` (`Selected model does not support image generation.`). Derives `modalities` (`['image']` if `entry?.isImageOnly`, else `['image', 'text']`).
     - Calls `OpenRouterClient.generateImage(...)` with campaign context and abort signal.
     - Returns `200` with `{ mimeType, dataBase64, model, prompt, usage }` — does **not** overwrite the saved avatar yet so the user can inspect, zoom/crop, or regenerate first.

### 4.7 Turn Scene Snapshots (Already on the Wire)

- `GET /api/campaigns/:id/turns` (`SqliteStore.#mapTurn`) and SSE `committed` events already return `sceneNumber`, `sceneStateBefore`, `sceneStateAfter`, and `encounterNpcsBefore` on turns. No backend turn schema change is needed for inline scene dividers or mid-scene change pills.

---

## 5. Frontend Design

### 5.1 Chat Stream Visual Grammar (`ChatView.mjs` & `styles.css`)

All colours live strictly as CSS custom properties in `public/styles.css` (zero inline `style` attributes, zero raw hex values in JS templates).

#### 5.1.1 Speaker Visual Roles

1. **Player (`speakerType === 'player'` / user turn):**
   - Right-aligned flex row (`margin-left: auto`, `max-width: 78%` on desktop, `max-width: 92%` on phone).
   - **Zeta-style purple surface tokens:**
     - `--player-bubble-bg: #2c2144` (rich deep violet-purple, WCAG AAA contrast with `#f4f1ff` text)
     - `--player-bubble-border: #5a438a`
     - `--player-bubble-name: #d6c4ff`
     - `--player-bubble-action: #d9cff2` (for `*italic action*` spans inside player bubbles)
   - Rounded chat bubble corners (`border-radius: 16px 16px 4px 16px`), speaker name + optional `OOC` pill subtly aligned top-right, Player portrait avatar (38px circle) sitting at the top-right edge of the bubble. Clicking the avatar/name opens the Player's Character Sheet when `playerCharacterId !== null` (when `playerCharacterId === null`, renders a non-interactive fallback `You` initials badge).
2. **Main & Recurring Cast NPCs (`speakerType === 'character'` with `characterId !== null`):**
   - Left-aligned flex row (`margin-right: auto`, `max-width: 85%` on desktop, `max-width: 94%` on phone).
   - Portrait avatar (42px rounded-circle with subtle ring colored by `avatarToken`, `alt=""` `aria-hidden="true"` when adjacent to visible speaker name to prevent screen-reader double-voicing) anchored to the left of the card (clicking the avatar or speaker name opens that character's **read-only Character Sheet**).
   - Elevated dark neutral card (`--npc-card-bg: #171e2b`, `--npc-card-border: #2a3446`, `border-radius: 4px 16px 16px 16px`) with a **3px left accent stripe** and **speaker name** tinted by the character's existing `avatarToken` (`sage`, `rose`, `amber`, `slate`, `plum`, `teal`, `indigo`, `coral`).
   - Expandable `Thoughts` button sits cleanly beside the speaker name when `mindPacket.thoughts` exists.
3. **Walk-On / Encounter NPCs (`speakerType === 'character'` with `characterId === null`):**
   - Left-aligned card (`max-width: 85%`), styled initials badge (38px), softer muted dashed or slate border (`--walkon-card-border`), and a compact `Walk-on` pill beside the speaker name so cast members vs. walk-ons are instantly distinguishable.
4. **Narrator (`speakerType === 'narrator'`):**
   - **Borderless, backgroundless editorial prose** (Zeta-style): `background: transparent; border: none; box-shadow: none; padding: 0.45rem 0.25rem;`, full reading-column width (`max-width: 72ch` centered inside the reading column).
   - **No avatar circle** and no `Narrator` nameplate box (optional subtle hairline label only when `mode === 'encounter'` -> compact `Encounter` pill, or `Truncated` warning pill).
   - Slightly warmer editorial reading tint (`--narrator-text: #d7deeb`, `--narrator-action: #b8c4d9`) with generous vertical rhythm so narrative transitions breathe between dialogue bubbles.
5. **Demoted Turn Metadata & Actions:**
   - Remove the loud `#22 · Scene 2` + `Edit` boxed header bar from above every beat.
   - Show a quiet, low-contrast meta strip (`#22`, `Edit`, and on the latest turn `Regenerate` / `Delete`) that reveals on hover/focus-within on pointer devices and stays compact & unobtrusive on touch screens (accessible via keyboard focus without requiring hover).
   - Preserve all existing inline editing, beat-selection dropdown on multi-beat turns, `BeatTextFormatter` dialogue/action/thought inline spans, streaming placeholder (`beat_delta`, `beat_reset`), and `Truncated` warning behavior.

#### 5.1.2 Inline Scene Dividers & Mid-Scene Change Pills (`ChatView.mjs` & `SceneChangeSummary.mjs`)

Extract a pure client helper module `public/components/SceneChangeSummary.mjs` (unit-testable in Node without DOM) to compute stream markers deterministically across the ordered turn list, accounting for `SqliteStore`'s real turn-pair semantics (`userTurn` and `assistantTurn` in `commitTurnPair` both carry `scene_number = nextState.sceneNumber`, `sceneStateBefore`, and `sceneStateAfter`, while `encounterNpcsBefore` sits on `userTurn` and is `null` on paired `assistantTurn` rows):

1. **Inline Scene Divider (`role="separator"` with descriptive `aria-label`):**
   - Rendered before the first turn whose `turn.sceneNumber` differs from the preceding turn's `sceneNumber` (and before the first visible turn in the loaded page).
   - Metadata source: `turn.sceneStateAfter` (preferred, since `turn.sceneNumber` equals `sceneStateAfter.sceneNumber` when a turn advances into a new scene), falling back to live `campaign.sceneState` if on the current scene, or plain `Scene N` if historical snapshot is null.
   - Format: horizontal rule with centered pill — e.g., `Scene 2 · The Broken Ward — Loft · Day 1, Evening · Private · Sparse · Indoors`.
2. **Mid-Scene Change Pill:**
   - Computed once per assistant turn (never duplicated on the paired user turn) when `sceneStateBefore` and `sceneStateAfter` are both present and `before.sceneNumber === after.sceneNumber`.
   - Emits a single quiet centered system line after the assistant turn (only when at least one diff exists) summarizing deltas:
     - **Clock / Day:** `Day 1 -> Day 2, Dawn` or `Evening -> Late Night`
     - **Location (same scene):** `Moved to <location>`
     - **Conditions:** `Private -> Public`, `Sparse -> Busy`, `Indoors -> Outdoors`
     - **Cast presence:** `<Name> arrived`, `<Name> left`, `<Name> joined remotely`, `<Name> left comms` (resolved via character map; unknown IDs skipped safely)
     - **Walk-on presence:** compares the turn's pre-turn walk-on baseline (`turn.encounterNpcsBefore ?? pairedUserTurn?.encounterNpcsBefore`) against the next turn's baseline (or live `encounterNpcs` for the latest assistant turn) when both are non-null, reporting walk-on arrivals (`<Name> appeared`), remote transitions, and departures without guessing.
   - Styled as a single compact muted line (`--change-pill-bg`, `0.78rem`) so it never interrupts prose flow.

### 5.2 Sticky Scene Ribbon (`public/components/SceneRibbon.mjs`)

Pinned at the top of `#story-pane` directly above `#chat-view` (visible on desktop AND phone; replaces the redundant cramped `#scene-pill` in the top bar):

- **Top row:** Location title (bold), `Day N · Time` (+ Day of Week if set), compact condition chips (`Public`/`Private`, `BusyLevel`, `Setting`), and a compact `Edit` action button (opens the Scene Editor in the right panel / drawer).
- **Presence row:** Compact horizontal scrollable avatar strip split subtly into:
  - **Here:** clickable small avatars (24px) + first/display names for every Present cast member (excluding Player or with Player clearly marked) + Present walk-ons (muted pill badge).
  - **Remote** (only shown when non-empty): subtle `Remote:` tag followed by remote cast/walk-on pills.
- Clicking any cast avatar/chip in the Scene Ribbon opens their **read-only Character Sheet modal** immediately. Clicking a walk-on chip opens the `Cast` tab scrolled/filtered to walk-ons (or displays a compact walk-on detail popover).
- **Top bar cleanup (`index.html`, `app.mjs`):**
  - Remove `#scene-pill` (replaced by the Sticky Scene Ribbon).
  - Keep `#inspector-toggle-btn` visible and functional on **both** phone and desktop (shows `HUD` / `Hide HUD` or `Inspector` with open-findings count badge).

### 5.3 Right Sidebar -> Collapsible `Now` Live HUD & Grouped Navigation (`InspectorDrawer.mjs`)

#### 5.3.1 Desktop Collapsible Sidebar (`styles.css` & `app.mjs`)

- Desktop (`>= 960px`): clicking `#inspector-toggle-btn` toggles `.is-sidebar-collapsed` on `.workspace-grid` (switching `grid-template-columns` from `minmax(0, 1fr) 410px` to `minmax(0, 1fr)`, hiding `#inspector-drawer` with `display: none` and setting `drawerElement.inert = true` so keyboard focus cannot tab into off-screen controls), expanding `#story-pane` smoothly to a centered reading column (`max-width: 920px` centered) and persisting the collapsed boolean in `localStorage` (`worlds.sidebarCollapsed`).
- Mobile (`< 960px`): keeps slide-over drawer + backdrop behavior unchanged (with `inert` toggled when closed).

#### 5.3.2 5-Tab Grouped Navigation (Ensemble & Solo Parity)

Replace the 2-row 8-button tab wall with a single crisp 5-tab bar tailored to campaign type:

| Top Tab | Ensemble Contents | Solo Contents |
|---|---|---|
| **`Now`** (default) | Read-first Live HUD (no raw inputs by default) | Read-first Live HUD (no raw inputs by default) |
| **`Cast`** | Sub-switch: **Main & Recurring** \| **Walk-ons** (`EncountersTab`) | Sub-switch: **Player & Cast** \| **Encounters** (`EncountersTab`) |
| **`World`** | Sub-switch: **Lore** (`GlossaryTab` lore section) \| **Hooks** (`GlossaryTab` hooks section) | Sub-switch: **Lore** \| **Hooks** \| **Muse** (`GlossaryTab` Solo Muse section) |
| **`Book`** | Sub-switch: **Memory** \| **Findings** (with count badge) \| **Brain** (with pending dot) | *(Hidden in Solo, matching existing `#SoloTabs` rules — Solo has 4 clean top tabs: `Now`, `Cast`, `World`, `Settings`)* |
| **`Settings`** | Campaign & global model/sampling settings + **Avatar Generation** default image model | Same |

- Explicit state fields on `InspectorDrawer`: `#activeTab` (`'now' | 'cast' | 'world' | 'book' | 'settings'`), `#castSubTab` (`'cast' | 'encounters'`), `#worldSubTab` (`'lore' | 'hooks' | 'muse'`), `#bookSubTab` (`'memory' | 'findings' | 'brain'`).
- Backward-compatible `setTab(tabId)` mapping: legacy IDs continue to work seamlessly (`'scene'` -> `Now`, `'cast'` -> `Cast -> Main`, `'encounters'` -> `Cast -> Walk-ons`, `'glossary'` -> `World -> Lore`, `'hooks'` -> `World -> Hooks`, `'muse'` -> `World -> Muse`, `'memory'` -> `Book -> Memory`, `'findings'` -> `Book -> Findings`, `'brain'` -> `Book -> Brain`, `'settings'` -> `Settings`), and `getActiveSubTab()` / `isTabActive(legacyId)` guard all `requestRender` callbacks (`brain`, `glossary`, `encounters`) and `#approvalBannerReviewBtn` deep-links.

#### 5.3.3 `Now` Live HUD (Default View)

Read-only, scannable cards with zero raw form fields unless `Edit scene` is clicked:

1. **Alerts Card** (rendered **only** when non-empty):
   - Open Pedant findings count -> clickable button jumping to `Book -> Findings`.
   - Pending Character Brain round approval -> clickable button jumping to `Book -> Brain`.
2. **Scene Card:**
   - Header: `Scene #N` + `Edit scene` button (toggles cleanly into the existing Scene Editor form with `Save` and `Cancel`, including the Stage 3 focus polish: focus `#scene-fact-key-{i}` on Add fact and `#scene-fact-add-btn` on removing the last fact).
   - Read-only body: Location, Day / Time / Weekday, condition badges (`Private`, `Sparse`, `Indoors`), **Scene Style** status + quick pin selector (preserving `.scene-style-meta` and pin/unpin behavior), and **Scene Facts** rendered as clean full-width key + wrapped text rows (never truncated 3-column inputs!).
3. **Here Right Now Card:**
   - **Present** list: avatar (32px) + full name + short role/tier tag + quick presence status for every present Cast member and active Walk-on. Clicking a Cast member opens the **Character Sheet modal**.
   - **Remote** list (when non-empty): remote cast & remote walk-ons.
   - **Absent Cast (`CollapsibleSection`, collapsed by default):** lists remaining non-archived offscreen cast with their `offscreenNotes` and 1-click `Present` / `Remote` summon buttons so existing 1-click presence management and offscreen notes stay immediately reachable from `Now` without cluttering the default view.
4. **Active Story Hooks Card:**
   - `InspectorDrawer` stores `#liveHooks` directly (in addition to forwarding to `GlossaryTab`) when `applyLiveHooks(items)` is called from `app.mjs`.
   - Shows `active` hooks (`H1`, `H2`, full readable text + status pill + consequence if any) and an `unused` count badge + `Manage` link jumping to `World -> Hooks`.

#### 5.3.4 Pedant Findings Copy Fix (`InspectorDrawer.mjs`)

- Update `Rule it` UI button label to `Override book` with clear helper text explaining that a ruling updates or removes the Scribe Book fact to match the story, and clarify `Dismiss` vs `Tell Scribe`. Backend API payload (`action: 'ruled'`) and findings schema remain untouched.

### 5.4 Read-Only Character Sheet Modal (`public/components/CharacterSheetModal.mjs`)

Solves the pain point where Cast cards truncate `personalitySummary` (`...`) and force you into `Edit` just to read a character:

- Triggered by clicking any Cast card in the `Cast` tab, any cast avatar in `ChatView`, any cast chip in the **Sticky Scene Ribbon**, or any cast row in the **`Now` Live HUD**.
- Layout (phone-first modal with scrollable body, `Escape` / close button, focus restoration on close):
  - **Header:** Large portrait avatar (88px circle/rounded-square, descriptive `alt="<Name> portrait"`) with adjacent **`Change avatar`** button (opens `AvatarEditorModal`), Character Name, Player / Main / Recurring badge, aliases, and current Scene Presence badge (`Present` / `Remote` / `Absent`).
  - **Quick Action Bar:** `Edit character` (opens existing `CharacterModal`), `Change avatar`, and 1-click presence toggle buttons (`Present` / `Remote` / `Absent`).
  - **Structured Read-Only Sections** mapped to actual `CharacterCard.TextFields` (only non-empty fields rendered, zero truncation, crisp typography):
    - **Appearance:** `age`, `height`, `body`, `hair`, `eyes`, `face`, `features`
    - **Personality & Behavior:** `personalitySummary`, `traits`, `habits`, `behavior`, `likes`, `dislikes`
    - **Voice & Speech:** `speakingStyle`, `speakingQuirks`, plus `speechExamples`
    - **Context & Notes:** `scenario`, `characterNote`, and intimate preferences (`sexualityOrientation`, `sexualityLikes`, `sexualityDislikes`, `sexualityKinks`) in a collapsed-by-default `CollapsibleSection` when present
    - **Character Lorebook:** current `card_entries` loaded on open (`Wants`, `Intimate Preferences`, `Opinions`, `Memories` — full read-only text with `Edit character` link).
- Also upgrade `Cast` tab rows to show portrait avatars (36px) and a clean click-to-open **View sheet** action alongside `Edit`.
- In `CharacterModal` (creating a **new** unsaved character without an `id` yet), show the avatar area disabled with a clear note (`Save character first to add or generate an avatar.`) so uploads/generations never target an unsaved character.

### 5.5 Avatar Editor Modal (`public/components/AvatarEditorModal.mjs`)

Dedicated phone-first modal opened from `CharacterSheetModal` or an existing character's `CharacterModal`:

#### Mode 1: Upload / Paste
- File picker (`accept="image/png,image/jpeg,image/webp"` with accessible `<label>`), drag-and-drop dropzone, and window `paste` listener (`Ctrl+V` pastes any clipboard image immediately while the modal is open).
- Rejects non-image files with an accessible inline error.

#### Mode 2: Generate with AI (OpenRouter)
- **Model picker:** Filtered dropdown / searchable picker populated strictly from `ModelCatalog` entries with `Boolean(model.supportsImageOutput)` (pre-selected from `settings.avatarImageModel` if configured; includes a button/checkbox `Set as default image model` that persists `avatarImageModel` via `PUT /api/settings`). Shows clear guidance if catalog is unrefreshed (`Refresh models` button) or no OpenRouter API key is set.
- **Art style preset:** `Painterly Fantasy`, `Cinematic Portrait`, `Anime / Cel`, `Dark Oil Painting`, `Photorealistic`, `Custom` — updates a style suffix cleanly without clobbering manual prompt edits.
- **Editable Portrait Prompt (`<textarea>`):**
  - Pre-filled on open from `character.avatarPrompt` (if previously saved) OR auto-built from actual `CharacterCard` fields (`name`, `age`, `height`, `body`, `hair`, `eyes`, `face`, `features`, `personalitySummary` expression/mood hint, and campaign premise tone) via a pure helper `public/components/AvatarPromptBuilder.mjs`.
  - Includes a `Reset from card` button to rebuild the prompt from card fields anytime.
- **`Generate` button:** Immediate loading state (`Generating portrait...`), calls `POST /api/campaigns/:id/characters/:charId/avatar/generate`, and loads the returned image straight into the **Zoom & Crop Canvas** below (you can tweak the prompt and click `Generate` again as many times as you like before saving).

#### Shared Interactive Zoom & Crop Stage
- Circular portrait crop viewport (`256×256` output, rendered via Canvas 2D API `ctx.clearRect` + `ctx.drawImage` — zero `.style` mutations and zero raw color strings in JS, keeping `tests/ui.test.mjs` static audits green):
  - **Drag / Pointer pan** (mouse & touch via Pointer Events: `pointerdown` / `pointermove` / `pointerup`) + keyboard arrow nudging (`ArrowUp/Down/Left/Right`) for accessibility.
  - **Zoom slider** (`1.0×` cover-fit minimum up to `3.0×`, plus mouse-wheel zoom over the preview canvas).
  - **Reset framing** button (returns to centered `1.0×` cover-fit).
- **Footer actions** (following Screen Laws — Cancel left, Save rightmost):
  - Left: `Remove avatar` (only when character currently has a saved avatar; asks confirmation via `ConfirmModal`), `Cancel`.
  - Right: `Save avatar` (primary button; exports 256×256 `image/webp` at quality `0.86`, falling back to `image/jpeg` if browser `canvas.toDataURL('image/webp')` is unsupported, validates <= 256 KB with automatic quality step-down if needed, sends `PUT /api/campaigns/:id/characters/:charId/avatar` with `{ mimeType, dataBase64, prompt }`, updates character state live across ChatView, SceneRibbon, Live HUD, Cast tab, and Character Sheet without page reload).

---

## 6. Screen Laws, Accessibility & Code-Law Compliance

- **Phone-first & Touch Targets:** Sticky Scene Ribbon wraps cleanly into 2 compact lines on `< 640px`; interactive Scene Ribbon chips and mobile toggles carry `min-height: 44px` hit areas on touch (`pointer: coarse`) viewports; messaging bubbles expand to `92%–94%` max width on narrow viewports; Avatar Zoom & Crop supports single-finger pointer drag + touch-friendly zoom slider; right sidebar stays a slide-over drawer on `< 960px` and collapsible docked pane on `>= 960px`.
- **Static Screen-Law Audit (`tests/ui.test.mjs`):** Zero inline `style=` attributes, zero `.style` DOM access, zero `innerHTML`, zero `//` comments, zero emojis, zero raw hex/`rgb`/`hsl` colors outside `:root` in `styles.css`, and exactly 1 top-level `export` per new `.mjs` module (`SceneChangeSummary.mjs`, `SceneRibbon.mjs`, `CharacterSheetModal.mjs`, `AvatarPromptBuilder.mjs`, `AvatarEditorModal.mjs`), updating the audited file list in `tests/ui.test.mjs`.
- **Loading states:** Immediate `is-loading` disabled state on `Generate`, `Save avatar`, `Remove avatar`, `Edit scene` Save, and `Refresh models`.
- **Reduced motion:** Respect `@media (prefers-reduced-motion: reduce)` for sidebar collapse transitions and hover reveals.
- **Keyboard & Focus:** Visible `:focus-visible` rings on all clickable avatars, Scene Ribbon chips, tabs, sub-tabs, and crop controls; collapsed desktop sidebar sets `inert` so focus never enters off-screen controls; `Escape` closes Character Sheet and Avatar Editor modals cleanly and restores trigger focus.
- **Memory hygiene:** Revoke any `URL.createObjectURL` blob URLs in `AvatarEditorModal` on image swap and modal close.
- **No regressions to existing features:** All existing SSE events (`phase`, `beat_delta`, `beat_reset`, `committed`, `findings`, `warning`, `memory_updated`), inline turn/beat editing, Regenerate, Delete, `Go on...` + `Include me`, `Suggest a reply`, OOC Nudge, Encounter trigger, and Brain approval flows keep working verbatim.
- **No broken avatars:** If an `<img>` avatar fails to load (`onerror`), fall back cleanly to the color-coded initials badge without broken image icons.

---

## 7. Verification Plan

1. **Automated Unit & Integration Tests (`node --test`):**
   - `SchemaUpgrades` v13 -> v14 idempotency and `character_avatars` `ON DELETE CASCADE`.
   - `AvatarImage` magic-byte validation (valid WebP/JPEG/PNG, mismatched MIME/bytes, SVG rejection, oversized rejection, non-`data:` SSRF URL rejection).
   - `SqliteStore` avatar CRUD (`upsertCharacterAvatar`, `getCharacterAvatar`, `deleteCharacterAvatar`, `hasAvatar` / `avatarUpdatedAt` / `avatarPrompt` projection without blob leakage, `local_change_seq` bump for R2 sync, `avatarImageModel` settings validation).
   - `ModelCatalog` v3 cache & `output_modalities` parsing (`supportsImageOutput`, `isImageOnly`, stale v2 cache invalidation).
   - `OpenRouterClient.generateImage` (multimodal `['image', 'text']`, image-only `['image']`, `message.images` & content-part parsing, refusal/missing-image error, `SpendStage.Muse` spend logging, `ReplyLogAction.GenerateAvatar` logging without base64 blob leakage).
   - `Router` avatar endpoints (`GET` + `ETag`/`304`/`404`, `PUT` CSRF + validation + size cap, `DELETE` CSRF, `POST .../generate` CSRF + non-image model rejection + happy path, CSP header includes `img-src 'self' blob: data:`).
   - Frontend pure helpers (`SceneChangeSummary` dividers & mid-scene deltas; `AvatarPromptBuilder` prompt composition & style presets) and DOM tests for `ChatView` (messaging classes, borderless narrator, Zeta purple player, dividers, delta pills), `SceneRibbon`, `InspectorDrawer` (`Now` Live HUD, 5-tab navigation, desktop collapse state), `CharacterSheetModal`, and `AvatarEditorModal`.
2. **Code-Law Audit:** Run `.agents/skills/code-law-audit/scripts/audit-js-diff.mjs` across all touched/new JS/MJS files before every review.
3. **Browser Verification:** Visual check on desktop (`1280×800`) and phone (`390×844`) verifying left/right speaker alignment, Zeta purple player bubble, borderless narrator, sticky Scene Ribbon, inline dividers, `Now` Live HUD, collapsible sidebar, Character Sheet readability, and Avatar Upload/Zoom/Crop + Generate modal.
