# Images API for Scene Images and Avatars — Implementation Plan

Date: 2026-12-21
Spec: `docs/superpowers/specs/2026-12-20-images-api-design.md` (approved by operator 2026-12-21 with live-docs amendments and all 14 Section 12 calls locked)
Scope: `universe/worlds`
Status: Complete & commit-ready in working tree 2026-12-21 (awaiting operator commit). Task 1 (`0H/0M/0L/0N`), Task 2 (`0H/0M/1L/0N`, Low 1 folded into Task 3), Task 3 (`0H/0M/0L/0N`), Option A live `ServerLog` lifecycle logging (`0H/0M/0L/0N`), and `O(1)`-stack base64 validation (`AvatarImage.StrictBase64Pattern`) + iterative `#scrubImagePayloads` + lazy `getScrubbedBodyText` fix (`0H/0M/0L/1N` Nit dropped; triggered by live `13:08:57Z` `bytedance-seed/seedream-5-5` 2K PNG stack overflow; proved with real 3 MB PNG tests). Live renders already confirmed in reply log (`13:10Z`–`13:11Z`): `black-forest-labs/flux.2-pro` (`346 KB` JPEG, `via Black Forest Labs`, `$0.0300`), `meta/muse-image-2` (`741 KB` & `891 KB` WebP, `via Meta`, `$0.0100`). `audit-js-diff.mjs` 0 hits across 28 modified + 6 new files; `avatars` 13/13, `openrouter` 108/108, `scene-image-service` 14/14, `scene-images-http` 5/5, `library-http` 7/7 (plus full 15/15 Wave 3 suites); isolated browser check passed (`127.0.0.1:8798`).

**Goal:** Route every scene image and character/library avatar generation through OpenRouter's unified `POST /api/v1/images` endpoint, populate the catalog from `GET /api/v1/images/models` + per-model `/endpoints` (excluding edit-only and SVG-only models), cap scene likeness references to the selected model's maximum in modal and server, and expose OpenAI `moderation` and Black Forest Labs `safety_tolerance` settings.

**Architecture:** Three sequential, independently commit-ready waves matching Spec Section 14, shipping both sides of every changed contract seam in the same wave:
1. **Task 1 (Wave 1 — Request Path & Log Scrub):** Switch `OpenRouterClient.generateImage` to `POST /api/v1/images`, remove `modalities` from the client and both callers (`SceneImageService.renderImage` and `Router.#generateAvatarWithClient`), scrub `b64_json` in logs, and record `X-Provider-Name` on 2xx and non-2xx responses.
2. **Task 2 (Wave 2 — Image Models Catalog v5, Compatibility Filter & Reference Cap):** Teach `ModelCatalog` (cache v5) to fetch `GET /api/v1/images/models` and per-model image `/endpoints`, filter out non-text / `min > 0` / SVG-only models, expose `maxReferenceImages`, enforce the cap in `SceneImageService.renderImage` (`400`) and `SceneImageModal` (live cap + auto-uncheck + dropped-names notice), and render `[Refs N]` in `ModelCatalogView`.
3. **Task 3 (Wave 3 — Provider Moderation Options, Catalog v6, Settings & Modal Notices):** Add `ImageProviderOptionKey`, `ImageModeration`, `ImageSafetyTolerance`, `ImageProviderOptions`, catalog v6 `imageProviderOptions`, `providerOptions` in `OpenRouterClient.generateImage` and both callers, `imageModeration` / `imageSafetyTolerance` in `SqliteStore` and `Router`, shared `ImageProviderOptionView`, Settings controls in `InspectorDrawer`, and live "sent" notices in `SceneImageModal` and `AvatarEditorModal`.

**Tech:** Node (`node --test`), ES modules, browser ES modules under `public/`. No new dependency. No SQLite schema migration (settings live in existing `settings` table JSON rows; catalog cache bumps `#CacheVersion` `4 -> 5 -> 6`).

---

## Global Constraints (Every Task)

