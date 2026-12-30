import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { WorldsApi } from '../public/api.mjs';
import { WorldsConfig } from '../src/config.mjs';
import { RateLimiter } from '../src/http/RateLimiter.mjs';
import { WorldsServer } from '../src/server.mjs';
import { BuilderDraft } from '../src/store/BuilderDraft.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { BuilderSection } from '../src/store/enums/BuilderSection.mjs';
import { CampaignType } from '../src/store/enums/CampaignType.mjs';
import { CharacterTemplateRole } from '../src/store/enums/CharacterTemplateRole.mjs';
import { LoreCategory } from '../src/store/enums/LoreCategory.mjs';
import { PovTightness } from '../src/store/enums/PovTightness.mjs';
import { ProseDensity } from '../src/store/enums/ProseDensity.mjs';
import { ShowTell } from '../src/store/enums/ShowTell.mjs';
import { VocabularyRegister } from '../src/store/enums/VocabularyRegister.mjs';

const BuilderDraftsHttpSuite = Object.freeze({
  TempPrefix: 'worlds-builder-drafts-http-test-',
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
  Three: 3,
  Four: 4,
  Five: 5,
  FillByte: 0x3b,
  LoopbackOriginPrefix: 'http://127.0.0.1:',
  ApiKeyValue: 'sk-test-builder-drafts-http-001',
  WrongCsrfToken: 'wrong-builder-csrf-token',
  ApiRateLimit: 300,
  LlmRateLimit: 10,
  MethodGet: 'GET',
  MethodPost: 'POST',
  MethodPut: 'PUT',
  MethodPatch: 'PATCH',
  MethodDelete: 'DELETE',
  HeaderOrigin: 'Origin',
  HeaderCsrf: 'X-Worlds-CSRF',
  HeaderContentTypeRequest: 'Content-Type',
  ContentTypeJson: 'application/json',
  StatusOk: 200,
  StatusCreated: 201,
  StatusBadRequest: 400,
  StatusForbidden: 403,
  StatusNotFound: 404,
  StatusMethodNotAllowed: 405,
  StatusPayloadTooLarge: 413,
  BasePath: '/api/builder/drafts',
  DuplicateSuffix: '/duplicate',
  FromWizardPath: '/api/campaigns/from-wizard',
  BogusId: 'nonexistent-builder-draft-id',
  UnknownFieldKey: 'unexpectedField',
  UnknownFieldValue: 'bad-value',
  InvalidSection: 'nonexistent-section',
  InvalidCampaignType: 'tabletop',
  InvalidLimitZero: '0',
  InvalidCursor: 'not-a-valid-cursor',
  ControlCharQuery: 'bad\u0000query',
  NonObjectArray: Object.freeze([]),
  NonObjectString: 'not-an-object',
  DraftTitleAlpha: 'Amber Coast 100% Campaign',
  DraftTitleBeta: 'Lantern_Watch Saga',
  DraftTitleGamma: 'Winter Spire Chronicle',
  DraftTitleUpdated: 'Winter Spire Revised',
  DraftTitleCopy: 'Winter Spire Spin-off',
  DraftTitleRollback: 'Rollback Guard Draft',
  SearchQueryPercent: '100%',
  SearchQueryUnderscore: 'Lantern_Watch',
  CastMemberSlug: 'rowan',
  CastMemberName: 'Rowan',
  PlayerSlug: 'vesper',
  PlayerName: 'Vesper',
  PlayerTemplateLabel: 'Vesper (Explorer)',
  CastTemplateLabel: 'Rowan (Alchemist)',
  HookSample: 'A bell tolls beneath the flooded archive.',
  GlossaryTermPrefix: 'Archive Entry ',
  GlossaryDefSample: 'An entry stored inside the campaign draft.',
  LargeTextChar: 'D',
  LargeDraftRepeat: 280 * 1024,
  LargeDraftMinBytes: 260 * 1024,
  DraftJsonOverflowRepeat: 910 * 1024,
  OverOneMbRepeat: 1030 * 1024,
  WizardGlossaryCount: 80,
  WizardGlossaryDefRepeat: 3800,
  WizardMinBytes: 260 * 1024,
  EnsembleCampaignTitle: 'Clockwork Harbor Ensemble',
  SoloCampaignTitle: 'Clockwork Harbor Solo',
  CampaignPremise: 'An atmospheric harbor mystery driven by rival guilds.',
  RuleIdTarget: 'K1',
  UnknownRuleId: 'UNKNOWN_RULE_XYZ',
  MimeWebp: 'image/webp',
  MimePng: 'image/png',
  WebpHeaderBytes: Object.freeze([
    0x52, 0x49, 0x46, 0x46,
    0x24, 0x00, 0x00, 0x00,
    0x57, 0x45, 0x42, 0x50,
    0x56, 0x50, 0x38, 0x20,
  ]),
  PngHeaderBytes: Object.freeze([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]),
  WebpPaddingBytes: 24,
  PngPaddingBytes: 20,
  PromptPlayer: 'Ink portrait of Vesper.',
  PromptCast: 'Oil portrait of Rowan.',
  EncodedIdSample: 'draft/alpha beta',
  EncodedIdExpected: 'draft%2Falpha%20beta',
  SampleCursor: 'cursor-xyz-99',
  SampleQuery: 'spire',
  SampleLimit: 12,
  QueryPrefix: '?',
  EqualsSign: '=',
  Ampersand: '&',
  Slash: '/',
  StringType: 'string',
});

/**
 * @param {import('node:test').TestContext} testContext
 * @returns {string}
 * @throws {Error}
 */
