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
import { ConflictError } from '../src/store/ConflictError.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { AvatarToken } from '../src/store/enums/AvatarToken.mjs';
import { BusyLevel } from '../src/store/enums/BusyLevel.mjs';
import { CampaignType } from '../src/store/enums/CampaignType.mjs';
import { CharacterTier } from '../src/store/enums/CharacterTier.mjs';
import { FlashbackMode } from '../src/store/enums/FlashbackMode.mjs';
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
  FlashbackCountOverPageLimit: 55,
  MaxTextLengthPlusOne: 121,
  PadChar: 'a',
  HearthAndCrustLocation: 'The Hearth & Crust',
  GalleryFlashbackLocation: 'The Summer Home Gallery',
  GalleryFlashbackEra: 'Three winters before the seal broke',
  YeralinaHandle: 'yeralina-stillspire',
  YeralinaName: 'Yeralina Stillspire',
  YeralinaRole: 'Archivist rival',
  PresentDayTurnSentinel: 'PRESENT_DAY_HEARTH_AND_CRUST_TURN_370',
  PresentDayReplySentinel: 'PRESENT_DAY_HEARTH_AND_CRUST_REPLY_370',
  FlashbackTurnSentinel: 'FLASHBACK_GALLERY_MEMORY_TURN_371',
  FlashbackReplySentinel: 'FLASHBACK_GALLERY_YERALINA_REPLY_371',
  PrivateFlashbackLeakSentinel: 'PRIVATE_FLASHBACK_SECRET_LEAK_777',
  PresentSceneSummarySentinel: 'PRESENT_SCENE_SUMMARY_SAFE_888',
  FlashbackSceneSummarySentinel: 'FLASHBACK_SCENE_SUMMARY_LEAK_889',
  FlashbackFrameOpenTag: '<flashback_frame>',
  EraLinePrefix: 'Era: ',
  DefaultFlashbackLocation: 'Flashback scene',
  ToneLinePrefix: 'Tone: ',
  XmlInjectedEra: 'Year 100 <injected>bad</injected>',
  XmlInjectedLocation: 'Gallery>',
  LoneSurrogateText: 'Year \uD800 broken',
  UnknownOptionValue: 'unexpected',
  SymbolOptionDescription: 'unexpectedOption',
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

  it('blocks suggestDevelopment with ConflictError during active flashbacks (Solo & Ensemble) and rejects unknown or symbol option keys', async () => {
    const soloFixture = createMuseCampaign({ campaignType: CampaignType.Solo });
    const ensembleFixture = createMuseCampaign({ campaignType: CampaignType.Ensemble });
    try {
      soloFixture.store.createCampaignHook(soloFixture.campaign.id, {
        text: MuseTestSuite.ActiveHookText,
        status: HookStatus.Active,
      });
      soloFixture.store.startFlashback({
        campaignId: soloFixture.campaign.id,
        mode: FlashbackMode.Private,
        povCharacterId: soloFixture.player.id,
        povName: soloFixture.player.name,
        eraLabel: MuseTestSuite.GalleryFlashbackEra,
        location: MuseTestSuite.GalleryFlashbackLocation,
        castIds: [soloFixture.player.id],
        listenerIds: [],
        initialNpcs: [],
      });

      ensembleFixture.store.createCampaignHook(ensembleFixture.campaign.id, {
        text: MuseTestSuite.ActiveHookText,
        status: HookStatus.Active,
      });
      ensembleFixture.store.startFlashback({
        campaignId: ensembleFixture.campaign.id,
        mode: FlashbackMode.Told,
        povCharacterId: ensembleFixture.player.id,
        povName: ensembleFixture.player.name,
        eraLabel: MuseTestSuite.GalleryFlashbackEra,
        location: MuseTestSuite.GalleryFlashbackLocation,
        castIds: [ensembleFixture.player.id],
        listenerIds: [ensembleFixture.mara.id],
        initialNpcs: [],
      });

      const soloFake = createMuseFakeClient([], { store: soloFixture.store });
      const soloScribe = new ScribeService({ store: soloFixture.store, client: soloFake.client });
      const soloMuse = new MuseService({
        store: soloFixture.store,
        client: soloFake.client,
        scribeService: soloScribe,
      });

      const ensembleFake = createMuseFakeClient([], { store: ensembleFixture.store });
      const ensembleScribe = new ScribeService({ store: ensembleFixture.store, client: ensembleFake.client });
      const ensembleMuse = new MuseService({
        store: ensembleFixture.store,
        client: ensembleFake.client,
        scribeService: ensembleScribe,
      });

      await assert.rejects(
        () => soloMuse.suggestDevelopment({ campaignId: soloFixture.campaign.id }),
        ConflictError,
      );
      await assert.rejects(
        () => ensembleMuse.suggestDevelopment({ campaignId: ensembleFixture.campaign.id }),
        ConflictError,
      );
      assert.equal(soloFake.calls.length, MuseTestSuite.Zero);
      assert.equal(ensembleFake.calls.length, MuseTestSuite.Zero);

      await assert.rejects(
        () => soloMuse.suggestDevelopment({
          campaignId: soloFixture.campaign.id,
          bogusKey: MuseTestSuite.UnknownOptionValue,
        }),
        TypeError,
      );
      const symbolKey = Symbol(MuseTestSuite.SymbolOptionDescription);
      await assert.rejects(
        () => soloMuse.suggestDevelopment({
          campaignId: soloFixture.campaign.id,
          [symbolKey]: MuseTestSuite.UnknownOptionValue,
        }),
        TypeError,
      );
      await assert.rejects(
        () => soloMuse.suggestPlayerReplies({
          campaignId: soloFixture.campaign.id,
          bogusKey: MuseTestSuite.UnknownOptionValue,
        }),
        TypeError,
      );
      await assert.rejects(
        () => soloMuse.suggestPlayerReplies({
          campaignId: soloFixture.campaign.id,
          [symbolKey]: MuseTestSuite.UnknownOptionValue,
        }),
        TypeError,
      );
    } finally {
      soloFixture.store.close();
      ensembleFixture.store.close();
    }
  });

  it('excludes Private flashback turns across >50 paginated turns and ignores flashback Scribe scenes in present-day suggestDevelopment and suggestPlayerReplies', async () => {
    const soloFixture = createMuseCampaign({ campaignType: CampaignType.Solo });
    const ensembleFixture = createMuseCampaign({ campaignType: CampaignType.Ensemble });
    try {
      soloFixture.store.createCampaignHook(soloFixture.campaign.id, {
        text: MuseTestSuite.ActiveHookText,
        status: HookStatus.Active,
      });
      soloFixture.store.commitTurnPair({
        campaignId: soloFixture.campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: MuseTestSuite.PresentDayTurnSentinel,
          witnessIds: [soloFixture.player.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: soloFixture.player.id,
          speakerName: soloFixture.player.name,
          text: MuseTestSuite.PresentDayTurnSentinel,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: MuseTestSuite.PresentDayReplySentinel,
          witnessIds: [soloFixture.player.id],
        },
        assistantBeats: [{
          speakerType: SpeakerType.Narrator,
          characterId: null,
          speakerName: SpeakerType.label(SpeakerType.Narrator),
          text: MuseTestSuite.PresentDayReplySentinel,
        }],
        nextSceneState: soloFixture.campaign.sceneState,
      });

      const startedSoloFlashback = soloFixture.store.startFlashback({
        campaignId: soloFixture.campaign.id,
        mode: FlashbackMode.Private,
        povCharacterId: soloFixture.player.id,
        povName: soloFixture.player.name,
        eraLabel: MuseTestSuite.GalleryFlashbackEra,
        location: MuseTestSuite.GalleryFlashbackLocation,
        castIds: [soloFixture.player.id],
        listenerIds: [],
        initialNpcs: [],
      });
      const soloFlashbackId = startedSoloFlashback.campaign.sceneState.flashback.id;
      for (let pairIndex = MuseTestSuite.Zero; pairIndex < MuseTestSuite.FlashbackCountOverPageLimit; pairIndex += MuseTestSuite.One) {
        const flashbackLine = `${MuseTestSuite.PrivateFlashbackLeakSentinel}_${pairIndex}`;
        soloFixture.store.commitTurnPair({
          campaignId: soloFixture.campaign.id,
          userTurn: {
            mode: TurnMode.Normal,
            rawText: flashbackLine,
            witnessIds: [soloFixture.player.id],
          },
          userBeat: {
            speakerType: SpeakerType.Player,
            characterId: soloFixture.player.id,
            speakerName: soloFixture.player.name,
            text: flashbackLine,
          },
          assistantTurn: {
            mode: TurnMode.Normal,
            rawText: flashbackLine,
            witnessIds: [soloFixture.player.id],
          },
          assistantBeats: [{
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: SpeakerType.label(SpeakerType.Narrator),
            text: flashbackLine,
          }],
          nextSceneState: startedSoloFlashback.campaign.sceneState,
          flashbackId: soloFlashbackId,
          flashbackMode: FlashbackMode.Private,
        });
      }
      soloFixture.store.restoreSuspendedFlashback(soloFixture.campaign.id);

      const soloFake = createMuseFakeClient([
        MuseTestSuite.SuggestTagReply,
        MuseTestSuite.ReplyOptionsValid,
      ], { store: soloFixture.store });
      const soloScribe = new ScribeService({ store: soloFixture.store, client: soloFake.client });
      const soloMuse = new MuseService({
        store: soloFixture.store,
        client: soloFake.client,
        scribeService: soloScribe,
      });

      await soloMuse.suggestDevelopment({ campaignId: soloFixture.campaign.id });
      const soloSuggestPrompt = soloFake.calls[MuseTestSuite.Zero].body.messages[MuseTestSuite.One].content;
      assert.ok(soloSuggestPrompt.includes(MuseTestSuite.PresentDayTurnSentinel));
      assert.equal(soloSuggestPrompt.includes(MuseTestSuite.PrivateFlashbackLeakSentinel), false);

      await soloMuse.suggestPlayerReplies({ campaignId: soloFixture.campaign.id });
      const soloRepliesPrompt = soloFake.calls[MuseTestSuite.One].body.messages[MuseTestSuite.One].content;
      assert.ok(soloRepliesPrompt.includes(MuseTestSuite.PresentDayTurnSentinel));
      assert.equal(soloRepliesPrompt.includes(MuseTestSuite.PrivateFlashbackLeakSentinel), false);

      ensembleFixture.store.createCampaignHook(ensembleFixture.campaign.id, {
        text: MuseTestSuite.ActiveHookText,
        status: HookStatus.Active,
      });
      ensembleFixture.store.commitTurnPair({
        campaignId: ensembleFixture.campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: MuseTestSuite.PresentDayTurnSentinel,
          witnessIds: [ensembleFixture.player.id, ensembleFixture.mara.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: ensembleFixture.player.id,
          speakerName: ensembleFixture.player.name,
          text: MuseTestSuite.PresentDayTurnSentinel,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: MuseTestSuite.PresentDayReplySentinel,
          witnessIds: [ensembleFixture.player.id, ensembleFixture.mara.id],
        },
        assistantBeats: [{
          speakerType: SpeakerType.Character,
          characterId: ensembleFixture.mara.id,
          speakerName: ensembleFixture.mara.name,
          text: MuseTestSuite.PresentDayReplySentinel,
        }],
        nextSceneState: ensembleFixture.campaign.sceneState,
      });
      const startedEnsembleFlashback = ensembleFixture.store.startFlashback({
        campaignId: ensembleFixture.campaign.id,
        mode: FlashbackMode.Private,
        povCharacterId: ensembleFixture.player.id,
        povName: ensembleFixture.player.name,
        eraLabel: MuseTestSuite.GalleryFlashbackEra,
        location: MuseTestSuite.GalleryFlashbackLocation,
        castIds: [ensembleFixture.player.id],
        listenerIds: [],
        initialNpcs: [],
      });
      const ensembleFlashbackId = startedEnsembleFlashback.campaign.sceneState.flashback.id;
      ensembleFixture.store.commitTurnPair({
        campaignId: ensembleFixture.campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: MuseTestSuite.PrivateFlashbackLeakSentinel,
          witnessIds: [ensembleFixture.player.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: ensembleFixture.player.id,
          speakerName: ensembleFixture.player.name,
          text: MuseTestSuite.PrivateFlashbackLeakSentinel,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: MuseTestSuite.PrivateFlashbackLeakSentinel,
          witnessIds: [ensembleFixture.player.id],
        },
        assistantBeats: [{
          speakerType: SpeakerType.Narrator,
          characterId: null,
          speakerName: SpeakerType.label(SpeakerType.Narrator),
          text: MuseTestSuite.PrivateFlashbackLeakSentinel,
        }],
        nextSceneState: startedEnsembleFlashback.campaign.sceneState,
        flashbackId: ensembleFlashbackId,
        flashbackMode: FlashbackMode.Private,
      });
      ensembleFixture.store.restoreSuspendedFlashback(ensembleFixture.campaign.id);

      const ensembleFake = createMuseFakeClient([
        MuseTestSuite.SuggestTagReply,
        MuseTestSuite.SuggestTagReply,
        MuseTestSuite.ReplyOptionsValid,
      ], { store: ensembleFixture.store });
      const allFlashbackScribeStub = {
        /**
         * @returns {{state: object, messages: Array<object>}}
         */
        loadState() {
          return {
            state: {
              subjects: [],
              threads: [],
              scenes: [
                {
                  flashback: true,
                  present: [],
                  summary: MuseTestSuite.FlashbackSceneSummarySentinel,
                },
              ],
            },
            messages: [
              { position: MuseTestSuite.One, text: MuseTestSuite.PresentDayTurnSentinel, flashbackId: null },
              { position: MuseTestSuite.Two, text: MuseTestSuite.PrivateFlashbackLeakSentinel, flashbackId: ensembleFlashbackId },
            ],
          };
        },
      };
      const allFlashbackMuse = new MuseService({
        store: ensembleFixture.store,
        client: ensembleFake.client,
        scribeService: allFlashbackScribeStub,
      });
      await allFlashbackMuse.suggestDevelopment({ campaignId: ensembleFixture.campaign.id });
      const allFlashbackPrompt = ensembleFake.calls[MuseTestSuite.Zero].body.messages[MuseTestSuite.One].content;
      assert.ok(allFlashbackPrompt.includes(MuseTestSuite.PresentDayTurnSentinel));
      assert.equal(allFlashbackPrompt.includes(MuseTestSuite.PrivateFlashbackLeakSentinel), false);
      assert.equal(allFlashbackPrompt.includes(MuseTestSuite.FlashbackSceneSummarySentinel), false);

      const mixedScenesScribeStub = {
        /**
         * @returns {{state: object, messages: Array<object>}}
         */
        loadState() {
          return {
            state: {
              subjects: [],
              threads: [],
              scenes: [
                {
                  flashback: false,
                  present: [],
                  summary: MuseTestSuite.PresentSceneSummarySentinel,
                },
                {
                  flashback: true,
                  present: [],
                  summary: MuseTestSuite.FlashbackSceneSummarySentinel,
                },
              ],
            },
            messages: [
              { position: MuseTestSuite.One, text: MuseTestSuite.PresentDayTurnSentinel, flashbackId: null },
              { position: MuseTestSuite.Two, text: MuseTestSuite.PrivateFlashbackLeakSentinel, flashbackId: ensembleFlashbackId },
            ],
          };
        },
      };
      const mixedScenesMuse = new MuseService({
        store: ensembleFixture.store,
        client: ensembleFake.client,
        scribeService: mixedScenesScribeStub,
      });
      await mixedScenesMuse.suggestDevelopment({ campaignId: ensembleFixture.campaign.id });
      const mixedScenesPrompt = ensembleFake.calls[MuseTestSuite.One].body.messages[MuseTestSuite.One].content;
      assert.ok(mixedScenesPrompt.includes(MuseTestSuite.PresentSceneSummarySentinel));
      assert.equal(mixedScenesPrompt.includes(MuseTestSuite.FlashbackSceneSummarySentinel), false);
      assert.equal(mixedScenesPrompt.includes(MuseTestSuite.PrivateFlashbackLeakSentinel), false);

      await allFlashbackMuse.suggestPlayerReplies({ campaignId: ensembleFixture.campaign.id });
      const ensembleRepliesPrompt = ensembleFake.calls[MuseTestSuite.Two].body.messages[MuseTestSuite.One].content;
      assert.ok(ensembleRepliesPrompt.includes(MuseTestSuite.PresentDayTurnSentinel));
      assert.equal(ensembleRepliesPrompt.includes(MuseTestSuite.PrivateFlashbackLeakSentinel), false);
    } finally {
      soloFixture.store.close();
      ensembleFixture.store.close();
    }
  });

  it('frames suggestPlayerReplies for active flashbacks, pre-start drafts (blank location fallback, no Tone leak), validation errors, NPC-only 409, and archived player', async () => {
    const { store, campaign, player, mara } = createMuseCampaign({ campaignType: CampaignType.Ensemble });
    try {
      const updatedCampaign = store.updateCampaign(campaign.id, {
        sceneState: {
          ...campaign.sceneState,
          location: MuseTestSuite.HearthAndCrustLocation,
          style: SceneStyle.Tension,
        },
      });
      store.createEncounterNpc(updatedCampaign.id, {
        handle: MuseTestSuite.NpcHandle,
        name: MuseTestSuite.NpcName,
        role: MuseTestSuite.NpcRole,
      });
      store.commitTurnPair({
        campaignId: updatedCampaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: MuseTestSuite.PresentDayTurnSentinel,
          witnessIds: [player.id, mara.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: player.id,
          speakerName: player.name,
          text: MuseTestSuite.PresentDayTurnSentinel,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: MuseTestSuite.PresentDayReplySentinel,
          witnessIds: [player.id, mara.id],
        },
        assistantBeats: [{
          speakerType: SpeakerType.Character,
          characterId: mara.id,
          speakerName: mara.name,
          text: MuseTestSuite.PresentDayReplySentinel,
        }],
        nextSceneState: updatedCampaign.sceneState,
      });

      const { client, calls } = createMuseFakeClient([
        MuseTestSuite.ReplyOptionsValid,
        MuseTestSuite.ReplyOptionsValid,
        MuseTestSuite.ReplyOptionsValid,
        MuseTestSuite.ReplyOptionsValid,
      ], { store });
      const scribeService = new ScribeService({ store, client });
      const muse = new MuseService({ store, client, scribeService });

      await muse.suggestPlayerReplies({
        campaignId: updatedCampaign.id,
        flashbackDraft: {
          mode: FlashbackMode.Told,
          povCharacterId: player.id,
          eraLabel: MuseTestSuite.GalleryFlashbackEra,
          location: MuseTestSuite.EmptyText,
          castIds: [player.id],
        },
      });
      const draftPrompt = calls[MuseTestSuite.Zero].body.messages[MuseTestSuite.One].content;
      assert.ok(draftPrompt.includes(MuseTestSuite.FlashbackFrameOpenTag));
      assert.ok(draftPrompt.includes(`${MuseTestSuite.EraLinePrefix}${MuseTestSuite.GalleryFlashbackEra}`));
      assert.ok(draftPrompt.includes(MuseTestSuite.DefaultFlashbackLocation));
      assert.equal(draftPrompt.includes(MuseTestSuite.ToneLinePrefix), false);
      assert.equal(draftPrompt.includes(MuseTestSuite.TensionStyleText), false);
      assert.equal(draftPrompt.includes(MuseTestSuite.HearthAndCrustLocation), false);
      assert.equal(draftPrompt.includes(MuseTestSuite.PresentDayTurnSentinel), false);
      assert.equal(draftPrompt.includes(MuseTestSuite.NpcName), false);
      assert.equal(draftPrompt.includes(MuseTestSuite.FactText), false);

      await assert.rejects(
        () => muse.suggestPlayerReplies({
          campaignId: updatedCampaign.id,
          flashbackDraft: {
            mode: FlashbackMode.Told,
            povCharacterId: player.id,
            eraLabel: MuseTestSuite.XmlInjectedEra,
            location: MuseTestSuite.GalleryFlashbackLocation,
          },
        }),
        RangeError,
      );
      await assert.rejects(
        () => muse.suggestPlayerReplies({
          campaignId: updatedCampaign.id,
          flashbackDraft: {
            mode: FlashbackMode.Told,
            povCharacterId: player.id,
            eraLabel: MuseTestSuite.GalleryFlashbackEra,
            location: MuseTestSuite.XmlInjectedLocation,
          },
        }),
        RangeError,
      );
      await assert.rejects(
        () => muse.suggestPlayerReplies({
          campaignId: updatedCampaign.id,
          flashbackDraft: {
            mode: FlashbackMode.Told,
            povCharacterId: player.id,
            eraLabel: MuseTestSuite.LoneSurrogateText,
            location: MuseTestSuite.GalleryFlashbackLocation,
          },
        }),
        RangeError,
      );
      await assert.rejects(
        () => muse.suggestPlayerReplies({
          campaignId: updatedCampaign.id,
          flashbackDraft: {
            mode: FlashbackMode.Told,
            povCharacterId: player.id,
            eraLabel: MuseTestSuite.PadChar.repeat(MuseTestSuite.MaxTextLengthPlusOne),
            location: MuseTestSuite.GalleryFlashbackLocation,
          },
        }),
        RangeError,
      );
      await assert.rejects(
        () => muse.suggestPlayerReplies({
          campaignId: updatedCampaign.id,
          flashbackDraft: {
            mode: FlashbackMode.Told,
            povCharacterId: player.id,
            location: MuseTestSuite.GalleryFlashbackLocation,
            unknownDraftKey: MuseTestSuite.UnknownOptionValue,
          },
        }),
        TypeError,
      );
      await assert.rejects(
        () => muse.suggestPlayerReplies({
          campaignId: updatedCampaign.id,
          flashbackDraft: {
            mode: FlashbackMode.Told,
            povCharacterId: mara.id,
            eraLabel: MuseTestSuite.GalleryFlashbackEra,
            location: MuseTestSuite.GalleryFlashbackLocation,
            castIds: [mara.id],
          },
        }),
        ConflictError,
      );
      assert.equal(calls.length, MuseTestSuite.One);

      const started = store.startFlashback({
        campaignId: updatedCampaign.id,
        mode: FlashbackMode.Told,
        povCharacterId: player.id,
        povName: player.name,
        eraLabel: MuseTestSuite.GalleryFlashbackEra,
        location: MuseTestSuite.GalleryFlashbackLocation,
        castIds: [player.id],
        listenerIds: [mara.id],
        initialNpcs: [{
          handle: MuseTestSuite.YeralinaHandle,
          name: MuseTestSuite.YeralinaName,
          role: MuseTestSuite.YeralinaRole,
        }],
      });
      const activeFlashbackId = started.campaign.sceneState.flashback.id;
      store.commitTurnPair({
        campaignId: updatedCampaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: MuseTestSuite.FlashbackTurnSentinel,
          witnessIds: [player.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: player.id,
          speakerName: player.name,
          text: MuseTestSuite.FlashbackTurnSentinel,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: MuseTestSuite.FlashbackReplySentinel,
          witnessIds: [player.id],
        },
        assistantBeats: [{
          speakerType: SpeakerType.Narrator,
          characterId: null,
          speakerName: SpeakerType.label(SpeakerType.Narrator),
          text: MuseTestSuite.FlashbackReplySentinel,
        }],
        nextSceneState: started.campaign.sceneState,
        flashbackId: activeFlashbackId,
        flashbackMode: FlashbackMode.Told,
      });

      await assert.rejects(
        () => muse.suggestPlayerReplies({
          campaignId: updatedCampaign.id,
          flashbackDraft: {
            mode: FlashbackMode.Told,
            povCharacterId: player.id,
            location: MuseTestSuite.GalleryFlashbackLocation,
          },
        }),
        ConflictError,
      );
      assert.equal(calls.length, MuseTestSuite.One);

      await muse.suggestPlayerReplies({ campaignId: updatedCampaign.id });
      const activePrompt = calls[MuseTestSuite.One].body.messages[MuseTestSuite.One].content;
      assert.ok(activePrompt.includes(MuseTestSuite.FlashbackFrameOpenTag));
      assert.ok(activePrompt.includes(`${MuseTestSuite.EraLinePrefix}${MuseTestSuite.GalleryFlashbackEra}`));
      assert.ok(activePrompt.includes(MuseTestSuite.GalleryFlashbackLocation));
      assert.ok(activePrompt.includes(MuseTestSuite.YeralinaName));
      assert.ok(activePrompt.includes(MuseTestSuite.FlashbackTurnSentinel));
      assert.equal(activePrompt.includes(MuseTestSuite.PresentDayTurnSentinel), false);
      assert.equal(activePrompt.includes(MuseTestSuite.HearthAndCrustLocation), false);

      store.restoreSuspendedFlashback(updatedCampaign.id);

      store.startFlashback({
        campaignId: updatedCampaign.id,
        mode: FlashbackMode.Told,
        povCharacterId: mara.id,
        povName: mara.name,
        eraLabel: MuseTestSuite.GalleryFlashbackEra,
        location: MuseTestSuite.GalleryFlashbackLocation,
        castIds: [mara.id],
        listenerIds: [player.id],
        initialNpcs: [],
      });
      await assert.rejects(
        () => muse.suggestPlayerReplies({ campaignId: updatedCampaign.id }),
        ConflictError,
      );
      assert.equal(calls.length, MuseTestSuite.Two);

      store.updateCharacter(updatedCampaign.id, player.id, { archived: true });
      await muse.suggestPlayerReplies({ campaignId: updatedCampaign.id });
      const archivedActivePrompt = calls[MuseTestSuite.Two].body.messages[MuseTestSuite.One].content;
      assert.equal(archivedActivePrompt.includes(MuseTestSuite.PlayerTag), false);
      assert.ok(archivedActivePrompt.includes(MuseTestSuite.FlashbackFrameOpenTag));

      store.restoreSuspendedFlashback(updatedCampaign.id);
      await muse.suggestPlayerReplies({
        campaignId: updatedCampaign.id,
        flashbackDraft: {
          mode: FlashbackMode.Told,
          povCharacterId: mara.id,
          eraLabel: MuseTestSuite.GalleryFlashbackEra,
          location: MuseTestSuite.GalleryFlashbackLocation,
          castIds: [mara.id],
        },
      });
      assert.equal(calls.length, MuseTestSuite.Four);
    } finally {
      store.close();
    }
  });
});

