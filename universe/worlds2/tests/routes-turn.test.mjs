import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { TurnEngine } from '../src/engine/TurnEngine.mjs';
import { PlayerBeatKind } from '../src/engine/enums/PlayerBeatKind.mjs';
import { Security } from '../src/http/Security.mjs';
import { StreamRunner } from '../src/http/StreamRunner.mjs';
import { HttpMethod } from '../src/http/enums/HttpMethod.mjs';
import { HttpStatus } from '../src/http/enums/HttpStatus.mjs';
import { RouteBucket } from '../src/http/enums/RouteBucket.mjs';
import { TurnRoutes } from '../src/http/routes/TurnRoutes.mjs';
import { ModelAvailabilityService } from '../src/openrouter/ModelAvailabilityService.mjs';
import { CampaignModelSettings } from '../src/store/CampaignModelSettings.mjs';
import { FlashbackMode } from '../src/store/enums/FlashbackMode.mjs';
import { SpeakerType } from '../src/store/enums/SpeakerType.mjs';
import { TurnMode } from '../src/store/enums/TurnMode.mjs';
import { RouteTestServer } from './support/RouteTestServer.mjs';

const TURN_SUITE = Object.freeze({
  Segment: Object.freeze({
    Turns: 'turns',
    Preview: 'preview',
    Regenerate: 'regenerate',
    Latest: 'latest',
    Beats: 'beats',
    Last: 'last',
    Flashback: 'flashback',
    Start: 'start',
    End: 'end',
  }),
  CampaignTitle: 'Turn routes campaign',
  BogusId: 'missing-turn-id',
  Text: 'Hello.',
  EditedText: 'The lamp is lit again.',
  PreviewText: 'I wait by the door.',
  OocNudge: 'Keep it short.',
  PlayerName: 'Gamel',
  OtherName: 'Lize',
  OverriddenName: 'Oren',
  Location: 'Old courtyard',
  EraLabel: 'Before the fire',
  EmptyText: '',
  BlankText: '   ',
  WrongType: 5,
  BogusMode: 'opera',
  UnknownModePrefix: 'Unknown TurnMode: ',
  BeforeSeq: 3,
  ListLimit: 50,
  PhaseData: Object.freeze({ phase: 'turn-routes-phase' }),
  FailurePrefix: 'Turn failed for ',
  ComposerModel: 'fake/composer',
  MainModel: 'fake/main',
  OwnModel: 'fake/own',
  ComposerLabel: 'the composer slot',
  MainLabel: 'the main slot',
  OverrideLabelSuffix: '\'s model override',
  WalkOnName: 'Guard',
  NarratorBeatId: 'narrator-beat',
  WalkOnBeatId: 'walk-on-beat',
  ArchivedBeatId: 'archived-beat',
  TierBeatId: 'tier-beat',
  OverrideBeatId: 'override-beat',
  Label: Object.freeze({
    Turn: 'turn',
    Preview: 'turn preview',
    Edit: 'editTurn',
    FlashbackStart: 'flashbackStart',
    FlashbackEnd: 'flashbackEnd',
  }),
  Messages: Object.freeze({
    Narration: 'The narration field has been removed. Use @: lines in text instead.',
    ContinueSceneType: 'continueScene must be a boolean.',
    IncludePlayerType: 'includePlayer must be a boolean.',
    IncludePlayerRequiresContinue: 'includePlayer can only be used with continueScene.',
    ContinueSceneMode: 'continueScene requires normal mode.',
    ContinueSceneText: 'continueScene turns must not include player message text.',
    OocNudgeType: 'oocNudge must be null or a string.',
    BeforeSeq: 'beforeSeq must be an integer between 1 and 9007199254740991.',
    NoLatestRegenerate: 'No latest turn pair available to regenerate.',
    NoLatestDelete: 'No latest turn pair available to delete.',
    EditText: 'text must be a non-empty string.',
    EditBeatId: 'beatId must be null or a non-empty string.',
    TurnNotFoundPrefix: 'Turn not found: ',
    BeatNotFoundPrefix: 'Beat not found on latest turn: ',
  }),
  Query: Object.freeze({
    BeforeSeqPrefix: '?beforeSeq=',
    Rejected: Object.freeze([
      RouteTestServer.Sample.ZeroLimitQuery,
      RouteTestServer.Sample.LimitPastMaximumQuery,
      RouteTestServer.Sample.LimitNotNumberQuery,
    ]),
    RejectedBeforeSeq: Object.freeze([
      '?beforeSeq=0',
      '?beforeSeq=many',
    ]),
  }),
  TempPrefix: 'worlds-routes-turn-test-',
  EnvApiKey: 'sk-routes-turn-env-secret',
});

const { Zero, One, ContentTypeHeader, EventStreamMime, BogusCampaignId, EmptyObjectBody, MalformedBody } =
  RouteTestServer.Sample;

