import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { describe, it } from 'node:test';
import { FlashbackSummarizer } from '../src/engine/FlashbackSummarizer.mjs';
import { ContentRefusalError } from '../src/openrouter/ContentRefusalError.mjs';
import { ScribeAnswer } from '../src/scribe/ScribeAnswer.mjs';
import { ScribeKnowledge } from '../src/scribe/ScribeKnowledge.mjs';
import { ScribeLogCore } from '../src/scribe/ScribeLogCore.mjs';
import { ScribeReplay } from '../src/scribe/ScribeReplay.mjs';
import { ScribeService } from '../src/scribe/ScribeService.mjs';
import { CardEntryRules } from '../src/store/CardEntryRules.mjs';
import { ConflictError } from '../src/store/ConflictError.mjs';
import { SchemaUpgrades } from '../src/store/SchemaUpgrades.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { EncounterNpcPresence } from '../src/store/enums/EncounterNpcPresence.mjs';
import { EntryAuthor } from '../src/store/enums/EntryAuthor.mjs';
import { EntryKind } from '../src/store/enums/EntryKind.mjs';
import { FlashbackMode } from '../src/store/enums/FlashbackMode.mjs';
import { ProsePov } from '../src/store/enums/ProsePov.mjs';
import { ProseTense } from '../src/store/enums/ProseTense.mjs';
import { RefusalPolicy } from '../src/store/enums/RefusalPolicy.mjs';
import { SceneStyle } from '../src/store/enums/SceneStyle.mjs';
import { SceneType } from '../src/store/enums/SceneType.mjs';
import { SpeakerType } from '../src/store/enums/SpeakerType.mjs';
import { SpendStage } from '../src/store/enums/SpendStage.mjs';
import { TurnMode } from '../src/store/enums/TurnMode.mjs';
import { TurnRole } from '../src/store/enums/TurnRole.mjs';

const Suite = Object.freeze({
  InMemoryDb: ':memory:',
  TempPrefix: 'worlds-flashback-store-',
  DbFileName: 'v22-upgrade.sqlite',
  StandaloneDbFileName: 'v22-standalone.sqlite',
  ExitCommitDbFileName: 'flashback-exit.sqlite',
  ExpectedLatestVersion: 25,
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  Five: 5,
  OverMaxKnowledgeRepeat: 120,
  ThirtySlotMinutes: 30,
  DefaultDay: 1,
  TimeAfternoon: 'Afternoon',
  DayMonday: 'Monday',
  EmptyText: '',
  NarratorName: 'Narrator',
  InvalidMode: 'daydream',
  ExpectedToldLabel: 'Told to present company',
  ExpectedPrivateLabel: 'Private memory / dream',
  DowngradeToV22Sql: `
    DROP INDEX IF EXISTS idx_turns_campaign_flashback;
    ALTER TABLE turns DROP COLUMN flashback_id;
    ALTER TABLE turns DROP COLUMN flashback_mode;
    PRAGMA user_version = 22;
  `,
  PragmaUserVersionSql: 'PRAGMA user_version',
  PragmaForeignKeyCheckSql: 'PRAGMA foreign_key_check',
  SelectSpendTurnIdSql: 'SELECT turn_id FROM spend_log WHERE id = ?',
  SelectTurnsIndexSql: "SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'turns'",
  FlashbackIndexName: 'idx_turns_campaign_flashback',
  TurnsTable: 'turns',
  FlashbackIdColumn: 'flashback_id',
  FlashbackModeColumn: 'flashback_mode',
  CampaignTitle: 'Glass Vault Chronicles',
  OtherCampaignTitle: 'Foreign Kingdom',
  PresentLocation: 'The Glass-Fissure Vault',
  FlashbackLocationOne: 'Citadel Courtyard',
  FlashbackLocationTwo: 'Sunken Archive',
  EraLabelOne: 'Year 3465 — Before the Schism',
  EraLabelTwo: 'Winter of the Broken Seal',
  FlashbackIdOne: 'fb-001',
  FlashbackIdTwo: 'fb-002',
  FlashbackIdThree: 'fb-003',
  FrostSlug: 'frost',
  FrostName: 'Frost Stormcrown',
  LysandraSlug: 'lysandra',
  LysandraName: 'Lysandra',
  TarynSlug: 'taryn',
  TarynName: 'Taryn',
  MorwenSlug: 'morwen',
  MorwenName: 'Morwen',
  ClaraSlug: 'clara',
  ClaraName: 'Inquisitor Clara',
  ArchivedSlug: 'archived-mage',
  ArchivedName: 'Archived Mage',
  ForeignSlug: 'foreign-knight',
  ForeignName: 'Foreign Knight',
  UnknownCharacterId: 'missing-char-id',
  ActiveNpcHandle: 'vault-guard',
  ActiveNpcName: 'Vault Guard',
  RemoteNpcHandle: 'watch-courier',
  RemoteNpcName: 'Watch Courier',
  DepartedNpcHandle: 'old-warden',
  DepartedNpcName: 'Old Warden',
  FlashbackNpcName: 'Yeralina',
  FlashbackNpcRole: 'High Archivist',
  NpcRoleGuard: 'Guard',
  TurnUserTextOne: 'We inspect the cracked vault door.',
  TurnAssistantTextOne: 'Cold air hums through the glass fissure.',
  FlashbackUserTextOne: 'Frost steps forward to confront Yeralina.',
  FlashbackAssistantTextOne: 'Yeralina seals the runic vault key in silence.',
  ImportedText: 'An imported flashback echo.',
  StandaloneContinueText: 'Yeralina waits beside the cracked obelisk.',
  StandaloneReplacedText: 'Yeralina lowers the lantern beside the obelisk.',
  BridgeText: 'Lysandra finishes recounting the vault oath, and the cold silence settles back over The Glass-Fissure Vault.',
  KnowledgeText: 'Lysandra revealed that the runic vault key was split before the Schism.',
  ModelId: 'openrouter/flashback-test-model',
  FallbackModelId: 'openrouter/flashback-fallback-model',
  SpendIdPrimary: 'spend-primary-1',
  SpendIdRepair: 'spend-repair-2',
  SpendIdMissing: 'spend-does-not-exist',
  PromptTokens: 120,
  CompletionTokens: 45,
  FactKeyWeather: 'weather',
  FactTextCold: 'Frost coats the stone floor.',
  SubjectYeralinaLabel: 'Yeralina',
  FactCategoryBackground: 'background',
  FactTextKeySplit: 'Frost witnessed the runic vault key being split in half.',
  FactTextYeralinaSecret: 'Yeralina hid the true master sigil beneath the altar without telling anyone.',
  FactTextUnionTarget: 'The silver seal opens only at midnight.',
  FactTextEveryoneTarget: 'The citadel bells rang at dawn.',
  MalformedOutput: 'Here is a plain summary without any XML tags at all.',
  ValidXmlBridge: 'Frost lets the memory fade as the vault air cools around Lysandra and Taryn.',
  ValidXmlKnowledge: 'Frost argued with Yeralina before the Schism and saw the seal fracture.',
  DirtyXmlKnowledgePrefix: '<note>Frost & Yeralina\nargued\tdeeply about <relic> ',
  DirtyXmlKnowledgeWord: 'stone ',
  ExpectedFlashbackPrefixOne: '[Flashback — Year 3465 — Before the Schism]',
  ExpectedFlashbackPrefixDefault: '[Flashback — Past]',
  UnknownKeyValue: 'unexpected',
  PunctuationOnlyPovName: '...',
  SymbolKeyLabel: 'extraSymbol',
  PrimaryContextLength: 128000,
  FallbackContextLength: 4096,
  FallbackCharsPerToken: 3,
  OldestMarker: 'ANCIENT_FIRST_BEAT_MARKER',
  MiddleMarker: 'MIDDLE_SECOND_BEAT_MARKER',
  NewestMarker: 'FINAL_THIRD_BEAT_MARKER',
  PaddingWord: 'chronicle ',
  PaddingRepeatCount: 900,
  SpendIdFallbackAttempt: 'spend-fallback-2',
  SpendIdFallbackRepair: 'spend-fallback-repair-3',
  RefusalReason: 'moderation_refusal',
});

