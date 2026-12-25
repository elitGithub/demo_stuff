import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { HttpServices } from '../src/http/HttpServices.mjs';
import { Security } from '../src/http/Security.mjs';
import { HttpMethod } from '../src/http/enums/HttpMethod.mjs';
import { HttpStatus } from '../src/http/enums/HttpStatus.mjs';
import { BuilderDraftRoutes } from '../src/http/routes/BuilderDraftRoutes.mjs';
import { OptionsContract } from './support/OptionsContract.mjs';
import { RouteTestServer } from './support/RouteTestServer.mjs';

const ROUTES_SUITE = Object.freeze({
  CollectionPath: '/api/builder/drafts',
  BogusId: 'missing-draft-id',
  ValidBody: '{"title":"Routed draft"}',
  PatchedTitle: 'Routed draft revised',
  DraftLabel: 'builderDraft',
  DuplicateLabel: 'builderDraftDuplicate',
  DraftNotFoundPrefix: 'Builder draft not found: ',
  BodyLimitBytes: 1024 * 1024,
  TempPrefix: 'worlds-routes-builder-test-',
  EnvApiKey: 'sk-routes-builder-env-secret',
});

let shared = null;

/**
 * @param {string} draftId
 * @returns {string}
 */
function itemPath(draftId) {
  return `${ROUTES_SUITE.CollectionPath}/${draftId}`;
}

/**
 * @param {string} draftId
 * @returns {string}
 */
function duplicatePath(draftId) {
  return `${itemPath(draftId)}${RouteTestServer.Sample.DuplicateSuffix}`;
}

/**
 * @param {string} requestPath
 * @param {number} limitBytes
 * @returns {Promise<void>}
 * @throws {Error}
 */
async function assertAtLimitAccepted(requestPath, limitBytes) {
  const body = RouteTestServer.paddedBody(limitBytes);
  const answer = await shared.send({ method: HttpMethod.Post, path: requestPath, body });
  assert.notEqual(answer.status, HttpStatus.PayloadTooLarge, requestPath);
}

