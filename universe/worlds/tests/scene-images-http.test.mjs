import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { WorldsApi } from '../public/api.mjs';
import { WorldsConfig } from '../src/config.mjs';
import { TurnEngine } from '../src/engine/TurnEngine.mjs';
import { RateLimiter } from '../src/http/RateLimiter.mjs';
import { Router } from '../src/http/Router.mjs';
import { ModelAvailabilityService } from '../src/openrouter/ModelAvailabilityService.mjs';
import { ModelCatalog } from '../src/openrouter/ModelCatalog.mjs';
import { OpenRouterClient } from '../src/openrouter/OpenRouterClient.mjs';
import { ScribeService } from '../src/scribe/ScribeService.mjs';
import { WorldsServer } from '../src/server.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { AvatarToken } from '../src/store/enums/AvatarToken.mjs';
import { CampaignType } from '../src/store/enums/CampaignType.mjs';
import { CharacterTier } from '../src/store/enums/CharacterTier.mjs';
import { ImageAspectRatio } from '../src/store/enums/ImageAspectRatio.mjs';
import { SceneStyle } from '../src/store/enums/SceneStyle.mjs';
import { SceneType } from '../src/store/enums/SceneType.mjs';
import { SpeakerType } from '../src/store/enums/SpeakerType.mjs';
import { TurnMode } from '../src/store/enums/TurnMode.mjs';
import { VisualStylePreset } from '../src/store/enums/VisualStylePreset.mjs';
import { createFakeModelCatalog } from './support/createFakeModelCatalog.mjs';

const HttpSuite = Object.freeze({
  TempPrefix: 'worlds-scene-images-http-',
  CacheFileName: 'models-cache.json',
  CatalogUrl: 'https://openrouter.ai/api/v1/models',
  ImagesCatalogUrl: 'https://openrouter.ai/api/v1/images/models',
  ImageEndpointsPrefix: 'https://openrouter.ai/api/v1/images/models/',
  RangeType: 'range',
  MaxRefsTen: 10,
  StringType: 'string',
  MemoryDb: ':memory:',
  PublicDir: path.resolve(import.meta.dirname, '..', 'public'),
  Base64: 'base64',
  EmptyText: '',
  FillerChar: 'A',
  Zero: 0,
  One: 1,
  Two: 2,
  Four: 4,
  NoOdds: 0,
  PortZero: 0,
  LoopbackHost: '127.0.0.1',
  HttpPrefix: 'http://',
  Colon: ':',
  CsrfToken: 'test-csrf-scene-images',
  ApiKey: 'sk-test-scene-images-http-999',
  MethodGet: 'GET',
  MethodPost: 'POST',
  MethodPut: 'PUT',
  MethodPatch: 'PATCH',
  MethodDelete: 'DELETE',
  HeaderOrigin: 'Origin',
  HeaderCsrf: 'X-Worlds-CSRF',
  HeaderContentTypeRequest: 'Content-Type',
  HeaderContentType: 'content-type',
  HeaderCacheControl: 'cache-control',
  HeaderETag: 'etag',
  HeaderIfNoneMatch: 'If-None-Match',
  HeaderCsp: 'content-security-policy',
  ContentTypeJson: 'application/json',
  ContentTypeSse: 'text/event-stream',
  ExpectedCsp: "default-src 'self'; img-src 'self' blob: data:; frame-ancestors 'none'; form-action 'none'",
  ExpectedImmutableCache: 'private, max-age=31536000, immutable',
  ExpectedNoStoreCache: 'no-store',
  StatusOk: 200,
  StatusCreated: 201,
  StatusNotModified: 304,
  StatusBadRequest: 400,
  StatusNotFound: 404,
  StatusMethodNotAllowed: 405,
  StatusPayloadTooLarge: 413,
  StatusUnprocessable: 422,
  StatusTooManyRequests: 429,
  StatusBadGateway: 502,
  StatusServiceUnavailable: 503,
  FinishStop: 'stop',
  PromptTokens: 45,
  CompletionTokens: 20,
  CostUsd: 0.0006,
  ContextLength: 16384,
  OversizedBodyChars: 830 * 1024,
  LlmRateLimitTwo: 2,
  ApiRateLimitHigh: 200,
  RateWindowMs: 60_000,
  MimeWebp: 'image/webp',
  MimePng: 'image/png',
  ImagesUrlSuffix: '/images',
  ModalitiesKey: 'modalities',
  CountKey: 'n',
  CreatedTimestamp: 1748372400,
  WebpHeaderBytes: Object.freeze([
    0x52, 0x49, 0x46, 0x46,
    0x24, 0x00, 0x00, 0x00,
    0x57, 0x45, 0x42, 0x50,
    0x56, 0x50, 0x38, 0x20,
  ]),
  PngHeaderBytes: Object.freeze([
    0x89, 0x50, 0x4e, 0x47,
    0x0d, 0x0a, 0x1a, 0x0a,
    0x00, 0x00, 0x00, 0x0d,
  ]),
  Models: Object.freeze({
    Director: 'openai/gpt-4.1-mini',
    Composer: 'openai/gpt-4.1',
    Main: 'openai/gpt-4.1',
    Recurring: 'openai/gpt-4.1-mini',
    Scribe: 'openai/gpt-4.1-mini',
    Pedant: 'openai/gpt-4.1-mini',
    Muse: 'google/gemini-2.5-flash',
    BrainRound: 'openai/gpt-4.1-mini',
    SceneImage: 'google/gemini-2.5-flash-image-preview',
    SceneImageAlt: 'openai/gpt-image-1',
  }),
  InvalidModelId: 'bad model id',
  ControlCharModelId: 'openai/gpt-image-1\n',
  ModalityText: 'text',
  ModalityImage: 'image',
  ProviderName: 'primary',
  CampaignTitle: 'Harbor of Glass',
  SoloCampaignTitle: 'Solo Harbor',
  WizardCampaignTitle: 'Wizard Harbor',
  CampaignPremise: 'Foggy stone pier where smugglers trade sealed manifests.',
  StyleNotes: 'Taut noir.',
  CustomStyleInitial: 'warm amber glass wash',
  CustomStyleUpdated: 'deep charcoal rain mist',
  Location: 'North Customs Quay',
  TimeLabel: 'Evening',
  PlayerSlug: 'rowan',
  PlayerName: 'Rowan',
  MirraSlug: 'mirra',
  MirraName: 'Mirra',
  TurnTextPlayer: 'I open the iron customs ledger.',
  TurnTextAssistant: 'Rain drums against the glass skylight.',
  SoloPlayInput: 'I check the lantern latch near the pier steps.',
  EnsemblePlayInput: 'I ask Mirra about the harbor key.',
  NarratorReply: 'A harbor bell tolls through the wet fog.',
  UserFocusInitial: 'Close-up on Mirra by the lamp.',
  UserFocusUpdated: 'Wider shot showing the stone pier.',
  PromptInitial: 'Mirra leans over the wet customs ledger beside an amber oil lamp.',
  PromptUpdated: 'Wide shot of the stone customs hall with wet windows and green glass lamps.',
  WidthInitial: 1280,
  HeightInitial: 720,
  WidthUpdated: 1024,
  HeightUpdated: 768,
  ValidDraftXml: [
    '<depicted_characters>Mirra, Rowan</depicted_characters>',
    '<camera>Medium two-shot from across the wooden customs table.</camera>',
    '<subjects>Mirra leans forward beneath the lamp while Rowan opens the iron ledger.</subjects>',
    '<setting>Stone customs quay house with arched rain-streaked windows.</setting>',
    '<lighting>Warm amber lamp pool against cool blue evening mist.</lighting>',
  ].join('\n'),
  RefusalText: 'Blocked by safety filter.',
  BogusId: 'nonexistent-scene-image',
  BogusFieldValue: 'unexpected',
  BadSceneNumberQuery: '0',
  BadQueryParamValue: '1',
  UnknownParamQueryPrefix: '?unknownParam=',
  SceneNumberQueryPrefix: '?sceneNumber=',
  Slash: '/',
  SceneImageSentinelPrompt: 'SENTINEL_SCENE_IMAGE_PROMPT_ISOLATION_777',
  SceneImageSentinelFocus: 'SENTINEL_SCENE_IMAGE_FOCUS_888',
  SceneImagesPathFragment: '/scene-images/',
  SceneImagePathPrefix: '/api/campaigns/',
  SceneImagePathSegment: '/scene-images',
  DraftPathSuffix: '/scene-images/draft',
  RenderPathSuffix: '/scene-images/render',
  SettingsPath: '/api/settings',
  CampaignsPath: '/api/campaigns',
  FromWizardPath: '/api/campaigns/from-wizard',
  TurnsPathSuffix: '/turns',
  SsePrefix: 'data: ',
  SseSuffix: '\n\n',
  SseDone: 'data: [DONE]\n\n',
  EnsembleDirectorXml: [
    '<scene changed="no">North Customs Quay | day 1 | Evening | public</scene>',
    '<situation>Foggy stone pier where smugglers trade sealed manifests.</situation>',
    '<pacing>focused_one</pacing>',
    '<narrator>A harbor bell tolls through the wet fog.</narrator>',
    '<direction to="mirra" reacting="player">Respond to Rowan.</direction>',
    `<style>${SceneStyle.Tension}</style>`,
  ].join('\n'),
  SoloDirectorXml: [
    '<scene changed="no">North Customs Quay | day 1 | Evening | public</scene>',
    '<situation>Foggy stone pier where smugglers trade sealed manifests.</situation>',
    '<narrator>A harbor bell tolls through the wet fog.</narrator>',
    `<style>${SceneStyle.Tension}</style>`,
  ].join('\n'),
  MirraMindXml: '<thoughts>Watch the customs door.</thoughts><reply>"Keep your voice down," Mirra whispers.</reply><next>rowan</next>',
  LogScopeHttpError: 'http.error',
});