const START_OPTIONS = Object.freeze({ tempPrefix: TURN_SUITE.TempPrefix, envApiKey: TURN_SUITE.EnvApiKey });

const { prototype } = TurnEngine;

const { postRequest } = RouteTestServer;

let shared = null;

/**
 * @param {string} campaignId
 * @returns {string}
 */
function turnsPath(campaignId) {
  return RouteTestServer.collectionPath(campaignId, TURN_SUITE.Segment.Turns);
}

/**
 * @param {string} campaignId
 * @param {string} turnId
 * @returns {string}
 */
function turnPath(campaignId, turnId) {
  return RouteTestServer.itemPath(campaignId, TURN_SUITE.Segment.Turns, turnId);
}

/**
 * @param {string} campaignId
 * @returns {string}
 */
function previewPath(campaignId) {
  return turnPath(campaignId, TURN_SUITE.Segment.Preview);
}

/**
 * @param {string} campaignId
 * @returns {string}
 */
function regeneratePath(campaignId) {
  return turnPath(campaignId, TURN_SUITE.Segment.Regenerate);
}

/**
 * @param {string} campaignId
 * @returns {string}
 */
function lastPath(campaignId) {
  return turnPath(campaignId, TURN_SUITE.Segment.Last);
}

/**
 * @param {string} campaignId
 * @param {string} beatId
 * @returns {string}
 */
function beatPath(campaignId, beatId) {
  const { Segment } = TURN_SUITE;
  return `${turnPath(campaignId, Segment.Latest)}/${Segment.Beats}/${beatId}/${Segment.Regenerate}`;
}

/**
 * @param {string} campaignId
 * @returns {string}
 */
function startPath(campaignId) {
  return RouteTestServer.itemPath(campaignId, TURN_SUITE.Segment.Flashback, TURN_SUITE.Segment.Start);
}

/**
 * @param {string} campaignId
 * @returns {string}
 */
function endPath(campaignId) {
  return RouteTestServer.itemPath(campaignId, TURN_SUITE.Segment.Flashback, TURN_SUITE.Segment.End);
}

/**
 * @param {string} campaignId
 * @param {string} body
 * @returns {Array<{method: string, path: string, body?: string}>}
 */
function campaignRequests(campaignId, body) {
  const { BogusId } = TURN_SUITE;
  return [
    { method: HttpMethod.Get, path: turnsPath(campaignId) },
    { method: HttpMethod.Post, path: turnsPath(campaignId), body },
    { method: HttpMethod.Post, path: previewPath(campaignId), body },
    { method: HttpMethod.Post, path: regeneratePath(campaignId), body },
    { method: HttpMethod.Post, path: beatPath(campaignId, BogusId), body },
    { method: HttpMethod.Delete, path: lastPath(campaignId) },
    { method: HttpMethod.Patch, path: turnPath(campaignId, BogusId), body },
    { method: HttpMethod.Post, path: startPath(campaignId), body },
    { method: HttpMethod.Post, path: endPath(campaignId), body },
  ];
}

/**
 * @param {RouteTestServer} running
 * @returns {Promise<{campaignId: string, pair: {userTurn: object, assistantTurn: object}, beatId: string}>}
 * @throws {Error}
 */
async function createCampaignWithPair(running) {
  const campaignId = await running.createCampaignId(TURN_SUITE.CampaignTitle);
  const pair = RouteTestServer.commitNarratorTurnPair(running.server.store, campaignId);
  const [beat] = pair.assistantTurn.beats;
  return { campaignId, pair, beatId: beat.id };
}

/**
 * @param {string} campaignId
 * @returns {{player: object, other: object}}
 * @throws {Error}
 */
function createPlayerAndOther(campaignId) {
  const { store } = shared.server;
  const player = RouteTestServer.createPlayerCharacter(store, campaignId, TURN_SUITE.PlayerName);
  const other = RouteTestServer.createMainCharacter(store, campaignId, TURN_SUITE.OtherName);
  return { player, other };
}

/**
 * @param {string} povCharacterId
 * @returns {{mode: string, povCharacterId: string, eraLabel: string, location: string}}
 */
function flashbackFields(povCharacterId) {
  return {
    mode: FlashbackMode.Private,
    povCharacterId,
    eraLabel: TURN_SUITE.EraLabel,
    location: TURN_SUITE.Location,
  };
}

/**
 * @param {string} campaignId
 * @param {string} beatId
 * @returns {Array<{methodName: string, request: {method: string, path: string, body?: string}, handed: object}>}
 */
