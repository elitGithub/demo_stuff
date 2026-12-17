# Current Scene Image Generation — Design Specification

Date: 2026-12-16
Scope: `universe/worlds`
Status: Implemented (2026-12-16; Tasks 1–3 + Amendment 1 complete, commit-ready)

---

## 1. Problem Statement

`universe/worlds` tracks rich structured visual state at every turn — location, day/time (`timeLabel`, `dayOfWeek`), indoors/outdoors setting, busyness, scene facts, present cast and encounter NPCs, 23-field character cards, saved character avatars, Scribe physical/clothing state, and recent scene prose — yet play remains text-only outside character portraits.

Generating scene art in roleplay fails in two predictable ways when bolted on naively:
1. **Character likeness and art-style drift:** Text-only prompts reinvent faces, hair, outfits, room architecture, and painting style on every shot; crowding 5+ characters into one prompt blends faces and swaps clothes.
2. **Safety refusals on mature/violent beats:** Most OpenRouter image models refuse literal transcriptions of `sensual`, `explicit`, or graphic combat beats, wasting spend and wiping user effort unless framed cinematically and recovered cleanly.

This design adds on-demand **"Show me..."** current-scene image generation anchored inline in the chat stream, invisible to all text AI stages, engineered for character likeness, art-style consistency, and refusal resilience.

---

## 2. Locked Brainstorm Decisions (2026-12-16)

| Fork | Decision |
|---|---|
| F1: Trigger & Placement | **Option A:** Always on-demand ("Show me..." with the current scene in mind), anchored to the current turn as its own visual message card in chat. Never sent to Director, Narrator, CharacterBrain, Scribe, Pedant, Muse, or Brain Rounds. |
| F2: Prompt Composition | **Option A2:** 2-step LLM visual director. User optionally types a "Show me..." focus note -> clicks `Draft prompt` -> text model drafts an editable structured visual prompt -> user reviews/tweaks -> clicks `Render image` -> saves to chat. |
| F3: Likeness & Style Consistency | **Option A:** Track `input_modalities` (`supportsImageInput`) in `ModelCatalog`; send saved `character_avatars` as labeled multimodal reference images (capped, toggleable); add a Campaign Visual Style block locked deterministically onto every scene prompt (and shared with `AvatarPromptBuilder`); offer an optional (unchecked by default) "Use previous image in this scene for location/outfit continuity" toggle. |
| F4: Storage & R2 Sync | **Option A:** Client-compressed WebP (JPEG fallback, max `1280px` long edge, `<= 512 KB`) stored in SQLite `scene_images` table (Schema v22), automatically synced inside existing Cloudflare R2 `WorldSync` snapshots. |
| F5: Model Wiring | **Option C:** Reuse the campaign `muse` slot (and its sampling settings) for prompt drafting, and add a separate global `sceneImageModel` default (distinct from `avatarImageModel`). Both the prompt-drafting model and the image-rendering model are overridable inside the scene modal. |
| F6: Mature / Violent Framing | **Option A:** Toggleable **"Cinematic / safe framing"** checkbox in the scene modal, **ON by default** (placed at the top of the drafting form per Screen Laws). Uses visual safety nets (side angles, silhouettes, shadows, dramatic lighting, splashes, implied tension, non-graphic framing). Preserves the edited prompt on model refusal so the user can soften and retry. |
| F7: Card Lifecycle & Rollback | **Option A:** Multiple scene images allowed per turn. Clicking `Tweak & regenerate` on an image card opens the modal preloaded with that card's prompt/settings and replaces that card in place. `ON DELETE CASCADE` on `turn_id` cleans up anchored images automatically when a turn is deleted or regenerated. Every card offers lightbox zoom, prompt inspector, Tweak & regenerate, Download, and Delete (with confirmation). |

---

## 3. Consistency Principles (Architectural Invariants)

1. **Deterministic prompt structure & locked style suffix:** The visual director outputs fixed XML sections (`<depicted_characters>`, `<camera>`, `<subjects>`, `<setting>`, `<lighting>`). Code validates and assembles them in canonical order and appends the campaign's **Campaign Visual Style** plus negative guardrails (`no text, no speech bubbles, no UI, no watermarks, no captions`) verbatim — the LLM never rephrases or drifts the art style. When clamping to `4,000` chars, code reserves budget for the reference legend and style suffix first and truncates only the middle scene body so the locked style suffix is never dropped.
2. **Anti-crowding, 8-cast cap (Player + 7 Main) & explicit 1-to-1 reference binding:** The visual director focuses on up to **8 featured cast characters** (Player + up to 7 `main`-tier cast) individually depicted with concrete visual traits; everyone else present beyond those 8 (overflow cast, non-featured background `recurring` cast / encounter NPCs, and room `busyLevel` bystanders) receives **crowd / entourage handling** (rendered as cohesive atmospheric background presence rather than individual detailed portraits so faces never blend). At most **8 character avatar references** (plus up to **1 optional previous-scene continuity image**, **9 reference images max**) are attached. When references are sent, code prepends an explicit numbered reference legend binding each image to one concise physical anchor (`<= 110` chars per character, e.g. `Reference image 1: Lucia (short black hair, dark eyes) — match her exact face, hair, and build.`). For avatar-less featured cast, named active encounter NPCs, or text-only image models, concrete physical traits from cards/NPC records are kept inline. Unrevealed `hiddenFeatures`, `secretPremise`, and `secretNotes` are **never** included.
3. **Intra-scene room & outfit continuity:** When an earlier saved scene image exists in the same `sceneNumber`, the visual director receives its stored prompt as `<previous_scene_image>` context alongside public Scribe physical/condition facts so room architecture, lighting, and current outfits do not reset between shots.
4. **Shared visual style between avatars and scenes:** A single canonical style-preset set (`VisualStylePreset`) drives both scene images and `AvatarPromptBuilder` so character avatars and scene renders share one aesthetic.
5. **Honest OpenRouter limit:** OpenRouter's image endpoints do not guarantee deterministic seeds across providers; rerolling an identical prompt still varies exact pose/layout while holding face/hair identity, art style, outfits, and setting steady.

