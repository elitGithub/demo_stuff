import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { after, describe, it } from 'node:test';
import { ScribeAnswer } from '../src/scribe/ScribeAnswer.mjs';
import { EncounterConfig } from '../src/store/EncounterConfig.mjs';
import { SchemaUpgrades } from '../src/store/SchemaUpgrades.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { CampaignType } from '../src/store/enums/CampaignType.mjs';
import { EncounterNpcPresence } from '../src/store/enums/EncounterNpcPresence.mjs';
import { EntityRefKind } from '../src/store/enums/EntityRefKind.mjs';
import { EntryKind } from '../src/store/enums/EntryKind.mjs';
import { ReasoningEffort } from '../src/store/enums/ReasoningEffort.mjs';
import { SceneStyle } from '../src/store/enums/SceneStyle.mjs';
import { SceneType } from '../src/store/enums/SceneType.mjs';
import { SpeakerType } from '../src/store/enums/SpeakerType.mjs';
import { TurnMode } from '../src/store/enums/TurnMode.mjs';
import { TurnRole } from '../src/store/enums/TurnRole.mjs';

const tempDirs = [];

const Fixture = Object.freeze({
  MemoryDb: ':memory:',
  ExpectedSchemaLatest: 31,
  Zero: 0,
  One: 1,
  LargeGroupSizeMax: 3000,
  MidGroupSize: 50,
  MidGroupSizeBelow: 49,
  UnsafeGroupSize: Number.MAX_SAFE_INTEGER + 1,
  WizardRowanBond: 'Trusts Rowan with the ledger.',
  TempPrefix: 'worlds-solo-store-test-',
  V1DbName: 'v1-legacy.sqlite',
  Timestamp: '2026-11-30T10:00:00.000Z',
  LaterTimestamp: '2026-11-30T11:00:00.000Z',
  LegacyCampaignId: 'camp-v1-legacy',
  LegacyTurnId: 'turn-v1-legacy',
  LegacyBeatId: 'beat-v1-legacy',
  NarratorName: 'Narrator',
  InvalidEnumValues: Object.freeze(['invalid', 'toString', '__proto__', null, 42]),
  InvalidNpcHandles: Object.freeze(['Orc 1', ' orc-1 ', 'orc_1', 'ORC-1']),
  BogusCharacterId: 'char-nonexistent',
  WeightedSample: Object.freeze({
    species: Object.freeze([
      Object.freeze({ label: 'Elf', weight: 70 }),
      Object.freeze({ label: 'Human', weight: 30 }),
    ]),
    genders: Object.freeze([
      Object.freeze({ label: 'Female', weight: 90 }),
      Object.freeze({ label: 'Male', weight: 10 }),
    ]),
    ageBrackets: Object.freeze([
      Object.freeze({ label: 'Young adult', weight: 50 }),
      Object.freeze({ label: 'Adult', weight: 50 }),
    ]),
    stances: Object.freeze([
      Object.freeze({ label: 'friendly', weight: 60 }),
      Object.freeze({ label: 'enemy', weight: 40 }),
    ]),
    groupSizeMin: 2,
    groupSizeMax: 4,
    regionNotes: 'Border keep along the salt road.',
    forcedRelation: '',
    encounterTable: EncounterConfig.defaultEncounterTable(),
  }),
  ForcedRelationWary: 'Wary / guarded',
  ForcedRelationAstralChar: '𝒜',
  EmptyText: '',
  BlankSpaces: '   ',
  OpeningNpcGrok: Object.freeze({
    handle: 'Orc-1',
    name: 'Grok',
    species: 'Orc',
    gender: 'Male',
    age: 'Mid-30s',
    appearance: 'Scarred jaw and iron pauldron.',
    role: 'Mercenary',
    demeanor: 'Hostile',
    status: 'Blocking the bridge',
  }),
  OpeningNpcUnnamed: Object.freeze({
    handle: 'orc-1',
    species: 'Orc',
    appearance: 'Iron pike and battered shield.',
  }),
  WizardPlayerSlug: 'frost',
  WizardPlayerName: 'Frost',
  WizardPlayerAlias: 'Ranger Frost',
  WizardCastSlug: 'elara',
  WizardCastName: 'Elara',
  WizardCastAlias: 'Red Hawk',
  WizardNpcHandleOne: 'orc-1',
  WizardNpcHandleTwo: 'orc-1-2',
  WizardWalkOnStranger: 'Stranger',
  WizardAmbiguousAlias: 'Shadow',
  WizardMutatedStatus: 'Mutated during turn',
  WizardOpeningIntroA: 'Narrator intro.',
  WizardOpeningIntroB: 'Other intro.',
  WizardOpeningTurnLine: 'Line.',
  EmptySceneState: Object.freeze({
    sceneNumber: 1,
    day: 1,
    timeLabel: 'Morning',
    location: 'North Gate',
    sceneType: SceneType.Public,
    presentIds: Object.freeze([]),
    remoteIds: Object.freeze([]),
    offscreenNotes: Object.freeze({}),
    activeWalkOns: Object.freeze([]),
    style: SceneStyle.None,
    pinnedStyle: null,
  }),
  LegacyV1SchemaSql: `
    CREATE TABLE settings (key TEXT PRIMARY KEY, value_json TEXT NOT NULL);
    CREATE TABLE sync_meta (id INTEGER PRIMARY KEY CHECK (id = 1), local_change_seq INTEGER NOT NULL DEFAULT 0);
    INSERT INTO sync_meta (id, local_change_seq) VALUES (1, 0);
    CREATE TABLE campaigns (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      premise TEXT NOT NULL DEFAULT '',
      style_notes TEXT NOT NULL DEFAULT '',
      player_character_id TEXT,
      scene_state_json TEXT NOT NULL,
      encounter_public_odds INTEGER NOT NULL DEFAULT 8,
      encounter_private_odds INTEGER NOT NULL DEFAULT 30,
      scribe_interval INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE characters (
      id TEXT PRIMARY KEY,
      campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
      slug TEXT NOT NULL,
      scribe_subject_id TEXT,
      name TEXT NOT NULL,
      aliases_json TEXT NOT NULL DEFAULT '[]',
      is_player INTEGER NOT NULL DEFAULT 0,
      tier TEXT NOT NULL,
      model_override TEXT,
      persona TEXT NOT NULL DEFAULT '',
      voice_notes TEXT NOT NULL DEFAULT '',
      card_json TEXT NOT NULL DEFAULT '{}',
      avatar_token TEXT NOT NULL,
      avatar_initials TEXT NOT NULL,
      archived INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE (campaign_id, slug)
    );
    CREATE TABLE turns (
      id TEXT PRIMARY KEY,
      campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
      seq INTEGER NOT NULL,
      role TEXT NOT NULL,
      mode TEXT NOT NULL,
      raw_text TEXT NOT NULL,
      ooc_nudge TEXT,
      scene_number INTEGER NOT NULL,
      witness_ids_json TEXT NOT NULL DEFAULT '[]',
      scene_state_before_json TEXT,
      scene_state_after_json TEXT,
      director_plan_json TEXT,
      truncated INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      UNIQUE (campaign_id, seq)
    );
    CREATE TABLE beats (
      id TEXT PRIMARY KEY,
      turn_id TEXT NOT NULL REFERENCES turns(id) ON DELETE CASCADE,
      seq INTEGER NOT NULL,
      speaker_type TEXT NOT NULL,
      character_id TEXT,
      speaker_name TEXT NOT NULL,
      text TEXT NOT NULL,
      witness_ids_json TEXT NOT NULL DEFAULT '[]',
      mind_packet_json TEXT,
      UNIQUE (turn_id, seq)
    );
    CREATE TABLE spend_log (
      id TEXT PRIMARY KEY,
      campaign_id TEXT,
      turn_id TEXT,
      stage TEXT NOT NULL,
      model TEXT NOT NULL,
      prompt_chars INTEGER,
      prompt_tokens INTEGER NOT NULL DEFAULT 0,
      completion_tokens INTEGER NOT NULL DEFAULT 0,
      cost_usd REAL,
      created_at TEXT NOT NULL
    );
    PRAGMA user_version = 1;
  `,
});

/**
 * @returns {string}
 * @throws {Error}
 */
