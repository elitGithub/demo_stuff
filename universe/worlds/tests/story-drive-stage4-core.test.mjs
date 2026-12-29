import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { after, describe, it } from 'node:test';
import { EncounterNpcRoster } from '../src/engine/EncounterNpcRoster.mjs';
import { EncounterRoller } from '../src/engine/EncounterRoller.mjs';
import { RequestBudget } from '../src/engine/RequestBudget.mjs';
import { SchemaUpgrades } from '../src/store/SchemaUpgrades.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { CampaignType } from '../src/store/enums/CampaignType.mjs';
import { SceneStyle } from '../src/store/enums/SceneStyle.mjs';
import { SceneType } from '../src/store/enums/SceneType.mjs';
import { SpeakerType } from '../src/store/enums/SpeakerType.mjs';
import { SpendStage } from '../src/store/enums/SpendStage.mjs';
import { TurnMode } from '../src/store/enums/TurnMode.mjs';
import { TurnRole } from '../src/store/enums/TurnRole.mjs';

const tempDirs = [];

const Fixture = Object.freeze({
  MemoryDb: ':memory:',
  TempPrefix: 'worlds-stage4-core-',
  UpgradeDbName: 'v7-upgrade.sqlite',
  ExpectedLatestVersion: 34,
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  Nine: 9,
  Ten: 10,
  Eighteen: 18,
  MaxNpcNameLength: 80,
  OverNpcNameLength: 100,
  MaxPersonalityLength: 600,
  OverPersonalityLength: 601,
  PromptTokens: 100,
  CompletionTokens: 50,
  CostUsd: 0.01,
  CharWidth: 1,
  BudgetLimit: 4000,
  BudgetReserve: 100,
  Half: 0.5,
  AstralChar: '\u{1D49C}',
  EmptyText: '',
  TimestampOne: '2026-12-10T09:00:00.000Z',
  TimestampTwo: '2026-12-10T09:05:00.000Z',
  TimestampThree: '2026-12-10T09:10:00.000Z',
  DropV8ColumnsSql: `
    ALTER TABLE encounter_npcs DROP COLUMN manner;
    ALTER TABLE encounter_npcs DROP COLUMN wants;
    ALTER TABLE encounter_npcs DROP COLUMN npc_limit;
  `,
  SetVersionSevenSql: 'PRAGMA user_version = 7',
  SetSceneJsonSql: 'UPDATE campaigns SET scene_state_json = ? WHERE id = ?',
  InsertTurnSql: `INSERT INTO turns (
    id, campaign_id, seq, role, mode, raw_text, ooc_nudge, scene_number,
    witness_ids_json, scene_state_before_json, scene_state_after_json,
    encounter_npcs_before_json, director_plan_json, truncated, created_at
  ) VALUES (?, ?, ?, ?, ?, ?, NULL, ?, '[]', NULL, NULL, NULL, NULL, 0, ?)`,
  TableInfoSql: 'PRAGMA table_info(encounter_npcs)',
  ReadUserVersionSql: 'PRAGMA user_version',
  BadJsonText: '{not-valid-json',
  EnsembleTitle: 'Harbor Intrigue',
  DirtyWalkOnTitle: 'Dirty WalkOn Migration',
  MalformedTitle: 'Corrupt State Campaign',
  SoloTitle: 'Salt Road Solo',
  WizardEnsembleTitle: 'Wizard Ensemble Roster',
  WizardSoloTitle: 'Wizard Solo Roster',
  StandaloneTitle: 'Standalone Encounter Chronicle',
  LocationTavern: 'Rusty Anchor Tavern',
  LocationAlley: 'Foggy Alley',
  LocationSquare: 'Market Square',
  TimeMorning: 'Morning',
  TimeNight: 'Night',
  NarratorName: 'Narrator',
  PlayerName: 'Kael',
  PlayerSlug: 'kael',
  OpeningProse: 'Lanterns flicker along the pier.',
  WalkOnBramPadded: '  Innkeeper Bram  ',
  WalkOnBramLower: 'innkeeper bram',
  WalkOnBramTrimmed: 'Innkeeper Bram',
  WalkOnWatchCaptain: 'Watch Captain',
  WalkOnExistingGuard: 'Existing Guard',
  WalkOnBlank: '   ',
  WalkOnOnlyBrackets: '<>',
  WalkOnScript: '<script>Bad</script>',
  WalkOnScriptClean: 'scriptBad/script',
  WalkOnCtrl: 'Ctrl\u0007Name',
  WalkOnCtrlClean: 'Ctrl Name',
  WalkOnLongChar: 'A',
  NonStringWalkOn: 42,
  HandleBram: 'innkeeper-bram',
  HandleExistingGuard: 'existing-guard',
  HandleWatchCaptain: 'watch-captain',
  HandleWatchCaptainTwo: 'watch-captain-2',
  ExistingOtherName: 'Harbor Master',
  SoloNpcName: 'Mara',
  SoloNpcHandle: 'mara',
  NpcManner: 'taps brass ring on the counter before speaking',
  NpcWants: 'extract double docking tax without drawing guards',
  NpcLimit: 'never refuses a sealed guild writ',
  UpdatedManner: 'leans forward and lowers voice to a whisper',
  UpdatedWants: 'trade safe passage for news from the east gate',
  UpdatedLimit: 'will not draw steel inside the sanctuary',
  ForbiddenAngleValue: 'uses <script> gestures',
  ForbiddenControlValue: 'breaks\u0007control',
  DirtyTagValue: 'taps\u0007 <blade> nervously',
  CleanTagValue: 'taps  blade nervously',
  ShortNpcName: 'Bo',
  ShortNpcHandle: 'bo',
  StopWordNpcName: 'The',
  StopWordNpcHandle: 'stranger-the',
  StopWordNpcRole: 'watcher',
  PlayerMentionStopWordName: 'Look at the door.',
  RoleManForHire: 'man for hire',
  HandleManForHire: 'man-for-hire',
  PlayerMentionName: 'I turn to Bo and ask for the key.',
  PlayerMentionHandleWord: 'I nod toward the watch captain across the hall.',
  PlayerMentionRoleWord: 'I approach the dockhand hireling with two silver coins.',
  PlayerStopWordOnly: 'I look for the nearest exit.',
  PlayerUnrelated: 'I study the rain on the windowpane.',
  RoleDockhandHireling: 'dockhand hireling',
  StandaloneProseOne: 'A cloaked courier slips through the side door.',
  StandaloneProseTwo: 'A soaked ferryman hammers on the tavern shutter.',
  StandaloneBeatTwo: 'Water pools around his boots.',
  OocNudgeOne: 'Make the arrival tense but non-violent.',
  OocNudgeTwo: 'Shift to a desperate messenger instead.',
  PairUserText: 'I step outside.',
  PairAssistantText: 'Cold wind sweeps the lane.',
  SpendModel: 'openrouter/test-model',
  ScribeBookJson: '{"entries":[]}',
  NonObjectValues: Object.freeze([null, 'text', 123, Object.freeze([])]),
  NonBooleanValues: Object.freeze(['true', 1, null, undefined]),
  ForcedRelationWary: 'Wary stranger',
  HostileLabelOne: 'Hostile Guard',
  HostileLabelTwo: 'Bandit Ambush',
  FriendlyLabel: 'friendly',
  PublicEnemyExpected: 6,
  CustomSoloPublicHostileOne: 10,
  CustomSoloPublicHostileTwo: 10,
  CustomSoloPublicFriendly: 20,
  CustomSoloPrivateHostileOne: 4,
  CustomSoloPrivateHostileTwo: 4,
  CustomSoloPrivateFriendly: 32,
  CustomSoloWeightTwo: 2,
  CustomSoloWeightFour: 4,
  SoloSweepDivisor: 18,
  CustomSoloSweepDivisor: 40,
  DefaultSoloPrivateEnemyExpected: 2,
  TurnIdFour: 'turn-seq-4',
  ExpectedColumnNames: Object.freeze(['manner', 'wants', 'npc_limit']),
  LegacyNpcId: 'npc-legacy-1',
  NpcTwoId: 'npc-two-1',
  DefaultNpcSpecies: 'Human',
  DefaultNpcGender: 'Female',
  DefaultNpcAge: '30s',
  DefaultNpcAppearance: 'Weathered coat and brass spectacles.',
  DefaultNpcRole: 'harbormaster clerk',
  DefaultNpcDemeanor: 'Guarded',
  DefaultNpcStatus: 'Counting cargo manifests',
  MannerPrefix: 'Manner: ',
  WantsPrefix: 'Wants: ',
  LimitPrefix: 'Limit: ',
  MannerField: 'manner',
  WantsField: 'wants',
  LimitField: 'limit',
  RejectionKind: 'npc_personality',
  RejectionReason: 'npc_personality_blocked',
});

