import assert from 'node:assert/strict';
import { once } from 'node:events';
import { after, before, describe, it } from 'node:test';
import { TurnEngine } from '../src/engine/TurnEngine.mjs';
import { CampaignGate } from '../src/http/CampaignGate.mjs';
import { RequestChecks } from '../src/http/RequestChecks.mjs';
import { Security } from '../src/http/Security.mjs';
import { HttpMethod } from '../src/http/enums/HttpMethod.mjs';
import { HttpStatus } from '../src/http/enums/HttpStatus.mjs';
import { RouteBucket } from '../src/http/enums/RouteBucket.mjs';
import { MemoryRoutes } from '../src/http/routes/MemoryRoutes.mjs';
import { ModelAvailabilityService } from '../src/openrouter/ModelAvailabilityService.mjs';
import { BookPassService } from '../src/scribe/BookPassService.mjs';
import { MuseService } from '../src/scribe/MuseService.mjs';
import { ScribeLogCore } from '../src/scribe/ScribeLogCore.mjs';
import { ScribeService } from '../src/scribe/ScribeService.mjs';
import { WorldStateExtractorService } from '../src/scribe/WorldStateExtractorService.mjs';
import { AbortError } from '../src/store/AbortError.mjs';
import { CampaignModelSettings } from '../src/store/CampaignModelSettings.mjs';
import { CampaignType } from '../src/store/enums/CampaignType.mjs';
import { FlashbackMode } from '../src/store/enums/FlashbackMode.mjs';
import { SpendStage } from '../src/store/enums/SpendStage.mjs';
import { HeldModelClient } from './support/HeldModelClient.mjs';
import { RouteTestServer } from './support/RouteTestServer.mjs';

const MEMORY_SUITE = Object.freeze({
  Segment: Object.freeze({
    Memory: 'memory',
    Update: 'update',
    BookPass: 'book-pass',
    Tell: 'tell',
    Muse: 'muse',
    Book: 'book',
    Conceal: 'conceal',
    Replies: 'replies',
  }),
  Section: Object.freeze({
    Subjects: 'subjects',
    Facts: 'facts',
    Relations: 'relations',
    Threads: 'threads',
    Rulings: 'rulings',
  }),
  Action: Object.freeze({
    Preview: 'preview',
    Commit: 'commit',
  }),
  Label: Object.freeze({
    BookPass: 'bookPass',
    TellPreview: 'tellPreview',
    TellCommit: 'tellCommit',
    Conceal: 'bookConceal',
    Suggest: 'muse',
    Replies: 'museReplies',
  }),
  Messages: Object.freeze({
    InvalidSectionPrefix: 'Invalid memory section: ',
    Offset: 'after must be an integer between 0 and 9007199254740991.',
    BookPassUnavailable: 'Book pass service is not available.',
    InvalidSceneNumber: 'sceneNumber must be a positive integer.',
    BookPassModelNotConfigured: 'Book pass model is not configured.',
    TellAction: 'tell action must be "preview" or "commit".',
    TellInstruction: 'instruction must be a non-empty string.',
    TellOperations: 'operations must be an array.',
    OperationItem: 'Each tell operation must be an object.',
    UnknownOperationType: 'Unsupported tell operation type: Nope',
    TellRefusedPattern: /^Tell operation refused \(\w+\): Fact$/,
    InvalidFactId: 'factId must be a non-empty string.',
    InvalidKnowers: 'knowerSubjectIds must be a non-empty array of non-empty strings.',
    FactNotFoundPrefix: 'Fact not found or removed: ',
    SubjectNotFoundPrefix: 'Subject not found: ',
    ExcludeThreadIdsType: 'excludeThreadIds must be an array.',
    ExcludeThreadIdsEntries: 'excludeThreadIds must contain non-empty strings.',
    FlashbackSuggestDisabled: 'Story event suggestions are disabled during a flashback.',
    FlashbackRepliesDisabled: 'The player character is not in this flashback and cannot suggest replies.',
  }),
  WarnScope: Object.freeze({
    MemoryUpdate: 'world_state.memory_update',
    BookPassExtract: 'world_state.book_pass_extract',
    BookPassAudit: 'world_state.book_pass_audit',
  }),
  Models: Object.freeze({
    [CampaignModelSettings.Settings.SlotNames.Scribe]: 'fake/memory',
    [CampaignModelSettings.Settings.SlotNames.Muse]: 'fake/memory',
    [CampaignModelSettings.Settings.SlotNames.BookPass]: 'fake/memory',
  }),
  Query: Object.freeze({
    Section: '?section=',
    Filter: '&query=',
    OnePerPage: '&limit=1',
    NegativeOffset: '?after=-1',
    OffsetNotNumber: '?after=many',
    AndNegativeOffset: '&after=-1',
    AndZeroLimit: '&limit=0',
  }),
  FactCount: 2,
  RelationCount: 1,
  ThreadCount: 1,
  RulingCount: 3,
  LegacyCounts: Object.freeze({ belongingCount: 1, relationCount: 1, total: 2 }),
  FirstCursor: '1',
  BrainReadsPerPass: 2,
  StoryFactType: 'Fact',
  FlashbackCastName: 'Oren',
  CampaignTitle: 'Memory routes campaign',
  SoloTitle: 'Memory routes solo campaign',
  PlayerName: 'Rowan',
  OtherName: 'Mara',
  HookText: 'A bell nobody rang.',
  HairCategory: 'hair',
  BelongingCategory: 'belonging',
  RelationCategory: 'relation',
  HairText: 'copper-red',
  BelongingText: 'a brass compass',
  RelationText: 'distrusts him',
  ThreadText: 'Audit the vault',
  EmptyScribeAnswer: '=== FACTS\n(none)',
  ThreadAnswer: '=== THREADS\nOPEN | Audit the vault | #2',
  TellAnswer: '=== SUBJECTS\nRowan | character\n=== FACTS\nRowan | hair | copper-red | #1',
  MuseAnswer: '<suggestion>A bell tolls.</suggestion>\n<option label="Check">I check the berth.</option>',
  SuggestText: '@: A bell tolls.',
  ReplyOptions: Object.freeze([Object.freeze({ label: 'Check', text: 'I check the berth.' })]),
  Instruction: 'Rowan has copper-red hair.',
  MigratedAt: '2026-01-01T00:00:00.000Z',
  KeptWarning: 'Kept.',
  AuditWarning: 'Audited.',
  BlankText: '   ',
  WrongType: 5,
  NotAList: 'not-a-list',
  BogusId: 'missing-memory-id',
  BogusFactId: 'F999',
  BogusSubjectId: 'S999',
  BogusSection: 'bogus',
  BogusAction: 'guess',
  BogusOperationType: 'Nope',
  MissingPosition: 999,
  AppliedCount: 2,
  AuditedCount: 3,
  SecondScene: 2,
  FirstScene: 1,
  BadSceneNumbers: Object.freeze([0, -1, 1.5, '1', null]),
  Location: 'Old quay',
  UpperHairQuery: 'COPPER',
  UpperThreadQuery: 'VAULT',
  SubjectQuery: 'mAr',
  EveryoneQuery: 'everyone',
  TargetQuery: 'mara',
  AbortEvent: 'abort',
  AbortMessage: 'The held model stand-in was aborted.',
  ClientMethod: HeldModelClient.prototype.complete.name,
  ThreeThreadsAnswer: [
    '=== THREADS',
    'OPEN | Audit the vault | #2',
    'OPEN | Find the ferryman | #2',
    'OPEN | Repair the bell rope | #2',
  ].join('\n'),
  ThreadsAnswered: 3,
  DistinctNumbers: 3,
  FailurePrefix: 'Memory failed for ',
  TempPrefix: 'worlds-routes-memory-test-',
  EnvApiKey: 'sk-routes-memory-env-secret',
});

