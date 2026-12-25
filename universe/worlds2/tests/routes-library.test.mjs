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
  BogusId: 'missing-template-id',
  WorldName: 'Routed Coast',
  WorldNameUpdated: 'Routed Coast Revised',
  CharacterName: 'Vessa',
  CharacterLabel: 'Routed cast card',
  CharacterLabelUpdated: 'Routed cast card revised',
  PlayerName: 'Orlen',
  PlayerLabel: 'Routed player persona',
  RolePadding: '  ',
  RoleQueryPrefix: '?limit=50&role=',
  ListAllQuery: '?limit=50',
  WorldBodyLimitBytes: 768 * 1024,
  Label: Object.freeze({
    WorldTemplate: 'worldTemplate',
    WorldTemplateRestore: 'worldTemplateRestore',
    WorldTemplateDuplicate: 'worldTemplateDuplicate',
    WorldTemplatePreview: 'worldTemplatePreview',
    CharacterTemplate: 'characterTemplate',
    CharacterTemplateDuplicate: 'characterTemplateDuplicate',
  }),
  WorldNotFoundPrefix: 'World template not found: ',
  CharacterNotFoundPrefix: 'Character template not found: ',
  AvatarNotFoundPrefix: 'Avatar not found for character template: ',
  AvatarWriteFailureMessage: 'Avatar bytes could not be read.',
  AvatarUpdatedAt: '2026-12-25T00:00:00.000Z',
  CreateOnlyKey: 'builtinKey',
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
  return `${characterPath(templateId)}${RouteTestServer.Sample.AvatarSuffix}`;
}

/**
 * @param {string} templateId
 * @returns {string}
 */
function generatePath(templateId) {
  return `${avatarPath(templateId)}${RouteTestServer.Sample.GenerateSuffix}`;
}

/**
 * @returns {Promise<object>}
 * @throws {Error}
 */
async function createWorld() {
  const body = await shared.createItem(LIBRARY_SUITE.WorldsPath, { name: LIBRARY_SUITE.WorldName });
  return body.template;
}

/**
 * @param {{role?: string, label?: string, name?: string}} [fields]
 * @param {RouteTestServer} [target]
 * @returns {Promise<object>}
 * @throws {Error}
 */