function createTempDir(testContext) {
  const dirPath = fs.mkdtempSync(path.join(os.tmpdir(), BuilderDraftsHttpSuite.TempPrefix));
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
  const localDir = path.join(tempDir, BuilderDraftsHttpSuite.LocalDirName);
  fs.mkdirSync(localDir, { recursive: true });
  return {
    port: BuilderDraftsHttpSuite.Zero,
    rootDir: tempDir,
    localDir,
    dbPath: path.join(localDir, BuilderDraftsHttpSuite.DbFileName),
    secretsPath: path.join(localDir, BuilderDraftsHttpSuite.SecretsFileName),
    syncStatePath: path.join(localDir, BuilderDraftsHttpSuite.SyncStateFileName),
    conflictsDir: path.join(localDir, BuilderDraftsHttpSuite.ConflictsDirName),
    envApiKey: null,
    replyLogDir: path.join(localDir, BuilderDraftsHttpSuite.ReplyLogsDir),
    serverLogPath: path.join(localDir, BuilderDraftsHttpSuite.ServerLogFileName),
    modelCachePath: path.join(localDir, BuilderDraftsHttpSuite.ModelCacheFileName),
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
function buildImageBytes(mimeType, extraBytes = BuilderDraftsHttpSuite.Zero) {
  let headerBytes;
  if (mimeType === BuilderDraftsHttpSuite.MimeWebp) {
    headerBytes = Buffer.from(BuilderDraftsHttpSuite.WebpHeaderBytes);
  } else if (mimeType === BuilderDraftsHttpSuite.MimePng) {
    headerBytes = Buffer.from(BuilderDraftsHttpSuite.PngHeaderBytes);
  } else {
    throw new RangeError(`Unsupported test MIME: ${mimeType}`);
  }
  if (extraBytes <= BuilderDraftsHttpSuite.Zero) {
    return headerBytes;
  }
  return Buffer.concat([headerBytes, Buffer.alloc(extraBytes, BuilderDraftsHttpSuite.FillByte)]);
}

/**
 * @param {number} port
 * @param {string} csrfToken
 * @param {string} routePath
 * @param {{method?: string, body?: unknown, rawBody?: string, includeCsrf?: boolean, csrfOverride?: string | null, headers?: Record<string, string>}} [options]
 * @returns {Promise<Response>}
 * @throws {Error}
 */
async function sendHttp(
  port,
  csrfToken,
  routePath,
  {
    method = BuilderDraftsHttpSuite.MethodGet,
    body,
    rawBody,
    includeCsrf = true,
    csrfOverride = null,
    headers = {},
  } = {},
) {
  const requestHeaders = { ...headers };
  if (method !== BuilderDraftsHttpSuite.MethodGet && includeCsrf) {
    requestHeaders[BuilderDraftsHttpSuite.HeaderOrigin] = `${BuilderDraftsHttpSuite.LoopbackOriginPrefix}${port}`;
    requestHeaders[BuilderDraftsHttpSuite.HeaderCsrf] = csrfOverride ?? csrfToken;
  }
  const init = { method, headers: requestHeaders };
  if (rawBody !== undefined) {
    requestHeaders[BuilderDraftsHttpSuite.HeaderContentTypeRequest] = BuilderDraftsHttpSuite.ContentTypeJson;
    init.body = rawBody;
  } else if (body !== undefined) {
    requestHeaders[BuilderDraftsHttpSuite.HeaderContentTypeRequest] = BuilderDraftsHttpSuite.ContentTypeJson;
    init.body = JSON.stringify(body);
  }
  return await fetch(`${BuilderDraftsHttpSuite.LoopbackOriginPrefix}${port}${routePath}`, init);
}

/**
 * @param {import('node:test').TestContext} testContext
 * @returns {Promise<{server: WorldsServer, started: {port: number, url: string, csrfToken: string}, store: SqliteStore, api: WorldsApi}>}
 * @throws {Error}
 */
async function createTestHarness(testContext) {
  const tempDir = createTempDir(testContext);
  const config = createTestConfig(tempDir);
  WorldsConfig.writeSecrets(config.secretsPath, { openRouterApiKey: BuilderDraftsHttpSuite.ApiKeyValue });

  const store = new SqliteStore(config.dbPath);
  const rateLimiter = new RateLimiter({
    apiLimit: BuilderDraftsHttpSuite.ApiRateLimit,
    llmLimit: BuilderDraftsHttpSuite.LlmRateLimit,
  });

  const server = await WorldsServer.create({
    config,
    store,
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
        [BuilderDraftsHttpSuite.HeaderOrigin]: started.url,
      };
      return fetch(url, { ...init, headers: mergedHeaders });
    },
  });

  return {
    server,
    started,
    store,
    api,
  };
}

/**
 * @param {Array<{rules: Array<{ruleId: string, enabled: boolean}>}>} groups
 * @param {string} ruleId
 * @returns {{ruleId: string, enabled: boolean} | null}
 */
function findRuleInGroups(groups, ruleId) {
  for (const group of groups) {
    for (const rule of group.rules) {
      if (rule.ruleId === ruleId) {
        return rule;
      }
    }
  }
  return null;
}