function streamCases(campaignId, beatId) {
  return [
    {
      methodName: prototype.runTurn.name,
      request: postRequest(turnsPath(campaignId), { text: TURN_SUITE.Text }),
      handed: {
        campaignId,
        text: TURN_SUITE.Text,
        mode: TurnMode.Normal,
        oocNudge: null,
        continueScene: false,
        includePlayer: false,
      },
    },
    {
      methodName: prototype.regenerateLastTurn.name,
      request: { method: HttpMethod.Post, path: regeneratePath(campaignId) },
      handed: { campaignId },
    },
    {
      methodName: prototype.regenerateBeat.name,
      request: { method: HttpMethod.Post, path: beatPath(campaignId, beatId) },
      handed: { campaignId, beatId },
    },
  ];
}

/**
 * @param {RouteTestServer} running
 * @param {string} campaignId
 * @param {{userTurn: object, assistantTurn: object}} pair
 * @returns {{userTurn: object, assistantTurn: object, sceneState: object}}
 * @throws {Error}
 */
function turnResult(running, campaignId, pair) {
  return { ...pair, sceneState: running.server.store.getCampaign(campaignId).sceneState };
}

/**
 * @param {object} result
 * @returns {(options: {emit: (payload: {event: string, data: unknown}) => Promise<void>}) => Promise<object>}
 */
function emitThenReturn(result) {
  return async ({ emit }) => {
    await emit({ event: TurnEngine.Settings.Event.Phase, data: TURN_SUITE.PhaseData });
    return result;
  };
}

/**
 * @param {Array<{event: string, data: unknown}>} events
 * @param {{userTurn: object, assistantTurn: object, sceneState: object}} result
 * @returns {void}
 * @throws {assert.AssertionError}
 */
function assertTurnEvents(events, result) {
  assert.deepEqual(events, [
    { event: TurnEngine.Settings.Event.Phase, data: TURN_SUITE.PhaseData },
    {
      event: StreamRunner.DoneEvent,
      data: RouteTestServer.asJson({ ...result, findings: [], memoryUpdated: null, bookkeepingPending: false }),
    },
  ]);
}

/**
 * @param {RouteTestServer} running
 * @param {Array<{method: string, path: string, body?: string}>} requests
 * @param {number} status
 * @param {string} message
 * @returns {Promise<void>}
 * @throws {Error}
 */
async function assertRefusedAsJson(running, requests, status, message) {
  for (const request of requests) {
    const headers = await running.assertErrorAnswer(request, status, message);
    assert.notEqual(headers.get(ContentTypeHeader), EventStreamMime, request.path);
  }
}

/**
 * @param {import('node:test').TestContext} testContext
 * @param {{directorPlan: object | null, beats: object[]}} assistantTurn
 * @returns {void}
 */
function standInLatestPair(testContext, assistantTurn) {
  const { store } = shared.server;
  testContext.mock.method(store, store.getLatestRegenerableTurn.name, () => ({ assistantTurn }));
}

/**
 * @param {import('node:test').TestContext} testContext
 * @param {string} methodName
 * @returns {(campaignId: string) => void}
 */
function watchBookkeepingAbort(testContext, methodName) {
  const aborting = testContext.mock.method(prototype, prototype.abortBookkeeping.name);
  const original = prototype[methodName];
  const abortsBeforeCall = [];
  testContext.mock.method(prototype, methodName, function watched(options) {
    abortsBeforeCall.push(aborting.mock.callCount());
    return original.call(this, options);
  });
  return (campaignId) => {
    assert.deepEqual(abortsBeforeCall, [One]);
    assert.equal(aborting.mock.calls.at(-One).arguments[Zero], campaignId);
  };
}

/**
 * @returns {string | null}
 */
function lastEditedBeatId() {
  return prototype.editTurn.mock.calls.at(-One).arguments[Zero].beatId;
}

