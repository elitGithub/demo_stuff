import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { OpenRouterClient } from '../src/openrouter/OpenRouterClient.mjs';
import { ReplyLogAction } from '../src/openrouter/ReplyLogAction.mjs';
import { ScribeAnswer } from '../src/scribe/ScribeAnswer.mjs';
import { ScribeCategory } from '../src/scribe/ScribeCategory.mjs';
import { ScribeLogCore } from '../src/scribe/ScribeLogCore.mjs';
import { ScribeReplay } from '../src/scribe/ScribeReplay.mjs';
import { ScribeService } from '../src/scribe/ScribeService.mjs';
import { StoryReminderContext } from '../src/scribe/StoryReminderContext.mjs';
import { StoryReminderService } from '../src/scribe/StoryReminderService.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { CampaignType } from '../src/store/enums/CampaignType.mjs';
import { CharacterTier } from '../src/store/enums/CharacterTier.mjs';
import { EncounterNpcPresence } from '../src/store/enums/EncounterNpcPresence.mjs';
import { EntityRefKind } from '../src/store/enums/EntityRefKind.mjs';
import { EntryKind } from '../src/store/enums/EntryKind.mjs';
import { FlashbackMode } from '../src/store/enums/FlashbackMode.mjs';
import { HookStatus } from '../src/store/enums/HookStatus.mjs';
import { ItemHolderKind } from '../src/store/enums/ItemHolderKind.mjs';
import { ItemStatus } from '../src/store/enums/ItemStatus.mjs';
import { LoreCategory } from '../src/store/enums/LoreCategory.mjs';
import { PactStatus } from '../src/store/enums/PactStatus.mjs';
import { RefusalPolicy } from '../src/store/enums/RefusalPolicy.mjs';
import { RelationshipFacetKind } from '../src/store/enums/RelationshipFacetKind.mjs';
import { RelationshipFacetStatus } from '../src/store/enums/RelationshipFacetStatus.mjs';
import { RelationshipFacetStrength } from '../src/store/enums/RelationshipFacetStrength.mjs';
import { RelationshipMilestoneWeight } from '../src/store/enums/RelationshipMilestoneWeight.mjs';
import { SceneStyle } from '../src/store/enums/SceneStyle.mjs';
import { SceneType } from '../src/store/enums/SceneType.mjs';
import { SpeakerType } from '../src/store/enums/SpeakerType.mjs';
import { SpendStage } from '../src/store/enums/SpendStage.mjs';
import { TurnMode } from '../src/store/enums/TurnMode.mjs';
import { WorldStateVisibility } from '../src/store/enums/WorldStateVisibility.mjs';