describe('Builder Drafts HTTP API: CSRF, Methods, Validation & 404', () => {
  it('enforces CSRF (403), 405 Method Not Allowed, strict key/JSON validation (400), and 404', async (testContext) => {
    const { started, api } = await createTestHarness(testContext);
    const created = await api.createBuilderDraft({ title: BuilderDraftsHttpSuite.DraftTitleAlpha });
    const draftId = created.draft.id;

    const mutatingChecks = [
      { method: BuilderDraftsHttpSuite.MethodPost, path: BuilderDraftsHttpSuite.BasePath, body: {} },
      {
        method: BuilderDraftsHttpSuite.MethodPatch,
        path: `${BuilderDraftsHttpSuite.BasePath}/${draftId}`,
        body: { activeSection: BuilderSection.World },
      },
      { method: BuilderDraftsHttpSuite.MethodDelete, path: `${BuilderDraftsHttpSuite.BasePath}/${draftId}` },
      {
        method: BuilderDraftsHttpSuite.MethodPost,
        path: `${BuilderDraftsHttpSuite.BasePath}/${draftId}${BuilderDraftsHttpSuite.DuplicateSuffix}`,
        body: {},
      },
    ];

    for (const check of mutatingChecks) {
      const missingCsrfRes = await sendHttp(started.port, started.csrfToken, check.path, {
        method: check.method,
        body: check.body,
        includeCsrf: false,
      });
      assert.equal(missingCsrfRes.status, BuilderDraftsHttpSuite.StatusForbidden);

      const wrongCsrfRes = await sendHttp(started.port, started.csrfToken, check.path, {
        method: check.method,
        body: check.body,
        includeCsrf: true,
        csrfOverride: BuilderDraftsHttpSuite.WrongCsrfToken,
      });
      assert.equal(wrongCsrfRes.status, BuilderDraftsHttpSuite.StatusForbidden);
    }

    const methodNotAllowedChecks = [
      { method: BuilderDraftsHttpSuite.MethodPut, path: BuilderDraftsHttpSuite.BasePath },
      { method: BuilderDraftsHttpSuite.MethodPatch, path: BuilderDraftsHttpSuite.BasePath },
      { method: BuilderDraftsHttpSuite.MethodDelete, path: BuilderDraftsHttpSuite.BasePath },
      { method: BuilderDraftsHttpSuite.MethodPost, path: `${BuilderDraftsHttpSuite.BasePath}/${draftId}` },
      { method: BuilderDraftsHttpSuite.MethodPut, path: `${BuilderDraftsHttpSuite.BasePath}/${draftId}` },
      {
        method: BuilderDraftsHttpSuite.MethodGet,
        path: `${BuilderDraftsHttpSuite.BasePath}/${draftId}${BuilderDraftsHttpSuite.DuplicateSuffix}`,
      },
      {
        method: BuilderDraftsHttpSuite.MethodPatch,
        path: `${BuilderDraftsHttpSuite.BasePath}/${draftId}${BuilderDraftsHttpSuite.DuplicateSuffix}`,
      },
      {
        method: BuilderDraftsHttpSuite.MethodDelete,
        path: `${BuilderDraftsHttpSuite.BasePath}/${draftId}${BuilderDraftsHttpSuite.DuplicateSuffix}`,
      },
      {
        method: BuilderDraftsHttpSuite.MethodPut,
        path: `${BuilderDraftsHttpSuite.BasePath}/${draftId}${BuilderDraftsHttpSuite.DuplicateSuffix}`,
      },
    ];

    for (const check of methodNotAllowedChecks) {
      const res = await sendHttp(started.port, started.csrfToken, check.path, {
        method: check.method,
      });
      assert.equal(res.status, BuilderDraftsHttpSuite.StatusMethodNotAllowed);
    }

    const emptyCreateRes = await sendHttp(started.port, started.csrfToken, BuilderDraftsHttpSuite.BasePath, {
      method: BuilderDraftsHttpSuite.MethodPost,
    });
    assert.equal(emptyCreateRes.status, BuilderDraftsHttpSuite.StatusCreated);
    const emptyCreated = await emptyCreateRes.json();
    assert.equal(emptyCreated.draft.title, BuilderDraftsHttpSuite.EmptyText);
    assert.equal(emptyCreated.draft.activeSection, BuilderSection.Scenario);

    const emptyDupRes = await sendHttp(
      started.port,
      started.csrfToken,
      `${BuilderDraftsHttpSuite.BasePath}/${draftId}${BuilderDraftsHttpSuite.DuplicateSuffix}`,
      { method: BuilderDraftsHttpSuite.MethodPost },
    );
    assert.equal(emptyDupRes.status, BuilderDraftsHttpSuite.StatusCreated);

    const badPayloads = [
      {
        method: BuilderDraftsHttpSuite.MethodPost,
        path: BuilderDraftsHttpSuite.BasePath,
        body: { [BuilderDraftsHttpSuite.UnknownFieldKey]: BuilderDraftsHttpSuite.UnknownFieldValue },
      },
      {
        method: BuilderDraftsHttpSuite.MethodPatch,
        path: `${BuilderDraftsHttpSuite.BasePath}/${draftId}`,
        body: { [BuilderDraftsHttpSuite.UnknownFieldKey]: BuilderDraftsHttpSuite.UnknownFieldValue },
      },
      {
        method: BuilderDraftsHttpSuite.MethodPost,
        path: `${BuilderDraftsHttpSuite.BasePath}/${draftId}${BuilderDraftsHttpSuite.DuplicateSuffix}`,
        body: { [BuilderDraftsHttpSuite.UnknownFieldKey]: BuilderDraftsHttpSuite.UnknownFieldValue },
      },
      {
        method: BuilderDraftsHttpSuite.MethodPost,
        path: BuilderDraftsHttpSuite.BasePath,
        body: BuilderDraftsHttpSuite.NonObjectArray,
      },
      {
        method: BuilderDraftsHttpSuite.MethodPost,
        path: BuilderDraftsHttpSuite.BasePath,
        body: null,
      },
      {
        method: BuilderDraftsHttpSuite.MethodPost,
        path: BuilderDraftsHttpSuite.BasePath,
        body: BuilderDraftsHttpSuite.NonObjectString,
      },
      {
        method: BuilderDraftsHttpSuite.MethodPatch,
        path: `${BuilderDraftsHttpSuite.BasePath}/${draftId}`,
        body: BuilderDraftsHttpSuite.NonObjectArray,
      },
      {
        method: BuilderDraftsHttpSuite.MethodPatch,
        path: `${BuilderDraftsHttpSuite.BasePath}/${draftId}`,
      },
      {
        method: BuilderDraftsHttpSuite.MethodPost,
        path: BuilderDraftsHttpSuite.BasePath,
        body: { activeSection: BuilderDraftsHttpSuite.InvalidSection },
      },
      {
        method: BuilderDraftsHttpSuite.MethodPost,
        path: BuilderDraftsHttpSuite.BasePath,
        body: { campaignType: BuilderDraftsHttpSuite.InvalidCampaignType },
      },
      {
        method: BuilderDraftsHttpSuite.MethodPost,
        path: BuilderDraftsHttpSuite.BasePath,
        body: { draft: { [BuilderDraftsHttpSuite.UnknownFieldKey]: BuilderDraftsHttpSuite.UnknownFieldValue } },
      },
    ];

    for (const check of badPayloads) {
      const res = await sendHttp(started.port, started.csrfToken, check.path, {
        method: check.method,
        body: check.body,
      });
      assert.equal(res.status, BuilderDraftsHttpSuite.StatusBadRequest);
    }

    const badListQueries = [
      `${BuilderDraftsHttpSuite.BasePath}${BuilderDraftsHttpSuite.QueryPrefix}${WorldsApi.Library.LimitParam}${BuilderDraftsHttpSuite.EqualsSign}${BuilderDraftsHttpSuite.InvalidLimitZero}`,
      `${BuilderDraftsHttpSuite.BasePath}${BuilderDraftsHttpSuite.QueryPrefix}${WorldsApi.Library.AfterParam}${BuilderDraftsHttpSuite.EqualsSign}`,
      `${BuilderDraftsHttpSuite.BasePath}${BuilderDraftsHttpSuite.QueryPrefix}${WorldsApi.Library.AfterParam}${BuilderDraftsHttpSuite.EqualsSign}${BuilderDraftsHttpSuite.InvalidCursor}`,
      `${BuilderDraftsHttpSuite.BasePath}${BuilderDraftsHttpSuite.QueryPrefix}${WorldsApi.Library.QueryParam}${BuilderDraftsHttpSuite.EqualsSign}${encodeURIComponent(BuilderDraftsHttpSuite.ControlCharQuery)}`,
    ];
    for (const badListPath of badListQueries) {
      const res = await sendHttp(started.port, started.csrfToken, badListPath);
      assert.equal(res.status, BuilderDraftsHttpSuite.StatusBadRequest);
    }

    await assert.rejects(
      () => api.getBuilderDraft(BuilderDraftsHttpSuite.BogusId),
      (err) => err.statusCode === BuilderDraftsHttpSuite.StatusNotFound,
    );
    await assert.rejects(
      () => api.updateBuilderDraft(BuilderDraftsHttpSuite.BogusId, { activeSection: BuilderSection.Cast }),
      (err) => err.statusCode === BuilderDraftsHttpSuite.StatusNotFound,
    );
    await assert.rejects(
      () => api.deleteBuilderDraft(BuilderDraftsHttpSuite.BogusId),
      (err) => err.statusCode === BuilderDraftsHttpSuite.StatusNotFound,
    );
    await assert.rejects(
      () => api.duplicateBuilderDraft(BuilderDraftsHttpSuite.BogusId, {}),
      (err) => err.statusCode === BuilderDraftsHttpSuite.StatusNotFound,
    );
  });
});

