import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { WorldsApi } from '../public/api.mjs';
import { WorldsConfig } from '../src/config.mjs';
import { RateLimiter } from '../src/http/RateLimiter.mjs';
import { ModelCatalog } from '../src/openrouter/ModelCatalog.mjs';
import { OpenRouterClient } from '../src/openrouter/OpenRouterClient.mjs';
import { WorldsServer } from '../src/server.mjs';
import { AvatarImage } from '../src/store/AvatarImage.mjs';
import { CharacterTemplate } from '../src/store/CharacterTemplate.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { WorldTemplate } from '../src/store/WorldTemplate.mjs';
import { CharacterTemplateRole } from '../src/store/enums/CharacterTemplateRole.mjs';
import { CharacterTier } from '../src/store/enums/CharacterTier.mjs';
import { EntryKind } from '../src/store/enums/EntryKind.mjs';
import { LoreCategory } from '../src/store/enums/LoreCategory.mjs';
import { TemplateVariableType } from '../src/store/enums/TemplateVariableType.mjs';

const LibraryHttpSuite = Object.freeze({
  TempPrefix: 'worlds-library-http-test-',
  LocalDirName: 'local',
  DbFileName: 'worlds.sqlite',
  SecretsFileName: 'secrets.json',
  SyncStateFileName: 'sync-state.json',
  ConflictsDirName: 'conflicts',
  ReplyLogsDir: 'reply-logs',
  ServerLogFileName: 'worlds.log',
  ModelCacheFileName: 'model-cache.json',
  Utf8: 'utf8',
  Base64: 'base64',
  EmptyText: '',
  Space: ' ',
  Zero: 0,
  One: 1,
  Two: 2,
  Six: 6,
  FillByte: 0x42,
  NowMs: 1_780_000_000_000,
  LoopbackOriginPrefix: 'http://127.0.0.1:',
  CatalogUrl: 'https://openrouter.ai/api/v1/models',
  ImagesCatalogUrl: 'https://openrouter.ai/api/v1/images/models',
  ImageEndpointsPrefix: 'https://openrouter.ai/api/v1/images/models/',
  EndpointProviderName: 'primary',
  ApiKeyValue: 'sk-test-library-http-key-001',
  WrongCsrfToken: 'wrong-csrf-token-value',
  ImageOnlyModel: 'provider/image-only',
  MultimodalModel: 'provider/multi-modal',
  TextOnlyModel: 'provider/text-only',
  InvalidModelId: 'invalid model id',
  ModalityImage: 'image',
  ModalityText: 'text',
  ImagesUrlSuffix: '/images',
  ModalitiesKey: 'modalities',
  CreatedTimestamp: 1748372400,
  PromptTokens: 20,
  CompletionTokens: 12,
  CostUsd: 0.005,
  LlmRateLimit: 2,
  ApiRateLimit: 300,
  MethodGet: 'GET',
  MethodPost: 'POST',
  MethodPut: 'PUT',
  MethodPatch: 'PATCH',
  MethodDelete: 'DELETE',
  HeaderOrigin: 'Origin',
  HeaderCsrf: 'X-Worlds-CSRF',
  HeaderIfNoneMatch: 'If-None-Match',
  HeaderContentTypeRequest: 'Content-Type',
  HeaderContentType: 'content-type',
  HeaderCacheControl: 'cache-control',
  HeaderETag: 'etag',
  ContentTypeJson: 'application/json',
  ExpectedImmutableCacheControl: 'private, max-age=31536000, immutable',
  ExpectedNoStoreCacheControl: 'no-store',
  ETagPrefix: '"avatar-',
  ETagDash: '-',
  ETagSuffix: '"',
  WeakETagPrefix: 'W/',
  WildcardETag: '*',
  EncodedNewline: '%0a',
  EncodedSpace: '%20',
  StatusOk: 200,
  StatusCreated: 201,
  StatusNotModified: 304,
  StatusBadRequest: 400,
  StatusForbidden: 403,
  StatusNotFound: 404,
  StatusMethodNotAllowed: 405,
  StatusConflict: 409,
  StatusPayloadTooLarge: 413,
  StatusTooManyRequests: 429,
  StatusServiceUnavailable: 503,
  MimeWebp: 'image/webp',
  MimePng: 'image/png',
  WebpHeaderBytes: Object.freeze([
    0x52, 0x49, 0x46, 0x46,
    0x24, 0x00, 0x00, 0x00,
    0x57, 0x45, 0x42, 0x50,
    0x56, 0x50, 0x38, 0x20,
  ]),
  PngHeaderBytes: Object.freeze([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]),
  WebpPaddingBytes: 16,
  PngPaddingBytes: 12,
  OversizedOffset: 128,
  StaleVersionParam: 'stale-version-token',
  PromptPadded: '  Painted portrait in warm lantern light.  ',
  PromptNormalized: 'Painted portrait in warm lantern light.',
  PromptGenerated: 'Painterly portrait of a wandering scholar.',
  WorldTemplatesBasePath: '/api/library/world-templates',
  RestoreStartersPath: '/api/library/world-templates/restore-starters',
  CharacterTemplatesBasePath: '/api/library/characters',
  CampaignsBasePath: '/api/campaigns',
  DuplicateSuffix: '/duplicate',
  PreviewSuffix: '/preview',
  AvatarSuffix: '/avatar',
  GenerateSuffix: '/generate',
  CharactersSuffix: '/characters',
  SaveAsWorldTemplateSuffix: '/save-as-world-template',
  SaveToLibrarySuffix: '/save-to-library',
  BogusId: 'nonexistent-library-id',
  StarterBuiltinKey: 'grounded-medieval-fantasy',
  UnknownBuiltinKey: 'nonexistent-starter-key',
  CustomBuiltinKey: 'custom-atlas-key',
  WorldNameOne: 'Amber Coast Setting',
  WorldNameUpdated: 'Amber Coast Revised',
  WorldNameCopy: 'Amber Coast Spin-off',
  WorldDescription: 'Maritime trade cities and salt-swept cliffs.',
  WorldTagCoast: 'coast',
  WorldTagTrade: 'trade',
  WorldSearchQuery: 'Amber',
  VariableKeyRealm: 'realm_name',
  VariableLabelRealm: 'Realm Name',
  VariableDefaultRealm: 'Valen',
  VariableOverrideRealm: 'Solis',
  EntryTermTemplate: 'Harbors of [[realm_name]]',
  EntryDefTemplate: 'Ships dock in [[realm_name]] alongside [[typo_var]].',
  EntryDefResolvedPrefix: 'Ships dock in Solis',
  EntryTypoKey: 'typo_var',
  EntryOverflowFillChar: 'a',
  EntryOverflowRepeat: 3900,
  EntryOverflowOverrideRepeat: 200,
  LargePayloadEntryCount: 75,
  LargePayloadEntryTextRepeat: 3800,
  LargePayloadFillChar: 'L',
  LargePayloadMinBytes: 260 * 1024,
  LargeWorldName: 'Oversized Atlas Setting',
  LargeWorldNamePatched: 'Oversized Atlas Patched',
  PlayerLabel: 'Vesper (Wanderer)',
  PlayerName: 'Vesper',
  CastLabel: 'Rowan (Blacksmith)',
  CastLabelUpdated: 'Rowan (Master Smith)',
  CastLabelCopy: 'Rowan (Player Copy)',
  CastName: 'Rowan',
  CastSearchQuery: 'Blacksmith',
  InvalidRoleParam: 'invalid-role',
  NarratorName: 'Narrator',
  OversizedNameChar: 'N',
  OversizedNameLength: 61,
  UnknownFieldKey: 'unexpectedField',
  UnknownFieldValue: 'bad',
  CampaignTitle: 'Lanterns of Dusk',
  CampaignCharSlug: 'mira',
  CampaignCharName: 'Mira',
  CampaignPlayerSlug: 'corin',
  CampaignPlayerName: 'Corin',
  CampaignSavedWorldName: 'Lanterns World Export',
  CampaignSavedWorldMinName: 'Lanterns Minimal Export',
  CampaignSavedWorldDesc: 'Exported from Lanterns of Dusk.',
  CampaignGlossaryPrefix: 'Lore Entry ',
  CampaignGlossaryDef: 'A grounded entry from the active campaign.',
  CampaignCardEntryPrefix: 'Observed detail ',
  CampaignRuleId: 'K1',
  EncounterSpeciesLabel: 'Human',
  EncounterWeight: 10,
  EncounterRegionNotes: 'Foggy river crossings and stone bridges.',
  SavedCustomCharLabel: 'Custom Saved Mira',
  DefaultSavedLabel: 'Mira (Lanterns of Dusk)',
  EncodedIdSample: 'tpl/alpha beta',
  EncodedIdExpected: 'tpl%2Falpha%20beta',
  EncodedCampaignIdSample: 'camp/one two',
  EncodedCampaignIdExpected: 'camp%2Fone%20two',
  VersionTimestampSample: '2026-12-15T10:00:00.000Z',
  VersionTimestampEncoded: '2026-12-15T10%3A00%3A00.000Z',
  SampleCursor: 'cursor-abc-123',
  SampleQuery: 'fantasy',
  SampleLimit: 10,
  QueryPrefix: '?',
  EqualsSign: '=',
  Ampersand: '&',
  Slash: '/',
  VersionParam: 'v',
  StringType: 'string',
});

/**
 * @param {import('node:test').TestContext} testContext
 * @returns {string}
 * @throws {Error}
 */
function createTempDir(testContext) {
  const dirPath = fs.mkdtempSync(path.join(os.tmpdir(), LibraryHttpSuite.TempPrefix));
  testContext.after(() => {
    fs.rmSync(dirPath, { recursive: true, force: true });
  });
  return dirPath;
}

/**
 * @param {string} tempDir
 * @returns {object}
 * @throws {Error}
 */
