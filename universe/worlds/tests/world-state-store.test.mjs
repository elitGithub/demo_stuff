import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { after, describe, it } from 'node:test';
import { ScribeAnswer } from '../src/scribe/ScribeAnswer.mjs';
import { ScribeLogCore } from '../src/scribe/ScribeLogCore.mjs';
import { ConflictError } from '../src/store/ConflictError.mjs';
import { SchemaUpgrades } from '../src/store/SchemaUpgrades.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { WorldStateEntityResolver } from '../src/store/WorldStateEntityResolver.mjs';
import { WorldStateStore } from '../src/store/WorldStateStore.mjs';
import { CampaignType } from '../src/store/enums/CampaignType.mjs';
import { CharacterTier } from '../src/store/enums/CharacterTier.mjs';
import { EntityRefKind } from '../src/store/enums/EntityRefKind.mjs';
import { FindingKind } from '../src/store/enums/FindingKind.mjs';
import { ItemHolderKind } from '../src/store/enums/ItemHolderKind.mjs';
import { ItemStatus } from '../src/store/enums/ItemStatus.mjs';
import { PactStatus } from '../src/store/enums/PactStatus.mjs';
import { SceneStyle } from '../src/store/enums/SceneStyle.mjs';
import { SceneType } from '../src/store/enums/SceneType.mjs';
import { SpeakerType } from '../src/store/enums/SpeakerType.mjs';
import { TurnMode } from '../src/store/enums/TurnMode.mjs';
import { WorldStateVisibility } from '../src/store/enums/WorldStateVisibility.mjs';

const tempDirs = [];

const Suite = Object.freeze({
  MemoryDb: ':memory:',
  TempPrefix: 'worlds-world-state-store-',
  V23DbFileName: 'v23-upgrade.sqlite',
  SyncCleanupDbFileName: 'sync-cleanup.sqlite',
  RollbackDbFileName: 'rollback.sqlite',
  EmptyText: '',
  V24MigratedAtLine: '  world_state_migrated_at TEXT,\n',
  V24BeforeJsonLine: '  world_state_before_json TEXT,\n',
  V24FindingsSpeakerLines: '  speaker_kind TEXT,\n  speaker_ref TEXT,\n  speaker_label TEXT,\n',
  FactOneId: 'F1',
  FactTwoId: 'F2',
  ExpectedLatestVersion: 29,
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  CampaignTitle: 'Finally Unsealed',
  SoloTitle: 'Solo Expedition',
  InvalidEnumValue: 'bogus_value',
  UnknownNameText: 'Not An Enum Label',
  LysandraSlug: 'lysandra',
  LysandraName: 'Lysandra Mirelen',
  LysandraAlias: 'Lys',
  FrostSlug: 'frost',
  FrostName: 'Frost',
  FrostAlias: 'Pale Warden',
  FrostRenamed: 'Archon Frost',
  MorwenName: 'Morwen',
  MorwenSlug: 'morwen',
  TarynSlug: 'taryn',
  TarynName: 'Taryn',
  GarrowHandle: 'garrow',
  GarrowName: 'Garrow',
  GarrowRenamed: 'Clerk Garrow',
  AtticPlaceText: 'place:Attic Wash-Stand',
  AtticPlaceLabel: 'Attic Wash-Stand',
  AtticPlaceSlug: 'attic-wash-stand',
  FrostVoidStorageText: 'storage:Frost:Void Pocket',
  FrostVoidContainer: 'Void Pocket',
  FrostVoidSlug: 'void-pocket',
  FrostNestedPackStorageText: 'storage:Frost:Pack (Small)',
  FrostNestedPackContainer: 'Pack (Small)',
  GarrowDeskContainer: 'Tally Desk',
  GarrowDeskSlug: 'tally-desk',
  PlaceSubjectId: 'S90',
  PlaceSubjectLabel: 'Bellford Gate',
  PlaceSubjectKind: 'place',
  MergedSubjectId: 'S91',
  MergedSubjectLabel: 'Old Keeper',
  SurvivorSubjectId: 'S92',
  SurvivorSubjectLabel: 'Keeper Brann',
  CharacterSubjectKind: 'character',
  SilverCoinsName: 'Replicated Silver Coins',
  SilverCoinsDesc: 'Bright stamped silver from the vault.',
  QtyThreeHundred: '300 coins',
  QtyFifty: '50 coins in pouch',
  QtyHundred: '100 coins',
  QtyOneFifty: '150 coins in void',
  QtyRemainingZero: '0',
  QtyRemainingNone: 'none',
  QtyRemainingEmpty: 'empty',
  QtyRemainingBlank: '',
  QtyRemainingTen: '10 coins',
  LedgerKeyName: 'Brass Ledger Key',
  SignetRingName: 'House Signet Ring',
  LanternName: 'Storm Lantern',
  CodeI1: 'I1',
  CodeI2: 'I2',
  CodeI3: 'I3',
  CodeR1: 'R1',
  CodeR2: 'R2',
  CodeR3: 'R3',
  CodeP1: 'P1',
  CodeP2: 'P2',
  CodeP3: 'P3',
  StanceInitial: 'Wary allies after the vault breach.',
  StanceUpdated: 'Grudgingly cooperative over the tally.',
  StancePinnedAttempt: 'Should not overwrite pinned stance.',
  PactSummaryInitial: 'Guard the replicated silver until the second bell.',
  PactSummaryUpdated: 'Guard the silver and keep Morwen out of the ledger.',
  PactEndReason: 'Delivered before the second bell.',
  ItemRemoveReason: 'Spent at the registry wicket.',
  SplitEndReason: 'split',
  HolderRemovedReason: 'holder removed',
  PublicTarget: 'public',
  TimestampOne: '2026-12-18T10:00:00.000Z',
  TimestampTwo: '2026-12-18T11:00:00.000Z',
  UserTurnOneText: 'Lysandra lays out the silver coins.',
  AssistantTurnOneText: 'Frost slides half into his void pocket.',
  UserTurnTwoText: 'Lysandra seals the brass key.',
  AssistantTurnTwoText: 'Frost pockets the signet ring.',
  ReplacedBeatText: 'Frost leaves the signet ring untouched.',
  FindingSummary: 'Garrow referenced a hidden pouch.',
  FindingQuote: 'Those coins in the void pocket.',
  UnknownKeyName: 'misspelledKey',
  UnknownKeyValue: 'unexpected',
  BadSlugText: '  Glass-Fissure Vault!!  ',
  ExpectedSlugText: 'glass-fissure-vault',
  SchemaSqlRelativePath: '../src/store/schema.sql',
  Utf8Encoding: 'utf8',
  PragmaUserVersionSql: 'PRAGMA user_version',
  PragmaForeignKeyCheckSql: 'PRAGMA foreign_key_check',
  SetUserVersion23Sql: 'PRAGMA user_version = 23',
  SelectTurnSnapshotSql: 'SELECT world_state_before_json FROM turns WHERE id = ?',
  SelectItemKnowerCountSql: "SELECT COUNT(*) AS total FROM campaign_item_knowers WHERE knower_kind = 'character' AND knower_ref = ?",
  SelectRelKnowerCountSql: "SELECT COUNT(*) AS total FROM character_relationship_knowers WHERE knower_kind = 'character' AND knower_ref = ?",
  SelectPactKnowerCountSql: "SELECT COUNT(*) AS total FROM character_pact_knowers WHERE knower_kind = 'character' AND knower_ref = ?",
  DropV24TablesSql: `
    DROP TABLE IF EXISTS world_state_counters;
    DROP TABLE IF EXISTS character_pact_knowers;
    DROP TABLE IF EXISTS character_pacts;
    DROP TABLE IF EXISTS character_relationship_knowers;
    DROP TABLE IF EXISTS character_relationships;
    DROP TABLE IF EXISTS campaign_item_knowers;
    DROP TABLE IF EXISTS campaign_items;
  `,
  InsertV23CampaignSql: `INSERT INTO campaigns (
    id, title, premise, secret_premise, style_notes, reply_length, prose_pov, prose_tense,
    prose_sample, content_ceiling, refusal_policy, player_character_id, scene_state_json,
    encounter_public_odds, encounter_private_odds, scribe_interval, brain_auto_apply,
    campaign_type, encounter_config_json, time_roll_odds, models_json, sampling_json,
    visual_style_json, created_at, updated_at
  ) VALUES (?, ?, '', '', '', 'detailed', 'third_person', 'past', '', 'sensual',
    'non_explicit_then_fallback', NULL, ?, 8, 30, 1, NULL, ?, '{}', 4, '{}', '{}', '{}', ?, ?)`,
  V23SceneStateJson: JSON.stringify({
    sceneNumber: 1,
    day: 1,
    timeLabel: 'Evening',
    slotMinutes: 0,
    dayOfWeek: null,
    location: 'Attic',
    sceneType: 'public',
    busyLevel: null,
    setting: null,
    facts: [],
    presentIds: [],
    remoteIds: [],
    offscreenNotes: {},
    activeWalkOns: [],
    style: 'none',
    pinnedStyle: null,
    flashback: null,
  }),
  InsertV23TurnSql: `INSERT INTO turns (
    id, campaign_id, seq, role, mode, raw_text, scene_number, witness_ids_json, created_at
  ) VALUES (?, ?, ?, 'assistant', 'normal', 'Turn text', 1, '[]', ?)`,
  InsertV23ScribeBookSql: `INSERT INTO scribe_books (
    campaign_id, book_json, last_turn_seq, last_book_pass_scene, dirty, updated_at
  ) VALUES (?, ?, 1, 0, 0, ?)`,
  V23CampaignActiveId: 'camp-v23-active-belonging',
  V23CampaignDisputedId: 'camp-v23-disputed-relation',
  V23CampaignEndedId: 'camp-v23-ended-only',
  V23CampaignSoloId: 'camp-v23-solo',
  V23TurnActiveId: 'turn-v23-active-1',
  V23TurnDisputedId: 'turn-v23-disputed-1',
  V23TurnEndedId: 'turn-v23-ended-1',
  V23TurnEndedTwoId: 'turn-v23-ended-2',
  BelongingCategory: 'belonging',
  RelationCategory: 'relation',
  LocationCategory: 'location',
  SubjectOneId: 'S1',
  SubjectTwoId: 'S2',
  DisputedStanceOne: 'wary ally',
  EndedCoinReason: 'spent',
});