const ReminderSuite = Object.freeze({
  MemoryDb: ':memory:',
  ApiKey: 'sk-test-story-reminder',
  ContentTypeHeader: 'content-type',
  JsonContentType: 'application/json',
  FinishStop: 'stop',
  HttpOk: 200,
  PromptTokens: 120,
  CompletionTokens: 45,
  CostUsd: 0.001,
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  FiftyFive: 55,
  MuseModel: 'google/gemini-3.8-flash',
  FallbackModel: 'deepseek/deepseek-v4.1-flash-1017',
  EmptyText: '',
  StringType: 'string',
  LineSeparator: '\n',
  PadChar: 'x',
  TitleEnsemble: 'Echoes of Eldoria',
  TitleSolo: 'Finally Unsealed',
  PublicPremise: 'A frostbound frontier built over an ancient stone spine.',
  StyleNotes: 'Grounded low-fantasy prose.',
  LocationHarbor: 'Lantern Quay',
  LocationCrypt: 'Sunken Vault',
  EraFlashback: 'Three winters earlier',
  TimeLabel: 'Evening',
  MigratedTimestamp: '2026-12-20T00:00:00.000Z',
  PlayerSlug: 'frost',
  PlayerName: 'Frost',
  PlayerDomain: 'runecraft',
  OtherDomain: 'blood-alchemy',
  PlayerHair: 'Silver-streaked black',
  PlayerHiddenOwn: 'Frost carries an ember scar beneath his collar.',
  PlayerScenario: 'Frost swore to guard the northern pass.',
  FayeSlug: 'faye',
  FayeName: 'Faye Lind',
  FayeEyes: 'Pale amber',
  FayeSpeakingStyle: 'Low, rhythmic warnings.',
  FayeKnownHidden: 'Faye has a faded guild brand on her left wrist.',
  MaraSlug: 'mara',
  MaraName: 'Mara Kestrel',
  MaraEyes: 'Storm gray',
  VesperSlug: 'vesper',
  DornNpcHandle: 'dorn-raider',
  DornNpcName: 'Dorn',
  DornNpcRole: 'Caravan fence',
  DornNpcAppearance: 'Scarred knuckles and iron-ringed cloak.',
  UnseenNpcHandle: 'sable-spy',
  UnseenNpcRole: 'Secret courier',
  MergedNpcHandle: 'old-faye-walkon',
  MergedNpcId: 'npc-merged-3',
  WorldSubjectId: 'S-world',
  WorldSubjectLabel: 'Eldoria',
  FactOverruleId: 'F-overrule',
  FactStaffId: 'F-faye-staff',
  FactHiddenId: 'F-faye-hidden',
  FactLegacyBelongingId: 'F-faye-legacy-belonging',
  FactMigratedId: 'F-faye-migrated',
  FactReportedOneId: 'F-reported-age-1',
  FactReportedTwoId: 'F-reported-age-2',
  FactReportedAgeOne: '28',
  PlanWorldStatePicks: '<world_state>I1, I2, P1, P2</world_state>',
  PlanHookPick: '<hooks>H1</hooks>',
  PlanSearchSpoilerFree: '<search_terms>Ribstone, Dorn, vault</search_terms>',
  PlanEmptyWorldState: '<world_state></world_state>',
  PlanEmptyThreads: '<threads></threads>',
  PlanEmptyHooks: '<hooks></hooks>',
  PlanSearchSolo: '<search_terms>Ribstone, Dorn</search_terms>',
  CatalogHookPrefix: 'H:H1',
  LocalContextTag: '<local_context>',
  SoloLoadStateError: 'Solo must not call scribeService.loadState().',
  KeystoneTerm: 'Ribstone',
  KeystoneDefinition: 'An ancient pillar shard said to steady northern bridges.',
  KeystoneDeepPlayer: 'Runecrafters recognize Ribstones as load-bearing wards of the frontier.',
  VaultTerm: 'Crimson Ledger',
  VaultDefinition: 'A merchant account book kept under wax seal.',
  VaultDeepKnownBy: 'Frost saw Faye copy its cipher margins at the docks.',
  BloodTerm: 'Sanguine Rite',
  BloodDefinition: 'A rumor whispered among border priests.',
  OverruleText: 'Player overrule: The northern pass never freezes solid before midwinter.',
  OperatorStatement: 'Dorn lost two fingers at the Iron Crossing.',
  WitnessedDialogue: 'Faye points at the Ribstone and warns Frost about Dorn.',
  WitnessedPlayerReply: 'Frost studies the Ribstone cracks and asks about Dorn.',
  CutawayDialogue: 'Vesper plots alone in the dark warehouse.',
  FlashbackBeatOne: 'Faye hides the iron ledger beneath the loose stone.',
  FlashbackBeatTwo: 'Vesper bargains over the sealed vault.',
  IndirectQuote: "A stone like that holds the world's ribs together, Frost... To men like Dorn, that's more than an empire's weight in gold.",
  BroadQuestion: 'What is this talking about?',
  SoloEarlyTurnUser: 'We pull the pale stone shard from the collapsed bridge and read the iron rune.',
  SoloEarlyTurnAssistant: 'The fence Dorn offers three chests of gold for the Ribstone shard before vanishing into the fog.',
  SoloFillerUser: 'We buy rations and dry cloaks at the market stalls.',
  SoloFillerAssistant: 'Rain drums steadily over the canvas awnings.',
  SoloLaterTurnAssistant: "A stone like that holds the world's ribs together, Frost... To men like Dorn, that's more than an empire's weight in gold.",
  SecretPremiseSentinel: 'SENTINEL_SECRET_PREMISE_001',
  GlossarySecretSentinel: 'SENTINEL_GLOSSARY_SECRET_002',
  GlossaryUnqualifiedDeepSentinel: 'SENTINEL_UNQUALIFIED_DEEP_003',
  GlossarySecretOnlyTerm: 'SENTINEL_SECRET_ONLY_TERM_004',
  GlossarySecretOnlyNotes: 'SENTINEL_SECRET_ONLY_NOTES_005',
  UnintroducedCastName: 'SENTINEL_UNINTRODUCED_VESPER_006',
  UnintroducedCastAlias: 'SENTINEL_UNINTRODUCED_ALIAS_007',
  CastPrivateScenarioSentinel: 'SENTINEL_CAST_SCENARIO_008',
  CastPrivateNoteSentinel: 'SENTINEL_CAST_NOTE_009',
  CastPrivatePsychSentinel: 'SENTINEL_CAST_PSYCH_010',
  CastCardEntrySentinel: 'SENTINEL_CARD_ENTRY_011',
  CastBrainSummarySentinel: 'SENTINEL_BRAIN_SUMMARY_012',
  UnknownHiddenFeatureSentinel: 'SENTINEL_UNKNOWN_HIDDEN_FEATURE_013',
  UnintroducedNpcSentinel: 'SENTINEL_UNINTRODUCED_NPC_014',
  MergedNpcSentinel: 'SENTINEL_MERGED_NPC_015',
  NpcWantsSentinel: 'SENTINEL_NPC_WANTS_016',
  NpcLimitSentinel: 'SENTINEL_NPC_LIMIT_017',
  HookTextSentinel: 'SENTINEL_CAMPAIGN_HOOK_018',
  HookConsequenceSentinel: 'SENTINEL_HOOK_CONSEQUENCE_019',
  HiddenScribeFactSentinel: 'SENTINEL_HIDDEN_SCRIBE_FACT_020',
  ReportedFactSentinel: 'SENTINEL_REPORTED_FACT_021',
  MigratedFactSentinel: 'SENTINEL_MIGRATED_RETIRE_022',
  LegacyBelongingSentinel: 'SENTINEL_LEGACY_BELONGING_023',
  UnwitnessedEndedReasonSentinel: 'SENTINEL_UNWITNESSED_ENDED_REASON_024',
  UnwitnessedThreadClosedHowSentinel: 'SENTINEL_UNWITNESSED_THREAD_HOW_025',
  InvisibleAliasSentinel: 'SENTINEL_INVISIBLE_ALIAS_026',
  HiddenItemSentinel: 'SENTINEL_HIDDEN_ITEM_027',
  HiddenPactSentinel: 'SENTINEL_HIDDEN_PACT_028',
  HiddenRelRootSentinel: 'SENTINEL_HIDDEN_REL_ROOT_029',
  HiddenFacetSentinel: 'SENTINEL_HIDDEN_FACET_030',
  HiddenMilestoneSentinel: 'SENTINEL_HIDDEN_MILESTONE_031',
  CutawayBeatSentinel: 'SENTINEL_CUTAWAY_BEAT_032',
  AwayBeatSentinel: 'SENTINEL_AWAY_BEAT_033',
  MindThoughtSentinel: 'SENTINEL_MIND_THOUGHT_034',
  PriorSecretAnswerSentinel: 'SENTINEL_PRIOR_SECRET_ANSWER_035',
  PublicItemName: 'Brass Compass',
  PublicPactSummary: 'Faye and Frost agreed to split the bridge salvage.',
  PublicRelBond: 'Wary road companions',
  PublicFacetText: 'Faye respects Frost under pressure.',
  PublicMilestoneSummary: 'Faye pulled Frost off the crumbling ledge.',
  VisibleFactText: 'Faye carries a notched ash staff.',
  VisibleThreadId: 'T1',
  VisibleThreadText: 'Track down who paid Dorn for the bridge maps.',
  ItemBatchPrefix: 'Paginated Relic ',
  ValidEmptyPlanXml: [
    '<glossary></glossary>',
    '<subjects></subjects>',
    '<world_state></world_state>',
    '<threads></threads>',
    '<hooks></hooks>',
    '<search_terms></search_terms>',
  ].join('\n'),
  ValidAnswerXml: '<answer>Faye refers to the **Ribstone** (#2) and the fence **Dorn** (#2). Ignore #0 and #999.</answer>',
  ValidSecretsAnswerXml: '<answer>**What is known:** Ribstone (#2).\n**Hidden / GM secrets:** Secret vault details (#4).</answer>',
  BrokenOutput: 'I forgot to wrap this in XML tags at all.',
  RefusalText: 'I cannot fulfill this request as an AI.',
  MuseWordPattern: /\bmuse\b/i,
  MissingTurnId: 'deleted-turn-id-404',
  UnknownKeyValue: 'unexpected',
  SymbolDescription: 'badSymbol',
  TinyBudgetContextLength: 260,
  TightBudgetContextLength: 2100,
  FillerWord: 'harbor ',
  FillerRepeat: 90,
  PriorQuestionSafe: 'Who is Faye?',
  PriorAnswerSafe: 'Faye is a road companion carrying an ash staff.',
  PriorQuestionSecret: 'What is Vesper hiding?',
});

/**
 * @param {string} location
 * @param {number} sceneNumber
 * @param {Array<string>} presentIds
 * @param {Array<string>} [remoteIds]
 * @returns {object}
 */
function createSceneState(location, sceneNumber, presentIds, remoteIds = []) {
  return {
    sceneNumber,
    day: ReminderSuite.One,
    timeLabel: ReminderSuite.TimeLabel,
    slotMinutes: ReminderSuite.Zero,
    dayOfWeek: null,
    location,
    sceneType: SceneType.Public,
    busyLevel: null,
    setting: null,
    facts: [],
    presentIds,
    remoteIds,
    offscreenNotes: {},
    activeWalkOns: [],
    style: SceneStyle.None,
    pinnedStyle: null,
    flashback: null,
  };
}

/**
 * @param {Array<string | {text: string, finishReason?: string}>} responses
 * @param {{store?: SqliteStore | null}} [options]
 * @returns {{client: OpenRouterClient, calls: Array<{body: object, logContext: object | null, maxTokens: number | null}>, spends: Array<object>}}
 * @throws {TypeError | RangeError}
 */
