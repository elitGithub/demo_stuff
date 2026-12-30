import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, describe, it } from 'node:test';
import { ReplyLogAction } from '../src/openrouter/ReplyLogAction.mjs';
import { ScribeCategory } from '../src/scribe/ScribeCategory.mjs';
import { ScribeLogCore } from '../src/scribe/ScribeLogCore.mjs';
import { ScribeReplay } from '../src/scribe/ScribeReplay.mjs';
import { ScribeService } from '../src/scribe/ScribeService.mjs';
import { ScribeWorldStateBridge } from '../src/scribe/ScribeWorldStateBridge.mjs';
import { WorldStateExtractorService } from '../src/scribe/WorldStateExtractorService.mjs';
import { WorldStateRoster } from '../src/scribe/WorldStateRoster.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { AvatarToken } from '../src/store/enums/AvatarToken.mjs';
import { CharacterTier } from '../src/store/enums/CharacterTier.mjs';
import { EncounterNpcPresence } from '../src/store/enums/EncounterNpcPresence.mjs';
import { EntityRefKind } from '../src/store/enums/EntityRefKind.mjs';
import { FlashbackMode } from '../src/store/enums/FlashbackMode.mjs';
import { ItemHolderKind } from '../src/store/enums/ItemHolderKind.mjs';
import { ItemStatus } from '../src/store/enums/ItemStatus.mjs';
import { PactStatus } from '../src/store/enums/PactStatus.mjs';
import { RelationshipFacetKind } from '../src/store/enums/RelationshipFacetKind.mjs';
import { RelationshipFacetStatus } from '../src/store/enums/RelationshipFacetStatus.mjs';
import { RelationshipFacetStrength } from '../src/store/enums/RelationshipFacetStrength.mjs';
import { RelationshipMilestoneWeight } from '../src/store/enums/RelationshipMilestoneWeight.mjs';
import { SceneType } from '../src/store/enums/SceneType.mjs';
import { SpeakerType } from '../src/store/enums/SpeakerType.mjs';
import { SpendStage } from '../src/store/enums/SpendStage.mjs';
import { TurnMode } from '../src/store/enums/TurnMode.mjs';
import { WorldStateVisibility } from '../src/store/enums/WorldStateVisibility.mjs';

const Suite = Object.freeze({
  TempPrefix: 'worlds-ws-extractor-test-',
  DbFile: 'ws-extractor.sqlite',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  Five: 5,
  LowReplyReserve: 1200,
  ExpectedMaxTokens: 4000,
  ExpectedReasoningHeadroom: 6000,
  TightRepairMarginTokens: 12,
  SmallPromptTokens: 20,
  SmallCompletionTokens: 10,
  SmallCostUsd: 0.001,
  MigratedTimestamp: '2026-12-18T10:00:00.000Z',
  Title: 'Extractor Bastion',
  Premise: 'A storm-lashed spire above the shipping lanes.',
  StyleNotes: 'Direct and grounded.',
  LocationHarbor: 'Harbor Pier',
  LocationVault: 'Summer-Home Vault',
  TimeMorning: 'Morning',
  PlayerSlug: 'frost',
  PlayerName: 'Frost Stormcrown',
  CompanionSlug: 'lysandra',
  CompanionName: 'Lysandra Vale',
  WitnessSlug: 'collette',
  WitnessName: 'Collette Ash',
  NpcHandle: 'dockmaster-vorn',
  NpcName: 'Dockmaster Vorn',
  NpcRole: 'Harbor ledger clerk',
  Models: Object.freeze({
    Scribe: 'test/scribe-extractor',
    BookPass: 'test/book-pass-auditor',
    Custom: 'custom/extractor-model',
    Blank: '',
  }),
  Items: Object.freeze({
    Lantern: 'Brass Storm Lantern',
    Silver: 'Replicated Silver',
    VoidContainer: 'void',
    VaultLedgers: 'Harbor Toll Ledgers',
    LedgerQty: '3 bound volumes',
    LedgerDesc: 'Sealed with red harbor wax',
    InitialSilverQty: '300 silver',
    SplitBranchOneQty: '150 silver',
    SplitBranchTwoQty: '150 silver',
    UpdatedDesc: 'Polished and filled with whale oil',
    RemovedReason: 'Shattered on the jetty stones',
    ConcealReason: 'Tucked under a false floorboard',
    PinnedRelic: 'Iron Signet Ring',
    ConsumedPotion: 'Vial of Tonic',
    ConsumedReason: 'Drunk before dawn',
    AuditCompass: 'Silver Tide-Compass',
    AuditCompassDesc: 'Engraved with northern bearings',
  }),
  Relationships: Object.freeze({
    InitialStance: 'Guards her plans warily around him.',
    UpdatedStance: 'Reluctantly trusts him with the harbor ledgers.',
    PinnedStance: 'Sworn blood-rival since childhood.',
    ConcealReason: 'Kept quiet during the council.',
    PublicTarget: 'public',
  }),
  Pacts: Object.freeze({
    InitialSummary: 'Share half of every salvage chest raised from the strait.',
    UpdatedSummary: 'Share half of every salvage chest and cover dockmaster fees.',
    EndReason: 'Split paid out in full at the quay.',
    ConcealReason: 'Kept secret from the guild auditors.',
    PinnedSummary: 'Never speak the founder name aloud.',
    EndedSummary: 'Escort the grain barge through fog.',
    EndedReason: 'Barge arrived safely.',
  }),
  Codes: Object.freeze({
    ItemOne: 'I1',
    ItemTwo: 'I2',
    ItemThree: 'I3',
    ItemFour: 'I4',
    ItemUnknown: 'I99',
    RelationOne: 'R1',
    PactOne: 'P1',
  }),
  Markers: Object.freeze({
    TurnOne: '[#1]',
    TurnTwo: '[#2]',
    TurnThree: '[#3]',
    TurnFour: '[#4]',
  }),
  Turns: Object.freeze({
    UserOne: 'Frost takes the Brass Storm Lantern and hands Dockmaster Vorn a tally stick.',
    AssistantOne: 'Lysandra agrees to split the salvage silver between Frost void storage and the Summer-Home Vault.',
    UserTwo: 'Frost updates the lantern oil and seals the pact with Lysandra.',
    AssistantTwo: 'Collette witnesses the ledger exchange on Harbor Pier.',
    FlashbackId: 'fb-memory-1',
    FlashbackUser: 'Years ago, Frost carried an old wooden training sword.',
    FlashbackAssistant: 'In the flashback, Lysandra laughed by the river.',
    TurnThreeUser: 'Back in the present, Frost hides the Silver Tide-Compass in his coat.',
    TurnThreeAssistant: 'Lysandra confirms the compass stays out of sight.',
  }),
  Errors: Object.freeze({
    UnknownKey: /Unsupported .* key: bogusKey/,
    SymbolKey: /must not have symbol keys/,
    InvalidStore: /store must provide/,
    InvalidClient: /client must be null or provide/,
    InvalidScribe: /scribeService must provide/,
    InvalidProvider: /modelProvider must be null or a function/,
    InvalidCatalog: /modelCatalog must be null or provide/,
    InvalidServerLog: /serverLog must be null or provide/,
    ClientRequired: /OpenRouterClient is required/,
    CampaignNotFound: /Campaign not found:/,
    TruncatedExtract: /World-state extract was truncated at 4000 tokens on test\/scribe-extractor\./,
    TruncatedAudit: /World-state audit was truncated at 4000 tokens on test\/book-pass-auditor\./,
    TruncatedRepair: /World-state repair output was truncated at 4000 tokens on test\/scribe-extractor\./,
    RepairBudgetExceeded: /World-state repair prompt exceeds model context budget\./,
    RepairInvalidJson: /World-state returned invalid JSON after repair retry\./,
  }),
  InvalidJsonText: 'Here is what happened: Frost got a lantern.',
  FencedOpen: '```json\n',
  FencedClose: '\n```',
  BogusKey: 'bogusKey',
  MissingCampaignId: 'missing-campaign-id',
  FakeSpendPrefix: 'ws-spend-',
  RepeatedPlacePrefix: 'place:place:',
  BadStoragePrefix: 'storage:Frost:void',
  BadPlacePrefix: 'place:Harbor Pier',
  InvalidContainer: 'pouch',
  CharsPerToken: 3,
  UnknownCodeFragment: 'I99',
  RepairBudgetWarningFragment: 'context budget',
  PinnedWarningFragment: 'pinned',
  InactiveWarningFragment: 'consumed',
  EndedWarningFragment: 'ended',
  ZeroNumber: 0,
  Six: 6,
  Ten: 10,
  LongContainerLen: 170,
  OverMaxContainerLen: 205,
  ContainerFillChar: 'v',
  LinkedSubjectId: 'S5',
  LinkedSubjectAlias: 'Stormcrown',
  LinkedSubjectShortAlias: 'Frost',
  StorageRefOverflowFragment: 'holderRef exceeds maximum length',
  ContainerMaxLengthFragment: 'exceeds maximum length of 200',
  BatchTwoBoom: 'Batch 2 upstream transport error.',
  ChronoStance: 'Respects her steadiness under pressure.',
  ChronoPathItemZero: 'items[0]',
  ChronoPathRelOne: 'relationships[1]',
  MainCastRejectedMessage: 'Main Cast outgoing relationships are owned by Brain Rounds.',
  MainCastRejectedLine: 'relationships[0]: Main Cast outgoing relationships are owned by Brain Rounds.',
  SkippedPinnedLine: 'Skipped 1 world-state operation(s) targeting pinned rows.',
  SkippedMissingLine: 'Skipped 1 world-state operation(s) targeting missing rows.',
  Eight: 8,
  KeptNames: Object.freeze({
    Heading: 'RELATIONSHIPS YOU KEEP:',
    ElsewhereHeading: 'RELATIONSHIPS KEPT ELSEWHERE:',
    KeptTail: ', and any other entity not named under RELATIONSHIPS KEPT ELSEWHERE',
    KeptTailItem: 'and any other entity not named under RELATIONSHIPS KEPT ELSEWHERE',
    NoKeptLine: 'any entity not named under RELATIONSHIPS KEPT ELSEWHERE',
    NoneWord: 'none',
    RowPrefix: '- ',
    RowCodeEnd: ' |',
    OutsiderFacetText: 'Counts his visits to the counting house.',
    SecondMainSlug: 'maren',
    SecondMainName: 'Maren Holt',
    Bond: 'Keeps an eye on the harbor ledgers.',
    PipedSlug: 'orsa',
    PipedName: 'Orsa | Quill',
    HandleMarkedHandle: 'old-tam',
    HandleMarkedName: 'Old Tam (@the gate)',
    TwinHandle: 'second-vorn',
  }),
  RosterEntries: Object.freeze({
    CastId: 'cast-1',
    CastName: 'Ilse Marr',
    CastAlias: 'The Tallykeeper',
    NpcHandle: 'bram',
    NpcName: 'Bram Teller',
    NamelessNpcHandle: 'watchman',
    SubjectId: 'S4',
    SubjectLabel: 'Salt Quay',
    SubjectAka: 'Old Quay',
    ExpectedLines: Object.freeze([
      'Cast: Ilse Marr (aliases: The Tallykeeper) [Recurring Cast]',
      'NPC: Bram Teller (@bram)',
      'NPC: watchman (@watchman)',
      'Subject: Salt Quay | place (aliases: Old Quay)',
    ]),
  }),
  TreeFixtures: Object.freeze({
    MainBond: 'Guards her plans around Frost.',
    MainFacetText: 'Wary of his sudden generosity.',
    MainMilestoneSummary: 'Frost offered her the dockside keys without a catch.',
    MainMutatedBond: 'Should never overwrite Main Cast bond.',
    MainMutatedFacetText: 'Should never overwrite Main Cast facet.',
    MainMutatedMilestone: 'Should never append Main Cast milestone.',
    RecurringBond: 'Watches Frost closely from the harbor steps.',
    RecurringTemp: 'tense after the ledger count',
    RecurringFacetText: 'Respects his refusal to bluff the auditors.',
    RecurringFacetUpdatedText: 'Quietly trusts his count when money is on the table.',
    RecurringMilestoneSummary: 'He split the salvage cleanly in front of the clerks.',
    NpcBond: 'Treats Frost as a reliable salvage client.',
    NpcFacetText: 'Appreciates prompt payment in dry silver.',
    SubjectName: 'Harbor Guild',
    SubjectBond: 'Keeps tabs on Frost through dockside clerks.',
    PinnedFacetText: 'Never forgets an unpaid tariff.',
    PinnedFacetUpdatedText: 'Should be rejected because facet is pinned.',
    SeededMilestoneSummary: 'Frost settled an old wharf fine without argument.',
    ConcealReason: 'Kept private after the dock inspection.',
    UnpromotedSubjectId: 'S9',
    UnpromotedSubjectLabel: 'Lize',
    UnpromotedSubjectAka: 'The Silver Lady',
    RolePlayerTag: '[Player]',
    RoleMainCastTag: '[Main Cast - BrainRound-owned]',
    RoleRecurringTag: '[Recurring Cast]',
    AuditMilestoneDayOneSummary: 'Collette overheard the ledger deal on Day 1.',
    AuditMilestoneBadSeqSummary: 'Out-of-scene turn sequence should be rejected.',
    OutOfSceneTurnSeq: 99,
    BlankFacetCode: '',
    SelfRelationshipBond: 'Self-referential relationship must be rejected.',
  }),
  FixRound2: Object.freeze({
    TestTitle: 'Fix Round 2 & 3: active Main Cast beats archived duplicate, unlinked alias subject still rejects as Main Cast, linked shared-alias subjects stay distinct, and non-character subjects are not promoted to Main Cast',
    KiraName: 'Kira',
    KiraFirstSlug: 'kira-first',
    KiraSecondSlug: 'kira-second',
    KiraAttemptedBond: 'Should be rejected because active Kira is Main Cast.',
    VaelenSlug: 'lord-vaelen',
    VaelenName: 'Lord Vaelen',
    VaelenSubjectId: 'S1',
    SharedRegentLabel: 'The Regent',
    OldRegentSubjectId: 'S9',
    OldRegentAka: 'Old Regent',
    OldRegentBond: 'Watches the harbor council from exile.',
    OldRegentFacetText: 'Resents the port guild for freezing his letters of credit.',
    ColletteToOldRegentBond: 'Trades quiet coded notes with the exiled regent.',
    SilverLadyAlias: 'The Silver Lady',
    SilverLadySubjectId: 'S_alias',
    SilverLadyAka: 'Lady of Silver',
    SilverLadyAttemptedBond: 'Should be rejected because unlinked Lysandra owns The Silver Lady.',
    StormcrownAlias: 'Stormcrown',
    FactionSubjectId: 'S31',
    FactionSubjectAka: 'House Stormcrown',
    FactionSubjectKind: 'faction',
    FactionBond: 'Keeps a cool ledger over Frost harbor dues.',
  }),
  OmitMainCast: Object.freeze({
    PlayerToMainBond: 'Watches Lysandra closely across the pier.',
    PlayerToMainFacetText: 'Admires her calm under pressure.',
    PlayerToMainNewFacetText: 'Respects her nerve during the harbor storm.',
    UnknownRelationCode: 'R999',
  }),
});

const tempDirs = [];

/**
 * @returns {{store: SqliteStore, dbPath: string}}
 * @throws {Error}
 */
function createTempStore() {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), Suite.TempPrefix));
  tempDirs.push(tempDir);
  return { store: new SqliteStore(path.join(tempDir, Suite.DbFile)), dbPath: path.join(tempDir, Suite.DbFile) };
}

/**
 * @param {ReadonlyArray<string | {text: string, truncated?: boolean}>} responses
 * @param {{store?: SqliteStore | null}} [options]
 * @returns {{client: {complete: (payload: object) => Promise<object>}, calls: Array<object>}}
 */
function createFakeClient(responses, { store = null } = {}) {
  const queue = [...responses];
  const calls = [];
  let counter = Suite.Zero;
  const client = {
    /**
     * @param {object} payload
     * @returns {Promise<object>}
     * @throws {Error}
     */
    async complete(payload) {
      calls.push(payload);
      counter += Suite.One;
      const next = queue.length > Suite.Zero
        ? queue.shift()
        : JSON.stringify({ items: [], relationships: [], pacts: [] });
      const text = typeof next === 'string' ? next : next.text;
      const truncated = typeof next === 'object' && next !== null && next.truncated === true;
      let spendId = `${Suite.FakeSpendPrefix}${counter}`;
      if (store !== null) {
        const recorded = store.recordSpend({
          campaignId: payload.campaignId,
          stage: payload.stage,
          model: payload.model,
          promptTokens: Suite.SmallPromptTokens,
          completionTokens: Suite.SmallCompletionTokens,
          costUsd: Suite.SmallCostUsd,
        });
        spendId = recorded.id;
      }
      return {
        text,
        truncated,
        spendId,
        usage: {
          promptTokens: Suite.SmallPromptTokens,
          completionTokens: Suite.SmallCompletionTokens,
          costUsd: Suite.SmallCostUsd,
        },
      };
    },
  };
  return { client, calls };
}

/**
 * @returns {{serverLog: {warn: (scope: string, fields?: Record<string, unknown>) => void}, warnings: Array<{scope: string, fields: Record<string, unknown>}>}}
 */
function createFakeServerLog() {
  const warnings = [];
  return {
    warnings,
    serverLog: {
      /**
       * @param {string} scope
       * @param {Record<string, unknown>} [fields]
       * @returns {void}
       */
      warn(scope, fields = {}) {
        warnings.push({ scope, fields });
      },
    },
  };
}

/**
 * @param {{migrated?: boolean, scribeModel?: string, bookPassModel?: string, replyReserve?: number}} [options]
 * @returns {{store: SqliteStore, campaign: object, frost: object, lysandra: object, collette: object, vorn: object, scribeService: ScribeService}}
 * @throws {Error}
 */