/**
 * @returns {string}
 * @throws {Error}
 */
function createTempDir() {
  const dirPath = fs.mkdtempSync(path.join(os.tmpdir(), Suite.TempPrefix));
  tempDirs.push(dirPath);
  return dirPath;
}

/**
 * @param {string} dbPath
 * @returns {void}
 * @throws {Error}
 */
function createV23DatabaseOnDisk(dbPath) {
  const schemaText = fs.readFileSync(new URL(Suite.SchemaSqlRelativePath, import.meta.url), Suite.Utf8Encoding);
  const v23SchemaText = schemaText
    .replace(Suite.V24MigratedAtLine, Suite.EmptyText)
    .replace(Suite.V24BeforeJsonLine, Suite.EmptyText)
    .replace(Suite.V24FindingsSpeakerLines, Suite.EmptyText);
  const rawDb = new DatabaseSync(dbPath);
  try {
    rawDb.exec(v23SchemaText);
    rawDb.exec(Suite.DropV24TablesSql);

    const insertCampaign = rawDb.prepare(Suite.InsertV23CampaignSql);
    const insertTurn = rawDb.prepare(Suite.InsertV23TurnSql);
    const insertBook = rawDb.prepare(Suite.InsertV23ScribeBookSql);

    insertCampaign.run(
      Suite.V23CampaignActiveId,
      Suite.CampaignTitle,
      Suite.V23SceneStateJson,
      CampaignType.Ensemble,
      Suite.TimestampOne,
      Suite.TimestampOne,
    );
    insertTurn.run(Suite.V23TurnActiveId, Suite.V23CampaignActiveId, Suite.One, Suite.TimestampOne);
    const activeLog = ScribeLogCore.create();
    ScribeLogCore.fileBatch(activeLog, [
      { type: ScribeAnswer.Type.Subject, subject: Suite.SubjectOneId, label: Suite.LysandraName, kind: Suite.CharacterSubjectKind },
    ]);
    activeLog.entries.push({
      sequence: activeLog.nextSequence,
      kind: ScribeLogCore.Kind.Update,
      origin: ScribeLogCore.Origin.Story,
      messageIds: [Suite.V23TurnActiveId],
      operations: [
        {
          type: ScribeAnswer.Type.Fact,
          fact: Suite.FactOneId,
          subject: Suite.SubjectOneId,
          label: Suite.LysandraName,
          category: Suite.BelongingCategory,
          target: null,
          targetText: null,
          other: null,
          text: Suite.SilverCoinsName,
          cite: Suite.V23TurnActiveId,
          position: Suite.One,
          hidden: false,
        },
      ],
      withdrawn: false,
    });
    activeLog.nextSequence += Suite.One;
    activeLog.revision += Suite.One;
    insertBook.run(Suite.V23CampaignActiveId, JSON.stringify(activeLog), Suite.TimestampOne);

    insertCampaign.run(
      Suite.V23CampaignDisputedId,
      Suite.CampaignTitle,
      Suite.V23SceneStateJson,
      CampaignType.Ensemble,
      Suite.TimestampOne,
      Suite.TimestampOne,
    );
    insertTurn.run(Suite.V23TurnDisputedId, Suite.V23CampaignDisputedId, Suite.One, Suite.TimestampOne);
    const disputedLog = ScribeLogCore.create();
    ScribeLogCore.fileBatch(disputedLog, [
      { type: ScribeAnswer.Type.Subject, subject: Suite.SubjectOneId, label: Suite.LysandraName, kind: Suite.CharacterSubjectKind },
      { type: ScribeAnswer.Type.Subject, subject: Suite.SubjectTwoId, label: Suite.FrostName, kind: Suite.CharacterSubjectKind },
    ]);
    disputedLog.entries.push({
      sequence: disputedLog.nextSequence,
      kind: ScribeLogCore.Kind.Update,
      origin: ScribeLogCore.Origin.Story,
      messageIds: [Suite.V23TurnDisputedId],
      operations: [
        {
          type: ScribeAnswer.Type.Fact,
          fact: Suite.FactOneId,
          subject: Suite.SubjectOneId,
          label: Suite.LysandraName,
          category: Suite.RelationCategory,
          target: Suite.SubjectTwoId,
          targetText: Suite.FrostName,
          other: null,
          text: Suite.DisputedStanceOne,
          cite: Suite.V23TurnDisputedId,
          position: Suite.One,
          hidden: false,
        },
      ],
      withdrawn: false,
    });
    disputedLog.nextSequence += Suite.One;
    disputedLog.revision += Suite.One;
    insertBook.run(Suite.V23CampaignDisputedId, JSON.stringify(disputedLog), Suite.TimestampOne);

    insertCampaign.run(
      Suite.V23CampaignEndedId,
      Suite.CampaignTitle,
      Suite.V23SceneStateJson,
      CampaignType.Ensemble,
      Suite.TimestampOne,
      Suite.TimestampOne,
    );
    insertTurn.run(Suite.V23TurnEndedId, Suite.V23CampaignEndedId, Suite.One, Suite.TimestampOne);
    insertTurn.run(Suite.V23TurnEndedTwoId, Suite.V23CampaignEndedId, Suite.Two, Suite.TimestampTwo);
    const endedLog = ScribeLogCore.create();
    ScribeLogCore.fileBatch(endedLog, [
      { type: ScribeAnswer.Type.Subject, subject: Suite.SubjectOneId, label: Suite.LysandraName, kind: Suite.CharacterSubjectKind },
    ]);
    endedLog.entries.push({
      sequence: endedLog.nextSequence,
      kind: ScribeLogCore.Kind.Update,
      origin: ScribeLogCore.Origin.Story,
      messageIds: [Suite.V23TurnEndedId],
      operations: [
        {
          type: ScribeAnswer.Type.Fact,
          fact: Suite.FactOneId,
          subject: Suite.SubjectOneId,
          label: Suite.LysandraName,
          category: Suite.BelongingCategory,
          target: null,
          targetText: null,
          other: null,
          text: Suite.SilverCoinsName,
          cite: Suite.V23TurnEndedId,
          position: Suite.One,
          hidden: false,
        },
        {
          type: ScribeAnswer.Type.Fact,
          fact: Suite.FactTwoId,
          subject: Suite.SubjectOneId,
          label: Suite.LysandraName,
          category: Suite.LocationCategory,
          target: null,
          targetText: null,
          other: null,
          text: Suite.AtticPlaceLabel,
          cite: Suite.V23TurnEndedId,
          position: Suite.One,
          hidden: false,
        },
      ],
      withdrawn: false,
    });
    endedLog.nextSequence += Suite.One;
    endedLog.entries.push({
      sequence: endedLog.nextSequence,
      kind: ScribeLogCore.Kind.Update,
      origin: ScribeLogCore.Origin.Story,
      messageIds: [Suite.V23TurnEndedTwoId],
      operations: [
        {
          type: ScribeAnswer.Type.End,
          fact: Suite.FactOneId,
          label: Suite.LysandraName,
          reason: Suite.EndedCoinReason,
          cite: Suite.V23TurnEndedTwoId,
          position: Suite.Two,
        },
      ],
      withdrawn: false,
    });
    endedLog.nextSequence += Suite.One;
    endedLog.revision += Suite.Two;
    insertBook.run(Suite.V23CampaignEndedId, JSON.stringify(endedLog), Suite.TimestampTwo);

    insertCampaign.run(
      Suite.V23CampaignSoloId,
      Suite.SoloTitle,
      Suite.V23SceneStateJson,
      CampaignType.Solo,
      Suite.TimestampOne,
      Suite.TimestampOne,
    );

    rawDb.exec(Suite.SetUserVersion23Sql);
  } finally {
    rawDb.close();
  }
}

/**
 * @param {SqliteStore} store
 * @returns {{campaign: object, lysandra: object, frost: object, taryn: object, garrow: object}}
 * @throws {Error}
 */
function seedCampaignCast(store) {
  const campaign = store.createCampaign({ title: Suite.CampaignTitle });
  const lysandra = store.createCharacter(campaign.id, {
    slug: Suite.LysandraSlug,
    name: Suite.LysandraName,
    aliases: [Suite.LysandraAlias],
    isPlayer: true,
    tier: CharacterTier.Main,
  });
  const frost = store.createCharacter(campaign.id, {
    slug: Suite.FrostSlug,
    name: Suite.FrostName,
    aliases: [Suite.FrostAlias],
    isPlayer: false,
    tier: CharacterTier.Main,
  });
  const taryn = store.createCharacter(campaign.id, {
    slug: Suite.TarynSlug,
    name: Suite.TarynName,
    isPlayer: false,
    tier: CharacterTier.Recurring,
  });
  const garrow = store.createEncounterNpc(campaign.id, {
    handle: Suite.GarrowHandle,
    name: Suite.GarrowName,
  });
  return { campaign, lysandra, frost, taryn, garrow };
}

after(() => {
  for (const dirPath of tempDirs) {
    fs.rmSync(dirPath, { recursive: true, force: true });
  }
});