---

## 4. Non-Goals (Explicitly Deferred)

- Automatic background image generation on turn or scene-number change.
- Separate R2 media-object storage (`_worlds/v1/media/`) outside SQLite (deferred until hosted server migration).
- Sending generated scene images back to text RP models as vision context.
- Adding `visualStyle` to `WorldTemplate` defaults (`WorldTemplate.Settings.AllowedDefaultKeys` remains `['encounterDefaults', 'ruleToggles']`).
- Per-character outfit/wardrobe sub-tables beyond existing card fields, Scribe facts, and recent scene prose.
- Image-to-image inpainting/masking or multi-image collage generation.

---

## 5. Shared Contract Matrix

| Contract / Field | Producer | Consumer | Persistence / Migration | Templates / Importers / UI | Verification |
|---|---|---|---|---|---|
| `campaigns.visualStyle` (`{ stylePreset, customStyle, aspectRatio }`) | `CampaignVisualStyle` validator + `VisualStylePreset` / `ImageAspectRatio` enums | `SceneImageService` (prompt assembly + default aspect ratio), `AvatarPromptBuilder` / `AvatarEditorModal` (default portrait preset + custom style when `campaign !== null`) | Schema v22 `campaigns.visual_style_json TEXT NOT NULL DEFAULT '{}'` via `SchemaUpgrades.Latest = 22`; `SqliteStore` `createCampaign`, `updateCampaign`, `createCampaignFromWizard` (`WizardAllowedKeys`, `WizardCampaignFields`), `#mapCampaign`; `BuilderDraft` (`scenario.visualStyle`); `Router` (`CampaignCreateKeys`, `PATCH /api/campaigns/:id`) | `CampaignModal` (Create + Edit), `BuilderDraftState` (`scenario.visualStyle` + `#buildWizardPayload`) + `BuilderScenarioSection`, `SceneImageModal` ("Save style to campaign"), `AvatarEditorModal` (initial preset sync) | Store upgrade + round-trip tests, Builder draft/launch tests, `avatar-prompt-builder.test.mjs`, UI tests for style save & avatar default inheritance |
| `settings.sceneImageModel` | `SqliteStore.updateSettings`, `Router` `PUT /api/settings` (`SettingsAllowedKeys`) | `WorldsServer` `configuredIdsProvider`, `SceneImageModal` default image model | Existing `settings` table JSON key (`sceneImageModel: ''` default) | `InspectorDrawer` Settings -> Image Generation section (`#settingsData.draft`, `#hydrateGlobalNonModelDraft`, `globalNonModelPatch`), `SceneImageModal` ("Save as default" via `WorldsApp` callback) | `store.test.mjs` (updating exact `getSettings()` shape), `http.test.mjs`, `ui.test.mjs` |
| `ModelCatalog` `inputModalities` / `supportsImageInput` | `ModelCatalog` parsing `architecture.input_modalities` (both API parse & disk cache hydration; `#CacheVersion` `3 -> 4`) | `SceneImageService.renderImage`, `ModelCatalogView`, `SceneImageModal` | Local disk cache `openrouter-models-cache.json` auto-invalidated on version bump `3 -> 4` | `ModelCatalogView` image-model filter + `SceneImageModal` `[Refs]` vs. `[Text-only]` model badges and reference-image gating | `openrouter.test.mjs` + `avatars.test.mjs` (updating cache version assertion `3 -> 4`), `ui.test.mjs` |
| `OpenRouterClient.generateImage` `referenceImages`, error tagging & log redaction | `SceneImageService.renderImage` | OpenRouter `/chat/completions` multipart `messages[0].content` (`text` + `image_url` parts); `ReplyLog` / `ReplyLogReader` / `spend_log` (`SpendStage.Muse` unchanged) | `ReplyLogAction.DraftScenePrompt`, `DraftScenePromptRepair`, `GenerateSceneImage`; **base64 data URIs scrubbed in request/reply logs, API-key redaction applied recursively to multimodal `content` arrays, and `ReplyLogReader` renders array `requestMessages[].content` cleanly** | `SceneImageModal` preview, render & refusal recovery (`422` on refusal, `502` on missing/invalid provider image) | `openrouter.test.mjs` + `reply-log.test.mjs` verifying multimodal payload, secret/base64 scrubbing, `ReplyLogReader --prompts`, and `422`/`502` tagging |
| `scene_images` rows & turn attachment | `Router` `POST /api/campaigns/:id/scene-images`, `PUT /api/campaigns/:id/scene-images/:imageId`, `DELETE /api/campaigns/:id/scene-images/:imageId` | `SqliteStore` turn loaders (`listTurns`, `getTurn`, `getLatestTurnPair`, `getLatestRegenerableTurn`, `appendTurnPair`, `appendAssistantTurn`, `updateBeatText` — metadata only, never `image_blob`), `Router` `GET .../turns` (`openingSceneImages`), `GET .../scene-images/:imageId/file` (ETag + monotonic `updated_at` + `Cache-Control` + `SecurityHeaders`), `ChatView`, `SceneImageModal` | Schema v22 `scene_images` table (`turn_id REFERENCES turns(id) ON DELETE CASCADE`, `campaign_id REFERENCES campaigns(id) ON DELETE CASCADE`, idempotent in both `schema.sql` and `SchemaUpgrades` step 22), bumps `sync_meta.local_change_seq` | `ChatView` anchored visual cards (`appendSceneImage` / `updateSceneImage` / `removeSceneImage`, `#openingSceneImages` rendered only when `nextCursor === null` including 0-turn empty state), lightbox viewer, `WorldsApi` client methods. Strictly excluded from `TurnEngine`, `HistoryWindow`, `Director`, `Narrator`, `CharacterBrain`, `ScribeService`, `PedantService`, `MuseService`, `BrainRoundService` | Store CRUD + cascade-on-turn-delete/regenerate tests, HTTP ETag/size/magic-byte/lock tests, engine isolation test confirming zero scene-image leakage into AI prompts, UI pagination & Solo/Ensemble tests |