/**
 * @param {import('node:test').TestContext} testContext
 * @returns {string}
 * @throws {Error}
 */
function createTempDir(testContext) {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), Suite.TempPrefix));
  testContext.after(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });
  return tempDir;
}

/**
 * @param {string} dbPath
 * @returns {{campaignId: string, seqBefore: number, existingTurnId: string}}
 * @throws {Error}
 */
function createV22DatabaseOnDisk(dbPath) {
  const seedStore = new SqliteStore(dbPath);
  let campaignId;
  let seqBefore;
  let existingTurnId;
  try {
    const campaign = seedStore.createCampaign({ title: Suite.CampaignTitle });
    campaignId = campaign.id;
    const frost = seedStore.createCharacter(campaign.id, {
      slug: Suite.FrostSlug,
      name: Suite.FrostName,
      isPlayer: true,
    });
    const pair = seedStore.commitTurnPair({
      campaignId: campaign.id,
      userTurn: { mode: TurnMode.Normal, rawText: Suite.TurnUserTextOne, witnessIds: [frost.id] },
      userBeat: {
        speakerType: SpeakerType.Player,
        characterId: frost.id,
        speakerName: Suite.FrostName,
        text: Suite.TurnUserTextOne,
      },
      assistantTurn: { mode: TurnMode.Normal, rawText: Suite.TurnAssistantTextOne, witnessIds: [frost.id] },
      assistantBeats: [
        {
          speakerType: SpeakerType.Narrator,
          characterId: null,
          speakerName: Suite.NarratorName,
          text: Suite.TurnAssistantTextOne,
        },
      ],
      nextSceneState: {
        ...campaign.sceneState,
        location: Suite.PresentLocation,
        presentIds: [frost.id],
      },
    });
    existingTurnId = pair.assistantTurn.id;
    seqBefore = seedStore.getLocalChangeSeq();
  } finally {
    seedStore.close();
  }

  const rawDb = new DatabaseSync(dbPath);
  try {
    rawDb.exec(Suite.DowngradeToV22Sql);
  } finally {
    rawDb.close();
  }
  return { campaignId, seqBefore, existingTurnId };
}

/**
 * @param {SqliteStore} store
 * @returns {{campaign: object, frost: object, lysandra: object, taryn: object, morwen: object, clara: object}}
 * @throws {Error}
 */
function createEnsembleFixture(store) {
  const campaign = store.createCampaign({ title: Suite.CampaignTitle });
  const frost = store.createCharacter(campaign.id, {
    slug: Suite.FrostSlug,
    name: Suite.FrostName,
    isPlayer: true,
  });
  const lysandra = store.createCharacter(campaign.id, {
    slug: Suite.LysandraSlug,
    name: Suite.LysandraName,
  });
  const taryn = store.createCharacter(campaign.id, {
    slug: Suite.TarynSlug,
    name: Suite.TarynName,
  });
  const morwen = store.createCharacter(campaign.id, {
    slug: Suite.MorwenSlug,
    name: Suite.MorwenName,
  });
  const clara = store.createCharacter(campaign.id, {
    slug: Suite.ClaraSlug,
    name: Suite.ClaraName,
  });
  const updatedCampaign = store.updateCampaign(campaign.id, {
    playerCharacterId: frost.id,
    sceneState: {
      sceneNumber: Suite.Three,
      day: Suite.DefaultDay,
      timeLabel: Suite.TimeAfternoon,
      slotMinutes: Suite.ThirtySlotMinutes,
      dayOfWeek: Suite.DayMonday,
      location: Suite.PresentLocation,
      sceneType: SceneType.Private,
      presentIds: [frost.id, lysandra.id, taryn.id],
      remoteIds: [morwen.id],
      facts: [{ key: Suite.FactKeyWeather, text: Suite.FactTextCold }],
      style: SceneStyle.Investigation,
      pinnedStyle: SceneStyle.Investigation,
    },
  });
  return { campaign: updatedCampaign, frost, lysandra, taryn, morwen, clara };
}

describe('FlashbackMode enum', () => {
  it('freezes values, validates members, maps labels, and rejects unknown values with RangeError', () => {
    assert.equal(Object.isFrozen(FlashbackMode), true);
    assert.equal(Object.isFrozen(FlashbackMode.AllValues), true);
    assert.deepEqual(FlashbackMode.AllValues, [FlashbackMode.Told, FlashbackMode.Private]);
    assert.equal(FlashbackMode.isValid(FlashbackMode.Told), true);
    assert.equal(FlashbackMode.isValid(FlashbackMode.Private), true);
    assert.equal(FlashbackMode.isValid(Suite.InvalidMode), false);
    assert.equal(FlashbackMode.isValid(null), false);
    assert.equal(FlashbackMode.label(FlashbackMode.Told), Suite.ExpectedToldLabel);
    assert.equal(FlashbackMode.label(FlashbackMode.Private), Suite.ExpectedPrivateLabel);
    assert.throws(() => FlashbackMode.label(Suite.InvalidMode), RangeError);
  });
});

describe('Schema v22 -> v23 migration and idempotency', () => {
  it('upgrades a v22 temp SQLite DB to v23 preserving existing turns with NULL flashback columns and creating the index', (testContext) => {
    const tempDir = createTempDir(testContext);
    const storeDbPath = path.join(tempDir, Suite.DbFileName);
    const { campaignId, seqBefore, existingTurnId } = createV22DatabaseOnDisk(storeDbPath);

    const upgradedStore = new SqliteStore(storeDbPath);
    try {
      assert.equal(SchemaUpgrades.Latest, Suite.ExpectedLatestVersion);
      assert.equal(upgradedStore.getLocalChangeSeq(), seqBefore);
      const existingTurn = upgradedStore.getTurn(campaignId, existingTurnId);
      assert.notEqual(existingTurn, null);
      assert.equal(existingTurn.flashbackId, null);
      assert.equal(existingTurn.flashbackMode, null);
      assert.equal(upgradedStore.getCampaign(campaignId).sceneState.flashback, null);
    } finally {
      upgradedStore.close();
    }

    const inspectStoreDb = new DatabaseSync(storeDbPath);
    try {
      assert.equal(
        Number(inspectStoreDb.prepare(Suite.PragmaUserVersionSql).get().user_version),
        Suite.ExpectedLatestVersion,
      );
      const indexNames = inspectStoreDb.prepare(Suite.SelectTurnsIndexSql).all().map((row) => row.name);
      assert.equal(indexNames.includes(Suite.FlashbackIndexName), true);
      assert.deepEqual(inspectStoreDb.prepare(Suite.PragmaForeignKeyCheckSql).all(), []);
    } finally {
      inspectStoreDb.close();
    }

    const standaloneDbPath = path.join(tempDir, Suite.StandaloneDbFileName);
    createV22DatabaseOnDisk(standaloneDbPath);
    const step23 = SchemaUpgrades.steps.find(
      (step) => step.version === SchemaUpgrades.Settings.FlashbackStepVersion,
    );
    assert.notEqual(step23, undefined);

    const rawDb = new DatabaseSync(standaloneDbPath);
    try {
      assert.equal(SchemaUpgrades.hasColumn(rawDb, Suite.TurnsTable, Suite.FlashbackIdColumn), false);
      assert.equal(SchemaUpgrades.hasColumn(rawDb, Suite.TurnsTable, Suite.FlashbackModeColumn), false);
      step23.apply(rawDb);
      step23.apply(rawDb);
      assert.equal(SchemaUpgrades.hasColumn(rawDb, Suite.TurnsTable, Suite.FlashbackIdColumn), true);
      assert.equal(SchemaUpgrades.hasColumn(rawDb, Suite.TurnsTable, Suite.FlashbackModeColumn), true);
      const indexNames = rawDb.prepare(Suite.SelectTurnsIndexSql).all().map((row) => row.name);
      assert.equal(indexNames.includes(Suite.FlashbackIndexName), true);
      assert.deepEqual(rawDb.prepare(Suite.PragmaForeignKeyCheckSql).all(), []);
    } finally {
      rawDb.close();
    }
  });
});