describe('RP #36 Task 1: World State Enums and Entity Resolver', () => {
  it('freezes all 5 enums, validates values, labels them, maps fromName, and throws RangeError on invalid values', () => {
    const enumList = [
      ItemHolderKind,
      ItemStatus,
      PactStatus,
      WorldStateVisibility,
      EntityRefKind,
    ];
    for (const enumObject of enumList) {
      assert.equal(Object.isFrozen(enumObject), true);
      assert.equal(Object.isFrozen(enumObject.AllValues), true);
      for (const value of enumObject.AllValues) {
        assert.equal(enumObject.isValid(value), true);
        const displayLabel = enumObject.label(value);
        assert.equal(enumObject.fromName(displayLabel), value);
      }
      assert.equal(enumObject.isValid(Suite.InvalidEnumValue), false);
      assert.equal(enumObject.fromName(Suite.UnknownNameText), null);
      assert.throws(() => enumObject.label(Suite.InvalidEnumValue), RangeError);
    }
  });

  it('resolves Cast, Encounter NPC, Scribe subjects, place:, storage:, and unknown holders while rejecting unknown context keys with TypeError', () => {
    assert.equal(WorldStateEntityResolver.normalizeSlug(Suite.BadSlugText), Suite.ExpectedSlugText);

    const store = new SqliteStore(Suite.MemoryDb);
    try {
      const { lysandra, frost, garrow } = seedCampaignCast(store);
      const context = {
        characters: [lysandra, frost],
        encounterNpcs: [garrow],
        subjects: [
          { id: Suite.PlaceSubjectId, label: Suite.PlaceSubjectLabel, kind: Suite.PlaceSubjectKind, aka: [] },
          {
            id: Suite.MergedSubjectId,
            label: Suite.MergedSubjectLabel,
            kind: Suite.CharacterSubjectKind,
            mergedInto: Suite.SurvivorSubjectId,
            aka: [],
          },
          { id: Suite.SurvivorSubjectId, label: Suite.SurvivorSubjectLabel, kind: Suite.CharacterSubjectKind, aka: [] },
        ],
      };

      assert.deepEqual(WorldStateEntityResolver.resolveEntity(Suite.LysandraAlias, context), {
        kind: EntityRefKind.Character,
        ref: lysandra.id,
        label: lysandra.name,
      });
      assert.deepEqual(WorldStateEntityResolver.resolveEntity(Suite.GarrowName, context), {
        kind: EntityRefKind.Npc,
        ref: garrow.handle,
        label: garrow.name,
      });
      assert.deepEqual(WorldStateEntityResolver.resolveEntity(Suite.MergedSubjectLabel, context), {
        kind: EntityRefKind.Subject,
        ref: Suite.SurvivorSubjectId,
        label: Suite.SurvivorSubjectLabel,
      });
      assert.deepEqual(WorldStateEntityResolver.resolveEntity(Suite.MorwenName, context), {
        kind: EntityRefKind.Subject,
        ref: Suite.MorwenSlug,
        label: Suite.MorwenName,
      });

      assert.deepEqual(WorldStateEntityResolver.resolveHolder(Suite.AtticPlaceText, context), {
        holderKind: ItemHolderKind.Place,
        holderRef: Suite.AtticPlaceSlug,
        holderLabel: Suite.AtticPlaceLabel,
      });
      assert.deepEqual(WorldStateEntityResolver.resolveHolder(Suite.FrostVoidStorageText, context), {
        holderKind: ItemHolderKind.Storage,
        holderRef: `${EntityRefKind.Character}:${frost.id}:${Suite.FrostVoidSlug}`,
        holderLabel: `${frost.name} (${Suite.FrostVoidContainer})`,
      });
      assert.deepEqual(WorldStateEntityResolver.resolveHolder(Suite.PlaceSubjectLabel, context), {
        holderKind: ItemHolderKind.Place,
        holderRef: Suite.PlaceSubjectId,
        holderLabel: Suite.PlaceSubjectLabel,
      });
      assert.deepEqual(WorldStateEntityResolver.resolveHolder(Suite.MorwenName, context), {
        holderKind: ItemHolderKind.Npc,
        holderRef: Suite.MorwenSlug,
        holderLabel: Suite.MorwenName,
      });
      assert.equal(
        WorldStateEntityResolver.ownerPrefixForEntity(EntityRefKind.Character, frost.id),
        `${EntityRefKind.Character}:${frost.id}:`,
      );

      assert.throws(
        () => WorldStateEntityResolver.resolveEntity(Suite.FrostName, { [Suite.UnknownKeyName]: [] }),
        TypeError,
      );
      assert.throws(
        () => WorldStateEntityResolver.resolveHolder(Suite.FrostName, { [Suite.UnknownKeyName]: [] }),
        TypeError,
      );
    } finally {
      store.close();
    }
  });
});

describe('RP #36 Task 1: Schema v24 Upgrade, Backfill, and Campaign Migration State', () => {
  it('upgrades a v23 DB to v24, leaves world_state_migrated_at NULL only for active/disputed legacy campaigns, and initializes fresh campaigns as migrated', () => {
    const tempDir = createTempDir();
    const dbPath = path.join(tempDir, Suite.V23DbFileName);
    createV23DatabaseOnDisk(dbPath);

    const store = new SqliteStore(dbPath);
    try {
      assert.equal(SchemaUpgrades.Latest, Suite.ExpectedLatestVersion);
      assert.equal(store.getCampaign(Suite.V23CampaignActiveId).worldStateMigratedAt, null);
      assert.equal(store.getCampaign(Suite.V23CampaignDisputedId).worldStateMigratedAt, null);
      assert.equal(store.getCampaign(Suite.V23CampaignEndedId).worldStateMigratedAt, Suite.TimestampOne);
      assert.equal(store.getCampaign(Suite.V23CampaignSoloId).worldStateMigratedAt, Suite.TimestampOne);

      const updatedActive = store.setCampaignWorldStateMigratedAt(Suite.V23CampaignActiveId, Suite.TimestampTwo);
      assert.equal(updatedActive.worldStateMigratedAt, Suite.TimestampTwo);

      const freshCampaign = store.createCampaign({ title: Suite.CampaignTitle });
      assert.equal(freshCampaign.worldStateMigratedAt, freshCampaign.createdAt);
    } finally {
      store.close();
    }

    const inspectDb = new DatabaseSync(dbPath);
    try {
      assert.equal(Number(inspectDb.prepare(Suite.PragmaUserVersionSql).get().user_version), Suite.ExpectedLatestVersion);
      assert.deepEqual(inspectDb.prepare(Suite.PragmaForeignKeyCheckSql).all(), []);
    } finally {
      inspectDb.close();
    }
  });
});

