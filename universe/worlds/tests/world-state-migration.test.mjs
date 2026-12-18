import assert from 'node:assert/strict';
import { describe, it, mock } from 'node:test';
import { RequestBudget } from '../src/engine/RequestBudget.mjs';
import { StorySlice } from '../src/engine/StorySlice.mjs';
import { WorldStateSlice } from '../src/engine/WorldStateSlice.mjs';
import { ReplyLogAction } from '../src/openrouter/ReplyLogAction.mjs';
import { ScribeAnswer } from '../src/scribe/ScribeAnswer.mjs';
import { ScribeLogCore } from '../src/scribe/ScribeLogCore.mjs';
import { ScribeReplay } from '../src/scribe/ScribeReplay.mjs';
import { ScribeService } from '../src/scribe/ScribeService.mjs';
import { WorldStateMigrationService } from '../src/scribe/WorldStateMigrationService.mjs';
import { AbortError } from '../src/store/AbortError.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { WorldStateStore } from '../src/store/WorldStateStore.mjs';
import { CampaignType } from '../src/store/enums/CampaignType.mjs';
import { CharacterTier } from '../src/store/enums/CharacterTier.mjs';
import { EntityRefKind } from '../src/store/enums/EntityRefKind.mjs';
import { ItemHolderKind } from '../src/store/enums/ItemHolderKind.mjs';
import { SceneType } from '../src/store/enums/SceneType.mjs';
import { SpeakerType } from '../src/store/enums/SpeakerType.mjs';
import { SpendStage } from '../src/store/enums/SpendStage.mjs';
import { TurnMode } from '../src/store/enums/TurnMode.mjs';
import { WorldStateVisibility } from '../src/store/enums/WorldStateVisibility.mjs';

const Suite = Object.freeze({
  MemoryDb: ':memory:',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  Five: 5,
  Eight: 8,
  Ten: 10,
  Sixteen: 16,
  Thirty: 30,
  FiftyEight: 58,
  OverPageSizeCount: 205,
  LowReplyReserve: 1200,
  ExpectedMaxTokens: 4000,
  ExpectedReasoningHeadroom: 6000,
  TightRepairContext: 5020,
  LongContainerRepeat: 185,
  OverlongTargetRepeat: 205,
  LongContainerChar: 'x',
  EmptyText: '',
  Newline: '\n',
  Colon: ':',
  CharacterKind: 'character',
  GroupKind: 'group',
  BelongingCategory: 'belonging',
  RelationCategory: 'relation',
  TraitCategory: 'trait',
  CampaignTitle: 'Finally Unsealed',
  BookPassModel: 'test/book-pass-model',
  ScribeModel: 'test/scribe-model',
  LysandraSlug: 'lysandra',
  LysandraName: 'Lysandra',
  FrostSlug: 'frost',
  FrostName: 'Frost Stormcrown',
  FrostShortAlias: 'Frost',
  FrostSurnameAlias: 'Stormcrown',
  MorwenSlug: 'morwen',
  MorwenName: 'Morwen',
  ElaraSlug: 'elara',
  ElaraName: 'Elara',
  VaneSlug: 'vane',
  VaneName: 'Vane',
  GarrowHandle: 'garrow',
  GarrowName: 'Garrow',
  HallowayHandle: 'halloway',
  HallowayName: 'Halloway',
  RegistrySubjectLabel: 'The Registry',
  AtticLocation: 'Attic Wash-Stand',
  TimeLabel: 'Morning',
  SituationText: 'Counting silver before the second bell.',
  UserTranscriptMarker: 'TRANSCRIPT_SECRET_SENTINEL_USER_TURN_265',
  AssistantTranscriptMarker: 'TRANSCRIPT_SECRET_SENTINEL_ASSISTANT_TURN_265',
  BelongingWashStandText: '300 replicated silver coins stacked on the attic wash-stand',
  BelongingLysandraPouchText: '50 replicated silver coins in her belt pouch',
  BelongingMorwenShareText: '100 replicated silver coins tucked in Morwen coat',
  BelongingFrostVoidText: '150 replicated silver coins tucked in his void pocket',
  BelongingSpatialLedgersText: 'salvage ledgers stashed in his spatial inventory',
  BelongingGarrowSignetText: 'cracked guild signet held by Garrow',
  BelongingFrostSignetText: 'cracked guild signet claimed by Frost',
  BelongingArmorNicknameText: 'calls his armor Bob when nervous',
  BelongingLedgerClueText: 'ledger entry noting river-toll bribes paid to customs clerks',
  BelongingSummerVaultText: 'sealed property deeds locked in vault in summer home',
  BelongingHiddenPinText: 'hidden cipher ring worn inside Frost gauntlet',
  BelongingFillerPrefix: 'catalogued campaign relic number ',
  TraitFactText: 'keeps a silver tally needle behind her ear',
  RelationPublicStanceA: 'wary ally after the vault breach',
  RelationPublicStanceB: 'distrusts his penchant for hiding ledgers',
  RelationPublicStanceC: 'grudgingly relies on his void pocket during audits',
  RelationPublicPactA: 'sworn mutual oath to break Halloway noose in return for lessons',
  RelationPublicPactB: 'sworn to split all replicated silver evenly before the second bell',
  RelationPublicStanceD: 'expects him to keep Morwen clear of the attic wash-stand',
  RelationHiddenSecret: 'secretly fears he will abandon her when the Registry closes in',
  RelationOtherPrefix: 'standing guild dossier note ',
  RelationUnresolvableText: 'vague unresolved resentment without a named counterpart',
  RelationOverlongTargetText: 'distrusts a nameless foreign syndicate with an overlong dossier heading',
  HiddenPairFactOne: 'secretly suspects Lysandra copied his cipher book',
  HiddenPairFactTwo: 'secretly plans to relocate the vault keys before dawn',
  UnbackedSecretStance: 'Secretly hostile and plotting betrayal.',
  UnbackedSecretPact: 'Secretly bound to burn the ledgers at dawn.',
  DroppedStanceWarningSnippet: 'Dropped unbacked stance for PAIR1',
  DroppedPactWarningSnippet: 'Dropped unbacked pact for PAIR1',
  UnresolvableWarningSnippet: 'missing or unresolvable target',
  ActionMigrate: 'migrate',
  ActionSuperseded: 'superseded',
  ActionKeepInScribe: 'keep_in_scribe',
  PhaseBelongings: 'belongings',
  PhaseRelations: 'relations',
  PairKeyPrefix: 'PAIR',
  PairKeyOne: 'PAIR1',
  PairKeyBogus: 'PAIR99',
  VoidContainer: 'void',
  SpatialContainer: 'spatial inventory',
  SummerVaultPlace: 'vault in summer home',
  SummerVaultSlug: 'vault-in-summer-home',
  VoidLabelSuffix: ' (void)',
  VoidRefSuffix: ':void',
  SpatialRefSuffix: ':spatial-inventory',
  CoinsItemName: 'Replicated Silver Coins',
  CoinsLysandraQty: '50 coins',
  CoinsLysandraDesc: 'In her belt pouch.',
  CoinsMorwenQty: '100 coins',
  CoinsFrostQty: '150 coins',
  CoinsFrostDesc: 'Held in Frost void to salt salvage chests.',
  LedgersItemName: 'Salvage Ledgers',
  SignetItemName: 'Cracked Guild Signet',
  DeedsItemName: 'Sealed Property Deeds',
  CipherRingName: 'Hidden Cipher Ring',
  FillerItemPrefix: 'Relic Item ',
  FrostVoidHolderInput: 'storage:Stormcrown:void',
  AtticPlaceHolderInput: 'place:Attic Wash-Stand',
  SealItemName: 'Cracked Registry Seal',
  MergedStance: 'Wary allies bound by necessity despite mutual suspicion.',
  PairStancePrefix: 'Standing attitude for pair ',
  PactBreakNoose: 'Sworn mutual oath to break Halloway noose in return for lessons.',
  PactSplitSilver: 'Split all replicated silver evenly before the second bell.',
  SupersededSilverReason: 'Split into three holdings across F618, F621, and F626.',
  SupersededSignetReason: 'Cross-owner transfer superseded when Frost claimed the signet.',
  KeepNicknameReason: 'Armor nickname quirk, not an inventory row.',
  KeepClueReason: 'Ledger clue about bribes rather than a carried item.',
  KeepHiddenFeelingReason: 'Private hidden inner feeling kept in Scribe so it does not leak into public stance.',
  KeepAllPairReason: 'Kept directly in Scribe for manual review.',
  NotClassifiedReason: 'Not classified by model; kept in Scribe for review.',
  BogusFactId: 'F9999',
  GarbledReply: 'Sure! Here is my analysis without valid JSON at all.',
  TestWarning: 'Flagged cross-owner duplicates cleanly.',
  RosterSubjectPrefix: 'Subject: ',
  RosterCastPrefix: 'Cast: ',
  RosterNpcPrefix: 'NPC: ',
  UnknownKeyName: 'bogusOptionKey',
  UnknownKeyValue: true,
  BadProgressValue: 'not-a-function',
  SymbolDescription: 'invalid-symbol-key',
  PaginationItemPrefix: 'Token Coin #',
  PaginationQty: '1 coin',
  ContextLimit: 16000,
  ReplyReserve: 1000,
  CharsPerToken: 4,
  StorySliceLegacyItemsSnippet: 'Items:',
  StorySliceLegacyBelongingSnippet: '300 replicated silver coins',
  StorySliceLegacyRelationSnippet: 'wary ally after the vault breach',
  StorySliceStructuredRelationsHeading: 'Relationships:',
  StorySliceStructuredPactsHeading: 'Pacts & Oaths:',
  HiddenItemName: 'Secret Vault Key',
  HiddenItemDesc: 'Kept away from non-knowers.',
  ExpectedTruncatedError: 'Migration preview truncated on belongings batch 1/1 (limit 4000 tokens on test/book-pass-model).',
  ExpectedRepairTruncatedError: 'Migration preview repair truncated on belongings batch 1/1 (limit 4000 tokens on test/book-pass-model).',
  ExpectedRepairBudgetError: 'Migration preview repair exceeded context budget on belongings batch 1/1.',
  ExpectedInvalidAfterRepairError: 'Migration preview returned invalid JSON on belongings batch 1/1 after repair retry.',
  InvalidJsonSnippet: 'invalid JSON',
  AnalyzingBelongingsBatchOne: 'Analyzing belongings (batch 1 of 2)...',
  CompletedBelongingsBatchOne: 'Completed belongings (batch 1 of 2).',
  CompletedRelationsBatchTwo: 'Completed relations (batch 2 of 2).',
  StringType: 'string',
  SetMethodName: 'set',
  BelongingKeys: Object.freeze({
    WashStand: 'washStand',
    GarrowSignet: 'garrowSignet',
    ArmorNickname: 'armorNickname',
    SummerVault: 'summerVault',
    HiddenPin: 'hiddenPin',
    FrostVoid: 'frostVoid',
    SpatialLedgers: 'spatialLedgers',
    LysandraPouch: 'lysandraPouch',
    MorwenShare: 'morwenShare',
    FrostSignet: 'frostSignet',
    LedgerClue: 'ledgerClue',
    BatchOneFillerPrefix: 'batchOneFiller',
    BatchTwoFillerPrefix: 'batchTwoFiller',
  }),
  RelationRoles: Object.freeze({
    Stance: 'stance',
    Pact: 'pact',
    HiddenSecret: 'hiddenSecret',
    HiddenOnly: 'hiddenOnly',
  }),
  PairCounts: Object.freeze({
    Two: 2,
    Three: 3,
    Four: 4,
  }),
});