---

## 6. Backend & Data Architecture

### 6.1 New Enums & Domain Value Objects

1. **`src/store/enums/VisualStylePreset.mjs`** (mirrored for browser ES modules in `public/components/VisualStylePresets.mjs` so browser modules have zero Node imports):
   - Preserves the exact 6 canonical IDs already used by `AvatarPromptBuilder` and tested in `tests/avatar-prompt-builder.test.mjs` so existing character avatar prompts remain 100% compatible:
     - `PainterlyFantasy = 'painterly_fantasy'` (`Painterly Fantasy`)
     - `CinematicPortrait = 'cinematic_portrait'` (`Cinematic`)
     - `AnimeCel = 'anime_cel'` (`Anime / Cel`)
     - `DarkOil = 'dark_oil'` (`Dark Oil Painting`)
     - `Photorealistic = 'photorealistic'` (`Photorealistic`)
     - `Custom = 'custom'` (`Custom`)
   - Each preset defines both a `portraitSuffix` (preserving exact existing `AvatarPromptBuilder` wording) and a `sceneSuffix` (widescreen environmental/cinematic phrasing for scenes, e.g., `'Cinematic film still, dramatic lighting, shallow depth of field, 35mm cinema lens'` for `cinematic_portrait`).
2. **`src/store/enums/ImageAspectRatio.mjs`**:
   - Cases (TitleCase + `label()`):
     - `Wide16x9 = '16:9'` (`16:9 Widescreen`)
     - `Landscape4x3 = '4:3'` (`4:3 Classic`)
     - `Square1x1 = '1:1'` (`1:1 Square`)
     - `Portrait3x4 = '3:4'` (`3:4 Portrait`)
     - `Tall9x16 = '9:16'` (`9:16 Vertical`)
   - Default for campaigns and scene images: `ImageAspectRatio.Wide16x9` (`'16:9'`).
3. **`src/store/CampaignVisualStyle.mjs`**:
   - Validates and normalizes `visualStyle` objects strictly (rejects unknown keys with `TypeError`):
     - `stylePreset`: `VisualStylePreset` string, default `VisualStylePreset.PainterlyFantasy`.
     - `customStyle`: string, trimmed, max `500` chars, no NUL characters, default `''`.
     - `aspectRatio`: `ImageAspectRatio` string, default `ImageAspectRatio.Wide16x9`.
   - `resolveStyleSuffix(visualStyle)`: combines the preset's `sceneSuffix` (when `stylePreset !== Custom`) + `customStyle` (when non-empty) + canonical negative guardrails (`No text, no speech bubbles, no UI overlays, no captions, no watermarks.`).
   - `composeFinalPrompt({ referenceLegend, scenePrompt, styleSuffix, maxChars })`: reserves space for `referenceLegend` and `styleSuffix` first, truncates only `scenePrompt` at a word boundary if needed, deduplicates `styleSuffix` if already appended, and guarantees the total stays `<= maxChars` (`4000`) with the locked style suffix intact.
4. **`src/store/AvatarImage.mjs`** (extended without breaking callers):
   - Add `SceneImageMaxBytes: 512 * 1024` (512 KB) and `MaxScenePromptChars: 4000` to `AvatarImage.Settings`.
   - Extend `AvatarImage.normalizePrompt(rawPrompt, { maxChars = AvatarImage.Settings.MaxPromptChars } = {})`: preserves exact `settings.Messages.PromptLength` when `maxChars === settings.MaxPromptChars` (`2000`), and emits a dynamic max-length message when `maxChars` is overridden (`4000`).
   - Reuse `AvatarImage.decodeAndValidate(mimeType, dataBase64, { maxBytes: AvatarImage.Settings.SceneImageMaxBytes })` and `AvatarImage.parseDataUri(dataUri, { maxBytes: AvatarImage.Settings.MaxGeneratedBytes })` — zero duplicated magic-byte/base64 code.

### 6.2 Database Schema v22 (`src/store/schema.sql` & `src/store/SchemaUpgrades.mjs`)

Bump `SchemaUpgrades.Latest = 22`.

1. **Add column to `campaigns`:**
   ```sql
   visual_style_json TEXT NOT NULL DEFAULT '{}'
   ```
2. **Add table `scene_images`:**
   ```sql
   CREATE TABLE IF NOT EXISTS scene_images (
     id TEXT PRIMARY KEY,
     campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
     turn_id TEXT REFERENCES turns(id) ON DELETE CASCADE,
     scene_number INTEGER NOT NULL CHECK (scene_number >= 1),
     mime_type TEXT NOT NULL CHECK (mime_type IN ('image/webp', 'image/jpeg', 'image/png')),
     image_blob BLOB NOT NULL,
     byte_length INTEGER NOT NULL CHECK (byte_length > 0),
     width INTEGER CHECK (width IS NULL OR width > 0),
     height INTEGER CHECK (height IS NULL OR height > 0),
     aspect_ratio TEXT NOT NULL CHECK (aspect_ratio IN ('16:9', '4:3', '1:1', '3:4', '9:16')),
     user_focus TEXT NOT NULL DEFAULT '',
     prompt TEXT NOT NULL CHECK (length(trim(prompt)) > 0),
     style_preset TEXT NOT NULL DEFAULT 'painterly_fantasy',
     custom_style TEXT NOT NULL DEFAULT '',
     safe_framing INTEGER NOT NULL DEFAULT 1 CHECK (safe_framing IN (0, 1)),
     model TEXT NOT NULL CHECK (length(trim(model)) > 0),
     prompt_model TEXT NOT NULL DEFAULT '',
     reference_character_ids_json TEXT NOT NULL DEFAULT '[]',
     used_previous_scene_image_id TEXT REFERENCES scene_images(id) ON DELETE SET NULL,
     created_at TEXT NOT NULL,
     updated_at TEXT NOT NULL
   );

   CREATE INDEX IF NOT EXISTS idx_scene_images_campaign_turn
     ON scene_images (campaign_id, turn_id, created_at ASC, id ASC);

   CREATE INDEX IF NOT EXISTS idx_scene_images_campaign_scene
     ON scene_images (campaign_id, scene_number, created_at DESC, id DESC);
   ```

