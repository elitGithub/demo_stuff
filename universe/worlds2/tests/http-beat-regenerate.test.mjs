import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, describe, it } from 'node:test';
import { WorldsApi } from '../public/api.mjs';
import { BrainRoundService } from '../src/brain/BrainRoundService.mjs';
import { TurnEngine } from '../src/engine/TurnEngine.mjs';
import { RateLimiter } from '../src/http/RateLimiter.mjs';
import { Router } from '../src/http/Router.mjs';
import { ModelAvailabilityService } from '../src/openrouter/ModelAvailabilityService.mjs';
import { PedantService } from '../src/scribe/PedantService.mjs';
import { ScribeService } from '../src/scribe/ScribeService.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { AvatarToken } from '../src/store/enums/AvatarToken.mjs';
import { CampaignType } from '../src/store/enums/CampaignType.mjs';
import { CharacterTier } from '../src/store/enums/CharacterTier.mjs';
import { RefusalPolicy } from '../src/store/enums/RefusalPolicy.mjs';
import { SceneStyle } from '../src/store/enums/SceneStyle.mjs';
import { SceneType } from '../src/store/enums/SceneType.mjs';
import { SpeakerType } from '../src/store/enums/SpeakerType.mjs';
import { TurnMode } from '../src/store/enums/TurnMode.mjs';
import { createFakeModelCatalog } from './support/createFakeModelCatalog.mjs';

const SUITE = Object.freeze({
  InMemoryDb: ':memory:',
  TempPrefix: 'worlds-http-beat-regen-',
  SecretsFileName: 'secrets.json',
  SyncStateFileName: 'sync-state.json',
  LoopbackHost: '127.0.0.1',
  EphemeralPort: 0,
  CsrfToken: 'http-beat-regen-csrf-token',
  RateLimitHigh: 500,
  RateLimitOne: 1,
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  NoOdds: 0,
  ScribeIntervalTen: 10,
  StatusOk: 200,
  StatusNotFound: 404,
  StatusMethodNotAllowed: 405,
  StatusConflict: 409,
  StatusTooManyRequests: 429,
  MethodGet: 'GET',
  MethodPost: 'POST',
  HeaderOrigin: 'Origin',
  HeaderCsrf: 'X-Worlds-Csrf',
  OriginPrefix: 'http://127.0.0.1:',
  ApiCampaignsPrefix: '/api/campaigns/',
  LatestBeatsInfix: '/turns/latest/beats/',
  RegenerateSuffix: '/regenerate',
  ModelDirector: 'openrouter/director-http',
  ModelComposer: 'openrouter/composer-http',
  ModelMain: 'openrouter/main-http',
  ModelRecurring: 'openrouter/recurring-http',
  ModelScribe: 'openrouter/scribe-http',
  ModelPedant: 'openrouter/pedant-http',
  ModelMuse: 'openrouter/muse-http',
  ModelBrain: 'openrouter/brain-http',
  ModelUnserved: 'openrouter/unserved-dead-model',
  ModelOverrideGood: 'openrouter/override-good',
  LabelComposer: 'the composer slot',
  EmptyText: '',
  LineSeparator: '\n',
  ParagraphSeparator: '\n\n',
  FinishStop: 'stop',
  CampaignTitle: 'HTTP Beat Regen Chronicles',
  Premise: 'An iron gate bars the stair.',
  LocationGate: 'North Gate',
  TimeNight: 'Night',
  PlayerSlug: 'rowan',
  PlayerName: 'Rowan',
  PlayerInitials: 'RW',
  TarynSlug: 'taryn',
  TarynName: 'Taryn',
  TarynInitials: 'TR',
  LysandraSlug: 'lysandra',
  LysandraName: 'Lysandra',
  LysandraInitials: 'LY',
  WalkOnGuardName: 'Guard',
  UserTextOne: 'Rowan tests the iron bar.',
  UserTextTwo: 'Taryn checks the lock.',
  NarratorText: 'Rain streaks down the iron gate.',
  TarynOldText: 'The latch is frozen shut.',
  TarynNewText: 'The latch gives way with a sharp click.',
  LysandraText: 'Keep back until we see what lies beyond.',
  WalkOnText: 'Stay clear of the archway.',
  GlitchEarlyFlush: '<thoughts>Check the gate.</thoughts>\n<reply><|eot_id|></reply>\n<next>none</next>',
  EventPhase: 'phase',
  EventBeatDelta: 'beat_delta',
  EventBeatReset: 'beat_reset',
  EventCommitted: 'committed',
  EventDone: 'done',
  SseEventPrefix: 'event: ',
  SseDataPrefix: 'data: ',
  SseFrameSeparator: '\n\n',
  UnknownCampaignId: 'no-such-campaign',
  UnknownBeatId: 'no-such-beat',
  UnknownLabel: ' ',
  NonPlainArray: Object.freeze([]),
  NonPlainDate: new Date(0),
  InvalidNumericValue: 123,
  UnknownKeyModel: 'model',
  UnknownKeyExtra: 'extraKey',
  XmlThoughtsOpen: '<thoughts>',
  XmlThoughtsClose: '</thoughts>',
  XmlReplyOpen: '<reply>',
  XmlReplyClose: '</reply>',
  XmlNextOpen: '<next>',
  XmlNextClose: '</next>',
  NoneToken: 'none',
  GoalText: 'Check the gate.',
});