/**
 * @param {ReadonlyArray<number>} bytes
 * @returns {string}
 */
function toBase64(bytes) {
  return Buffer.from(bytes).toString(HttpSuite.Base64);
}

/**
 * @param {string} text
 * @returns {Response}
 */
function jsonCompletionResponse(text) {
  return new Response(
    JSON.stringify({
      choices: [{ message: { content: text }, finish_reason: HttpSuite.FinishStop }],
      usage: {
        prompt_tokens: HttpSuite.PromptTokens,
        completion_tokens: HttpSuite.CompletionTokens,
        cost: HttpSuite.CostUsd,
      },
    }),
    {
      status: HttpSuite.StatusOk,
      headers: { [HttpSuite.HeaderContentType]: HttpSuite.ContentTypeJson },
    },
  );
}

/**
 * @param {string} mimeType
 * @param {ReadonlyArray<number>} bytes
 * @returns {Response}
 */
function imageCompletionResponse(mimeType, bytes) {
  return new Response(
    JSON.stringify({
      created: HttpSuite.CreatedTimestamp,
      data: [{ b64_json: toBase64(bytes), media_type: mimeType }],
      usage: {
        prompt_tokens: HttpSuite.PromptTokens,
        completion_tokens: HttpSuite.CompletionTokens,
        cost: HttpSuite.CostUsd,
      },
    }),
    {
      status: HttpSuite.StatusOk,
      headers: { [HttpSuite.HeaderContentType]: HttpSuite.ContentTypeJson },
    },
  );
}

/**
 * @param {string} text
 * @returns {Response}
 */
function sseCompletionResponse(text) {
  const encoder = new TextEncoder();
  const payload = `${HttpSuite.SsePrefix}${JSON.stringify({
    choices: [{ delta: { content: text }, finish_reason: HttpSuite.FinishStop }],
    usage: {
      prompt_tokens: HttpSuite.PromptTokens,
      completion_tokens: HttpSuite.CompletionTokens,
      cost: HttpSuite.CostUsd,
    },
  })}${HttpSuite.SseSuffix}${HttpSuite.SseDone}`;
  const stream = new ReadableStream({
    /**
     * @param {ReadableStreamDefaultController<Uint8Array>} controller
     * @returns {void}
     */
    start(controller) {
      controller.enqueue(encoder.encode(payload));
      controller.close();
    },
  });
  return new Response(stream, {
    status: HttpSuite.StatusOk,
    headers: { [HttpSuite.HeaderContentType]: HttpSuite.ContentTypeSse },
  });
}

/**
 * @param {import('node:test').TestContext} testContext
 * @returns {{tempDir: string, config: object}}
 * @throws {Error}
 */
function createTempConfig(testContext) {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), HttpSuite.TempPrefix));
  testContext.after(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });
  const baseConfig = WorldsConfig.load({
    rootDir: tempDir,
    env: {
      WORLDS_LOCAL_DIR: tempDir,
      OPENROUTER_API_KEY: HttpSuite.ApiKey,
    },
  });
  const config = Object.freeze({ ...baseConfig, port: HttpSuite.PortZero });
  return { tempDir, config };
}

/**
 * @param {{tempDir: string, config: object, store: SqliteStore, responses: Array<() => Response>, rateLimiter?: RateLimiter, serverLog?: object | null}} options
 * @returns {Promise<{server: WorldsServer, baseUrl: string, api: WorldsApi, openRouterCalls: Array<object>, catalogRequests: Array<string>}>}
 * @throws {Error}
 */
