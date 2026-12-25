import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { BrainRoundEvent } from '../src/brain/BrainRoundEvent.mjs';
import { BrainRoundService } from '../src/brain/BrainRoundService.mjs';
import { HttpServices } from '../src/http/HttpServices.mjs';
import { RequestChecks } from '../src/http/RequestChecks.mjs';
import { Security } from '../src/http/Security.mjs';
import { HttpMethod } from '../src/http/enums/HttpMethod.mjs';
import { HttpStatus } from '../src/http/enums/HttpStatus.mjs';
import { RouteBucket } from '../src/http/enums/RouteBucket.mjs';
import { BrainRoutes } from '../src/http/routes/BrainRoutes.mjs';
import { CampaignModelSettings } from '../src/store/CampaignModelSettings.mjs';
import { CharacterTier } from '../src/store/enums/CharacterTier.mjs';
import { EntryKind } from '../src/store/enums/EntryKind.mjs';
import { ProposalAction } from '../src/store/enums/ProposalAction.mjs';
import { ProposalState } from '../src/store/enums/ProposalState.mjs';
import { RoundState } from '../src/store/enums/RoundState.mjs';
import { SpeakerType } from '../src/store/enums/SpeakerType.mjs';
import { TurnRole } from '../src/store/enums/TurnRole.mjs';
import { OptionsContract } from './support/OptionsContract.mjs';
import { RouteTestServer } from './support/RouteTestServer.mjs';

const BRAIN_SUITE = Object.freeze({
  Segment: Object.freeze({
    Brain: 'brain',
    Characters: 'characters',
    Summaries: 'summaries',
    Proposals: 'proposals',
    AcceptAll: 'accept-all',
    Accept: 'accept',
    Drop: 'drop',
    Review: 'review',
    Rounds: 'rounds',
  }),
  CampaignTitle: 'Brain routes campaign',
  SoloTitle: 'Brain routes solo campaign',
  BogusId: 'missing-brain-id',
  FirstName: 'Gamel',
  SecondName: 'Lize',
  Model: 'fake/brain',
  TurnText: 'The lamp went out.',
  ProposalTexts: Object.freeze(['She keeps the key.', 'She distrusts the guard.', 'She wants to leave.']),
  ReviewTexts: Object.freeze(['The bridge is gone.', 'The door was locked.']),
  SummaryTexts: Object.freeze(['She crossed the river.', 'She reached the town.']),
  EditedText: 'She keeps the brass key.',
  MarkReviewSql: 'UPDATE card_entries SET needs_review = 1 WHERE campaign_id = ?',
  NoneAnswer: '<none/>',
  ModelFailureMessage: 'The model stand-in failed.',
  RoundFailurePrefix: 'Round failed for ',
  ErrorEvent: 'error',
  StreamErrorScope: 'sse.error',
  SceneNumber: 1,
  WrongType: 5,
  NotAList: 'missing-brain-list',
  BlankId: '',
  TextType: 'text must be a string.',
  BondType: 'bond must be a string.',
  TemperatureType: 'temperature must be a string.',
  ProposalIdsShape: 'proposalIds must be a non-empty array of distinct proposal ids.',
  CharacterIdsShape: 'characterIds must be a non-empty array of distinct character ids.',
  Label: Object.freeze({
    Accept: 'acceptProposal',
    AcceptAll: 'acceptAllProposals',
    Drop: 'dropProposal',
    Round: 'brainRound',
  }),
  TempPrefix: 'worlds-routes-brain-test-',
  EnvApiKey: 'sk-routes-brain-env-secret',
});

const { Zero, One } = RouteTestServer.Sample;

const START_OPTIONS =Object.freeze({ tempPrefix: BRAIN_SUITE.TempPrefix, envApiKey: BRAIN_SUITE.EnvApiKey });

const BAD_ID_LISTS = Object.freeze([
  BRAIN_SUITE.NotAList,
  Object.freeze([]),
  Object.freeze([BRAIN_SUITE.BlankId]),
  Object.freeze([BRAIN_SUITE.WrongType]),
  Object.freeze([BRAIN_SUITE.BogusId, BRAIN_SUITE.BogusId]),
]);

