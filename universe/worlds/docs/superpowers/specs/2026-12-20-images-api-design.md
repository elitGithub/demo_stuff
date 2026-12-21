# Images API for Scene Images and Avatars — Design Specification

Date: 2026-12-20
Scope: `universe/worlds`
Status: Approved by operator 2026-12-21 with live-docs amendments and all 14 Section 12 calls locked (including #14 widening to record `X-Provider-Name` on error responses too)
Ledgers: `GF-17` in `docs/GAMEPLAY-FINDINGS-LEDGER.md`, `RP #39` in `docs/RP-TUNING-LEDGER.md`

---

## 1. Problem Statement

On 2026-12-19 a scene image render on `meta/muse-image-2` failed (`local/worlds.log:430`, `local/reply-logs/finally-unsealed-6cc6fbfa.jsonl:49`):

> HTTP 404: meta/muse-image-2 is an image generation model and cannot be used with the chat/completions endpoint. Use the /api/v1/images endpoint instead.

Two causes, both in Worlds:

1. `OpenRouterClient.generateImage` always posts to `${baseUrl}/chat/completions` (`src/openrouter/OpenRouterClient.mjs:350`) with `modalities` and `image_config`. OpenRouter serves image-only models on `POST /api/v1/images` only.
2. `ModelCatalog` reads plain `GET /api/v1/models` (`src/openrouter/ModelCatalog.mjs:103`), which omits image-only models. The model ID was typed by hand into the modal, `getModel()` returned `null`, and the `supportsImageOutput` guard (`src/engine/SceneImageService.mjs:1179`, `src/http/Router.mjs:6034`) only covers models the catalog knows.

Why the operator wants it (2026-12-20): to generate anime battle scenes; the Gemini image models "make everyone chibi". The value of this change is access to the image-only models, `meta/muse-image-2` first.

---

## 2. Locked Brainstorm Decisions (operator, 2026-12-20)

| Fork | Decision |
|---|---|
| Fork 1: one request path or two | **Option A.** Every image render (scene image and avatar) goes through `POST /api/v1/images`. The catalog reads the image-model list. The chat-completions image path is replaced, not kept beside it. |
| Fork 2: a model that takes fewer likeness references than the scene has | **Option A.** The modal follows the model: the reference checkboxes cap at the selected model's maximum, never above the ruled 8 cast plus previous shot, with a live count; auto-checked cast fill in the ruled order (Player, Main, Recurring, active Encounter NPC); a checked previous shot uses one slot; switching to a model with a lower maximum unchecks from the bottom of that order and names what was dropped; a maximum of 0 behaves like today's `[Text-only]`; a typed ID missing from the catalog keeps today's cap and the "unverified" notice. |
| Fork 3: provider moderation options | **Option B (in).** Settings gets a per-provider control under Image Generation, and the catalog reads each image model's provider record to know which options apply. |

Inherited unchanged from `docs/superpowers/specs/2026-12-16-scene-image-generation-design.md` and `docs/superpowers/specs/2026-12-13-playtest-reading-ui-avatars-hud-design.md`: separate `sceneImageModel` and `avatarImageModel` defaults, both overridable in their modals; up to 8 cast likeness references plus an optional previous shot; the campaign visual style suffix; refusal recovery that keeps the prompt; `SpendStage.Muse` spend logging; image data and API keys scrubbed from logs; storage in `scene_images` and `character_avatars`.

---

## 3. Measured Facts (public OpenRouter endpoints, 2026-12-20)

No API key was used; nothing was rendered.

- Plain `GET /api/v1/models`: 479 models, none matching `muse-image`. Every entry carries an `endpoints` array naming the API paths that serve it.
- `GET /api/v1/images/models`: 69 models, body `{ data: [...] }`. Each entry has `id`, `name`, `architecture.input_modalities`, `architecture.output_modalities`, and `supported_parameters` as an object of descriptors (for example `input_references: { type: "range", min: 0, max: 10 }`, `aspect_ratio: { type: "enum", values: [...] }`).
  - 60 of the 69 are served on `/api/v1/images` only (`meta/muse-image-2`, `meta/muse-image` among them). The other 9 are also served on chat completions and are exactly the 9 image-capable models in the local cache today.
  - `supported_parameters.input_references.max`: 0 on 4 models, 1 on 15, 3 on 3, 4 on 3, 5 on 5, 8 on 4, 10 on 15, 14 on 11, 16 on 8, 20 on 1. `meta/muse-image-2`: 10. `google/gemini-2.5-flash-image`: 3. The value is the same on every provider record of a model.
  - Worlds' five aspect ratios (`ImageAspectRatio.AllValues`) are accepted by 66 of 69. `recraft/remove-background` and `tencent/hy-world-2.1-panorama` declare no `aspect_ratio`; `krea/k3-edit` lacks `3:4`. OpenRouter's docs say providers clamp an aspect ratio to their supported subset.
- `GET /api/v1/images/models/{author}/{slug}/endpoints`: body `{ id, endpoints: [...] }` with **no `data` wrapper** (the general `GET /api/v1/models/{id}/endpoints` wraps in `data`). Each record has `provider_slug`, `provider_tag` (equal to the slug on all 69 models), `allowed_passthrough_parameters` (array of key names), `supported_parameters`, `pricing`.
  - `moderation` is allowed on 6 models, all on slug `openai`. `safety_tolerance` is allowed on 7 models, on slugs `black-forest-labs` and `black-forest-labs/us-3`. One model (`black-forest-labs/flux.2-klein-4b`) has two records of which only one allows `safety_tolerance`.
  - `meta/muse-image-2` (slug `meta`) returns `allowed_passthrough_parameters: []` on its live endpoint record (verified 2026-12-21).
  - Unusable entries in the 69-model image list (verified 2026-12-21): 6 models require `input_references.min >= 1` (`recraft/remove-background` also omits `"text"` from `input_modalities`, `krea/k3-edit`, `recraft/recraft-v4-styles*`) and 6 models declare `output_format.values: ["svg"]` only (`recraft/recraft-v4*-vector`; 2 overlap, 10 distinct models total). Four Krea models omit `n` from `supported_parameters`.
- `GET /api/v1/models/meta/muse-image-2/endpoints` answers `200` with one provider, so the existing `checkModel` path works for image-only IDs.
- Image-output models that are **not** on the Images API: `openrouter/auto`, `openrouter/auto-beta`, `openrouter/auto-code` (all three already in the cache's `unservedIds`) and the `:batch` variants (already excluded by `ModelCatalog.isNonChatVariant`).

From OpenRouter's documentation (`/docs/features/multimodal/image-generation.md`, `/docs/api-reference/images.md`), read, not exercised:

- Request: `POST /api/v1/images` with `model`, `prompt`, optional `n` (omitted when 1; OpenAPI default is 1), `aspect_ratio`, `input_references` (each `{ "type": "image_url", "image_url": { "url": "<https URL or data:image/...;base64,... URL>" } }`), `provider.options` keyed by provider slug. `response_format` defaults to `b64_json`.
- Response: `{ created, data: [{ b64_json, media_type }], usage: { prompt_tokens, completion_tokens, total_tokens, cost } }` plus `X-Generation-Id` and `X-Provider-Name` headers on success. `media_type` "is present whenever the format is identifiable".
- `moderation` accepts `"auto"` or `"low"`. `safety_tolerance` is an integer `0` to `6`, "model-dependent"; no per-model range is published in the record. Keys not in `allowed_passthrough_parameters` are dropped silently by OpenRouter.
- With only `aspect_ratio: "16:9"` set, Meta Muse Image returns 2048x1152 and Gemini image models return 1376x768.

---

## 4. Goals, Non-Goals, Anti-Goals

**Goals**

- A scene image and an avatar render on any model the Images API serves, `meta/muse-image-2` included.
- The 9 models that work today keep working, now through the Images API.
- Image models appear in the image pickers from the catalog, with their reference maximum.
- The scene modal never lets more references be checked than the selected model accepts.
- The operator can set OpenAI image moderation and Black Forest Labs safety tolerance in Settings, and sees in the modal when one is sent.

**Non-goals**

- Controls for `resolution`, `size`, `quality`, `output_format`, `seed`, or more than one image per render. No sizing field other than `aspect_ratio` is sent, as today.
- Any provider option other than `moderation` and `safety_tolerance`.
- Per-image price in the picker labels.
- Streaming, asynchronous image jobs, `response_format: "url"`.
- Filtering the aspect-ratio picker per model.
- Recording the applied provider options on `scene_images` rows (they are in the reply log).

**Anti-goals**

- A second image request path left in the client.
- References dropped out of sight, at any layer.
- Image bytes or API keys in any log.
- A provider option sent to a model whose record does not allow it.

---

## 5. Approaches

1. **Images API for every render (chosen, Fork 1 A).** One request shape. Refusal handling on the Images API has to be worked out for the 60 image-only models under any approach; after that, a single path is cheaper to keep correct.
2. **Two paths (rejected, Fork 1 B).** Chat completions for the 9, Images API for image-only models. Nothing proven changes, but every later image change is made twice.
3. **Retry on `/images` after the `404` (dropped before the fork).** No catalog change, so the model stays out of the picker, its reference support stays unverified, and each render pays for a failed call.

---

## 6. Shared Contract Matrix

| Contract | Producer | Consumer | Persistence / Migration | UI | Verification |
|---|---|---|---|---|---|
| Wire request and response of an image render | `OpenRouterClient.generateImage` | OpenRouter `POST /api/v1/images`; `SceneImageService.renderImage`; avatar generate route in `Router` | `ReplyLog` record gains optional `providerOptions` (default `null`, schema v1) in wave 3 and populates `provider` from `X-Provider-Name`; `spend_log` unchanged (`SpendStage.Muse`) | Error text in `SceneImageModal` and `AvatarEditorModal` | `tests/openrouter.test.mjs`, `tests/reply-log.test.mjs`, `tests/reply-log-reader.test.mjs`; real renders (section 13) |
| `generateImage` request options (`modalities` removed, `providerOptions` added) | `SceneImageService.renderImage`, avatar generate route | `OpenRouterClient.generateImage` | none | none | `tests/scene-image-service.test.mjs`, `tests/avatars.test.mjs`, `tests/scene-images-http.test.mjs` |
| Catalog model entry: `supportsImageOutput`, `supportsImageInput`, `isImageOnly` (meanings changed), `maxReferenceImages`, `imageProviderOptions` (new) | `ModelCatalog` list parse **and** cache hydration | `SceneImageService`, avatar generate route, `ImageProviderOptions`, `GET /api/models`, `ModelCatalogView`, `SceneImageModal`, `AvatarEditorModal`, `InspectorDrawer` | `local/openrouter-models-cache.json` `#CacheVersion` `4 -> 5` (wave 2) `-> 6` (wave 3); an older file is ignored until the next refresh, as on every earlier bump | Picker badges and reference cap | `tests/catalog.test.mjs`, `tests/openrouter.test.mjs`, `tests/avatars.test.mjs` (cache version assertions), `tests/ui.test.mjs` |
| Settings `imageModeration`, `imageSafetyTolerance` | `SqliteStore.updateSettings`, `Router` `PUT /api/settings` (`#SettingsAllowedKeys`) | `ImageProviderOptions.resolve` (scene and avatar renders), `InspectorDrawer`, both modals | Existing `settings` table JSON keys, default `null`; no schema change; `local_change_seq` bumps only when a value changes | Settings, Image Generation section; "sent" notice in both modals | `tests/store.test.mjs` (exact `getSettings()` shape), `tests/http.test.mjs`, `tests/ui.test.mjs` |
| Reference limit of a render request | `SceneImageModal` (cap) | `SceneImageService.renderImage` (validation) | none | Live count, dropped-names notice | `tests/scene-image-service.test.mjs`, `tests/ui.test.mjs` |

Both sides of each row ship in the same wave (section 14).

---

## 7. Backend

### 7.1 `ModelCatalog` (`src/openrouter/ModelCatalog.mjs`)

- New constructor options, validated like `apiUrl` and `endpointsUrlFor`:
  - `imagesApiUrl = 'https://openrouter.ai/api/v1/images/models'`
  - `imageEndpointsUrlFor = (modelId) => 'https://openrouter.ai/api/v1/images/models/' + modelId + '/endpoints'`
- `listModels` refresh fetches the plain list as today, then the image list. If the image list fails (timeout, network, malformed JSON, non-2xx, missing `data` array) the whole refresh fails through the existing stale path, with a message that names the image models catalog. A catalog holding text models but no image models is never produced.
- Merge by model ID. An image-list ID that fails `ModelCatalog.isValidModelId` is skipped, as for the plain list.
  - **Model in both lists (9 today):** the plain-list entry, plus the image fields below.
  - **Model in the image list only (60 today):** `name` from the image list; `contextLength`, `promptCostPerMillion`, `completionCostPerMillion`, `isModerated` are `null`; `supportsStructuredOutput` is `false`; `outputModalities` and `inputModalities` come from the image entry's `architecture`.
  - **Model in the plain list only:** unchanged, with the image fields at their non-image values.
- A model is **image-capable** when it is in the image list, its image record (below) is Served, and its metadata is compatible with Worlds' text-to-image raster pipeline: `input_modalities` includes `text`, `supported_parameters.input_references.min` is absent or `0` (excluding edit-only tools that reject 0-reference requests such as avatars), and when `supported_parameters.output_format.values` is present it includes at least one raster format (`png`, `jpeg`, `webp`, excluding SVG-only vector models that `AvatarImage` rejects with `502`). The image fields are set only for image-capable models; every other model carries the non-image values (`supportsImageOutput: false`, `maxReferenceImages: null`, `imageProviderOptions: []`).
- The `null` price and context fields of image-only models need no new handling: the only reader of catalog prices is `ModelCatalogView.optionLabel`, which already type-checks each field and then shows the ID alone, and `#setCache` only records integer context lengths.
- Entry fields:
  - `supportsImageOutput`: `true` exactly when the model is image-capable. (Today: `output_modalities` includes `image`. The three `openrouter/auto*` routers therefore stop counting as image models.)
  - `maxReferenceImages`: for image-list models, `supported_parameters.input_references.max` when it is a non-negative integer, else `0`; for all other models `null`.
  - `supportsImageInput`: for image-list models, `maxReferenceImages > 0`; for all other models unchanged (`input_modalities` includes `image`).
  - `isImageOnly`: unchanged formula (`supportsImageOutput && !outputModalities.includes('text')`).
  - `imageProviderOptions`: frozen array of `{ providerSlug, optionKeys }`, one element per provider record whose `allowed_passthrough_parameters` holds at least one key of `ImageProviderOptionKey.AllValues`; `optionKeys` holds only those keys. Empty for models outside the image list.
- Provider checks during refresh:
  - Plain-list models: the general record, as today.
  - Every image-list model: additionally its image record (`imageEndpointsUrlFor`), read from `body.endpoints` (no `data` wrapper). Outcomes use the same rules as `#requestProvider`: `404` or an empty array is Unserved; timeout, network error, malformed body or another status is Unchecked.
  - An image-only model is listed, unserved or unchecked by its image record alone (Unserved goes to `unservedIds`, Unchecked to `uncheckedIds`, exactly as a text model today).
  - A model in both lists keeps the verdict of its general record for text use. If its image record is not Served it stays listed as a text model, is not image-capable until a later refresh says otherwise, and is counted in the existing "could not be checked" warning when the outcome was Unchecked. It therefore leaves the image pickers, and the `supportsImageOutput` guards reject it instead of sending a render that cannot succeed.
  - Both kinds of request share the existing `#ProviderConcurrency` pool.
- `#CacheVersion` becomes `5` in the wave that adds `maxReferenceImages` and `6` in the wave that adds `imageProviderOptions` (section 14), so a cache written without a field is never read as if it had it. Cache hydration (constructor) validates and restores both fields; an entry with a malformed value for either is skipped like other malformed entries.
- `checkModel`, `modelStatus`, `modelCheckedAt`, `contextLength`, `getModel`: unchanged.

### 7.2 Enums and settings

- `src/store/enums/ImageProviderOptionKey.mjs`: `Moderation: 'moderation'`, `SafetyTolerance: 'safety_tolerance'`, `AllValues`, `label()` returning `OpenAI image moderation` and `Black Forest Labs safety tolerance`. Shape follows `src/store/enums/ImageAspectRatio.mjs`.
- `src/store/enums/ImageModeration.mjs`: `Auto: 'auto'`, `Low: 'low'`, `AllValues`, `label()`.
- `src/store/enums/ImageSafetyTolerance.mjs`: `Min: 0`, `Max: 6`. The range is OpenRouter's documented one; it has not been exercised against a provider.
- `SqliteStore.getSettings()` defaults: `imageModeration: null`, `imageSafetyTolerance: null`. `null` means provider default and nothing is sent.
- `SqliteStore.updateSettings(patch)`: `imageModeration` accepts `null` or a member of `ImageModeration.AllValues`; `imageSafetyTolerance` accepts `null` or an integer from `Min` to `Max`. Wrong type throws `TypeError`, out-of-set or out-of-range throws `RangeError`; a row is written only when the value changes.
- `Router`: both keys join `#SettingsAllowedKeys`; `PUT /api/settings` answers `400` on an invalid value.

### 7.3 `ImageProviderOptions` (`src/openrouter/ImageProviderOptions.mjs`)

One static method, used by `SceneImageService.renderImage` and the avatar generate route:

- `resolve({ settings, catalogEntry })` returns a frozen object keyed by provider slug, each value a frozen object of option key to value.
- For each element of `catalogEntry.imageProviderOptions` and each of its `optionKeys`: `moderation` takes `settings.imageModeration`, `safety_tolerance` takes `settings.imageSafetyTolerance`; a `null` setting contributes nothing.
- `catalogEntry === null` (typed ID not in the catalog) returns an empty object: the allowed keys are unknown, so nothing is sent.
- Unknown keys in the options argument throw `TypeError`.

### 7.4 `OpenRouterClient.generateImage` (`src/openrouter/OpenRouterClient.mjs`)

- Request options: `{ model, prompt, aspectRatio = '1:1', referenceImages = [], providerOptions = {}, maxPromptChars, campaignId = null, signal = null, logContext = null }`. `modalities` is removed. Any other key throws `TypeError`, so a caller still passing `modalities` fails loudly.
- `providerOptions`: a plain object of provider slug to plain object; inner keys must be members of `ImageProviderOptionKey.AllValues`, values a string or a finite number; anything else throws `TypeError`.
- Posts to `${baseUrl}/images` with:
  ```json
  {
    "model": "meta/muse-image-2",
    "prompt": "<final prompt>",
    "aspect_ratio": "16:9",
    "input_references": [
      { "type": "image_url", "image_url": { "url": "data:image/webp;base64,<bytes>" } }
    ],
    "provider": { "options": { "openai": { "moderation": "low" } } }
  }
  ```
  `input_references` is omitted when there are no references; `provider` is omitted when `providerOptions` is empty. `n`, `response_format`, `resolution`, `size`, and `stream` are omitted (`n` defaults to 1 and `response_format` defaults to `b64_json` in OpenRouter's schema; omitting `n` avoids `400` rejections on models that do not declare `n` in `supported_parameters`).
- Reference validation is unchanged: at most `MaxReferenceImages` (9), allowed keys `mimeType` and `dataBase64`, `AvatarImage.decodeAndValidate` with `SceneImageMaxBytes`.
- Reply reading:
  - Non-2xx, or a 2xx body carrying `error`: `#createHttpError` as today; a recognised moderation error (`RefusalDetector.isHttpModerationError`) gets `isContentRefusal` and status `422`.
  - Body not JSON, or not an object: the existing non-retryable malformed and invalid-shape errors.
  - Image: `data[0].b64_json`, a non-empty string. Its type is `data[0].media_type` when present; when absent, the first of `AvatarImage.Settings.AllowedMimeTypes` whose magic bytes match (`AvatarImage.matchesMagicBytes`). Validation through `AvatarImage.decodeAndValidate` with `MaxGeneratedBytes`. A failure is the existing non-retryable `502`.
  - No `data[0].b64_json`: the existing "did not include a generated image" error, non-retryable, `502`. A `data[0].url` is not fetched.
  - Usage: `#extractUsage(body.usage)`, unchanged.
- Logging:
  - The log payload keeps the chat-shaped `messages` array that `#logBody` and `#logReply` read today (the prompt as a text part, each reference as an `image_url` part with `ImageDataUriRedacted`), so `ReplyLog` records and `ReplyLogReader` output keep their existing shape; in wave 3, `#logReply` forwards `provider.options` into an optional `providerOptions` field (default `null`) on `ReplyLog.append` (plan-time amendment 2026-12-21, closing a gap found in adversarial plan review where `#logReply` only logged `messages`).
  - Any response body text that is logged has `b64_json` values replaced with `ImageDataUriRedacted` in addition to the existing data-URI scrub. Today's pattern only matches `data:image/...;base64,` URIs and would let raw `b64_json` bytes through.
  - Every response to `POST /api/v1/images` (2xx and non-2xx) reads the trimmed `X-Provider-Name` header (when present and non-empty) and passes it as `provider` to `#logReply` / `#logBody` (matching `ReplyLog`'s existing `provider` field). Success logs the existing summary line (`Generated <mime> (<bytes> bytes), promptChars=..., refCount=...`).
  - Live `ServerLog` lifecycle events (Option A, approved 2026-12-21): `generateImage` emits metadata-only `[openrouter.image_request]` (`INFO`, before `fetch` per attempt), `[openrouter.image_retry]` (`WARN`, on retry), and `[openrouter.image_response]` (`INFO` on 2xx, `WARN` on error/failure), with custom API keys redacted and zero prompt text or raw base64 logged.
- Retry policy, abort handling, API-key redaction, `#recordSpend` with `SpendStage.Muse`: unchanged.
- Return value: unchanged (`mimeType`, `dataBase64`, `byteLength`, `model`, `usage`, `spendId`).

### 7.5 `SceneImageService.renderImage` (`src/engine/SceneImageService.mjs`)

- `ImageOnlyModalities`, `MultimodalModalities` and the `modalities` argument are removed.
- The `supportsImageOutput` guard stays; with 7.1 it now means "served by the Images API".
- `isTextOnlyInput` stays (`catalogEntry !== null && !catalogEntry.supportsImageInput`), so a model with `maxReferenceImages` of `0` skips references with the existing `referencesSkippedReason`.
- New validation, after references are resolved: when `catalogEntry !== null`, `maxReferenceImages > 0`, and cast references plus the previous shot exceed it, reject with `400` and a message naming the model's maximum. The modal prevents this; the server does not trim.
- Provider options: `ImageProviderOptions.resolve({ settings: this.#store.getSettings(), catalogEntry })`, passed as `providerOptions`.
- The draft step, `suggestedReferenceCharacterIds`, `MaxReferenceCharacters` (8) and the returned fields are unchanged.

### 7.6 Avatar generate route (`src/http/Router.mjs`)

- `Router.#Avatar.ImageOnlyModalities`, `MultimodalModalities` and the `modalities` argument are removed.
- Provider options resolved as in 7.5 and passed to `generateImage`. Avatars send no references.

---

## 8. HTTP API Surface

- `GET /api/models`: each entry gains `maxReferenceImages` (`number | null`) and `imageProviderOptions` (array). The list grows by the image-only models.
- `GET /api/settings`, `PUT /api/settings`: gain `imageModeration` and `imageSafetyTolerance`.
- `POST /api/campaigns/:id/scene-images/render` and `POST /api/campaigns/:id/characters/:charId/avatar/generate`: request and response bodies unchanged. A reference count above the model's maximum answers `400`.

---

## 9. Frontend

### 9.1 `ModelCatalogView`

- `optionLabel` with `includeInputRefBadge`: `[Refs N]` where `N` is `maxReferenceImages`, or `[Text-only]` when it is `0`.
- The `preferImageInput` sort keeps reading `supportsImageInput`, which for image models now means "accepts at least one reference", so models that take references still sort first. That is intended.
- Text-slot pickers keep `excludeImageOnly` (default `true`), which now hides the image-only models that are in the list for the first time.

### 9.2 `SceneImageModal`

- The selected model's maximum comes from its catalog entry. A typed ID missing from the catalog has no known maximum: today's cap of 8 cast plus previous shot and the existing "unverified" notice apply.
- Cast cap = the smaller of `MaxCharacterReferences` (8) and the model maximum minus one when the previous shot is checked. The count reads `<checked cast> / <cast cap>`; a box that would exceed the cap is disabled with the existing at-cap title.
- Auto-check after a draft takes the suggested IDs in their existing order up to the cast cap.
- When the cast cap falls below the number checked (the model is switched, or the previous shot is checked), cast are unchecked from the end of the existing `#sortAvailableReferences` order until they fit, and a notice under the grid names them: `Unchecked to fit this model's limit of <N>: <names>.` The notice clears on the next change to the selection.
- A model maximum of `0`: the existing `[Text-only]` notice and behaviour.
- When `ImageProviderOptions` would send an option for the selected model, a line under the model picker states it, for example `OpenAI image moderation sent: Low` or `Black Forest Labs safety tolerance sent: 5`. The modal derives it from the settings and the catalog entry it already holds.

### 9.3 `AvatarEditorModal`

- The picker lists every image model (it already filters with `imageCapableOnly`).
- The same "sent" line as 9.2.

### 9.4 `InspectorDrawer`, Settings, Image Generation section

- Two selects below the model pickers, wired through `#settingsData.draft`, `#hydrateGlobalNonModelDraft` and `globalNonModelPatch` like `sceneImageModel`:
  - `OpenAI image moderation`: `Provider default`, `Auto`, `Low`.
  - `Black Forest Labs safety tolerance`: `Provider default`, `0` to `6`.
- Helper text: `Sent only to models that accept it. The scene and avatar windows show when it is sent.`
- Labels come from the enums' `label()`; no raw colours or inline styles; the section stays single-column on a phone.

---

## 10. What the Replaced Code Did, and What Happens to Each Behaviour

| Behaviour of the chat-completions image path | After this change |
|---|---|
| API key redacted from thrown errors and logs | Kept |
| `data:image/...;base64,` URIs scrubbed from request and reply logs | Kept, and extended to `b64_json` values |
| Reference images validated (allowed keys, magic bytes, `SceneImageMaxBytes`, at most 9) | Kept |
| Generated image validated (allowed type, magic bytes, `MaxGeneratedBytes`) | Kept |
| HTTP moderation error mapped to `422` with `isContentRefusal` | Kept |
| A text reply instead of an image read as a refusal (`message.refusal`, `finish_reason`, inline prose) and mapped to `422` | Removed: the Images API has no text reply channel. See section 11 |
| "OpenRouter did not return an image: <text>" with the model's text | Removed for the same reason; the provider's error message is shown instead |
| No image in an otherwise valid reply mapped to a non-retryable `502` | Kept |
| Malformed JSON and non-object bodies raise non-retryable errors | Kept |
| Spend recorded under `SpendStage.Muse`; reply log record per attempt | Kept |
| Abort signal honoured; `RetryPolicy` applied | Kept |
| `modalities` chosen from `isImageOnly` | Removed with the parameter |

The modal keeps the prompt on every failed render today (`SceneImageModal` sets `state.errorMessage` and stays open); that is unchanged.

---

## 11. Unknowns, To Measure in Real Use

- **How an Images API content refusal is reported.** Not stated in the documentation read; none has been observed. Until one is: a non-2xx recognised by `RefusalDetector.isHttpModerationError` shows the "refused, soften and retry" message, anything else shows the provider's message, and the prompt is kept either way. The first real refusal's reply-log record decides whether a mapping is needed; that would be its own change. **No fallback mapping is built in this change**, because any body check written now would be a guess.
  - **Consequence for the 9 models that work today:** a Gemini or OpenAI refusal that now reads "Image model refused this prompt. Soften or reframe it above and retry: ..." may instead show the provider's error text. The prompt is still kept. This follows from Fork 1 Option A and was stated to the operator on 2026-12-20.
- **Whether `usage.cost` is reported for per-image priced models** such as `meta/muse-image-2` (listed at `0.01` USD per output image). `#extractUsage` already returns `costUsd: null` when it is absent.
- **Whether `media_type` is always present** for the models used. Section 7.4 covers its absence.
- **Whether a provider rejects a `safety_tolerance` in the documented range for a given model.** If so, the provider's error is shown.

---

## 12. Calls Made by the Author (not operator rulings; strike any)

1. No sizing field other than `aspect_ratio` is sent (stated to the operator 2026-12-20).
2. Only `moderation` and `safety_tolerance` get controls; the other passthrough keys found (`steps`, `guidance`, `style`, and others) stay out (stated to the operator 2026-12-20).
3. `n` is omitted from the request payload (OpenRouter defaults to 1, and 4 live Krea models omit `n` from `supported_parameters`; amended 2026-12-21 from sending `n: 1`).
4. The catalog does not store per-model aspect ratios: 66 of 69 accept all five, and OpenRouter documents clamping for the rest.
5. `supportsImageOutput` is redefined as "in the image list, served on `/images`, accepts `text` input with `input_references.min` of `0`/absent, and supports raster output (`png`/`jpeg`/`webp` when `output_format` is declared)"; `supportsImageInput` for image models is `maxReferenceImages > 0` (amended 2026-12-21).
6. A failed image-list fetch fails the whole refresh.
7. The settings are keyed by option (`imageModeration`, `imageSafetyTolerance`), not by provider slug, because one option spans two Black Forest Labs slugs; the slug comes from the catalog at send time.
8. A typed model ID that is not in the catalog gets no provider options.
9. The picker badge shows the number (`[Refs 10]`).
10. Checking the previous shot when the cast already fills the model's limit unchecks the lowest-ranked cast reference, using the same rule and notice as a model switch.
11. The server rejects a render whose references exceed the model's maximum with `400`; it does not trim.
12. `generateImage` rejects unknown request-option keys with `TypeError`.
13. A model counts as image-capable only when its image record is Served; one that is in both lists but has no served image provider stays a text model and leaves the image pickers (added after the builder check).
14. `POST /api/v1/images` responses (2xx and non-2xx) record the `X-Provider-Name` header in `ReplyLog`'s existing `provider` field whenever present (added and widened 2026-12-21).

---

## 13. Verification

Automated suites named in section 6 are updated in the wave that changes their contract. Tests use injected `fetchImpl` and in-memory or temporary SQLite, never the application database.

Real-flow proof, run by the operator in the app (each render spends OpenRouter credit):

1. Refresh models: image models appear in the Settings image pickers with `[Refs N]` badges; text-slot pickers show no image-only model.
2. A scene image on `meta/muse-image-2` with likeness references.
3. A scene image on one of the 9 models that worked before.
4. An avatar on `meta/muse-image-2`.
5. On `google/gemini-2.5-flash-image` (maximum 3): the cast cap reads 3, and checking the previous shot unchecks one cast reference and names it.
6. With a moderation option set in Settings, a render on a model that accepts it shows the "sent" line, and the reply-log request record carries `provider.options`.

Screenshots and the reply-log line numbers go in `docs/verification/`.

---

## 14. Suggested Waves (for planning)

1. **Request path.** `OpenRouterClient.generateImage` on `/images` (7.4 without `providerOptions`), `SceneImageService.renderImage` and the avatar route dropping `modalities` (7.5, 7.6 without provider options and without the maximum check), log scrub. In this same wave: `ImageOnlyModalities` and `MultimodalModalities` are deleted from `SceneImageService.Settings` and `Router.#Avatar`, the `isImageOnly` branches that chose between them go with them, and every test that asserts `modalities` or the chat-completions image payload is rewritten. After this wave a hand-typed `meta/muse-image-2` renders.
2. **Catalog and reference cap.** `ModelCatalog` v5 with the image list, the image-record request that decides image-capable, and `maxReferenceImages` (7.1 without `imageProviderOptions`), the maximum check in `renderImage`, `GET /api/models`, `ModelCatalogView` badge, `SceneImageModal` cap and notice (9.1, 9.2 without the "sent" line), tests.
3. **Provider options.** Enums and settings (7.2), `imageProviderOptions` read from the image record the catalog already fetches, with a second cache version bump (7.1), `ImageProviderOptions` (7.3), `providerOptions` in the client and both callers, Settings controls and the "sent" lines (9.2 to 9.4), tests.

Each wave ships the producer and every consumer of the contract it changes.
