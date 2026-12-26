import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { SceneImageService } from '../src/engine/SceneImageService.mjs';
import { AvatarResponder } from '../src/http/AvatarResponder.mjs';
import { CampaignGate } from '../src/http/CampaignGate.mjs';
import { Security } from '../src/http/Security.mjs';
import { HttpMethod } from '../src/http/enums/HttpMethod.mjs';
import { HttpStatus } from '../src/http/enums/HttpStatus.mjs';
import { RouteBucket } from '../src/http/enums/RouteBucket.mjs';
import { SceneImageRoutes } from '../src/http/routes/SceneImageRoutes.mjs';
import { RouteTestServer } from './support/RouteTestServer.mjs';

const SCENE_SUITE = Object.freeze({
  Segment: Object.freeze({
    SceneImages: 'scene-images',
    Draft: 'draft',
    Render: 'render',
    File: 'file',
  }),
  CampaignTitle: 'Scene image routes campaign',
  BogusId: 'missing-scene-image-id',
  Prompt: 'A lamp on a wet stone quay.',
  RevisedPrompt: 'A lamp on a dry stone quay.',
  Model: 'fake/scene-image',
  ETagPrefix: '"scene-image-',
  ETagHeader: 'ETag',
  CreateLimitBytes: 800 * 1024,
  CreateOnlyKey: 'turnId',
  ListLimit: 50,
  DraftFields: Object.freeze({
    userFocus: 'The lamp.',
    safeFraming: true,
    stylePreset: 'dark_oil',
    customStyle: 'Deep charcoal.',
    aspectRatio: '16:9',
    promptModelOverride: 'fake/prompt',
  }),
  RenderFields: Object.freeze({
    prompt: 'A lamp.',
    stylePreset: 'painterly_fantasy',
    customStyle: 'Warm amber.',
    aspectRatio: '4:3',
    imageModel: 'fake/render',
    referenceCharacterIds: Object.freeze(['first-reference']),
    previousSceneImageId: 'earlier-image',
  }),
  DraftAnswer: Object.freeze({ scenePrompt: 'Drafted.' }),
  RenderAnswer: Object.freeze({ mimeType: 'image/png' }),
  RefusalPrefix: 'Blocked by the provider for ',
  FailurePrefix: 'Image provider failed for ',
  Label: Object.freeze({
    Draft: 'sceneImageDraft',
    Render: 'sceneImageRender',
    Create: 'sceneImage',
    Update: 'sceneImageUpdate',
  }),
  Messages: Object.freeze({
    Unavailable: 'Scene image service is not available.',
    InvalidBeforeId: 'beforeId must be a non-empty string.',
    SceneNumber: 'sceneNumber must be an integer between 1 and 9007199254740991.',
    UnknownParamPrefix: 'Unsupported scene images query parameter: ',
    NotFoundPrefix: 'Scene image not found: ',
  }),
  Query: Object.freeze({
    Unknown: '?extra=1',
    UnknownAndBadLimit: '?limit=0&extra=1',
    Cursor: '?after=abc',
    BlankBeforeId: '?beforeId=%20',
    ZeroSceneNumber: '?sceneNumber=0',
    BadLimitAndBlankBeforeId: '?limit=0&beforeId=',
    BlankBeforeIdAndBadScene: '?beforeId=&sceneNumber=0',
    Valid: '?limit=50',
    PagePrefix: '?limit=1&sceneNumber=1&beforeId=%20',
    PageSuffix: '%20',
  }),
  UnknownParamName: 'extra',
  CursorParamName: 'after',
  UnprocessableLabel: 'Unprocessable Entity',
  TempPrefix: 'worlds-routes-scene-image-test-',
  EnvApiKey: 'sk-routes-scene-image-env-secret',
  NoApiKey: '',
});

const { collectionPath, itemPath, listedIds } = RouteTestServer;