- **Idempotent migration step 22 (`SchemaUpgrades.mjs`):** Checks for `campaigns.visual_style_json` and adds it if absent, AND runs `CREATE TABLE IF NOT EXISTS scene_images (...)` plus both `CREATE INDEX IF NOT EXISTS` statements so both `new SqliteStore(dbPath)` and standalone `step.apply(db)` tests succeed cleanly.
- **Cascade & lifecycle behavior:**
  - Deleting a campaign cascades `scene_images` via `campaign_id`.
  - Deleting or regenerating a turn runs `DELETE FROM turns WHERE id = ?`, which cascades all `scene_images` anchored to that `turn_id` automatically.
  - Deleting an earlier scene image referenced by a later shot sets `used_previous_scene_image_id = NULL` (`ON DELETE SET NULL`).
  - `turn_id` is `NULL` only when a campaign has zero turns yet (`openingSceneImages`); once a campaign has >= 1 turn, `POST /scene-images` anchors to `body.turnId` (validated to belong to `campaignId`) or defaults to the latest turn's `id`.
  - **Monotonic `updated_at`:** `updateSceneImage` bumps `updated_at` by `+1ms` if `now <= existing.updated_at` so rapid consecutive `PUT` replacements always produce a distinct `?v=<updatedAt>` and ETag.
- **Turn attachment & blob isolation:**
  - Metadata queries **never** select `image_blob`. Only `getSceneImageFile(campaignId, imageId)` reads `image_blob`.
  - A single batched helper `#loadSceneImagesForTurnIds(campaignId, turnIds)` attaches `sceneImages: Array<SceneImageMeta>` onto mapped turns across **all** turn-returning methods in `SqliteStore`: `listTurns`, `getTurn`, `getLatestTurnPair`, `getLatestRegenerableTurn`, `updateBeatText`, and empty `[]` on freshly inserted turns in `appendTurnPair` / `appendAssistantTurn`.
  - `listTurns(campaignId, { limit, beforeSeq })` additionally returns `openingSceneImages` (all rows where `campaign_id = ? AND turn_id IS NULL ORDER BY created_at ASC, id ASC`) when `nextCursor === null` (oldest page reached, which also covers single-page and 0-turn campaigns).
- **Sync sequence:** `createSceneImage`, `updateSceneImage`, and `deleteSceneImage` run inside `#runTransaction` and bump `sync_meta.local_change_seq`.

### 6.3 Global Setting: `sceneImageModel`

- Add `sceneImageModel: ''` to `SqliteStore.getSettings()` defaults and `updateSettings(patch)` allowed keys (trimmed string; rejects non-string or CR/LF/NUL control characters).
- Add `'sceneImageModel'` to `Router.#SettingsAllowedKeys` with `ModelCatalog.isValidModelId` validation when non-empty.
- Add `settings.sceneImageModel` (when non-empty) to `WorldsServer` `configuredIdsProvider` (`src/server.mjs`) alongside `avatarImageModel`.
- Update existing exact-shape settings assertion in `tests/store.test.mjs`.

### 6.4 ModelCatalog Multimodal Input Detection (`src/openrouter/ModelCatalog.mjs`)

- Bump `ModelCatalog.#CacheVersion` from `3` to `4` (update `tests/avatars.test.mjs` cache-version assertion accordingly).
- Update `#buildModalityFields` and both call sites (API parse from `rawEntry.architecture?.input_modalities` and disk cache hydration from `entry.inputModalities`) to normalize lowercase, deduplicate, and fallback to `['text']`.
- Expose on every normalized model entry:
  - `inputModalities: ReadonlyArray<string>`
  - `supportsImageInput: boolean` (`inputModalities.includes('image')`)
  - (existing `outputModalities`, `supportsImageOutput`, `isImageOnly` unchanged).
- `ModelCatalogView` exposes `supportsImageInput` on filtered entries so `SceneImageModal` sorts `supportsImageInput === true` models first and labels each option `[Refs]` vs. `[Text-only]`.

### 6.5 OpenRouterClient Multimodal Image Generation, Refusal Tagging & Log Hygiene

- Add to `ReplyLogAction` (`src/openrouter/ReplyLogAction.mjs`):
  - `DraftScenePrompt = 'draft_scene_prompt'` (`'Draft Scene Prompt'`)
  - `DraftScenePromptRepair = 'draft_scene_prompt_repair'` (`'Draft Scene Prompt Repair'`)
  - `GenerateSceneImage = 'generate_scene_image'` (`'Generate Scene Image'`)
