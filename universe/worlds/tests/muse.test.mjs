import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { OpenRouterClient } from '../src/openrouter/OpenRouterClient.mjs';
import { ReplyLogAction } from '../src/openrouter/ReplyLogAction.mjs';
import { MuseService } from '../src/scribe/MuseService.mjs';
import { ScribeAnswer } from '../src/scribe/ScribeAnswer.mjs';
import { ScribeCategory } from '../src/scribe/ScribeCategory.mjs';
import { ScribeLogCore } from '../src/scribe/ScribeLogCore.mjs';
import { ScribeReplay } from '../src/scribe/ScribeReplay.mjs';
import { ScribeService } from '../src/scribe/ScribeService.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { AvatarToken } from '../src/store/enums/AvatarToken.mjs';
import { BusyLevel } from '../src/store/enums/BusyLevel.mjs';
import { CampaignType } from '../src/store/enums/CampaignType.mjs';
import { CharacterTier } from '../src/store/enums/CharacterTier.mjs';
import { HookStatus } from '../src/store/enums/HookStatus.mjs';
import { LoreCategory } from '../src/store/enums/LoreCategory.mjs';
import { ProsePov } from '../src/store/enums/ProsePov.mjs';
import { ProseTense } from '../src/store/enums/ProseTense.mjs';
import { SceneSetting } from '../src/store/enums/SceneSetting.mjs';
import { SceneStyle } from '../src/store/enums/SceneStyle.mjs';
import { SceneType } from '../src/store/enums/SceneType.mjs';
import { SpeakerType } from '../src/store/enums/SpeakerType.mjs';
import { SpendStage } from '../src/store/enums/SpendStage.mjs';
import { TurnMode } from '../src/store/enums/TurnMode.mjs';

