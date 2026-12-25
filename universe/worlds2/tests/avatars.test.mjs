import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { describe, it } from 'node:test';
import { WorldsApi } from '../public/api.mjs';
import { WorldsConfig } from '../src/config.mjs';
import { RateLimiter } from '../src/http/RateLimiter.mjs';
import { ModelCatalog } from '../src/openrouter/ModelCatalog.mjs';
import { OpenRouterClient } from '../src/openrouter/OpenRouterClient.mjs';
import { ReplyLog } from '../src/openrouter/ReplyLog.mjs';
import { ReplyLogAction } from '../src/openrouter/ReplyLogAction.mjs';
import { WorldsServer } from '../src/server.mjs';
import { AvatarImage } from '../src/store/AvatarImage.mjs';
import { SchemaUpgrades } from '../src/store/SchemaUpgrades.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { CharacterTier } from '../src/store/enums/CharacterTier.mjs';
import { SpendStage } from '../src/store/enums/SpendStage.mjs';

const AvatarsSuite = Object.freeze({
  MemoryDb: ':memory:',
  TempPrefix: 'worlds-avatars-test-',
  Utf8: 'utf8',
  Base64: 'base64',
  EmptyText: '',
  Newline: '\n',
  Space: ' ',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  V13Version: 13,
  V14Version: 14,
  CacheVersionV2: 2,
  CacheVersionV6: 6,
  FillByte: 0x41,
  MethodGet: 'GET',
  MethodPut: 'PUT',
  MethodPost: 'POST',
  MethodDelete: 'DELETE',
  HeaderOrigin: 'Origin',
  HeaderCsrf: 'X-Worlds-CSRF',
  HeaderIfNoneMatch: 'If-None-Match',
  HeaderContentTypeRequest: 'Content-Type',
  HeaderContentType: 'content-type',
  HeaderCacheControl: 'cache-control',
  HeaderETag: 'etag',
  HeaderCsp: 'content-security-policy',
  ContentTypeJson: 'application/json',
  StringType: 'string',
  ExpectedCsp: "default-src 'self'; img-src 'self' blob: data:; frame-ancestors 'none'; form-action 'none'",
  ExpectedImmutableCacheControl: 'private, max-age=31536000, immutable',
  ExpectedNoStoreCacheControl: 'no-store',
  WeakETagPrefix: 'W/',
  MimeWebp: 'image/webp',
  MimeJpeg: 'image/jpeg',
  MimePng: 'image/png',
  MimeSvg: 'image/svg+xml',
  MimeHtml: 'text/html',
  MimeGif: 'image/gif',
  WebpHeaderBytes: Object.freeze([
    0x52, 0x49, 0x46, 0x46,
    0x24, 0x00, 0x00, 0x00,
    0x57, 0x45, 0x42, 0x50,
    0x56, 0x50, 0x38, 0x20,
  ]),
  JpegHeaderBytes: Object.freeze([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]),
  PngHeaderBytes: Object.freeze([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]),
  PromptText: 'Oil portrait of Lyra, silver eyes, twilight lighting.',
  PromptTextUpdated: 'Charcoal sketch of Lyra in tavern light.',
  PromptPadded: '  Crisp ink portrait.  ',
  PromptNormalized: 'Crisp ink portrait.',
  BadNulPrompt: 'bad\0prompt',
  BadMultilineModel: 'bad\nmodel',
  InvalidModelNumber: 42,
  OverPromptLength: 2001,
  PromptChar: 'x',
  OversizedOffset: 128,
  StatusOk: 200,
  StatusNotModified: 304,
  StatusBadRequest: 400,
  StatusForbidden: 403,
  StatusNotFound: 404,
  StatusPayloadTooLarge: 413,
  StatusUnprocessable: 422,
  StatusTooManyRequests: 429,
  StatusBadGateway: 502,
  StatusServiceUnavailable: 503,
  ApiKeyValue: 'sk-test-avatar-key-999',
  ImageOnlyModel: 'provider/image-only',
  MultimodalModel: 'provider/multi-modal',
  TextOnlyModel: 'provider/text-only',
  InvalidModelId: 'bad model id',
  CampaignTitleOne: 'Eldoria',
  CampaignTitleTwo: 'Shadowfen',
  CampaignIdOne: 'camp-1',
  CharSlugOne: 'lyra',
  CharNameOne: 'Lyra',
  CharSlugTwo: 'kael',
  CharNameTwo: 'Kael',
  AliasSilverEye: 'Silver-Eye',
  FactFieldEyes: 'eyes',
  FactIdOne: 'fact-1',
  BogusId: 'nonexistent-id',
  AspectRatioSquare: '1:1',
  ModalityImage: 'image',
  ModalityImagePadded: ' IMAGE ',
  ModalityText: 'text',
  ModelNameImageOnly: 'Image Only',
  ModelNameMultimodal: 'Multi Modal',
  ModelNameTextOnly: 'Text Only',
  ContextLengthDefault: 4096,
  PromptCostPerMillion: 0.1,
  CompletionCostPerMillion: 0.2,
  EndpointProviderName: 'primary',
  NotFoundBody: 'not found',
  ModalitiesKey: 'modalities',
  RefusalMessage: 'Your request was rejected by our safety moderation system.',
  SvgMarkup: '<svg xmlns="http://www.w3.org/2000/svg"></svg>',
  HtmlMarkup: '<html><body>nope</body></html>',
  CorruptBase64: 'not!valid!base64==',
  BadPadBase64: 'YWJj=',
  NonCanonicalJpegBase64: '/9j/AB==',
  NonCanonicalJpegDataUri: 'data:image/jpeg;base64,/9j/AB==',
  LargePngTargetBytes: 3 * 1024 * 1024,
  DataPngBase64Prefix: 'data:image/png;base64,',
  StrictBase64RejectCases: Object.freeze(['====', 'A===', 'AB=C', '/9j/AB==']),
  JsonEscapedLeakSecretBase64: 'PHN2Zz5TRUNSRVRfQkFTRTY0X0xFQUs8L3N2Zz4=',
  JsonEscapedLeakPayloadTemplate: '{"error":{"message":"Upstream failure data:image\\/png;base64,PHN2Zz5TRUNSRVRfQkFTRTY0X0xFQUs8L3N2Zz4="}}',
  JsonEscapedB64LeakTemplate: '{"error":{"message":"Upstream failure","metadata":{"raw":"{\\"data\\":[{\\"b64_json\\":\\"PHN2Zz5TRUNSRVRfQkFTRTY0X0xFQUs8L3N2Zz4=\\"}]}"}}}',
  DataImagePrefix: 'data:image/',
  CreatedTimestamp: 1748372400,
  SpendIdPrefix: 'spend-',
  SsrfUrls: Object.freeze([
    'https://evil.example/avatar.png',
    'http://127.0.0.1:8080/avatar.png',
    'file:///etc/passwd',
    'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
    'data:text/html;base64,PGh0bWw+PC9odG1sPg==',
  ]),
  SmallLimitBytes: 16,
  WebpPaddingBytes: 12,
  JpegPaddingBytes: 8,
  PngPaddingBytes: 8,
  PromptTokens: 24,
  CompletionTokens: 10,
  CostUsd: 0.004,
  NowMs: 1_780_000_000_000,
  LoopbackOriginPrefix: 'http://127.0.0.1:',
  EndpointTemplatePrefix: 'https://openrouter.ai/api/v1/models/',
  ImageEndpointTemplatePrefix: 'https://openrouter.ai/api/v1/images/models/',
  EndpointTemplateSuffix: '/endpoints',
  CatalogUrl: 'https://openrouter.ai/api/v1/models',
  ImagesCatalogUrl: 'https://openrouter.ai/api/v1/images/models',
  ImagesPath: '/images',
  OpenRouterBaseUrl: 'https://openrouter.ai/api/v1',
  LlmRateLimit: 4,
  ApiRateLimit: 100,
  HealthRoute: '/api/health',
  GenerateSuffix: '/generate',
  StaleVersionParam: 'stale-version',
  UpgradeDbName: 'v13-upgrade.sqlite',
  ModelsCacheName: 'models-cache.json',
  ReplyLogsDir: 'reply-logs',
  ReplyLogsErrorsDir: 'reply-logs-errors',
  ReplyLogsEscapedDir: 'reply-logs-escaped',
  LocalDirName: 'local',
  LocalCfgDirName: 'local-cfg',
  DbFileName: 'worlds.sqlite',
  SecretsFileName: 'secrets.json',
  SyncStateFileName: 'sync-state.json',
  ConflictsDirName: 'conflicts',
  ServerLogFileName: 'worlds.log',
  ModelCacheFileName: 'model-cache.json',
  CharacterAvatarsTable: 'character_avatars',
  DropAvatarsTableSql: 'DROP TABLE character_avatars',
  PragmaUserVersionSql: 'PRAGMA user_version',
  CountAvatarsSql: 'SELECT COUNT(*) AS total FROM character_avatars',
  ImageBlobProp: 'imageBlob',
  ImageBlobColumn: 'image_blob',
});