async function startTestServer({
  tempDir,
  config,
  store,
  responses,
  rateLimiter = new RateLimiter({
    apiLimit: HttpSuite.ApiRateLimitHigh,
    llmLimit: HttpSuite.ApiRateLimitHigh,
    windowMs: HttpSuite.RateWindowMs,
  }),
  serverLog = null,
}) {
  const queue = [...responses];
  const openRouterCalls = [];
  const catalogRequests = [];

  const catalog = new ModelCatalog({
    cachePath: path.join(tempDir, HttpSuite.CacheFileName),
    /**
     * @param {string} requestUrl
     * @returns {Promise<Response>}
     */
    fetchImpl: async (requestUrl) => {
      catalogRequests.push(requestUrl);
      if (requestUrl === HttpSuite.CatalogUrl) {
        return new Response(
          JSON.stringify({
            data: [
              {
                id: HttpSuite.Models.Muse,
                name: HttpSuite.Models.Muse,
                context_length: HttpSuite.ContextLength,
                architecture: {
                  output_modalities: [HttpSuite.ModalityText],
                  input_modalities: [HttpSuite.ModalityText],
                },
              },
              {
                id: HttpSuite.Models.SceneImage,
                name: HttpSuite.Models.SceneImage,
                context_length: HttpSuite.ContextLength,
                architecture: {
                  output_modalities: [HttpSuite.ModalityImage, HttpSuite.ModalityText],
                  input_modalities: [HttpSuite.ModalityText, HttpSuite.ModalityImage],
                },
              },
            ],
          }),
          {
            status: HttpSuite.StatusOk,
            headers: { [HttpSuite.HeaderContentType]: HttpSuite.ContentTypeJson },
          },
        );
      }
      if (requestUrl === HttpSuite.ImagesCatalogUrl) {
        return new Response(
          JSON.stringify({
            data: [
              {
                id: HttpSuite.Models.SceneImage,
                name: HttpSuite.Models.SceneImage,
                architecture: {
                  output_modalities: [HttpSuite.ModalityImage, HttpSuite.ModalityText],
                  input_modalities: [HttpSuite.ModalityText, HttpSuite.ModalityImage],
                },
                supported_parameters: {
                  input_references: { type: HttpSuite.RangeType, min: HttpSuite.Zero, max: HttpSuite.MaxRefsTen },
                },
              },
            ],
          }),
          {
            status: HttpSuite.StatusOk,
            headers: { [HttpSuite.HeaderContentType]: HttpSuite.ContentTypeJson },
          },
        );
      }
      if (requestUrl.startsWith(HttpSuite.ImageEndpointsPrefix)) {
        return new Response(
          JSON.stringify({
            endpoints: [{ provider_slug: HttpSuite.ProviderName }],
          }),
          {
            status: HttpSuite.StatusOk,
            headers: { [HttpSuite.HeaderContentType]: HttpSuite.ContentTypeJson },
          },
        );
      }
      return new Response(
        JSON.stringify({
          data: {
            endpoints: [{ name: HttpSuite.ProviderName }],
          },
        }),
        {
          status: HttpSuite.StatusOk,
          headers: { [HttpSuite.HeaderContentType]: HttpSuite.ContentTypeJson },
        },
      );
    },
  });
  await catalog.listModels({ refresh: true });

  const client = new OpenRouterClient({
    apiKeyProvider: () => WorldsConfig.resolveApiKey(config).key,
    onSpend: (spendDto) => {
      store.recordSpend(spendDto);
    },
    retryOptions: { delaysMs: [] },
    /**
     * @param {string} requestUrl
     * @param {{body: string}} init
     * @returns {Promise<Response>}
     * @throws {Error}
     */
    fetchImpl: async (requestUrl, init) => {
      openRouterCalls.push({ url: requestUrl, body: JSON.parse(init.body) });
      const nextFactory = queue.shift();
      if (nextFactory === undefined) {
        throw new Error(`Unexpected OpenRouter request to ${requestUrl}`);
      }
      return nextFactory();
    },
  });

  const server = await WorldsServer.create({
    config,
    store,
    client,
    modelCatalog: catalog,
    publicDir: HttpSuite.PublicDir,
    csrfToken: HttpSuite.CsrfToken,
    rateLimiter,
    serverLog,
  });
  const started = await server.start();
  const api = new WorldsApi({
    baseUrl: started.url,
    csrfToken: started.csrfToken,
    /**
     * @param {string} url
     * @param {RequestInit} [init]
     * @returns {Promise<Response>}
     */
    fetchImpl: (url, init = {}) => {
      const headers = {
        ...(init.headers ?? {}),
        [HttpSuite.HeaderOrigin]: started.url,
      };
      return fetch(url, { ...init, headers });
    },
  });

  return { server, baseUrl: started.url, api, openRouterCalls, catalogRequests };
}

/**
 * @param {string} baseUrl
 * @param {string} routePath
 * @param {{method?: string, body?: unknown, rawBody?: string, headers?: Record<string, string>}} [options]
 * @returns {Promise<Response>}
 */
async function rawRequest(baseUrl, routePath, { method = HttpSuite.MethodGet, body, rawBody, headers = {} } = {}) {
  const requestHeaders = {
    [HttpSuite.HeaderOrigin]: baseUrl,
    ...headers,
  };
  if (method !== HttpSuite.MethodGet) {
    requestHeaders[HttpSuite.HeaderCsrf] = HttpSuite.CsrfToken;
  }
  let payload;
  if (rawBody !== undefined) {
    requestHeaders[HttpSuite.HeaderContentTypeRequest] = HttpSuite.ContentTypeJson;
    payload = rawBody;
  } else if (body !== undefined) {
    requestHeaders[HttpSuite.HeaderContentTypeRequest] = HttpSuite.ContentTypeJson;
    payload = JSON.stringify(body);
  }
  return await fetch(`${baseUrl}${routePath}`, {
    method,
    headers: requestHeaders,
    body: payload,
  });
}