const MuseDiscussTestSuite = Object.freeze({
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  Five: 5,
  Six: 6,
  Seven: 7,
  Twelve: 12,
  Thirteen: 13,
  SayText: 'Press Mara on the stamped ledger instead of asking open questions.',
  DraftText: '"Show me the south pier ledger, Mara." *I tap my silver coin on the table.*',
  DiscussReplyWithDraft: '<say>  Press Mara on the stamped ledger instead of asking open questions.  </say>\n<draft>  "Show me the south pier ledger, Mara." *I tap my silver coin on the table.*  </draft>',
  DiscussReplySayOnly: '<say>Hold back and watch who enters the tavern next.</say>',
  DiscussSayOnlyExpected: 'Hold back and watch who enters the tavern next.',
  DiscussMalformedReply: 'Maybe try asking Mara about the ledger without XML tags.',
  DiscussRepairedReply: '<say>Corner Mara near the berth before the customs boat docks.</say>',
  DiscussRepairedExpected: 'Corner Mara near the berth before the customs boat docks.',
  DiscussParseMixedRaw: 'Preamble text <say>   </say> <say>  Keep the lantern low.  </say> trailing <draft>   </draft>',
  DiscussParseExpectedSay: 'Keep the lantern low.',
  BlankText: '   ',
  NumberValue: 42,
  StringValue: 'not-an-array',
  TalkTagOpen: '<talk>',
  CurrentDraftTagOpen: '<current_draft>',
  QuestionTagOpen: '<question>',
  RecentMessagesTagOpen: '<recent_messages>',
  FirstExchangeSayRaw: '  First advice about Mara.  ',
  FirstExchangeSayTrimmed: 'First advice about Mara.',
  FirstExchangeDraftRaw: '  "Keep your ledger dry, Mara."  ',
  FirstExchangeDraftTrimmed: '"Keep your ledger dry, Mara."',
  SecondExchangeQuestionRaw: '  What if I push harder?  ',
  SecondExchangeQuestionTrimmed: 'What if I push harder?',
  SecondExchangeSayRaw: '  Then set the torn page on the counter.  ',
  SecondExchangeSayTrimmed: 'Then set the torn page on the counter.',
  FinalQuestionRaw: '  Should I bluff about the customs seal?  ',
  FinalQuestionTrimmed: 'Should I bluff about the customs seal?',
  CurrentDraftRaw: '  *I fold the torn manifest and slide it forward.*  ',
  CurrentDraftTrimmed: '*I fold the torn manifest and slide it forward.*',
  SceneOnePrefix: 'SCENE_ONE_TURN_',
  SceneTwoPrefix: 'SCENE_TWO_TURN_',
  SceneTwoPostPrefix: 'SCENE_TWO_POST_FB_',
  FlashbackPairPrefix: 'FB_TURN_PAIR_',
  UserMarkerSuffix: '_USER',
  AssistantMarkerSuffix: '_ASSIST',
  BudgetTurnRepeatCount: 6,
  BudgetTalkRepeatCount: 25,
  BudgetContextLength: 1850,
  ExtraKeyValue: 'extra',
});