const { Zero, One, BogusCampaignId, EmptyObjectBody, EmptyBody, MalformedBody, UnknownKey } = RouteTestServer.Sample;

const START_OPTIONS = Object.freeze({ tempPrefix: MEMORY_SUITE.TempPrefix, envApiKey: MEMORY_SUITE.EnvApiKey });

const { postRequest } = RouteTestServer;

const REDACTED_FAILURE = `${MEMORY_SUITE.FailurePrefix}${RouteTestServer.Text.Redacted}`;

const modelClient = RouteTestServer.completingClient(answerModel);

let shared = null;

/**
 * @param {{stage: string}} options
 * @returns {Promise<{text: string, spendId: null, truncated: boolean}>}
 */
async function answerModel({ stage }) {
  return RouteTestServer.textCompletion(
    stage === SpendStage.Muse ? MEMORY_SUITE.MuseAnswer : MEMORY_SUITE.EmptyScribeAnswer,
  );
}

/**
 * @param {string} campaignId
 * @returns {{read: string, update: string, bookPass: string, tell: string, suggest: string, conceal: string, replies: string}}
 */
function memoryPaths(campaignId) {
  const { Segment } = MEMORY_SUITE;
  return {
    read: RouteTestServer.collectionPath(campaignId, Segment.Memory),
    update: RouteTestServer.itemPath(campaignId, Segment.Memory, Segment.Update),
    bookPass: RouteTestServer.itemPath(campaignId, Segment.Memory, Segment.BookPass),
    tell: RouteTestServer.itemPath(campaignId, Segment.Memory, Segment.Tell),
    suggest: RouteTestServer.itemPath(campaignId, Segment.Memory, Segment.Muse),
    conceal: RouteTestServer.itemPath(campaignId, Segment.Book, Segment.Conceal),
    replies: RouteTestServer.itemPath(campaignId, Segment.Muse, Segment.Replies),
  };
}

/**
 * @param {string} campaignId
 * @param {string} body
 * @returns {Array<{method: string, path: string, body?: string}>}
 */
function ensembleRequests(campaignId, body) {
  const paths = memoryPaths(campaignId);
  return [
    { method: HttpMethod.Get, path: paths.read },
    ...[paths.update, paths.bookPass, paths.tell, paths.conceal].map(
      (path) => ({ method: HttpMethod.Post, path, body }),
    ),
  ];
}

/**
 * @param {string} campaignId
 * @param {string} body
 * @returns {Array<{method: string, path: string, body: string}>}
 */
function museRequests(campaignId, body) {
  const paths = memoryPaths(campaignId);
  return [paths.suggest, paths.replies].map((path) => ({ method: HttpMethod.Post, path, body }));
}

/**
 * @param {string} campaignId
 * @param {string} body
 * @returns {Array<{method: string, path: string, body?: string}>}
 */
function everyRequest(campaignId, body) {
  return [...ensembleRequests(campaignId, body), ...museRequests(campaignId, body)];
}

/**
 * @param {RouteTestServer} running
 * @returns {Promise<string>}
 * @throws {Error}
 */
async function createModelCampaign(running) {
  const campaignId = await running.createCampaignId(MEMORY_SUITE.CampaignTitle);
  const { store } = running.server;
  store.updateCampaign(campaignId, { models: MEMORY_SUITE.Models });
  store.setCampaignWorldStateMigratedAt(campaignId, null);
  return campaignId;
}

/**
 * @param {RouteTestServer} running
 * @returns {Promise<{campaignId: string, player: object, other: object}>}
 * @throws {Error}
 */
async function createStory(running) {
  const campaignId = await createModelCampaign(running);
  const { store } = running.server;
  const player = RouteTestServer.createPlayerCharacter(store, campaignId, MEMORY_SUITE.PlayerName);
  const other = RouteTestServer.createMainCharacter(store, campaignId, MEMORY_SUITE.OtherName);
  RouteTestServer.commitNarratorTurnPair(store, campaignId);
  return { campaignId, player, other };
}

/**
 * @param {string} campaignId
 * @param {string} characterName
 * @returns {string}
 * @throws {Error}
 */
function subjectIdOf(campaignId, characterName) {
  const { state } = new ScribeService({ store: shared.server.store }).loadState(campaignId);
  return state.subjects.find((subject) => subject.name === characterName).id;
}

/**
 * @param {string} campaignId
 * @param {{subject: string, category: string, target: string | null, text: string}} fields
 * @returns {string}
 * @throws {Error}
 */
function addFact(campaignId, fields) {
  const { store } = shared.server;
  const loaded = new ScribeService({ store }).loadState(campaignId);
  const added = ScribeLogCore.rule(loaded.log, loaded.state, {
    ...fields,
    type: ScribeLogCore.Ruling.AddFact,
    hidden: false,
    cite: null,
    position: Zero,
  });
  store.saveScribeBook(campaignId, {
    bookJson: JSON.stringify(loaded.log),
    lastTurnSeq: loaded.lastTurnSeq,
    dirty: false,
  });
  const [operation] = added.operations;
  return operation.fact;
}