const tempDirs = [];

after(() => {
  for (const dirPath of tempDirs) {
    fs.rmSync(dirPath, { recursive: true, force: true });
  }
});

/**
 * @param {string} thoughts
 * @param {string} reply
 * @returns {string}
 */
function buildBrainXml(thoughts, reply) {
  return [
    `${SUITE.XmlThoughtsOpen}${thoughts}${SUITE.XmlThoughtsClose}`,
    `${SUITE.XmlReplyOpen}${reply}${SUITE.XmlReplyClose}`,
    `${SUITE.XmlNextOpen}${SUITE.NoneToken}${SUITE.XmlNextClose}`,
  ].join(SUITE.LineSeparator);
}

/**
 * @param {string} bodyText
 * @returns {Array<{event: string, data: unknown}>}
 * @throws {SyntaxError}
 */
function parseSseFrames(bodyText) {
  const frames = bodyText.split(SUITE.SseFrameSeparator).filter((chunk) => chunk.trim().length > SUITE.Zero);
  const events = [];
  for (const frame of frames) {
    let eventName = SUITE.EmptyText;
    let dataLine = SUITE.EmptyText;
    for (const line of frame.split(SUITE.LineSeparator)) {
      if (line.startsWith(SUITE.SseEventPrefix)) {
        eventName = line.slice(SUITE.SseEventPrefix.length).trim();
      } else if (line.startsWith(SUITE.SseDataPrefix)) {
        dataLine = line.slice(SUITE.SseDataPrefix.length).trim();
      }
    }
    if (eventName.length > SUITE.Zero) {
      events.push({
        event: eventName,
        data: dataLine.length > SUITE.Zero ? JSON.parse(dataLine) : null,
      });
    }
  }
  return events;
}

/**
 * @param {object} [options]
 * @returns {Promise<{server: http.Server, port: number, baseUrl: string, store: SqliteStore, router: Router, modelCatalog: object, queuedStreamResults: Array<string | (() => Promise<string>)>, campaign: object, player: object, taryn: object, lysandra: object, olderPair: object, latestPair: object}>}
 * @throws {Error}
 */