/**
 * @param {ReadonlyArray<string | {text: string, truncated?: boolean}>} replies
 * @returns {{client: {complete: (payload: object) => Promise<{text: string, truncated: boolean}>}, calls: Array<object>}}
 */
function createScriptedClient(replies) {
  const calls = [];
  let replyIndex = Suite.Zero;
  const client = {
    /**
     * @param {object} payload
     * @returns {Promise<{text: string, truncated: boolean}>}
     */
    async complete(payload) {
      calls.push(payload);
      const item = replies[replyIndex];
      replyIndex += Suite.One;
      if (typeof item === Suite.StringType) {
        return { text: item, truncated: false };
      }
      if (item !== undefined && item !== null) {
        return { text: item.text ?? Suite.EmptyText, truncated: item.truncated === true };
      }
      return { text: Suite.EmptyText, truncated: false };
    },
  };
  return { client, calls };
}

/**
 * @param {{includeLegacyFacts?: boolean, bookPassModel?: string, scribeModel?: string, replyReserve?: number, extraBelongingCount?: number}} [options]
 * @returns {{store: SqliteStore, campaign: object, lysandra: object, frost: object, morwen: object, userTurn: object, assistantTurn: object, factIds: {washStand: string | null, lysandraPouch: string | null, frostVoid: string | null, trait: string | null, relations: Array<string>, allBelongings: Array<string>}}}
 * @throws {Error}
 */
function createMigrationFixture(options = {}) {
  const {
    includeLegacyFacts = true,
    bookPassModel = Suite.BookPassModel,
    scribeModel = Suite.ScribeModel,
    replyReserve = Suite.LowReplyReserve,
    extraBelongingCount = Suite.Zero,
  } = options;
  const store = new SqliteStore(Suite.MemoryDb);
  store.updateSettings({
    models: {
      bookPass: bookPassModel,
      scribe: scribeModel,
    },
    replyReserve,
  });
  const campaign = store.createCampaign({
    title: Suite.CampaignTitle,
    campaignType: CampaignType.Ensemble,
  });
  store.setCampaignWorldStateMigratedAt(campaign.id, null);

  const lysandra = store.createCharacter(campaign.id, {
    name: Suite.LysandraName,
    slug: Suite.LysandraSlug,
    isPlayer: true,
    tier: CharacterTier.Main,
  });
  const frost = store.createCharacter(campaign.id, {
    name: Suite.FrostName,
    slug: Suite.FrostSlug,
    isPlayer: false,
    tier: CharacterTier.Main,
  });
  const morwen = store.createCharacter(campaign.id, {
    name: Suite.MorwenName,
    slug: Suite.MorwenSlug,
    isPlayer: false,
    tier: CharacterTier.Main,
  });
  store.createEncounterNpc(campaign.id, {
    handle: Suite.GarrowHandle,
    name: Suite.GarrowName,
  });

  const committed = store.commitTurnPair({
    campaignId: campaign.id,
    userTurn: {
      mode: TurnMode.Normal,
      rawText: Suite.UserTranscriptMarker,
      sceneNumber: Suite.One,
      witnessIds: [lysandra.id, frost.id],
    },
    userBeat: {
      speakerType: SpeakerType.Player,
      characterId: lysandra.id,
      speakerName: Suite.LysandraName,
      text: Suite.UserTranscriptMarker,
      witnessIds: [lysandra.id, frost.id],
    },
    assistantTurn: {
      mode: TurnMode.Normal,
      rawText: Suite.AssistantTranscriptMarker,
      sceneNumber: Suite.One,
      witnessIds: [lysandra.id, frost.id],
    },
    assistantBeats: [
      {
        speakerType: SpeakerType.Character,
        characterId: frost.id,
        speakerName: Suite.FrostName,
        text: Suite.AssistantTranscriptMarker,
        witnessIds: [lysandra.id, frost.id],
      },
    ],
    nextSceneState: campaign.sceneState,
  });
  const { userTurn, assistantTurn } = committed;

  const factIds = {
    washStand: null,
    lysandraPouch: null,
    frostVoid: null,
    trait: null,
    relations: [],
    allBelongings: [],
  };

  if (includeLegacyFacts) {
    const log = ScribeLogCore.create();
    const order = [
      { id: userTurn.id, position: userTurn.seq },
      { id: assistantTurn.id, position: assistantTurn.seq },
    ];
    let state = ScribeReplay.run(log, order);

    const lysSub = ScribeLogCore.syncCharacterSubject(log, state, {
      name: Suite.LysandraName,
      kind: Suite.CharacterKind,
    });
    state = ScribeReplay.run(log, order);
    const frostSub = ScribeLogCore.syncCharacterSubject(log, state, {
      name: Suite.FrostName,
      kind: Suite.CharacterKind,
      aliases: [Suite.FrostShortAlias, Suite.FrostSurnameAlias],
    });
    state = ScribeReplay.run(log, order);
    store.updateCharacter(campaign.id, lysandra.id, { scribeSubjectId: lysSub.subjectId });
    store.updateCharacter(campaign.id, frost.id, { scribeSubjectId: frostSub.subjectId });

    const ops = [
      {
        type: ScribeAnswer.Type.Fact,
        label: Suite.LysandraName,
        category: Suite.BelongingCategory,
        target: null,
        text: Suite.BelongingWashStandText,
        hidden: false,
        position: userTurn.seq,
      },
      {
        type: ScribeAnswer.Type.Fact,
        label: Suite.LysandraName,
        category: Suite.BelongingCategory,
        target: null,
        text: Suite.BelongingLysandraPouchText,
        hidden: false,
        position: assistantTurn.seq,
      },
      {
        type: ScribeAnswer.Type.Fact,
        label: Suite.FrostName,
        category: Suite.BelongingCategory,
        target: null,
        text: Suite.BelongingFrostVoidText,
        hidden: false,
        position: assistantTurn.seq,
      },
      {
        type: ScribeAnswer.Type.Fact,
        label: Suite.LysandraName,
        category: Suite.TraitCategory,
        target: null,
        text: Suite.TraitFactText,
        hidden: false,
        position: userTurn.seq,
      },
      {
        type: ScribeAnswer.Type.Fact,
        label: Suite.LysandraName,
        category: Suite.RelationCategory,
        target: Suite.FrostName,
        text: Suite.RelationPublicStanceA,
        hidden: false,
        position: assistantTurn.seq,
      },
      {
        type: ScribeAnswer.Type.Fact,
        label: Suite.LysandraName,
        category: Suite.RelationCategory,
        target: Suite.FrostName,
        text: Suite.RelationPublicPactB,
        hidden: false,
        position: assistantTurn.seq,
      },
    ];

    for (let extraIndex = Suite.One; extraIndex <= extraBelongingCount; extraIndex += Suite.One) {
      ops.push({
        type: ScribeAnswer.Type.Fact,
        label: Suite.LysandraName,
        category: Suite.BelongingCategory,
        target: null,
        text: `${Suite.BelongingFillerPrefix}${extraIndex}`,
        hidden: false,
        position: assistantTurn.seq,
      });
    }

    ScribeLogCore.append(log, state, ops, {
      messages: [
        { id: userTurn.id, position: userTurn.seq, text: Suite.UserTranscriptMarker },
        { id: assistantTurn.id, position: assistantTurn.seq, text: Suite.AssistantTranscriptMarker },
      ],
      origin: ScribeLogCore.Origin.Story,
    });
    state = ScribeReplay.run(log, order);

    for (const fact of state.facts) {
      if (fact.text === Suite.BelongingWashStandText) {
        factIds.washStand = fact.id;
      } else if (fact.text === Suite.BelongingLysandraPouchText) {
        factIds.lysandraPouch = fact.id;
      } else if (fact.text === Suite.BelongingFrostVoidText) {
        factIds.frostVoid = fact.id;
      } else if (fact.text === Suite.TraitFactText) {
        factIds.trait = fact.id;
      } else if (fact.category === Suite.RelationCategory) {
        factIds.relations.push(fact.id);
      }
      if (fact.category === Suite.BelongingCategory) {
        factIds.allBelongings.push(fact.id);
      }
    }

    store.saveScribeBook(campaign.id, {
      bookJson: JSON.stringify(log),
      lastTurnSeq: assistantTurn.seq,
      dirty: false,
    });
  }

  return {
    store,
    campaign: store.getCampaign(campaign.id),
    lysandra: store.getCharacter(campaign.id, lysandra.id),
    frost: store.getCharacter(campaign.id, frost.id),
    morwen,
    userTurn,
    assistantTurn,
    factIds,
  };
}

/**
 * @returns {{store: SqliteStore, campaign: object, characters: {lysandra: object, frost: object, morwen: object, elara: object, vane: object}, frostSubjectId: string, lysandraSubjectId: string, belongingIds: Array<string>, namedBelongings: Record<string, string>, relationIdsByPair: Array<{pairKey: string, factIds: Array<string>}>, hiddenSecretFactId: string, pinnedPactFactId: string, unresolvableRelationFactId: string, hiddenOnlyPairKey: string}}
 * @throws {Error}
 */