const MuseTestSuite = Object.freeze({
  MemoryDb: ':memory:',
  ApiKey: 'sk-test-muse-suite',
  ContentTypeHeader: 'content-type',
  JsonContentType: 'application/json',
  FinishStop: 'stop',
  FinishLength: 'length',
  HttpOk: 200,
  PromptTokens: 90,
  CompletionTokens: 35,
  CostUsd: 0.0008,
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  Six: 6,
  HighReplyReserve: 2500,
  DefaultReserveThreeThousand: 3000,
  SmallReplyReserve: 400,
  TightContextLength: 1050,
  MidContextLength: 2500,
  TinyOverflowContextLength: 100,
  MuseModel: 'google/gemini-3.8-flash',
  ScribeModel: 'deepseek/deepseek-v4.1-flash-1017',
  EmptyText: '',
  StringType: 'string',
  LineSeparator: '\n',
  SoloTitle: 'Solo Lantern Docks',
  EnsembleTitle: 'Ensemble Lantern Docks',
  PublicPremise: 'Foggy harbor town ruled by merchant guilds.',
  SecretPremiseSentinel: 'SENTINEL_SECRET_PREMISE_991',
  HiddenScribeFactSentinel: 'SENTINEL_HIDDEN_SCRIBE_FACT_992',
  GlossarySecretSentinel: 'SENTINEL_GLOSSARY_SECRET_993',
  OtherCharCardSentinel: 'SENTINEL_OTHER_CHAR_CARD_994',
  CastMindThoughtSentinel: 'SENTINEL_CAST_MIND_THOUGHT_995',
  NpcPrivateWantsSentinel: 'SENTINEL_NPC_PRIVATE_WANTS_996',
  HookSecretSentinel: 'SENTINEL_HOOK_TEXT_997',
  PlayerPrivateThoughtSentinel: 'SENTINEL_PLAYER_PRIVATE_THOUGHT_998',
  StyleNotes: 'Taut noir atmosphere.',
  TensionStyleText: 'Sharp subtext and watchful pauses.',
  Location: 'Dockside Tavern',
  TimeLabel: 'Evening',
  FactKey: 'lanterns',
  FactText: 'Blue oil lanterns sway above the quay.',
  PlayerSlug: 'rowan',
  PlayerName: 'Rowan Vance',
  SoloPresentLine: 'Present: Rowan Vance',
  PlayerPersonality: 'Dry wit and steady nerves.',
  PlayerSpeakingStyle: 'Short clipped sentences.',
  PlayerSpeakingQuirks: 'Taps his silver coin when thinking.',
  MaraSlug: 'mara',
  MaraName: 'Mara Kestrel',
  MaraAlias: 'Mara',
  NpcHandle: 'watchman',
  NpcName: 'Garr',
  NpcSpecies: 'Human',
  NpcGender: 'Male',
  NpcAge: 'Middle-aged',
  NpcAppearance: 'Salt-stained oilskin coat.',
  NpcRole: 'Harbor watchman',
  NpcDemeanor: 'Suspicious',
  NpcStatus: 'Checking manifests',
  NpcManner: 'Mutters under his breath.',
  NpcLimit: 'Never accepts forged stamps.',
  ActiveHookText: 'Customs cutters are sealing the south channel.',
  ActiveHookConsequence: 'Smugglers dump crates into the tide.',
  UnusedHookText: 'A bell ringer found an unmarked cipher ledger.',
  RelevantThreadId: 'T2',
  RelevantThreadText: 'Mara promised to return the brass manifest key.',
  OtherThreadId: 'T1',
  OtherThreadText: 'Northern lighthouse keepers went silent.',
  GlossaryTerm: 'Salt Gate',
  GlossaryDefinition: 'Old customs arch along the south pier.',
  TurnUserPrefix: 'Rowan inspects manifest ',
  TurnAssistantPrefix: 'The watchman taps crate ',
  UserThoughtTurn: 'I nod calmly. ((SENTINEL_PLAYER_PRIVATE_THOUGHT_998))',
  CastVisibleReply: '"Keep your ledger dry," Mara says.',
  SuggestTagReply: '<suggestion>"@: A customs whistle pierces the fog outside the tavern door."</suggestion>',
  SuggestExpectedText: '@: A customs whistle pierces the fog outside the tavern door.',
  SuggestMalformedReply: 'Maybe a customs whistle sounds outside without XML tags.',
  SuggestRepairedReply: '<suggestion>Narrator: A signal flare bursts crimson above the south channel.</suggestion>',
  SuggestRepairedExpected: '@: A signal flare bursts crimson above the south channel.',
  ReplyOptionsValid: [
    '<option label="Press for details">"Who signed the manifest?" *I lean against the bar.*</option>',
    '<option label="  ">*I watch the watchman\'s boots and stay quiet.*</option>',
    '<option label="Duplicate">"Who signed the manifest?" *I lean against the bar.*</option>',
    '<option label="Bold move">*I slide a silver coin across the wood.* "Let us walk the pier."</option>',
    '<option label="Fourth ignored">"Too many options here."</option>',
  ].join('\n'),
  ReplyOptionsMalformed: '1. Ask about the key\n2. Leave quietly',
  ReplyOptionsRepaired: '<option label="Quiet probe">"Did anyone else check the north lock?" *I keep my voice low.*</option>',
  ExpectedOptionOneLabel: 'Press for details',
  ExpectedOptionTwoLabel: 'Option 2',
  ExpectedOptionThreeLabel: 'Bold move',
  ExpectedRepairedLabel: 'Quiet probe',
  ReplyOptionsWithBlank: [
    '<option label="Empty">   </option>',
    '<option label="Kept cue">"I keep my hand near the rail."</option>',
  ].join('\n'),
  KeptOptionLabel: 'Kept cue',
  KeptOptionText: '"I keep my hand near the rail."',
  CutawayDialogueSentinel: 'SENTINEL_CUTAWAY_DIALOGUE_999',
  CutawaySituationSentinel: 'SENTINEL_CUTAWAY_SITUATION_999',
  WitnessedEarlierText: 'WITNESSED_EARLIER_TURN_TEXT',
  WitnessedLaterText: 'WITNESSED_LATER_TURN_TEXT',
  ResolvedHookText: 'Already solved harbor fire.',
  StorytellerSecretTag: '<storyteller_secret>',
  PlayerTag: '<player>',
  OlderMarker: 'OLDEST_TURN_MARKER_001',
  NewestMarker: 'NEWEST_TURN_MARKER_012',
  LoadStateCalledError: 'Solo Muse must never call scribeService.loadState().',
  InvalidSuggestionPattern: /invalid suggestion format/i,
  InvalidRepliesPattern: /could not draft reply options/i,
  NotConfiguredPattern: /Muse model is not configured/i,
  BudgetExceededPattern: /exceeds context budget/i,
});

/**
 * @param {Array<string | {text: string, finishReason?: string}>} responses
 * @param {{store?: SqliteStore | null}} [options]
 * @returns {{client: OpenRouterClient, calls: Array<{body: object, logContext: object | null, maxTokens: number | null}>, spends: Array<object>}}
 * @throws {TypeError | RangeError}
 */
function createMuseFakeClient(responses, { store = null } = {}) {
  const queue = [...responses];
  const calls = [];
  const callMeta = [];
  const spends = [];
  const client = new OpenRouterClient({
    /**
     * @returns {string}
     */
    apiKeyProvider: () => MuseTestSuite.ApiKey,
    onSpend: store === null
      ? null
      /**
       * @param {object} spendDto
       * @returns {void}
       * @throws {Error}
       */
      : (spendDto) => {
          spends.push(spendDto);
          store.recordSpend(spendDto);
        },
    /**
     * @param {string} requestUrl
     * @param {{body: string}} init
     * @returns {Promise<Response>}
     * @throws {Error}
     */
    fetchImpl: async (requestUrl, init) => {
      const parsedBody = JSON.parse(init.body);
      const nextIndex = calls.length;
      const meta = callMeta[nextIndex] ?? { logContext: null, maxTokens: null };
      calls.push({ body: parsedBody, logContext: meta.logContext, maxTokens: meta.maxTokens });
      const responder = queue.shift();
      if (responder === undefined) {
        throw new Error(`Unexpected OpenRouter request to ${requestUrl}`);
      }
      const text = typeof responder === MuseTestSuite.StringType ? responder : responder.text;
      const finishReason = typeof responder === MuseTestSuite.StringType
        ? MuseTestSuite.FinishStop
        : (responder.finishReason ?? MuseTestSuite.FinishStop);
      return new Response(
        JSON.stringify({
          choices: [{ message: { content: text }, finish_reason: finishReason }],
          usage: {
            prompt_tokens: MuseTestSuite.PromptTokens,
            completion_tokens: MuseTestSuite.CompletionTokens,
            cost: MuseTestSuite.CostUsd,
          },
        }),
        {
          status: MuseTestSuite.HttpOk,
          headers: { [MuseTestSuite.ContentTypeHeader]: MuseTestSuite.JsonContentType },
        },
      );
    },
  });

  const originalComplete = client.complete.bind(client);
  /**
   * @param {object} requestOptions
   * @returns {Promise<object>}
   * @throws {Error}
   */
  client.complete = async (requestOptions) => {
    callMeta.push({
      logContext: requestOptions.logContext ?? null,
      maxTokens: requestOptions.maxTokens ?? null,
    });
    return originalComplete(requestOptions);
  };

  return { client, calls, spends };
}