/**
 * @param {{store: SqliteStore, campaign: object, player: object, mara?: object | null, sceneNumber: number, pairCount: number, markerPrefix: string, flashbackId?: string | null, flashbackMode?: string | null, padRepeat?: number}} options
 * @returns {void}
 * @throws {Error}
 */
function commitSceneTurnPairs({
  store,
  campaign,
  player,
  mara = null,
  sceneNumber,
  pairCount,
  markerPrefix,
  flashbackId = null,
  flashbackMode = null,
  padRepeat = MuseDiscussTestSuite.Zero,
}) {
  const witnessIds = mara === null ? [player.id] : [player.id, mara.id];
  const sceneState = {
    ...campaign.sceneState,
    sceneNumber,
  };
  const padding = padRepeat > MuseDiscussTestSuite.Zero
    ? ` ${MuseTestSuite.PublicPremise.repeat(padRepeat)}`
    : MuseTestSuite.EmptyText;
  for (let pairIndex = MuseDiscussTestSuite.One; pairIndex <= pairCount; pairIndex += MuseDiscussTestSuite.One) {
    const userMarker = `${markerPrefix}${pairIndex}${MuseDiscussTestSuite.UserMarkerSuffix}`;
    const assistantMarker = `${markerPrefix}${pairIndex}${MuseDiscussTestSuite.AssistantMarkerSuffix}`;
    const userText = `${userMarker}${padding}`;
    const assistantText = `${assistantMarker}${padding}`;
    store.commitTurnPair({
      campaignId: campaign.id,
      userTurn: {
        mode: TurnMode.Normal,
        rawText: userText,
        witnessIds,
      },
      userBeat: {
        speakerType: SpeakerType.Player,
        characterId: player.id,
        speakerName: player.name,
        text: userText,
        witnessIds,
      },
      assistantTurn: {
        mode: TurnMode.Normal,
        rawText: assistantText,
        witnessIds,
      },
      assistantBeats: [{
        speakerType: mara === null ? SpeakerType.Narrator : SpeakerType.Character,
        characterId: mara === null ? null : mara.id,
        speakerName: mara === null ? SpeakerType.label(SpeakerType.Narrator) : mara.name,
        text: assistantText,
        witnessIds,
      }],
      nextSceneState: sceneState,
      flashbackId,
      flashbackMode,
    });
  }
}