describe('RP #36 Task 1: WorldStateStore CRUD, Monotonic Codes, Split, and Pinned Protection', () => {
  it('never reuses I#/R#/P# codes after hard deletes and enforces 1 standing relationship per (from, to)', () => {
    const store = new SqliteStore(Suite.MemoryDb);
    try {
      const { campaign, lysandra, frost, garrow } = seedCampaignCast(store);
      assert.equal(store.worldState.hasAnyRecords(campaign.id), false);

      const itemOne = store.worldState.createItem(campaign.id, {
        name: Suite.LedgerKeyName,
        holderKind: ItemHolderKind.Character,
        holderRef: lysandra.id,
        holderLabel: lysandra.name,
      });
      const itemTwo = store.worldState.createItem(campaign.id, {
        name: Suite.SignetRingName,
        holderKind: ItemHolderKind.Character,
        holderRef: frost.id,
        holderLabel: frost.name,
      });
      assert.equal(itemOne.code, Suite.CodeI1);
      assert.equal(itemTwo.code, Suite.CodeI2);
      assert.equal(store.worldState.hasAnyRecords(campaign.id), true);
      assert.equal(store.worldState.deleteItem(campaign.id, itemTwo.id), true);

      const itemThree = store.worldState.createItem(campaign.id, {
        name: Suite.LanternName,
        holderKind: ItemHolderKind.Npc,
        holderRef: garrow.handle,
        holderLabel: garrow.name,
      });
      assert.equal(itemThree.code, Suite.CodeI3);

      const relOne = store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: lysandra.id,
        fromLabel: lysandra.name,
        toKind: EntityRefKind.Character,
        toRef: frost.id,
        toLabel: frost.name,
        bond: Suite.StanceInitial,
      });
      const relOneUpdated = store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: lysandra.id,
        fromLabel: lysandra.name,
        toKind: EntityRefKind.Character,
        toRef: frost.id,
        toLabel: frost.name,
        bond: Suite.StanceUpdated,
      });
      assert.equal(relOne.code, Suite.CodeR1);
      assert.equal(relOneUpdated.id, relOne.id);
      assert.equal(relOneUpdated.code, Suite.CodeR1);
      assert.equal(relOneUpdated.bond, Suite.StanceUpdated);

      const relTwo = store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: lysandra.id,
        fromLabel: lysandra.name,
        toKind: EntityRefKind.Npc,
        toRef: garrow.handle,
        toLabel: garrow.name,
        bond: Suite.StanceInitial,
      });
      assert.equal(relTwo.code, Suite.CodeR2);
      assert.equal(store.worldState.deleteRelationship(campaign.id, relTwo.id), true);
      const relThree = store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: frost.id,
        fromLabel: frost.name,
        toKind: EntityRefKind.Npc,
        toRef: garrow.handle,
        toLabel: garrow.name,
        bond: Suite.StanceInitial,
      });
      assert.equal(relThree.code, Suite.CodeR3);

      const pactOne = store.worldState.createPact(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: lysandra.id,
        fromLabel: lysandra.name,
        toKind: EntityRefKind.Character,
        toRef: frost.id,
        toLabel: frost.name,
        summary: Suite.PactSummaryInitial,
      });
      const pactTwo = store.worldState.createPact(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: frost.id,
        fromLabel: frost.name,
        toKind: EntityRefKind.Npc,
        toRef: garrow.handle,
        toLabel: garrow.name,
        summary: Suite.PactSummaryUpdated,
      });
      assert.equal(pactOne.code, Suite.CodeP1);
      assert.equal(pactTwo.code, Suite.CodeP2);
      assert.equal(store.worldState.deletePact(campaign.id, pactTwo.id), true);
      const pactThree = store.worldState.createPact(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: lysandra.id,
        fromLabel: lysandra.name,
        toKind: EntityRefKind.Npc,
        toRef: garrow.handle,
        toLabel: garrow.name,
        summary: Suite.PactSummaryUpdated,
      });
      assert.equal(pactThree.code, Suite.CodeP3);
    } finally {
      store.close();
    }
  });

  it('splits items cleanly (retiring parent on 0/none/empty/blank and inheriting visibility/knowers) and protects pinned rows while allowing reveal/conceal', () => {
    const store = new SqliteStore(Suite.MemoryDb);
    try {
      const { campaign, lysandra, frost, taryn, garrow } = seedCampaignCast(store);
      const context = { characters: [lysandra, frost, taryn], encounterNpcs: [garrow], subjects: [] };
      const initialKnowers = [
        { knowerKind: EntityRefKind.Character, knowerRef: lysandra.id, knowerLabel: lysandra.name },
        { knowerKind: EntityRefKind.Character, knowerRef: frost.id, knowerLabel: frost.name },
      ];

      for (const emptyRemaining of [
        Suite.QtyRemainingZero,
        Suite.QtyRemainingNone,
        Suite.QtyRemainingEmpty,
        Suite.QtyRemainingBlank,
      ]) {
        const pile = store.worldState.createItem(campaign.id, {
          name: Suite.SilverCoinsName,
          description: Suite.SilverCoinsDesc,
          quantityText: Suite.QtyThreeHundred,
          holderKind: ItemHolderKind.Place,
          holderRef: Suite.AtticPlaceSlug,
          holderLabel: Suite.AtticPlaceLabel,
          visibility: WorldStateVisibility.Hidden,
          knowers: initialKnowers,
        });
        const splitResult = store.worldState.splitItem(campaign.id, pile.code, {
          remainingQuantityText: emptyRemaining,
          branches: [
            {
              holderKind: ItemHolderKind.Character,
              holderRef: lysandra.id,
              holderLabel: lysandra.name,
              quantityText: Suite.QtyFifty,
            },
            {
              holderKind: ItemHolderKind.Npc,
              holderRef: Suite.MorwenSlug,
              holderLabel: Suite.MorwenName,
              quantityText: Suite.QtyHundred,
            },
            {
              holderKind: ItemHolderKind.Storage,
              holderRef: `${EntityRefKind.Character}:${frost.id}:${Suite.FrostVoidSlug}`,
              holderLabel: `${frost.name} (${Suite.FrostVoidContainer})`,
              quantityText: Suite.QtyOneFifty,
            },
          ],
        });

        assert.equal(splitResult.parent.status, ItemStatus.Consumed);
        assert.equal(splitResult.parent.endReason, Suite.SplitEndReason);
        assert.equal(splitResult.createdItems.length, Suite.Three);
        for (const childItem of splitResult.createdItems) {
          assert.equal(childItem.status, ItemStatus.Active);
          assert.equal(childItem.name, Suite.SilverCoinsName);
          assert.equal(childItem.description, Suite.SilverCoinsDesc);
          assert.equal(childItem.visibility, WorldStateVisibility.Hidden);
          assert.equal(childItem.knowers.length, Suite.Two);
        }
      }

      const partialPile = store.worldState.createItem(campaign.id, {
        name: Suite.SilverCoinsName,
        quantityText: Suite.QtyFifty,
        holderKind: ItemHolderKind.Character,
        holderRef: lysandra.id,
        holderLabel: lysandra.name,
      });
      const partialSplit = store.worldState.splitItem(campaign.id, partialPile.id, {
        remainingQuantityText: Suite.QtyRemainingTen,
        branches: [
          {
            holderKind: ItemHolderKind.Character,
            holderRef: frost.id,
            holderLabel: frost.name,
            quantityText: Suite.QtyFifty,
          },
        ],
      });
      assert.equal(partialSplit.parent.status, ItemStatus.Active);
      assert.equal(partialSplit.parent.quantityText, Suite.QtyRemainingTen);

      const pinnedItem = store.worldState.createItem(campaign.id, {
        name: Suite.SignetRingName,
        holderKind: ItemHolderKind.Character,
        holderRef: lysandra.id,
        holderLabel: lysandra.name,
        visibility: WorldStateVisibility.Hidden,
        pinned: true,
      });
      const pinnedRel = store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: lysandra.id,
        fromLabel: lysandra.name,
        toKind: EntityRefKind.Character,
        toRef: frost.id,
        toLabel: frost.name,
        bond: Suite.StanceInitial,
        visibility: WorldStateVisibility.Hidden,
        pinned: true,
      });
      const pinnedPact = store.worldState.createPact(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: lysandra.id,
        fromLabel: lysandra.name,
        toKind: EntityRefKind.Character,
        toRef: frost.id,
        toLabel: frost.name,
        summary: Suite.PactSummaryInitial,
        visibility: WorldStateVisibility.Hidden,
        pinned: true,
      });

      assert.throws(
        () => store.worldState.splitItem(campaign.id, pinnedItem.code, {
          remainingQuantityText: Suite.QtyRemainingZero,
          branches: [{ holderKind: ItemHolderKind.Character, holderRef: frost.id, holderLabel: frost.name }],
          respectPinned: true,
        }),
        ConflictError,
      );
      assert.throws(
        () => store.worldState.updateItem(campaign.id, pinnedItem.id, {
          name: Suite.LanternName,
          respectPinned: true,
        }),
        ConflictError,
      );
      assert.throws(
        () => store.worldState.upsertRelationship(campaign.id, {
          fromKind: EntityRefKind.Character,
          fromRef: lysandra.id,
          fromLabel: lysandra.name,
          toKind: EntityRefKind.Character,
          toRef: frost.id,
          toLabel: frost.name,
          bond: Suite.StancePinnedAttempt,
          respectPinned: true,
        }),
        ConflictError,
      );
      assert.throws(
        () => store.worldState.updatePact(campaign.id, pinnedPact.id, {
          summary: Suite.PactSummaryUpdated,
          respectPinned: true,
        }),
        ConflictError,
      );

      assert.equal(
        store.worldState.addKnower(campaign.id, pinnedItem.code, {
          knowerKind: EntityRefKind.Character,
          knowerRef: taryn.id,
          knowerLabel: taryn.name,
        }),
        true,
      );

      const deltaResult = store.worldState.applyStructuredDeltas(campaign.id, {
        context,
        deltas: [
          { type: WorldStateStore.DeltaType.ItemMove, code: pinnedItem.code, holder: Suite.FrostName },
          { type: WorldStateStore.DeltaType.ItemRemove, code: pinnedItem.code, status: ItemStatus.Lost, reason: Suite.ItemRemoveReason },
          { type: WorldStateStore.DeltaType.RelationRoot, from: Suite.LysandraName, to: Suite.FrostName, bond: Suite.StancePinnedAttempt },
          { type: WorldStateStore.DeltaType.PactEnd, code: pinnedPact.code, status: PactStatus.Broken, reason: Suite.PactEndReason },
          { type: WorldStateStore.DeltaType.ItemReveal, code: pinnedItem.code, target: Suite.PublicTarget },
          { type: WorldStateStore.DeltaType.RelationReveal, code: pinnedRel.code, target: Suite.GarrowName },
          { type: WorldStateStore.DeltaType.PactConceal, code: pinnedPact.code },
        ],
      });
      assert.equal(deltaResult.skippedPinnedCount, Suite.Four);
      assert.equal(deltaResult.appliedCount, Suite.Three);

      const reloadedItem = store.worldState.getItem(campaign.id, pinnedItem.code);
      assert.equal(reloadedItem.holderRef, lysandra.id);
      assert.equal(reloadedItem.status, ItemStatus.Active);
      assert.equal(reloadedItem.visibility, WorldStateVisibility.Public);
      assert.equal(reloadedItem.knowers.some((entry) => entry.knowerRef === taryn.id), true);

      const reloadedRel = store.worldState.getRelationship(campaign.id, pinnedRel.code);
      assert.equal(reloadedRel.bond, Suite.StanceInitial);
      assert.equal(reloadedRel.knowers.some((entry) => entry.knowerRef === garrow.handle), true);

      const reloadedPact = store.worldState.getPact(campaign.id, pinnedPact.code);
      assert.equal(reloadedPact.status, PactStatus.Active);
      assert.equal(reloadedPact.visibility, WorldStateVisibility.Hidden);
    } finally {
      store.close();
    }
  });
});