let shared = null;

/**
 * @param {string} campaignId
 * @returns {string}
 */
function statusPath(campaignId) {
  return RouteTestServer.collectionPath(campaignId, BRAIN_SUITE.Segment.Brain);
}

/**
 * @param {string} campaignId
 * @param {string} segment
 * @returns {string}
 */
function brainPath(campaignId, segment) {
  return RouteTestServer.itemPath(campaignId, BRAIN_SUITE.Segment.Brain, segment);
}

/**
 * @param {string} campaignId
 * @param {string} characterId
 * @returns {string}
 */
function summariesPath(campaignId, characterId) {
  const { Segment } = BRAIN_SUITE;
  return `${brainPath(campaignId, Segment.Characters)}/${characterId}/${Segment.Summaries}`;
}

/**
 * @param {string} campaignId
 * @returns {string}
 */
function acceptAllPath(campaignId) {
  const { Segment } = BRAIN_SUITE;
  return `${brainPath(campaignId, Segment.Proposals)}/${Segment.AcceptAll}`;
}

/**
 * @param {string} campaignId
 * @param {string} proposalId
 * @returns {string}
 */
function acceptPath(campaignId, proposalId) {
  const { Segment } = BRAIN_SUITE;
  return `${brainPath(campaignId, Segment.Proposals)}/${proposalId}/${Segment.Accept}`;
}

/**
 * @param {string} campaignId
 * @param {string} proposalId
 * @returns {string}
 */
function dropPath(campaignId, proposalId) {
  const { Segment } = BRAIN_SUITE;
  return `${brainPath(campaignId, Segment.Proposals)}/${proposalId}/${Segment.Drop}`;
}

/**
 * @param {string} campaignId
 * @returns {string[]}
 */
function listPaths(campaignId) {
  const { Segment, BogusId } = BRAIN_SUITE;
  return [
    brainPath(campaignId, Segment.Characters),
    summariesPath(campaignId, BogusId),
    brainPath(campaignId, Segment.Proposals),
    brainPath(campaignId, Segment.Review),
  ];
}

/**
 * @param {string} campaignId
 * @returns {string[]}
 */
function writePaths(campaignId) {
  const { Segment, BogusId } = BRAIN_SUITE;
  return [
    acceptAllPath(campaignId),
    acceptPath(campaignId, BogusId),
    dropPath(campaignId, BogusId),
    brainPath(campaignId, Segment.Rounds),
  ];
}

/**
 * @param {string} campaignId
 * @returns {Array<{method: string, path: string, body?: string}>}
 */
function brainRequests(campaignId) {
  return [
    ...[statusPath(campaignId), ...listPaths(campaignId)].map((path) => ({ method: HttpMethod.Get, path })),
    ...writePaths(campaignId).map((path) => ({
      method: HttpMethod.Post,
      path,
      body: RouteTestServer.Sample.MalformedBody,
    })),
  ];
}

/**
 * @param {RouteTestServer} running
 * @returns {Promise<{campaignId: string, first: object, second: object}>}
 * @throws {Error}
 */
async function createCast(running) {
  const campaignId = await running.createCampaignId(BRAIN_SUITE.CampaignTitle);
  const { store } = running.server;
  store.updateCampaign(campaignId, {
    models: { [CampaignModelSettings.Settings.SlotNames.BrainRound]: BRAIN_SUITE.Model },
  });
  const [first, second] = [BRAIN_SUITE.FirstName, BRAIN_SUITE.SecondName].map(
    (name) => store.createCharacter(campaignId, { slug: name.toLowerCase(), name, tier: CharacterTier.Main }),
  );
  return { campaignId, first, second };
}

/**
 * @param {RouteTestServer} running
 * @param {string} campaignId
 * @param {object[]} witnesses
 * @returns {void}
 * @throws {Error}
 */