const START_OPTIONS = Object.freeze({ tempPrefix: SCENE_SUITE.TempPrefix, envApiKey: SCENE_SUITE.EnvApiKey });

const IMAGE_FIELDS = Object.freeze({
  ...JSON.parse(RouteTestServer.avatarUploadBody()),
  prompt: SCENE_SUITE.Prompt,
  model: SCENE_SUITE.Model,
});

const REVISED_FIELDS = Object.freeze({ ...IMAGE_FIELDS, prompt: SCENE_SUITE.RevisedPrompt });

let shared = null;

/**
 * @param {string} campaignId
 * @returns {string}
 */
function listPath(campaignId) {
  return collectionPath(campaignId, SCENE_SUITE.Segment.SceneImages);
}

/**
 * @param {string} campaignId
 * @param {string} imageId
 * @returns {string}
 */
function imagePath(campaignId, imageId) {
  return itemPath(campaignId, SCENE_SUITE.Segment.SceneImages, imageId);
}

/**
 * @param {string} campaignId
 * @param {string} imageId
 * @returns {string}
 */
function filePath(campaignId, imageId) {
  return `${imagePath(campaignId, imageId)}/${SCENE_SUITE.Segment.File}`;
}

/**
 * @param {string} campaignId
 * @returns {string}
 */
function draftPath(campaignId) {
  return imagePath(campaignId, SCENE_SUITE.Segment.Draft);
}

/**
 * @param {string} campaignId
 * @returns {string}
 */
function renderPath(campaignId) {
  return imagePath(campaignId, SCENE_SUITE.Segment.Render);
}

/**
 * @param {string} imageId
 * @returns {string}
 */
function notFoundMessage(imageId) {
  return `${SCENE_SUITE.Messages.NotFoundPrefix}${imageId}`;
}

/**
 * @param {string} campaignId
 * @param {string} imageId
 * @returns {Array<{method: string, path: string, body?: string}>}
 */
function imageRequests(campaignId, imageId) {
  return [
    { method: HttpMethod.Put, path: imagePath(campaignId, imageId), body: JSON.stringify(REVISED_FIELDS) },
    { method: HttpMethod.Delete, path: imagePath(campaignId, imageId) },
    { method: HttpMethod.Get, path: filePath(campaignId, imageId) },
  ];
}

/**
 * @param {string} campaignId
 * @returns {Array<{method: string, path: string, body?: string}>}
 */
function generationRequests(campaignId) {
  return [draftPath(campaignId), renderPath(campaignId)].map(
    (path) => ({ method: HttpMethod.Post, path, body: RouteTestServer.Sample.MalformedBody }),
  );
}

/**
 * @param {RouteTestServer} running
 * @param {string} campaignId
 * @returns {Promise<object>}
 * @throws {Error}
 */
async function createImage(running, campaignId) {
  const { sceneImage } = await running.createItem(listPath(campaignId), IMAGE_FIELDS);
  return sceneImage;
}

/**
 * @param {import('node:test').TestContext} testContext
 * @param {string} methodName
 * @param {(options: object) => Promise<object>} answer
 * @returns {import('node:test').Mock<Function>}
 */
function standIn(testContext, methodName, answer) {
  return testContext.mock.method(SceneImageService.prototype, methodName, answer);
}

/**
 * @param {string} campaignId
 * @returns {Array<[string, string, object, object]>}
 */
function generationCases(campaignId) {
  const { prototype } = SceneImageService;
  return [
    [prototype.draftPrompt.name, draftPath(campaignId), SCENE_SUITE.DraftFields, SCENE_SUITE.DraftAnswer],
    [prototype.renderImage.name, renderPath(campaignId), SCENE_SUITE.RenderFields, SCENE_SUITE.RenderAnswer],
  ];
}