describe('SqliteStore flashback lifecycle, validation, unique sceneNumber, and turn persistence', () => {
  it('snapshots sceneState and active/remote/departed encounter_npcs, validates strict allowlists and IDs, and restores cleanly', () => {
    const store = new SqliteStore(Suite.InMemoryDb);
    try {
      const { campaign, frost, lysandra, taryn, morwen } = createEnsembleFixture(store);
      const archivedChar = store.createCharacter(campaign.id, {
        slug: Suite.ArchivedSlug,
        name: Suite.ArchivedName,
      });
      store.updateCharacter(campaign.id, archivedChar.id, { archived: true });
      const foreignCampaign = store.createCampaign({ title: Suite.OtherCampaignTitle });
      const foreignChar = store.createCharacter(foreignCampaign.id, {
        slug: Suite.ForeignSlug,
        name: Suite.ForeignName,
      });

      const activeNpc = store.createEncounterNpc(campaign.id, {
        handle: Suite.ActiveNpcHandle,
        name: Suite.ActiveNpcName,
        role: Suite.NpcRoleGuard,
        presence: EncounterNpcPresence.Active,
      });
      const remoteNpc = store.createEncounterNpc(campaign.id, {
        handle: Suite.RemoteNpcHandle,
        name: Suite.RemoteNpcName,
        role: Suite.NpcRoleGuard,
        presence: EncounterNpcPresence.Remote,
      });
      const departedNpc = store.createEncounterNpc(campaign.id, {
        handle: Suite.DepartedNpcHandle,
        name: Suite.DepartedNpcName,
        role: Suite.NpcRoleGuard,
        presence: EncounterNpcPresence.Departed,
      });

      assert.throws(() => store.restoreSuspendedFlashback(campaign.id), ConflictError);

      assert.throws(
        () => store.startFlashback({
          campaignId: campaign.id,
          flashbackId: Suite.FlashbackIdOne,
          mode: FlashbackMode.Told,
          povCharacterId: Suite.UnknownCharacterId,
          povName: Suite.FrostName,
          eraLabel: Suite.EraLabelOne,
          location: Suite.FlashbackLocationOne,
          castIds: [frost.id],
          listenerIds: [lysandra.id],
        }),
        RangeError,
      );
      assert.throws(
        () => store.startFlashback({
          campaignId: campaign.id,
          flashbackId: Suite.FlashbackIdOne,
          mode: FlashbackMode.Told,
          povCharacterId: frost.id,
          povName: Suite.FrostName,
          eraLabel: Suite.EraLabelOne,
          location: Suite.FlashbackLocationOne,
          castIds: [archivedChar.id],
          listenerIds: [lysandra.id],
        }),
        RangeError,
      );
      assert.throws(
        () => store.startFlashback({
          campaignId: campaign.id,
          flashbackId: Suite.FlashbackIdOne,
          mode: FlashbackMode.Told,
          povCharacterId: frost.id,
          povName: Suite.FrostName,
          eraLabel: Suite.EraLabelOne,
          location: Suite.FlashbackLocationOne,
          castIds: [frost.id],
          listenerIds: [foreignChar.id],
        }),
        RangeError,
      );

      assert.throws(
        () => store.updateCampaign(campaign.id, {
          sceneState: {
            ...campaign.sceneState,
            flashback: {
              id: Suite.FlashbackIdOne,
              mode: FlashbackMode.Told,
              povCharacterId: frost.id,
              povName: Suite.FrostName,
              eraLabel: Suite.EraLabelOne,
              startedAfterSeq: Suite.Zero,
              listenerIds: [lysandra.id],
              suspendedScene: campaign.sceneState,
              suspendedEncounterNpcs: [],
              unknownKey: Suite.UnknownKeyValue,
            },
          },
        }),
        TypeError,
      );

      assert.throws(
        () => store.updateCampaign(campaign.id, {
          sceneState: {
            ...campaign.sceneState,
            flashback: {
              id: Suite.FlashbackIdOne,
              mode: FlashbackMode.Told,
              povCharacterId: frost.id,
              povName: Suite.FrostName,
              eraLabel: Suite.EraLabelOne,
              startedAfterSeq: Suite.Zero,
              listenerIds: [lysandra.id],
              suspendedScene: new Date(),
              suspendedEncounterNpcs: [],
            },
          },
        }),
        TypeError,
      );

      const symbolSuspendedScene = {
        ...campaign.sceneState,
        [Symbol(Suite.SymbolKeyLabel)]: Suite.One,
      };
      assert.throws(
        () => store.updateCampaign(campaign.id, {
          sceneState: {
            ...campaign.sceneState,
            flashback: {
              id: Suite.FlashbackIdOne,
              mode: FlashbackMode.Told,
              povCharacterId: frost.id,
              povName: Suite.FrostName,
              eraLabel: Suite.EraLabelOne,
              startedAfterSeq: Suite.Zero,
              listenerIds: [lysandra.id],
              suspendedScene: symbolSuspendedScene,
              suspendedEncounterNpcs: [],
            },
          },
        }),
        TypeError,
      );

      const started = store.startFlashback({
        campaignId: campaign.id,
        flashbackId: Suite.FlashbackIdOne,
        mode: FlashbackMode.Told,
        povCharacterId: frost.id,
        povName: Suite.FrostName,
        eraLabel: Suite.EraLabelOne,
        location: Suite.FlashbackLocationOne,
        castIds: [frost.id],
        listenerIds: [lysandra.id, taryn.id, morwen.id],
        initialNpcs: [{ name: Suite.FlashbackNpcName, role: Suite.FlashbackNpcRole }],
      });

      assert.equal(started.campaign.sceneState.sceneNumber, Suite.Four);
      assert.equal(started.campaign.sceneState.day, Suite.DefaultDay);
      assert.equal(started.campaign.sceneState.timeLabel, Suite.TimeAfternoon);
      assert.equal(started.campaign.sceneState.slotMinutes, Suite.ThirtySlotMinutes);
      assert.equal(started.campaign.sceneState.dayOfWeek, Suite.DayMonday);
      assert.equal(started.campaign.sceneState.sceneType, SceneType.Private);
      assert.equal(started.campaign.sceneState.location, Suite.FlashbackLocationOne);
      assert.deepEqual(started.campaign.sceneState.presentIds, [frost.id]);
      assert.deepEqual(started.campaign.sceneState.remoteIds, []);
      assert.deepEqual(started.campaign.sceneState.facts, []);
      assert.equal(started.campaign.sceneState.style, SceneStyle.None);
      assert.equal(started.campaign.sceneState.pinnedStyle, null);
      assert.equal(started.encounterNpcs.length, Suite.One);
      assert.equal(started.encounterNpcs[Suite.Zero].name, Suite.FlashbackNpcName);
      assert.equal(started.encounterNpcs[Suite.Zero].presence, EncounterNpcPresence.Active);
      assert.equal(started.encounterNpcs[Suite.Zero].introducedScene, Suite.Four);
      assert.equal(started.campaign.sceneState.flashback.suspendedEncounterNpcs.length, Suite.Three);

      assert.throws(
        () => store.startFlashback({
          campaignId: campaign.id,
          flashbackId: Suite.FlashbackIdTwo,
          mode: FlashbackMode.Private,
          povCharacterId: frost.id,
          povName: Suite.FrostName,
          eraLabel: Suite.EraLabelTwo,
          location: Suite.FlashbackLocationTwo,
          castIds: [frost.id],
          listenerIds: [],
        }),
        ConflictError,
      );

      assert.throws(
        () => store.updateCampaign(campaign.id, {
          sceneState: {
            ...started.campaign.sceneState,
            flashback: {
              ...started.campaign.sceneState.flashback,
              suspendedScene: started.campaign.sceneState,
            },
          },
        }),
        RangeError,
      );

      const restored = store.restoreSuspendedFlashback(campaign.id);
      assert.equal(restored.campaign.sceneState.flashback, null);
      assert.equal(restored.campaign.sceneState.sceneNumber, Suite.Three);
      assert.equal(restored.campaign.sceneState.location, Suite.PresentLocation);
      assert.deepEqual(restored.campaign.sceneState.presentIds, [frost.id, lysandra.id, taryn.id]);
      assert.deepEqual(restored.campaign.sceneState.remoteIds, [morwen.id]);
      assert.deepEqual(restored.campaign.sceneState.facts, [{ key: Suite.FactKeyWeather, text: Suite.FactTextCold }]);
      assert.equal(restored.campaign.sceneState.style, SceneStyle.Investigation);
      assert.equal(restored.campaign.sceneState.pinnedStyle, SceneStyle.Investigation);
      assert.deepEqual(
        restored.encounterNpcs.map((npc) => ({ id: npc.id, presence: npc.presence })),
        [
          { id: activeNpc.id, presence: EncounterNpcPresence.Active },
          { id: remoteNpc.id, presence: EncounterNpcPresence.Remote },
          { id: departedNpc.id, presence: EncounterNpcPresence.Departed },
        ],
      );
    } finally {
      store.close();
    }
  });

  it('allocates globally unique sceneNumbers across two consecutive flashbacks in Scene #3 and persists flashback turn columns', () => {
    const store = new SqliteStore(Suite.InMemoryDb);
    try {
      const { campaign, frost, lysandra } = createEnsembleFixture(store);
      const firstFb = store.startFlashback({
        campaignId: campaign.id,
        flashbackId: Suite.FlashbackIdOne,
        mode: FlashbackMode.Private,
        povCharacterId: frost.id,
        povName: Suite.FrostName,
        eraLabel: Suite.EraLabelOne,
        location: Suite.FlashbackLocationOne,
        castIds: [frost.id],
        listenerIds: [],
      });
      assert.equal(firstFb.campaign.sceneState.sceneNumber, Suite.Four);

      assert.throws(
        () => store.commitTurnPair({
          campaignId: campaign.id,
          userTurn: {
            mode: TurnMode.Normal,
            rawText: Suite.FlashbackUserTextOne,
            flashbackId: Suite.FlashbackIdOne,
            flashbackMode: null,
          },
          userBeat: {
            speakerType: SpeakerType.Player,
            characterId: frost.id,
            speakerName: Suite.FrostName,
            text: Suite.FlashbackUserTextOne,
          },
          assistantTurn: { mode: TurnMode.Normal, rawText: Suite.FlashbackAssistantTextOne },
          assistantBeats: [
            {
              speakerType: SpeakerType.Narrator,
              characterId: null,
              speakerName: Suite.NarratorName,
              text: Suite.FlashbackAssistantTextOne,
            },
          ],
          nextSceneState: firstFb.campaign.sceneState,
        }),
        RangeError,
      );

      const pairOne = store.commitTurnPair({
        campaignId: campaign.id,
        flashbackId: Suite.FlashbackIdOne,
        flashbackMode: FlashbackMode.Private,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: Suite.FlashbackUserTextOne,
          witnessIds: [frost.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: frost.id,
          speakerName: Suite.FrostName,
          text: Suite.FlashbackUserTextOne,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: Suite.FlashbackAssistantTextOne,
          witnessIds: [frost.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: Suite.NarratorName,
            text: Suite.FlashbackAssistantTextOne,
          },
        ],
        nextSceneState: firstFb.campaign.sceneState,
      });
      assert.equal(pairOne.userTurn.flashbackId, Suite.FlashbackIdOne);
      assert.equal(pairOne.userTurn.flashbackMode, FlashbackMode.Private);
      assert.equal(pairOne.assistantTurn.flashbackId, Suite.FlashbackIdOne);
      assert.equal(pairOne.assistantTurn.flashbackMode, FlashbackMode.Private);

      const standaloneCommitted = store.commitStandaloneAssistantTurn({
        campaignId: campaign.id,
        flashbackId: Suite.FlashbackIdOne,
        flashbackMode: FlashbackMode.Private,
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: Suite.StandaloneContinueText,
          witnessIds: [frost.id],
          directorPlan: { continueScene: true },
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: Suite.NarratorName,
            text: Suite.StandaloneContinueText,
          },
        ],
        sceneStateBefore: firstFb.campaign.sceneState,
        nextSceneState: firstFb.campaign.sceneState,
      });
      assert.equal(standaloneCommitted.assistantTurn.flashbackId, Suite.FlashbackIdOne);
      assert.equal(standaloneCommitted.assistantTurn.flashbackMode, FlashbackMode.Private);

      const standaloneReplaced = store.replaceStandaloneAssistantTurn({
        campaignId: campaign.id,
        previousAssistantTurnId: standaloneCommitted.assistantTurn.id,
        flashbackId: Suite.FlashbackIdOne,
        flashbackMode: FlashbackMode.Private,
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: Suite.StandaloneReplacedText,
          witnessIds: [frost.id],
          directorPlan: { continueScene: true },
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: Suite.NarratorName,
            text: Suite.StandaloneReplacedText,
          },
        ],
        sceneStateBefore: firstFb.campaign.sceneState,
        nextSceneState: firstFb.campaign.sceneState,
      });
      assert.equal(standaloneReplaced.assistantTurn.flashbackId, Suite.FlashbackIdOne);
      assert.equal(standaloneReplaced.assistantTurn.flashbackMode, FlashbackMode.Private);

      const deletedAssistant = store.deleteLastAssistantTurn(campaign.id);
      assert.equal(deletedAssistant.deletedFlashbackExitId, null);

      const deletedPairAssistant = store.deleteLastAssistantTurn(campaign.id);
      assert.equal(deletedPairAssistant.deletedFlashbackExitId, null);

      const recommittedAssistant = store.commitAssistantTurn({
        campaignId: campaign.id,
        userTurnId: pairOne.userTurn.id,
        flashbackId: Suite.FlashbackIdOne,
        flashbackMode: FlashbackMode.Private,
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: Suite.FlashbackAssistantTextOne,
          witnessIds: [frost.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: Suite.NarratorName,
            text: Suite.FlashbackAssistantTextOne,
          },
        ],
        nextSceneState: firstFb.campaign.sceneState,
        spendIds: [],
      });
      assert.equal(recommittedAssistant.flashbackId, Suite.FlashbackIdOne);
      assert.equal(recommittedAssistant.flashbackMode, FlashbackMode.Private);

      const fbOneTurns = store.listFlashbackTurns(campaign.id, Suite.FlashbackIdOne);
      assert.equal(fbOneTurns.length, Suite.Two);
      assert.equal(fbOneTurns[Suite.Zero].id, pairOne.userTurn.id);
      assert.equal(fbOneTurns[Suite.One].id, recommittedAssistant.id);

      const restoredOne = store.restoreSuspendedFlashback(campaign.id);
      assert.equal(restoredOne.campaign.sceneState.sceneNumber, Suite.Three);
      assert.equal(store.getMaxSceneNumber(campaign.id), Suite.Four);

      const secondFb = store.startFlashback({
        campaignId: campaign.id,
        flashbackId: Suite.FlashbackIdTwo,
        mode: FlashbackMode.Told,
        povCharacterId: lysandra.id,
        povName: Suite.LysandraName,
        eraLabel: Suite.EraLabelTwo,
        location: Suite.FlashbackLocationTwo,
        castIds: [lysandra.id],
        listenerIds: [frost.id],
      });
      assert.equal(secondFb.campaign.sceneState.sceneNumber, Suite.Five);

      store.importTurns(campaign.id, [
        {
          role: TurnRole.Assistant,
          mode: TurnMode.Narrator,
          rawText: Suite.ImportedText,
          sceneNumber: Suite.Five,
          flashbackId: Suite.FlashbackIdTwo,
          flashbackMode: FlashbackMode.Told,
          witnessIds: [lysandra.id],
          beats: [
            {
              speakerType: SpeakerType.Narrator,
              characterId: null,
              speakerName: Suite.NarratorName,
              text: Suite.ImportedText,
            },
          ],
        },
      ]);
      const fbTwoTurns = store.listFlashbackTurns(campaign.id, Suite.FlashbackIdTwo);
      assert.equal(fbTwoTurns.length, Suite.One);
      assert.equal(fbTwoTurns[Suite.Zero].flashbackId, Suite.FlashbackIdTwo);
      assert.equal(fbTwoTurns[Suite.Zero].flashbackMode, FlashbackMode.Told);

      const restoredTwo = store.restoreSuspendedFlashback(campaign.id);
      assert.equal(restoredTwo.campaign.sceneState.sceneNumber, Suite.Three);
      assert.equal(store.getMaxSceneNumber(campaign.id), Suite.Five);
    } finally {
      store.close();
    }
  });
});