function createTestConfig(tempDir) {
  const localDir = path.join(tempDir, LibraryHttpSuite.LocalDirName);
  fs.mkdirSync(localDir, { recursive: true });
  return {
    port: LibraryHttpSuite.Zero,
    rootDir: tempDir,
    localDir,
    dbPath: path.join(localDir, LibraryHttpSuite.DbFileName),
    secretsPath: path.join(localDir, LibraryHttpSuite.SecretsFileName),
    syncStatePath: path.join(localDir, LibraryHttpSuite.SyncStateFileName),
    conflictsDir: path.join(localDir, LibraryHttpSuite.ConflictsDirName),
    envApiKey: null,
    replyLogDir: path.join(localDir, LibraryHttpSuite.ReplyLogsDir),
    serverLogPath: path.join(localDir, LibraryHttpSuite.ServerLogFileName),
    modelCachePath: path.join(localDir, LibraryHttpSuite.ModelCacheFileName),
    logReplies: false,
    logRequests: false,
    logServer: false,
    r2: null,
  };
}

/**
 * @param {string} mimeType
 * @param {number} [extraBytes]
 * @returns {Buffer}
 * @throws {RangeError}
 */
function buildImageBytes(mimeType, extraBytes = LibraryHttpSuite.Zero) {
  let headerBytes;
  if (mimeType === LibraryHttpSuite.MimeWebp) {
    headerBytes = Buffer.from(LibraryHttpSuite.WebpHeaderBytes);
  } else if (mimeType === LibraryHttpSuite.MimePng) {
    headerBytes = Buffer.from(LibraryHttpSuite.PngHeaderBytes);
  } else {
    throw new RangeError(`Unsupported test MIME: ${mimeType}`);
  }
  if (extraBytes <= LibraryHttpSuite.Zero) {
    return headerBytes;
  }
  return Buffer.concat([headerBytes, Buffer.alloc(extraBytes, LibraryHttpSuite.FillByte)]);
}

/**
 * @param {number} port
 * @param {string} csrfToken
 * @param {string} routePath
 * @param {{method?: string, body?: unknown, includeCsrf?: boolean, csrfOverride?: string | null, headers?: Record<string, string>}} [options]
 * @returns {Promise<Response>}
 * @throws {Error}
 */
async function sendHttp(
  port,
  csrfToken,
  routePath,
  {
    method = LibraryHttpSuite.MethodGet,
    body,
    includeCsrf = true,
    csrfOverride = null,
    headers = {},
  } = {},
) {
  const requestHeaders = { ...headers };
  if (method !== LibraryHttpSuite.MethodGet && includeCsrf) {
    requestHeaders[LibraryHttpSuite.HeaderOrigin] = `${LibraryHttpSuite.LoopbackOriginPrefix}${port}`;
    requestHeaders[LibraryHttpSuite.HeaderCsrf] = csrfOverride ?? csrfToken;
  }
  const init = { method, headers: requestHeaders };
  if (body !== undefined) {
    requestHeaders[LibraryHttpSuite.HeaderContentTypeRequest] = LibraryHttpSuite.ContentTypeJson;
    init.body = JSON.stringify(body);
  }
  return await fetch(`${LibraryHttpSuite.LoopbackOriginPrefix}${port}${routePath}`, init);
}

/**
 * @param {import('node:test').TestContext} testContext
 * @param {{llmLimit?: number}} [options]
 * @returns {Promise<{server: WorldsServer, started: {port: number, url: string, csrfToken: string}, store: SqliteStore, config: object, api: WorldsApi, recordedGenerateArgs: Array<object>, recordedSpendDtos: Array<object>, setApiKey: (nextKey: string | null) => void}>}
 * @throws {Error}
 */
async function createTestHarness(testContext, { llmLimit = LibraryHttpSuite.LlmRateLimit } = {}) {
  const tempDir = createTempDir(testContext);
  const config = createTestConfig(tempDir);
  let activeApiKey = LibraryHttpSuite.ApiKeyValue;
  WorldsConfig.writeSecrets(config.secretsPath, { openRouterApiKey: activeApiKey });

  const pngBase64 = buildImageBytes(LibraryHttpSuite.MimePng, LibraryHttpSuite.PngPaddingBytes).toString(LibraryHttpSuite.Base64);
  const recordedGenerateArgs = [];
  const recordedSpendDtos = [];

  const modelCatalog = new ModelCatalog({
    cachePath: config.modelCachePath,
    nowProvider: () => LibraryHttpSuite.NowMs,
    fetchImpl: async (url) => {
      if (url === LibraryHttpSuite.CatalogUrl) {
        return new Response(JSON.stringify({
          data: [
            {
              id: LibraryHttpSuite.ImageOnlyModel,
              architecture: { output_modalities: [LibraryHttpSuite.ModalityImage] },
            },
            {
              id: LibraryHttpSuite.MultimodalModel,
              architecture: {
                output_modalities: [LibraryHttpSuite.ModalityText, LibraryHttpSuite.ModalityImage],
              },
            },
            {
              id: LibraryHttpSuite.TextOnlyModel,
              architecture: { output_modalities: [LibraryHttpSuite.ModalityText] },
            },
          ],
        }), { status: LibraryHttpSuite.StatusOk });
      }
      if (url === LibraryHttpSuite.ImagesCatalogUrl) {
        return new Response(JSON.stringify({
          data: [
            {
              id: LibraryHttpSuite.ImageOnlyModel,
              architecture: { output_modalities: [LibraryHttpSuite.ModalityImage] },
            },
            {
              id: LibraryHttpSuite.MultimodalModel,
              architecture: {
                output_modalities: [LibraryHttpSuite.ModalityText, LibraryHttpSuite.ModalityImage],
              },
            },
          ],
        }), { status: LibraryHttpSuite.StatusOk });
      }
      if (url.startsWith(LibraryHttpSuite.ImageEndpointsPrefix)) {
        return new Response(
          JSON.stringify({ endpoints: [{ provider_slug: LibraryHttpSuite.EndpointProviderName }] }),
          { status: LibraryHttpSuite.StatusOk },
        );
      }
      return new Response(
        JSON.stringify({ data: { endpoints: [{ name: LibraryHttpSuite.EndpointProviderName }] } }),
        { status: LibraryHttpSuite.StatusOk },
      );
    },
  });
  await modelCatalog.listModels();

  const store = new SqliteStore(config.dbPath);
  const client = new OpenRouterClient({
    apiKeyProvider: () => activeApiKey,
    retryOptions: { delaysMs: [] },
    onSpend: (spendDto) => {
      recordedSpendDtos.push(spendDto);
      store.recordSpend(spendDto);
    },
    fetchImpl: async (requestUrl) => {
      assert.equal(requestUrl.endsWith(LibraryHttpSuite.ImagesUrlSuffix), true);
      return new Response(JSON.stringify({
        created: LibraryHttpSuite.CreatedTimestamp,
        data: [{ b64_json: pngBase64, media_type: LibraryHttpSuite.MimePng }],
        usage: {
          prompt_tokens: LibraryHttpSuite.PromptTokens,
          completion_tokens: LibraryHttpSuite.CompletionTokens,
          cost: LibraryHttpSuite.CostUsd,
        },
      }), { status: LibraryHttpSuite.StatusOk });
    },
  });

  const originalGenerateImage = client.generateImage.bind(client);
  client.generateImage = async (generateOptions) => {
    recordedGenerateArgs.push(generateOptions);
    return await originalGenerateImage(generateOptions);
  };

  const rateLimiter = new RateLimiter({
    apiLimit: LibraryHttpSuite.ApiRateLimit,
    llmLimit,
  });

  const server = await WorldsServer.create({
    config,
    store,
    client,
    modelCatalog,
    rateLimiter,
  });
  testContext.after(async () => {
    await server.stop();
  });
  const started = await server.start();

  const api = new WorldsApi({
    baseUrl: started.url,
    csrfToken: started.csrfToken,
    fetchImpl: (url, init = {}) => {
      const mergedHeaders = {
        ...(init.headers ?? {}),
        [LibraryHttpSuite.HeaderOrigin]: started.url,
      };
      return fetch(url, { ...init, headers: mergedHeaders });
    },
  });

  return {
    server,
    started,
    store,
    config,
    api,
    recordedGenerateArgs,
    recordedSpendDtos,
    setApiKey(nextKey) {
      activeApiKey = nextKey ?? LibraryHttpSuite.EmptyText;
      WorldsConfig.writeSecrets(config.secretsPath, { openRouterApiKey: nextKey });
    },
  };
}