after(() => {
  for (const dirPath of tempDirs) {
    fs.rmSync(dirPath, { recursive: true, force: true });
  }
});

/**
 * @param {string} dbPath
 * @returns {number}
 * @throws {Error}
 */
function readUserVersion(dbPath) {
  const rawDb = new DatabaseSync(dbPath);
  try {
    return Number(rawDb.prepare(Fixture.ReadUserVersionSql).get().user_version);
  } finally {
    rawDb.close();
  }
}

/**
 * @param {string} location
 * @param {number} sceneNumber
 * @param {Array<string>} [presentIds]
 * @returns {{sceneNumber: number, day: number, timeLabel: string, location: string, sceneType: string, presentIds: Array<string>, remoteIds: Array<string>, offscreenNotes: Record<string, string>, style: string, pinnedStyle: null}}
 */
function buildSceneStateWithoutWalkOns(location, sceneNumber, presentIds = []) {
  return {
    sceneNumber,
    day: Fixture.One,
    timeLabel: Fixture.TimeMorning,
    location,
    sceneType: SceneType.Public,
    presentIds,
    remoteIds: [],
    offscreenNotes: {},
    style: SceneStyle.None,
    pinnedStyle: null,
  };
}

/**
 * @param {number} count
 * @returns {Array<number>}
 */
function buildUniformSweep(count) {
  const draws = [];
  for (let index = 0; index < count; index += 1) {
    draws.push((index + Fixture.Half) / count);
  }
  return draws;
}

/**
 * @param {Array<number>} sequence
 * @returns {() => number}
 */
function createQueuedRandom(sequence) {
  let cursor = 0;
  return () => {
    const value = sequence[cursor % sequence.length];
    cursor += 1;
    return value;
  };
}

describe('Schema v8 upgrade and activeWalkOns migration', () => {
  it('upgrades a v7 database to v8, adds personality columns, migrates Ensemble activeWalkOns with dedup, and handles malformed states safely', () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), Fixture.TempPrefix));
    tempDirs.push(tempDir);
    const dbPath = path.join(tempDir, Fixture.UpgradeDbName);

    const seedStore = new SqliteStore(dbPath);
    let ensembleId;
    let malformedId;
    let dirtyWalkOnId;
    let soloId;
    let seqBefore;
    try {
      const ensemble = seedStore.createCampaign({
        title: Fixture.EnsembleTitle,
        campaignType: CampaignType.Ensemble,
        sceneState: {
          ...buildSceneStateWithoutWalkOns(Fixture.LocationTavern, Fixture.Three),
          activeWalkOns: [],
        },
      });
      ensembleId = ensemble.id;

      seedStore.createEncounterNpc(ensembleId, {
        handle: Fixture.HandleExistingGuard,
        name: Fixture.WalkOnExistingGuard,
        appearance: Fixture.DefaultNpcAppearance,
      });
      seedStore.createEncounterNpc(ensembleId, {
        handle: Fixture.HandleWatchCaptain,
        name: Fixture.ExistingOtherName,
        appearance: Fixture.DefaultNpcAppearance,
      });

      const malformed = seedStore.createCampaign({
        title: Fixture.MalformedTitle,
        campaignType: CampaignType.Ensemble,
      });
      malformedId = malformed.id;

      const dirtyWalkOnCampaign = seedStore.createCampaign({
        title: Fixture.DirtyWalkOnTitle,
        campaignType: CampaignType.Ensemble,
      });
      dirtyWalkOnId = dirtyWalkOnCampaign.id;

      const solo = seedStore.createCampaign({
        title: Fixture.SoloTitle,
        campaignType: CampaignType.Solo,
      });
      soloId = solo.id;
      seedStore.createEncounterNpc(soloId, {
        handle: Fixture.SoloNpcHandle,
        name: Fixture.SoloNpcName,
        appearance: Fixture.DefaultNpcAppearance,
      });

      seqBefore = seedStore.getLocalChangeSeq();
    } finally {
      seedStore.close();
    }

    const rawDb = new DatabaseSync(dbPath);
    try {
      rawDb.exec(Fixture.DropV8ColumnsSql);
      rawDb.prepare(Fixture.InsertTurnSql).run(
        Fixture.TurnIdFour,
        ensembleId,
        Fixture.Four,
        TurnRole.Assistant,
        TurnMode.Normal,
        Fixture.OpeningProse,
        Fixture.Three,
        Fixture.TimestampOne,
      );
      const legacySceneJson = JSON.stringify({
        ...buildSceneStateWithoutWalkOns(Fixture.LocationTavern, Fixture.Three),
        activeWalkOns: [
          Fixture.WalkOnBramPadded,
          Fixture.WalkOnBramLower,
          Fixture.EmptyText,
          Fixture.WalkOnBlank,
          Fixture.NonStringWalkOn,
          Fixture.WalkOnWatchCaptain,
          Fixture.WalkOnExistingGuard,
        ],
      });
      const longWalkOn = Fixture.WalkOnLongChar.repeat(Fixture.OverNpcNameLength);
      const dirtySceneJson = JSON.stringify({
        ...buildSceneStateWithoutWalkOns(Fixture.LocationTavern, Fixture.One),
        activeWalkOns: [
          Fixture.WalkOnOnlyBrackets,
          Fixture.WalkOnScript,
          Fixture.WalkOnCtrl,
          longWalkOn,
        ],
      });
      rawDb.prepare(Fixture.SetSceneJsonSql).run(legacySceneJson, ensembleId);
      rawDb.prepare(Fixture.SetSceneJsonSql).run(Fixture.BadJsonText, malformedId);
      rawDb.prepare(Fixture.SetSceneJsonSql).run(dirtySceneJson, dirtyWalkOnId);
      rawDb.exec(Fixture.SetVersionSevenSql);
    } finally {
      rawDb.close();
    }

    const upgradedStore = new SqliteStore(dbPath);
    try {
      assert.equal(readUserVersion(dbPath), Fixture.ExpectedLatestVersion);
      assert.equal(SchemaUpgrades.Latest, Fixture.ExpectedLatestVersion);
      assert.equal(upgradedStore.getLocalChangeSeq(), seqBefore);

      const ensembleAfter = upgradedStore.getCampaign(ensembleId);
      assert.deepEqual(ensembleAfter.sceneState.activeWalkOns, []);

      const ensembleNpcs = upgradedStore.listAllEncounterNpcs(ensembleId);
      assert.equal(ensembleNpcs.length, Fixture.Four);
      const bram = ensembleNpcs.find((npc) => npc.handle === Fixture.HandleBram);
      assert.ok(bram !== undefined);
      assert.equal(bram.name, Fixture.WalkOnBramTrimmed);
      assert.equal(bram.manner, Fixture.EmptyText);
      assert.equal(bram.wants, Fixture.EmptyText);
      assert.equal(bram.limit, Fixture.EmptyText);
      assert.equal(bram.active, true);
      assert.equal(bram.introducedScene, Fixture.Three);
      assert.equal(bram.introducedTurnSeq, Fixture.Four);
      assert.equal(bram.leftTurnSeq, null);

      const captain = ensembleNpcs.find((npc) => npc.handle === Fixture.HandleWatchCaptainTwo);
      assert.ok(captain !== undefined);
      assert.equal(captain.name, Fixture.WalkOnWatchCaptain);

      const duplicateGuards = ensembleNpcs.filter((npc) => npc.name === Fixture.WalkOnExistingGuard);
      assert.equal(duplicateGuards.length, Fixture.One);

      const soloNpcs = upgradedStore.listAllEncounterNpcs(soloId);
      assert.equal(soloNpcs.length, Fixture.One);
      assert.equal(soloNpcs[0].manner, Fixture.EmptyText);
      assert.equal(soloNpcs[0].wants, Fixture.EmptyText);
      assert.equal(soloNpcs[0].limit, Fixture.EmptyText);

      const dirtyNpcs = upgradedStore.listAllEncounterNpcs(dirtyWalkOnId);
      assert.equal(dirtyNpcs.length, Fixture.Three);
      assert.deepEqual(
        dirtyNpcs.map((npc) => npc.name).sort(),
        [
          Fixture.WalkOnScriptClean,
          Fixture.WalkOnCtrlClean,
          Fixture.WalkOnLongChar.repeat(Fixture.MaxNpcNameLength),
        ].sort(),
      );
      const replacedDirty = upgradedStore.replaceEncounterNpcs(dirtyWalkOnId, dirtyNpcs);
      assert.equal(replacedDirty.length, Fixture.Three);
      const committedAfterUpgrade = upgradedStore.commitStandaloneAssistantTurn({
        campaignId: dirtyWalkOnId,
        assistantTurn: { mode: TurnMode.Encounter, rawText: Fixture.StandaloneProseOne },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            speakerName: Fixture.NarratorName,
            text: Fixture.StandaloneProseOne,
          },
        ],
        nextSceneState: buildSceneStateWithoutWalkOns(Fixture.LocationTavern, Fixture.One),
        sceneStateBefore: upgradedStore.getCampaign(dirtyWalkOnId).sceneState,
        encounterNpcsBefore: replacedDirty,
        nextEncounterNpcs: replacedDirty,
      });
      assert.equal(committedAfterUpgrade.assistantTurn.encounterNpcsBefore.length, Fixture.Three);
    } finally {
      upgradedStore.close();
    }

    const inspectDb = new DatabaseSync(dbPath);
    try {
      const columnNames = inspectDb.prepare(Fixture.TableInfoSql).all().map((column) => column.name);
      for (const expectedColumn of Fixture.ExpectedColumnNames) {
        assert.equal(columnNames.includes(expectedColumn), true);
      }
    } finally {
      inspectDb.close();
    }

    const reopenedStore = new SqliteStore(dbPath);
    try {
      assert.equal(reopenedStore.listAllEncounterNpcs(ensembleId).length, Fixture.Four);
      assert.equal(readUserVersion(dbPath), Fixture.ExpectedLatestVersion);
    } finally {
      reopenedStore.close();
    }
  });
});

