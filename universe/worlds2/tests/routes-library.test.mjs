import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { HttpServices } from '../src/http/HttpServices.mjs';
import { Security } from '../src/http/Security.mjs';
import { HttpMethod } from '../src/http/enums/HttpMethod.mjs';
import { HttpStatus } from '../src/http/enums/HttpStatus.mjs';
import { RouteBucket } from '../src/http/enums/RouteBucket.mjs';
import { LibraryRoutes } from '../src/http/routes/LibraryRoutes.mjs';
import { CharacterTemplateRole } from '../src/store/enums/CharacterTemplateRole.mjs';
import { OptionsContract } from './support/OptionsContract.mjs';
import { RouteTestServer } from './support/RouteTestServer.mjs';

const LIBRARY_SUITE = Object.freeze({
  WorldsPath: '/api/library/world-templates',
  RestoreStartersPath: '/api/library/world-templates/restore-starters',
  RestoreStartersId: 'restore-starters',
  CharactersPath: '/api/library/characters',
  PreviewSuffix: '/preview',
  AvatarSuffix: '/avatar',
  GenerateSuffix: '/generate',
  BogusId: 'missing-template-id',
  PngMime: 'image/png',
  PngHeaderBytes: Object.freeze([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]),
  PngPaddingBytes: 12,
  PngFillByte: 0x41,
  Base64: 'base64',
  WorldName: 'Routed Coast',
  WorldNameUpdated: 'Routed Coast Revised',
  CharacterName: 'Vessa',
  CharacterLabel: 'Routed cast card',
  CharacterLabelUpdated: 'Routed cast card revised',
  PlayerName: 'Orlen',
  PlayerLabel: 'Routed player persona',
  RolePadding: '  ',
  RoleQueryPrefix: '?limit=50&role=',
  VersionQueryPrefix: '?v=',
  ListAllQuery: '?limit=50',
  WorldBodyLimitBytes: 768 * 1024,
  AvatarBodyLimitBytes: 384 * 1024,
  UnsupportedPrefix: 'Unsupported ',
  UnsupportedFieldJoin: ' field: ',
  Label: Object.freeze({
    WorldTemplate: 'worldTemplate',
    WorldTemplateRestore: 'worldTemplateRestore',
    WorldTemplateDuplicate: 'worldTemplateDuplicate',
    WorldTemplatePreview: 'worldTemplatePreview',
    CharacterTemplate: 'characterTemplate',
    CharacterTemplateDuplicate: 'characterTemplateDuplicate',
    Avatar: 'avatar',
  }),
  WorldNotFoundPrefix: 'World template not found: ',
  CharacterNotFoundPrefix: 'Character template not found: ',
  AvatarNotFoundPrefix: 'Avatar not found for character template: ',
  AvatarWriteFailureMessage: 'Avatar bytes could not be read.',
  AvatarUpdatedAt: '2026-12-25T00:00:00.000Z',
  CreateOnlyKey: 'builtinKey',
  SearchQueryPrefix: '?q=',
  PageQuery: '?limit=1',
  AfterQueryPrefix: '&after=',
  ImageModel: 'fake/image-model',
  GeneratePrompt: 'Painterly portrait of a wandering scholar.',
  GeneratedData: 'Z2VuZXJhdGVk',
  GeneratedUsage: Object.freeze({ promptTokens: 3 }),
  StandInMessage: 'The client stand-in only generates images.',
  CacheControlHeader: 'Cache-Control',
  NoStore: 'no-store',
  Immutable: 'private, max-age=31536000, immutable',
  ContentLengthHeader: 'Content-Length',
  ETagHeader: 'ETag',
  IfNoneMatchHeader: 'If-None-Match',
  TempPrefix: 'worlds-routes-library-test-',
  EnvApiKey: 'sk-routes-library-env-secret',
});

let shared = null;

/**
 * @param {string} templateId
 * @returns {string}
 */
function worldPath(templateId) {
  return `${LIBRARY_SUITE.WorldsPath}/${templateId}`;
}

/**
 * @param {string} templateId
 * @returns {string}
 */
function characterPath(templateId) {
  return `${LIBRARY_SUITE.CharactersPath}/${templateId}`;
}