- **Code first, then breaking tests.** No TDD. Every task includes at least one breaking test shaped from real OpenRouter live payloads (`meta/muse-image-2`, `google/gemini-2.5-flash-image`, `openai/gpt-image-2`, `black-forest-labs/flux.2-pro`, `recraft/remove-background`, `recraft/recraft-v4-vector`).
- **Database ban (carry verbatim into every implementer brief):** "No database access without the operator's approval: no queries, no tinker, no migrations, no database CLI, and no ad-hoc inline scripts (`node -e`, `php -r`, `python -c`) that bootstrap app configs, stores, or servers. All runtime debugging must go through isolated test files (`node --test`) using explicit temp or in-memory databases."
- **Git is read-only for agents.** One task per operator commit. No file deletion.
- **Code laws (production and tests):** frozen `Settings` constants, no magic strings/numbers, tag-only JSDoc (`@param` with `[optional]` brackets, `@returns`, `@throws`) on every method and function, braces always, no single-letter or `_` names, no single-caller private helper, no unused symbols, no verbatim repetition (extract shared helpers), explicit `TypeError` for unknown config/option keys (not `PlainObjectCheck`'s `RangeError`). One declaration per file; TitleCase enum cases with `label()`.
- **Pre-review audit & bounded serial test gate:** Implementer runs `node /var/www/demo_stuff/.agents/skills/code-law-audit/scripts/audit-js-diff.mjs --git-changed` until 0 hits and inspects `git diff` line by line. Orchestrator re-runs the audit script, performs a second diff check, and runs every affected test file and sibling integration suite **one file at a time** under `NODE_OPTIONS=--max-old-space-size=600 prlimit --as=3000000000 timeout -s KILL 120 node --test tests/<file>`, handing the output to the adversarial reviewer.
- **Model routing:** Orchestrator `Gemini Neon (High)`; Adversarial plan/code reviewer `Gemini Carbon (High)` with directive *"Assume this code has defects and try to prove it. A finding counts only with an input that reproduces it; if you cannot break something, say so."*; Implementers `Gemini Neon (High)` (Tasks 1–3 touch multi-file backend/catalog/store/UI seams).
- **Ledger & plan sync:** Update this plan's Status line, `docs/RP-TUNING-LEDGER.md` (`RP #39`), `docs/GAMEPLAY-FINDINGS-LEDGER.md` (`GF-17`), and `docs/MAJOR-TASKS-LEDGER.md` on every state change.
- **Browser check:** Task 2 and Task 3 touch UI (`SceneImageModal`, `AvatarEditorModal`, `InspectorDrawer`), so verify the real flows in a browser against a scratch copy of `local/worlds.sqlite` (no API key, no cloud sync) before declaring Task 2 or Task 3 commit-ready.

---

## Real OpenRouter Fixtures (Verified 2026-12-21, Public Endpoints & Docs)

| Fixture | Source | Exact Shape |
|---|---|---|
| `POST /api/v1/images` success (`meta/muse-image-2`) | OpenRouter `images.md` OpenAPI 3.1 + `image-generation.md` | HTTP `200`, headers `X-Provider-Name: Meta`, `X-Generation-Id: gen-img-1`; body `{ created: 1748372400, data: [{ b64_json: "<base64>", media_type: "image/png" }], usage: { prompt_tokens: 0, completion_tokens: 4175, total_tokens: 4175, cost: 0.01 } }` |
| `POST /api/v1/images` success without `media_type` | OpenRouter `images.md` (`media_type` optional) | HTTP `200`, header `X-Provider-Name: Meta`; body `{ created: 1748372400, data: [{ b64_json: "<valid PNG or WebP base64>" }], usage: { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 } }` |
| `POST /api/v1/images` moderation / error with provider header | OpenRouter `images.md` `400`/`403`/`502` + `X-Provider-Name` | HTTP `400` or `403`, header `X-Provider-Name: OpenAI`; body `{ error: { code: 400, message: "Your request was rejected by our safety moderation system." } }` |
| `GET /api/v1/images/models` entries | Live response 2026-12-21 (`69` models) | `meta/muse-image-2` (`input_modalities: ["text","image"]`, `output_modalities: ["image"]`, `supported_parameters.input_references: { type: "range", min: 0, max: 10 }`, `output_format.values: ["png","jpeg","webp"]`); `google/gemini-2.5-flash-image` (`input_references: { min: 0, max: 3 }`); `openai/gpt-image-2` (`input_references: { min: 0, max: 16 }`); `black-forest-labs/flux.2-pro` (`input_references: { min: 0, max: 8 }`); `recraft/remove-background` (`input_modalities: ["image"]`, `input_references: { min: 1, max: 1 }`); `krea/k3-edit` (`input_references: { min: 1, max: 8 }`); `recraft/recraft-v4-vector` (`output_format.values: ["svg"]`) |
| `GET /api/v1/images/models/{id}/endpoints` | Live response 2026-12-21 (no `data` wrapper) | `{ id: "openai/gpt-image-2", endpoints: [{ provider_name: "OpenAI", provider_slug: "openai", provider_tag: "openai", allowed_passthrough_parameters: ["moderation"] }] }`; `{ id: "black-forest-labs/flux.2-pro", endpoints: [{ provider_slug: "black-forest-labs", provider_tag: "black-forest-labs", allowed_passthrough_parameters: ["steps", "guidance", "safety_tolerance", "disable_pup"] }] }`; `{ id: "meta/muse-image-2", endpoints: [{ provider_slug: "meta", provider_tag: "meta", allowed_passthrough_parameters: [] }] }` |

---

## Contract Seam Matrix

| Seam | Wave | Producer | Consumer(s) | Persistence / Migration | Verification |
|---|---|---|---|---|---|
| Image render wire format + `X-Provider-Name` + `b64_json` scrub | 1 | `OpenRouterClient.generateImage` | `POST /api/v1/images`, `SceneImageService.renderImage`, `Router.#generateAvatarWithClient`, `ReplyLog` | None (`ReplyLog` schema v1 already has `provider`) | `tests/openrouter.test.mjs`, `tests/avatars.test.mjs`, `tests/scene-image-service.test.mjs`, `tests/scene-images-http.test.mjs`, `tests/library-http.test.mjs`, `tests/reply-log.test.mjs`, `tests/reply-log-reader.test.mjs` |
| `generateImage` options (`modalities` removed, strict keys `TypeError`) | 1 | `SceneImageService.renderImage`, `Router.#generateAvatarWithClient` | `OpenRouterClient.generateImage` | None | Same Wave 1 suites |
| Catalog image discovery, compatibility filter & `maxReferenceImages` | 2 | `ModelCatalog` (`listModels` + cache hydration) | `SceneImageService.renderImage`, `Router.#generateAvatarWithClient`, `GET /api/models`, `ModelCatalogView`, `SceneImageModal`, `AvatarEditorModal`, `InspectorDrawer` | `local/openrouter-models-cache.json` `#CacheVersion` `4 -> 5` | `tests/catalog.test.mjs`, `tests/openrouter.test.mjs`, `tests/avatars.test.mjs`, `tests/scene-image-service.test.mjs`, `tests/scene-images-http.test.mjs`, `tests/library-http.test.mjs`, `tests/ui.test.mjs` + browser check |
| Reference cap (`castCap`, dropped-names notice, server `400`) | 2 | `SceneImageModal` | `SceneImageService.renderImage` | None | `tests/scene-image-service.test.mjs`, `tests/ui.test.mjs` + browser check |
| Provider moderation options (`imageModeration`, `imageSafetyTolerance`, `imageProviderOptions`, `providerOptions`) | 3 | `ImageProviderOptionKey`, `ImageModeration`, `ImageSafetyTolerance`, `ModelCatalog` (v6), `SqliteStore`, `Router` (`PUT /api/settings`), `ImageProviderOptions` | `OpenRouterClient.generateImage`, `ReplyLog.append` (`providerOptions`), `SceneImageService.renderImage`, `Router.#generateAvatarWithClient`, `ImageProviderOptionView`, `InspectorDrawer`, `SceneImageModal`, `AvatarEditorModal` | `settings` table JSON rows (default `null`, no schema version change); `#CacheVersion` `5 -> 6`; `ReplyLog` schema v1 gains optional `providerOptions` (default `null`) | `tests/image-provider-options.test.mjs`, `tests/store.test.mjs`, `tests/reply-log.test.mjs`, `tests/catalog.test.mjs`, `tests/openrouter.test.mjs`, `tests/avatars.test.mjs`, `tests/scene-image-service.test.mjs`, `tests/scene-images-http.test.mjs`, `tests/library-http.test.mjs`, `tests/http.test.mjs`, `tests/ui.test.mjs`, `tests/library-ui.test.mjs` + browser check |

---

## Task 1 (Wave 1) — Request Path (`POST /api/v1/images`), Strict Keys, `b64_json` Scrub & `X-Provider-Name`

### Modify `src/openrouter/OpenRouterClient.mjs`

1. **`Settings` constants** (`:13-118`):
   - Add `ImagesSuffix: '/images'`, `HeaderXProviderName: 'x-provider-name'`, `GenerateImageAllowedKeys: Object.freeze(['model', 'prompt', 'aspectRatio', 'referenceImages', 'maxPromptChars', 'campaignId', 'signal', 'logContext'])`, `GenerateImageUnknownKeyPrefix: 'Unsupported generateImage option: '`, `B64JsonScrubPattern: /(\\*"b64_json\\*"\s*:\s*\\*")(?:\\+\/|[^"\\])+(\\*"|$)/gi`, `B64JsonScrubReplacement: '$1[IMAGE_DATA_URI_REDACTED]$2'`, `MagicProbeBase64Chars: 16` (12 decoded bytes covers WebP/PNG/JPEG signatures without decoding multi-MB payloads twice).
   - Remove ONLY the 4 now-unused chat-completions image constants: `InvalidModalitiesMessage`, `RefusedImagePrefix`, `MissingImageWithTextPrefix`, `ImageReplyMaxPreviewChars`. Keep `PartTypeRefusal` and `PartTypeOutputText` (used by `#executeCompleteOnce` at `:780, :791`).
2. **Strict option key validation in `generateImage(requestOptions = {})`** (`:253-350`):
   - Keep plain-object check (`PlainObjectCheck` / prototype check -> `TypeError(clientSettings.RequestOptionsTypeError)`).
   - Extract shared helper `#assertAllowedObjectKeys(target, allowedKeys, unknownPrefix)` (reused for `requestOptions`, each `referenceImages` entry at `:322-326`, and `providerOptions` in Task 3 — zero single-caller private helpers) checking `Reflect.ownKeys(target)` and throwing `TypeError` on any unknown string or symbol key (so legacy `modalities` throws `TypeError`, never silently ignored).
   - Remove `modalities` destructuring and validation (`:270`, `:291-300`). Update JSDoc (`:254`) to drop `modalities`.
3. **Wire payload & log payload** (`:355-404`):
   - `const url = `${this.#baseUrl}${clientSettings.ImagesSuffix}`;`
   - Build `payload`:
     - Always `{ model: normalizedModel, prompt: normalizedPrompt, aspect_ratio: normalizedAspectRatio }`.
     - Omit `n`, `response_format`, `resolution`, `size`, `stream`.
     - When `validatedReferences.length > clientSettings.Zero`, set `payload.input_references` to `validatedReferences.map(...)` with `{ type: clientSettings.PartTypeImageUrl, image_url: { url: 'data:<mime>;base64,<data>' } }`.
   - Build `logPayload` keeping the existing chat-shaped `messages` array (`logMessages` with text prompt + redacted `image_url` parts), so `#logReply` / `ReplyLog` / `ReplyLogReader` remain byte-compatible.
4. **Scrubbing & `X-Provider-Name` header extraction** (`:433-652`):
   - Extract shared `#scrubImagePayloads(text)` (2+ callers: raw response `bodyText` and image error messages) applying both `ImageDataUriScrubPattern` and `B64JsonScrubPattern` (handles normal JSON, escaped `\"b64_json\":\"...\"` inside `error.metadata.raw`, escaped `\/` slashes, and truncated 2xx bodies lacking a closing quote).
   - Read `X-Provider-Name` safely from `typeof response.headers?.get === clientSettings.FunctionType ? response.headers.get(clientSettings.HeaderXProviderName) : null`: trim; if non-empty string, `responseProvider`, else `null`.
   - Extend `#logBody(prepared, httpStatus, bodyText, attempt, attemptStartedAt, provider = null)` (`:1909-1916`, updating its JSDoc with optional bracket `@param {string | null} [provider]`) to forward `provider` into `#logReply`. Pass `responseProvider` in all `#logBody` and `#logReply` calls inside `generateImage` (non-2xx, malformed JSON, invalid shape, body `error`, missing `b64_json`, invalid image bytes, and 2xx success).
5. **Response parsing** (`:465-648`):
   - Remove all `choices[0].message` / `message.images` / `message.content` / `message.refusal` / `finish_reason` / inline prose refusal logic.
   - Check `parsedBody.error !== undefined && parsedBody.error !== null` -> `#logBody` with `responseProvider` + `#createHttpError` (preserving `422` when `bodyError.isContentRefusal === true`).
   - Extract `firstImage = Array.isArray(parsedBody.data) && parsedBody.data[0] is plain object ? parsedBody.data[0] : null` and `rawBase64 = typeof firstImage?.b64_json === 'string' && firstImage.b64_json.trim().length > 0 ? firstImage.b64_json.trim() : null`.
   - Extract `usage = this.#extractUsage(parsedBody.usage)` and `hasUsage = parsedBody.usage !== undefined && parsedBody.usage !== null`.
   - When `rawBase64 === null` (including when response only carries `data[0].url`): log via `#logReply` with `status: ReplyStatus.http(response.status)`, `provider: responseProvider`, `text: scrubbedBodyText`, `errorMessage: clientSettings.MissingImageMessage`, and throw non-retryable `502` `Error(clientSettings.MissingImageMessage)`.
   - Determine MIME type:
     - If `typeof firstImage.media_type === 'string' && firstImage.media_type.trim().length > 0`: use `firstImage.media_type.trim().toLowerCase()`.
     - Otherwise (missing/empty `media_type`): probe only `Buffer.from(rawBase64.slice(clientSettings.Zero, clientSettings.MagicProbeBase64Chars), AvatarImage.Settings.EncodingBase64)` against `AvatarImage.Settings.AllowedMimeTypes` via `AvatarImage.matchesMagicBytes(candidateMime, probeBytes)` to pick `resolvedMime` (defaulting to `clientSettings.EmptyText` when none matches, avoiding double-decoding multi-MB payloads).
   - Validate via `const decodedImage = AvatarImage.decodeAndValidate(resolvedMime, rawBase64, { maxBytes: AvatarImage.Settings.MaxGeneratedBytes })` and construct `const parsedImage = Object.freeze({ mimeType: decodedImage.mimeType, dataBase64: rawBase64, byteLength: decodedImage.byteLength })` (explicitly preserving `dataBase64`, since `AvatarImage.decodeAndValidate` returns `{ mimeType, imageBlob, byteLength }` without `dataBase64`). On any validation error, scrub via `#scrubImagePayloads` and redact message, log via `#logReply` with `provider: responseProvider`, and throw non-retryable `502`.
   - On success: log existing summary string (`Generated ${parsedImage.mimeType} (${parsedImage.byteLength} bytes), promptChars=${normalizedPrompt.length}${refCountSuffix}`) with `provider: responseProvider`, and return `{ parsedImage, usage }` -> outer return `{ mimeType, dataBase64, byteLength, model, usage, spendId }` unchanged.

### Modify `src/engine/SceneImageService.mjs`

1. Remove `ImageOnlyModalities` and `MultimodalModalities` from `SceneImageService.Settings` (`:87-88`).
2. In `renderImage` (`:1278-1295`): remove the `modalities` local and do not pass `modalities` to `this.#client.generateImage(...)`. Keep `isImageOnly` checks in `draftPrompt` (`:464`, `:492`) untouched.

### Modify `src/http/Router.mjs`

1. Remove `ImageOnlyModalities` and `MultimodalModalities` from `Router.#Avatar` (`:94-95`).
2. In `#generateAvatarWithClient` (`:6054-6069`): remove the `modalities` local and do not pass `modalities` to `this.#client.generateImage(...)`. (Covers both campaign character avatar generation `:2773` and library character template avatar generation `:5720`.)

### Tests (Task 1)

Update existing chat-completions image tests and add breaking real-shape tests:
- `tests/openrouter.test.mjs` (`:4834-5085`):
  - Rewrite `generateImage` tests to assert `POST /api/v1/images`, payload `{ model, prompt, aspect_ratio, input_references? }` with NO `modalities`, NO `n`, NO `image_config`, NO `stream`.
  - Real-shape `meta/muse-image-2` response with `media_type: "image/png"`, `X-Provider-Name: "Meta"`, `usage.cost: 0.01`: verify returned `{ mimeType, dataBase64, byteLength, model, usage, spendId }` and reply-log entry has `provider: "Meta"` and zero raw base64 bytes.
  - Missing `media_type` response with valid PNG and WebP magic bytes: resolves MIME type correctly; invalid/SVG base64 with missing or `image/svg+xml` `media_type` rejects with non-retryable `502`.
  - `data[0].url` without `b64_json`: rejects with non-retryable `502` (`MissingImageMessage`) without fetching the URL.
  - Non-2xx moderation error with `X-Provider-Name: "OpenAI"` and echoed API key + raw `b64_json` (including JSON-escaped `error.metadata.raw` containing `\"b64_json\":\"...\"` and a truncated 2xx body lacking a closing quote): rejects with `422` `isContentRefusal: true` (or non-retryable malformed JSON), redacts API key, scrubs `b64_json` in reply log and thrown error, and records `provider: "OpenAI"`.
  - Passing legacy `modalities: ['image']` or any unknown key rejects with `TypeError` before making any HTTP call.
- `tests/avatars.test.mjs` (`:641-845`, `:1100-1125`): update `generateImage` and avatar HTTP route tests to `/images` `{ created, data: [{ b64_json, media_type }] }` and assert `modalities` is absent from sent payload; verify `b64_json` never appears in reply log.
- `tests/scene-image-service.test.mjs` (`:394-407`, `:420-430`, `:456-472`, `:1396-1398`, `:1437-1442`, `:1519`): rewrite `makeImageCompletionBody` to return `/images` `{ created, data: [{ b64_json, media_type }], usage }`, update fake `generateImage` expectations to drop `modalities`, and update `calls[...].body` assertions from `body.messages[0].content` to `body.prompt` / `body.input_references` / `body.aspect_ratio`.
- `tests/scene-images-http.test.mjs` (`:388-395` and render tests): update fake OpenRouter image responses to `/images` shape and assert request URL ends with `/images` and has no `modalities` or `n`.
- `tests/library-http.test.mjs` (`:355-375` and avatar generate tests): update fake OpenRouter image response to `/images` shape and assert `recordedGenerateArgs` has no `modalities`.

**Task 1 verification suites (run one file at a time, bounded serial):**
`tests/openrouter.test.mjs`, `tests/avatars.test.mjs`, `tests/scene-image-service.test.mjs`, `tests/scene-images-http.test.mjs`, `tests/library-http.test.mjs`, `tests/reply-log.test.mjs`, `tests/reply-log-reader.test.mjs`, `tests/http.test.mjs`, `tests/ui.test.mjs`.

---

## Task 2 (Wave 2) — Image Models Catalog v5, Compatibility Filter, Reference Cap & Modal UX

### Modify `src/openrouter/ModelCatalog.mjs`

1. **Constructor options & constants** (`:9-196`):
   - Bump `#CacheVersion = 5`.
   - Add Settings constants for image catalog defaults, error messages, raster format set (`['png', 'jpeg', 'webp']`), and cache hydration bounds.
   - Add `imagesApiUrl = 'https://openrouter.ai/api/v1/images/models'` and `imageEndpointsUrlFor = (modelId) => 'https://openrouter.ai/api/v1/images/models/' + modelId + '/endpoints'` to constructor options, validating `imagesApiUrl` identically to `apiUrl` (non-empty string, `http:` or `https:` URL -> `RangeError`) and `imageEndpointsUrlFor` identically to `endpointsUrlFor` (`typeof !== 'function'` -> `TypeError`). Reject any unknown constructor option key (including symbols via `Reflect.ownKeys`) with `TypeError` so misspelled options such as `imageApiUrl` never silently fall back to live OpenRouter URLs.
2. **Cache hydration (v5)** (`:254-317`):
   - Validate cached `supportsImageOutput` (`boolean`), `supportsImageInput` (`boolean`), `isImageOnly` (`boolean`), and `maxReferenceImages` (`null` when `!supportsImageOutput`, non-negative integer when `supportsImageOutput` is `true`). Skip entries failing validation.
   - Preserve exact cached modality/image flags rather than recomputing `supportsImageOutput` purely from `outputModalities` (since an entry with `outputModalities: ['image', 'text']` whose image record was Unserved must stay `supportsImageOutput: false` across cache reload!).
3. **Refresh flow (`listModels`)** (`:389-526`):
   - Fetch `this.#apiUrl` as today; if it fails, return stale result as today.
   - Immediately fetch `this.#imagesApiUrl` via `this.#fetchJson(this.#imagesApiUrl, refreshSignal)`. Validate timeout / network / malformed JSON / non-2xx / missing `data` array with failure messages naming `OpenRouter image models catalog`. On any failure, log via `console.error` and return `this.#buildResult({ stale: true, warning })` without updating cache.
   - Parse image-list entries into `imageEntriesById`:
     - Skip non-plain entries, non-string IDs, invalid IDs (`!ModelCatalog.isValidModelId`), or duplicates.
     - Normalize `outputModalities` (`fallback: ['image']`) and `inputModalities` (`fallback: ['text']`).
     - Read `inputReferences = rawEntry.supported_parameters?.input_references`:
       - `minReferences = Number.isInteger(inputReferences?.min) && inputReferences.min >= 0 ? inputReferences.min : 0`
       - `maxReferenceImages = Number.isInteger(inputReferences?.max) && inputReferences.max >= 0 ? inputReferences.max : 0`
     - Read `outputFormats = rawEntry.supported_parameters?.output_format?.values`:
       - `supportsRasterOutput = !Array.isArray(outputFormats) || outputFormats.some((fmt) => typeof fmt === 'string' && RasterOutputFormats.has(fmt.trim().toLowerCase()))`
     - `isImageCompatible = inputModalities.includes('text') && minReferences === 0 && supportsRasterOutput`.
   - Build merged candidate list:
     - Plain-list models keep their general metadata, with non-image defaults initially (`supportsImageOutput: false`, `maxReferenceImages: null`, `isImageOnly: false`, `supportsImageInput: inputModalities.includes('image')`).
     - Image-only models (present in `imageEntriesById` and NOT in plain list): add only if `isImageCompatible`? Wait — check Spec Section 7.1! For image-only models that fail compatibility (e.g. `recraft/remove-background`, `recraft/recraft-v4-vector`), they have no text chat endpoint either; if we keep them out of `servedModels` or give them `supportsImageOutput: false, isImageOnly: true`, Wait: if an image-only incompatible model has `supportsImageOutput: false` AND `isImageOnly: false`, `ModelCatalogView.matchingModels(catalog, '', { excludeImageOnly: true })` would put `recraft/remove-background` into TEXT model pickers!!
     - **CRITICAL INVARIANT:** An incompatible image-only model (`recraft/remove-background`, `krea/k3-edit`, `recraft/recraft-v4-vector`) is NOT a chat model AND NOT a usable image model — skip incompatible image-only models completely from `listedModels` (and do not waste an `/endpoints` request on them)! If a dual-endpoint model were ever incompatible on `/images`, it stays a plain text model with `supportsImageOutput: false`, `maxReferenceImages: null`, `isImageOnly: false`.
   - Provider checks in shared `#ProviderConcurrency` pool:
     - Parameterize `#requestProvider(modelId, parentSignal, { isImageRecord = false } = {})` (3 callers: general refresh, image refresh, `checkModel` — zero single-caller private helpers and zero duplicated failure-classification logic). When `isImageRecord` is `true`, fetch `this.#imageEndpointsUrlFor(modelId)` and read `result.body.endpoints` (NO `data` wrapper); when `false`, fetch `this.#endpointsUrlFor(modelId)` and read `result.body.data.endpoints` as today.
     - Exclude all image-list IDs (both compatible and incompatible) from `unlistedConfiguredIds` so a configured image-only model (e.g. `meta/muse-image-2` from `src/server.mjs:281-304`) never writes a general-endpoint verdict into `#verdicts` that would override its image-record outcome in `modelStatus()`.
     - Run general checks (`isImageRecord: false`) for all plain-list models + remaining `unlistedConfiguredIds`, and image checks (`isImageRecord: true`) for every compatible image-list model (both dual-endpoint and image-only) in the shared `#ProviderConcurrency` pool.
     - Merge verdicts:
       - Dual-endpoint model whose general record is `Served`: included in `servedModels`. If its image record is `Served`, set `supportsImageOutput: true`, `maxReferenceImages`, `supportsImageInput: maxReferenceImages > 0`, `isImageOnly: !outputModalities.includes('text')`. If its image record is `Unserved` or `Unchecked`, keep `supportsImageOutput: false`, `maxReferenceImages: null`, `isImageOnly: false`, `supportsImageInput: generalInputModalities.includes('image')`; when `Unchecked`, record the model in `uncheckedModelIds` (a `Set` of distinct models so a dual-endpoint model whose general and image records both fail is counted once) and record `firstUncheckedReason`.
       - Image-only model: `Served` -> included in `servedModels` with `contextLength: null`, `promptCostPerMillion: null`, `completionCostPerMillion: null`, `isModerated: null`, `supportsStructuredOutput: false`, `providerCount: imageResult.providerCount`, `outputModalities`, `inputModalities`, `supportsImageOutput: true`, `maxReferenceImages`, `supportsImageInput: maxReferenceImages > 0`, `isImageOnly: !outputModalities.includes('text')`. `Unserved` -> `unservedIds`. `Unchecked` -> `uncheckedIds` + `uncheckedModelIds`.
     - Use the distinct checked model count (`listedModels.length + compatibleImageOnlyModels.length + unlistedConfiguredIds.length`) as the denominator in `${uncheckedModelIds.size} of ${totalCheckedModels} models could not be checked ...`.
     - Sort `servedModels` by `id.localeCompare`.

### Modify `src/engine/SceneImageService.mjs`

1. In `Settings.Messages`: add helper `exceedsModelReferenceLimit(modelId, limit)` returning e.g. `Selected model (${modelId}) accepts at most ${limit} reference image(s). Uncheck some references and try again.`
2. In `renderImage` (`:1216-1222`):
   - After `isTextOnlyInput` is computed, check:
     ```js
     const modelMaxReferences = catalogEntry !== null && Number.isInteger(catalogEntry.maxReferenceImages)
       ? catalogEntry.maxReferenceImages
       : null;
     const totalRequestedReferences = validatedCharacters.length + (previousSceneFile !== null ? settings.One : settings.Zero);
     if (!isTextOnlyInput && modelMaxReferences !== null && modelMaxReferences > settings.Zero && totalRequestedReferences > modelMaxReferences) {
       throw this.#createStatusError(
         settings.Status.BadRequest,
         messages.exceedsModelReferenceLimit(normalizedImageModel, modelMaxReferences),
         RangeError,
       );
     }
     ```
   - When `isTextOnlyInput` (`maxReferenceImages === 0`), existing `referencesSkippedReason` behavior stays unchanged.

### Modify `public/components/ModelCatalogView.mjs`

1. Add private `#RefsCountPrefix = '[Refs '` and `#CloseBracket = ']'`.
2. In `optionLabel` (`:94-97`) when `includeInputRefBadge === true`:
   - If `Number.isInteger(model.maxReferenceImages)`:
     - `model.maxReferenceImages > 0` -> `[Refs ${model.maxReferenceImages}]`
     - `model.maxReferenceImages === 0` -> `[Text-only]`
   - Else (legacy/minimal fixture without `maxReferenceImages`): keep existing `model.supportsImageInput === true ? '[Refs]' : '[Text-only]'`.
3. Update JSDoc on `matchingModels` and `optionLabel` to include `maxReferenceImages?: number | null`.

### Modify `public/components/SceneImageModal.mjs`

1. **State & constants:**
   - Add `state.droppedRefNotice = ''`, `#Id.RefsDroppedNotice = 'scene-image-refs-dropped-notice'`, `#Copy.droppedRefsNotice(limit, names)` -> `` `Unchecked to fit this model's limit of ${limit}: ${names}.` ``.
2. **Cap helpers:**
   - `static #resolveModelMaxReferences(catalog, modelId)`: returns integer `>= 0` from matching `catalog.openrouter` entry's `maxReferenceImages`, or `null` when unknown / not in catalog.
   - `static #computeCastReferenceCap({ catalog, modelId, usePreviousImage })`:
     - Let `modelMax = #resolveModelMaxReferences(catalog, modelId)`.
     - If `modelMax === null` or `modelMax === 0` (`[Text-only]` keeps today's behaviour), return `SceneImageModal.MaxCharacterReferences` (`8`).
     - Otherwise return `Math.min(SceneImageModal.MaxCharacterReferences, Math.max(0, modelMax - (usePreviousImage ? 1 : 0)))`.
   - `#enforceReferenceCap(state, { recordDroppedNotice = true } = {})`:
     - Computes `modelMax` and `castCap`. If `modelMax === null || modelMax === 0`, leaves `state.selectedRefIds` unchanged and clears `state.droppedRefNotice` when `state.selectedRefIds.size <= SceneImageModal.MaxCharacterReferences`.
     - Otherwise, while `state.selectedRefIds.size > castCap`, walks `state.availableReferences` from the end (`length - 1` down to `0`, bottom of `#sortAvailableReferences` order) and removes checked entries, collecting their `name`s, then reverses `droppedNames` so they appear deterministically in `#sortAvailableReferences` display order joined by `', '`.
     - If any were dropped and `recordDroppedNotice`: sets `state.droppedRefNotice = #Copy.droppedRefsNotice(modelMax, droppedNames.join(', '))`. If nothing dropped and cap increased / fits, clears `state.droppedRefNotice`.
3. **Wire all cap transitions:**
   - `open()`: apply `#enforceReferenceCap(this.#state, { recordDroppedNotice: false })` on initial replace-mode selections so opening on a lower-cap model never starts over-cap.
   - `setCatalog()` and `setSettings()`: apply `#enforceReferenceCap(this.#state)` before `#render(...)`.
   - `draftPrompt` auto-check (`:1153-1169`): cap `nextSelected.size < castCap` (instead of hardcoded `MaxCharacterReferences`) and clear `state.droppedRefNotice = ''`.
   - Ref checkbox change (`:1418-1427`): check against `castCap`, clear `state.droppedRefNotice = ''`, re-render with `returnFocusId`.
   - `prevCheckbox` change (`:1472-1474`): set `state.usePreviousImage = prevCheckbox.checked`, call `#enforceReferenceCap(state)` (if unchecked, clear `state.droppedRefNotice = ''`), and call `this.#render({ returnFocusId: SceneImageModal.#Id.UsePreviousCheckbox })`.
   - `imageModelSelect` change (`:1566-1574`): update `state.selectedImageModel`, call `#enforceReferenceCap(state)`, and `this.#render({ returnFocusId: SceneImageModal.#Id.ImageModelSelect })`.
   - `imageModelInput` input (`:1576-1595`): update `state.selectedImageModel`, run `#enforceReferenceCap(state)`, update `imageModelSelect`, `syncCapabilityNotice()`, `syncStalePreviewNotice()`, AND call a small in-place `syncReferenceCapUi()` helper that updates `refsCountEl`, checkbox `checked`/`disabled`/`title`/card classes, `softHint.hidden` (always render `#scene-image-refs-soft-hint` inside `refsBlock` with `.hidden = state.selectedRefIds.size <= SceneImageModal.SoftLikenessHintThreshold` so live unchecking hides it cleanly), and `droppedNoticeEl` text/visibility without rebuilding DOM or losing input caret focus!
   - Render `droppedNoticeEl` (`<p id="scene-image-refs-dropped-notice" class="scene-image-capability-notice">`, hidden when `state.droppedRefNotice` is empty) directly beneath `refGrid` inside `refsBlock`.

### Tests (Task 2)

- `tests/support/createFakeModelCatalog.mjs`: add optional `imageModels = []`, `answerImageList = null`, `answerImageProvider = null`, `imagesApiUrl`, `imageEndpointsUrlFor`, and track `imageListRequests` / `imageProviderRequests`. Default returns `{ data: imageModels }` and `{ id, endpoints: [{ provider_slug: 'fake', provider_tag: 'fake', allowed_passthrough_parameters: [] }] }` so existing text-catalog suites pass untouched while enabling image-catalog testing.
- `tests/catalog.test.mjs`:
  - Update `buildCacheFile()` (`:137-159`) to `version: 5` and populate `models[0]` with valid v5 image fields (`supportsImageOutput: false`, `supportsImageInput: false`, `isImageOnly: false`, `maxReferenceImages: null`) so all ~20 `buildCacheFile` hydration tests stay green.
  - Constructor validation for `imagesApiUrl`, `imageEndpointsUrlFor`, and unknown constructor keys (`TypeError`).
  - Real-shape merge of plain + image lists: dual-endpoint (`google/gemini-2.5-flash-image`, `maxReferenceImages: 3`), image-only (`meta/muse-image-2`, `maxReferenceImages: 10`, null price/context, `isImageOnly: true`), incompatible image-only skipped (`recraft/remove-background` no text + `min: 1`, `krea/k3-edit` `min: 1`, `recraft/recraft-v4-vector` SVG-only), chat-only router `openrouter/auto` gets `supportsImageOutput: false`, configured image-only ID excluded from `unlistedConfiguredIds` so its image verdict is authoritative.
  - Dual-endpoint model whose image endpoint returns `404` or empty `endpoints: []` stays in catalog for text with `supportsImageOutput: false`, `maxReferenceImages: null`; `Unchecked` image endpoint increments unchecked warning once per distinct model.
  - Failed `/images/models` fetch (500 / timeout / malformed JSON / missing `data`) fails whole refresh and preserves stale cache with warning naming image models catalog.
  - Cache v4 invalidated on load; v5 persisted and hydrated accurately (including dual-endpoint model with unserved image record staying `supportsImageOutput: false` after reload, and malformed `maxReferenceImages` entry skipped).
- `tests/openrouter.test.mjs` (`:4701-4795`), `tests/avatars.test.mjs`, `tests/scene-images-http.test.mjs` (`:331-371`), `tests/library-http.test.mjs`, `tests/http.test.mjs` (`:2565`):
  - Update `ModelCatalog` mocks to distinguish `/api/v1/models` vs `/api/v1/images/models` (fix `requestUrl.endsWith('/models')` collision in `tests/scene-images-http.test.mjs:331`), serve image `/endpoints` without a `data` wrapper, include `supported_parameters: { input_references: { type: 'range', min: 0, max: 10 } }` on reference-capable test models (`tests/scene-images-http.test.mjs:345-352`, `tests/openrouter.test.mjs:4735-4741`), and update cache version assertions/fixtures to `5` (including `tests/http.test.mjs:2565`).
- `tests/scene-image-service.test.mjs`: breaking tests proving `renderImage` rejects over-cap cast refs (`4` cast on `google/gemini-2.5-flash-image` max `3`) and over-cap cast + previous shot (`3` cast + `1` previous on max `3`) with `400` naming the model's max, while allowing `3` cast (or `2` cast + `1` previous), skipping refs with `referencesSkippedReason` on `maxReferenceImages: 0`, and allowing up to `8 + 1` on unknown typed model IDs.
- `tests/ui.test.mjs`:
  - `ModelCatalogView.optionLabel` renders `[Refs 10]`, `[Refs 3]`, `[Text-only]`; text pickers exclude image-only `meta/muse-image-2`.
  - `SceneImageModal`: switching from `meta/muse-image-2` (`10`) with 5 checked cast to `google/gemini-2.5-flash-image` (`3`) unchecks the 2 lowest-ranked cast (from the bottom of `#sortAvailableReferences` order) and displays `Unchecked to fit this model's limit of 3: <names>.`; checking `Use previous shot` drops 1 more cast (`2/2 selected`) and updates the notice; manually toggling a checkbox clears the notice; typing a model ID into `imageModelInput` live-updates cap/checkboxes/notice; `[Text-only]` (`0`) keeps existing behaviour; unknown typed model keeps `8` cap + unverified notice.

**Task 2 verification suites (bounded serial) + browser check:**
`tests/catalog.test.mjs`, `tests/openrouter.test.mjs`, `tests/avatars.test.mjs`, `tests/scene-image-service.test.mjs`, `tests/scene-images-http.test.mjs`, `tests/library-http.test.mjs`, `tests/ui.test.mjs`, `tests/http.test.mjs`, `tests/book-pass.test.mjs`, `tests/stage5-hooks-lorebook-engine.test.mjs`. Plus browser check on scratch copy verifying Scene modal `[Refs N]` badges, reference cap countdown, and previous-shot auto-uncheck notice.

---

## Task 3 (Wave 3) — Provider Moderation Options, Catalog v6, Settings & Modal Notices

### New Backend Enums & Resolver

1. **`src/store/enums/ImageProviderOptionKey.mjs`** (follows `ImageAspectRatio.mjs` verbatim pattern):
   - `Moderation: 'moderation'`, `SafetyTolerance: 'safety_tolerance'`, `AllValues`, `label(value)` -> `'OpenAI image moderation'` / `'Black Forest Labs safety tolerance'`, throws `RangeError` on unknown value.
2. **`src/store/enums/ImageModeration.mjs`**:
   - `Auto: 'auto'`, `Low: 'low'`, `AllValues`, `label(value)` -> `'Auto'` / `'Low'`, throws `RangeError` on unknown value.
3. **`src/store/enums/ImageSafetyTolerance.mjs`**:
   - `Min: 0`, `Max: 6`, `AllValues: Object.freeze([0, 1, 2, 3, 4, 5, 6])`, `label(value)` -> `String(value)` when safe integer in `[Min, Max]`, else throws `RangeError`.
4. **`src/openrouter/ImageProviderOptions.mjs`**:
   - Single static method `resolve(options)` validating `options` is a plain object with only allowed keys `['settings', 'catalogEntry']` (unknown key or non-plain object throws `TypeError`).
   - Returns frozen `{}` when `catalogEntry === null` or `!Array.isArray(catalogEntry.imageProviderOptions)`.
   - Iterates `catalogEntry.imageProviderOptions` (`{ providerSlug, optionKeys }`): maps `moderation -> settings?.imageModeration` and `safety_tolerance -> settings?.imageSafetyTolerance`; ignores `null`/`undefined`; freezes each non-empty slug bucket and freezes the returned map.

### Modify `src/openrouter/ModelCatalog.mjs`

1. Bump `#CacheVersion = 6`.
2. In `#requestProvider(..., { isImageRecord: true })`: parse `endpoints` to collect `imageProviderOptions` — for each endpoint record whose `provider_slug` is a non-empty trimmed string and `allowed_passthrough_parameters` is an array, filter allowed keys to `ImageProviderOptionKey.AllValues`; merge keys per `providerSlug` (preserving order, deduplicated), producing a frozen array of frozen `{ providerSlug, optionKeys: Object.freeze([...]) }`.
3. Attach `imageProviderOptions` to every model entry (`ModelCatalog.#NoProviderOptions` = `Object.freeze([])` for non-image-capable models).
4. In constructor cache hydration (v6): validate `imageProviderOptions` is an array of plain objects `{ providerSlug: non-empty string, optionKeys: array of valid ImageProviderOptionKey values }` (empty array for non-image-capable models); skip malformed entries.

### Modify `src/openrouter/OpenRouterClient.mjs` & `src/openrouter/ReplyLog.mjs`

1. **`OpenRouterClient.mjs`:**
   - Add `'providerOptions'` to `GenerateImageAllowedKeys`.
   - Validate `providerOptions` (default `{}`): must be a plain object (prototype `Object.prototype` or `null`, no symbols); each key must be a non-empty single-line string (provider slug); each value must be a plain object (no symbols) validated via `#assertAllowedObjectKeys` against `ImageProviderOptionKey.AllValues` whose values are non-empty single-line strings or finite numbers — anything else throws `TypeError` (matching Spec Section 7.4).
   - When normalized `providerOptions` has at least one slug with at least one key, set `payload.provider = { options: normalizedProviderOptions }` and `logPayload.provider = { options: normalizedProviderOptions }`. Omit `provider` when empty. Update `generateImage` JSDoc.
   - In `#logReply` (`:1827-1899`): pass `providerOptions: prepared.payload.provider?.options ?? null` to `this.#replyLog.append(...)` (null on every call without `provider.options`).
2. **`ReplyLog.mjs` (`:163-218`):**
   - `append`: destructure `providerOptions = null` and write `providerOptions` onto the `call` record (keeping `SchemaVersion: 1`, matching how `reasoning`/`reasoningTokens`/`provider` were added). Update `append` JSDoc (`:163`).

### Modify `src/store/SqliteStore.mjs` & `src/http/Router.mjs` & `src/engine/SceneImageService.mjs`

1. **`SqliteStore.mjs`:**
   - Add `ImageModerationKey: 'imageModeration'`, `ImageSafetyToleranceKey: 'imageSafetyTolerance'`, and typed error messages to `SqliteStore.Settings`.
   - `getSettings()` (`:1243-1276`): default `imageModeration: null`, `imageSafetyTolerance: null`; update JSDoc on `getSettings()` and `updateSettings()`.
   - `updateSettings(patch)` (`:1283-1450`): add both keys to `allowedKeys`.
     - `imageModeration`: `null` or `typeof === 'string'` (else `TypeError`), must be in `ImageModeration.AllValues` (else `RangeError`); push update only when `patchValue !== current.imageModeration`.
     - `imageSafetyTolerance`: `null` or `typeof === 'number'` (else `TypeError`), must be `Number.isInteger(patchValue)` in `[ImageSafetyTolerance.Min, ImageSafetyTolerance.Max]` (else `RangeError`); push update only when `patchValue !== current.imageSafetyTolerance`.
2. **`Router.mjs`:**
   - Add `SqliteStore.Settings.ImageModerationKey` and `SqliteStore.Settings.ImageSafetyToleranceKey` to `#SettingsAllowedKeys` (`:60-78`).
   - In `PUT /api/settings` (`:1636-1650`): validate `body.imageModeration` and `body.imageSafetyTolerance` before `updateSettings`, throwing `400` HTTP error on invalid type or out-of-range value.
   - In `#generateAvatarWithClient` (`:6054-6069`): resolve `providerOptions = ImageProviderOptions.resolve({ settings: this.#store.getSettings(), catalogEntry })` and pass `providerOptions` to `this.#client.generateImage(...)`.
3. **`SceneImageService.mjs`:**
   - In `renderImage` (`:1278-1295`): resolve `providerOptions = ImageProviderOptions.resolve({ settings: this.#store.getSettings(), catalogEntry })` and pass `providerOptions` to `this.#client.generateImage(...)`.

### Frontend (`public/components/`)

1. **New `public/components/ImageProviderOptionView.mjs`** (browser ES module, zero `src/` imports):
   - Exports frozen `ImageProviderOptionView` with `ModerationKey: 'moderation'`, `SafetyToleranceKey: 'safety_tolerance'`, `DefaultOptionValue: ''`, `DefaultOptionLabel: 'Provider default'`, `ModerationLabel: 'OpenAI image moderation'`, `SafetyToleranceLabel: 'Black Forest Labs safety tolerance'`, `HelperText: 'Sent only to models that accept it. The scene and avatar windows show when it is sent.'`, `ModerationOptions`, `SafetyToleranceOptions`, and `formatSentNotice({ catalog, modelId, settings })` returning e.g. `'OpenAI image moderation sent: Low'` or `'Black Forest Labs safety tolerance sent: 5'` (deduplicating active `optionKey`s across multiple provider slugs such as `black-forest-labs` + `black-forest-labs/us-3` before formatting, joining distinct keys with `' · '`, or `''` when none apply).
2. **`public/components/InspectorDrawer.mjs`** (`:1292`, `:7053-7151`, `:7371-7386`, `:7908-7915`):
   - Add `imageModeration: ''` and `imageSafetyTolerance: ''` to `#settingsData.draft`.
   - Hydrate safely in `#hydrateGlobalNonModelDraft`: `typeof settings.imageModeration === 'string' ? settings.imageModeration : ''` and `Number.isInteger(settings.imageSafetyTolerance) ? String(settings.imageSafetyTolerance) : ''` (never `'undefined'` on partial settings fixtures).
   - Render the two `<select>` controls (`#settings-image-moderation`, `#settings-image-safety-tolerance`) plus helper text inside `avatarSection` (Image Generation) below the scene image model picker, using `ImageProviderOptionView` constants and existing `.field-control` / `.field-hint` CSS classes (`public/styles.css:2658`; no inline styles, no raw colours, single-column phone-first). Both `<select>` `change` handlers set `this.#settingsData.nonModelDraftDirty = true` so background `setSettings` refreshes never wipe unsaved edits.
   - Map `'' -> null` (and `draft.imageSafetyTolerance === '' ? null : Number(draft.imageSafetyTolerance)`) in `globalNonModelPatch`.
3. **`public/components/SceneImageModal.mjs`** (`:1522-1596`, `:1660-1666`):
   - Render `<p id="scene-image-provider-options-notice" class="scene-image-capability-notice">` directly under `capabilityNotice`, synced via `ImageProviderOptionView.formatSentNotice({ catalog: state.catalog, modelId: state.selectedImageModel, settings: state.settings })` on initial render, `imageModelSelect` change, `imageModelInput` input, `setCatalog`, and `setSettings`.
4. **`public/components/AvatarEditorModal.mjs`** (`:1295-1319`, `:1383-1388`):
   - Render `<p id="avatar-provider-options-notice" class="item-meta">` (`AvatarEditorModal.#Class.Meta`, `public/styles.css:2307`) under `modelInput` inside `modelGroup`, synced via `ImageProviderOptionView.formatSentNotice({ catalog: state.catalog, modelId: state.selectedModel, settings: state.settings })` on render, `modelSelect` change, `modelInput` input, `setCatalog`, and `setSettings`.

### Tests (Task 3)

- New **`tests/image-provider-options.test.mjs`**:
  - Tests all 3 enums (`ImageProviderOptionKey`, `ImageModeration`, `ImageSafetyTolerance`: values, `label()`, `RangeError` on unknown/out-of-range).
  - Tests `ImageProviderOptions.resolve`: `openai/gpt-image-2` with `imageModeration: 'low'` -> `{ openai: { moderation: 'low' } }`; `black-forest-labs/flux.2-pro` with `imageSafetyTolerance: 5` -> `{ 'black-forest-labs': { safety_tolerance: 5 } }`; dual-slug BFL (`black-forest-labs/us-3`); `meta/muse-image-2` (`imageProviderOptions: []`) -> `{}`; `catalogEntry: null` -> `{}`; `null` settings -> `{}`; unknown option keys -> `TypeError`; returned object & inner objects frozen.
- **`tests/store.test.mjs`**: update exact `getSettings()` expectation (`:184`) with `imageModeration: null, imageSafetyTolerance: null`; add `updateSettings` tests for valid values, `null` reset, no-op `local_change_seq`, `TypeError` on wrong types (`'5'`, `123`), `RangeError` on invalid enum / `-1` / `7` / `2.5`.
- **`tests/catalog.test.mjs`**: update `buildCacheFile()` (`:137-159`) to `version: 6` + `imageProviderOptions: []`; test v6 `imageProviderOptions` extraction (real `openai/gpt-image-2`, `black-forest-labs/flux.2-pro`, `black-forest-labs/flux.2-klein-4b` mixed 2-endpoint record, `meta/muse-image-2`), v5 cache invalidation, v6 cache persistence + hydration, malformed cached `imageProviderOptions` skipped.
- **`tests/openrouter.test.mjs` & `tests/reply-log.test.mjs`**: test `providerOptions` serialization (`provider.options` in wire payload and `providerOptions` on the written `ReplyLog` record, `null` when absent), omission when empty, `TypeError` on unknown inner keys / bad slug / non-plain object / invalid value types; update cache version assertion to `6`.
- **`tests/avatars.test.mjs`, `tests/scene-image-service.test.mjs`, `tests/scene-images-http.test.mjs`, `tests/library-http.test.mjs`**: verify `providerOptions` flows from `settings` + `catalogEntry` to `generateImage` for OpenAI/BFL models and stays `{}` for `meta/muse-image-2` and unknown typed models; update cache version assertions to `6`.
- **`tests/http.test.mjs`**: update cache fixture at `:2565` to `version: 6`; test `GET`/`PUT /api/settings` accepts valid `imageModeration` / `imageSafetyTolerance` and `null`, returns `400` on invalid values/types.
- **`tests/ui.test.mjs`**:
  - `InspectorDrawer` renders both selects with `Provider default`, hydrates saved values (and safely handles partial fixtures omitting the new keys), marks `nonModelDraftDirty` on change, and submits `imageModeration` / `imageSafetyTolerance` (`null` for default, `'low'` / `5` when selected).
  - `SceneImageModal` and `AvatarEditorModal` display `"OpenAI image moderation sent: Low"` / `"Black Forest Labs safety tolerance sent: 5"` (deduplicated once even on dual-slug BFL models) only when the selected catalog model accepts the option and the setting is non-null, updating live on model change and hiding for `meta/muse-image-2` or unknown typed IDs.

**Task 3 verification suites (bounded serial) + browser check:**
`tests/image-provider-options.test.mjs`, `tests/store.test.mjs`, `tests/reply-log.test.mjs`, `tests/reply-log-reader.test.mjs`, `tests/catalog.test.mjs`, `tests/openrouter.test.mjs`, `tests/avatars.test.mjs`, `tests/scene-image-service.test.mjs`, `tests/scene-images-http.test.mjs`, `tests/library-http.test.mjs`, `tests/http.test.mjs`, `tests/ui.test.mjs`, `tests/library-ui.test.mjs`, `tests/book-pass.test.mjs`, `tests/stage5-hooks-lorebook-engine.test.mjs`. Plus browser check on scratch copy verifying Settings -> Image Generation selects save/reload and Scene/Avatar modal "sent" notices toggle live across OpenAI, BFL, and Meta models.

---

## Attack List (Handed to Implementers & Reviewers on Every Task)

1. Legacy `modalities` passed to `generateImage` is silently ignored instead of throwing `TypeError`. (Task 1)
2. `n: 1`, `stream`, `response_format`, `resolution`, or `size` leaks into `POST /api/v1/images`. (Task 1)
3. Raw `b64_json` bytes or API keys reach `ReplyLog` or thrown errors on either 2xx or non-2xx responses. (Task 1)
4. Missing `media_type` on a valid PNG/WebP response fails unnecessarily, or `image/svg+xml` sneaks past `AvatarImage.decodeAndValidate`. (Task 1)
5. `X-Provider-Name` header is dropped on non-2xx error responses or crashes when `response.headers` is a plain mock without `.get()`. (Task 1)
6. Edit-only (`recraft/remove-background`, `krea/k3-edit`, `recraft/recraft-v4-styles*`) or SVG-only (`recraft/recraft-v4-vector`) models leak into image pickers OR into text pickers (`excludeImageOnly: true`). (Task 2)
7. Dual-endpoint model whose `/images/.../endpoints` check is Unserved stays `supportsImageOutput: true` after cache reload (hydration recomputing from `outputModalities`). (Task 2)
8. Partial refresh writes text models with zero image models when `/images/models` fails. (Task 2)
9. Checking `Use previous shot` at cap or switching to a lower-cap model leaves `selectedRefIds` above cap, drops higher-priority cast instead of bottom-of-order, or steals caret focus while typing in `imageModelInput`. (Task 2)
10. Direct API call with more references than `catalogEntry.maxReferenceImages` silently trims or succeeds instead of returning `400`. (Task 2)
11. `provider.options` is sent for an unknown typed model ID, a model whose endpoint does not allow the key, or when settings are `null` (`Provider default`). (Task 3)
12. `imageSafetyTolerance` accepts floats (`2.5`), strings (`"5"`), booleans, `-1`, or `7` in `SqliteStore` or `PUT /api/settings`, or bumps `local_change_seq` on a no-op write. (Task 3)
13. Browser code under `public/` imports from `../../src/` (breaks static serving). (Task 3)