describe('SqliteStore personality fields, Ensemble wizard NPCs, and optional activeWalkOns', () => {
  it('persists and validates manner, wants, and limit across CRUD, replaceEncounterNpcs, and wizard create for both Solo and Ensemble', () => {
    const store = new SqliteStore(Fixture.MemoryDb);
    try {
      const maxValid = Fixture.AstralChar.repeat(Fixture.MaxPersonalityLength);
      const tooLong = Fixture.AstralChar.repeat(Fixture.OverPersonalityLength);

      const ensembleWizard = store.createCampaignFromWizard({
        campaignType: CampaignType.Ensemble,
        title: Fixture.WizardEnsembleTitle,
        sceneState: buildSceneStateWithoutWalkOns(Fixture.LocationTavern, Fixture.One),
        openingEncounterNpcs: [
          {
            handle: Fixture.HandleBram,
            name: Fixture.WalkOnBramTrimmed,
            appearance: Fixture.DefaultNpcAppearance,
            manner: Fixture.NpcManner,
            wants: Fixture.NpcWants,
            limit: Fixture.NpcLimit,
          },
        ],
      });
      assert.equal(ensembleWizard.encounterNpcCount, Fixture.One);
      const wizardNpc = store.listAllEncounterNpcs(ensembleWizard.campaign.id)[0];
      assert.equal(wizardNpc.manner, Fixture.NpcManner);
      assert.equal(wizardNpc.wants, Fixture.NpcWants);
      assert.equal(wizardNpc.limit, Fixture.NpcLimit);
      assert.deepEqual(ensembleWizard.campaign.sceneState.activeWalkOns, []);

      const soloWizard = store.createCampaignFromWizard({
        campaignType: CampaignType.Solo,
        title: Fixture.WizardSoloTitle,
        sceneState: buildSceneStateWithoutWalkOns(Fixture.LocationSquare, Fixture.One),
        openingEncounterNpcs: [
          {
            name: Fixture.SoloNpcName,
            manner: maxValid,
            wants: maxValid,
            limit: maxValid,
          },
        ],
      });
      const soloNpc = store.listAllEncounterNpcs(soloWizard.campaign.id)[0];
      assert.equal(soloNpc.manner, maxValid);
      assert.equal(soloNpc.wants, maxValid);
      assert.equal(soloNpc.limit, maxValid);

      const createdNpc = store.createEncounterNpc(ensembleWizard.campaign.id, {
        name: Fixture.WalkOnWatchCaptain,
        manner: Fixture.NpcManner,
        wants: Fixture.NpcWants,
        limit: Fixture.NpcLimit,
      });
      assert.equal(createdNpc.manner, Fixture.NpcManner);
      assert.equal(createdNpc.wants, Fixture.NpcWants);
      assert.equal(createdNpc.limit, Fixture.NpcLimit);

      const updatedNpc = store.updateEncounterNpc(ensembleWizard.campaign.id, createdNpc.id, {
        manner: Fixture.UpdatedManner,
        wants: Fixture.UpdatedWants,
        limit: Fixture.UpdatedLimit,
      });
      assert.equal(updatedNpc.manner, Fixture.UpdatedManner);
      assert.equal(updatedNpc.wants, Fixture.UpdatedWants);
      assert.equal(updatedNpc.limit, Fixture.UpdatedLimit);

      for (const field of [Fixture.MannerField, Fixture.WantsField, Fixture.LimitField]) {
        assert.throws(
          () => store.createEncounterNpc(ensembleWizard.campaign.id, {
            name: Fixture.ExistingOtherName,
            [field]: tooLong,
          }),
          RangeError,
        );
        assert.throws(
          () => store.updateEncounterNpc(ensembleWizard.campaign.id, createdNpc.id, {
            [field]: Fixture.ForbiddenAngleValue,
          }),
          RangeError,
        );
        assert.throws(
          () => store.updateEncounterNpc(ensembleWizard.campaign.id, createdNpc.id, {
            [field]: Fixture.ForbiddenControlValue,
          }),
          RangeError,
        );
        assert.throws(
          () => store.updateEncounterNpc(ensembleWizard.campaign.id, createdNpc.id, {
            [field]: Fixture.NonStringWalkOn,
          }),
          TypeError,
        );
      }

      const replaced = store.replaceEncounterNpcs(ensembleWizard.campaign.id, [
        {
          ...updatedNpc,
          manner: Fixture.NpcManner,
          wants: Fixture.NpcWants,
          limit: Fixture.NpcLimit,
        },
      ]);
      assert.equal(replaced.length, Fixture.One);
      assert.equal(replaced[0].manner, Fixture.NpcManner);
      assert.equal(replaced[0].wants, Fixture.NpcWants);
      assert.equal(replaced[0].limit, Fixture.NpcLimit);

      assert.throws(
        () => store.updateCampaign(ensembleWizard.campaign.id, {
          sceneState: { activeWalkOns: [Fixture.WalkOnBlank] },
        }),
        RangeError,
      );
    } finally {
      store.close();
    }
  });
});

