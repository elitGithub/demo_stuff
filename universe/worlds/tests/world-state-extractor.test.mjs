import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, describe, it } from 'node:test';
import { ReplyLogAction } from '../src/openrouter/ReplyLogAction.mjs';
import { ScribeLogCore } from '../src/scribe/ScribeLogCore.mjs';
import { ScribeReplay } from '../src/scribe/ScribeReplay.mjs';
import { ScribeService } from '../src/scribe/ScribeService.mjs';
import { WorldStateExtractorService } from '../src/scribe/WorldStateExtractorService.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { AvatarToken } from '../src/store/enums/AvatarToken.mjs';
import { CharacterTier } from '../src/store/enums/CharacterTier.mjs';
import { EncounterNpcPresence } from '../src/store/enums/EncounterNpcPresence.mjs';
import { EntityRefKind } from '../src/store/enums/EntityRefKind.mjs';
import { FlashbackMode } from '../src/store/enums/FlashbackMode.mjs';
import { ItemHolderKind } from '../src/store/enums/ItemHolderKind.mjs';
import { ItemStatus } from '../src/store/enums/ItemStatus.mjs';
import { PactStatus } from '../src/store/enums/PactStatus.mjs';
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
 * @param {{userText: string, assistantText: string, sceneNumber?: number, flashbackId?: string | null}} options
 * @returns {{userTurn: object, assistantTurn: object}}
 * @throws {Error}
 */
function addTurnPair(store, campaignId, cast, { userText, assistantText, sceneNumber = Suite.One, flashbackId = null }) {
  const presentIds = [cast.frost.id, cast.lysandra.id, cast.collette.id];
  const currentSceneState = store.getCampaign(campaignId).sceneState;
  const sceneState = {
    ...currentSceneState,
    sceneNumber,
    day: Suite.One,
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
            op: WorldStateExtractorService.Settings.RelationshipOps.Set,
            turnSeq: pairOne.assistantTurn.seq,
            from: Suite.CompanionName,
            to: Suite.PlayerName,
            stance: Suite.Relationships.InitialStance,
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
            op: WorldStateExtractorService.Settings.RelationshipOps.Set,
            turnSeq: pairTwo.userTurn.seq,
            from: Suite.CompanionName,
            to: Suite.PlayerName,
            stance: Suite.Relationships.UpdatedStance,
          },
          {
            op: WorldStateExtractorService.Settings.RelationshipOps.Reveal,
            turnSeq: pairTwo.assistantTurn.seq,
            from: Suite.CompanionName,
            to: Suite.PlayerName,
            target: Suite.WitnessName,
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
      assert.equal(updatedRelation.stance, Suite.Relationships.UpdatedStance);
      assert.equal(updatedRelation.visibility, WorldStateVisibility.Hidden);
      assert.equal(updatedRelation.knowers.some((knower) => knower.knowerRef === world.collette.id), true);

      const endedPact = world.store.worldState.getPact(world.campaign.id, Suite.Codes.PactOne);
      assert.equal(endedPact.summary, Suite.Pacts.UpdatedSummary);
      assert.equal(endedPact.status, PactStatus.Fulfilled);
      assert.equal(endedPact.endReason, Suite.Pacts.EndReason);
      assert.equal(endedPact.visibility, WorldStateVisibility.Hidden);
    } finally {
      world.store.close();
    }
  });

  it('rejects unknown codes, pinned rows, and inactive rows into partial-failure repair and surfaces still-rejected warnings + serverLog.warn', async () => {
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
        stance: Suite.Relationships.PinnedStance,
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
            op: WorldStateExtractorService.Settings.RelationshipOps.Set,
            turnSeq: pairOne.assistantTurn.seq,
            from: Suite.PlayerName,
            to: Suite.CompanionName,
            stance: Suite.Relationships.UpdatedStance,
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
      assert.equal(result.warnings.length, Suite.One);
      assert.equal(result.warnings[Suite.Zero].includes(Suite.UnknownCodeFragment), true);
      assert.equal(warnings.length, Suite.One);
      assert.equal(warnings[Suite.Zero].scope, WorldStateExtractorService.Settings.LogScope.RejectedOps);
      assert.equal(warnings[Suite.Zero].fields.rejectedCount, Suite.One);

      const pinnedAfterReveal = world.store.worldState.getItem(world.campaign.id, pinnedItem.code);
      assert.equal(pinnedAfterReveal.knowers.some((knower) => knower.knowerRef === world.lysandra.id), true);
    } finally {
      world.store.close();
    }
  });

  it('handles FormatRepair skippedBudget for partial-valid vs unparseable output and throws on post-repair truncation or invalid JSON', async () => {
    const partialWorld = createSeededWorld();
    try {
      const pairOne = addTurnPair(partialWorld.store, partialWorld.campaign.id, partialWorld, {
        userText: Suite.Turns.UserOne,
        assistantText: Suite.Turns.AssistantOne,
      });

      let measuredPrimaryTokens = Suite.Zero;
      const probeClient = createFakeClient([JSON.stringify({ items: [], relationships: [], pacts: [] })]);
      const probeExtractor = new WorldStateExtractorService({
        store: partialWorld.store,
        client: probeClient.client,
        scribeService: partialWorld.scribeService,
      });
      await probeExtractor.extractPendingTurns({ campaignId: partialWorld.campaign.id });
      const probeMessages = probeClient.calls[Suite.Zero].messages;
      measuredPrimaryTokens =
        Math.ceil(probeMessages[Suite.Zero].content.length / Suite.CharsPerToken) +
        Math.ceil(probeMessages[Suite.One].content.length / Suite.CharsPerToken);
      partialWorld.store.setCampaignWorldStateLastTurnSeq(partialWorld.campaign.id, Suite.Zero);

      const tightContextLength =
        Suite.ExpectedMaxTokens + measuredPrimaryTokens + Suite.TightRepairMarginTokens;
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
      assert.equal(auditResult.warnings.length, Suite.One);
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
        fromRef: world.lysandra.id,
        fromLabel: world.lysandra.name,
        toKind: EntityRefKind.Character,
        toRef: world.frost.id,
        toLabel: world.frost.name,
        stance: Suite.Relationships.PinnedStance,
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
            op: WorldStateExtractorService.Settings.RelationshipOps.Set,
            turnSeq: pairOne.assistantTurn.seq,
            from: Suite.CompanionName,
            to: Suite.LinkedSubjectAlias,
            stance: Suite.Relationships.UpdatedStance,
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
      assert.equal(allRelationships[Suite.Zero].stance, Suite.Relationships.PinnedStance);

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
            op: WorldStateExtractorService.Settings.RelationshipOps.Set,
            turnSeq: pairOne.assistantTurn.seq,
            from: Suite.PlayerName,
            to: Suite.CompanionName,
            stance: Suite.ChronoStance,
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
            op: WorldStateExtractorService.Settings.RelationshipOps.Set,
            turnSeq: pairOne.userTurn.seq,
            from: Suite.PlayerName,
            to: Suite.CompanionName,
            stance: Suite.ChronoStance,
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
      assert.equal(finalRelation.stance, Suite.ChronoStance);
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
});