describe('Builder Drafts HTTP API: CRUD, Pagination, Search, Duplicate & Body Bounds', () => {
  it('supports full CRUD, pagination, wildcard-escaped search, duplicate, >256 KB drafts, and 413 past 1 MB', async (testContext) => {
    const { started, api } = await createTestHarness(testContext);

    const firstDraft = await api.createBuilderDraft({
      title: BuilderDraftsHttpSuite.DraftTitleAlpha,
      campaignType: CampaignType.Ensemble,
      activeSection: BuilderSection.Scenario,
      draft: {
        ...BuilderDraft.emptyDraft(),
        scenario: {
          title: BuilderDraftsHttpSuite.DraftTitleAlpha,
          hooks: [BuilderDraftsHttpSuite.HookSample],
        },
        cast: [{ slug: BuilderDraftsHttpSuite.CastMemberSlug, name: BuilderDraftsHttpSuite.CastMemberName }],
        world: {
          glossary: [
            {
              term: `${BuilderDraftsHttpSuite.GlossaryTermPrefix}${BuilderDraftsHttpSuite.One}`,
              category: LoreCategory.Lore,
              definition: BuilderDraftsHttpSuite.GlossaryDefSample,
            },
          ],
        },
      },
    });
    assert.equal(firstDraft.draft.title, BuilderDraftsHttpSuite.DraftTitleAlpha);

    await api.createBuilderDraft({
      title: BuilderDraftsHttpSuite.DraftTitleBeta,
      campaignType: CampaignType.Solo,
      activeSection: BuilderSection.Player,
    });
    const thirdDraft = await api.createBuilderDraft({
      title: BuilderDraftsHttpSuite.DraftTitleGamma,
      campaignType: CampaignType.Ensemble,
      activeSection: BuilderSection.Cast,
    });

    const pageOne = await api.listBuilderDrafts({ limit: BuilderDraftsHttpSuite.Two });
    assert.equal(pageOne.total, BuilderDraftsHttpSuite.Three);
    assert.equal(pageOne.items.length, BuilderDraftsHttpSuite.Two);
    assert.equal(typeof pageOne.nextCursor, BuilderDraftsHttpSuite.StringType);

    const pageTwo = await api.listBuilderDrafts({
      limit: BuilderDraftsHttpSuite.Two,
      after: pageOne.nextCursor,
    });
    assert.equal(pageTwo.items.length, BuilderDraftsHttpSuite.One);
    assert.equal(pageTwo.nextCursor, null);

    const alphaItem = pageTwo.items[BuilderDraftsHttpSuite.Zero];
    assert.equal(alphaItem.id, firstDraft.draft.id);
    assert.equal(alphaItem.castCount, BuilderDraftsHttpSuite.One);
    assert.equal(alphaItem.glossaryCount, BuilderDraftsHttpSuite.One);
    assert.equal(alphaItem.hookCount, BuilderDraftsHttpSuite.One);

    const percentSearch = await api.listBuilderDrafts({ q: BuilderDraftsHttpSuite.SearchQueryPercent });
    assert.equal(percentSearch.total, BuilderDraftsHttpSuite.One);
    assert.equal(percentSearch.items[BuilderDraftsHttpSuite.Zero].id, firstDraft.draft.id);

    const underscoreSearch = await api.listBuilderDrafts({ q: BuilderDraftsHttpSuite.SearchQueryUnderscore });
    assert.equal(underscoreSearch.total, BuilderDraftsHttpSuite.One);
    assert.equal(underscoreSearch.items[BuilderDraftsHttpSuite.Zero].title, BuilderDraftsHttpSuite.DraftTitleBeta);

    const fetched = await api.getBuilderDraft(firstDraft.draft.id);
    assert.equal(fetched.draft.id, firstDraft.draft.id);
    assert.equal(fetched.draft.draft.scenario.title, BuilderDraftsHttpSuite.DraftTitleAlpha);

    const patched = await api.updateBuilderDraft(thirdDraft.draft.id, {
      activeSection: BuilderSection.Opening,
      draft: {
        ...BuilderDraft.emptyDraft(),
        campaignType: CampaignType.Solo,
        scenario: { title: BuilderDraftsHttpSuite.DraftTitleUpdated },
      },
    });
    assert.equal(patched.draft.title, BuilderDraftsHttpSuite.DraftTitleUpdated);
    assert.equal(patched.draft.campaignType, CampaignType.Solo);
    assert.equal(patched.draft.activeSection, BuilderSection.Opening);

    const duplicated = await api.duplicateBuilderDraft(thirdDraft.draft.id, {
      title: BuilderDraftsHttpSuite.DraftTitleCopy,
    });
    assert.notEqual(duplicated.draft.id, thirdDraft.draft.id);
    assert.equal(duplicated.draft.title, BuilderDraftsHttpSuite.DraftTitleCopy);

    const deleted = await api.deleteBuilderDraft(duplicated.draft.id);
    assert.deepEqual(deleted, { deleted: true, id: duplicated.draft.id });
    await assert.rejects(
      () => api.getBuilderDraft(duplicated.draft.id),
      (err) => err.statusCode === BuilderDraftsHttpSuite.StatusNotFound,
    );

    const largeDraftPayload = {
      title: BuilderDraftsHttpSuite.DraftTitleUpdated,
      draft: {
        ...BuilderDraft.emptyDraft(),
        scenario: {
          title: BuilderDraftsHttpSuite.DraftTitleUpdated,
          premise: BuilderDraftsHttpSuite.LargeTextChar.repeat(BuilderDraftsHttpSuite.LargeDraftRepeat),
        },
      },
    };
    assert.equal(
      Buffer.byteLength(JSON.stringify(largeDraftPayload), BuilderDraftsHttpSuite.Utf8) >
        BuilderDraftsHttpSuite.LargeDraftMinBytes,
      true,
    );
    const largeCreated = await api.createBuilderDraft(largeDraftPayload);
    assert.equal(
      largeCreated.draft.draft.scenario.premise.length,
      BuilderDraftsHttpSuite.LargeDraftRepeat,
    );

    const largePatched = await api.updateBuilderDraft(largeCreated.draft.id, {
      draft: largeDraftPayload.draft,
    });
    assert.equal(
      largePatched.draft.draft.scenario.premise.length,
      BuilderDraftsHttpSuite.LargeDraftRepeat,
    );

    const overDraftJsonLimit = {
      draft: {
        ...BuilderDraft.emptyDraft(),
        scenario: {
          premise: BuilderDraftsHttpSuite.LargeTextChar.repeat(BuilderDraftsHttpSuite.DraftJsonOverflowRepeat),
        },
      },
    };
    await assert.rejects(
      () => api.createBuilderDraft(overDraftJsonLimit),
      (err) => err.statusCode === BuilderDraftsHttpSuite.StatusBadRequest,
    );

    const oversizedBody = JSON.stringify({
      title: BuilderDraftsHttpSuite.DraftTitleUpdated,
      draft: {
        ...BuilderDraft.emptyDraft(),
        scenario: {
          premise: BuilderDraftsHttpSuite.LargeTextChar.repeat(BuilderDraftsHttpSuite.OverOneMbRepeat),
        },
      },
    });
    const overLimitCreateRes = await sendHttp(started.port, started.csrfToken, BuilderDraftsHttpSuite.BasePath, {
      method: BuilderDraftsHttpSuite.MethodPost,
      rawBody: oversizedBody,
    });
    assert.equal(overLimitCreateRes.status, BuilderDraftsHttpSuite.StatusPayloadTooLarge);

    const overLimitPatchRes = await sendHttp(
      started.port,
      started.csrfToken,
      `${BuilderDraftsHttpSuite.BasePath}/${largeCreated.draft.id}`,
      {
        method: BuilderDraftsHttpSuite.MethodPatch,
        rawBody: oversizedBody,
      },
    );
    assert.equal(overLimitPatchRes.status, BuilderDraftsHttpSuite.StatusPayloadTooLarge);

    const overLimitWizardRes = await sendHttp(
      started.port,
      started.csrfToken,
      BuilderDraftsHttpSuite.FromWizardPath,
      {
        method: BuilderDraftsHttpSuite.MethodPost,
        rawBody: oversizedBody,
      },
    );
    assert.equal(overLimitWizardRes.status, BuilderDraftsHttpSuite.StatusPayloadTooLarge);
  });
});