describe('RP #36 Task 1: Entity Rename Sync, Delete Cleanup, Turn Rollback, and Findings Speakers', () => {
  it('syncs labels on updateCharacter and updateEncounterNpc (including storage: labels) and cleans all 6 tables on deleteCharacter', () => {
    const tempDir = createTempDir();
    const dbPath = path.join(tempDir, Suite.SyncCleanupDbFileName);
    const store = new SqliteStore(dbPath);
    try {
      const { campaign, lysandra, frost, taryn, garrow } = seedCampaignCast(store);

      const frostItem = store.worldState.createItem(campaign.id, {
        name: Suite.LedgerKeyName,
        holderKind: ItemHolderKind.Character,
        holderRef: frost.id,
        holderLabel: frost.name,
        visibility: WorldStateVisibility.Hidden,
        knowers: [
          { knowerKind: EntityRefKind.Character, knowerRef: frost.id, knowerLabel: frost.name },
          { knowerKind: EntityRefKind.Character, knowerRef: taryn.id, knowerLabel: taryn.name },
          { knowerKind: EntityRefKind.Npc, knowerRef: garrow.handle, knowerLabel: garrow.name },
        ],
      });
      const frostVoidItem = store.worldState.createItem(campaign.id, {
        name: Suite.SilverCoinsName,
        holderKind: ItemHolderKind.Storage,
        holderRef: `${EntityRefKind.Character}:${frost.id}:${Suite.FrostVoidSlug}`,
        holderLabel: `${frost.name} (${Suite.FrostVoidContainer})`,
      });
      const garrowDeskItem = store.worldState.createItem(campaign.id, {
        name: Suite.LanternName,
        holderKind: ItemHolderKind.Storage,
        holderRef: `${EntityRefKind.Npc}:${garrow.handle}:${Suite.GarrowDeskSlug}`,
        holderLabel: `${garrow.name} (${Suite.GarrowDeskContainer})`,
      });
      const tarynDirectItem = store.worldState.createItem(campaign.id, {
        name: Suite.LedgerKeyName,
        holderKind: ItemHolderKind.Character,
        holderRef: taryn.id,
        holderLabel: taryn.name,
      });
      const tarynStorageItem = store.worldState.createItem(campaign.id, {
        name: Suite.SignetRingName,
        holderKind: ItemHolderKind.Storage,
        holderRef: `${EntityRefKind.Character}:${taryn.id}:${Suite.FrostVoidSlug}`,
        holderLabel: `${taryn.name} (${Suite.FrostVoidContainer})`,
      });
      const relFrostTaryn = store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: frost.id,
        fromLabel: frost.name,
        toKind: EntityRefKind.Character,
        toRef: taryn.id,
        toLabel: taryn.name,
        bond: Suite.StanceInitial,
        knowers: [{ knowerKind: EntityRefKind.Character, knowerRef: taryn.id, knowerLabel: taryn.name }],
      });
      const relLysandraGarrow = store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: lysandra.id,
        fromLabel: lysandra.name,
        toKind: EntityRefKind.Npc,
        toRef: garrow.handle,
        toLabel: garrow.name,
        bond: Suite.StanceInitial,
        knowers: [
          { knowerKind: EntityRefKind.Character, knowerRef: frost.id, knowerLabel: frost.name },
          { knowerKind: EntityRefKind.Character, knowerRef: taryn.id, knowerLabel: taryn.name },
        ],
      });
      const pactFrostTaryn = store.worldState.createPact(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: frost.id,
        fromLabel: frost.name,
        toKind: EntityRefKind.Character,
        toRef: taryn.id,
        toLabel: taryn.name,
        summary: Suite.PactSummaryInitial,
      });
      const pactLysandraGarrow = store.worldState.createPact(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: lysandra.id,
        fromLabel: lysandra.name,
        toKind: EntityRefKind.Npc,
        toRef: garrow.handle,
        toLabel: garrow.name,
        summary: Suite.PactSummaryUpdated,
        knowers: [{ knowerKind: EntityRefKind.Character, knowerRef: taryn.id, knowerLabel: taryn.name }],
      });

      store.updateCharacter(campaign.id, frost.id, { name: Suite.FrostRenamed });
      store.updateEncounterNpc(campaign.id, garrow.id, { name: Suite.GarrowRenamed });

      assert.equal(store.worldState.getItem(campaign.id, frostItem.id).holderLabel, Suite.FrostRenamed);
      assert.equal(
        store.worldState.getItem(campaign.id, frostVoidItem.id).holderLabel,
        `${Suite.FrostRenamed} (${Suite.FrostVoidContainer})`,
      );
      assert.equal(
        store.worldState.getItem(campaign.id, garrowDeskItem.id).holderLabel,
        `${Suite.GarrowRenamed} (${Suite.GarrowDeskContainer})`,
      );
      const renamedItemKnowers = store.worldState.getItem(campaign.id, frostItem.id).knowers;
      assert.equal(renamedItemKnowers.find((entry) => entry.knowerRef === frost.id).knowerLabel, Suite.FrostRenamed);
      assert.equal(renamedItemKnowers.find((entry) => entry.knowerRef === garrow.handle).knowerLabel, Suite.GarrowRenamed);
      assert.equal(store.worldState.getRelationship(campaign.id, relFrostTaryn.id).fromLabel, Suite.FrostRenamed);
      assert.equal(store.worldState.getRelationship(campaign.id, relLysandraGarrow.id).toLabel, Suite.GarrowRenamed);
      assert.equal(store.worldState.getPact(campaign.id, pactFrostTaryn.id).fromLabel, Suite.FrostRenamed);
      assert.equal(store.worldState.getPact(campaign.id, pactLysandraGarrow.id).toLabel, Suite.GarrowRenamed);

      assert.equal(store.deleteCharacter(campaign.id, taryn.id), true);

      assert.equal(store.worldState.getRelationship(campaign.id, relFrostTaryn.id), null);
      assert.equal(store.worldState.getPact(campaign.id, pactFrostTaryn.id), null);
      const lostTarynDirect = store.worldState.getItem(campaign.id, tarynDirectItem.id);
      assert.equal(lostTarynDirect.status, ItemStatus.Lost);
      assert.equal(lostTarynDirect.endReason, Suite.HolderRemovedReason);
      const lostTarynItem = store.worldState.getItem(campaign.id, tarynStorageItem.id);
      assert.equal(lostTarynItem.status, ItemStatus.Lost);
      assert.equal(lostTarynItem.endReason, Suite.HolderRemovedReason);

      const inspectDb = new DatabaseSync(dbPath);
      try {
        assert.equal(Number(inspectDb.prepare(Suite.SelectItemKnowerCountSql).get(taryn.id).total), Suite.Zero);
        assert.equal(Number(inspectDb.prepare(Suite.SelectRelKnowerCountSql).get(taryn.id).total), Suite.Zero);
        assert.equal(Number(inspectDb.prepare(Suite.SelectPactKnowerCountSql).get(taryn.id).total), Suite.Zero);
      } finally {
        inspectDb.close();
      }
    } finally {
      store.close();
    }
  });

  it('rolls back world state on deleteLastAssistantTurn, deleteLastTurnPair, and replaceAssistantBeatSegment (resetting snapshot to NULL), respects clearTurnSnapshots, and persists finding speakers', () => {
    const tempDir = createTempDir();
    const dbPath = path.join(tempDir, Suite.RollbackDbFileName);
    const store = new SqliteStore(dbPath);
    try {
      const { campaign, lysandra, frost, garrow } = seedCampaignCast(store);
      const context = { characters: [lysandra, frost], encounterNpcs: [garrow], subjects: [] };
      const sceneState = {
        ...campaign.sceneState,
        location: Suite.AtticPlaceLabel,
        sceneType: SceneType.Public,
        presentIds: [lysandra.id, frost.id],
        style: SceneStyle.None,
      };

      const pairOne = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: Suite.UserTurnOneText,
          sceneNumber: Suite.One,
          witnessIds: [lysandra.id, frost.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: lysandra.id,
          speakerName: lysandra.name,
          text: Suite.UserTurnOneText,
          witnessIds: [lysandra.id, frost.id],
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: Suite.AssistantTurnOneText,
          sceneNumber: Suite.One,
          witnessIds: [lysandra.id, frost.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: frost.id,
            speakerName: frost.name,
            text: Suite.AssistantTurnOneText,
            witnessIds: [lysandra.id, frost.id],
          },
        ],
        nextSceneState: sceneState,
      });

      store.worldState.applyStructuredDeltas(campaign.id, {
        context,
        snapshotTurnId: pairOne.userTurn.id,
        deltas: [
          { type: WorldStateStore.DeltaType.ItemAdd, name: Suite.SilverCoinsName, holder: Suite.LysandraName },
        ],
      });
      store.worldState.applyStructuredDeltas(campaign.id, {
        context,
        snapshotTurnId: pairOne.assistantTurn.id,
        deltas: [
          { type: WorldStateStore.DeltaType.ItemAdd, name: Suite.LedgerKeyName, holder: Suite.FrostName },
        ],
      });
      assert.equal(store.worldState.listItems(campaign.id).total, Suite.Two);

      store.replaceAssistantBeatSegment({
        campaignId: campaign.id,
        turnId: pairOne.assistantTurn.id,
        replaceStartIndex: Suite.Zero,
        replaceCount: Suite.One,
        replacementBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: frost.id,
            speakerName: frost.name,
            text: Suite.ReplacedBeatText,
            witnessIds: [lysandra.id, frost.id],
          },
        ],
        rawText: Suite.ReplacedBeatText,
        truncated: false,
      });
      assert.equal(store.worldState.listItems(campaign.id).total, Suite.One);
      assert.equal(store.worldState.listItems(campaign.id).items[Suite.Zero].name, Suite.SilverCoinsName);

      const inspectDb = new DatabaseSync(dbPath);
      try {
        assert.equal(inspectDb.prepare(Suite.SelectTurnSnapshotSql).get(pairOne.assistantTurn.id).world_state_before_json, null);
      } finally {
        inspectDb.close();
      }

      store.worldState.applyStructuredDeltas(campaign.id, {
        context,
        snapshotTurnId: pairOne.assistantTurn.id,
        deltas: [
          { type: WorldStateStore.DeltaType.ItemAdd, name: Suite.SignetRingName, holder: Suite.FrostName },
        ],
      });
      assert.equal(store.worldState.listItems(campaign.id).total, Suite.Two);

      const [finding] = store.insertFindings(campaign.id, pairOne.assistantTurn.id, [
        {
          kind: FindingKind.SecretLeak,
          subjectName: Suite.SilverCoinsName,
          speakerCharacterId: null,
          speakerKind: EntityRefKind.Npc,
          speakerRef: garrow.handle,
          speakerLabel: garrow.name,
          factId: Suite.CodeI1,
          summary: Suite.FindingSummary,
          quote: Suite.FindingQuote,
        },
      ]);
      assert.equal(finding.speakerKind, EntityRefKind.Npc);
      assert.equal(finding.speakerRef, garrow.handle);
      assert.equal(finding.speakerLabel, garrow.name);
      const listedFindings = store.listFindings(campaign.id).items;
      assert.equal(listedFindings[Suite.Zero].speakerKind, EntityRefKind.Npc);
      assert.equal(listedFindings[Suite.Zero].speakerRef, garrow.handle);
      assert.equal(listedFindings[Suite.Zero].speakerLabel, garrow.name);

      store.deleteLastAssistantTurn(campaign.id);
      assert.equal(store.worldState.listItems(campaign.id).total, Suite.One);
      assert.equal(store.worldState.listItems(campaign.id).items[Suite.Zero].name, Suite.SilverCoinsName);

      const pairTwo = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: Suite.UserTurnTwoText,
          sceneNumber: Suite.One,
          witnessIds: [lysandra.id, frost.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: lysandra.id,
          speakerName: lysandra.name,
          text: Suite.UserTurnTwoText,
          witnessIds: [lysandra.id, frost.id],
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: Suite.AssistantTurnTwoText,
          sceneNumber: Suite.One,
          witnessIds: [lysandra.id, frost.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: frost.id,
            speakerName: frost.name,
            text: Suite.AssistantTurnTwoText,
            witnessIds: [lysandra.id, frost.id],
          },
        ],
        nextSceneState: sceneState,
      });

      store.worldState.applyStructuredDeltas(campaign.id, {
        context,
        snapshotTurnId: pairTwo.userTurn.id,
        deltas: [
          { type: WorldStateStore.DeltaType.ItemAdd, name: Suite.LanternName, holder: Suite.GarrowName },
        ],
      });
      store.worldState.applyStructuredDeltas(campaign.id, {
        context,
        snapshotTurnId: pairTwo.assistantTurn.id,
        deltas: [
          { type: WorldStateStore.DeltaType.ItemAdd, name: Suite.SignetRingName, holder: Suite.FrostName },
        ],
      });
      assert.equal(store.worldState.listItems(campaign.id).total, Suite.Three);

      store.deleteLastTurnPair(campaign.id);
      assert.equal(store.worldState.listItems(campaign.id).total, Suite.One);

      const pairTwoB = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: Suite.UserTurnTwoText,
          sceneNumber: Suite.One,
          witnessIds: [lysandra.id, frost.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: lysandra.id,
          speakerName: lysandra.name,
          text: Suite.UserTurnTwoText,
          witnessIds: [lysandra.id, frost.id],
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: Suite.AssistantTurnTwoText,
          sceneNumber: Suite.One,
          witnessIds: [lysandra.id, frost.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: frost.id,
            speakerName: frost.name,
            text: Suite.AssistantTurnTwoText,
            witnessIds: [lysandra.id, frost.id],
          },
        ],
        nextSceneState: sceneState,
      });
      store.worldState.applyStructuredDeltas(campaign.id, {
        context,
        snapshotTurnId: pairTwoB.assistantTurn.id,
        deltas: [
          { type: WorldStateStore.DeltaType.ItemAdd, name: Suite.LanternName, holder: Suite.GarrowName },
        ],
      });
      assert.equal(store.worldState.listItems(campaign.id).total, Suite.Two);
      store.deleteLastTurnPair(campaign.id);
      assert.equal(store.worldState.listItems(campaign.id).total, Suite.One);

      const pairThree = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: Suite.UserTurnTwoText,
          sceneNumber: Suite.One,
          witnessIds: [lysandra.id, frost.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: lysandra.id,
          speakerName: lysandra.name,
          text: Suite.UserTurnTwoText,
          witnessIds: [lysandra.id, frost.id],
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: Suite.AssistantTurnTwoText,
          sceneNumber: Suite.One,
          witnessIds: [lysandra.id, frost.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: frost.id,
            speakerName: frost.name,
            text: Suite.AssistantTurnTwoText,
            witnessIds: [lysandra.id, frost.id],
          },
        ],
        nextSceneState: sceneState,
      });
      store.worldState.applyStructuredDeltas(campaign.id, {
        context,
        snapshotTurnId: pairThree.assistantTurn.id,
        deltas: [
          { type: WorldStateStore.DeltaType.ItemAdd, name: Suite.LanternName, holder: Suite.GarrowName },
        ],
      });
      assert.equal(store.worldState.listItems(campaign.id).total, Suite.Two);
      store.worldState.clearTurnSnapshots(campaign.id);
      store.deleteLastTurnPair(campaign.id);
      assert.equal(store.worldState.listItems(campaign.id).total, Suite.Two);
    } finally {
      store.close();
    }
  });
});