describe('SqliteStore standalone encounter turn lifecycle', () => {
  it('commits, queries, atomically replaces, and deletes standalone encounter turns while protecting opening turns', () => {
    const store = new SqliteStore(Fixture.MemoryDb);
    try {
      const wizardResult = store.createCampaignFromWizard({
        campaignType: CampaignType.Solo,
        title: Fixture.StandaloneTitle,
        sceneState: buildSceneStateWithoutWalkOns(Fixture.LocationTavern, Fixture.One),
        openingMessage: Fixture.OpeningProse,
      });
      const campaignId = wizardResult.campaign.id;

      assert.equal(store.getLatestRegenerableTurn(campaignId), null);
      assert.throws(() => store.deleteLastTurnPair(campaignId), Error);

      const openingTurn = store.listTurns(campaignId, { limit: Fixture.Ten }).items[0];
      assert.throws(
        () => store.replaceStandaloneAssistantTurn({
          campaignId,
          previousAssistantTurnId: openingTurn.id,
          assistantTurn: { mode: TurnMode.Encounter, rawText: Fixture.StandaloneProseTwo },
          assistantBeats: [{ speakerType: SpeakerType.Narrator, speakerName: Fixture.NarratorName, text: Fixture.StandaloneProseTwo }],
          nextSceneState: buildSceneStateWithoutWalkOns(Fixture.LocationAlley, Fixture.Two),
          sceneStateBefore: store.getCampaign(campaignId).sceneState,
        }),
        Error,
      );

      const emptyCampaign = store.createCampaign({ title: Fixture.EnsembleTitle });
      assert.equal(store.getLatestRegenerableTurn(emptyCampaign.id), null);

      const initialNpc = store.createEncounterNpc(campaignId, {
        handle: Fixture.HandleBram,
        name: Fixture.WalkOnBramTrimmed,
        appearance: Fixture.DefaultNpcAppearance,
        manner: Fixture.NpcManner,
      });
      const npcsBefore = store.listAllEncounterNpcs(campaignId);
      const nextNpcs = [
        ...npcsBefore,
        {
          id: Fixture.NpcTwoId,
          handle: Fixture.HandleWatchCaptain,
          name: Fixture.WalkOnWatchCaptain,
          species: Fixture.DefaultNpcSpecies,
          gender: Fixture.DefaultNpcGender,
          age: Fixture.DefaultNpcAge,
          appearance: Fixture.DefaultNpcAppearance,
          role: Fixture.DefaultNpcRole,
          demeanor: Fixture.DefaultNpcDemeanor,
          status: Fixture.DefaultNpcStatus,
          manner: Fixture.UpdatedManner,
          wants: Fixture.UpdatedWants,
          limit: Fixture.UpdatedLimit,
          active: true,
          introducedScene: Fixture.One,
          introducedTurnSeq: Fixture.Two,
          leftTurnSeq: null,
          createdAt: Fixture.TimestampOne,
          updatedAt: Fixture.TimestampOne,
        },
      ];

      const stateBefore = store.getCampaign(campaignId).sceneState;
      const stateAfterOne = {
        ...buildSceneStateWithoutWalkOns(Fixture.LocationAlley, Fixture.Two),
        timeLabel: Fixture.TimeNight,
      };
      const spendOne = store.recordSpend({
        campaignId,
        stage: SpendStage.Composer,
        model: Fixture.SpendModel,
        promptTokens: Fixture.PromptTokens,
        completionTokens: Fixture.CompletionTokens,
        costUsd: Fixture.CostUsd,
        createdAt: Fixture.TimestampOne,
      });

      for (const badBefore of Fixture.NonObjectValues) {
        assert.throws(
          () => store.commitStandaloneAssistantTurn({
            campaignId,
            assistantTurn: { mode: TurnMode.Encounter, rawText: Fixture.StandaloneProseOne },
            assistantBeats: [{ speakerType: SpeakerType.Narrator, speakerName: Fixture.NarratorName, text: Fixture.StandaloneProseOne }],
            nextSceneState: stateAfterOne,
            sceneStateBefore: badBefore,
          }),
          TypeError,
        );
      }

      assert.throws(
        () => store.commitStandaloneAssistantTurn({
          campaignId,
          assistantTurn: {
            mode: TurnMode.Encounter,
            rawText: Fixture.StandaloneProseOne,
            oocNudge: Fixture.NonStringWalkOn,
          },
          assistantBeats: [{ speakerType: SpeakerType.Narrator, speakerName: Fixture.NarratorName, text: Fixture.StandaloneProseOne }],
          nextSceneState: stateAfterOne,
          sceneStateBefore: stateBefore,
        }),
        TypeError,
      );

      for (const nonEncounterMode of [TurnMode.Normal, TurnMode.Narrator]) {
        assert.throws(
          () => store.commitStandaloneAssistantTurn({
            campaignId,
            assistantTurn: { mode: nonEncounterMode, rawText: Fixture.StandaloneProseOne },
            assistantBeats: [{ speakerType: SpeakerType.Narrator, speakerName: Fixture.NarratorName, text: Fixture.StandaloneProseOne }],
            nextSceneState: stateAfterOne,
            sceneStateBefore: stateBefore,
          }),
          RangeError,
        );
      }

      const committed = store.commitStandaloneAssistantTurn({
        campaignId,
        assistantTurn: {
          mode: TurnMode.Encounter,
          rawText: Fixture.StandaloneProseOne,
          oocNudge: Fixture.OocNudgeOne,
          witnessIds: [],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            speakerName: Fixture.NarratorName,
            text: Fixture.StandaloneProseOne,
          },
        ],
        nextSceneState: stateAfterOne,
        spendIds: [spendOne.id],
        sceneStateBefore: stateBefore,
        encounterNpcsBefore: npcsBefore,
        nextEncounterNpcs: nextNpcs,
      });

      assert.equal(committed.userTurn, null);
      assert.equal(committed.assistantTurn.seq, Fixture.Two);
      assert.equal(committed.assistantTurn.role, TurnRole.Assistant);
      assert.equal(committed.assistantTurn.mode, TurnMode.Encounter);
      assert.equal(committed.assistantTurn.oocNudge, Fixture.OocNudgeOne);
      assert.equal(committed.assistantTurn.sceneStateBefore.location, Fixture.LocationTavern);
      assert.equal(committed.assistantTurn.sceneStateAfter.location, Fixture.LocationAlley);
      assert.equal(committed.assistantTurn.encounterNpcsBefore.length, Fixture.One);
      assert.equal(store.listAllEncounterNpcs(campaignId).length, Fixture.Two);
      assert.equal(store.getCampaign(campaignId).sceneState.location, Fixture.LocationAlley);

      const regenerable = store.getLatestRegenerableTurn(campaignId);
      assert.equal(regenerable.kind, SqliteStore.Settings.RegenerableKindStandaloneEncounter);
      assert.equal(regenerable.userTurn, null);
      assert.equal(regenerable.assistantTurn.id, committed.assistantTurn.id);
      assert.equal(regenerable.assistantTurn.oocNudge, Fixture.OocNudgeOne);

      const openingTurnAgain = store.listTurns(campaignId, { limit: Fixture.Ten }).items.find(
        (turn) => turn.seq === Fixture.One,
      );
      assert.throws(
        () => store.replaceStandaloneAssistantTurn({
          campaignId,
          previousAssistantTurnId: openingTurnAgain.id,
          assistantTurn: { mode: TurnMode.Encounter, rawText: Fixture.StandaloneProseTwo },
          assistantBeats: [{ speakerType: SpeakerType.Narrator, speakerName: Fixture.NarratorName, text: Fixture.StandaloneProseTwo }],
          nextSceneState: stateAfterOne,
          sceneStateBefore: stateBefore,
        }),
        Error,
      );
      assert.equal(store.getLatestRegenerableTurn(campaignId).assistantTurn.id, committed.assistantTurn.id);

      for (const nonEncounterMode of [TurnMode.Normal, TurnMode.Narrator]) {
        assert.throws(
          () => store.replaceStandaloneAssistantTurn({
            campaignId,
            previousAssistantTurnId: committed.assistantTurn.id,
            assistantTurn: { mode: nonEncounterMode, rawText: Fixture.StandaloneProseTwo },
            assistantBeats: [{ speakerType: SpeakerType.Narrator, speakerName: Fixture.NarratorName, text: Fixture.StandaloneProseTwo }],
            nextSceneState: stateAfterOne,
            sceneStateBefore: stateBefore,
          }),
          RangeError,
        );
      }
      assert.equal(store.getLatestRegenerableTurn(campaignId).assistantTurn.id, committed.assistantTurn.id);

      const spendTwo = store.recordSpend({
        campaignId,
        stage: SpendStage.Composer,
        model: Fixture.SpendModel,
        promptTokens: Fixture.PromptTokens,
        completionTokens: Fixture.CompletionTokens,
        costUsd: Fixture.CostUsd,
        createdAt: Fixture.TimestampTwo,
      });
      const stateAfterTwo = buildSceneStateWithoutWalkOns(Fixture.LocationSquare, Fixture.Two);
      const replaced = store.replaceStandaloneAssistantTurn({
        campaignId,
        previousAssistantTurnId: committed.assistantTurn.id,
        assistantTurn: {
          mode: TurnMode.Encounter,
          rawText: Fixture.StandaloneProseTwo,
          oocNudge: Fixture.OocNudgeTwo,
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            speakerName: Fixture.NarratorName,
            text: Fixture.StandaloneProseTwo,
          },
          {
            speakerType: SpeakerType.Narrator,
            speakerName: Fixture.NarratorName,
            text: Fixture.StandaloneBeatTwo,
          },
        ],
        nextSceneState: stateAfterTwo,
        spendIds: [spendTwo.id],
        sceneStateBefore: stateBefore,
        encounterNpcsBefore: npcsBefore,
        nextEncounterNpcs: npcsBefore,
      });

      assert.equal(replaced.userTurn, null);
      assert.equal(replaced.assistantTurn.seq, Fixture.Two);
      assert.notEqual(replaced.assistantTurn.id, committed.assistantTurn.id);
      assert.equal(replaced.assistantTurn.oocNudge, Fixture.OocNudgeTwo);
      assert.equal(replaced.assistantTurn.beats.length, Fixture.Two);
      assert.equal(store.getCampaign(campaignId).sceneState.location, Fixture.LocationSquare);
      assert.equal(store.listAllEncounterNpcs(campaignId).length, Fixture.One);

      store.saveScribeBook(campaignId, {
        bookJson: Fixture.ScribeBookJson,
        lastTurnSeq: Fixture.Two,
        dirty: false,
      });

      const deletedStandalone = store.deleteLastTurnPair(campaignId);
      assert.equal(deletedStandalone.deletedUserTurnId, null);
      assert.equal(deletedStandalone.deletedAssistantTurnId, replaced.assistantTurn.id);
      assert.deepEqual(deletedStandalone.deletedSeqs, [Fixture.Two]);
      assert.equal(deletedStandalone.restoredSceneState.location, Fixture.LocationTavern);
      assert.equal(deletedStandalone.restoredEncounterNpcs.length, Fixture.One);
      assert.equal(deletedStandalone.restoredEncounterNpcs[0].id, initialNpc.id);
      assert.equal(store.getScribeBook(campaignId).lastTurnSeq, Fixture.One);
      assert.equal(store.getLatestRegenerableTurn(campaignId), null);

      const player = store.createCharacter(campaignId, {
        slug: Fixture.PlayerSlug,
        name: Fixture.PlayerName,
        isPlayer: true,
      });
      const committedPair = store.commitTurnPair({
        campaignId,
        userTurn: { mode: TurnMode.Encounter, rawText: Fixture.PairUserText, witnessIds: [player.id] },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: player.id,
          speakerName: Fixture.PlayerName,
          text: Fixture.PairUserText,
        },
        assistantTurn: { mode: TurnMode.Encounter, rawText: Fixture.PairAssistantText, witnessIds: [player.id] },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            speakerName: Fixture.NarratorName,
            text: Fixture.PairAssistantText,
          },
        ],
        nextSceneState: stateAfterOne,
      });

      const pairRegenerable = store.getLatestRegenerableTurn(campaignId);
      assert.equal(pairRegenerable.kind, SqliteStore.Settings.RegenerableKindPair);
      assert.equal(pairRegenerable.userTurn.id, committedPair.userTurn.id);
      assert.equal(pairRegenerable.assistantTurn.id, committedPair.assistantTurn.id);

      assert.throws(
        () => store.replaceStandaloneAssistantTurn({
          campaignId,
          previousAssistantTurnId: committedPair.assistantTurn.id,
          assistantTurn: { mode: TurnMode.Encounter, rawText: Fixture.StandaloneProseTwo },
          assistantBeats: [{ speakerType: SpeakerType.Narrator, speakerName: Fixture.NarratorName, text: Fixture.StandaloneProseTwo }],
          nextSceneState: stateAfterOne,
          sceneStateBefore: stateBefore,
        }),
        Error,
      );

      const deletedPair = store.deleteLastTurnPair(campaignId);
      assert.equal(deletedPair.deletedUserTurnId, committedPair.userTurn.id);
      assert.equal(deletedPair.deletedAssistantTurnId, committedPair.assistantTurn.id);
      assert.deepEqual(deletedPair.deletedSeqs, [Fixture.Two, Fixture.Three]);
    } finally {
      store.close();
    }
  });
});