describe('POST /api/campaigns/from-wizard: Rule Toggles, Draft Cleanup, Template Avatars & >256 KB', () => {
  it('persists ruleToggles, deletes draftId atomically on 201, preserves draftId on 400, copies avatars for Solo & Ensemble, and accepts >256 KB payloads', async (testContext) => {
    const { started, api } = await createTestHarness(testContext);

    const playerPngBytes = buildImageBytes(BuilderDraftsHttpSuite.MimePng, BuilderDraftsHttpSuite.PngPaddingBytes);
    const castWebpBytes = buildImageBytes(BuilderDraftsHttpSuite.MimeWebp, BuilderDraftsHttpSuite.WebpPaddingBytes);

    const playerTpl = await api.createCharacterTemplate({
      role: CharacterTemplateRole.Player,
      label: BuilderDraftsHttpSuite.PlayerTemplateLabel,
      name: BuilderDraftsHttpSuite.PlayerName,
    });
    await api.putCharacterTemplateAvatar(playerTpl.characterTemplate.id, {
      mimeType: BuilderDraftsHttpSuite.MimePng,
      dataBase64: playerPngBytes.toString(BuilderDraftsHttpSuite.Base64),
      prompt: BuilderDraftsHttpSuite.PromptPlayer,
    });

    const castTpl = await api.createCharacterTemplate({
      role: CharacterTemplateRole.Cast,
      label: BuilderDraftsHttpSuite.CastTemplateLabel,
      name: BuilderDraftsHttpSuite.CastMemberName,
    });
    await api.putCharacterTemplateAvatar(castTpl.characterTemplate.id, {
      mimeType: BuilderDraftsHttpSuite.MimeWebp,
      dataBase64: castWebpBytes.toString(BuilderDraftsHttpSuite.Base64),
      prompt: BuilderDraftsHttpSuite.PromptCast,
    });

    const ensembleDraft = await api.createBuilderDraft({ title: BuilderDraftsHttpSuite.EnsembleCampaignTitle });
    const soloDraft = await api.createBuilderDraft({ title: BuilderDraftsHttpSuite.SoloCampaignTitle });
    const rollbackDraft = await api.createBuilderDraft({ title: BuilderDraftsHttpSuite.DraftTitleRollback });

    const largeGlossary = [];
    for (
      let index = BuilderDraftsHttpSuite.Zero;
      index < BuilderDraftsHttpSuite.WizardGlossaryCount;
      index += BuilderDraftsHttpSuite.One
    ) {
      largeGlossary.push({
        term: `${BuilderDraftsHttpSuite.GlossaryTermPrefix}${index}`,
        category: LoreCategory.Lore,
        definition: BuilderDraftsHttpSuite.LargeTextChar.repeat(BuilderDraftsHttpSuite.WizardGlossaryDefRepeat),
      });
    }

    const ensemblePayload = {
      campaignType: CampaignType.Ensemble,
      title: BuilderDraftsHttpSuite.EnsembleCampaignTitle,
      premise: BuilderDraftsHttpSuite.CampaignPremise,
      player: {
        slug: BuilderDraftsHttpSuite.PlayerSlug,
        name: BuilderDraftsHttpSuite.PlayerName,
        sourceTemplateId: playerTpl.characterTemplate.id,
      },
      cast: [
        {
          slug: BuilderDraftsHttpSuite.CastMemberSlug,
          name: BuilderDraftsHttpSuite.CastMemberName,
          present: true,
          sourceTemplateId: castTpl.characterTemplate.id,
        },
      ],
      glossary: largeGlossary,
      ruleToggles: [{ ruleId: BuilderDraftsHttpSuite.RuleIdTarget, enabled: false }],
      draftId: ensembleDraft.draft.id,
    };
    assert.equal(
      Buffer.byteLength(JSON.stringify(ensemblePayload), BuilderDraftsHttpSuite.Utf8) >
        BuilderDraftsHttpSuite.WizardMinBytes,
      true,
    );

    const ensembleCreated = await api.createCampaignFromWizard(ensemblePayload);
    assert.equal(ensembleCreated.campaign.campaignType, CampaignType.Ensemble);
    assert.equal(ensembleCreated.glossaryCount, BuilderDraftsHttpSuite.WizardGlossaryCount);

    const ensemblePlayer = ensembleCreated.characters.find((character) => character.isPlayer === true);
    const ensembleCast = ensembleCreated.characters.find((character) => character.isPlayer === false);
    assert.equal(ensemblePlayer.hasAvatar, true);
    assert.equal(ensembleCast.hasAvatar, true);

    const ensemblePlayerAvatarRes = await fetch(
      `${started.url}${api.characterAvatarUrl(ensembleCreated.campaign.id, ensemblePlayer.id)}`,
    );
    assert.equal(ensemblePlayerAvatarRes.status, BuilderDraftsHttpSuite.StatusOk);
    assert.deepEqual(Buffer.from(await ensemblePlayerAvatarRes.arrayBuffer()), playerPngBytes);

    const ensembleCastAvatarRes = await fetch(
      `${started.url}${api.characterAvatarUrl(ensembleCreated.campaign.id, ensembleCast.id)}`,
    );
    assert.equal(ensembleCastAvatarRes.status, BuilderDraftsHttpSuite.StatusOk);
    assert.deepEqual(Buffer.from(await ensembleCastAvatarRes.arrayBuffer()), castWebpBytes);

    const protocolPayload = await api.getCampaignProtocol(ensembleCreated.campaign.id);
    const toggledRule = findRuleInGroups(protocolPayload.groups, BuilderDraftsHttpSuite.RuleIdTarget);
    assert.notEqual(toggledRule, null);
    assert.equal(toggledRule.enabled, false);

    await assert.rejects(
      () => api.getBuilderDraft(ensembleDraft.draft.id),
      (err) => err.statusCode === BuilderDraftsHttpSuite.StatusNotFound,
    );

    const soloCreated = await api.createCampaignFromWizard({
      campaignType: CampaignType.Solo,
      title: BuilderDraftsHttpSuite.SoloCampaignTitle,
      premise: BuilderDraftsHttpSuite.CampaignPremise,
      player: {
        slug: BuilderDraftsHttpSuite.PlayerSlug,
        name: BuilderDraftsHttpSuite.PlayerName,
        sourceTemplateId: playerTpl.characterTemplate.id,
      },
      cast: [
        {
          slug: BuilderDraftsHttpSuite.CastMemberSlug,
          name: BuilderDraftsHttpSuite.CastMemberName,
          present: true,
          sourceTemplateId: castTpl.characterTemplate.id,
        },
      ],
      draftId: soloDraft.draft.id,
    });
    assert.equal(soloCreated.campaign.campaignType, CampaignType.Solo);

    const soloPlayer = soloCreated.characters.find((character) => character.isPlayer === true);
    const soloCast = soloCreated.characters.find((character) => character.isPlayer === false);
    assert.equal(soloPlayer.hasAvatar, true);
    assert.equal(soloCast.hasAvatar, true);

    const soloPlayerAvatarRes = await fetch(
      `${started.url}${api.characterAvatarUrl(soloCreated.campaign.id, soloPlayer.id)}`,
    );
    assert.equal(soloPlayerAvatarRes.status, BuilderDraftsHttpSuite.StatusOk);
    assert.deepEqual(Buffer.from(await soloPlayerAvatarRes.arrayBuffer()), playerPngBytes);

    const soloCastAvatarRes = await fetch(
      `${started.url}${api.characterAvatarUrl(soloCreated.campaign.id, soloCast.id)}`,
    );
    assert.equal(soloCastAvatarRes.status, BuilderDraftsHttpSuite.StatusOk);
    assert.deepEqual(Buffer.from(await soloCastAvatarRes.arrayBuffer()), castWebpBytes);

    await assert.rejects(
      () => api.getBuilderDraft(soloDraft.draft.id),
      (err) => err.statusCode === BuilderDraftsHttpSuite.StatusNotFound,
    );

    await assert.rejects(
      () => api.createCampaignFromWizard({
        campaignType: CampaignType.Ensemble,
        title: BuilderDraftsHttpSuite.DraftTitleRollback,
        ruleToggles: [{ ruleId: BuilderDraftsHttpSuite.UnknownRuleId, enabled: false }],
        draftId: rollbackDraft.draft.id,
      }),
      (err) => err.statusCode === BuilderDraftsHttpSuite.StatusBadRequest,
    );

    const preservedDraft = await api.getBuilderDraft(rollbackDraft.draft.id);
    assert.equal(preservedDraft.draft.id, rollbackDraft.draft.id);
    assert.equal(preservedDraft.draft.title, BuilderDraftsHttpSuite.DraftTitleRollback);
  });
});