describe('Library HTTP API: CSRF & Method Enforcement', () => {
  it('enforces CSRF (403) on every mutating library route and 405 Method Not Allowed on unsupported methods', async (testContext) => {
    const harness = await createTestHarness(testContext);
    const { started, api } = harness;

    const createdWorld = await api.createWorldTemplate({ name: LibraryHttpSuite.WorldNameOne });
    const worldId = createdWorld.template.id;
    const createdChar = await api.createCharacterTemplate({
      role: CharacterTemplateRole.Cast,
      label: LibraryHttpSuite.CastLabel,
      name: LibraryHttpSuite.CastName,
    });
    const charTemplateId = createdChar.characterTemplate.id;
    const campaign = await api.createCampaign({ title: LibraryHttpSuite.CampaignTitle });
    const campaignChar = await api.createCharacter(campaign.id, {
      slug: LibraryHttpSuite.CampaignCharSlug,
      name: LibraryHttpSuite.CampaignCharName,
    });

    const mutatingChecks = [
      { method: LibraryHttpSuite.MethodPost, path: LibraryHttpSuite.WorldTemplatesBasePath, body: { name: LibraryHttpSuite.WorldNameCopy } },
      { method: LibraryHttpSuite.MethodPost, path: LibraryHttpSuite.RestoreStartersPath, body: {} },
      { method: LibraryHttpSuite.MethodPatch, path: `${LibraryHttpSuite.WorldTemplatesBasePath}/${worldId}`, body: { name: LibraryHttpSuite.WorldNameUpdated } },
      { method: LibraryHttpSuite.MethodDelete, path: `${LibraryHttpSuite.WorldTemplatesBasePath}/${worldId}` },
      { method: LibraryHttpSuite.MethodPost, path: `${LibraryHttpSuite.WorldTemplatesBasePath}/${worldId}${LibraryHttpSuite.DuplicateSuffix}`, body: {} },
      { method: LibraryHttpSuite.MethodPost, path: `${LibraryHttpSuite.WorldTemplatesBasePath}/${worldId}${LibraryHttpSuite.PreviewSuffix}`, body: {} },
      { method: LibraryHttpSuite.MethodPost, path: `${LibraryHttpSuite.CampaignsBasePath}/${campaign.id}${LibraryHttpSuite.SaveAsWorldTemplateSuffix}`, body: { name: LibraryHttpSuite.CampaignSavedWorldName } },
      { method: LibraryHttpSuite.MethodPost, path: LibraryHttpSuite.CharacterTemplatesBasePath, body: { role: CharacterTemplateRole.Player, label: LibraryHttpSuite.PlayerLabel, name: LibraryHttpSuite.PlayerName } },
      { method: LibraryHttpSuite.MethodPatch, path: `${LibraryHttpSuite.CharacterTemplatesBasePath}/${charTemplateId}`, body: { label: LibraryHttpSuite.CastLabelUpdated } },
      { method: LibraryHttpSuite.MethodDelete, path: `${LibraryHttpSuite.CharacterTemplatesBasePath}/${charTemplateId}` },
      { method: LibraryHttpSuite.MethodPost, path: `${LibraryHttpSuite.CharacterTemplatesBasePath}/${charTemplateId}${LibraryHttpSuite.DuplicateSuffix}`, body: {} },
      { method: LibraryHttpSuite.MethodPut, path: `${LibraryHttpSuite.CharacterTemplatesBasePath}/${charTemplateId}${LibraryHttpSuite.AvatarSuffix}`, body: { mimeType: LibraryHttpSuite.MimeWebp, dataBase64: buildImageBytes(LibraryHttpSuite.MimeWebp).toString(LibraryHttpSuite.Base64) } },
      { method: LibraryHttpSuite.MethodDelete, path: `${LibraryHttpSuite.CharacterTemplatesBasePath}/${charTemplateId}${LibraryHttpSuite.AvatarSuffix}` },
      { method: LibraryHttpSuite.MethodPost, path: `${LibraryHttpSuite.CharacterTemplatesBasePath}/${charTemplateId}${LibraryHttpSuite.AvatarSuffix}${LibraryHttpSuite.GenerateSuffix}`, body: { model: LibraryHttpSuite.ImageOnlyModel, prompt: LibraryHttpSuite.PromptGenerated } },
      { method: LibraryHttpSuite.MethodPost, path: `${LibraryHttpSuite.CampaignsBasePath}/${campaign.id}${LibraryHttpSuite.CharactersSuffix}/${campaignChar.id}${LibraryHttpSuite.SaveToLibrarySuffix}`, body: {} },
    ];

    for (const check of mutatingChecks) {
      const missingCsrfRes = await sendHttp(started.port, started.csrfToken, check.path, {
        method: check.method,
        body: check.body,
        includeCsrf: false,
      });
      assert.equal(missingCsrfRes.status, LibraryHttpSuite.StatusForbidden, `Missing CSRF should 403 for ${check.method} ${check.path}`);

      const wrongCsrfRes = await sendHttp(started.port, started.csrfToken, check.path, {
        method: check.method,
        body: check.body,
        includeCsrf: true,
        csrfOverride: LibraryHttpSuite.WrongCsrfToken,
      });
      assert.equal(wrongCsrfRes.status, LibraryHttpSuite.StatusForbidden, `Wrong CSRF should 403 for ${check.method} ${check.path}`);
    }

    const methodNotAllowedChecks = [
      { method: LibraryHttpSuite.MethodDelete, path: LibraryHttpSuite.WorldTemplatesBasePath },
      { method: LibraryHttpSuite.MethodGet, path: LibraryHttpSuite.RestoreStartersPath },
      { method: LibraryHttpSuite.MethodPut, path: `${LibraryHttpSuite.WorldTemplatesBasePath}/${worldId}` },
      { method: LibraryHttpSuite.MethodGet, path: `${LibraryHttpSuite.WorldTemplatesBasePath}/${worldId}${LibraryHttpSuite.DuplicateSuffix}` },
      { method: LibraryHttpSuite.MethodGet, path: `${LibraryHttpSuite.WorldTemplatesBasePath}/${worldId}${LibraryHttpSuite.PreviewSuffix}` },
      { method: LibraryHttpSuite.MethodGet, path: `${LibraryHttpSuite.CampaignsBasePath}/${campaign.id}${LibraryHttpSuite.SaveAsWorldTemplateSuffix}` },
      { method: LibraryHttpSuite.MethodDelete, path: LibraryHttpSuite.CharacterTemplatesBasePath },
      { method: LibraryHttpSuite.MethodPut, path: `${LibraryHttpSuite.CharacterTemplatesBasePath}/${charTemplateId}` },
      { method: LibraryHttpSuite.MethodGet, path: `${LibraryHttpSuite.CharacterTemplatesBasePath}/${charTemplateId}${LibraryHttpSuite.DuplicateSuffix}` },
      { method: LibraryHttpSuite.MethodPost, path: `${LibraryHttpSuite.CharacterTemplatesBasePath}/${charTemplateId}${LibraryHttpSuite.AvatarSuffix}` },
      { method: LibraryHttpSuite.MethodGet, path: `${LibraryHttpSuite.CharacterTemplatesBasePath}/${charTemplateId}${LibraryHttpSuite.AvatarSuffix}${LibraryHttpSuite.GenerateSuffix}` },
      { method: LibraryHttpSuite.MethodGet, path: `${LibraryHttpSuite.CampaignsBasePath}/${campaign.id}${LibraryHttpSuite.CharactersSuffix}/${campaignChar.id}${LibraryHttpSuite.SaveToLibrarySuffix}` },
    ];

    for (const check of methodNotAllowedChecks) {
      const res = await sendHttp(started.port, started.csrfToken, check.path, {
        method: check.method,
      });
      assert.equal(res.status, LibraryHttpSuite.StatusMethodNotAllowed, `Expected 405 for ${check.method} ${check.path}`);
    }
  });
});