describe('EncounterNpcRoster personality gate and formatActiveBlock visibility', () => {
  it('stores manner/wants/limit, defaults missing legacy fields, fills empty fields unconditionally, and gates non-empty rewrites', () => {
    const added = EncounterNpcRoster.applyPlan({
      preNpcs: [],
      plan: {
        npcAdds: [
          {
            handle: Fixture.HandleManForHire,
            name: Fixture.EmptyText,
            role: Fixture.RoleManForHire,
            appearance: Fixture.DefaultNpcAppearance,
            manner: Fixture.DirtyTagValue,
            wants: Fixture.NpcWants,
            limit: Fixture.NpcLimit,
          },
          {
            handle: Fixture.ShortNpcHandle,
            name: Fixture.ShortNpcName,
            role: Fixture.RoleDockhandHireling,
            appearance: Fixture.DefaultNpcAppearance,
          },
        ],
      },
      sceneNumber: Fixture.One,
      turnSeq: Fixture.One,
      nowIso: Fixture.TimestampOne,
    });

    assert.equal(added.rejectedChanges.length, Fixture.Zero);
    assert.equal(added.nextNpcs[0].manner, Fixture.CleanTagValue);
    assert.equal(added.nextNpcs[0].wants, Fixture.NpcWants);
    assert.equal(added.nextNpcs[0].limit, Fixture.NpcLimit);
    assert.equal(added.nextNpcs[1].manner, Fixture.EmptyText);
    assert.equal(added.nextNpcs[1].wants, Fixture.EmptyText);
    assert.equal(added.nextNpcs[1].limit, Fixture.EmptyText);

    const legacyNpcWithoutPersonality = {
      id: Fixture.LegacyNpcId,
      handle: Fixture.HandleWatchCaptain,
      name: Fixture.WalkOnWatchCaptain,
      species: Fixture.DefaultNpcSpecies,
      gender: Fixture.DefaultNpcGender,
      age: Fixture.DefaultNpcAge,
      appearance: Fixture.DefaultNpcAppearance,
      role: Fixture.DefaultNpcRole,
      demeanor: Fixture.DefaultNpcDemeanor,
      status: Fixture.DefaultNpcStatus,
      active: true,
      introducedScene: Fixture.One,
      introducedTurnSeq: Fixture.One,
      leftTurnSeq: null,
      createdAt: Fixture.TimestampOne,
      updatedAt: Fixture.TimestampOne,
    };

    const initialFill = EncounterNpcRoster.applyPlan({
      preNpcs: [legacyNpcWithoutPersonality, added.nextNpcs[0]],
      plan: {
        npcUpdates: [
          {
            handle: Fixture.HandleWatchCaptain,
            manner: Fixture.NpcManner,
            wants: Fixture.NpcWants,
            limit: Fixture.NpcLimit,
          },
        ],
        npcAdds: [
          {
            handle: Fixture.HandleManForHire,
            manner: Fixture.UpdatedManner,
            wants: Fixture.UpdatedWants,
            limit: Fixture.UpdatedLimit,
          },
        ],
      },
      sceneNumber: Fixture.One,
      turnSeq: Fixture.Two,
      playerText: Fixture.PlayerStopWordOnly,
      nowIso: Fixture.TimestampTwo,
    });

    const filledLegacy = initialFill.nextNpcs.find((npc) => npc.handle === Fixture.HandleWatchCaptain);
    assert.equal(filledLegacy.manner, Fixture.NpcManner);
    assert.equal(filledLegacy.wants, Fixture.NpcWants);
    assert.equal(filledLegacy.limit, Fixture.NpcLimit);

    const blockedMan = initialFill.nextNpcs.find((npc) => npc.handle === Fixture.HandleManForHire);
    assert.equal(blockedMan.manner, Fixture.CleanTagValue);
    assert.equal(blockedMan.wants, Fixture.UpdatedWants);
    assert.equal(blockedMan.limit, Fixture.NpcLimit);
    assert.equal(initialFill.rejectedChanges.length, Fixture.Two);
    assert.deepEqual(
      initialFill.rejectedChanges.map((entry) => ({
        kind: entry.kind,
        reason: entry.reason,
        handle: entry.handle,
        field: entry.field,
      })),
      [
        {
          kind: Fixture.RejectionKind,
          reason: Fixture.RejectionReason,
          handle: Fixture.HandleManForHire,
          field: Fixture.MannerField,
        },
        {
          kind: Fixture.RejectionKind,
          reason: Fixture.RejectionReason,
          handle: Fixture.HandleManForHire,
          field: Fixture.LimitField,
        },
      ],
    );

    const allowedByHandle = EncounterNpcRoster.applyPlan({
      preNpcs: [filledLegacy],
      plan: {
        npcUpdates: [
          {
            handle: Fixture.HandleWatchCaptain,
            manner: Fixture.UpdatedManner,
          },
        ],
      },
      sceneNumber: Fixture.One,
      turnSeq: Fixture.Three,
      playerText: Fixture.PlayerMentionHandleWord,
      nowIso: Fixture.TimestampThree,
    });
    assert.equal(allowedByHandle.rejectedChanges.length, Fixture.Zero);
    assert.equal(allowedByHandle.nextNpcs[0].manner, Fixture.UpdatedManner);

    const seededShort = EncounterNpcRoster.applyPlan({
      preNpcs: [added.nextNpcs[1]],
      plan: {
        npcUpdates: [
          {
            handle: Fixture.ShortNpcHandle,
            manner: Fixture.NpcManner,
            wants: Fixture.NpcWants,
            limit: Fixture.NpcLimit,
          },
        ],
      },
      sceneNumber: Fixture.One,
      turnSeq: Fixture.Two,
      playerText: Fixture.EmptyText,
      nowIso: Fixture.TimestampTwo,
    });

    const allowedByShortName = EncounterNpcRoster.applyPlan({
      preNpcs: seededShort.nextNpcs,
      plan: {
        npcUpdates: [
          {
            handle: Fixture.ShortNpcHandle,
            manner: Fixture.UpdatedManner,
          },
        ],
      },
      sceneNumber: Fixture.One,
      turnSeq: Fixture.Three,
      playerText: Fixture.PlayerMentionName,
      nowIso: Fixture.TimestampThree,
    });
    assert.equal(allowedByShortName.rejectedChanges.length, Fixture.Zero);
    assert.equal(allowedByShortName.nextNpcs[Fixture.Zero].manner, Fixture.UpdatedManner);
    assert.equal(allowedByShortName.nextNpcs[Fixture.Zero].wants, Fixture.NpcWants);

    const mutableWantsEmptyPlayer = EncounterNpcRoster.applyPlan({
      preNpcs: allowedByShortName.nextNpcs,
      plan: {
        npcUpdates: [
          {
            handle: Fixture.ShortNpcHandle,
            wants: Fixture.UpdatedWants,
          },
        ],
      },
      sceneNumber: Fixture.One,
      turnSeq: Fixture.Three,
      playerText: Fixture.EmptyText,
      nowIso: Fixture.TimestampThree,
    });
    assert.equal(mutableWantsEmptyPlayer.rejectedChanges.length, Fixture.Zero);
    assert.equal(mutableWantsEmptyPlayer.nextNpcs[Fixture.Zero].wants, Fixture.UpdatedWants);

    const mutableWantsUnrelatedPlayer = EncounterNpcRoster.applyPlan({
      preNpcs: mutableWantsEmptyPlayer.nextNpcs,
      plan: {
        npcUpdates: [
          {
            handle: Fixture.ShortNpcHandle,
            wants: Fixture.NpcWants,
          },
        ],
      },
      sceneNumber: Fixture.One,
      turnSeq: Fixture.Three,
      playerText: Fixture.PlayerUnrelated,
      nowIso: Fixture.TimestampThree,
    });
    assert.equal(mutableWantsUnrelatedPlayer.rejectedChanges.length, Fixture.Zero);
    assert.equal(mutableWantsUnrelatedPlayer.nextNpcs[Fixture.Zero].wants, Fixture.NpcWants);

    const preservedBlankWants = EncounterNpcRoster.applyPlan({
      preNpcs: mutableWantsUnrelatedPlayer.nextNpcs,
      plan: {
        npcUpdates: [
          {
            handle: Fixture.ShortNpcHandle,
            wants: Fixture.EmptyText,
          },
        ],
      },
      sceneNumber: Fixture.One,
      turnSeq: Fixture.Three,
      playerText: Fixture.EmptyText,
      nowIso: Fixture.TimestampThree,
    });
    assert.equal(preservedBlankWants.rejectedChanges.length, Fixture.Zero);
    assert.equal(preservedBlankWants.nextNpcs[Fixture.Zero].wants, Fixture.NpcWants);

    const allowedByRole = EncounterNpcRoster.applyPlan({
      preNpcs: allowedByShortName.nextNpcs,
      plan: {
        npcUpdates: [
          {
            handle: Fixture.ShortNpcHandle,
            limit: Fixture.UpdatedLimit,
          },
        ],
      },
      sceneNumber: Fixture.One,
      turnSeq: Fixture.Four,
      playerText: Fixture.PlayerMentionRoleWord,
      nowIso: Fixture.TimestampThree,
    });
    assert.equal(allowedByRole.rejectedChanges.length, Fixture.Zero);
    assert.equal(allowedByRole.nextNpcs[0].limit, Fixture.UpdatedLimit);

    const blockedUnrelated = EncounterNpcRoster.applyPlan({
      preNpcs: allowedByRole.nextNpcs,
      plan: {
        npcUpdates: [
          {
            handle: Fixture.ShortNpcHandle,
            limit: Fixture.NpcLimit,
          },
        ],
      },
      sceneNumber: Fixture.One,
      turnSeq: Fixture.Four,
      playerText: Fixture.PlayerUnrelated,
      nowIso: Fixture.TimestampThree,
    });
    assert.equal(blockedUnrelated.rejectedChanges.length, Fixture.One);
    assert.equal(blockedUnrelated.nextNpcs[0].limit, Fixture.UpdatedLimit);

    const stopWordNameNpc = {
      id: Fixture.NpcTwoId,
      handle: Fixture.StopWordNpcHandle,
      name: Fixture.StopWordNpcName,
      species: Fixture.DefaultNpcSpecies,
      gender: Fixture.DefaultNpcGender,
      age: Fixture.DefaultNpcAge,
      appearance: Fixture.DefaultNpcAppearance,
      role: Fixture.StopWordNpcRole,
      demeanor: Fixture.DefaultNpcDemeanor,
      status: Fixture.DefaultNpcStatus,
      manner: Fixture.NpcManner,
      wants: Fixture.NpcWants,
      limit: Fixture.NpcLimit,
      active: true,
      introducedScene: Fixture.One,
      introducedTurnSeq: Fixture.One,
      leftTurnSeq: null,
      createdAt: Fixture.TimestampOne,
      updatedAt: Fixture.TimestampOne,
    };
    const blockedStopWordName = EncounterNpcRoster.applyPlan({
      preNpcs: [stopWordNameNpc],
      plan: {
        npcUpdates: [
          {
            handle: Fixture.StopWordNpcHandle,
            manner: Fixture.UpdatedManner,
          },
        ],
      },
      sceneNumber: Fixture.One,
      turnSeq: Fixture.Two,
      playerText: Fixture.PlayerMentionStopWordName,
      nowIso: Fixture.TimestampTwo,
    });
    assert.equal(blockedStopWordName.rejectedChanges.length, Fixture.One);
    assert.equal(blockedStopWordName.rejectedChanges[0].field, Fixture.MannerField);
    assert.equal(blockedStopWordName.nextNpcs[0].manner, Fixture.NpcManner);
  });

  it('includes Manner/Wants/Limit when includePrivatePersonality is true and hides Wants/Limit when false', () => {
    const budget = RequestBudget.create({
      contextLength: Fixture.BudgetLimit,
      replyReserve: Fixture.BudgetReserve,
      charsPerToken: Fixture.CharWidth,
    });
    const npcs = [
      {
        id: Fixture.LegacyNpcId,
        handle: Fixture.HandleBram,
        name: Fixture.WalkOnBramTrimmed,
        species: Fixture.DefaultNpcSpecies,
        gender: Fixture.DefaultNpcGender,
        age: Fixture.DefaultNpcAge,
        appearance: Fixture.DefaultNpcAppearance,
        role: Fixture.DefaultNpcRole,
        demeanor: Fixture.DefaultNpcDemeanor,
        status: Fixture.DefaultNpcStatus,
        manner: Fixture.NpcManner,
        wants: Fixture.NpcWants,
        limit: Fixture.NpcLimit,
        active: true,
        introducedScene: Fixture.One,
        introducedTurnSeq: Fixture.One,
        leftTurnSeq: null,
        createdAt: Fixture.TimestampOne,
        updatedAt: Fixture.TimestampOne,
      },
    ];

    const fullBlock = EncounterNpcRoster.formatActiveBlock({
      npcs,
      budget,
      includePrivatePersonality: true,
    });
    assert.equal(fullBlock.text.includes(`${Fixture.MannerPrefix}${Fixture.NpcManner}`), true);
    assert.equal(fullBlock.text.includes(`${Fixture.WantsPrefix}${Fixture.NpcWants}`), true);
    assert.equal(fullBlock.text.includes(`${Fixture.LimitPrefix}${Fixture.NpcLimit}`), true);

    const observableBlock = EncounterNpcRoster.formatActiveBlock({
      npcs,
      budget,
      includePrivatePersonality: false,
    });
    assert.equal(observableBlock.text.includes(`${Fixture.MannerPrefix}${Fixture.NpcManner}`), true);
    assert.equal(observableBlock.text.includes(Fixture.WantsPrefix), false);
    assert.equal(observableBlock.text.includes(Fixture.NpcWants), false);
    assert.equal(observableBlock.text.includes(Fixture.LimitPrefix), false);
    assert.equal(observableBlock.text.includes(Fixture.NpcLimit), false);

    for (const badBool of Fixture.NonBooleanValues) {
      if (badBool === undefined) {
        continue;
      }
      assert.throws(
        () => EncounterNpcRoster.formatActiveBlock({
          npcs,
          budget,
          includePrivatePersonality: badBool,
        }),
        TypeError,
      );
    }
  });
});