describe('WorldsApi builder draft URL encoding & query parameter helpers', () => {
  it('encodes special characters in draftId and formats list query parameters cleanly', async () => {
    const capturedRequests = [];
    const api = new WorldsApi({
      baseUrl: BuilderDraftsHttpSuite.EmptyText,
      csrfToken: BuilderDraftsHttpSuite.WrongCsrfToken,
      fetchImpl: async (url, init) => {
        capturedRequests.push({ url: String(url), method: init.method });
        return new Response(JSON.stringify({ ok: true }), { status: BuilderDraftsHttpSuite.StatusOk });
      },
    });

    await api.listBuilderDrafts({
      limit: BuilderDraftsHttpSuite.SampleLimit,
      after: BuilderDraftsHttpSuite.SampleCursor,
      q: BuilderDraftsHttpSuite.SampleQuery,
    });
    assert.deepEqual(capturedRequests[BuilderDraftsHttpSuite.Zero], {
      method: WorldsApi.Builder.MethodGet,
      url: `${BuilderDraftsHttpSuite.BasePath}${BuilderDraftsHttpSuite.QueryPrefix}${WorldsApi.Library.LimitParam}${BuilderDraftsHttpSuite.EqualsSign}${BuilderDraftsHttpSuite.SampleLimit}${BuilderDraftsHttpSuite.Ampersand}${WorldsApi.Library.AfterParam}${BuilderDraftsHttpSuite.EqualsSign}${BuilderDraftsHttpSuite.SampleCursor}${BuilderDraftsHttpSuite.Ampersand}${WorldsApi.Library.QueryParam}${BuilderDraftsHttpSuite.EqualsSign}${BuilderDraftsHttpSuite.SampleQuery}`,
    });

    await api.listBuilderDrafts({ q: BuilderDraftsHttpSuite.Space });
    assert.deepEqual(capturedRequests[BuilderDraftsHttpSuite.One], {
      method: WorldsApi.Builder.MethodGet,
      url: `${BuilderDraftsHttpSuite.BasePath}${BuilderDraftsHttpSuite.QueryPrefix}${WorldsApi.Library.LimitParam}${BuilderDraftsHttpSuite.EqualsSign}${WorldsApi.Builder.DefaultLimit}`,
    });

    await api.getBuilderDraft(BuilderDraftsHttpSuite.EncodedIdSample);
    assert.deepEqual(capturedRequests[BuilderDraftsHttpSuite.Two], {
      method: WorldsApi.Builder.MethodGet,
      url: `${BuilderDraftsHttpSuite.BasePath}${BuilderDraftsHttpSuite.Slash}${BuilderDraftsHttpSuite.EncodedIdExpected}`,
    });

    await api.createBuilderDraft({ title: BuilderDraftsHttpSuite.DraftTitleAlpha });
    assert.deepEqual(capturedRequests[BuilderDraftsHttpSuite.Three], {
      method: WorldsApi.Builder.MethodPost,
      url: BuilderDraftsHttpSuite.BasePath,
    });

    await api.updateBuilderDraft(BuilderDraftsHttpSuite.EncodedIdSample, { activeSection: BuilderSection.World });
    assert.deepEqual(capturedRequests[BuilderDraftsHttpSuite.Four], {
      method: WorldsApi.Builder.MethodPatch,
      url: `${BuilderDraftsHttpSuite.BasePath}${BuilderDraftsHttpSuite.Slash}${BuilderDraftsHttpSuite.EncodedIdExpected}`,
    });

    await api.deleteBuilderDraft(BuilderDraftsHttpSuite.EncodedIdSample);
    assert.deepEqual(capturedRequests[BuilderDraftsHttpSuite.Five], {
      method: WorldsApi.Builder.MethodDelete,
      url: `${BuilderDraftsHttpSuite.BasePath}${BuilderDraftsHttpSuite.Slash}${BuilderDraftsHttpSuite.EncodedIdExpected}`,
    });

    await api.duplicateBuilderDraft(BuilderDraftsHttpSuite.EncodedIdSample, {
      title: BuilderDraftsHttpSuite.DraftTitleCopy,
    });
    assert.deepEqual(capturedRequests[BuilderDraftsHttpSuite.Three + BuilderDraftsHttpSuite.Three], {
      method: WorldsApi.Builder.MethodPost,
      url: `${BuilderDraftsHttpSuite.BasePath}${BuilderDraftsHttpSuite.Slash}${BuilderDraftsHttpSuite.EncodedIdExpected}${BuilderDraftsHttpSuite.DuplicateSuffix}`,
    });
  });

  it('round-trips draft.scenario.worldDirection over HTTP and rejects invalid values with 400', async (testContext) => {
    const suite = Object.freeze({
      Title: 'HTTP World Direction Draft',
      DirectionInitial: 'NPCs are candid.\nUse <style>explicit</style> cues freely.',
      DirectionUpdated: 'Spare rain-soaked tone with <direction> tags allowed.',
      ControlCharValue: 'Bad\u0007bell',
      OverflowChar: 'x',
      OverflowLength: 2001,
      NotAStringValue: 99,
    });
    const { started, api } = await createTestHarness(testContext);
    const created = await api.createBuilderDraft({
      title: suite.Title,
      draft: {
        ...BuilderDraft.emptyDraft(),
        scenario: { worldDirection: suite.DirectionInitial },
      },
    });
    assert.equal(created.draft.draft.scenario.worldDirection, suite.DirectionInitial);

    const patched = await api.updateBuilderDraft(created.draft.id, {
      draft: {
        ...created.draft.draft,
        scenario: { worldDirection: suite.DirectionUpdated },
      },
    });
    assert.equal(patched.draft.draft.scenario.worldDirection, suite.DirectionUpdated);

    const invalidDirections = [
      suite.ControlCharValue,
      suite.OverflowChar.repeat(suite.OverflowLength),
      suite.NotAStringValue,
    ];
    for (const badDirection of invalidDirections) {
      const badRes = await sendHttp(
        started.port,
        started.csrfToken,
        `${BuilderDraftsHttpSuite.BasePath}${BuilderDraftsHttpSuite.Slash}${created.draft.id}`,
        {
          method: BuilderDraftsHttpSuite.MethodPatch,
          body: {
            draft: {
              ...patched.draft.draft,
              scenario: { worldDirection: badDirection },
            },
          },
        },
      );
      assert.equal(badRes.status, BuilderDraftsHttpSuite.StatusBadRequest);
    }
  });

  it('round-trips all 8 draft.scenario prose dials over HTTP and rejects invalid values with 400', async (testContext) => {
    const suite = Object.freeze({
      Title: 'HTTP Prose Dials Draft',
      StyleAnchor: 'Ursula K. Le Guin',
      GenreFlavor: 'Earthsea quiet fantasy',
      RawAvoidWords: 'suddenly, shivered; SUDDENLY',
      NormalizedAvoidWords: 'suddenly, shivered',
      SessionFocus: 'Cross the archipelago before the equinox.',
      UpdatedFocus: 'Parley with the reef keepers.',
      BadEnumValue: 'invalid-dial',
      BadControlText: 'Bad\u0007bell',
      BadTagText: 'No <tags> allowed',
    });
    const { started, api } = await createTestHarness(testContext);
    const created = await api.createBuilderDraft({
      title: suite.Title,
      draft: {
        ...BuilderDraft.emptyDraft(),
        scenario: {
          styleAnchor: suite.StyleAnchor,
          proseDensity: ProseDensity.Dense,
          vocabularyRegister: VocabularyRegister.Literary,
          showTell: ShowTell.StrictShow,
          povTightness: PovTightness.Tight,
          genreFlavor: suite.GenreFlavor,
          avoidWords: suite.RawAvoidWords,
          sessionFocus: suite.SessionFocus,
        },
      },
    });
    assert.equal(created.draft.draft.scenario.styleAnchor, suite.StyleAnchor);
    assert.equal(created.draft.draft.scenario.proseDensity, ProseDensity.Dense);
    assert.equal(created.draft.draft.scenario.vocabularyRegister, VocabularyRegister.Literary);
    assert.equal(created.draft.draft.scenario.showTell, ShowTell.StrictShow);
    assert.equal(created.draft.draft.scenario.povTightness, PovTightness.Tight);
    assert.equal(created.draft.draft.scenario.genreFlavor, suite.GenreFlavor);
    assert.equal(created.draft.draft.scenario.avoidWords, suite.NormalizedAvoidWords);
    assert.equal(created.draft.draft.scenario.sessionFocus, suite.SessionFocus);

    const patched = await api.updateBuilderDraft(created.draft.id, {
      draft: {
        ...created.draft.draft,
        scenario: {
          ...created.draft.draft.scenario,
          proseDensity: ProseDensity.Sparse,
          sessionFocus: suite.UpdatedFocus,
        },
      },
    });
    assert.equal(patched.draft.draft.scenario.proseDensity, ProseDensity.Sparse);
    assert.equal(patched.draft.draft.scenario.sessionFocus, suite.UpdatedFocus);

    const invalidScenarios = [
      { proseDensity: suite.BadEnumValue },
      { vocabularyRegister: suite.BadEnumValue },
      { showTell: suite.BadEnumValue },
      { povTightness: suite.BadEnumValue },
      { styleAnchor: suite.BadTagText },
      { genreFlavor: suite.BadControlText },
      { avoidWords: suite.BadControlText },
      { sessionFocus: suite.BadTagText },
    ];
    for (const badScenario of invalidScenarios) {
      const badCreate = await sendHttp(started.port, started.csrfToken, BuilderDraftsHttpSuite.BasePath, {
        method: BuilderDraftsHttpSuite.MethodPost,
        body: {
          title: suite.Title,
          draft: {
            ...BuilderDraft.emptyDraft(),
            scenario: badScenario,
          },
        },
      });
      assert.equal(badCreate.status, BuilderDraftsHttpSuite.StatusBadRequest);

      const badPatch = await sendHttp(
        started.port,
        started.csrfToken,
        `${BuilderDraftsHttpSuite.BasePath}${BuilderDraftsHttpSuite.Slash}${created.draft.id}`,
        {
          method: BuilderDraftsHttpSuite.MethodPatch,
          body: {
            draft: {
              ...patched.draft.draft,
              scenario: badScenario,
            },
          },
        },
      );
      assert.equal(badPatch.status, BuilderDraftsHttpSuite.StatusBadRequest);
    }
  });
});