function createLegacyV1Database() {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), Fixture.TempPrefix));
  tempDirs.push(tempDir);
  const dbPath = path.join(tempDir, Fixture.V1DbName);
  const rawDb = new DatabaseSync(dbPath);
  try {
    rawDb.exec(Fixture.LegacyV1SchemaSql);
    const sceneJson = JSON.stringify(Fixture.EmptySceneState);
    rawDb.prepare(
      `INSERT INTO campaigns (id, title, premise, scene_state_json, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    ).run(
      Fixture.LegacyCampaignId,
      'Legacy Ensemble',
      'Pre-v2 campaign premise.',
      sceneJson,
      Fixture.Timestamp,
      Fixture.Timestamp,
    );
    rawDb.prepare(
      `INSERT INTO turns (
         id, campaign_id, seq, role, mode, raw_text, scene_number,
         witness_ids_json, scene_state_before_json, scene_state_after_json, created_at
       ) VALUES (?, ?, 1, ?, ?, ?, 1, '[]', ?, ?, ?)`,
    ).run(
      Fixture.LegacyTurnId,
      Fixture.LegacyCampaignId,
      TurnRole.Assistant,
      TurnMode.Narrator,
      'Rain hits the stone.',
      sceneJson,
      sceneJson,
      Fixture.Timestamp,
    );
    rawDb.prepare(
      `INSERT INTO beats (id, turn_id, seq, speaker_type, character_id, speaker_name, text, witness_ids_json)
       VALUES (?, ?, 1, ?, NULL, ?, ?, '[]')`,
    ).run(
      Fixture.LegacyBeatId,
      Fixture.LegacyTurnId,
      SpeakerType.Narrator,
      Fixture.NarratorName,
      'Rain hits the stone.',
    );
  } finally {
    rawDb.close();
  }
  return dbPath;
}

/**
 * @param {string} dbPath
 * @returns {number}
 * @throws {Error}
 */
function readUserVersion(dbPath) {
  const rawDb = new DatabaseSync(dbPath);
  try {
    return Number(rawDb.prepare('PRAGMA user_version').get().user_version);
  } finally {
    rawDb.close();
  }
}

/**
 * @param {number} sceneNumber
 * @param {string} location
 * @param {Array<string>} [presentIds]
 * @returns {object}
 */
function makeSceneState(sceneNumber, location, presentIds = []) {
  return {
    sceneNumber,
    day: 1,
    timeLabel: 'Dusk',
    location,
    sceneType: SceneType.Public,
    presentIds,
    remoteIds: [],
    offscreenNotes: {},
    activeWalkOns: [],
    style: SceneStyle.None,
    pinnedStyle: null,
  };
}

after(() => {
  for (const tempDir of tempDirs) {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

describe('CampaignType enum', () => {
  it('freezes values, labels Ensemble and Solo, and rejects invalid inputs', () => {
    assert.equal(Object.isFrozen(CampaignType), true);
    assert.equal(Object.isFrozen(CampaignType.AllValues), true);
    assert.deepEqual([...CampaignType.AllValues], [CampaignType.Ensemble, CampaignType.Solo]);
    assert.equal(CampaignType.label(CampaignType.Ensemble), 'Ensemble');
    assert.equal(CampaignType.label(CampaignType.Solo), 'Solo');
    for (const invalidValue of Fixture.InvalidEnumValues) {
      assert.throws(() => CampaignType.label(invalidValue), RangeError);
    }
  });
});

describe('EncounterConfig validation and serialization', () => {
  it('normalizes empty, valid objects, and JSON strings into frozen instances', () => {
    const emptyConfig = EncounterConfig.empty();
    assert.equal(Object.isFrozen(emptyConfig), true);
    assert.equal(Object.isFrozen(emptyConfig.species), true);
    assert.deepEqual(emptyConfig.toObject(), {
      species: [],
      genders: [],
      ageBrackets: [],
      stances: [],
      groupSizeMin: 1,
      groupSizeMax: 3,
      regionNotes: '',
      forcedRelation: '',
      encounterTable: EncounterConfig.defaultEncounterTable(),
    });
    assert.deepEqual(EncounterConfig.fromJson('').toObject(), emptyConfig.toObject());
    assert.deepEqual(EncounterConfig.fromJson('{}').toObject(), emptyConfig.toObject());

    const config = EncounterConfig.fromObject({
      species: [{ label: '  Elf  ', weight: 70 }, { label: 'Human', weight: 30 }],
      genders: [{ label: 'Female', weight: 90 }, { label: 'Male', weight: 10 }],
      ageBrackets: [{ label: 'Adult', weight: 100 }],
      stances: [{ label: 'friendly', weight: 60 }, { label: 'enemy', weight: 40 }],
      groupSizeMin: 2,
      groupSizeMax: 4,
      regionNotes: '  Border keep along the salt road.  ',
      forcedRelation: `  ${Fixture.ForcedRelationWary}  `,
    });
    assert.equal(EncounterConfig.fromObject(config), config);
    assert.deepEqual(EncounterConfig.fromJson(config.toJson()).toObject(), config.toObject());
    assert.equal(config.species[0].label, 'Elf');
    assert.equal(config.regionNotes, 'Border keep along the salt road.');
    assert.equal(config.forcedRelation, Fixture.ForcedRelationWary);

    assert.equal(EncounterConfig.Settings.MaxForcedRelationLength, 200);
    assert.equal(Object.isFrozen(EncounterConfig.Settings.ForcedRelationPresets), true);
    assert.equal(EncounterConfig.Settings.ForcedRelationPresets.length, 4);
    for (const preset of EncounterConfig.Settings.ForcedRelationPresets) {
      assert.equal(EncounterConfig.fromObject({ forcedRelation: preset }).forcedRelation, preset);
    }

    assert.equal(EncounterConfig.fromObject({ forcedRelation: Fixture.BlankSpaces }).forcedRelation, Fixture.EmptyText);
    const maxAstralForced = Fixture.ForcedRelationAstralChar.repeat(EncounterConfig.Settings.MaxForcedRelationLength);
    assert.equal(EncounterConfig.fromObject({ forcedRelation: maxAstralForced }).forcedRelation, maxAstralForced);
  });

  it('rejects fromObject and the constructor called without an argument instead of defaulting to empty', () => {
    assert.throws(() => EncounterConfig.fromObject(), TypeError);
    assert.throws(() => new EncounterConfig(), TypeError);
  });

  it('rejects non-plain objects, bad weights, duplicates, tag/control chars, and out-of-range bounds', () => {
    assert.throws(() => EncounterConfig.fromObject(null), TypeError);
    assert.throws(() => EncounterConfig.fromObject([]), TypeError);
    assert.throws(() => EncounterConfig.fromObject(new Date()), TypeError);
    assert.throws(() => EncounterConfig.fromObject({ unknownField: 1 }), RangeError);
    assert.throws(() => EncounterConfig.fromObject({ species: 'Elf' }), TypeError);
    assert.throws(() => EncounterConfig.fromObject({ species: ['Elf'] }), TypeError);
    assert.throws(
      () => EncounterConfig.fromObject({ species: [{ label: 'Elf', weight: 10, extra: true }] }),
      RangeError,
    );

    assert.throws(
      () => EncounterConfig.fromObject({ species: [{ label: 'Elf', weight: 10 }, { label: 'elf', weight: 20 }] }),
      RangeError,
    );
    assert.throws(() => EncounterConfig.fromObject({ species: [{ label: '   ', weight: 10 }] }), RangeError);
    assert.throws(
      () => EncounterConfig.fromObject({
        species: [{ label: 'A'.repeat(EncounterConfig.Settings.MaxLabelLength + 1), weight: 10 }],
      }),
      RangeError,
    );
    assert.throws(() => EncounterConfig.fromObject({ species: [{ label: 'Elf<tag>', weight: 10 }] }), RangeError);
    assert.throws(() => EncounterConfig.fromObject({ species: [{ label: 'Elf>1', weight: 10 }] }), RangeError);
    assert.throws(() => EncounterConfig.fromObject({ species: [{ label: 'Elf\nScout', weight: 10 }] }), RangeError);
    assert.throws(() => EncounterConfig.fromObject({ species: [{ label: 'Elf\x00', weight: 10 }] }), RangeError);

    for (const badWeight of [0, -1, EncounterConfig.Settings.MaxWeight + 1, 1.5, '10', Number.NaN, null]) {
      assert.throws(
        () => EncounterConfig.fromObject({ species: [{ label: 'Elf', weight: badWeight }] }),
        RangeError,
      );
    }

    const tooManyEntries = Array.from(
      { length: EncounterConfig.Settings.MaxWeightedEntries + 1 },
      (unusedValue, entryIndex) => ({
        label: `Species ${entryIndex + 1}`,
        weight: 10,
      }),
    );
    assert.throws(() => EncounterConfig.fromObject({ species: tooManyEntries }), RangeError);

    const largeRangeConfig = EncounterConfig.fromObject({
      groupSizeMin: Fixture.One,
      groupSizeMax: Fixture.LargeGroupSizeMax,
    });
    assert.equal(largeRangeConfig.groupSizeMin, Fixture.One);
    assert.equal(largeRangeConfig.groupSizeMax, Fixture.LargeGroupSizeMax);

    const equalLargeConfig = EncounterConfig.fromObject({
      groupSizeMin: Fixture.MidGroupSize,
      groupSizeMax: Fixture.MidGroupSize,
    });
    assert.equal(equalLargeConfig.groupSizeMin, Fixture.MidGroupSize);
    assert.equal(equalLargeConfig.groupSizeMax, Fixture.MidGroupSize);

    assert.throws(() => EncounterConfig.fromObject({ groupSizeMin: Fixture.Zero, groupSizeMax: Fixture.MidGroupSize }), RangeError);
    assert.throws(
      () => EncounterConfig.fromObject({
        groupSizeMin: Fixture.MidGroupSize,
        groupSizeMax: Fixture.MidGroupSizeBelow,
      }),
      RangeError,
    );
    assert.throws(
      () => EncounterConfig.fromObject({
        groupSizeMin: Fixture.One,
        groupSizeMax: Fixture.UnsafeGroupSize,
      }),
      RangeError,
    );
    assert.throws(
      () => EncounterConfig.fromObject({
        groupSizeMin: Fixture.UnsafeGroupSize,
        groupSizeMax: Fixture.UnsafeGroupSize,
      }),
      RangeError,
    );
    assert.throws(() => EncounterConfig.fromObject({ groupSizeMin: 1.5, groupSizeMax: 3 }), RangeError);

    assert.throws(() => EncounterConfig.fromObject({ regionNotes: 123 }), TypeError);
    assert.throws(
      () => EncounterConfig.fromObject({ regionNotes: 'X'.repeat(EncounterConfig.Settings.MaxRegionNotesLength + 1) }),
      RangeError,
    );
    assert.throws(() => EncounterConfig.fromObject({ regionNotes: 'Bad <script>' }), RangeError);
    assert.throws(() => EncounterConfig.fromObject({ regionNotes: 'Line1\nLine2' }), RangeError);

    assert.throws(() => EncounterConfig.fromObject({ forcedRelation: 123 }), TypeError);
    assert.throws(() => EncounterConfig.fromObject({ forcedRelation: null }), TypeError);
    assert.throws(
      () => EncounterConfig.fromObject({
        forcedRelation: Fixture.ForcedRelationAstralChar.repeat(EncounterConfig.Settings.MaxForcedRelationLength + 1),
      }),
      RangeError,
    );
    assert.throws(() => EncounterConfig.fromObject({ forcedRelation: 'Hostile <tag>' }), RangeError);
    assert.throws(() => EncounterConfig.fromObject({ forcedRelation: 'Hostile > player' }), RangeError);
    assert.throws(() => EncounterConfig.fromObject({ forcedRelation: 'Line1\nLine2' }), RangeError);
    assert.throws(() => EncounterConfig.fromObject({ forcedRelation: 'Bad\x00null' }), RangeError);
    assert.throws(() => EncounterConfig.fromObject({ forcedRelation: 'Lone \ud800 surrogate' }), RangeError);
  });
});

describe('Schema v1 to v2 upgrade', () => {
  it('upgrades an existing v1 database cleanly, preserves rows, and guards repeated upgrade runs', () => {
    const dbPath = createLegacyV1Database();
    assert.equal(readUserVersion(dbPath), 1);

    const store = new SqliteStore(dbPath);
    try {
      const legacyCampaign = store.getCampaign(Fixture.LegacyCampaignId);
      assert.equal(legacyCampaign.title, 'Legacy Ensemble');
      assert.equal(legacyCampaign.campaignType, CampaignType.Ensemble);
      assert.deepEqual(legacyCampaign.encounterConfig, EncounterConfig.empty().toObject());

      const legacyTurn = store.getTurn(Fixture.LegacyCampaignId, Fixture.LegacyTurnId);
      assert.equal(legacyTurn.encounterNpcsBefore, null);
      assert.equal(store.getLocalChangeSeq(), 0);

      const soloCampaign = store.createCampaign({
        title: 'Solo After Upgrade',
        campaignType: CampaignType.Solo,
        encounterConfig: Fixture.WeightedSample,
      });
      assert.equal(soloCampaign.campaignType, CampaignType.Solo);
      assert.equal(soloCampaign.scribeInterval, 0);
    } finally {
      store.close();
    }

    assert.equal(readUserVersion(dbPath), SchemaUpgrades.Latest);
    assert.equal(SchemaUpgrades.Latest, Fixture.ExpectedSchemaLatest);

    const rawDb = new DatabaseSync(dbPath);
    try {
      rawDb.exec('PRAGMA user_version = 1');
    } finally {
      rawDb.close();
    }

    const reopened = new SqliteStore(dbPath);
    try {
      const legacyAfter = reopened.getCampaign(Fixture.LegacyCampaignId);
      assert.equal(legacyAfter.campaignType, CampaignType.Ensemble);
      const allCampaigns = reopened.listCampaigns({ limit: 10 }).items;
      const soloAfter = allCampaigns.find((item) => item.campaignType === CampaignType.Solo);
      assert.ok(soloAfter !== undefined);
      assert.deepEqual(soloAfter.encounterConfig, Fixture.WeightedSample);
    } finally {
      reopened.close();
    }
    assert.equal(readUserVersion(dbPath), SchemaUpgrades.Latest);
  });
});

describe('Campaign type rules and solo auto-presence', () => {
  it('defaults solo scribeInterval to 0, rejects campaignType changes, and auto-adds solo player to presentIds', () => {
    const store = new SqliteStore(Fixture.MemoryDb);
    try {
      const soloCampaign = store.createCampaign({
        title: 'Solo Road',
        campaignType: CampaignType.Solo,
      });
      assert.equal(soloCampaign.campaignType, CampaignType.Solo);
      assert.equal(soloCampaign.scribeInterval, 0);
      assert.deepEqual(soloCampaign.encounterConfig, EncounterConfig.empty().toObject());

      const explicitIntervalSolo = store.createCampaign({
        title: 'Solo Explicit Interval',
        campaignType: CampaignType.Solo,
        scribeInterval: 3,
      });
      assert.equal(explicitIntervalSolo.scribeInterval, 3);

      assert.throws(
        () => store.updateCampaign(soloCampaign.id, { campaignType: CampaignType.Solo }),
        RangeError,
      );
      assert.throws(
        () => store.updateCampaign(soloCampaign.id, { campaignType: CampaignType.Ensemble }),
        RangeError,
      );
      assert.throws(
        () => store.updateCampaign(soloCampaign.id, { campaignType: undefined }),
        RangeError,
      );

      const seqBeforeConfig = store.getLocalChangeSeq();
      const configured = store.updateCampaign(soloCampaign.id, { encounterConfig: Fixture.WeightedSample });
      assert.deepEqual(configured.encounterConfig, Fixture.WeightedSample);
      assert.equal(store.getLocalChangeSeq(), seqBeforeConfig + 1);

      const hero = store.createCharacter(soloCampaign.id, {
        slug: 'arin',
        name: 'Arin',
        isPlayer: true,
      });
      assert.deepEqual(store.getCampaign(soloCampaign.id).sceneState.presentIds, [hero.id]);

      const secondSolo = store.createCampaign({
        title: 'Second Solo',
        campaignType: CampaignType.Solo,
      });
      const traveler = store.createCharacter(secondSolo.id, {
        slug: 'taren',
        name: 'Taren',
        isPlayer: false,
      });
      assert.deepEqual(store.getCampaign(secondSolo.id).sceneState.presentIds, []);
      store.updateCampaign(secondSolo.id, {
        sceneState: { remoteIds: [traveler.id] },
      });
      const linked = store.updateCampaign(secondSolo.id, { playerCharacterId: traveler.id });
      assert.deepEqual(linked.sceneState.presentIds, [traveler.id]);
      assert.deepEqual(linked.sceneState.remoteIds, []);

      const ensembleCampaign = store.createCampaign({ title: 'Ensemble Cast' });
      assert.equal(ensembleCampaign.campaignType, CampaignType.Ensemble);
      assert.equal(ensembleCampaign.scribeInterval, 1);
      store.createCharacter(ensembleCampaign.id, {
        slug: 'lyra',
        name: 'Lyra',
        isPlayer: true,
      });
      assert.deepEqual(store.getCampaign(ensembleCampaign.id).sceneState.presentIds, []);
    } finally {
      store.close();
    }
  });
});

describe('Glossary CRUD, search escaping, pagination, and cascade', () => {
  it('validates terms and aliases, escapes LIKE wildcards, paginates cleanly, and cascades on campaign delete', () => {
    const store = new SqliteStore(Fixture.MemoryDb);
    try {
      const campaignAlpha = store.createCampaign({ title: 'Alpha', campaignType: CampaignType.Solo });
      const campaignBeta = store.createCampaign({ title: 'Beta', campaignType: CampaignType.Solo });

      const seqStart = store.getLocalChangeSeq();
      const firstEntry = store.createGlossaryEntry(campaignAlpha.id, {
        term: 'The Watcher',
        aliases: ['the watcher', 'Stone Eye', 'stone eye', 'Old Sentinel'],
        definition: 'Ancient tower spirit guarding the northern ford.',
        alwaysActive: false,
      });
      assert.equal(firstEntry.term, 'The Watcher');
      assert.deepEqual(firstEntry.aliases, ['Stone Eye', 'Old Sentinel']);
      assert.equal(firstEntry.alwaysActive, false);
      assert.equal(firstEntry.position, 1);
      assert.equal(store.getLocalChangeSeq(), seqStart + 1);

      assert.throws(
        () => store.createGlossaryEntry(campaignAlpha.id, {
          term: 'the watcher',
          definition: 'Duplicate term should fail.',
        }),
        RangeError,
      );

      const betaSameTerm = store.createGlossaryEntry(campaignBeta.id, {
        term: 'the watcher',
        definition: 'Allowed in another campaign.',
      });
      assert.equal(betaSameTerm.campaignId, campaignBeta.id);

      assert.throws(
        () => store.createGlossaryEntry(campaignAlpha.id, {
          term: 'Bad<Tag>',
          definition: 'No tags.',
        }),
        RangeError,
      );
      assert.throws(
        () => store.createGlossaryEntry(campaignAlpha.id, {
          term: 'Line\nBreak',
          definition: 'No control chars.',
        }),
        RangeError,
      );
      assert.throws(
        () => store.createGlossaryEntry(campaignAlpha.id, {
          term: 'Empty Def',
          definition: '   ',
        }),
        RangeError,
      );
      const tooManyAliases = Array.from({ length: 21 }, (unusedItem, aliasIndex) => `Alias ${aliasIndex + 1}`);
      assert.throws(
        () => store.createGlossaryEntry(campaignAlpha.id, {
          term: 'Many Aliases',
          aliases: tooManyAliases,
          definition: 'Too many aliases.',
        }),
        RangeError,
      );

      const percentEntry = store.createGlossaryEntry(campaignAlpha.id, {
        term: '100% Tithe',
        aliases: ['tax_rate', 'slash\\mark'],
        definition: 'Crown levy of 50% on salt.',
        alwaysActive: true,
      });
      const thirdEntry = store.createGlossaryEntry(campaignAlpha.id, {
        term: 'Salt Road',
        aliases: ['King Highway'],
        definition: 'Trade artery across the steppe.',
        alwaysActive: true,
      });
      const fourthEntry = store.createGlossaryEntry(campaignAlpha.id, {
        term: 'Ash Guild',
        aliases: ['Cinder Folk'],
        definition: 'Smugglers under the pier.',
        alwaysActive: false,
      });

      const pctSearch = store.listGlossaryEntries(campaignAlpha.id, { query: '100%' });
      assert.deepEqual(pctSearch.items.map((entry) => entry.id), [percentEntry.id]);
      assert.equal(pctSearch.total, 1);

      const underscoreSearch = store.listGlossaryEntries(campaignAlpha.id, { query: 'tax_rate' });
      assert.deepEqual(underscoreSearch.items.map((entry) => entry.id), [percentEntry.id]);

      const backslashSearch = store.listGlossaryEntries(campaignAlpha.id, { query: 'slash\\mark' });
      assert.deepEqual(backslashSearch.items.map((entry) => entry.id), [percentEntry.id]);

      const defSearch = store.listGlossaryEntries(campaignAlpha.id, { query: 'SMUGGLERS' });
      assert.deepEqual(defSearch.items.map((entry) => entry.id), [fourthEntry.id]);

      const pageOne = store.listGlossaryEntries(campaignAlpha.id, { limit: 2 });
      assert.equal(pageOne.total, 4);
      assert.deepEqual(pageOne.items.map((entry) => entry.id), [percentEntry.id, thirdEntry.id]);
      assert.ok(pageOne.nextCursor !== null);

      const pageTwo = store.listGlossaryEntries(campaignAlpha.id, { limit: 2, after: pageOne.nextCursor });
      assert.equal(pageTwo.total, 4);
      assert.deepEqual(pageTwo.items.map((entry) => entry.id), [firstEntry.id, fourthEntry.id]);
      assert.equal(pageTwo.nextCursor, null);

      assert.deepEqual(
        store.listAllGlossaryEntries(campaignAlpha.id).map((entry) => entry.id),
        [percentEntry.id, thirdEntry.id, firstEntry.id, fourthEntry.id],
      );

      const updatedFirst = store.updateGlossaryEntry(campaignAlpha.id, firstEntry.id, {
        term: 'Stone Eye',
        alwaysActive: true,
      });
      assert.equal(updatedFirst.term, 'Stone Eye');
      assert.deepEqual(updatedFirst.aliases, ['Old Sentinel']);
      assert.equal(updatedFirst.alwaysActive, true);

      assert.throws(
        () => store.updateGlossaryEntry(campaignAlpha.id, fourthEntry.id, { term: 'salt road' }),
        RangeError,
      );

      assert.equal(store.deleteGlossaryEntry(campaignAlpha.id, fourthEntry.id), true);
      assert.equal(store.deleteGlossaryEntry(campaignAlpha.id, fourthEntry.id), false);
      assert.equal(store.getGlossaryEntry(campaignAlpha.id, fourthEntry.id), null);

      assert.equal(store.deleteCampaign(campaignAlpha.id), true);
      assert.equal(store.listAllGlossaryEntries(campaignAlpha.id).length, 0);
      assert.equal(store.listAllGlossaryEntries(campaignBeta.id).length, 1);
    } finally {
      store.close();
    }
  });
});

describe('Encounter NPC CRUD, handle disambiguation, and turn rollback', () => {
  it('enforces identity fields, normalizes and disambiguates handles, paginates, and bumps change seq', () => {
    const store = new SqliteStore(Fixture.MemoryDb);
    try {
      const campaign = store.createCampaign({
        title: 'Solo Frontier',
        campaignType: CampaignType.Solo,
        sceneState: makeSceneState(2, 'Stone Bridge'),
      });

      assert.throws(
        () => store.createEncounterNpc(campaign.id, { role: 'Guard', demeanor: 'Calm' }),
        RangeError,
      );

      const seqBeforeAdd = store.getLocalChangeSeq();
      const firstOrc = store.createEncounterNpc(campaign.id, {
        handle: 'Orc-1',
        name: 'Grok',
        species: 'Orc',
        gender: 'Male',
        age: 'Mid-30s',
        appearance: 'Scarred jaw and iron pauldron.',
        role: 'Mercenary',
        demeanor: 'Hostile',
        status: 'Blocking the bridge',
      });
      assert.equal(firstOrc.handle, 'orc-1');
      assert.equal(firstOrc.active, true);
      assert.equal(firstOrc.introducedScene, 2);
      assert.equal(firstOrc.introducedTurnSeq, 0);
      assert.equal(firstOrc.leftTurnSeq, null);
      assert.equal(store.getLocalChangeSeq(), seqBeforeAdd + 1);

      const departedOrc = store.updateEncounterNpc(campaign.id, firstOrc.id, { active: false });
      assert.equal(departedOrc.active, false);
      assert.equal(departedOrc.leftTurnSeq, 0);

      const secondOrc = store.createEncounterNpc(campaign.id, {
        handle: 'orc-1',
        species: 'Orc',
      });
      assert.equal(secondOrc.handle, 'orc-1-2');

      const nonAsciiNpc = store.createEncounterNpc(campaign.id, {
        name: '龍王',
      });
      assert.equal(nonAsciiNpc.handle, 'npc');

      const secondNonAsciiNpc = store.createEncounterNpc(campaign.id, {
        name: '白狐',
      });
      assert.equal(secondNonAsciiNpc.handle, 'npc-2');

      const longSeed = 'a'.repeat(SqliteStore.Settings.MaxNpcHandleLength + 7);
      const longOne = store.createEncounterNpc(campaign.id, { handle: longSeed, species: 'Goblin' });
      const longTwo = store.createEncounterNpc(campaign.id, { handle: longSeed, species: 'Goblin' });
      assert.equal(longOne.handle.length, SqliteStore.Settings.MaxNpcHandleLength);
      assert.equal(longTwo.handle.length, SqliteStore.Settings.MaxNpcHandleLength);
      assert.ok(longTwo.handle.endsWith('-2'));

      assert.throws(
        () => store.updateEncounterNpc(campaign.id, secondOrc.id, { name: '', species: '', appearance: '' }),
        RangeError,
      );

      const activeOnly = store.listEncounterNpcs(campaign.id, { active: true, limit: 2 });
      assert.equal(activeOnly.total, 5);
      assert.equal(activeOnly.items.length, 2);
      assert.ok(activeOnly.nextCursor !== null);
      const activePageTwo = store.listEncounterNpcs(campaign.id, {
        active: true,
        limit: 10,
        after: activeOnly.nextCursor,
      });
      assert.equal(activePageTwo.items.length, 3);
      assert.equal(activePageTwo.nextCursor, null);

      const departedOnly = store.listEncounterNpcs(campaign.id, { active: false });
      assert.deepEqual(departedOnly.items.map((item) => item.id), [firstOrc.id]);

      const reactivated = store.updateEncounterNpc(campaign.id, firstOrc.id, {
        active: true,
        status: 'Back on the bridge',
      });
      assert.equal(reactivated.active, true);
      assert.equal(reactivated.leftTurnSeq, null);

      assert.equal(store.deleteEncounterNpc(campaign.id, longTwo.id), true);
      assert.equal(store.deleteEncounterNpc(campaign.id, longTwo.id), false);

      for (const badHandle of Fixture.InvalidNpcHandles) {
        assert.throws(
          () => store.replaceEncounterNpcs(campaign.id, [
            {
              ...reactivated,
              handle: badHandle,
            },
          ]),
          RangeError,
        );
      }
    } finally {
      store.close();
    }
  });

  it('restores exact pre-turn encounter NPCs on rollback for solo and leaves NPCs untouched when snapshot is null', () => {
    const store = new SqliteStore(Fixture.MemoryDb);
    try {
      const soloCampaign = store.createCampaign({
        title: 'Solo Rollback',
        campaignType: CampaignType.Solo,
        sceneState: makeSceneState(1, 'Crossroads'),
      });
      const initialNpc = store.createEncounterNpc(soloCampaign.id, {
        handle: 'scout-1',
        name: 'Talia',
        species: 'Elf',
        gender: 'Female',
        appearance: 'Silver braid and yew bow.',
      });
      const preSnapshot = store.listAllEncounterNpcs(soloCampaign.id);

      const addedNpc = {
        id: 'npc-turn-2-added',
        handle: 'bandit-1',
        name: 'Krag',
        species: 'Orc',
        gender: 'Male',
        age: '30s',
        appearance: 'Notched axe.',
        role: 'Raider',
        demeanor: 'Hostile',
        status: 'Charging',
        active: true,
        introducedScene: 1,
        introducedTurnSeq: 2,
        leftTurnSeq: null,
        createdAt: Fixture.LaterTimestamp,
        updatedAt: Fixture.LaterTimestamp,
      };
      const modifiedInitial = {
        ...preSnapshot[0],
        presence: EncounterNpcPresence.Departed,
        active: false,
        leftTurnSeq: 2,
        updatedAt: Fixture.LaterTimestamp,
      };

      const nextState = makeSceneState(1, 'Crossroads');
      const pair = store.commitTurnPair({
        campaignId: soloCampaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: 'I step forward.' },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: null,
          speakerName: 'Traveler',
          text: 'I step forward.',
        },
        assistantTurn: { mode: TurnMode.Normal, rawText: 'Krag steps out.' },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: Fixture.NarratorName,
            text: 'Krag steps out.',
          },
        ],
        nextSceneState: nextState,
        encounterNpcsBefore: preSnapshot,
        nextEncounterNpcs: [modifiedInitial, addedNpc],
      });

      assert.equal(pair.userTurn.encounterNpcsBefore.length, 1);
      assert.equal(pair.userTurn.encounterNpcsBefore[0].id, initialNpc.id);
      assert.equal(store.listAllEncounterNpcs(soloCampaign.id).length, 2);

      const deletedAssistant = store.deleteLastAssistantTurn(soloCampaign.id);
      assert.equal(deletedAssistant.restoredEncounterNpcs.length, 1);
      assert.equal(deletedAssistant.restoredEncounterNpcs[0].id, initialNpc.id);
      assert.equal(deletedAssistant.restoredEncounterNpcs[0].createdAt, initialNpc.createdAt);
      assert.equal(deletedAssistant.restoredEncounterNpcs[0].updatedAt, initialNpc.updatedAt);
      assert.equal(deletedAssistant.restoredEncounterNpcs[0].active, true);

      const regeneratedAssistant = store.commitAssistantTurn({
        campaignId: soloCampaign.id,
        userTurnId: pair.userTurn.id,
        assistantTurn: { mode: TurnMode.Normal, rawText: 'Regenerated encounter.' },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: Fixture.NarratorName,
            text: 'Regenerated encounter.',
          },
        ],
        nextSceneState: nextState,
        spendIds: [],
        nextEncounterNpcs: [preSnapshot[0], addedNpc],
      });
      assert.equal(regeneratedAssistant.seq, 2);
      assert.equal(store.listAllEncounterNpcs(soloCampaign.id).length, 2);

      const deletedPair = store.deleteLastTurnPair(soloCampaign.id);
      assert.equal(deletedPair.restoredEncounterNpcs.length, 1);
      assert.equal(deletedPair.restoredEncounterNpcs[0].id, initialNpc.id);
      assert.equal(deletedPair.restoredEncounterNpcs[0].createdAt, initialNpc.createdAt);
      assert.equal(deletedPair.restoredEncounterNpcs[0].updatedAt, initialNpc.updatedAt);
      assert.deepEqual(store.listAllEncounterNpcs(soloCampaign.id), preSnapshot);

      const ensembleCampaign = store.createCampaign({
        title: 'Ensemble No Snapshot',
        campaignType: CampaignType.Ensemble,
        sceneState: makeSceneState(1, 'Tavern'),
      });
      const manualNpc = store.createEncounterNpc(ensembleCampaign.id, {
        handle: 'keeper',
        name: 'Bram',
      });
      store.commitTurnPair({
        campaignId: ensembleCampaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: 'Hello.' },
        userBeat: {
          speakerType: SpeakerType.Narrator,
          characterId: null,
          speakerName: Fixture.NarratorName,
          text: 'Hello.',
        },
        assistantTurn: { mode: TurnMode.Normal, rawText: 'Quiet hall.' },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: Fixture.NarratorName,
            text: 'Quiet hall.',
          },
        ],
        nextSceneState: makeSceneState(1, 'Tavern'),
      });
      const nullRollback = store.deleteLastTurnPair(ensembleCampaign.id);
      assert.equal(nullRollback.restoredEncounterNpcs, null);
      assert.deepEqual(
        store.listAllEncounterNpcs(ensembleCampaign.id).map((item) => item.id),
        [manualNpc.id],
      );
    } finally {
      store.close();
    }
  });
});

describe('createCampaignFromWizard atomicity and validation', () => {
  it('creates a solo campaign with player, encounter config, glossary, and opening Turn #1 atomically', () => {
    const store = new SqliteStore(Fixture.MemoryDb);
    try {
      const result = store.createCampaignFromWizard({
        campaignType: CampaignType.Solo,
        title: 'Ashen Frontier',
        premise: 'A lone courier crosses the borderlands.',
        styleNotes: 'Lean prose and gritty detail.',
        encounterConfig: Fixture.WeightedSample,
        sceneState: {
          location: 'Ashford Gate',
          day: 1,
          timeLabel: 'Dawn',
          sceneType: SceneType.Public,
        },
        player: {
          slug: 'kestrel',
          name: 'Kestrel',
          aliases: ['Kes'],
          card: {
            age: '26',
            hair: 'Dark brown',
            personalitySummary: 'Observant and patient.',
          },
        },
        cast: [],
        glossary: [
          {
            term: 'Salt Compact',
            aliases: ['The Compact'],
            definition: 'Treaty forbidding steel inside waystations.',
            alwaysActive: true,
          },
        ],
        openingMessage: 'Mist clings to the timber palisade of Ashford Gate.',
      });

      assert.equal(result.campaign.campaignType, CampaignType.Solo);
      assert.equal(result.campaign.scribeInterval, 0);
      assert.deepEqual(result.campaign.encounterConfig, Fixture.WeightedSample);
      assert.equal(result.characters.length, 1);
      assert.equal(result.campaign.playerCharacterId, result.characters[0].id);
      assert.deepEqual(result.campaign.sceneState.presentIds, [result.characters[0].id]);
      assert.equal(result.glossaryCount, 1);
      assert.equal(result.encounterNpcCount, 0);
      assert.equal(result.openingTurnCount, 1);
      assert.equal(result.hasOpeningTurn, true);

      const turns = store.listTurns(result.campaign.id, { limit: 10 });
      assert.equal(turns.total, 1);
      const openingTurn = turns.items[0];
      assert.equal(openingTurn.seq, 1);
      assert.equal(openingTurn.role, TurnRole.Assistant);
      assert.equal(openingTurn.mode, TurnMode.Narrator);
      assert.equal(openingTurn.sceneNumber, 1);
      assert.deepEqual(openingTurn.sceneStateBefore, result.campaign.sceneState);
      assert.deepEqual(openingTurn.sceneStateAfter, result.campaign.sceneState);
      assert.deepEqual(openingTurn.encounterNpcsBefore, []);
      assert.equal(openingTurn.beats.length, 1);
      assert.equal(openingTurn.beats[0].speakerType, SpeakerType.Narrator);
      assert.equal(openingTurn.beats[0].speakerName, Fixture.NarratorName);
      assert.deepEqual(openingTurn.beats[0].witnessIds, [result.characters[0].id]);
    } finally {
      store.close();
    }
  });

  it('creates an ensemble campaign with cast lorebook entries and links relationships', () => {
    const store = new SqliteStore(Fixture.MemoryDb);
    try {
      const result = store.createCampaignFromWizard({
        campaignType: CampaignType.Ensemble,
        title: 'Harbor Watch',
        player: {
          slug: 'rowan',
          name: 'Rowan',
        },
        cast: [
          {
            slug: 'mira',
            name: 'Mira',
            present: true,
            lorebookEntries: [
              { kind: EntryKind.Status, text: 'Keeping watch from the upper quay.' },
              { kind: EntryKind.Relationship, about: 'Rowan', text: 'Trusts Rowan with the ledger.' },
            ],
          },
          {
            slug: 'dorn',
            name: 'Dorn',
            present: false,
            lorebookEntries: [],
          },
        ],
        openingMessage: 'Lanterns sway above the slick pier.',
      });

      assert.equal(result.campaign.campaignType, CampaignType.Ensemble);
      assert.equal(result.characters.length, 3);
      const player = result.characters[0];
      const mira = result.characters[1];
      const dorn = result.characters[2];
      assert.deepEqual(result.campaign.sceneState.presentIds, [player.id, mira.id]);
      assert.equal(result.campaign.sceneState.presentIds.includes(dorn.id), false);

      const miraEntries = store.listCardEntries(result.campaign.id, mira.id);
      assert.equal(miraEntries.total, Fixture.One);
      const miraRelations = store.worldState.listRelationships(result.campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: mira.id,
      }).relationships;
      assert.equal(miraRelations.length, Fixture.One);
      assert.equal(miraRelations[Fixture.Zero].toKind, EntityRefKind.Character);
      assert.equal(miraRelations[Fixture.Zero].toRef, player.id);
      assert.equal(miraRelations[Fixture.Zero].bond, Fixture.WizardRowanBond);

      const openingTurn = store.listTurns(result.campaign.id, { limit: 10 }).items[0];
      assert.equal(openingTurn.encounterNpcsBefore, null);
    } finally {
      store.close();
    }
  });

  it('rolls back completely when lorebook, glossary, reserved narrator, slug, or card rules fail', () => {
    const store = new SqliteStore(Fixture.MemoryDb);
    try {
      const initialSeq = store.getLocalChangeSeq();

      assert.throws(
        () => store.createCampaignFromWizard({
          campaignType: CampaignType.Ensemble,
          title: 'Bad Lorebook',
          player: { slug: 'hero', name: 'Hero' },
          cast: [
            {
              slug: 'mira',
              name: 'Mira',
              lorebookEntries: [
                { kind: EntryKind.Trait, text: 'Invalid <tag> in lorebook.' },
              ],
            },
          ],
          glossary: [{ term: 'Valid Term', definition: 'Valid definition.' }],
          openingMessage: 'Should roll back.',
        }),
        RangeError,
      );

      assert.throws(
        () => store.createCampaignFromWizard({
          campaignType: CampaignType.Solo,
          title: 'Duplicate Glossary',
          player: { slug: 'hero', name: 'Hero' },
          glossary: [
            { term: 'Iron Law', definition: 'First.' },
            { term: 'iron law', definition: 'Duplicate.' },
          ],
          openingMessage: 'Should roll back.',
        }),
        RangeError,
      );

      assert.throws(
        () => store.createCampaignFromWizard({
          campaignType: CampaignType.Solo,
          title: 'Reserved Narrator Slug',
          player: { slug: ScribeAnswer.Settings.NarratorName, name: 'Hero' },
        }),
        RangeError,
      );

      assert.throws(
        () => store.createCampaignFromWizard({
          campaignType: CampaignType.Solo,
          title: 'Reserved Narrator Name',
          player: { slug: 'hero', name: 'The Narrator' },
        }),
        RangeError,
      );

      assert.throws(
        () => store.createCampaignFromWizard({
          campaignType: CampaignType.Ensemble,
          title: 'Duplicate Slug Across Player And Cast',
          player: { slug: 'same-slug', name: 'Hero' },
          cast: [{ slug: 'same-slug', name: 'Rival' }],
        }),
        RangeError,
      );

      assert.throws(
        () => store.createCampaignFromWizard({
          campaignType: CampaignType.Solo,
          title: 'Name Too Long',
          player: { slug: 'hero', name: 'A'.repeat(ScribeAnswer.Settings.MaxLabel + 1) },
        }),
        RangeError,
      );

      assert.throws(
        () => store.createCampaignFromWizard({
          campaignType: CampaignType.Solo,
          title: 'Filed Fact Ids Rejected',
          player: { slug: 'hero', name: 'Hero', card: { filedFactIds: { hair: 'F1' } } },
        }),
        RangeError,
      );

      assert.throws(
        () => store.createCampaignFromWizard({
          campaignType: CampaignType.Solo,
          title: 'Non-empty Present Ids Rejected',
          sceneState: { presentIds: [Fixture.BogusCharacterId] },
        }),
        RangeError,
      );

      assert.throws(
        () => store.createCampaignFromWizard({
          campaignType: CampaignType.Solo,
          title: 'Non-empty Remote Ids Rejected',
          sceneState: { remoteIds: [Fixture.BogusCharacterId] },
        }),
        RangeError,
      );

      assert.equal(store.listCampaigns({ limit: 50 }).total, 0);
      assert.equal(store.getLocalChangeSeq(), initialSeq);
    } finally {
      store.close();
    }
  });

  it('seeds solo openingEncounterNpcs with disambiguated handles and multi-turn openingTurns, and restores NPCs on deleteLastTurnPair', () => {
    const store = new SqliteStore(Fixture.MemoryDb);
    try {
      const zeroTurnWithNpcs = store.createCampaignFromWizard({
        campaignType: CampaignType.Solo,
        title: 'Npcs Without Opening Turns',
        player: { slug: Fixture.WizardPlayerSlug, name: Fixture.WizardPlayerName },
        openingEncounterNpcs: [Fixture.OpeningNpcGrok, Fixture.OpeningNpcUnnamed],
      });
      assert.equal(zeroTurnWithNpcs.encounterNpcCount, 2);
      assert.equal(zeroTurnWithNpcs.openingTurnCount, 0);
      assert.equal(zeroTurnWithNpcs.hasOpeningTurn, false);
      const zeroTurnNpcs = store.listAllEncounterNpcs(zeroTurnWithNpcs.campaign.id);
      assert.equal(zeroTurnNpcs.length, 2);
      assert.deepEqual(
        zeroTurnNpcs.map((npc) => npc.handle).sort(),
        [Fixture.WizardNpcHandleOne, Fixture.WizardNpcHandleTwo],
      );
      assert.equal(zeroTurnNpcs.every((npc) => npc.introducedTurnSeq === 0 && npc.active === true), true);

      const seeded = store.createCampaignFromWizard({
        campaignType: CampaignType.Solo,
        title: 'Seeded Multi-Turn Solo',
        player: {
          slug: Fixture.WizardPlayerSlug,
          name: Fixture.WizardPlayerName,
          aliases: [Fixture.WizardPlayerAlias],
        },
        cast: [
          {
            slug: Fixture.WizardCastSlug,
            name: Fixture.WizardCastName,
            aliases: [Fixture.WizardCastAlias],
            present: true,
          },
        ],
        openingEncounterNpcs: [Fixture.OpeningNpcGrok, Fixture.OpeningNpcUnnamed],
        openingTurns: [
          {
            role: TurnRole.Assistant,
            text: `@: Fog curls under the arch.\n@${Fixture.WizardNpcHandleOne}: Halt right there.`,
          },
          {
            role: TurnRole.User,
            text: `@${Fixture.WizardPlayerAlias}: Easy now.\n@${Fixture.WizardCastAlias}: We come to trade.\n@${Fixture.WizardWalkOnStranger}: Watch from the ditch.`,
          },
          {
            role: TurnRole.Assistant,
            text: `@${Fixture.WizardNpcHandleTwo}: Lower your pack.\n@${Fixture.NarratorName}: Rain patters on iron.`,
          },
        ],
      });

      assert.equal(seeded.encounterNpcCount, 2);
      assert.equal(seeded.openingTurnCount, 3);
      assert.equal(seeded.hasOpeningTurn, true);

      const player = seeded.characters[0];
      const elara = seeded.characters[1];
      assert.deepEqual(seeded.campaign.sceneState.presentIds, [player.id, elara.id]);

      const seededNpcs = store.listAllEncounterNpcs(seeded.campaign.id);
      assert.equal(seededNpcs.length, 2);
      assert.equal(seededNpcs.every((npc) => npc.introducedTurnSeq === 1 && npc.introducedScene === 1), true);

      const turnsPage = store.listTurns(seeded.campaign.id, { limit: 10 });
      assert.equal(turnsPage.total, 3);
      const [turnThree, turnTwo, turnOne] = turnsPage.items;

      assert.equal(turnOne.seq, 1);
      assert.equal(turnOne.role, TurnRole.Assistant);
      assert.equal(turnOne.mode, TurnMode.Narrator);
      assert.deepEqual(turnOne.encounterNpcsBefore, []);
      assert.equal(turnOne.beats.length, 2);
      assert.equal(turnOne.beats[0].speakerType, SpeakerType.Narrator);
      assert.equal(turnOne.beats[0].characterId, null);
      assert.deepEqual(turnOne.beats[0].witnessIds, [player.id, elara.id]);
      assert.equal(turnOne.beats[1].speakerType, SpeakerType.Character);
      assert.equal(turnOne.beats[1].characterId, null);
      assert.equal(turnOne.beats[1].speakerName, Fixture.OpeningNpcGrok.name);

      assert.equal(turnTwo.seq, 2);
      assert.equal(turnTwo.role, TurnRole.User);
      assert.equal(turnTwo.mode, TurnMode.Normal);
      assert.deepEqual(turnTwo.encounterNpcsBefore, seededNpcs);
      assert.equal(turnTwo.beats.length, 3);
      assert.equal(turnTwo.beats[0].speakerType, SpeakerType.Player);
      assert.equal(turnTwo.beats[0].characterId, player.id);
      assert.equal(turnTwo.beats[0].speakerName, player.name);
      assert.equal(turnTwo.beats[1].speakerType, SpeakerType.Character);
      assert.equal(turnTwo.beats[1].characterId, elara.id);
      assert.equal(turnTwo.beats[1].speakerName, elara.name);
      assert.equal(turnTwo.beats[2].speakerType, SpeakerType.Character);
      assert.equal(turnTwo.beats[2].characterId, null);
      assert.equal(turnTwo.beats[2].speakerName, Fixture.WizardWalkOnStranger);
      assert.equal(turnTwo.beats.every((beat) => beat.witnessIds.length === 2), true);

      assert.equal(turnThree.seq, 3);
      assert.equal(turnThree.role, TurnRole.Assistant);
      assert.equal(turnThree.mode, TurnMode.Narrator);
      assert.equal(turnThree.encounterNpcsBefore, null);
      assert.equal(turnThree.beats[0].speakerName, Fixture.WizardNpcHandleTwo);
      assert.equal(turnThree.beats[1].speakerType, SpeakerType.Narrator);

      store.updateEncounterNpc(seeded.campaign.id, seededNpcs[0].id, {
        active: false,
        status: Fixture.WizardMutatedStatus,
      });
      const rolledBack = store.deleteLastTurnPair(seeded.campaign.id);
      assert.notEqual(rolledBack, null);
      assert.deepEqual(rolledBack.deletedSeqs, [2, 3]);
      assert.deepEqual(rolledBack.restoredEncounterNpcs, seededNpcs);
      assert.deepEqual(store.listAllEncounterNpcs(seeded.campaign.id), seededNpcs);
    } finally {
      store.close();
    }
  });

  it('rejects conflicting openingMessage + openingTurns and invalid multi-turn payloads atomically', () => {
    const store = new SqliteStore(Fixture.MemoryDb);
    try {
      const initialSeq = store.getLocalChangeSeq();

      assert.throws(
        () => store.createCampaignFromWizard({
          campaignType: CampaignType.Solo,
          title: 'Both Openings',
          openingMessage: Fixture.WizardOpeningIntroA,
          openingTurns: [{ role: TurnRole.Assistant, text: Fixture.WizardOpeningIntroB }],
        }),
        RangeError,
      );

      assert.throws(
        () => store.createCampaignFromWizard({
          campaignType: CampaignType.Solo,
          title: 'Empty Opening Turn Beats',
          player: { slug: Fixture.WizardPlayerSlug, name: Fixture.WizardPlayerName },
          openingEncounterNpcs: [Fixture.OpeningNpcGrok],
          openingTurns: [{ role: TurnRole.User, text: `@${Fixture.WizardPlayerName}:   ` }],
        }),
        RangeError,
      );

      assert.throws(
        () => store.createCampaignFromWizard({
          campaignType: CampaignType.Solo,
          title: 'Ambiguous Opening Speaker',
          player: {
            slug: Fixture.WizardPlayerSlug,
            name: Fixture.WizardPlayerName,
            aliases: [Fixture.WizardAmbiguousAlias],
          },
          cast: [
            {
              slug: Fixture.WizardCastSlug,
              name: Fixture.WizardCastName,
              aliases: [Fixture.WizardAmbiguousAlias],
            },
          ],
          openingEncounterNpcs: [Fixture.OpeningNpcGrok],
          openingTurns: [{ role: TurnRole.User, text: `@${Fixture.WizardAmbiguousAlias}: Hi.` }],
        }),
        RangeError,
      );

      const tooManyTurns = Array.from(
        { length: SqliteStore.Settings.MaxWizardOpeningTurns + 1 },
        () => ({ role: TurnRole.Assistant, text: Fixture.WizardOpeningTurnLine }),
      );
      assert.throws(
        () => store.createCampaignFromWizard({
          campaignType: CampaignType.Solo,
          title: 'Too Many Opening Turns',
          openingTurns: tooManyTurns,
        }),
        RangeError,
      );

      const tooManyNpcs = Array.from(
        { length: SqliteStore.Settings.MaxWizardOpeningNpcs + 1 },
        (unusedValue, npcIndex) => ({ name: `Guard ${npcIndex + 1}` }),
      );
      assert.throws(
        () => store.createCampaignFromWizard({
          campaignType: CampaignType.Solo,
          title: 'Too Many Opening NPCs',
          openingEncounterNpcs: tooManyNpcs,
        }),
        RangeError,
      );

      assert.equal(store.listCampaigns({ limit: 50 }).total, 0);
      assert.equal(store.getLocalChangeSeq(), initialSeq);
    } finally {
      store.close();
    }
  });
});

const SOLO_MODEL_SETTINGS_SUITE = Object.freeze({
  SoloTitleA: 'Solo Frontier A',
  SoloTitleB: 'Solo Frontier B',
  WizardSoloTitle: 'Wizard Solo C',
  GlobalModels: Object.freeze({
    director: 'solo-global/dir',
    composer: 'solo-global/comp',
    main: 'solo-global/main',
    recurring: 'solo-global/rec',
    scribe: 'solo-global/scribe',
    pedant: 'solo-global/pedant',
    muse: 'solo-global/muse',
    bookPass: 'solo-global/book-pass',
    brainRound: 'solo-global/brain',
    proseFallback: '',
    logicFallback: '',
  }),
  SoloAModelOverride: Object.freeze({
    director: 'solo-a/dir',
    composer: 'solo-a/comp',
  }),
  SoloASamplingOverride: Object.freeze({
    director: Object.freeze({
      temperature: 0.25,
      minP: 0.04,
      frequencyPenalty: null,
      presencePenalty: null,
      reasoning: ReasoningEffort.Minimal,
    }),
    composer: Object.freeze({
      temperature: 0.9,
      minP: null,
      frequencyPenalty: 0.2,
      presencePenalty: 0.1,
      reasoning: ReasoningEffort.None,
    }),
  }),
  WizardComposerModel: 'solo-wizard/comp',
  WizardComposerSampling: Object.freeze({
    temperature: 0.88,
    minP: 0.09,
    frequencyPenalty: 0.15,
    presencePenalty: 0.15,
    reasoning: ReasoningEffort.None,
  }),
  BadModelPatch: Object.freeze({ unknownSlot: 'ok/model' }),
  BadSamplingPatch: Object.freeze({ director: Object.freeze({ temperature: 3 }) }),
});

describe('Solo per-campaign models and sampling', () => {
  it('snapshots defaults, supports solo create and wizard overrides, and rejects invalid patches', () => {
    const suite = SOLO_MODEL_SETTINGS_SUITE;
    const store = new SqliteStore(Fixture.MemoryDb);
    try {
      store.updateSettings({ models: suite.GlobalModels });
      const soloA = store.createCampaign({
        title: suite.SoloTitleA,
        campaignType: CampaignType.Solo,
        models: suite.SoloAModelOverride,
        sampling: suite.SoloASamplingOverride,
      });
      const soloB = store.createCampaign({
        title: suite.SoloTitleB,
        campaignType: CampaignType.Solo,
      });
      assert.equal(soloA.models.director, suite.SoloAModelOverride.director);
      assert.equal(soloA.models.composer, suite.SoloAModelOverride.composer);
      assert.equal(soloA.models.scribe, suite.GlobalModels.scribe);
      assert.deepEqual(soloA.sampling.director, suite.SoloASamplingOverride.director);
      assert.deepEqual(soloA.sampling.composer, suite.SoloASamplingOverride.composer);
      assert.deepEqual(soloB.models, suite.GlobalModels);

      const wizardResult = store.createCampaignFromWizard({
        campaignType: CampaignType.Solo,
        title: suite.WizardSoloTitle,
        models: { composer: suite.WizardComposerModel },
        sampling: { composer: suite.WizardComposerSampling },
      });
      assert.equal(wizardResult.campaign.models.composer, suite.WizardComposerModel);
      assert.equal(wizardResult.campaign.models.director, suite.GlobalModels.director);
      assert.deepEqual(wizardResult.campaign.sampling.composer, suite.WizardComposerSampling);

      assert.throws(
        () => store.createCampaignFromWizard({
          campaignType: CampaignType.Solo,
          title: suite.WizardSoloTitle,
          models: suite.BadModelPatch,
        }),
        RangeError,
      );
      assert.throws(
        () => store.updateCampaign(soloB.id, { sampling: suite.BadSamplingPatch }),
        RangeError,
      );
      assert.deepEqual(store.getCampaign(soloB.id).models, suite.GlobalModels);
    } finally {
      store.close();
    }
  });
});

const OPENING_NPC_ACTIVE_SUITE = Object.freeze({
  Title: 'Opening NPC Active Mix',
  RejectedTitle: 'Opening NPC Active Invalid',
  ActiveNpc: Object.freeze({
    handle: 'scout-a',
    name: 'Scout A',
    appearance: 'Leather cloak.',
    active: true,
  }),
  InactiveNpc: Object.freeze({
    handle: 'merchant-b',
    name: 'Merchant B',
    appearance: 'Silk coat.',
    active: false,
  }),
  DefaultNpc: Object.freeze({
    handle: 'guard-c',
    name: 'Guard C',
    appearance: 'Iron spear.',
  }),
  CreateNpcDto: Object.freeze({
    handle: 'walker-d',
    name: 'Walker D',
    appearance: 'Dusty boots.',
  }),
  InvalidActiveValues: Object.freeze(['false', 0, null]),
  Two: 2,
  Three: 3,
  Limit: 50,
});

describe('Wizard openingEncounterNpcs active flag', () => {
  it('persists active: true, active: false, and omitted active on openingEncounterNpcs and rejects non-boolean active', () => {
    const suite = OPENING_NPC_ACTIVE_SUITE;
    const store = new SqliteStore(Fixture.MemoryDb);
    try {
      const created = store.createCampaignFromWizard({
        campaignType: CampaignType.Solo,
        title: suite.Title,
        player: { slug: Fixture.WizardPlayerSlug, name: Fixture.WizardPlayerName },
        openingEncounterNpcs: [suite.ActiveNpc, suite.InactiveNpc, suite.DefaultNpc],
      });

      assert.equal(created.encounterNpcCount, suite.Three);
      const allNpcs = store.listAllEncounterNpcs(created.campaign.id);
      const activeNpcs = store.listEncounterNpcs(created.campaign.id, { active: true }).items;
      assert.equal(allNpcs.length, suite.Three);
      assert.equal(activeNpcs.length, suite.Two);

      const npcByHandle = new Map(allNpcs.map((npc) => [npc.handle, npc]));
      assert.equal(npcByHandle.get(suite.ActiveNpc.handle).active, true);
      assert.equal(npcByHandle.get(suite.InactiveNpc.handle).active, false);
      assert.equal(npcByHandle.get(suite.DefaultNpc.handle).active, true);
      assert.equal(activeNpcs.some((npc) => npc.handle === suite.InactiveNpc.handle), false);

      const createdNpc = store.createEncounterNpc(created.campaign.id, suite.CreateNpcDto);
      assert.equal(createdNpc.active, true);

      const countBeforeInvalid = store.listCampaigns({ limit: suite.Limit }).total;
      for (const badActive of suite.InvalidActiveValues) {
        assert.throws(
          () => store.createCampaignFromWizard({
            campaignType: CampaignType.Solo,
            title: suite.RejectedTitle,
            openingEncounterNpcs: [{ ...suite.DefaultNpc, active: badActive }],
          }),
          TypeError,
        );
      }
      assert.equal(store.listCampaigns({ limit: suite.Limit }).total, countBeforeInvalid);
    } finally {
      store.close();
    }
  });
});