describe('RP #36 Task 1: Strict Unknown-Key TypeError Validation', () => {
  it('throws TypeError for unknown keys on every WorldStateStore option and input object', () => {
    const store = new SqliteStore(Suite.MemoryDb);
    try {
      const { campaign, lysandra, frost } = seedCampaignCast(store);
      const item = store.worldState.createItem(campaign.id, {
        name: Suite.LedgerKeyName,
        holderKind: ItemHolderKind.Character,
        holderRef: lysandra.id,
        holderLabel: lysandra.name,
      });
      const pact = store.worldState.createPact(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: lysandra.id,
        fromLabel: lysandra.name,
        toKind: EntityRefKind.Character,
        toRef: frost.id,
        toLabel: frost.name,
        summary: Suite.PactSummaryInitial,
      });

      assert.throws(
        () => new WorldStateStore({ db: {}, bumpChangeSeq: () => {}, [Suite.UnknownKeyName]: Suite.UnknownKeyValue }),
        TypeError,
      );
      assert.throws(
        () => store.worldState.listItems(campaign.id, { [Suite.UnknownKeyName]: Suite.UnknownKeyValue }),
        TypeError,
      );
      assert.throws(
        () => store.worldState.createItem(campaign.id, {
          name: Suite.LanternName,
          holderKind: ItemHolderKind.Character,
          holderRef: lysandra.id,
          holderLabel: lysandra.name,
          [Suite.UnknownKeyName]: Suite.UnknownKeyValue,
        }),
        TypeError,
      );
      assert.throws(
        () => store.worldState.updateItem(campaign.id, item.id, { [Suite.UnknownKeyName]: Suite.UnknownKeyValue }),
        TypeError,
      );
      assert.throws(
        () => store.worldState.splitItem(campaign.id, item.id, {
          branches: [{ holderKind: ItemHolderKind.Character, holderRef: frost.id, holderLabel: frost.name }],
          [Suite.UnknownKeyName]: Suite.UnknownKeyValue,
        }),
        TypeError,
      );
      assert.throws(
        () => store.worldState.listRelationships(campaign.id, { [Suite.UnknownKeyName]: Suite.UnknownKeyValue }),
        TypeError,
      );
      assert.throws(
        () => store.worldState.upsertRelationship(campaign.id, {
          fromKind: EntityRefKind.Character,
          fromRef: lysandra.id,
          fromLabel: lysandra.name,
          toKind: EntityRefKind.Character,
          toRef: frost.id,
          toLabel: frost.name,
          bond: Suite.StanceInitial,
          [Suite.UnknownKeyName]: Suite.UnknownKeyValue,
        }),
        TypeError,
      );
      assert.throws(
        () => store.worldState.listPacts(campaign.id, { [Suite.UnknownKeyName]: Suite.UnknownKeyValue }),
        TypeError,
      );
      assert.throws(
        () => store.worldState.createPact(campaign.id, {
          fromKind: EntityRefKind.Character,
          fromRef: lysandra.id,
          fromLabel: lysandra.name,
          toKind: EntityRefKind.Character,
          toRef: frost.id,
          toLabel: frost.name,
          summary: Suite.PactSummaryInitial,
          [Suite.UnknownKeyName]: Suite.UnknownKeyValue,
        }),
        TypeError,
      );
      assert.throws(
        () => store.worldState.updatePact(campaign.id, pact.id, { [Suite.UnknownKeyName]: Suite.UnknownKeyValue }),
        TypeError,
      );
      assert.throws(
        () => store.worldState.addKnower(campaign.id, item.code, {
          knowerKind: EntityRefKind.Character,
          knowerRef: frost.id,
          knowerLabel: frost.name,
          [Suite.UnknownKeyName]: Suite.UnknownKeyValue,
        }),
        TypeError,
      );
      assert.throws(
        () => store.worldState.applyStructuredDeltas(campaign.id, {
          deltas: [],
          [Suite.UnknownKeyName]: Suite.UnknownKeyValue,
        }),
        TypeError,
      );
      assert.throws(
        () => store.worldState.restoreSnapshot(campaign.id, {
          items: [],
          relationships: [],
          pacts: [],
          [Suite.UnknownKeyName]: Suite.UnknownKeyValue,
        }),
        TypeError,
      );
    } finally {
      store.close();
    }
  });
});

describe('RP #36 Task 1: Fix Round Regressions', () => {
  it('preserves hidden visibility and existing knowers when RelationRoot updates a hidden relationship without visibility or hidden', () => {
    const store = new SqliteStore(Suite.MemoryDb);
    try {
      const { campaign, lysandra, frost, taryn } = seedCampaignCast(store);
      const context = { characters: [lysandra, frost, taryn], encounterNpcs: [], subjects: [] };
      const created = store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: lysandra.id,
        fromLabel: lysandra.name,
        toKind: EntityRefKind.Character,
        toRef: frost.id,
        toLabel: frost.name,
        bond: Suite.StanceInitial,
        visibility: WorldStateVisibility.Hidden,
        knowers: [
          { knowerKind: EntityRefKind.Character, knowerRef: taryn.id, knowerLabel: taryn.name },
        ],
      });

      const outcome = store.worldState.applyStructuredDeltas(campaign.id, {
        context,
        deltas: [
          {
            type: WorldStateStore.DeltaType.RelationRoot,
            from: Suite.LysandraName,
            to: Suite.FrostName,
            bond: Suite.StanceUpdated,
          },
        ],
      });
      assert.equal(outcome.appliedCount, Suite.One);

      const updated = store.worldState.getRelationship(campaign.id, created.code);
      assert.equal(updated.bond, Suite.StanceUpdated);
      assert.equal(updated.visibility, WorldStateVisibility.Hidden);
      assert.equal(updated.knowers.length, Suite.One);
      assert.equal(updated.knowers[Suite.Zero].knowerRef, taryn.id);
    } finally {
      store.close();
    }
  });

  it('preserves nested parentheses in storage container names when syncEntityLabel renames an owner', () => {
    const store = new SqliteStore(Suite.MemoryDb);
    try {
      const { campaign, lysandra, frost } = seedCampaignCast(store);
      const context = { characters: [lysandra, frost], encounterNpcs: [], subjects: [] };
      const holder = WorldStateEntityResolver.resolveHolder(Suite.FrostNestedPackStorageText, context);
      const item = store.worldState.createItem(campaign.id, {
        name: Suite.LedgerKeyName,
        holderKind: holder.holderKind,
        holderRef: holder.holderRef,
        holderLabel: holder.holderLabel,
      });
      assert.equal(item.holderLabel, `${frost.name} (${Suite.FrostNestedPackContainer})`);

      store.updateCharacter(campaign.id, frost.id, { name: Suite.FrostRenamed });
      const renamedItem = store.worldState.getItem(campaign.id, item.id);
      assert.equal(renamedItem.holderLabel, `${Suite.FrostRenamed} (${Suite.FrostNestedPackContainer})`);
    } finally {
      store.close();
    }
  });

  it('throws TypeError on missing or partial RelationReveal and RelationConceal identifiers', () => {
    const store = new SqliteStore(Suite.MemoryDb);
    try {
      const { campaign, lysandra, frost } = seedCampaignCast(store);
      const context = { characters: [lysandra, frost], encounterNpcs: [], subjects: [] };

      const malformedDeltas = [
        { type: WorldStateStore.DeltaType.RelationReveal, target: Suite.PublicTarget },
        { type: WorldStateStore.DeltaType.RelationReveal, from: Suite.LysandraName, target: Suite.PublicTarget },
        { type: WorldStateStore.DeltaType.RelationReveal, to: Suite.FrostName, target: Suite.PublicTarget },
        { type: WorldStateStore.DeltaType.RelationConceal },
        { type: WorldStateStore.DeltaType.RelationConceal, from: Suite.LysandraName },
        { type: WorldStateStore.DeltaType.RelationConceal, to: Suite.FrostName },
      ];
      for (const badDelta of malformedDeltas) {
        assert.throws(
          () => store.worldState.applyStructuredDeltas(campaign.id, { context, deltas: [badDelta] }),
          TypeError,
        );
      }
    } finally {
      store.close();
    }
  });
});