describe('Turn routes on Fastify', () => {
  before(async () => {
    shared = await RouteTestServer.start(START_OPTIONS);
  });

  after(async () => {
    if (shared !== null) {
      await shared.stop();
    }
  });

  it('lists the turns with the default limit and pages backwards by sequence', async (testContext) => {
    const { campaignId } = await createCampaignWithPair(shared);
    const { store } = shared.server;
    RouteTestServer.commitNarratorTurnPair(store, campaignId);
    const listing = testContext.mock.method(store, store.listTurns.name);

    const listed = await shared.readOk(turnsPath(campaignId));
    const earlier = await shared.readOk(
      `${turnsPath(campaignId)}${TURN_SUITE.Query.BeforeSeqPrefix}${TURN_SUITE.BeforeSeq}`,
    );
    const limited = await shared.readOk(`${turnsPath(campaignId)}${RouteTestServer.Sample.PageQuery}`);

    const [defaultCall, earlierCall] = listing.mock.calls;
    assert.deepEqual(defaultCall.arguments, [campaignId, { limit: TURN_SUITE.ListLimit, beforeSeq: null }]);
    assert.deepEqual(earlierCall.arguments, [
      campaignId,
      { limit: TURN_SUITE.ListLimit, beforeSeq: TURN_SUITE.BeforeSeq },
    ]);
    assert.deepEqual(listed, RouteTestServer.asJson(defaultCall.result));
    assert.deepEqual(earlier, RouteTestServer.asJson(earlierCall.result));
    assert.equal(earlier.items.length, TURN_SUITE.BeforeSeq - One);
    assert.ok(earlier.items.every((turn) => turn.seq < TURN_SUITE.BeforeSeq));
    assert.equal(limited.items.length, One);
  });

  it('refuses a limit or a sequence out of range', async () => {
    const campaignId = await shared.createCampaignId(TURN_SUITE.CampaignTitle);
    const { Query, Messages } = TURN_SUITE;

    await shared.assertRejectsQueries(turnsPath(campaignId), [
      ...Query.Rejected.map((query) => [query, RouteTestServer.Text.Limit]),
      ...Query.RejectedBeforeSeq.map((query) => [query, Messages.BeforeSeq]),
    ]);
  });

  it('previews how a message reads, in the present and in a drafted flashback', async () => {
    const campaignId = await shared.createCampaignId(TURN_SUITE.CampaignTitle);
    const { player, other } = createPlayerAndOther(campaignId);
    const requestPath = previewPath(campaignId);

    const preview = await shared.sendExpecting(
      postRequest(requestPath, { text: TURN_SUITE.PreviewText }),
      HttpStatus.Ok,
    );

    assert.equal(preview.mode, TurnMode.Normal);
    const [beat] = preview.beats;
    assert.deepEqual(
      [beat.kind, beat.characterId, beat.text],
      [PlayerBeatKind.Player, player.id, TURN_SUITE.PreviewText],
    );
    await shared.assertRejectsFields(HttpMethod.Post, requestPath, [
      [{}, RouteTestServer.Text.TextType],
      [{ text: TURN_SUITE.WrongType }, RouteTestServer.Text.TextType],
      [
        {
          text: TURN_SUITE.PreviewText,
          flashbackDraft: flashbackFields(other.id),
        },
        TurnEngine.Settings.FlashbackPlayerAbsentBareInputError,
      ],
    ]);
  });

  it('checks the turn body in the old order', async (testContext) => {
    const campaignId = await shared.createCampaignId(TURN_SUITE.CampaignTitle);
    const { Messages, WrongType, BogusMode, Text } = TURN_SUITE;

    await shared.assertRejectsFields(HttpMethod.Post, turnsPath(campaignId), [
      [{ narration: Text, [RouteTestServer.Sample.UnknownKey]: true }, Messages.Narration],
      [{ continueScene: WrongType, includePlayer: WrongType }, Messages.ContinueSceneType],
      [{ includePlayer: WrongType, mode: BogusMode }, Messages.IncludePlayerType],
      [{ includePlayer: true, mode: BogusMode }, Messages.IncludePlayerRequiresContinue],
      [{ mode: BogusMode, text: WrongType }, `${TURN_SUITE.UnknownModePrefix}${BogusMode}`],
      [{ continueScene: true, mode: TurnMode.Encounter, text: Text }, Messages.ContinueSceneMode],
      [{}, RouteTestServer.Text.TextType],
      [{ text: WrongType, oocNudge: WrongType }, RouteTestServer.Text.TextType],
      [{ continueScene: true, text: Text, oocNudge: WrongType }, Messages.ContinueSceneText],
      [{ text: Text, oocNudge: WrongType }, Messages.OocNudgeType],
    ]);
    const { other } = createPlayerAndOther(campaignId);
    await shared.sendExpecting(postRequest(startPath(campaignId), flashbackFields(other.id)), HttpStatus.Ok);
    const { prototype: availability } = ModelAvailabilityService;
    testContext.mock.method(availability, availability.blockingMessage.name, () => RouteTestServer.Text.ModelBlocked);
    await shared.assertRejectsFields(HttpMethod.Post, turnsPath(campaignId), [
      [{ text: Text }, TurnEngine.Settings.FlashbackPlayerAbsentBareInputError],
    ]);
  });

  it('allows blank text for an encounter turn and for a continued scene', async (testContext) => {
    const { campaignId, pair, beatId } = await createCampaignWithPair(shared);
    const [{ handed }] = streamCases(campaignId, beatId);
    const standIn = testContext.mock.method(
      prototype,
      prototype.runTurn.name,
      emitThenReturn(turnResult(shared, campaignId, pair)),
    );
    const { BlankText, EmptyText, OocNudge } = TURN_SUITE;
    const continued = { continueScene: true, includePlayer: true, oocNudge: OocNudge };
    const cases = [
      [{ mode: TurnMode.Encounter }, { mode: TurnMode.Encounter, text: EmptyText }],
      [{ mode: TurnMode.Encounter, text: BlankText }, { mode: TurnMode.Encounter, text: BlankText }],
      [continued, { ...continued, text: EmptyText }],
    ];

    for (const [fields, expected] of cases) {
      await shared.readEventStream(postRequest(turnsPath(campaignId), fields));

      assert.deepEqual(RouteTestServer.asJson(RouteTestServer.lastReceived(standIn)), { ...handed, ...expected });
    }
  });

  it('streams a turn, a regenerate and a beat regenerate ending in the turn done event', async (testContext) => {
    const { campaignId, pair, beatId } = await createCampaignWithPair(shared);
    const result = turnResult(shared, campaignId, pair);

    for (const { methodName, request, handed } of streamCases(campaignId, beatId)) {
      const standIn = testContext.mock.method(prototype, methodName, emitThenReturn(result));

      assertTurnEvents(await shared.readEventStream(request), result);

      assert.deepEqual(RouteTestServer.asJson(RouteTestServer.lastReceived(standIn)), handed, request.path);
      standIn.mock.restore();
    }
  });

  it('reports a failure after each stream opened as a redacted error event', async (testContext) => {
    const { campaignId, beatId } = await createCampaignWithPair(shared);

    for (const { methodName, request } of streamCases(campaignId, beatId)) {
      const failing = testContext.mock.method(prototype, methodName, async () => {
        throw new Error(`${TURN_SUITE.FailurePrefix}${TURN_SUITE.EnvApiKey}`);
      });
      shared.clearLog();

      const events = await shared.readEventStream(request);

      shared.assertStreamFailure(events, `${TURN_SUITE.FailurePrefix}${RouteTestServer.Text.Redacted}`);
      failing.mock.restore();
    }
  });

  it('answers a bad body and a blocked model as JSON before each stream', async (testContext) => {
    const { campaignId, beatId } = await createCampaignWithPair(shared);
    const requests = streamCases(campaignId, beatId).map(({ request }) => request);
    const { prototype: availability } = ModelAvailabilityService;

    await assertRefusedAsJson(
      shared,
      requests.map((request) => ({ ...request, body: MalformedBody })),
      HttpStatus.BadRequest,
      RouteTestServer.Text.Malformed,
    );
    for (const methodName of [availability.blockingMessage.name, availability.blockingMessageForModel.name]) {
      testContext.mock.method(availability, methodName, () => RouteTestServer.Text.ModelBlocked);
    }
    await assertRefusedAsJson(shared, requests, HttpStatus.Conflict, RouteTestServer.Text.ModelBlocked);
  });

  it('refuses a regenerate without a pair and after a flashback exit', async (testContext) => {
    const campaignId = await shared.createCampaignId(TURN_SUITE.CampaignTitle);
    const paths = [regeneratePath(campaignId), beatPath(campaignId, TURN_SUITE.BogusId)];
    const unknownKeyFields = { [RouteTestServer.Sample.UnknownKey]: true };

    for (const path of paths) {
      await shared.assertErrorAnswer(
        postRequest(path, unknownKeyFields),
        HttpStatus.NotFound,
        TURN_SUITE.Messages.NoLatestRegenerate,
      );
    }
    standInLatestPair(testContext, { directorPlan: { flashbackExit: {} }, beats: [] });
    for (const path of paths) {
      await shared.assertErrorAnswer(
        { method: HttpMethod.Post, path },
        HttpStatus.Conflict,
        TurnEngine.Settings.FlashbackExitRegenerateError,
      );
    }
  });

  it('refuses an unknown, ineligible, retired or blocked beat and names the model it would use', async (testContext) => {
    const campaignId = await shared.createCampaignId(TURN_SUITE.CampaignTitle);
    const { SlotNames } = CampaignModelSettings.Settings;
    const { store } = shared.server;
    store.updateCampaign(campaignId, {
      models: { [SlotNames.Composer]: TURN_SUITE.ComposerModel, [SlotNames.Main]: TURN_SUITE.MainModel },
    });
    const archived = RouteTestServer.createMainCharacter(store, campaignId, TURN_SUITE.PlayerName, { archived: true });
    const tiered = RouteTestServer.createMainCharacter(store, campaignId, TURN_SUITE.OtherName);
    const overridden = RouteTestServer.createMainCharacter(store, campaignId, TURN_SUITE.OverriddenName, {
      modelOverride: TURN_SUITE.OwnModel,
    });
    const narratorBeat = { id: TURN_SUITE.NarratorBeatId, speakerType: SpeakerType.Narrator, characterId: null };
    const castBeats = [
      [TURN_SUITE.WalkOnBeatId, null, TURN_SUITE.WalkOnName],
      [TURN_SUITE.ArchivedBeatId, archived.id, archived.name],
      [TURN_SUITE.TierBeatId, tiered.id, tiered.name],
      [TURN_SUITE.OverrideBeatId, overridden.id, overridden.name],
    ].map(([id, characterId, speakerName]) => ({
      id,
      speakerType: SpeakerType.Character,
      characterId,
      speakerName,
    }));
    standInLatestPair(testContext, { directorPlan: null, beats: [narratorBeat, ...castBeats] });
    const refusals = [
      [TURN_SUITE.BogusId, HttpStatus.NotFound, `${TURN_SUITE.Messages.BeatNotFoundPrefix}${TURN_SUITE.BogusId}`],
      [TURN_SUITE.WalkOnBeatId, HttpStatus.Conflict, TurnEngine.Settings.RegenerateBeatIneligibleError],
      [
        TURN_SUITE.ArchivedBeatId,
        HttpStatus.Conflict,
        `${TurnEngine.Settings.RegenerateBeatArchivedCharPrefix}${archived.name}`,
      ],
    ];

    for (const [beatId, status, message] of refusals) {
      await shared.assertErrorAnswer({ method: HttpMethod.Post, path: beatPath(campaignId, beatId) }, status, message);
    }

    const { prototype: availability } = ModelAvailabilityService;
    const blocking = testContext.mock.method(
      availability,
      availability.blockingMessageForModel.name,
      () => RouteTestServer.Text.ModelBlocked,
    );
    const targets = [
      [TURN_SUITE.NarratorBeatId, TURN_SUITE.ComposerModel, TURN_SUITE.ComposerLabel],
      [TURN_SUITE.TierBeatId, TURN_SUITE.MainModel, TURN_SUITE.MainLabel],
      [TURN_SUITE.OverrideBeatId, TURN_SUITE.OwnModel, `${overridden.name}${TURN_SUITE.OverrideLabelSuffix}`],
    ];
    for (const [beatId, modelId, label] of targets) {
      await shared.assertErrorAnswer(
        { method: HttpMethod.Post, path: beatPath(campaignId, beatId) },
        HttpStatus.Conflict,
        RouteTestServer.Text.ModelBlocked,
      );
      assert.deepEqual(blocking.mock.calls.at(-One).arguments, [{ modelId, label }]);
    }
  });

  it('deletes the last pair after aborting the bookkeeping', async (testContext) => {
    const { campaignId, pair } = await createCampaignWithPair(shared);
    const assertAbortedFirst = watchBookkeepingAbort(testContext, prototype.deleteLastTurnPair.name);
    const request = { method: HttpMethod.Delete, path: lastPath(campaignId) };

    const deleted = await shared.sendExpecting(request, HttpStatus.Ok);

    assert.deepEqual(
      [deleted.deletedUserTurnId, deleted.deletedAssistantTurnId],
      [pair.userTurn.id, pair.assistantTurn.id],
    );
    assert.equal(shared.server.store.getTurn(campaignId, pair.assistantTurn.id), null);
    assertAbortedFirst(campaignId);
    await shared.assertErrorAnswer(request, HttpStatus.NotFound, TURN_SUITE.Messages.NoLatestDelete);
  });

  it('edits a turn after aborting the bookkeeping', async (testContext) => {
    const { campaignId, pair } = await createCampaignWithPair(shared);
    const assertAbortedFirst = watchBookkeepingAbort(testContext, prototype.editTurn.name);
    const turnId = pair.assistantTurn.id;

    const edited = await shared.patchItem(turnPath(campaignId, turnId), { text: TURN_SUITE.EditedText });

    const [storedBeat] = shared.server.store.getTurn(campaignId, turnId).beats;
    assert.equal(storedBeat.text, TURN_SUITE.EditedText);
    assert.equal(edited.turn.id, turnId);
    assertAbortedFirst(campaignId);
    assert.equal(lastEditedBeatId(), null);

    await shared.patchItem(turnPath(campaignId, turnId), { text: TURN_SUITE.EditedText, beatId: storedBeat.id });

    assert.equal(lastEditedBeatId(), storedBeat.id);
  });

  it('looks for the turn before the body and checks the edit fields in order', async () => {
    const { campaignId, pair } = await createCampaignWithPair(shared);
    const { Messages, WrongType, EmptyText, BlankText, EditedText, BogusId } = TURN_SUITE;

    await shared.assertErrorAnswer(
      { method: HttpMethod.Patch, path: turnPath(campaignId, BogusId), body: MalformedBody },
      HttpStatus.NotFound,
      `${Messages.TurnNotFoundPrefix}${BogusId}`,
    );
    await shared.assertRejectsFields(HttpMethod.Patch, turnPath(campaignId, pair.assistantTurn.id), [
      [{}, Messages.EditText],
      [{ text: WrongType }, Messages.EditText],
      [{ text: BlankText, beatId: WrongType }, Messages.EditText],
      [{ text: EditedText, beatId: WrongType }, Messages.EditBeatId],
      [{ text: EditedText, beatId: EmptyText }, Messages.EditBeatId],
      [{ text: EditedText, beatId: BlankText }, Messages.EditBeatId],
    ]);
  });

  it('starts a flashback with the body fields and ends it', async (testContext) => {
    const campaignId = await shared.createCampaignId(TURN_SUITE.CampaignTitle);
    const pov = RouteTestServer.createMainCharacter(shared.server.store, campaignId, TURN_SUITE.PlayerName);
    const starting = testContext.mock.method(prototype, prototype.startFlashback.name);
    const fields = { ...flashbackFields(pov.id), castIds: [pov.id], initialNpcs: [] };

    const started = await shared.sendExpecting(postRequest(startPath(campaignId), fields), HttpStatus.Ok);

    assert.deepEqual(RouteTestServer.lastReceived(starting), { campaignId, ...fields });
    assert.equal(started.campaign.sceneState.flashback.mode, FlashbackMode.Private);
    assert.equal(started.campaign.sceneState.location, TURN_SUITE.Location);

    const ended = await shared.sendExpecting({ method: HttpMethod.Post, path: endPath(campaignId) }, HttpStatus.Ok);

    assert.equal(ended.exitTurn, null);
    assert.equal(ended.campaign.sceneState.flashback, null);
    assert.equal(shared.server.store.getCampaign(campaignId).sceneState.flashback, null);
  });

  it('refuses every locking write while a turn is in flight and still previews', async (testContext) => {
    const running = await RouteTestServer.startHeldForTest(testContext, START_OPTIONS);
    const { campaignId, pair, beatId } = await createCampaignWithPair(running);
    const turnId = pair.assistantTurn.id;
    const aborting = testContext.mock.method(prototype, prototype.abortBookkeeping.name);
    await running.holdTurn(campaignId);
    const { Messages, WrongType, Text, BlankText, Label } = TURN_SUITE;

    await assertRefusedAsJson(
      running,
      streamCases(campaignId, beatId).map(({ request }) => request),
      HttpStatus.Conflict,
      RouteTestServer.Text.Busy,
    );
    await running.assertBusy([
      { method: HttpMethod.Delete, path: lastPath(campaignId) },
      { method: HttpMethod.Patch, path: turnPath(campaignId, turnId), body: JSON.stringify({ text: Text }) },
      postRequest(startPath(campaignId), {}),
      { method: HttpMethod.Post, path: endPath(campaignId) },
    ]);
    assert.equal(aborting.mock.callCount(), Zero);
    await running.sendExpecting(postRequest(previewPath(campaignId), { text: Text }), HttpStatus.Ok);
    await running.assertRejectsFields(HttpMethod.Post, turnsPath(campaignId), [
      [{ text: WrongType }, RouteTestServer.Text.TextType],
    ]);
    await running.assertRejectsFields(HttpMethod.Patch, turnPath(campaignId, turnId), [
      [{ text: BlankText }, Messages.EditText],
    ]);
    await running.assertRejectsUnknownKeys([
      [HttpMethod.Post, startPath(campaignId), Label.FlashbackStart],
      [HttpMethod.Post, endPath(campaignId), Label.FlashbackEnd],
    ]);
  });

  it('aborts the engine when the client leaves mid-stream and then takes the next turn', async (testContext) => {
    const running = await RouteTestServer.startHeldForTest(testContext, START_OPTIONS);
    const campaignId = await running.createCampaignId(TURN_SUITE.CampaignTitle);
    running.useHeldModels(campaignId);
    const turning = testContext.mock.method(prototype, prototype.runTurn.name);
    const request = postRequest(turnsPath(campaignId), { text: TURN_SUITE.Text });
    running.clearLog();

    await running.assertAbortsOnDisconnect(
      testContext,
      request,
      running.heldClient.started.then(() => turning.mock.calls[Zero].arguments[Zero].signal),
    );
    const [turnCall] = turning.mock.calls;
    running.heldClient.release();
    await Promise.allSettled([turnCall.result]);

    const pair = RouteTestServer.commitNarratorTurnPair(running.server.store, campaignId);
    const result = turnResult(running, campaignId, pair);
    turning.mock.mockImplementation(emitThenReturn(result));
    assertTurnEvents(await running.readEventStream(request), result);
    const { Level, ErrorScope, Sample } = RouteTestServer;
    assert.deepEqual(running.callsFor(Level.Error, Sample.StreamErrorScope), []);
    assert.deepEqual(running.callsFor(Level.Error, ErrorScope), []);
  });

  it('requires the campaign before the body on every route and counts each in its bucket', async (testContext) => {
    const running = await RouteTestServer.startForTest(testContext, START_OPTIONS);

    await running.assertCampaignNotFound(campaignRequests(BogusCampaignId, MalformedBody), BogusCampaignId);

    const { Api, Llm } = RouteBucket;
    assert.deepEqual(running.rateLimiter.buckets, [Api, Llm, Api, Llm, Llm, Api, Api, Api, Llm]);
  });

  it('rejects unknown keys and bad and oversized bodies', async () => {
    const { campaignId, pair } = await createCampaignWithPair(shared);
    const { Label } = TURN_SUITE;
    const strictRoutes = [
      [HttpMethod.Post, turnsPath(campaignId), Label.Turn],
      [HttpMethod.Post, previewPath(campaignId), Label.Preview],
      [HttpMethod.Patch, turnPath(campaignId, pair.assistantTurn.id), Label.Edit],
      [HttpMethod.Post, startPath(campaignId), Label.FlashbackStart],
    ];
    const emptyAllowedPaths = [
      regeneratePath(campaignId),
      beatPath(campaignId, TURN_SUITE.BogusId),
      endPath(campaignId),
    ];

    await shared.assertRejectsUnknownKeys([
      ...strictRoutes,
      [HttpMethod.Post, endPath(campaignId), Label.FlashbackEnd],
    ]);
    for (const [method, requestPath] of strictRoutes) {
      await shared.assertRejectsBadAndOversizedBodies(method, requestPath);
    }
    for (const requestPath of emptyAllowedPaths) {
      await shared.assertRejectsUnparsedBodies(HttpMethod.Post, requestPath);
      await shared.assertPastLimitCloses(HttpMethod.Post, requestPath, Security.MaxBodyBytes);
    }
  });

  it('reads bodies whatever the content type', async () => {
    const campaignId = await shared.createCampaignId(TURN_SUITE.CampaignTitle);
    const requestPath = previewPath(campaignId);

    await shared.assertAcceptsWithoutJsonType(
      [requestPath, requestPath],
      JSON.stringify({ text: TURN_SUITE.Text }),
    );
  });

  it('takes latest as a turn id outside the beat path', async () => {
    const campaignId = await shared.createCampaignId(TURN_SUITE.CampaignTitle);
    const { Latest } = TURN_SUITE.Segment;

    await shared.assertErrorAnswer(
      { method: HttpMethod.Patch, path: turnPath(campaignId, Latest), body: EmptyObjectBody },
      HttpStatus.NotFound,
      `${TURN_SUITE.Messages.TurnNotFoundPrefix}${Latest}`,
    );
  });

  it('decodes encoded campaign, turn and beat ids', async () => {
    const { campaignId } = await createCampaignWithPair(shared);
    const { Messages } = TURN_SUITE;

    for (const [encodedId, decodedId] of RouteTestServer.EncodedIdCases) {
      await shared.assertCampaignNotFound(campaignRequests(encodedId, EmptyObjectBody), decodedId);
      await shared.assertErrorAnswer(
        { method: HttpMethod.Patch, path: turnPath(campaignId, encodedId), body: EmptyObjectBody },
        HttpStatus.NotFound,
        `${Messages.TurnNotFoundPrefix}${decodedId}`,
      );
      await shared.assertErrorAnswer(
        { method: HttpMethod.Post, path: beatPath(campaignId, encodedId) },
        HttpStatus.NotFound,
        `${Messages.BeatNotFoundPrefix}${decodedId}`,
      );
    }
  });

  it('redacts and logs a failing handler once', async (testContext) => {
    const campaignId = await shared.createCampaignId(TURN_SUITE.CampaignTitle);
    await shared.assertRedactedListFailure(testContext, shared.server.store.listTurns.name, turnsPath(campaignId));
  });

  it('answers 405 with the security headers to every method a path does not list', async () => {
    const { Get, Post, Patch, Delete } = HttpMethod;
    const { BogusId } = TURN_SUITE;
    const paths = [
      [turnsPath(BogusCampaignId), [Get, Post]],
      [previewPath(BogusCampaignId), [Post]],
      [regeneratePath(BogusCampaignId), [Post]],
      [beatPath(BogusCampaignId, BogusId), [Post]],
      [lastPath(BogusCampaignId), [Delete]],
      [turnPath(BogusCampaignId, BogusId), [Patch]],
      [startPath(BogusCampaignId), [Post]],
      [endPath(BogusCampaignId), [Post]],
    ];

    for (const [requestPath, allowed] of paths) {
      for (const method of HttpMethod.Values.filter((candidate) => !allowed.includes(candidate))) {
        await shared.assertMethodNotAllowed(method, requestPath);
      }
    }
  });

  it('rejects bad constructor arguments', () => {
    RouteTestServer.assertRouteConstructor(TurnRoutes, { turnEngine: Object.freeze({}) });
  });
});