/**
 * @param {string} templateId
 * @returns {string}
 */
function worldDuplicatePath(templateId) {
  return `${worldPath(templateId)}${RouteTestServer.Sample.DuplicateSuffix}`;
}

/**
 * @param {string} templateId
 * @returns {string}
 */
function previewPath(templateId) {
  return `${worldPath(templateId)}${LIBRARY_SUITE.PreviewSuffix}`;
}

/**
 * @param {string} templateId
 * @returns {string}
 */
function characterDuplicatePath(templateId) {
  return `${characterPath(templateId)}${RouteTestServer.Sample.DuplicateSuffix}`;
}

/**
 * @param {string} templateId
 * @returns {string}
 */
function avatarPath(templateId) {
  return `${characterPath(templateId)}${LIBRARY_SUITE.AvatarSuffix}`;
}

/**
 * @param {string} templateId
 * @returns {string}
 */
function generatePath(templateId) {
  return `${avatarPath(templateId)}${LIBRARY_SUITE.GenerateSuffix}`;
}

/**
 * @returns {Buffer}
 */
function avatarBytes() {
  return Buffer.concat([
    Buffer.from(LIBRARY_SUITE.PngHeaderBytes),
    Buffer.alloc(LIBRARY_SUITE.PngPaddingBytes, LIBRARY_SUITE.PngFillByte),
  ]);
}

/**
 * @returns {string}
 */
function avatarUploadBody() {
  return JSON.stringify({
    mimeType: LIBRARY_SUITE.PngMime,
    dataBase64: avatarBytes().toString(LIBRARY_SUITE.Base64),
  });
}

/**
 * @param {{method: string, path: string, body?: string, contentType?: string}} request
 * @param {number} status
 * @param {RouteTestServer} [target]
 * @returns {Promise<object>}
 * @throws {Error}
 */
async function sendExpecting(request, status, target = shared) {
  const answer = await target.send(request);
  assert.equal(answer.status, status, `${request.method} ${request.path}`);
  return answer.body;
}

/**
 * @returns {Promise<object>}
 * @throws {Error}
 */
async function createWorld() {
  const body = await sendExpecting(
    {
      method: HttpMethod.Post,
      path: LIBRARY_SUITE.WorldsPath,
      body: JSON.stringify({ name: LIBRARY_SUITE.WorldName }),
    },
    HttpStatus.Created,
  );
  return body.template;
}

/**
 * @param {{role?: string, label?: string, name?: string}} [fields]
 * @param {RouteTestServer} [target]
 * @returns {Promise<object>}
 * @throws {Error}
 */
async function createCharacter(fields = {}, target = shared) {
  const body = await sendExpecting(
    {
      method: HttpMethod.Post,
      path: LIBRARY_SUITE.CharactersPath,
      body: JSON.stringify({
        role: CharacterTemplateRole.Cast,
        label: LIBRARY_SUITE.CharacterLabel,
        name: LIBRARY_SUITE.CharacterName,
        ...fields,
      }),
    },
    HttpStatus.Created,
    target,
  );
  return body.characterTemplate;
}

/**
 * @param {string} label
 * @param {string} [key]
 * @returns {string}
 */
function unknownKeyMessage(label, key = RouteTestServer.Sample.UnknownKey) {
  const suite = LIBRARY_SUITE;
  return `${suite.UnsupportedPrefix}${label}${suite.UnsupportedFieldJoin}${key}`;
}

/**
 * @param {import('node:test').TestContext} testContext
 * @param {object} [serverOptions]
 * @returns {Promise<RouteTestServer>}
 * @throws {Error}
 */
async function startOwnServer(testContext, serverOptions) {
  return await RouteTestServer.startForTest(testContext, {
    tempPrefix: LIBRARY_SUITE.TempPrefix,
    envApiKey: LIBRARY_SUITE.EnvApiKey,
    serverOptions,
  });
}

/**
 * @param {Array<Record<string, unknown>>} recordedOptions
 * @returns {object}
 * @throws {Error}
 */