describe('commitFlashbackExit atomicity, !isPlayer filtering, Scribe Widen union & epistemic guard, and delete rewind', () => {
  it('filters out playerCharacterId from card_entries, rolls back on error, commits atomically, and cleans up on deleteLastTurnPair', (testContext) => {
    const tempDir = createTempDir(testContext);
    const dbPath = path.join(tempDir, Suite.ExitCommitDbFileName);
    const store = new SqliteStore(dbPath);
    try {
      const { campaign, frost, lysandra, taryn, morwen, clara } = createEnsembleFixture(store);
      const presentNpc = store.createEncounterNpc(campaign.id, {
        handle: Suite.ActiveNpcHandle,
        name: Suite.ActiveNpcName,
        role: Suite.NpcRoleGuard,
        presence: EncounterNpcPresence.Active,
      });

      const started = store.startFlashback({
        campaignId: campaign.id,
        flashbackId: Suite.FlashbackIdOne,
        mode: FlashbackMode.Told,
        povCharacterId: lysandra.id,
        povName: Suite.LysandraName,
        eraLabel: Suite.EraLabelOne,
        location: Suite.FlashbackLocationOne,
        castIds: [lysandra.id],
        listenerIds: [frost.id, taryn.id, morwen.id],
        initialNpcs: [{ name: Suite.FlashbackNpcName, role: Suite.FlashbackNpcRole }],
      });

      const flashbackPair = store.commitTurnPair({
        campaignId: campaign.id,
        flashbackId: Suite.FlashbackIdOne,
        flashbackMode: FlashbackMode.Told,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: Suite.FlashbackUserTextOne,
          witnessIds: [lysandra.id],
        },
        userBeat: {
          speakerType: SpeakerType.Character,
          characterId: lysandra.id,
          speakerName: Suite.LysandraName,
          text: Suite.FlashbackUserTextOne,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: Suite.FlashbackAssistantTextOne,
          witnessIds: [lysandra.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: Suite.NarratorName,
            text: Suite.FlashbackAssistantTextOne,
          },
        ],
        nextSceneState: started.campaign.sceneState,
      });

      const scribeService = new ScribeService({ store });
      const log = ScribeLogCore.create();
      let state = ScribeReplay.run(log, []);
      const syncedFrost = ScribeLogCore.syncCharacterSubject(log, state, { name: Suite.FrostName });
      state = ScribeReplay.run(log, []);
      const syncedLysandra = ScribeLogCore.syncCharacterSubject(log, state, { name: Suite.LysandraName });
      state = ScribeReplay.run(log, []);
      const syncedTaryn = ScribeLogCore.syncCharacterSubject(log, state, { name: Suite.TarynName });
      state = ScribeReplay.run(log, []);
      const syncedMorwen = ScribeLogCore.syncCharacterSubject(log, state, { name: Suite.MorwenName });
      state = ScribeReplay.run(log, []);
      const syncedClara = ScribeLogCore.syncCharacterSubject(log, state, { name: Suite.ClaraName });
      state = ScribeReplay.run(log, []);
      const syncedYeralina = ScribeLogCore.syncCharacterSubject(log, state, { name: Suite.SubjectYeralinaLabel });

      store.updateCharacter(campaign.id, frost.id, { scribeSubjectId: syncedFrost.subjectId });
      store.updateCharacter(campaign.id, lysandra.id, { scribeSubjectId: syncedLysandra.subjectId });
      store.updateCharacter(campaign.id, taryn.id, { scribeSubjectId: syncedTaryn.subjectId });
      store.updateCharacter(campaign.id, morwen.id, { scribeSubjectId: syncedMorwen.subjectId });
      store.updateCharacter(campaign.id, clara.id, { scribeSubjectId: syncedClara.subjectId });

      const charactersById = new Map(
        scribeService.listAllCharacters(campaign.id).map((character) => [character.id, character]),
      );
      const flashbackTurns = store.listFlashbackTurns(campaign.id, Suite.FlashbackIdOne);
      const sceneOps = scribeService.synthesizeSceneOperations(flashbackTurns, charactersById);
      assert.equal(sceneOps.length, Suite.One);
      assert.equal(sceneOps[Suite.Zero].reach, ScribeAnswer.Reach.Private);
      assert.equal(sceneOps[Suite.Zero].summary.startsWith(Suite.ExpectedFlashbackPrefixOne), true);
      assert.deepEqual(
        sceneOps[Suite.Zero].present.map((entry) => entry.subject),
        [syncedLysandra.subjectId],
      );

      const defaultEraTurn = {
        ...flashbackTurns[Suite.Zero],
        sceneStateAfter: {
          ...flashbackTurns[Suite.Zero].sceneStateAfter,
          flashback: {
            ...flashbackTurns[Suite.Zero].sceneStateAfter.flashback,
            eraLabel: Suite.EmptyText,
          },
        },
      };
      const defaultEraOps = scribeService.synthesizeSceneOperations([defaultEraTurn], charactersById);
      assert.equal(defaultEraOps[Suite.Zero].summary.startsWith(Suite.ExpectedFlashbackPrefixDefault), true);

      const allTurns = [flashbackPair.userTurn, flashbackPair.assistantTurn];
      const order = allTurns.map((turn) => ({ id: turn.id, position: turn.seq }));
      state = ScribeReplay.run(log, order);
      const appendMessages = allTurns.map((turn) => ({
        id: turn.id,
        position: turn.seq,
        text: turn.rawText,
      }));
      const appendResult = ScribeLogCore.append(
        log,
        state,
        [
          ...sceneOps,
          {
            type: ScribeAnswer.Type.Fact,
            label: Suite.LysandraName,
            category: Suite.FactCategoryBackground,
            text: Suite.FactTextKeySplit,
            position: flashbackPair.assistantTurn.seq,
            hidden: false,
            target: null,
          },
          {
            type: ScribeAnswer.Type.Fact,
            label: Suite.SubjectYeralinaLabel,
            category: Suite.FactCategoryBackground,
            text: Suite.FactTextYeralinaSecret,
            position: flashbackPair.assistantTurn.seq,
            hidden: true,
            target: null,
          },
        ],
        {
          messages: appendMessages,
          origin: ScribeLogCore.Origin.Story,
        },
      );
      assert.equal(appendResult.refused.length, Suite.Zero);
      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(log),
        lastTurnSeq: flashbackPair.assistantTurn.seq,
        dirty: false,
      });

      const preparedWidening = scribeService.prepareFlashbackExitWidening({
        campaignId: campaign.id,
        flashbackId: Suite.FlashbackIdOne,
        firstSeq: flashbackPair.userTurn.seq,
        lastSeq: flashbackPair.assistantTurn.seq,
        povSubjectId: syncedLysandra.subjectId,
        listenerSubjectIds: [syncedFrost.subjectId, syncedTaryn.subjectId, syncedMorwen.subjectId],
      });
      assert.equal(preparedWidening.widenedFactCount, Suite.One);
      assert.notEqual(preparedWidening.scribeBookUpdate, null);

      const spendEntry = store.recordSpend({
        campaignId: campaign.id,
        stage: SpendStage.Scribe,
        model: Suite.ModelId,
        promptTokens: Suite.PromptTokens,
        completionTokens: Suite.CompletionTokens,
        costUsd: null,
      });

      assert.throws(
        () => store.commitFlashbackExit({
          campaignId: campaign.id,
          bridgeText: Suite.BridgeText,
          knowledgeText: Suite.KnowledgeText,
          spendIds: [Suite.SpendIdMissing],
          scribeBookUpdate: preparedWidening.scribeBookUpdate,
        }),
        RangeError,
      );
      assert.notEqual(store.getCampaign(campaign.id).sceneState.flashback, null);
      assert.equal(store.loadCurrentCardEntries(campaign.id, [taryn.id]).get(taryn.id).length, Suite.Zero);
      assert.equal(store.getScribeBook(campaign.id).bookJson, JSON.stringify(log));

      const committed = store.commitFlashbackExit({
        campaignId: campaign.id,
        bridgeText: Suite.BridgeText,
        knowledgeText: Suite.KnowledgeText,
        spendIds: [spendEntry.id],
        scribeBookUpdate: preparedWidening.scribeBookUpdate,
      });

      assert.equal(committed.campaign.sceneState.flashback, null);
      assert.equal(committed.campaign.sceneState.sceneNumber, Suite.Three);
      assert.equal(committed.campaign.sceneState.location, Suite.PresentLocation);
      assert.deepEqual(committed.encounterNpcs.map((npc) => npc.id), [presentNpc.id]);
      assert.equal(committed.knowledgeEntryIds.length, Suite.Two);
      assert.equal(committed.exitTurn.mode, TurnMode.Narrator);
      assert.equal(committed.exitTurn.sceneNumber, Suite.Three);
      assert.equal(committed.exitTurn.flashbackId, null);
      assert.equal(committed.exitTurn.flashbackMode, null);
      assert.deepEqual(committed.exitTurn.witnessIds, [lysandra.id, frost.id, taryn.id, morwen.id]);
      assert.deepEqual(committed.exitTurn.directorPlan.flashbackExit.knowledgeEntryIds, committed.knowledgeEntryIds);
      const inspectSpendDb = new DatabaseSync(dbPath);
      try {
        const spendRow = inspectSpendDb.prepare(Suite.SelectSpendTurnIdSql).get(spendEntry.id);
        assert.equal(spendRow.turn_id, committed.exitTurn.id);
      } finally {
        inspectSpendDb.close();
      }

      const entriesByChar = store.loadCurrentCardEntries(campaign.id, [frost.id, lysandra.id, taryn.id, morwen.id]);
      assert.equal(entriesByChar.get(frost.id).length, Suite.Zero);
      assert.equal(entriesByChar.get(lysandra.id).length, Suite.Zero);
      assert.equal(entriesByChar.get(taryn.id).length, Suite.One);
      assert.equal(entriesByChar.get(morwen.id).length, Suite.One);
      assert.equal(entriesByChar.get(taryn.id)[Suite.Zero].kind, EntryKind.Knowledge);
      assert.equal(entriesByChar.get(taryn.id)[Suite.Zero].author, EntryAuthor.Operator);
      assert.equal(entriesByChar.get(taryn.id)[Suite.Zero].aboutName, Suite.LysandraName);
      assert.equal(entriesByChar.get(taryn.id)[Suite.Zero].aboutCharacterId, lysandra.id);
      assert.equal(entriesByChar.get(taryn.id)[Suite.Zero].text, Suite.KnowledgeText);

      const loadedAfterExit = scribeService.loadState(campaign.id);
      const keySplitFact = loadedAfterExit.state.facts.find((fact) => fact.text === Suite.FactTextKeySplit);
      const hiddenSecretFact = loadedAfterExit.state.facts.find((fact) => fact.text === Suite.FactTextYeralinaSecret);
      assert.notEqual(keySplitFact, undefined);
      assert.notEqual(hiddenSecretFact, undefined);
      assert.equal(ScribeKnowledge.knows(loadedAfterExit.state, syncedFrost.subjectId, keySplitFact), true);
      assert.equal(ScribeKnowledge.knows(loadedAfterExit.state, syncedTaryn.subjectId, keySplitFact), true);
      assert.equal(ScribeKnowledge.knows(loadedAfterExit.state, syncedMorwen.subjectId, keySplitFact), true);
      assert.equal(ScribeKnowledge.knows(loadedAfterExit.state, syncedClara.subjectId, keySplitFact), false);
      assert.equal(ScribeKnowledge.knows(loadedAfterExit.state, syncedYeralina.subjectId, hiddenSecretFact), true);
      assert.equal(ScribeKnowledge.knows(loadedAfterExit.state, syncedFrost.subjectId, hiddenSecretFact), false);
      assert.equal(ScribeKnowledge.knows(loadedAfterExit.state, syncedTaryn.subjectId, hiddenSecretFact), false);

      const deleted = store.deleteLastTurnPair(campaign.id);
      assert.notEqual(deleted, null);
      assert.equal(deleted.deletedUserTurnId, null);
      assert.equal(deleted.deletedAssistantTurnId, committed.exitTurn.id);
      assert.equal(deleted.deletedFlashbackExitId, Suite.FlashbackIdOne);
      assert.notEqual(deleted.restoredSceneState.flashback, null);
      assert.equal(deleted.restoredSceneState.flashback.id, Suite.FlashbackIdOne);
      assert.equal(deleted.restoredEncounterNpcs.length, Suite.One);
      assert.equal(deleted.restoredEncounterNpcs[Suite.Zero].name, Suite.FlashbackNpcName);
      assert.equal(store.loadCurrentCardEntries(campaign.id, [taryn.id]).get(taryn.id).length, Suite.Zero);
      assert.equal(store.loadCurrentCardEntries(campaign.id, [morwen.id]).get(morwen.id).length, Suite.Zero);

      const withdrawnCount = scribeService.withdrawFlashbackExit(campaign.id, deleted.deletedFlashbackExitId);
      assert.equal(withdrawnCount, Suite.One);
      assert.equal(scribeService.withdrawFlashbackExit(campaign.id, deleted.deletedFlashbackExitId), Suite.Zero);

      const loadedAfterRewind = scribeService.loadState(campaign.id);
      const keySplitAfterRewind = loadedAfterRewind.state.facts.find((fact) => fact.text === Suite.FactTextKeySplit);
      assert.equal(ScribeKnowledge.knows(loadedAfterRewind.state, syncedLysandra.subjectId, keySplitAfterRewind), true);
      assert.equal(ScribeKnowledge.knows(loadedAfterRewind.state, syncedFrost.subjectId, keySplitAfterRewind), false);
      assert.equal(ScribeKnowledge.knows(loadedAfterRewind.state, syncedTaryn.subjectId, keySplitAfterRewind), false);

      const secondCommit = store.commitFlashbackExit({
        campaignId: campaign.id,
        bridgeText: Suite.BridgeText,
        knowledgeText: Suite.KnowledgeText,
      });
      assert.equal(secondCommit.knowledgeEntryIds.length, Suite.Two);
      const deletedViaAssistant = store.deleteLastAssistantTurn(campaign.id);
      assert.equal(deletedViaAssistant.deletedFlashbackExitId, Suite.FlashbackIdOne);
      assert.equal(store.loadCurrentCardEntries(campaign.id, [taryn.id]).get(taryn.id).length, Suite.Zero);

      store.restoreSuspendedFlashback(campaign.id);
      store.startFlashback({
        campaignId: campaign.id,
        flashbackId: Suite.FlashbackIdThree,
        mode: FlashbackMode.Private,
        povCharacterId: frost.id,
        povName: Suite.FrostName,
        eraLabel: Suite.EraLabelTwo,
        location: Suite.FlashbackLocationTwo,
        castIds: [frost.id],
        listenerIds: [],
      });
      assert.throws(
        () => store.commitFlashbackExit({
          campaignId: campaign.id,
          bridgeText: Suite.BridgeText,
          knowledgeText: Suite.KnowledgeText,
        }),
        ConflictError,
      );

      store.restoreSuspendedFlashback(campaign.id);
      store.startFlashback({
        campaignId: campaign.id,
        flashbackId: Suite.FlashbackIdTwo,
        mode: FlashbackMode.Told,
        povCharacterId: lysandra.id,
        povName: Suite.PunctuationOnlyPovName,
        eraLabel: Suite.EraLabelTwo,
        location: Suite.FlashbackLocationTwo,
        castIds: [lysandra.id],
        listenerIds: [frost.id, taryn.id],
      });
      const punctuationExit = store.commitFlashbackExit({
        campaignId: campaign.id,
        bridgeText: Suite.BridgeText,
        knowledgeText: Suite.KnowledgeText,
      });
      assert.equal(punctuationExit.campaign.sceneState.flashback, null);
      assert.equal(punctuationExit.knowledgeEntryIds.length, Suite.One);
      const tarynPunctuationEntries = store.loadCurrentCardEntries(campaign.id, [taryn.id]).get(taryn.id);
      assert.equal(tarynPunctuationEntries.length, Suite.One);
      assert.equal(tarynPunctuationEntries[Suite.Zero].kind, EntryKind.Knowledge);
      assert.equal(tarynPunctuationEntries[Suite.Zero].aboutName, null);
      assert.equal(tarynPunctuationEntries[Suite.Zero].aboutCharacterId, null);
      assert.equal(tarynPunctuationEntries[Suite.Zero].text, Suite.KnowledgeText);
    } finally {
      store.close();
    }
  });

  it('unions sequential array Widen rulings in ScribeReplay and keeps Everyone intact', () => {
    const log = ScribeLogCore.create();
    let state = ScribeReplay.run(log, []);
    const subjectOne = ScribeLogCore.syncCharacterSubject(log, state, { name: Suite.FrostName });
    state = ScribeReplay.run(log, []);
    const subjectTwo = ScribeLogCore.syncCharacterSubject(log, state, { name: Suite.LysandraName });
    state = ScribeReplay.run(log, []);
    const subjectThree = ScribeLogCore.syncCharacterSubject(log, state, { name: Suite.TarynName });
    state = ScribeReplay.run(log, []);
    const subjectFour = ScribeLogCore.syncCharacterSubject(log, state, { name: Suite.ClaraName });
    state = ScribeReplay.run(log, []);

    const addedFirst = ScribeLogCore.rule(log, state, {
      type: ScribeLogCore.Ruling.AddFact,
      subject: subjectOne.subjectId,
      category: Suite.FactCategoryBackground,
      target: null,
      text: Suite.FactTextUnionTarget,
      hidden: true,
      cite: null,
      position: Suite.Zero,
    });
    const factOneId = addedFirst.operations[Suite.Zero].fact;
    state = ScribeReplay.run(log, []);

    const addedSecond = ScribeLogCore.rule(log, state, {
      type: ScribeLogCore.Ruling.AddFact,
      subject: subjectOne.subjectId,
      category: Suite.FactCategoryBackground,
      target: null,
      text: Suite.FactTextEveryoneTarget,
      hidden: true,
      cite: null,
      position: Suite.Zero,
    });
    const factTwoId = addedSecond.operations[Suite.Zero].fact;
    state = ScribeReplay.run(log, []);

    ScribeLogCore.rule(log, state, {
      type: ScribeLogCore.Ruling.Widen,
      fact: factOneId,
      to: [subjectTwo.subjectId],
      exact: true,
    });
    state = ScribeReplay.run(log, []);

    ScribeLogCore.rule(log, state, {
      type: ScribeLogCore.Ruling.Widen,
      fact: factOneId,
      to: [subjectThree.subjectId],
      exact: true,
    });
    state = ScribeReplay.run(log, []);

    const factOne = state.facts.find((fact) => fact.id === factOneId);
    const audienceOne = ScribeKnowledge.audience(state, factOne);
    assert.equal(ScribeKnowledge.heard(audienceOne, subjectOne.subjectId), true);
    assert.equal(ScribeKnowledge.heard(audienceOne, subjectTwo.subjectId), true);
    assert.equal(ScribeKnowledge.heard(audienceOne, subjectThree.subjectId), true);
    assert.equal(ScribeKnowledge.heard(audienceOne, subjectFour.subjectId), false);

    ScribeLogCore.rule(log, state, {
      type: ScribeLogCore.Ruling.Widen,
      fact: factTwoId,
      to: [subjectTwo.subjectId],
      exact: true,
    });
    state = ScribeReplay.run(log, []);
    ScribeLogCore.rule(log, state, {
      type: ScribeLogCore.Ruling.Widen,
      fact: factTwoId,
      to: ScribeLogCore.Settings.Everyone,
      exact: true,
    });
    state = ScribeReplay.run(log, []);
    ScribeLogCore.rule(log, state, {
      type: ScribeLogCore.Ruling.Widen,
      fact: factTwoId,
      to: [subjectTwo.subjectId],
      exact: true,
    });
    state = ScribeReplay.run(log, []);

    const factTwo = state.facts.find((fact) => fact.id === factTwoId);
    assert.equal(ScribeKnowledge.audience(state, factTwo), ScribeKnowledge.Everyone);
  });
});