describe('Library HTTP API: World Templates', () => {
  it('supports CRUD, pagination, search, duplicate, non-mutating preview with warnings/errors, restore-starters, 409 conflicts, and large payloads (>256 KB)', async (testContext) => {
    const harness = await createTestHarness(testContext);
    const { started, api } = harness;

    const firstPage = await api.listWorldTemplates({ limit: LibraryHttpSuite.Two });
    assert.equal(firstPage.total, LibraryHttpSuite.Six);
    assert.equal(firstPage.items.length, LibraryHttpSuite.Two);
    assert.equal(typeof firstPage.nextCursor, LibraryHttpSuite.StringType);

    const collectedIds = new Set(firstPage.items.map((item) => item.id));
    let cursor = firstPage.nextCursor;
    while (cursor !== null) {
      const nextPage = await api.listWorldTemplates({ limit: LibraryHttpSuite.Two, after: cursor });
      for (const item of nextPage.items) {
        assert.equal(collectedIds.has(item.id), false);
        collectedIds.add(item.id);
      }
      cursor = nextPage.nextCursor;
    }
    assert.equal(collectedIds.size, LibraryHttpSuite.Six);

    const createPayload = {
      builtinKey: LibraryHttpSuite.CustomBuiltinKey,
      name: LibraryHttpSuite.WorldNameOne,
      description: LibraryHttpSuite.WorldDescription,
      tags: [LibraryHttpSuite.WorldTagCoast, LibraryHttpSuite.WorldTagTrade],
      variables: [
        {
          key: LibraryHttpSuite.VariableKeyRealm,
          label: LibraryHttpSuite.VariableLabelRealm,
          type: TemplateVariableType.Text,
          defaultValue: LibraryHttpSuite.VariableDefaultRealm,
          options: [],
          helpText: LibraryHttpSuite.EmptyText,
        },
      ],
      entries: [
        {
          term: LibraryHttpSuite.EntryTermTemplate,
          aliases: [],
          category: LoreCategory.Location,
          definition: LibraryHttpSuite.EntryDefTemplate,
          secretNotes: LibraryHttpSuite.EmptyText,
          alwaysActive: true,
          defaultIncluded: true,
        },
      ],
      defaults: {},
    };

    const createdRes = await api.createWorldTemplate(createPayload);
    const created = createdRes.template;
    assert.equal(created.name, LibraryHttpSuite.WorldNameOne);
    assert.equal(created.builtinKey, LibraryHttpSuite.CustomBuiltinKey);

    await assert.rejects(
      () => api.createWorldTemplate(createPayload),
      (err) => err.statusCode === LibraryHttpSuite.StatusConflict,
    );

    await assert.rejects(
      () => api.createWorldTemplate({
        name: LibraryHttpSuite.WorldNameCopy,
        [LibraryHttpSuite.UnknownFieldKey]: LibraryHttpSuite.UnknownFieldValue,
      }),
      (err) => err.statusCode === LibraryHttpSuite.StatusBadRequest,
    );

    const searchResult = await api.listWorldTemplates({ q: LibraryHttpSuite.WorldSearchQuery });
    assert.equal(searchResult.total, LibraryHttpSuite.One);
    assert.equal(searchResult.items[LibraryHttpSuite.Zero].id, created.id);

    const fetched = await api.getWorldTemplate(created.id);
    assert.equal(fetched.template.id, created.id);
    await assert.rejects(
      () => api.getWorldTemplate(LibraryHttpSuite.BogusId),
      (err) => err.statusCode === LibraryHttpSuite.StatusNotFound,
    );

    const previewResult = await api.previewWorldTemplate(created.id, {
      variableValues: { [LibraryHttpSuite.VariableKeyRealm]: LibraryHttpSuite.VariableOverrideRealm },
    });
    assert.equal(
      previewResult.resolved.entries[LibraryHttpSuite.Zero].definition.startsWith(LibraryHttpSuite.EntryDefResolvedPrefix),
      true,
    );
    assert.equal(previewResult.resolved.warnings.length, LibraryHttpSuite.One);
    assert.equal(previewResult.resolved.warnings[LibraryHttpSuite.Zero].variableKey, LibraryHttpSuite.EntryTypoKey);
    assert.equal(previewResult.resolved.errors.length, LibraryHttpSuite.Zero);

    const fetchedAfterPreview = await api.getWorldTemplate(created.id);
    assert.equal(fetchedAfterPreview.template.updatedAt, created.updatedAt);
    assert.equal(fetchedAfterPreview.template.entries[LibraryHttpSuite.Zero].definition, LibraryHttpSuite.EntryDefTemplate);

    const emptyPreviewRes = await sendHttp(
      started.port,
      started.csrfToken,
      `${LibraryHttpSuite.WorldTemplatesBasePath}/${created.id}${LibraryHttpSuite.PreviewSuffix}`,
      { method: LibraryHttpSuite.MethodPost },
    );
    assert.equal(emptyPreviewRes.status, LibraryHttpSuite.StatusOk);

    await assert.rejects(
      () => api.previewWorldTemplate(created.id, {
        [LibraryHttpSuite.UnknownFieldKey]: LibraryHttpSuite.UnknownFieldValue,
      }),
      (err) => err.statusCode === LibraryHttpSuite.StatusBadRequest,
    );
    await assert.rejects(
      () => api.previewWorldTemplate(LibraryHttpSuite.BogusId, {}),
      (err) => err.statusCode === LibraryHttpSuite.StatusNotFound,
    );

    const patchedForOverflow = await api.updateWorldTemplate(created.id, {
      name: LibraryHttpSuite.WorldNameUpdated,
      entries: [
        {
          term: LibraryHttpSuite.EntryTermTemplate,
          aliases: [],
          category: LoreCategory.Location,
          definition: `${LibraryHttpSuite.EntryOverflowFillChar.repeat(LibraryHttpSuite.EntryOverflowRepeat)} [[${LibraryHttpSuite.VariableKeyRealm}]]`,
          secretNotes: LibraryHttpSuite.EmptyText,
          alwaysActive: false,
          defaultIncluded: true,
        },
      ],
    });
    assert.equal(patchedForOverflow.template.name, LibraryHttpSuite.WorldNameUpdated);

    const overflowPreview = await api.previewWorldTemplate(created.id, {
      variableValues: {
        [LibraryHttpSuite.VariableKeyRealm]: LibraryHttpSuite.EntryOverflowFillChar.repeat(
          LibraryHttpSuite.EntryOverflowOverrideRepeat,
        ),
      },
    });
    assert.equal(overflowPreview.resolved.errors.length > LibraryHttpSuite.Zero, true);

    await assert.rejects(
      () => api.updateWorldTemplate(LibraryHttpSuite.BogusId, { name: LibraryHttpSuite.WorldNameUpdated }),
      (err) => err.statusCode === LibraryHttpSuite.StatusNotFound,
    );
    await assert.rejects(
      () => api.updateWorldTemplate(created.id, { [LibraryHttpSuite.UnknownFieldKey]: LibraryHttpSuite.UnknownFieldValue }),
      (err) => err.statusCode === LibraryHttpSuite.StatusBadRequest,
    );

    const dupCustom = await api.duplicateWorldTemplate(created.id, { name: LibraryHttpSuite.WorldNameCopy });
    assert.equal(dupCustom.template.name, LibraryHttpSuite.WorldNameCopy);
    assert.equal(dupCustom.template.builtinKey, null);
    assert.notEqual(dupCustom.template.id, created.id);

    const dupEmptyRes = await sendHttp(
      started.port,
      started.csrfToken,
      `${LibraryHttpSuite.WorldTemplatesBasePath}/${created.id}${LibraryHttpSuite.DuplicateSuffix}`,
      { method: LibraryHttpSuite.MethodPost },
    );
    assert.equal(dupEmptyRes.status, LibraryHttpSuite.StatusCreated);
    await assert.rejects(
      () => api.duplicateWorldTemplate(LibraryHttpSuite.BogusId, {}),
      (err) => err.statusCode === LibraryHttpSuite.StatusNotFound,
    );

    const largeEntries = [];
    for (let index = LibraryHttpSuite.Zero; index < LibraryHttpSuite.LargePayloadEntryCount; index += LibraryHttpSuite.One) {
      largeEntries.push({
        term: `${LibraryHttpSuite.CampaignGlossaryPrefix}${index}`,
        aliases: [],
        category: LoreCategory.Lore,
        definition: LibraryHttpSuite.LargePayloadFillChar.repeat(LibraryHttpSuite.LargePayloadEntryTextRepeat),
        secretNotes: LibraryHttpSuite.EmptyText,
        alwaysActive: false,
        defaultIncluded: true,
      });
    }
    const largeCreatePayload = {
      name: LibraryHttpSuite.LargeWorldName,
      entries: largeEntries,
    };
    assert.equal(
      Buffer.byteLength(JSON.stringify(largeCreatePayload), LibraryHttpSuite.Utf8) > LibraryHttpSuite.LargePayloadMinBytes,
      true,
    );
    const largeCreated = await api.createWorldTemplate(largeCreatePayload);
    assert.equal(largeCreated.template.entries.length, LibraryHttpSuite.LargePayloadEntryCount);

    const largePatched = await api.updateWorldTemplate(largeCreated.template.id, {
      name: LibraryHttpSuite.LargeWorldNamePatched,
      entries: largeEntries,
    });
    assert.equal(largePatched.template.name, LibraryHttpSuite.LargeWorldNamePatched);

    const starters = await api.listWorldTemplates({ limit: LibraryHttpSuite.Six * LibraryHttpSuite.Two });
    const starterItem = starters.items.find((item) => item.builtinKey === LibraryHttpSuite.StarterBuiltinKey);
    assert.notEqual(starterItem, undefined);
    const deletedStarter = await api.deleteWorldTemplate(starterItem.id);
    assert.deepEqual(deletedStarter, { deleted: true, id: starterItem.id });
    await assert.rejects(
      () => api.deleteWorldTemplate(starterItem.id),
      (err) => err.statusCode === LibraryHttpSuite.StatusNotFound,
    );

    const restoreMissing = await api.restoreStarterWorldTemplates({});
    assert.equal(restoreMissing.restoredIds.length, LibraryHttpSuite.One);
    assert.equal(restoreMissing.skippedKeys.length, LibraryHttpSuite.Six - LibraryHttpSuite.One);

    const restoreEmptyRes = await sendHttp(started.port, started.csrfToken, LibraryHttpSuite.RestoreStartersPath, {
      method: LibraryHttpSuite.MethodPost,
    });
    assert.equal(restoreEmptyRes.status, LibraryHttpSuite.StatusOk);

    await assert.rejects(
      () => api.restoreStarterWorldTemplates({ builtinKey: LibraryHttpSuite.UnknownBuiltinKey }),
      (err) => err.statusCode === LibraryHttpSuite.StatusBadRequest,
    );
    await assert.rejects(
      () => api.restoreStarterWorldTemplates({ [LibraryHttpSuite.UnknownFieldKey]: LibraryHttpSuite.UnknownFieldValue }),
      (err) => err.statusCode === LibraryHttpSuite.StatusBadRequest,
    );
  });
});