function addWitnessedTurn(running, campaignId, witnesses) {
  const [speaker] = witnesses;
  running.server.store.importTurns(campaignId, [{
    role: TurnRole.Assistant,
    rawText: BRAIN_SUITE.TurnText,
    sceneNumber: BRAIN_SUITE.SceneNumber,
    beats: [{
      speakerType: SpeakerType.Character,
      characterId: speaker.id,
      speakerName: speaker.name,
      text: BRAIN_SUITE.TurnText,
      witnessIds: witnesses.map((witness) => witness.id),
    }],
  }]);
}

/**
 * @param {string} campaignId
 * @param {string} characterId
 * @param {(rowId: string) => void} fillRow
 * @param {object[]} proposals
 * @returns {void}
 * @throws {Error}
 */
function storeFinishedRound(campaignId, characterId, fillRow, proposals) {
  const { store } = shared.server;
  const { round, rows } = store.createBrainRound(campaignId, {
    model: BRAIN_SUITE.Model,
    toSeq: Zero,
    characters: [{ characterId, fromSeq: Zero, draft: false }],
  });
  const [row] = rows;
  store.startBrainRoundCharacter(row.id);
  fillRow(row.id);
  store.finishBrainRoundCharacter(row.id, {
    proposals,
    readFromSeq: null,
    readToSeq: null,
    readTurns: Zero,
    summarisedTurns: Zero,
    skippedTurns: Zero,
    droppedTags: Zero,
    truncated: false,
    spendId: null,
  });
  store.endBrainRound(round.id, RoundState.Done);
}

/**
 * @param {string} campaignId
 * @param {string} characterId
 * @returns {string[]}
 * @throws {Error}
 */
function seedProposals(campaignId, characterId) {
  storeFinishedRound(campaignId, characterId, () => {}, BRAIN_SUITE.ProposalTexts.map((text) => ({
    action: ProposalAction.Add,
    entryId: null,
    kind: EntryKind.Belief,
    aboutName: null,
    field: null,
    text,
  })));
  return RouteTestServer.listedIds(shared.server.store.listPendingBrainProposals(campaignId));
}

/**
 * @param {string} campaignId
 * @param {string} characterId
 * @returns {void}
 * @throws {Error}
 */
function seedSummaries(campaignId, characterId) {
  storeFinishedRound(campaignId, characterId, (rowId) => {
    for (const [index, text] of BRAIN_SUITE.SummaryTexts.entries()) {
      const seq = index + One;
      shared.server.store.saveBrainSummary(rowId, {
        fromSeq: seq,
        toSeq: seq,
        turnCount: One,
        text,
        spendId: null,
      });
    }
  }, []);
}

/**
 * @param {string} campaignId
 * @param {string} characterId
 * @returns {void}
 * @throws {Error}
 */
function seedReviewEntries(campaignId, characterId) {
  for (const text of BRAIN_SUITE.ReviewTexts) {
    shared.server.store.createCardEntry(campaignId, characterId, { kind: EntryKind.Belief, text });
  }
  const database = new DatabaseSync(shared.config.dbPath);
  try {
    database.prepare(BRAIN_SUITE.MarkReviewSql).run(campaignId);
  } finally {
    database.close();
  }
}

/**
 * @param {() => Promise<object>} complete
 * @returns {object}
 */
function completingClient(complete) {
  return { ...RouteTestServer.imageClient([]), complete };
}

/**
 * @returns {Promise<{text: string, spendId: null, truncated: boolean}>}
 */
async function answerNothing() {
  return { text: BRAIN_SUITE.NoneAnswer, spendId: null, truncated: false };
}

/**
 * @returns {Promise<never>}
 * @throws {Error}
 */
async function failModel() {
  throw new Error(BRAIN_SUITE.ModelFailureMessage);
}

/**
 * @param {import('node:test').TestContext} testContext
 * @param {() => Promise<object>} complete
 * @returns {Promise<{running: RouteTestServer, campaignId: string, first: object, second: object}>}
 * @throws {Error}
 */
async function startRoundServer(testContext, complete) {
  const running = await RouteTestServer.startForTest(testContext, {
    ...START_OPTIONS,
    serverOptions: { client: completingClient(complete) },
  });
  const cast = await createCast(running);
  addWitnessedTurn(running, cast.campaignId, [cast.first, cast.second]);
  return { running, ...cast };
}