function createReminderFakeClient(responses, { store = null } = {}) {
  const queue = [...responses];
  const calls = [];
  const callMeta = [];
  const spends = [];
  const client = new OpenRouterClient({
    /**
     * @returns {string}
     */
    apiKeyProvider: () => ReminderSuite.ApiKey,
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
      const text = typeof responder === ReminderSuite.StringType ? responder : responder.text;
      const finishReason = typeof responder === ReminderSuite.StringType
        ? ReminderSuite.FinishStop
        : (responder.finishReason ?? ReminderSuite.FinishStop);
      return new Response(
        JSON.stringify({
          choices: [{ message: { content: text }, finish_reason: finishReason }],
          usage: {
            prompt_tokens: ReminderSuite.PromptTokens,
            completion_tokens: ReminderSuite.CompletionTokens,
            cost: ReminderSuite.CostUsd,
          },
        }),
        {
          status: ReminderSuite.HttpOk,
          headers: { [ReminderSuite.ContentTypeHeader]: ReminderSuite.JsonContentType },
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
 * @returns {{store: SqliteStore, scribeService: ScribeService, campaign: object, player: object, faye: object, mara: object, vesper: object, witnessedPair: object, cutawayPair: object, flashbackPair: object, flashbackId: string}}
 * @throws {Error}
 */
function seedRichEnsembleCampaign() {
  const suite = ReminderSuite;
  const store = new SqliteStore(suite.MemoryDb);
  store.updateSettings({
    models: {
      muse: suite.MuseModel,
      logicFallback: suite.FallbackModel,
    },
  });

  const createdCampaign = store.createCampaign({
    title: suite.TitleEnsemble,
    campaignType: CampaignType.Ensemble,
    premise: suite.PublicPremise,
    secretPremise: suite.SecretPremiseSentinel,
    styleNotes: suite.StyleNotes,
  });

  const player = store.createCharacter(createdCampaign.id, {
    slug: suite.PlayerSlug,
    name: suite.PlayerName,
    isPlayer: true,
    knowledgeDomains: [suite.PlayerDomain],
    card: {
      hair: suite.PlayerHair,
      scenario: suite.PlayerScenario,
      hiddenFeatures: suite.PlayerHiddenOwn,
    },
  });

  const faye = store.createCharacter(createdCampaign.id, {
    slug: suite.FayeSlug,
    name: suite.FayeName,
    tier: CharacterTier.Main,
    card: {
      eyes: suite.FayeEyes,
      speakingStyle: suite.FayeSpeakingStyle,
      personalitySummary: suite.CastPrivatePsychSentinel,
      scenario: suite.CastPrivateScenarioSentinel,
      characterNote: suite.CastPrivateNoteSentinel,
      hiddenFeatures: suite.FayeKnownHidden,
      hiddenFeaturesKnownBy: [player.id],
    },
  });

  const mara = store.createCharacter(createdCampaign.id, {
    slug: suite.MaraSlug,
    name: suite.MaraName,
    tier: CharacterTier.Main,
    card: {
      eyes: suite.MaraEyes,
      hiddenFeatures: suite.UnknownHiddenFeatureSentinel,
    },
  });

  const vesper = store.createCharacter(createdCampaign.id, {
    slug: suite.VesperSlug,
    name: suite.UnintroducedCastName,
    aliases: [suite.UnintroducedCastAlias],
    tier: CharacterTier.Recurring,
    card: {
      scenario: suite.CastPrivateScenarioSentinel,
    },
  });

  store.createCardEntry(createdCampaign.id, faye.id, {
    kind: EntryKind.Knowledge,
    text: suite.CastCardEntrySentinel,
  });
  store.saveBrainSummary(null, {
    campaignId: createdCampaign.id,
    characterId: faye.id,
    fromSeq: suite.One,
    toSeq: suite.Two,
    turnCount: suite.Two,
    text: suite.CastBrainSummarySentinel,
  });

  store.createGlossaryEntry(createdCampaign.id, {
    term: suite.KeystoneTerm,
    definition: suite.KeystoneDefinition,
    deepNotes: suite.KeystoneDeepPlayer,
    knowledgeDomains: [suite.PlayerDomain],
    secretNotes: suite.GlossarySecretSentinel,
    category: LoreCategory.Lore,
  });
  store.createGlossaryEntry(createdCampaign.id, {
    term: suite.VaultTerm,
    definition: suite.VaultDefinition,
    deepNotes: suite.VaultDeepKnownBy,
    knownBy: [player.id],
    category: LoreCategory.Item,
  });
  store.createGlossaryEntry(createdCampaign.id, {
    term: suite.BloodTerm,
    definition: suite.BloodDefinition,
    deepNotes: suite.GlossaryUnqualifiedDeepSentinel,
    knowledgeDomains: [suite.OtherDomain],
    category: LoreCategory.Lore,
  });
  store.createGlossaryEntry(createdCampaign.id, {
    term: suite.GlossarySecretOnlyTerm,
    definition: suite.EmptyText,
    secretNotes: suite.GlossarySecretOnlyNotes,
    category: LoreCategory.Faction,
  });

  store.createCampaignHook(createdCampaign.id, {
    text: suite.HookTextSentinel,
    status: HookStatus.Active,
    consequence: suite.HookConsequenceSentinel,
  });

  store.createEncounterNpc(createdCampaign.id, {
    handle: suite.DornNpcHandle,
    name: suite.DornNpcName,
    role: suite.DornNpcRole,
    appearance: suite.DornNpcAppearance,
    wants: suite.NpcWantsSentinel,
    limit: suite.NpcLimitSentinel,
    knowledgeDomains: [suite.OtherDomain],
    presence: EncounterNpcPresence.Active,
  });
  store.createEncounterNpc(createdCampaign.id, {
    handle: suite.UnseenNpcHandle,
    name: suite.UnintroducedNpcSentinel,
    role: suite.UnseenNpcRole,
    presence: EncounterNpcPresence.Departed,
  });

  const scenePresent = createSceneState(suite.LocationHarbor, suite.One, [player.id, faye.id]);
  store.updateCampaign(createdCampaign.id, {
    playerCharacterId: player.id,
    sceneState: scenePresent,
  });

  const witnessedPair = store.commitTurnPair({
    campaignId: createdCampaign.id,
    userTurn: {
      mode: TurnMode.Normal,
      rawText: suite.WitnessedPlayerReply,
      sceneNumber: suite.One,
      witnessIds: [player.id, faye.id],
    },
    userBeat: {
      speakerType: SpeakerType.Player,
      characterId: player.id,
      speakerName: player.name,
      text: suite.WitnessedPlayerReply,
      witnessIds: [player.id, faye.id],
    },
    userExtraBeats: [
      {
        speakerType: SpeakerType.Character,
        characterId: mara.id,
        speakerName: mara.name,
        text: suite.AwayBeatSentinel,
        witnessIds: [player.id, mara.id],
        sceneLine: false,
      },
    ],
    assistantTurn: {
      mode: TurnMode.Normal,
      rawText: suite.WitnessedDialogue,
      sceneNumber: suite.One,
      witnessIds: [player.id, faye.id],
    },
    assistantBeats: [
      {
        speakerType: SpeakerType.Character,
        characterId: faye.id,
        speakerName: faye.name,
        text: suite.WitnessedDialogue,
        witnessIds: [player.id, faye.id],
        mindPacket: { thoughts: suite.MindThoughtSentinel },
      },
    ],
    nextSceneState: scenePresent,
    nextEncounterNpcs: [
      ...store.listAllEncounterNpcs(createdCampaign.id),
      {
        id: suite.MergedNpcId,
        handle: suite.MergedNpcHandle,
        name: suite.MergedNpcSentinel,
        species: suite.EmptyText,
        gender: suite.EmptyText,
        age: suite.EmptyText,
        appearance: suite.EmptyText,
        role: suite.DornNpcRole,
        demeanor: suite.EmptyText,
        status: suite.EmptyText,
        manner: suite.EmptyText,
        wants: suite.EmptyText,
        limit: suite.EmptyText,
        knowledgeDomains: [],
        presence: EncounterNpcPresence.Active,
        introducedScene: suite.One,
        introducedTurnSeq: suite.One,
        leftTurnSeq: null,
        mergedIntoCharacterId: faye.id,
        createdAt: suite.MigratedTimestamp,
        updatedAt: suite.MigratedTimestamp,
      },
    ],
  });

  const cutawayPair = store.commitTurnPair({
    campaignId: createdCampaign.id,
    userTurn: {
      mode: TurnMode.Narrator,
      rawText: suite.CutawayBeatSentinel,
      sceneNumber: suite.Two,
      witnessIds: [],
    },
    userBeat: {
      speakerType: SpeakerType.Narrator,
      characterId: null,
      speakerName: SpeakerType.label(SpeakerType.Narrator),
      text: suite.CutawayBeatSentinel,
      witnessIds: [],
    },
    assistantTurn: {
      mode: TurnMode.Normal,
      rawText: suite.CutawayDialogue,
      sceneNumber: suite.Two,
      witnessIds: [],
    },
    assistantBeats: [
      {
        speakerType: SpeakerType.Character,
        characterId: vesper.id,
        speakerName: vesper.name,
        text: suite.CutawayDialogue,
        witnessIds: [],
      },
    ],
    nextSceneState: scenePresent,
  });

  store.setCampaignWorldStateMigratedAt(createdCampaign.id, suite.MigratedTimestamp);

  store.worldState.createItem(createdCampaign.id, {
    name: suite.PublicItemName,
    holderKind: ItemHolderKind.Character,
    holderRef: faye.id,
    holderLabel: faye.name,
    visibility: WorldStateVisibility.Public,
  });
  store.worldState.createItem(createdCampaign.id, {
    name: suite.HiddenItemSentinel,
    holderKind: ItemHolderKind.Character,
    holderRef: faye.id,
    holderLabel: faye.name,
    visibility: WorldStateVisibility.Hidden,
  });

  const publicRel = store.worldState.upsertRelationship(createdCampaign.id, {
    fromKind: EntityRefKind.Character,
    fromRef: faye.id,
    fromLabel: faye.name,
    toKind: EntityRefKind.Character,
    toRef: player.id,
    toLabel: player.name,
    bond: suite.PublicRelBond,
    visibility: WorldStateVisibility.Public,
  });
  store.worldState.createFacet(createdCampaign.id, publicRel.id, {
    kind: RelationshipFacetKind.Trusts,
    text: suite.PublicFacetText,
    strength: RelationshipFacetStrength.Steady,
    status: RelationshipFacetStatus.Active,
    visibility: WorldStateVisibility.Public,
  });
  store.worldState.createFacet(createdCampaign.id, publicRel.id, {
    kind: RelationshipFacetKind.Fears,
    text: suite.HiddenFacetSentinel,
    strength: RelationshipFacetStrength.Deep,
    status: RelationshipFacetStatus.Active,
    visibility: WorldStateVisibility.Hidden,
  });
  store.worldState.createMilestone(createdCampaign.id, publicRel.id, {
    weight: RelationshipMilestoneWeight.Core,
    summary: suite.PublicMilestoneSummary,
    turnSeq: witnessedPair.assistantTurn.seq,
    visibility: WorldStateVisibility.Public,
  });
  store.worldState.createMilestone(createdCampaign.id, publicRel.id, {
    weight: RelationshipMilestoneWeight.Core,
    summary: suite.HiddenMilestoneSentinel,
    visibility: WorldStateVisibility.Hidden,
  });

  store.worldState.upsertRelationship(createdCampaign.id, {
    fromKind: EntityRefKind.Character,
    fromRef: mara.id,
    fromLabel: mara.name,
    toKind: EntityRefKind.Character,
    toRef: player.id,
    toLabel: player.name,
    bond: suite.HiddenRelRootSentinel,
    visibility: WorldStateVisibility.Hidden,
  });

  store.worldState.createPact(createdCampaign.id, {
    fromKind: EntityRefKind.Character,
    fromRef: faye.id,
    fromLabel: faye.name,
    toKind: EntityRefKind.Character,
    toRef: player.id,
    toLabel: player.name,
    summary: suite.PublicPactSummary,
    status: PactStatus.Active,
    visibility: WorldStateVisibility.Public,
  });
  store.worldState.createPact(createdCampaign.id, {
    fromKind: EntityRefKind.Character,
    fromRef: faye.id,
    fromLabel: faye.name,
    toKind: EntityRefKind.Npc,
    toRef: suite.DornNpcHandle,
    toLabel: suite.DornNpcName,
    summary: suite.HiddenPactSentinel,
    status: PactStatus.Active,
    visibility: WorldStateVisibility.Hidden,
  });

  const log = ScribeLogCore.create();
  let state = ScribeReplay.run(log, []);
  const syncedPlayer = ScribeLogCore.syncCharacterSubject(log, state, {
    subjectId: player.scribeSubjectId,
    name: player.name,
    aliases: [],
  });
  state = ScribeReplay.run(log, []);
  const syncedFaye = ScribeLogCore.syncCharacterSubject(log, state, {
    subjectId: faye.scribeSubjectId,
    name: faye.name,
    aliases: [],
  });
  state = ScribeReplay.run(log, []);

  log.entries.push({
    sequence: log.nextSequence,
    kind: ScribeLogCore.Kind.Update,
    origin: ScribeLogCore.Origin.Story,
    messageIds: [witnessedPair.assistantTurn.id, cutawayPair.assistantTurn.id],
    operatorText: suite.OperatorStatement,
    operations: [
      {
        type: ScribeAnswer.Type.Subject,
        subject: suite.WorldSubjectId,
        label: suite.WorldSubjectLabel,
        kind: ScribeCategory.SubjectKinds.World,
      },
      {
        type: ScribeAnswer.Type.Fact,
        fact: suite.FactOverruleId,
        subject: suite.WorldSubjectId,
        category: ScribeCategory.Names.Rule,
        target: null,
        targetText: null,
        text: suite.OverruleText,
        cite: witnessedPair.assistantTurn.id,
        hidden: false,
      },
      {
        type: ScribeAnswer.Type.Fact,
        fact: suite.FactStaffId,
        subject: syncedFaye.subjectId,
        category: ScribeCategory.Names.Appearance,
        target: null,
        targetText: null,
        text: suite.VisibleFactText,
        cite: witnessedPair.assistantTurn.id,
        hidden: false,
      },
      {
        type: ScribeAnswer.Type.Fact,
        fact: suite.FactHiddenId,
        subject: syncedFaye.subjectId,
        category: ScribeCategory.Names.Feature,
        target: null,
        targetText: null,
        text: suite.HiddenScribeFactSentinel,
        cite: witnessedPair.assistantTurn.id,
        hidden: true,
      },
      {
        type: ScribeAnswer.Type.Fact,
        fact: suite.FactLegacyBelongingId,
        subject: syncedFaye.subjectId,
        category: StoryReminderContext.Settings.BelongingCategory,
        target: null,
        targetText: null,
        text: suite.LegacyBelongingSentinel,
        cite: witnessedPair.assistantTurn.id,
        hidden: false,
      },
      {
        type: ScribeAnswer.Type.Fact,
        fact: suite.FactMigratedId,
        subject: syncedFaye.subjectId,
        category: ScribeCategory.Names.Feature,
        target: null,
        targetText: null,
        text: suite.MigratedFactSentinel,
        cite: witnessedPair.assistantTurn.id,
        hidden: false,
      },
      {
        type: ScribeAnswer.Type.End,
        fact: suite.FactMigratedId,
        reason: ScribeReplay.Settings.MigratedRetireReason,
        cite: witnessedPair.assistantTurn.id,
      },
      {
        type: ScribeAnswer.Type.End,
        fact: suite.FactStaffId,
        reason: suite.UnwitnessedEndedReasonSentinel,
        cite: cutawayPair.assistantTurn.id,
      },
      {
        type: ScribeAnswer.Type.Alias,
        subject: syncedFaye.subjectId,
        name: suite.InvisibleAliasSentinel,
        cite: cutawayPair.assistantTurn.id,
      },
      {
        type: ScribeAnswer.Type.ThreadOpen,
        thread: suite.VisibleThreadId,
        subject: syncedFaye.subjectId,
        text: suite.VisibleThreadText,
        cite: witnessedPair.assistantTurn.id,
      },
      {
        type: ScribeAnswer.Type.ThreadClose,
        thread: suite.VisibleThreadId,
        how: suite.UnwitnessedThreadClosedHowSentinel,
        cite: cutawayPair.assistantTurn.id,
      },
      {
        type: ScribeAnswer.Type.Fact,
        fact: suite.FactReportedOneId,
        subject: syncedFaye.subjectId,
        category: ScribeCategory.Names.Age,
        target: null,
        targetText: null,
        text: suite.FactReportedAgeOne,
        cite: witnessedPair.assistantTurn.id,
        hidden: false,
      },
      {
        type: ScribeAnswer.Type.Fact,
        fact: suite.FactReportedTwoId,
        subject: syncedFaye.subjectId,
        category: ScribeCategory.Names.Age,
        target: null,
        targetText: null,
        text: suite.ReportedFactSentinel,
        cite: witnessedPair.assistantTurn.id,
        hidden: false,
      },
    ],
    withdrawn: false,
  });
  log.nextSequence += suite.One;
  log.revision += suite.One;

  store.saveScribeBook(createdCampaign.id, {
    bookJson: JSON.stringify(log),
    lastTurnSeq: cutawayPair.assistantTurn.seq,
    dirty: false,
  });

  store.updateCharacter(createdCampaign.id, player.id, { scribeSubjectId: syncedPlayer.subjectId });
  store.updateCharacter(createdCampaign.id, faye.id, { scribeSubjectId: syncedFaye.subjectId });

  const startedFlashback = store.startFlashback({
    campaignId: createdCampaign.id,
    mode: FlashbackMode.Private,
    povCharacterId: faye.id,
    povName: faye.name,
    eraLabel: suite.EraFlashback,
    location: suite.LocationCrypt,
    castIds: [faye.id, vesper.id],
    listenerIds: [],
    initialNpcs: [],
  });
  const flashbackId = startedFlashback.campaign.sceneState.flashback.id;

  const flashbackPair = store.commitTurnPair({
    campaignId: createdCampaign.id,
    userTurn: {
      mode: TurnMode.Normal,
      rawText: suite.FlashbackBeatOne,
      sceneNumber: suite.Three,
      witnessIds: [faye.id, vesper.id],
    },
    userBeat: {
      speakerType: SpeakerType.Character,
      characterId: faye.id,
      speakerName: faye.name,
      text: suite.FlashbackBeatOne,
      witnessIds: [faye.id, vesper.id],
    },
    assistantTurn: {
      mode: TurnMode.Normal,
      rawText: suite.FlashbackBeatTwo,
      sceneNumber: suite.Three,
      witnessIds: [faye.id, vesper.id],
    },
    assistantBeats: [
      {
        speakerType: SpeakerType.Character,
        characterId: faye.id,
        speakerName: faye.name,
        text: suite.FlashbackBeatOne,
        witnessIds: [faye.id, vesper.id],
        mindPacket: { thoughts: suite.MindThoughtSentinel },
      },
      {
        speakerType: SpeakerType.Character,
        characterId: vesper.id,
        speakerName: vesper.name,
        text: suite.FlashbackBeatTwo,
        witnessIds: [faye.id, vesper.id],
      },
    ],
    nextSceneState: startedFlashback.campaign.sceneState,
    flashbackId,
    flashbackMode: FlashbackMode.Private,
  });

  const campaign = store.getCampaign(createdCampaign.id);
  const scribeService = new ScribeService({ store });
  return {
    store,
    scribeService,
    campaign,
    player,
    faye,
    mara,
    vesper,
    witnessedPair,
    cutawayPair,
    flashbackPair,
    flashbackId,
  };
}

describe('StoryReminderContext and StoryReminderService', () => {
  it('enforces zero-leak spoiler-free isolation across all sources while surfacing player-known canon', async () => {
    const suite = ReminderSuite;
    const {
      store,
      scribeService,
      campaign,
      faye,
      witnessedPair,
    } = seedRichEnsembleCampaign();

    try {
      const planResponse = [
        `<glossary>${suite.KeystoneTerm}, ${suite.VaultTerm}, ${suite.BloodTerm}, ${suite.GlossarySecretOnlyTerm}</glossary>`,
        `<subjects>C:${faye.id}, N:${suite.DornNpcHandle}, ${suite.UnintroducedCastName}</subjects>`,
        suite.PlanWorldStatePicks,
        `<threads>${suite.VisibleThreadId}</threads>`,
        suite.PlanHookPick,
        suite.PlanSearchSpoilerFree,
      ].join(suite.LineSeparator);

      const { client, calls, spends } = createReminderFakeClient(
        [planResponse, suite.ValidAnswerXml],
        { store },
      );
      const service = new StoryReminderService({ store, client, scribeService });

      const result = await service.ask({
        campaignId: campaign.id,
        question: suite.BroadQuestion,
        quote: {
          text: suite.WitnessedDialogue,
          turnId: witnessedPair.assistantTurn.id,
          beatId: witnessedPair.assistantTurn.beats[suite.Zero].id,
          speakerName: faye.name,
        },
        includeSecrets: false,
        exchanges: [
          {
            question: suite.PriorQuestionSafe,
            quoteText: null,
            answer: suite.PriorAnswerSafe,
            includedSecrets: false,
          },
          {
            question: suite.PriorQuestionSecret,
            quoteText: null,
            answer: suite.PriorSecretAnswerSentinel,
            includedSecrets: true,
          },
        ],
      });

      assert.equal(calls.length, suite.Two);
      assert.equal(calls[suite.Zero].logContext.action, ReplyLogAction.MuseRemindPlan);
      assert.equal(calls[suite.One].logContext.action, ReplyLogAction.MuseRemindAnswer);
      assert.equal(spends.length, suite.Two);
      assert.equal(spends.every((entry) => entry.stage === SpendStage.Muse), true);

      const stepOnePrompt = calls[suite.Zero].body.messages[suite.One].content;
      const stepTwoPrompt = calls[suite.One].body.messages[suite.One].content;
      const combinedPrompts = `${stepOnePrompt}\n${stepTwoPrompt}`;

      const forbiddenSentinels = [
        suite.SecretPremiseSentinel,
        suite.GlossarySecretSentinel,
        suite.GlossaryUnqualifiedDeepSentinel,
        suite.GlossarySecretOnlyTerm,
        suite.GlossarySecretOnlyNotes,
        suite.UnintroducedCastName,
        suite.UnintroducedCastAlias,
        suite.CastPrivateScenarioSentinel,
        suite.CastPrivateNoteSentinel,
        suite.CastPrivatePsychSentinel,
        suite.CastCardEntrySentinel,
        suite.CastBrainSummarySentinel,
        suite.UnknownHiddenFeatureSentinel,
        suite.UnintroducedNpcSentinel,
        suite.MergedNpcSentinel,
        suite.NpcWantsSentinel,
        suite.NpcLimitSentinel,
        suite.HookTextSentinel,
        suite.HookConsequenceSentinel,
        suite.HiddenScribeFactSentinel,
        suite.ReportedFactSentinel,
        suite.MigratedFactSentinel,
        suite.LegacyBelongingSentinel,
        suite.UnwitnessedEndedReasonSentinel,
        suite.UnwitnessedThreadClosedHowSentinel,
        suite.InvisibleAliasSentinel,
        suite.HiddenItemSentinel,
        suite.HiddenPactSentinel,
        suite.HiddenRelRootSentinel,
        suite.HiddenFacetSentinel,
        suite.HiddenMilestoneSentinel,
        suite.CutawayBeatSentinel,
        suite.AwayBeatSentinel,
        suite.MindThoughtSentinel,
        suite.PriorSecretAnswerSentinel,
      ];
      for (const sentinel of forbiddenSentinels) {
        assert.equal(
          combinedPrompts.includes(sentinel),
          false,
          `Spoiler-free prompt leaked forbidden sentinel: ${sentinel}`,
        );
      }

      assert.equal(stepTwoPrompt.includes(suite.KeystoneDefinition), true);
      assert.equal(stepTwoPrompt.includes(suite.KeystoneDeepPlayer), true);
      assert.equal(stepTwoPrompt.includes(suite.VaultDeepKnownBy), true);
      assert.equal(stepTwoPrompt.includes(suite.FayeEyes), true);
      assert.equal(stepTwoPrompt.includes(suite.FayeSpeakingStyle), true);
      assert.equal(stepTwoPrompt.includes(suite.FayeKnownHidden), true);
      assert.equal(stepTwoPrompt.includes(suite.DornNpcAppearance), true);
      assert.equal(stepTwoPrompt.includes(suite.PublicItemName), true);
      assert.equal(stepTwoPrompt.includes(suite.PublicPactSummary), true);
      assert.equal(stepTwoPrompt.includes(suite.PublicFacetText), true);
      assert.equal(stepTwoPrompt.includes(suite.PublicMilestoneSummary), true);
      assert.equal(stepTwoPrompt.includes(suite.VisibleFactText), true);
      assert.equal(stepTwoPrompt.includes(suite.VisibleThreadText), true);
      assert.equal(stepTwoPrompt.includes(suite.OverruleText), true);
      assert.equal(stepTwoPrompt.includes(suite.OperatorStatement), true);
      assert.equal(stepTwoPrompt.includes(suite.PriorAnswerSafe), true);

      assert.equal(result.includedSecrets, false);
      assert.deepEqual(result.citations, [
        { seq: witnessedPair.assistantTurn.seq, turnId: witnessedPair.assistantTurn.id },
      ]);
    } finally {
      store.close();
    }
  });

  it('surfaces full GM canon, hooks, card entries, brain summaries, thoughts, and multi-page world state in secrets mode', async () => {
    const suite = ReminderSuite;
    const {
      store,
      scribeService,
      campaign,
      faye,
      mara,
      vesper,
      witnessedPair,
      cutawayPair,
    } = seedRichEnsembleCampaign();

    try {
      for (let itemIndex = suite.One; itemIndex <= suite.FiftyFive; itemIndex += suite.One) {
        store.worldState.createItem(campaign.id, {
          name: `${suite.ItemBatchPrefix}${itemIndex}`,
          holderKind: ItemHolderKind.Character,
          holderRef: faye.id,
          holderLabel: faye.name,
          visibility: WorldStateVisibility.Hidden,
        });
      }

      const planResponse = [
        `<glossary>${suite.KeystoneTerm}, ${suite.GlossarySecretOnlyTerm}</glossary>`,
        `<subjects>C:${faye.id}, C:${mara.id}, C:${vesper.id}, N:${suite.DornNpcHandle}</subjects>`,
        suite.PlanWorldStatePicks,
        `<threads>${suite.VisibleThreadId}</threads>`,
        suite.PlanHookPick,
        `<search_terms>${suite.CutawayBeatSentinel}</search_terms>`,
      ].join(suite.LineSeparator);

      const { client, calls } = createReminderFakeClient(
        [planResponse, suite.ValidSecretsAnswerXml],
        { store },
      );
      const service = new StoryReminderService({ store, client, scribeService });

      const result = await service.ask({
        campaignId: campaign.id,
        question: suite.BroadQuestion,
        quote: {
          text: suite.WitnessedDialogue,
          turnId: witnessedPair.assistantTurn.id,
          beatId: witnessedPair.assistantTurn.beats[suite.Zero].id,
          speakerName: faye.name,
        },
        includeSecrets: true,
        exchanges: [
          {
            question: suite.PriorQuestionSecret,
            quoteText: null,
            answer: suite.PriorSecretAnswerSentinel,
            includedSecrets: true,
          },
        ],
      });

      const stepOnePrompt = calls[suite.Zero].body.messages[suite.One].content;
      const stepTwoPrompt = calls[suite.One].body.messages[suite.One].content;
      const combinedPrompts = `${stepOnePrompt}\n${stepTwoPrompt}`;

      assert.equal(stepOnePrompt.includes(suite.CatalogHookPrefix), true);
      assert.equal(stepOnePrompt.includes(`${suite.ItemBatchPrefix}${suite.FiftyFive}`), true);

      const expectedSecrets = [
        suite.SecretPremiseSentinel,
        suite.GlossarySecretSentinel,
        suite.GlossarySecretOnlyTerm,
        suite.GlossarySecretOnlyNotes,
        suite.UnintroducedCastName,
        suite.CastPrivateScenarioSentinel,
        suite.CastCardEntrySentinel,
        suite.CastBrainSummarySentinel,
        suite.UnknownHiddenFeatureSentinel,
        suite.NpcWantsSentinel,
        suite.NpcLimitSentinel,
        suite.HookTextSentinel,
        suite.HookConsequenceSentinel,
        suite.HiddenScribeFactSentinel,
        suite.UnwitnessedEndedReasonSentinel,
        suite.UnwitnessedThreadClosedHowSentinel,
        suite.HiddenItemSentinel,
        suite.HiddenPactSentinel,
        suite.HiddenRelRootSentinel,
        suite.HiddenFacetSentinel,
        suite.HiddenMilestoneSentinel,
        suite.MindThoughtSentinel,
        suite.PriorSecretAnswerSentinel,
        `${suite.ItemBatchPrefix}${suite.FiftyFive}`,
      ];
      for (const expected of expectedSecrets) {
        assert.equal(
          combinedPrompts.includes(expected),
          true,
          `Secrets mode missed expected GM canon: ${expected}`,
        );
      }

      assert.equal(combinedPrompts.includes(suite.MigratedFactSentinel), false);
      assert.equal(combinedPrompts.includes(suite.LegacyBelongingSentinel), false);
      assert.equal(combinedPrompts.includes(suite.MergedNpcSentinel), false);

      assert.equal(result.includedSecrets, true);
      assert.deepEqual(result.citations, [
        { seq: witnessedPair.assistantTurn.seq, turnId: witnessedPair.assistantTurn.id },
        { seq: cutawayPair.assistantTurn.seq, turnId: cutawayPair.assistantTurn.id },
      ]);
    } finally {
      store.close();
    }
  });

  it('resolves indirect quotes across older Solo turns without calling scribeService.loadState and handles null playerCharacter', async () => {
    const suite = ReminderSuite;
    const store = new SqliteStore(suite.MemoryDb);
    try {
      store.updateSettings({ models: { muse: suite.MuseModel } });
      const campaign = store.createCampaign({
        title: suite.TitleSolo,
        campaignType: CampaignType.Solo,
        premise: suite.PublicPremise,
      });

      const glossaryEntry = store.createGlossaryEntry(campaign.id, {
        term: suite.KeystoneTerm,
        definition: suite.KeystoneDefinition,
        category: LoreCategory.Lore,
      });
      store.createEncounterNpc(campaign.id, {
        handle: suite.DornNpcHandle,
        name: suite.DornNpcName,
        role: suite.DornNpcRole,
        appearance: suite.DornNpcAppearance,
        presence: EncounterNpcPresence.Active,
      });

      const scene = createSceneState(suite.LocationHarbor, suite.One, []);
      const earlyPair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: suite.SoloEarlyTurnUser, sceneNumber: suite.One, witnessIds: [] },
        userBeat: { speakerType: SpeakerType.Player, characterId: null, speakerName: suite.PlayerName, text: suite.SoloEarlyTurnUser },
        assistantTurn: { mode: TurnMode.Normal, rawText: suite.SoloEarlyTurnAssistant, sceneNumber: suite.One, witnessIds: [] },
        assistantBeats: [{ speakerType: SpeakerType.Narrator, characterId: null, speakerName: SpeakerType.label(SpeakerType.Narrator), text: suite.SoloEarlyTurnAssistant }],
        nextSceneState: scene,
      });

      for (let fillerIndex = suite.Zero; fillerIndex < suite.Three; fillerIndex += suite.One) {
        store.commitTurnPair({
          campaignId: campaign.id,
          userTurn: { mode: TurnMode.Normal, rawText: suite.SoloFillerUser, sceneNumber: suite.One, witnessIds: [] },
          userBeat: { speakerType: SpeakerType.Player, characterId: null, speakerName: suite.PlayerName, text: suite.SoloFillerUser },
          assistantTurn: { mode: TurnMode.Normal, rawText: suite.SoloFillerAssistant, sceneNumber: suite.One, witnessIds: [] },
          assistantBeats: [{ speakerType: SpeakerType.Narrator, characterId: null, speakerName: SpeakerType.label(SpeakerType.Narrator), text: suite.SoloFillerAssistant }],
          nextSceneState: scene,
        });
      }

      const latePair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: suite.SoloFillerUser, sceneNumber: suite.One, witnessIds: [] },
        userBeat: { speakerType: SpeakerType.Player, characterId: null, speakerName: suite.PlayerName, text: suite.SoloFillerUser },
        assistantTurn: { mode: TurnMode.Normal, rawText: suite.SoloLaterTurnAssistant, sceneNumber: suite.One, witnessIds: [] },
        assistantBeats: [{ speakerType: SpeakerType.Narrator, characterId: null, speakerName: SpeakerType.label(SpeakerType.Narrator), text: suite.SoloLaterTurnAssistant }],
        nextSceneState: scene,
      });

      let loadStateCalled = false;
      const guardedScribe = {
        /**
         * @returns {never}
         * @throws {Error}
         */
        loadState() {
          loadStateCalled = true;
          throw new Error(suite.SoloLoadStateError);
        },
        /**
         * @returns {Array<object>}
         */
        listAllCharacters() {
          return [];
        },
      };

      const stepOnePlan = [
        `<glossary>G:${glossaryEntry.id}</glossary>`,
        `<subjects>N:${suite.DornNpcHandle}</subjects>`,
        suite.PlanEmptyWorldState,
        suite.PlanEmptyThreads,
        suite.PlanEmptyHooks,
        suite.PlanSearchSolo,
      ].join(suite.LineSeparator);

      const { client, calls } = createReminderFakeClient([stepOnePlan, suite.ValidAnswerXml], { store });
      const service = new StoryReminderService({ store, client, scribeService: guardedScribe });

      const result = await service.ask({
        campaignId: campaign.id,
        quote: {
          text: suite.IndirectQuote,
          turnId: latePair.assistantTurn.id,
          beatId: latePair.assistantTurn.beats[suite.Zero].id,
          speakerName: suite.FayeName,
        },
      });

      assert.equal(loadStateCalled, false);
      assert.equal(calls.length, suite.Two);
      const stepTwoPrompt = calls[suite.One].body.messages[suite.One].content;
      assert.equal(stepTwoPrompt.includes(suite.KeystoneDefinition), true);
      assert.equal(stepTwoPrompt.includes(suite.DornNpcAppearance), true);
      assert.equal(stepTwoPrompt.includes(suite.SoloEarlyTurnAssistant), true);
      assert.deepEqual(result.citations, [
        { seq: earlyPair.assistantTurn.seq, turnId: earlyPair.assistantTurn.id },
      ]);
    } finally {
      store.close();
    }
  });

  it('handles empty plan tags, plan/answer format repair, deterministic fallback, quoted-turn exception, deleted quote turn, budget trimming, refusal fallback, and strict validation', async () => {
    const suite = ReminderSuite;
    const {
      store,
      scribeService,
      campaign,
      faye,
      witnessedPair,
      flashbackPair,
    } = seedRichEnsembleCampaign();

    try {
      const emptyPlanClient = createReminderFakeClient(
        [suite.ValidEmptyPlanXml, suite.ValidAnswerXml],
        { store },
      );
      const emptyPlanService = new StoryReminderService({ store, client: emptyPlanClient.client, scribeService });
      const emptyPlanResult = await emptyPlanService.ask({
        campaignId: campaign.id,
        question: suite.BroadQuestion,
      });
      assert.equal(emptyPlanClient.calls.length, suite.Two);
      assert.equal(emptyPlanClient.calls[suite.Zero].logContext.action, ReplyLogAction.MuseRemindPlan);
      assert.equal(emptyPlanClient.calls[suite.One].logContext.action, ReplyLogAction.MuseRemindAnswer);
      assert.equal(emptyPlanResult.citations.length, suite.One);

      const repairClient = createReminderFakeClient(
        [suite.BrokenOutput, suite.BrokenOutput, suite.BrokenOutput, suite.ValidAnswerXml],
        { store },
      );
      const repairService = new StoryReminderService({ store, client: repairClient.client, scribeService });
      const repairedResult = await repairService.ask({
        campaignId: campaign.id,
        question: suite.KeystoneTerm,
        quote: {
          text: suite.FlashbackBeatOne,
          turnId: flashbackPair.assistantTurn.id,
          beatId: flashbackPair.assistantTurn.beats[suite.Zero].id,
          speakerName: faye.name,
        },
      });
      assert.equal(repairClient.calls.length, suite.Four);
      assert.equal(repairClient.calls[suite.Zero].logContext.action, ReplyLogAction.MuseRemindPlan);
      assert.equal(repairClient.calls[suite.One].logContext.action, ReplyLogAction.MuseRemindPlanRepair);
      assert.equal(repairClient.calls[suite.Two].logContext.action, ReplyLogAction.MuseRemindAnswer);
      assert.equal(repairClient.calls[suite.Three].logContext.action, ReplyLogAction.MuseRemindAnswerRepair);
      const stepTwoFlashbackPrompt = repairClient.calls[suite.Two].body.messages[suite.One].content;
      assert.equal(stepTwoFlashbackPrompt.includes(suite.FlashbackBeatOne), true);
      assert.equal(stepTwoFlashbackPrompt.includes(suite.FlashbackBeatTwo), false);
      assert.equal(stepTwoFlashbackPrompt.includes(suite.MindThoughtSentinel), false);
      assert.equal(stepTwoFlashbackPrompt.includes(suite.KeystoneDefinition), true);
      assert.equal(repairedResult.answer.includes(suite.KeystoneTerm), true);

      const deletedTurnClient = createReminderFakeClient(
        [suite.ValidEmptyPlanXml, suite.ValidAnswerXml],
        { store },
      );
      const deletedTurnService = new StoryReminderService({ store, client: deletedTurnClient.client, scribeService });
      const deletedTurnResult = await deletedTurnService.ask({
        campaignId: campaign.id,
        quote: {
          text: suite.WitnessedDialogue,
          turnId: suite.MissingTurnId,
          beatId: null,
          speakerName: faye.name,
        },
      });
      assert.equal(deletedTurnClient.calls[suite.Zero].body.messages[suite.One].content.includes(suite.LocalContextTag), false);
      assert.equal(deletedTurnResult.citations.length, suite.One);

      const awayQuoteClient = createReminderFakeClient(
        [suite.ValidEmptyPlanXml, suite.ValidAnswerXml],
        { store },
      );
      const awayQuoteService = new StoryReminderService({ store, client: awayQuoteClient.client, scribeService });
      await awayQuoteService.ask({
        campaignId: campaign.id,
        quote: {
          text: suite.WitnessedPlayerReply,
          turnId: witnessedPair.userTurn.id,
          beatId: null,
          speakerName: suite.PlayerName,
        },
      });
      assert.equal(
        awayQuoteClient.calls[suite.One].body.messages[suite.One].content.includes(suite.AwayBeatSentinel),
        false,
      );

      store.updateCampaign(campaign.id, { refusalPolicy: RefusalPolicy.FallbackOnly });
      const refusalClient = createReminderFakeClient(
        [suite.RefusalText, suite.ValidEmptyPlanXml, suite.ValidAnswerXml],
        { store },
      );
      const refusalService = new StoryReminderService({ store, client: refusalClient.client, scribeService });
      const refusalResult = await refusalService.ask({
        campaignId: campaign.id,
        question: suite.BroadQuestion,
      });
      assert.equal(refusalClient.calls.length, suite.Three);
      assert.equal(refusalClient.calls[suite.One].body.model, suite.FallbackModel);
      assert.equal(refusalResult.answer.length > suite.Zero, true);

      const tightCatalog = {
        /**
         * @returns {number}
         */
        contextLength: () => suite.TinyBudgetContextLength,
      };
      const budgetClient = createReminderFakeClient([suite.ValidEmptyPlanXml], { store });
      const budgetService = new StoryReminderService({
        store,
        client: budgetClient.client,
        scribeService,
        modelCatalog: tightCatalog,
      });
      await assert.rejects(
        () =>
          budgetService.ask({
            campaignId: campaign.id,
            question: suite.FillerWord.repeat(suite.FillerRepeat),
          }),
        (error) => {
          assert.equal(error instanceof RangeError, true);
          assert.equal(suite.MuseWordPattern.test(error.message), false);
          return true;
        },
      );

      const unconfiguredStore = new SqliteStore(suite.MemoryDb);
      try {
        const bareCampaign = unconfiguredStore.createCampaign({ title: suite.TitleSolo });
        const unconfiguredService = new StoryReminderService({
          store: unconfiguredStore,
          client: budgetClient.client,
          scribeService: new ScribeService({ store: unconfiguredStore }),
        });
        await assert.rejects(
          () => unconfiguredService.ask({ campaignId: bareCampaign.id, question: suite.BroadQuestion }),
          (error) => {
            assert.equal(suite.MuseWordPattern.test(error.message), false);
            return true;
          },
        );
      } finally {
        unconfiguredStore.close();
      }

      const failingAnswerClient = createReminderFakeClient(
        [suite.ValidEmptyPlanXml, suite.BrokenOutput, suite.BrokenOutput],
        { store },
      );
      const failingAnswerService = new StoryReminderService({ store, client: failingAnswerClient.client, scribeService });
      await assert.rejects(
        () => failingAnswerService.ask({ campaignId: campaign.id, question: suite.BroadQuestion }),
        (error) => {
          assert.equal(suite.MuseWordPattern.test(error.message), false);
          return true;
        },
      );

      const badSymbol = Symbol(suite.SymbolDescription);
      assert.throws(() => new StoryReminderService({ store, scribeService, unknownKey: suite.UnknownKeyValue }), TypeError);
      assert.throws(() => new StoryReminderService({ store, scribeService, [badSymbol]: suite.UnknownKeyValue }), TypeError);
      assert.throws(
        () =>
          StoryReminderService.assertRemindInput({
            quote: { text: suite.WitnessedDialogue, turnSeq: suite.Two },
          }),
        TypeError,
      );
      assert.throws(
        () => StoryReminderService.assertRemindInput({ [badSymbol]: suite.UnknownKeyValue }),
        TypeError,
      );
      assert.throws(
        () => StoryReminderService.assertRemindInput({ question: suite.EmptyText, quote: null }),
        RangeError,
      );
      assert.throws(
        () =>
          StoryReminderService.assertRemindInput({
            question: suite.PadChar.repeat(StoryReminderService.Settings.MaxQuestionLength + suite.One),
          }),
        RangeError,
      );
      assert.throws(
        () =>
          StoryReminderService.assertRemindInput({
            quote: { text: suite.PadChar.repeat(StoryReminderService.Settings.MaxQuoteLength + suite.One) },
          }),
        RangeError,
      );
      await assert.rejects(
        () => emptyPlanService.ask({ campaignId: campaign.id, question: suite.BroadQuestion, badKey: suite.UnknownKeyValue }),
        TypeError,
      );

      assert.equal(StoryReminderService.parseLookupPlan(suite.BrokenOutput), null);
      assert.notEqual(StoryReminderService.parseLookupPlan(suite.ValidEmptyPlanXml), null);

      const trimmedBudgetClient = createReminderFakeClient(
        [suite.ValidEmptyPlanXml, suite.ValidAnswerXml],
        { store },
      );
      const trimmedBudgetService = new StoryReminderService({
        store,
        client: trimmedBudgetClient.client,
        scribeService,
        modelCatalog: {
          /**
           * @returns {number}
           */
          contextLength: () => suite.TightBudgetContextLength,
        },
      });
      const trimmedResult = await trimmedBudgetService.ask({
        campaignId: campaign.id,
        question: suite.KeystoneTerm,
      });
      assert.equal(trimmedResult.answer.length > suite.Zero, true);

      store.updateCharacter(campaign.id, campaign.playerCharacterId, { scribeSubjectId: null });
      const fallbackSnapshot = StoryReminderContext.loadSnapshot({
        store,
        scribeService,
        campaign: store.getCampaign(campaign.id),
        includeSecrets: false,
      });
      assert.equal(fallbackSnapshot.playerSubjectId !== null, true);
    } finally {
      store.close();
    }
  });
});
