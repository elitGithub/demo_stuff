import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { BrainRoundRequest } from '../src/brain/BrainRoundRequest.mjs';
import { BrainRoundService } from '../src/brain/BrainRoundService.mjs';
import { BrainSummaryRequest } from '../src/brain/BrainSummaryRequest.mjs';
import { ContentGuidance } from '../src/engine/ContentGuidance.mjs';
import { RequestBudget } from '../src/engine/RequestBudget.mjs';
import { OpenRouterClient } from '../src/openrouter/OpenRouterClient.mjs';
import { ReplyLogAction } from '../src/openrouter/ReplyLogAction.mjs';
import { ScribeService } from '../src/scribe/ScribeService.mjs';
import { AbortError } from '../src/store/AbortError.mjs';
import { CharacterCard } from '../src/store/CharacterCard.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { AvatarToken } from '../src/store/enums/AvatarToken.mjs';
import { CharacterTier } from '../src/store/enums/CharacterTier.mjs';
import { EntryKind } from '../src/store/enums/EntryKind.mjs';
import { ReasoningEffort } from '../src/store/enums/ReasoningEffort.mjs';
import { RefusalPolicy } from '../src/store/enums/RefusalPolicy.mjs';
import { RoundCharacterState } from '../src/store/enums/RoundCharacterState.mjs';
import { RoundState } from '../src/store/enums/RoundState.mjs';
import { SceneType } from '../src/store/enums/SceneType.mjs';
import { SpeakerType } from '../src/store/enums/SpeakerType.mjs';
import { TurnMode } from '../src/store/enums/TurnMode.mjs';

const BrainRefusalSuite = Object.freeze({
  SuiteName: 'Task 3: BrainRoundRequest, BrainSummaryRequest, and BrainRoundService refusal routing',
  MemoryDb: ':memory:',
  ApiKey: 'sk-test-brain-refusal',
  StatusOk: 200,
  ContentTypeHeader: 'content-type',
  JsonContentType: 'application/json',
  FinishStop: 'stop',
  FinishContentFilter: 'content_filter',
  EmptyText: '',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  PrimaryBrainModel: 'openai/gpt-4.1',
  PrimaryScribeModel: 'openai/gpt-4.1-mini',
  LogicFallbackModel: 'deepseek/deepseek-brain-fallback',
  LargeContext: 128000,
  SmallFallbackContext: 5650,
  TooSmallForNewestTurnFallbackContext: 3900,
  TooSmallForMandatoryFallbackContext: 2700,
  NewestTurnTooBigPhrase: 'newest turn does not fit',
  MandatoryTooBigPhrase: 'Mandatory prompt exceeds context budget',
  FallbackSampling: Object.freeze({
    temperature: 0.22,
    minP: null,
    frequencyPenalty: null,
    presencePenalty: null,
    reasoning: ReasoningEffort.None,
  }),
  CampaignTitle: 'Salt Road',
  CampaignPremise: 'A merchant caravan negotiates winter passage.',
  StyleNotes: 'Measured and grounded.',
  PlayerName: 'Frost',
  PlayerSlug: 'frost',
  CharName: 'Lize',
  CharSlug: 'lize',
  CharPersonality: 'Sharp-eyed quartermaster.',
  Location: 'Waystation',
  TimeLabel: 'Evening',
  ApiRefusalReason: 'Content policy violation.',
  InlineRefusal: "I'm sorry, I cannot fulfill this explicit roleplay request.",
  MalformedBrainText: 'Lize has grown more cautious after the harbor dispute.',
  RepairedBrainXml: '<add kind="belief">Frost keeps his promises even under pressure.</add>',
  SummaryLine: 'Frost and Lize settled the supply dispute before dusk.',
  SummaryXml: '<summary>Frost and Lize settled the supply dispute before dusk.</summary>',
  UserFiller: 'Frost reviews the supply manifest while rain batters the wagon canvas. ',
  AssistantFiller: 'Lize tallies the lanterns and checks the axle pins before nightfall. ',
  FillerRepeat: 55,
  TurnCount: 6,
  SmallBrainRoundTurns: 10,
  ExtraSummaryPairCount: 7,
  MinPromptTokens: 120,
  CompletionTokens: 35,
  CostUsd: 0.0012,
});