/**
 * @param {import('node:test').TestContext} testContext
 * @returns {Promise<{campaignId: string, hairId: string, belongingId: string, relationId: string}>}
 * @throws {Error}
 */
async function createBook(testContext) {
  const { campaignId } = await createStory(shared);
  const completing = testContext.mock.method(
    modelClient,
    MEMORY_SUITE.ClientMethod,
    async () => RouteTestServer.textCompletion(MEMORY_SUITE.ThreadAnswer),
  );
  await shared.sendExpecting(postRequest(memoryPaths(campaignId).update), HttpStatus.Ok);
  completing.mock.restore();
  const playerSubject = subjectIdOf(campaignId, MEMORY_SUITE.PlayerName);
  const hairId = addFact(campaignId, {
    subject: playerSubject,
    category: MEMORY_SUITE.HairCategory,
    target: null,
    text: MEMORY_SUITE.HairText,
  });
  const belongingId = addFact(campaignId, {
    subject: playerSubject,
    category: MEMORY_SUITE.BelongingCategory,
    target: null,
    text: MEMORY_SUITE.BelongingText,
  });
  const relationId = addFact(campaignId, {
    subject: playerSubject,
    category: MEMORY_SUITE.RelationCategory,
    target: subjectIdOf(campaignId, MEMORY_SUITE.OtherName),
    text: MEMORY_SUITE.RelationText,
  });
  return { campaignId, hairId, belongingId, relationId };
}

/**
 * @param {import('node:test').TestContext} testContext
 * @param {Function} prototype
 * @param {string} methodName
 * @param {object} result
 * @returns {import('node:test').Mock<Function>}
 */
function standIn(testContext, prototype, methodName, result) {
  return testContext.mock.method(prototype, methodName, async () => result);
}

/**
 * @param {import('node:test').TestContext} testContext
 * @param {Function} prototype
 * @param {string} methodName
 * @returns {import('node:test').Mock<Function>}
 * @throws {Error}
 */
function failWithSecret(testContext, prototype, methodName) {
  return testContext.mock.method(prototype, methodName, async () => {
    throw new Error(`${MEMORY_SUITE.FailurePrefix}${MEMORY_SUITE.EnvApiKey}`);
  });
}

/**
 * @param {string} scope
 * @param {object} fields
 * @returns {void}
 * @throws {assert.AssertionError}
 */
function assertWarned(scope, fields) {
  const warned = shared.callsFor(RouteTestServer.Level.Warn, scope);
  assert.equal(warned.length, One, scope);
  const [[, , loggedFields]] = warned;
  assert.deepEqual(loggedFields, fields, scope);
}

/**
 * @param {string} campaignId
 * @param {string} name
 * @returns {void}
 * @throws {Error}
 */
function startFlashbackWithout(campaignId, name) {
  const { store } = shared.server;
  const character = RouteTestServer.createMainCharacter(store, campaignId, name);
  store.startFlashback({
    campaignId,
    mode: FlashbackMode.Told,
    povCharacterId: character.id,
    povName: character.name,
    location: MEMORY_SUITE.Location,
    castIds: [character.id],
  });
}