describe('Scene image routes on Fastify', () => {
  before(async () => {
    shared = await RouteTestServer.start(START_OPTIONS);
  });

  after(async () => {
    if (shared !== null) {
      await shared.stop();
    }
  });

  it('creates, lists, updates, serves and deletes a scene image', async () => {
    const campaignId = await shared.createCampaignId(SCENE_SUITE.CampaignTitle);

    const created = await createImage(shared, campaignId);
    assert.equal(created.prompt, SCENE_SUITE.Prompt);
    const listed = await shared.readOk(listPath(campaignId));
    assert.deepEqual(listed, RouteTestServer.asJson(shared.server.store.listSceneImages(campaignId)));
    assert.deepEqual(listedIds(listed), [created.id]);

    const { sceneImage: updated } = await shared.sendExpecting(
      { method: HttpMethod.Put, path: imagePath(campaignId, created.id), body: JSON.stringify(REVISED_FIELDS) },
      HttpStatus.Ok,
    );
    assert.equal(updated.id, created.id);
    assert.equal(updated.prompt, SCENE_SUITE.RevisedPrompt);

    const requestPath = filePath(campaignId, created.id);
    await shared.assertServesAvatar(requestPath, updated.updatedAt);
    const served = await shared.fetchResponse({ method: HttpMethod.Get, path: requestPath });
    await served.arrayBuffer();
    assert.ok(served.headers.get(SCENE_SUITE.ETagHeader).startsWith(`${SCENE_SUITE.ETagPrefix}${created.id}`));

    await shared.assertDeleted(imagePath(campaignId, created.id), created.id);
    for (const request of imageRequests(campaignId, created.id)) {
      await shared.assertErrorAnswer(request, HttpStatus.NotFound, notFoundMessage(created.id));
    }
  });

  it('hands the store the parsed list query and pages with a trimmed cursor', async (testContext) => {
    const campaignId = await shared.createCampaignId(SCENE_SUITE.CampaignTitle);
    const first = await createImage(shared, campaignId);
    const second = await createImage(shared, campaignId);
    const { store } = shared.server;
    const listing = testContext.mock.method(store, store.listSceneImages.name);

    const page = await shared.readOk(listPath(campaignId));
    const [firstListing] = listing.mock.calls;
    assert.deepEqual(firstListing.arguments, [
      campaignId,
      { limit: SCENE_SUITE.ListLimit, beforeId: null, sceneNumber: null },
    ]);
    assert.deepEqual(listedIds(page).sort(), [first.id, second.id].sort());

    const [newestId, oldestId] = listedIds(page);
    const { Query } = SCENE_SUITE;
    const next = await shared.readOk(
      `${listPath(campaignId)}${Query.PagePrefix}${encodeURIComponent(newestId)}${Query.PageSuffix}`,
    );
    assert.deepEqual(listedIds(next), [oldestId]);
    assert.deepEqual(listing.mock.calls.at(-RouteTestServer.Sample.One).arguments, [
      campaignId,
      { limit: RouteTestServer.Sample.One, beforeId: newestId, sceneNumber: RouteTestServer.Sample.One },
    ]);
  });

  it('checks the list query in order and requires the campaign last', async () => {
    const campaignId = RouteTestServer.Sample.BogusCampaignId;
    const { Query, Messages } = SCENE_SUITE;
    const unknownParam = `${Messages.UnknownParamPrefix}${SCENE_SUITE.UnknownParamName}`;

    await shared.assertRejectsQueries(listPath(campaignId), [
      [Query.Unknown, unknownParam],
      [Query.UnknownAndBadLimit, unknownParam],
      [Query.Cursor, `${Messages.UnknownParamPrefix}${SCENE_SUITE.CursorParamName}`],
      [RouteTestServer.Sample.ZeroLimitQuery, RouteTestServer.Text.Limit],
      [RouteTestServer.Sample.LimitPastMaximumQuery, RouteTestServer.Text.Limit],
      [Query.BadLimitAndBlankBeforeId, RouteTestServer.Text.Limit],
      [Query.BlankBeforeId, Messages.InvalidBeforeId],
      [Query.BlankBeforeIdAndBadScene, Messages.InvalidBeforeId],
      [Query.ZeroSceneNumber, Messages.SceneNumber],
    ]);
    await shared.assertCampaignNotFound(
      [{ method: HttpMethod.Get, path: `${listPath(campaignId)}${Query.Valid}` }],
      campaignId,
    );
  });

  it('answers a draft and a render with the service result in the llm bucket', async (testContext) => {
    const campaignId = await shared.createCampaignId(SCENE_SUITE.CampaignTitle);
    for (const [methodName, requestPath, fields, answer] of generationCases(campaignId)) {
      const generating = standIn(testContext, methodName, async () => answer);
      const { buckets } = shared.rateLimiter;
      const beforeRequest = buckets.length;

      const generated = await shared.sendExpecting(
        { method: HttpMethod.Post, path: requestPath, body: JSON.stringify(fields) },
        HttpStatus.Ok,
      );

      assert.deepEqual(generated, answer);
      assert.deepEqual(buckets.slice(beforeRequest), [RouteBucket.Llm]);
      assert.deepEqual(
        RouteTestServer.lastReceived(generating),
        RouteTestServer.asJson({ campaignId, ...fields }),
      );
    }
  });

  it('answers a provider refusal with a redacted 422 and any other failure with a logged 500', async (testContext) => {
    const campaignId = await shared.createCampaignId(SCENE_SUITE.CampaignTitle);
    for (const [methodName, requestPath, fields] of generationCases(campaignId)) {
      const request = { method: HttpMethod.Post, path: requestPath, body: JSON.stringify(fields) };
      const refusing = standIn(testContext, methodName, async () => {
        throw Object.assign(new Error(`${SCENE_SUITE.RefusalPrefix}${SCENE_SUITE.EnvApiKey}`), {
          isContentRefusal: true,
        });
      });
      shared.clearLog();

      const refused = await shared.sendExpecting(request, HttpStatus.UnprocessableEntity);

      assert.deepEqual(refused, {
        error: `${SCENE_SUITE.RefusalPrefix}${RouteTestServer.Text.Redacted}`,
        refused: true,
      });
      assert.deepEqual(shared.callsFor(RouteTestServer.Level.Error, RouteTestServer.ErrorScope), []);
      refusing.mock.restore();
      const failing = standIn(testContext, methodName, async () => {
        throw new Error(`${SCENE_SUITE.FailurePrefix}${SCENE_SUITE.EnvApiKey}`);
      });
      await shared.assertLoggedServerError(
        request,
        `${SCENE_SUITE.FailurePrefix}${RouteTestServer.Text.Redacted}`,
      );
      failing.mock.restore();
    }
  });

  it('refuses a draft and a render without an API key before the body is read', async (testContext) => {
    const running = await RouteTestServer.startForTest(testContext, {
      ...START_OPTIONS,
      envApiKey: SCENE_SUITE.NoApiKey,
    });
    const campaignId = await running.createCampaignId(SCENE_SUITE.CampaignTitle);

    for (const request of generationRequests(campaignId)) {
      await running.assertErrorAnswer(request, HttpStatus.ServiceUnavailable, AvatarResponder.MissingApiKeyMessage);
    }
    const bogusId = RouteTestServer.Sample.BogusCampaignId;
    await running.assertCampaignNotFound(generationRequests(bogusId), bogusId);
  });

  it('refuses a draft and a render without a service before the body is read', async (testContext) => {
    const { store } = shared.server;
    const campaignId = await shared.createCampaignId(SCENE_SUITE.CampaignTitle);
    const url = await shared.serveRouteClass(testContext, SceneImageRoutes, {
      campaignGate: new CampaignGate({ store, turnEngine: Object.freeze({}) }),
      sceneImageService: null,
    });

    for (const request of generationRequests(campaignId)) {
      await RouteTestServer.assertServedErrorAnswer(
        url,
        request,
        HttpStatus.ServiceUnavailable,
        SCENE_SUITE.Messages.Unavailable,
      );
    }
  });

  it('rejects unknown keys, bad bodies and oversized bodies on every body route', async () => {
    const campaignId = await shared.createCampaignId(SCENE_SUITE.CampaignTitle);
    const { BogusId, Label, CreateLimitBytes } = SCENE_SUITE;
    const itemRoute = imagePath(campaignId, BogusId);

    await shared.assertRejectsUnknownKeys([
      [HttpMethod.Post, listPath(campaignId), Label.Create],
      [HttpMethod.Put, itemRoute, Label.Update],
      [HttpMethod.Post, draftPath(campaignId), Label.Draft],
      [HttpMethod.Post, renderPath(campaignId), Label.Render],
    ]);
    await shared.assertRejectsUnknownKey(HttpMethod.Put, itemRoute, Label.Update, SCENE_SUITE.CreateOnlyKey);
    await shared.assertRejectsBadBodies(HttpMethod.Post, listPath(campaignId));
    await shared.sendExpecting(
      {
        method: HttpMethod.Post,
        path: listPath(campaignId),
        body: RouteTestServer.paddedBody(CreateLimitBytes, JSON.stringify(IMAGE_FIELDS)),
      },
      HttpStatus.Created,
    );
    await shared.assertPastLimitCloses(HttpMethod.Post, listPath(campaignId), CreateLimitBytes);
    await shared.assertRejectsBadBodies(HttpMethod.Put, itemRoute);
    await shared.assertPastLimitCloses(HttpMethod.Put, itemRoute, CreateLimitBytes);
    await shared.assertRejectsUnparsedBodies(HttpMethod.Post, draftPath(campaignId));
    await shared.assertPastLimitCloses(HttpMethod.Post, draftPath(campaignId), Security.MaxBodyBytes);
    await shared.assertRejectsBadAndOversizedBodies(HttpMethod.Post, renderPath(campaignId));
  });

  it('reads bodies whatever the content type and accepts an empty draft body', async (testContext) => {
    const campaignId = await shared.createCampaignId(SCENE_SUITE.CampaignTitle);
    standIn(testContext, SceneImageService.prototype.draftPrompt.name, async () => SCENE_SUITE.DraftAnswer);
    const requestPath = draftPath(campaignId);

    await shared.assertCreatesWithoutJsonType(listPath(campaignId), JSON.stringify(IMAGE_FIELDS));
    await shared.assertAcceptsWithoutJsonType([requestPath, requestPath], RouteTestServer.Sample.EmptyObjectBody);
    await shared.sendExpecting(
      { method: HttpMethod.Post, path: requestPath, body: RouteTestServer.Sample.EmptyBody },
      HttpStatus.Ok,
    );
  });

  it('checks the body of a write before the campaign and the campaign of a generation first', async () => {
    const campaignId = RouteTestServer.Sample.BogusCampaignId;
    const { BogusId, Label } = SCENE_SUITE;

    await shared.assertRejectsUnknownKeys([
      [HttpMethod.Post, listPath(campaignId), Label.Create],
      [HttpMethod.Put, imagePath(campaignId, BogusId), Label.Update],
    ]);
    await shared.assertCampaignNotFound(
      [
        { method: HttpMethod.Post, path: listPath(campaignId), body: RouteTestServer.Sample.EmptyObjectBody },
        ...imageRequests(campaignId, BogusId),
        ...generationRequests(campaignId),
      ],
      campaignId,
    );
  });

  it('keeps the fixed words apart from image ids', async () => {
    const campaignId = await shared.createCampaignId(SCENE_SUITE.CampaignTitle);
    const { Draft } = SCENE_SUITE.Segment;

    await shared.assertMethodNotAllowed(
      HttpMethod.Put,
      draftPath(campaignId),
      RouteTestServer.Sample.EmptyObjectBody,
    );
    await shared.assertMethodNotAllowed(HttpMethod.Delete, renderPath(campaignId));
    await shared.assertErrorAnswer(
      { method: HttpMethod.Get, path: filePath(campaignId, Draft) },
      HttpStatus.NotFound,
      notFoundMessage(Draft),
    );
  });

  it('refuses the writes while a turn is in flight and still reads', async (testContext) => {
    const running = await RouteTestServer.startHeldForTest(testContext, START_OPTIONS);
    const campaignId = await running.createCampaignId(SCENE_SUITE.CampaignTitle);
    const { id } = await createImage(running, campaignId);
    await running.holdTurn(campaignId);

    await running.assertBusy([
      { method: HttpMethod.Post, path: listPath(campaignId), body: JSON.stringify(IMAGE_FIELDS) },
      { method: HttpMethod.Put, path: imagePath(campaignId, id), body: JSON.stringify(REVISED_FIELDS) },
      { method: HttpMethod.Delete, path: imagePath(campaignId, id) },
    ]);
    await running.assertRejectsUnknownKey(HttpMethod.Post, listPath(campaignId), SCENE_SUITE.Label.Create);
    assert.deepEqual(listedIds(await running.readOk(listPath(campaignId))), [id]);
    const { updatedAt } = running.server.store.getSceneImage(campaignId, id);
    await running.assertServesAvatar(filePath(campaignId, id), updatedAt);
  });

  it('allows a write and a read beside a shared operation', async (testContext) => {
    const running = await RouteTestServer.startHeldForTest(testContext, START_OPTIONS);
    const campaignId = await running.createCampaignId(SCENE_SUITE.CampaignTitle);
    await running.holdSharedOperation(campaignId);

    const { id } = await createImage(running, campaignId);

    assert.deepEqual(listedIds(await running.readOk(listPath(campaignId))), [id]);
  });

  it('decodes encoded campaign and image ids', async () => {
    const campaignId = await shared.createCampaignId(SCENE_SUITE.CampaignTitle);
    for (const [encodedId, decodedId] of RouteTestServer.EncodedIdCases) {
      await shared.assertCampaignNotFound(
        [{ method: HttpMethod.Get, path: listPath(encodedId) }, ...imageRequests(encodedId, SCENE_SUITE.BogusId)],
        decodedId,
      );
      for (const request of imageRequests(campaignId, encodedId)) {
        await shared.assertErrorAnswer(request, HttpStatus.NotFound, notFoundMessage(decodedId));
      }
    }
  });

  it('redacts and logs a failing handler once', async (testContext) => {
    const campaignId = await shared.createCampaignId(SCENE_SUITE.CampaignTitle);
    await shared.assertRedactedListFailure(
      testContext,
      shared.server.store.listSceneImages.name,
      listPath(campaignId),
    );
  });

  it('answers 405 with the security headers to a wrong method on each path', async () => {
    const { BogusCampaignId } = RouteTestServer.Sample;
    const { BogusId } = SCENE_SUITE;
    const generationPaths = [draftPath(BogusCampaignId), renderPath(BogusCampaignId)];

    await shared.assertMethodNotAllowedOnEach(HttpMethod.Patch, [
      listPath(BogusCampaignId),
      imagePath(BogusCampaignId, BogusId),
      filePath(BogusCampaignId, BogusId),
      ...generationPaths,
    ]);
    await shared.assertMethodNotAllowedOnEach(HttpMethod.Get, [
      imagePath(BogusCampaignId, BogusId),
      ...generationPaths,
    ]);
  });

  it('labels the refusal status and rejects bad constructor arguments', () => {
    assert.equal(HttpStatus.label(HttpStatus.UnprocessableEntity), SCENE_SUITE.UnprocessableLabel);
    RouteTestServer.assertRouteConstructor(SceneImageRoutes, { sceneImageService: Object.freeze({}) });
  });
});