describe('FlashbackSummarizer', () => {
  it('parses valid XML, sanitizes angle brackets/newlines/length, retries via FormatRepair, and falls back deterministically', async () => {
    const sampleTurns = [
      {
        seq: Suite.One,
        rawText: Suite.FlashbackUserTextOne,
        beats: [
          {
            speakerType: SpeakerType.Player,
            speakerName: Suite.FrostName,
            text: Suite.FlashbackUserTextOne,
          },
        ],
      },
      {
        seq: Suite.Two,
        rawText: Suite.FlashbackAssistantTextOne,
        beats: [
          {
            speakerType: SpeakerType.Narrator,
            speakerName: Suite.NarratorName,
            text: Suite.FlashbackAssistantTextOne,
          },
        ],
      },
    ];

    const normalClient = {
      async complete() {
        return {
          text: `${FlashbackSummarizer.Settings.BridgeOpenTag}${Suite.ValidXmlBridge}${FlashbackSummarizer.Settings.BridgeCloseTag}\n${FlashbackSummarizer.Settings.KnowledgeOpenTag}${Suite.ValidXmlKnowledge}${FlashbackSummarizer.Settings.KnowledgeCloseTag}`,
          spendId: Suite.SpendIdPrimary,
          truncated: false,
        };
      },
    };
    const normalResult = await FlashbackSummarizer.summarize({
      povName: Suite.FrostName,
      listenerNames: [Suite.LysandraName, Suite.TarynName],
      eraLabel: Suite.EraLabelOne,
      flashbackLocation: Suite.FlashbackLocationOne,
      presentLocation: Suite.PresentLocation,
      prosePov: ProsePov.ThirdPerson,
      proseTense: ProseTense.Past,
      turns: sampleTurns,
      model: Suite.ModelId,
      fallbackModel: Suite.FallbackModelId,
      refusalPolicy: RefusalPolicy.Default,
      client: normalClient,
      campaignId: Suite.FlashbackIdOne,
    });
    assert.equal(Object.isFrozen(normalResult), true);
    assert.equal(normalResult.usedFallback, false);
    assert.equal(normalResult.bridgeText, Suite.ValidXmlBridge);
    assert.equal(normalResult.knowledgeText, Suite.ValidXmlKnowledge);
    assert.deepEqual(normalResult.spendIds, [Suite.SpendIdPrimary]);
    assert.equal(CardEntryRules.checkText(normalResult.knowledgeText), Suite.ValidXmlKnowledge);

    const overlongDirtyKnowledge = `${Suite.DirtyXmlKnowledgePrefix}${Suite.DirtyXmlKnowledgeWord.repeat(Suite.OverMaxKnowledgeRepeat)}`;
    const sanitizeClient = {
      async complete() {
        return {
          text: `${FlashbackSummarizer.Settings.BridgeOpenTag}${Suite.ValidXmlBridge}${FlashbackSummarizer.Settings.BridgeCloseTag}${FlashbackSummarizer.Settings.KnowledgeOpenTag}${overlongDirtyKnowledge}${FlashbackSummarizer.Settings.KnowledgeCloseTag}`,
          spendId: Suite.SpendIdPrimary,
          truncated: false,
        };
      },
    };
    const sanitizedResult = await FlashbackSummarizer.summarize({
      povName: Suite.FrostName,
      listenerNames: [Suite.LysandraName],
      eraLabel: Suite.EraLabelOne,
      flashbackLocation: Suite.FlashbackLocationOne,
      presentLocation: Suite.PresentLocation,
      turns: sampleTurns,
      model: Suite.ModelId,
      client: sanitizeClient,
      campaignId: Suite.FlashbackIdOne,
    });
    assert.equal(sanitizedResult.usedFallback, false);
    assert.equal(Array.from(sanitizedResult.knowledgeText).length <= FlashbackSummarizer.Settings.MaxKnowledgeLength, true);
    assert.equal(CardEntryRules.checkText(sanitizedResult.knowledgeText), sanitizedResult.knowledgeText);

    let repairCalls = Suite.Zero;
    const repairClient = {
      async complete() {
        repairCalls += Suite.One;
        if (repairCalls === Suite.One) {
          return {
            text: Suite.MalformedOutput,
            spendId: Suite.SpendIdPrimary,
            truncated: false,
          };
        }
        return {
          text: `${FlashbackSummarizer.Settings.BridgeOpenTag}${Suite.ValidXmlBridge}${FlashbackSummarizer.Settings.BridgeCloseTag}${FlashbackSummarizer.Settings.KnowledgeOpenTag}${Suite.ValidXmlKnowledge}${FlashbackSummarizer.Settings.KnowledgeCloseTag}`,
          spendId: Suite.SpendIdRepair,
          truncated: false,
        };
      },
    };
    const repairedResult = await FlashbackSummarizer.summarize({
      povName: Suite.FrostName,
      listenerNames: [Suite.LysandraName],
      eraLabel: Suite.EraLabelOne,
      flashbackLocation: Suite.FlashbackLocationOne,
      presentLocation: Suite.PresentLocation,
      turns: sampleTurns,
      model: Suite.ModelId,
      client: repairClient,
      campaignId: Suite.FlashbackIdOne,
    });
    assert.equal(repairCalls, Suite.Two);
    assert.equal(repairedResult.usedFallback, false);
    assert.deepEqual(repairedResult.spendIds, [Suite.SpendIdPrimary, Suite.SpendIdRepair]);

    let fallbackCalls = Suite.Zero;
    const failingClient = {
      async complete() {
        fallbackCalls += Suite.One;
        return {
          text: Suite.MalformedOutput,
          spendId: fallbackCalls === Suite.One ? Suite.SpendIdPrimary : Suite.SpendIdRepair,
          truncated: false,
        };
      },
    };
    const fallbackResult = await FlashbackSummarizer.summarize({
      povName: Suite.FrostName,
      listenerNames: [Suite.LysandraName, Suite.TarynName],
      eraLabel: Suite.EraLabelOne,
      flashbackLocation: Suite.FlashbackLocationOne,
      presentLocation: Suite.PresentLocation,
      turns: sampleTurns,
      model: Suite.ModelId,
      client: failingClient,
      campaignId: Suite.FlashbackIdOne,
    });
    assert.equal(fallbackCalls, Suite.Two);
    assert.equal(fallbackResult.usedFallback, true);
    assert.equal(fallbackResult.bridgeText.includes(Suite.FrostName), true);
    assert.equal(fallbackResult.bridgeText.includes(Suite.PresentLocation), true);
    assert.equal(CardEntryRules.checkText(fallbackResult.knowledgeText), fallbackResult.knowledgeText);
    assert.deepEqual(fallbackResult.spendIds, [Suite.SpendIdPrimary, Suite.SpendIdRepair]);
  });

  it('recomputes attempt budget per fallback model and passes the fallback budget and fitted prompt to FormatRepair', async () => {
    const paddingBlock = Suite.PaddingWord.repeat(Suite.PaddingRepeatCount);
    const largeTurns = [
      {
        seq: Suite.One,
        rawText: `${Suite.OldestMarker} ${paddingBlock}`,
        beats: [
          {
            speakerType: SpeakerType.Player,
            speakerName: Suite.FrostName,
            text: `${Suite.OldestMarker} ${paddingBlock}`,
          },
        ],
      },
      {
        seq: Suite.Two,
        rawText: `${Suite.MiddleMarker} ${paddingBlock}`,
        beats: [
          {
            speakerType: SpeakerType.Narrator,
            speakerName: Suite.NarratorName,
            text: `${Suite.MiddleMarker} ${paddingBlock}`,
          },
        ],
      },
      {
        seq: Suite.Three,
        rawText: Suite.NewestMarker,
        beats: [
          {
            speakerType: SpeakerType.Narrator,
            speakerName: Suite.NarratorName,
            text: Suite.NewestMarker,
          },
        ],
      },
    ];

    const modelCatalog = {
      /**
       * @param {string} modelId
       * @returns {number | null}
       */
      contextLength(modelId) {
        if (modelId === Suite.ModelId) {
          return Suite.PrimaryContextLength;
        }
        if (modelId === Suite.FallbackModelId) {
          return Suite.FallbackContextLength;
        }
        return null;
      },
    };
    const fakeStore = {
      /**
       * @returns {number}
       */
      lowestCharsPerToken() {
        return Suite.FallbackCharsPerToken;
      },
      /**
       * @returns {number}
       */
      lowestCharsPerTokenOverall() {
        return Suite.FallbackCharsPerToken;
      },
    };

    const recordedCalls = [];
    const routedFallbackClient = {
      /**
       * @param {Record<string, unknown>} request
       * @returns {Promise<object>}
       * @throws {ContentRefusalError}
       */
      async complete(request) {
        recordedCalls.push(request);
        if (request.model === Suite.ModelId) {
          throw new ContentRefusalError({
            stage: SpendStage.Scribe,
            reason: Suite.RefusalReason,
            spendIds: [Suite.SpendIdPrimary],
          });
        }
        if (recordedCalls.length === Suite.Two) {
          return {
            text: Suite.MalformedOutput,
            spendId: Suite.SpendIdFallbackAttempt,
            truncated: false,
          };
        }
        return {
          text: `${FlashbackSummarizer.Settings.BridgeOpenTag}${Suite.ValidXmlBridge}${FlashbackSummarizer.Settings.BridgeCloseTag}${FlashbackSummarizer.Settings.KnowledgeOpenTag}${Suite.ValidXmlKnowledge}${FlashbackSummarizer.Settings.KnowledgeCloseTag}`,
          spendId: Suite.SpendIdFallbackRepair,
          truncated: false,
        };
      },
    };

    const result = await FlashbackSummarizer.summarize({
      povName: Suite.FrostName,
      listenerNames: [Suite.LysandraName, Suite.TarynName],
      eraLabel: Suite.EraLabelOne,
      flashbackLocation: Suite.FlashbackLocationOne,
      presentLocation: Suite.PresentLocation,
      turns: largeTurns,
      model: Suite.ModelId,
      fallbackModel: Suite.FallbackModelId,
      refusalPolicy: RefusalPolicy.FallbackOnly,
      client: routedFallbackClient,
      modelCatalog,
      store: fakeStore,
      campaignId: Suite.FlashbackIdOne,
    });

    assert.equal(recordedCalls.length, Suite.Three);
    assert.equal(recordedCalls[Suite.Zero].model, Suite.ModelId);
    assert.equal(recordedCalls[Suite.Zero].messages[Suite.One].content.includes(Suite.OldestMarker), true);
    assert.equal(recordedCalls[Suite.One].model, Suite.FallbackModelId);
    const fallbackPrompt = recordedCalls[Suite.One].messages[Suite.One].content;
    assert.equal(fallbackPrompt.includes(Suite.OldestMarker), false);
    assert.equal(fallbackPrompt.includes(Suite.NewestMarker), true);
    const fallbackTotalTokens = Math.ceil(
      (recordedCalls[Suite.One].messages[Suite.Zero].content.length + fallbackPrompt.length) /
        Suite.FallbackCharsPerToken,
    );
    assert.equal(fallbackTotalTokens <= Suite.FallbackContextLength, true);

    assert.equal(recordedCalls[Suite.Two].model, Suite.FallbackModelId);
    const repairPrompt = recordedCalls[Suite.Two].messages[Suite.One].content;
    assert.equal(repairPrompt.includes(Suite.OldestMarker), false);
    assert.equal(repairPrompt.includes(Suite.NewestMarker), true);
    const repairTotalTokens = Math.ceil(
      (recordedCalls[Suite.Two].messages[Suite.Zero].content.length + repairPrompt.length) /
        Suite.FallbackCharsPerToken,
    );
    assert.equal(repairTotalTokens <= Suite.FallbackContextLength, true);

    assert.equal(result.usedFallback, false);
    assert.equal(result.bridgeText, Suite.ValidXmlBridge);
    assert.equal(result.knowledgeText, Suite.ValidXmlKnowledge);
    assert.deepEqual(result.spendIds, [
      Suite.SpendIdPrimary,
      Suite.SpendIdFallbackAttempt,
      Suite.SpendIdFallbackRepair,
    ]);
  });
});