describe(BrainRefusalSuite.SuiteName, () => {
  const suite = BrainRefusalSuite;

  /**
   * @param {ReadonlyArray<object>} responses
   * @param {{store: SqliteStore, replyLogCalls?: Array<object>}} options
   * @returns {{client: OpenRouterClient, calls: Array<object>}}
   * @throws {TypeError | RangeError}
   */
  function createBrainClient(responses, { store, replyLogCalls = [] }) {
    const queue = [...responses];
    const calls = [];
    const replyLog = {
      /**
       * @param {object} entry
       * @returns {void}
       */
      append(entry) {
        replyLogCalls.push(entry);
      },
    };
    const client = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      retryOptions: {
        delaysMs: [suite.Zero],
        wait: async () => {},
      },
      onSpend: (spendDto) => store.recordSpend(spendDto),
      replyLog,
      fetchImpl: async (url, init) => {
        const body = JSON.parse(init.body);
        const callIndex = calls.length;
        calls.push(body);
        const entry = queue.shift();
        if (entry === undefined) {
          throw new Error(`Unexpected Brain client call #${callIndex}.`);
        }
        const computedUsage = {
          prompt_tokens: Math.max(
            suite.MinPromptTokens,
            Math.ceil(JSON.stringify(body.messages).length / RequestBudget.StartingCharsPerToken),
          ),
          completion_tokens: suite.CompletionTokens,
          cost: suite.CostUsd,
        };
        return new Response(
          JSON.stringify({
            choices: [
              {
                message: {
                  content: entry.content === undefined ? (entry.text ?? suite.EmptyText) : entry.content,
                  ...(entry.refusal !== undefined ? { refusal: entry.refusal } : {}),
                },
                finish_reason: entry.finishReason ?? suite.FinishStop,
              },
            ],
            usage: computedUsage,
          }),
          { status: suite.StatusOk, headers: { [suite.ContentTypeHeader]: suite.JsonContentType } },
        );
      },
    });
    return { client, calls };
  }

  /**
   * @param {string} refusalPolicy
   * @returns {{store: SqliteStore, campaign: object, frost: object, lize: object}}
   * @throws {Error}
   */
  function createBrainWorld(refusalPolicy) {
    const store = new SqliteStore(suite.MemoryDb);
    const campaign = store.createCampaign({
      title: suite.CampaignTitle,
      premise: suite.CampaignPremise,
      styleNotes: suite.StyleNotes,
      refusalPolicy,
      sceneState: {
        sceneNumber: suite.One,
        day: suite.One,
        timeLabel: suite.TimeLabel,
        location: suite.Location,
        sceneType: SceneType.Public,
        presentIds: [],
        remoteIds: [],
        offscreenNotes: {},
      },
    });
    const frost = store.createCharacter(campaign.id, {
      name: suite.PlayerName,
      slug: suite.PlayerSlug,
      tier: CharacterTier.Main,
      isPlayer: true,
      avatarToken: AvatarToken.Default,
      card: CharacterCard.empty(),
    });
    const lize = store.createCharacter(campaign.id, {
      name: suite.CharName,
      slug: suite.CharSlug,
      tier: CharacterTier.Main,
      avatarToken: AvatarToken.Default,
      card: CharacterCard.fromObject({ personalitySummary: suite.CharPersonality }),
    });
    store.updateCampaign(campaign.id, {
      playerCharacterId: frost.id,
      models: {
        brainRound: suite.PrimaryBrainModel,
        scribe: suite.PrimaryScribeModel,
        logicFallback: suite.LogicFallbackModel,
      },
      sampling: {
        logicFallback: suite.FallbackSampling,
      },
      sceneState: {
        ...campaign.sceneState,
        presentIds: [frost.id, lize.id],
      },
    });
    const userBody = suite.UserFiller.repeat(suite.FillerRepeat);
    const assistantBody = suite.AssistantFiller.repeat(suite.FillerRepeat);
    for (let turnIndex = suite.One; turnIndex <= suite.TurnCount; turnIndex += suite.One) {
      store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: `${turnIndex}: ${userBody}`,
          witnessIds: [frost.id, lize.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: frost.id,
          speakerName: frost.name,
          text: `${turnIndex}: ${userBody}`,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: `${turnIndex}: ${assistantBody}`,
          witnessIds: [frost.id, lize.id],
        },
        assistantBeats: [{
          speakerType: SpeakerType.Character,
          characterId: lize.id,
          speakerName: lize.name,
          text: `${turnIndex}: ${assistantBody}`,
        }],
        nextSceneState: {
          ...campaign.sceneState,
          presentIds: [frost.id, lize.id],
        },
      });
    }
    return { store, campaign: store.getCampaign(campaign.id), frost, lize };
  }

  it('includes ContentGuidance logic framing and non-explicit retry lines in BrainRoundRequest and BrainSummaryRequest', () => {
    const roundPrimary = BrainRoundRequest.buildMessages({
      campaign: { premise: suite.CampaignPremise, styleNotes: suite.StyleNotes },
      character: { name: suite.CharName },
      card: CharacterCard.fromObject({ personalitySummary: suite.CharPersonality }),
      entries: [],
      draft: false,
      storyState: suite.EmptyText,
      earlier: [],
      witnessed: suite.UserFiller,
    });
    const roundRetry = BrainRoundRequest.buildMessages({
      campaign: { premise: suite.CampaignPremise, styleNotes: suite.StyleNotes },
      character: { name: suite.CharName },
      card: CharacterCard.fromObject({ personalitySummary: suite.CharPersonality }),
      entries: [],
      draft: false,
      storyState: suite.EmptyText,
      earlier: [],
      witnessed: suite.UserFiller,
      nonExplicitRetry: true,
    });
    assert.equal(roundPrimary.messages[suite.Zero].content.includes(ContentGuidance.Settings.LogicFramingLine), true);
    assert.equal(
      roundPrimary.messages[suite.Zero].content.includes(ContentGuidance.Settings.LogicNonExplicitRetryLine),
      false,
    );
    assert.equal(
      roundRetry.messages[suite.Zero].content.includes(ContentGuidance.Settings.LogicNonExplicitRetryLine),
      true,
    );

    const summaryPrimary = BrainSummaryRequest.buildMessages({
      name: suite.CharName,
      turnsText: suite.UserFiller,
    });
    const summaryRetry = BrainSummaryRequest.buildMessages({
      name: suite.CharName,
      turnsText: suite.UserFiller,
      nonExplicitRetry: true,
    });
    assert.equal(summaryPrimary[suite.Zero].content.includes(ContentGuidance.Settings.LogicFramingLine), true);
    assert.equal(summaryPrimary[suite.Zero].content.endsWith(BrainSummaryRequest.Settings.AnswerRule), true);
    assert.equal(summaryRetry[suite.Zero].content.includes(ContentGuidance.Settings.LogicNonExplicitRetryLine), true);
    assert.equal(summaryRetry[suite.Zero].content.endsWith(BrainSummaryRequest.Settings.AnswerRule), true);
  });

  it('recovers BrainRoundService main call through RefusalRouter -> logicFallback with recomputed budget -> FormatRepair', async () => {
    const world = createBrainWorld(RefusalPolicy.NonExplicitThenFallback);
    try {
      const { store, campaign, lize } = world;
      const replyLogCalls = [];
      const { client, calls } = createBrainClient([
        { content: null, refusal: suite.ApiRefusalReason, finishReason: suite.FinishStop },
        { text: suite.InlineRefusal, finishReason: suite.FinishContentFilter },
        { text: suite.MalformedBrainText, finishReason: suite.FinishStop },
        { text: suite.RepairedBrainXml, finishReason: suite.FinishStop },
      ], { store, replyLogCalls });

      const service = new BrainRoundService({
        store,
        client,
        scribeService: new ScribeService({ store }),
        modelCatalog: {
          /**
           * @param {string} modelId
           * @returns {number}
           */
          contextLength(modelId) {
            return modelId === suite.LogicFallbackModel ? suite.SmallFallbackContext : suite.LargeContext;
          },
        },
        modelAvailability: {
          /**
           * @returns {null}
           */
          blockingMessage() {
            return null;
          },
        },
      });

      const outcome = await service.run({ campaignId: campaign.id, characterIds: [lize.id] });
      assert.equal(outcome.state, RoundState.Done);
      assert.equal(outcome.pending, suite.One);
      assert.equal(calls.length, suite.Four);
      assert.equal(calls[suite.Zero].model, suite.PrimaryBrainModel);
      assert.equal(
        calls[suite.One].messages[suite.Zero].content.includes(ContentGuidance.Settings.LogicNonExplicitRetryLine),
        true,
      );
      assert.equal(calls[suite.Two].model, suite.LogicFallbackModel);
      assert.equal(calls[suite.Two].temperature, suite.FallbackSampling.temperature);
      assert.equal(
        calls[suite.Two].messages[suite.One].content.length < calls[suite.Zero].messages[suite.One].content.length,
        true,
      );
      assert.equal(calls[suite.Three].model, suite.LogicFallbackModel);
      assert.equal(calls[suite.Three].temperature, suite.FallbackSampling.temperature);
      assert.deepEqual(
        replyLogCalls.map((entry) => entry.action),
        [
          ReplyLogAction.BrainRound,
          ReplyLogAction.RefusalRetryNonExplicit,
          ReplyLogAction.RefusalFallback,
          ReplyLogAction.BrainRoundRepair,
        ],
      );
      const proposals = store.listPendingBrainProposals(campaign.id).items;
      assert.equal(proposals.length, suite.One);
      assert.equal(proposals[suite.Zero].kind, EntryKind.Belief);
    } finally {
      world.store.close();
    }
  });

  it('recovers BrainRoundService summary call via RefusalRouter -> logicFallback when summarising older turns', async () => {
    const world = createBrainWorld(RefusalPolicy.FallbackOnly);
    try {
      const { store, campaign, lize } = world;
      store.updateSettings({ brainRoundTurns: suite.SmallBrainRoundTurns });

      const firstRoundClient = createBrainClient([
        { text: `<${BrainRoundRequest.Settings.AnswerTag.None}/>` },
      ], { store }).client;
      const modelCatalog = {
        /**
         * @returns {number}
         */
        contextLength() {
          return suite.LargeContext;
        },
      };
      const modelAvailability = {
        /**
         * @returns {null}
         */
        blockingMessage() {
          return null;
        },
      };
      const firstService = new BrainRoundService({
        store,
        client: firstRoundClient,
        scribeService: new ScribeService({ store }),
        modelCatalog,
        modelAvailability,
      });
      await firstService.run({ campaignId: campaign.id, characterIds: [lize.id] });

      for (let extraIndex = suite.One; extraIndex <= suite.ExtraSummaryPairCount; extraIndex += suite.One) {
        store.commitTurnPair({
          campaignId: campaign.id,
          userTurn: {
            mode: TurnMode.Normal,
            rawText: `${extraIndex}: ${suite.UserFiller}`,
            witnessIds: [world.frost.id, lize.id],
          },
          userBeat: {
            speakerType: SpeakerType.Player,
            characterId: world.frost.id,
            speakerName: world.frost.name,
            text: `${extraIndex}: ${suite.UserFiller}`,
          },
          assistantTurn: {
            mode: TurnMode.Normal,
            rawText: `${extraIndex}: ${suite.AssistantFiller}`,
            witnessIds: [world.frost.id, lize.id],
          },
          assistantBeats: [{
            speakerType: SpeakerType.Character,
            characterId: lize.id,
            speakerName: lize.name,
            text: `${extraIndex}: ${suite.AssistantFiller}`,
          }],
          nextSceneState: {
            ...campaign.sceneState,
            presentIds: [world.frost.id, lize.id],
          },
        });
      }

      const replyLogCalls = [];
      const secondBatch = createBrainClient([
        { content: null, refusal: suite.ApiRefusalReason, finishReason: suite.FinishStop },
        { text: suite.SummaryXml, finishReason: suite.FinishStop },
        { text: suite.SummaryXml, finishReason: suite.FinishStop },
        { text: suite.SummaryXml, finishReason: suite.FinishStop },
        { text: suite.RepairedBrainXml, finishReason: suite.FinishStop },
      ], { store, replyLogCalls });

      const secondService = new BrainRoundService({
        store,
        client: secondBatch.client,
        scribeService: new ScribeService({ store }),
        modelCatalog,
        modelAvailability,
      });
      const secondOutcome = await secondService.run({ campaignId: campaign.id, characterIds: [lize.id] });
      assert.equal(secondOutcome.state, RoundState.Done);
      assert.equal(secondBatch.calls[suite.Zero].model, suite.PrimaryScribeModel);
      assert.equal(secondBatch.calls[suite.One].model, suite.LogicFallbackModel);
      assert.equal(secondBatch.calls[suite.One].temperature, suite.FallbackSampling.temperature);
      assert.equal(
        replyLogCalls.some((entry) => entry.action === ReplyLogAction.RefusalFallback),
        true,
      );
      const summaries = store.loadBrainSummaries(lize.id);
      assert.equal(summaries.length >= suite.One, true);
      assert.equal(summaries[suite.Zero].text, suite.SummaryLine);
    } finally {
      world.store.close();
    }
  });

  it('fails the character and preserves brain_reads.read_seq when logicFallback cannot fit the newest witnessed turn or mandatory prompt', async () => {
    const newestTurnWorld = createBrainWorld(RefusalPolicy.FallbackOnly);
    try {
      const { store, campaign, lize } = newestTurnWorld;
      const { client, calls } = createBrainClient([
        { content: null, refusal: suite.ApiRefusalReason, finishReason: suite.FinishStop },
      ], { store });

      const service = new BrainRoundService({
        store,
        client,
        scribeService: new ScribeService({ store }),
        modelCatalog: {
          /**
           * @param {string} modelId
           * @returns {number}
           */
          contextLength(modelId) {
            return modelId === suite.LogicFallbackModel
              ? suite.TooSmallForNewestTurnFallbackContext
              : suite.LargeContext;
          },
        },
        modelAvailability: {
          /**
           * @returns {null}
           */
          blockingMessage() {
            return null;
          },
        },
      });

      const outcome = await service.run({ campaignId: campaign.id, characterIds: [lize.id] });
      assert.equal(outcome.state, RoundState.Done);
      assert.equal(calls.length, suite.One);
      assert.equal(calls[suite.Zero].model, suite.PrimaryBrainModel);
      assert.equal(store.getBrainReadSeq(lize.id), suite.Zero);
      const coverage = store.loadBrainCoverage(campaign.id);
      const lizeCoverage = coverage.find((entry) => entry.characterId === lize.id);
      assert.notEqual(lizeCoverage, undefined);
      assert.equal(lizeCoverage.readSeq, suite.Zero);
      assert.equal(lizeCoverage.lastRow.state, RoundCharacterState.Failed);
      assert.equal(lizeCoverage.lastRow.message.includes(suite.NewestTurnTooBigPhrase), true);
    } finally {
      newestTurnWorld.store.close();
    }

    const mandatoryWorld = createBrainWorld(RefusalPolicy.FallbackOnly);
    try {
      const { store, campaign, lize } = mandatoryWorld;
      const { client, calls } = createBrainClient([
        { content: null, refusal: suite.ApiRefusalReason, finishReason: suite.FinishStop },
      ], { store });

      const service = new BrainRoundService({
        store,
        client,
        scribeService: new ScribeService({ store }),
        modelCatalog: {
          /**
           * @param {string} modelId
           * @returns {number}
           */
          contextLength(modelId) {
            return modelId === suite.LogicFallbackModel
              ? suite.TooSmallForMandatoryFallbackContext
              : suite.LargeContext;
          },
        },
        modelAvailability: {
          /**
           * @returns {null}
           */
          blockingMessage() {
            return null;
          },
        },
      });

      const outcome = await service.run({ campaignId: campaign.id, characterIds: [lize.id] });
      assert.equal(outcome.state, RoundState.Done);
      assert.equal(calls.length, suite.One);
      assert.equal(store.getBrainReadSeq(lize.id), suite.Zero);
      const coverage = store.loadBrainCoverage(campaign.id);
      const lizeCoverage = coverage.find((entry) => entry.characterId === lize.id);
      assert.notEqual(lizeCoverage, undefined);
      assert.equal(lizeCoverage.lastRow.state, RoundCharacterState.Failed);
      assert.equal(lizeCoverage.lastRow.message.includes(suite.MandatoryTooBigPhrase), true);
    } finally {
      mandatoryWorld.store.close();
    }
  });
});