describe('Memory routes on Fastify', () => {
  before(async () => {
    shared = await RouteTestServer.start({ ...START_OPTIONS, serverOptions: { client: modelClient } });
  });

  after(async () => {
    if (shared !== null) {
      await shared.stop();
    }
  });

  it('reads each section with its counts, filters by query and pages by offset', async (testContext) => {
    const { campaignId, hairId, belongingId, relationId } = await createBook(testContext);
    const { Section, Query, LegacyCounts } = MEMORY_SUITE;
    const readPath = memoryPaths(campaignId).read;

    /**
     * @param {string} query
     * @returns {Promise<object>}
     * @throws {Error}
     */
    const read = async (query) => await shared.readOk(`${readPath}${query}`);

    const subjects = await read(EmptyBody);
    assert.equal(subjects.section, Section.Subjects);
    const names = subjects.items.map((item) => item.name);
    assert.ok(names.includes(MEMORY_SUITE.PlayerName) && names.includes(MEMORY_SUITE.OtherName));
    assert.deepEqual(subjects.counts, {
      subjects: subjects.total,
      facts: MEMORY_SUITE.FactCount,
      relations: MEMORY_SUITE.RelationCount,
      threads: MEMORY_SUITE.ThreadCount,
      rulings: MEMORY_SUITE.RulingCount,
    });
    assert.deepEqual(subjects.legacyWorldStateCounts, LegacyCounts);
    assert.equal(subjects.legacyWorldStateCount, LegacyCounts.total);
    const stored = shared.server.store.getCampaign(campaignId);
    assert.equal(subjects.dirty, shared.server.store.getScribeBook(campaignId).dirty);
    assert.equal(subjects.turnsSinceScribe, shared.server.store.countTurnsSinceScribe(campaignId));
    assert.equal(subjects.worldStateMigratedAt, stored.worldStateMigratedAt);
    assert.equal(subjects.relationshipsRestructuredAt, stored.relationshipsRestructuredAt);

    const sections = [
      [Section.Facts, [hairId, belongingId]],
      [Section.Relations, [relationId]],
      [Section.Rulings, [hairId, belongingId, relationId]],
    ];
    for (const [section, ids] of sections) {
      const listed = await read(`${Query.Section}${section}`);
      assert.deepEqual(RouteTestServer.listedIds(listed), ids, section);
      assert.equal(listed.nextCursor, null, section);
    }

    /**
     * @param {string} section
     * @param {string} query
     * @returns {Promise<object>}
     * @throws {Error}
     */
    const search = async (section, query) => await read(`${Query.Section}${section}${Query.Filter}${query}`);

    const threads = await search(Section.Threads, MEMORY_SUITE.UpperThreadQuery);
    assert.deepEqual(threads.items.map((item) => item.text), [MEMORY_SUITE.ThreadText]);
    const matchedSubjects = await search(Section.Subjects, MEMORY_SUITE.SubjectQuery);
    assert.deepEqual(matchedSubjects.items.map((item) => item.name), [MEMORY_SUITE.OtherName]);
    const filtered = [
      [Section.Facts, MEMORY_SUITE.UpperHairQuery, [hairId]],
      [Section.Facts, MEMORY_SUITE.EveryoneQuery, [hairId, belongingId]],
      [Section.Relations, MEMORY_SUITE.TargetQuery, [relationId]],
      [Section.Facts, MEMORY_SUITE.BogusId, []],
    ];
    for (const [section, query, ids] of filtered) {
      assert.deepEqual(RouteTestServer.listedIds(await search(section, query)), ids, query);
    }

    const pageQuery = `${Query.Section}${Section.Facts}${Query.OnePerPage}`;
    const firstPage = await read(pageQuery);
    assert.deepEqual(RouteTestServer.listedIds(firstPage), [hairId]);
    assert.deepEqual([firstPage.total, firstPage.nextCursor], [MEMORY_SUITE.FactCount, MEMORY_SUITE.FirstCursor]);
    const secondPage = await read(`${pageQuery}${RouteTestServer.Sample.AfterQueryPrefix}${firstPage.nextCursor}`);
    assert.deepEqual(RouteTestServer.listedIds(secondPage), [belongingId]);
    assert.equal(secondPage.nextCursor, null);
  });

  it('refuses a bad section, limit or offset on the read', async () => {
    const campaignId = await createModelCampaign(shared);
    const { Messages, BogusSection, Query } = MEMORY_SUITE;

    await shared.assertRejectsQueries(memoryPaths(campaignId).read, [
      [`${Query.Section}${BogusSection}${Query.AndZeroLimit}`, `${Messages.InvalidSectionPrefix}${BogusSection}`],
      [`${RouteTestServer.Sample.ZeroLimitQuery}${Query.AndNegativeOffset}`, RouteTestServer.Text.Limit],
      [RouteTestServer.Sample.LimitPastMaximumQuery, RouteTestServer.Text.Limit],
      [RouteTestServer.Sample.LimitNotNumberQuery, RouteTestServer.Text.Limit],
      [Query.NegativeOffset, Messages.Offset],
      [Query.OffsetNotNumber, Messages.Offset],
    ]);
  });

  it('updates the memory and reports what the scribe and the extractor did', async (testContext) => {
    const { campaignId } = await createStory(shared);
    const { store } = shared.server;
    store.setCampaignWorldStateMigratedAt(campaignId, MEMORY_SUITE.MigratedAt);
    const updating = testContext.mock.method(ScribeService.prototype, ScribeService.prototype.updateMemory.name);
    testContext.mock.method(
      modelClient,
      MEMORY_SUITE.ClientMethod,
      async () => RouteTestServer.textCompletion(MEMORY_SUITE.ThreeThreadsAnswer),
    );
    const extracting = standIn(
      testContext,
      WorldStateExtractorService.prototype,
      WorldStateExtractorService.prototype.extractPendingTurns.name,
      {
        appliedCount: MEMORY_SUITE.AppliedCount,
        warnings: [MEMORY_SUITE.KeptWarning, MEMORY_SUITE.BlankText, MEMORY_SUITE.WrongType],
      },
    );

    const answer = await shared.sendExpecting(
      { method: HttpMethod.Post, path: memoryPaths(campaignId).update },
      HttpStatus.Ok,
    );

    const [updateCall] = updating.mock.calls;
    const scribed = await updateCall.result;
    assert.deepEqual(answer, {
      updated: scribed.updated,
      lastTurnSeq: scribed.lastTurnSeq,
      scenesAdded: scribed.scenesAdded,
      operationsAdded: scribed.operationsAdded,
      dirty: false,
      worldStateApplied: MEMORY_SUITE.AppliedCount,
      warnings: [MEMORY_SUITE.KeptWarning],
    });
    assert.equal(answer.updated, true);
    assert.equal(answer.lastTurnSeq, scribed.lastTurnSeq);
    assert.equal(answer.scenesAdded, scribed.scenesAdded);
    assert.equal(answer.operationsAdded, scribed.operationsAdded);
    assert.equal(answer.operationsAdded, answer.scenesAdded + MEMORY_SUITE.ThreadsAnswered);
    assert.equal(
      new Set([answer.lastTurnSeq, answer.scenesAdded, answer.operationsAdded]).size,
      MEMORY_SUITE.DistinctNumbers,
    );
    assert.equal(store.getScribeBook(campaignId).lastTurnSeq, answer.lastTurnSeq);
    assert.deepEqual(RouteTestServer.lastReceived(extracting), { campaignId });
  });

  it('turns a failed extraction of an update into a redacted warning', async (testContext) => {
    const { campaignId } = await createStory(shared);
    shared.server.store.setCampaignWorldStateMigratedAt(campaignId, MEMORY_SUITE.MigratedAt);
    failWithSecret(
      testContext,
      WorldStateExtractorService.prototype,
      WorldStateExtractorService.prototype.extractPendingTurns.name,
    );
    shared.clearLog();

    const answer = await shared.sendExpecting(postRequest(memoryPaths(campaignId).update), HttpStatus.Ok);

    assert.deepEqual([answer.worldStateApplied, answer.warnings], [Zero, [REDACTED_FAILURE]]);
    assertWarned(MEMORY_SUITE.WarnScope.MemoryUpdate, { campaignId, error: REDACTED_FAILURE });
  });

  it('answers that no pass ran without asking the model when there is no scene', async (testContext) => {
    const campaignId = await createModelCampaign(shared);
    const completing = testContext.mock.method(modelClient, MEMORY_SUITE.ClientMethod);

    const answer = await shared.sendExpecting(
      { method: HttpMethod.Post, path: memoryPaths(campaignId).bookPass },
      HttpStatus.Ok,
    );

    assert.deepEqual(answer, {
      ran: false,
      sceneNumber: null,
      operationsAdded: Zero,
      threadsClosed: Zero,
      threadsOpened: Zero,
      factsEnded: Zero,
      skippedReason: BookPassService.Settings.SkippedReason.NoSceneTurns,
      worldStateAuditApplied: Zero,
      warnings: [],
    });
    assert.equal(completing.mock.callCount(), Zero);
  });

  it('runs a pass over a given scene and picks the prior or current one otherwise', async (testContext) => {
    const { campaignId } = await createStory(shared);
    const { store } = shared.server;
    const bookPassPath = memoryPaths(campaignId).bookPass;
    const running = testContext.mock.method(BookPassService.prototype, BookPassService.prototype.runForScene.name);
    const passed = { campaignId, sceneNumber: MEMORY_SUITE.FirstScene, force: true };

    const given = await shared.sendExpecting(
      postRequest(bookPassPath, { sceneNumber: MEMORY_SUITE.FirstScene }),
      HttpStatus.Ok,
    );

    const [runCall] = running.mock.calls;
    const summary = await runCall.result;
    assert.equal(summary.ran, true);
    assert.deepEqual(given, RouteTestServer.asJson({ ...summary, worldStateAuditApplied: Zero, warnings: [] }));
    assert.deepEqual(RouteTestServer.lastReceived(running), passed);

    await shared.sendExpecting(postRequest(bookPassPath), HttpStatus.Ok);
    assert.deepEqual(RouteTestServer.lastReceived(running), passed);
    const { sceneState } = store.getCampaign(campaignId);
    store.updateCampaign(campaignId, { sceneState: { ...sceneState, sceneNumber: MEMORY_SUITE.SecondScene } });
    await shared.sendExpecting(postRequest(bookPassPath), HttpStatus.Ok);
    assert.deepEqual(RouteTestServer.lastReceived(running), passed);
  });

  it('catches the world state up and audits the scene, or warns when either fails', async (testContext) => {
    const { campaignId } = await createStory(shared);
    shared.server.store.setCampaignWorldStateMigratedAt(campaignId, MEMORY_SUITE.MigratedAt);
    const { prototype } = WorldStateExtractorService;
    const { extractPendingTurns, auditScene } = prototype;
    const { FirstScene, KeptWarning, AuditWarning } = MEMORY_SUITE;
    const request = postRequest(memoryPaths(campaignId).bookPass);
    const failedFields = { campaignId, sceneNumber: FirstScene, error: REDACTED_FAILURE };
    standIn(testContext, BookPassService.prototype, BookPassService.prototype.runForScene.name, { ran: true });

    const extracting = failWithSecret(testContext, prototype, extractPendingTurns.name);
    const skipped = standIn(testContext, prototype, auditScene.name, null);
    shared.clearLog();
    const failedExtract = await shared.sendExpecting(request, HttpStatus.Ok);
    assert.deepEqual(failedExtract, { ran: true, worldStateAuditApplied: Zero, warnings: [REDACTED_FAILURE] });
    assert.equal(skipped.mock.callCount(), Zero);
    assertWarned(MEMORY_SUITE.WarnScope.BookPassExtract, failedFields);
    extracting.mock.restore();
    skipped.mock.restore();

    const caughtUp = standIn(testContext, prototype, extractPendingTurns.name, { warnings: [KeptWarning] });
    const audited = standIn(testContext, prototype, auditScene.name, {
      appliedCount: MEMORY_SUITE.AuditedCount,
      warnings: [AuditWarning],
    });
    const passed = await shared.sendExpecting(request, HttpStatus.Ok);
    assert.deepEqual(passed, {
      ran: true,
      worldStateAuditApplied: MEMORY_SUITE.AuditedCount,
      warnings: [KeptWarning, AuditWarning],
    });
    assert.equal(RouteTestServer.lastReceived(caughtUp).campaignId, campaignId);
    assert.deepEqual(RouteTestServer.lastReceived(audited), { campaignId, sceneNumber: FirstScene, force: true });
    audited.mock.restore();

    failWithSecret(testContext, prototype, auditScene.name);
    shared.clearLog();
    const failedAudit = await shared.sendExpecting(request, HttpStatus.Ok);
    assert.deepEqual(failedAudit.warnings, [KeptWarning, REDACTED_FAILURE]);
    assertWarned(MEMORY_SUITE.WarnScope.BookPassAudit, failedFields);
  });

  it('refuses a bad scene number and then an unconfigured model', async () => {
    const { campaignId } = await createStory(shared);
    const requestPath = memoryPaths(campaignId).bookPass;
    const { Messages, BadSceneNumbers } = MEMORY_SUITE;
    shared.server.store.updateCampaign(campaignId, {
      models: { ...MEMORY_SUITE.Models, [CampaignModelSettings.Settings.SlotNames.BookPass]: EmptyBody },
    });

    await shared.assertRejectsFields(HttpMethod.Post, requestPath, [
      ...BadSceneNumbers.map((sceneNumber) => [{ sceneNumber }, Messages.InvalidSceneNumber]),
      [{}, Messages.BookPassModelNotConfigured],
    ]);
  });

  it('refuses the pass while a brain round runs, before and again inside the lock', async (testContext) => {
    const { campaignId, other } = await createStory(shared);
    const { store } = shared.server;
    const request = postRequest(memoryPaths(campaignId).bookPass);
    const reading = testContext.mock.method(store, store.getRunningBrainRound.name, () => ({}));
    reading.mock.mockImplementationOnce(() => null);

    await shared.assertBusy([request]);
    assert.equal(reading.mock.callCount(), MEMORY_SUITE.BrainReadsPerPass);
    reading.mock.restore();

    RouteTestServer.openBrainRound(store, campaignId, { characterId: other.id, model: MEMORY_SUITE.Models.scribe });
    await shared.assertBusy([request]);
  });

  it('answers a missing book pass service after the shape checks', async (testContext) => {
    const campaignId = await createModelCampaign(shared);
    const url = await shared.serveRouteClass(testContext, MemoryRoutes, {
      campaignGate: new CampaignGate({ store: shared.server.store, turnEngine: Object.freeze({}) }),
      bookPassService: null,
    });
    const path = memoryPaths(campaignId).bookPass;

    await RouteTestServer.assertServedErrorAnswer(
      url,
      { method: HttpMethod.Post, path, body: EmptyObjectBody },
      HttpStatus.ServiceUnavailable,
      MEMORY_SUITE.Messages.BookPassUnavailable,
    );
    await RouteTestServer.assertServedErrorAnswer(
      url,
      { method: HttpMethod.Post, path, body: JSON.stringify({ sceneNumber: Zero }) },
      HttpStatus.BadRequest,
      MEMORY_SUITE.Messages.InvalidSceneNumber,
    );
  });

  it('refuses a bad action, unknown keys and bad shapes of a tell', async () => {
    const campaignId = await createModelCampaign(shared);
    const { Messages, Action, Label, WrongType, NotAList, BlankText } = MEMORY_SUITE;
    const unknown = { [UnknownKey]: true };

    await shared.assertRejectsFields(HttpMethod.Post, memoryPaths(campaignId).tell, [
      [{}, Messages.TellAction],
      [{ action: MEMORY_SUITE.BogusAction, ...unknown }, Messages.TellAction],
      [{ action: Action.Preview, ...unknown }, RouteTestServer.unsupportedMessage(Label.TellPreview)],
      [{ action: Action.Preview }, Messages.TellInstruction],
      [{ action: Action.Preview, instruction: BlankText }, Messages.TellInstruction],
      [{ action: Action.Preview, instruction: WrongType }, Messages.TellInstruction],
      [{ action: Action.Commit, ...unknown }, RouteTestServer.unsupportedMessage(Label.TellCommit)],
      [{ action: Action.Commit }, Messages.TellOperations],
      [{ action: Action.Commit, operations: NotAList }, Messages.TellOperations],
    ]);
  });

  it('previews a tell and commits its operations', async (testContext) => {
    const { campaignId } = await createStory(shared);
    const { store } = shared.server;
    const requestPath = memoryPaths(campaignId).tell;
    testContext.mock.method(
      modelClient,
      MEMORY_SUITE.ClientMethod,
      async () => RouteTestServer.textCompletion(MEMORY_SUITE.TellAnswer),
    );
    const committing = testContext.mock.method(ScribeService.prototype, ScribeService.prototype.tellCommit.name);
    const waiting = testContext.mock.method(TurnEngine.prototype, TurnEngine.prototype.awaitBookkeeping.name);

    const preview = await shared.sendExpecting(
      postRequest(requestPath, { action: MEMORY_SUITE.Action.Preview, instruction: MEMORY_SUITE.Instruction }),
      HttpStatus.Ok,
    );
    assert.ok(preview.changes.some((line) => line.includes(MEMORY_SUITE.HairText)));
    assert.equal(store.getScribeBook(campaignId), null);
    const [previewWait] = waiting.mock.calls;
    assert.ok(previewWait.arguments[One].signal instanceof AbortSignal);
    waiting.mock.resetCalls();

    const committed = await shared.sendExpecting(
      postRequest(requestPath, { action: MEMORY_SUITE.Action.Commit, operations: preview.operations }),
      HttpStatus.Ok,
    );

    const [commitCall] = committing.mock.calls;
    assert.deepEqual(committed, RouteTestServer.asJson(commitCall.result));
    assert.deepEqual(commitCall.arguments, [{ campaignId, operations: preview.operations }]);
    assert.notEqual(store.getScribeBook(campaignId), null);
    const [commitWait] = waiting.mock.calls;
    assert.deepEqual(commitWait.arguments, [campaignId, {}]);
  });

  it('answers the operations the scribe refuses with 400 or 409', async () => {
    const { campaignId } = await createStory(shared);
    const { Messages, Action } = MEMORY_SUITE;
    const requestPath = memoryPaths(campaignId).tell;

    /**
     * @param {unknown} operation
     * @returns {{method: string, path: string, body: string}}
     */
    const commit = (operation) => postRequest(requestPath, { action: Action.Commit, operations: [operation] });

    await shared.assertErrorAnswer(commit(null), HttpStatus.BadRequest, Messages.OperationItem);
    await shared.assertErrorAnswer(
      commit({ type: MEMORY_SUITE.BogusOperationType }),
      HttpStatus.BadRequest,
      Messages.UnknownOperationType,
    );
    await shared.assertErrorAnswer(
      commit({ type: ScribeLogCore.Ruling.ConcealFact }),
      HttpStatus.BadRequest,
      ScribeLogCore.Settings.InvalidOperation,
    );
    const refused = await shared.sendExpecting(
      commit({
        type: MEMORY_SUITE.StoryFactType,
        label: MEMORY_SUITE.BogusId,
        category: MEMORY_SUITE.HairCategory,
        text: MEMORY_SUITE.HairText,
        position: MEMORY_SUITE.MissingPosition,
        target: null,
        hidden: false,
      }),
      HttpStatus.BadRequest,
    );
    assert.match(refused.error, Messages.TellRefusedPattern);
    await shared.assertErrorAnswer(
      commit({ type: ScribeLogCore.Ruling.EditFact, fact: MEMORY_SUITE.BogusFactId, expected: {} }),
      HttpStatus.Conflict,
      ScribeLogCore.Settings.StaleState,
    );
  });

  it('conceals a fact and answers who knows it', async (testContext) => {
    const { campaignId, hairId } = await createBook(testContext);
    const playerSubject = subjectIdOf(campaignId, MEMORY_SUITE.PlayerName);
    const otherSubject = subjectIdOf(campaignId, MEMORY_SUITE.OtherName);
    const knowers = [playerSubject, otherSubject];

    const answer = await shared.sendExpecting(
      postRequest(memoryPaths(campaignId).conceal, {
        factId: ` ${hairId} `,
        knowerSubjectIds: [` ${otherSubject} `],
      }),
      HttpStatus.Ok,
    );

    const { revision } = JSON.parse(shared.server.store.getScribeBook(campaignId).bookJson);
    assert.deepEqual(answer, {
      ok: true,
      factId: hairId,
      knowers,
      book: {
        revision,
        factId: hairId,
        knowers,
        knownByLabels: [MEMORY_SUITE.PlayerName, MEMORY_SUITE.OtherName],
      },
    });
  });

  it('refuses a conceal by shape, by what the scribe refuses and while bookkeeping is pending', async (testContext) => {
    const { campaignId, hairId } = await createBook(testContext);
    const requestPath = memoryPaths(campaignId).conceal;
    const { Messages, BogusFactId, BogusSubjectId, BlankText, WrongType, NotAList } = MEMORY_SUITE;
    const knowerSubjectIds = [subjectIdOf(campaignId, MEMORY_SUITE.OtherName)];
    const badFactIds = [undefined, BlankText, WrongType];
    const badKnowers = [undefined, NotAList, [], [BlankText], [WrongType]];

    await shared.assertRejectsFields(HttpMethod.Post, requestPath, [
      ...badFactIds.map((factId) => [{ factId, knowerSubjectIds: NotAList }, Messages.InvalidFactId]),
      ...badKnowers.map((badList) => [{ factId: hairId, knowerSubjectIds: badList }, Messages.InvalidKnowers]),
      [{ factId: BogusFactId, knowerSubjectIds }, `${Messages.FactNotFoundPrefix}${BogusFactId}`],
      [
        { factId: hairId, knowerSubjectIds: [BogusSubjectId] },
        `${Messages.SubjectNotFoundPrefix}${BogusSubjectId}`,
      ],
    ]);

    testContext.mock.method(
      TurnEngine.prototype,
      TurnEngine.prototype.getBookkeepingStatus.name,
      () => ({ pending: true }),
    );
    await shared.assertBusy([postRequest(requestPath, { factId: hairId, knowerSubjectIds })]);
  });

  it('suggests a development and replies with what the model returned', async (testContext) => {
    const { campaignId } = await createStory(shared);
    shared.server.store.createCampaignHook(campaignId, { text: MEMORY_SUITE.HookText });
    const paths = memoryPaths(campaignId);
    const { prototype } = MuseService;
    const suggesting = testContext.mock.method(prototype, prototype.suggestDevelopment.name);
    const replying = testContext.mock.method(prototype, prototype.suggestPlayerReplies.name);

    const suggested = await shared.sendExpecting(postRequest(paths.suggest), HttpStatus.Ok);
    const replied = await shared.sendExpecting(postRequest(paths.replies), HttpStatus.Ok);

    const [suggestCall] = suggesting.mock.calls;
    assert.deepEqual(suggested, { suggestion: RouteTestServer.asJson(await suggestCall.result) });
    assert.equal(suggested.suggestion.text, MEMORY_SUITE.SuggestText);
    assert.deepEqual(RouteTestServer.lastReceived(suggesting), { campaignId, excludeThreadIds: [] });
    assert.deepEqual(replied, { options: MEMORY_SUITE.ReplyOptions });
    assert.deepEqual(RouteTestServer.lastReceived(replying), { campaignId, flashbackDraft: null });

    const excludeThreadIds = [suggested.suggestion.threadId];
    const excluded = await shared.sendExpecting(postRequest(paths.suggest, { excludeThreadIds }), HttpStatus.Ok);
    assert.deepEqual(RouteTestServer.lastReceived(suggesting), { campaignId, excludeThreadIds });
    assert.deepEqual(excluded, { suggestion: null });
  });

  it('serves a solo campaign on the muse routes without waiting for bookkeeping', async (testContext) => {
    const { store } = shared.server;
    const solo = store.createCampaign({ title: MEMORY_SUITE.SoloTitle, campaignType: CampaignType.Solo });
    store.updateCampaign(solo.id, { models: MEMORY_SUITE.Models });
    RouteTestServer.createPlayerCharacter(store, solo.id, MEMORY_SUITE.PlayerName);
    const ensembleId = await createModelCampaign(shared);
    const waiting = testContext.mock.method(TurnEngine.prototype, TurnEngine.prototype.awaitBookkeeping.name);
    const paths = memoryPaths(solo.id);

    assert.deepEqual(await shared.sendExpecting(postRequest(paths.suggest), HttpStatus.Ok), { suggestion: null });
    assert.deepEqual(
      await shared.sendExpecting(postRequest(paths.replies), HttpStatus.Ok),
      { options: MEMORY_SUITE.ReplyOptions },
    );
    assert.equal(waiting.mock.callCount(), Zero);

    await shared.sendExpecting(postRequest(memoryPaths(ensembleId).suggest), HttpStatus.Ok);
    assert.equal(waiting.mock.callCount(), One);
  });

  it('refuses bad excluded threads and a flashback the player is not part of', async () => {
    const { campaignId, other } = await createStory(shared);
    const paths = memoryPaths(campaignId);
    const { Messages, WrongType, NotAList, BlankText, EveryoneQuery } = MEMORY_SUITE;

    await shared.assertRejectsFields(HttpMethod.Post, paths.suggest, [
      [{ excludeThreadIds: WrongType }, Messages.ExcludeThreadIdsType],
      [{ excludeThreadIds: NotAList }, Messages.ExcludeThreadIdsType],
      [{ excludeThreadIds: [EmptyBody] }, Messages.ExcludeThreadIdsEntries],
      [{ excludeThreadIds: [BlankText] }, Messages.ExcludeThreadIdsEntries],
      [{ excludeThreadIds: [EveryoneQuery, WrongType] }, Messages.ExcludeThreadIdsEntries],
    ]);
    await shared.assertErrorAnswer(
      postRequest(paths.replies, {
        flashbackDraft: {
          mode: FlashbackMode.Told,
          povCharacterId: other.id,
          location: MEMORY_SUITE.Location,
        },
      }),
      HttpStatus.Conflict,
      Messages.FlashbackRepliesDisabled,
    );

    startFlashbackWithout(campaignId, MEMORY_SUITE.FlashbackCastName);
    await shared.assertErrorAnswer(
      postRequest(paths.suggest),
      HttpStatus.Conflict,
      Messages.FlashbackSuggestDisabled,
    );
    await shared.assertErrorAnswer(
      postRequest(paths.replies),
      HttpStatus.Conflict,
      Messages.FlashbackRepliesDisabled,
    );
  });

  it('refuses every model route with an unavailable model, naming its slots', async (testContext) => {
    const { campaignId } = await createStory(shared);
    const paths = memoryPaths(campaignId);
    const { SlotNames } = CampaignModelSettings.Settings;
    const blocking = testContext.mock.method(
      ModelAvailabilityService.prototype,
      ModelAvailabilityService.prototype.blockingMessage.name,
      () => RouteTestServer.Text.ModelBlocked,
    );
    const museOptions = { slots: [SlotNames.Muse], includeOverrides: false };
    const cases = [
      [postRequest(paths.update), undefined],
      [postRequest(paths.tell, { action: MEMORY_SUITE.Action.Commit, operations: [] }), undefined],
      [postRequest(paths.bookPass), { slots: [SlotNames.BookPass, SlotNames.Scribe], includeOverrides: false }],
      [postRequest(paths.suggest), museOptions],
      [postRequest(paths.replies), museOptions],
    ];

    for (const [request, options] of cases) {
      await shared.assertErrorAnswer(request, HttpStatus.Conflict, RouteTestServer.Text.ModelBlocked);
      assert.deepEqual(blocking.mock.calls.at(-One).arguments, [campaignId, options], request.path);
    }
  });

  it('refuses the writes while a turn is in flight, after their shape checks', async (testContext) => {
    const running = await RouteTestServer.startHeldForTest(testContext, START_OPTIONS);
    const campaignId = await running.createCampaignId(MEMORY_SUITE.CampaignTitle);
    const paths = memoryPaths(campaignId);
    const { Messages, Action, BogusFactId, BogusSubjectId } = MEMORY_SUITE;
    await running.holdTurn(campaignId);

    await running.assertBusy([
      postRequest(paths.update),
      postRequest(paths.bookPass),
      postRequest(paths.tell, { action: Action.Preview, instruction: MEMORY_SUITE.Instruction }),
      postRequest(paths.tell, { action: Action.Commit, operations: [] }),
      postRequest(paths.conceal, { factId: BogusFactId, knowerSubjectIds: [BogusSubjectId] }),
    ]);
    const shapes = [
      [paths.bookPass, { sceneNumber: Zero }, Messages.InvalidSceneNumber],
      [paths.tell, {}, Messages.TellAction],
      [paths.conceal, {}, Messages.InvalidFactId],
    ];
    for (const [requestPath, fields, message] of shapes) {
      await running.assertRejectsFields(HttpMethod.Post, requestPath, [[fields, message]]);
    }
    await running.readOk(paths.read);
  });

  it('serves the muse routes while a shared operation is held', async (testContext) => {
    const running = await RouteTestServer.startHeldForTest(testContext, START_OPTIONS);
    const campaignId = await running.createCampaignId(MEMORY_SUITE.CampaignTitle);
    const paths = memoryPaths(campaignId);
    await running.holdSharedOperation(campaignId);
    standIn(testContext, MuseService.prototype, MuseService.prototype.suggestPlayerReplies.name, { options: [] });

    assert.deepEqual(await running.sendExpecting(postRequest(paths.suggest), HttpStatus.Ok), { suggestion: null });
    assert.deepEqual(await running.sendExpecting(postRequest(paths.replies), HttpStatus.Ok), { options: [] });
  });

  it('aborts the model call of an update when the client goes away and frees the campaign', async (testContext) => {
    const { campaignId } = await createStory(shared);
    const request = { method: HttpMethod.Post, path: memoryPaths(campaignId).update };
    const entered = Promise.withResolvers();
    const held = Promise.withResolvers();
    testContext.after(() => {
      held.resolve();
    });
    const completing = testContext.mock.method(modelClient, MEMORY_SUITE.ClientMethod);
    completing.mock.mockImplementationOnce(async ({ signal }) => {
      entered.resolve(signal);
      await Promise.race([once(signal, MEMORY_SUITE.AbortEvent), held.promise]);
      throw new AbortError(MEMORY_SUITE.AbortMessage);
    });

    await shared.assertAbortsOnDisconnect(testContext, request, entered.promise);
    const answer = await shared.sendExpecting(request, HttpStatus.Ok);

    assert.equal(answer.updated, true);
  });

  it('requires an existing campaign, ensemble except for the muse routes, before the body', async () => {
    await shared.assertRequiresEnsembleCampaign(
      (campaignId) => ensembleRequests(campaignId, MalformedBody),
      MEMORY_SUITE.SoloTitle,
    );
    await shared.assertCampaignNotFound(museRequests(BogusCampaignId, MalformedBody), BogusCampaignId);
    await shared.assertCampaignNotFound(
      everyRequest(MEMORY_SUITE.Segment.Memory, EmptyObjectBody),
      MEMORY_SUITE.Segment.Memory,
    );
  });

  it('decodes encoded campaign ids', async () => {
    for (const [encodedId, decodedId] of RouteTestServer.EncodedIdCases) {
      await shared.assertCampaignNotFound(everyRequest(encodedId, EmptyObjectBody), decodedId);
    }
  });

  it('answers not found to an id where a fixed word is expected', async () => {
    const campaignId = await createModelCampaign(shared);
    const { Segment, BogusId } = MEMORY_SUITE;

    for (const segment of [Segment.Memory, Segment.Book, Segment.Muse]) {
      await shared.assertErrorAnswer(
        postRequest(RouteTestServer.itemPath(campaignId, segment, BogusId)),
        HttpStatus.NotFound,
        RequestChecks.NotFoundMessage,
      );
    }
  });

  it('accepts empty bodies where allowed and rejects bad and oversized ones', async () => {
    const campaignId = await createModelCampaign(shared);
    const paths = memoryPaths(campaignId);
    const { Label } = MEMORY_SUITE;

    for (const requestPath of [paths.update, paths.bookPass, paths.suggest, paths.replies]) {
      await shared.assertAcceptsWithoutJsonType([requestPath, requestPath], EmptyBody);
    }
    for (const requestPath of [paths.tell, paths.conceal]) {
      await shared.assertRejectsEmptyBody(HttpMethod.Post, requestPath);
    }
    for (const requestPath of [paths.update, paths.tell]) {
      await shared.assertRejectsUnparsedBodies(HttpMethod.Post, requestPath);
      await shared.assertPastLimitCloses(HttpMethod.Post, requestPath, Security.MaxBodyBytes);
    }
    await shared.assertRejectsUnknownKeys([
      [HttpMethod.Post, paths.bookPass, Label.BookPass],
      [HttpMethod.Post, paths.conceal, Label.Conceal],
      [HttpMethod.Post, paths.suggest, Label.Suggest],
      [HttpMethod.Post, paths.replies, Label.Replies],
    ]);
    await shared.sendExpecting(postRequest(paths.update, { [UnknownKey]: true }), HttpStatus.Ok);
  });

  it('redacts and logs a failing handler once', async (testContext) => {
    const campaignId = await createModelCampaign(shared);
    await shared.assertRedactedListFailure(
      testContext,
      shared.server.store.countTurnsSinceScribe.name,
      memoryPaths(campaignId).read,
    );
  });

  it('counts the read and the conceal in the api bucket and the rest in the llm bucket', async () => {
    const { buckets } = shared.rateLimiter;
    const { Llm, Api } = RouteBucket;
    const beforeRequests = buckets.length;

    for (const request of everyRequest(BogusCampaignId, EmptyObjectBody)) {
      await shared.send(request);
    }

    assert.deepEqual(buckets.slice(beforeRequests), [Api, Llm, Llm, Llm, Api, Llm, Llm]);
  });

  it('answers 405 with the security headers to every method a path does not list', async () => {
    const paths = memoryPaths(BogusCampaignId);

    for (const method of HttpMethod.Values) {
      const offered = method === HttpMethod.Get ? [paths.read] : [];
      const posted = method === HttpMethod.Post
        ? [paths.update, paths.bookPass, paths.tell, paths.suggest, paths.conceal, paths.replies]
        : [];
      const listed = [...offered, ...posted];
      await shared.assertMethodNotAllowedOnEach(
        method,
        Object.values(paths).filter((path) => !listed.includes(path)),
      );
    }
  });

  it('rejects bad constructor arguments', () => {
    RouteTestServer.assertRouteConstructor(MemoryRoutes, {
      bookPassService: Object.freeze({}),
      museService: Object.freeze({}),
      worldStateExtractorService: Object.freeze({}),
    });
  });
});