function createFinallyUnsealedFixture() {
  const store = new SqliteStore(Suite.MemoryDb);
  store.updateSettings({
    models: {
      bookPass: Suite.BookPassModel,
      scribe: Suite.ScribeModel,
    },
    replyReserve: Suite.LowReplyReserve,
  });
  const campaign = store.createCampaign({
    title: Suite.CampaignTitle,
    campaignType: CampaignType.Ensemble,
  });
  store.setCampaignWorldStateMigratedAt(campaign.id, null);

  const lysandra = store.createCharacter(campaign.id, {
    name: Suite.LysandraName,
    slug: Suite.LysandraSlug,
    isPlayer: true,
    tier: CharacterTier.Main,
  });
  const frost = store.createCharacter(campaign.id, {
    name: Suite.FrostName,
    slug: Suite.FrostSlug,
    isPlayer: false,
    tier: CharacterTier.Main,
  });
  const morwen = store.createCharacter(campaign.id, {
    name: Suite.MorwenName,
    slug: Suite.MorwenSlug,
    isPlayer: false,
    tier: CharacterTier.Main,
  });
  const elara = store.createCharacter(campaign.id, {
    name: Suite.ElaraName,
    slug: Suite.ElaraSlug,
    isPlayer: false,
    tier: CharacterTier.Main,
  });
  const vane = store.createCharacter(campaign.id, {
    name: Suite.VaneName,
    slug: Suite.VaneSlug,
    isPlayer: false,
    tier: CharacterTier.Main,
  });
  store.createEncounterNpc(campaign.id, {
    handle: Suite.GarrowHandle,
    name: Suite.GarrowName,
  });
  store.createEncounterNpc(campaign.id, {
    handle: Suite.HallowayHandle,
    name: Suite.HallowayName,
  });

  const committed = store.commitTurnPair({
    campaignId: campaign.id,
    userTurn: {
      mode: TurnMode.Normal,
      rawText: Suite.UserTranscriptMarker,
      sceneNumber: Suite.One,
      witnessIds: [lysandra.id, frost.id],
    },
    userBeat: {
      speakerType: SpeakerType.Player,
      characterId: lysandra.id,
      speakerName: Suite.LysandraName,
      text: Suite.UserTranscriptMarker,
      witnessIds: [lysandra.id, frost.id],
    },
    assistantTurn: {
      mode: TurnMode.Normal,
      rawText: Suite.AssistantTranscriptMarker,
      sceneNumber: Suite.One,
      witnessIds: [lysandra.id, frost.id],
    },
    assistantBeats: [
      {
        speakerType: SpeakerType.Character,
        characterId: frost.id,
        speakerName: Suite.FrostName,
        text: Suite.AssistantTranscriptMarker,
        witnessIds: [lysandra.id, frost.id],
      },
    ],
    nextSceneState: campaign.sceneState,
  });
  const { userTurn, assistantTurn } = committed;
  const order = [
    { id: userTurn.id, position: userTurn.seq },
    { id: assistantTurn.id, position: assistantTurn.seq },
  ];

  const log = ScribeLogCore.create();
  let state = ScribeReplay.run(log, order);

  const lysSub = ScribeLogCore.syncCharacterSubject(log, state, {
    name: Suite.LysandraName,
    kind: Suite.CharacterKind,
  });
  state = ScribeReplay.run(log, order);
  const morwenSub = ScribeLogCore.syncCharacterSubject(log, state, {
    name: Suite.MorwenName,
    kind: Suite.CharacterKind,
  });
  state = ScribeReplay.run(log, order);
  const elaraSub = ScribeLogCore.syncCharacterSubject(log, state, {
    name: Suite.ElaraName,
    kind: Suite.CharacterKind,
  });
  state = ScribeReplay.run(log, order);
  const vaneSub = ScribeLogCore.syncCharacterSubject(log, state, {
    name: Suite.VaneName,
    kind: Suite.CharacterKind,
  });
  state = ScribeReplay.run(log, order);
  const frostSub = ScribeLogCore.syncCharacterSubject(log, state, {
    name: Suite.FrostName,
    kind: Suite.CharacterKind,
    aliases: [Suite.FrostShortAlias, Suite.FrostSurnameAlias],
  });
  state = ScribeReplay.run(log, order);

  store.updateCharacter(campaign.id, lysandra.id, { scribeSubjectId: lysSub.subjectId });
  store.updateCharacter(campaign.id, morwen.id, { scribeSubjectId: morwenSub.subjectId });
  store.updateCharacter(campaign.id, elara.id, { scribeSubjectId: elaraSub.subjectId });
  store.updateCharacter(campaign.id, vane.id, { scribeSubjectId: vaneSub.subjectId });
  store.updateCharacter(campaign.id, frost.id, { scribeSubjectId: frostSub.subjectId });

  const garrowSub = ScribeLogCore.syncCharacterSubject(log, state, {
    name: Suite.GarrowName,
    kind: Suite.CharacterKind,
  });
  state = ScribeReplay.run(log, order);
  const hallowaySub = ScribeLogCore.syncCharacterSubject(log, state, {
    name: Suite.HallowayName,
    kind: Suite.CharacterKind,
  });
  state = ScribeReplay.run(log, order);
  const registrySub = ScribeLogCore.syncCharacterSubject(log, state, {
    name: Suite.RegistrySubjectLabel,
    kind: Suite.GroupKind,
  });
  state = ScribeReplay.run(log, order);

  const belongingKeys = Suite.BelongingKeys;
  const belongingSpecs = [
    { key: belongingKeys.WashStand, subject: lysSub.subjectId, text: Suite.BelongingWashStandText, hidden: false },
    { key: belongingKeys.GarrowSignet, subject: garrowSub.subjectId, text: Suite.BelongingGarrowSignetText, hidden: false },
    { key: belongingKeys.ArmorNickname, subject: frostSub.subjectId, text: Suite.BelongingArmorNicknameText, hidden: false },
    { key: belongingKeys.SummerVault, subject: lysSub.subjectId, text: Suite.BelongingSummerVaultText, hidden: false },
    { key: belongingKeys.HiddenPin, subject: frostSub.subjectId, text: Suite.BelongingHiddenPinText, hidden: true },
  ];
  for (let fillerIndex = Suite.One; fillerIndex <= Suite.Ten; fillerIndex += Suite.One) {
    belongingSpecs.push({
      key: `${belongingKeys.BatchOneFillerPrefix}${fillerIndex}`,
      subject: lysSub.subjectId,
      text: `${Suite.BelongingFillerPrefix}${fillerIndex}`,
      hidden: false,
    });
  }
  belongingSpecs.push(
    { key: belongingKeys.FrostVoid, subject: frostSub.subjectId, text: Suite.BelongingFrostVoidText, hidden: false },
    { key: belongingKeys.SpatialLedgers, subject: frostSub.subjectId, text: Suite.BelongingSpatialLedgersText, hidden: false },
    { key: belongingKeys.LysandraPouch, subject: lysSub.subjectId, text: Suite.BelongingLysandraPouchText, hidden: false },
    { key: belongingKeys.MorwenShare, subject: morwenSub.subjectId, text: Suite.BelongingMorwenShareText, hidden: false },
    { key: belongingKeys.FrostSignet, subject: frostSub.subjectId, text: Suite.BelongingFrostSignetText, hidden: false },
    { key: belongingKeys.LedgerClue, subject: lysSub.subjectId, text: Suite.BelongingLedgerClueText, hidden: false },
  );
  for (let secondIndex = Suite.One; secondIndex <= Suite.Ten - Suite.One; secondIndex += Suite.One) {
    belongingSpecs.push({
      key: `${belongingKeys.BatchTwoFillerPrefix}${secondIndex}`,
      subject: morwenSub.subjectId,
      text: `${Suite.BelongingFillerPrefix}${Suite.Ten + secondIndex}`,
      hidden: false,
    });
  }

  const namedBelongings = {};
  const belongingIds = [];
  for (const spec of belongingSpecs) {
    ScribeLogCore.rule(log, state, {
      type: ScribeLogCore.Ruling.AddFact,
      subject: spec.subject,
      category: Suite.BelongingCategory,
      target: null,
      text: spec.text,
      hidden: spec.hidden,
      cite: null,
      position: Suite.Zero,
    });
    state = ScribeReplay.run(log, order);
    const createdFact = state.facts.find((fact) => fact.text === spec.text);
    namedBelongings[spec.key] = createdFact.id;
    belongingIds.push(createdFact.id);
  }

  const roles = Suite.RelationRoles;
  let relationNoteCounter = Suite.One;
  /**
   * @param {number} count
   * @param {boolean} hidden
   * @param {string} role
   * @returns {Array<{text: string, hidden: boolean, pin: boolean, role: string}>}
   */
  const buildPairFacts = (count, hidden, role) => {
    const built = [];
    for (let itemIndex = Suite.Zero; itemIndex < count; itemIndex += Suite.One) {
      built.push({
        text: `${Suite.RelationOtherPrefix}${relationNoteCounter}`,
        hidden,
        pin: false,
        role,
      });
      relationNoteCounter += Suite.One;
    }
    return built;
  };

  const relationPairSpecs = [
    {
      from: lysSub.subjectId,
      to: frostSub.subjectId,
      facts: [
        { text: Suite.RelationPublicStanceA, hidden: false, pin: false, role: roles.Stance },
        { text: Suite.RelationPublicStanceB, hidden: false, pin: false, role: roles.Stance },
        { text: Suite.RelationPublicStanceC, hidden: false, pin: false, role: roles.Stance },
        { text: Suite.RelationPublicPactA, hidden: false, pin: true, role: roles.Pact },
        { text: Suite.RelationPublicPactB, hidden: false, pin: false, role: roles.Pact },
        { text: Suite.RelationPublicStanceD, hidden: false, pin: false, role: roles.Stance },
        { text: Suite.RelationHiddenSecret, hidden: true, pin: false, role: roles.HiddenSecret },
      ],
    },
    { from: frostSub.subjectId, to: lysSub.subjectId, facts: buildPairFacts(Suite.PairCounts.Two, true, roles.HiddenOnly) },
    { from: lysSub.subjectId, to: morwenSub.subjectId, facts: buildPairFacts(Suite.PairCounts.Two, false, roles.Stance) },
    { from: morwenSub.subjectId, to: frostSub.subjectId, facts: buildPairFacts(Suite.PairCounts.Two, false, roles.Stance) },
    { from: elaraSub.subjectId, to: lysSub.subjectId, facts: buildPairFacts(Suite.PairCounts.Two, false, roles.Stance) },
    { from: vaneSub.subjectId, to: frostSub.subjectId, facts: buildPairFacts(Suite.PairCounts.Two, false, roles.Stance) },
    { from: garrowSub.subjectId, to: lysSub.subjectId, facts: buildPairFacts(Suite.PairCounts.Two, false, roles.Stance) },
    { from: hallowaySub.subjectId, to: frostSub.subjectId, facts: buildPairFacts(Suite.PairCounts.Two, false, roles.Stance) },
    { from: lysSub.subjectId, to: registrySub.subjectId, facts: buildPairFacts(Suite.PairCounts.Three, false, roles.Stance) },
    { from: frostSub.subjectId, to: hallowaySub.subjectId, facts: buildPairFacts(Suite.PairCounts.Four, false, roles.Stance) },
  ];

  const relationIdsByPair = [];
  let hiddenSecretFactId = null;
  let pinnedPactFactId = null;

  for (let pairIdx = Suite.Zero; pairIdx < relationPairSpecs.length; pairIdx += Suite.One) {
    const pairSpec = relationPairSpecs[pairIdx];
    const pairFactIds = [];
    for (const factSpec of pairSpec.facts) {
      ScribeLogCore.rule(log, state, {
        type: ScribeLogCore.Ruling.AddFact,
        subject: pairSpec.from,
        category: Suite.RelationCategory,
        target: pairSpec.to,
        text: factSpec.text,
        hidden: factSpec.hidden,
        cite: null,
        position: Suite.Zero,
      });
      state = ScribeReplay.run(log, order);
      const createdFact = state.facts.find((fact) => fact.text === factSpec.text);
      pairFactIds.push(createdFact.id);
      if (factSpec.role === roles.HiddenSecret) {
        hiddenSecretFactId = createdFact.id;
      }
      if (factSpec.pin) {
        pinnedPactFactId = createdFact.id;
      }
    }
    relationIdsByPair.push({
      pairKey: `${Suite.PairKeyPrefix}${pairIdx + Suite.One}`,
      factIds: pairFactIds,
    });
  }

  const unresolvableFactId = `${ScribeLogCore.Settings.FactPrefix}${log.nextFact}`;
  log.nextFact += Suite.One;
  ScribeLogCore.fileBatch(log, [
    {
      type: ScribeLogCore.Ruling.AddFact,
      subject: lysSub.subjectId,
      category: Suite.RelationCategory,
      target: null,
      targetText: Suite.EmptyText,
      text: Suite.RelationUnresolvableText,
      hidden: false,
      cite: null,
      position: Suite.Zero,
      fact: unresolvableFactId,
    },
  ]);
  state = ScribeReplay.run(log, order);
  const unresolvableRelationFactId = state.facts.find((fact) => fact.text === Suite.RelationUnresolvableText).id;

  store.saveScribeBook(campaign.id, {
    bookJson: JSON.stringify(log),
    lastTurnSeq: assistantTurn.seq,
    dirty: false,
  });

  return {
    store,
    campaign: store.getCampaign(campaign.id),
    characters: {
      lysandra: store.getCharacter(campaign.id, lysandra.id),
      frost: store.getCharacter(campaign.id, frost.id),
      morwen: store.getCharacter(campaign.id, morwen.id),
      elara: store.getCharacter(campaign.id, elara.id),
      vane: store.getCharacter(campaign.id, vane.id),
    },
    frostSubjectId: frostSub.subjectId,
    lysandraSubjectId: lysSub.subjectId,
    belongingIds,
    namedBelongings,
    relationIdsByPair,
    hiddenSecretFactId,
    pinnedPactFactId,
    unresolvableRelationFactId,
    hiddenOnlyPairKey: `${Suite.PairKeyPrefix}${Suite.Two}`,
  };
}