describe('Library HTTP API: Character Templates & Avatars', () => {
  it('supports character template CRUD, role filter, pagination, duplicate with role switch, avatar binary/ETag/304, and LLM rate-limited generate with campaignId: null', async (testContext) => {
    const harness = await createTestHarness(testContext, { llmLimit: LibraryHttpSuite.LlmRateLimit });
    const { started, api, store, recordedGenerateArgs, recordedSpendDtos } = harness;

    const createdPlayerRes = await api.createCharacterTemplate({
      role: CharacterTemplateRole.Player,
      label: LibraryHttpSuite.PlayerLabel,
      name: LibraryHttpSuite.PlayerName,
      tier: CharacterTier.Recurring,
    });
    const playerTemplate = createdPlayerRes.characterTemplate;
    assert.equal(playerTemplate.role, CharacterTemplateRole.Player);
    assert.equal(playerTemplate.tier, CharacterTier.Main);

    const createdCastRes = await api.createCharacterTemplate({
      role: CharacterTemplateRole.Cast,
      label: LibraryHttpSuite.CastLabel,
      name: LibraryHttpSuite.CastName,
      tier: CharacterTier.Recurring,
    });
    const castTemplate = createdCastRes.characterTemplate;
    assert.equal(castTemplate.role, CharacterTemplateRole.Cast);
    assert.equal(castTemplate.tier, CharacterTier.Recurring);

    await assert.rejects(
      () => api.createCharacterTemplate({
        role: LibraryHttpSuite.InvalidRoleParam,
        label: LibraryHttpSuite.CastLabel,
        name: LibraryHttpSuite.CastName,
      }),
      (err) => err.statusCode === LibraryHttpSuite.StatusBadRequest,
    );
    await assert.rejects(
      () => api.createCharacterTemplate({
        role: CharacterTemplateRole.Cast,
        label: LibraryHttpSuite.CastLabel,
        name: LibraryHttpSuite.NarratorName,
      }),
      (err) => err.statusCode === LibraryHttpSuite.StatusBadRequest,
    );
    await assert.rejects(
      () => api.createCharacterTemplate({
        role: CharacterTemplateRole.Cast,
        label: LibraryHttpSuite.CastLabel,
        name: LibraryHttpSuite.OversizedNameChar.repeat(LibraryHttpSuite.OversizedNameLength),
      }),
      (err) => err.statusCode === LibraryHttpSuite.StatusBadRequest,
    );
    await assert.rejects(
      () => api.createCharacterTemplate({
        role: CharacterTemplateRole.Cast,
        label: LibraryHttpSuite.CastLabel,
        name: LibraryHttpSuite.CastName,
        [LibraryHttpSuite.UnknownFieldKey]: LibraryHttpSuite.UnknownFieldValue,
      }),
      (err) => err.statusCode === LibraryHttpSuite.StatusBadRequest,
    );

    const playersOnly = await api.listCharacterTemplates({ role: CharacterTemplateRole.Player });
    assert.equal(playersOnly.total, LibraryHttpSuite.One);
    assert.equal(playersOnly.items[LibraryHttpSuite.Zero].id, playerTemplate.id);

    const castOnly = await api.listCharacterTemplates({
      role: CharacterTemplateRole.Cast,
      q: LibraryHttpSuite.CastSearchQuery,
    });
    assert.equal(castOnly.total, LibraryHttpSuite.One);
    assert.equal(castOnly.items[LibraryHttpSuite.Zero].id, castTemplate.id);

    const emptyRoleRes = await sendHttp(
      started.port,
      started.csrfToken,
      `${LibraryHttpSuite.CharacterTemplatesBasePath}${LibraryHttpSuite.QueryPrefix}${WorldsApi.Library.RoleParam}${LibraryHttpSuite.EqualsSign}`,
    );
    assert.equal(emptyRoleRes.status, LibraryHttpSuite.StatusOk);
    const emptyRolePayload = await emptyRoleRes.json();
    assert.equal(emptyRolePayload.total, LibraryHttpSuite.Two);

    await assert.rejects(
      () => api.listCharacterTemplates({ role: LibraryHttpSuite.InvalidRoleParam }),
      (err) => err.statusCode === LibraryHttpSuite.StatusBadRequest,
    );

    const fetchedCast = await api.getCharacterTemplate(castTemplate.id);
    assert.equal(fetchedCast.characterTemplate.id, castTemplate.id);
    await assert.rejects(
      () => api.getCharacterTemplate(LibraryHttpSuite.BogusId),
      (err) => err.statusCode === LibraryHttpSuite.StatusNotFound,
    );

    const updatedCast = await api.updateCharacterTemplate(castTemplate.id, {
      label: LibraryHttpSuite.CastLabelUpdated,
    });
    assert.equal(updatedCast.characterTemplate.label, LibraryHttpSuite.CastLabelUpdated);
    await assert.rejects(
      () => api.updateCharacterTemplate(LibraryHttpSuite.BogusId, { label: LibraryHttpSuite.CastLabelUpdated }),
      (err) => err.statusCode === LibraryHttpSuite.StatusNotFound,
    );
    await assert.rejects(
      () => api.updateCharacterTemplate(castTemplate.id, { [LibraryHttpSuite.UnknownFieldKey]: LibraryHttpSuite.UnknownFieldValue }),
      (err) => err.statusCode === LibraryHttpSuite.StatusBadRequest,
    );

    const missingAvatarRes = await sendHttp(
      started.port,
      started.csrfToken,
      api.characterTemplateAvatarUrl(castTemplate.id),
    );
    assert.equal(missingAvatarRes.status, LibraryHttpSuite.StatusNotFound);

    const webpBytes = buildImageBytes(LibraryHttpSuite.MimeWebp, LibraryHttpSuite.WebpPaddingBytes);
    await assert.rejects(
      () => api.putCharacterTemplateAvatar(castTemplate.id, {
        mimeType: LibraryHttpSuite.MimePng,
        dataBase64: webpBytes.toString(LibraryHttpSuite.Base64),
        prompt: LibraryHttpSuite.EmptyText,
      }),
      (err) => err.statusCode === LibraryHttpSuite.StatusBadRequest,
    );

    await assert.rejects(
      () => api.putCharacterTemplateAvatar(castTemplate.id, {
        mimeType: LibraryHttpSuite.MimeWebp,
        dataBase64: webpBytes.toString(LibraryHttpSuite.Base64),
        [LibraryHttpSuite.UnknownFieldKey]: LibraryHttpSuite.UnknownFieldValue,
      }),
      (err) => err.statusCode === LibraryHttpSuite.StatusBadRequest,
    );

    const oversizedBytes = buildImageBytes(
      LibraryHttpSuite.MimeWebp,
      AvatarImage.Settings.MaxBytes + LibraryHttpSuite.OversizedOffset,
    );
    await assert.rejects(
      () => api.putCharacterTemplateAvatar(castTemplate.id, {
        mimeType: LibraryHttpSuite.MimeWebp,
        dataBase64: oversizedBytes.toString(LibraryHttpSuite.Base64),
        prompt: LibraryHttpSuite.EmptyText,
      }),
      (err) => err.statusCode === LibraryHttpSuite.StatusPayloadTooLarge,
    );

    await assert.rejects(
      () => api.putCharacterTemplateAvatar(LibraryHttpSuite.BogusId, {
        mimeType: LibraryHttpSuite.MimeWebp,
        dataBase64: webpBytes.toString(LibraryHttpSuite.Base64),
      }),
      (err) => err.statusCode === LibraryHttpSuite.StatusNotFound,
    );

    const uploaded = await api.putCharacterTemplateAvatar(castTemplate.id, {
      mimeType: LibraryHttpSuite.MimeWebp,
      dataBase64: webpBytes.toString(LibraryHttpSuite.Base64),
      prompt: LibraryHttpSuite.PromptPadded,
    });
    assert.equal(uploaded.characterTemplate.hasAvatar, true);
    assert.equal(uploaded.characterTemplate.avatarPrompt, LibraryHttpSuite.PromptNormalized);

    const versionedRes = await sendHttp(
      started.port,
      started.csrfToken,
      api.characterTemplateAvatarUrl(castTemplate.id, uploaded.characterTemplate.avatarUpdatedAt),
    );
    assert.equal(versionedRes.status, LibraryHttpSuite.StatusOk);
    assert.equal(versionedRes.headers.get(LibraryHttpSuite.HeaderContentType), LibraryHttpSuite.MimeWebp);
    assert.equal(
      versionedRes.headers.get(LibraryHttpSuite.HeaderCacheControl),
      LibraryHttpSuite.ExpectedImmutableCacheControl,
    );
    const etag = versionedRes.headers.get(LibraryHttpSuite.HeaderETag);
    assert.equal(typeof etag, LibraryHttpSuite.StringType);
    assert.deepEqual(Buffer.from(await versionedRes.arrayBuffer()), webpBytes);

    const unversionedRes = await sendHttp(
      started.port,
      started.csrfToken,
      api.characterTemplateAvatarUrl(castTemplate.id),
    );
    assert.equal(unversionedRes.status, LibraryHttpSuite.StatusOk);
    assert.equal(
      unversionedRes.headers.get(LibraryHttpSuite.HeaderCacheControl),
      LibraryHttpSuite.ExpectedNoStoreCacheControl,
    );

    const staleVersionRes = await sendHttp(
      started.port,
      started.csrfToken,
      api.characterTemplateAvatarUrl(castTemplate.id, LibraryHttpSuite.StaleVersionParam),
    );
    assert.equal(staleVersionRes.status, LibraryHttpSuite.StatusOk);
    assert.equal(
      staleVersionRes.headers.get(LibraryHttpSuite.HeaderCacheControl),
      LibraryHttpSuite.ExpectedNoStoreCacheControl,
    );

    const exactNotModified = await sendHttp(
      started.port,
      started.csrfToken,
      api.characterTemplateAvatarUrl(castTemplate.id, uploaded.characterTemplate.avatarUpdatedAt),
      { headers: { [LibraryHttpSuite.HeaderIfNoneMatch]: etag } },
    );
    assert.equal(exactNotModified.status, LibraryHttpSuite.StatusNotModified);

    const weakNotModified = await sendHttp(
      started.port,
      started.csrfToken,
      api.characterTemplateAvatarUrl(castTemplate.id, uploaded.characterTemplate.avatarUpdatedAt),
      { headers: { [LibraryHttpSuite.HeaderIfNoneMatch]: `${LibraryHttpSuite.WeakETagPrefix}${etag}` } },
    );
    assert.equal(weakNotModified.status, LibraryHttpSuite.StatusNotModified);

    const wildcardNotModified = await sendHttp(
      started.port,
      started.csrfToken,
      api.characterTemplateAvatarUrl(castTemplate.id),
      { headers: { [LibraryHttpSuite.HeaderIfNoneMatch]: LibraryHttpSuite.WildcardETag } },
    );
    assert.equal(wildcardNotModified.status, LibraryHttpSuite.StatusNotModified);

    const canonicalEtag = `${LibraryHttpSuite.ETagPrefix}${castTemplate.id}${LibraryHttpSuite.ETagDash}${uploaded.characterTemplate.avatarUpdatedAt}${LibraryHttpSuite.ETagSuffix}`;
    assert.equal(etag, canonicalEtag);

    const newlinePrefixedRes = await sendHttp(
      started.port,
      started.csrfToken,
      `${LibraryHttpSuite.CharacterTemplatesBasePath}${LibraryHttpSuite.Slash}${LibraryHttpSuite.EncodedNewline}${castTemplate.id}${LibraryHttpSuite.AvatarSuffix}`,
    );
    assert.equal(newlinePrefixedRes.status, LibraryHttpSuite.StatusOk);
    assert.equal(newlinePrefixedRes.headers.get(LibraryHttpSuite.HeaderETag), canonicalEtag);
    assert.deepEqual(Buffer.from(await newlinePrefixedRes.arrayBuffer()), webpBytes);

    const spacePaddedNotModified = await sendHttp(
      started.port,
      started.csrfToken,
      `${LibraryHttpSuite.CharacterTemplatesBasePath}${LibraryHttpSuite.Slash}${LibraryHttpSuite.EncodedSpace}${castTemplate.id}${LibraryHttpSuite.EncodedSpace}${LibraryHttpSuite.AvatarSuffix}`,
      { headers: { [LibraryHttpSuite.HeaderIfNoneMatch]: canonicalEtag } },
    );
    assert.equal(spacePaddedNotModified.status, LibraryHttpSuite.StatusNotModified);

    const duplicatedToPlayer = await api.duplicateCharacterTemplate(castTemplate.id, {
      label: LibraryHttpSuite.CastLabelCopy,
      role: CharacterTemplateRole.Player,
    });
    assert.equal(duplicatedToPlayer.characterTemplate.role, CharacterTemplateRole.Player);
    assert.equal(duplicatedToPlayer.characterTemplate.tier, CharacterTier.Main);
    assert.equal(duplicatedToPlayer.characterTemplate.hasAvatar, true);

    const dupEmptyCharRes = await sendHttp(
      started.port,
      started.csrfToken,
      `${LibraryHttpSuite.CharacterTemplatesBasePath}/${castTemplate.id}${LibraryHttpSuite.DuplicateSuffix}`,
      { method: LibraryHttpSuite.MethodPost },
    );
    assert.equal(dupEmptyCharRes.status, LibraryHttpSuite.StatusCreated);

    await assert.rejects(
      () => api.duplicateCharacterTemplate(LibraryHttpSuite.BogusId, {}),
      (err) => err.statusCode === LibraryHttpSuite.StatusNotFound,
    );

    await assert.rejects(
      () => api.generateCharacterTemplateAvatar(LibraryHttpSuite.BogusId, {
        model: LibraryHttpSuite.ImageOnlyModel,
        prompt: LibraryHttpSuite.PromptGenerated,
      }),
      (err) => err.statusCode === LibraryHttpSuite.StatusNotFound,
    );

    await assert.rejects(
      () => api.generateCharacterTemplateAvatar(castTemplate.id, {
        model: LibraryHttpSuite.TextOnlyModel,
        prompt: LibraryHttpSuite.PromptGenerated,
      }),
      (err) => err.statusCode === LibraryHttpSuite.StatusBadRequest,
    );

    await assert.rejects(
      () => api.generateCharacterTemplateAvatar(castTemplate.id, {
        model: LibraryHttpSuite.ImageOnlyModel,
        prompt: LibraryHttpSuite.PromptGenerated,
      }),
      (err) => err.statusCode === LibraryHttpSuite.StatusTooManyRequests,
    );

    const secondHarness = await createTestHarness(testContext, { llmLimit: LibraryHttpSuite.Six });
    const freshTemplate = await secondHarness.api.createCharacterTemplate({
      role: CharacterTemplateRole.Cast,
      label: LibraryHttpSuite.CastLabel,
      name: LibraryHttpSuite.CastName,
    });
    const freshId = freshTemplate.characterTemplate.id;

    await assert.rejects(
      () => secondHarness.api.generateCharacterTemplateAvatar(freshId, {
        model: LibraryHttpSuite.TextOnlyModel,
        prompt: LibraryHttpSuite.PromptGenerated,
      }),
      (err) => err.statusCode === LibraryHttpSuite.StatusBadRequest,
    );

    await assert.rejects(
      () => secondHarness.api.generateCharacterTemplateAvatar(freshId, {
        model: LibraryHttpSuite.InvalidModelId,
        prompt: LibraryHttpSuite.PromptGenerated,
      }),
      (err) => err.statusCode === LibraryHttpSuite.StatusBadRequest,
    );

    await assert.rejects(
      () => secondHarness.api.generateCharacterTemplateAvatar(freshId, {
        model: LibraryHttpSuite.ImageOnlyModel,
        prompt: LibraryHttpSuite.PromptGenerated,
        [LibraryHttpSuite.UnknownFieldKey]: LibraryHttpSuite.UnknownFieldValue,
      }),
      (err) => err.statusCode === LibraryHttpSuite.StatusBadRequest,
    );

    secondHarness.setApiKey(null);
    await assert.rejects(
      () => secondHarness.api.generateCharacterTemplateAvatar(freshId, {
        model: LibraryHttpSuite.ImageOnlyModel,
        prompt: LibraryHttpSuite.PromptGenerated,
      }),
      (err) => err.statusCode === LibraryHttpSuite.StatusServiceUnavailable,
    );
    secondHarness.setApiKey(LibraryHttpSuite.ApiKeyValue);

    const generated = await secondHarness.api.generateCharacterTemplateAvatar(freshId, {
      model: LibraryHttpSuite.ImageOnlyModel,
      prompt: LibraryHttpSuite.PromptGenerated,
    });
    assert.equal(generated.mimeType, LibraryHttpSuite.MimePng);
    assert.equal(generated.model, LibraryHttpSuite.ImageOnlyModel);
    assert.equal(generated.prompt, LibraryHttpSuite.PromptGenerated);
    assert.equal(typeof generated.dataBase64, LibraryHttpSuite.StringType);
    assert.equal(secondHarness.recordedGenerateArgs.length, LibraryHttpSuite.One);
    assert.equal(Object.hasOwn(secondHarness.recordedGenerateArgs[LibraryHttpSuite.Zero], LibraryHttpSuite.ModalitiesKey), false);
    assert.equal(secondHarness.recordedGenerateArgs[LibraryHttpSuite.Zero].campaignId, null);
    assert.equal(secondHarness.recordedGenerateArgs[LibraryHttpSuite.Zero].logContext.campaignTitle, null);
    assert.equal(secondHarness.recordedGenerateArgs[LibraryHttpSuite.Zero].logContext.characterName, LibraryHttpSuite.CastName);
    assert.equal(secondHarness.recordedSpendDtos[LibraryHttpSuite.Zero].campaignId, null);

    const removedAvatar = await api.deleteCharacterTemplateAvatar(castTemplate.id);
    assert.equal(removedAvatar.characterTemplate.hasAvatar, false);
    assert.equal(removedAvatar.characterTemplate.avatarUpdatedAt, null);
    assert.equal(store.getCharacterTemplateAvatar(castTemplate.id), null);
    await assert.rejects(
      () => api.deleteCharacterTemplateAvatar(LibraryHttpSuite.BogusId),
      (err) => err.statusCode === LibraryHttpSuite.StatusNotFound,
    );

    const deletedChar = await api.deleteCharacterTemplate(castTemplate.id);
    assert.deepEqual(deletedChar, { deleted: true, id: castTemplate.id });
    await assert.rejects(
      () => api.deleteCharacterTemplate(castTemplate.id),
      (err) => err.statusCode === LibraryHttpSuite.StatusNotFound,
    );

    assert.equal(recordedGenerateArgs.length, LibraryHttpSuite.Zero);
    assert.equal(recordedSpendDtos.length, LibraryHttpSuite.Zero);
  });
});

