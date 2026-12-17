# Current Scene Image Generation — Implementation Plan

**Date:** 2026-12-16
**Spec:** [2026-12-16-scene-image-generation-design.md](file:///var/www/demo_stuff/universe/worlds/docs/superpowers/specs/2026-12-16-scene-image-generation-design.md)
**Scope:** `/var/www/demo_stuff/universe/worlds/` (Schema v22, 3 Tasks — 1 commit per Task)

---

## Task 1: Schema v22, `CampaignVisualStyle`, `scene_images` Store, `ModelCatalog` v4 & Multimodal `OpenRouterClient`

### Exact Files & Changes

1. **[src/store/enums/VisualStylePreset.mjs](file:///var/www/demo_stuff/universe/worlds/src/store/enums/VisualStylePreset.mjs)** *(new)*
   - Frozen enum preserving the 6 canonical preset IDs already used by `AvatarPromptBuilder`:
     - `PainterlyFantasy: 'painterly_fantasy'` (`label: 'Painterly Fantasy'`, `portraitSuffix: 'Painterly fantasy portrait, rich brushwork, warm rim lighting, detailed face'`, `sceneSuffix: 'Painterly fantasy illustration, rich brushwork, atmospheric rim lighting, expressive composition'`)
     - `CinematicPortrait: 'cinematic_portrait'` (`label: 'Cinematic'`, `portraitSuffix: 'Cinematic portrait, dramatic film lighting, shallow depth of field, 85mm lens'`, `sceneSuffix: 'Cinematic film still, dramatic lighting, shallow depth of field, 35mm cinema lens'`)
     - `AnimeCel: 'anime_cel'` (`label: 'Anime / Cel'`, `portraitSuffix: 'Anime cel-shaded portrait, crisp linework, luminous shading, expressive eyes'`, `sceneSuffix: 'Anime cel-shaded key visual, crisp linework, luminous shading, detailed background art'`)
     - `DarkOil: 'dark_oil'` (`label: 'Dark Oil Painting'`, `portraitSuffix: 'Dark oil painting portrait, chiaroscuro lighting, textured canvas, moody palette'`, `sceneSuffix: 'Dark oil painting illustration, chiaroscuro lighting, textured canvas, moody rich palette'`)
     - `Photorealistic: 'photorealistic'` (`label: 'Photorealistic'`, `portraitSuffix: 'Photorealistic studio portrait, natural skin texture, soft directional lighting, sharp focus'`, `sceneSuffix: 'Photorealistic cinematic still, natural textures, directional lighting, sharp depth of field'`)
     - `Custom: 'custom'` (`label: 'Custom'`, `portraitSuffix: ''`, `sceneSuffix: ''`)
   - Exports `AllValues`, `label(value)`, `portraitSuffix(value)`, `sceneSuffix(value)` (throws `RangeError` on unknown values).

2. **[src/store/enums/ImageAspectRatio.mjs](file:///var/www/demo_stuff/universe/worlds/src/store/enums/ImageAspectRatio.mjs)** *(new)*
   - Frozen enum:
     - `Wide16x9: '16:9'` (`'16:9 Widescreen'`)
     - `Landscape4x3: '4:3'` (`'4:3 Classic'`)
     - `Square1x1: '1:1'` (`'1:1 Square'`)
     - `Portrait3x4: '3:4'` (`'3:4 Portrait'`)
     - `Tall9x16: '9:16'` (`'9:16 Vertical'`)
   - Exports `AllValues`, `label(value)` (throws `RangeError` on unknown values).

3. **[src/store/CampaignVisualStyle.mjs](file:///var/www/demo_stuff/universe/worlds/src/store/CampaignVisualStyle.mjs)** *(new)*
   - Constants (`Settings`): `AllowedKeys: ['stylePreset', 'customStyle', 'aspectRatio']`, `MaxCustomStyleChars: 500`, `DefaultStylePreset: VisualStylePreset.PainterlyFantasy`, `DefaultAspectRatio: ImageAspectRatio.Wide16x9`, `NegativeGuardrail: 'No text, no speech bubbles, no UI overlays, no captions, no watermarks.'`.
   - `static defaults()` -> frozen `{ stylePreset: 'painterly_fantasy', customStyle: '', aspectRatio: '16:9' }`.
   - `static normalize(rawValue, { strict = true } = {})`:
     - `undefined` / `null` -> returns `CampaignVisualStyle.defaults()`.
     - Rejects non-plain objects or unknown keys via `PlainObjectCheck.assert` (`TypeError`).
     - Validates `stylePreset` (`VisualStylePreset.AllValues`), `customStyle` (string, no NUL `\0`, trimmed, `<= 500` chars), `aspectRatio` (`ImageAspectRatio.AllValues`).
     - Returns frozen `{ stylePreset, customStyle, aspectRatio }`.
   - `static resolveStyleSuffix(visualStyle)`:
     - Combines preset `sceneSuffix` (unless `Custom`) + `customStyle` (when non-empty) + `NegativeGuardrail`.
   - `static composeFinalPrompt({ referenceLegend = '', scenePrompt, styleSuffix = '', maxChars = AvatarImage.Settings.MaxScenePromptChars })`:
     - Deduplicates `styleSuffix` if `scenePrompt` already ends with it.
     - Reserves space for `referenceLegend` and `styleSuffix` **first**, truncating only the middle `scenePrompt` at a word boundary if combined length exceeds `maxChars`, so `styleSuffix` is never dropped.

4. **[src/store/AvatarImage.mjs](file:///var/www/demo_stuff/universe/worlds/src/store/AvatarImage.mjs)**
   - Add `SceneImageMaxBytes: 512 * 1024`, `MaxScenePromptChars: 4000`, `AllowedNormalizePromptOptionKeys: ['maxChars']` to `Settings`.
   - Extend `normalizePrompt(rawPrompt, options = {})` (strict option key validation):
     - Default `maxChars = AvatarImage.Settings.MaxPromptChars` (`2000`).
     - Preserve exact existing `settings.Messages.PromptLength` (`'Avatar prompt must be at most 2000 characters.'`) when `maxChars === settings.MaxPromptChars`, and emit `Prompt must be at most ${maxChars} characters.` when overridden.

5. **[src/store/schema.sql](file:///var/www/demo_stuff/universe/worlds/src/store/schema.sql)** & **[src/store/SchemaUpgrades.mjs](file:///var/www/demo_stuff/universe/worlds/src/store/SchemaUpgrades.mjs)**
   - Add `visual_style_json TEXT NOT NULL DEFAULT '{}'` to `campaigns` in `schema.sql`.
   - Add `scene_images` table and indexes `idx_scene_images_campaign_turn` and `idx_scene_images_campaign_scene` (exact DDL in Spec Section 6.2).
   - Bump `SchemaUpgrades.Latest` from `21` to `22`.
   - Add idempotent Step `version: 22`:
     - If `!SchemaUpgrades.hasColumn(db, 'campaigns', 'visual_style_json')`, run `ALTER TABLE campaigns ADD COLUMN visual_style_json TEXT NOT NULL DEFAULT '{}'`.
     - Run `CREATE TABLE IF NOT EXISTS scene_images (...)` and both `CREATE INDEX IF NOT EXISTS` statements so standalone `step.apply(db)` tests succeed cleanly.

6. **[src/store/BuilderDraft.mjs](file:///var/www/demo_stuff/universe/worlds/src/store/BuilderDraft.mjs)**
   - Inside `validateInput` scenario validation, when `draft.scenario.visualStyle !== undefined`, validate via `CampaignVisualStyle.normalize(draft.scenario.visualStyle)` so malformed visual styles fail loudly on builder draft saves.

7. **[src/store/SqliteStore.mjs](file:///var/www/demo_stuff/universe/worlds/src/store/SqliteStore.mjs)**
   - **Global settings (`getSettings` / `updateSettings`):**
     - Add `sceneImageModel: ''` to defaults and `allowedKeys`; validate string, no CR/LF/NUL control chars, trimmed.
   - **Campaign `visualStyle`:**
     - Add `'visualStyle'` to `createCampaign`, `updateCampaign`, `WizardAllowedKeys`, and `WizardCampaignFields`.
     - Serialize normalized `CampaignVisualStyle.normalize(...)` into `campaigns.visual_style_json`; hydrate `visualStyle` in `#mapCampaign(row, defaultSettings)`.
   - **Scene Images CRUD & turn attachment:**
     - `#loadSceneImagesForTurnIds(campaignId, turnIds)`: batched metadata-only query (`SELECT id, campaign_id, turn_id, scene_number, mime_type, byte_length, width, height, aspect_ratio, user_focus, prompt, style_preset, custom_style, safe_framing, model, prompt_model, reference_character_ids_json, used_previous_scene_image_id, created_at, updated_at FROM scene_images WHERE campaign_id = ? AND turn_id IN (...) ORDER BY created_at ASC, id ASC` — never `image_blob`).
     - Attach `sceneImages` on every turn returned by `listTurns`, `getTurn`, `getLatestTurnPair`, `getLatestRegenerableTurn`, `updateBeatText`, and empty `[]` on newly inserted turns in `appendTurnPair` / `appendAssistantTurn`.
     - In `listTurns(campaignId, { limit, beforeSeq })`: when `nextCursor === null`, also return `openingSceneImages` (`WHERE campaign_id = ? AND turn_id IS NULL ORDER BY created_at ASC, id ASC`); when `nextCursor !== null`, return `openingSceneImages: []`.
     - `createSceneImage(campaignId, payload)`:
       - Strict plain-object key whitelist; validates `mimeType`/`dataBase64` via `AvatarImage.decodeAndValidate(..., { maxBytes: AvatarImage.Settings.SceneImageMaxBytes })`, `prompt` (`<= 4000`), `userFocus` (`<= 500`), `stylePreset`, `customStyle`, `aspectRatio`, `safeFraming`, `model`, `promptModel`, `width`/`height` (optional positive ints), `referenceCharacterIds` (max 4, verified in `campaignId`), `usedPreviousSceneImageId` (optional, verified in `campaignId`), `turnId` (if provided, verified in `campaignId`; if omitted, defaults to latest turn's `id`, or `null` if campaign has 0 turns; `sceneNumber` matches anchored turn or current campaign `sceneState.sceneNumber`).
       - Inserts row inside `#runTransaction` (bumps `sync_meta.local_change_seq`), returns metadata DTO.
     - `updateSceneImage(campaignId, imageId, payload)`:
       - Replaces image blob & generation metadata in place while preserving `turn_id`, `scene_number`, and `created_at`; enforces **monotonic `updated_at`** (`+1ms` if `now <= existing.updated_at`) for ETag cache busting; bumps `sync_meta.local_change_seq`; returns updated metadata DTO (or `null` if not found).
     - `deleteSceneImage(campaignId, imageId)`:
       - Deletes inside `#runTransaction` (bumps `sync_meta.local_change_seq`), returns `boolean`.
     - `getSceneImage(campaignId, imageId)`: metadata DTO or `null`.
     - `getSceneImageFile(campaignId, imageId)`: `{ id, mimeType, imageBlob, byteLength, updatedAt }` or `null`.
     - `getLatestSceneImageForScene(campaignId, sceneNumber)`: latest metadata DTO in that `sceneNumber` or `null`.
     - `listSceneImages(campaignId, { limit = 50, beforeId = null, sceneNumber = null } = {})`: paginated metadata list (`{ items, total, nextCursor }`, never `image_blob`).

8. **[src/openrouter/ModelCatalog.mjs](file:///var/www/demo_stuff/universe/worlds/src/openrouter/ModelCatalog.mjs)**
   - Bump `#CacheVersion` from `3` to `4`.
   - Extend `#buildModalityFields(rawOutputModalities, rawInputModalities)` to normalize `inputModalities` (lowercase, deduplicate, fallback `['text']`) and compute `supportsImageInput: inputModalities.includes('image')`.
   - Wire both API parse (`rawEntry.architecture?.input_modalities`) and cache hydration (`entry.inputModalities`).

9. **[src/openrouter/ReplyLogAction.mjs](file:///var/www/demo_stuff/universe/worlds/src/openrouter/ReplyLogAction.mjs)**
   - Add `DraftScenePrompt: 'draft_scene_prompt'` (`'Draft Scene Prompt'`), `DraftScenePromptRepair: 'draft_scene_prompt_repair'` (`'Draft Scene Prompt Repair'`), `GenerateSceneImage: 'generate_scene_image'` (`'Generate Scene Image'`) to enum, `AllValues`, and `label()`.

10. **[src/openrouter/OpenRouterClient.mjs](file:///var/www/demo_stuff/universe/worlds/src/openrouter/OpenRouterClient.mjs)** & **[src/openrouter/ReplyLogReader.mjs](file:///var/www/demo_stuff/universe/worlds/src/openrouter/ReplyLogReader.mjs)**
    - Extend `generateImage(requestOptions)` with `referenceImages = []` (max `5`, validated via `AvatarImage.decodeAndValidate(..., { maxBytes: AvatarImage.Settings.SceneImageMaxBytes })`) and `maxPromptChars = AvatarImage.Settings.MaxPromptChars`.
    - When `referenceImages.length === 0`, keep string `messages: [{ role: 'user', content: normalizedPrompt }]`; when `> 0`, send multipart `content: [{ type: 'text', text: normalizedPrompt }, ...referenceParts]`.
    - Build a sanitized log payload replacing every `image_url.url` data URI with `[IMAGE_DATA_URI_REDACTED]` before passing to `preparedLog.payload`.
    - Update `#logReply` / `#redactSecret` so multimodal array `content` redacts `apiKey` recursively inside every `text` part (never skipping non-string `content`).
    - Tag refusal errors (`message.refusal`) with `error.isContentRefusal = true` and `error.statusCode = 422`; tag missing-image and invalid-image-data-URI errors with `error.statusCode = 502`.
    - Include `refCount=<N>` in the `ReplyLog` summary line when `referenceImages.length > 0`.
    - Update `ReplyLogReader` to render array `requestMessages[].content` cleanly on `--prompts` (joining `text` parts and `[image_url: <url>]` placeholders instead of `[object Object]`).

### Adversarial Tests (Task 1)

- **New [tests/scene-images-store.test.mjs](file:///var/www/demo_stuff/universe/worlds/tests/scene-images-store.test.mjs):**
  - Upgrade v21 -> v22 both via `new SqliteStore(tempPath)` and standalone `SchemaUpgrades.steps` `step.apply(db)`; verify idempotency and existing campaign `visualStyle` defaults.
  - `CampaignVisualStyle`: unknown keys throw `TypeError`; NUL/`> 500` chars/bad preset/bad aspect ratio throw `RangeError`; `composeFinalPrompt` under a tight `maxChars` preserves both `referenceLegend` and `styleSuffix` verbatim while truncating only `scenePrompt` at a word boundary and deduplicating an already-present `styleSuffix`.
  - `scene_images` CRUD: valid WebP/JPEG/PNG round-trip; reject > 512 KB, spoofed magic bytes, SVG, cross-campaign `turnId` / `referenceCharacterIds` / `usedPreviousSceneImageId`, `> 4` refs, unknown keys.
  - Cascade & rollback: deleting an anchored turn (`deleteLastTurn`) and regenerating an anchored assistant turn (`replaceAssistantTurn` / `commitAssistantTurn`) both cascade-delete its `scene_images` rows; deleting a referenced earlier scene image sets `used_previous_scene_image_id = NULL` on the newer image without deleting it.
  - Pagination & `openingSceneImages`: on a 3-turn campaign with `limit: 2`, page 1 (`nextCursor !== null`) returns `openingSceneImages: []` and page 2 (`nextCursor === null`) returns the `turn_id IS NULL` image; on a 0-turn campaign `listTurns` returns `openingSceneImages`; `updateBeatText` preserves `sceneImages` on the returned turn; monotonic `updated_at` advances on back-to-back same-ms `updateSceneImage` calls; `sync_meta.local_change_seq` increments on create/update/delete.
  - `BuilderDraft`: accepts valid `scenario.visualStyle` and rejects unknown keys or bad aspect ratio.
- **Update [tests/store.test.mjs](file:///var/www/demo_stuff/universe/worlds/tests/store.test.mjs):** add `sceneImageModel: ''` to exact `getSettings()` assertion + test `updateSettings({ sceneImageModel })` rejection of control chars / non-strings.
- **Update [tests/avatars.test.mjs](file:///var/www/demo_stuff/universe/worlds/tests/avatars.test.mjs):** update cache version assertion `3 -> 4`.
- **Update [tests/openrouter.test.mjs](file:///var/www/demo_stuff/universe/worlds/tests/openrouter.test.mjs) & [tests/reply-log.test.mjs](file:///var/www/demo_stuff/universe/worlds/tests/reply-log.test.mjs):**
  - `ModelCatalog` v4: parses `input_modalities`, sets `supportsImageInput`, invalidates stale v3 disk cache, hydrates v4 cache cleanly.
  - `OpenRouterClient.generateImage`: sends exact multipart `content` when `referenceImages` passed; rejects `> 5` refs or spoofed ref bytes; leaves single-string payload untouched when `referenceImages` is empty; redacts BOTH `data:image/...` URIs AND embedded `apiKey` strings inside multimodal `requestMessages` when `logRequests: true`; tags refusal errors with `statusCode: 422, isContentRefusal: true` and missing-image errors with `statusCode: 502`; `ReplyLogReader` formats multimodal `--prompts` output with zero `[object Object]`.

---

## Task 2: `SceneImageService`, HTTP Routes, `WorldsServer` & `WorldsApi`

### Exact Files & Changes

1. **[src/engine/SceneImageService.mjs](file:///var/www/demo_stuff/universe/worlds/src/engine/SceneImageService.mjs)** *(new)*
   - Constructor: `{ store, client, modelCatalog, scribeService = null }` (strict `PlainObjectCheck` validation).
   - `async draftPrompt({ campaignId, userFocus = '', safeFraming = true, stylePreset = null, customStyle = null, aspectRatio = null, promptModelOverride = null, signal = null })`:
     - Loads campaign, present non-archived characters (`sceneState.presentIds` + `playerCharacter` when present), active encounter NPCs (`presence === EncounterNpcPresence.Active`), optional Scribe public visual facts (`store.getScribeBook(campaignId) !== null` -> `scribeService.loadState(campaignId)` -> visual categories `kind`, `age`, `eyes`, `hair`, `build`, `skin`, `appearance`, `status`, `condition`, `belonging`, `feature` filtered by `!fact.hidden && ScribeKnowledge.audience(state, fact) === ScribeKnowledge.Everyone`), up to `6` recent turns in `sceneState.sceneNumber` (budgeted to `6,000` chars via `RequestBudget`, excluding away beats via `!PlayerMessageReader.isAwayStoredBeat(turn, beat)` and stripping `((...))` via `PrivateThoughts.forBeat(beat, turn.role)`), `situation` from `latestTurn?.directorPlan?.situation ?? ''`, and `previousSceneImage = store.getLatestSceneImageForScene(campaignId, sceneState.sceneNumber)`.
     - Strictly excludes `campaign.secretPremise`, `glossary.secretNotes`, `character.card.hiddenFeatures`, non-public/hidden Scribe facts, and `beat.mindPacket`.
     - Resolves prompt model: `promptModelOverride` (validated via `ModelCatalog.isValidModelId`; rejected with `400` if `catalogEntry?.isImageOnly === true`) else `campaign.models.muse` (with `campaign.sampling.muse`, `maxTokens: 900`, `maxReasoningHeadroom: 1500`).
     - Calls `RefusalRouter` + `FormatRepair` (`ReplyLogAction.DraftScenePrompt` / `ReplyLogAction.DraftScenePromptRepair`) parsing `<depicted_characters>`, `<camera>`, `<subjects>`, `<setting>`, `<lighting>` via `TagReader`.
     - Matches `<depicted_characters>` against present non-archived cast/player (canonical name or alias, case-insensitive), capping `suggestedReferenceCharacterIds` at `4` avatar-bearing characters.
     - Computes `styleSuffix = CampaignVisualStyle.resolveStyleSuffix(effectiveVisualStyle)` and returns frozen `{ scenePrompt, styleSuffix, suggestedReferenceCharacterIds, availableReferences, previousSceneImage, promptModel, usage }`.
   - `async renderImage({ campaignId, prompt, stylePreset = null, customStyle = null, aspectRatio = null, imageModel, referenceCharacterIds = [], previousSceneImageId = null, signal = null })`:
     - Validates `imageModel` via `ModelCatalog.isValidModelId`; rejects `400` if `catalogEntry !== null && !catalogEntry.supportsImageOutput`.
     - Capability gating:
       - `catalogEntry !== null && !catalogEntry.supportsImageInput` -> skips refs (`referencesSkippedReason: 'model_text_only'`).
       - `catalogEntry === null` -> allows explicitly passed refs, sets `modelCapabilityUnknown: true`.
       - `catalogEntry.supportsImageInput === true` -> attaches validated refs (`<= 4` avatars belonging to `campaignId` with a `character_avatars` row + optional `1` `previousSceneImageId` belonging to `campaignId`).
     - Builds numbered visual reference legend binding each ref to name + concise visible physical anchor (hair/eyes/features, never `hiddenFeatures`) or previous-shot continuity note.
     - Composes `finalPrompt` via `CampaignVisualStyle.composeFinalPrompt({ referenceLegend, scenePrompt: prompt, styleSuffix, maxChars: AvatarImage.Settings.MaxScenePromptChars })`.
     - Calls `client.generateImage({ model: imageModel, prompt: finalPrompt, modalities, aspectRatio, referenceImages, maxPromptChars: AvatarImage.Settings.MaxScenePromptChars, campaignId, signal, logContext: { action: ReplyLogAction.GenerateSceneImage, campaignTitle: campaign.title } })`.
     - Returns frozen `{ mimeType, dataBase64, byteLength, model, finalPrompt, appliedReferenceCharacterIds, usedPreviousSceneImageId, referencesSkippedReason, modelCapabilityUnknown, usage }`.

2. **[src/http/Router.mjs](file:///var/www/demo_stuff/universe/worlds/src/http/Router.mjs)**
   - Optional constructor dependency `sceneImageService = null` (returns `503` on `/draft` and `/render` if absent).
   - Add `'sceneImageModel'` to `#SettingsAllowedKeys` (validated with `ModelCatalog.isValidModelId` when non-empty).
   - Add `'visualStyle'` to `#Solo.CampaignCreateKeys` and `PATCH /api/campaigns/:id` allowed keys.
   - Add `POST .../scene-images/draft` and `POST .../scene-images/render` to `isLlmRoute` (rate-limited under `RateLimiter.Bucket.Llm`), tracking `#activeCampaignLlmCounts`, `#withCampaignLock(campaignId, { exclusive: false })`, and `#runWithAbortController`.
   - On `render` errors where `error.isContentRefusal === true`, respond `422 { error: safeMessage, refused: true }`.
   - Implement scene-image CRUD routes (all under `#withCampaignLock(campaignId, { exclusive: false })`, strict JSON key whitelists, `SceneImagePutMaxBodyBytes: 800 * 1024`):
     - `POST /api/campaigns/:id/scene-images` (`201 { sceneImage }`)
     - `PUT /api/campaigns/:id/scene-images/:imageId` (`200 { sceneImage }`)
     - `DELETE /api/campaigns/:id/scene-images/:imageId` (`200 { deleted: true, id }`)
     - `GET /api/campaigns/:id/scene-images` (`200 { items, total, nextCursor }`)
     - `GET /api/campaigns/:id/scene-images/:imageId/file` (reusing shared `#sendAvatarBlob` / `#sendImageBlob` ETag + `Cache-Control` + `SecurityHeaders` responder).

3. **[src/server.mjs](file:///var/www/demo_stuff/universe/worlds/src/server.mjs)**
   - Include `settings.sceneImageModel` (when non-empty) in `configuredIdsProvider`.
   - Instantiate `new SceneImageService({ store, client, modelCatalog, scribeService })` and pass `sceneImageService` into `new Router(...)`.

4. **[public/api.mjs](file:///var/www/demo_stuff/universe/worlds/public/api.mjs)**
   - Add client methods:
     - `draftSceneImagePrompt(campaignId, payload, { signal } = {})`
     - `renderSceneImage(campaignId, payload, { signal } = {})`
     - `createSceneImage(campaignId, payload)`
     - `updateSceneImage(campaignId, imageId, payload)`
     - `deleteSceneImage(campaignId, imageId)`
     - `listSceneImages(campaignId, { limit, beforeId, sceneNumber } = {})`
     - `sceneImageFileUrl(campaignId, imageId, updatedAt)`

### Adversarial Tests (Task 2)

- **New [tests/scene-image-service.test.mjs](file:///var/www/demo_stuff/universe/worlds/tests/scene-image-service.test.mjs):**
  - Zero-spoiler guarantee: verifies `draftPrompt` payload sent to OpenRouter **never** contains `campaign.secretPremise`, `glossary.secretNotes`, `character.card.hiddenFeatures`, hidden/concealed Scribe facts, away beats, `((private player thoughts))`, or `beat.mindPacket` — while **including** visible `features`, public Scribe `condition`/`appearance` facts, `timeLabel`/`dayOfWeek`, `latestTurn.directorPlan.situation`, active (not remote/departed) encounter NPCs, and `<previous_scene_image>` prompt when in the same scene.
  - Safe-framing toggle: ON injects safety framing directives; OFF omits them.
  - Format-repair path: malformed XML triggers 1-shot `FormatRepair` (`DraftScenePromptRepair`) and succeeds.
  - Reference matching & cap: caps `suggestedReferenceCharacterIds` at `4`, matches by alias, skips characters without avatars, works cleanly in Solo campaigns (`0` non-player cast).
  - `renderImage`: strips refs + sets `referencesSkippedReason: 'model_text_only'` when `!supportsImageInput`; sends multipart refs + numbered legend when `supportsImageInput`; preserves locked `styleSuffix` even when user prompt is 3,950 chars; rejects non-image models, cross-campaign avatar IDs, and cross-campaign `previousSceneImageId`.
- **New [tests/scene-images-http.test.mjs](file:///var/www/demo_stuff/universe/worlds/tests/scene-images-http.test.mjs):**
  - Full HTTP round-trip: `draft` -> `render` -> `POST /scene-images` -> `GET /turns` (verifying `sceneImages` + `openingSceneImages`) -> `GET /file` (`200` + `304 Not Modified` on ETag) -> `PUT /scene-images/:imageId` (new ETag, preserved anchor) -> `DELETE /scene-images/:imageId` (`404` after delete).
  - Refusal & failure status codes: image refusal returns `422 { error, refused: true }` (NOT `500`); missing image returns `502`; unknown JSON keys return `400`; `> 800 KB` body returns `413`; `sceneImageService: null` returns `503`.
  - AI isolation proof: after saving scene images on a campaign turn, run a real `TurnEngine.playTurn` (both Ensemble and Solo) and assert zero scene image prompts, URLs, or blobs appear in any Director, Narrator, or CharacterBrain request.
  - `PUT /api/settings` `sceneImageModel` validation and `PATCH /api/campaigns/:id` + `POST /api/campaigns/from-wizard` `visualStyle` round-trip.

---

## Task 3: Frontend UX (`SceneImageModal`, Canvas Compression, Anchored Chat Cards, Lightbox & Style Sync)

### Exact Files & Changes

1. **[public/components/VisualStylePresets.mjs](file:///var/www/demo_stuff/universe/worlds/public/components/VisualStylePresets.mjs)** *(new)*
   - Browser mirror of `VisualStylePreset` (`6` canonical presets with `portraitSuffix` + `sceneSuffix`), `ImageAspectRatio` (`5` ratios), `NegativeGuardrail`, and `resolveSceneStyleSuffix({ stylePreset, customStyle })`.

2. **[public/components/AvatarPromptBuilder.mjs](file:///var/www/demo_stuff/universe/worlds/public/components/AvatarPromptBuilder.mjs)** & **[public/components/AvatarEditorModal.mjs](file:///var/www/demo_stuff/universe/worlds/public/components/AvatarEditorModal.mjs)**
   - `AvatarPromptBuilder`: import preset list from `VisualStylePresets.mjs` (preserving exact `StylePresets.length === 6` and all IDs/portrait suffixes); accept optional `customStyle = ''` in `build({ character, campaign, stylePresetId, customStyle })` appended cleanly inside the `2000`-char clamp.
   - `AvatarEditorModal.open`: when `campaign !== null` and no saved custom avatar prompt exists, default `stylePresetId` to `campaign.visualStyle?.stylePreset` and pass `campaign.visualStyle?.customStyle`; when `campaign === null` (`LibraryView`), keep existing default.

3. **[public/components/ModelCatalogView.mjs](file:///var/www/demo_stuff/universe/worlds/public/components/ModelCatalogView.mjs)**
   - Add optional `preferImageInput = false` to `matchingModels` / `populateSelect` and `includeInputRefBadge = false` to `optionLabel`: sorts `supportsImageInput === true` image models first and appends `[Refs]` vs. `[Text-only]` tags for scene-image pickers.

4. **[public/components/SceneImageModal.mjs](file:///var/www/demo_stuff/universe/worlds/public/components/SceneImageModal.mjs)** *(new)*
   - Widescreen 2-column desktop modal (`960px`, phone-first single-column `< 768px`), zero emojis, using `AlertBanner` and `FocusKeeper`.
   - Top of form: `Cinematic / safe framing` checkbox (**ON by default**, Screen Law compliant).
   - Step 1: optional "Show me..." focus textarea, prompt-drafting model override (defaulting to `campaign.models.muse`), `Draft prompt` button (no auto-call on open; `AbortController` wired to Cancel/close).
   - Editable prompt textarea (`*` required marker, `/ 4000` counter) + read-only locked style suffix preview.
   - Visual Consistency panel: Style Preset, Custom Visual Style, Aspect Ratio (`16:9` default), `Save style to campaign` button; Character Likeness References avatar checkboxes (capped at `4`, live `N / 4` count, auto-checked from Step 1 only when chosen image model has `supportsImageInput === true`); optional unchecked `Use previous image in this scene` checkbox (visible only when a prior shot exists in current `sceneNumber`); Image Model picker (`imageCapableOnly: true, preferImageInput: true`, defaulting to `settings.sceneImageModel || settings.avatarImageModel`, plus `Save as default` button and inline text-only / unknown-capability notice).
   - Step 2 & Preview: `Render image` -> client Canvas 2D compression (`maxEdge = 1280`, WebP quality stepping with JPEG fallback to `<= 512 KB`, displaying KB & dimensions). Refusals (`422`) or errors show top `AlertBanner` while preserving the prompt and controls intact.
   - Footer order: `Cancel` (left) | `Render image` | `Save to chat` / `Replace image` (rightmost primary, disabled until rendered).
   - Supports both **create mode** (`POST`) and **replace mode** (`PUT`, preloaded from an existing card).

5. **[public/components/ChatView.mjs](file:///var/www/demo_stuff/universe/worlds/public/components/ChatView.mjs)**
   - Store `#openingSceneImages` updated in both `setTurnsPage({ ..., openingSceneImages })` and `prependTurnsPage({ ..., openingSceneImages })`.
   - Render `#openingSceneImages` **only when `this.#nextCursor === null`**, including inside the `this.#turns.length === 0` empty-state branch alongside `.empty-state`.
   - Render each turn's `turn.sceneImages` immediately after that turn card as a distinct framed non-dialogue visual snapshot card (`Scene M · Visual snapshot`, optional `Show me: <userFocus>`, clickable image -> full-screen Lightbox overlay with `Esc`/backdrop/`×` close, plus `Prompt` details toggle, `Tweak & regenerate`, `Download`, and `Delete`).
   - Add targeted DOM update methods `appendSceneImage(imageMeta)`, `updateSceneImage(imageMeta)`, and `removeSceneImage(imageId)` (no scroll reset via `setTurnsPage`).

6. **[public/components/SceneRibbon.mjs](file:///var/www/demo_stuff/universe/worlds/public/components/SceneRibbon.mjs)**, **[public/components/InspectorDrawer.mjs](file:///var/www/demo_stuff/universe/worlds/public/components/InspectorDrawer.mjs)**, **[public/components/CampaignModal.mjs](file:///var/www/demo_stuff/universe/worlds/public/components/CampaignModal.mjs)**, **[public/components/BuilderScenarioSection.mjs](file:///var/www/demo_stuff/universe/worlds/public/components/BuilderScenarioSection.mjs)**, **[public/components/BuilderDraftState.mjs](file:///var/www/demo_stuff/universe/worlds/public/components/BuilderDraftState.mjs)**, **[public/app.mjs](file:///var/www/demo_stuff/universe/worlds/public/app.mjs)**, **[public/styles.css](file:///var/www/demo_stuff/universe/worlds/public/styles.css)**
   - `SceneRibbon` + `InspectorDrawer` (`Now` HUD): add `Show scene` button wired to `WorldsApp.#openSceneImageModal()` (works in Ensemble & Solo).
   - `InspectorDrawer` Settings: rename `Avatar Generation` -> `Image Generation`, wire `sceneImageModel` through `#settingsData.draft`, `#hydrateGlobalNonModelDraft`, and `globalNonModelPatch`.
   - `CampaignModal` (Create + Edit) + `BuilderScenarioSection` / `BuilderDraftState` (`scenario.visualStyle` + `#buildWizardPayload`): add compact Visual Style controls (`Style preset`, `Default aspect ratio`, `Custom visual style notes`).
   - `WorldsApp` (`app.mjs`): instantiate `SceneImageModal` (`onSaved`, `onReplaced`, `onSaveDefaultSceneImageModel`, `onSaveCampaignVisualStyle`), wire `ChatView` `onRegenerateSceneImage` / `onDeleteSceneImage` (using `ConfirmModal`), and pass `openingSceneImages` on `setTurnsPage` & `prependTurnsPage`.
   - `styles.css`: design-token CSS for `.scene-image-card`, `.scene-image-modal`, `.scene-image-ref-grid`, `.scene-image-lightbox` across both Warm Ink dark and Warm Paper light themes (zero inline styles, `prefers-reduced-motion` respected, phone-first responsive).

### Adversarial Tests (Task 3)

- **Update [tests/avatar-prompt-builder.test.mjs](file:///var/www/demo_stuff/universe/worlds/tests/avatar-prompt-builder.test.mjs):** verify all 6 existing preset invariants remain green + test `customStyle` appending and clamping.
- **Update [tests/builder-ui.test.mjs](file:///var/www/demo_stuff/universe/worlds/tests/builder-ui.test.mjs):** verify `scenario.visualStyle` editing, draft persistence, and `from-wizard` launch payload.
- **Update [tests/ui.test.mjs](file:///var/www/demo_stuff/universe/worlds/tests/ui.test.mjs):**
  - `SceneRibbon` & `Now` HUD `Show scene` triggers open `SceneImageModal` without auto-firing `/draft`.
  - Safe-framing checkbox sits at the top of the modal form and defaults to checked; drafting populates prompt + auto-checks up to 4 avatar refs on `[Refs]` models and skips auto-check on `[Text-only]` models.
  - `422` refusal displays top `AlertBanner` while keeping edited prompt and selected refs intact for retry.
  - Canvas compression saves via `POST`, appends card via `ChatView.appendSceneImage` without resetting turns; `Tweak & regenerate` opens replace mode and calls `PUT` + `ChatView.updateSceneImage`; `Delete` requires `ConfirmModal` before calling `DELETE` + `ChatView.removeSceneImage`.
  - Pagination & 0-turn edge cases: `openingSceneImages` hidden while `nextCursor !== null`, rendered once oldest page (`nextCursor === null`) is prepended, and rendered on 0-turn campaigns alongside `.empty-state`.
  - `Settings` `sceneImageModel` save/load, `CampaignModal` `visualStyle` save/load, and `AvatarEditorModal` inheriting `campaign.visualStyle` when `campaign !== null` (and ignoring when `campaign === null`).
  - Solo mode `Show scene` works with player-only/zero-cast campaign.

---

## Execution & Verification Gates

For each Task (one task per commit; stop for operator review after each task):
1. Implement code first, then adversarial tests.
2. Run `.agents/skills/code-law-audit/scripts/audit-js-diff.mjs` and inspect `git diff` line by line — zero code-law violations before review.
3. Run targeted test files plus full `npm test` under `universe/worlds/` using isolated temp/in-memory databases only.
4. Adversarial reviewer pass -> orchestrator verification -> hand-off to operator.

---

## Amendment 1 (2026-12-16): Raise Reference Cap to 8 (Player + 7 Main Cast) & Crowd Handling

Triggered during live playtest on *Finally Unsealed* (Player + 4 vault elves = 5 characters in scene; 4-ref cap locked out the 5th character).

### Shared Contract Seams (Shipped Together)
1. **[src/store/SqliteStore.mjs](file:///var/www/demo_stuff/universe/worlds/src/store/SqliteStore.mjs):** Raise `MaxSceneImageReferenceCharacters` `4 -> 8` and update `ReferenceIdsLimit` error copy (`'referenceCharacterIds must contain at most 8 entries.'`).
2. **[src/openrouter/OpenRouterClient.mjs](file:///var/www/demo_stuff/universe/worlds/src/openrouter/OpenRouterClient.mjs):** Raise `MaxReferenceImages` `5 -> 9` (8 character avatars + 1 previous-scene continuity ref) and update `ReferenceImagesLimitError` (`'referenceImages must contain at most 9 entries.'`).
3. **[src/engine/SceneImageService.mjs](file:///var/www/demo_stuff/universe/worlds/src/engine/SceneImageService.mjs):**
   - Raise `MaxReferenceCharacters` `4 -> 8`, update limit message, and tighten `MaxReferenceAnchorChars` `140 -> 110` so 8 verbose character cards + previous-shot line + locked `styleSuffix` still leave ample `scenePrompt` budget inside `4000` chars.
   - Partition present participants in `draftPrompt`: prioritize **up to 8 featured cast** (Player + up to 7 `tier === 'main'` cast; if player is absent, up to 8 `tier === 'main'` cast) for individual depiction and avatar reference auto-suggestion. Group all overflow present characters (cast beyond the 8 featured slots, non-featured `recurring` cast, and extra background encounter NPCs) into a dedicated **Crowd / background presence** block in `<participants>`, and instruct the Visual Director to depict up to 8 featured cast individually while treating all others as cohesive background crowd/entourage.
   - Return `availableReferences` sorted Player -> Main -> Recurring (keeping recurring avatar-bearing cast selectable if manually desired, while auto-suggesting from the featured Player + up to 7 Main pool).
4. **[public/components/SceneImageModal.mjs](file:///var/www/demo_stuff/universe/worlds/public/components/SceneImageModal.mjs)** & **[public/styles.css](file:///var/www/demo_stuff/universe/worlds/public/styles.css):**
   - Raise `MaxReferenceCharacters` `4 -> 8` (`N / 8 selected`), sort references Player -> Main -> Recurring.
   - Display a non-blocking soft hint when `> 4` refs are checked (`5+ character references may soften individual likeness on some models.`), and add a clear `title` tooltip on disabled checkboxes when at `8 / 8` (`Uncheck a character to pick another (max 8).`).
5. **Adversarial tests:** Update cap tests across `tests/scene-images-store.test.mjs` (accept 8, reject 9), `tests/openrouter.test.mjs` (accept 9, reject 10), `tests/scene-image-service.test.mjs` (accept 8 + 1 previous = 9, reject 9 character refs; verify Player + 7 Main featured vs overflow/recurring crowd handling; verify 8 verbose cards preserve `scenePrompt` + `styleSuffix`), and `tests/ui.test.mjs` (5-character party selects all 5 without disabling 5th; > 4 shows soft hint; 9th disables at `8 / 8` with explanatory `title`; unchecking re-enables).