async function createBeatHttpHarness(options = {}) {
  const {
    llmRateLimit = SUITE.RateLimitHigh,
    unservedModels = [],
  } = options;
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), SUITE.TempPrefix));
  tempDirs.push(tempDir);

  const store = new SqliteStore(SUITE.InMemoryDb);
  store.updateSettings({
    models: {
      director: SUITE.ModelDirector,
      composer: SUITE.ModelComposer,
      main: SUITE.ModelMain,
      recurring: SUITE.ModelRecurring,
      scribe: SUITE.ModelScribe,
      pedant: SUITE.ModelPedant,
      muse: SUITE.ModelMuse,
      brainRound: SUITE.ModelBrain,
    },
    pedantEnabled: false,
    scribeInterval: SUITE.ScribeIntervalTen,
  });

  const campaign = store.createCampaign({
    title: SUITE.CampaignTitle,
    premise: SUITE.Premise,
    campaignType: CampaignType.Ensemble,
    refusalPolicy: RefusalPolicy.NonExplicitThenFallback,
    encounterPublicOdds: SUITE.NoOdds,
    encounterPrivateOdds: SUITE.NoOdds,
    timeRollOdds: SUITE.NoOdds,
    sceneState: {
      sceneNumber: SUITE.One,
      day: SUITE.One,
      timeLabel: SUITE.TimeNight,
      location: SUITE.LocationGate,
      sceneType: SceneType.Public,
      presentIds: [],
      remoteIds: [],
      style: SceneStyle.None,
    },
  });
  const player = store.createCharacter(campaign.id, {
    slug: SUITE.PlayerSlug,
    name: SUITE.PlayerName,
    isPlayer: true,
    tier: CharacterTier.Main,
    avatarToken: AvatarToken.Slate,
    avatarInitials: SUITE.PlayerInitials,
  });
  const taryn = store.createCharacter(campaign.id, {
    slug: SUITE.TarynSlug,
    name: SUITE.TarynName,
    tier: CharacterTier.Main,
    avatarToken: AvatarToken.Rose,
    avatarInitials: SUITE.TarynInitials,
  });
  const lysandra = store.createCharacter(campaign.id, {
    slug: SUITE.LysandraSlug,
    name: SUITE.LysandraName,
    tier: CharacterTier.Main,
    avatarToken: AvatarToken.Amber,
    avatarInitials: SUITE.LysandraInitials,
  });
  const participantIds = [player.id, taryn.id, lysandra.id];
  const updatedCampaign = store.updateCampaign(campaign.id, {
    playerCharacterId: player.id,
    sceneState: {
      ...campaign.sceneState,
      presentIds: participantIds,
    },
  });

  const olderPair = store.commitTurnPair({
    campaignId: campaign.id,
    userTurn: {
      mode: TurnMode.Normal,
      rawText: SUITE.UserTextOne,
      sceneNumber: SUITE.One,
      witnessIds: participantIds,
    },
    userBeat: {
      speakerType: SpeakerType.Player,
      characterId: player.id,
      speakerName: player.name,
      text: SUITE.UserTextOne,
      witnessIds: participantIds,
    },
    assistantTurn: {
      mode: TurnMode.Normal,
      rawText: SUITE.NarratorText,
      sceneNumber: SUITE.One,
      witnessIds: participantIds,
      truncated: false,
    },
    assistantBeats: [
      {
        speakerType: SpeakerType.Narrator,
        characterId: null,
        speakerName: SpeakerType.label(SpeakerType.Narrator),
        text: SUITE.NarratorText,
        witnessIds: participantIds,
      },
    ],
    nextSceneState: updatedCampaign.sceneState,
  });

  const latestPair = store.commitTurnPair({
    campaignId: campaign.id,
    userTurn: {
      mode: TurnMode.Normal,
      rawText: SUITE.UserTextTwo,
      sceneNumber: SUITE.One,
      witnessIds: participantIds,
    },
    userBeat: {
      speakerType: SpeakerType.Player,
      characterId: player.id,
      speakerName: player.name,
      text: SUITE.UserTextTwo,
      witnessIds: participantIds,
    },
    assistantTurn: {
      mode: TurnMode.Normal,
      rawText: [SUITE.WalkOnText, SUITE.NarratorText, SUITE.TarynOldText, SUITE.LysandraText].join(
        SUITE.ParagraphSeparator,
      ),
      sceneNumber: SUITE.One,
      witnessIds: participantIds,
      directorPlan: {
        directorMissed: false,
        sceneChanged: false,
        location: SUITE.LocationGate,
        sceneType: SceneType.Public,
        narratorDirective: SUITE.NarratorText,
        situation: SUITE.Premise,
        responders: [
          {
            characterId: taryn.id,
            slug: taryn.slug,
            name: taryn.name,
            reacting: SUITE.PlayerSlug,
            beatGoal: SUITE.GoalText,
          },
          {
            characterId: lysandra.id,
            slug: lysandra.slug,
            name: lysandra.name,
            reacting: SUITE.TarynSlug,
            beatGoal: SUITE.GoalText,
          },
        ],
        walkOnDirections: [],
      },
      truncated: false,
    },
    assistantBeats: [
      {
        speakerType: SpeakerType.Character,
        characterId: null,
        speakerName: SUITE.WalkOnGuardName,
        text: SUITE.WalkOnText,
        witnessIds: participantIds,
      },
      {
        speakerType: SpeakerType.Narrator,
        characterId: null,
        speakerName: SpeakerType.label(SpeakerType.Narrator),
        text: SUITE.NarratorText,
        witnessIds: participantIds,
      },
      {
        speakerType: SpeakerType.Character,
        characterId: taryn.id,
        speakerName: taryn.name,
        text: SUITE.TarynOldText,
        witnessIds: participantIds,
        mindPacket: {
          thoughts: SUITE.GoalText,
          next: SUITE.NoneToken,
          direction: { reacting: SUITE.PlayerSlug, beatGoal: SUITE.GoalText },
        },
      },
      {
        speakerType: SpeakerType.Character,
        characterId: lysandra.id,
        speakerName: lysandra.name,
        text: SUITE.LysandraText,
        witnessIds: participantIds,
      },
    ],
    nextSceneState: updatedCampaign.sceneState,
  });

  const queuedStreamResults = [];
  const client = {
    /**
     * @returns {Promise<object>}
     */
    async complete() {
      return {
        text: SUITE.EmptyText,
        truncated: false,
        spendId: null,
        refused: false,
        refusal: null,
        finishReason: SUITE.FinishStop,
      };
    },
    /**
     * @param {object} request
     * @returns {Promise<object>}
     */
    async stream(request) {
      const nextEntry = queuedStreamResults.shift();
      const rawText = typeof nextEntry === 'function'
        ? await nextEntry(request)
        : (nextEntry ?? buildBrainXml(SUITE.GoalText, SUITE.TarynNewText));
      if (typeof request.onDelta === 'function') {
        await request.onDelta(rawText);
      }
      return {
        text: rawText,
        truncated: false,
        spendId: null,
        refused: false,
        refusal: null,
        finishReason: SUITE.FinishStop,
      };
    },
  };

  const unservedSet = new Set(unservedModels);
  const allCatalogModels = [
    SUITE.ModelDirector,
    SUITE.ModelComposer,
    SUITE.ModelMain,
    SUITE.ModelRecurring,
    SUITE.ModelScribe,
    SUITE.ModelPedant,
    SUITE.ModelMuse,
    SUITE.ModelBrain,
    SUITE.ModelOverrideGood,
    ...unservedSet,
  ];
  const { catalog } = createFakeModelCatalog({
    modelIds: allCatalogModels,
    configuredIds: allCatalogModels,
    /**
     * @param {string} modelId
     * @returns {Response}
     */
    answerProvider: (modelId) => {
      if (unservedSet.has(modelId)) {
        return new Response(JSON.stringify({ data: { endpoints: [] } }), { status: SUITE.StatusOk });
      }
      return new Response(JSON.stringify({ data: { endpoints: [{ name: 'provider' }] } }), { status: SUITE.StatusOk });
    },
  });
  await catalog.listModels({ refresh: true });

  const scribeService = new ScribeService({ store, client, modelCatalog: catalog });
  const pedantService = new PedantService({ store, client, scribeService, modelCatalog: catalog });
  const modelAvailability = new ModelAvailabilityService({
    modelCatalog: catalog,
    store,
    scribeService,
  });
  const brainRoundService = new BrainRoundService({
    store,
    client,
    scribeService,
    modelCatalog: catalog,
    modelAvailability,
  });
  const turnEngine = new TurnEngine({
    store,
    client,
    scribeService,
    pedantService,
    brainRoundService,
    modelCatalog: catalog,
  });
  const museService = {
    suggestDevelopment: async () => SUITE.NarratorText,
    suggestPlayerReplies: async () => ({ suggestions: [] }),
  };
  const router = new Router({
    config: {
      secretsPath: path.join(tempDir, SUITE.SecretsFileName),
      syncStatePath: path.join(tempDir, SUITE.SyncStateFileName),
      envApiKey: null,
      r2: null,
    },
    store,
    client,
    scribeService,
    pedantService,
    museService,
    brainRoundService,
    turnEngine,
    publicDir: tempDir,
    csrfToken: SUITE.CsrfToken,
    port: SUITE.EphemeralPort,
    rateLimiter: new RateLimiter({ apiLimit: SUITE.RateLimitHigh, llmLimit: llmRateLimit }),
    modelCatalog: catalog,
    modelAvailability,
  });

  const server = http.createServer((request, response) => {
    router.handle(request, response);
  });
  await new Promise((resolve) => server.listen(SUITE.EphemeralPort, SUITE.LoopbackHost, resolve));
  const { port } = server.address();
  router.setPort(port);

  return {
    server,
    port,
    baseUrl: `${SUITE.OriginPrefix}${port}`,
    store,
    router,
    modelCatalog: catalog,
    queuedStreamResults,
    campaign: updatedCampaign,
    player,
    taryn,
    lysandra,
    olderPair,
    latestPair,
  };
}