const Rp37StoreSuite = Object.freeze({
  SuiteName: 'RP #37 Task 1: Schema v25 Watermark, SqliteStore Rollback Clamps & WorldStateStore.getRelationshipByPair',
  TestV24UpgradeAndBackfill: 'upgrades a v24 DB to v25 backfilling world_state_last_turn_seq from scribe_books (265) while new and bookless campaigns start at 0',
  TestStep25ReentryNoop: 'treats direct step 25 apply(db) re-entry on an already-upgraded v25 DB as a strict no-op',
  TestWatermarkHelpersValidation: 'validates getMaxTurnSeq and setCampaignWorldStateLastTurnSeq inputs, unknown campaigns, and changeSeq bumps',
  TestTurnMutationClampsAndStandaloneRestore: 'clamps world_state_last_turn_seq on deleteLastAssistantTurn, deleteLastTurnPair, replaceStandaloneAssistantTurn (with snapshot restore), and replaceAssistantBeatSegment',
  TestGetRelationshipByPair: 'looks up directed relationships via getRelationshipByPair and validates all arguments strictly',
  V24DbFileName: 'v24-world-state-watermark.sqlite',
  V25ReentryDbFileName: 'v25-reentry-noop.sqlite',
  Step25Version: 25,
  ReentryBookLastTurnSeq: 5,
  SelectCampaignWatermarkSql: 'SELECT world_state_last_turn_seq FROM campaigns WHERE id = ?',
  SchemaPath: new URL('../src/store/schema.sql', import.meta.url),
  Utf8: 'utf8',
  StripV25ColumnPattern: /\s*world_state_last_turn_seq INTEGER NOT NULL DEFAULT 0 CHECK \(world_state_last_turn_seq >= 0\),/,
  SetVersion24Sql: 'PRAGMA user_version = 24;',
  InsertCampaignSql: `INSERT INTO campaigns (
    id, title, premise, secret_premise, style_notes, reply_length, prose_pov, prose_tense,
    prose_sample, content_ceiling, refusal_policy, player_character_id, scene_state_json,
    encounter_public_odds, encounter_private_odds, scribe_interval, brain_auto_apply,
    campaign_type, encounter_config_json, time_roll_odds, models_json, sampling_json,
    visual_style_json, world_state_migrated_at, created_at, updated_at
  ) VALUES (?, ?, '', '', '', 'detailed', 'third_person', 'past', '', 'sensual',
    'non_explicit_then_fallback', NULL, ?, 8, 30, 1, NULL, 'ensemble', '{}', 4, '{}', '{}', '{}', ?, ?, ?)`,
  InsertScribeBookSql: `INSERT INTO scribe_books (
    campaign_id, book_json, last_turn_seq, last_book_pass_scene, dirty, updated_at
  ) VALUES (?, ?, ?, 0, 0, ?)`,
  CampaignWithBookId: 'camp-v24-265',
  CampaignWithoutBookId: 'camp-v24-no-book',
  CampaignTitleWithBook: 'Finally Unsealed',
  CampaignTitleWithoutBook: 'Fresh Harbor',
  EmptyBookJson: '{"revision":0,"entries":[],"read":{}}',
  BackfilledSeq265: 265,
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  MissingCampaignId: 'camp-does-not-exist',
  BlankString: '   ',
  NonNumberSeq: '5',
  NegativeSeq: -1,
  FloatSeq: 1.5,
  UnsafeSeq: Number.MAX_SAFE_INTEGER + 1,
  InvalidEntityKind: 'place',
  StandaloneInitialText: 'A courier drops a sealed wax tube on the table.',
  StandaloneReplacementText: 'The courier pauses at the threshold and bows.',
  StandaloneItemName: 'Wax Sealed Tube',
  BeatReplacementText: 'Frost adjusts his collar without mentioning the signet.',
  NarratorName: 'Narrator',
  SceneStateJson: JSON.stringify({
    sceneNumber: 1,
    day: 1,
    timeLabel: 'Morning',
    location: 'Attic',
    sceneType: 'private',
    presentIds: [],
    remoteIds: [],
    offscreenNotes: {},
  }),
});