describe('MuseService discussNextBeat (Muse: Talk It Over)', () => {
  it('enforces hard epistemic isolation in discussNextBeat and sends DefaultQuestion with no talk or current_draft by default', async () => {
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

      const { client, calls } = createMuseFakeClient([MuseDiscussTestSuite.DiscussReplyWithDraft], { store });
      const scribeService = new ScribeService({ store, client });
      const muse = new MuseService({ store, client, scribeService });

      const result = await muse.discussNextBeat({ campaignId: campaign.id });
      assert.deepEqual(result, {
        say: MuseDiscussTestSuite.SayText,
        draft: MuseDiscussTestSuite.DraftText,
      });
      assert.equal(Object.isFrozen(result), true);
      assert.equal(calls[MuseDiscussTestSuite.Zero].logContext.action, ReplyLogAction.MuseDiscuss);
      assert.equal(calls[MuseDiscussTestSuite.Zero].maxTokens, MuseService.Settings.RepliesMaxTokensCap);

      const fullPromptText = calls[MuseDiscussTestSuite.Zero].body.messages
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

      const userPrompt = calls[MuseDiscussTestSuite.Zero].body.messages[MuseDiscussTestSuite.One].content;
      assert.ok(userPrompt.includes(MuseDiscussTestSuite.QuestionTagOpen));
      assert.ok(userPrompt.includes(MuseService.Settings.DefaultQuestion));
      assert.equal(userPrompt.includes(MuseDiscussTestSuite.TalkTagOpen), false);
      assert.equal(userPrompt.includes(MuseDiscussTestSuite.CurrentDraftTagOpen), false);
    } finally {
      store.close();
    }
  });

  it('applies the 10-to-20 current-scene turn window across multi-scene Ensemble and Solo campaigns', async () => {
    const suite = MuseDiscussTestSuite;

    const sceneTwelveFixture = createMuseCampaign({ campaignType: CampaignType.Ensemble });
    const sceneFourEnsembleFixture = createMuseCampaign({ campaignType: CampaignType.Ensemble });
    const sceneFourSoloFixture = createMuseCampaign({ campaignType: CampaignType.Solo });
    const sceneTwentySixFixture = createMuseCampaign({ campaignType: CampaignType.Ensemble });
    const shortCampaignFixture = createMuseCampaign({ campaignType: CampaignType.Ensemble });
    try {
      commitSceneTurnPairs({
        store: sceneTwelveFixture.store,
        campaign: sceneTwelveFixture.campaign,
        player: sceneTwelveFixture.player,
        mara: sceneTwelveFixture.mara,
        sceneNumber: suite.One,
        pairCount: suite.Seven,
        markerPrefix: suite.SceneOnePrefix,
      });
      commitSceneTurnPairs({
        store: sceneTwelveFixture.store,
        campaign: sceneTwelveFixture.campaign,
        player: sceneTwelveFixture.player,
        mara: sceneTwelveFixture.mara,
        sceneNumber: suite.Two,
        pairCount: suite.Six,
        markerPrefix: suite.SceneTwoPrefix,
      });
      const twelveFake = createMuseFakeClient([suite.DiscussReplySayOnly], { store: sceneTwelveFixture.store });
      const twelveMuse = new MuseService({
        store: sceneTwelveFixture.store,
        client: twelveFake.client,
        scribeService: new ScribeService({ store: sceneTwelveFixture.store, client: twelveFake.client }),
      });
      await twelveMuse.discussNextBeat({ campaignId: sceneTwelveFixture.campaign.id });
      const twelvePrompt = twelveFake.calls[suite.Zero].body.messages[suite.One].content;
      assert.equal(twelvePrompt.includes(suite.SceneOnePrefix), false);
      for (let pairIndex = suite.One; pairIndex <= suite.Six; pairIndex += suite.One) {
        assert.ok(twelvePrompt.includes(`${suite.SceneTwoPrefix}${pairIndex}${suite.UserMarkerSuffix}`));
        assert.ok(twelvePrompt.includes(`${suite.SceneTwoPrefix}${pairIndex}${suite.AssistantMarkerSuffix}`));
      }

      for (const fourFixture of [sceneFourEnsembleFixture, sceneFourSoloFixture]) {
        commitSceneTurnPairs({
          store: fourFixture.store,
          campaign: fourFixture.campaign,
          player: fourFixture.player,
          mara: fourFixture.mara,
          sceneNumber: suite.One,
          pairCount: suite.Seven,
          markerPrefix: suite.SceneOnePrefix,
        });
        commitSceneTurnPairs({
          store: fourFixture.store,
          campaign: fourFixture.campaign,
          player: fourFixture.player,
          mara: fourFixture.mara,
          sceneNumber: suite.Two,
          pairCount: suite.Two,
          markerPrefix: suite.SceneTwoPrefix,
        });
        const fourFake = createMuseFakeClient([suite.DiscussReplySayOnly], { store: fourFixture.store });
        const fourMuse = new MuseService({
          store: fourFixture.store,
          client: fourFake.client,
          scribeService: new ScribeService({ store: fourFixture.store, client: fourFake.client }),
        });
        await fourMuse.discussNextBeat({ campaignId: fourFixture.campaign.id });
        const fourPrompt = fourFake.calls[suite.Zero].body.messages[suite.One].content;
        for (let excludedIndex = suite.One; excludedIndex <= suite.Four; excludedIndex += suite.One) {
          assert.equal(fourPrompt.includes(`${suite.SceneOnePrefix}${excludedIndex}${suite.UserMarkerSuffix}`), false);
          assert.equal(fourPrompt.includes(`${suite.SceneOnePrefix}${excludedIndex}${suite.AssistantMarkerSuffix}`), false);
        }
        const expectedOrder = [
          `${suite.SceneOnePrefix}${suite.Five}${suite.UserMarkerSuffix}`,
          `${suite.SceneOnePrefix}${suite.Seven}${suite.AssistantMarkerSuffix}`,
          `${suite.SceneTwoPrefix}${suite.One}${suite.UserMarkerSuffix}`,
          `${suite.SceneTwoPrefix}${suite.Two}${suite.AssistantMarkerSuffix}`,
        ];
        let previousPosition = -suite.One;
        for (const marker of expectedOrder) {
          const position = fourPrompt.indexOf(marker);
          assert.equal(position > previousPosition, true, marker);
          previousPosition = position;
        }
      }

      commitSceneTurnPairs({
        store: sceneTwentySixFixture.store,
        campaign: sceneTwentySixFixture.campaign,
        player: sceneTwentySixFixture.player,
        mara: sceneTwentySixFixture.mara,
        sceneNumber: suite.One,
        pairCount: suite.Thirteen,
        markerPrefix: suite.SceneOnePrefix,
      });
      const twentySixFake = createMuseFakeClient([suite.DiscussReplySayOnly], { store: sceneTwentySixFixture.store });
      const twentySixMuse = new MuseService({
        store: sceneTwentySixFixture.store,
        client: twentySixFake.client,
        scribeService: new ScribeService({ store: sceneTwentySixFixture.store, client: twentySixFake.client }),
      });
      await twentySixMuse.discussNextBeat({ campaignId: sceneTwentySixFixture.campaign.id });
      const twentySixPrompt = twentySixFake.calls[suite.Zero].body.messages[suite.One].content;
      for (let excludedIndex = suite.One; excludedIndex <= suite.Three; excludedIndex += suite.One) {
        assert.equal(twentySixPrompt.includes(`${suite.SceneOnePrefix}${excludedIndex}${suite.UserMarkerSuffix}`), false);
      }
      for (let includedIndex = suite.Four; includedIndex <= suite.Thirteen; includedIndex += suite.One) {
        assert.ok(twentySixPrompt.includes(`${suite.SceneOnePrefix}${includedIndex}${suite.UserMarkerSuffix}`));
        assert.ok(twentySixPrompt.includes(`${suite.SceneOnePrefix}${includedIndex}${suite.AssistantMarkerSuffix}`));
      }

      commitSceneTurnPairs({
        store: shortCampaignFixture.store,
        campaign: shortCampaignFixture.campaign,
        player: shortCampaignFixture.player,
        mara: shortCampaignFixture.mara,
        sceneNumber: suite.One,
        pairCount: suite.Three,
        markerPrefix: suite.SceneOnePrefix,
      });
      const shortFake = createMuseFakeClient([suite.DiscussReplySayOnly], { store: shortCampaignFixture.store });
      const shortMuse = new MuseService({
        store: shortCampaignFixture.store,
        client: shortFake.client,
        scribeService: new ScribeService({ store: shortCampaignFixture.store, client: shortFake.client }),
      });
      await shortMuse.discussNextBeat({ campaignId: shortCampaignFixture.campaign.id });
      const shortPrompt = shortFake.calls[suite.Zero].body.messages[suite.One].content;
      for (let includedIndex = suite.One; includedIndex <= suite.Three; includedIndex += suite.One) {
        assert.ok(shortPrompt.includes(`${suite.SceneOnePrefix}${includedIndex}${suite.UserMarkerSuffix}`));
        assert.ok(shortPrompt.includes(`${suite.SceneOnePrefix}${includedIndex}${suite.AssistantMarkerSuffix}`));
      }
    } finally {
      sceneTwelveFixture.store.close();
      sceneFourEnsembleFixture.store.close();
      sceneFourSoloFixture.store.close();
      sceneTwentySixFixture.store.close();
      shortCampaignFixture.store.close();
    }
  });

  it('treats scene turns before and after an ended flashback as one contiguous scene run with zero flashback turns', async () => {
    const suite = MuseDiscussTestSuite;
    const { store, campaign, player, mara } = createMuseCampaign({ campaignType: CampaignType.Ensemble });
    try {
      commitSceneTurnPairs({
        store,
        campaign,
        player,
        mara,
        sceneNumber: suite.One,
        pairCount: suite.Six,
        markerPrefix: suite.SceneOnePrefix,
      });
      commitSceneTurnPairs({
        store,
        campaign,
        player,
        mara,
        sceneNumber: suite.Two,
        pairCount: suite.Four,
        markerPrefix: suite.SceneTwoPrefix,
      });
      const started = store.startFlashback({
        campaignId: campaign.id,
        mode: FlashbackMode.Private,
        povCharacterId: player.id,
        povName: player.name,
        eraLabel: MuseTestSuite.GalleryFlashbackEra,
        location: MuseTestSuite.GalleryFlashbackLocation,
        castIds: [player.id],
        listenerIds: [],
        initialNpcs: [],
      });
      commitSceneTurnPairs({
        store,
        campaign: started.campaign,
        player,
        mara: null,
        sceneNumber: started.campaign.sceneState.sceneNumber,
        pairCount: suite.Three,
        markerPrefix: suite.FlashbackPairPrefix,
        flashbackId: started.campaign.sceneState.flashback.id,
        flashbackMode: FlashbackMode.Private,
      });
      const restored = store.restoreSuspendedFlashback(campaign.id);
      commitSceneTurnPairs({
        store,
        campaign: restored.campaign,
        player,
        mara,
        sceneNumber: suite.Two,
        pairCount: suite.Three,
        markerPrefix: suite.SceneTwoPostPrefix,
      });

      const { client, calls } = createMuseFakeClient([suite.DiscussReplySayOnly], { store });
      const muse = new MuseService({
        store,
        client,
        scribeService: new ScribeService({ store, client }),
      });
      await muse.discussNextBeat({ campaignId: campaign.id });
      const userPrompt = calls[suite.Zero].body.messages[suite.One].content;
      assert.equal(userPrompt.includes(suite.SceneOnePrefix), false);
      assert.equal(userPrompt.includes(suite.FlashbackPairPrefix), false);
      for (let pairIndex = suite.One; pairIndex <= suite.Four; pairIndex += suite.One) {
        assert.ok(userPrompt.includes(`${suite.SceneTwoPrefix}${pairIndex}${suite.UserMarkerSuffix}`));
      }
      for (let pairIndex = suite.One; pairIndex <= suite.Three; pairIndex += suite.One) {
        assert.ok(userPrompt.includes(`${suite.SceneTwoPostPrefix}${pairIndex}${suite.UserMarkerSuffix}`));
      }
    } finally {
      store.close();
    }
  });

  it('recomputes the scene window cleanly after deleteLastTurnPair rolls back a new scene', async () => {
    const suite = MuseDiscussTestSuite;
    const { store, campaign, player, mara } = createMuseCampaign({ campaignType: CampaignType.Ensemble });
    try {
      commitSceneTurnPairs({
        store,
        campaign,
        player,
        mara,
        sceneNumber: suite.One,
        pairCount: suite.Seven,
        markerPrefix: suite.SceneOnePrefix,
      });
      commitSceneTurnPairs({
        store,
        campaign,
        player,
        mara,
        sceneNumber: suite.Two,
        pairCount: suite.One,
        markerPrefix: suite.SceneTwoPrefix,
      });
      store.deleteLastTurnPair(campaign.id);

      const { client, calls } = createMuseFakeClient([suite.DiscussReplySayOnly], { store });
      const muse = new MuseService({
        store,
        client,
        scribeService: new ScribeService({ store, client }),
      });
      await muse.discussNextBeat({ campaignId: campaign.id });
      const userPrompt = calls[suite.Zero].body.messages[suite.One].content;
      assert.equal(userPrompt.includes(suite.SceneTwoPrefix), false);
      for (let pairIndex = suite.One; pairIndex <= suite.Seven; pairIndex += suite.One) {
        assert.ok(userPrompt.includes(`${suite.SceneOnePrefix}${pairIndex}${suite.UserMarkerSuffix}`));
      }
    } finally {
      store.close();
    }
  });

  it('pins suggestPlayerReplies to its 16-turn window across a scene change', async () => {
    const suite = MuseDiscussTestSuite;
    const { store, campaign, player, mara } = createMuseCampaign({ campaignType: CampaignType.Ensemble });
    try {
      commitSceneTurnPairs({
        store,
        campaign,
        player,
        mara,
        sceneNumber: suite.One,
        pairCount: suite.Seven,
        markerPrefix: suite.SceneOnePrefix,
      });
      commitSceneTurnPairs({
        store,
        campaign,
        player,
        mara,
        sceneNumber: suite.Two,
        pairCount: suite.Six,
        markerPrefix: suite.SceneTwoPrefix,
      });

      const { client, calls } = createMuseFakeClient([MuseTestSuite.ReplyOptionsValid], { store });
      const muse = new MuseService({
        store,
        client,
        scribeService: new ScribeService({ store, client }),
      });
      await muse.suggestPlayerReplies({ campaignId: campaign.id });
      const userPrompt = calls[suite.Zero].body.messages[suite.One].content;
      for (let excludedIndex = suite.One; excludedIndex <= suite.Five; excludedIndex += suite.One) {
        assert.equal(userPrompt.includes(`${suite.SceneOnePrefix}${excludedIndex}${suite.UserMarkerSuffix}`), false);
      }
      assert.ok(userPrompt.includes(`${suite.SceneOnePrefix}${suite.Six}${suite.UserMarkerSuffix}`));
      assert.ok(userPrompt.includes(`${suite.SceneOnePrefix}${suite.Seven}${suite.AssistantMarkerSuffix}`));
      for (let includedIndex = suite.One; includedIndex <= suite.Six; includedIndex += suite.One) {
        assert.ok(userPrompt.includes(`${suite.SceneTwoPrefix}${includedIndex}${suite.UserMarkerSuffix}`));
      }
    } finally {
      store.close();
    }
  });

  it('carries trimmed <current_draft>, <talk>, and <question> in order and omits blank currentDraft and blank exchange drafts', async () => {
    const suite = MuseDiscussTestSuite;
    const { store, campaign } = createMuseCampaign({ campaignType: CampaignType.Solo });
    try {
      const { client, calls } = createMuseFakeClient([
        suite.DiscussReplySayOnly,
        suite.DiscussReplySayOnly,
      ], { store });
      const muse = new MuseService({
        store,
        client,
        scribeService: new ScribeService({ store, client }),
      });

      await muse.discussNextBeat({
        campaignId: campaign.id,
        question: suite.FinalQuestionRaw,
        currentDraft: suite.CurrentDraftRaw,
        exchanges: [
          {
            question: suite.BlankText,
            say: suite.FirstExchangeSayRaw,
            draft: suite.FirstExchangeDraftRaw,
          },
          {
            question: suite.SecondExchangeQuestionRaw,
            say: suite.SecondExchangeSayRaw,
            draft: null,
          },
        ],
      });

      const firstPrompt = calls[suite.Zero].body.messages[suite.One].content;
      const recentPos = firstPrompt.indexOf(suite.RecentMessagesTagOpen);
      const currentDraftPos = firstPrompt.indexOf(suite.CurrentDraftTagOpen);
      const talkPos = firstPrompt.indexOf(suite.TalkTagOpen);
      const questionPos = firstPrompt.indexOf(suite.QuestionTagOpen);
      assert.equal(recentPos >= suite.Zero, true);
      assert.equal(currentDraftPos > recentPos, true);
      assert.equal(talkPos > currentDraftPos, true);
      assert.equal(questionPos > talkPos, true);

      assert.ok(firstPrompt.includes(suite.CurrentDraftTrimmed));
      assert.ok(firstPrompt.includes(`${MuseService.Settings.Labels.TalkPlayerPrefix}${MuseService.Settings.DefaultQuestion}`));
      assert.ok(firstPrompt.includes(`${MuseService.Settings.Labels.TalkMusePrefix}${suite.FirstExchangeSayTrimmed}`));
      assert.ok(firstPrompt.includes(`${MuseService.Settings.Labels.TalkDraftPrefix}${suite.FirstExchangeDraftTrimmed}`));
      assert.ok(firstPrompt.includes(`${MuseService.Settings.Labels.TalkPlayerPrefix}${suite.SecondExchangeQuestionTrimmed}`));
      assert.ok(firstPrompt.includes(`${MuseService.Settings.Labels.TalkMusePrefix}${suite.SecondExchangeSayTrimmed}`));
      assert.equal(
        firstPrompt.split(MuseService.Settings.Labels.TalkDraftPrefix).length - suite.One,
        suite.One,
      );
      assert.ok(firstPrompt.includes(suite.FinalQuestionTrimmed));

      await muse.discussNextBeat({
        campaignId: campaign.id,
        currentDraft: suite.BlankText,
        exchanges: [
          {
            question: suite.SecondExchangeQuestionTrimmed,
            say: suite.SecondExchangeSayTrimmed,
            draft: suite.BlankText,
          },
        ],
      });
      const secondPrompt = calls[suite.One].body.messages[suite.One].content;
      assert.equal(secondPrompt.includes(suite.CurrentDraftTagOpen), false);
      assert.equal(secondPrompt.includes(MuseService.Settings.Labels.TalkDraftPrefix), false);
    } finally {
      store.close();
    }
  });

  it('handles say-only replies, one FormatRepair pass, double misses, truncated misses, and empty replies', async () => {
    const suite = MuseDiscussTestSuite;
    const { store, campaign } = createMuseCampaign({ campaignType: CampaignType.Solo });
    try {
      const { client, calls } = createMuseFakeClient([
        suite.DiscussReplySayOnly,
        suite.DiscussMalformedReply,
        suite.DiscussRepairedReply,
        suite.DiscussMalformedReply,
        suite.DiscussMalformedReply,
        { text: suite.DiscussMalformedReply, finishReason: MuseTestSuite.FinishLength },
        MuseTestSuite.EmptyText,
      ], { store });
      const muse = new MuseService({
        store,
        client,
        scribeService: new ScribeService({ store, client }),
      });

      const sayOnly = await muse.discussNextBeat({ campaignId: campaign.id });
      assert.deepEqual(sayOnly, { say: suite.DiscussSayOnlyExpected, draft: null });
      assert.equal(calls.length, suite.One);

      const repaired = await muse.discussNextBeat({ campaignId: campaign.id });
      assert.deepEqual(repaired, { say: suite.DiscussRepairedExpected, draft: null });
      assert.equal(calls.length, suite.Three);
      assert.equal(calls[suite.Two].logContext.action, ReplyLogAction.MuseDiscussRepair);

      await assert.rejects(
        () => muse.discussNextBeat({ campaignId: campaign.id }),
        { message: MuseService.Settings.Messages.InvalidDiscussion },
      );
      assert.equal(calls.length, suite.Five);

      await assert.rejects(
        () => muse.discussNextBeat({ campaignId: campaign.id }),
        { message: MuseService.Settings.Messages.InvalidDiscussion },
      );
      assert.equal(calls.length, suite.Six);

      await assert.rejects(
        () => muse.discussNextBeat({ campaignId: campaign.id }),
        { message: MuseService.Settings.Messages.InvalidDiscussion },
      );
      assert.equal(calls.length, suite.Seven);
    } finally {
      store.close();
    }
  });

  it('rejects malformed discussNextBeat options and exchanges with TypeError without calling the model', async () => {
    const suite = MuseDiscussTestSuite;
    const { store, campaign } = createMuseCampaign({ campaignType: CampaignType.Solo });
    try {
      const { client, calls } = createMuseFakeClient([], { store });
      const muse = new MuseService({
        store,
        client,
        scribeService: new ScribeService({ store, client }),
      });

      const symbolKey = Symbol(MuseTestSuite.SymbolOptionDescription);
      await assert.rejects(
        () => muse.discussNextBeat({ campaignId: campaign.id, bogusKey: suite.ExtraKeyValue }),
        TypeError,
      );
      await assert.rejects(
        () => muse.discussNextBeat({ campaignId: campaign.id, [symbolKey]: suite.ExtraKeyValue }),
        TypeError,
      );
      await assert.rejects(
        () => muse.discussNextBeat({ campaignId: campaign.id, question: suite.NumberValue }),
        { name: TypeError.name, message: MuseService.Settings.Messages.InvalidQuestion },
      );
      await assert.rejects(
        () => muse.discussNextBeat({ campaignId: campaign.id, exchanges: suite.StringValue }),
        { name: TypeError.name, message: MuseService.Settings.Messages.InvalidExchanges },
      );
      await assert.rejects(
        () => muse.discussNextBeat({ campaignId: campaign.id, currentDraft: suite.NumberValue }),
        { name: TypeError.name, message: MuseService.Settings.Messages.InvalidCurrentDraft },
      );

      const invalidExchanges = [
        [],
        { question: MuseTestSuite.EmptyText, say: suite.SayText, draft: null, [symbolKey]: suite.ExtraKeyValue },
        { question: MuseTestSuite.EmptyText, say: suite.SayText, draft: null, extra: suite.ExtraKeyValue },
        { question: MuseTestSuite.EmptyText, draft: null },
        { question: MuseTestSuite.EmptyText, say: suite.BlankText, draft: null },
        { question: MuseTestSuite.EmptyText, say: suite.SayText, draft: suite.NumberValue },
        { say: suite.SayText, draft: null },
      ];
      for (const badExchange of invalidExchanges) {
        await assert.rejects(
          () => muse.discussNextBeat({ campaignId: campaign.id, exchanges: [badExchange] }),
          { name: TypeError.name, message: MuseService.Settings.Messages.InvalidExchange },
        );
      }

      assert.equal(calls.length, suite.Zero);
    } finally {
      store.close();
    }
  });

  it('frames discussNextBeat for active flashbacks (20-turn cap, NPC-only 409) and pre-start flashbackDraft', async () => {
    const suite = MuseDiscussTestSuite;
    const { store, campaign, player, mara } = createMuseCampaign({ campaignType: CampaignType.Ensemble });
    try {
      commitSceneTurnPairs({
        store,
        campaign,
        player,
        mara,
        sceneNumber: suite.One,
        pairCount: suite.One,
        markerPrefix: suite.SceneOnePrefix,
      });

      const { client, calls } = createMuseFakeClient([
        suite.DiscussReplySayOnly,
        suite.DiscussReplySayOnly,
        suite.DiscussReplySayOnly,
      ], { store });
      const muse = new MuseService({
        store,
        client,
        scribeService: new ScribeService({ store, client }),
      });

      await muse.discussNextBeat({
        campaignId: campaign.id,
        flashbackDraft: {
          mode: FlashbackMode.Told,
          povCharacterId: player.id,
          eraLabel: MuseTestSuite.GalleryFlashbackEra,
          location: MuseTestSuite.GalleryFlashbackLocation,
          castIds: [player.id],
        },
      });
      const draftPrompt = calls[suite.Zero].body.messages[suite.One].content;
      assert.ok(draftPrompt.includes(MuseTestSuite.FlashbackFrameOpenTag));
      assert.ok(draftPrompt.includes(MuseService.Settings.Labels.None));
      assert.equal(draftPrompt.includes(suite.SceneOnePrefix), false);

      store.startFlashback({
        campaignId: campaign.id,
        mode: FlashbackMode.Told,
        povCharacterId: mara.id,
        povName: mara.name,
        eraLabel: MuseTestSuite.GalleryFlashbackEra,
        location: MuseTestSuite.GalleryFlashbackLocation,
        castIds: [mara.id],
        listenerIds: [player.id],
        initialNpcs: [],
      });
      await assert.rejects(
        () => muse.discussNextBeat({ campaignId: campaign.id }),
        ConflictError,
      );
      assert.equal(calls.length, suite.One);
      store.restoreSuspendedFlashback(campaign.id);

      const started = store.startFlashback({
        campaignId: campaign.id,
        mode: FlashbackMode.Told,
        povCharacterId: player.id,
        povName: player.name,
        eraLabel: MuseTestSuite.GalleryFlashbackEra,
        location: MuseTestSuite.GalleryFlashbackLocation,
        castIds: [player.id],
        listenerIds: [mara.id],
        initialNpcs: [],
      });
      const activeFlashbackId = started.campaign.sceneState.flashback.id;
      commitSceneTurnPairs({
        store,
        campaign: started.campaign,
        player,
        mara: null,
        sceneNumber: started.campaign.sceneState.sceneNumber,
        pairCount: suite.Twelve,
        markerPrefix: suite.FlashbackPairPrefix,
        flashbackId: activeFlashbackId,
        flashbackMode: FlashbackMode.Told,
      });

      await muse.discussNextBeat({ campaignId: campaign.id });
      const activePrompt = calls[suite.One].body.messages[suite.One].content;
      assert.ok(activePrompt.includes(MuseTestSuite.FlashbackFrameOpenTag));
      assert.equal(activePrompt.includes(suite.SceneOnePrefix), false);
      assert.equal(activePrompt.includes(`${suite.FlashbackPairPrefix}${suite.One}${suite.UserMarkerSuffix}`), false);
      assert.equal(activePrompt.includes(`${suite.FlashbackPairPrefix}${suite.Two}${suite.UserMarkerSuffix}`), false);
      for (let pairIndex = suite.Three; pairIndex <= suite.Twelve; pairIndex += suite.One) {
        assert.ok(activePrompt.includes(`${suite.FlashbackPairPrefix}${pairIndex}${suite.UserMarkerSuffix}`));
      }
    } finally {
      store.close();
    }
  });

  it('drops oldest recent messages first while keeping <talk> and <question> whole, and throws RangeError when <talk> overflows budget', async () => {
    const suite = MuseDiscussTestSuite;
    const { store, campaign, player } = createMuseCampaign({
      campaignType: CampaignType.Solo,
      replyReserve: MuseTestSuite.SmallReplyReserve,
    });
    try {
      commitSceneTurnPairs({
        store,
        campaign,
        player,
        sceneNumber: suite.One,
        pairCount: suite.Six,
        markerPrefix: suite.SceneOnePrefix,
        padRepeat: suite.BudgetTurnRepeatCount,
      });

      const tightCatalog = {
        /**
         * @returns {number}
         */
        contextLength() {
          return suite.BudgetContextLength;
        },
      };
      const { client, calls } = createMuseFakeClient([suite.DiscussReplySayOnly], { store });
      const scribeService = new ScribeService({ store, client });
      const budgetedMuse = new MuseService({ store, client, scribeService, modelCatalog: tightCatalog });

      await budgetedMuse.discussNextBeat({
        campaignId: campaign.id,
        question: suite.FinalQuestionTrimmed,
        currentDraft: suite.CurrentDraftTrimmed,
        exchanges: [
          {
            question: suite.SecondExchangeQuestionTrimmed,
            say: suite.SecondExchangeSayTrimmed,
            draft: null,
          },
        ],
      });
      const prompt = calls[suite.Zero].body.messages[suite.One].content;
      assert.equal(prompt.includes(`${suite.SceneOnePrefix}${suite.One}${suite.UserMarkerSuffix}`), false);
      assert.ok(prompt.includes(`${suite.SceneOnePrefix}${suite.Six}${suite.AssistantMarkerSuffix}`));
      assert.ok(prompt.includes(suite.CurrentDraftTrimmed));
      assert.ok(prompt.includes(suite.SecondExchangeSayTrimmed));
      assert.ok(prompt.includes(suite.FinalQuestionTrimmed));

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
        () => overflowMuse.discussNextBeat({
          campaignId: campaign.id,
          exchanges: [
            {
              question: suite.SecondExchangeQuestionTrimmed,
              say: MuseTestSuite.PublicPremise.repeat(suite.BudgetTalkRepeatCount),
              draft: null,
            },
          ],
        }),
        { name: RangeError.name, message: MuseTestSuite.BudgetExceededPattern },
      );
      assert.equal(calls.length, suite.One);
    } finally {
      store.close();
    }
  });

  it('runs Solo discussNextBeat without calling scribeService.loadState and parses discussion tags directly', async () => {
    const suite = MuseDiscussTestSuite;
    const { store, campaign } = createMuseCampaign({ campaignType: CampaignType.Solo });
    try {
      let loadStateCalls = suite.Zero;
      const throwingScribe = {
        /**
         * @returns {never}
         * @throws {Error}
         */
        loadState() {
          loadStateCalls += suite.One;
          throw new Error(MuseTestSuite.LoadStateCalledError);
        },
      };
      const { client } = createMuseFakeClient([suite.DiscussReplySayOnly], { store });
      const muse = new MuseService({ store, client, scribeService: throwingScribe });

      const result = await muse.discussNextBeat({ campaignId: campaign.id });
      assert.equal(loadStateCalls, suite.Zero);
      assert.deepEqual(result, { say: suite.DiscussSayOnlyExpected, draft: null });

      assert.equal(MuseService.parseDiscussion(null), null);
      assert.equal(MuseService.parseDiscussion(suite.NumberValue), null);
      assert.deepEqual(MuseService.parseDiscussion(suite.DiscussParseMixedRaw), {
        say: suite.DiscussParseExpectedSay,
        draft: null,
      });
    } finally {
      store.close();
    }
  });
});