describe('Scene images HTTP API & WorldsApi round-trip', () => {
  it('supports draft, render, opening/anchored POST, GET turns, GET list, ETag /file 200+304, PUT replace, and DELETE', async (testContext) => {
    const { tempDir, config } = createTempConfig(testContext);
    const store = new SqliteStore(HttpSuite.MemoryDb);
    testContext.after(() => {
      store.close();
    });
    store.updateSettings({
      models: {
        muse: HttpSuite.Models.Muse,
      },
    });
    const campaign = store.createCampaign({
      title: HttpSuite.CampaignTitle,
      premise: HttpSuite.CampaignPremise,
      visualStyle: {
        stylePreset: VisualStylePreset.PainterlyFantasy,
        customStyle: HttpSuite.CustomStyleInitial,
        aspectRatio: ImageAspectRatio.Wide16x9,
      },
    });
    const player = store.createCharacter(campaign.id, {
      slug: HttpSuite.PlayerSlug,
      name: HttpSuite.PlayerName,
      isPlayer: true,
    });
    const mirra = store.createCharacter(campaign.id, {
      slug: HttpSuite.MirraSlug,
      name: HttpSuite.MirraName,
    });
    store.upsertCharacterAvatar(campaign.id, mirra.id, {
      mimeType: HttpSuite.MimeWebp,
      imageBlob: Buffer.from(HttpSuite.WebpHeaderBytes),
    });
    store.updateCampaign(campaign.id, {
      playerCharacterId: player.id,
      sceneState: {
        ...campaign.sceneState,
        presentIds: [player.id, mirra.id],
      },
    });

    const { server, baseUrl, api, openRouterCalls } = await startTestServer({
      tempDir,
      config,
      store,
      responses: [
        () => jsonCompletionResponse(HttpSuite.ValidDraftXml),
        () => imageCompletionResponse(HttpSuite.MimeWebp, HttpSuite.WebpHeaderBytes),
      ],
    });
    testContext.after(async () => {
      await server.stop();
    });

    const drafted = await api.draftSceneImagePrompt(campaign.id, {
      userFocus: HttpSuite.UserFocusInitial,
      safeFraming: true,
    });
    assert.deepEqual(drafted.suggestedReferenceCharacterIds, [mirra.id]);
    assert.equal(drafted.availableReferences.length, HttpSuite.One);

    const rendered = await api.renderSceneImage(campaign.id, {
      prompt: drafted.scenePrompt,
      imageModel: HttpSuite.Models.SceneImage,
      referenceCharacterIds: drafted.suggestedReferenceCharacterIds,
    });
    assert.equal(rendered.mimeType, HttpSuite.MimeWebp);
    assert.deepEqual(rendered.appliedReferenceCharacterIds, [mirra.id]);
    assert.equal(openRouterCalls[HttpSuite.One].url.endsWith(HttpSuite.ImagesUrlSuffix), true);
    assert.equal(Object.hasOwn(openRouterCalls[HttpSuite.One].body, HttpSuite.ModalitiesKey), false);
    assert.equal(Object.hasOwn(openRouterCalls[HttpSuite.One].body, HttpSuite.CountKey), false);

    const openingCreated = await api.createSceneImage(campaign.id, {
      mimeType: rendered.mimeType,
      dataBase64: rendered.dataBase64,
      width: HttpSuite.WidthInitial,
      height: HttpSuite.HeightInitial,
      aspectRatio: ImageAspectRatio.Wide16x9,
      userFocus: HttpSuite.UserFocusInitial,
      prompt: HttpSuite.PromptInitial,
      stylePreset: VisualStylePreset.PainterlyFantasy,
      customStyle: HttpSuite.CustomStyleInitial,
      safeFraming: true,
      model: HttpSuite.Models.SceneImage,
      promptModel: HttpSuite.Models.Muse,
      referenceCharacterIds: [mirra.id],
    });
    assert.equal(openingCreated.sceneImage.turnId, null);

    const zeroTurnResponse = await rawRequest(
      baseUrl,
      `${HttpSuite.SceneImagePathPrefix}${campaign.id}${HttpSuite.TurnsPathSuffix}`,
    );
    assert.equal(zeroTurnResponse.status, HttpSuite.StatusOk);
    const zeroTurnPayload = await zeroTurnResponse.json();
    assert.equal(zeroTurnPayload.openingSceneImages.length, HttpSuite.One);
    assert.equal(zeroTurnPayload.openingSceneImages[HttpSuite.Zero].id, openingCreated.sceneImage.id);

    const refreshedCampaign = store.getCampaign(campaign.id);
    const committed = store.commitTurnPair({
      campaignId: campaign.id,
      userTurn: {
        mode: TurnMode.Normal,
        rawText: HttpSuite.TurnTextPlayer,
        witnessIds: [player.id, mirra.id],
      },
      userBeat: {
        speakerType: SpeakerType.Player,
        characterId: player.id,
        speakerName: player.name,
        text: HttpSuite.TurnTextPlayer,
      },
      assistantTurn: {
        mode: TurnMode.Normal,
        rawText: HttpSuite.TurnTextAssistant,
        witnessIds: [player.id, mirra.id],
      },
      assistantBeats: [
        {
          speakerType: SpeakerType.Narrator,
          characterId: null,
          speakerName: SpeakerType.label(SpeakerType.Narrator),
          text: HttpSuite.TurnTextAssistant,
        },
      ],
      nextSceneState: refreshedCampaign.sceneState,
    });

    const anchoredCreated = await api.createSceneImage(campaign.id, {
      mimeType: HttpSuite.MimeWebp,
      dataBase64: toBase64(HttpSuite.WebpHeaderBytes),
      width: HttpSuite.WidthInitial,
      height: HttpSuite.HeightInitial,
      aspectRatio: ImageAspectRatio.Wide16x9,
      userFocus: HttpSuite.UserFocusInitial,
      prompt: HttpSuite.PromptInitial,
      model: HttpSuite.Models.SceneImage,
      promptModel: HttpSuite.Models.Muse,
      referenceCharacterIds: [mirra.id],
    });
    assert.equal(anchoredCreated.sceneImage.turnId, committed.assistantTurn.id);

    const turnsResponse = await rawRequest(
      baseUrl,
      `${HttpSuite.SceneImagePathPrefix}${campaign.id}${HttpSuite.TurnsPathSuffix}`,
    );
    const turnsPayload = await turnsResponse.json();
    assert.equal(turnsPayload.items[HttpSuite.Zero].sceneImages.length, HttpSuite.One);
    assert.equal(turnsPayload.items[HttpSuite.Zero].sceneImages[HttpSuite.Zero].id, anchoredCreated.sceneImage.id);
    assert.equal(turnsPayload.openingSceneImages.length, HttpSuite.One);

    const listPage = await api.listSceneImages(campaign.id, { limit: HttpSuite.One, sceneNumber: HttpSuite.One });
    assert.equal(listPage.total, HttpSuite.Two);
    assert.equal(listPage.items.length, HttpSuite.One);
    assert.ok(typeof listPage.nextCursor === HttpSuite.StringType);
    const secondPage = await api.listSceneImages(campaign.id, {
      limit: HttpSuite.One,
      beforeId: listPage.nextCursor,
      sceneNumber: HttpSuite.One,
    });
    assert.equal(secondPage.items.length, HttpSuite.One);
    assert.equal(secondPage.nextCursor, null);

    const badQueryRes = await rawRequest(
      baseUrl,
      `${HttpSuite.SceneImagePathPrefix}${campaign.id}${HttpSuite.SceneImagePathSegment}${HttpSuite.UnknownParamQueryPrefix}${HttpSuite.BadQueryParamValue}`,
    );
    assert.equal(badQueryRes.status, HttpSuite.StatusBadRequest);
    const badSceneNumRes = await rawRequest(
      baseUrl,
      `${HttpSuite.SceneImagePathPrefix}${campaign.id}${HttpSuite.SceneImagePathSegment}${HttpSuite.SceneNumberQueryPrefix}${HttpSuite.BadSceneNumberQuery}`,
    );
    assert.equal(badSceneNumRes.status, HttpSuite.StatusBadRequest);

    const versionedPath = api.sceneImageFileUrl(
      campaign.id,
      anchoredCreated.sceneImage.id,
      anchoredCreated.sceneImage.updatedAt,
    );
    const fileRes = await rawRequest(baseUrl, versionedPath);
    assert.equal(fileRes.status, HttpSuite.StatusOk);
    assert.equal(fileRes.headers.get(HttpSuite.HeaderContentType), HttpSuite.MimeWebp);
    assert.equal(fileRes.headers.get(HttpSuite.HeaderCacheControl), HttpSuite.ExpectedImmutableCache);
    assert.equal(fileRes.headers.get(HttpSuite.HeaderCsp), HttpSuite.ExpectedCsp);
    const initialEtag = fileRes.headers.get(HttpSuite.HeaderETag);
    assert.ok(initialEtag !== null && initialEtag.length > HttpSuite.Zero);
    const fileBytes = Buffer.from(await fileRes.arrayBuffer());
    assert.deepEqual(fileBytes, Buffer.from(HttpSuite.WebpHeaderBytes));

    const unversionedPath = api.sceneImageFileUrl(campaign.id, anchoredCreated.sceneImage.id);
    const unversionedRes = await rawRequest(baseUrl, unversionedPath);
    assert.equal(unversionedRes.headers.get(HttpSuite.HeaderCacheControl), HttpSuite.ExpectedNoStoreCache);

    const notModifiedRes = await rawRequest(baseUrl, versionedPath, {
      headers: { [HttpSuite.HeaderIfNoneMatch]: initialEtag },
    });
    assert.equal(notModifiedRes.status, HttpSuite.StatusNotModified);

    const replaced = await api.updateSceneImage(campaign.id, anchoredCreated.sceneImage.id, {
      mimeType: HttpSuite.MimePng,
      dataBase64: toBase64(HttpSuite.PngHeaderBytes),
      width: HttpSuite.WidthUpdated,
      height: HttpSuite.HeightUpdated,
      aspectRatio: ImageAspectRatio.Landscape4x3,
      userFocus: HttpSuite.UserFocusUpdated,
      prompt: HttpSuite.PromptUpdated,
      stylePreset: VisualStylePreset.DarkOil,
      customStyle: HttpSuite.CustomStyleUpdated,
      safeFraming: false,
      model: HttpSuite.Models.SceneImageAlt,
      promptModel: HttpSuite.Models.Muse,
      referenceCharacterIds: [],
      usedPreviousSceneImageId: openingCreated.sceneImage.id,
    });
    assert.equal(replaced.sceneImage.turnId, committed.assistantTurn.id);
    assert.equal(replaced.sceneImage.sceneNumber, HttpSuite.One);
    assert.notEqual(replaced.sceneImage.updatedAt, anchoredCreated.sceneImage.updatedAt);

    const updatedFileRes = await rawRequest(
      baseUrl,
      api.sceneImageFileUrl(campaign.id, replaced.sceneImage.id, replaced.sceneImage.updatedAt),
    );
    assert.equal(updatedFileRes.status, HttpSuite.StatusOk);
    assert.equal(updatedFileRes.headers.get(HttpSuite.HeaderContentType), HttpSuite.MimePng);
    assert.notEqual(updatedFileRes.headers.get(HttpSuite.HeaderETag), initialEtag);

    const deleted = await api.deleteSceneImage(campaign.id, anchoredCreated.sceneImage.id);
    assert.deepEqual(deleted, { deleted: true, id: anchoredCreated.sceneImage.id });

    const missingAfterDelete = await rawRequest(baseUrl, unversionedPath);
    assert.equal(missingAfterDelete.status, HttpSuite.StatusNotFound);

    const secondDeleteRes = await rawRequest(
      baseUrl,
      `${HttpSuite.SceneImagePathPrefix}${campaign.id}${HttpSuite.SceneImagePathSegment}${HttpSuite.Slash}${HttpSuite.BogusId}`,
      { method: HttpSuite.MethodDelete },
    );
    assert.equal(secondDeleteRes.status, HttpSuite.StatusNotFound);

    const wrongMethodRes = await rawRequest(
      baseUrl,
      `${HttpSuite.SceneImagePathPrefix}${campaign.id}${HttpSuite.DraftPathSuffix}`,
      { method: HttpSuite.MethodGet },
    );
    assert.equal(wrongMethodRes.status, HttpSuite.StatusMethodNotAllowed);
  });

  it('returns 422 on image refusal without logging 500, 502 on missing image, 400 on unknown keys, 413 on > 800 KB, and applies LLM rate bucket', async (testContext) => {
    const { tempDir, config } = createTempConfig(testContext);
    const store = new SqliteStore(HttpSuite.MemoryDb);
    testContext.after(() => {
      store.close();
    });
    store.updateSettings({ models: { muse: HttpSuite.Models.Muse } });
    const campaign = store.createCampaign({ title: HttpSuite.CampaignTitle });

    const errorLogs = [];
    const serverLog = {
      /**
       * @returns {void}
       */
      info() {},
      /**
       * @returns {void}
       */
      warn() {},
      /**
       * @param {string} scope
       * @param {object} meta
       * @returns {void}
       */
      error(scope, meta) {
        errorLogs.push({ scope, meta });
      },
    };

    const { server, baseUrl } = await startTestServer({
      tempDir,
      config,
      store,
      serverLog,
      rateLimiter: new RateLimiter({
        apiLimit: HttpSuite.ApiRateLimitHigh,
        llmLimit: HttpSuite.LlmRateLimitTwo,
        windowMs: HttpSuite.RateWindowMs,
      }),
      responses: [
        () => new Response(
          JSON.stringify({
            error: {
              code: HttpSuite.StatusBadRequest,
              message: HttpSuite.RefusalText,
            },
          }),
          {
            status: HttpSuite.StatusBadRequest,
            headers: { [HttpSuite.HeaderContentType]: HttpSuite.ContentTypeJson },
          },
        ),
        () => new Response(
          JSON.stringify({
            created: HttpSuite.CreatedTimestamp,
            data: [],
          }),
          {
            status: HttpSuite.StatusOk,
            headers: { [HttpSuite.HeaderContentType]: HttpSuite.ContentTypeJson },
          },
        ),
      ],
    });
    testContext.after(async () => {
      await server.stop();
    });

    const refusalRes = await rawRequest(
      baseUrl,
      `${HttpSuite.SceneImagePathPrefix}${campaign.id}${HttpSuite.RenderPathSuffix}`,
      {
        method: HttpSuite.MethodPost,
        body: {
          prompt: HttpSuite.PromptInitial,
          imageModel: HttpSuite.Models.SceneImage,
        },
      },
    );
    assert.equal(refusalRes.status, HttpSuite.StatusUnprocessable);
    const refusalPayload = await refusalRes.json();
    assert.equal(refusalPayload.refused, true);
    assert.ok(typeof refusalPayload.error === HttpSuite.StringType && refusalPayload.error.length > HttpSuite.Zero);
    assert.equal(
      errorLogs.some((entry) => entry.scope === HttpSuite.LogScopeHttpError),
      false,
    );

    const missingImageRes = await rawRequest(
      baseUrl,
      `${HttpSuite.SceneImagePathPrefix}${campaign.id}${HttpSuite.RenderPathSuffix}`,
      {
        method: HttpSuite.MethodPost,
        body: {
          prompt: HttpSuite.PromptInitial,
          imageModel: HttpSuite.Models.SceneImage,
        },
      },
    );
    assert.equal(missingImageRes.status, HttpSuite.StatusBadGateway);

    const rateLimitedRes = await rawRequest(
      baseUrl,
      `${HttpSuite.SceneImagePathPrefix}${campaign.id}${HttpSuite.DraftPathSuffix}`,
      { method: HttpSuite.MethodPost, body: {} },
    );
    assert.equal(rateLimitedRes.status, HttpSuite.StatusTooManyRequests);

    const badCreateRes = await rawRequest(
      baseUrl,
      `${HttpSuite.SceneImagePathPrefix}${campaign.id}${HttpSuite.SceneImagePathSegment}`,
      {
        method: HttpSuite.MethodPost,
        body: {
          mimeType: HttpSuite.MimeWebp,
          dataBase64: toBase64(HttpSuite.WebpHeaderBytes),
          prompt: HttpSuite.PromptInitial,
          model: HttpSuite.Models.SceneImage,
          unknownField: HttpSuite.BogusFieldValue,
        },
      },
    );
    assert.equal(badCreateRes.status, HttpSuite.StatusBadRequest);

    const oversizedRes = await rawRequest(
      baseUrl,
      `${HttpSuite.SceneImagePathPrefix}${campaign.id}${HttpSuite.SceneImagePathSegment}`,
      {
        method: HttpSuite.MethodPost,
        rawBody: JSON.stringify({
          mimeType: HttpSuite.MimeWebp,
          dataBase64: HttpSuite.FillerChar.repeat(HttpSuite.OversizedBodyChars),
          prompt: HttpSuite.PromptInitial,
          model: HttpSuite.Models.SceneImage,
        }),
      },
    );
    assert.equal(oversizedRes.status, HttpSuite.StatusPayloadTooLarge);
  });

  it('returns 503 when sceneImageService is null or API key is missing, and validates settings + campaign visualStyle', async (testContext) => {
    const { tempDir, config } = createTempConfig(testContext);
    const store = new SqliteStore(HttpSuite.MemoryDb);
    testContext.after(() => {
      store.close();
    });
    const campaign = store.createCampaign({ title: HttpSuite.CampaignTitle });

    const { catalog } = createFakeModelCatalog({
      modelIds: Object.values(HttpSuite.Models),
    });
    const client = new OpenRouterClient({
      apiKeyProvider: () => HttpSuite.ApiKey,
      fetchImpl: async () => jsonCompletionResponse(HttpSuite.EmptyText),
    });
    const scribeService = new ScribeService({ store, client, modelCatalog: catalog });
    const modelAvailability = new ModelAvailabilityService({ modelCatalog: catalog, store, scribeService });
    const turnEngine = new TurnEngine({ store, client, scribeService, modelCatalog: catalog });
    const stubService = {};
    const stubBrainRound = {
      /**
       * @returns {object}
       */
      plan() {
        return {};
      },
      /**
       * @returns {Promise<object>}
       */
      async run() {
        return {};
      },
      /**
       * @returns {object}
       */
      status() {
        return {};
      },
    };

    const routerWithoutService = new Router({
      config,
      store,
      client,
      scribeService,
      pedantService: stubService,
      museService: stubService,
      brainRoundService: stubBrainRound,
      turnEngine,
      sceneImageService: null,
      publicDir: HttpSuite.PublicDir,
      csrfToken: HttpSuite.CsrfToken,
      port: HttpSuite.PortZero,
      modelCatalog: catalog,
      modelAvailability,
    });
    const bareServer = http.createServer((request, response) => {
      void routerWithoutService.handle(request, response);
    });
    await new Promise((resolve) => {
      bareServer.listen(HttpSuite.PortZero, HttpSuite.LoopbackHost, resolve);
    });
    testContext.after(async () => {
      await new Promise((resolve) => {
        bareServer.close(resolve);
      });
    });
    const barePort = bareServer.address().port;
    routerWithoutService.setPort(barePort);
    const bareBaseUrl = `${HttpSuite.HttpPrefix}${HttpSuite.LoopbackHost}${HttpSuite.Colon}${barePort}`;

    const unavailDraft = await rawRequest(
      bareBaseUrl,
      `${HttpSuite.SceneImagePathPrefix}${campaign.id}${HttpSuite.DraftPathSuffix}`,
      { method: HttpSuite.MethodPost, body: {} },
    );
    assert.equal(unavailDraft.status, HttpSuite.StatusServiceUnavailable);

    const unavailRender = await rawRequest(
      bareBaseUrl,
      `${HttpSuite.SceneImagePathPrefix}${campaign.id}${HttpSuite.RenderPathSuffix}`,
      {
        method: HttpSuite.MethodPost,
        body: { prompt: HttpSuite.PromptInitial, imageModel: HttpSuite.Models.SceneImage },
      },
    );
    assert.equal(unavailRender.status, HttpSuite.StatusServiceUnavailable);

    const badSettingRes = await rawRequest(bareBaseUrl, HttpSuite.SettingsPath, {
      method: HttpSuite.MethodPut,
      body: { sceneImageModel: HttpSuite.InvalidModelId },
    });
    assert.equal(badSettingRes.status, HttpSuite.StatusBadRequest);

    const controlSettingRes = await rawRequest(bareBaseUrl, HttpSuite.SettingsPath, {
      method: HttpSuite.MethodPut,
      body: { sceneImageModel: HttpSuite.ControlCharModelId },
    });
    assert.equal(controlSettingRes.status, HttpSuite.StatusBadRequest);

    const validSettingRes = await rawRequest(bareBaseUrl, HttpSuite.SettingsPath, {
      method: HttpSuite.MethodPut,
      body: { sceneImageModel: HttpSuite.Models.SceneImageAlt },
    });
    assert.equal(validSettingRes.status, HttpSuite.StatusOk);
    const validSettingPayload = await validSettingRes.json();
    assert.equal(validSettingPayload.sceneImageModel, HttpSuite.Models.SceneImageAlt);

    const createRes = await rawRequest(bareBaseUrl, HttpSuite.CampaignsPath, {
      method: HttpSuite.MethodPost,
      body: {
        title: HttpSuite.CampaignTitle,
        visualStyle: {
          stylePreset: VisualStylePreset.Photorealistic,
          customStyle: HttpSuite.CustomStyleInitial,
          aspectRatio: ImageAspectRatio.Wide16x9,
        },
      },
    });
    assert.equal(createRes.status, HttpSuite.StatusCreated);
    const createdStyledCampaign = await createRes.json();
    assert.equal(createdStyledCampaign.visualStyle.stylePreset, VisualStylePreset.Photorealistic);

    const patchRes = await rawRequest(
      bareBaseUrl,
      `${HttpSuite.SceneImagePathPrefix}${campaign.id}`,
      {
        method: HttpSuite.MethodPatch,
        body: {
          visualStyle: {
            stylePreset: VisualStylePreset.DarkOil,
            customStyle: HttpSuite.CustomStyleUpdated,
            aspectRatio: ImageAspectRatio.Portrait3x4,
          },
        },
      },
    );
    assert.equal(patchRes.status, HttpSuite.StatusOk);
    const patchedCampaign = await patchRes.json();
    assert.deepEqual(patchedCampaign.visualStyle, {
      stylePreset: VisualStylePreset.DarkOil,
      customStyle: HttpSuite.CustomStyleUpdated,
      aspectRatio: ImageAspectRatio.Portrait3x4,
    });

    const wizardRes = await rawRequest(bareBaseUrl, HttpSuite.FromWizardPath, {
      method: HttpSuite.MethodPost,
      body: {
        title: HttpSuite.WizardCampaignTitle,
        visualStyle: {
          stylePreset: VisualStylePreset.AnimeCel,
          customStyle: HttpSuite.CustomStyleInitial,
          aspectRatio: ImageAspectRatio.Square1x1,
        },
      },
    });
    assert.equal(wizardRes.status, HttpSuite.StatusCreated);
    const wizardPayload = await wizardRes.json();
    assert.deepEqual(wizardPayload.campaign.visualStyle, {
      stylePreset: VisualStylePreset.AnimeCel,
      customStyle: HttpSuite.CustomStyleInitial,
      aspectRatio: ImageAspectRatio.Square1x1,
    });

    const noKeyBaseConfig = WorldsConfig.load({
      rootDir: tempDir,
      env: {
        WORLDS_LOCAL_DIR: tempDir,
      },
    });
    const noKeyConfig = Object.freeze({ ...noKeyBaseConfig, port: HttpSuite.PortZero });
    const noKeyStarted = await startTestServer({
      tempDir,
      config: noKeyConfig,
      store,
      responses: [],
    });
    testContext.after(async () => {
      await noKeyStarted.server.stop();
    });
    const missingKeyRes = await rawRequest(
      noKeyStarted.baseUrl,
      `${HttpSuite.SceneImagePathPrefix}${campaign.id}${HttpSuite.DraftPathSuffix}`,
      { method: HttpSuite.MethodPost, body: {} },
    );
    assert.equal(missingKeyRes.status, HttpSuite.StatusServiceUnavailable);
  });
});