describe('Library HTTP API: Campaign Provenance & Save-to-Library', () => {
  it('accepts valid sourceTemplateId on campaign character create, rejects unknown sourceTemplateId, and saves campaigns and characters to library with overflow guards', async (testContext) => {
    const harness = await createTestHarness(testContext);
    const { started, api, store } = harness;

    const charTemplateRes = await api.createCharacterTemplate({
      role: CharacterTemplateRole.Cast,
      label: LibraryHttpSuite.CastLabel,
      name: LibraryHttpSuite.CastName,
    });
    const sourceTemplateId = charTemplateRes.characterTemplate.id;

    const campaign = await api.createCampaign({
      title: LibraryHttpSuite.CampaignTitle,
      encounterConfig: {
        species: [{ label: LibraryHttpSuite.EncounterSpeciesLabel, weight: LibraryHttpSuite.EncounterWeight }],
        regionNotes: LibraryHttpSuite.EncounterRegionNotes,
      },
      ruleSwitches: { [LibraryHttpSuite.CampaignRuleId]: false },
    });

    const createdWithProvenance = await api.createCharacter(campaign.id, {
      slug: LibraryHttpSuite.CampaignCharSlug,
      name: LibraryHttpSuite.CampaignCharName,
      sourceTemplateId,
    });
    assert.equal(createdWithProvenance.sourceTemplateId, sourceTemplateId);

    await assert.rejects(
      () => api.createCharacter(campaign.id, {
        slug: LibraryHttpSuite.CampaignPlayerSlug,
        name: LibraryHttpSuite.CampaignPlayerName,
        sourceTemplateId: LibraryHttpSuite.BogusId,
      }),
      (err) => err.statusCode === LibraryHttpSuite.StatusBadRequest,
    );

    await assert.rejects(
      () => api.updateCharacter(campaign.id, createdWithProvenance.id, {
        sourceTemplateId,
      }),
      (err) => err.statusCode === LibraryHttpSuite.StatusBadRequest,
    );

    const webpBytes = buildImageBytes(LibraryHttpSuite.MimeWebp, LibraryHttpSuite.WebpPaddingBytes);
    await api.saveCharacterAvatar(campaign.id, createdWithProvenance.id, {
      mimeType: LibraryHttpSuite.MimeWebp,
      dataBase64: webpBytes.toString(LibraryHttpSuite.Base64),
      prompt: LibraryHttpSuite.PromptNormalized,
    });

    const savedCharEmptyRes = await sendHttp(
      started.port,
      started.csrfToken,
      `${LibraryHttpSuite.CampaignsBasePath}/${campaign.id}${LibraryHttpSuite.CharactersSuffix}/${createdWithProvenance.id}${LibraryHttpSuite.SaveToLibrarySuffix}`,
      { method: LibraryHttpSuite.MethodPost },
    );
    assert.equal(savedCharEmptyRes.status, LibraryHttpSuite.StatusCreated);
    const savedCharEmpty = await savedCharEmptyRes.json();
    assert.equal(savedCharEmpty.characterTemplate.label, LibraryHttpSuite.DefaultSavedLabel);
    assert.equal(savedCharEmpty.characterTemplate.role, CharacterTemplateRole.Cast);
    assert.equal(savedCharEmpty.characterTemplate.hasAvatar, true);

    const savedCharCustom = await api.saveCharacterToLibrary(campaign.id, createdWithProvenance.id, {
      label: LibraryHttpSuite.SavedCustomCharLabel,
      role: CharacterTemplateRole.Player,
    });
    assert.equal(savedCharCustom.characterTemplate.label, LibraryHttpSuite.SavedCustomCharLabel);
    assert.equal(savedCharCustom.characterTemplate.role, CharacterTemplateRole.Player);
    assert.equal(savedCharCustom.characterTemplate.tier, CharacterTier.Main);

    await assert.rejects(
      () => api.saveCharacterToLibrary(LibraryHttpSuite.BogusId, createdWithProvenance.id, {}),
      (err) => err.statusCode === LibraryHttpSuite.StatusNotFound,
    );
    await assert.rejects(
      () => api.saveCharacterToLibrary(campaign.id, LibraryHttpSuite.BogusId, {}),
      (err) => err.statusCode === LibraryHttpSuite.StatusNotFound,
    );
    await assert.rejects(
      () => api.saveCharacterToLibrary(campaign.id, createdWithProvenance.id, {
        [LibraryHttpSuite.UnknownFieldKey]: LibraryHttpSuite.UnknownFieldValue,
      }),
      (err) => err.statusCode === LibraryHttpSuite.StatusBadRequest,
    );

    const maxCardEntries = CharacterTemplate.Settings.MaxLorebookEntries + LibraryHttpSuite.One;
    for (let index = LibraryHttpSuite.Zero; index < maxCardEntries; index += LibraryHttpSuite.One) {
      store.createCardEntry(campaign.id, createdWithProvenance.id, {
        kind: EntryKind.Trait,
        text: `${LibraryHttpSuite.CampaignCardEntryPrefix}${index}`,
      });
    }
    await assert.rejects(
      () => api.saveCharacterToLibrary(campaign.id, createdWithProvenance.id, {}),
      (err) => err.statusCode === LibraryHttpSuite.StatusBadRequest,
    );

    store.createGlossaryEntry(campaign.id, {
      term: `${LibraryHttpSuite.CampaignGlossaryPrefix}${LibraryHttpSuite.Zero}`,
      category: LoreCategory.Lore,
      definition: LibraryHttpSuite.CampaignGlossaryDef,
    });

    const savedWorldMin = await api.saveCampaignAsWorldTemplate(campaign.id, {
      name: LibraryHttpSuite.CampaignSavedWorldMinName,
    });
    assert.equal(savedWorldMin.template.name, LibraryHttpSuite.CampaignSavedWorldMinName);
    assert.equal(savedWorldMin.template.entries.length, LibraryHttpSuite.One);
    assert.deepEqual(savedWorldMin.template.defaults, {});

    const savedWorldFull = await api.saveCampaignAsWorldTemplate(campaign.id, {
      name: LibraryHttpSuite.CampaignSavedWorldName,
      description: LibraryHttpSuite.CampaignSavedWorldDesc,
      tags: [LibraryHttpSuite.WorldTagCoast],
      includeEncounters: true,
      includeRules: true,
    });
    assert.equal(savedWorldFull.template.name, LibraryHttpSuite.CampaignSavedWorldName);
    assert.equal(
      savedWorldFull.template.defaults.encounterDefaults.regionNotes,
      LibraryHttpSuite.EncounterRegionNotes,
    );
    assert.equal(savedWorldFull.template.defaults.ruleToggles.length, LibraryHttpSuite.One);
    assert.equal(
      savedWorldFull.template.defaults.ruleToggles[LibraryHttpSuite.Zero].ruleId,
      LibraryHttpSuite.CampaignRuleId,
    );

    await assert.rejects(
      () => api.saveCampaignAsWorldTemplate(LibraryHttpSuite.BogusId, { name: LibraryHttpSuite.CampaignSavedWorldName }),
      (err) => err.statusCode === LibraryHttpSuite.StatusNotFound,
    );
    await assert.rejects(
      () => api.saveCampaignAsWorldTemplate(campaign.id, {
        name: LibraryHttpSuite.CampaignSavedWorldName,
        [LibraryHttpSuite.UnknownFieldKey]: LibraryHttpSuite.UnknownFieldValue,
      }),
      (err) => err.statusCode === LibraryHttpSuite.StatusBadRequest,
    );

    for (let index = LibraryHttpSuite.One; index <= WorldTemplate.Settings.MaxEntries; index += LibraryHttpSuite.One) {
      store.createGlossaryEntry(campaign.id, {
        term: `${LibraryHttpSuite.CampaignGlossaryPrefix}${index}`,
        category: LoreCategory.Lore,
        definition: LibraryHttpSuite.CampaignGlossaryDef,
      });
    }
    await assert.rejects(
      () => api.saveCampaignAsWorldTemplate(campaign.id, { name: LibraryHttpSuite.CampaignSavedWorldName }),
      (err) => err.statusCode === LibraryHttpSuite.StatusBadRequest,
    );
  });
});