function imageClient(recordedOptions) {
  /**
   * @returns {Promise<never>}
   * @throws {Error}
   */
  const refuse = async () => {
    throw new Error(LIBRARY_SUITE.StandInMessage);
  };
  return {
    complete: refuse,
    stream: refuse,
    /**
     * @param {Record<string, unknown>} options
     * @returns {Promise<object>}
     */
    async generateImage(options) {
      recordedOptions.push(options);
      return {
        mimeType: LIBRARY_SUITE.PngMime,
        dataBase64: LIBRARY_SUITE.GeneratedData,
        model: options.model,
        usage: LIBRARY_SUITE.GeneratedUsage,
      };
    },
  };
}

describe('Library routes on Fastify', () => {
  before(async () => {
    shared = await RouteTestServer.start({ tempPrefix: LIBRARY_SUITE.TempPrefix, envApiKey: LIBRARY_SUITE.EnvApiKey });
  });

  after(async () => {
    if (shared !== null) {
      await shared.stop();
    }
  });

  it('creates, reads, lists, patches, duplicates, previews and deletes a world template', async () => {
    const { id } = await createWorld();

    const read = await sendExpecting({ method: HttpMethod.Get, path: worldPath(id) }, HttpStatus.Ok);
    assert.equal(read.template.name, LIBRARY_SUITE.WorldName);

    const listed = await sendExpecting(
      { method: HttpMethod.Get, path: `${LIBRARY_SUITE.WorldsPath}${LIBRARY_SUITE.ListAllQuery}` },
      HttpStatus.Ok,
    );
    assert.ok(listed.items.some((item) => item.id === id));

    const patched = await sendExpecting(
      {
        method: HttpMethod.Patch,
        path: worldPath(id),
        body: JSON.stringify({ name: LIBRARY_SUITE.WorldNameUpdated }),
      },
      HttpStatus.Ok,
    );
    assert.equal(patched.template.name, LIBRARY_SUITE.WorldNameUpdated);
    await shared.assertErrorAnswer(
      {
        method: HttpMethod.Patch,
        path: worldPath(id),
        body: JSON.stringify({ [LIBRARY_SUITE.CreateOnlyKey]: null }),
      },
      HttpStatus.BadRequest,
      unknownKeyMessage(LIBRARY_SUITE.Label.WorldTemplate, LIBRARY_SUITE.CreateOnlyKey),
    );

    const duplicated = await sendExpecting(
      { method: HttpMethod.Post, path: worldDuplicatePath(id) },
      HttpStatus.Created,
    );
    assert.notEqual(duplicated.template.id, id);

    const previewed = await sendExpecting({ method: HttpMethod.Post, path: previewPath(id) }, HttpStatus.Ok);
    assert.notEqual(previewed.resolved, undefined);

    const deleted = await sendExpecting({ method: HttpMethod.Delete, path: worldPath(id) }, HttpStatus.Ok);
    assert.deepEqual(deleted, { deleted: true, id });

    await shared.assertErrorAnswer(
      { method: HttpMethod.Get, path: worldPath(id) },
      HttpStatus.NotFound,
      `${LIBRARY_SUITE.WorldNotFoundPrefix}${id}`,
    );
  });

  it('restores the starters and does not read the restore path as a template', async (testContext) => {
    const { store } = shared.server;
    const restore = testContext.mock.method(store, store.restoreStarterWorldTemplates.name);

    const answer = await sendExpecting(
      { method: HttpMethod.Post, path: LIBRARY_SUITE.RestoreStartersPath, body: RouteTestServer.Sample.EmptyBody },
      HttpStatus.Ok,
    );

    const [call] = restore.mock.calls;
    assert.deepEqual(answer, call.result);
    await shared.assertErrorAnswer(
      { method: HttpMethod.Get, path: LIBRARY_SUITE.RestoreStartersPath },
      HttpStatus.MethodNotAllowed,
      RouteTestServer.Text.MethodNotAllowed,
    );
  });

  it('matches the template id behind the restore-starters segment', async () => {
    const requestPaths = [
      worldDuplicatePath(LIBRARY_SUITE.RestoreStartersId),
      previewPath(LIBRARY_SUITE.RestoreStartersId),
    ];
    for (const requestPath of requestPaths) {
      await shared.assertErrorAnswer(
        { method: HttpMethod.Post, path: requestPath },
        HttpStatus.NotFound,
        `${LIBRARY_SUITE.WorldNotFoundPrefix}${LIBRARY_SUITE.RestoreStartersId}`,
      );
    }
  });

  it('creates, reads, lists, patches, duplicates and deletes a character template', async () => {
    const { id } = await createCharacter();

    const read = await sendExpecting({ method: HttpMethod.Get, path: characterPath(id) }, HttpStatus.Ok);
    assert.equal(read.characterTemplate.name, LIBRARY_SUITE.CharacterName);

    const listed = await sendExpecting(
      { method: HttpMethod.Get, path: `${LIBRARY_SUITE.CharactersPath}${LIBRARY_SUITE.ListAllQuery}` },
      HttpStatus.Ok,
    );
    assert.ok(listed.items.some((item) => item.id === id));

    const patched = await sendExpecting(
      {
        method: HttpMethod.Patch,
        path: characterPath(id),
        body: JSON.stringify({ label: LIBRARY_SUITE.CharacterLabelUpdated }),
      },
      HttpStatus.Ok,
    );
    assert.equal(patched.characterTemplate.label, LIBRARY_SUITE.CharacterLabelUpdated);
    const emptyBodied = [
      [HttpMethod.Post, LIBRARY_SUITE.CharactersPath],
      [HttpMethod.Patch, characterPath(id)],
    ];
    for (const [method, requestPath] of emptyBodied) {
      await shared.assertErrorAnswer(
        { method, path: requestPath, body: RouteTestServer.Sample.EmptyBody },
        HttpStatus.BadRequest,
        RouteTestServer.Text.EmptyBody,
      );
    }

    const duplicated = await sendExpecting(
      { method: HttpMethod.Post, path: characterDuplicatePath(id) },
      HttpStatus.Created,
    );
    assert.notEqual(duplicated.characterTemplate.id, id);

    const deleted = await sendExpecting({ method: HttpMethod.Delete, path: characterPath(id) }, HttpStatus.Ok);
    assert.deepEqual(deleted, { deleted: true, id });

    await shared.assertErrorAnswer(
      { method: HttpMethod.Get, path: characterPath(id) },
      HttpStatus.NotFound,
      `${LIBRARY_SUITE.CharacterNotFoundPrefix}${id}`,
    );
  });

  it('filters the character list by the trimmed role and ignores a blank role', async (testContext) => {
    const running = await startOwnServer(testContext);
    const cast = await createCharacter({}, running);
    const player = await createCharacter(
      {
        role: CharacterTemplateRole.Player,
        label: LIBRARY_SUITE.PlayerLabel,
        name: LIBRARY_SUITE.PlayerName,
      },
      running,
    );
    const padded = encodeURIComponent(
      `${LIBRARY_SUITE.RolePadding}${CharacterTemplateRole.Cast}${LIBRARY_SUITE.RolePadding}`,
    );
    const rolePath = `${LIBRARY_SUITE.CharactersPath}${LIBRARY_SUITE.RoleQueryPrefix}`;

    const filtered = await sendExpecting(
      { method: HttpMethod.Get, path: `${rolePath}${padded}` },
      HttpStatus.Ok,
      running,
    );
    assert.ok(filtered.items.some((item) => item.id === cast.id));
    assert.ok(filtered.items.every((item) => item.role === CharacterTemplateRole.Cast));

    const unfiltered = await sendExpecting(
      { method: HttpMethod.Get, path: `${rolePath}${encodeURIComponent(LIBRARY_SUITE.RolePadding)}` },
      HttpStatus.Ok,
      running,
    );
    for (const { id } of [cast, player]) {
      assert.ok(unfiltered.items.some((item) => item.id === id));
    }

    const searched = await sendExpecting(
      {
        method: HttpMethod.Get,
        path: `${LIBRARY_SUITE.CharactersPath}${LIBRARY_SUITE.SearchQueryPrefix}${LIBRARY_SUITE.PlayerName}`,
      },
      HttpStatus.Ok,
      running,
    );
    assert.deepEqual(searched.items.map((item) => item.id), [player.id]);

    const pagePath = `${LIBRARY_SUITE.CharactersPath}${LIBRARY_SUITE.PageQuery}`;
    const firstPage = await sendExpecting({ method: HttpMethod.Get, path: pagePath }, HttpStatus.Ok, running);
    assert.notEqual(firstPage.nextCursor, null);
    const secondPage = await sendExpecting(
      {
        method: HttpMethod.Get,
        path: `${pagePath}${LIBRARY_SUITE.AfterQueryPrefix}${encodeURIComponent(firstPage.nextCursor)}`,
      },
      HttpStatus.Ok,
      running,
    );
    const pagedIds = [...firstPage.items, ...secondPage.items].map((item) => item.id);
    assert.deepEqual(pagedIds.sort(), [cast.id, player.id].sort());
  });

  it('uploads, serves, revalidates and deletes an avatar', async () => {
    const { id } = await createCharacter();
    const bytes = avatarBytes();

    const uploaded = await sendExpecting(
      { method: HttpMethod.Put, path: avatarPath(id), body: avatarUploadBody() },
      HttpStatus.Ok,
    );
    const { avatarUpdatedAt } = uploaded.characterTemplate;

    const read = await shared.fetchResponse({ method: HttpMethod.Get, path: avatarPath(id) });
    assert.equal(read.status, HttpStatus.Ok);
    assert.deepEqual(Buffer.from(await read.arrayBuffer()), bytes);
    assert.equal(read.headers.get(RouteTestServer.Sample.ContentTypeHeader), LIBRARY_SUITE.PngMime);
    assert.equal(read.headers.get(LIBRARY_SUITE.ContentLengthHeader), String(bytes.length));
    assert.equal(read.headers.get(LIBRARY_SUITE.CacheControlHeader), LIBRARY_SUITE.NoStore);
    RouteTestServer.assertSecurityHeaders(read.headers);
    const etag = read.headers.get(LIBRARY_SUITE.ETagHeader);
    assert.notEqual(etag, null);

    const versioned = await shared.fetchResponse({
      method: HttpMethod.Get,
      path: `${avatarPath(id)}${LIBRARY_SUITE.VersionQueryPrefix}${encodeURIComponent(avatarUpdatedAt)}`,
    });
    assert.equal(versioned.status, HttpStatus.Ok);
    assert.deepEqual(Buffer.from(await versioned.arrayBuffer()), bytes);
    assert.equal(versioned.headers.get(LIBRARY_SUITE.CacheControlHeader), LIBRARY_SUITE.Immutable);
    RouteTestServer.assertSecurityHeaders(versioned.headers, [LIBRARY_SUITE.CacheControlHeader]);

    const revalidated = await shared.fetchResponse({
      method: HttpMethod.Get,
      path: avatarPath(id),
      headers: { [LIBRARY_SUITE.IfNoneMatchHeader]: etag },
    });
    assert.equal(revalidated.status, HttpStatus.NotModified);
    assert.equal((await revalidated.arrayBuffer()).byteLength, RouteTestServer.Sample.Zero);
    assert.equal(revalidated.headers.get(LIBRARY_SUITE.ETagHeader), etag);
    RouteTestServer.assertSecurityHeaders(revalidated.headers);

    await sendExpecting({ method: HttpMethod.Delete, path: avatarPath(id) }, HttpStatus.Ok);
    await shared.assertErrorAnswer(
      { method: HttpMethod.Get, path: avatarPath(id) },
      HttpStatus.NotFound,
      `${LIBRARY_SUITE.AvatarNotFoundPrefix}${id}`,
    );
  });

  it('generates an avatar in the llm bucket with no campaign', async (testContext) => {
    const recordedOptions = [];
    const running = await startOwnServer(testContext, { client: imageClient(recordedOptions) });
    const { id } = await createCharacter({}, running);
    const { buckets } = running.rateLimiter;

    const beforeGenerate = buckets.length;
    const generated = await sendExpecting(
      {
        method: HttpMethod.Post,
        path: generatePath(id),
        body: JSON.stringify({ model: LIBRARY_SUITE.ImageModel, prompt: LIBRARY_SUITE.GeneratePrompt }),
      },
      HttpStatus.Ok,
      running,
    );
    assert.deepEqual(buckets.slice(beforeGenerate), [RouteBucket.Llm]);
    assert.deepEqual(generated, {
      mimeType: LIBRARY_SUITE.PngMime,
      dataBase64: LIBRARY_SUITE.GeneratedData,
      model: LIBRARY_SUITE.ImageModel,
      prompt: LIBRARY_SUITE.GeneratePrompt,
      usage: LIBRARY_SUITE.GeneratedUsage,
    });
    assert.equal(recordedOptions.length, RouteTestServer.Sample.One);
    const [options] = recordedOptions;
    assert.equal(options.campaignId, null);
    assert.equal(options.logContext.characterName, LIBRARY_SUITE.CharacterName);
    assert.equal(options.logContext.campaignTitle, null);

    const beforeRead = buckets.length;
    await sendExpecting({ method: HttpMethod.Get, path: characterPath(id) }, HttpStatus.Ok, running);
    assert.deepEqual(buckets.slice(beforeRead), [RouteBucket.Api]);
  });

  it('answers not found with the id on every item route', async () => {
    const id = LIBRARY_SUITE.BogusId;
    const worldRequests = [
      { method: HttpMethod.Get, path: worldPath(id) },
      { method: HttpMethod.Patch, path: worldPath(id), body: RouteTestServer.Sample.EmptyObjectBody },
      { method: HttpMethod.Delete, path: worldPath(id) },
      { method: HttpMethod.Post, path: worldDuplicatePath(id) },
      { method: HttpMethod.Post, path: previewPath(id) },
    ];
    const characterRequests = [
      { method: HttpMethod.Get, path: characterPath(id) },
      { method: HttpMethod.Patch, path: characterPath(id), body: RouteTestServer.Sample.EmptyObjectBody },
      { method: HttpMethod.Delete, path: characterPath(id) },
      { method: HttpMethod.Post, path: characterDuplicatePath(id) },
      { method: HttpMethod.Get, path: avatarPath(id) },
      { method: HttpMethod.Put, path: avatarPath(id), body: avatarUploadBody() },
      { method: HttpMethod.Delete, path: avatarPath(id) },
      { method: HttpMethod.Post, path: generatePath(id), body: RouteTestServer.Sample.EmptyObjectBody },
    ];
    const groups = [
      [worldRequests, LIBRARY_SUITE.WorldNotFoundPrefix],
      [characterRequests, LIBRARY_SUITE.CharacterNotFoundPrefix],
    ];
    for (const [requests, prefix] of groups) {
      for (const request of requests) {
        await shared.assertErrorAnswer(request, HttpStatus.NotFound, `${prefix}${id}`);
      }
    }
  });

  it('checks the world patch keys first and the avatar template before the body', async () => {
    await shared.assertErrorAnswer(
      { method: HttpMethod.Patch, path: worldPath(LIBRARY_SUITE.BogusId), body: RouteTestServer.Sample.UnknownKeyBody },
      HttpStatus.BadRequest,
      unknownKeyMessage(LIBRARY_SUITE.Label.WorldTemplate),
    );
    const avatarRequests = [
      { method: HttpMethod.Put, path: avatarPath(LIBRARY_SUITE.BogusId), body: RouteTestServer.Sample.MalformedBody },
      { method: HttpMethod.Post, path: generatePath(LIBRARY_SUITE.BogusId), body: RouteTestServer.Sample.MalformedBody },
    ];
    for (const request of avatarRequests) {
      await shared.assertErrorAnswer(
        request,
        HttpStatus.NotFound,
        `${LIBRARY_SUITE.CharacterNotFoundPrefix}${LIBRARY_SUITE.BogusId}`,
      );
    }
  });

  it('reads world create bodies whatever the content type and rejects bad ones', async () => {
    const body = JSON.stringify({ name: LIBRARY_SUITE.WorldName });
    for (const contentType of [undefined, RouteTestServer.Sample.TextMime]) {
      await sendExpecting(
        { method: HttpMethod.Post, path: LIBRARY_SUITE.WorldsPath, body, contentType },
        HttpStatus.Created,
      );
    }
    const rejected = [
      [RouteTestServer.Sample.MalformedBody, RouteTestServer.Text.Malformed],
      [RouteTestServer.Sample.ArrayBody, RouteTestServer.Text.NotObject],
      [RouteTestServer.Sample.EmptyBody, RouteTestServer.Text.EmptyBody],
    ];
    for (const [rejectedBody, message] of rejected) {
      await shared.assertErrorAnswer(
        { method: HttpMethod.Post, path: LIBRARY_SUITE.WorldsPath, body: rejectedBody },
        HttpStatus.BadRequest,
        message,
      );
    }
  });

  it('accepts an empty body where it is optional', async () => {
    const world = await createWorld();
    const character = await createCharacter();
    const accepted = [
      [LIBRARY_SUITE.RestoreStartersPath, HttpStatus.Ok],
      [worldDuplicatePath(world.id), HttpStatus.Created],
      [characterDuplicatePath(character.id), HttpStatus.Created],
      [previewPath(world.id), HttpStatus.Ok],
    ];
    for (const [requestPath, status] of accepted) {
      await sendExpecting({ method: HttpMethod.Post, path: requestPath, body: RouteTestServer.Sample.EmptyBody }, status);
    }
  });

  it('closes the connection on a body past each limit', async () => {
    const { id } = await createCharacter();
    const limited = [
      [HttpMethod.Post, LIBRARY_SUITE.WorldsPath, LIBRARY_SUITE.WorldBodyLimitBytes],
      [HttpMethod.Patch, worldPath(LIBRARY_SUITE.BogusId), LIBRARY_SUITE.WorldBodyLimitBytes],
      [HttpMethod.Post, LIBRARY_SUITE.CharactersPath, Security.MaxBodyBytes],
      [HttpMethod.Post, worldDuplicatePath(LIBRARY_SUITE.BogusId), Security.MaxBodyBytes],
      [HttpMethod.Put, avatarPath(id), LIBRARY_SUITE.AvatarBodyLimitBytes],
    ];
    for (const [method, requestPath, limitBytes] of limited) {
      await shared.assertPastLimitCloses(method, requestPath, limitBytes);
    }
  });

  it('rejects unknown body keys on every route that reads a body', async () => {
    const { id } = await createCharacter();
    const { BogusId, Label } = LIBRARY_SUITE;
    const rejected = [
      [HttpMethod.Post, LIBRARY_SUITE.WorldsPath, Label.WorldTemplate],
      [HttpMethod.Patch, worldPath(BogusId), Label.WorldTemplate],
      [HttpMethod.Post, LIBRARY_SUITE.RestoreStartersPath, Label.WorldTemplateRestore],
      [HttpMethod.Post, worldDuplicatePath(BogusId), Label.WorldTemplateDuplicate],
      [HttpMethod.Post, previewPath(BogusId), Label.WorldTemplatePreview],
      [HttpMethod.Post, LIBRARY_SUITE.CharactersPath, Label.CharacterTemplate],
      [HttpMethod.Patch, characterPath(BogusId), Label.CharacterTemplate],
      [HttpMethod.Post, characterDuplicatePath(BogusId), Label.CharacterTemplateDuplicate],
      [HttpMethod.Put, avatarPath(id), Label.Avatar],
      [HttpMethod.Post, generatePath(id), Label.Avatar],
    ];
    for (const [method, requestPath, label] of rejected) {
      await shared.assertErrorAnswer(
        { method, path: requestPath, body: RouteTestServer.Sample.UnknownKeyBody },
        HttpStatus.BadRequest,
        unknownKeyMessage(label),
      );
    }
  });

  it('validates the list query on both lists', async () => {
    const rejected = [
      [RouteTestServer.Sample.ZeroLimitQuery, RouteTestServer.Text.Limit],
      [RouteTestServer.Sample.EmptyCursorQuery, RouteTestServer.Text.Cursor],
    ];
    for (const listPath of [LIBRARY_SUITE.WorldsPath, LIBRARY_SUITE.CharactersPath]) {
      for (const [query, message] of rejected) {
        await shared.assertErrorAnswer(
          { method: HttpMethod.Get, path: `${listPath}${query}` },
          HttpStatus.BadRequest,
          message,
        );
      }
    }
  });

  it('decodes encoded ids on the item routes', async () => {
    for (const [encodedId, decodedId] of RouteTestServer.EncodedIdCases) {
      const cases = [
        [worldPath(encodedId), LIBRARY_SUITE.WorldNotFoundPrefix],
        [characterPath(encodedId), LIBRARY_SUITE.CharacterNotFoundPrefix],
      ];
      for (const [requestPath, prefix] of cases) {
        await shared.assertErrorAnswer(
          { method: HttpMethod.Get, path: requestPath },
          HttpStatus.NotFound,
          `${prefix}${decodedId}`,
        );
      }
    }
  });

  it('redacts and logs a failing handler once', async (testContext) => {
    const { store } = shared.server;
    testContext.mock.method(store, store.listWorldTemplates.name, () => {
      throw new Error(`${RouteTestServer.Sample.ListFailurePrefix}${LIBRARY_SUITE.EnvApiKey}`);
    });
    shared.clearLog();
    await shared.assertErrorAnswer(
      { method: HttpMethod.Get, path: `${LIBRARY_SUITE.WorldsPath}${RouteTestServer.Sample.FailingListQuery}` },
      HttpStatus.ServerError,
      `${RouteTestServer.Sample.ListFailurePrefix}${RouteTestServer.Text.Redacted}`,
    );
    shared.assertSingleHttpError({
      method: HttpMethod.Get,
      path: LIBRARY_SUITE.WorldsPath,
      statusCode: HttpStatus.ServerError,
    });
  });

  it('answers and logs once when the avatar writer fails', async (testContext) => {
    const { id } = await createCharacter();
    const { store } = shared.server;
    testContext.mock.method(store, store.getCharacterTemplateAvatar.name, () => ({
      mimeType: LIBRARY_SUITE.PngMime,
      updatedAt: LIBRARY_SUITE.AvatarUpdatedAt,
      /**
       * @returns {never}
       * @throws {Error}
       */
      get imageBlob() {
        throw new Error(LIBRARY_SUITE.AvatarWriteFailureMessage);
      },
    }));
    shared.clearLog();
    await shared.assertErrorAnswer(
      { method: HttpMethod.Get, path: avatarPath(id) },
      HttpStatus.ServerError,
      LIBRARY_SUITE.AvatarWriteFailureMessage,
    );
    shared.assertSingleHttpError({
      method: HttpMethod.Get,
      path: avatarPath(id),
      statusCode: HttpStatus.ServerError,
    });
  });

  it('answers 405 with the security headers to a wrong method on each path', async () => {
    const id = LIBRARY_SUITE.BogusId;
    const wrong = [
      [HttpMethod.Put, LIBRARY_SUITE.WorldsPath],
      [HttpMethod.Get, LIBRARY_SUITE.RestoreStartersPath],
      [HttpMethod.Post, worldPath(id)],
      [HttpMethod.Get, worldDuplicatePath(id)],
      [HttpMethod.Get, previewPath(id)],
      [HttpMethod.Delete, LIBRARY_SUITE.CharactersPath],
      [HttpMethod.Put, characterPath(id)],
      [HttpMethod.Get, characterDuplicatePath(id)],
      [HttpMethod.Post, avatarPath(id)],
      [HttpMethod.Get, generatePath(id)],
    ];
    for (const [method, requestPath] of wrong) {
      const headers = await shared.assertErrorAnswer(
        { method, path: requestPath },
        HttpStatus.MethodNotAllowed,
        RouteTestServer.Text.MethodNotAllowed,
      );
      RouteTestServer.assertSecurityHeaders(headers);
    }
  });

  it('rejects bad constructor arguments', () => {
    const avatarResponder = Object.freeze({});
    OptionsContract.assertRejectsBadOptions((options) => new HttpServices(options), { avatarResponder });
    assert.equal(new HttpServices({ avatarResponder }).avatarResponder, avatarResponder);
    assert.doesNotThrow(() => new LibraryRoutes(new HttpServices({ avatarResponder })));
    RouteTestServer.assertRequiresServices((services) => new LibraryRoutes(services));
  });
});