describe('Builder draft routes on Fastify', () => {
  before(async () => {
    shared = await RouteTestServer.start({ tempPrefix: ROUTES_SUITE.TempPrefix, envApiKey: ROUTES_SUITE.EnvApiKey });
  });

  after(async () => {
    if (shared !== null) {
      await shared.stop();
    }
  });

  it('reads create bodies whatever the content type', async () => {
    const accepted = [
      { body: ROUTES_SUITE.ValidBody },
      { body: ROUTES_SUITE.ValidBody, contentType: RouteTestServer.Sample.TextMime },
      { body: RouteTestServer.Sample.EmptyBody },
    ];
    for (const options of accepted) {
      await shared.sendExpecting(
        { method: HttpMethod.Post, path: ROUTES_SUITE.CollectionPath, ...options },
        HttpStatus.Created,
      );
    }
  });

  it('rejects malformed and non-object create bodies', async () => {
    const rejected = [
      [RouteTestServer.Sample.MalformedBody, RouteTestServer.Text.Malformed],
      [RouteTestServer.Sample.ArrayBody, RouteTestServer.Text.NotObject],
    ];
    for (const [body, message] of rejected) {
      await shared.assertErrorAnswer(
        { method: HttpMethod.Post, path: ROUTES_SUITE.CollectionPath, body, contentType: RouteTestServer.Sample.JsonMime },
        HttpStatus.BadRequest,
        message,
      );
    }
  });

  it('holds the create body to the limit and closes the connection past it', async () => {
    await assertAtLimitAccepted(ROUTES_SUITE.CollectionPath, ROUTES_SUITE.BodyLimitBytes);
    await shared.assertPastLimitCloses(HttpMethod.Post, ROUTES_SUITE.CollectionPath, ROUTES_SUITE.BodyLimitBytes);
  });

  it('holds the patch body to the limit and closes the connection past it', async () => {
    await shared.assertPastLimitCloses(HttpMethod.Patch, itemPath(ROUTES_SUITE.BogusId), ROUTES_SUITE.BodyLimitBytes);
  });

  it('holds the duplicate body to the default limit and closes the connection past it', async () => {
    const requestPath = duplicatePath(ROUTES_SUITE.BogusId);
    await assertAtLimitAccepted(requestPath, Security.MaxBodyBytes);
    await shared.assertPastLimitCloses(HttpMethod.Post, requestPath, Security.MaxBodyBytes);
  });

  it('rejects an empty patch body', async () => {
    await shared.assertErrorAnswer(
      { method: HttpMethod.Patch, path: itemPath(ROUTES_SUITE.BogusId), body: RouteTestServer.Sample.EmptyBody },
      HttpStatus.BadRequest,
      RouteTestServer.Text.EmptyBody,
    );
  });

  it('rejects unknown body keys on create and duplicate', async () => {
    const rejected = [
      [ROUTES_SUITE.CollectionPath, ROUTES_SUITE.DraftLabel],
      [duplicatePath(ROUTES_SUITE.BogusId), ROUTES_SUITE.DuplicateLabel],
    ];
    for (const [requestPath, label] of rejected) {
      await shared.assertRejectsUnknownKey(HttpMethod.Post, requestPath, label);
    }
  });

  it('creates, reads, lists, patches, duplicates and deletes a draft', async () => {
    const created = await shared.sendExpecting(
      { method: HttpMethod.Post, path: ROUTES_SUITE.CollectionPath, body: ROUTES_SUITE.ValidBody },
      HttpStatus.Created,
    );
    const { id } = created.draft;

    const read = await shared.readOk(itemPath(id));
    assert.deepEqual(read, created);

    const listed = await shared.readOk(ROUTES_SUITE.CollectionPath);
    assert.ok(listed.items.some((item) => item.id === id));

    const patched = await shared.patchItem(itemPath(id), { title: ROUTES_SUITE.PatchedTitle });
    assert.equal(patched.draft.title, ROUTES_SUITE.PatchedTitle);

    const duplicated = await shared.sendExpecting(
      { method: HttpMethod.Post, path: duplicatePath(id) },
      HttpStatus.Created,
    );
    assert.notEqual(duplicated.draft.id, id);

    await shared.assertDeleted(itemPath(id), id);

    await shared.assertErrorAnswer(
      { method: HttpMethod.Get, path: itemPath(id) },
      HttpStatus.NotFound,
      `${ROUTES_SUITE.DraftNotFoundPrefix}${id}`,
    );
  });

  it('validates the list query', async () => {
    await shared.assertRejectsBadListQuery(ROUTES_SUITE.CollectionPath);
  });

  it('decodes encoded ids on every item route', async () => {
    for (const [encodedId, decodedId] of RouteTestServer.EncodedIdCases) {
      const requests = [
        { method: HttpMethod.Patch, path: itemPath(encodedId), body: ROUTES_SUITE.ValidBody },
        { method: HttpMethod.Delete, path: itemPath(encodedId) },
        { method: HttpMethod.Post, path: duplicatePath(encodedId) },
      ];
      for (const options of requests) {
        await shared.assertErrorAnswer(options, HttpStatus.NotFound, `${ROUTES_SUITE.DraftNotFoundPrefix}${decodedId}`);
      }
    }
  });

  it('redacts and logs a failing handler once', async (testContext) => {
    await shared.assertRedactedListFailure(
      testContext,
      shared.server.store.listBuilderDrafts.name,
      ROUTES_SUITE.CollectionPath,
    );
  });

  it('answers 405 with the security headers to a wrong method', async () => {
    const paths = [ROUTES_SUITE.CollectionPath, itemPath(ROUTES_SUITE.BogusId), duplicatePath(ROUTES_SUITE.BogusId)];
    for (const requestPath of paths) {
      await shared.assertMethodNotAllowed(HttpMethod.Put, requestPath, RouteTestServer.Sample.EmptyObjectBody);
    }
  });

  it('rejects bad constructor arguments', () => {
    OptionsContract.assertRejectsBadOptions((options) => new HttpServices(options), { store: shared.server.store });
    assert.doesNotThrow(() => new BuilderDraftRoutes(new HttpServices({ store: shared.server.store })));
    RouteTestServer.assertRequiresServices((services) => new BuilderDraftRoutes(services));
  });
});