/**
 * @param {RouteTestServer} running
 * @param {string} campaignId
 * @param {string} [body]
 * @returns {Promise<Array<{event: string, data: unknown}>>}
 * @throws {Error}
 */
async function runRound(running, campaignId, body) {
  const answer = await running.readStream({
    method: HttpMethod.Post,
    path: brainPath(campaignId, BRAIN_SUITE.Segment.Rounds),
    body,
  });
  assert.equal(answer.status, HttpStatus.Ok);
  assert.equal(
    answer.headers.get(RouteTestServer.Sample.ContentTypeHeader),
    RouteTestServer.Sample.EventStreamMime,
  );
  RouteTestServer.assertSecurityHeaders(answer.headers);
  return answer.events;
}

describe('Brain routes on Fastify', () => {
  before(async () => {
    shared = await RouteTestServer.start(START_OPTIONS);
  });

  after(async () => {
    if (shared !== null) {
      await shared.stop();
    }
  });

  it('answers the status and the four lists with the store results and pages them', async () => {
    const { campaignId, first, second } = await createCast(shared);
    seedSummaries(campaignId, second.id);
    seedProposals(campaignId, second.id);
    seedReviewEntries(campaignId, second.id);
    const { store } = shared.server;
    const { Segment } = BRAIN_SUITE;

    assert.deepEqual(await shared.readOk(statusPath(campaignId)), {
      covered: Zero,
      pending: BRAIN_SUITE.ProposalTexts.length,
      needsReview: BRAIN_SUITE.ReviewTexts.length,
      running: false,
      modelConfigured: true,
      lastRound: RouteTestServer.asJson(store.getLastBrainRound(campaignId)),
    });
    const lists = [
      [brainPath(campaignId, Segment.Characters), store.listBrainCharacters(campaignId)],
      [summariesPath(campaignId, second.id), store.listBrainSummaries(campaignId, second.id)],
      [brainPath(campaignId, Segment.Proposals), store.listPendingBrainProposals(campaignId)],
      [brainPath(campaignId, Segment.Review), store.listEntriesNeedingReview(campaignId)],
    ];
    for (const [listPath, stored] of lists) {
      assert.deepEqual(await shared.readOk(listPath), RouteTestServer.asJson(stored), listPath);
      const { items } = await shared.readTwoPages(listPath);
      assert.deepEqual(items, RouteTestServer.asJson(stored.items.slice(Zero, items.length)), listPath);
      await shared.assertRejectsBadListQuery(listPath);
    }
    const characters = await shared.readTwoPages(brainPath(campaignId, Segment.Characters));
    assert.deepEqual(characters.items.map((item) => item.characterId), [first.id, second.id]);
    assert.equal(characters.nextCursor, null);
  });

  it('answers 404 to the summaries of an unknown character', async () => {
    const campaignId = await shared.createCampaignId(BRAIN_SUITE.CampaignTitle);

    await shared.assertErrorAnswer(
      { method: HttpMethod.Get, path: summariesPath(campaignId, BRAIN_SUITE.BogusId) },
      HttpStatus.NotFound,
      RequestChecks.NotFoundMessage,
    );
  });

  it('accepts all listed proposals only for a non-empty array of distinct ids', async () => {
    const { campaignId, second } = await createCast(shared);
    const proposalIds = seedProposals(campaignId, second.id);
    const requestPath = acceptAllPath(campaignId);

    await shared.assertRejectsFields(HttpMethod.Post, requestPath, [
      [{}, BRAIN_SUITE.ProposalIdsShape],
      ...BAD_ID_LISTS.map((badIds) => [{ proposalIds: badIds }, BRAIN_SUITE.ProposalIdsShape]),
    ]);
    const accepted = await shared.sendExpecting(
      { method: HttpMethod.Post, path: requestPath, body: JSON.stringify({ proposalIds }) },
      HttpStatus.Ok,
    );

    assert.deepEqual(accepted, { accepted: proposalIds.length, skipped: Zero });
  });

  it('accepts and drops a proposal with the store result', async (testContext) => {
    const { campaignId, second } = await createCast(shared);
    const [acceptedId, droppedId] = seedProposals(campaignId, second.id);
    const { store } = shared.server;
    const accepting = testContext.mock.method(store, store.acceptBrainProposal.name);
    const dropping = testContext.mock.method(store, store.dropBrainProposal.name);

    const accepted = await shared.sendExpecting(
      {
        method: HttpMethod.Post,
        path: acceptPath(campaignId, acceptedId),
        body: JSON.stringify({ text: BRAIN_SUITE.EditedText }),
      },
      HttpStatus.Ok,
    );
    const dropped = await shared.sendExpecting(
      { method: HttpMethod.Post, path: dropPath(campaignId, droppedId) },
      HttpStatus.Ok,
    );

    const [acceptCall] = accepting.mock.calls;
    assert.deepEqual(acceptCall.arguments, [
      campaignId,
      acceptedId,
      { text: BRAIN_SUITE.EditedText, bond: null, temperature: null },
    ]);
    assert.deepEqual(accepted, RouteTestServer.asJson(acceptCall.result));
    assert.equal(accepted.proposal.state, ProposalState.Accepted);
    assert.equal(accepted.entry.text, BRAIN_SUITE.EditedText);
    const [dropCall] = dropping.mock.calls;
    assert.deepEqual(dropped, RouteTestServer.asJson(dropCall.result));
    assert.equal(dropped.state, ProposalState.Dropped);
  });

  it('checks the accept fields in order and answers 404 to an unknown proposal', async () => {
    const campaignId = await shared.createCampaignId(BRAIN_SUITE.CampaignTitle);
    const requestPath = acceptPath(campaignId, BRAIN_SUITE.BogusId);
    const { WrongType } = BRAIN_SUITE;

    await shared.assertRejectsFields(HttpMethod.Post, requestPath, [
      [{ text: WrongType, bond: WrongType, temperature: WrongType }, BRAIN_SUITE.TextType],
      [{ bond: WrongType, temperature: WrongType }, BRAIN_SUITE.BondType],
      [{ temperature: WrongType }, BRAIN_SUITE.TemperatureType],
    ]);
    for (const path of [requestPath, dropPath(campaignId, BRAIN_SUITE.BogusId)]) {
      await shared.assertErrorAnswer(
        { method: HttpMethod.Post, path },
        HttpStatus.NotFound,
        RequestChecks.NotFoundMessage,
      );
    }
  });

  it('rejects unknown keys on every write route', async () => {
    const campaignId = await shared.createCampaignId(BRAIN_SUITE.CampaignTitle);
    const { BogusId, Label, Segment } = BRAIN_SUITE;

    await shared.assertRejectsUnknownKeys([
      [HttpMethod.Post, acceptAllPath(campaignId), Label.AcceptAll],
      [HttpMethod.Post, acceptPath(campaignId, BogusId), Label.Accept],
      [HttpMethod.Post, dropPath(campaignId, BogusId), Label.Drop],
      [HttpMethod.Post, brainPath(campaignId, Segment.Rounds), Label.Round],
    ]);
  });

  it('reads accept bodies whatever the content type and rejects bad ones', async () => {
    const { campaignId, second } = await createCast(shared);
    const proposalIds = seedProposals(campaignId, second.id);
    await shared.assertAcceptsWithoutJsonType(
      proposalIds.map((proposalId) => acceptPath(campaignId, proposalId)),
      RouteTestServer.Sample.EmptyObjectBody,
    );
    const requestPath = acceptPath(campaignId, BRAIN_SUITE.BogusId);
    await shared.assertRejectsUnparsedBodies(HttpMethod.Post, requestPath);
    await shared.assertPastLimitCloses(HttpMethod.Post, requestPath, Security.MaxBodyBytes);
  });

  it('refuses the proposal writes while a turn is in flight and still lists', async (testContext) => {
    const running = await RouteTestServer.startHeldForTest(testContext, START_OPTIONS);
    const campaignId = await running.createCampaignId(BRAIN_SUITE.CampaignTitle);
    const { BogusId, Segment } = BRAIN_SUITE;
    const requestPath = acceptPath(campaignId, BogusId);
    await running.holdTurn(campaignId);

    await running.assertBusy([
      {
        method: HttpMethod.Post,
        path: acceptAllPath(campaignId),
        body: JSON.stringify({ proposalIds: [BogusId] }),
      },
      { method: HttpMethod.Post, path: requestPath },
      { method: HttpMethod.Post, path: dropPath(campaignId, BogusId) },
    ]);
    await running.assertRejectsFields(HttpMethod.Post, acceptAllPath(campaignId), [
      [{}, BRAIN_SUITE.ProposalIdsShape],
    ]);
    await running.assertRejectsFields(HttpMethod.Post, requestPath, [
      [{ text: BRAIN_SUITE.WrongType }, BRAIN_SUITE.TextType],
    ]);
    await running.readOk(statusPath(campaignId));
    await running.readOk(brainPath(campaignId, Segment.Proposals));
  });

  it('streams a round for the listed characters and then for the rest without a turn done', async (testContext) => {
    const { running, campaignId, first, second } = await startRoundServer(testContext, answerNothing);
    const { buckets } = running.rateLimiter;
    const beforeRound = buckets.length;

    const listed = await runRound(running, campaignId, JSON.stringify({ characterIds: [second.id] }));
    assert.deepEqual(buckets.slice(beforeRound), [RouteBucket.Llm]);
    const remaining = await runRound(running, campaignId);

    for (const [events, character] of [[listed, second], [remaining, first]]) {
      const [{ data: { roundId } }] = events;
      assert.deepEqual(events, [
        {
          event: BrainRoundEvent.RoundStarted,
          data: {
            roundId,
            characters: [{ characterId: character.id, name: character.name, newTurns: One }],
          },
        },
        { event: BrainRoundEvent.CharacterStarted, data: { characterId: character.id } },
        {
          event: BrainRoundEvent.CharacterDone,
          data: {
            characterId: character.id,
            proposals: Zero,
            readTurns: One,
            summarisedTurns: Zero,
            skippedTurns: Zero,
            droppedTags: Zero,
            truncated: false,
          },
        },
        {
          event: BrainRoundEvent.Done,
          data: { roundId, state: RoundState.Done, pending: Zero, needsReview: Zero },
        },
      ]);
    }
  });

  it('reports a failed model call as a character failure inside the stream', async (testContext) => {
    const { running, campaignId, first } = await startRoundServer(testContext, failModel);

    const events = await runRound(running, campaignId, JSON.stringify({ characterIds: [first.id] }));

    assert.deepEqual(events.map((item) => item.event), [
      BrainRoundEvent.RoundStarted,
      BrainRoundEvent.CharacterStarted,
      BrainRoundEvent.CharacterFailed,
      BrainRoundEvent.Done,
    ]);
    const [, , failed] = events;
    assert.deepEqual(failed.data, { characterId: first.id, message: BRAIN_SUITE.ModelFailureMessage });
  });

  it('answers a failure after the stream opened as a redacted error event', async (testContext) => {
    const { running, campaignId, first } = await startRoundServer(testContext, answerNothing);
    const { store } = running.server;
    testContext.mock.method(store, store.countBrainWaiting.name, () => {
      throw new Error(`${BRAIN_SUITE.RoundFailurePrefix}${running.config.envApiKey}`);
    });
    running.clearLog();

    const events = await runRound(running, campaignId, JSON.stringify({ characterIds: [first.id] }));

    assert.deepEqual(events.at(-One), {
      event: BRAIN_SUITE.ErrorEvent,
      data: {
        statusCode: HttpStatus.ServerError,
        message: `${BRAIN_SUITE.RoundFailurePrefix}${RouteTestServer.Text.Redacted}`,
      },
    });
    assert.equal(
      running.callsFor(RouteTestServer.Level.Error, BRAIN_SUITE.StreamErrorScope).length,
      One,
    );
  });

  it('answers a refused round as JSON before the stream opens', async () => {
    const campaignId = await shared.createCampaignId(BRAIN_SUITE.CampaignTitle);
    const requestPath = brainPath(campaignId, BRAIN_SUITE.Segment.Rounds);

    await shared.assertRejectsUnparsedBodies(HttpMethod.Post, requestPath);
    await shared.assertRejectsFields(HttpMethod.Post, requestPath, BAD_ID_LISTS.map(
      (badIds) => [{ characterIds: badIds }, BRAIN_SUITE.CharacterIdsShape],
    ));
    await shared.assertErrorAnswer(
      { method: HttpMethod.Post, path: requestPath, body: JSON.stringify({ characterIds: [BRAIN_SUITE.BogusId] }) },
      HttpStatus.NotFound,
      RequestChecks.NotFoundMessage,
    );
    await shared.assertErrorAnswer(
      { method: HttpMethod.Post, path: requestPath },
      HttpStatus.Conflict,
      BrainRoundService.Settings.Messages.NobodyCovered,
    );
  });

  it('requires an existing ensemble campaign before anything else on every route', async () => {
    await shared.assertRequiresEnsembleCampaign(brainRequests, BRAIN_SUITE.SoloTitle);
  });

  it('keeps the fixed words apart from ids', async () => {
    const campaignId = await shared.createCampaignId(BRAIN_SUITE.CampaignTitle);
    const { BogusId, Segment } = BRAIN_SUITE;

    await shared.assertErrorAnswer(
      { method: HttpMethod.Post, path: acceptPath(campaignId, Segment.AcceptAll) },
      HttpStatus.NotFound,
      RequestChecks.NotFoundMessage,
    );
    await shared.assertErrorAnswer(
      { method: HttpMethod.Get, path: `${brainPath(campaignId, Segment.Proposals)}/${BogusId}` },
      HttpStatus.NotFound,
      RequestChecks.NotFoundMessage,
    );
  });

  it('decodes encoded campaign, character and proposal ids', async (testContext) => {
    const campaignId = await shared.createCampaignId(BRAIN_SUITE.CampaignTitle);
    const { store } = shared.server;
    const summaries = testContext.mock.method(store, store.listBrainSummaries.name);
    const dropping = testContext.mock.method(store, store.dropBrainProposal.name);

    for (const [encodedId, decodedId] of RouteTestServer.EncodedIdCases) {
      await shared.assertCampaignNotFound(brainRequests(encodedId), decodedId);
      await shared.assertErrorAnswer(
        { method: HttpMethod.Get, path: summariesPath(campaignId, encodedId) },
        HttpStatus.NotFound,
        RequestChecks.NotFoundMessage,
      );
      await shared.assertErrorAnswer(
        { method: HttpMethod.Post, path: dropPath(campaignId, encodedId) },
        HttpStatus.NotFound,
        RequestChecks.NotFoundMessage,
      );
      const [, characterId] = summaries.mock.calls.at(-One).arguments;
      const [, proposalId] = dropping.mock.calls.at(-One).arguments;
      assert.deepEqual([characterId, proposalId], [decodedId, decodedId]);
    }
  });

  it('redacts and logs a failing handler once', async (testContext) => {
    const campaignId = await shared.createCampaignId(BRAIN_SUITE.CampaignTitle);
    await shared.assertRedactedListFailure(
      testContext,
      shared.server.store.listBrainCharacters.name,
      brainPath(campaignId, BRAIN_SUITE.Segment.Characters),
    );
  });

  it('answers 405 with the security headers to a wrong method on each path', async () => {
    const { BogusCampaignId } = RouteTestServer.Sample;

    await shared.assertMethodNotAllowedOnEach(HttpMethod.Put, [
      statusPath(BogusCampaignId),
      ...listPaths(BogusCampaignId),
      ...writePaths(BogusCampaignId),
    ]);
  });

  it('rejects bad constructor arguments', () => {
    const brainRoundService = Object.freeze({});
    OptionsContract.assertRejectsBadOptions((options) => new HttpServices(options), { brainRoundService });
    assert.equal(new HttpServices({ brainRoundService }).brainRoundService, brainRoundService);
    assert.doesNotThrow(() => new BrainRoutes(new HttpServices({ brainRoundService })));
    RouteTestServer.assertRequiresServices((services) => new BrainRoutes(services));
  });
});