- `SpendStage` enum (`src/store/enums/SpendStage.mjs`) and `spend_log` CHECK constraint remain unchanged; both prompt drafting and image rendering log under `SpendStage.Muse`.
- Extend `OpenRouterClient.generateImage(requestOptions)`:
  - Optional `referenceImages = []`: up to `5` entries `{ mimeType, dataBase64 }` validated via `AvatarImage.decodeAndValidate(mimeType, dataBase64, { maxBytes: AvatarImage.Settings.SceneImageMaxBytes })`.
  - Optional `maxPromptChars = AvatarImage.Settings.MaxPromptChars`: scene image calls pass `AvatarImage.Settings.MaxScenePromptChars` (`4000`).
  - When `referenceImages.length === 0`: keeps exact existing string `content: normalizedPrompt` payload (100% backwards-compatible with avatar generation).
  - When `referenceImages.length > 0`: sends multimodal `messages[0].content` array (`{ type: 'text', text: normalizedPrompt }` followed by `{ type: 'image_url', image_url: { url: 'data:<mime>;base64,...' } }` parts).
  - **Refusal & provider-failure error tagging:**
    - When `message.refusal` is present (or provider explicitly refuses image generation), attach `error.isContentRefusal = true` and `error.statusCode = 422` (`Unprocessable Entity`) so `Router` returns `422 { error, refused: true }` cleanly instead of logging a `500` server error.
    - When the provider returns HTTP 200 with no image or an invalid image data URI, attach `error.statusCode = 502` (`Bad Gateway`) so `Router` surfaces a clean upstream error rather than `500`.
  - **Log hygiene & secret redaction:**
    - Build a sanitized log payload replacing every `image_url.url` data URI with `'[IMAGE_DATA_URI_REDACTED]'`.
    - Update `OpenRouterClient.#logReply` / `#redactSecret` so multimodal array `message.content` has `#redactSecret` applied recursively to every `text` part (never skipping arrays).
    - Update `ReplyLogReader` (`src/openrouter/ReplyLogReader.mjs`) to format array `requestMessages[].content` cleanly on `--prompts` (printing `text` parts and `[image_url: <url>]` placeholders instead of `[object Object]`).

### 6.6 Visual Director Service (`src/engine/SceneImageService.mjs`)

Dedicated service wired in `WorldsServer` and passed as an optional dependency (`sceneImageService = null`, returning `503` if absent) to `Router`.

#### Step 1: `draftPrompt({ campaignId, userFocus, safeFraming, stylePreset, customStyle, aspectRatio, promptModelOverride, signal })`

1. **Context gathering (strictly canon-safe, zero spoilers):**
   - Campaign metadata: `title`, `premise` (truncated), `styleNotes` — **never** `secretPremise`.
   - Current `sceneState`: `sceneNumber`, `location`, `day`, `dayOfWeek`, `timeLabel`, `sceneType`, `busyLevel`, `setting`, `facts`; plus `situation` from `latestTurn?.directorPlan?.situation ?? ''`.
   - Present participants (works for both Ensemble and Solo campaigns):
     - Present non-archived cast + player (`sceneState.presentIds` + `playerCharacter` when present): `id`, `name`, `aliases`, `age`, `height`, `body`, `hair`, `eyes`, `face`, **visible** `features` only (**never** `hiddenFeatures`), `hasAvatar`, `avatarUpdatedAt`.
     - Active encounter NPCs (`npc.presence === EncounterNpcPresence.Active` only, excluding `Remote` and `Departed`): `name` / `handle`, `species`, `gender`, `age`, `appearance`, `demeanor`, `status`.
   - Scribe book public visual facts (only when `store.getScribeBook(campaignId) !== null`):
     - Load book state via `ScribeService.loadState(campaignId)` and collect active facts for present subjects in visual categories only (`kind`, `age`, `eyes`, `hair`, `build`, `skin`, `appearance`, `status`, `condition`, `belonging`, `feature` from `ScribeCategory.Words`).
     - Filter strictly to public, non-hidden facts (`!fact.hidden && ScribeKnowledge.audience(state, fact) === ScribeKnowledge.Everyone`).
   - Recent current-scene turns: last up to `6` turns in `sceneState.sceneNumber` (capped at `6,000` chars via `RequestBudget`), filtering out away beats via `!PlayerMessageReader.isAwayStoredBeat(turn, beat)` and stripping `((private player thoughts))` via `PrivateThoughts.forBeat(beat, turn.role)`, never including `beat.mindPacket` or `<thoughts>`.
   - Previous scene image continuity hint: if `store.getLatestSceneImageForScene(campaignId, sceneState.sceneNumber)` exists, include its `prompt` (truncated to `800` chars) in `<previous_scene_image>` so room architecture, lighting, and outfits remain consistent unless prose changed them.
   - Optional `userFocus` ("Show me...", trimmed, max `500` chars, no NUL chars).

2. **System prompt rules:**
   - Role: Visual Art Director producing a single still-frame description for an image generator.
   - Output **only** these XML tags:
     - `<depicted_characters>`: comma-separated canonical names visibly in frame (prioritize characters active in the latest beat or named in `<user_focus>`; prefer `1–4` characters rather than crowding; `none` for environment/prop-only shots).
     - `<camera>`: shot type, angle, framing, and focal depth (1 concise sentence).
     - `<subjects>`: concrete physical appearance (hair, build, clothing, pose, expression, spatial left/center/right placement) for each depicted character. Never rely on proper names alone.
     - `<setting>`: concrete environment, architecture, foreground/background props, crowd density matching `busyLevel` and `setting`.
     - `<lighting>`: time-of-day light sources, color temperature, weather/atmosphere.
   - Explicitly forbids art medium, brushwork, lens brand, negative prompts (code appends Campaign Visual Style + guardrails verbatim), dialogue quotes, internal thoughts, and text signs.
   - **Safe framing block (injected when `safeFraming === true`):** Frame intimate, romantic, or violent beats cinematically for strict image-generation safety filters — use side angles, silhouettes, chiaroscuro shadows, partial framing, draped fabrics, splashes/mist, atmospheric close-ups, implied tension, and non-graphic combat stances; omit explicit nudity or graphic gore.