describe('WorldsApi library URL encoding & query parameter helpers', () => {
  it('encodes path segments, formats query strings cleanly, and shares versioned avatar URL logic', async () => {
    const capturedRequests = [];
    const api = new WorldsApi({
      baseUrl: LibraryHttpSuite.EmptyText,
      csrfToken: LibraryHttpSuite.WrongCsrfToken,
      fetchImpl: async (url, init) => {
        capturedRequests.push({ url: String(url), method: init.method });
        return new Response(JSON.stringify({ ok: true }), { status: LibraryHttpSuite.StatusOk });
      },
    });

    assert.equal(
      api.characterTemplateAvatarUrl(LibraryHttpSuite.EncodedIdSample),
      `${LibraryHttpSuite.CharacterTemplatesBasePath}${LibraryHttpSuite.Slash}${LibraryHttpSuite.EncodedIdExpected}${LibraryHttpSuite.AvatarSuffix}`,
    );
    assert.equal(
      api.characterTemplateAvatarUrl(LibraryHttpSuite.EncodedIdSample, LibraryHttpSuite.VersionTimestampSample),
      `${LibraryHttpSuite.CharacterTemplatesBasePath}${LibraryHttpSuite.Slash}${LibraryHttpSuite.EncodedIdExpected}${LibraryHttpSuite.AvatarSuffix}${LibraryHttpSuite.QueryPrefix}${LibraryHttpSuite.VersionParam}${LibraryHttpSuite.EqualsSign}${LibraryHttpSuite.VersionTimestampEncoded}`,
    );
    assert.equal(
      api.characterTemplateAvatarUrl(LibraryHttpSuite.EncodedIdSample, LibraryHttpSuite.Space),
      `${LibraryHttpSuite.CharacterTemplatesBasePath}${LibraryHttpSuite.Slash}${LibraryHttpSuite.EncodedIdExpected}${LibraryHttpSuite.AvatarSuffix}`,
    );
    assert.equal(
      api.characterAvatarUrl(
        LibraryHttpSuite.EncodedCampaignIdSample,
        LibraryHttpSuite.EncodedIdSample,
        LibraryHttpSuite.VersionTimestampSample,
      ),
      `${LibraryHttpSuite.CampaignsBasePath}${LibraryHttpSuite.Slash}${LibraryHttpSuite.EncodedCampaignIdExpected}${LibraryHttpSuite.CharactersSuffix}${LibraryHttpSuite.Slash}${LibraryHttpSuite.EncodedIdExpected}${LibraryHttpSuite.AvatarSuffix}${LibraryHttpSuite.QueryPrefix}${LibraryHttpSuite.VersionParam}${LibraryHttpSuite.EqualsSign}${LibraryHttpSuite.VersionTimestampEncoded}`,
    );

    await api.listWorldTemplates({
      limit: LibraryHttpSuite.SampleLimit,
      after: LibraryHttpSuite.SampleCursor,
      q: LibraryHttpSuite.SampleQuery,
    });
    assert.equal(
      capturedRequests[LibraryHttpSuite.Zero].url,
      `${LibraryHttpSuite.WorldTemplatesBasePath}${LibraryHttpSuite.QueryPrefix}${WorldsApi.Library.LimitParam}${LibraryHttpSuite.EqualsSign}${LibraryHttpSuite.SampleLimit}${LibraryHttpSuite.Ampersand}${WorldsApi.Library.AfterParam}${LibraryHttpSuite.EqualsSign}${LibraryHttpSuite.SampleCursor}${LibraryHttpSuite.Ampersand}${WorldsApi.Library.QueryParam}${LibraryHttpSuite.EqualsSign}${LibraryHttpSuite.SampleQuery}`,
    );

    await api.listCharacterTemplates({
      role: CharacterTemplateRole.Player,
      limit: LibraryHttpSuite.SampleLimit,
      q: LibraryHttpSuite.Space,
    });
    assert.equal(
      capturedRequests[LibraryHttpSuite.One].url,
      `${LibraryHttpSuite.CharacterTemplatesBasePath}${LibraryHttpSuite.QueryPrefix}${WorldsApi.Library.LimitParam}${LibraryHttpSuite.EqualsSign}${LibraryHttpSuite.SampleLimit}${LibraryHttpSuite.Ampersand}${WorldsApi.Library.RoleParam}${LibraryHttpSuite.EqualsSign}${CharacterTemplateRole.Player}`,
    );

    await api.saveCampaignAsWorldTemplate(LibraryHttpSuite.EncodedCampaignIdSample, {
      name: LibraryHttpSuite.WorldNameOne,
    });
    assert.equal(
      capturedRequests[LibraryHttpSuite.Two].url,
      `${LibraryHttpSuite.CampaignsBasePath}${LibraryHttpSuite.Slash}${LibraryHttpSuite.EncodedCampaignIdExpected}${LibraryHttpSuite.SaveAsWorldTemplateSuffix}`,
    );
  });
});