function createSeededWorld({
  migrated = true,
  scribeModel = Suite.Models.Scribe,
  bookPassModel = Suite.Models.BookPass,
  replyReserve = Suite.LowReplyReserve,
} = {}) {
  const { store } = createTempStore();
  store.updateSettings({
    replyReserve,
    models: {
      scribe: scribeModel,
      bookPass: bookPassModel,
    },
  });
  const campaign = store.createCampaign({
    title: Suite.Title,
    premise: Suite.Premise,
    styleNotes: Suite.StyleNotes,
    sceneState: {
      sceneNumber: Suite.One,
      day: Suite.One,
      timeLabel: Suite.TimeMorning,
      location: Suite.LocationHarbor,
      sceneType: SceneType.Public,
      situation: Suite.Premise,
      presentIds: [],
      remoteIds: [],
    },
  });
  const frost = store.createCharacter(campaign.id, {
    slug: Suite.PlayerSlug,
    name: Suite.PlayerName,
    tier: CharacterTier.Main,
    isPlayer: true,
    avatarToken: AvatarToken.Slate,
  });
  const lysandra = store.createCharacter(campaign.id, {
    slug: Suite.CompanionSlug,
    name: Suite.CompanionName,
    tier: CharacterTier.Main,
    avatarToken: AvatarToken.Emerald,
  });
  const collette = store.createCharacter(campaign.id, {
    slug: Suite.WitnessSlug,
    name: Suite.WitnessName,
    tier: CharacterTier.Recurring,
    avatarToken: AvatarToken.Amber,
  });
  store.updateCampaign(campaign.id, {
    playerCharacterId: frost.id,
    sceneState: {
      ...campaign.sceneState,
      presentIds: [frost.id, lysandra.id, collette.id],
    },
  });
  const vorn = store.createEncounterNpc(campaign.id, {
    handle: Suite.NpcHandle,
    name: Suite.NpcName,
    role: Suite.NpcRole,
    presence: EncounterNpcPresence.Active,
  });
  if (migrated) {
    store.setCampaignWorldStateMigratedAt(campaign.id, Suite.MigratedTimestamp);
  } else {
    store.setCampaignWorldStateMigratedAt(campaign.id, null);
  }
  const scribeService = new ScribeService({ store });
  return {
    store,
    campaign: store.getCampaign(campaign.id),
    frost,
    lysandra,
    collette,
    vorn,
    scribeService,
  };
}

/**
 * @param {SqliteStore} store
 * @param {string} campaignId
 * @param {{frost: object, lysandra: object, collette: object}} cast
 * @param {{userText: string, assistantText: string, sceneNumber?: number, day?: number, flashbackId?: string | null}} options
 * @returns {{userTurn: object, assistantTurn: object}}
 * @throws {Error}
 */
function addTurnPair(
  store,
  campaignId,
  cast,
  { userText, assistantText, sceneNumber = Suite.One, day = Suite.One, flashbackId = null },
) {
  const presentIds = [cast.frost.id, cast.lysandra.id, cast.collette.id];
  const currentSceneState = store.getCampaign(campaignId).sceneState;
  const sceneState = {
    ...currentSceneState,
    sceneNumber,
    day,
    timeLabel: Suite.TimeMorning,
    location: Suite.LocationHarbor,
    sceneType: SceneType.Public,
    situation: Suite.Premise,
    presentIds,
    remoteIds: [],
  };
  const flashbackMode = flashbackId !== null ? FlashbackMode.Private : null;
  return store.commitTurnPair({
    campaignId,
    flashbackId,
    flashbackMode,
    userTurn: {
      mode: TurnMode.Normal,
      rawText: userText,
      sceneNumber,
      witnessIds: presentIds,
    },
    userBeat: {
      speakerType: SpeakerType.Player,
      characterId: cast.frost.id,
      speakerName: cast.frost.name,
      text: userText,
    },
    assistantTurn: {
      mode: TurnMode.Normal,
      rawText: assistantText,
      sceneNumber,
      witnessIds: presentIds,
    },
    assistantBeats: [
      {
        speakerType: SpeakerType.Character,
        characterId: cast.lysandra.id,
        speakerName: cast.lysandra.name,
        text: assistantText,
        witnessIds: presentIds,
      },
    ],
    nextSceneState: sceneState,
  });
}

/**
 * @param {{fields: Record<string, unknown>}} logEntry
 * @param {string} lineFragment
 * @returns {void}
 * @throws {Error}
 */
function assertLoneRejectionLogged(logEntry, lineFragment) {
  assert.equal(logEntry.fields.warnings.length, Suite.One);
  assert.equal(logEntry.fields.warnings[Suite.Zero].includes(lineFragment), true);
}

/**
 * @param {{store: SqliteStore, campaign: object, scribeService: object, frost: object, lysandra: object, collette: object}} world
 * @returns {Promise<{tightCatalog: {contextLength: () => number}, partialOutput: string}>}
 * @throws {Error}
 */
async function prepareSkippedRepair(world) {
  const pairOne = addTurnPair(world.store, world.campaign.id, world, {
    userText: Suite.Turns.UserOne,
    assistantText: Suite.Turns.AssistantOne,
  });

  const probeClient = createFakeClient([JSON.stringify({ items: [], relationships: [], pacts: [] })]);
  const probeExtractor = new WorldStateExtractorService({
    store: world.store,
    client: probeClient.client,
    scribeService: world.scribeService,
  });
  await probeExtractor.extractPendingTurns({ campaignId: world.campaign.id });
  const probeMessages = probeClient.calls[Suite.Zero].messages;
  const measuredPrimaryTokens =
    Math.ceil(probeMessages[Suite.Zero].content.length / Suite.CharsPerToken) +
    Math.ceil(probeMessages[Suite.One].content.length / Suite.CharsPerToken);
  world.store.setCampaignWorldStateLastTurnSeq(world.campaign.id, Suite.Zero);

  const tightContextLength = Suite.ExpectedMaxTokens + measuredPrimaryTokens + Suite.TightRepairMarginTokens;
  const tightCatalog = { contextLength: () => tightContextLength };

  const partialOutput = JSON.stringify({
    items: [
      {
        op: WorldStateExtractorService.Settings.ItemOps.Add,
        turnSeq: pairOne.userTurn.seq,
        name: Suite.Items.Lantern,
        holderKind: ItemHolderKind.Character,
        holder: Suite.PlayerName,
      },
      {
        op: WorldStateExtractorService.Settings.ItemOps.Move,
        turnSeq: pairOne.assistantTurn.seq,
        code: Suite.Codes.ItemUnknown,
        holderKind: ItemHolderKind.Character,
        holder: Suite.CompanionName,
      },
    ],
    relationships: [],
    pacts: [],
  });
  return { tightCatalog, partialOutput };
}

/**
 * @returns {{world: ReturnType<typeof createSeededWorld>, pair: {userTurn: object, assistantTurn: object}}}
 * @throws {Error}
 */
function createTwoMainCastWorld() {
  const world = createSeededWorld();
  world.store.createCharacter(world.campaign.id, {
    slug: Suite.KeptNames.SecondMainSlug,
    name: Suite.KeptNames.SecondMainName,
    tier: CharacterTier.Main,
    avatarToken: AvatarToken.Slate,
  });
  const pair = addTurnPair(world.store, world.campaign.id, world, {
    userText: Suite.Turns.UserOne,
    assistantText: Suite.Turns.AssistantOne,
  });
  return { world, pair };
}

/**
 * @param {{messages: Array<{content: string}>}} call
 * @returns {{rosterLines: string[], keptSection: string, elsewhereSection: string}}
 * @throws {Error}
 */
function readRosterAndOwnerSections(call) {
  const settings = WorldStateExtractorService.Settings;
  const [rosterSection, keptSection, elsewhereSection] = call.messages[Suite.One].content.split(settings.BlankLine);
  const [rosterHeading, ...rosterLines] = rosterSection.split(settings.Newline);
  assert.equal(rosterHeading, settings.SectionHeadings.Roster);
  return { rosterLines, keptSection, elsewhereSection };
}

/**
 * @param {string} section
 * @returns {string[]}
 */
function namesOnSectionLine(section) {
  const settings = WorldStateExtractorService.Settings;
  return section.split(settings.Newline)[Suite.One].split(settings.CommaSpace);
}

/**
 * @param {ReadonlyArray<string>} rosterLines
 * @param {ReadonlyArray<string>} names
 * @returns {string[]}
 * @throws {Error}
 */
function orderByRoster(rosterLines, names) {
  const ordered = rosterLines
    .map((rosterLine) => names.find((name) => rosterLine.includes(name)))
    .filter((name) => name !== undefined);
  assert.equal(ordered.length, names.length);
  return ordered;
}

/**
 * @param {ReadonlyArray<string>} names
 * @returns {string}
 */
function keptSectionFor(names) {
  const settings = WorldStateExtractorService.Settings;
  const line = names.length > Suite.Zero
    ? `${names.join(settings.CommaSpace)}${Suite.KeptNames.KeptTail}`
    : Suite.KeptNames.NoKeptLine;
  return [Suite.KeptNames.Heading, line].join(settings.Newline);
}

/**
 * @param {ReadonlyArray<string>} names
 * @returns {string}
 */
function elsewhereSectionFor(names) {
  const settings = WorldStateExtractorService.Settings;
  const line = names.length > Suite.Zero ? names.join(settings.CommaSpace) : Suite.KeptNames.NoneWord;
  return [Suite.KeptNames.ElsewhereHeading, line].join(settings.Newline);
}