3. **Execution & Repair:**
   - Resolves text model: if `promptModelOverride` is non-empty, validate syntax via `ModelCatalog.isValidModelId` and reject only if `catalogEntry?.isImageOnly === true`; otherwise use `campaign.models.muse` (with `campaign.sampling.muse`, `maxTokens: 900`, `maxReasoningHeadroom: 1500`).
   - Uses `RefusalRouter` (respecting `campaign.models.logicFallback`) and `FormatRepair` (1-shot budgeted repair with `ReplyLogAction.DraftScenePrompt` / `ReplyLogAction.DraftScenePromptRepair`) via `TagReader`.
   - Matches `<depicted_characters>` against present non-archived cast/player characters (canonical name or alias, case-insensitive) and picks up to `4` characters with `hasAvatar === true` as `suggestedReferenceCharacterIds`.
   - Returns `{ scenePrompt, styleSuffix, suggestedReferenceCharacterIds, availableReferences, previousSceneImage, promptModel, usage }`.

#### Step 2: `renderImage({ campaignId, prompt, stylePreset, customStyle, aspectRatio, imageModel, referenceCharacterIds, previousSceneImageId, signal })`

1. Validates `imageModel` via `ModelCatalog.isValidModelId`; if `catalogEntry !== null && !catalogEntry.supportsImageOutput`, rejects with `400`.
2. Reference capability gating:
   - `catalogEntry !== null && !catalogEntry.supportsImageInput`: strips `referenceImages` (never sends unsupported multipart images to text-only models) and returns `referencesSkippedReason: 'model_text_only'`.
   - `catalogEntry === null` (model not in local catalog): allows explicitly passed `referenceCharacterIds` / `previousSceneImageId` to be sent, and sets `modelCapabilityUnknown: true` (while Step 1/UI warns the user and avoids blind auto-attach when capability is unknown).
   - `catalogEntry !== null && catalogEntry.supportsImageInput`: attaches up to `4` character avatars + optional `1` previous-scene image (`5` max total).
3. Validates ownership strictly within `campaignId`:
   - Each ID in `referenceCharacterIds` (max `4`, deduplicated) must belong to a `characters` row in `campaignId` that has a saved `character_avatars` row (archived cast with saved avatars remain allowed if explicitly requested when tweaking an older card; auto-suggestion selects only non-archived present cast). Encounter NPCs have no `character_avatars` and are never accepted as `referenceCharacterIds`.
   - Optional `previousSceneImageId` must belong to `campaignId` in `scene_images`.
4. Builds final prompt via `CampaignVisualStyle.composeFinalPrompt({ referenceLegend, scenePrompt: prompt, styleSuffix, maxChars: 4000 })`, guaranteeing the numbered visual legend and locked `styleSuffix` are preserved verbatim even near the 4,000-char ceiling.
5. Calls `OpenRouterClient.generateImage(...)` and returns `{ mimeType, dataBase64, model, finalPrompt, appliedReferenceCharacterIds, usedPreviousSceneImageId, referencesSkippedReason, usage }`. Not yet persisted until the client compresses via Canvas (`<= 512 KB`, `<= 1280px` long edge) and saves via `POST` or `PUT`.

---

## 7. HTTP API Surface (`src/http/Router.mjs` & `public/api.mjs`)

All scene-image endpoints run inside `#withCampaignLock(campaignId, { exclusive: false }, ...)` so concurrent `DELETE /api/campaigns/:id`, `deleteTurn`, or `regenerate` cannot race and trigger `FOREIGN KEY` errors. `draft` and `render` also increment `#activeCampaignLlmCounts` and use `#runWithAbortController`.

| Method & Path | Rate Bucket | Body Limit | Purpose |
|---|---|---|---|
| `POST /api/campaigns/:id/scene-images/draft` | `Llm` (`isLlmRoute = true`) | Default (`256 KB`) | Step 1 Visual Director prompt draft + suggested refs |
| `POST /api/campaigns/:id/scene-images/render` | `Llm` (`isLlmRoute = true`) | Default (`256 KB`) | Step 2 OpenRouter image generation (returns raw data for client compression; `422 { error, refused: true }` on refusal, `502 { error }` on empty/invalid provider image) |
| `POST /api/campaigns/:id/scene-images` | `Api` | `800 * 1024` (`800 KB`) | Persist client-compressed scene image (`<= 512 KB` decoded, magic-byte checked) anchored to `turnId` (default latest turn, or `null` if 0 turns) |
| `PUT /api/campaigns/:id/scene-images/:imageId` | `Api` | `800 * 1024` (`800 KB`) | Replace an existing scene image card in place (`Tweak & regenerate`; preserves `turn_id` & `scene_number`; monotonic `updated_at`) |
| `DELETE /api/campaigns/:id/scene-images/:imageId` | `Api` | Empty | Delete a scene image card (`200 { deleted: true, id }`) |
| `GET /api/campaigns/:id/scene-images/:imageId/file` | `Api` | — | Stream binary image via shared `#sendImageBlob` helper (ETag, `?v=<updatedAt>` immutable cache, `Content-Type`, `SecurityHeaders` whose CSP already permits `img-src 'self' blob: data:`) |
| `GET /api/campaigns/:id/scene-images` | `Api` | — | Paginated metadata list (`?limit=&beforeId=` or `?sceneNumber=`, never includes `image_blob`) |

**Existing endpoints extended (additive, backwards-compatible):**
- `GET /api/campaigns/:id/turns`: each turn in `items` includes `sceneImages: Array<SceneImageMeta>`; when `nextCursor === null`, response also includes `openingSceneImages: Array<SceneImageMeta>` for `turn_id IS NULL` images.
- `POST /api/campaigns`, `PATCH /api/campaigns/:id`, `POST /api/campaigns/from-wizard`, `POST /api/builder/drafts`, and `PATCH /api/builder/drafts/:id`: accept optional `visualStyle` (inside `draft.scenario.visualStyle` for builder drafts, updating `BuilderDraft`, `BuilderDraftState.#buildWizardPayload`, `SqliteStore.Settings.WizardAllowedKeys`, `SqliteStore.Settings.WizardCampaignFields`, and `Router.#Solo.CampaignCreateKeys`).
- `GET /api/settings` & `PUT /api/settings`: include `sceneImageModel`.
- `GET /api/models`: include `inputModalities` and `supportsImageInput`.