/**
 * @param {{campaignType?: string, includePlayer?: boolean, museModel?: string, replyReserve?: number}} [options]
 * @returns {{store: SqliteStore, campaign: object, player: object | null, mara: object | null}}
 * @throws {Error}
 */
function createMuseCampaign({
  campaignType = CampaignType.Ensemble,
  includePlayer = true,
  museModel = MuseTestSuite.MuseModel,
  replyReserve = MuseTestSuite.HighReplyReserve,
} = {}) {
  const store = new SqliteStore(MuseTestSuite.MemoryDb);
  store.updateSettings({
    replyReserve,
    models: {
      director: MuseTestSuite.ScribeModel,
      composer: MuseTestSuite.MuseModel,
      main: MuseTestSuite.MuseModel,
      recurring: MuseTestSuite.ScribeModel,
      scribe: MuseTestSuite.ScribeModel,
      pedant: MuseTestSuite.ScribeModel,
      muse: museModel,
      bookPass: MuseTestSuite.MuseModel,
      brainRound: MuseTestSuite.ScribeModel,
    },
  });

  const campaign = store.createCampaign({
    campaignType,
    title: campaignType === CampaignType.Solo ? MuseTestSuite.SoloTitle : MuseTestSuite.EnsembleTitle,
    premise: MuseTestSuite.PublicPremise,
    secretPremise: MuseTestSuite.SecretPremiseSentinel,
    styleNotes: MuseTestSuite.StyleNotes,
    prosePov: ProsePov.ThirdPerson,
    proseTense: ProseTense.Present,
    sceneState: {
      sceneNumber: MuseTestSuite.One,
      day: MuseTestSuite.One,
      timeLabel: MuseTestSuite.TimeLabel,
      location: MuseTestSuite.Location,
      sceneType: SceneType.Public,
      busyLevel: BusyLevel.Busy,
      setting: SceneSetting.Indoors,
      facts: [{ key: MuseTestSuite.FactKey, text: MuseTestSuite.FactText }],
      style: SceneStyle.Tension,
      presentIds: [],
      remoteIds: [],
      offscreenNotes: {},
      activeWalkOns: [],
    },
  });

  store.updateCampaign(campaign.id, {
    sceneStyles: { [SceneStyle.Tension]: MuseTestSuite.TensionStyleText },
  });

  let player = null;
  if (includePlayer) {
    player = store.createCharacter(campaign.id, {
      slug: MuseTestSuite.PlayerSlug,
      name: MuseTestSuite.PlayerName,
      isPlayer: true,
      tier: CharacterTier.Main,
      avatarToken: AvatarToken.Slate,
      card: {
        personalitySummary: MuseTestSuite.PlayerPersonality,
        speakingStyle: MuseTestSuite.PlayerSpeakingStyle,
        speakingQuirks: MuseTestSuite.PlayerSpeakingQuirks,
      },
    });
  }

  let mara = null;
  if (campaignType === CampaignType.Ensemble) {
    mara = store.createCharacter(campaign.id, {
      slug: MuseTestSuite.MaraSlug,
      name: MuseTestSuite.MaraName,
      aliases: [MuseTestSuite.MaraAlias],
      isPlayer: false,
      tier: CharacterTier.Main,
      avatarToken: AvatarToken.Rose,
      card: {
        personalitySummary: MuseTestSuite.OtherCharCardSentinel,
      },
    });
  }

  const presentIds = [player?.id, mara?.id].filter((idValue) => typeof idValue === MuseTestSuite.StringType);
  const refreshed = store.updateCampaign(campaign.id, {
    playerCharacterId: player === null ? null : player.id,
    sceneState: {
      ...campaign.sceneState,
      presentIds,
    },
  });

  return { store, campaign: refreshed, player, mara };
}