describe('TurnEngine AI-stage isolation from scene images', () => {
  it('never leaks saved scene image prompts, userFocus, IDs, or URLs into Director, CharacterBrain, or Narrator in Ensemble and Solo play', async () => {
    const store = new SqliteStore(HttpSuite.MemoryDb);
    try {
      store.updateSettings({
        pedantEnabled: false,
        models: {
          director: HttpSuite.Models.Director,
          composer: HttpSuite.Models.Composer,
          main: HttpSuite.Models.Main,
          recurring: HttpSuite.Models.Recurring,
          scribe: HttpSuite.Models.Scribe,
          pedant: HttpSuite.Models.Pedant,
          muse: HttpSuite.Models.Muse,
          brainRound: HttpSuite.Models.BrainRound,
        },
      });

      const ensemble = store.createCampaign({
        campaignType: CampaignType.Ensemble,
        title: HttpSuite.CampaignTitle,
        premise: HttpSuite.CampaignPremise,
        styleNotes: HttpSuite.StyleNotes,
        encounterPublicOdds: HttpSuite.NoOdds,
        encounterPrivateOdds: HttpSuite.NoOdds,
        timeRollOdds: HttpSuite.NoOdds,
        scribeInterval: HttpSuite.NoOdds,
        sceneState: {
          sceneNumber: HttpSuite.One,
          day: HttpSuite.One,
          timeLabel: HttpSuite.TimeLabel,
          location: HttpSuite.Location,
          sceneType: SceneType.Public,
          presentIds: [],
          remoteIds: [],
        },
      });
      const ensemblePlayer = store.createCharacter(ensemble.id, {
        slug: HttpSuite.PlayerSlug,
        name: HttpSuite.PlayerName,
        isPlayer: true,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Slate,
      });
      const mirra = store.createCharacter(ensemble.id, {
        slug: HttpSuite.MirraSlug,
        name: HttpSuite.MirraName,
        isPlayer: false,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Rose,
      });
      store.updateCampaign(ensemble.id, {
        playerCharacterId: ensemblePlayer.id,
        sceneState: {
          ...ensemble.sceneState,
          presentIds: [ensemblePlayer.id, mirra.id],
        },
      });

      const updatedEnsemble = store.getCampaign(ensemble.id);
      const ensembleOpeningTurn = store.commitTurnPair({
        campaignId: ensemble.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: HttpSuite.TurnTextPlayer,
          witnessIds: [ensemblePlayer.id, mirra.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: ensemblePlayer.id,
          speakerName: ensemblePlayer.name,
          text: HttpSuite.TurnTextPlayer,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: HttpSuite.TurnTextAssistant,
          witnessIds: [ensemblePlayer.id, mirra.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: SpeakerType.label(SpeakerType.Narrator),
            text: HttpSuite.TurnTextAssistant,
          },
        ],
        nextSceneState: updatedEnsemble.sceneState,
      });
      const ensembleImage = store.createSceneImage(ensemble.id, {
        mimeType: HttpSuite.MimeWebp,
        dataBase64: toBase64(HttpSuite.WebpHeaderBytes),
        turnId: ensembleOpeningTurn.assistantTurn.id,
        userFocus: HttpSuite.SceneImageSentinelFocus,
        prompt: HttpSuite.SceneImageSentinelPrompt,
        model: HttpSuite.Models.SceneImage,
      });

      const solo = store.createCampaign({
        campaignType: CampaignType.Solo,
        title: HttpSuite.SoloCampaignTitle,
        premise: HttpSuite.CampaignPremise,
        styleNotes: HttpSuite.StyleNotes,
        encounterPublicOdds: HttpSuite.NoOdds,
        encounterPrivateOdds: HttpSuite.NoOdds,
        timeRollOdds: HttpSuite.NoOdds,
        scribeInterval: HttpSuite.NoOdds,
        sceneState: {
          sceneNumber: HttpSuite.One,
          day: HttpSuite.One,
          timeLabel: HttpSuite.TimeLabel,
          location: HttpSuite.Location,
          sceneType: SceneType.Public,
          presentIds: [],
          remoteIds: [],
        },
      });
      const soloPlayer = store.createCharacter(solo.id, {
        slug: HttpSuite.PlayerSlug,
        name: HttpSuite.PlayerName,
        isPlayer: true,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Slate,
      });
      store.updateCampaign(solo.id, {
        playerCharacterId: soloPlayer.id,
      });
      const updatedSolo = store.getCampaign(solo.id);
      const soloOpeningTurn = store.commitTurnPair({
        campaignId: solo.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: HttpSuite.TurnTextPlayer,
          witnessIds: [soloPlayer.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: soloPlayer.id,
          speakerName: soloPlayer.name,
          text: HttpSuite.TurnTextPlayer,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: HttpSuite.TurnTextAssistant,
          witnessIds: [soloPlayer.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: SpeakerType.label(SpeakerType.Narrator),
            text: HttpSuite.TurnTextAssistant,
          },
        ],
        nextSceneState: updatedSolo.sceneState,
      });
      const soloImage = store.createSceneImage(solo.id, {
        mimeType: HttpSuite.MimeWebp,
        dataBase64: toBase64(HttpSuite.WebpHeaderBytes),
        turnId: soloOpeningTurn.assistantTurn.id,
        userFocus: HttpSuite.SceneImageSentinelFocus,
        prompt: HttpSuite.SceneImageSentinelPrompt,
        model: HttpSuite.Models.SceneImage,
      });

      const capturedRequestBodies = [];
      const responseQueue = [
        () => jsonCompletionResponse(HttpSuite.EnsembleDirectorXml),
        () => sseCompletionResponse(HttpSuite.NarratorReply),
        () => sseCompletionResponse(HttpSuite.MirraMindXml),
        () => jsonCompletionResponse(HttpSuite.SoloDirectorXml),
        () => sseCompletionResponse(HttpSuite.NarratorReply),
      ];

      const client = new OpenRouterClient({
        apiKeyProvider: () => HttpSuite.ApiKey,
        retryOptions: { delaysMs: [] },
        /**
         * @param {string} requestUrl
         * @param {{body: string}} init
         * @returns {Promise<Response>}
         * @throws {Error}
         */
        fetchImpl: async (requestUrl, init) => {
          capturedRequestBodies.push(init.body);
          const factory = responseQueue.shift();
          if (factory === undefined) {
            throw new Error(`Unexpected TurnEngine request to ${requestUrl}`);
          }
          return factory();
        },
      });
      const { catalog } = createFakeModelCatalog({ modelIds: Object.values(HttpSuite.Models) });
      const scribeService = new ScribeService({ store, client, modelCatalog: catalog });
      const turnEngine = new TurnEngine({ store, client, scribeService, modelCatalog: catalog });

      await turnEngine.runTurn({
        campaignId: ensemble.id,
        text: HttpSuite.EnsemblePlayInput,
      });
      await turnEngine.awaitBookkeeping(ensemble.id);

      await turnEngine.runTurn({
        campaignId: solo.id,
        text: HttpSuite.SoloPlayInput,
      });
      await turnEngine.awaitBookkeeping(solo.id);

      assert.equal(capturedRequestBodies.length, HttpSuite.Four + HttpSuite.One);
      const forbiddenTokens = [
        HttpSuite.SceneImageSentinelPrompt,
        HttpSuite.SceneImageSentinelFocus,
        ensembleImage.id,
        soloImage.id,
        HttpSuite.SceneImagesPathFragment,
      ];
      for (const serializedBody of capturedRequestBodies) {
        for (const forbiddenToken of forbiddenTokens) {
          assert.equal(
            serializedBody.includes(forbiddenToken),
            false,
            `TurnEngine leaked scene-image token: ${forbiddenToken}`,
          );
        }
      }
    } finally {
      store.close();
    }
  });

  it('passes provider.options on HTTP scene-image render for OpenAI and BFL models and omits provider for Meta and unknown models', async (testContext) => {
    const waveThree = Object.freeze({
      OpenAiModel: 'openai/gpt-image-2',
      BflModel: 'black-forest-labs/flux.2-pro',
      MuseModel: 'meta/muse-image-2',
      UnknownModel: 'custom-vendor/unlisted-scene-v1',
      SlugOpenAi: 'openai',
      SlugBfl: 'black-forest-labs',
      SlugMeta: 'meta',
      KeyModeration: 'moderation',
      KeySafetyTolerance: 'safety_tolerance',
      ModerationLow: 'low',
      ToleranceFive: 5,
      ProviderKey: 'provider',
      Zero: 0,
      One: 1,
      Two: 2,
      Three: 3,
      MaxSixteen: 16,
      MaxEight: 8,
      EncodingBase64: 'base64',
    });
    const { tempDir, config } = createTempConfig(testContext);
    const store = new SqliteStore(HttpSuite.MemoryDb);
    testContext.after(() => store.close());
    const campaign = store.createCampaign({ title: HttpSuite.CampaignTitle });
    const openRouterBodies = [];
    const pngBase64 = Buffer.from(HttpSuite.PngHeaderBytes).toString(waveThree.EncodingBase64);

    const catalog = new ModelCatalog({
      cachePath: path.join(tempDir, HttpSuite.CacheFileName),
      fetchImpl: async (requestUrl) => {
        if (requestUrl === HttpSuite.CatalogUrl) {
          return new Response(JSON.stringify({ data: [] }), {
            status: HttpSuite.StatusOk,
            headers: { [HttpSuite.HeaderContentType]: HttpSuite.ContentTypeJson },
          });
        }
        if (requestUrl === HttpSuite.ImagesCatalogUrl) {
          return new Response(JSON.stringify({
            data: [
              {
                id: waveThree.OpenAiModel,
                architecture: { input_modalities: [HttpSuite.ModalityText, HttpSuite.ModalityImage], output_modalities: [HttpSuite.ModalityImage] },
                supported_parameters: { input_references: { type: HttpSuite.RangeType, min: HttpSuite.Zero, max: waveThree.MaxSixteen } },
              },
              {
                id: waveThree.BflModel,
                architecture: { input_modalities: [HttpSuite.ModalityText, HttpSuite.ModalityImage], output_modalities: [HttpSuite.ModalityImage] },
                supported_parameters: { input_references: { type: HttpSuite.RangeType, min: HttpSuite.Zero, max: waveThree.MaxEight } },
              },
              {
                id: waveThree.MuseModel,
                architecture: { input_modalities: [HttpSuite.ModalityText, HttpSuite.ModalityImage], output_modalities: [HttpSuite.ModalityImage] },
                supported_parameters: { input_references: { type: HttpSuite.RangeType, min: HttpSuite.Zero, max: HttpSuite.MaxRefsTen } },
              },
            ],
          }), {
            status: HttpSuite.StatusOk,
            headers: { [HttpSuite.HeaderContentType]: HttpSuite.ContentTypeJson },
          });
        }
        if (requestUrl.includes(waveThree.OpenAiModel)) {
          return new Response(JSON.stringify({
            id: waveThree.OpenAiModel,
            endpoints: [{ provider_slug: waveThree.SlugOpenAi, allowed_passthrough_parameters: [waveThree.KeyModeration] }],
          }), { status: HttpSuite.StatusOk, headers: { [HttpSuite.HeaderContentType]: HttpSuite.ContentTypeJson } });
        }
        if (requestUrl.includes(waveThree.BflModel)) {
          return new Response(JSON.stringify({
            id: waveThree.BflModel,
            endpoints: [{ provider_slug: waveThree.SlugBfl, allowed_passthrough_parameters: [waveThree.KeySafetyTolerance] }],
          }), { status: HttpSuite.StatusOk, headers: { [HttpSuite.HeaderContentType]: HttpSuite.ContentTypeJson } });
        }
        return new Response(JSON.stringify({
          id: waveThree.MuseModel,
          endpoints: [{ provider_slug: waveThree.SlugMeta, allowed_passthrough_parameters: [] }],
        }), { status: HttpSuite.StatusOk, headers: { [HttpSuite.HeaderContentType]: HttpSuite.ContentTypeJson } });
      },
    });
    await catalog.listModels();

    const client = new OpenRouterClient({
      apiKeyProvider: () => HttpSuite.ApiKey,
      retryOptions: { delaysMs: [] },
      onSpend: (spendDto) => store.recordSpend(spendDto),
      fetchImpl: async (requestUrl, init) => {
        openRouterBodies.push(JSON.parse(init.body));
        return new Response(JSON.stringify({
          created: HttpSuite.CreatedTimestamp,
          data: [{ b64_json: pngBase64, media_type: HttpSuite.MimePng }],
        }), { status: HttpSuite.StatusOk, headers: { [HttpSuite.HeaderContentType]: HttpSuite.ContentTypeJson } });
      },
    });

    const server = await WorldsServer.create({
      config,
      store,
      client,
      modelCatalog: catalog,
      rateLimiter: new RateLimiter({
        apiLimit: HttpSuite.ApiRateLimitHigh,
        llmLimit: HttpSuite.ApiRateLimitHigh,
        windowMs: HttpSuite.RateWindowMs,
      }),
    });
    testContext.after(async () => {
      await server.stop();
    });
    const started = await server.start();
    const baseUrl = started.url;
    const settingsRes = await fetch(`${baseUrl}${HttpSuite.SettingsPath}`, {
      method: HttpSuite.MethodPut,
      headers: {
        [HttpSuite.HeaderContentType]: HttpSuite.ContentTypeJson,
        [HttpSuite.HeaderOrigin]: baseUrl,
        [HttpSuite.HeaderCsrf]: started.csrfToken,
      },
      body: JSON.stringify({
        imageModeration: waveThree.ModerationLow,
        imageSafetyTolerance: waveThree.ToleranceFive,
      }),
    });
    assert.equal(settingsRes.status, HttpSuite.StatusOk);

    const renderPath = `${HttpSuite.SceneImagePathPrefix}${campaign.id}${HttpSuite.RenderPathSuffix}`;
    for (const modelId of [waveThree.OpenAiModel, waveThree.BflModel, waveThree.MuseModel, waveThree.UnknownModel]) {
      const renderRes = await fetch(`${baseUrl}${renderPath}`, {
        method: HttpSuite.MethodPost,
        headers: {
          [HttpSuite.HeaderContentType]: HttpSuite.ContentTypeJson,
          [HttpSuite.HeaderOrigin]: baseUrl,
          [HttpSuite.HeaderCsrf]: started.csrfToken,
        },
        body: JSON.stringify({ prompt: HttpSuite.PromptInitial, imageModel: modelId }),
      });
      assert.equal(renderRes.status, HttpSuite.StatusOk);
    }

    assert.deepEqual(openRouterBodies[waveThree.Zero].provider, {
      options: { [waveThree.SlugOpenAi]: { [waveThree.KeyModeration]: waveThree.ModerationLow } },
    });
    assert.deepEqual(openRouterBodies[waveThree.One].provider, {
      options: { [waveThree.SlugBfl]: { [waveThree.KeySafetyTolerance]: waveThree.ToleranceFive } },
    });
    assert.equal(Object.hasOwn(openRouterBodies[waveThree.Two], waveThree.ProviderKey), false);
    assert.equal(Object.hasOwn(openRouterBodies[waveThree.Three], waveThree.ProviderKey), false);
  });
});