**AI-stage isolation invariant:**
- `TurnEngine`, `HistoryWindow`, `Director`, `Narrator`, `CharacterBrain`, `ScribeService`, `PedantService`, `MuseService`, and `BrainRoundService` never query `scene_images` and never read `turn.sceneImages`.

---

## 8. Frontend & UX Architecture

### 8.1 Entry Points
- **Sticky [SceneRibbon.mjs](file:///var/www/demo_stuff/universe/worlds/public/components/SceneRibbon.mjs):** Compact `Show scene` button beside `Edit scene` (works in both Ensemble and Solo campaigns).
- **Play `Now` Live HUD ([InspectorDrawer.mjs](file:///var/www/demo_stuff/universe/worlds/public/components/InspectorDrawer.mjs)):** Matching `Show scene` button in the Scene header.
- **Anchored Chat Card ([ChatView.mjs](file:///var/www/demo_stuff/universe/worlds/public/components/ChatView.mjs)):** `Tweak & regenerate` button opens `SceneImageModal` in replace mode preloaded with that card's prompt, focus, style, aspect ratio, safe framing flag, models, and reference selections.

### 8.2 Dedicated Modal: `public/components/SceneImageModal.mjs`

Widescreen 2-column desktop layout (`960px` max width, stacking vertically phone-first `< 768px`), reusing modal tokens, `AlertBanner`, and `FocusKeeper`. Zero emojis anywhere.

- **Left / Top column — Controls & Step 1 ("Show me..."):**
  1. **Top toggle (Screen Law compliant):** `Cinematic / safe framing` checkbox (**ON by default**) at the very top of the form, with brief sub-label ("Uses side angles, silhouettes, shadows, and implied tension to avoid image-model refusals").
  2. **"Show me..." focus input** (optional textarea, e.g. *"Leave blank for the current moment, or describe a focus: e.g. close-up on Lucia drawing her blade"*). Opening the modal does **not** auto-fire an LLM call, so the user can enter a focus first.
  3. **Prompt-drafting model override** (text-model dropdown excluding `isImageOnly`, defaulting to `campaign.models.muse`) + **`Draft prompt` button** (immediate loading state + abort on close/cancel).
  4. **Editable Prompt textarea** (required marker `*`, counter `/ 4000`) + read-only locked-style preview line showing the verbatim Campaign Style suffix + negative guardrails appended on render.
  5. **Visual Consistency Panel:**
     - **Style Preset** dropdown + **Custom Visual Style** input + **Aspect Ratio** (`16:9` default) + `Save style to campaign` button (`onSaveCampaignVisualStyle` callback in `app.mjs`).
     - **Character Likeness References** (avatar thumbnail checkboxes for present cast/player with saved avatars — in Solo mode shows player if avatar exists — auto-checked from Step 1 when the chosen model has `supportsImageInput === true`, capped at `4`, showing `N / 4 selected`).
     - **Previous Shot Continuity** checkbox (unchecked by default; visible only when an earlier scene image exists in the current `sceneNumber`, showing its thumbnail).
     - **Image Model picker** (`supportsImageOutput` only, sorted `[Refs]` first, badged `[Refs]` vs. `[Text-only]`, defaulting to `settings.sceneImageModel || settings.avatarImageModel`, plus `Save as default` button via `onSaveDefaultSceneImageModel` callback in `app.mjs`). Displays an inline notice when a `[Text-only]` model is selected (refs skipped) or when a custom model's capability is unknown.

- **Right / Bottom column — Live Preview & Step 2:**
  - Displays placeholder frame, loading state during render, existing image (in replace mode), or freshly rendered preview compressed client-side via Canvas 2D WebP (JPEG fallback, max `1280px` long edge, `<= 512 KB`, displaying compressed KB and pixel dimensions).
  - Refusals (`422`) or errors render in a dismissible `AlertBanner` at the top of the modal body while preserving the edited prompt and all controls intact for immediate tweak-and-retry.
  - **Footer action order (Screen Law compliant):** `Cancel` on the left; `Render image` beside it; **`Save to chat`** (or **`Replace image`**) as the rightmost primary action (disabled until a fresh rendered image is ready).

### 8.3 Anchored Visual Cards & Pagination in `ChatView.mjs`

- **Turn-anchored cards:** Rendered immediately below their anchored turn card as a distinct, quiet framed media card (`Scene M · Visual snapshot` header + optional `Show me: <userFocus>` subtitle), never mixed into `beats` and never numbered as `#N`.
- **Opening (0-turn / `turn_id IS NULL`) cards:** `ChatView` stores `#openingSceneImages` (updated via both `setTurnsPage` and `prependTurnsPage` when the oldest page arrives with `nextCursor === null`) and renders them **only when `this.#nextCursor === null`** (so on `> 50`-turn campaigns they appear before Turn #1 once scrolled to the beginning, never floating above Turn `N-50`), AND renders them inside the `this.#turns.length === 0` empty-state branch alongside `.empty-state`.
- **Targeted state updates (no scroll jump):** Add `ChatView.appendSceneImage(imageMeta)`, `ChatView.updateSceneImage(imageMeta)`, and `ChatView.removeSceneImage(imageId)` so saving, replacing, or deleting an image updates the DOM in place without re-rendering via `setTurnsPage`.
- **Card actions:** Clicking the image opens a lightweight full-screen **Lightbox overlay** (`Esc` / backdrop / `×` close, image + collapsible prompt/model/reference details). Action row under the image: `Prompt` (inline details toggle), `Tweak & regenerate`, `Download`, and `Delete` (triggers `ConfirmModal` before `DELETE`).
- **Styling:** All colors and layout via CSS tokens in `public/styles.css` (Warm Ink dark + Warm Paper light, zero inline styles, `prefers-reduced-motion` respected, phone-first responsive).

### 8.4 Settings, Campaign Edit, Builder & Avatar Style Integration

- **Settings (`InspectorDrawer.mjs`):** Rename `Avatar Generation` to `Image Generation`, wiring `sceneImageModel` through `#settingsData.draft`, `#hydrateGlobalNonModelDraft`, and `globalNonModelPatch` alongside `avatarImageModel` (using `ModelCatalogView` with `imageCapableOnly: true`).
- **Campaign Edit / Create (`CampaignModal.mjs`) & Campaign Builder (`BuilderScenarioSection.mjs` + `BuilderDraftState.mjs`):** Add a compact **Visual Style** section (`Style preset`, `Default aspect ratio`, `Custom visual style notes`) saved to `campaign.visualStyle` / `draft.scenario.visualStyle`.
- **Avatar Consistency (`AvatarPromptBuilder.mjs` + `AvatarEditorModal.mjs`):**
  - Add optional `customStyle` parameter to `AvatarPromptBuilder.build({ character, campaign, stylePresetId, customStyle })` so campaign custom style notes append cleanly (respecting `2000`-char cap).
  - When opening `AvatarEditorModal` with `campaign !== null` and no saved custom avatar prompt, default `stylePresetId` to `campaign.visualStyle.stylePreset` and pass `campaign.visualStyle.customStyle`; when `campaign === null` (from `LibraryView`), keep existing default (`StylePresets[0].id`, no custom style).

---

## 9. Security, Privacy & Failure Modes

- **No SSRF:** `OpenRouterClient.generateImage` accepts strictly `data:image/(webp|jpeg|png);base64,...` data URIs via `AvatarImage.parseDataUri` (`MaxGeneratedBytes = 8 MB`).
- **No base64 or API-key log leakage:** Request payloads scrub `image_url.url` data URIs and recursively redact API keys across multimodal `content` arrays; response/error logs scrub data URIs; `ReplyLogReader` formats multimodal request arrays cleanly.
- **No XSS / CSP violation:** Images render via same-origin `/api/campaigns/:id/scene-images/:imageId/file?v=<updatedAt>` or validated `data:image/...` / `blob:` URLs (permitted by existing `Security.SecurityHeaders` CSP `img-src 'self' blob: data:`, object URLs revoked on cleanup); all user/prompt strings rendered via `textContent`.
- **No secret leakage:** `SceneImageService.draftPrompt` excludes `secretPremise`, `glossary.secretNotes`, `hiddenFeatures`, non-public/hidden Scribe facts, away beats, `((private player thoughts))`, and `mindPacket`.
- **Strict key, lock & ownership validation:** All routes reject unknown JSON keys (`TypeError` -> `400`), run under `#withCampaignLock`, verify ownership of `turnId`, `referenceCharacterIds`, and `previousSceneImageId` within `:campaignId`, and enforce `800 KB` JSON body cap + `512 KB` decoded binary cap + magic-byte checks.
- **In-flight cancellation:** `AbortController` wired to `Cancel` / modal close and HTTP disconnect prevents orphaned spend or stale state updates on campaign switch.

---

## 10. Suggested Implementation Waves (for Planning)

1. **Wave 1 — Core Data, Catalog & OpenRouter Multimodal Plumbing:**
   - `VisualStylePreset`, `ImageAspectRatio`, `CampaignVisualStyle`, `AvatarImage` extended limits.
   - Schema v22 (`campaigns.visual_style_json`, `scene_images`, idempotent step 22), `SqliteStore` CRUD, batched `sceneImages` attachment across all turn loaders, `openingSceneImages`, monotonic `updated_at`, `sceneImageModel` setting, `BuilderDraft` `scenario.visualStyle`, cascade-on-turn-delete/regenerate tests.
   - `ModelCatalog` v4 (`inputModalities`, `supportsImageInput`), `OpenRouterClient.generateImage` `referenceImages` + `422`/`502` error tagging + recursive secret/base64 log scrubbing, `ReplyLogAction` additions, `ReplyLogReader` multimodal formatting.
2. **Wave 2 — Visual Director Service & HTTP API:**
   - `SceneImageService` (`draftPrompt` with XML tags, `FormatRepair`, `RefusalRouter`, public Scribe visual facts, `PrivateThoughts`/`PlayerMessageReader` filtering, intra-scene continuity, safe framing; `renderImage` with capability gating, reference legend, style-preserving clamping).
   - `Router` endpoints (`/scene-images/draft`, `/scene-images/render`, CRUD, ETag `/file`, `isLlmRoute`, `#withCampaignLock`, `#activeCampaignLlmCounts`, turns/settings/campaign/wizard wiring), `WorldsServer` wiring, `WorldsApi` client methods, HTTP & engine-isolation regression tests.
3. **Wave 3 — Frontend UX, Compression, Chat Cards & Style Sync:**
   - Shared `VisualStylePresets.mjs`, `ModelCatalogView` `[Refs]` sorting/badges, `AvatarPromptBuilder` / `AvatarEditorModal` campaign style inheritance.
   - `SceneImageModal` (2-step A2 flow, top safe-framing toggle, ref checkboxes, continuity toggle, Canvas WebP compression, `422` refusal recovery, replace mode).
   - `ChatView` anchored scene image cards + pagination/0-turn `openingSceneImages` + targeted update methods + lightbox + actions, `SceneRibbon` + `InspectorDrawer` `Show scene` buttons & Settings `sceneImageModel`, `CampaignModal` & `BuilderScenarioSection` / `BuilderDraftState` visual style fields, `styles.css` tokens, and `tests/ui.test.mjs` coverage.