describe('EncounterRoller scene-aware stance weighting', () => {
  it('reduces enemy stance weight to 0.25x in Private Ensemble scenes while preserving Public and forcedRelation', () => {
    const draws = buildUniformSweep(Fixture.Nine);
    const publicCounts = { enemy: Fixture.Zero, friendly: Fixture.Zero, chatter: Fixture.Zero };
    const privateCounts = { enemy: Fixture.Zero, friendly: Fixture.Zero, chatter: Fixture.Zero };

    for (const draw of draws) {
      const publicRoll = EncounterRoller.rollEncounter({
        mode: TurnMode.Encounter,
        sceneType: SceneType.Public,
        publicOdds: Fixture.Eighteen,
        privateOdds: Fixture.Eighteen,
        random: createQueuedRandom([Fixture.Zero, draw]),
      });
      publicCounts[publicRoll.stance] += Fixture.One;

      const privateRoll = EncounterRoller.rollEncounter({
        mode: TurnMode.Encounter,
        sceneType: SceneType.Private,
        publicOdds: Fixture.Eighteen,
        privateOdds: Fixture.Eighteen,
        random: createQueuedRandom([Fixture.Zero, draw]),
      });
      privateCounts[privateRoll.stance] += Fixture.One;
    }

    assert.equal(publicCounts.enemy, Fixture.Three);
    assert.equal(publicCounts.friendly, Fixture.Three);
    assert.equal(publicCounts.chatter, Fixture.Three);
    assert.equal(privateCounts.enemy, Fixture.One);
    assert.equal(privateCounts.friendly, Fixture.Four);
    assert.equal(privateCounts.chatter, Fixture.Four);

    const forcedPrivateRoll = EncounterRoller.rollEncounter({
      mode: TurnMode.Encounter,
      sceneType: SceneType.Private,
      publicOdds: Fixture.Eighteen,
      privateOdds: Fixture.Eighteen,
      encounterConfig: { forcedRelation: Fixture.ForcedRelationWary },
      random: createQueuedRandom([Fixture.Zero, Fixture.Zero]),
    });
    assert.equal(forcedPrivateRoll.stance, Fixture.ForcedRelationWary);
  });

  it('reduces hostile stance weights to 0.25x in Private Solo scenes for default and custom stances', () => {
    const defaultDraws = buildUniformSweep(Fixture.SoloSweepDivisor);
    let defaultPublicEnemy = Fixture.Zero;
    let defaultPrivateEnemy = Fixture.Zero;
    for (const draw of defaultDraws) {
      const publicRoll = EncounterRoller.rollSoloEncounter({
        mode: TurnMode.Encounter,
        sceneType: SceneType.Public,
        publicOdds: Fixture.Ten,
        privateOdds: Fixture.Ten,
        encounterConfig: { groupSizeMin: Fixture.One, groupSizeMax: Fixture.One },
        random: createQueuedRandom([Fixture.Zero, draw, Fixture.Zero, Fixture.Zero, Fixture.Zero]),
      });
      if (publicRoll.stance === EncounterRoller.Settings.StanceEnemy) {
        defaultPublicEnemy += Fixture.One;
      }

      const privateRoll = EncounterRoller.rollSoloEncounter({
        mode: TurnMode.Encounter,
        sceneType: SceneType.Private,
        publicOdds: Fixture.Ten,
        privateOdds: Fixture.Ten,
        encounterConfig: { groupSizeMin: Fixture.One, groupSizeMax: Fixture.One },
        random: createQueuedRandom([Fixture.Zero, draw, Fixture.Zero, Fixture.Zero, Fixture.Zero]),
      });
      if (privateRoll.stance === EncounterRoller.Settings.StanceEnemy) {
        defaultPrivateEnemy += Fixture.One;
      }
    }
    assert.equal(defaultPublicEnemy, Fixture.PublicEnemyExpected);
    assert.equal(defaultPrivateEnemy, Fixture.DefaultSoloPrivateEnemyExpected);

    const customConfig = {
      groupSizeMin: Fixture.One,
      groupSizeMax: Fixture.One,
      stances: [
        { label: Fixture.HostileLabelOne, weight: Fixture.CustomSoloWeightTwo },
        { label: Fixture.HostileLabelTwo, weight: Fixture.CustomSoloWeightTwo },
        { label: Fixture.FriendlyLabel, weight: Fixture.CustomSoloWeightFour },
      ],
    };
    const customDraws = buildUniformSweep(Fixture.CustomSoloSweepDivisor);
    const customPublic = {
      [Fixture.HostileLabelOne]: Fixture.Zero,
      [Fixture.HostileLabelTwo]: Fixture.Zero,
      [Fixture.FriendlyLabel]: Fixture.Zero,
    };
    const customPrivate = {
      [Fixture.HostileLabelOne]: Fixture.Zero,
      [Fixture.HostileLabelTwo]: Fixture.Zero,
      [Fixture.FriendlyLabel]: Fixture.Zero,
    };
    for (const draw of customDraws) {
      const publicRoll = EncounterRoller.rollSoloEncounter({
        mode: TurnMode.Encounter,
        sceneType: SceneType.Public,
        publicOdds: Fixture.Ten,
        privateOdds: Fixture.Ten,
        encounterConfig: customConfig,
        random: createQueuedRandom([Fixture.Zero, draw, Fixture.Zero, Fixture.Zero, Fixture.Zero]),
      });
      customPublic[publicRoll.stance] += Fixture.One;

      const privateRoll = EncounterRoller.rollSoloEncounter({
        mode: TurnMode.Encounter,
        sceneType: SceneType.Private,
        publicOdds: Fixture.Ten,
        privateOdds: Fixture.Ten,
        encounterConfig: customConfig,
        random: createQueuedRandom([Fixture.Zero, draw, Fixture.Zero, Fixture.Zero, Fixture.Zero]),
      });
      customPrivate[privateRoll.stance] += Fixture.One;
    }

    assert.equal(customPublic[Fixture.HostileLabelOne], Fixture.CustomSoloPublicHostileOne);
    assert.equal(customPublic[Fixture.HostileLabelTwo], Fixture.CustomSoloPublicHostileTwo);
    assert.equal(customPublic[Fixture.FriendlyLabel], Fixture.CustomSoloPublicFriendly);
    assert.equal(customPrivate[Fixture.HostileLabelOne], Fixture.CustomSoloPrivateHostileOne);
    assert.equal(customPrivate[Fixture.HostileLabelTwo], Fixture.CustomSoloPrivateHostileTwo);
    assert.equal(customPrivate[Fixture.FriendlyLabel], Fixture.CustomSoloPrivateFriendly);

    const forcedSoloPrivate = EncounterRoller.rollSoloEncounter({
      mode: TurnMode.Encounter,
      sceneType: SceneType.Private,
      publicOdds: Fixture.Ten,
      privateOdds: Fixture.Ten,
      encounterConfig: {
        ...customConfig,
        forcedRelation: Fixture.ForcedRelationWary,
      },
      random: createQueuedRandom([Fixture.Zero, Fixture.Zero, Fixture.Zero, Fixture.Zero, Fixture.Zero]),
    });
    assert.equal(forcedSoloPrivate.stance, Fixture.ForcedRelationWary);
  });
});