describe('Task C2: Library HTTP knowledge depth round-trip & validation', () => {
  const suite = Object.freeze({
    Zero: 0,
    EmptyText: '',
    WorldName: 'Arcane Depth World',
    EntryTerm: 'Moon Gate',
    DeepNotesInitial: 'Opens only when two silver mirrors align.',
    DeepNotesUpdated: 'Requires three silver mirrors during an eclipse.',
    DomainArcaneRaw: ' Arcane ',
    DomainRuinsRaw: 'RUINS',
    DomainMilitary: 'military',
    ExpectedDomainsArcaneRuins: Object.freeze(['arcane', 'ruins']),
    ExpectedDomainsMilitary: Object.freeze(['military']),
    KnowerId: 'char-taryn',
    InvalidArrayValue: 'not-an-array',
    CharLabel: 'Taryn Specialist',
    CharName: 'Taryn',
  });

  it('round-trips deepNotes, knowledgeDomains, and knownBy on WorldTemplate and CharacterTemplate HTTP routes and rejects invalid shapes with 400', async (testContext) => {
    const { api } = await createTestHarness(testContext);

    const createdWorld = await api.createWorldTemplate({
      name: suite.WorldName,
      entries: [
        {
          term: suite.EntryTerm,
          definition: suite.EmptyText,
          deepNotes: suite.DeepNotesInitial,
          knowledgeDomains: [suite.DomainArcaneRaw, suite.DomainRuinsRaw],
          knownBy: [suite.KnowerId],
        },
      ],
    });
    assert.equal(createdWorld.template.entries[suite.Zero].definition, suite.EmptyText);
    assert.equal(createdWorld.template.entries[suite.Zero].deepNotes, suite.DeepNotesInitial);
    assert.deepEqual(createdWorld.template.entries[suite.Zero].knowledgeDomains, [...suite.ExpectedDomainsArcaneRuins]);
    assert.deepEqual(createdWorld.template.entries[suite.Zero].knownBy, [suite.KnowerId]);

    const updatedWorld = await api.updateWorldTemplate(createdWorld.template.id, {
      entries: [
        {
          term: suite.EntryTerm,
          definition: suite.EmptyText,
          deepNotes: suite.DeepNotesUpdated,
          knowledgeDomains: [suite.DomainMilitary],
          knownBy: [],
        },
      ],
    });
    assert.equal(updatedWorld.template.entries[suite.Zero].deepNotes, suite.DeepNotesUpdated);
    assert.deepEqual(updatedWorld.template.entries[suite.Zero].knowledgeDomains, [...suite.ExpectedDomainsMilitary]);
    assert.deepEqual(updatedWorld.template.entries[suite.Zero].knownBy, []);

    await assert.rejects(
      () => api.createWorldTemplate({
        name: suite.WorldName,
        entries: [
          {
            term: suite.EntryTerm,
            definition: suite.EmptyText,
            deepNotes: suite.EmptyText,
            secretNotes: suite.EmptyText,
          },
        ],
      }),
      (err) => err.statusCode === LibraryHttpSuite.StatusBadRequest,
    );
    await assert.rejects(
      () => api.createWorldTemplate({
        name: suite.WorldName,
        entries: [
          {
            term: suite.EntryTerm,
            deepNotes: suite.DeepNotesInitial,
            knowledgeDomains: suite.InvalidArrayValue,
          },
        ],
      }),
      (err) => err.statusCode === LibraryHttpSuite.StatusBadRequest,
    );

    const createdChar = await api.createCharacterTemplate({
      role: CharacterTemplateRole.Cast,
      label: suite.CharLabel,
      name: suite.CharName,
      knowledgeDomains: [suite.DomainArcaneRaw, suite.DomainRuinsRaw],
    });
    assert.deepEqual(createdChar.characterTemplate.knowledgeDomains, [...suite.ExpectedDomainsArcaneRuins]);

    const fetchedChar = await api.getCharacterTemplate(createdChar.characterTemplate.id);
    assert.deepEqual(fetchedChar.characterTemplate.knowledgeDomains, [...suite.ExpectedDomainsArcaneRuins]);

    const updatedChar = await api.updateCharacterTemplate(createdChar.characterTemplate.id, {
      knowledgeDomains: [suite.DomainMilitary],
    });
    assert.deepEqual(updatedChar.characterTemplate.knowledgeDomains, [...suite.ExpectedDomainsMilitary]);

    await assert.rejects(
      () => api.updateCharacterTemplate(createdChar.characterTemplate.id, {
        knowledgeDomains: suite.InvalidArrayValue,
      }),
      (err) => err.statusCode === LibraryHttpSuite.StatusBadRequest,
    );
  });
});

describe('Library HTTP API: Wave 3 providerOptions on template avatar generation', () => {
  it('passes resolved providerOptions for OpenAI and BFL models and {} for Meta and unknown models', async (testContext) => {
    const waveThree = Object.freeze({
      OpenAiModel: 'openai/gpt-image-2',
      BflModel: 'black-forest-labs/flux.2-pro',
      MuseModel: 'meta/muse-image-2',
      UnknownModel: 'custom-vendor/unlisted-avatar-v1',
      SlugOpenAi: 'openai',
      SlugBfl: 'black-forest-labs',
      SlugMeta: 'meta',
      KeyModeration: 'moderation',
      KeySafetyTolerance: 'safety_tolerance',
      ModerationLow: 'low',
      ToleranceFive: 5,
      Zero: 0,
      One: 1,
      Two: 2,
      Three: 3,
      HighLimit: 50,
      PromptText: 'Oil portrait of Lyra, warm lantern light.',
    });
    const tempDir = createTempDir(testContext);
    const config = createTestConfig(tempDir);
    WorldsConfig.writeSecrets(config.secretsPath, { openRouterApiKey: LibraryHttpSuite.ApiKeyValue });
    const pngBase64 = buildImageBytes(LibraryHttpSuite.MimePng).toString(LibraryHttpSuite.Base64);

    const modelCatalog = new ModelCatalog({
      cachePath: path.join(tempDir, LibraryHttpSuite.ModelCacheFileName),
      fetchImpl: async (url) => {
        if (url === LibraryHttpSuite.CatalogUrl) {
          return new Response(JSON.stringify({ data: [] }), { status: LibraryHttpSuite.StatusOk });
        }
        if (url === LibraryHttpSuite.ImagesCatalogUrl) {
          return new Response(JSON.stringify({
            data: [
              { id: waveThree.OpenAiModel, architecture: { output_modalities: [LibraryHttpSuite.ModalityImage] } },
              { id: waveThree.BflModel, architecture: { output_modalities: [LibraryHttpSuite.ModalityImage] } },
              { id: waveThree.MuseModel, architecture: { output_modalities: [LibraryHttpSuite.ModalityImage] } },
            ],
          }), { status: LibraryHttpSuite.StatusOk });
        }
        if (url.includes(waveThree.OpenAiModel)) {
          return new Response(JSON.stringify({
            id: waveThree.OpenAiModel,
            endpoints: [{ provider_slug: waveThree.SlugOpenAi, allowed_passthrough_parameters: [waveThree.KeyModeration] }],
          }), { status: LibraryHttpSuite.StatusOk });
        }
        if (url.includes(waveThree.BflModel)) {
          return new Response(JSON.stringify({
            id: waveThree.BflModel,
            endpoints: [{ provider_slug: waveThree.SlugBfl, allowed_passthrough_parameters: [waveThree.KeySafetyTolerance] }],
          }), { status: LibraryHttpSuite.StatusOk });
        }
        return new Response(JSON.stringify({
          id: waveThree.MuseModel,
          endpoints: [{ provider_slug: waveThree.SlugMeta, allowed_passthrough_parameters: [] }],
        }), { status: LibraryHttpSuite.StatusOk });
      },
    });
    await modelCatalog.listModels();

    const store = new SqliteStore(config.dbPath);
    store.updateSettings({
      imageModeration: waveThree.ModerationLow,
      imageSafetyTolerance: waveThree.ToleranceFive,
    });
    const recordedGenerateArgs = [];
    const client = new OpenRouterClient({
      apiKeyProvider: () => LibraryHttpSuite.ApiKeyValue,
      retryOptions: { delaysMs: [] },
      fetchImpl: async () => new Response(JSON.stringify({
        created: LibraryHttpSuite.CreatedTimestamp,
        data: [{ b64_json: pngBase64, media_type: LibraryHttpSuite.MimePng }],
      }), { status: LibraryHttpSuite.StatusOk }),
    });
    const originalGenerateImage = client.generateImage.bind(client);
    client.generateImage = async (generateOptions) => {
      recordedGenerateArgs.push(generateOptions);
      return await originalGenerateImage(generateOptions);
    };

    const server = await WorldsServer.create({
      config,
      store,
      client,
      modelCatalog,
      rateLimiter: new RateLimiter({ apiLimit: waveThree.HighLimit, llmLimit: waveThree.HighLimit }),
    });
    testContext.after(async () => {
      await server.stop();
    });
    const started = await server.start();
    const api = new WorldsApi({
      baseUrl: started.url,
      csrfToken: started.csrfToken,
      fetchImpl: (url, init = {}) => fetch(url, {
        ...init,
        headers: { ...(init.headers ?? {}), [LibraryHttpSuite.HeaderOrigin]: started.url },
      }),
    });

    const createdChar = await api.createCharacterTemplate({
      role: CharacterTemplateRole.Cast,
      label: LibraryHttpSuite.CastLabel,
      name: LibraryHttpSuite.CastName,
    });
    const templateId = createdChar.characterTemplate.id;

    for (const modelId of [waveThree.OpenAiModel, waveThree.BflModel, waveThree.MuseModel, waveThree.UnknownModel]) {
      await api.generateCharacterTemplateAvatar(templateId, {
        model: modelId,
        prompt: waveThree.PromptText,
      });
    }

    assert.deepEqual(recordedGenerateArgs[waveThree.Zero].providerOptions, {
      [waveThree.SlugOpenAi]: { [waveThree.KeyModeration]: waveThree.ModerationLow },
    });
    assert.deepEqual(recordedGenerateArgs[waveThree.One].providerOptions, {
      [waveThree.SlugBfl]: { [waveThree.KeySafetyTolerance]: waveThree.ToleranceFive },
    });
    assert.deepEqual(recordedGenerateArgs[waveThree.Two].providerOptions, {});
    assert.deepEqual(recordedGenerateArgs[waveThree.Three].providerOptions, {});
  });
});