describe(Rp37StoreSuite.SuiteName, () => {
  it(Rp37StoreSuite.TestV24UpgradeAndBackfill, () => {
    const suite = Rp37StoreSuite;
    const tempDir = createTempDir();
    const dbPath = path.join(tempDir, suite.V24DbFileName);
    const v24Schema = fs
      .readFileSync(suite.SchemaPath, suite.Utf8)
      .replace(suite.StripV25ColumnPattern, '');

    const rawDb = new DatabaseSync(dbPath);
    try {
      rawDb.exec(v24Schema);
      rawDb.exec(suite.SetVersion24Sql);
      rawDb.prepare(suite.InsertCampaignSql).run(
        suite.CampaignWithBookId,
        suite.CampaignTitleWithBook,
        suite.SceneStateJson,
        Suite.TimestampOne,
        Suite.TimestampOne,
        Suite.TimestampOne,
      );
      rawDb.prepare(suite.InsertScribeBookSql).run(
        suite.CampaignWithBookId,
        suite.EmptyBookJson,
        suite.BackfilledSeq265,
        Suite.TimestampOne,
      );
      rawDb.prepare(suite.InsertCampaignSql).run(
        suite.CampaignWithoutBookId,
        suite.CampaignTitleWithoutBook,
        suite.SceneStateJson,
        Suite.TimestampOne,
        Suite.TimestampOne,
        Suite.TimestampOne,
      );
    } finally {
      rawDb.close();
    }

    const store = new SqliteStore(dbPath);
    try {
      assert.equal(SchemaUpgrades.Latest, Suite.ExpectedLatestVersion);
      assert.equal(store.getCampaign(suite.CampaignWithBookId).worldStateLastTurnSeq, suite.BackfilledSeq265);
      assert.equal(store.getCampaign(suite.CampaignWithoutBookId).worldStateLastTurnSeq, suite.Zero);

      const brandNew = store.createCampaign({ title: Suite.CampaignTitle });
      assert.equal(brandNew.worldStateLastTurnSeq, suite.Zero);
    } finally {
      store.close();
    }

    const inspectDb = new DatabaseSync(dbPath);
    try {
      assert.equal(Number(inspectDb.prepare(Suite.PragmaUserVersionSql).get().user_version), Suite.ExpectedLatestVersion);
      assert.deepEqual(inspectDb.prepare(Suite.PragmaForeignKeyCheckSql).all(), []);
    } finally {
      inspectDb.close();
    }
  });

  it(Rp37StoreSuite.TestStep25ReentryNoop, () => {
    const suite = Rp37StoreSuite;
    const tempDir = createTempDir();
    const dbPath = path.join(tempDir, suite.V25ReentryDbFileName);
    const store = new SqliteStore(dbPath);
    let campaignId;
    try {
      const campaign = store.createCampaign({ title: Suite.CampaignTitle });
      campaignId = campaign.id;
      store.saveScribeBook(campaignId, {
        bookJson: suite.EmptyBookJson,
        lastTurnSeq: suite.ReentryBookLastTurnSeq,
        dirty: false,
      });
      assert.equal(store.getCampaign(campaignId).worldStateLastTurnSeq, suite.Zero);
    } finally {
      store.close();
    }

    const step25 = SchemaUpgrades.steps.find((step) => step.version === suite.Step25Version);
    assert.notEqual(step25, undefined);
    const rawDb = new DatabaseSync(dbPath);
    try {
      step25.apply(rawDb);
      const row = rawDb.prepare(suite.SelectCampaignWatermarkSql).get(campaignId);
      assert.equal(Number(row.world_state_last_turn_seq), suite.Zero);
    } finally {
      rawDb.close();
    }
  });

  it(Rp37StoreSuite.TestWatermarkHelpersValidation, () => {
    const suite = Rp37StoreSuite;
    const store = new SqliteStore(Suite.MemoryDb);
    try {
      const { campaign, lysandra, frost } = seedCampaignCast(store);
      assert.equal(store.getMaxTurnSeq(campaign.id), suite.Zero);
      assert.equal(store.getCampaign(campaign.id).worldStateLastTurnSeq, suite.Zero);

      const beforeChangeSeq = store.getLocalChangeSeq();
      const updated = store.setCampaignWorldStateLastTurnSeq(campaign.id, suite.Two);
      assert.equal(updated.worldStateLastTurnSeq, suite.Two);
      assert.equal(store.getCampaign(campaign.id).worldStateLastTurnSeq, suite.Two);
      assert.equal(store.getLocalChangeSeq() > beforeChangeSeq, true);

      assert.equal(store.setCampaignWorldStateLastTurnSeq(suite.MissingCampaignId, suite.One), null);

      const sceneState = store.getCampaign(campaign.id).sceneState;
      store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: Suite.UserTurnOneText,
          sceneNumber: suite.One,
          witnessIds: [lysandra.id, frost.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: lysandra.id,
          speakerName: lysandra.name,
          text: Suite.UserTurnOneText,
          witnessIds: [lysandra.id, frost.id],
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: Suite.AssistantTurnOneText,
          sceneNumber: suite.One,
          witnessIds: [lysandra.id, frost.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: frost.id,
            speakerName: frost.name,
            text: Suite.AssistantTurnOneText,
            witnessIds: [lysandra.id, frost.id],
          },
        ],
        nextSceneState: sceneState,
      });
      assert.equal(store.getMaxTurnSeq(campaign.id), suite.Two);

      assert.throws(() => store.getMaxTurnSeq(suite.BlankString), RangeError);
      assert.throws(() => store.setCampaignWorldStateLastTurnSeq(suite.BlankString, suite.One), RangeError);
      assert.throws(() => store.setCampaignWorldStateLastTurnSeq(campaign.id, suite.NonNumberSeq), TypeError);
      assert.throws(() => store.setCampaignWorldStateLastTurnSeq(campaign.id, null), TypeError);
      assert.throws(() => store.setCampaignWorldStateLastTurnSeq(campaign.id, suite.NegativeSeq), RangeError);
      assert.throws(() => store.setCampaignWorldStateLastTurnSeq(campaign.id, suite.FloatSeq), RangeError);
      assert.throws(() => store.setCampaignWorldStateLastTurnSeq(campaign.id, suite.UnsafeSeq), RangeError);
    } finally {
      store.close();
    }
  });

  it(Rp37StoreSuite.TestTurnMutationClampsAndStandaloneRestore, () => {
    const suite = Rp37StoreSuite;
    const store = new SqliteStore(Suite.MemoryDb);
    try {
      const { campaign, lysandra, frost } = seedCampaignCast(store);
      const context = { characters: [lysandra, frost], encounterNpcs: [], subjects: [] };
      const sceneState = store.getCampaign(campaign.id).sceneState;

      const pairOne = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: Suite.UserTurnOneText,
          sceneNumber: suite.One,
          witnessIds: [lysandra.id, frost.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: lysandra.id,
          speakerName: lysandra.name,
          text: Suite.UserTurnOneText,
          witnessIds: [lysandra.id, frost.id],
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: Suite.AssistantTurnOneText,
          sceneNumber: suite.One,
          witnessIds: [lysandra.id, frost.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: frost.id,
            speakerName: frost.name,
            text: Suite.AssistantTurnOneText,
            witnessIds: [lysandra.id, frost.id],
          },
        ],
        nextSceneState: sceneState,
      });

      store.setCampaignWorldStateLastTurnSeq(campaign.id, suite.Two);
      store.replaceAssistantBeatSegment({
        campaignId: campaign.id,
        turnId: pairOne.assistantTurn.id,
        replaceStartIndex: suite.Zero,
        replaceCount: suite.One,
        replacementBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: frost.id,
            speakerName: frost.name,
            text: suite.BeatReplacementText,
            witnessIds: [lysandra.id, frost.id],
          },
        ],
        rawText: suite.BeatReplacementText,
        truncated: false,
      });
      assert.equal(store.getCampaign(campaign.id).worldStateLastTurnSeq, suite.One);

      const standaloneTurn = store.commitStandaloneAssistantTurn({
        campaignId: campaign.id,
        assistantTurn: {
          mode: TurnMode.Encounter,
          rawText: suite.StandaloneInitialText,
          sceneNumber: suite.One,
          witnessIds: [lysandra.id, frost.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: suite.NarratorName,
            text: suite.StandaloneInitialText,
            witnessIds: [lysandra.id, frost.id],
          },
        ],
        nextSceneState: sceneState,
        sceneStateBefore: sceneState,
      });
      assert.equal(standaloneTurn.assistantTurn.seq, suite.Three);

      store.worldState.applyStructuredDeltas(campaign.id, {
        context,
        snapshotTurnId: standaloneTurn.assistantTurn.id,
        deltas: [
          { type: WorldStateStore.DeltaType.ItemAdd, name: suite.StandaloneItemName, holder: Suite.FrostName },
        ],
      });
      assert.equal(store.worldState.listItems(campaign.id).total, suite.One);
      store.setCampaignWorldStateLastTurnSeq(campaign.id, suite.Three);

      store.replaceStandaloneAssistantTurn({
        campaignId: campaign.id,
        previousAssistantTurnId: standaloneTurn.assistantTurn.id,
        assistantTurn: {
          mode: TurnMode.Encounter,
          rawText: suite.StandaloneReplacementText,
          sceneNumber: suite.One,
          witnessIds: [lysandra.id, frost.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: suite.NarratorName,
            text: suite.StandaloneReplacementText,
            witnessIds: [lysandra.id, frost.id],
          },
        ],
        nextSceneState: sceneState,
        sceneStateBefore: sceneState,
      });
      assert.equal(store.worldState.listItems(campaign.id).total, suite.Zero);
      assert.equal(store.getCampaign(campaign.id).worldStateLastTurnSeq, suite.Two);

      store.setCampaignWorldStateLastTurnSeq(campaign.id, suite.Three);
      store.deleteLastAssistantTurn(campaign.id);
      assert.equal(store.getMaxTurnSeq(campaign.id), suite.Two);
      assert.equal(store.getCampaign(campaign.id).worldStateLastTurnSeq, suite.Two);

      store.deleteLastTurnPair(campaign.id);
      assert.equal(store.getMaxTurnSeq(campaign.id), suite.Zero);
      assert.equal(store.getCampaign(campaign.id).worldStateLastTurnSeq, suite.Zero);
    } finally {
      store.close();
    }
  });

  it(Rp37StoreSuite.TestGetRelationshipByPair, () => {
    const suite = Rp37StoreSuite;
    const store = new SqliteStore(Suite.MemoryDb);
    try {
      const { campaign, lysandra, frost, taryn } = seedCampaignCast(store);
      assert.equal(
        store.worldState.getRelationshipByPair(
          campaign.id,
          EntityRefKind.Character,
          lysandra.id,
          EntityRefKind.Character,
          frost.id,
        ),
        null,
      );

      const created = store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: lysandra.id,
        fromLabel: lysandra.name,
        toKind: EntityRefKind.Character,
        toRef: frost.id,
        toLabel: frost.name,
        bond: Suite.StanceInitial,
        visibility: WorldStateVisibility.Hidden,
        pinned: true,
        knowers: [{ knowerKind: EntityRefKind.Character, knowerRef: taryn.id, knowerLabel: taryn.name }],
      });

      const found = store.worldState.getRelationshipByPair(
        campaign.id,
        EntityRefKind.Character,
        lysandra.id,
        EntityRefKind.Character,
        frost.id,
      );
      assert.notEqual(found, null);
      assert.equal(found.id, created.id);
      assert.equal(found.code, created.code);
      assert.equal(found.bond, Suite.StanceInitial);
      assert.equal(found.pinned, true);
      assert.equal(found.visibility, WorldStateVisibility.Hidden);
      assert.equal(found.knowers.length, suite.One);
      assert.equal(found.knowers[suite.Zero].knowerRef, taryn.id);

      assert.equal(
        store.worldState.getRelationshipByPair(
          campaign.id,
          EntityRefKind.Character,
          frost.id,
          EntityRefKind.Character,
          lysandra.id,
        ),
        null,
      );

      assert.throws(
        () => store.worldState.getRelationshipByPair(
          suite.BlankString,
          EntityRefKind.Character,
          lysandra.id,
          EntityRefKind.Character,
          frost.id,
        ),
        RangeError,
      );
      assert.throws(
        () => store.worldState.getRelationshipByPair(
          campaign.id,
          suite.InvalidEntityKind,
          lysandra.id,
          EntityRefKind.Character,
          frost.id,
        ),
        RangeError,
      );
      assert.throws(
        () => store.worldState.getRelationshipByPair(
          campaign.id,
          EntityRefKind.Character,
          suite.BlankString,
          EntityRefKind.Character,
          frost.id,
        ),
        RangeError,
      );
      assert.throws(
        () => store.worldState.getRelationshipByPair(
          campaign.id,
          EntityRefKind.Character,
          lysandra.id,
          EntityRefKind.Character,
          null,
        ),
        TypeError,
      );
    } finally {
      store.close();
    }
  });

  it('Task 2 Fix Round 4: WorldStateEntityResolver.normalizeSlug preserves distinct non-Latin slugs and ASCII slug hygiene', () => {
    const suite = Object.freeze({
      KoreanOne: '서준',
      KoreanTwo: '민호',
      HyphenName: 'Jean-Luc',
      SpacedName: 'Jean Luc',
      ExpectedJeanLuc: 'jean-luc',
      CafeDecomposed: 'Cafe\u0301',
      CafeComposed: 'Café',
      ElodieDecomposed: 'E\u0301lodie',
      ElodieComposed: 'Élodie',
      DevanagariOne: 'राम',
      DevanagariTwo: 'रीम',
      BareCombiningMark: '\u0301',
      HyphenChar: '-',
      PunctOnly: '---',
      EmptyText: '',
      AstralOwnerRef: '𠀋',
      AstralStorageInput: 'storage:𠀋:pack',
      AstralItemName: 'Jade Seal',
      RenamedOwnerLabel: 'Master Zhang',
      ExpectedRenamedHolderLabel: 'Master Zhang (pack)',
    });

    assert.equal(WorldStateEntityResolver.normalizeSlug(suite.KoreanOne), suite.KoreanOne);
    assert.equal(WorldStateEntityResolver.normalizeSlug(suite.KoreanTwo), suite.KoreanTwo);
    assert.notEqual(
      WorldStateEntityResolver.normalizeSlug(suite.KoreanOne),
      WorldStateEntityResolver.normalizeSlug(suite.KoreanTwo),
    );
    assert.equal(WorldStateEntityResolver.normalizeSlug(suite.HyphenName), suite.ExpectedJeanLuc);
    assert.equal(WorldStateEntityResolver.normalizeSlug(suite.SpacedName), suite.ExpectedJeanLuc);
    assert.equal(
      WorldStateEntityResolver.normalizeSlug(suite.CafeDecomposed),
      WorldStateEntityResolver.normalizeSlug(suite.CafeComposed),
    );
    assert.equal(
      WorldStateEntityResolver.normalizeSlug(suite.ElodieDecomposed),
      WorldStateEntityResolver.normalizeSlug(suite.ElodieComposed),
    );
    const devOneSlug = WorldStateEntityResolver.normalizeSlug(suite.DevanagariOne);
    const devTwoSlug = WorldStateEntityResolver.normalizeSlug(suite.DevanagariTwo);
    assert.equal(devOneSlug, suite.DevanagariOne);
    assert.equal(devTwoSlug, suite.DevanagariTwo);
    assert.notEqual(devOneSlug, devTwoSlug);
    assert.equal(devOneSlug.includes(suite.HyphenChar), false);
    assert.equal(devTwoSlug.includes(suite.HyphenChar), false);
    assert.equal(WorldStateEntityResolver.normalizeSlug(suite.BareCombiningMark), suite.EmptyText);
    assert.equal(WorldStateEntityResolver.normalizeSlug(suite.PunctOnly), suite.EmptyText);

    const store = new SqliteStore(Suite.MemoryDb);
    try {
      const campaign = store.createCampaign({ title: Suite.CampaignTitle });
      const resolvedHolder = WorldStateEntityResolver.resolveHolder(suite.AstralStorageInput, {});
      const createdItem = store.worldState.createItem(campaign.id, {
        name: suite.AstralItemName,
        holderKind: resolvedHolder.holderKind,
        holderRef: resolvedHolder.holderRef,
        holderLabel: resolvedHolder.holderLabel,
      });
      store.worldState.syncEntityLabel(
        campaign.id,
        EntityRefKind.Subject,
        suite.AstralOwnerRef,
        suite.RenamedOwnerLabel,
      );
      const updatedItem = store.worldState.getItem(campaign.id, createdItem.id);
      assert.equal(updatedItem.holderLabel, suite.ExpectedRenamedHolderLabel);
    } finally {
      store.close();
    }
  });
});