/**
 * @param {import('node:test').TestContext} testContext
 * @returns {string}
 * @throws {Error}
 */
function createTempDir(testContext) {
  const dirPath = fs.mkdtempSync(path.join(os.tmpdir(), AvatarsSuite.TempPrefix));
  testContext.after(() => {
    fs.rmSync(dirPath, { recursive: true, force: true });
  });
  return dirPath;
}

/**
 * @param {string} tempDir
 * @param {string} localSubdir
 * @param {string | null} envApiKey
 * @returns {{port: number, rootDir: string, localDir: string, dbPath: string, secretsPath: string, syncStatePath: string, conflictsDir: string, envApiKey: string | null, replyLogDir: string, serverLogPath: string, modelCachePath: string, logReplies: boolean, logRequests: boolean, logServer: boolean, r2: null}}
 * @throws {Error}
 */
function createTestConfig(tempDir, localSubdir, envApiKey) {
  const localDir = path.join(tempDir, localSubdir);
  fs.mkdirSync(localDir, { recursive: true });
  return {
    port: AvatarsSuite.Zero,
    rootDir: tempDir,
    localDir,
    dbPath: path.join(localDir, AvatarsSuite.DbFileName),
    secretsPath: path.join(localDir, AvatarsSuite.SecretsFileName),
    syncStatePath: path.join(localDir, AvatarsSuite.SyncStateFileName),
    conflictsDir: path.join(localDir, AvatarsSuite.ConflictsDirName),
    envApiKey,
    replyLogDir: path.join(localDir, AvatarsSuite.ReplyLogsDir),
    serverLogPath: path.join(localDir, AvatarsSuite.ServerLogFileName),
    modelCachePath: path.join(localDir, AvatarsSuite.ModelCacheFileName),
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
function buildImageBytes(mimeType, extraBytes = AvatarsSuite.Zero) {
  let headerBytes;
  if (mimeType === AvatarsSuite.MimeWebp) {
    headerBytes = Buffer.from(AvatarsSuite.WebpHeaderBytes);
  } else if (mimeType === AvatarsSuite.MimeJpeg) {
    headerBytes = Buffer.from(AvatarsSuite.JpegHeaderBytes);
  } else if (mimeType === AvatarsSuite.MimePng) {
    headerBytes = Buffer.from(AvatarsSuite.PngHeaderBytes);
  } else {
    throw new RangeError(`Unsupported test MIME: ${mimeType}`);
  }
  if (extraBytes <= AvatarsSuite.Zero) {
    return headerBytes;
  }
  return Buffer.concat([headerBytes, Buffer.alloc(extraBytes, AvatarsSuite.FillByte)]);
}

/**
 * @param {string} mimeType
 * @param {number} [extraBytes]
 * @returns {string}
 * @throws {RangeError}
 */
function buildDataUri(mimeType, extraBytes = AvatarsSuite.Zero) {
  const base64 = buildImageBytes(mimeType, extraBytes).toString(AvatarsSuite.Base64);
  return `data:${mimeType};base64,${base64}`;
}

/**
 * @param {string} logDir
 * @returns {string}
 * @throws {Error}
 */
function readAllLogContents(logDir) {
  return fs
    .readdirSync(logDir)
    .map((fileName) => fs.readFileSync(path.join(logDir, fileName), AvatarsSuite.Utf8))
    .join(AvatarsSuite.Newline);
}

/**
 * @param {number} port
 * @param {string} csrfToken
 * @param {string} routePath
 * @param {{method?: string, body?: unknown, includeCsrf?: boolean, headers?: Record<string, string>}} [options]
 * @returns {Promise<Response>}
 * @throws {Error}
 */
async function sendHttp(
  port,
  csrfToken,
  routePath,
  { method = AvatarsSuite.MethodGet, body, includeCsrf = true, headers = {} } = {},
) {
  const requestHeaders = { ...headers };
  if (method !== AvatarsSuite.MethodGet && includeCsrf) {
    requestHeaders[AvatarsSuite.HeaderOrigin] = `${AvatarsSuite.LoopbackOriginPrefix}${port}`;
    requestHeaders[AvatarsSuite.HeaderCsrf] = csrfToken;
  }
  const init = { method, headers: requestHeaders };
  if (body !== undefined) {
    requestHeaders[AvatarsSuite.HeaderContentTypeRequest] = AvatarsSuite.ContentTypeJson;
    init.body = JSON.stringify(body);
  }
  return await fetch(`${AvatarsSuite.LoopbackOriginPrefix}${port}${routePath}`, init);
}

describe('AvatarImage validation & SSRF guards', () => {
  it('accepts valid WebP, JPEG, and PNG buffers and data URIs', () => {
    assert.deepEqual(AvatarImage.Settings.AllowedMimeTypes, [
      AvatarsSuite.MimeWebp,
      AvatarsSuite.MimeJpeg,
      AvatarsSuite.MimePng,
    ]);
    for (const mimeType of AvatarImage.Settings.AllowedMimeTypes) {
      assert.equal(AvatarImage.isAllowedMimeType(mimeType), true);
      const rawBytes = buildImageBytes(mimeType);
      assert.equal(AvatarImage.matchesMagicBytes(mimeType, rawBytes), true);

      const decoded = AvatarImage.decodeAndValidate(mimeType, rawBytes.toString(AvatarsSuite.Base64));
      assert.equal(decoded.mimeType, mimeType);
      assert.equal(decoded.byteLength, rawBytes.length);
      assert.deepEqual(decoded.imageBlob, rawBytes);

      const parsedUri = AvatarImage.parseDataUri(buildDataUri(mimeType));
      assert.equal(parsedUri.mimeType, mimeType);
      assert.deepEqual(parsedUri.imageBlob, rawBytes);
    }
  });

  it('rejects MIME/magic mismatches, SVG/HTML, corrupt or non-canonical base64, oversized blobs, and SSRF URIs', () => {
    assert.equal(AvatarImage.isAllowedMimeType(AvatarsSuite.MimeSvg), false);
    assert.equal(AvatarImage.isAllowedMimeType(AvatarsSuite.MimeHtml), false);
    assert.equal(AvatarImage.isAllowedMimeType(AvatarsSuite.MimeGif), false);

    const jpegBase64 = buildImageBytes(AvatarsSuite.MimeJpeg).toString(AvatarsSuite.Base64);
    assert.throws(
      () => AvatarImage.decodeAndValidate(AvatarsSuite.MimePng, jpegBase64),
      (err) => err instanceof RangeError && err.statusCode === AvatarsSuite.StatusBadRequest,
    );

    const svgBase64 = Buffer.from(AvatarsSuite.SvgMarkup, AvatarsSuite.Utf8).toString(AvatarsSuite.Base64);
    assert.throws(
      () => AvatarImage.decodeAndValidate(AvatarsSuite.MimeSvg, svgBase64),
      (err) => err instanceof RangeError && err.statusCode === AvatarsSuite.StatusBadRequest,
    );

    const htmlBase64 = Buffer.from(AvatarsSuite.HtmlMarkup, AvatarsSuite.Utf8).toString(AvatarsSuite.Base64);
    assert.throws(
      () => AvatarImage.decodeAndValidate(AvatarsSuite.MimePng, htmlBase64),
      (err) => err instanceof RangeError && err.statusCode === AvatarsSuite.StatusBadRequest,
    );

    for (const badBase64 of [
      AvatarsSuite.EmptyText,
      AvatarsSuite.CorruptBase64,
      AvatarsSuite.BadPadBase64,
      `${AvatarsSuite.Space}${jpegBase64}`,
      AvatarsSuite.NonCanonicalJpegBase64,
    ]) {
      assert.throws(
        () => AvatarImage.decodeAndValidate(AvatarsSuite.MimeJpeg, badBase64),
        (err) => err instanceof RangeError && err.statusCode === AvatarsSuite.StatusBadRequest,
      );
    }

    assert.throws(
      () => AvatarImage.parseDataUri(AvatarsSuite.NonCanonicalJpegDataUri),
      (err) => err instanceof RangeError && err.statusCode === AvatarsSuite.StatusBadRequest,
    );

    const oversizedPng = buildImageBytes(
      AvatarsSuite.MimePng,
      AvatarImage.Settings.MaxBytes + AvatarsSuite.OversizedOffset,
    );
    assert.throws(
      () => AvatarImage.decodeAndValidate(AvatarsSuite.MimePng, oversizedPng.toString(AvatarsSuite.Base64)),
      (err) => err instanceof RangeError && err.statusCode === AvatarsSuite.StatusPayloadTooLarge,
    );

    for (const badUri of AvatarsSuite.SsrfUrls) {
      assert.throws(
        () => AvatarImage.parseDataUri(badUri),
        (err) => err instanceof RangeError && err.statusCode === AvatarsSuite.StatusBadRequest,
      );
    }

    const oversizedUri = buildDataUri(AvatarsSuite.MimeWebp, AvatarsSuite.SmallLimitBytes + AvatarsSuite.OversizedOffset);
    assert.throws(
      () => AvatarImage.parseDataUri(oversizedUri, { maxBytes: AvatarsSuite.SmallLimitBytes }),
      (err) => err instanceof RangeError && err.statusCode === AvatarsSuite.StatusPayloadTooLarge,
    );

    assert.equal(AvatarImage.normalizePrompt(AvatarsSuite.PromptPadded), AvatarsSuite.PromptNormalized);
    assert.throws(() => AvatarImage.normalizePrompt(AvatarsSuite.BadNulPrompt), RangeError);
    assert.throws(
      () => AvatarImage.normalizePrompt(AvatarsSuite.PromptChar.repeat(AvatarsSuite.OverPromptLength)),
      RangeError,
    );
  });

  it('decodes and parses a 3 MB PNG without call-stack overflow while rejecting malformed padding and non-canonical base64', () => {
    const extraBytes = AvatarsSuite.LargePngTargetBytes - AvatarsSuite.PngHeaderBytes.length;
    const largePngBytes = buildImageBytes(AvatarsSuite.MimePng, extraBytes);
    assert.equal(largePngBytes.length, AvatarsSuite.LargePngTargetBytes);
    const largePngBase64 = largePngBytes.toString(AvatarsSuite.Base64);

    const decoded = AvatarImage.decodeAndValidate(AvatarsSuite.MimePng, largePngBase64, {
      maxBytes: AvatarImage.Settings.MaxGeneratedBytes,
    });
    assert.equal(decoded.mimeType, AvatarsSuite.MimePng);
    assert.equal(decoded.byteLength, AvatarsSuite.LargePngTargetBytes);
    assert.equal(decoded.imageBlob.length, AvatarsSuite.LargePngTargetBytes);

    const parsedUri = AvatarImage.parseDataUri(`${AvatarsSuite.DataPngBase64Prefix}${largePngBase64}`);
    assert.equal(parsedUri.mimeType, AvatarsSuite.MimePng);
    assert.equal(parsedUri.byteLength, AvatarsSuite.LargePngTargetBytes);
    assert.equal(parsedUri.dataBase64, largePngBase64);

    for (const invalidCandidate of AvatarsSuite.StrictBase64RejectCases) {
      assert.throws(
        () => AvatarImage.decodeAndValidate(AvatarsSuite.MimeJpeg, invalidCandidate),
        (err) => err instanceof RangeError && err.statusCode === AvatarsSuite.StatusBadRequest,
      );
    }
  });
});

describe('SchemaUpgrades v13 -> v14 & SqliteStore character avatars', () => {
  it('upgrades v13 to v14 idempotently without bumping local_change_seq and cascades deletes', (testContext) => {
    const tempDir = createTempDir(testContext);
    const dbPath = path.join(tempDir, AvatarsSuite.UpgradeDbName);
    const initialStore = new SqliteStore(dbPath);
    const campaign = initialStore.createCampaign({ title: AvatarsSuite.CampaignTitleOne });
    const charOne = initialStore.createCharacter(campaign.id, {
      slug: AvatarsSuite.CharSlugOne,
      name: AvatarsSuite.CharNameOne,
    });
    const seqBeforeUpgrade = initialStore.getLocalChangeSeq();
    initialStore.close();

    const rawDb = new DatabaseSync(dbPath);
    rawDb.exec(AvatarsSuite.DropAvatarsTableSql);
    rawDb.exec(`${AvatarsSuite.PragmaUserVersionSql} = ${AvatarsSuite.V13Version}`);
    rawDb.close();

    const upgradedStore = new SqliteStore(dbPath);
    testContext.after(() => upgradedStore.close());
    assert.equal(upgradedStore.getLocalChangeSeq(), seqBeforeUpgrade);

    const checkDb = new DatabaseSync(dbPath);
    assert.equal(
      Number(checkDb.prepare(AvatarsSuite.PragmaUserVersionSql).get().user_version),
      SchemaUpgrades.Latest,
    );
    assert.equal(SchemaUpgrades.hasTable(checkDb, AvatarsSuite.CharacterAvatarsTable), true);
    SchemaUpgrades.steps.find((step) => step.version === AvatarsSuite.V14Version).apply(checkDb);
    checkDb.close();

    const webpBytes = buildImageBytes(AvatarsSuite.MimeWebp, AvatarsSuite.WebpPaddingBytes);
    upgradedStore.upsertCharacterAvatar(campaign.id, charOne.id, {
      mimeType: AvatarsSuite.MimeWebp,
      imageBlob: webpBytes,
      prompt: AvatarsSuite.PromptText,
    });
    assert.notEqual(upgradedStore.getCharacterAvatar(campaign.id, charOne.id), null);

    assert.equal(upgradedStore.deleteCharacter(campaign.id, charOne.id), true);
    assert.equal(upgradedStore.getCharacterAvatar(campaign.id, charOne.id), null);

    const charTwo = upgradedStore.createCharacter(campaign.id, {
      slug: AvatarsSuite.CharSlugTwo,
      name: AvatarsSuite.CharNameTwo,
    });
    upgradedStore.upsertCharacterAvatar(campaign.id, charTwo.id, {
      mimeType: AvatarsSuite.MimeJpeg,
      imageBlob: buildImageBytes(AvatarsSuite.MimeJpeg, AvatarsSuite.JpegPaddingBytes),
      prompt: AvatarsSuite.PromptText,
    });
    assert.equal(upgradedStore.deleteCampaign(campaign.id), true);
    const verifyEmptyDb = new DatabaseSync(dbPath);
    const remainingCount = Number(verifyEmptyDb.prepare(AvatarsSuite.CountAvatarsSql).get().total);
    verifyEmptyDb.close();
    assert.equal(remainingCount, AvatarsSuite.Zero);
  });

  it('projects avatar metadata across all character queries without leaking blobs or overwriting updatedAt', (testContext) => {
    const store = new SqliteStore(AvatarsSuite.MemoryDb);
    testContext.after(() => store.close());

    const campOne = store.createCampaign({ title: AvatarsSuite.CampaignTitleOne });
    const campTwo = store.createCampaign({ title: AvatarsSuite.CampaignTitleTwo });
    const createdChar = store.createCharacter(campOne.id, {
      slug: AvatarsSuite.CharSlugOne,
      name: AvatarsSuite.CharNameOne,
      tier: CharacterTier.Main,
    });
    assert.equal(createdChar.hasAvatar, false);
    assert.equal(createdChar.avatarUpdatedAt, null);
    assert.equal(createdChar.avatarPrompt, AvatarsSuite.EmptyText);

    const charUpdatedAtBefore = createdChar.updatedAt;
    const pngBytes = buildImageBytes(AvatarsSuite.MimePng, AvatarsSuite.PngPaddingBytes);
    const seqBeforeUpsert = store.getLocalChangeSeq();
    const afterUpsert = store.upsertCharacterAvatar(campOne.id, createdChar.id, {
      mimeType: AvatarsSuite.MimePng,
      imageBlob: pngBytes,
      prompt: AvatarsSuite.PromptPadded,
    });
    assert.equal(store.getLocalChangeSeq(), seqBeforeUpsert + AvatarsSuite.One);
    assert.equal(afterUpsert.hasAvatar, true);
    assert.equal(typeof afterUpsert.avatarUpdatedAt, AvatarsSuite.StringType);
    assert.equal(afterUpsert.avatarPrompt, AvatarsSuite.PromptNormalized);
    assert.equal(afterUpsert.updatedAt, charUpdatedAtBefore);
    assert.equal(Object.hasOwn(afterUpsert, AvatarsSuite.ImageBlobProp), false);
    assert.equal(Object.hasOwn(afterUpsert, AvatarsSuite.ImageBlobColumn), false);

    assert.equal(store.getCharacterAvatar(campTwo.id, createdChar.id), null);
    assert.equal(
      store.upsertCharacterAvatar(campTwo.id, createdChar.id, { mimeType: AvatarsSuite.MimePng, imageBlob: pngBytes }),
      null,
    );
    assert.equal(store.deleteCharacterAvatar(campTwo.id, createdChar.id), null);

    const listed = store.listCharacters(campOne.id);
    assert.equal(listed.items[AvatarsSuite.Zero].hasAvatar, true);
    assert.equal(listed.items[AvatarsSuite.Zero].avatarUpdatedAt, afterUpsert.avatarUpdatedAt);
    assert.equal(Object.hasOwn(listed.items[AvatarsSuite.Zero], AvatarsSuite.ImageBlobProp), false);

    const fetched = store.getCharacter(campOne.id, createdChar.id);
    assert.equal(fetched.hasAvatar, true);
    assert.equal(fetched.avatarPrompt, AvatarsSuite.PromptNormalized);

    const patched = store.updateCharacter(campOne.id, createdChar.id, { aliases: [AvatarsSuite.AliasSilverEye] });
    assert.equal(patched.hasAvatar, true);
    assert.equal(patched.avatarUpdatedAt, afterUpsert.avatarUpdatedAt);

    const filed = store.setCardFiledFactIds(campOne.id, createdChar.id, {
      [AvatarsSuite.FactFieldEyes]: AvatarsSuite.FactIdOne,
    });
    assert.equal(filed.hasAvatar, true);
    assert.equal(filed.avatarPrompt, AvatarsSuite.PromptNormalized);

    const brainChars = store.listBrainCharacters(campOne.id);
    assert.equal(brainChars.items.length, AvatarsSuite.One);

    const seqBeforeDelete = store.getLocalChangeSeq();
    const afterDelete = store.deleteCharacterAvatar(campOne.id, createdChar.id);
    assert.equal(store.getLocalChangeSeq(), seqBeforeDelete + AvatarsSuite.One);
    assert.equal(afterDelete.hasAvatar, false);
    assert.equal(afterDelete.avatarUpdatedAt, null);
    assert.equal(afterDelete.avatarPrompt, AvatarsSuite.EmptyText);

    const seqBeforeNoopDelete = store.getLocalChangeSeq();
    const afterNoopDelete = store.deleteCharacterAvatar(campOne.id, createdChar.id);
    assert.equal(store.getLocalChangeSeq(), seqBeforeNoopDelete);
    assert.equal(afterNoopDelete.hasAvatar, false);
  });

  it('persists avatarImageModel setting and tracks changes accurately', (testContext) => {
    const store = new SqliteStore(AvatarsSuite.MemoryDb);
    testContext.after(() => store.close());

    assert.equal(store.getSettings().avatarImageModel, AvatarsSuite.EmptyText);
    const seqBefore = store.getLocalChangeSeq();
    const updated = store.updateSettings({
      avatarImageModel: `${AvatarsSuite.Space}${AvatarsSuite.ImageOnlyModel}${AvatarsSuite.Space}`,
    });
    assert.equal(updated.avatarImageModel, AvatarsSuite.ImageOnlyModel);
    assert.equal(store.getLocalChangeSeq(), seqBefore + AvatarsSuite.One);

    const seqUnchanged = store.getLocalChangeSeq();
    store.updateSettings({ avatarImageModel: AvatarsSuite.ImageOnlyModel });
    assert.equal(store.getLocalChangeSeq(), seqUnchanged);

    assert.throws(() => store.updateSettings({ avatarImageModel: AvatarsSuite.InvalidModelNumber }), TypeError);
    assert.throws(() => store.updateSettings({ avatarImageModel: AvatarsSuite.BadMultilineModel }), RangeError);
  });
});

describe('ModelCatalog v3 output_modalities & getModel', () => {
  it('parses output_modalities, persists v3 cache, ignores stale v2 cache, and exposes getModel()', async (testContext) => {
    const tempDir = createTempDir(testContext);
    const cachePath = path.join(tempDir, AvatarsSuite.ModelsCacheName);
    const staleV2Cache = {
      version: AvatarsSuite.CacheVersionV2,
      fetchedAtMs: AvatarsSuite.NowMs,
      fetchedAt: new Date(AvatarsSuite.NowMs).toISOString(),
      models: [{
        id: AvatarsSuite.TextOnlyModel,
        name: AvatarsSuite.ModelNameTextOnly,
        contextLength: AvatarsSuite.ContextLengthDefault,
        promptCostPerMillion: AvatarsSuite.PromptCostPerMillion,
        completionCostPerMillion: AvatarsSuite.CompletionCostPerMillion,
        isModerated: false,
        supportsStructuredOutput: true,
        providerCount: AvatarsSuite.One,
      }],
      unservedIds: [],
      uncheckedIds: [],
      verdicts: {},
    };
    fs.writeFileSync(cachePath, JSON.stringify(staleV2Cache), AvatarsSuite.Utf8);

    let listCalls = AvatarsSuite.Zero;
    const fakeFetch = async (url) => {
      if (url === AvatarsSuite.CatalogUrl) {
        listCalls += AvatarsSuite.One;
        return new Response(JSON.stringify({
          data: [
            {
              id: AvatarsSuite.ImageOnlyModel,
              name: AvatarsSuite.ModelNameImageOnly,
              architecture: { output_modalities: [AvatarsSuite.ModalityImagePadded, AvatarsSuite.ModalityImage] },
            },
            {
              id: AvatarsSuite.MultimodalModel,
              name: AvatarsSuite.ModelNameMultimodal,
              architecture: { output_modalities: [AvatarsSuite.ModalityText, AvatarsSuite.ModalityImage] },
            },
            {
              id: AvatarsSuite.TextOnlyModel,
              name: AvatarsSuite.ModelNameTextOnly,
            },
          ],
        }), { status: AvatarsSuite.StatusOk });
      }
      if (url === AvatarsSuite.ImagesCatalogUrl) {
        return new Response(JSON.stringify({
          data: [
            {
              id: AvatarsSuite.ImageOnlyModel,
              name: AvatarsSuite.ModelNameImageOnly,
              architecture: { output_modalities: [AvatarsSuite.ModalityImagePadded, AvatarsSuite.ModalityImage] },
            },
            {
              id: AvatarsSuite.MultimodalModel,
              name: AvatarsSuite.ModelNameMultimodal,
              architecture: { output_modalities: [AvatarsSuite.ModalityText, AvatarsSuite.ModalityImage] },
            },
          ],
        }), { status: AvatarsSuite.StatusOk });
      }
      if (url.startsWith(AvatarsSuite.EndpointTemplatePrefix) && url.endsWith(AvatarsSuite.EndpointTemplateSuffix)) {
        return new Response(JSON.stringify({ data: { endpoints: [{ name: AvatarsSuite.EndpointProviderName }] } }), {
          status: AvatarsSuite.StatusOk,
        });
      }
      if (url.startsWith(AvatarsSuite.ImageEndpointTemplatePrefix) && url.endsWith(AvatarsSuite.EndpointTemplateSuffix)) {
        return new Response(JSON.stringify({ endpoints: [{ provider_slug: AvatarsSuite.EndpointProviderName }] }), {
          status: AvatarsSuite.StatusOk,
        });
      }
      return new Response(AvatarsSuite.NotFoundBody, { status: AvatarsSuite.StatusNotFound });
    };

    const firstCatalog = new ModelCatalog({
      cachePath,
      fetchImpl: fakeFetch,
      nowProvider: () => AvatarsSuite.NowMs,
    });
    testContext.after(() => firstCatalog.close());

    assert.equal(firstCatalog.getModel(AvatarsSuite.TextOnlyModel), null);
    const refreshed = await firstCatalog.listModels();
    assert.equal(listCalls, AvatarsSuite.One);
    assert.equal(refreshed.openrouter.length, AvatarsSuite.Three);

    const imageOnlyEntry = firstCatalog.getModel(AvatarsSuite.ImageOnlyModel);
    assert.deepEqual(imageOnlyEntry.outputModalities, [AvatarsSuite.ModalityImage]);
    assert.equal(imageOnlyEntry.supportsImageOutput, true);
    assert.equal(imageOnlyEntry.isImageOnly, true);

    const multimodalEntry = firstCatalog.getModel(AvatarsSuite.MultimodalModel);
    assert.deepEqual(multimodalEntry.outputModalities, [AvatarsSuite.ModalityText, AvatarsSuite.ModalityImage]);
    assert.equal(multimodalEntry.supportsImageOutput, true);
    assert.equal(multimodalEntry.isImageOnly, false);

    const textOnlyEntry = firstCatalog.getModel(AvatarsSuite.TextOnlyModel);
    assert.deepEqual(textOnlyEntry.outputModalities, [AvatarsSuite.ModalityText]);
    assert.equal(textOnlyEntry.supportsImageOutput, false);
    assert.equal(textOnlyEntry.isImageOnly, false);

    const writtenCache = JSON.parse(fs.readFileSync(cachePath, AvatarsSuite.Utf8));
    assert.equal(writtenCache.version, AvatarsSuite.CacheVersionV6);

    const hydratedCatalog = new ModelCatalog({
      cachePath,
      fetchImpl: fakeFetch,
      nowProvider: () => AvatarsSuite.NowMs + AvatarsSuite.One,
    });
    testContext.after(() => hydratedCatalog.close());

    const hydratedImageOnly = hydratedCatalog.getModel(AvatarsSuite.ImageOnlyModel);
    assert.notEqual(hydratedImageOnly, null);
    assert.equal(hydratedImageOnly.supportsImageOutput, true);
    assert.equal(hydratedImageOnly.isImageOnly, true);
    assert.deepEqual(hydratedImageOnly.outputModalities, [AvatarsSuite.ModalityImage]);
  });
});

describe('OpenRouterClient.generateImage', () => {
  it('posts /images without modalities, parses b64_json responses, records Muse spend, and never logs base64', async (testContext) => {
    const tempDir = createTempDir(testContext);
    const logDir = path.join(tempDir, AvatarsSuite.ReplyLogsDir);
    const replyLog = new ReplyLog({ logDir });
    const spendRecords = [];
    const sentPayloads = [];
    const webpBase64 = buildImageBytes(AvatarsSuite.MimeWebp, AvatarsSuite.WebpPaddingBytes).toString(AvatarsSuite.Base64);
    const pngBase64 = buildImageBytes(AvatarsSuite.MimePng, AvatarsSuite.PngPaddingBytes).toString(AvatarsSuite.Base64);
    const jpegBase64 = buildImageBytes(AvatarsSuite.MimeJpeg, AvatarsSuite.JpegPaddingBytes).toString(AvatarsSuite.Base64);

    let callIndex = AvatarsSuite.Zero;
    const responsePayloads = [
      {
        created: AvatarsSuite.CreatedTimestamp,
        data: [{ b64_json: webpBase64, media_type: AvatarsSuite.MimeWebp }],
        usage: { prompt_tokens: AvatarsSuite.PromptTokens, completion_tokens: AvatarsSuite.CompletionTokens, cost: AvatarsSuite.CostUsd },
      },
      {
        created: AvatarsSuite.CreatedTimestamp,
        data: [{ b64_json: pngBase64 }],
        usage: { prompt_tokens: AvatarsSuite.PromptTokens, completion_tokens: AvatarsSuite.CompletionTokens, cost: AvatarsSuite.CostUsd },
      },
      {
        created: AvatarsSuite.CreatedTimestamp,
        data: [{ b64_json: jpegBase64, media_type: AvatarsSuite.MimeJpeg }],
        usage: { prompt_tokens: AvatarsSuite.PromptTokens, completion_tokens: AvatarsSuite.CompletionTokens, cost: AvatarsSuite.CostUsd },
      },
    ];

    const client = new OpenRouterClient({
      apiKeyProvider: () => AvatarsSuite.ApiKeyValue,
      replyLog,
      retryOptions: { delaysMs: [] },
      onSpend: (spendDto) => {
        spendRecords.push(spendDto);
        return { id: `${AvatarsSuite.SpendIdPrefix}${spendRecords.length}` };
      },
      fetchImpl: async (url, init) => {
        assert.equal(url, `${AvatarsSuite.OpenRouterBaseUrl}${AvatarsSuite.ImagesPath}`);
        sentPayloads.push(JSON.parse(init.body));
        const body = responsePayloads[callIndex];
        callIndex += AvatarsSuite.One;
        return new Response(JSON.stringify(body), { status: AvatarsSuite.StatusOk });
      },
    });

    const firstResult = await client.generateImage({
      model: AvatarsSuite.ImageOnlyModel,
      prompt: AvatarsSuite.PromptText,
      campaignId: AvatarsSuite.CampaignIdOne,
    });
    assert.equal(firstResult.mimeType, AvatarsSuite.MimeWebp);
    assert.equal(firstResult.dataBase64, webpBase64);
    assert.deepEqual(sentPayloads[AvatarsSuite.Zero], {
      model: AvatarsSuite.ImageOnlyModel,
      prompt: AvatarsSuite.PromptText,
      aspect_ratio: AvatarsSuite.AspectRatioSquare,
    });
    assert.equal(Object.hasOwn(sentPayloads[AvatarsSuite.Zero], AvatarsSuite.ModalitiesKey), false);

    const secondResult = await client.generateImage({
      model: AvatarsSuite.MultimodalModel,
      prompt: AvatarsSuite.PromptText,
    });
    assert.equal(secondResult.mimeType, AvatarsSuite.MimePng);
    assert.equal(secondResult.dataBase64, pngBase64);

    const thirdResult = await client.generateImage({
      model: AvatarsSuite.MultimodalModel,
      prompt: AvatarsSuite.PromptText,
    });
    assert.equal(thirdResult.mimeType, AvatarsSuite.MimeJpeg);
    assert.equal(thirdResult.dataBase64, jpegBase64);

    assert.equal(spendRecords.length, AvatarsSuite.Three);
    assert.equal(spendRecords[AvatarsSuite.Zero].stage, SpendStage.Muse);
    assert.equal(spendRecords[AvatarsSuite.Zero].promptChars, AvatarsSuite.PromptText.length);

    const logFiles = fs.readdirSync(logDir);
    assert.equal(logFiles.length, AvatarsSuite.Two);
    const logContents = readAllLogContents(logDir);
    assert.equal(logContents.includes(ReplyLogAction.GenerateAvatar), true);
    assert.equal(logContents.includes(AvatarsSuite.DataImagePrefix), false);
    assert.equal(logContents.includes(webpBase64), false);
    assert.equal(logContents.includes(pngBase64), false);
    assert.equal(logContents.includes(jpegBase64), false);
  });

  it('throws non-retryable error on moderation refusal or missing/url-only image and scrubs base64 from error logs', async (testContext) => {
    const tempDir = createTempDir(testContext);
    const logDir = path.join(tempDir, AvatarsSuite.ReplyLogsErrorsDir);
    const replyLog = new ReplyLog({ logDir });
    const leakedDataUri = buildDataUri(AvatarsSuite.MimePng, AvatarsSuite.PngPaddingBytes);
    const leakedPayloadBase64 = buildImageBytes(AvatarsSuite.MimePng, AvatarsSuite.PngPaddingBytes).toString(AvatarsSuite.Base64);

    let mode = AvatarsSuite.Zero;
    const client = new OpenRouterClient({
      apiKeyProvider: () => AvatarsSuite.ApiKeyValue,
      replyLog,
      retryOptions: { delaysMs: [] },
      fetchImpl: async () => {
        if (mode === AvatarsSuite.Zero) {
          return new Response(JSON.stringify({
            error: { code: AvatarsSuite.StatusBadRequest, message: AvatarsSuite.RefusalMessage },
          }), { status: AvatarsSuite.StatusBadRequest });
        }
        if (mode === AvatarsSuite.One) {
          return new Response(JSON.stringify({
            created: AvatarsSuite.CreatedTimestamp,
            data: [],
          }), { status: AvatarsSuite.StatusOk });
        }
        if (mode === AvatarsSuite.Two) {
          return new Response(JSON.stringify({
            created: AvatarsSuite.CreatedTimestamp,
            data: [{ url: AvatarsSuite.SsrfUrls[AvatarsSuite.Zero] }],
          }), { status: AvatarsSuite.StatusOk });
        }
        return new Response(JSON.stringify({
          error: { message: `${AvatarsSuite.RefusalMessage} ${leakedDataUri}` },
          data: [{ b64_json: leakedPayloadBase64 }],
        }), { status: AvatarsSuite.StatusBadRequest });
      },
    });

    await assert.rejects(
      () => client.generateImage({
        model: AvatarsSuite.MultimodalModel,
        prompt: AvatarsSuite.PromptText,
      }),
      (err) =>
        err.retryable === false &&
        err.statusCode === AvatarsSuite.StatusUnprocessable &&
        err.isContentRefusal === true &&
        err.message.includes(AvatarsSuite.RefusalMessage),
    );

    mode = AvatarsSuite.One;
    await assert.rejects(
      () => client.generateImage({
        model: AvatarsSuite.MultimodalModel,
        prompt: AvatarsSuite.PromptText,
      }),
      (err) => err.retryable === false && err.statusCode === AvatarsSuite.StatusBadGateway,
    );

    mode = AvatarsSuite.Two;
    await assert.rejects(
      () => client.generateImage({
        model: AvatarsSuite.MultimodalModel,
        prompt: AvatarsSuite.PromptText,
      }),
      (err) => err.retryable === false && err.statusCode === AvatarsSuite.StatusBadGateway,
    );

    mode = AvatarsSuite.Three;
    await assert.rejects(
      () => client.generateImage({
        model: AvatarsSuite.MultimodalModel,
        prompt: AvatarsSuite.PromptText,
      }),
    );

    const logContents = readAllLogContents(logDir);
    assert.equal(logContents.includes(leakedPayloadBase64), false);
  });

  it('scrubs JSON-escaped data:image\\/ URIs and b64_json values in error responses from ReplyLog', async (testContext) => {
    const tempDir = createTempDir(testContext);
    const logDir = path.join(tempDir, AvatarsSuite.ReplyLogsEscapedDir);
    const replyLog = new ReplyLog({ logDir });

    let mode = AvatarsSuite.Zero;
    const client = new OpenRouterClient({
      apiKeyProvider: () => AvatarsSuite.ApiKeyValue,
      replyLog,
      retryOptions: { delaysMs: [] },
      fetchImpl: async () => {
        if (mode === AvatarsSuite.Zero) {
          return new Response(AvatarsSuite.JsonEscapedLeakPayloadTemplate, {
            status: AvatarsSuite.StatusBadRequest,
          });
        }
        return new Response(AvatarsSuite.JsonEscapedB64LeakTemplate, {
          status: AvatarsSuite.StatusBadGateway,
        });
      },
    });

    await assert.rejects(() => client.generateImage({
      model: AvatarsSuite.MultimodalModel,
      prompt: AvatarsSuite.PromptText,
    }));

    mode = AvatarsSuite.One;
    await assert.rejects(
      () => client.generateImage({
        model: AvatarsSuite.MultimodalModel,
        prompt: AvatarsSuite.PromptText,
      }),
      (err) => err.status === AvatarsSuite.StatusBadGateway,
    );

    const logContents = readAllLogContents(logDir);
    assert.equal(logContents.includes(AvatarsSuite.JsonEscapedLeakSecretBase64), false);
    assert.equal(logContents.includes(OpenRouterClient.Settings.ImageDataUriRedacted), true);
    const logRecords = logContents.trim().split(AvatarsSuite.Newline).map((line) => JSON.parse(line));
    assert.equal(logRecords.length, AvatarsSuite.Two);
    assert.equal(logRecords[AvatarsSuite.Zero].reply.includes(OpenRouterClient.Settings.ImageDataUriRedacted), true);
    assert.equal(logRecords[AvatarsSuite.One].reply.includes(OpenRouterClient.Settings.ImageDataUriRedacted), true);
  });
});

describe('Router avatar endpoints, CSP, rate limiting, and WorldsApi', () => {
  it('enforces CSP, cross-campaign isolation, ETag/weak-ETag/304/immutable caching, CSRF, size/magic validation, LLM rate limit, and generate guards', async (testContext) => {
    const tempDir = createTempDir(testContext);
    const config = createTestConfig(tempDir, AvatarsSuite.LocalDirName, null);

    let activeApiKey = AvatarsSuite.ApiKeyValue;
    WorldsConfig.writeSecrets(config.secretsPath, { openRouterApiKey: activeApiKey });
    const recordedGenerateCalls = [];
    const pngBase64 = buildImageBytes(AvatarsSuite.MimePng, AvatarsSuite.PngPaddingBytes).toString(AvatarsSuite.Base64);
    const webpBytes = buildImageBytes(AvatarsSuite.MimeWebp, AvatarsSuite.WebpPaddingBytes);

    const modelCatalog = new ModelCatalog({
      cachePath: config.modelCachePath,
      nowProvider: () => AvatarsSuite.NowMs,
      fetchImpl: async (url) => {
        if (url === AvatarsSuite.CatalogUrl) {
          return new Response(JSON.stringify({
            data: [
              { id: AvatarsSuite.ImageOnlyModel, architecture: { output_modalities: [AvatarsSuite.ModalityImage] } },
              {
                id: AvatarsSuite.MultimodalModel,
                architecture: { output_modalities: [AvatarsSuite.ModalityText, AvatarsSuite.ModalityImage] },
              },
              { id: AvatarsSuite.TextOnlyModel, architecture: { output_modalities: [AvatarsSuite.ModalityText] } },
            ],
          }), { status: AvatarsSuite.StatusOk });
        }
        if (url === AvatarsSuite.ImagesCatalogUrl) {
          return new Response(JSON.stringify({
            data: [
              { id: AvatarsSuite.ImageOnlyModel, architecture: { output_modalities: [AvatarsSuite.ModalityImage] } },
              {
                id: AvatarsSuite.MultimodalModel,
                architecture: { output_modalities: [AvatarsSuite.ModalityText, AvatarsSuite.ModalityImage] },
              },
            ],
          }), { status: AvatarsSuite.StatusOk });
        }
        if (url.startsWith(AvatarsSuite.ImageEndpointTemplatePrefix)) {
          return new Response(JSON.stringify({ endpoints: [{ provider_slug: AvatarsSuite.EndpointProviderName }] }), {
            status: AvatarsSuite.StatusOk,
          });
        }
        return new Response(JSON.stringify({ data: { endpoints: [{ name: AvatarsSuite.EndpointProviderName }] } }), {
          status: AvatarsSuite.StatusOk,
        });
      },
    });
    await modelCatalog.listModels();

    const store = new SqliteStore(config.dbPath);
    const client = new OpenRouterClient({
      apiKeyProvider: () => activeApiKey,
      retryOptions: { delaysMs: [] },
      onSpend: (spendDto) => store.recordSpend(spendDto),
      fetchImpl: async (url, init) => {
        const body = JSON.parse(init.body);
        recordedGenerateCalls.push({ url, body });
        return new Response(JSON.stringify({
          created: AvatarsSuite.CreatedTimestamp,
          data: [{ b64_json: pngBase64, media_type: AvatarsSuite.MimePng }],
          usage: { prompt_tokens: AvatarsSuite.PromptTokens, completion_tokens: AvatarsSuite.CompletionTokens, cost: AvatarsSuite.CostUsd },
        }), { status: AvatarsSuite.StatusOk });
      },
    });

    const rateLimiter = new RateLimiter({
      apiLimit: AvatarsSuite.ApiRateLimit,
      llmLimit: AvatarsSuite.LlmRateLimit,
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
          [AvatarsSuite.HeaderOrigin]: started.url,
        };
        return fetch(url, { ...init, headers: mergedHeaders });
      },
    });

    const healthRes = await sendHttp(started.port, started.csrfToken, AvatarsSuite.HealthRoute);
    assert.equal(healthRes.status, AvatarsSuite.StatusOk);
    assert.equal(healthRes.headers.get(AvatarsSuite.HeaderCsp), AvatarsSuite.ExpectedCsp);

    const campOne = await api.createCampaign({ title: AvatarsSuite.CampaignTitleOne });
    const campTwo = await api.createCampaign({ title: AvatarsSuite.CampaignTitleTwo });
    const charOne = await api.createCharacter(campOne.id, {
      slug: AvatarsSuite.CharSlugOne,
      name: AvatarsSuite.CharNameOne,
    });

    const settingsUpdated = await api.updateSettings({ avatarImageModel: AvatarsSuite.ImageOnlyModel });
    assert.equal(settingsUpdated.avatarImageModel, AvatarsSuite.ImageOnlyModel);
    await assert.rejects(
      () => api.updateSettings({ avatarImageModel: AvatarsSuite.InvalidModelId }),
      (err) => err.statusCode === AvatarsSuite.StatusBadRequest,
    );

    const missingAvatarRes = await sendHttp(
      started.port,
      started.csrfToken,
      api.characterAvatarUrl(campOne.id, charOne.id),
    );
    assert.equal(missingAvatarRes.status, AvatarsSuite.StatusNotFound);

    const noCsrfPut = await sendHttp(
      started.port,
      started.csrfToken,
      api.characterAvatarUrl(campOne.id, charOne.id),
      {
        method: AvatarsSuite.MethodPut,
        includeCsrf: false,
        body: {
          mimeType: AvatarsSuite.MimeWebp,
          dataBase64: webpBytes.toString(AvatarsSuite.Base64),
          prompt: AvatarsSuite.EmptyText,
        },
      },
    );
    assert.equal(noCsrfPut.status, AvatarsSuite.StatusForbidden);

    const badMagicPut = await sendHttp(
      started.port,
      started.csrfToken,
      api.characterAvatarUrl(campOne.id, charOne.id),
      {
        method: AvatarsSuite.MethodPut,
        body: {
          mimeType: AvatarsSuite.MimePng,
          dataBase64: webpBytes.toString(AvatarsSuite.Base64),
          prompt: AvatarsSuite.EmptyText,
        },
      },
    );
    assert.equal(badMagicPut.status, AvatarsSuite.StatusBadRequest);

    const oversizedBytes = buildImageBytes(
      AvatarsSuite.MimeWebp,
      AvatarImage.Settings.MaxBytes + AvatarsSuite.OversizedOffset,
    );
    const oversizedPut = await sendHttp(
      started.port,
      started.csrfToken,
      api.characterAvatarUrl(campOne.id, charOne.id),
      {
        method: AvatarsSuite.MethodPut,
        body: {
          mimeType: AvatarsSuite.MimeWebp,
          dataBase64: oversizedBytes.toString(AvatarsSuite.Base64),
          prompt: AvatarsSuite.EmptyText,
        },
      },
    );
    assert.equal(oversizedPut.status, AvatarsSuite.StatusPayloadTooLarge);

    const saved = await api.saveCharacterAvatar(campOne.id, charOne.id, {
      mimeType: AvatarsSuite.MimeWebp,
      dataBase64: webpBytes.toString(AvatarsSuite.Base64),
      prompt: AvatarsSuite.PromptPadded,
    });
    assert.equal(saved.character.hasAvatar, true);
    assert.equal(saved.character.avatarPrompt, AvatarsSuite.PromptNormalized);

    const crossCampGet = await sendHttp(
      started.port,
      started.csrfToken,
      api.characterAvatarUrl(campTwo.id, charOne.id),
    );
    assert.equal(crossCampGet.status, AvatarsSuite.StatusNotFound);

    const versionedRes = await sendHttp(
      started.port,
      started.csrfToken,
      api.characterAvatarUrl(campOne.id, charOne.id, saved.character.avatarUpdatedAt),
    );
    assert.equal(versionedRes.status, AvatarsSuite.StatusOk);
    assert.equal(versionedRes.headers.get(AvatarsSuite.HeaderContentType), AvatarsSuite.MimeWebp);
    assert.equal(versionedRes.headers.get(AvatarsSuite.HeaderCacheControl), AvatarsSuite.ExpectedImmutableCacheControl);
    const etag = versionedRes.headers.get(AvatarsSuite.HeaderETag);
    assert.equal(typeof etag, AvatarsSuite.StringType);
    const fetchedBinary = Buffer.from(await versionedRes.arrayBuffer());
    assert.deepEqual(fetchedBinary, webpBytes);

    const unversionedRes = await sendHttp(
      started.port,
      started.csrfToken,
      api.characterAvatarUrl(campOne.id, charOne.id),
    );
    assert.equal(unversionedRes.status, AvatarsSuite.StatusOk);
    assert.equal(unversionedRes.headers.get(AvatarsSuite.HeaderCacheControl), AvatarsSuite.ExpectedNoStoreCacheControl);

    const wrongVersionRes = await sendHttp(
      started.port,
      started.csrfToken,
      api.characterAvatarUrl(campOne.id, charOne.id, AvatarsSuite.StaleVersionParam),
    );
    assert.equal(wrongVersionRes.status, AvatarsSuite.StatusOk);
    assert.equal(wrongVersionRes.headers.get(AvatarsSuite.HeaderCacheControl), AvatarsSuite.ExpectedNoStoreCacheControl);

    const notModifiedRes = await sendHttp(
      started.port,
      started.csrfToken,
      api.characterAvatarUrl(campOne.id, charOne.id, saved.character.avatarUpdatedAt),
      { headers: { [AvatarsSuite.HeaderIfNoneMatch]: etag } },
    );
    assert.equal(notModifiedRes.status, AvatarsSuite.StatusNotModified);

    const weakNotModifiedRes = await sendHttp(
      started.port,
      started.csrfToken,
      api.characterAvatarUrl(campOne.id, charOne.id, saved.character.avatarUpdatedAt),
      { headers: { [AvatarsSuite.HeaderIfNoneMatch]: `${AvatarsSuite.WeakETagPrefix}${etag}` } },
    );
    assert.equal(weakNotModifiedRes.status, AvatarsSuite.StatusNotModified);

    const noCsrfGenerate = await sendHttp(
      started.port,
      started.csrfToken,
      `${api.characterAvatarUrl(campOne.id, charOne.id)}${AvatarsSuite.GenerateSuffix}`,
      {
        method: AvatarsSuite.MethodPost,
        includeCsrf: false,
        body: { model: AvatarsSuite.ImageOnlyModel, prompt: AvatarsSuite.PromptText },
      },
    );
    assert.equal(noCsrfGenerate.status, AvatarsSuite.StatusForbidden);

    const nonImageGenerate = await sendHttp(
      started.port,
      started.csrfToken,
      `${api.characterAvatarUrl(campOne.id, charOne.id)}${AvatarsSuite.GenerateSuffix}`,
      {
        method: AvatarsSuite.MethodPost,
        body: { model: AvatarsSuite.TextOnlyModel, prompt: AvatarsSuite.PromptText },
      },
    );
    assert.equal(nonImageGenerate.status, AvatarsSuite.StatusBadRequest);

    activeApiKey = AvatarsSuite.EmptyText;
    WorldsConfig.writeSecrets(config.secretsPath, { openRouterApiKey: null });
    const missingKeyGenerate = await sendHttp(
      started.port,
      started.csrfToken,
      `${api.characterAvatarUrl(campOne.id, charOne.id)}${AvatarsSuite.GenerateSuffix}`,
      {
        method: AvatarsSuite.MethodPost,
        body: { model: AvatarsSuite.ImageOnlyModel, prompt: AvatarsSuite.PromptText },
      },
    );
    assert.equal(missingKeyGenerate.status, AvatarsSuite.StatusServiceUnavailable);
    activeApiKey = AvatarsSuite.ApiKeyValue;
    WorldsConfig.writeSecrets(config.secretsPath, { openRouterApiKey: activeApiKey });

    const generated = await api.generateCharacterAvatar(campOne.id, charOne.id, {
      model: AvatarsSuite.ImageOnlyModel,
      prompt: AvatarsSuite.PromptTextUpdated,
    });
    assert.equal(generated.mimeType, AvatarsSuite.MimePng);
    assert.equal(generated.model, AvatarsSuite.ImageOnlyModel);
    assert.equal(generated.prompt, AvatarsSuite.PromptTextUpdated);
    assert.equal(recordedGenerateCalls[AvatarsSuite.Zero].url.endsWith(AvatarsSuite.ImagesPath), true);
    assert.equal(Object.hasOwn(recordedGenerateCalls[AvatarsSuite.Zero].body, AvatarsSuite.ModalitiesKey), false);
    assert.equal(recordedGenerateCalls[AvatarsSuite.Zero].body.prompt, AvatarsSuite.PromptTextUpdated);

    const generatedMultimodal = await api.generateCharacterAvatar(campOne.id, charOne.id, {
      model: AvatarsSuite.MultimodalModel,
      prompt: AvatarsSuite.PromptTextUpdated,
    });
    assert.equal(generatedMultimodal.mimeType, AvatarsSuite.MimePng);
    assert.equal(recordedGenerateCalls[AvatarsSuite.One].url.endsWith(AvatarsSuite.ImagesPath), true);
    assert.equal(Object.hasOwn(recordedGenerateCalls[AvatarsSuite.One].body, AvatarsSuite.ModalitiesKey), false);
    assert.equal(recordedGenerateCalls[AvatarsSuite.One].body.aspect_ratio, AvatarsSuite.AspectRatioSquare);

    const storedAfterGenerate = store.getCharacterAvatar(campOne.id, charOne.id);
    assert.equal(storedAfterGenerate.mimeType, AvatarsSuite.MimeWebp);

    const rateLimitedGenerate = await sendHttp(
      started.port,
      started.csrfToken,
      `${api.characterAvatarUrl(campOne.id, charOne.id)}${AvatarsSuite.GenerateSuffix}`,
      {
        method: AvatarsSuite.MethodPost,
        body: { model: AvatarsSuite.MultimodalModel, prompt: AvatarsSuite.PromptText },
      },
    );
    assert.equal(rateLimitedGenerate.status, AvatarsSuite.StatusTooManyRequests);

    const noCsrfDelete = await sendHttp(
      started.port,
      started.csrfToken,
      api.characterAvatarUrl(campOne.id, charOne.id),
      { method: AvatarsSuite.MethodDelete, includeCsrf: false },
    );
    assert.equal(noCsrfDelete.status, AvatarsSuite.StatusForbidden);

    const deletedFirst = await api.deleteCharacterAvatar(campOne.id, charOne.id);
    assert.equal(deletedFirst.character.hasAvatar, false);
    assert.equal(deletedFirst.character.avatarUpdatedAt, null);

    const deletedIdempotent = await api.deleteCharacterAvatar(campOne.id, charOne.id);
    assert.equal(deletedIdempotent.character.hasAvatar, false);

    const missingDelete = await sendHttp(
      started.port,
      started.csrfToken,
      api.characterAvatarUrl(campOne.id, AvatarsSuite.BogusId),
      { method: AvatarsSuite.MethodDelete },
    );
    assert.equal(missingDelete.status, AvatarsSuite.StatusNotFound);
  });

  it('includes non-empty avatarImageModel in WorldsServer configuredIdsProvider', async (testContext) => {
    const tempDir = createTempDir(testContext);
    const config = createTestConfig(tempDir, AvatarsSuite.LocalCfgDirName, AvatarsSuite.ApiKeyValue);

    const store = new SqliteStore(config.dbPath);
    store.updateSettings({ avatarImageModel: AvatarsSuite.ImageOnlyModel });

    const checkedEndpointUrls = [];
    testContext.mock.method(globalThis, 'fetch', async (url) => {
      if (url === AvatarsSuite.CatalogUrl || url === AvatarsSuite.ImagesCatalogUrl) {
        return new Response(JSON.stringify({ data: [] }), { status: AvatarsSuite.StatusOk });
      }
      checkedEndpointUrls.push(String(url));
      return new Response(JSON.stringify({ data: { endpoints: [{ name: AvatarsSuite.EndpointProviderName }] } }), {
        status: AvatarsSuite.StatusOk,
      });
    });

    const server = await WorldsServer.create({ config, store });
    testContext.after(async () => {
      await server.stop();
    });
    await server.modelCatalog.listModels({ refresh: true });
    assert.equal(
      checkedEndpointUrls.includes(
        `${AvatarsSuite.EndpointTemplatePrefix}${AvatarsSuite.ImageOnlyModel}${AvatarsSuite.EndpointTemplateSuffix}`,
      ),
      true,
    );
  });

  it('forwards resolved providerOptions from settings and catalog on avatar generation, omitting provider for Meta and unknown models', async (testContext) => {
    const waveThree = Object.freeze({
      OpenAiModel: 'openai/gpt-image-2',
      BflModel: 'black-forest-labs/flux.2-pro',
      MuseModel: 'meta/muse-image-2',
      UnknownModel: 'custom-vendor/unlisted-image-v1',
      SlugOpenAi: 'openai',
      SlugBfl: 'black-forest-labs',
      SlugMeta: 'meta',
      KeyModeration: 'moderation',
      KeySafetyTolerance: 'safety_tolerance',
      ModerationLow: 'low',
      ToleranceFive: 5,
      ProviderKey: 'provider',
      HighRateLimit: 50,
      Zero: 0,
      One: 1,
      Two: 2,
      Three: 3,
      CampaignTitle: 'Wave 3 Provider Options Campaign',
      CharSlug: 'lyra-wave3',
      CharName: 'Lyra Wave3',
    });
    const tempDir = createTempDir(testContext);
    const config = createTestConfig(tempDir, AvatarsSuite.LocalCfgDirName, AvatarsSuite.ApiKeyValue);
    const pngBase64 = buildImageBytes(AvatarsSuite.MimePng, AvatarsSuite.PngPaddingBytes).toString(AvatarsSuite.Base64);

    const modelCatalog = new ModelCatalog({
      cachePath: path.join(tempDir, AvatarsSuite.ModelCacheFileName),
      fetchImpl: async (url) => {
        if (url === AvatarsSuite.CatalogUrl) {
          return new Response(JSON.stringify({ data: [] }), { status: AvatarsSuite.StatusOk });
        }
        if (url === AvatarsSuite.ImagesCatalogUrl) {
          return new Response(JSON.stringify({
            data: [
              { id: waveThree.OpenAiModel, architecture: { output_modalities: [AvatarsSuite.ModalityImage] } },
              { id: waveThree.BflModel, architecture: { output_modalities: [AvatarsSuite.ModalityImage] } },
              { id: waveThree.MuseModel, architecture: { output_modalities: [AvatarsSuite.ModalityImage] } },
            ],
          }), { status: AvatarsSuite.StatusOk });
        }
        if (url.includes(waveThree.OpenAiModel)) {
          return new Response(JSON.stringify({
            id: waveThree.OpenAiModel,
            endpoints: [{ provider_slug: waveThree.SlugOpenAi, allowed_passthrough_parameters: [waveThree.KeyModeration] }],
          }), { status: AvatarsSuite.StatusOk });
        }
        if (url.includes(waveThree.BflModel)) {
          return new Response(JSON.stringify({
            id: waveThree.BflModel,
            endpoints: [{ provider_slug: waveThree.SlugBfl, allowed_passthrough_parameters: [waveThree.KeySafetyTolerance] }],
          }), { status: AvatarsSuite.StatusOk });
        }
        return new Response(JSON.stringify({
          id: waveThree.MuseModel,
          endpoints: [{ provider_slug: waveThree.SlugMeta, allowed_passthrough_parameters: [] }],
        }), { status: AvatarsSuite.StatusOk });
      },
    });
    await modelCatalog.listModels();

    const store = new SqliteStore(config.dbPath);
    store.updateSettings({
      imageModeration: waveThree.ModerationLow,
      imageSafetyTolerance: waveThree.ToleranceFive,
    });
    const recordedBodies = [];
    const client = new OpenRouterClient({
      apiKeyProvider: () => AvatarsSuite.ApiKeyValue,
      retryOptions: { delaysMs: [] },
      fetchImpl: async (url, init) => {
        recordedBodies.push(JSON.parse(init.body));
        return new Response(JSON.stringify({
          created: AvatarsSuite.CreatedTimestamp,
          data: [{ b64_json: pngBase64, media_type: AvatarsSuite.MimePng }],
        }), { status: AvatarsSuite.StatusOk });
      },
    });

    const server = await WorldsServer.create({
      config,
      store,
      client,
      modelCatalog,
      rateLimiter: new RateLimiter({ apiLimit: waveThree.HighRateLimit, llmLimit: waveThree.HighRateLimit }),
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
        headers: { ...(init.headers ?? {}), [AvatarsSuite.HeaderOrigin]: started.url },
      }),
    });

    const camp = store.createCampaign({ title: waveThree.CampaignTitle });
    const char = store.createCharacter(camp.id, { slug: waveThree.CharSlug, name: waveThree.CharName });

    await api.generateCharacterAvatar(camp.id, char.id, { model: waveThree.OpenAiModel, prompt: AvatarsSuite.PromptText });
    await api.generateCharacterAvatar(camp.id, char.id, { model: waveThree.BflModel, prompt: AvatarsSuite.PromptText });
    await api.generateCharacterAvatar(camp.id, char.id, { model: waveThree.MuseModel, prompt: AvatarsSuite.PromptText });
    await api.generateCharacterAvatar(camp.id, char.id, { model: waveThree.UnknownModel, prompt: AvatarsSuite.PromptText });

    assert.deepEqual(recordedBodies[waveThree.Zero].provider, {
      options: { [waveThree.SlugOpenAi]: { [waveThree.KeyModeration]: waveThree.ModerationLow } },
    });
    assert.deepEqual(recordedBodies[waveThree.One].provider, {
      options: { [waveThree.SlugBfl]: { [waveThree.KeySafetyTolerance]: waveThree.ToleranceFive } },
    });
    assert.equal(Object.hasOwn(recordedBodies[waveThree.Two], waveThree.ProviderKey), false);
    assert.equal(Object.hasOwn(recordedBodies[waveThree.Three], waveThree.ProviderKey), false);
  });
});