/**
 * @param {string} baseUrl
 * @param {string} campaignId
 * @param {string} beatId
 * @returns {string}
 */
function beatRegenerateUrl(baseUrl, campaignId, beatId) {
  return `${baseUrl}${SUITE.ApiCampaignsPrefix}${encodeURIComponent(campaignId)}${SUITE.LatestBeatsInfix}${encodeURIComponent(beatId)}${SUITE.RegenerateSuffix}`;
}

describe('ModelAvailabilityService.blockingMessageForModel', () => {
  it('blocks only unserved target models and validates options strictly', async () => {
    const store = new SqliteStore(SUITE.InMemoryDb);
    const client = {
      /**
       * @returns {Promise<object>}
       */
      async complete() {
        return { text: SUITE.EmptyText, truncated: false, spendId: null, refused: false, refusal: null, finishReason: SUITE.FinishStop };
      },
      /**
       * @returns {Promise<object>}
       */
      async stream() {
        return { text: SUITE.EmptyText, truncated: false, spendId: null, refused: false, refusal: null, finishReason: SUITE.FinishStop };
      },
    };
    const { catalog } = createFakeModelCatalog({
      modelIds: [SUITE.ModelComposer, SUITE.ModelUnserved],
      configuredIds: [SUITE.ModelComposer, SUITE.ModelUnserved],
      /**
       * @param {string} modelId
       * @returns {Response}
       */
      answerProvider: (modelId) => {
        if (modelId === SUITE.ModelUnserved) {
          return new Response(JSON.stringify({ data: { endpoints: [] } }), { status: SUITE.StatusOk });
        }
        return new Response(JSON.stringify({ data: { endpoints: [{ name: 'provider' }] } }), { status: SUITE.StatusOk });
      },
    });
    await catalog.listModels({ refresh: true });
    const scribeService = new ScribeService({ store, client, modelCatalog: catalog });
    const availability = new ModelAvailabilityService({ modelCatalog: catalog, store, scribeService });

    assert.equal(
      availability.blockingMessageForModel({ modelId: SUITE.ModelComposer, label: SUITE.LabelComposer }),
      null,
    );
    assert.equal(
      availability.blockingMessageForModel({ modelId: SUITE.EmptyText, label: SUITE.LabelComposer }),
      null,
    );
    const blocked = availability.blockingMessageForModel({
      modelId: SUITE.ModelUnserved,
      label: SUITE.LabelComposer,
    });
    assert.ok(blocked !== null);
    assert.ok(blocked.includes(SUITE.LabelComposer));
    assert.ok(blocked.includes(SUITE.ModelUnserved));

    assert.throws(() => availability.blockingMessageForModel(SUITE.NonPlainArray), TypeError);
    assert.throws(() => availability.blockingMessageForModel(SUITE.NonPlainDate), TypeError);
    assert.throws(
      () => availability.blockingMessageForModel({
        [SUITE.UnknownKeyModel]: SUITE.ModelComposer,
        label: SUITE.LabelComposer,
      }),
      RangeError,
    );
    assert.throws(
      () => availability.blockingMessageForModel({
        modelId: SUITE.ModelComposer,
        label: SUITE.LabelComposer,
        [SUITE.UnknownKeyExtra]: true,
      }),
      RangeError,
    );
    assert.throws(
      () => availability.blockingMessageForModel({
        modelId: SUITE.ModelComposer,
        label: SUITE.InvalidNumericValue,
      }),
      TypeError,
    );
    assert.throws(
      () => availability.blockingMessageForModel({
        modelId: SUITE.InvalidNumericValue,
        label: SUITE.LabelComposer,
      }),
      TypeError,
    );
    assert.throws(
      () => availability.blockingMessageForModel({ modelId: SUITE.ModelComposer, label: SUITE.UnknownLabel }),
      RangeError,
    );
  });
});