const BrainRunForSceneSuite = Object.freeze({
  SuiteName: 'Task B1: BrainRoundService.runForScene (Main auto-apply, Recurring summaries, manual proposals, and skip paths)',
  MemoryDb: ':memory:',
  ApiKey: 'sk-test-brain-scene',
  StatusOk: 200,
  ContentTypeHeader: 'content-type',
  JsonContentType: 'application/json',
  FinishStop: 'stop',
  EmptyText: '',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  LargeContext: 128000,
  BrainModel: 'openai/gpt-4.1',
  ScribeModel: 'openai/gpt-4.1-mini',
  CampaignTitle: 'Harbor Watch',
  PlayerName: 'Frost',
  PlayerSlug: 'frost',
  MainName: 'Lize',
  MainSlug: 'lize',
  RecurringName: 'Bram',
  RecurringSlug: 'bram',
  AbsentName: 'Taryn',
  AbsentSlug: 'taryn',
  LocationOne: 'North Quay',
  LocationTwo: 'Watchtower',
  TimeLabel: 'Dusk',
  SceneOneUser: 'Frost checks the harbor chain with Lize and Bram.',
  SceneOneAssistant: 'Lize bolts the winch while Bram signals the gate.',
  SceneTwoUser: 'Frost climbs to the watchtower alone.',
  SceneTwoAssistant: 'Cold rain sweeps across the empty battlements.',
  BrainAddXml: '<add kind="status">Watching the harbor chain with steady resolve.</add>',
  BrainWantXml: '<add kind="want">Inspect the eastern signal fire before midnight.</add>',
  MainSummaryXml: '<summary>Lize secured the north quay winch alongside Frost and Bram.</summary>',
  RecurringSummaryXml: '<summary>Bram signaled the harbor gate as Frost and Lize locked the chain.</summary>',
  ExpectedStatusText: 'Watching the harbor chain with steady resolve.',
  ExpectedMainSummary: 'Lize secured the north quay winch alongside Frost and Bram.',
  ExpectedRecurringSummary: 'Bram signaled the harbor gate as Frost and Lize locked the chain.',
  BatchSummaryOne: 'First half of scene one at the north quay.',
  BatchSummaryTwo: 'Second half of scene one at the harbor gate.',
  AbortReasonMessage: 'Scene round cancelled mid-flight.',
  PromptTokens: 200,
  CompletionTokens: 45,
  CostUsd: 0.001,
});