async function createCharacter(fields = {}, target = shared) {
  const body = await target.createItem(LIBRARY_SUITE.CharactersPath, {
    role: CharacterTemplateRole.Cast,
    label: LIBRARY_SUITE.CharacterLabel,
    name: LIBRARY_SUITE.CharacterName,
    ...fields,
  });
  return body.characterTemplate;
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

    const read = await shared.readOk(worldPath(id));
    assert.equal(read.template.name, LIBRARY_SUITE.WorldName);

    const listed = await shared.readOk(`${LIBRARY_SUITE.WorldsPath}${LIBRARY_SUITE.ListAllQuery}`);
    assert.ok(listed.items.some((item) => item.id === id));

    const patched = await shared.patchItem(worldPath(id), { name: LIBRARY_SUITE.WorldNameUpdated });
    assert.equal(patched.template.name, LIBRARY_SUITE.WorldNameUpdated);
    await shared.assertRejectsUnknownKey(
      HttpMethod.Patch,
      worldPath(id),
      LIBRARY_SUITE.Label.WorldTemplate,
      LIBRARY_SUITE.CreateOnlyKey,
    );

    const duplicated = await shared.sendExpecting(
      { method: HttpMethod.Post, path: worldDuplicatePath(id) },
      HttpStatus.Created,
    );
    assert.notEqual(duplicated.template.id, id);

    const previewed = await shared.sendExpecting({ method: HttpMethod.Post, path: previewPath(id) }, HttpStatus.Ok);
    assert.notEqual(previewed.resolved, undefined);

    await shared.assertDeleted(worldPath(id), id);

    await shared.assertErrorAnswer(
      { method: HttpMethod.Get, path: worldPath(id) },
      HttpStatus.NotFound,
      `${LIBRARY_SUITE.WorldNotFoundPrefix}${id}`,
    );
  });

  it('restores the starters and does not read the restore path as a template', async (testContext) => {
    const { store } = shared.server;
    const restore = testContext.mock.method(store, store.restoreStarterWorldTemplates.name);

    const answer = await shared.sendExpecting(
      { method: HttpMethod.Post, path: LIBRARY_SUITE.RestoreStartersPath, body: RouteTestServer.Sample.EmptyBody },
      HttpStatus.Ok,
    );

    const [call] = restore.mock.calls;
    assert.deepEqual(answer, call.result);
    await shared.assertMethodNotAllowed(HttpMethod.Get, LIBRARY_SUITE.RestoreStartersPath);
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

    const read = await shared.readOk(characterPath(id));
    assert.equal(read.characterTemplate.name, LIBRARY_SUITE.CharacterName);

    const listed = await shared.readOk(`${LIBRARY_SUITE.CharactersPath}${LIBRARY_SUITE.ListAllQuery}`);
    assert.ok(listed.items.some((item) => item.id === id));

    const patched = await shared.patchItem(characterPath(id), { label: LIBRARY_SUITE.CharacterLabelUpdated });
    assert.equal(patched.characterTemplate.label, LIBRARY_SUITE.CharacterLabelUpdated);
    const emptyBodied = [
      [HttpMethod.Post, LIBRARY_SUITE.CharactersPath],
      [HttpMethod.Patch, characterPath(id)],
    ];
    for (const [method, requestPath] of emptyBodied) {
      await shared.assertRejectsEmptyBody(method, requestPath);
    }

    const duplicated = await shared.sendExpecting(
      { method: HttpMethod.Post, path: characterDuplicatePath(id) },
      HttpStatus.Created,
    );
    assert.notEqual(duplicated.characterTemplate.id, id);

    await shared.assertDeleted(characterPath(id), id);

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

    const filtered = await running.readOk(`${rolePath}${padded}`);
    assert.ok(filtered.items.some((item) => item.id === cast.id));
    assert.ok(filtered.items.every((item) => item.role === CharacterTemplateRole.Cast));

    const unfiltered = await running.readOk(`${rolePath}${encodeURIComponent(LIBRARY_SUITE.RolePadding)}`);
    for (const { id } of [cast, player]) {
      assert.ok(unfiltered.items.some((item) => item.id === id));
    }

    const searched = await running.readOk(
      `${LIBRARY_SUITE.CharactersPath}${RouteTestServer.Sample.QueryPrefix}${LIBRARY_SUITE.PlayerName}`,
    );
    assert.deepEqual(RouteTestServer.listedIds(searched), [player.id]);

    const { ids: pagedIds } = await running.readTwoPageIds(LIBRARY_SUITE.CharactersPath);
    assert.deepEqual(pagedIds.sort(), [cast.id, player.id].sort());
  });

  it('uploads, serves, revalidates and deletes an avatar', async () => {
    const { id } = await createCharacter();

    const uploaded = await shared.sendExpecting(
      { method: HttpMethod.Put, path: avatarPath(id), body: RouteTestServer.avatarUploadBody() },
      HttpStatus.Ok,
    );
    await shared.assertServesAvatar(avatarPath(id), uploaded.characterTemplate.avatarUpdatedAt);

    await shared.sendExpecting({ method: HttpMethod.Delete, path: avatarPath(id) }, HttpStatus.Ok);
    await shared.assertErrorAnswer(
      { method: HttpMethod.Get, path: avatarPath(id) },
      HttpStatus.NotFound,
      `${LIBRARY_SUITE.AvatarNotFoundPrefix}${id}`,
    );
  });

  it('generates an avatar in the llm bucket with no campaign', async (testContext) => {
    const recordedOptions = [];
    const running = await startOwnServer(testContext, { client: RouteTestServer.imageClient(recordedOptions) });
    const { id } = await createCharacter({}, running);
    const { buckets } = running.rateLimiter;

    const options = await running.assertGeneratesAvatar(generatePath(id), recordedOptions);
    assert.equal(options.campaignId, null);
    assert.equal(options.logContext.characterName, LIBRARY_SUITE.CharacterName);
    assert.equal(options.logContext.campaignTitle, null);

    const beforeRead = buckets.length;
    await running.readOk(characterPath(id));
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
      { method: HttpMethod.Put, path: avatarPath(id), body: RouteTestServer.avatarUploadBody() },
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
    await shared.assertRejectsUnknownKey(
      HttpMethod.Patch,
      worldPath(LIBRARY_SUITE.BogusId),
      LIBRARY_SUITE.Label.WorldTemplate,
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
    await shared.assertCreatesWithoutJsonType(LIBRARY_SUITE.WorldsPath, body);
    await shared.assertRejectsBadBodies(HttpMethod.Post, LIBRARY_SUITE.WorldsPath);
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
      await shared.sendExpecting(
        { method: HttpMethod.Post, path: requestPath, body: RouteTestServer.Sample.EmptyBody },
        status,
      );
    }
  });

  it('closes the connection on a body past each limit', async () => {
    const { id } = await createCharacter();
    const limited = [
      [HttpMethod.Post, LIBRARY_SUITE.WorldsPath, LIBRARY_SUITE.WorldBodyLimitBytes],
      [HttpMethod.Patch, worldPath(LIBRARY_SUITE.BogusId), LIBRARY_SUITE.WorldBodyLimitBytes],
      [HttpMethod.Post, LIBRARY_SUITE.CharactersPath, Security.MaxBodyBytes],
      [HttpMethod.Post, worldDuplicatePath(LIBRARY_SUITE.BogusId), Security.MaxBodyBytes],
      [HttpMethod.Put, avatarPath(id), RouteTestServer.Sample.AvatarBodyLimitBytes],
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
      [HttpMethod.Put, avatarPath(id), RouteTestServer.Sample.AvatarLabel],
      [HttpMethod.Post, generatePath(id), RouteTestServer.Sample.AvatarLabel],
    ];
    for (const [method, requestPath, label] of rejected) {
      await shared.assertRejectsUnknownKey(method, requestPath, label);
    }
  });

  it('validates the list query on both lists', async () => {
    for (const listPath of [LIBRARY_SUITE.WorldsPath, LIBRARY_SUITE.CharactersPath]) {
      await shared.assertRejectsBadListQuery(listPath);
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
    await shared.assertRedactedListFailure(
      testContext,
      shared.server.store.listWorldTemplates.name,
      LIBRARY_SUITE.WorldsPath,
    );
  });

  it('answers and logs once when the avatar writer fails', async (testContext) => {
    const { id } = await createCharacter();
    const { store } = shared.server;
    testContext.mock.method(store, store.getCharacterTemplateAvatar.name, () => ({
      mimeType: RouteTestServer.Sample.PngMime,
      updatedAt: LIBRARY_SUITE.AvatarUpdatedAt,
      /**
       * @returns {never}
       * @throws {Error}
       */
      get imageBlob() {
        throw new Error(LIBRARY_SUITE.AvatarWriteFailureMessage);
      },
    }));
    await shared.assertLoggedServerError(
      { method: HttpMethod.Get, path: avatarPath(id) },
      LIBRARY_SUITE.AvatarWriteFailureMessage,
    );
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
      await shared.assertMethodNotAllowed(method, requestPath);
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