describe('POST /api/campaigns/:id/turns/latest/beats/:beatId/regenerate and WorldsApi.regenerateBeat', () => {
  it('streams phase, beat_delta, beat_reset, committed, and done via WorldsApi.regenerateBeat and preserves other beats', async () => {
    const harness = await createBeatHttpHarness();
    try {
      const tarynBeat = harness.latestPair.assistantTurn.beats[SUITE.Two];
      const lysandraBeat = harness.latestPair.assistantTurn.beats[SUITE.Three];
      harness.queuedStreamResults.push(
        SUITE.GlitchEarlyFlush,
        buildBrainXml(SUITE.GoalText, SUITE.TarynNewText),
      );

      const api = new WorldsApi({
        baseUrl: harness.baseUrl,
        csrfToken: SUITE.CsrfToken,
        /**
         * @param {string | URL | Request} requestUrl
         * @param {RequestInit} requestInit
         * @returns {Promise<Response>}
         * @throws {Error}
         */
        fetchImpl: async (requestUrl, requestInit) => {
          return await globalThis.fetch(requestUrl, {
            ...requestInit,
            headers: {
              ...requestInit.headers,
              [SUITE.HeaderOrigin]: harness.baseUrl,
            },
          });
        },
      });

      const events = [];
      await api.regenerateBeat(harness.campaign.id, tarynBeat.id, {
        onEvent: (payload) => {
          events.push(payload);
        },
      });

      assert.ok(
        events.some((entry) => entry.event === SUITE.EventPhase && entry.data.targetBeatId === tarynBeat.id),
      );
      assert.ok(
        events.some((entry) => entry.event === SUITE.EventBeatReset && entry.data.targetBeatId === tarynBeat.id),
      );
      assert.ok(
        events.some((entry) => entry.event === SUITE.EventBeatDelta && entry.data.targetBeatId === tarynBeat.id),
      );
      const committedEvent = events.find((entry) => entry.event === SUITE.EventCommitted);
      assert.ok(committedEvent !== undefined);
      assert.equal(committedEvent.data.assistantTurn.beats[SUITE.Two].text, SUITE.TarynNewText);
      assert.equal(committedEvent.data.assistantTurn.beats[SUITE.Three].id, lysandraBeat.id);
      assert.equal(committedEvent.data.assistantTurn.beats[SUITE.Three].text, lysandraBeat.text);
      const doneEvent = events.find((entry) => entry.event === SUITE.EventDone);
      assert.ok(doneEvent !== undefined);
      assert.equal(doneEvent.data.assistantTurn.beats[SUITE.Two].text, SUITE.TarynNewText);
    } finally {
      await new Promise((resolve) => harness.server.close(resolve));
    }
  });

  it('enforces 405, 404, 409 eligibility/model/lock guards and ignores unserved unrelated overrides or proseFallback', async () => {
    const harness = await createBeatHttpHarness({
      unservedModels: [SUITE.ModelUnserved],
    });
    try {
      const walkOnBeat = harness.latestPair.assistantTurn.beats[SUITE.Zero];
      const tarynBeat = harness.latestPair.assistantTurn.beats[SUITE.Two];
      const olderBeat = harness.olderPair.assistantTurn.beats[SUITE.Zero];
      const playerBeat = harness.latestPair.userTurn.beats[SUITE.Zero];

      const getResp = await fetch(beatRegenerateUrl(harness.baseUrl, harness.campaign.id, tarynBeat.id), {
        method: SUITE.MethodGet,
      });
      assert.equal(getResp.status, SUITE.StatusMethodNotAllowed);

      const postHeaders = {
        [SUITE.HeaderOrigin]: harness.baseUrl,
        [SUITE.HeaderCsrf]: SUITE.CsrfToken,
      };
      const badCampaignResp = await fetch(
        beatRegenerateUrl(harness.baseUrl, SUITE.UnknownCampaignId, tarynBeat.id),
        { method: SUITE.MethodPost, headers: postHeaders },
      );
      assert.equal(badCampaignResp.status, SUITE.StatusNotFound);

      const emptyCampaign = harness.store.createCampaign({
        title: SUITE.CampaignTitle,
        premise: SUITE.Premise,
      });
      const noTurnResp = await fetch(
        beatRegenerateUrl(harness.baseUrl, emptyCampaign.id, tarynBeat.id),
        { method: SUITE.MethodPost, headers: postHeaders },
      );
      assert.equal(noTurnResp.status, SUITE.StatusNotFound);

      const unknownBeatResp = await fetch(
        beatRegenerateUrl(harness.baseUrl, harness.campaign.id, SUITE.UnknownBeatId),
        { method: SUITE.MethodPost, headers: postHeaders },
      );
      assert.equal(unknownBeatResp.status, SUITE.StatusNotFound);

      const olderBeatResp = await fetch(
        beatRegenerateUrl(harness.baseUrl, harness.campaign.id, olderBeat.id),
        { method: SUITE.MethodPost, headers: postHeaders },
      );
      assert.equal(olderBeatResp.status, SUITE.StatusNotFound);

      const userBeatResp = await fetch(
        beatRegenerateUrl(harness.baseUrl, harness.campaign.id, playerBeat.id),
        { method: SUITE.MethodPost, headers: postHeaders },
      );
      assert.equal(userBeatResp.status, SUITE.StatusNotFound);

      const walkOnResp = await fetch(
        beatRegenerateUrl(harness.baseUrl, harness.campaign.id, walkOnBeat.id),
        { method: SUITE.MethodPost, headers: postHeaders },
      );
      assert.equal(walkOnResp.status, SUITE.StatusConflict);

      harness.store.updateCharacter(harness.campaign.id, harness.lysandra.id, {
        modelOverride: SUITE.ModelUnserved,
      });
      harness.store.updateSettings({
        models: {
          proseFallback: SUITE.ModelUnserved,
        },
      });
      harness.queuedStreamResults.push(buildBrainXml(SUITE.GoalText, SUITE.TarynNewText));
      const nonBlockedResp = await fetch(
        beatRegenerateUrl(harness.baseUrl, harness.campaign.id, tarynBeat.id),
        { method: SUITE.MethodPost, headers: postHeaders },
      );
      assert.equal(nonBlockedResp.status, SUITE.StatusOk);
      const nonBlockedEvents = parseSseFrames(await nonBlockedResp.text());
      assert.ok(nonBlockedEvents.some((entry) => entry.event === SUITE.EventDone));

      harness.store.updateCharacter(harness.campaign.id, harness.taryn.id, {
        modelOverride: SUITE.ModelUnserved,
      });
      const unservedOverrideResp = await fetch(
        beatRegenerateUrl(harness.baseUrl, harness.campaign.id, tarynBeat.id),
        { method: SUITE.MethodPost, headers: postHeaders },
      );
      assert.equal(unservedOverrideResp.status, SUITE.StatusConflict);

      harness.store.updateCharacter(harness.campaign.id, harness.taryn.id, {
        modelOverride: SUITE.ModelOverrideGood,
      });

      let releaseSlowStream;
      const slowEntered = new Promise((resolve) => {
        harness.queuedStreamResults.push(async () => {
          resolve();
          await new Promise((doneResolve) => {
            releaseSlowStream = doneResolve;
          });
          return buildBrainXml(SUITE.GoalText, SUITE.TarynNewText);
        });
      });

      const inFlightPromise = fetch(
        beatRegenerateUrl(harness.baseUrl, harness.campaign.id, tarynBeat.id),
        { method: SUITE.MethodPost, headers: postHeaders },
      );
      await slowEntered;
      const busyResp = await fetch(
        beatRegenerateUrl(harness.baseUrl, harness.campaign.id, tarynBeat.id),
        { method: SUITE.MethodPost, headers: postHeaders },
      );
      assert.equal(busyResp.status, SUITE.StatusConflict);
      releaseSlowStream();
      const finishedResp = await inFlightPromise;
      assert.equal(finishedResp.status, SUITE.StatusOk);
      await finishedResp.text();

      harness.store.updateCharacter(harness.campaign.id, harness.taryn.id, { archived: true });
      const archivedResp = await fetch(
        beatRegenerateUrl(harness.baseUrl, harness.campaign.id, tarynBeat.id),
        { method: SUITE.MethodPost, headers: postHeaders },
      );
      assert.equal(archivedResp.status, SUITE.StatusConflict);

      const exitTurn = harness.store.commitStandaloneAssistantTurn({
        campaignId: harness.campaign.id,
        assistantTurn: {
          mode: TurnMode.Encounter,
          rawText: SUITE.NarratorText,
          sceneNumber: SUITE.Two,
          witnessIds: [harness.player.id],
          directorPlan: {
            flashbackExit: { flashbackId: 'fb-http-exit' },
          },
          truncated: false,
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: SpeakerType.label(SpeakerType.Narrator),
            text: SUITE.NarratorText,
            witnessIds: [harness.player.id],
          },
        ],
        nextSceneState: harness.campaign.sceneState,
        sceneStateBefore: harness.campaign.sceneState,
      });
      const flashbackExitResp = await fetch(
        beatRegenerateUrl(
          harness.baseUrl,
          harness.campaign.id,
          exitTurn.assistantTurn.beats[SUITE.Zero].id,
        ),
        { method: SUITE.MethodPost, headers: postHeaders },
      );
      assert.equal(flashbackExitResp.status, SUITE.StatusConflict);
    } finally {
      await new Promise((resolve) => harness.server.close(resolve));
    }
  });

  it('applies LLM bucket rate limiting via isLlmRoute', async () => {
    const harness = await createBeatHttpHarness({ llmRateLimit: SUITE.RateLimitOne });
    try {
      const tarynBeat = harness.latestPair.assistantTurn.beats[SUITE.Two];
      const postHeaders = {
        [SUITE.HeaderOrigin]: harness.baseUrl,
        [SUITE.HeaderCsrf]: SUITE.CsrfToken,
      };
      harness.queuedStreamResults.push(buildBrainXml(SUITE.GoalText, SUITE.TarynNewText));
      const firstResp = await fetch(
        beatRegenerateUrl(harness.baseUrl, harness.campaign.id, tarynBeat.id),
        { method: SUITE.MethodPost, headers: postHeaders },
      );
      assert.equal(firstResp.status, SUITE.StatusOk);
      await firstResp.text();

      const secondResp = await fetch(
        beatRegenerateUrl(harness.baseUrl, harness.campaign.id, tarynBeat.id),
        { method: SUITE.MethodPost, headers: postHeaders },
      );
      assert.equal(secondResp.status, SUITE.StatusTooManyRequests);
    } finally {
      await new Promise((resolve) => harness.server.close(resolve));
    }
  });
});