const BrainOneParagraphSummaryFixture = Object.freeze({
  OpenTag: '<summary>',
  CloseTag: '</summary>',
  SentenceSeparator: ' ',
  Sentences: Object.freeze([
    'Morwen watched Frost roll five sixes, pat Brenn, and leave the taproom with the others while Brenn counted the dice and Hobb warned Sylphira that Corvin held grudges.',
    'Outside The Gilded Tunneler, Sylphira praised Frost’s roll and proposed they sit beside Corvin and tell a bad story so he would correct it and reveal where he kept the iron stamp, and Morwen assigned Frost to stand dull by the wall, Sylphira to talk, and herself to watch the lane from the top step.',
    'Frost reported a half-dwarf inside with a fast heartbeat, and Sylphira knocked plainly at the cellar door and claimed her uncle drank there.',
    'Corvin answered through a spy-slit that the taproom was shut until the bell and did not open the door, while Morwen called down that a herring barrow waited above and that a survey crew was asking about stamps and ledgers.',
    'The chain behind the door went quiet after Morwen said he could open the door or let the survey crew find him on his own stool.',
  ]),
});

describe(BrainRunForSceneSuite.SuiteName, () => {
  const suite = BrainRunForSceneSuite;

  /**
   * @param {ReadonlyArray<string>} replies
   * @param {SqliteStore} store
   * @returns {{client: OpenRouterClient, calls: Array<object>}}
   * @throws {TypeError | RangeError}
   */
  function createSceneClient(replies, store) {
    const queue = [...replies];
    const calls = [];
    const client = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      retryOptions: { delaysMs: [suite.Zero], wait: async () => {} },
      onSpend: (spendDto) => store.recordSpend(spendDto),
      fetchImpl: async (url, init) => {
        const body = JSON.parse(init.body);
        calls.push(body);
        const replyText = queue.shift();
        if (replyText === undefined) {
          throw new Error(`Unexpected scene brain call #${calls.length}`);
        }
        return new Response(
          JSON.stringify({
            choices: [{ finish_reason: suite.FinishStop, message: { content: replyText } }],
            usage: {
              prompt_tokens: suite.PromptTokens,
              completion_tokens: suite.CompletionTokens,
              cost: suite.CostUsd,
            },
          }),
          {
            status: suite.StatusOk,
            headers: { [suite.ContentTypeHeader]: suite.JsonContentType },
          },
        );
      },
    });
    return { client, calls };
  }

  /**
   * @param {{brainAutoApply?: boolean | null, configureModels?: boolean}} [options]
   * @returns {{store: SqliteStore, campaign: object, player: object, mainChar: object, recurringChar: object, absentChar: object}}
   * @throws {Error}
   */
  function createSceneWorld({ brainAutoApply = null, configureModels = true } = {}) {
    const store = new SqliteStore(suite.MemoryDb);
    if (configureModels) {
      store.updateSettings({
        models: {
          brainRound: suite.BrainModel,
          scribe: suite.ScribeModel,
        },
      });
    }
    const campaign = store.createCampaign({
      title: suite.CampaignTitle,
      brainAutoApply,
    });
    const player = store.createCharacter(campaign.id, {
      slug: suite.PlayerSlug,
      name: suite.PlayerName,
      isPlayer: true,
      tier: CharacterTier.Main,
      avatarToken: AvatarToken.Slate,
    });
    const mainChar = store.createCharacter(campaign.id, {
      slug: suite.MainSlug,
      name: suite.MainName,
      tier: CharacterTier.Main,
      avatarToken: AvatarToken.Sage,
    });
    const recurringChar = store.createCharacter(campaign.id, {
      slug: suite.RecurringSlug,
      name: suite.RecurringName,
      tier: CharacterTier.Recurring,
      avatarToken: AvatarToken.Amber,
    });
    const absentChar = store.createCharacter(campaign.id, {
      slug: suite.AbsentSlug,
      name: suite.AbsentName,
      tier: CharacterTier.Main,
      avatarToken: AvatarToken.Plum,
    });
    const sceneOneState = {
      ...campaign.sceneState,
      sceneNumber: suite.One,
      location: suite.LocationOne,
      timeLabel: suite.TimeLabel,
      sceneType: SceneType.Public,
      presentIds: [player.id, mainChar.id, recurringChar.id],
    };
    const sceneTwoState = {
      ...sceneOneState,
      sceneNumber: suite.Two,
      location: suite.LocationTwo,
      presentIds: [player.id],
    };
    store.updateCampaign(campaign.id, {
      playerCharacterId: player.id,
      sceneState: sceneOneState,
    });
    store.commitTurnPair({
      campaignId: campaign.id,
      userTurn: {
        mode: TurnMode.Normal,
        rawText: suite.SceneOneUser,
        sceneNumber: suite.One,
        witnessIds: [player.id, mainChar.id, recurringChar.id],
      },
      userBeat: {
        speakerType: SpeakerType.Player,
        characterId: player.id,
        speakerName: player.name,
        text: suite.SceneOneUser,
        witnessIds: [player.id, mainChar.id, recurringChar.id],
      },
      assistantTurn: {
        mode: TurnMode.Normal,
        rawText: suite.SceneOneAssistant,
        sceneNumber: suite.One,
        witnessIds: [player.id, mainChar.id, recurringChar.id],
      },
      assistantBeats: [
        {
          speakerType: SpeakerType.Character,
          characterId: mainChar.id,
          speakerName: mainChar.name,
          text: suite.SceneOneAssistant,
          witnessIds: [player.id, mainChar.id, recurringChar.id],
        },
      ],
      nextSceneState: sceneOneState,
    });
    store.commitTurnPair({
      campaignId: campaign.id,
      userTurn: {
        mode: TurnMode.Normal,
        rawText: suite.SceneTwoUser,
        sceneNumber: suite.Two,
        witnessIds: [player.id],
      },
      userBeat: {
        speakerType: SpeakerType.Player,
        characterId: player.id,
        speakerName: player.name,
        text: suite.SceneTwoUser,
        witnessIds: [player.id],
      },
      assistantTurn: {
        mode: TurnMode.Normal,
        rawText: suite.SceneTwoAssistant,
        sceneNumber: suite.Two,
        witnessIds: [player.id],
      },
      assistantBeats: [
        {
          speakerType: SpeakerType.Narrator,
          characterId: null,
          speakerName: SpeakerType.label(SpeakerType.Narrator),
          text: suite.SceneTwoAssistant,
          witnessIds: [player.id],
        },
      ],
      nextSceneState: sceneTwoState,
    });
    return { store, campaign, player, mainChar, recurringChar, absentChar };
  }

  /**
   * @param {SqliteStore} store
   * @param {OpenRouterClient} client
   * @returns {BrainRoundService}
   * @throws {TypeError}
   */
  function createSceneService(store, client) {
    return new BrainRoundService({
      store,
      client,
      scribeService: new ScribeService({ store }),
      modelCatalog: {
        /**
         * @returns {number}
         */
        contextLength() {
          return suite.LargeContext;
        },
      },
      modelAvailability: {
        /**
         * @returns {null}
         */
        blockingMessage() {
          return null;
        },
      },
    });
  }

  it('auto-applies Main lorebook entries with zero pending proposals, writes scene summaries for Main and Recurring, skips absent cast, and is idempotent', async () => {
    const world = createSceneWorld();
    try {
      const { store, campaign, mainChar, recurringChar, absentChar } = world;
      const { client } = createSceneClient([
        suite.BrainAddXml,
        suite.RecurringSummaryXml,
        suite.MainSummaryXml,
      ], store);
      const service = createSceneService(store, client);

      const firstOutcome = await service.runForScene({
        campaignId: campaign.id,
        sceneNumber: suite.One,
      });
      assert.equal(firstOutcome.ran, true);
      assert.equal(firstOutcome.sceneNumber, suite.One);
      assert.equal(firstOutcome.mainUpdated, suite.One);
      assert.equal(firstOutcome.summariesWritten, suite.Two);
      assert.equal(firstOutcome.autoApplied, true);
      assert.equal(firstOutcome.skippedReason, null);
      assert.deepEqual(firstOutcome.errors, []);

      assert.equal(store.countBrainWaiting(campaign.id).pending, suite.Zero);
      assert.equal(store.getBrainReadSeq(mainChar.id), suite.Two);
      assert.equal(store.getBrainReadSeq(recurringChar.id), suite.Zero);
      assert.equal(store.getBrainReadSeq(absentChar.id), suite.Zero);

      const mainEntries = store.loadCurrentCardEntries(campaign.id, [mainChar.id]).get(mainChar.id);
      assert.equal(
        mainEntries.some((entry) => entry.kind === EntryKind.Status && entry.text === suite.ExpectedStatusText),
        true,
      );
      const recurringEntries = store.loadCurrentCardEntries(campaign.id, [recurringChar.id]).get(recurringChar.id);
      assert.equal(recurringEntries.length, suite.Zero);

      const mainSummaries = store.loadBrainSummaries(mainChar.id);
      const recurringSummaries = store.loadBrainSummaries(recurringChar.id);
      const absentSummaries = store.loadBrainSummaries(absentChar.id);
      assert.equal(mainSummaries.length, suite.One);
      assert.equal(mainSummaries[suite.Zero].sceneNumber, suite.One);
      assert.equal(mainSummaries[suite.Zero].text, suite.ExpectedMainSummary);
      assert.equal(recurringSummaries.length, suite.One);
      assert.equal(recurringSummaries[suite.Zero].sceneNumber, suite.One);
      assert.equal(recurringSummaries[suite.Zero].text, suite.ExpectedRecurringSummary);
      assert.equal(absentSummaries.length, suite.Zero);

      const secondOutcome = await service.runForScene({
        campaignId: campaign.id,
        sceneNumber: suite.One,
      });
      assert.equal(secondOutcome.ran, false);
      assert.equal(secondOutcome.summariesWritten, suite.Zero);
      assert.equal(secondOutcome.mainUpdated, suite.Zero);
      assert.equal(secondOutcome.skippedReason, BrainRoundService.Settings.SkippedReason.NothingToUpdate);
    } finally {
      world.store.close();
    }
  });

  it('saves scene summaries when the scribe model answers with one long paragraph instead of one sentence per line', async () => {
    const fixture = BrainOneParagraphSummaryFixture;
    const paragraphReply = `${fixture.OpenTag}${fixture.Sentences.join(fixture.SentenceSeparator)}${fixture.CloseTag}`;
    const expectedText = fixture.Sentences.join(BrainSummaryRequest.Settings.LineSeparator);
    const world = createSceneWorld();
    try {
      const { store, campaign, mainChar, recurringChar } = world;
      const { client } = createSceneClient([suite.BrainAddXml, paragraphReply, paragraphReply], store);
      const service = createSceneService(store, client);

      const outcome = await service.runForScene({
        campaignId: campaign.id,
        sceneNumber: suite.One,
      });

      assert.deepEqual(outcome.errors, []);
      assert.equal(outcome.summariesWritten, suite.Two);
      assert.equal(store.loadBrainSummaries(mainChar.id)[suite.Zero].text, expectedText);
      assert.equal(store.loadBrainSummaries(recurringChar.id)[suite.Zero].text, expectedText);
    } finally {
      world.store.close();
    }
  });

  it('queues pending proposals when campaign brainAutoApply is false and skips cleanly on ProposalsWaiting or unconfigured models', async () => {
    const manualWorld = createSceneWorld({ brainAutoApply: false });
    try {
      const { store, campaign, mainChar } = manualWorld;
      const { client } = createSceneClient([
        suite.BrainWantXml,
        suite.MainSummaryXml,
        suite.RecurringSummaryXml,
      ], store);
      const service = createSceneService(store, client);

      const outcome = await service.runForScene({
        campaignId: campaign.id,
        sceneNumber: suite.One,
      });
      assert.equal(outcome.ran, true);
      assert.equal(outcome.autoApplied, false);
      assert.equal(outcome.mainUpdated, suite.One);
      assert.equal(store.countBrainWaiting(campaign.id).pending, suite.One);
      assert.equal(store.loadCurrentCardEntries(campaign.id, [mainChar.id]).get(mainChar.id).length, suite.Zero);

      const blockedOutcome = await service.runForScene({
        campaignId: campaign.id,
        sceneNumber: suite.One,
      });
      assert.equal(blockedOutcome.ran, false);
      assert.equal(blockedOutcome.skippedReason, BrainRoundService.Settings.SkippedReason.ProposalsWaiting);
    } finally {
      manualWorld.store.close();
    }

    const unconfiguredWorld = createSceneWorld({ configureModels: false });
    try {
      const { store, campaign } = unconfiguredWorld;
      const { client } = createSceneClient([], store);
      const service = createSceneService(store, client);
      const skipped = await service.runForScene({
        campaignId: campaign.id,
        sceneNumber: suite.One,
      });
      assert.equal(skipped.ran, false);
      assert.equal(skipped.skippedReason, BrainRoundService.Settings.SkippedReason.ModelUnconfigured);
    } finally {
      unconfiguredWorld.store.close();
    }
  });

  it('rejects with AbortError when aborted mid-round without a configured scribe model and skips multi-batch already-covered summaries', async () => {
    const abortWorld = createSceneWorld({ configureModels: false });
    try {
      const { store, campaign } = abortWorld;
      store.updateCampaign(campaign.id, {
        models: {
          brainRound: suite.BrainModel,
          scribe: suite.EmptyText,
        },
      });
      const controller = new AbortController();
      let completeCalled = false;
      const abortingClient = {
        /**
         * @returns {Promise<never>}
         * @throws {AbortError}
         */
        async complete() {
          completeCalled = true;
          controller.abort(new Error(suite.AbortReasonMessage));
          throw new AbortError(suite.AbortReasonMessage);
        },
      };
      const service = createSceneService(store, abortingClient);
      await assert.rejects(
        () => service.runForScene({
          campaignId: campaign.id,
          sceneNumber: suite.One,
          signal: controller.signal,
        }),
        (error) => AbortError.is(error),
      );
      assert.equal(completeCalled, true);
      assert.equal(store.getRunningBrainRound(campaign.id), null);
    } finally {
      abortWorld.store.close();
    }

    const multiBatchWorld = createSceneWorld();
    try {
      const { store, campaign, mainChar, recurringChar } = multiBatchWorld;
      for (const participant of [mainChar, recurringChar]) {
        store.saveBrainSummary(null, {
          campaignId: campaign.id,
          characterId: participant.id,
          fromSeq: suite.One,
          toSeq: suite.One,
          turnCount: suite.One,
          sceneNumber: suite.One,
          text: suite.BatchSummaryOne,
        });
        store.saveBrainSummary(null, {
          campaignId: campaign.id,
          characterId: participant.id,
          fromSeq: suite.Two,
          toSeq: suite.Two,
          turnCount: suite.One,
          sceneNumber: suite.One,
          text: suite.BatchSummaryTwo,
        });
      }
      const { client, calls } = createSceneClient([suite.BrainAddXml], store);
      const service = createSceneService(store, client);
      const outcome = await service.runForScene({
        campaignId: campaign.id,
        sceneNumber: suite.One,
      });
      assert.equal(outcome.ran, true);
      assert.equal(outcome.mainUpdated, suite.One);
      assert.equal(outcome.summariesWritten, suite.Zero);
      assert.equal(calls.length, suite.One);
    } finally {
      multiBatchWorld.store.close();
    }
  });

  it('includes rel_facet_update, rel_facet_fade, and at-most-4 consolidation guidance in BrainRoundRequest system prompt', () => {
    const consolidationSuite = Object.freeze({
      Zero: 0,
      RelFacetUpdateTag: `<${BrainRoundRequest.Settings.AnswerTag.RelFacetUpdate}>`,
      RelFacetFadeTag: `<${BrainRoundRequest.Settings.AnswerTag.RelFacetFade}>`,
      CapPhrase: 'at most 4 active facets per relationship',
      WitnessedText: 'Frost nodded across the lantern table.',
    });
    const built = BrainRoundRequest.buildMessages({
      campaign: {
        premise: BrainRefusalSuite.CampaignPremise,
        styleNotes: BrainRefusalSuite.StyleNotes,
      },
      character: { name: BrainRefusalSuite.CharName },
      card: CharacterCard.empty(),
      entries: [],
      relationships: [],
      draft: false,
      storyState: BrainRefusalSuite.EmptyText,
      earlier: [],
      witnessed: consolidationSuite.WitnessedText,
    });
    const systemPrompt = built.messages[consolidationSuite.Zero].content;
    assert.equal(systemPrompt.includes(consolidationSuite.RelFacetUpdateTag), true);
    assert.equal(systemPrompt.includes(consolidationSuite.RelFacetFadeTag), true);
    assert.equal(systemPrompt.includes(consolidationSuite.CapPhrase), true);
    assert.equal(systemPrompt.includes(BrainRoundRequest.Settings.Rule.RelationshipContinuity), true);
  });
});