describe('MuseService upgraded suggestDevelopment and suggestPlayerReplies (RP #18 Task 3)', () => {
  it('runs Solo suggestDevelopment from campaign hooks without calling scribeService.loadState and cycles exclusions to null', async () => {
    const { store, campaign, player } = createMuseCampaign({ campaignType: CampaignType.Solo });
    try {
      const unusedHook = store.createCampaignHook(campaign.id, {
        text: MuseTestSuite.UnusedHookText,
        status: HookStatus.Unused,
      });
      const activeHook = store.createCampaignHook(campaign.id, {
        text: MuseTestSuite.ActiveHookText,
        status: HookStatus.Active,
        consequence: MuseTestSuite.ActiveHookConsequence,
      });
      store.createEncounterNpc(campaign.id, {
        handle: MuseTestSuite.NpcHandle,
        name: MuseTestSuite.NpcName,
        species: MuseTestSuite.NpcSpecies,
        gender: MuseTestSuite.NpcGender,
        age: MuseTestSuite.NpcAge,
        appearance: MuseTestSuite.NpcAppearance,
        role: MuseTestSuite.NpcRole,
        demeanor: MuseTestSuite.NpcDemeanor,
        status: MuseTestSuite.NpcStatus,
        manner: MuseTestSuite.NpcManner,
        wants: MuseTestSuite.NpcPrivateWantsSentinel,
        limit: MuseTestSuite.NpcLimit,
      });
      store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: MuseTestSuite.UserThoughtTurn, witnessIds: [player.id] },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: player.id,
          speakerName: player.name,
          text: MuseTestSuite.UserThoughtTurn,
        },
        assistantTurn: { mode: TurnMode.Normal, rawText: MuseTestSuite.TurnAssistantPrefix, witnessIds: [player.id] },
        assistantBeats: [{
          speakerType: SpeakerType.Narrator,
          characterId: null,
          speakerName: SpeakerType.label(SpeakerType.Narrator),
          text: MuseTestSuite.TurnAssistantPrefix,
        }],
        nextSceneState: campaign.sceneState,
      });

      let loadStateCalls = MuseTestSuite.Zero;
      const throwingScribe = {
        /**
         * @returns {never}
         * @throws {Error}
         */
        loadState() {
          loadStateCalls += MuseTestSuite.One;
          throw new Error(MuseTestSuite.LoadStateCalledError);
        },
      };

      const { client, calls } = createMuseFakeClient([
        MuseTestSuite.SuggestTagReply,
        MuseTestSuite.SuggestRepairedReply,
      ], { store });
      const muse = new MuseService({ store, client, scribeService: throwingScribe });

      const first = await muse.suggestDevelopment({ campaignId: campaign.id });
      assert.equal(loadStateCalls, MuseTestSuite.Zero);
      assert.equal(first.threadId, `${MuseService.Settings.HookIdPrefix}${activeHook.id}`);
      assert.equal(first.threadTitle, MuseTestSuite.ActiveHookText);
      assert.equal(first.sourceKind, MuseService.Settings.SourceKind.Hook);
      assert.equal(first.text, MuseTestSuite.SuggestExpectedText);

      const firstUserPrompt = calls[MuseTestSuite.Zero].body.messages[MuseTestSuite.One].content;
      assert.ok(firstUserPrompt.includes(MuseTestSuite.StorytellerSecretTag));
      assert.ok(firstUserPrompt.includes(MuseTestSuite.SecretPremiseSentinel));
      assert.ok(firstUserPrompt.includes(MuseTestSuite.ActiveHookConsequence));
      assert.ok(firstUserPrompt.includes(MuseTestSuite.NpcName));
      assert.ok(firstUserPrompt.includes(MuseTestSuite.SoloPresentLine));
      assert.equal(firstUserPrompt.includes(MuseTestSuite.PlayerPrivateThoughtSentinel), false);
      assert.equal(calls[MuseTestSuite.Zero].maxTokens, MuseService.Settings.SuggestMaxTokensCap);

      const second = await muse.suggestDevelopment({
        campaignId: campaign.id,
        excludeThreadIds: [first.threadId],
      });
      assert.equal(second.threadId, `${MuseService.Settings.HookIdPrefix}${unusedHook.id}`);
      assert.equal(second.sourceKind, MuseService.Settings.SourceKind.Hook);
      assert.equal(second.text, MuseTestSuite.SuggestRepairedExpected);

      const exhausted = await muse.suggestDevelopment({
        campaignId: campaign.id,
        excludeThreadIds: [first.threadId, second.threadId],
      });
      assert.equal(exhausted, null);
      assert.equal(calls.length, MuseTestSuite.Two);
    } finally {
      store.close();
    }
  });

  it('orders Ensemble candidates across active hooks, scene-relevant threads, unused hooks, and remaining threads', async () => {
    const { store, campaign, player, mara } = createMuseCampaign({ campaignType: CampaignType.Ensemble });
    try {
      const unusedHook = store.createCampaignHook(campaign.id, {
        text: MuseTestSuite.UnusedHookText,
        status: HookStatus.Unused,
      });
      const activeHook = store.createCampaignHook(campaign.id, {
        text: MuseTestSuite.ActiveHookText,
        status: HookStatus.Active,
      });

      const log = ScribeLogCore.create();
      let state = ScribeReplay.run(log, []);
      const syncedPlayer = ScribeLogCore.syncCharacterSubject(log, state, {
        subjectId: player.scribeSubjectId,
        name: player.name,
        aliases: [],
      });
      state = ScribeReplay.run(log, []);
      const syncedMara = ScribeLogCore.syncCharacterSubject(log, state, {
        subjectId: mara.scribeSubjectId,
        name: mara.name,
        aliases: mara.aliases,
      });
      store.updateCharacter(campaign.id, player.id, { scribeSubjectId: syncedPlayer.subjectId });
      store.updateCharacter(campaign.id, mara.id, { scribeSubjectId: syncedMara.subjectId });

      log.entries.push({
        sequence: log.nextSequence,
        kind: ScribeLogCore.Kind.Operator,
        origin: ScribeLogCore.Origin.Operator,
        messageIds: [],
        operations: [
          {
            type: ScribeAnswer.Type.ThreadOpen,
            thread: MuseTestSuite.OtherThreadId,
            text: MuseTestSuite.OtherThreadText,
            cite: null,
            position: MuseTestSuite.Zero,
          },
          {
            type: ScribeAnswer.Type.ThreadOpen,
            thread: MuseTestSuite.RelevantThreadId,
            text: MuseTestSuite.RelevantThreadText,
            cite: null,
            position: MuseTestSuite.Zero,
          },
        ],
        withdrawn: false,
      });
      log.nextThread = MuseTestSuite.Three;
      log.nextSequence += MuseTestSuite.One;
      log.revision += MuseTestSuite.One;
      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(log),
        lastTurnSeq: MuseTestSuite.Zero,
        dirty: false,
      });

      const { client } = createMuseFakeClient([
        MuseTestSuite.SuggestTagReply,
        MuseTestSuite.SuggestTagReply,
        MuseTestSuite.SuggestTagReply,
        MuseTestSuite.SuggestTagReply,
      ], { store });
      const scribeService = new ScribeService({ store, client });
      const muse = new MuseService({ store, client, scribeService });

      const pickedIds = [];
      const pickedKinds = [];
      for (let step = MuseTestSuite.Zero; step < MuseTestSuite.Four; step += MuseTestSuite.One) {
        const result = await muse.suggestDevelopment({
          campaignId: campaign.id,
          excludeThreadIds: pickedIds,
        });
        assert.notEqual(result, null);
        pickedIds.push(result.threadId);
        pickedKinds.push(result.sourceKind);
      }

      assert.deepEqual(pickedIds, [
        `${MuseService.Settings.HookIdPrefix}${activeHook.id}`,
        MuseTestSuite.RelevantThreadId,
        `${MuseService.Settings.HookIdPrefix}${unusedHook.id}`,
        MuseTestSuite.OtherThreadId,
      ]);
      assert.deepEqual(pickedKinds, [
        MuseService.Settings.SourceKind.Hook,
        MuseService.Settings.SourceKind.Thread,
        MuseService.Settings.SourceKind.Hook,
        MuseService.Settings.SourceKind.Thread,
      ]);

      const exhausted = await muse.suggestDevelopment({
        campaignId: campaign.id,
        excludeThreadIds: pickedIds,
      });
      assert.equal(exhausted, null);
    } finally {
      store.close();
    }
  });

  it('trims recent messages newest-first under RequestBudget and repairs malformed suggestions once', async () => {
    const { store, campaign, player } = createMuseCampaign({
      campaignType: CampaignType.Solo,
      replyReserve: MuseTestSuite.SmallReplyReserve,
    });
    try {
      store.createCampaignHook(campaign.id, {
        text: MuseTestSuite.ActiveHookText,
        status: HookStatus.Active,
      });
      for (let turnIndex = MuseTestSuite.One; turnIndex <= MuseTestSuite.Six; turnIndex += MuseTestSuite.One) {
        const marker = turnIndex === MuseTestSuite.One
          ? MuseTestSuite.OlderMarker
          : (turnIndex === MuseTestSuite.Six ? MuseTestSuite.NewestMarker : `${MuseTestSuite.TurnUserPrefix}${turnIndex}`);
        const paddedText = `${marker} ${MuseTestSuite.PublicPremise.repeat(MuseTestSuite.Four)}`;
        store.commitTurnPair({
          campaignId: campaign.id,
          userTurn: { mode: TurnMode.Normal, rawText: paddedText, witnessIds: [player.id] },
          userBeat: {
            speakerType: SpeakerType.Player,
            characterId: player.id,
            speakerName: player.name,
            text: paddedText,
          },
          assistantTurn: { mode: TurnMode.Normal, rawText: paddedText, witnessIds: [player.id] },
          assistantBeats: [{
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: SpeakerType.label(SpeakerType.Narrator),
            text: paddedText,
          }],
          nextSceneState: campaign.sceneState,
        });
      }

      const modelCatalog = {
        /**
         * @returns {number}
         */
        contextLength() {
          return MuseTestSuite.TightContextLength;
        },
      };

      const { client, calls, spends } = createMuseFakeClient([
        MuseTestSuite.SuggestTagReply,
        MuseTestSuite.SuggestMalformedReply,
        MuseTestSuite.SuggestRepairedReply,
        { text: MuseTestSuite.SuggestMalformedReply, finishReason: MuseTestSuite.FinishLength },
      ], { store });
      const scribeService = new ScribeService({ store, client });
      const budgetedMuse = new MuseService({ store, client, scribeService, modelCatalog });

      const budgeted = await budgetedMuse.suggestDevelopment({ campaignId: campaign.id });
      assert.equal(budgeted.text, MuseTestSuite.SuggestExpectedText);
      assert.equal(calls[MuseTestSuite.Zero].maxTokens, MuseTestSuite.SmallReplyReserve);
      assert.equal(calls[MuseTestSuite.Zero].logContext.action, ReplyLogAction.MuseSuggest);

      const userPrompt = calls[MuseTestSuite.Zero].body.messages[MuseTestSuite.One].content;
      assert.ok(userPrompt.includes(MuseTestSuite.NewestMarker));
      assert.equal(userPrompt.includes(MuseTestSuite.OlderMarker), false);

      const muse = new MuseService({ store, client, scribeService });
      const repaired = await muse.suggestDevelopment({ campaignId: campaign.id });
      assert.equal(repaired.text, MuseTestSuite.SuggestRepairedExpected);
      assert.equal(calls.length, MuseTestSuite.Three);
      assert.equal(calls[MuseTestSuite.Two].logContext.action, ReplyLogAction.MuseSuggestRepair);

      assert.equal(spends.length, MuseTestSuite.Three);
      assert.equal(spends.every((row) => row.stage === SpendStage.Muse), true);

      await assert.rejects(
        () => muse.suggestDevelopment({ campaignId: campaign.id }),
        MuseTestSuite.InvalidSuggestionPattern,
      );
      assert.equal(calls.length, MuseTestSuite.Four);

      store.updateCampaign(campaign.id, { models: { muse: MuseTestSuite.EmptyText } });
      await assert.rejects(
        () => muse.suggestDevelopment({ campaignId: campaign.id }),
        MuseTestSuite.NotConfiguredPattern,
      );
    } finally {
      store.close();
    }
  });

  it('enforces hard epistemic isolation in suggestPlayerReplies while retaining player private ((...)) thoughts and card', async () => {
    const { store, campaign, player, mara } = createMuseCampaign({ campaignType: CampaignType.Ensemble });
    try {
      store.createCampaignHook(campaign.id, {
        text: MuseTestSuite.HookSecretSentinel,
        status: HookStatus.Active,
      });
      store.createGlossaryEntry(campaign.id, {
        term: MuseTestSuite.GlossaryTerm,
        definition: MuseTestSuite.GlossaryDefinition,
        category: LoreCategory.Place,
        secretNotes: MuseTestSuite.GlossarySecretSentinel,
        alwaysActive: true,
      });
      store.createEncounterNpc(campaign.id, {
        handle: MuseTestSuite.NpcHandle,
        name: MuseTestSuite.NpcName,
        species: MuseTestSuite.NpcSpecies,
        gender: MuseTestSuite.NpcGender,
        age: MuseTestSuite.NpcAge,
        appearance: MuseTestSuite.NpcAppearance,
        role: MuseTestSuite.NpcRole,
        demeanor: MuseTestSuite.NpcDemeanor,
        status: MuseTestSuite.NpcStatus,
        manner: MuseTestSuite.NpcManner,
        wants: MuseTestSuite.NpcPrivateWantsSentinel,
        limit: MuseTestSuite.NpcLimit,
      });

      const log = ScribeLogCore.create();
      let state = ScribeReplay.run(log, []);
      const syncedMara = ScribeLogCore.syncCharacterSubject(log, state, {
        subjectId: mara.scribeSubjectId,
        name: mara.name,
        aliases: [],
      });
      state = ScribeReplay.run(log, []);
      ScribeLogCore.rule(log, state, {
        type: ScribeLogCore.Ruling.AddFact,
        subject: syncedMara.subjectId,
        category: ScribeCategory.Names.Appearance,
        target: null,
        text: MuseTestSuite.HiddenScribeFactSentinel,
        hidden: true,
        cite: null,
        position: MuseTestSuite.Zero,
      });
      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(log),
        lastTurnSeq: MuseTestSuite.Zero,
        dirty: false,
      });

      store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: MuseTestSuite.UserThoughtTurn,
          witnessIds: [player.id, mara.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: player.id,
          speakerName: player.name,
          text: MuseTestSuite.UserThoughtTurn,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: MuseTestSuite.CastVisibleReply,
          witnessIds: [player.id, mara.id],
        },
        assistantBeats: [{
          speakerType: SpeakerType.Character,
          characterId: mara.id,
          speakerName: mara.name,
          text: MuseTestSuite.CastVisibleReply,
          mindPacket: {
            thoughts: MuseTestSuite.CastMindThoughtSentinel,
            next: null,
            direction: { reacting: MuseTestSuite.PlayerSlug, beatGoal: MuseTestSuite.EmptyText },
          },
        }],
        nextSceneState: campaign.sceneState,
      });

      const { client, calls } = createMuseFakeClient([MuseTestSuite.ReplyOptionsValid], { store });
      const scribeService = new ScribeService({ store, client });
      const muse = new MuseService({ store, client, scribeService });

      const result = await muse.suggestPlayerReplies({ campaignId: campaign.id });
      assert.equal(result.options.length, MuseTestSuite.Three);
      assert.equal(result.options[MuseTestSuite.Zero].label, MuseTestSuite.ExpectedOptionOneLabel);
      assert.equal(result.options[MuseTestSuite.One].label, MuseTestSuite.ExpectedOptionTwoLabel);
      assert.equal(result.options[MuseTestSuite.Two].label, MuseTestSuite.ExpectedOptionThreeLabel);
      assert.equal(calls[MuseTestSuite.Zero].maxTokens, MuseService.Settings.RepliesMaxTokensCap);
      assert.equal(calls[MuseTestSuite.Zero].logContext.action, ReplyLogAction.MuseReplyOptions);

      const fullPromptText = calls[MuseTestSuite.Zero].body.messages
        .map((message) => message.content)
        .join(MuseTestSuite.LineSeparator);
      const forbiddenSentinels = [
        MuseTestSuite.SecretPremiseSentinel,
        MuseTestSuite.HiddenScribeFactSentinel,
        MuseTestSuite.GlossarySecretSentinel,
        MuseTestSuite.OtherCharCardSentinel,
        MuseTestSuite.CastMindThoughtSentinel,
        MuseTestSuite.NpcPrivateWantsSentinel,
        MuseTestSuite.HookSecretSentinel,
      ];
      for (const sentinel of forbiddenSentinels) {
        assert.equal(fullPromptText.includes(sentinel), false, sentinel);
      }

      assert.ok(fullPromptText.includes(MuseTestSuite.PlayerPrivateThoughtSentinel));
      assert.ok(fullPromptText.includes(MuseTestSuite.PlayerPersonality));
      assert.ok(fullPromptText.includes(MuseTestSuite.PlayerSpeakingQuirks));
      assert.ok(fullPromptText.includes(MuseTestSuite.MaraName));
      assert.ok(fullPromptText.includes(MuseTestSuite.NpcName));
    } finally {
      store.close();
    }
  });

  it('omits <player> when playerCharacterId is null and repairs malformed reply options once', async () => {
    const { store, campaign } = createMuseCampaign({
      campaignType: CampaignType.Solo,
      includePlayer: false,
    });
    try {
      const { client, calls } = createMuseFakeClient([
        MuseTestSuite.ReplyOptionsMalformed,
        MuseTestSuite.ReplyOptionsRepaired,
        MuseTestSuite.ReplyOptionsMalformed,
        MuseTestSuite.ReplyOptionsMalformed,
      ], { store });
      const scribeService = new ScribeService({ store, client });
      const muse = new MuseService({ store, client, scribeService });

      const repaired = await muse.suggestPlayerReplies({ campaignId: campaign.id });
      assert.equal(repaired.options.length, MuseTestSuite.One);
      assert.equal(repaired.options[MuseTestSuite.Zero].label, MuseTestSuite.ExpectedRepairedLabel);
      assert.equal(calls.length, MuseTestSuite.Two);
      assert.equal(calls[MuseTestSuite.One].logContext.action, ReplyLogAction.MuseReplyOptionsRepair);

      const firstUserPrompt = calls[MuseTestSuite.Zero].body.messages[MuseTestSuite.One].content;
      assert.equal(firstUserPrompt.includes(MuseTestSuite.PlayerTag), false);

      await assert.rejects(
        () => muse.suggestPlayerReplies({ campaignId: campaign.id }),
        MuseTestSuite.InvalidRepliesPattern,
      );
      assert.equal(calls.length, MuseTestSuite.Four);
    } finally {
      store.close();
    }
  });

  it('budgets RequestBudget using capped maxTokens (not uncapped replyReserve) and throws RangeError on mandatory overflow', async () => {
    const { store, campaign } = createMuseCampaign({
      campaignType: CampaignType.Solo,
      replyReserve: MuseTestSuite.DefaultReserveThreeThousand,
    });
    try {
      store.createCampaignHook(campaign.id, {
        text: MuseTestSuite.ActiveHookText,
        status: HookStatus.Active,
      });

      const midCatalog = {
        /**
         * @returns {number}
         */
        contextLength() {
          return MuseTestSuite.MidContextLength;
        },
      };
      const { client, calls } = createMuseFakeClient([MuseTestSuite.SuggestTagReply], { store });
      const scribeService = new ScribeService({ store, client });
      const midMuse = new MuseService({ store, client, scribeService, modelCatalog: midCatalog });

      const suggestion = await midMuse.suggestDevelopment({ campaignId: campaign.id });
      assert.equal(suggestion.text, MuseTestSuite.SuggestExpectedText);
      assert.equal(calls.length, MuseTestSuite.One);
      assert.equal(calls[MuseTestSuite.Zero].maxTokens, MuseService.Settings.SuggestMaxTokensCap);

      const tinyCatalog = {
        /**
         * @returns {number}
         */
        contextLength() {
          return MuseTestSuite.TinyOverflowContextLength;
        },
      };
      const overflowMuse = new MuseService({ store, client, scribeService, modelCatalog: tinyCatalog });
      await assert.rejects(
        () => overflowMuse.suggestDevelopment({ campaignId: campaign.id }),
        { name: RangeError.name, message: MuseTestSuite.BudgetExceededPattern },
      );
      assert.equal(calls.length, MuseTestSuite.One);
    } finally {
      store.close();
    }
  });

  it('excludes unwitnessed cut-away dialogue and cut-away situation from suggestPlayerReplies while keeping witnessed turns chronological', async () => {
    const { store, campaign, player, mara } = createMuseCampaign({ campaignType: CampaignType.Ensemble });
    try {
      store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: MuseTestSuite.WitnessedEarlierText,
          witnessIds: [player.id, mara.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: player.id,
          speakerName: player.name,
          text: MuseTestSuite.WitnessedEarlierText,
          witnessIds: [player.id, mara.id],
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: MuseTestSuite.WitnessedLaterText,
          witnessIds: [player.id, mara.id],
        },
        assistantBeats: [{
          speakerType: SpeakerType.Character,
          characterId: mara.id,
          speakerName: mara.name,
          text: MuseTestSuite.WitnessedLaterText,
          witnessIds: [player.id, mara.id],
        }],
        nextSceneState: campaign.sceneState,
      });

      store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Narrator,
          rawText: MuseTestSuite.CutawayDialogueSentinel,
          witnessIds: [mara.id],
        },
        userBeat: {
          speakerType: SpeakerType.Narrator,
          characterId: null,
          speakerName: SpeakerType.label(SpeakerType.Narrator),
          text: MuseTestSuite.CutawayDialogueSentinel,
          witnessIds: [mara.id],
        },
        assistantTurn: {
          mode: TurnMode.Narrator,
          rawText: MuseTestSuite.CutawayDialogueSentinel,
          witnessIds: [mara.id],
          directorPlan: { situation: MuseTestSuite.CutawaySituationSentinel },
        },
        assistantBeats: [{
          speakerType: SpeakerType.Character,
          characterId: mara.id,
          speakerName: mara.name,
          text: MuseTestSuite.CutawayDialogueSentinel,
          witnessIds: [mara.id],
        }],
        nextSceneState: campaign.sceneState,
      });

      const { client, calls } = createMuseFakeClient([MuseTestSuite.ReplyOptionsWithBlank], { store });
      const scribeService = new ScribeService({ store, client });
      const muse = new MuseService({ store, client, scribeService });

      const result = await muse.suggestPlayerReplies({ campaignId: campaign.id });
      assert.equal(result.options.length, MuseTestSuite.One);
      assert.equal(result.options[MuseTestSuite.Zero].label, MuseTestSuite.KeptOptionLabel);
      assert.equal(result.options[MuseTestSuite.Zero].text, MuseTestSuite.KeptOptionText);

      const userPrompt = calls[MuseTestSuite.Zero].body.messages[MuseTestSuite.One].content;
      assert.equal(userPrompt.includes(MuseTestSuite.CutawayDialogueSentinel), false);
      assert.equal(userPrompt.includes(MuseTestSuite.CutawaySituationSentinel), false);
      const olderIndex = userPrompt.indexOf(MuseTestSuite.WitnessedEarlierText);
      const newerIndex = userPrompt.indexOf(MuseTestSuite.WitnessedLaterText);
      assert.equal(olderIndex >= MuseTestSuite.Zero, true);
      assert.equal(newerIndex > olderIndex, true);
    } finally {
      store.close();
    }
  });

  it('skips FormatRepair on truncated or empty reply options and ignores resolved hooks when no other candidates exist', async () => {
    const { store, campaign } = createMuseCampaign({ campaignType: CampaignType.Solo });
    try {
      store.createCampaignHook(campaign.id, {
        text: MuseTestSuite.ResolvedHookText,
        status: HookStatus.Resolved,
      });

      const { client, calls } = createMuseFakeClient([
        { text: MuseTestSuite.ReplyOptionsMalformed, finishReason: MuseTestSuite.FinishLength },
        MuseTestSuite.EmptyText,
      ], { store });
      const scribeService = new ScribeService({ store, client });
      const muse = new MuseService({ store, client, scribeService });

      const resolvedOnly = await muse.suggestDevelopment({ campaignId: campaign.id });
      assert.equal(resolvedOnly, null);
      assert.equal(calls.length, MuseTestSuite.Zero);

      await assert.rejects(
        () => muse.suggestPlayerReplies({ campaignId: campaign.id }),
        MuseTestSuite.InvalidRepliesPattern,
      );
      assert.equal(calls.length, MuseTestSuite.One);

      await assert.rejects(
        () => muse.suggestPlayerReplies({ campaignId: campaign.id }),
        MuseTestSuite.InvalidRepliesPattern,
      );
      assert.equal(calls.length, MuseTestSuite.Two);
    } finally {
      store.close();
    }
  });
});
