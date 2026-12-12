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
  SmallFallbackContext: 5600,
  TooSmallForNewestTurnFallbackContext: 4400,
  TooSmallForMandatoryFallbackContext: 3200,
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