after(() => {
  for (const tempDir of tempDirs) {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

describe('WorldStateExtractorService validation, CRUD, repair, budget, truncation, flashbacks & auditScene', () => {
  it('validates constructor and method options loudly with TypeError and exposes usesCustomModelProvider', () => {
    const world = createSeededWorld();
    try {
      const { client } = createFakeClient([]);
      assert.throws(
        () => new WorldStateExtractorService({
          store: world.store,
          client,
          scribeService: world.scribeService,
          [Suite.BogusKey]: true,
        }),
        Suite.Errors.UnknownKey,
      );
      const symbolKey = Symbol(Suite.BogusKey);
      assert.throws(
        () => new WorldStateExtractorService({
          store: world.store,
          client,
          scribeService: world.scribeService,
          [symbolKey]: true,
        }),
        Suite.Errors.SymbolKey,
      );
      assert.throws(
        () => new WorldStateExtractorService({ store: {}, client, scribeService: world.scribeService }),
        Suite.Errors.InvalidStore,
      );
      assert.throws(
        () => new WorldStateExtractorService({ store: world.store, client: {}, scribeService: world.scribeService }),
        Suite.Errors.InvalidClient,
      );
      assert.throws(
        () => new WorldStateExtractorService({ store: world.store, client, scribeService: {} }),
        Suite.Errors.InvalidScribe,
      );
      assert.throws(
        () => new WorldStateExtractorService({
          store: world.store,
          client,
          scribeService: world.scribeService,
          modelProvider: Suite.Models.Custom,
        }),
        Suite.Errors.InvalidProvider,
      );
      assert.throws(
        () => new WorldStateExtractorService({
          store: world.store,
          client,
          scribeService: world.scribeService,
          modelCatalog: {},
        }),
        Suite.Errors.InvalidCatalog,
      );
      assert.throws(
        () => new WorldStateExtractorService({
          store: world.store,
          client,
          scribeService: world.scribeService,
          serverLog: {},
        }),
        Suite.Errors.InvalidServerLog,
      );

      const defaultExtractor = new WorldStateExtractorService({
        store: world.store,
        client,
        scribeService: world.scribeService,
      });
      assert.equal(defaultExtractor.usesCustomModelProvider(), false);

      const customExtractor = new WorldStateExtractorService({
        store: world.store,
        client,
        scribeService: world.scribeService,
        modelProvider: () => Suite.Models.Custom,
      });
      assert.equal(customExtractor.usesCustomModelProvider(), true);
    } finally {
      world.store.close();
    }
  });

  it('skips un-migrated campaigns, empty pending turns, and unconfigured models with zero LLM calls and throws on missing client or campaign', async () => {
    const unmigratedWorld = createSeededWorld({ migrated: false });
    try {
      addTurnPair(unmigratedWorld.store, unmigratedWorld.campaign.id, unmigratedWorld, {
        userText: Suite.Turns.UserOne,
        assistantText: Suite.Turns.AssistantOne,
      });
      const { client, calls } = createFakeClient([]);
      const extractor = new WorldStateExtractorService({
        store: unmigratedWorld.store,
        client,
        scribeService: unmigratedWorld.scribeService,
      });

      const extractSkip = await extractor.extractPendingTurns({ campaignId: unmigratedWorld.campaign.id });
      assert.equal(extractSkip.ran, false);
      assert.equal(extractSkip.skippedReason, WorldStateExtractorService.Settings.SkippedReason.NotMigrated);
      assert.equal(extractSkip.lastTurnSeq, Suite.Zero);

      const auditSkip = await extractor.auditScene({
        campaignId: unmigratedWorld.campaign.id,
        sceneNumber: Suite.One,
      });
      assert.equal(auditSkip.ran, false);
      assert.equal(auditSkip.skippedReason, WorldStateExtractorService.Settings.SkippedReason.NotMigrated);
      assert.equal(calls.length, Suite.Zero);

      await assert.rejects(
        () => extractor.extractPendingTurns({ campaignId: Suite.MissingCampaignId }),
        Suite.Errors.CampaignNotFound,
      );
    } finally {
      unmigratedWorld.store.close();
    }

    const noModelWorld = createSeededWorld({ scribeModel: Suite.Models.Blank, bookPassModel: Suite.Models.Blank });
    try {
      const { client, calls } = createFakeClient([]);
      const extractor = new WorldStateExtractorService({
        store: noModelWorld.store,
        client,
        scribeService: noModelWorld.scribeService,
      });

      const noPending = await extractor.extractPendingTurns({ campaignId: noModelWorld.campaign.id });
      assert.equal(noPending.ran, false);
      assert.equal(noPending.skippedReason, WorldStateExtractorService.Settings.SkippedReason.NoPendingTurns);

      addTurnPair(noModelWorld.store, noModelWorld.campaign.id, noModelWorld, {
        userText: Suite.Turns.UserOne,
        assistantText: Suite.Turns.AssistantOne,
      });
      const noScribeModel = await extractor.extractPendingTurns({ campaignId: noModelWorld.campaign.id });
      assert.equal(noScribeModel.ran, false);
      assert.equal(noScribeModel.skippedReason, WorldStateExtractorService.Settings.SkippedReason.ModelNotConfigured);

      const noBookPassModel = await extractor.auditScene({
        campaignId: noModelWorld.campaign.id,
        sceneNumber: Suite.One,
      });
      assert.equal(noBookPassModel.ran, false);
      assert.equal(noBookPassModel.skippedReason, WorldStateExtractorService.Settings.SkippedReason.ModelNotConfigured);
      assert.equal(calls.length, Suite.Zero);

      const nullClientExtractor = new WorldStateExtractorService({
        store: noModelWorld.store,
        client: null,
        scribeService: noModelWorld.scribeService,
        modelProvider: () => Suite.Models.Custom,
      });
      await assert.rejects(
        () => nullClientExtractor.extractPendingTurns({ campaignId: noModelWorld.campaign.id }),
        Suite.Errors.ClientRequired,
      );
    } finally {
      noModelWorld.store.close();
    }
  });

  it('applies full item CRUD, split, all four holderKinds, relationships, and pacts while rejecting bad storage/prefix holders and respecting decoupled 4000+6000 budget', async () => {
    const world = createSeededWorld({ replyReserve: Suite.LowReplyReserve });
    try {
      const pairOne = addTurnPair(world.store, world.campaign.id, world, {
        userText: Suite.Turns.UserOne,
        assistantText: Suite.Turns.AssistantOne,
      });
      const pairTwo = addTurnPair(world.store, world.campaign.id, world, {
        userText: Suite.Turns.UserTwo,
        assistantText: Suite.Turns.AssistantTwo,
      });

      const firstBatchReply = `${Suite.FencedOpen}${JSON.stringify({
        items: [
          {
            op: WorldStateExtractorService.Settings.ItemOps.Add,
            turnSeq: pairOne.userTurn.seq,
            name: Suite.Items.Lantern,
            holderKind: ItemHolderKind.Character,
            holder: Suite.PlayerName,
            description: Suite.Items.LedgerDesc,
            hidden: false,
          },
          {
            op: WorldStateExtractorService.Settings.ItemOps.Add,
            turnSeq: pairOne.userTurn.seq,
            name: Suite.Items.VaultLedgers,
            holderKind: ItemHolderKind.Npc,
            holder: Suite.NpcName,
            quantityText: Suite.Items.LedgerQty,
          },
          {
            op: WorldStateExtractorService.Settings.ItemOps.Add,
            turnSeq: pairOne.assistantTurn.seq,
            name: Suite.Items.Silver,
            holderKind: ItemHolderKind.Storage,
            holder: Suite.PlayerName,
            container: Suite.Items.VoidContainer,
            quantityText: Suite.Items.InitialSilverQty,
            hidden: true,
          },
          {
            op: WorldStateExtractorService.Settings.ItemOps.Add,
            turnSeq: pairOne.assistantTurn.seq,
            name: Suite.Items.AuditCompass,
            holderKind: ItemHolderKind.Place,
            holder: `${Suite.RepeatedPlacePrefix}${Suite.LocationVault}`,
          },
        ],
        relationships: [
          {
            op: WorldStateExtractorService.Settings.RelationshipOps.Root,
            turnSeq: pairOne.assistantTurn.seq,
            from: Suite.WitnessName,
            to: Suite.PlayerName,
            bond: Suite.Relationships.InitialStance,
            hidden: true,
          },
        ],
        pacts: [
          {
            op: WorldStateExtractorService.Settings.PactOps.Add,
            turnSeq: pairOne.assistantTurn.seq,
            from: Suite.PlayerName,
            to: Suite.CompanionName,
            summary: Suite.Pacts.InitialSummary,
            hidden: true,
          },
        ],
      })}${Suite.FencedClose}`;

      const secondBatchWithInvalidHolders = JSON.stringify({
        items: [
          {
            op: WorldStateExtractorService.Settings.ItemOps.Add,
            turnSeq: pairTwo.userTurn.seq,
            name: Suite.Items.PinnedRelic,
            holderKind: ItemHolderKind.Storage,
            holder: Suite.PlayerName,
          },
          {
            op: WorldStateExtractorService.Settings.ItemOps.Add,
            turnSeq: pairTwo.userTurn.seq,
            name: Suite.Items.PinnedRelic,
            holderKind: ItemHolderKind.Character,
            holder: Suite.BadStoragePrefix,
          },
          {
            op: WorldStateExtractorService.Settings.ItemOps.Add,
            turnSeq: pairTwo.userTurn.seq,
            name: Suite.Items.PinnedRelic,
            holderKind: ItemHolderKind.Npc,
            holder: Suite.BadPlacePrefix,
          },
          {
            op: WorldStateExtractorService.Settings.ItemOps.Add,
            turnSeq: pairTwo.userTurn.seq,
            name: Suite.Items.PinnedRelic,
            holderKind: ItemHolderKind.Character,
            holder: Suite.PlayerName,
            container: Suite.InvalidContainer,
          },
        ],
        relationships: [],
        pacts: [],
      });

      const secondBatchRepaired = JSON.stringify({
        items: [
          {
            op: WorldStateExtractorService.Settings.ItemOps.Move,
            turnSeq: pairTwo.userTurn.seq,
            code: Suite.Codes.ItemOne,
            holderKind: ItemHolderKind.Npc,
            holder: Suite.NpcName,
            description: Suite.Items.UpdatedDesc,
          },
          {
            op: WorldStateExtractorService.Settings.ItemOps.Update,
            turnSeq: pairTwo.userTurn.seq,
            code: Suite.Codes.ItemTwo,
            description: Suite.Items.UpdatedDesc,
          },
          {
            op: WorldStateExtractorService.Settings.ItemOps.Split,
            turnSeq: pairTwo.userTurn.seq,
            code: Suite.Codes.ItemThree,
            remaining: Suite.ZeroNumber,
            branches: [
              {
                holderKind: ItemHolderKind.Storage,
                holder: Suite.PlayerName,
                container: Suite.Items.VoidContainer,
                quantityText: Suite.Items.SplitBranchOneQty,
              },
              {
                holderKind: ItemHolderKind.Place,
                holder: Suite.LocationVault,
                quantityText: Suite.Items.SplitBranchTwoQty,
              },
            ],
          },
          {
            op: WorldStateExtractorService.Settings.ItemOps.Reveal,
            turnSeq: pairTwo.assistantTurn.seq,
            code: Suite.Codes.ItemThree,
            target: Suite.WitnessName,
          },
          {
            op: WorldStateExtractorService.Settings.ItemOps.Conceal,
            turnSeq: pairTwo.assistantTurn.seq,
            code: Suite.Codes.ItemOne,
            reason: Suite.Items.ConcealReason,
          },
          {
            op: WorldStateExtractorService.Settings.ItemOps.Remove,
            turnSeq: pairTwo.assistantTurn.seq,
            code: Suite.Codes.ItemTwo,
            status: ItemStatus.Destroyed,
            reason: Suite.Items.RemovedReason,
          },
        ],
        relationships: [
          {
            op: WorldStateExtractorService.Settings.RelationshipOps.Root,
            turnSeq: pairTwo.userTurn.seq,
            from: Suite.WitnessName,
            to: Suite.PlayerName,
            bond: Suite.Relationships.UpdatedStance,
          },
          {
            op: WorldStateExtractorService.Settings.RelationshipOps.Reveal,
            turnSeq: pairTwo.assistantTurn.seq,
            from: Suite.WitnessName,
            to: Suite.PlayerName,
            target: Suite.CompanionName,
          },
          {
            op: WorldStateExtractorService.Settings.RelationshipOps.Conceal,
            turnSeq: pairTwo.assistantTurn.seq,
            code: Suite.Codes.RelationOne,
            reason: Suite.Relationships.ConcealReason,
          },
        ],
        pacts: [
          {
            op: WorldStateExtractorService.Settings.PactOps.Update,
            turnSeq: pairTwo.userTurn.seq,
            code: Suite.Codes.PactOne,
            summary: Suite.Pacts.UpdatedSummary,
          },
          {
            op: WorldStateExtractorService.Settings.PactOps.Reveal,
            turnSeq: pairTwo.userTurn.seq,
            code: Suite.Codes.PactOne,
            target: Suite.Relationships.PublicTarget,
          },
          {
            op: WorldStateExtractorService.Settings.PactOps.Conceal,
            turnSeq: pairTwo.assistantTurn.seq,
            code: Suite.Codes.PactOne,
            reason: Suite.Pacts.ConcealReason,
          },
          {
            op: WorldStateExtractorService.Settings.PactOps.End,
            turnSeq: pairTwo.assistantTurn.seq,
            code: Suite.Codes.PactOne,
            status: PactStatus.Fulfilled,
            reason: Suite.Pacts.EndReason,
          },
        ],
      });

      const { client, calls } = createFakeClient(
        [firstBatchReply, secondBatchWithInvalidHolders, secondBatchRepaired],
        { store: world.store },
      );
      const { serverLog, warnings } = createFakeServerLog();
      const extractor = new WorldStateExtractorService({
        store: world.store,
        client,
        scribeService: world.scribeService,
        serverLog,
      });

      const firstResult = await extractor.extractPendingTurns({
        campaignId: world.campaign.id,
        upToSeq: pairOne.assistantTurn.seq,
      });
      assert.equal(firstResult.ran, true);
      assert.equal(firstResult.appliedCount, Suite.Five + Suite.One);
      assert.equal(firstResult.rejectedCount, Suite.Zero);
      assert.equal(firstResult.lastTurnSeq, pairOne.assistantTurn.seq);
      assert.equal(calls[Suite.Zero].maxTokens, Suite.ExpectedMaxTokens);
      assert.equal(calls[Suite.Zero].maxReasoningHeadroom, Suite.ExpectedReasoningHeadroom);
      assert.equal(calls[Suite.Zero].stage, SpendStage.Scribe);
      assert.equal(calls[Suite.Zero].logContext.action, ReplyLogAction.WorldStateExtract);

      const silverItem = world.store.worldState.getItem(world.campaign.id, Suite.Codes.ItemThree);
      assert.equal(silverItem.holderKind, ItemHolderKind.Storage);
      assert.equal(silverItem.visibility, WorldStateVisibility.Hidden);
      const placeItem = world.store.worldState.getItem(world.campaign.id, Suite.Codes.ItemFour);
      assert.equal(placeItem.holderKind, ItemHolderKind.Place);
      assert.equal(placeItem.holderLabel, Suite.LocationVault);

      const secondResult = await extractor.extractPendingTurns({
        campaignId: world.campaign.id,
      });
      assert.equal(secondResult.ran, true);
      assert.equal(secondResult.rejectedCount, Suite.Zero);
      assert.equal(secondResult.warnings.length, Suite.Zero);
      assert.equal(calls.length, Suite.Three);
      assert.equal(calls[Suite.Two].logContext.action, ReplyLogAction.WorldStateExtractRepair);
      assert.equal(warnings.length, Suite.Zero);

      const movedLantern = world.store.worldState.getItem(world.campaign.id, Suite.Codes.ItemOne);
      assert.equal(movedLantern.holderKind, ItemHolderKind.Npc);
      assert.equal(movedLantern.holderRef, Suite.NpcHandle);
      assert.equal(movedLantern.description, Suite.Items.UpdatedDesc);
      assert.equal(movedLantern.visibility, WorldStateVisibility.Hidden);

      const destroyedLedgers = world.store.worldState.getItem(world.campaign.id, Suite.Codes.ItemTwo);
      assert.equal(destroyedLedgers.status, ItemStatus.Destroyed);
      assert.equal(destroyedLedgers.endReason, Suite.Items.RemovedReason);

      const splitParent = world.store.worldState.getItem(world.campaign.id, Suite.Codes.ItemThree);
      assert.equal(splitParent.status, ItemStatus.Consumed);
      const activeItems = world.store.worldState.listItems(world.campaign.id, { status: ItemStatus.Active }).items;
      const splitChildren = activeItems.filter((item) => item.name === Suite.Items.Silver);
      assert.equal(splitChildren.length, Suite.Two);
      assert.equal(splitChildren.some((item) => item.holderKind === ItemHolderKind.Storage), true);
      assert.equal(splitChildren.some((item) => item.holderKind === ItemHolderKind.Place), true);

      const updatedRelation = world.store.worldState.getRelationship(world.campaign.id, Suite.Codes.RelationOne);
      assert.equal(updatedRelation.bond, Suite.Relationships.UpdatedStance);
      assert.equal(updatedRelation.visibility, WorldStateVisibility.Hidden);
      assert.equal(updatedRelation.knowers.some((knower) => knower.knowerRef === world.lysandra.id), true);

      const endedPact = world.store.worldState.getPact(world.campaign.id, Suite.Codes.PactOne);
      assert.equal(endedPact.summary, Suite.Pacts.UpdatedSummary);
      assert.equal(endedPact.status, PactStatus.Fulfilled);
      assert.equal(endedPact.endReason, Suite.Pacts.EndReason);
      assert.equal(endedPact.visibility, WorldStateVisibility.Hidden);
    } finally {
      world.store.close();
    }
  });

  it('rejects unknown codes, pinned rows, and inactive rows into partial-failure repair and logs still-rejected ops without returning them as warnings', async () => {
    const world = createSeededWorld();
    try {
      const pairOne = addTurnPair(world.store, world.campaign.id, world, {
        userText: Suite.Turns.UserOne,
        assistantText: Suite.Turns.AssistantOne,
      });

      const pinnedItem = world.store.worldState.createItem(world.campaign.id, {
        name: Suite.Items.PinnedRelic,
        holderKind: ItemHolderKind.Character,
        holderRef: world.frost.id,
        holderLabel: world.frost.name,
        pinned: true,
        visibility: WorldStateVisibility.Hidden,
      });
      const consumedItem = world.store.worldState.createItem(world.campaign.id, {
        name: Suite.Items.ConsumedPotion,
        holderKind: ItemHolderKind.Character,
        holderRef: world.frost.id,
        holderLabel: world.frost.name,
        status: ItemStatus.Consumed,
        endReason: Suite.Items.ConsumedReason,
      });
      world.store.worldState.upsertRelationship(world.campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: world.frost.id,
        fromLabel: world.frost.name,
        toKind: EntityRefKind.Character,
        toRef: world.lysandra.id,
        toLabel: world.lysandra.name,
        bond: Suite.Relationships.PinnedStance,
        pinned: true,
      });
      const pinnedPact = world.store.worldState.createPact(world.campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: world.frost.id,
        fromLabel: world.frost.name,
        toKind: EntityRefKind.Character,
        toRef: world.lysandra.id,
        toLabel: world.lysandra.name,
        summary: Suite.Pacts.PinnedSummary,
        pinned: true,
      });
      const endedPact = world.store.worldState.createPact(world.campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: world.frost.id,
        fromLabel: world.frost.name,
        toKind: EntityRefKind.Character,
        toRef: world.collette.id,
        toLabel: world.collette.name,
        summary: Suite.Pacts.EndedSummary,
        status: PactStatus.Ended,
        endReason: Suite.Pacts.EndedReason,
      });

      const initialPartial = JSON.stringify({
        items: [
          {
            op: WorldStateExtractorService.Settings.ItemOps.Add,
            turnSeq: pairOne.userTurn.seq,
            name: Suite.Items.Lantern,
            holderKind: ItemHolderKind.Character,
            holder: Suite.PlayerName,
          },
          {
            op: WorldStateExtractorService.Settings.ItemOps.Move,
            turnSeq: pairOne.assistantTurn.seq,
            code: Suite.Codes.ItemUnknown,
            holderKind: ItemHolderKind.Character,
            holder: Suite.CompanionName,
          },
          {
            op: WorldStateExtractorService.Settings.ItemOps.Update,
            turnSeq: pairOne.assistantTurn.seq,
            code: pinnedItem.code,
            description: Suite.Items.UpdatedDesc,
          },
          {
            op: WorldStateExtractorService.Settings.ItemOps.Split,
            turnSeq: pairOne.assistantTurn.seq,
            code: consumedItem.code,
            remaining: Suite.ZeroNumber,
            branches: [
              {
                holderKind: ItemHolderKind.Character,
                holder: Suite.CompanionName,
                quantityText: Suite.Items.SplitBranchOneQty,
              },
            ],
          },
        ],
        relationships: [
          {
            op: WorldStateExtractorService.Settings.RelationshipOps.Root,
            turnSeq: pairOne.assistantTurn.seq,
            from: Suite.PlayerName,
            to: Suite.CompanionName,
            bond: Suite.Relationships.UpdatedStance,
          },
        ],
        pacts: [
          {
            op: WorldStateExtractorService.Settings.PactOps.Update,
            turnSeq: pairOne.assistantTurn.seq,
            code: pinnedPact.code,
            summary: Suite.Pacts.UpdatedSummary,
          },
          {
            op: WorldStateExtractorService.Settings.PactOps.End,
            turnSeq: pairOne.assistantTurn.seq,
            code: endedPact.code,
            status: PactStatus.Broken,
          },
        ],
      });

      const repairedStillPartial = JSON.stringify({
        items: [
          {
            op: WorldStateExtractorService.Settings.ItemOps.Add,
            turnSeq: pairOne.userTurn.seq,
            name: Suite.Items.Lantern,
            holderKind: ItemHolderKind.Character,
            holder: Suite.PlayerName,
          },
          {
            op: WorldStateExtractorService.Settings.ItemOps.Reveal,
            turnSeq: pairOne.assistantTurn.seq,
            code: pinnedItem.code,
            target: Suite.CompanionName,
          },
          {
            op: WorldStateExtractorService.Settings.ItemOps.Move,
            turnSeq: pairOne.assistantTurn.seq,
            code: Suite.Codes.ItemUnknown,
            holderKind: ItemHolderKind.Character,
            holder: Suite.CompanionName,
          },
        ],
        relationships: [],
        pacts: [],
      });

      const { client, calls } = createFakeClient([initialPartial, repairedStillPartial], { store: world.store });
      const { serverLog, warnings } = createFakeServerLog();
      const extractor = new WorldStateExtractorService({
        store: world.store,
        client,
        scribeService: world.scribeService,
        serverLog,
      });

      const result = await extractor.extractPendingTurns({ campaignId: world.campaign.id });
      assert.equal(calls.length, Suite.Two);
      const repairUserMessage = calls[Suite.One].messages[Suite.One].content;
      assert.equal(repairUserMessage.includes(Suite.UnknownCodeFragment), true);
      assert.equal(repairUserMessage.includes(Suite.PinnedWarningFragment), true);
      assert.equal(repairUserMessage.includes(Suite.InactiveWarningFragment), true);
      assert.equal(repairUserMessage.includes(Suite.EndedWarningFragment), true);

      assert.equal(result.ran, true);
      assert.equal(result.appliedCount, Suite.Two);
      assert.equal(result.rejectedCount, Suite.One);
      assert.equal(result.warnings.length, Suite.Zero);
      assert.equal(warnings.length, Suite.One);
      assert.equal(warnings[Suite.Zero].scope, WorldStateExtractorService.Settings.LogScope.RejectedOps);
      assert.equal(warnings[Suite.Zero].fields.rejectedCount, Suite.One);
      assertLoneRejectionLogged(warnings[Suite.Zero], Suite.UnknownCodeFragment);

      const pinnedAfterReveal = world.store.worldState.getItem(world.campaign.id, pinnedItem.code);
      assert.equal(pinnedAfterReveal.knowers.some((knower) => knower.knowerRef === world.lysandra.id), true);
    } finally {
      world.store.close();
    }
  });

  it('handles FormatRepair skippedBudget for partial-valid vs unparseable output and throws on post-repair truncation or invalid JSON', async () => {
    const partialWorld = createSeededWorld();
    try {
      const { tightCatalog, partialOutput } = await prepareSkippedRepair(partialWorld);

      const { client: partialClient, calls: partialCalls } = createFakeClient([partialOutput]);
      const { serverLog, warnings } = createFakeServerLog();
      const partialExtractor = new WorldStateExtractorService({
        store: partialWorld.store,
        client: partialClient,
        scribeService: partialWorld.scribeService,
        modelCatalog: tightCatalog,
        serverLog,
      });

      const partialResult = await partialExtractor.extractPendingTurns({ campaignId: partialWorld.campaign.id });
      assert.equal(partialCalls.length, Suite.One);
      assert.equal(partialResult.appliedCount, Suite.One);
      assert.equal(partialResult.rejectedCount, Suite.One);
      assert.equal(
        partialResult.warnings.some((entry) => entry.includes(Suite.RepairBudgetWarningFragment)),
        true,
      );
      assert.equal(warnings.length, Suite.One);

      partialWorld.store.setCampaignWorldStateLastTurnSeq(partialWorld.campaign.id, Suite.Zero);
      const { client: unparseableClient } = createFakeClient([Suite.InvalidJsonText]);
      const unparseableExtractor = new WorldStateExtractorService({
        store: partialWorld.store,
        client: unparseableClient,
        scribeService: partialWorld.scribeService,
        modelCatalog: tightCatalog,
      });
      await assert.rejects(
        () => unparseableExtractor.extractPendingTurns({ campaignId: partialWorld.campaign.id }),
        Suite.Errors.RepairBudgetExceeded,
      );

      const { client: truncatedRepairClient } = createFakeClient([
        Suite.InvalidJsonText,
        { text: Suite.InvalidJsonText, truncated: true },
      ]);
      const truncatedRepairExtractor = new WorldStateExtractorService({
        store: partialWorld.store,
        client: truncatedRepairClient,
        scribeService: partialWorld.scribeService,
      });
      await assert.rejects(
        () => truncatedRepairExtractor.extractPendingTurns({ campaignId: partialWorld.campaign.id }),
        Suite.Errors.TruncatedRepair,
      );

      const { client: badRepairClient } = createFakeClient([Suite.InvalidJsonText, Suite.InvalidJsonText]);
      const badRepairExtractor = new WorldStateExtractorService({
        store: partialWorld.store,
        client: badRepairClient,
        scribeService: partialWorld.scribeService,
      });
      await assert.rejects(
        () => badRepairExtractor.extractPendingTurns({ campaignId: partialWorld.campaign.id }),
        Suite.Errors.RepairInvalidJson,
      );
    } finally {
      partialWorld.store.close();
    }
  });

  it('the skipped-repair notice is still returned', async () => {
    const world = createSeededWorld();
    try {
      const { tightCatalog, partialOutput } = await prepareSkippedRepair(world);
      const { client } = createFakeClient([partialOutput]);
      const extractor = new WorldStateExtractorService({
        store: world.store,
        client,
        scribeService: world.scribeService,
        modelCatalog: tightCatalog,
      });

      const result = await extractor.extractPendingTurns({ campaignId: world.campaign.id });
      assert.deepEqual(result.warnings, [WorldStateExtractorService.Settings.Messages.RepairSkippedPartialWarning]);
    } finally {
      world.store.close();
    }
  });

  it('a dropped Main Cast relationship is logged and not returned as a warning', async () => {
    const world = createSeededWorld();
    try {
      const pairOne = addTurnPair(world.store, world.campaign.id, world, {
        userText: Suite.Turns.UserOne,
        assistantText: Suite.Turns.AssistantOne,
      });
      const reply = JSON.stringify({
        items: [
          {
            op: WorldStateExtractorService.Settings.ItemOps.Add,
            turnSeq: pairOne.userTurn.seq,
            name: Suite.Items.Lantern,
            holderKind: ItemHolderKind.Character,
            holder: Suite.PlayerName,
          },
        ],
        relationships: [
          {
            op: WorldStateExtractorService.Settings.RelationshipOps.Root,
            turnSeq: pairOne.assistantTurn.seq,
            from: Suite.CompanionName,
            to: Suite.PlayerName,
            bond: Suite.Relationships.InitialStance,
          },
        ],
        pacts: [],
      });
      const { client } = createFakeClient([reply]);
      const { serverLog, warnings } = createFakeServerLog();
      const extractor = new WorldStateExtractorService({
        store: world.store,
        client,
        scribeService: world.scribeService,
        serverLog,
      });

      const result = await extractor.extractPendingTurns({ campaignId: world.campaign.id });
      assert.equal(result.appliedCount, Suite.One);
      assert.equal(result.rejectedCount, Suite.One);
      assert.deepEqual(result.warnings, []);
      assert.equal(world.store.worldState.listItems(world.campaign.id).total, Suite.One);
      assert.deepEqual(
        warnings.map((entry) => entry.scope),
        [
          WorldStateExtractorService.Settings.LogEvents.MainCastRelationRejected,
          WorldStateExtractorService.Settings.LogScope.RejectedOps,
        ],
      );
      assertLoneRejectionLogged(warnings[Suite.One], Suite.MainCastRejectedLine);
    } finally {
      world.store.close();
    }
  });

  it('skipped pinned and missing rows are logged and not returned as warnings', async () => {
    const world = createSeededWorld();
    try {
      const pairOne = addTurnPair(world.store, world.campaign.id, world, {
        userText: Suite.Turns.UserOne,
        assistantText: Suite.Turns.AssistantOne,
      });
      const [pinnedItem, missingItem] = [Suite.Items.PinnedRelic, Suite.Items.Lantern].map((name) => {
        return world.store.worldState.createItem(world.campaign.id, {
          name,
          holderKind: ItemHolderKind.Character,
          holderRef: world.frost.id,
          holderLabel: world.frost.name,
        });
      });
      const reply = JSON.stringify({
        items: [pinnedItem, missingItem].map((item) => {
          return {
            op: WorldStateExtractorService.Settings.ItemOps.Move,
            turnSeq: pairOne.userTurn.seq,
            code: item.code,
            holderKind: ItemHolderKind.Character,
            holder: Suite.CompanionName,
          };
        }),
        relationships: [],
        pacts: [],
      });
      const runTransaction = world.store.runTransaction.bind(world.store);
      world.store.runTransaction = (operation) => {
        world.store.worldState.updateItem(world.campaign.id, pinnedItem.code, { pinned: true });
        world.store.worldState.deleteItem(world.campaign.id, missingItem.id);
        return runTransaction(operation);
      };
      const { client } = createFakeClient([reply]);
      const { serverLog, warnings } = createFakeServerLog();
      const extractor = new WorldStateExtractorService({
        store: world.store,
        client,
        scribeService: world.scribeService,
        serverLog,
      });

      const result = await extractor.extractPendingTurns({ campaignId: world.campaign.id });
      assert.equal(result.appliedCount, Suite.Zero);
      assert.equal(result.rejectedCount, Suite.Two);
      assert.deepEqual(result.warnings, []);
      assert.equal(world.store.worldState.getItem(world.campaign.id, pinnedItem.code).holderRef, world.frost.id);
      assert.equal(world.store.worldState.getItem(world.campaign.id, missingItem.code), null);
      assert.equal(warnings.length, Suite.One);
      assert.equal(warnings[Suite.Zero].scope, WorldStateExtractorService.Settings.LogScope.RejectedOps);
      assert.deepEqual(warnings[Suite.Zero].fields.warnings, [Suite.SkippedPinnedLine, Suite.SkippedMissingLine]);
    } finally {
      world.store.close();
    }
  });

  it('halves multi-turn batches on truncation (4 -> 2 -> 1) and throws RangeError on 1-turn truncation', async () => {
    const world = createSeededWorld();
    try {
      addTurnPair(world.store, world.campaign.id, world, {
        userText: Suite.Turns.UserOne,
        assistantText: Suite.Turns.AssistantOne,
      });
      addTurnPair(world.store, world.campaign.id, world, {
        userText: Suite.Turns.UserTwo,
        assistantText: Suite.Turns.AssistantTwo,
      });

      const emptyJson = JSON.stringify({ items: [], relationships: [], pacts: [] });
      const { client, calls } = createFakeClient([
        { text: emptyJson, truncated: true },
        { text: emptyJson, truncated: true },
        emptyJson,
        emptyJson,
        emptyJson,
        emptyJson,
      ]);
      const extractor = new WorldStateExtractorService({
        store: world.store,
        client,
        scribeService: world.scribeService,
      });

      const halvedResult = await extractor.extractPendingTurns({ campaignId: world.campaign.id });
      assert.equal(halvedResult.ran, true);
      assert.equal(halvedResult.lastTurnSeq, Suite.Four);
      assert.equal(calls.length, Suite.Five + Suite.One);
      assert.equal(calls[Suite.Zero].messages[Suite.One].content.includes(Suite.Markers.TurnFour), true);
      assert.equal(calls[Suite.One].messages[Suite.One].content.includes(Suite.Markers.TurnTwo), true);
      assert.equal(calls[Suite.One].messages[Suite.One].content.includes(Suite.Markers.TurnThree), false);
      assert.equal(calls[Suite.Two].messages[Suite.One].content.includes(Suite.Markers.TurnOne), true);
      assert.equal(calls[Suite.Two].messages[Suite.One].content.includes(Suite.Markers.TurnTwo), false);

      world.store.setCampaignWorldStateLastTurnSeq(world.campaign.id, Suite.Three);
      const { client: singleTruncClient } = createFakeClient([{ text: emptyJson, truncated: true }]);
      const singleTruncExtractor = new WorldStateExtractorService({
        store: world.store,
        client: singleTruncClient,
        scribeService: world.scribeService,
      });
      await assert.rejects(
        () => singleTruncExtractor.extractPendingTurns({ campaignId: world.campaign.id }),
        Suite.Errors.TruncatedExtract,
      );
    } finally {
      world.store.close();
    }
  });

  it('advances watermark on flashback-only pending turns with zero LLM calls and isolates interleaved flashbacks', async () => {
    const flashbackOnlyWorld = createSeededWorld();
    try {
      addTurnPair(flashbackOnlyWorld.store, flashbackOnlyWorld.campaign.id, flashbackOnlyWorld, {
        userText: Suite.Turns.FlashbackUser,
        assistantText: Suite.Turns.FlashbackAssistant,
        flashbackId: Suite.Turns.FlashbackId,
      });
      const { client, calls } = createFakeClient([]);
      const extractor = new WorldStateExtractorService({
        store: flashbackOnlyWorld.store,
        client,
        scribeService: flashbackOnlyWorld.scribeService,
      });

      const skipped = await extractor.extractPendingTurns({ campaignId: flashbackOnlyWorld.campaign.id });
      assert.equal(skipped.ran, false);
      assert.equal(skipped.skippedReason, WorldStateExtractorService.Settings.SkippedReason.NoPresentTurns);
      assert.equal(skipped.lastTurnSeq, Suite.Two);
      assert.equal(calls.length, Suite.Zero);
      assert.equal(flashbackOnlyWorld.store.getCampaign(flashbackOnlyWorld.campaign.id).worldStateLastTurnSeq, Suite.Two);
    } finally {
      flashbackOnlyWorld.store.close();
    }

    const interleavedWorld = createSeededWorld();
    try {
      const presentOne = addTurnPair(interleavedWorld.store, interleavedWorld.campaign.id, interleavedWorld, {
        userText: Suite.Turns.UserOne,
        assistantText: Suite.Turns.AssistantOne,
      });
      const flashbackPair = addTurnPair(interleavedWorld.store, interleavedWorld.campaign.id, interleavedWorld, {
        userText: Suite.Turns.FlashbackUser,
        assistantText: Suite.Turns.FlashbackAssistant,
        flashbackId: Suite.Turns.FlashbackId,
      });
      const presentTwo = addTurnPair(interleavedWorld.store, interleavedWorld.campaign.id, interleavedWorld, {
        userText: Suite.Turns.TurnThreeUser,
        assistantText: Suite.Turns.TurnThreeAssistant,
      });

      const batchOneReply = JSON.stringify({
        items: [
          {
            op: WorldStateExtractorService.Settings.ItemOps.Add,
            turnSeq: presentOne.assistantTurn.seq,
            name: Suite.Items.Lantern,
            holderKind: ItemHolderKind.Character,
            holder: Suite.PlayerName,
          },
        ],
        relationships: [],
        pacts: [],
      });
      const batchTwoReply = JSON.stringify({
        items: [
          {
            op: WorldStateExtractorService.Settings.ItemOps.Add,
            turnSeq: presentTwo.assistantTurn.seq,
            name: Suite.Items.AuditCompass,
            holderKind: ItemHolderKind.Character,
            holder: Suite.PlayerName,
          },
        ],
        relationships: [],
        pacts: [],
      });
      const { client, calls } = createFakeClient([batchOneReply, batchTwoReply]);
      const extractor = new WorldStateExtractorService({
        store: interleavedWorld.store,
        client,
        scribeService: interleavedWorld.scribeService,
      });

      const result = await extractor.extractPendingTurns({ campaignId: interleavedWorld.campaign.id });
      assert.equal(result.ran, true);
      assert.equal(result.appliedCount, Suite.Two);
      assert.equal(result.lastTurnSeq, presentTwo.assistantTurn.seq);
      assert.equal(calls.length, Suite.Two);
      assert.equal(calls[Suite.Zero].messages[Suite.One].content.includes(`[#${flashbackPair.userTurn.seq}]`), false);
      assert.equal(calls[Suite.One].messages[Suite.One].content.includes(`[#${flashbackPair.userTurn.seq}]`), false);
    } finally {
      interleavedWorld.store.close();
    }
  });

  it('captures per-turn rollback snapshots restored by deleteLastTurnPair and runs auditScene end-to-end', async () => {
    const world = createSeededWorld({ replyReserve: Suite.LowReplyReserve });
    try {
      const pairOne = addTurnPair(world.store, world.campaign.id, world, {
        userText: Suite.Turns.UserOne,
        assistantText: Suite.Turns.AssistantOne,
      });
      const pairTwo = addTurnPair(world.store, world.campaign.id, world, {
        userText: Suite.Turns.UserTwo,
        assistantText: Suite.Turns.AssistantTwo,
      });

      const extractReply = JSON.stringify({
        items: [
          {
            op: WorldStateExtractorService.Settings.ItemOps.Add,
            turnSeq: pairOne.assistantTurn.seq,
            name: Suite.Items.Lantern,
            holderKind: ItemHolderKind.Character,
            holder: Suite.PlayerName,
          },
          {
            op: WorldStateExtractorService.Settings.ItemOps.Add,
            turnSeq: pairTwo.assistantTurn.seq,
            name: Suite.Items.VaultLedgers,
            holderKind: ItemHolderKind.Character,
            holder: Suite.CompanionName,
          },
        ],
        relationships: [],
        pacts: [],
      });

      const auditReply = JSON.stringify({
        items: [
          {
            op: WorldStateExtractorService.Settings.ItemOps.Add,
            name: Suite.Items.AuditCompass,
            holderKind: ItemHolderKind.Character,
            holder: Suite.PlayerName,
            description: Suite.Items.AuditCompassDesc,
            hidden: true,
          },
          {
            op: WorldStateExtractorService.Settings.ItemOps.Reveal,
            code: Suite.Codes.ItemOne,
            target: Suite.CompanionName,
          },
          {
            op: WorldStateExtractorService.Settings.ItemOps.Move,
            code: Suite.Codes.ItemUnknown,
            holderKind: ItemHolderKind.Character,
            holder: Suite.CompanionName,
          },
        ],
        relationships: [],
        pacts: [],
      });

      const auditRepairReply = JSON.stringify({
        items: [
          {
            op: WorldStateExtractorService.Settings.ItemOps.Add,
            name: Suite.Items.AuditCompass,
            holderKind: ItemHolderKind.Character,
            holder: Suite.PlayerName,
            description: Suite.Items.AuditCompassDesc,
            hidden: true,
          },
          {
            op: WorldStateExtractorService.Settings.ItemOps.Reveal,
            code: Suite.Codes.ItemOne,
            target: Suite.CompanionName,
          },
          {
            op: WorldStateExtractorService.Settings.ItemOps.Move,
            code: Suite.Codes.ItemUnknown,
            holderKind: ItemHolderKind.Character,
            holder: Suite.CompanionName,
          },
        ],
        relationships: [],
        pacts: [],
      });

      const { client, calls } = createFakeClient([extractReply, auditReply, auditRepairReply], { store: world.store });
      const { serverLog, warnings } = createFakeServerLog();
      const extractor = new WorldStateExtractorService({
        store: world.store,
        client,
        scribeService: world.scribeService,
        serverLog,
      });

      await extractor.extractPendingTurns({ campaignId: world.campaign.id });
      assert.equal(world.store.worldState.listItems(world.campaign.id, { status: ItemStatus.Active }).total, Suite.Two);

      const auditResult = await extractor.auditScene({
        campaignId: world.campaign.id,
        sceneNumber: Suite.One,
        force: false,
        snapshotTurnId: pairTwo.assistantTurn.id,
      });
      assert.equal(auditResult.ran, true);
      assert.equal(auditResult.sceneNumber, Suite.One);
      assert.equal(auditResult.appliedCount, Suite.Two);
      assert.equal(auditResult.rejectedCount, Suite.One);
      assert.equal(auditResult.warnings.length, Suite.Zero);
      assertLoneRejectionLogged(warnings[Suite.Zero], Suite.UnknownCodeFragment);
      assert.equal(calls[Suite.One].model, Suite.Models.BookPass);
      assert.equal(calls[Suite.One].maxTokens, Suite.ExpectedMaxTokens);
      assert.equal(calls[Suite.One].maxReasoningHeadroom, Suite.ExpectedReasoningHeadroom);
      assert.equal(calls[Suite.One].logContext.action, ReplyLogAction.WorldStateAudit);
      assert.equal(calls[Suite.Two].logContext.action, ReplyLogAction.WorldStateAuditRepair);
      assert.equal(warnings.length, Suite.One);
      assert.equal(warnings[Suite.Zero].fields.mode, WorldStateExtractorService.Settings.Mode.Audit);

      assert.equal(world.store.worldState.listItems(world.campaign.id, { status: ItemStatus.Active }).total, Suite.Three);

      world.store.deleteLastTurnPair(world.campaign.id);
      const afterRollback = world.store.worldState.listItems(world.campaign.id, { status: ItemStatus.Active }).items;
      assert.equal(afterRollback.length, Suite.One);
      assert.equal(afterRollback[Suite.Zero].name, Suite.Items.Lantern);
      assert.equal(world.store.getCampaign(world.campaign.id).worldStateLastTurnSeq, pairOne.assistantTurn.seq);

      const { client: truncAuditClient } = createFakeClient([{ text: auditReply, truncated: true }]);
      const truncAuditExtractor = new WorldStateExtractorService({
        store: world.store,
        client: truncAuditClient,
        scribeService: world.scribeService,
      });
      await assert.rejects(
        () => truncAuditExtractor.auditScene({ campaignId: world.campaign.id, sceneNumber: Suite.One }),
        Suite.Errors.TruncatedAudit,
      );
    } finally {
      world.store.close();
    }
  });

  it('promotes Cast-linked Scribe subject aliases to canonical character refs across items, storage, pinned relations, pacts, and reveals', async () => {
    const world = createSeededWorld();
    try {
      const pairOne = addTurnPair(world.store, world.campaign.id, world, {
        userText: Suite.Turns.UserOne,
        assistantText: Suite.Turns.AssistantOne,
      });

      const bookLog = ScribeLogCore.create();
      const emptyState = ScribeReplay.run(bookLog, []);
      const synced = ScribeLogCore.syncCharacterSubject(bookLog, emptyState, {
        subjectId: Suite.LinkedSubjectId,
        name: Suite.LinkedSubjectShortAlias,
        aliases: [Suite.LinkedSubjectAlias],
      });
      world.store.saveScribeBook(world.campaign.id, {
        bookJson: JSON.stringify(bookLog),
        lastTurnSeq: Suite.Zero,
        dirty: false,
      });
      world.store.updateCharacter(world.campaign.id, world.frost.id, {
        scribeSubjectId: synced.subjectId,
      });

      const hiddenItem = world.store.worldState.createItem(world.campaign.id, {
        name: Suite.Items.Lantern,
        holderKind: ItemHolderKind.Character,
        holderRef: world.lysandra.id,
        holderLabel: world.lysandra.name,
        visibility: WorldStateVisibility.Hidden,
      });
      world.store.worldState.upsertRelationship(world.campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: world.collette.id,
        fromLabel: world.collette.name,
        toKind: EntityRefKind.Character,
        toRef: world.frost.id,
        toLabel: world.frost.name,
        bond: Suite.Relationships.PinnedStance,
        pinned: true,
      });

      const aliasPayload = JSON.stringify({
        items: [
          {
            op: WorldStateExtractorService.Settings.ItemOps.Add,
            turnSeq: pairOne.userTurn.seq,
            name: Suite.Items.VaultLedgers,
            holderKind: ItemHolderKind.Character,
            holder: Suite.LinkedSubjectAlias,
          },
          {
            op: WorldStateExtractorService.Settings.ItemOps.Add,
            turnSeq: pairOne.userTurn.seq,
            name: Suite.Items.Silver,
            holderKind: ItemHolderKind.Storage,
            holder: Suite.LinkedSubjectShortAlias,
            container: Suite.Items.VoidContainer,
            quantityText: Suite.Items.InitialSilverQty,
          },
          {
            op: WorldStateExtractorService.Settings.ItemOps.Reveal,
            turnSeq: pairOne.assistantTurn.seq,
            code: hiddenItem.code,
            target: Suite.LinkedSubjectAlias,
          },
        ],
        relationships: [
          {
            op: WorldStateExtractorService.Settings.RelationshipOps.Root,
            turnSeq: pairOne.assistantTurn.seq,
            from: Suite.WitnessName,
            to: Suite.LinkedSubjectAlias,
            bond: Suite.Relationships.UpdatedStance,
          },
        ],
        pacts: [
          {
            op: WorldStateExtractorService.Settings.PactOps.Add,
            turnSeq: pairOne.assistantTurn.seq,
            from: Suite.LinkedSubjectAlias,
            to: Suite.CompanionName,
            summary: Suite.Pacts.InitialSummary,
          },
        ],
      });

      const repairedWithoutPinnedRel = JSON.stringify({
        items: [
          {
            op: WorldStateExtractorService.Settings.ItemOps.Add,
            turnSeq: pairOne.userTurn.seq,
            name: Suite.Items.VaultLedgers,
            holderKind: ItemHolderKind.Character,
            holder: Suite.LinkedSubjectAlias,
          },
          {
            op: WorldStateExtractorService.Settings.ItemOps.Add,
            turnSeq: pairOne.userTurn.seq,
            name: Suite.Items.Silver,
            holderKind: ItemHolderKind.Storage,
            holder: Suite.LinkedSubjectShortAlias,
            container: Suite.Items.VoidContainer,
            quantityText: Suite.Items.InitialSilverQty,
          },
          {
            op: WorldStateExtractorService.Settings.ItemOps.Reveal,
            turnSeq: pairOne.assistantTurn.seq,
            code: hiddenItem.code,
            target: Suite.LinkedSubjectAlias,
          },
        ],
        relationships: [],
        pacts: [
          {
            op: WorldStateExtractorService.Settings.PactOps.Add,
            turnSeq: pairOne.assistantTurn.seq,
            from: Suite.LinkedSubjectAlias,
            to: Suite.CompanionName,
            summary: Suite.Pacts.InitialSummary,
          },
        ],
      });

      const { client, calls } = createFakeClient([aliasPayload, repairedWithoutPinnedRel], { store: world.store });
      const extractor = new WorldStateExtractorService({
        store: world.store,
        client,
        scribeService: world.scribeService,
      });

      const result = await extractor.extractPendingTurns({ campaignId: world.campaign.id });
      assert.equal(calls.length, Suite.Two);
      assert.equal(calls[Suite.One].messages[Suite.One].content.includes(Suite.PinnedWarningFragment), true);
      assert.equal(result.appliedCount, Suite.Four);
      assert.equal(result.rejectedCount, Suite.Zero);

      const allRelationships = world.store.worldState.listRelationships(world.campaign.id).relationships;
      assert.equal(allRelationships.length, Suite.One);
      assert.equal(allRelationships[Suite.Zero].bond, Suite.Relationships.PinnedStance);

      const allItems = world.store.worldState.listItems(world.campaign.id, { status: ItemStatus.Active }).items;
      const ledgers = allItems.find((item) => item.name === Suite.Items.VaultLedgers);
      assert.equal(ledgers.holderKind, ItemHolderKind.Character);
      assert.equal(ledgers.holderRef, world.frost.id);
      assert.equal(ledgers.holderLabel, world.frost.name);

      const silver = allItems.find((item) => item.name === Suite.Items.Silver);
      assert.equal(silver.holderKind, ItemHolderKind.Storage);
      assert.equal(silver.holderRef, `${EntityRefKind.Character}:${world.frost.id}:${Suite.Items.VoidContainer}`);
      assert.equal(silver.holderLabel, `${world.frost.name} (${Suite.Items.VoidContainer})`);

      const revealedLantern = world.store.worldState.getItem(world.campaign.id, hiddenItem.code);
      assert.equal(
        revealedLantern.knowers.some(
          (knower) => knower.knowerKind === EntityRefKind.Character && knower.knowerRef === world.frost.id,
        ),
        true,
      );

      const pacts = world.store.worldState.listPacts(world.campaign.id, { status: PactStatus.Active }).pacts;
      assert.equal(pacts.length, Suite.One);
      assert.equal(pacts[Suite.Zero].fromKind, EntityRefKind.Character);
      assert.equal(pacts[Suite.Zero].fromRef, world.frost.id);
      assert.equal(pacts[Suite.Zero].fromLabel, world.frost.name);
    } finally {
      world.store.close();
    }
  });

  it('validates out-of-order turnSeq ops chronologically while preserving original opPath diagnostics', async () => {
    const world = createSeededWorld();
    try {
      const pairOne = addTurnPair(world.store, world.campaign.id, world, {
        userText: Suite.Turns.UserOne,
        assistantText: Suite.Turns.AssistantOne,
      });
      const itemOne = world.store.worldState.createItem(world.campaign.id, {
        name: Suite.Items.Silver,
        quantityText: Suite.Items.InitialSilverQty,
        holderKind: ItemHolderKind.Character,
        holderRef: world.frost.id,
        holderLabel: world.frost.name,
      });

      const invalidChronology = JSON.stringify({
        items: [
          {
            op: WorldStateExtractorService.Settings.ItemOps.Split,
            turnSeq: pairOne.assistantTurn.seq,
            code: itemOne.code,
            remaining: Suite.ZeroNumber,
            branches: [
              {
                holderKind: ItemHolderKind.Character,
                holder: Suite.CompanionName,
                quantityText: Suite.Items.SplitBranchOneQty,
              },
            ],
          },
          {
            op: WorldStateExtractorService.Settings.ItemOps.Remove,
            turnSeq: pairOne.userTurn.seq,
            code: itemOne.code,
            status: ItemStatus.Destroyed,
            reason: Suite.Items.RemovedReason,
          },
        ],
        relationships: [
          {
            op: WorldStateExtractorService.Settings.RelationshipOps.Root,
            turnSeq: pairOne.assistantTurn.seq,
            from: Suite.PlayerName,
            to: Suite.CompanionName,
            bond: Suite.ChronoStance,
            hidden: true,
          },
          {
            op: WorldStateExtractorService.Settings.RelationshipOps.Reveal,
            turnSeq: pairOne.userTurn.seq,
            from: Suite.PlayerName,
            to: Suite.CompanionName,
            target: Suite.WitnessName,
          },
        ],
        pacts: [],
      });

      const validOutOfOrderChronology = JSON.stringify({
        items: [
          {
            op: WorldStateExtractorService.Settings.ItemOps.Remove,
            turnSeq: pairOne.assistantTurn.seq,
            code: itemOne.code,
            status: ItemStatus.Destroyed,
            reason: Suite.Items.RemovedReason,
          },
          {
            op: WorldStateExtractorService.Settings.ItemOps.Move,
            turnSeq: pairOne.userTurn.seq,
            code: itemOne.code,
            holderKind: ItemHolderKind.Character,
            holder: Suite.CompanionName,
          },
        ],
        relationships: [
          {
            op: WorldStateExtractorService.Settings.RelationshipOps.Reveal,
            turnSeq: pairOne.assistantTurn.seq,
            from: Suite.PlayerName,
            to: Suite.CompanionName,
            target: Suite.WitnessName,
          },
          {
            op: WorldStateExtractorService.Settings.RelationshipOps.Root,
            turnSeq: pairOne.userTurn.seq,
            from: Suite.PlayerName,
            to: Suite.CompanionName,
            bond: Suite.ChronoStance,
            hidden: true,
          },
        ],
        pacts: [],
      });

      const { client, calls } = createFakeClient([invalidChronology, validOutOfOrderChronology], { store: world.store });
      const extractor = new WorldStateExtractorService({
        store: world.store,
        client,
        scribeService: world.scribeService,
      });

      const result = await extractor.extractPendingTurns({ campaignId: world.campaign.id });
      assert.equal(calls.length, Suite.Two);
      const repairPrompt = calls[Suite.One].messages[Suite.One].content;
      assert.equal(repairPrompt.includes(Suite.ChronoPathItemZero), true);
      assert.equal(repairPrompt.includes(Suite.ChronoPathRelOne), true);
      assert.equal(result.appliedCount, Suite.Four);
      assert.equal(result.rejectedCount, Suite.Zero);
      assert.equal(result.warnings.length, Suite.Zero);

      const finalItem = world.store.worldState.getItem(world.campaign.id, itemOne.code);
      assert.equal(finalItem.holderRef, world.lysandra.id);
      assert.equal(finalItem.status, ItemStatus.Destroyed);

      const finalRelation = world.store.worldState.getRelationshipByPair(
        world.campaign.id,
        EntityRefKind.Character,
        world.frost.id,
        EntityRefKind.Character,
        world.lysandra.id,
      );
      assert.equal(finalRelation.bond, Suite.ChronoStance);
      assert.equal(finalRelation.knowers.some((knower) => knower.knowerRef === world.collette.id), true);
    } finally {
      world.store.close();
    }
  });

  it('rejects oversized storage holderRef and oversized container into FormatRepair instead of crashing SQLite', async () => {
    const world = createSeededWorld();
    try {
      const pairOne = addTurnPair(world.store, world.campaign.id, world, {
        userText: Suite.Turns.UserOne,
        assistantText: Suite.Turns.AssistantOne,
      });
      const longContainer = Suite.ContainerFillChar.repeat(Suite.LongContainerLen);
      const overMaxContainer = Suite.ContainerFillChar.repeat(Suite.OverMaxContainerLen);

      const overflowReply = JSON.stringify({
        items: [
          {
            op: WorldStateExtractorService.Settings.ItemOps.Add,
            turnSeq: pairOne.userTurn.seq,
            name: Suite.Items.Silver,
            holderKind: ItemHolderKind.Storage,
            holder: Suite.PlayerName,
            container: longContainer,
          },
          {
            op: WorldStateExtractorService.Settings.ItemOps.Add,
            turnSeq: pairOne.assistantTurn.seq,
            name: Suite.Items.Lantern,
            holderKind: ItemHolderKind.Storage,
            holder: Suite.PlayerName,
            container: overMaxContainer,
          },
        ],
        relationships: [],
        pacts: [],
      });

      const repairedReply = JSON.stringify({
        items: [
          {
            op: WorldStateExtractorService.Settings.ItemOps.Add,
            turnSeq: pairOne.userTurn.seq,
            name: Suite.Items.Silver,
            holderKind: ItemHolderKind.Storage,
            holder: Suite.PlayerName,
            container: Suite.Items.VoidContainer,
          },
        ],
        relationships: [],
        pacts: [],
      });

      const { client, calls } = createFakeClient([overflowReply, repairedReply], { store: world.store });
      const extractor = new WorldStateExtractorService({
        store: world.store,
        client,
        scribeService: world.scribeService,
      });

      const result = await extractor.extractPendingTurns({ campaignId: world.campaign.id });
      assert.equal(calls.length, Suite.Two);
      const repairPrompt = calls[Suite.One].messages[Suite.One].content;
      assert.equal(repairPrompt.includes(Suite.StorageRefOverflowFragment), true);
      assert.equal(repairPrompt.includes(Suite.ContainerMaxLengthFragment), true);
      assert.equal(result.appliedCount, Suite.One);
      assert.equal(result.rejectedCount, Suite.Zero);
    } finally {
      world.store.close();
    }
  });

  it('logs Batch 1 rejected-op warnings immediately when Batch 2 throws on a multi-batch extract', async () => {
    const world = createSeededWorld();
    try {
      for (let pairIndex = Suite.Zero; pairIndex < Suite.Six; pairIndex += Suite.One) {
        addTurnPair(world.store, world.campaign.id, world, {
          userText: Suite.Turns.UserOne,
          assistantText: Suite.Turns.AssistantOne,
        });
      }

      const batchOnePartial = JSON.stringify({
        items: [
          {
            op: WorldStateExtractorService.Settings.ItemOps.Add,
            turnSeq: Suite.One,
            name: Suite.Items.Lantern,
            holderKind: ItemHolderKind.Character,
            holder: Suite.PlayerName,
          },
          {
            op: WorldStateExtractorService.Settings.ItemOps.Move,
            turnSeq: Suite.Two,
            code: Suite.Codes.ItemUnknown,
            holderKind: ItemHolderKind.Character,
            holder: Suite.CompanionName,
          },
        ],
        relationships: [],
        pacts: [],
      });

      let callCount = Suite.Zero;
      const throwingSecondBatchClient = {
        /**
         * @returns {Promise<object>}
         * @throws {Error}
         */
        async complete() {
          callCount += Suite.One;
          if (callCount <= Suite.Two) {
            return {
              text: batchOnePartial,
              truncated: false,
              spendId: `${Suite.FakeSpendPrefix}${callCount}`,
              usage: {
                promptTokens: Suite.SmallPromptTokens,
                completionTokens: Suite.SmallCompletionTokens,
                costUsd: Suite.SmallCostUsd,
              },
            };
          }
          throw new Error(Suite.BatchTwoBoom);
        },
      };

      const { serverLog, warnings } = createFakeServerLog();
      const extractor = new WorldStateExtractorService({
        store: world.store,
        client: throwingSecondBatchClient,
        scribeService: world.scribeService,
        serverLog,
      });

      await assert.rejects(
        () => extractor.extractPendingTurns({ campaignId: world.campaign.id }),
        new RegExp(Suite.BatchTwoBoom),
      );
      assert.equal(world.store.getCampaign(world.campaign.id).worldStateLastTurnSeq, Suite.Ten);
      assert.equal(warnings.length, Suite.One);
      assert.equal(warnings[Suite.Zero].scope, WorldStateExtractorService.Settings.LogScope.RejectedOps);
      assert.equal(warnings[Suite.Zero].fields.rejectedCount, Suite.One);
    } finally {
      world.store.close();
    }
  });

  it('rejects all 7 relationship ops targeting Main Cast owners with exact warning and zero DB mutation while accepting non-Main-Cast ops in the same batch', async () => {
    const world = createSeededWorld();
    try {
      const pairOne = addTurnPair(world.store, world.campaign.id, world, {
        userText: Suite.Turns.UserOne,
        assistantText: Suite.Turns.AssistantOne,
      });
      const mainRel = world.store.worldState.upsertRelationship(world.campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: world.lysandra.id,
        fromLabel: world.lysandra.name,
        toKind: EntityRefKind.Character,
        toRef: world.frost.id,
        toLabel: world.frost.name,
        bond: Suite.TreeFixtures.MainBond,
        visibility: WorldStateVisibility.Hidden,
      });
      const mainFacet = world.store.worldState.createFacet(world.campaign.id, mainRel.id, {
        kind: RelationshipFacetKind.Distrusts,
        strength: RelationshipFacetStrength.Steady,
        text: Suite.TreeFixtures.MainFacetText,
        visibility: WorldStateVisibility.Hidden,
      });
      const mainMilestone = world.store.worldState.createMilestone(world.campaign.id, mainRel.id, {
        summary: Suite.TreeFixtures.MainMilestoneSummary,
        weight: RelationshipMilestoneWeight.Core,
        visibility: WorldStateVisibility.Hidden,
      });

      const relOps = WorldStateExtractorService.Settings.RelationshipOps;
      const mixedBatchReply = JSON.stringify({
        items: [],
        relationships: [
          {
            op: relOps.Root,
            turnSeq: pairOne.assistantTurn.seq,
            from: Suite.CompanionName,
            to: Suite.PlayerName,
            bond: Suite.TreeFixtures.MainMutatedBond,
          },
          {
            op: relOps.FacetAdd,
            turnSeq: pairOne.assistantTurn.seq,
            from: Suite.CompanionName,
            to: Suite.PlayerName,
            kind: RelationshipFacetKind.Likes,
            strength: RelationshipFacetStrength.Faint,
            text: Suite.TreeFixtures.MainMutatedFacetText,
          },
          {
            op: relOps.FacetUpdate,
            turnSeq: pairOne.assistantTurn.seq,
            code: mainFacet.code,
            text: Suite.TreeFixtures.MainMutatedFacetText,
          },
          {
            op: relOps.FacetFade,
            turnSeq: pairOne.assistantTurn.seq,
            code: mainFacet.code,
          },
          {
            op: relOps.Milestone,
            turnSeq: pairOne.assistantTurn.seq,
            code: mainRel.code,
            summary: Suite.TreeFixtures.MainMutatedMilestone,
            weight: RelationshipMilestoneWeight.Notable,
          },
          {
            op: relOps.Reveal,
            turnSeq: pairOne.assistantTurn.seq,
            code: mainFacet.code,
            target: Suite.Relationships.PublicTarget,
          },
          {
            op: relOps.Conceal,
            turnSeq: pairOne.assistantTurn.seq,
            code: mainMilestone.code,
            reason: Suite.TreeFixtures.ConcealReason,
          },
          {
            op: relOps.Reveal,
            turnSeq: pairOne.assistantTurn.seq,
            code: mainRel.code,
            target: Suite.Relationships.PublicTarget,
          },
          {
            op: relOps.Root,
            turnSeq: pairOne.assistantTurn.seq,
            from: Suite.WitnessName,
            to: Suite.PlayerName,
            bond: Suite.TreeFixtures.RecurringBond,
            temperature: Suite.TreeFixtures.RecurringTemp,
          },
        ],
        pacts: [],
      });

      const { client, calls } = createFakeClient([mixedBatchReply], { store: world.store });
      const { serverLog, warnings } = createFakeServerLog();
      const extractor = new WorldStateExtractorService({
        store: world.store,
        client,
        scribeService: world.scribeService,
        serverLog,
      });

      const result = await extractor.extractPendingTurns({ campaignId: world.campaign.id });
      assert.equal(calls.length, Suite.One);
      assert.equal(result.ran, true);
      assert.equal(result.appliedCount, Suite.One);
      assert.equal(result.rejectedCount, Suite.Eight);

      const mainCastWarnings = warnings.filter(
        (entry) => entry.scope === WorldStateExtractorService.Settings.LogEvents.MainCastRelationRejected,
      );
      assert.equal(mainCastWarnings.length, Suite.Eight);
      for (const warningEntry of mainCastWarnings) {
        assert.equal(warningEntry.fields.message, Suite.MainCastRejectedMessage);
      }

      const untouchedMainRel = world.store.worldState.getRelationship(world.campaign.id, mainRel.id);
      assert.equal(untouchedMainRel.bond, Suite.TreeFixtures.MainBond);
      assert.equal(untouchedMainRel.visibility, WorldStateVisibility.Hidden);
      assert.equal(untouchedMainRel.facets.length, Suite.One);
      assert.equal(untouchedMainRel.facets[Suite.Zero].text, Suite.TreeFixtures.MainFacetText);
      assert.equal(untouchedMainRel.facets[Suite.Zero].status, RelationshipFacetStatus.Active);
      assert.equal(untouchedMainRel.facets[Suite.Zero].visibility, WorldStateVisibility.Hidden);
      assert.equal(untouchedMainRel.milestones.length, Suite.One);
      assert.equal(untouchedMainRel.milestones[Suite.Zero].summary, Suite.TreeFixtures.MainMilestoneSummary);

      const savedRecurring = world.store.worldState.getRelationshipByPair(
        world.campaign.id,
        EntityRefKind.Character,
        world.collette.id,
        EntityRefKind.Character,
        world.frost.id,
      );
      assert.notEqual(savedRecurring, null);
      assert.equal(savedRecurring.bond, Suite.TreeFixtures.RecurringBond);
      assert.equal(savedRecurring.temperature, Suite.TreeFixtures.RecurringTemp);
      assert.equal(savedRecurring.visibility, WorldStateVisibility.Public);
    } finally {
      world.store.close();
    }
  });

  it('applies full relationship tree ops (root, facet_add, facet_update, facet_fade, milestone, reveal/conceal on R#/RF#/RM#) for Recurring, Walk-on NPC, and Subject while protecting pinned facets', async () => {
    const world = createSeededWorld();
    try {
      const pairOne = addTurnPair(world.store, world.campaign.id, world, {
        userText: Suite.Turns.UserOne,
        assistantText: Suite.Turns.AssistantOne,
      });
      const pairTwo = addTurnPair(world.store, world.campaign.id, world, {
        userText: Suite.Turns.UserTwo,
        assistantText: Suite.Turns.AssistantTwo,
      });

      const relOps = WorldStateExtractorService.Settings.RelationshipOps;
      const firstReply = JSON.stringify({
        items: [],
        relationships: [
          {
            op: relOps.Root,
            turnSeq: pairOne.userTurn.seq,
            from: Suite.WitnessName,
            to: Suite.PlayerName,
            bond: Suite.TreeFixtures.RecurringBond,
            temperature: Suite.TreeFixtures.RecurringTemp,
          },
          {
            op: relOps.FacetAdd,
            turnSeq: pairOne.assistantTurn.seq,
            from: Suite.WitnessName,
            to: Suite.PlayerName,
            kind: RelationshipFacetKind.Respects,
            strength: RelationshipFacetStrength.Steady,
            text: Suite.TreeFixtures.RecurringFacetText,
          },
          {
            op: relOps.Root,
            turnSeq: pairOne.userTurn.seq,
            from: Suite.NpcName,
            to: Suite.PlayerName,
            bond: Suite.TreeFixtures.NpcBond,
          },
          {
            op: relOps.FacetAdd,
            turnSeq: pairOne.assistantTurn.seq,
            from: Suite.NpcName,
            to: Suite.PlayerName,
            kind: RelationshipFacetKind.Trusts,
            strength: RelationshipFacetStrength.Faint,
            text: Suite.TreeFixtures.NpcFacetText,
            hidden: true,
          },
          {
            op: relOps.Root,
            turnSeq: pairOne.assistantTurn.seq,
            from: Suite.TreeFixtures.SubjectName,
            to: Suite.PlayerName,
            bond: Suite.TreeFixtures.SubjectBond,
          },
        ],
        pacts: [],
      });

      const { client: firstClient } = createFakeClient([firstReply], { store: world.store });
      const firstExtractor = new WorldStateExtractorService({
        store: world.store,
        client: firstClient,
        scribeService: world.scribeService,
      });
      const firstOutcome = await firstExtractor.extractPendingTurns({
        campaignId: world.campaign.id,
        upToSeq: pairOne.assistantTurn.seq,
      });
      assert.equal(firstOutcome.appliedCount, Suite.Five);
      assert.equal(firstOutcome.rejectedCount, Suite.Zero);

      const recurringRel = world.store.worldState.getRelationshipByPair(
        world.campaign.id,
        EntityRefKind.Character,
        world.collette.id,
        EntityRefKind.Character,
        world.frost.id,
      );
      assert.equal(recurringRel.visibility, WorldStateVisibility.Public);
      assert.equal(recurringRel.facets.length, Suite.One);
      assert.equal(recurringRel.facets[Suite.Zero].visibility, WorldStateVisibility.Public);
      const recurringFacet = recurringRel.facets[Suite.Zero];

      const npcRel = world.store.worldState.getRelationshipByPair(
        world.campaign.id,
        EntityRefKind.Npc,
        world.vorn.handle,
        EntityRefKind.Character,
        world.frost.id,
      );
      assert.equal(npcRel.facets.length, Suite.One);
      assert.equal(npcRel.facets[Suite.Zero].visibility, WorldStateVisibility.Hidden);
      const npcFacet = npcRel.facets[Suite.Zero];

      const pinnedFacet = world.store.worldState.createFacet(world.campaign.id, npcRel.id, {
        kind: RelationshipFacetKind.Distrusts,
        strength: RelationshipFacetStrength.Deep,
        text: Suite.TreeFixtures.PinnedFacetText,
        pinned: true,
      });
      const seededMilestone = world.store.worldState.createMilestone(world.campaign.id, npcRel.id, {
        summary: Suite.TreeFixtures.SeededMilestoneSummary,
        weight: RelationshipMilestoneWeight.Notable,
        visibility: WorldStateVisibility.Hidden,
      });

      const secondInitialWithPinned = JSON.stringify({
        items: [],
        relationships: [
          {
            op: relOps.FacetUpdate,
            turnSeq: pairTwo.userTurn.seq,
            code: pinnedFacet.code,
            text: Suite.TreeFixtures.PinnedFacetUpdatedText,
          },
        ],
        pacts: [],
      });

      const secondRepaired = JSON.stringify({
        items: [],
        relationships: [
          {
            op: relOps.FacetUpdate,
            turnSeq: pairTwo.userTurn.seq,
            code: recurringFacet.code,
            kind: RelationshipFacetKind.Trusts,
            strength: RelationshipFacetStrength.Deep,
            text: Suite.TreeFixtures.RecurringFacetUpdatedText,
          },
          {
            op: relOps.Milestone,
            turnSeq: pairTwo.userTurn.seq,
            code: recurringRel.code,
            facetCode: recurringFacet.code,
            weight: RelationshipMilestoneWeight.Core,
            summary: Suite.TreeFixtures.RecurringMilestoneSummary,
          },
          {
            op: relOps.Conceal,
            turnSeq: pairTwo.assistantTurn.seq,
            code: recurringFacet.code,
            reason: Suite.TreeFixtures.ConcealReason,
          },
          {
            op: relOps.Reveal,
            turnSeq: pairTwo.assistantTurn.seq,
            code: npcFacet.code,
            target: Suite.Relationships.PublicTarget,
          },
          {
            op: relOps.FacetFade,
            turnSeq: pairTwo.assistantTurn.seq,
            code: npcFacet.code,
          },
          {
            op: relOps.Reveal,
            turnSeq: pairTwo.assistantTurn.seq,
            code: seededMilestone.code,
            target: Suite.Relationships.PublicTarget,
          },
        ],
        pacts: [],
      });

      const { client: secondClient, calls: secondCalls } = createFakeClient(
        [secondInitialWithPinned, secondRepaired],
        { store: world.store },
      );
      const secondExtractor = new WorldStateExtractorService({
        store: world.store,
        client: secondClient,
        scribeService: world.scribeService,
      });
      const secondOutcome = await secondExtractor.extractPendingTurns({ campaignId: world.campaign.id });
      assert.equal(secondCalls.length, Suite.Two);
      assert.equal(secondCalls[Suite.One].messages[Suite.One].content.includes(Suite.PinnedWarningFragment), true);
      assert.equal(secondOutcome.appliedCount, Suite.Six);
      assert.equal(secondOutcome.rejectedCount, Suite.Zero);

      const updatedRecurring = world.store.worldState.getRelationship(world.campaign.id, recurringRel.id);
      const updatedFacet = updatedRecurring.facets.find((facet) => facet.id === recurringFacet.id);
      assert.equal(updatedFacet.kind, RelationshipFacetKind.Trusts);
      assert.equal(updatedFacet.strength, RelationshipFacetStrength.Deep);
      assert.equal(updatedFacet.text, Suite.TreeFixtures.RecurringFacetUpdatedText);
      assert.equal(updatedFacet.visibility, WorldStateVisibility.Hidden);

      assert.equal(updatedRecurring.milestones.length, Suite.One);
      const createdMilestone = updatedRecurring.milestones[Suite.Zero];
      assert.equal(createdMilestone.facetId, recurringFacet.id);
      assert.equal(createdMilestone.weight, RelationshipMilestoneWeight.Core);
      assert.equal(createdMilestone.day, Suite.One);
      assert.equal(createdMilestone.sceneNumber, Suite.One);
      assert.equal(createdMilestone.turnSeq, pairTwo.userTurn.seq);
      assert.equal(createdMilestone.visibility, WorldStateVisibility.Public);

      const updatedNpc = world.store.worldState.getRelationship(world.campaign.id, npcRel.id);
      const fadedNpcFacet = updatedNpc.facets.find((facet) => facet.id === npcFacet.id);
      assert.equal(fadedNpcFacet.visibility, WorldStateVisibility.Public);
      assert.equal(fadedNpcFacet.status, RelationshipFacetStatus.Faded);
      const untouchedPinned = updatedNpc.facets.find((facet) => facet.id === pinnedFacet.id);
      assert.equal(untouchedPinned.text, Suite.TreeFixtures.PinnedFacetText);
      const revealedMilestone = updatedNpc.milestones.find((milestone) => milestone.id === seededMilestone.id);
      assert.equal(revealedMilestone.visibility, WorldStateVisibility.Public);
    } finally {
      world.store.close();
    }
  });

  it('rejects unpromoted Scribe subject aka targeting Main Cast via canonical resolution, annotates ownership roles in prompts, validates auditScene turnSeq, and handles blank facetCode and self-relationships', async () => {
    const world = createSeededWorld();
    try {
      world.store.updateCharacter(world.campaign.id, world.lysandra.id, {
        aliases: [Suite.TreeFixtures.UnpromotedSubjectLabel],
      });
      const bookLog = ScribeLogCore.create();
      const emptyState = ScribeReplay.run(bookLog, []);
      ScribeLogCore.syncCharacterSubject(bookLog, emptyState, {
        subjectId: Suite.TreeFixtures.UnpromotedSubjectId,
        name: Suite.TreeFixtures.UnpromotedSubjectLabel,
        aliases: [Suite.TreeFixtures.UnpromotedSubjectAka],
      });
      world.store.saveScribeBook(world.campaign.id, {
        bookJson: JSON.stringify(bookLog),
        lastTurnSeq: Suite.Zero,
        dirty: false,
      });

      const pairDayOne = addTurnPair(world.store, world.campaign.id, world, {
        userText: Suite.Turns.UserOne,
        assistantText: Suite.Turns.AssistantOne,
        sceneNumber: Suite.One,
        day: Suite.One,
      });
      const pairDayTwo = addTurnPair(world.store, world.campaign.id, world, {
        userText: Suite.Turns.UserTwo,
        assistantText: Suite.Turns.AssistantTwo,
        sceneNumber: Suite.One,
        day: Suite.Two,
      });

      const mainRel = world.store.worldState.upsertRelationship(world.campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: world.lysandra.id,
        fromLabel: world.lysandra.name,
        toKind: EntityRefKind.Character,
        toRef: world.frost.id,
        toLabel: world.frost.name,
        bond: Suite.TreeFixtures.MainBond,
        visibility: WorldStateVisibility.Hidden,
      });
      const recurringRel = world.store.worldState.upsertRelationship(world.campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: world.collette.id,
        fromLabel: world.collette.name,
        toKind: EntityRefKind.Character,
        toRef: world.frost.id,
        toLabel: world.frost.name,
        bond: Suite.TreeFixtures.RecurringBond,
        visibility: WorldStateVisibility.Public,
      });

      const relOps = WorldStateExtractorService.Settings.RelationshipOps;
      const akaMainCastOnlyReply = JSON.stringify({
        items: [],
        relationships: [
          {
            op: relOps.Root,
            turnSeq: pairDayOne.assistantTurn.seq,
            from: Suite.TreeFixtures.UnpromotedSubjectAka,
            to: Suite.PlayerName,
            bond: Suite.TreeFixtures.MainMutatedBond,
          },
        ],
        pacts: [],
      });

      const { client: h1Client, calls: h1Calls } = createFakeClient([akaMainCastOnlyReply], { store: world.store });
      const { serverLog: h1Log, warnings: h1Warnings } = createFakeServerLog();
      const h1Extractor = new WorldStateExtractorService({
        store: world.store,
        client: h1Client,
        scribeService: world.scribeService,
        serverLog: h1Log,
      });

      const h1Outcome = await h1Extractor.extractPendingTurns({
        campaignId: world.campaign.id,
        upToSeq: pairDayOne.assistantTurn.seq,
      });
      assert.equal(h1Calls.length, Suite.One);
      assert.equal(h1Outcome.appliedCount, Suite.Zero);
      assert.equal(h1Outcome.rejectedCount, Suite.One);
      assert.equal(
        h1Warnings.some(
          (entry) =>
            entry.scope === WorldStateExtractorService.Settings.LogEvents.MainCastRelationRejected &&
            entry.fields.message === Suite.MainCastRejectedMessage,
        ),
        true,
      );

      const userPrompt = h1Calls[Suite.Zero].messages[Suite.One].content;
      assert.equal(userPrompt.includes(Suite.TreeFixtures.RolePlayerTag), true);
      assert.equal(userPrompt.includes(Suite.TreeFixtures.RoleMainCastTag), true);
      assert.equal(userPrompt.includes(Suite.TreeFixtures.RoleRecurringTag), true);
      assert.equal(userPrompt.includes(mainRel.code), false);
      assert.equal(userPrompt.includes(Suite.TreeFixtures.MainBond), false);
      assert.equal(userPrompt.includes(recurringRel.code), true);
      assert.equal(userPrompt.includes(Suite.TreeFixtures.RecurringBond), true);

      const untouchedMain = world.store.worldState.getRelationship(world.campaign.id, mainRel.id);
      assert.equal(untouchedMain.bond, Suite.TreeFixtures.MainBond);
      assert.equal(untouchedMain.visibility, WorldStateVisibility.Hidden);
      assert.equal(
        world.store.worldState.listRelationships(world.campaign.id).relationships.length,
        Suite.Two,
      );

      const selfAndMainInitial = JSON.stringify({
        items: [],
        relationships: [
          {
            op: relOps.Root,
            turnSeq: pairDayTwo.userTurn.seq,
            from: Suite.WitnessName,
            to: Suite.WitnessName,
            bond: Suite.TreeFixtures.SelfRelationshipBond,
          },
          {
            op: relOps.Root,
            turnSeq: pairDayTwo.userTurn.seq,
            from: Suite.TreeFixtures.UnpromotedSubjectAka,
            to: Suite.PlayerName,
            bond: Suite.TreeFixtures.MainMutatedBond,
          },
        ],
        pacts: [],
      });
      const blankFacetRepaired = JSON.stringify({
        items: [],
        relationships: [
          {
            op: relOps.Milestone,
            turnSeq: pairDayTwo.userTurn.seq,
            code: recurringRel.code,
            facetCode: Suite.TreeFixtures.BlankFacetCode,
            weight: RelationshipMilestoneWeight.Notable,
            summary: Suite.TreeFixtures.RecurringMilestoneSummary,
          },
        ],
        pacts: [],
      });

      const { client: l2Client, calls: l2Calls } = createFakeClient(
        [selfAndMainInitial, blankFacetRepaired],
        { store: world.store },
      );
      const l2Extractor = new WorldStateExtractorService({
        store: world.store,
        client: l2Client,
        scribeService: world.scribeService,
      });
      const l2Outcome = await l2Extractor.extractPendingTurns({ campaignId: world.campaign.id });
      assert.equal(l2Calls.length, Suite.Two);
      const repairPrompt = l2Calls[Suite.One].messages[Suite.One].content;
      assert.equal(repairPrompt.includes(WorldStateExtractorService.Settings.Messages.SelfRelationshipNotAllowed), true);
      assert.equal(repairPrompt.includes(Suite.MainCastRejectedMessage), true);
      assert.equal(l2Outcome.appliedCount, Suite.One);
      assert.equal(l2Outcome.rejectedCount, Suite.Zero);

      const recurringAfterBlankFacet = world.store.worldState.getRelationship(world.campaign.id, recurringRel.id);
      assert.equal(recurringAfterBlankFacet.milestones.length, Suite.One);
      assert.equal(recurringAfterBlankFacet.milestones[Suite.Zero].facetId, null);

      const auditInitialReply = JSON.stringify({
        items: [],
        relationships: [
          {
            op: relOps.Milestone,
            turnSeq: pairDayOne.assistantTurn.seq,
            code: recurringRel.code,
            weight: RelationshipMilestoneWeight.Core,
            summary: Suite.TreeFixtures.AuditMilestoneDayOneSummary,
          },
          {
            op: relOps.Milestone,
            turnSeq: Suite.TreeFixtures.OutOfSceneTurnSeq,
            code: recurringRel.code,
            weight: RelationshipMilestoneWeight.Notable,
            summary: Suite.TreeFixtures.AuditMilestoneBadSeqSummary,
          },
        ],
        pacts: [],
      });
      const auditRepairedReply = JSON.stringify({
        items: [],
        relationships: [
          {
            op: relOps.Milestone,
            turnSeq: pairDayOne.assistantTurn.seq,
            code: recurringRel.code,
            weight: RelationshipMilestoneWeight.Core,
            summary: Suite.TreeFixtures.AuditMilestoneDayOneSummary,
          },
        ],
        pacts: [],
      });

      const { client: auditClient, calls: auditCalls } = createFakeClient(
        [auditInitialReply, auditRepairedReply],
        { store: world.store },
      );
      const auditExtractor = new WorldStateExtractorService({
        store: world.store,
        client: auditClient,
        scribeService: world.scribeService,
      });
      const auditOutcome = await auditExtractor.auditScene({
        campaignId: world.campaign.id,
        sceneNumber: Suite.One,
      });
      assert.equal(auditCalls.length, Suite.Two);
      assert.equal(auditOutcome.ran, true);
      assert.equal(auditOutcome.appliedCount, Suite.One);
      assert.equal(auditOutcome.rejectedCount, Suite.Zero);

      const recurringAfterAudit = world.store.worldState.getRelationship(world.campaign.id, recurringRel.id);
      const dayOneMilestone = recurringAfterAudit.milestones.find(
        (milestone) => milestone.summary === Suite.TreeFixtures.AuditMilestoneDayOneSummary,
      );
      assert.notEqual(dayOneMilestone, undefined);
      assert.equal(dayOneMilestone.turnSeq, pairDayOne.assistantTurn.seq);
      assert.equal(dayOneMilestone.day, Suite.One);
      assert.equal(dayOneMilestone.sceneNumber, Suite.One);
      assert.equal(
        recurringAfterAudit.milestones.some(
          (milestone) => milestone.summary === Suite.TreeFixtures.AuditMilestoneBadSeqSummary,
        ),
        false,
      );
    } finally {
      world.store.close();
    }
  });

  it(Suite.FixRound2.TestTitle, async () => {
    const fix2 = Suite.FixRound2;
    const relOps = WorldStateExtractorService.Settings.RelationshipOps;
    const world = createSeededWorld();
    try {
      const firstKira = world.store.createCharacter(world.campaign.id, {
        slug: fix2.KiraFirstSlug,
        name: fix2.KiraName,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Slate,
      });
      const secondKira = world.store.createCharacter(world.campaign.id, {
        slug: fix2.KiraSecondSlug,
        name: fix2.KiraName,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Amber,
      });
      const archivedKira = firstKira.id < secondKira.id ? firstKira : secondKira;
      const activeKira = firstKira.id < secondKira.id ? secondKira : firstKira;
      world.store.updateCharacter(world.campaign.id, archivedKira.id, { archived: true });
      assert.equal(archivedKira.id < activeKira.id, true);

      const vaelen = world.store.createCharacter(world.campaign.id, {
        slug: fix2.VaelenSlug,
        name: fix2.VaelenName,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Emerald,
      });
      world.store.updateCharacter(world.campaign.id, vaelen.id, {
        scribeSubjectId: fix2.VaelenSubjectId,
        aliases: [fix2.SharedRegentLabel],
      });
      world.store.updateCharacter(world.campaign.id, world.lysandra.id, {
        aliases: [fix2.StormcrownAlias, fix2.SilverLadyAlias],
      });

      const bookLog = ScribeLogCore.create();
      const emptyState = ScribeReplay.run(bookLog, []);
      ScribeLogCore.syncCharacterSubject(bookLog, emptyState, {
        subjectId: fix2.VaelenSubjectId,
        name: fix2.VaelenName,
        aliases: [fix2.SharedRegentLabel],
        kind: ScribeCategory.SubjectKinds.Character,
      });
      const stateAfterVaelen = ScribeReplay.run(bookLog, []);
      ScribeLogCore.syncCharacterSubject(bookLog, stateAfterVaelen, {
        subjectId: fix2.OldRegentSubjectId,
        name: fix2.SharedRegentLabel,
        aliases: [fix2.OldRegentAka],
        kind: ScribeCategory.SubjectKinds.Character,
      });
      const stateAfterRegent = ScribeReplay.run(bookLog, []);
      ScribeLogCore.syncCharacterSubject(bookLog, stateAfterRegent, {
        subjectId: fix2.SilverLadySubjectId,
        name: fix2.SilverLadyAlias,
        aliases: [fix2.SilverLadyAka],
        kind: ScribeCategory.SubjectKinds.Character,
      });
      const stateAfterSilverLady = ScribeReplay.run(bookLog, []);
      ScribeLogCore.syncCharacterSubject(bookLog, stateAfterSilverLady, {
        subjectId: fix2.FactionSubjectId,
        name: fix2.StormcrownAlias,
        aliases: [fix2.FactionSubjectAka],
        kind: ScribeCategory.SubjectKinds.Group,
      });
      world.store.saveScribeBook(world.campaign.id, {
        bookJson: JSON.stringify(bookLog),
        lastTurnSeq: Suite.Zero,
        dirty: false,
      });

      const pairOne = addTurnPair(world.store, world.campaign.id, world, {
        userText: Suite.Turns.UserOne,
        assistantText: Suite.Turns.AssistantOne,
        sceneNumber: Suite.One,
        day: Suite.One,
      });
      const pairTwo = addTurnPair(world.store, world.campaign.id, world, {
        userText: Suite.Turns.UserTwo,
        assistantText: Suite.Turns.AssistantTwo,
        sceneNumber: Suite.One,
        day: Suite.One,
      });

      const archivedDuplicateReply = JSON.stringify({
        items: [],
        relationships: [
          {
            op: relOps.Root,
            turnSeq: pairOne.assistantTurn.seq,
            from: fix2.KiraName,
            to: Suite.PlayerName,
            bond: fix2.KiraAttemptedBond,
          },
          {
            op: relOps.Root,
            turnSeq: pairOne.assistantTurn.seq,
            from: fix2.SilverLadyAka,
            to: Suite.PlayerName,
            bond: fix2.SilverLadyAttemptedBond,
          },
        ],
        pacts: [],
      });
      const { client: kiraClient } = createFakeClient([archivedDuplicateReply], { store: world.store });
      const { serverLog: kiraLog, warnings: kiraWarnings } = createFakeServerLog();
      const kiraExtractor = new WorldStateExtractorService({
        store: world.store,
        client: kiraClient,
        scribeService: world.scribeService,
        serverLog: kiraLog,
      });
      const kiraOutcome = await kiraExtractor.extractPendingTurns({
        campaignId: world.campaign.id,
        upToSeq: pairOne.assistantTurn.seq,
      });
      assert.equal(kiraOutcome.appliedCount, Suite.Zero);
      assert.equal(kiraOutcome.rejectedCount, Suite.Two);
      assert.equal(
        kiraWarnings.some(
          (entry) =>
            entry.scope === WorldStateExtractorService.Settings.LogEvents.MainCastRelationRejected &&
            entry.fields.from === fix2.KiraName &&
            entry.fields.message === Suite.MainCastRejectedMessage,
        ),
        true,
      );
      assert.equal(
        kiraWarnings.some(
          (entry) =>
            entry.scope === WorldStateExtractorService.Settings.LogEvents.MainCastRelationRejected &&
            entry.fields.from === fix2.SilverLadyAka &&
            entry.fields.message === Suite.MainCastRejectedMessage,
        ),
        true,
      );
      assert.equal(world.store.worldState.listRelationships(world.campaign.id).relationships.length, Suite.Zero);

      const subjectAndFactionReply = JSON.stringify({
        items: [],
        relationships: [
          {
            op: relOps.Root,
            turnSeq: pairTwo.userTurn.seq,
            from: fix2.OldRegentAka,
            to: Suite.PlayerName,
            bond: fix2.OldRegentBond,
          },
          {
            op: relOps.FacetAdd,
            turnSeq: pairTwo.assistantTurn.seq,
            from: fix2.OldRegentAka,
            to: Suite.PlayerName,
            kind: RelationshipFacetKind.Distrusts,
            strength: RelationshipFacetStrength.Steady,
            text: fix2.OldRegentFacetText,
          },
          {
            op: relOps.Root,
            turnSeq: pairTwo.assistantTurn.seq,
            from: Suite.WitnessName,
            to: fix2.OldRegentAka,
            bond: fix2.ColletteToOldRegentBond,
          },
          {
            op: relOps.Root,
            turnSeq: pairTwo.assistantTurn.seq,
            from: fix2.FactionSubjectAka,
            to: Suite.PlayerName,
            bond: fix2.FactionBond,
          },
        ],
        pacts: [],
      });
      const { client: subjectClient } = createFakeClient([subjectAndFactionReply], { store: world.store });
      const subjectExtractor = new WorldStateExtractorService({
        store: world.store,
        client: subjectClient,
        scribeService: world.scribeService,
      });
      const subjectOutcome = await subjectExtractor.extractPendingTurns({
        campaignId: world.campaign.id,
      });
      assert.equal(subjectOutcome.appliedCount, Suite.Four);
      assert.equal(subjectOutcome.rejectedCount, Suite.Zero);

      const regentRel = world.store.worldState.getRelationshipByPair(
        world.campaign.id,
        EntityRefKind.Subject,
        fix2.OldRegentSubjectId,
        EntityRefKind.Character,
        world.frost.id,
      );
      assert.notEqual(regentRel, null);
      assert.equal(regentRel.bond, fix2.OldRegentBond);
      assert.equal(regentRel.facets.length, Suite.One);
      assert.equal(regentRel.facets[Suite.Zero].text, fix2.OldRegentFacetText);

      const colletteToRegentRel = world.store.worldState.getRelationshipByPair(
        world.campaign.id,
        EntityRefKind.Character,
        world.collette.id,
        EntityRefKind.Subject,
        fix2.OldRegentSubjectId,
      );
      assert.notEqual(colletteToRegentRel, null);
      assert.equal(colletteToRegentRel.bond, fix2.ColletteToOldRegentBond);
      assert.equal(
        world.store.worldState.getRelationshipByPair(
          world.campaign.id,
          EntityRefKind.Character,
          world.collette.id,
          EntityRefKind.Character,
          vaelen.id,
        ),
        null,
      );

      assert.equal(
        world.store.worldState.getRelationshipByPair(
          world.campaign.id,
          EntityRefKind.Subject,
          fix2.VaelenSubjectId,
          EntityRefKind.Character,
          world.frost.id,
        ),
        null,
      );
      assert.equal(
        world.store.worldState.getRelationshipByPair(
          world.campaign.id,
          EntityRefKind.Character,
          vaelen.id,
          EntityRefKind.Character,
          world.frost.id,
        ),
        null,
      );

      const factionRel = world.store.worldState.getRelationshipByPair(
        world.campaign.id,
        EntityRefKind.Subject,
        fix2.FactionSubjectId,
        EntityRefKind.Character,
        world.frost.id,
      );
      assert.notEqual(factionRel, null);
      assert.equal(factionRel.bond, fix2.FactionBond);
      assert.equal(
        world.store.worldState.getRelationshipByPair(
          world.campaign.id,
          EntityRefKind.Character,
          world.lysandra.id,
          EntityRefKind.Character,
          world.frost.id,
        ),
        null,
      );

      const canonicalFaction = WorldStateRoster.resolveEntityCanonical(fix2.FactionSubjectAka, {
        entityContext: {
          characters: [world.lysandra],
          encounterNpcs: [],
          subjects: [
            {
              id: fix2.FactionSubjectId,
              kind: fix2.FactionSubjectKind,
              label: fix2.StormcrownAlias,
              aka: [fix2.FactionSubjectAka],
              mergedInto: null,
            },
          ],
        },
      });
      assert.equal(canonicalFaction.kind, EntityRefKind.Subject);
      assert.equal(canonicalFaction.ref, fix2.FactionSubjectId);
      assert.equal(canonicalFaction.label, fix2.StormcrownAlias);
      assert.equal(canonicalFaction.storeToken, fix2.FactionSubjectId);
    } finally {
      world.store.close();
    }
  });

  it('names whose relationships the model keeps', async () => {
    const { world } = createTwoMainCastWorld();
    try {
      const { client, calls } = createFakeClient([], { store: world.store });
      const extractor = new WorldStateExtractorService({
        store: world.store,
        client,
        scribeService: world.scribeService,
      });
      await extractor.extractPendingTurns({ campaignId: world.campaign.id });
      await extractor.auditScene({ campaignId: world.campaign.id, sceneNumber: Suite.One });
      assert.equal(calls.length, Suite.Two);
      const keptNames = [Suite.PlayerName, Suite.WitnessName, Suite.NpcName];
      const elsewhereNames = [Suite.CompanionName, Suite.KeptNames.SecondMainName];
      for (const call of calls) {
        const { rosterLines, keptSection, elsewhereSection } = readRosterAndOwnerSections(call);
        assert.equal(keptSection, keptSectionFor(orderByRoster(rosterLines, keptNames)));
        assert.equal(elsewhereSection, elsewhereSectionFor(orderByRoster(rosterLines, elsewhereNames)));
      }
    } finally {
      world.store.close();
    }
  });

  it('lists marked names whole and a shared name once', async () => {
    const { world } = createTwoMainCastWorld();
    try {
      world.store.createCharacter(world.campaign.id, {
        slug: Suite.KeptNames.PipedSlug,
        name: Suite.KeptNames.PipedName,
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Amber,
      });
      world.store.createEncounterNpc(world.campaign.id, {
        handle: Suite.KeptNames.HandleMarkedHandle,
        name: Suite.KeptNames.HandleMarkedName,
        role: Suite.NpcRole,
        presence: EncounterNpcPresence.Active,
      });
      world.store.createEncounterNpc(world.campaign.id, {
        handle: Suite.KeptNames.TwinHandle,
        name: Suite.NpcName,
        role: Suite.NpcRole,
        presence: EncounterNpcPresence.Active,
      });
      const { client, calls } = createFakeClient([], { store: world.store });
      const extractor = new WorldStateExtractorService({
        store: world.store,
        client,
        scribeService: world.scribeService,
      });
      await extractor.extractPendingTurns({ campaignId: world.campaign.id });

      const keptItems = namesOnSectionLine(readRosterAndOwnerSections(calls[Suite.Zero]).keptSection);
      assert.deepEqual(keptItems.toSorted(), [
        Suite.PlayerName,
        Suite.WitnessName,
        Suite.NpcName,
        Suite.KeptNames.PipedName,
        Suite.KeptNames.HandleMarkedName,
        Suite.KeptNames.KeptTailItem,
      ].toSorted());
    } finally {
      world.store.close();
    }
  });

  it('buildEntries gives each line with the name it shows', () => {
    const fixture = Suite.RosterEntries;
    const options = {
      characters: [
        { id: fixture.CastId, name: fixture.CastName, aliases: [fixture.CastAlias], scribeSubjectId: null, archived: false },
      ],
      encounterNpcs: [
        { handle: fixture.NpcHandle, name: fixture.NpcName, presence: EncounterNpcPresence.Active },
        { handle: fixture.NamelessNpcHandle, presence: EncounterNpcPresence.Active },
      ],
      subjects: [
        {
          id: fixture.SubjectId,
          label: fixture.SubjectLabel,
          kind: ScribeCategory.SubjectKinds.Place,
          aka: [fixture.SubjectAka],
          mergedInto: null,
        },
      ],
      includeOwnershipRoles: true,
    };

    const entries = WorldStateRoster.buildEntries(options);

    assert.deepEqual(entries.map((entry) => entry.line), fixture.ExpectedLines);
    assert.deepEqual(entries.map((entry) => entry.name), [
      fixture.CastName,
      fixture.NpcName,
      fixture.NamelessNpcHandle,
      fixture.SubjectLabel,
    ]);
  });

  it('names nobody as kept when every roster entity is Main Cast', async () => {
    const world = createSeededWorld();
    try {
      world.store.updateCharacter(world.campaign.id, world.frost.id, { isPlayer: false });
      world.store.updateCharacter(world.campaign.id, world.collette.id, { tier: CharacterTier.Main });
      world.store.deleteEncounterNpc(world.campaign.id, world.vorn.id);
      addTurnPair(world.store, world.campaign.id, world, {
        userText: Suite.Turns.UserOne,
        assistantText: Suite.Turns.AssistantOne,
      });
      const { client, calls } = createFakeClient([], { store: world.store });
      const extractor = new WorldStateExtractorService({
        store: world.store,
        client,
        scribeService: world.scribeService,
      });
      await extractor.extractPendingTurns({ campaignId: world.campaign.id });
      const { rosterLines, keptSection, elsewhereSection } = readRosterAndOwnerSections(calls[Suite.Zero]);
      const mainNames = [Suite.PlayerName, Suite.CompanionName, Suite.WitnessName];
      assert.equal(keptSection, keptSectionFor([]));
      assert.equal(elsewhereSection, elsewhereSectionFor(orderByRoster(rosterLines, mainNames)));
    } finally {
      world.store.close();
    }
  });

  it('an owner outside the roster is still the model\'s to keep', async () => {
    const world = createSeededWorld();
    try {
      const pairOne = addTurnPair(world.store, world.campaign.id, world, {
        userText: Suite.Turns.UserOne,
        assistantText: Suite.Turns.AssistantOne,
      });
      const relOps = WorldStateExtractorService.Settings.RelationshipOps;
      const rootReply = JSON.stringify({
        items: [],
        relationships: [
          {
            op: relOps.Root,
            turnSeq: pairOne.assistantTurn.seq,
            from: Suite.TreeFixtures.SubjectName,
            to: Suite.PlayerName,
            bond: Suite.TreeFixtures.SubjectBond,
          },
        ],
        pacts: [],
      });
      const { client: rootClient } = createFakeClient([rootReply], { store: world.store });
      const rootExtractor = new WorldStateExtractorService({
        store: world.store,
        client: rootClient,
        scribeService: world.scribeService,
      });
      await rootExtractor.extractPendingTurns({ campaignId: world.campaign.id });
      const [outsiderRel] = world.store.worldState.listRelationships(world.campaign.id).relationships;

      const pairTwo = addTurnPair(world.store, world.campaign.id, world, {
        userText: Suite.Turns.UserTwo,
        assistantText: Suite.Turns.AssistantTwo,
      });
      const facetReply = JSON.stringify({
        items: [],
        relationships: [
          {
            op: relOps.FacetAdd,
            turnSeq: pairTwo.assistantTurn.seq,
            code: outsiderRel.code,
            kind: RelationshipFacetKind.Respects,
            strength: RelationshipFacetStrength.Steady,
            text: Suite.KeptNames.OutsiderFacetText,
          },
        ],
        pacts: [],
      });
      const { client, calls } = createFakeClient([facetReply], { store: world.store });
      const extractor = new WorldStateExtractorService({
        store: world.store,
        client,
        scribeService: world.scribeService,
      });
      const outcome = await extractor.extractPendingTurns({ campaignId: world.campaign.id });

      const settings = WorldStateExtractorService.Settings;
      const rowStart = `${Suite.KeptNames.RowPrefix}${outsiderRel.code}${Suite.KeptNames.RowCodeEnd}`;
      const row = calls[Suite.Zero].messages[Suite.One].content
        .split(settings.Newline)
        .find((line) => line.startsWith(rowStart));
      assert.equal(row.includes(Suite.TreeFixtures.SubjectName), true);
      const { elsewhereSection } = readRosterAndOwnerSections(calls[Suite.Zero]);
      assert.equal(namesOnSectionLine(elsewhereSection).includes(Suite.TreeFixtures.SubjectName), false);
      assert.equal(outcome.appliedCount, Suite.One);
      assert.equal(outcome.rejectedCount, Suite.Zero);
      const updatedRel = world.store.worldState.getRelationship(world.campaign.id, outsiderRel.id);
      assert.equal(updatedRel.facets[Suite.Zero].text, Suite.KeptNames.OutsiderFacetText);
    } finally {
      world.store.close();
    }
  });

  it('the list and the check agree', async () => {
    const { world, pair } = createTwoMainCastWorld();
    try {
      const rosterNames = [
        Suite.PlayerName,
        Suite.CompanionName,
        Suite.WitnessName,
        Suite.KeptNames.SecondMainName,
        Suite.NpcName,
      ];
      const reply = JSON.stringify({
        items: [],
        relationships: rosterNames.map((rosterName) => ({
          op: WorldStateExtractorService.Settings.RelationshipOps.Root,
          turnSeq: pair.assistantTurn.seq,
          from: rosterName,
          to: Suite.TreeFixtures.SubjectName,
          bond: Suite.KeptNames.Bond,
        })),
        pacts: [],
      });
      const { client, calls } = createFakeClient([reply], { store: world.store });
      const { serverLog, warnings } = createFakeServerLog();
      const extractor = new WorldStateExtractorService({
        store: world.store,
        client,
        scribeService: world.scribeService,
        serverLog,
      });
      await extractor.extractPendingTurns({ campaignId: world.campaign.id });

      const { rosterLines, elsewhereSection } = readRosterAndOwnerSections(calls[Suite.Zero]);
      assert.equal(rosterLines.length, rosterNames.length);
      const elsewhereNames = namesOnSectionLine(elsewhereSection);
      const droppedNames = warnings
        .filter((entry) => entry.scope === WorldStateExtractorService.Settings.LogEvents.MainCastRelationRejected)
        .map((entry) => entry.fields.from);
      for (const rosterName of rosterNames) {
        assert.equal(droppedNames.includes(rosterName), elsewhereNames.includes(rosterName), rosterName);
      }
    } finally {
      world.store.close();
    }
  });

  it('extractPendingTurns and auditScene omit Main Cast R#/RF#/RM# while keeping Player -> Main Cast, Recurring Cast, roster tags, RELATIONSHIPS KEPT ELSEWHERE, and falling back to ACTIVE WORLD STATE (none) when only Main Cast exists', async () => {
    const settings = WorldStateExtractorService.Settings;
    const world = createSeededWorld();
    try {
      addTurnPair(world.store, world.campaign.id, world, {
        userText: Suite.Turns.UserOne,
        assistantText: Suite.Turns.AssistantOne,
      });

      const mainRel = world.store.worldState.upsertRelationship(world.campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: world.lysandra.id,
        fromLabel: world.lysandra.name,
        toKind: EntityRefKind.Character,
        toRef: world.frost.id,
        toLabel: world.frost.name,
        bond: Suite.TreeFixtures.MainBond,
        visibility: WorldStateVisibility.Public,
      });
      const mainFacet = world.store.worldState.createFacet(world.campaign.id, mainRel.id, {
        kind: RelationshipFacetKind.Distrusts,
        strength: RelationshipFacetStrength.Steady,
        text: Suite.TreeFixtures.MainFacetText,
        visibility: WorldStateVisibility.Public,
      });
      const mainMilestone = world.store.worldState.createMilestone(world.campaign.id, mainRel.id, {
        summary: Suite.TreeFixtures.MainMilestoneSummary,
        weight: RelationshipMilestoneWeight.Core,
        visibility: WorldStateVisibility.Public,
      });

      const playerToMainRel = world.store.worldState.upsertRelationship(world.campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: world.frost.id,
        fromLabel: world.frost.name,
        toKind: EntityRefKind.Character,
        toRef: world.lysandra.id,
        toLabel: world.lysandra.name,
        bond: Suite.OmitMainCast.PlayerToMainBond,
        visibility: WorldStateVisibility.Public,
      });
      const playerFacet = world.store.worldState.createFacet(world.campaign.id, playerToMainRel.id, {
        kind: RelationshipFacetKind.Respects,
        strength: RelationshipFacetStrength.Steady,
        text: Suite.OmitMainCast.PlayerToMainFacetText,
        visibility: WorldStateVisibility.Public,
      });
      const recurringRel = world.store.worldState.upsertRelationship(world.campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: world.collette.id,
        fromLabel: world.collette.name,
        toKind: EntityRefKind.Character,
        toRef: world.frost.id,
        toLabel: world.frost.name,
        bond: Suite.TreeFixtures.RecurringBond,
        visibility: WorldStateVisibility.Public,
      });

      const { client, calls } = createFakeClient([], { store: world.store });
      const extractor = new WorldStateExtractorService({
        store: world.store,
        client,
        scribeService: world.scribeService,
      });
      await extractor.extractPendingTurns({ campaignId: world.campaign.id });
      await extractor.auditScene({ campaignId: world.campaign.id, sceneNumber: Suite.One });
      assert.equal(calls.length, Suite.Two);

      for (const call of calls) {
        const userPrompt = call.messages[Suite.One].content;
        assert.equal(userPrompt.includes(mainRel.code), false);
        assert.equal(userPrompt.includes(mainFacet.code), false);
        assert.equal(userPrompt.includes(mainMilestone.code), false);
        assert.equal(userPrompt.includes(Suite.TreeFixtures.MainBond), false);
        assert.equal(userPrompt.includes(Suite.TreeFixtures.MainFacetText), false);
        assert.equal(userPrompt.includes(Suite.TreeFixtures.MainMilestoneSummary), false);
        assert.equal(userPrompt.includes(playerToMainRel.code), true);
        assert.equal(userPrompt.includes(playerFacet.code), true);
        assert.equal(userPrompt.includes(Suite.OmitMainCast.PlayerToMainBond), true);
        assert.equal(userPrompt.includes(Suite.OmitMainCast.PlayerToMainFacetText), true);
        assert.equal(userPrompt.includes(recurringRel.code), true);
        assert.equal(userPrompt.includes(Suite.TreeFixtures.RecurringBond), true);
        assert.equal(userPrompt.includes(settings.SectionHeadings.Roster), true);
        assert.equal(userPrompt.includes(Suite.TreeFixtures.RoleMainCastTag), true);
        const { elsewhereSection } = readRosterAndOwnerSections(call);
        assert.equal(namesOnSectionLine(elsewhereSection).includes(Suite.CompanionName), true);
      }
    } finally {
      world.store.close();
    }

    const emptyStateWorld = createSeededWorld();
    try {
      addTurnPair(emptyStateWorld.store, emptyStateWorld.campaign.id, emptyStateWorld, {
        userText: Suite.Turns.UserOne,
        assistantText: Suite.Turns.AssistantOne,
      });
      const onlyMainRel = emptyStateWorld.store.worldState.upsertRelationship(emptyStateWorld.campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: emptyStateWorld.lysandra.id,
        fromLabel: emptyStateWorld.lysandra.name,
        toKind: EntityRefKind.Character,
        toRef: emptyStateWorld.frost.id,
        toLabel: emptyStateWorld.frost.name,
        bond: Suite.TreeFixtures.MainBond,
        visibility: WorldStateVisibility.Public,
      });
      emptyStateWorld.store.worldState.createFacet(emptyStateWorld.campaign.id, onlyMainRel.id, {
        kind: RelationshipFacetKind.Distrusts,
        strength: RelationshipFacetStrength.Steady,
        text: Suite.TreeFixtures.MainFacetText,
        visibility: WorldStateVisibility.Public,
      });
      emptyStateWorld.store.worldState.createMilestone(emptyStateWorld.campaign.id, onlyMainRel.id, {
        summary: Suite.TreeFixtures.MainMilestoneSummary,
        weight: RelationshipMilestoneWeight.Core,
        visibility: WorldStateVisibility.Public,
      });

      const { client, calls } = createFakeClient([], { store: emptyStateWorld.store });
      const extractor = new WorldStateExtractorService({
        store: emptyStateWorld.store,
        client,
        scribeService: emptyStateWorld.scribeService,
      });
      await extractor.extractPendingTurns({ campaignId: emptyStateWorld.campaign.id });
      await extractor.auditScene({ campaignId: emptyStateWorld.campaign.id, sceneNumber: Suite.One });
      assert.equal(calls.length, Suite.Two);

      const expectedFallback = `${settings.SectionHeadings.WorldState}${settings.Newline}${settings.NoneText}`;
      for (const call of calls) {
        const userPrompt = call.messages[Suite.One].content;
        assert.equal(userPrompt.includes(expectedFallback), true);
        assert.equal(userPrompt.includes(ScribeWorldStateBridge.Settings.Headings.Relationships), false);
      }
    } finally {
      emptyStateWorld.store.close();
    }
  });

  it('post-parse safety net still intercepts Main Cast ops by hidden R# code, hidden RF# code, and Main Cast from name without repair while applying valid Player -> Main Cast op and logging warnings', async () => {
    const settings = WorldStateExtractorService.Settings;
    const relOps = settings.RelationshipOps;
    const world = createSeededWorld();
    try {
      const pair = addTurnPair(world.store, world.campaign.id, world, {
        userText: Suite.Turns.UserOne,
        assistantText: Suite.Turns.AssistantOne,
      });

      const mainRel = world.store.worldState.upsertRelationship(world.campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: world.lysandra.id,
        fromLabel: world.lysandra.name,
        toKind: EntityRefKind.Character,
        toRef: world.frost.id,
        toLabel: world.frost.name,
        bond: Suite.TreeFixtures.MainBond,
        visibility: WorldStateVisibility.Public,
      });
      const mainFacet = world.store.worldState.createFacet(world.campaign.id, mainRel.id, {
        kind: RelationshipFacetKind.Distrusts,
        strength: RelationshipFacetStrength.Steady,
        text: Suite.TreeFixtures.MainFacetText,
        visibility: WorldStateVisibility.Public,
      });
      world.store.worldState.createMilestone(world.campaign.id, mainRel.id, {
        summary: Suite.TreeFixtures.MainMilestoneSummary,
        weight: RelationshipMilestoneWeight.Core,
        visibility: WorldStateVisibility.Public,
      });
      const playerToMainRel = world.store.worldState.upsertRelationship(world.campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: world.frost.id,
        fromLabel: world.frost.name,
        toKind: EntityRefKind.Character,
        toRef: world.lysandra.id,
        toLabel: world.lysandra.name,
        bond: Suite.OmitMainCast.PlayerToMainBond,
        visibility: WorldStateVisibility.Public,
      });

      const reply = JSON.stringify({
        items: [],
        relationships: [
          {
            op: relOps.FacetAdd,
            turnSeq: pair.assistantTurn.seq,
            code: mainRel.code,
            kind: RelationshipFacetKind.Distrusts,
            strength: RelationshipFacetStrength.Deep,
            text: Suite.TreeFixtures.MainMutatedFacetText,
          },
          {
            op: relOps.FacetUpdate,
            turnSeq: pair.assistantTurn.seq,
            code: mainFacet.code,
            text: Suite.TreeFixtures.MainMutatedFacetText,
          },
          {
            op: relOps.Root,
            turnSeq: pair.assistantTurn.seq,
            from: Suite.CompanionName,
            to: Suite.PlayerName,
            bond: Suite.TreeFixtures.MainMutatedBond,
          },
          {
            op: relOps.FacetAdd,
            turnSeq: pair.assistantTurn.seq,
            code: playerToMainRel.code,
            kind: RelationshipFacetKind.Respects,
            strength: RelationshipFacetStrength.Steady,
            text: Suite.OmitMainCast.PlayerToMainNewFacetText,
          },
        ],
        pacts: [],
      });

      const { client, calls } = createFakeClient([reply], { store: world.store });
      const { serverLog, warnings } = createFakeServerLog();
      const extractor = new WorldStateExtractorService({
        store: world.store,
        client,
        scribeService: world.scribeService,
        serverLog,
      });
      const outcome = await extractor.extractPendingTurns({ campaignId: world.campaign.id });

      assert.equal(calls.length, Suite.One);
      assert.equal(outcome.appliedCount, Suite.One);
      assert.equal(outcome.rejectedCount, Suite.Three);
      assert.equal(outcome.warnings.length, Suite.Zero);

      const untouchedMain = world.store.worldState.getRelationship(world.campaign.id, mainRel.id);
      assert.equal(untouchedMain.bond, Suite.TreeFixtures.MainBond);
      assert.equal(untouchedMain.facets.length, Suite.One);
      assert.equal(untouchedMain.facets[Suite.Zero].text, Suite.TreeFixtures.MainFacetText);
      assert.equal(untouchedMain.milestones.length, Suite.One);

      const updatedPlayerToMain = world.store.worldState.getRelationship(world.campaign.id, playerToMainRel.id);
      assert.equal(
        updatedPlayerToMain.facets.some((facet) => facet.text === Suite.OmitMainCast.PlayerToMainNewFacetText),
        true,
      );

      const mainCastWarnEntries = warnings.filter(
        (entry) => entry.scope === settings.LogEvents.MainCastRelationRejected,
      );
      assert.equal(mainCastWarnEntries.length, Suite.Three);
      assert.equal(
        warnings.some(
          (entry) =>
            entry.scope === settings.LogScope.RejectedOps &&
            entry.fields.rejectedCount === Suite.Three,
        ),
        true,
      );
    } finally {
      world.store.close();
    }
  });

  it('unknown-code repair diagnostic lists only non-Main-Cast active scoped relationship codes or (none) and never leaks omitted Main Cast R#', async () => {
    const settings = WorldStateExtractorService.Settings;
    const relOps = settings.RelationshipOps;

    const worldWithRecurring = createSeededWorld();
    try {
      const pair = addTurnPair(worldWithRecurring.store, worldWithRecurring.campaign.id, worldWithRecurring, {
        userText: Suite.Turns.UserOne,
        assistantText: Suite.Turns.AssistantOne,
      });
      const mainRel = worldWithRecurring.store.worldState.upsertRelationship(worldWithRecurring.campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: worldWithRecurring.lysandra.id,
        fromLabel: worldWithRecurring.lysandra.name,
        toKind: EntityRefKind.Character,
        toRef: worldWithRecurring.frost.id,
        toLabel: worldWithRecurring.frost.name,
        bond: Suite.TreeFixtures.MainBond,
        visibility: WorldStateVisibility.Public,
      });
      const recurringRel = worldWithRecurring.store.worldState.upsertRelationship(worldWithRecurring.campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: worldWithRecurring.collette.id,
        fromLabel: worldWithRecurring.collette.name,
        toKind: EntityRefKind.Character,
        toRef: worldWithRecurring.frost.id,
        toLabel: worldWithRecurring.frost.name,
        bond: Suite.TreeFixtures.RecurringBond,
        visibility: WorldStateVisibility.Public,
      });

      const unknownCodeReply = JSON.stringify({
        items: [],
        relationships: [
          {
            op: relOps.FacetAdd,
            turnSeq: pair.assistantTurn.seq,
            code: Suite.OmitMainCast.UnknownRelationCode,
            kind: RelationshipFacetKind.Respects,
            strength: RelationshipFacetStrength.Steady,
            text: Suite.OmitMainCast.PlayerToMainNewFacetText,
          },
        ],
        pacts: [],
      });
      const { client, calls } = createFakeClient([unknownCodeReply], { store: worldWithRecurring.store });
      const extractor = new WorldStateExtractorService({
        store: worldWithRecurring.store,
        client,
        scribeService: worldWithRecurring.scribeService,
      });
      await extractor.extractPendingTurns({ campaignId: worldWithRecurring.campaign.id });

      assert.equal(calls.length, Suite.Two);
      const repairPrompt = calls[Suite.One].messages[Suite.One].content;
      assert.equal(repairPrompt.includes(recurringRel.code), true);
      assert.equal(repairPrompt.includes(mainRel.code), false);
    } finally {
      worldWithRecurring.store.close();
    }

    const worldOnlyMain = createSeededWorld();
    try {
      const pair = addTurnPair(worldOnlyMain.store, worldOnlyMain.campaign.id, worldOnlyMain, {
        userText: Suite.Turns.UserOne,
        assistantText: Suite.Turns.AssistantOne,
      });
      const onlyMainRel = worldOnlyMain.store.worldState.upsertRelationship(worldOnlyMain.campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: worldOnlyMain.lysandra.id,
        fromLabel: worldOnlyMain.lysandra.name,
        toKind: EntityRefKind.Character,
        toRef: worldOnlyMain.frost.id,
        toLabel: worldOnlyMain.frost.name,
        bond: Suite.TreeFixtures.MainBond,
        visibility: WorldStateVisibility.Public,
      });

      const unknownCodeReply = JSON.stringify({
        items: [],
        relationships: [
          {
            op: relOps.FacetAdd,
            turnSeq: pair.assistantTurn.seq,
            code: Suite.OmitMainCast.UnknownRelationCode,
            kind: RelationshipFacetKind.Respects,
            strength: RelationshipFacetStrength.Steady,
            text: Suite.OmitMainCast.PlayerToMainNewFacetText,
          },
        ],
        pacts: [],
      });
      const { client, calls } = createFakeClient([unknownCodeReply], { store: worldOnlyMain.store });
      const extractor = new WorldStateExtractorService({
        store: worldOnlyMain.store,
        client,
        scribeService: worldOnlyMain.scribeService,
      });
      await extractor.extractPendingTurns({ campaignId: worldOnlyMain.campaign.id });

      assert.equal(calls.length, Suite.Two);
      const repairPrompt = calls[Suite.One].messages[Suite.One].content;
      assert.equal(
        repairPrompt.includes(`${settings.Messages.ActiveRelationCodesInfix}${settings.NoneText}`),
        true,
      );
      assert.equal(repairPrompt.includes(onlyMainRel.code), false);
    } finally {
      worldOnlyMain.store.close();
    }
  });
});