describe('WorldStateMigrationService & WorldStateSlice', () => {
  it('counts active/disputed legacy facts, returns full zero-legacy shape without LLM calls, and validates constructor/onProgress options', async () => {
    const emptyFixture = createMigrationFixture({ includeLegacyFacts: false });
    try {
      const { client, calls } = createScriptedClient([]);
      const scribeService = new ScribeService({ store: emptyFixture.store });

      assert.throws(
        () =>
          new WorldStateMigrationService({
            store: {
              getCampaign: emptyFixture.store.getCampaign.bind(emptyFixture.store),
              saveScribeBook: emptyFixture.store.saveScribeBook.bind(emptyFixture.store),
              setCampaignWorldStateMigratedAt: emptyFixture.store.setCampaignWorldStateMigratedAt.bind(emptyFixture.store),
              worldState: emptyFixture.store.worldState,
            },
            scribeService,
          }),
        TypeError,
      );

      const migrationService = new WorldStateMigrationService({
        store: emptyFixture.store,
        client,
        scribeService,
      });

      await assert.rejects(
        () => migrationService.preview(emptyFixture.campaign.id, { onProgress: Suite.BadProgressValue }),
        TypeError,
      );

      const counts = migrationService.countLegacyFacts(emptyFixture.campaign.id);
      assert.equal(counts.belongingCount, Suite.Zero);
      assert.equal(counts.relationCount, Suite.Zero);
      assert.equal(counts.total, Suite.Zero);

      const preview = await migrationService.preview(emptyFixture.campaign.id, { onProgress: null });
      assert.equal(calls.length, Suite.Zero);
      assert.deepEqual(preview.items, []);
      assert.deepEqual(preview.relationships, []);
      assert.deepEqual(preview.pacts, []);
      assert.deepEqual(preview.retiredFactIds, []);
      assert.deepEqual(preview.retiredFactDetails, []);
      assert.deepEqual(preview.flaggedDuplicates, []);
      assert.deepEqual(preview.keptInScribe, []);
      assert.deepEqual(preview.warnings, []);
    } finally {
      emptyFixture.store.close();
    }
  });

  it('runs 60-fact Finally Unsealed multi-batch preview with deduplicated roster, S5 Cast resolution, cross-owner dedup, storage/place holders, keep_in_scribe, decoupled budgets, and onProgress', async () => {
    const fixture = createFinallyUnsealedFixture();
    try {
      const named = fixture.namedBelongings;
      const batchOneIds = fixture.belongingIds.slice(Suite.Zero, WorldStateMigrationService.Settings.BelongingBatchSize);
      const batchTwoIds = fixture.belongingIds.slice(WorldStateMigrationService.Settings.BelongingBatchSize);

      const batchOneDecisions = batchOneIds.map((factId) => {
        if (factId === named.washStand) {
          return {
            factId,
            action: Suite.ActionSuperseded,
            supersededBy: [named.frostVoid, named.lysandraPouch, named.morwenShare],
            reason: Suite.SupersededSilverReason,
          };
        }
        if (factId === named.garrowSignet) {
          return {
            factId,
            action: Suite.ActionSuperseded,
            supersededBy: [named.frostSignet],
            reason: Suite.SupersededSignetReason,
          };
        }
        if (factId === named.armorNickname) {
          return {
            factId,
            action: Suite.ActionKeepInScribe,
            reason: Suite.KeepNicknameReason,
          };
        }
        if (factId === named.summerVault) {
          return {
            factId,
            action: Suite.ActionMigrate,
            name: Suite.DeedsItemName,
            holderKind: ItemHolderKind.Place,
            holder: Suite.SummerVaultPlace,
          };
        }
        if (factId === named.hiddenPin) {
          return {
            factId,
            action: Suite.ActionMigrate,
            name: Suite.CipherRingName,
            holderKind: ItemHolderKind.Character,
            holder: Suite.FrostSurnameAlias,
          };
        }
        return {
          factId,
          action: Suite.ActionMigrate,
          name: `${Suite.FillerItemPrefix}${factId}`,
          holderKind: ItemHolderKind.Character,
          holder: Suite.LysandraName,
        };
      });

      const batchTwoDecisions = batchTwoIds.map((factId) => {
        if (factId === named.frostVoid) {
          return {
            factId,
            action: Suite.ActionMigrate,
            name: Suite.CoinsItemName,
            quantityText: Suite.CoinsFrostQty,
            description: Suite.CoinsFrostDesc,
            holderKind: ItemHolderKind.Storage,
            holder: Suite.FrostSurnameAlias,
            container: Suite.VoidContainer,
          };
        }
        if (factId === named.spatialLedgers) {
          return {
            factId,
            action: Suite.ActionMigrate,
            name: Suite.LedgersItemName,
            holderKind: ItemHolderKind.Storage,
            holder: Suite.FrostName,
            container: Suite.SpatialContainer,
          };
        }
        if (factId === named.lysandraPouch) {
          return {
            factId,
            action: Suite.ActionMigrate,
            name: Suite.CoinsItemName,
            quantityText: Suite.CoinsLysandraQty,
            holderKind: ItemHolderKind.Character,
            holder: Suite.LysandraName,
          };
        }
        if (factId === named.morwenShare) {
          return {
            factId,
            action: Suite.ActionMigrate,
            name: Suite.CoinsItemName,
            quantityText: Suite.CoinsMorwenQty,
            holderKind: ItemHolderKind.Character,
            holder: Suite.MorwenName,
          };
        }
        if (factId === named.frostSignet) {
          return {
            factId,
            action: Suite.ActionMigrate,
            name: Suite.SignetItemName,
            holderKind: ItemHolderKind.Character,
            holder: Suite.FrostSurnameAlias,
          };
        }
        if (factId === named.ledgerClue) {
          return {
            factId,
            action: Suite.ActionKeepInScribe,
            reason: Suite.KeepClueReason,
          };
        }
        return {
          factId,
          action: Suite.ActionMigrate,
          name: `${Suite.FillerItemPrefix}${factId}`,
          holderKind: ItemHolderKind.Character,
          holder: Suite.MorwenName,
        };
      });

      const relBatchOnePairs = fixture.relationIdsByPair
        .slice(Suite.Zero, WorldStateMigrationService.Settings.RelationPairBatchSize)
        .map((pairInfo) => {
          if (pairInfo.pairKey === Suite.PairKeyOne) {
            return {
              pairKey: pairInfo.pairKey,
              stance: Suite.MergedStance,
              stanceSourceFactIds: [
                pairInfo.factIds[Suite.Zero],
                pairInfo.factIds[Suite.One],
                pairInfo.factIds[Suite.Two],
                pairInfo.factIds[Suite.Five],
              ],
              pacts: [
                {
                  summary: Suite.PactBreakNoose,
                  sourceFactIds: [fixture.pinnedPactFactId],
                },
                {
                  summary: Suite.PactSplitSilver,
                  sourceFactIds: [pairInfo.factIds[Suite.Four]],
                },
              ],
              keepInScribe: [
                {
                  factId: fixture.hiddenSecretFactId,
                  reason: Suite.KeepHiddenFeelingReason,
                },
              ],
            };
          }
          return {
            pairKey: pairInfo.pairKey,
            stance: `${Suite.PairStancePrefix}${pairInfo.pairKey}`,
            stanceSourceFactIds: pairInfo.factIds,
            pacts: [],
            keepInScribe: [],
          };
        });

      const relBatchTwoPairs = fixture.relationIdsByPair
        .slice(WorldStateMigrationService.Settings.RelationPairBatchSize)
        .map((pairInfo) => ({
          pairKey: pairInfo.pairKey,
          stance: `${Suite.PairStancePrefix}${pairInfo.pairKey}`,
          stanceSourceFactIds: pairInfo.factIds,
          pacts: [],
          keepInScribe: [],
        }));

      const { client, calls } = createScriptedClient([
        JSON.stringify({ decisions: batchOneDecisions, warnings: [Suite.TestWarning] }),
        JSON.stringify({ decisions: batchTwoDecisions, warnings: [] }),
        JSON.stringify({ pairs: relBatchOnePairs, warnings: [] }),
        JSON.stringify({ pairs: relBatchTwoPairs, warnings: [] }),
      ]);

      const progressEvents = [];
      const baseScribeService = new ScribeService({ store: fixture.store });
      const pinnedIds = new Set([named.hiddenPin, fixture.pinnedPactFactId]);
      const scribeService = {
        /**
         * @param {string} campaignId
         * @returns {object}
         */
        loadState(campaignId) {
          const loaded = baseScribeService.loadState(campaignId);
          return {
            ...loaded,
            state: {
              ...loaded.state,
              facts: loaded.state.facts.map((fact) =>
                pinnedIds.has(fact.id) ? Object.freeze({ ...fact, pinned: true }) : fact,
              ),
            },
          };
        },
        /**
         * @param {string} campaignId
         * @returns {ReadonlyArray<object>}
         */
        listAllCharacters(campaignId) {
          return baseScribeService.listAllCharacters(campaignId);
        },
      };
      const migrationService = new WorldStateMigrationService({
        store: fixture.store,
        client,
        scribeService,
      });

      const counts = migrationService.countLegacyFacts(fixture.campaign.id);
      assert.equal(counts.belongingCount, Suite.Thirty);
      assert.equal(counts.relationCount, Suite.FiftyEight - Suite.Thirty + Suite.One);

      const preview = await migrationService.preview(fixture.campaign.id, {
        onProgress: (event) => {
          progressEvents.push(event);
        },
      });

      assert.equal(calls.length, Suite.Four);
      for (const call of calls) {
        assert.equal(call.maxTokens, Suite.ExpectedMaxTokens);
        assert.equal(call.maxReasoningHeadroom, Suite.ExpectedReasoningHeadroom);
        assert.equal(call.stage, SpendStage.Scribe);
        assert.equal(call.logContext.action, ReplyLogAction.WorldStateMigration);
        const promptText = call.messages.map((message) => message.content).join(Suite.Newline);
        assert.equal(promptText.includes(Suite.UserTranscriptMarker), false);
        assert.equal(promptText.includes(Suite.AssistantTranscriptMarker), false);
        assert.equal(promptText.includes(`${Suite.RosterSubjectPrefix}${Suite.LysandraName}`), false);
        assert.equal(promptText.includes(`${Suite.RosterSubjectPrefix}${Suite.FrostName}`), false);
        assert.equal(promptText.includes(`${Suite.RosterSubjectPrefix}${Suite.GarrowName}`), false);
        assert.equal(promptText.includes(`${Suite.RosterCastPrefix}${Suite.FrostName}`), true);
        assert.equal(promptText.includes(`${Suite.RosterNpcPrefix}${Suite.GarrowName}`), true);
        assert.equal(promptText.includes(`${Suite.RosterSubjectPrefix}${Suite.RegistrySubjectLabel}`), true);
      }

      const voidItem = preview.items.find((item) => item.sourceFactIds.includes(named.frostVoid));
      assert.equal(voidItem.holderKind, ItemHolderKind.Storage);
      assert.equal(
        voidItem.holderRef,
        `${EntityRefKind.Character}${Suite.Colon}${fixture.characters.frost.id}${Suite.VoidRefSuffix}`,
      );
      assert.equal(voidItem.holderLabel, `${Suite.FrostName}${Suite.VoidLabelSuffix}`);

      const spatialItem = preview.items.find((item) => item.sourceFactIds.includes(named.spatialLedgers));
      assert.equal(spatialItem.holderKind, ItemHolderKind.Storage);
      assert.equal(
        spatialItem.holderRef,
        `${EntityRefKind.Character}${Suite.Colon}${fixture.characters.frost.id}${Suite.SpatialRefSuffix}`,
      );

      const vaultItem = preview.items.find((item) => item.sourceFactIds.includes(named.summerVault));
      assert.equal(vaultItem.holderKind, ItemHolderKind.Place);
      assert.equal(vaultItem.holderRef, Suite.SummerVaultSlug);

      const signetItem = preview.items.find((item) => item.sourceFactIds.includes(named.frostSignet));
      assert.equal(signetItem.holderKind, ItemHolderKind.Character);
      assert.equal(signetItem.holderRef, fixture.characters.frost.id);
      assert.equal(signetItem.holderLabel, Suite.FrostName);

      const hiddenPinItem = preview.items.find((item) => item.sourceFactIds.includes(named.hiddenPin));
      assert.equal(hiddenPinItem.visibility, WorldStateVisibility.Hidden);
      assert.equal(hiddenPinItem.pinned, true);
      assert.equal(hiddenPinItem.knowers.length, Suite.One);
      assert.equal(hiddenPinItem.knowers[Suite.Zero].knowerKind, EntityRefKind.Character);
      assert.equal(hiddenPinItem.knowers[Suite.Zero].knowerRef, fixture.characters.frost.id);
      assert.notEqual(hiddenPinItem.knowers[Suite.Zero].knowerRef, fixture.frostSubjectId);

      assert.equal(preview.flaggedDuplicates.length, Suite.Two);
      const silverDuplicate = preview.flaggedDuplicates.find((dup) => dup.factId === named.washStand);
      assert.deepEqual(silverDuplicate.supersededBy, [named.frostVoid, named.lysandraPouch, named.morwenShare]);
      const signetDuplicate = preview.flaggedDuplicates.find((dup) => dup.factId === named.garrowSignet);
      assert.deepEqual(signetDuplicate.supersededBy, [named.frostSignet]);

      const lysFrostRel = preview.relationships.find(
        (rel) => rel.fromRef === fixture.characters.lysandra.id && rel.toRef === fixture.characters.frost.id,
      );
      assert.equal(lysFrostRel.visibility, WorldStateVisibility.Public);
      assert.deepEqual(lysFrostRel.knowers, []);

      const frostLysRel = preview.relationships.find(
        (rel) => rel.fromRef === fixture.characters.frost.id && rel.toRef === fixture.characters.lysandra.id,
      );
      assert.equal(frostLysRel.visibility, WorldStateVisibility.Hidden);
      assert.equal(frostLysRel.knowers.some((knower) => knower.knowerKind === EntityRefKind.Character && knower.knowerRef === fixture.characters.frost.id), true);

      const pinnedPact = preview.pacts.find((pact) => pact.summary === Suite.PactBreakNoose);
      assert.equal(pinnedPact.pinned, true);
      assert.equal(pinnedPact.visibility, WorldStateVisibility.Public);

      const keptIds = preview.keptInScribe.map((entry) => entry.factId);
      assert.equal(keptIds.includes(named.armorNickname), true);
      assert.equal(keptIds.includes(named.ledgerClue), true);
      assert.equal(keptIds.includes(fixture.hiddenSecretFactId), true);
      assert.equal(keptIds.includes(fixture.unresolvableRelationFactId), true);
      assert.equal(keptIds.length, Suite.Four);

      for (const keptId of keptIds) {
        assert.equal(preview.retiredFactIds.includes(keptId), false);
      }
      assert.equal(preview.retiredFactIds.includes(named.washStand), true);
      assert.equal(preview.retiredFactIds.includes(named.garrowSignet), true);
      assert.equal(preview.retiredFactIds.length + preview.keptInScribe.length, counts.total);

      assert.equal(preview.retiredFactDetails.length, preview.retiredFactIds.length);
      const washStandDetail = preview.retiredFactDetails.find((detail) => detail.factId === named.washStand);
      assert.equal(washStandDetail.category, Suite.BelongingCategory);
      assert.equal(washStandDetail.subjectLabel, Suite.LysandraName);
      assert.equal(washStandDetail.text, Suite.BelongingWashStandText);

      assert.equal(progressEvents.length, Suite.Eight);
      assert.deepEqual(progressEvents[Suite.Zero], {
        phase: Suite.PhaseBelongings,
        batchIndex: Suite.One,
        totalBatches: Suite.Two,
        processedFacts: Suite.Zero,
        totalFacts: Suite.FiftyEight,
        label: Suite.AnalyzingBelongingsBatchOne,
      });
      assert.deepEqual(progressEvents[Suite.One], {
        phase: Suite.PhaseBelongings,
        batchIndex: Suite.One,
        totalBatches: Suite.Two,
        processedFacts: WorldStateMigrationService.Settings.BelongingBatchSize,
        totalFacts: Suite.FiftyEight,
        label: Suite.CompletedBelongingsBatchOne,
      });
      assert.deepEqual(progressEvents[progressEvents.length - Suite.One], {
        phase: Suite.PhaseRelations,
        batchIndex: Suite.Two,
        totalBatches: Suite.Two,
        processedFacts: Suite.FiftyEight,
        totalFacts: Suite.FiftyEight,
        label: Suite.CompletedRelationsBatchTwo,
      });
    } finally {
      fixture.store.close();
    }
  });

  it('guards empty sourceFactIds against [].every() hidden bug and enforces 100% coverage fallback on omitted/duplicate/out-of-batch items', async () => {
    const fixture = createMigrationFixture({ includeLegacyFacts: true });
    try {
      const belongingWithIssues = JSON.stringify({
        decisions: [
          {
            factId: fixture.factIds.washStand,
            action: Suite.ActionMigrate,
            name: Suite.CoinsItemName,
            holderKind: ItemHolderKind.Character,
            holder: Suite.LysandraName,
          },
          {
            factId: fixture.factIds.washStand,
            action: Suite.ActionKeepInScribe,
            reason: Suite.KeepClueReason,
          },
          {
            factId: Suite.BogusFactId,
            action: Suite.ActionKeepInScribe,
            reason: Suite.KeepClueReason,
          },
          {
            factId: fixture.factIds.lysandraPouch,
            action: Suite.ActionMigrate,
            name: Suite.CoinsItemName,
            holderKind: ItemHolderKind.Storage,
            holder: Suite.FrostName,
            container: Suite.LongContainerChar.repeat(Suite.LongContainerRepeat),
          },
        ],
        warnings: [],
      });

      const relationWithEmptySources = JSON.stringify({
        pairs: [
          {
            pairKey: Suite.PairKeyOne,
            stance: Suite.MergedStance,
            stanceSourceFactIds: [],
            pacts: [],
            keepInScribe: [],
          },
          {
            pairKey: Suite.PairKeyBogus,
            stance: Suite.MergedStance,
            stanceSourceFactIds: [],
            pacts: [],
            keepInScribe: [],
          },
        ],
        warnings: [],
      });

      const { client, calls } = createScriptedClient([
        belongingWithIssues,
        belongingWithIssues,
        relationWithEmptySources,
        relationWithEmptySources,
      ]);
      const scribeService = new ScribeService({ store: fixture.store });
      const migrationService = new WorldStateMigrationService({
        store: fixture.store,
        client,
        scribeService,
      });

      const preview = await migrationService.preview(fixture.campaign.id);
      assert.equal(calls.length, Suite.Four);
      assert.equal(calls[Suite.One].logContext.action, ReplyLogAction.WorldStateMigrationRepair);
      assert.equal(calls[Suite.Three].logContext.action, ReplyLogAction.WorldStateMigrationRepair);

      assert.equal(preview.items.length, Suite.One);
      assert.equal(preview.items[Suite.Zero].sourceFactIds[Suite.Zero], fixture.factIds.washStand);

      const omittedKept = preview.keptInScribe.find((entry) => entry.factId === fixture.factIds.frostVoid);
      assert.equal(omittedKept.reason, Suite.NotClassifiedReason);
      const malformedKept = preview.keptInScribe.find((entry) => entry.factId === fixture.factIds.lysandraPouch);
      assert.equal(malformedKept.reason, Suite.NotClassifiedReason);

      assert.equal(preview.relationships.length, Suite.One);
      assert.equal(preview.relationships[Suite.Zero].visibility, WorldStateVisibility.Public);
      assert.deepEqual(preview.relationships[Suite.Zero].knowers, []);
      assert.equal(preview.relationships[Suite.Zero].pinned, false);

      assert.equal(preview.retiredFactIds.includes(fixture.factIds.frostVoid), false);
      assert.equal(preview.retiredFactIds.includes(fixture.factIds.lysandraPouch), false);
      assert.equal(preview.retiredFactIds.includes(fixture.factIds.relations[Suite.Zero]), false);
      assert.equal(preview.retiredFactIds.includes(fixture.factIds.relations[Suite.One]), false);
      assert.equal(preview.warnings.length >= Suite.Five, true);
    } finally {
      fixture.store.close();
    }
  });

  it('repairs Batch 2 without re-running Batch 1 and surfaces explicit truncation, skippedBudget, and post-repair JSON errors', async () => {
    const multiFixture = createMigrationFixture({
      includeLegacyFacts: true,
      extraBelongingCount: Suite.Sixteen - Suite.Three,
    });
    try {
      const batchOneDecisions = multiFixture.factIds.allBelongings
        .slice(Suite.Zero, WorldStateMigrationService.Settings.BelongingBatchSize)
        .map((factId) => ({
          factId,
          action: Suite.ActionKeepInScribe,
          reason: Suite.KeepClueReason,
        }));
      const batchTwoDecisions = multiFixture.factIds.allBelongings
        .slice(WorldStateMigrationService.Settings.BelongingBatchSize)
        .map((factId) => ({
          factId,
          action: Suite.ActionKeepInScribe,
          reason: Suite.KeepClueReason,
        }));
      const relPairs = [
        {
          pairKey: Suite.PairKeyOne,
          stance: Suite.MergedStance,
          stanceSourceFactIds: multiFixture.factIds.relations,
          pacts: [],
          keepInScribe: [],
        },
      ];

      const { client, calls } = createScriptedClient([
        JSON.stringify({ decisions: batchOneDecisions, warnings: [] }),
        Suite.GarbledReply,
        JSON.stringify({ decisions: batchTwoDecisions, warnings: [] }),
        JSON.stringify({ pairs: relPairs, warnings: [] }),
      ]);
      const scribeService = new ScribeService({ store: multiFixture.store });
      const migrationService = new WorldStateMigrationService({
        store: multiFixture.store,
        client,
        scribeService,
      });

      const preview = await migrationService.preview(multiFixture.campaign.id);
      assert.equal(calls.length, Suite.Four);
      assert.equal(calls[Suite.Zero].logContext.action, ReplyLogAction.WorldStateMigration);
      assert.equal(calls[Suite.One].logContext.action, ReplyLogAction.WorldStateMigration);
      assert.equal(calls[Suite.Two].logContext.action, ReplyLogAction.WorldStateMigrationRepair);
      assert.equal(calls[Suite.Three].logContext.action, ReplyLogAction.WorldStateMigration);
      assert.equal(preview.keptInScribe.length, Suite.Sixteen);
    } finally {
      multiFixture.store.close();
    }

    const errorFixture = createMigrationFixture({ includeLegacyFacts: true });
    try {
      const scribeService = new ScribeService({ store: errorFixture.store });

      const truncatedClient = createScriptedClient([{ text: Suite.EmptyText, truncated: true }]).client;
      const truncatedService = new WorldStateMigrationService({
        store: errorFixture.store,
        client: truncatedClient,
        scribeService,
      });
      await assert.rejects(
        () => truncatedService.preview(errorFixture.campaign.id),
        (error) => {
          assert.equal(error instanceof RangeError, true);
          assert.equal(error.message, Suite.ExpectedTruncatedError);
          assert.equal(error.message.includes(Suite.InvalidJsonSnippet), false);
          return true;
        },
      );

      const repairTruncatedClient = createScriptedClient([
        Suite.GarbledReply,
        { text: Suite.EmptyText, truncated: true },
      ]).client;
      const repairTruncatedService = new WorldStateMigrationService({
        store: errorFixture.store,
        client: repairTruncatedClient,
        scribeService,
      });
      await assert.rejects(
        () => repairTruncatedService.preview(errorFixture.campaign.id),
        (error) => {
          assert.equal(error instanceof RangeError, true);
          assert.equal(error.message, Suite.ExpectedRepairTruncatedError);
          return true;
        },
      );

      const postRepairInvalidClient = createScriptedClient([Suite.GarbledReply, Suite.GarbledReply]).client;
      const postRepairInvalidService = new WorldStateMigrationService({
        store: errorFixture.store,
        client: postRepairInvalidClient,
        scribeService,
      });
      await assert.rejects(
        () => postRepairInvalidService.preview(errorFixture.campaign.id),
        (error) => {
          assert.equal(error.message, Suite.ExpectedInvalidAfterRepairError);
          return true;
        },
      );

      const tightBudgetCatalog = {
        /**
         * @returns {number}
         */
        contextLength() {
          return Suite.TightRepairContext;
        },
      };
      const budgetClient = createScriptedClient([Suite.GarbledReply]).client;
      const budgetService = new WorldStateMigrationService({
        store: errorFixture.store,
        client: budgetClient,
        scribeService,
        modelCatalog: tightBudgetCatalog,
      });
      await assert.rejects(
        () => budgetService.preview(errorFixture.campaign.id),
        (error) => {
          assert.equal(error.message, Suite.ExpectedRepairBudgetError);
          return true;
        },
      );
    } finally {
      errorFixture.store.close();
    }
  });

  it('aborts cleanly between batches when AbortController fires during onProgress', async () => {
    const fixture = createMigrationFixture({
      includeLegacyFacts: true,
      extraBelongingCount: Suite.Sixteen - Suite.Three,
    });
    try {
      const controller = new AbortController();
      const batchOneDecisions = fixture.factIds.allBelongings
        .slice(Suite.Zero, WorldStateMigrationService.Settings.BelongingBatchSize)
        .map((factId) => ({
          factId,
          action: Suite.ActionKeepInScribe,
          reason: Suite.KeepClueReason,
        }));
      const { client, calls } = createScriptedClient([
        JSON.stringify({ decisions: batchOneDecisions, warnings: [] }),
        JSON.stringify({ decisions: [], warnings: [] }),
      ]);
      const scribeService = new ScribeService({ store: fixture.store });
      const migrationService = new WorldStateMigrationService({
        store: fixture.store,
        client,
        scribeService,
      });

      await assert.rejects(
        () =>
          migrationService.preview(fixture.campaign.id, {
            signal: controller.signal,
            onProgress: (progress) => {
              if (progress.processedFacts > Suite.Zero) {
                controller.abort();
              }
            },
          }),
        (error) => AbortError.is(error),
      );
      assert.equal(calls.length, Suite.One);
      assert.equal(fixture.store.worldState.hasAnyRecords(fixture.campaign.id), false);
    } finally {
      fixture.store.close();
    }
  });

  it('drops unbacked stance and pact on an all-hidden pair after FormatRepair without leaking secrets, aborts on final batch completion progress, and routes overlong targetText to keptInScribe', async () => {
    const hiddenFixture = createMigrationFixture({ includeLegacyFacts: false });
    try {
      const log = ScribeLogCore.create();
      const order = [
        { id: hiddenFixture.userTurn.id, position: hiddenFixture.userTurn.seq },
        { id: hiddenFixture.assistantTurn.id, position: hiddenFixture.assistantTurn.seq },
      ];
      let state = ScribeReplay.run(log, order);
      const lysSub = ScribeLogCore.syncCharacterSubject(log, state, {
        name: Suite.LysandraName,
        kind: Suite.CharacterKind,
      });
      state = ScribeReplay.run(log, order);
      const frostSub = ScribeLogCore.syncCharacterSubject(log, state, {
        name: Suite.FrostName,
        kind: Suite.CharacterKind,
      });
      state = ScribeReplay.run(log, order);
      hiddenFixture.store.updateCharacter(hiddenFixture.campaign.id, hiddenFixture.lysandra.id, {
        scribeSubjectId: lysSub.subjectId,
      });
      hiddenFixture.store.updateCharacter(hiddenFixture.campaign.id, hiddenFixture.frost.id, {
        scribeSubjectId: frostSub.subjectId,
      });

      ScribeLogCore.rule(log, state, {
        type: ScribeLogCore.Ruling.AddFact,
        subject: frostSub.subjectId,
        category: Suite.RelationCategory,
        target: lysSub.subjectId,
        text: Suite.HiddenPairFactOne,
        hidden: true,
        cite: null,
        position: Suite.Zero,
      });
      state = ScribeReplay.run(log, order);
      ScribeLogCore.rule(log, state, {
        type: ScribeLogCore.Ruling.AddFact,
        subject: frostSub.subjectId,
        category: Suite.RelationCategory,
        target: lysSub.subjectId,
        text: Suite.HiddenPairFactTwo,
        hidden: true,
        cite: null,
        position: Suite.Zero,
      });
      state = ScribeReplay.run(log, order);

      const hiddenFactOne = state.facts.find((fact) => fact.text === Suite.HiddenPairFactOne).id;
      const hiddenFactTwo = state.facts.find((fact) => fact.text === Suite.HiddenPairFactTwo).id;

      hiddenFixture.store.saveScribeBook(hiddenFixture.campaign.id, {
        bookJson: JSON.stringify(log),
        lastTurnSeq: hiddenFixture.assistantTurn.seq,
        dirty: false,
      });

      const unbackedHiddenPairReply = JSON.stringify({
        pairs: [
          {
            pairKey: Suite.PairKeyOne,
            stance: Suite.UnbackedSecretStance,
            stanceSourceFactIds: [],
            pacts: [
              {
                summary: Suite.UnbackedSecretPact,
                sourceFactIds: [],
              },
            ],
            keepInScribe: [
              { factId: hiddenFactOne, reason: Suite.KeepAllPairReason },
              { factId: hiddenFactTwo, reason: Suite.KeepAllPairReason },
            ],
          },
        ],
        warnings: [],
      });

      const { client, calls } = createScriptedClient([
        unbackedHiddenPairReply,
        unbackedHiddenPairReply,
      ]);
      const scribeService = new ScribeService({ store: hiddenFixture.store });
      const migrationService = new WorldStateMigrationService({
        store: hiddenFixture.store,
        client,
        scribeService,
      });

      const preview = await migrationService.preview(hiddenFixture.campaign.id);
      assert.equal(calls.length, Suite.Two);
      assert.equal(calls[Suite.One].logContext.action, ReplyLogAction.WorldStateMigrationRepair);
      assert.equal(preview.relationships.length, Suite.Zero);
      assert.equal(preview.pacts.length, Suite.Zero);
      assert.equal(preview.retiredFactIds.length, Suite.Zero);
      assert.equal(preview.keptInScribe.length, Suite.Two);
      assert.equal(preview.warnings.some((entry) => entry.includes(Suite.DroppedStanceWarningSnippet)), true);
      assert.equal(preview.warnings.some((entry) => entry.includes(Suite.DroppedPactWarningSnippet)), true);
    } finally {
      hiddenFixture.store.close();
    }

    const finalAbortFixture = createMigrationFixture({ includeLegacyFacts: true });
    try {
      const controller = new AbortController();
      const belongingDecisions = finalAbortFixture.factIds.allBelongings.map((factId) => ({
        factId,
        action: Suite.ActionKeepInScribe,
        reason: Suite.KeepClueReason,
      }));
      const relationPairs = [
        {
          pairKey: Suite.PairKeyOne,
          stance: Suite.MergedStance,
          stanceSourceFactIds: finalAbortFixture.factIds.relations,
          pacts: [],
          keepInScribe: [],
        },
      ];
      const { client } = createScriptedClient([
        JSON.stringify({ decisions: belongingDecisions, warnings: [] }),
        JSON.stringify({ pairs: relationPairs, warnings: [] }),
      ]);
      const scribeService = new ScribeService({ store: finalAbortFixture.store });
      const migrationService = new WorldStateMigrationService({
        store: finalAbortFixture.store,
        client,
        scribeService,
      });

      await assert.rejects(
        () =>
          migrationService.preview(finalAbortFixture.campaign.id, {
            signal: controller.signal,
            onProgress: (progress) => {
              if (progress.processedFacts === progress.totalFacts) {
                controller.abort();
              }
            },
          }),
        (error) => AbortError.is(error),
      );
    } finally {
      finalAbortFixture.store.close();
    }

    const overlongFixture = createMigrationFixture({ includeLegacyFacts: false });
    try {
      const log = ScribeLogCore.create();
      const order = [
        { id: overlongFixture.userTurn.id, position: overlongFixture.userTurn.seq },
        { id: overlongFixture.assistantTurn.id, position: overlongFixture.assistantTurn.seq },
      ];
      let state = ScribeReplay.run(log, order);
      const lysSub = ScribeLogCore.syncCharacterSubject(log, state, {
        name: Suite.LysandraName,
        kind: Suite.CharacterKind,
      });
      state = ScribeReplay.run(log, order);
      overlongFixture.store.updateCharacter(overlongFixture.campaign.id, overlongFixture.lysandra.id, {
        scribeSubjectId: lysSub.subjectId,
      });

      const overlongFactId = `${ScribeLogCore.Settings.FactPrefix}${log.nextFact}`;
      log.nextFact += Suite.One;
      ScribeLogCore.fileBatch(log, [
        {
          type: ScribeLogCore.Ruling.AddFact,
          subject: lysSub.subjectId,
          category: Suite.RelationCategory,
          target: null,
          targetText: Suite.LongContainerChar.repeat(Suite.OverlongTargetRepeat),
          text: Suite.RelationOverlongTargetText,
          hidden: false,
          cite: null,
          position: Suite.Zero,
          fact: overlongFactId,
        },
      ]);
      overlongFixture.store.saveScribeBook(overlongFixture.campaign.id, {
        bookJson: JSON.stringify(log),
        lastTurnSeq: overlongFixture.assistantTurn.seq,
        dirty: false,
      });

      const { client, calls } = createScriptedClient([]);
      const scribeService = new ScribeService({ store: overlongFixture.store });
      const migrationService = new WorldStateMigrationService({
        store: overlongFixture.store,
        client,
        scribeService,
      });

      const preview = await migrationService.preview(overlongFixture.campaign.id);
      assert.equal(calls.length, Suite.Zero);
      assert.equal(preview.relationships.length, Suite.Zero);
      assert.equal(preview.retiredFactIds.length, Suite.Zero);
      assert.equal(preview.keptInScribe.length, Suite.One);
      assert.equal(preview.keptInScribe[Suite.Zero].factId, overlongFactId);
      assert.equal(preview.warnings.some((entry) => entry.includes(Suite.UnresolvableWarningSnippet)), true);

      const applied = migrationService.apply(overlongFixture.campaign.id, {
        items: preview.items,
        relationships: preview.relationships,
        pacts: preview.pacts,
        retiredFactIds: preview.retiredFactIds,
      });
      assert.equal(applied.retiredFactCount, Suite.Zero);
    } finally {
      overlongFixture.store.close();
    }
  });

  it('apply retires 30+ legacy facts in one ScribeReplay.run pass, advances world_state_last_turn_seq, clears snapshots, and dismiss advances watermark', () => {
    const fixture = createFinallyUnsealedFixture();
    try {
      fixture.store.worldState.applyStructuredDeltas(fixture.campaign.id, {
        deltas: [
          {
            type: WorldStateStore.DeltaType.ItemAdd,
            name: Suite.SealItemName,
            holder: Suite.AtticPlaceHolderInput,
          },
        ],
        snapshotTurnId: fixture.store.listTurns(fixture.campaign.id, { limit: Suite.Ten }).items[Suite.Zero].id,
      });
      const existingItems = fixture.store.worldState.listItems(fixture.campaign.id).items;
      fixture.store.worldState.deleteItem(fixture.campaign.id, existingItems[Suite.Zero].id);

      const scribeService = new ScribeService({ store: fixture.store });
      const migrationService = new WorldStateMigrationService({
        store: fixture.store,
        scribeService,
      });

      assert.throws(
        () =>
          migrationService.apply(fixture.campaign.id, {
            items: [],
            relationships: [],
            pacts: [],
            retiredFactIds: [Suite.BogusFactId],
          }),
        RangeError,
      );
      assert.equal(fixture.store.getCampaign(fixture.campaign.id).worldStateMigratedAt, null);

      const logBefore = JSON.parse(fixture.store.getScribeBook(fixture.campaign.id).bookJson);
      const retireIds = [
        ...fixture.belongingIds,
        ...fixture.relationIdsByPair[Suite.Zero].factIds.slice(Suite.Zero, Suite.Four),
      ];
      assert.equal(retireIds.length > Suite.Thirty, true);

      const maxTurnSeq = fixture.store.getMaxTurnSeq(fixture.campaign.id);
      assert.equal(fixture.store.getCampaign(fixture.campaign.id).worldStateLastTurnSeq, Suite.Zero);
      const beforeSeq = fixture.store.getLocalChangeSeq();

      const replaySpy = mock.method(ScribeReplay.Inputs, Suite.SetMethodName);
      let applied;
      try {
        applied = migrationService.apply(fixture.campaign.id, {
          items: [
            {
              name: Suite.CoinsItemName,
              quantityText: Suite.CoinsLysandraQty,
              description: Suite.CoinsLysandraDesc,
              holderKind: ItemHolderKind.Character,
              holderRef: fixture.characters.lysandra.id,
              holderLabel: Suite.LysandraName,
              visibility: WorldStateVisibility.Public,
              knowers: [],
              pinned: false,
            },
            {
              name: Suite.CoinsItemName,
              quantityText: Suite.CoinsFrostQty,
              description: Suite.CoinsFrostDesc,
              holder: Suite.FrostVoidHolderInput,
              visibility: WorldStateVisibility.Public,
              knowers: [],
              pinned: false,
            },
          ],
          relationships: [
            {
              from: Suite.LysandraName,
              to: Suite.FrostSurnameAlias,
              stance: Suite.MergedStance,
              visibility: WorldStateVisibility.Public,
              knowers: [],
              pinned: false,
            },
          ],
          pacts: [
            {
              from: Suite.LysandraName,
              to: Suite.FrostSurnameAlias,
              summary: Suite.PactSplitSilver,
              visibility: WorldStateVisibility.Hidden,
              knowers: [Suite.LysandraName, Suite.FrostSurnameAlias],
              pinned: true,
            },
          ],
          retiredFactIds: retireIds,
        });
      } finally {
        replaySpy.mock.restore();
      }

      assert.equal(replaySpy.mock.callCount(), Suite.Two);
      assert.equal(applied.itemsCreated, Suite.Two);
      assert.equal(applied.relationshipsUpserted, Suite.One);
      assert.equal(applied.pactsCreated, Suite.One);
      assert.equal(applied.retiredFactCount, retireIds.length);
      assert.equal(fixture.store.getLocalChangeSeq() > beforeSeq, true);

      const logAfter = JSON.parse(fixture.store.getScribeBook(fixture.campaign.id).bookJson);
      assert.equal(logAfter.entries.length, logBefore.entries.length + Suite.One);
      assert.equal(logAfter.entries[logAfter.entries.length - Suite.One].operations.length, retireIds.length);

      const updatedCampaign = fixture.store.getCampaign(fixture.campaign.id);
      assert.notEqual(updatedCampaign.worldStateMigratedAt, null);
      assert.equal(updatedCampaign.worldStateLastTurnSeq, maxTurnSeq);

      const storedItems = fixture.store.worldState.listItems(fixture.campaign.id).items;
      const storedVoidItem = storedItems.find((item) => item.holderKind === ItemHolderKind.Storage);
      assert.equal(
        storedVoidItem.holderRef,
        `${EntityRefKind.Character}${Suite.Colon}${fixture.characters.frost.id}${Suite.VoidRefSuffix}`,
      );
      const storedRel = fixture.store.worldState.listRelationships(fixture.campaign.id).relationships[Suite.Zero];
      assert.equal(storedRel.toKind, EntityRefKind.Character);
      assert.equal(storedRel.toRef, fixture.characters.frost.id);
      const storedPact = fixture.store.worldState.listPacts(fixture.campaign.id).pacts[Suite.Zero];
      assert.equal(
        storedPact.knowers.some((knower) => knower.knowerKind === EntityRefKind.Character && knower.knowerRef === fixture.characters.frost.id),
        true,
      );

      const reloaded = scribeService.loadState(fixture.campaign.id);
      for (const retiredId of retireIds) {
        const retiredFact = reloaded.state.facts.find((fact) => fact.id === retiredId);
        assert.equal(retiredFact.status, ScribeReplay.Status.Ended);
      }

      fixture.store.deleteLastAssistantTurn(fixture.campaign.id);
      assert.equal(fixture.store.worldState.listItems(fixture.campaign.id).items.length, Suite.Two);
      assert.equal(fixture.store.worldState.listRelationships(fixture.campaign.id).relationships.length, Suite.One);
      assert.equal(fixture.store.worldState.listPacts(fixture.campaign.id).pacts.length, Suite.One);
    } finally {
      fixture.store.close();
    }

    const dismissFixture = createMigrationFixture({ includeLegacyFacts: true });
    try {
      const scribeService = new ScribeService({ store: dismissFixture.store });
      const migrationService = new WorldStateMigrationService({
        store: dismissFixture.store,
        scribeService,
      });
      const countsBefore = migrationService.countLegacyFacts(dismissFixture.campaign.id);
      const maxTurnSeq = dismissFixture.store.getMaxTurnSeq(dismissFixture.campaign.id);
      assert.equal(dismissFixture.store.getCampaign(dismissFixture.campaign.id).worldStateLastTurnSeq, Suite.Zero);
      const result = migrationService.dismiss(dismissFixture.campaign.id);
      assert.equal(result.dismissed, true);
      const updated = dismissFixture.store.getCampaign(dismissFixture.campaign.id);
      assert.notEqual(updated.worldStateMigratedAt, null);
      assert.equal(updated.worldStateLastTurnSeq, maxTurnSeq);
      assert.deepEqual(migrationService.countLegacyFacts(dismissFixture.campaign.id), countsBefore);
    } finally {
      dismissFixture.store.close();
    }
  });

  it('StorySlice renders legacy facts pre-migration and suppresses them post-migration with zero double-printing', () => {
    const fixture = createMigrationFixture({ includeLegacyFacts: true });
    try {
      const scribeService = new ScribeService({ store: fixture.store });
      const loaded = scribeService.loadState(fixture.campaign.id);
      fixture.store.worldState.createItem(fixture.campaign.id, {
        name: Suite.CoinsItemName,
        quantityText: Suite.CoinsLysandraQty,
        description: Suite.CoinsLysandraDesc,
        holderKind: ItemHolderKind.Character,
        holderRef: fixture.lysandra.id,
        holderLabel: Suite.LysandraName,
      });
      fixture.store.worldState.upsertRelationship(fixture.campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: fixture.lysandra.id,
        fromLabel: Suite.LysandraName,
        toKind: EntityRefKind.Character,
        toRef: fixture.frost.id,
        toLabel: Suite.FrostName,
        stance: Suite.MergedStance,
      });
      fixture.store.worldState.createPact(fixture.campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: fixture.lysandra.id,
        fromLabel: Suite.LysandraName,
        toKind: EntityRefKind.Character,
        toRef: fixture.frost.id,
        toLabel: Suite.FrostName,
        summary: Suite.PactSplitSilver,
      });

      const budget = RequestBudget.create({
        contextLength: Suite.ContextLimit,
        replyReserve: Suite.ReplyReserve,
        charsPerToken: Suite.CharsPerToken,
      });
      const scene = {
        location: Suite.AtticLocation,
        day: Suite.One,
        timeLabel: Suite.TimeLabel,
        sceneType: SceneType.Private,
        situation: Suite.SituationText,
      };
      const presentSubjectIds = [fixture.lysandra.scribeSubjectId, fixture.frost.scribeSubjectId];

      const preMigrationSlice = StorySlice.build({
        state: loaded.state,
        viewer: { omniscient: true, subjectId: null },
        scene,
        presentSubjectIds,
        budget,
        suppressLegacyBelongingRelation: false,
      });
      assert.equal(preMigrationSlice.text.includes(Suite.StorySliceLegacyBelongingSnippet), true);
      assert.equal(preMigrationSlice.text.includes(Suite.StorySliceLegacyRelationSnippet), true);

      const selection = WorldStateSlice.select({
        store: fixture.store,
        campaignId: fixture.campaign.id,
        subjectRefs: [
          { kind: EntityRefKind.Character, ref: fixture.lysandra.id },
          { kind: EntityRefKind.Character, ref: fixture.frost.id },
        ],
        sceneLocation: Suite.AtticLocation,
        viewerRef: null,
      });

      const postMigrationSlice = StorySlice.build({
        state: loaded.state,
        viewer: { omniscient: true, subjectId: null },
        scene,
        presentSubjectIds,
        budget,
        worldStateSelection: selection,
        suppressLegacyBelongingRelation: true,
      });
      assert.equal(postMigrationSlice.text.includes(Suite.StorySliceLegacyBelongingSnippet), false);
      assert.equal(postMigrationSlice.text.includes(Suite.StorySliceLegacyRelationSnippet), false);
      assert.equal(postMigrationSlice.text.includes(Suite.StorySliceLegacyItemsSnippet), true);
      assert.equal(postMigrationSlice.text.includes(Suite.CoinsLysandraQty), true);
      assert.equal(postMigrationSlice.text.includes(Suite.StorySliceStructuredRelationsHeading), true);
      assert.equal(postMigrationSlice.text.includes(Suite.MergedStance), true);
      assert.equal(postMigrationSlice.text.includes(Suite.StorySliceStructuredPactsHeading), true);
      assert.equal(postMigrationSlice.text.includes(Suite.PactSplitSilver), true);
    } finally {
      fixture.store.close();
    }
  });

  it('WorldStateSlice paginates beyond 200 rows and filters visibility cleanly', () => {
    const fixture = createMigrationFixture({ includeLegacyFacts: false });
    try {
      for (let index = Suite.One; index <= Suite.OverPageSizeCount; index += Suite.One) {
        fixture.store.worldState.createItem(fixture.campaign.id, {
          name: `${Suite.PaginationItemPrefix}${index}`,
          quantityText: Suite.PaginationQty,
          holderKind: ItemHolderKind.Character,
          holderRef: fixture.lysandra.id,
          holderLabel: Suite.LysandraName,
        });
      }
      fixture.store.worldState.createItem(fixture.campaign.id, {
        name: Suite.HiddenItemName,
        description: Suite.HiddenItemDesc,
        holderKind: ItemHolderKind.Character,
        holderRef: fixture.frost.id,
        holderLabel: Suite.FrostName,
        visibility: WorldStateVisibility.Hidden,
      });

      const allSelection = WorldStateSlice.select({
        store: fixture.store,
        campaignId: fixture.campaign.id,
        subjectRefs: [
          { kind: EntityRefKind.Character, ref: fixture.lysandra.id },
          { kind: EntityRefKind.Character, ref: fixture.frost.id },
        ],
        viewerRef: null,
      });
      assert.equal(allSelection.items.length, Suite.OverPageSizeCount + Suite.One);

      const morwenSelection = WorldStateSlice.select({
        store: fixture.store,
        campaignId: fixture.campaign.id,
        subjectRefs: [
          { kind: EntityRefKind.Character, ref: fixture.lysandra.id },
          { kind: EntityRefKind.Character, ref: fixture.frost.id },
        ],
        viewerRef: { kind: EntityRefKind.Character, ref: fixture.morwen.id },
      });
      assert.equal(morwenSelection.items.length, Suite.OverPageSizeCount);
      assert.equal(morwenSelection.hiddenForViewer.items.length, Suite.One);
      assert.equal(morwenSelection.hiddenForViewer.items[Suite.Zero].name, Suite.HiddenItemName);
    } finally {
      fixture.store.close();
    }
  });

  it('rejects unknown and symbol keys with TypeError on WorldStateMigrationService, WorldStateSlice, and StorySlice', async () => {
    const fixture = createMigrationFixture({ includeLegacyFacts: false });
    const badSymbol = Symbol(Suite.SymbolDescription);
    try {
      const scribeService = new ScribeService({ store: fixture.store });
      assert.throws(
        () =>
          new WorldStateMigrationService({
            store: fixture.store,
            scribeService,
            [Suite.UnknownKeyName]: Suite.UnknownKeyValue,
          }),
        TypeError,
      );
      assert.throws(
        () =>
          new WorldStateMigrationService({
            store: fixture.store,
            scribeService,
            [badSymbol]: Suite.UnknownKeyValue,
          }),
        TypeError,
      );

      const migrationService = new WorldStateMigrationService({
        store: fixture.store,
        scribeService,
      });
      await assert.rejects(
        () => migrationService.preview(fixture.campaign.id, { [Suite.UnknownKeyName]: Suite.UnknownKeyValue }),
        TypeError,
      );
      assert.throws(
        () =>
          migrationService.apply(fixture.campaign.id, {
            items: [],
            relationships: [],
            pacts: [],
            retiredFactIds: [],
            [Suite.UnknownKeyName]: Suite.UnknownKeyValue,
          }),
        TypeError,
      );

      assert.throws(
        () =>
          WorldStateSlice.select({
            store: fixture.store,
            campaignId: fixture.campaign.id,
            [Suite.UnknownKeyName]: Suite.UnknownKeyValue,
          }),
        TypeError,
      );
      assert.throws(
        () =>
          WorldStateSlice.select({
            store: fixture.store,
            campaignId: fixture.campaign.id,
            [badSymbol]: Suite.UnknownKeyValue,
          }),
        TypeError,
      );
      assert.throws(
        () =>
          WorldStateSlice.formatForPrompt(
            { items: [], relationships: [], pacts: [] },
            { [Suite.UnknownKeyName]: Suite.UnknownKeyValue },
          ),
        TypeError,
      );

      const loaded = scribeService.loadState(fixture.campaign.id);
      const budget = RequestBudget.create({
        contextLength: Suite.ContextLimit,
        replyReserve: Suite.ReplyReserve,
        charsPerToken: Suite.CharsPerToken,
      });
      assert.throws(
        () =>
          StorySlice.build({
            state: loaded.state,
            viewer: { omniscient: true, subjectId: null },
            scene: null,
            budget,
            [Suite.UnknownKeyName]: Suite.UnknownKeyValue,
          }),
        TypeError,
      );
    } finally {
      fixture.store.close();
    }
  });
});