describe('Task C1: EncounterNpcRoster knowledge domains parsing, update preservation, and detail rendering', () => {
  const knowledgeFixture = Object.freeze({
    RawKnowledgeList: ' Arcane , Nobility, arcane ,  ',
    UpdatedKnowledgeList: 'Law, Ruins',
    EmptyText: '',
    DomainArcane: 'arcane',
    DomainNobility: 'nobility',
    DomainLaw: 'law',
    DomainRuins: 'ruins',
    HandleArchivist: 'archivist-renn',
    NameArchivist: 'Archivist Renn',
    HandleCommoner: 'porter-pip',
    NameCommoner: 'Pip',
    SpeciesHuman: 'Human',
    StatusReading: 'Inspecting ledger',
    StatusAlert: 'Looking up sharply',
    ExpectedSpecialistLabel: 'Knowledge: arcane, nobility',
    ExpectedCommonLabel: 'Knowledge: common only',
    KnowledgePrefix: 'Knowledge: ',
    InvalidKnowledgeNumber: 123,
  });

  it('parses, persists, preserves on omitted update, updates on explicit attribute, and formats Knowledge lines', () => {
    assert.deepEqual(
      EncounterNpcRoster.parseKnowledgeDomains(knowledgeFixture.RawKnowledgeList),
      [knowledgeFixture.DomainArcane, knowledgeFixture.DomainNobility],
    );
    assert.throws(
      () => EncounterNpcRoster.parseKnowledgeDomains(knowledgeFixture.InvalidKnowledgeNumber),
      TypeError,
    );

    const addedResult = EncounterNpcRoster.applyPlan({
      preNpcs: [],
      plan: {
        npcAdds: [
          {
            handle: knowledgeFixture.HandleArchivist,
            name: knowledgeFixture.NameArchivist,
            species: knowledgeFixture.SpeciesHuman,
            status: knowledgeFixture.StatusReading,
            knowledge: knowledgeFixture.RawKnowledgeList,
          },
          {
            handle: knowledgeFixture.HandleCommoner,
            name: knowledgeFixture.NameCommoner,
            species: knowledgeFixture.SpeciesHuman,
          },
        ],
      },
      sceneNumber: Fixture.One,
      turnSeq: Fixture.One,
      nowIso: Fixture.TimestampOne,
    });
    assert.deepEqual(addedResult.nextNpcs[Fixture.Zero].knowledgeDomains, [
      knowledgeFixture.DomainArcane,
      knowledgeFixture.DomainNobility,
    ]);
    assert.deepEqual(addedResult.nextNpcs[Fixture.One].knowledgeDomains, []);

    const omittedUpdateResult = EncounterNpcRoster.applyPlan({
      preNpcs: addedResult.nextNpcs,
      plan: {
        npcUpdates: [
          {
            handle: knowledgeFixture.HandleArchivist,
            status: knowledgeFixture.StatusAlert,
          },
        ],
      },
      sceneNumber: Fixture.One,
      turnSeq: Fixture.Two,
      nowIso: Fixture.TimestampTwo,
    });
    assert.deepEqual(omittedUpdateResult.nextNpcs[Fixture.Zero].knowledgeDomains, [
      knowledgeFixture.DomainArcane,
      knowledgeFixture.DomainNobility,
    ]);

    const explicitUpdateResult = EncounterNpcRoster.applyPlan({
      preNpcs: omittedUpdateResult.nextNpcs,
      plan: {
        npcUpdates: [
          {
            handle: knowledgeFixture.HandleArchivist,
            knowledge: knowledgeFixture.UpdatedKnowledgeList,
          },
        ],
      },
      sceneNumber: Fixture.One,
      turnSeq: Fixture.Three,
      nowIso: Fixture.TimestampTwo,
    });
    assert.deepEqual(explicitUpdateResult.nextNpcs[Fixture.Zero].knowledgeDomains, [
      knowledgeFixture.DomainLaw,
      knowledgeFixture.DomainRuins,
    ]);

    const blankKnowledgeUpdateResult = EncounterNpcRoster.applyPlan({
      preNpcs: explicitUpdateResult.nextNpcs,
      plan: {
        npcUpdates: [
          {
            handle: knowledgeFixture.HandleArchivist,
            knowledge: knowledgeFixture.EmptyText,
          },
        ],
      },
      sceneNumber: Fixture.One,
      turnSeq: Fixture.Four,
      nowIso: Fixture.TimestampTwo,
    });
    assert.deepEqual(blankKnowledgeUpdateResult.nextNpcs[Fixture.Zero].knowledgeDomains, [
      knowledgeFixture.DomainLaw,
      knowledgeFixture.DomainRuins,
    ]);

    const budget = RequestBudget.create({
      contextLength: null,
      replyReserve: Fixture.One,
      charsPerToken: Fixture.One,
    });
    const narratorActiveBlock = EncounterNpcRoster.formatActiveBlock({
      npcs: addedResult.nextNpcs,
      budget,
      includePrivatePersonality: true,
    });
    assert.equal(narratorActiveBlock.text.includes(knowledgeFixture.ExpectedSpecialistLabel), true);
    assert.equal(narratorActiveBlock.text.includes(knowledgeFixture.ExpectedCommonLabel), true);

    const brainActiveBlock = EncounterNpcRoster.formatActiveBlock({
      npcs: addedResult.nextNpcs,
      budget,
      includePrivatePersonality: false,
    });
    assert.equal(brainActiveBlock.text.includes(knowledgeFixture.KnowledgePrefix), false);
  });
});
