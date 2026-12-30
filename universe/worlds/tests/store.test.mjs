import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { after, describe, it } from 'node:test';
import { AbortError } from '../src/store/AbortError.mjs';
import { ContentGuidance } from '../src/engine/ContentGuidance.mjs';
import { ProseDials } from '../src/engine/ProseDials.mjs';
import { BrainRoundAnswer } from '../src/brain/BrainRoundAnswer.mjs';
import { CardFiling } from '../src/scribe/CardFiling.mjs';
import { ScribeCategory } from '../src/scribe/ScribeCategory.mjs';
import { ScribeKnowledge } from '../src/scribe/ScribeKnowledge.mjs';
import { ScribeLogCore } from '../src/scribe/ScribeLogCore.mjs';
import { ScribeReplay } from '../src/scribe/ScribeReplay.mjs';
import { CampaignModelSettings } from '../src/store/CampaignModelSettings.mjs';
import { CampaignProtocolCopy } from '../src/store/CampaignProtocolCopy.mjs';
import { CardEntryRules } from '../src/store/CardEntryRules.mjs';
import { CharacterCard } from '../src/store/CharacterCard.mjs';
import { ConflictError } from '../src/store/ConflictError.mjs';
import { FindingExcerpt } from '../src/store/FindingExcerpt.mjs';
import { RuleDefaults } from '../src/store/RuleDefaults.mjs';
import { SceneStyleProfile } from '../src/store/SceneStyleProfile.mjs';
import { SchemaUpgrades } from '../src/store/SchemaUpgrades.mjs';
import { WorldDefaultPool } from '../src/store/WorldDefaultPool.mjs';
import { WorldDefaults } from '../src/store/WorldDefaults.mjs';
import { AmbienceCadence } from '../src/store/enums/AmbienceCadence.mjs';
import { AvatarToken } from '../src/store/enums/AvatarToken.mjs';
import { CharacterTier } from '../src/store/enums/CharacterTier.mjs';
import { ContentCeiling } from '../src/store/enums/ContentCeiling.mjs';
import { CoverageReason } from '../src/store/enums/CoverageReason.mjs';
import { DirectorInitiative } from '../src/store/enums/DirectorInitiative.mjs';
import { EncounterNpcPresence } from '../src/store/enums/EncounterNpcPresence.mjs';
import { EntityRefKind } from '../src/store/enums/EntityRefKind.mjs';
import { EntryAuthor } from '../src/store/enums/EntryAuthor.mjs';
import { EntryKind } from '../src/store/enums/EntryKind.mjs';
import { EntryState } from '../src/store/enums/EntryState.mjs';
import { FindingKind } from '../src/store/enums/FindingKind.mjs';
import { FindingStatus } from '../src/store/enums/FindingStatus.mjs';
import { FlashbackMode } from '../src/store/enums/FlashbackMode.mjs';
import { ProposalAction } from '../src/store/enums/ProposalAction.mjs';
import { ProposalState } from '../src/store/enums/ProposalState.mjs';
import { PovTightness } from '../src/store/enums/PovTightness.mjs';
import { ProseDensity } from '../src/store/enums/ProseDensity.mjs';
import { ProsePov } from '../src/store/enums/ProsePov.mjs';
import { ProseTense } from '../src/store/enums/ProseTense.mjs';
import { ReasoningEffort } from '../src/store/enums/ReasoningEffort.mjs';
import { RefusalPolicy } from '../src/store/enums/RefusalPolicy.mjs';
import { ReplyLength } from '../src/store/enums/ReplyLength.mjs';
import { RoundCharacterState } from '../src/store/enums/RoundCharacterState.mjs';
import { RoundState } from '../src/store/enums/RoundState.mjs';
import { SceneSetting } from '../src/store/enums/SceneSetting.mjs';
import { SceneStyle } from '../src/store/enums/SceneStyle.mjs';
import { SceneType } from '../src/store/enums/SceneType.mjs';
import { ShowTell } from '../src/store/enums/ShowTell.mjs';
import { SpeakerType } from '../src/store/enums/SpeakerType.mjs';
import { SpendStage } from '../src/store/enums/SpendStage.mjs';
import { TimeOfDay } from '../src/store/enums/TimeOfDay.mjs';
import { TurnMode } from '../src/store/enums/TurnMode.mjs';
import { TurnRole } from '../src/store/enums/TurnRole.mjs';
import { VocabularyRegister } from '../src/store/enums/VocabularyRegister.mjs';
import { WorldsServer } from '../src/server.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';

const tempDirs = [];

const BrainSettings = Object.freeze({
  PaddedModel: '  vendor/brain-model  ',
  TrimmedModel: 'vendor/brain-model',
  OtherModel: 'vendor/other-model',
  DefaultTurns: 50,
  OtherOdds: 2,
  MinTurns: 10,
  HugeTurns: Number.MAX_SAFE_INTEGER,
  InvalidTurns: Object.freeze([9, 10.5, '10', null, Number.NaN, Number.POSITIVE_INFINITY, 0, -50]),
  TurnsRefusal: 'brainRoundTurns must be an integer of at least 10.',
  TempPrefix: 'worlds-store-brain-settings-',
  DbName: 'old-settings.sqlite',
  ModelsKey: 'models',
  Blank: '',
  SlotKeys: Object.freeze([
    'director',
    'composer',
    'main',
    'recurring',
    'scribe',
    'pedant',
    'muse',
    'bookPass',
    'brainRound',
    'proseFallback',
    'logicFallback',
  ]),
  MemoryDb: ':memory:',
  InsertSettingSql: 'INSERT INTO settings (key, value_json) VALUES (?, ?)',
  UnknownKey: 'unknownKey',
  UnknownValue: 1,
  OldModels: Object.freeze({
    director: 'old/director',
    composer: 'old/composer',
    main: 'old/main',
    recurring: 'old/recurring',
    scribe: 'old/scribe',
  }),
});

/**
 * @param {string} location
 * @param {number} sceneNumber
 * @param {Array<string>} presentIds
 * @param {Array<string>} [remoteIds]
 * @returns {object}
 */
function buildSceneState(location, sceneNumber, presentIds, remoteIds = []) {
  return {
    sceneNumber,
    day: 1,
    timeLabel: 'Evening',
    slotMinutes: 0,
    dayOfWeek: null,
    location,
    sceneType: SceneType.Public,
    busyLevel: null,
    setting: null,
    placeType: null,
    dealtStreetLife: [],
    ambienceDeck: [],
    lastTurnAmbience: [],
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

after(() => {
  for (const tempDir of tempDirs) {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

describe('Store enums', () => {
  it('freezes all enums, labels valid values, and throws RangeError on invalid values', () => {
    const enumEntries = [
      { enumObject: CharacterTier, expectedCases: ['main', 'recurring'] },
      { enumObject: AvatarToken, expectedCases: ['sage', 'rose', 'amber', 'slate', 'plum', 'teal', 'indigo', 'coral'] },
      { enumObject: TurnRole, expectedCases: ['user', 'assistant'] },
      { enumObject: TurnMode, expectedCases: ['normal', 'narrator', 'encounter'] },
      { enumObject: SpeakerType, expectedCases: ['narrator', 'character', 'player'] },
      { enumObject: SceneType, expectedCases: ['public', 'private'] },
      { enumObject: SceneStyle, expectedCases: SceneStyle.AllValues },
      { enumObject: FindingKind, expectedCases: ['contradiction', 'secret_leak', 'name_mismatch'] },
      { enumObject: FindingStatus, expectedCases: ['open', 'dismissed', 'ruled', 'told'] },
      { enumObject: SpendStage, expectedCases: ['director', 'mind', 'composer', 'scribe', 'pedant', 'muse'] },
      { enumObject: EntryKind, expectedCases: EntryKind.AllValues },
      { enumObject: EntryAuthor, expectedCases: EntryAuthor.AllValues },
      { enumObject: EntryState, expectedCases: EntryState.AllValues },
    ];

    for (const entry of enumEntries) {
      assert.equal(Object.isFrozen(entry.enumObject), true);
      for (const caseValue of entry.expectedCases) {
        const label = entry.enumObject.label(caseValue);
        assert.equal(typeof label, 'string');
        assert.ok(label.length > 0);
      }
      assert.throws(() => entry.enumObject.label('invalid_case'), RangeError);
      assert.throws(() => entry.enumObject.label('toString'), RangeError);
      assert.throws(() => entry.enumObject.label('__proto__'), RangeError);
      assert.throws(() => entry.enumObject.label(null), RangeError);
    }
  });
});

describe('SqliteStore settings and campaigns', () => {
  it('manages settings defaults, ignores undefined keys, and rejects API keys or invalid numbers', () => {
    const store = new SqliteStore(':memory:');
    try {
      assert.equal(store.getLocalChangeSeq(), 0);

      const defaults = store.getSettings();
      assert.deepEqual(defaults, {
        models: Object.fromEntries(BrainSettings.SlotKeys.map((slotKey) => [slotKey, BrainSettings.Blank])),
        sampling: Object.fromEntries(
          Object.entries(SAMPLING_STORE_SUITE.Defaults).map(([slotKey, slotValues]) => [slotKey, { ...slotValues }]),
        ),
        sceneStyles: { ...SceneStyle.Defaults },
        sceneStyleProfiles: Object.fromEntries(
          SceneStyle.EditableValues.map((style) => [style, SceneStyleProfile.defaultProfile(style)]),
        ),
        publicOdds: 8,
        privateOdds: 30,
        scribeInterval: 1,
        pedantEnabled: true,
        dailyWarnUsd: null,
        maxRepliesPerCharacter: 1,
        replyReserve: 3000,
        brainRoundTurns: SqliteStore.Settings.BrainRoundTurnsDefault,
        brainRoundAutoApply: SqliteStore.Settings.BrainRoundAutoApplyDefault,
        soloDirectorHistoryTurns: SqliteStore.Settings.SoloDirectorHistoryTurnsDefault,
        bookPassInterval: SqliteStore.Settings.BookPassIntervalDefault,
        avatarImageModel: '',
        sceneImageModel: '',
        imageModeration: null,
        imageSafetyTolerance: null,
      });

      const updated = store.updateSettings({
        models: { director: 'openrouter/fast', main: 'openrouter/main', composer: undefined },
        publicOdds: 0,
        privateOdds: undefined,
        scribeInterval: 0,
        pedantEnabled: false,
        dailyWarnUsd: 2.5,
      });
      assert.equal(updated.models.director, 'openrouter/fast');
      assert.equal(updated.models.main, 'openrouter/main');
      assert.equal(updated.models.composer, '');
      assert.equal(updated.publicOdds, 0);
      assert.equal(updated.privateOdds, 30);
      assert.equal(updated.scribeInterval, 0);
      assert.equal(updated.pedantEnabled, false);
      assert.equal(updated.dailyWarnUsd, 2.5);
      assert.equal(store.getLocalChangeSeq(), 1);

      const noOpUndefined = store.updateSettings({
        publicOdds: undefined,
        models: { director: undefined },
      });
      assert.equal(noOpUndefined.publicOdds, 0);
      assert.equal(noOpUndefined.models.director, 'openrouter/fast');
      assert.equal(store.getLocalChangeSeq(), 1);

      const secondUpdate = store.updateSettings({ models: { scribe: 'openrouter/scribe' } });
      assert.equal(secondUpdate.models.director, 'openrouter/fast');
      assert.equal(secondUpdate.models.scribe, 'openrouter/scribe');

      assert.throws(() => store.updateSettings({ openRouterApiKey: 'sk-leak' }), RangeError);
      assert.throws(() => store.updateSettings({ publicOdds: -1 }), RangeError);
      assert.throws(() => store.updateSettings({ dailyWarnUsd: Number.NaN }), RangeError);
      assert.throws(() => store.updateSettings({ dailyWarnUsd: -0.01 }), RangeError);
      assert.throws(() => store.updateSettings({ models: { unknown: 'x' } }), RangeError);
      for (const invalidValue of [0, 1.5, '3', null, -2]) {
        assert.throws(() => store.updateSettings({ maxRepliesPerCharacter: invalidValue }), RangeError);
        assert.throws(() => store.updateSettings({ replyReserve: invalidValue }), RangeError);
      }
      const reply = store.updateSettings({ maxRepliesPerCharacter: 2, replyReserve: 4096 });
      assert.equal(reply.maxRepliesPerCharacter, 2);
      assert.equal(reply.replyReserve, 4096);
      assert.equal(store.updateSettings({ maxRepliesPerCharacter: 5 }).maxRepliesPerCharacter, 5);
      assert.throws(() => store.updateSettings({ maxRepliesPerCharacter: 6 }), RangeError);
      assert.equal(store.updateSettings({ replyReserve: 1000000 }).replyReserve, 1000000);

      const sceneModelFixture = Object.freeze({
        PaddedModel: '  google/gemini-2.5-flash-image-preview  ',
        TrimmedModel: 'google/gemini-2.5-flash-image-preview',
        NonStringValue: 42,
        MultilineModel: 'google/gemini\nflash',
        NulByteModel: 'google/gemini\0flash',
      });
      const updatedSceneModel = store.updateSettings({ sceneImageModel: sceneModelFixture.PaddedModel });
      assert.equal(updatedSceneModel.sceneImageModel, sceneModelFixture.TrimmedModel);
      const seqAfterSceneModel = store.getLocalChangeSeq();
      store.updateSettings({ sceneImageModel: sceneModelFixture.TrimmedModel });
      assert.equal(store.getLocalChangeSeq(), seqAfterSceneModel);
      assert.throws(() => store.updateSettings({ sceneImageModel: sceneModelFixture.NonStringValue }), TypeError);
      assert.throws(() => store.updateSettings({ sceneImageModel: sceneModelFixture.MultilineModel }), RangeError);
      assert.throws(() => store.updateSettings({ sceneImageModel: sceneModelFixture.NulByteModel }), RangeError);

      const providerOptionFixture = Object.freeze({
        ModerationAuto: 'auto',
        ModerationLow: 'low',
        ModerationUnknown: 'strict',
        ModerationNonString: 123,
        ToleranceMin: 0,
        ToleranceFive: 5,
        ToleranceMax: 6,
        ToleranceNegative: -1,
        ToleranceOverflow: 7,
        ToleranceFloat: 2.5,
        ToleranceString: '5',
        ToleranceBool: true,
      });
      const updatedModeration = store.updateSettings({ imageModeration: providerOptionFixture.ModerationLow });
      assert.equal(updatedModeration.imageModeration, providerOptionFixture.ModerationLow);
      const seqAfterModeration = store.getLocalChangeSeq();
      store.updateSettings({ imageModeration: providerOptionFixture.ModerationLow });
      assert.equal(store.getLocalChangeSeq(), seqAfterModeration);
      const updatedModerationAuto = store.updateSettings({ imageModeration: providerOptionFixture.ModerationAuto });
      assert.equal(updatedModerationAuto.imageModeration, providerOptionFixture.ModerationAuto);
      const resetModeration = store.updateSettings({ imageModeration: null });
      assert.equal(resetModeration.imageModeration, null);
      const seqAfterModerationReset = store.getLocalChangeSeq();
      store.updateSettings({ imageModeration: null });
      assert.equal(store.getLocalChangeSeq(), seqAfterModerationReset);
      assert.throws(() => store.updateSettings({ imageModeration: providerOptionFixture.ModerationNonString }), TypeError);
      assert.throws(() => store.updateSettings({ imageModeration: providerOptionFixture.ToleranceBool }), TypeError);
      assert.throws(() => store.updateSettings({ imageModeration: providerOptionFixture.ModerationUnknown }), RangeError);

      const updatedTolerance = store.updateSettings({ imageSafetyTolerance: providerOptionFixture.ToleranceFive });
      assert.equal(updatedTolerance.imageSafetyTolerance, providerOptionFixture.ToleranceFive);
      const seqAfterTolerance = store.getLocalChangeSeq();
      store.updateSettings({ imageSafetyTolerance: providerOptionFixture.ToleranceFive });
      assert.equal(store.getLocalChangeSeq(), seqAfterTolerance);
      assert.equal(
        store.updateSettings({ imageSafetyTolerance: providerOptionFixture.ToleranceMin }).imageSafetyTolerance,
        providerOptionFixture.ToleranceMin,
      );
      assert.equal(
        store.updateSettings({ imageSafetyTolerance: providerOptionFixture.ToleranceMax }).imageSafetyTolerance,
        providerOptionFixture.ToleranceMax,
      );
      const resetTolerance = store.updateSettings({ imageSafetyTolerance: null });
      assert.equal(resetTolerance.imageSafetyTolerance, null);
      const seqAfterToleranceReset = store.getLocalChangeSeq();
      store.updateSettings({ imageSafetyTolerance: null });
      assert.equal(store.getLocalChangeSeq(), seqAfterToleranceReset);
      assert.throws(() => store.updateSettings({ imageSafetyTolerance: providerOptionFixture.ToleranceString }), TypeError);
      assert.throws(() => store.updateSettings({ imageSafetyTolerance: providerOptionFixture.ToleranceBool }), TypeError);
      assert.throws(() => store.updateSettings({ imageSafetyTolerance: providerOptionFixture.ToleranceNegative }), RangeError);
      assert.throws(() => store.updateSettings({ imageSafetyTolerance: providerOptionFixture.ToleranceOverflow }), RangeError);
      assert.throws(() => store.updateSettings({ imageSafetyTolerance: providerOptionFixture.ToleranceFloat }), RangeError);
      assert.throws(() => store.updateSettings({ imageSafetyTolerance: Number.NaN }), RangeError);

      assert.equal(store.getSettings().maxRepliesPerCharacter, 5);
    } finally {
      store.close();
    }
  });

  it('saves and trims the brainRound slot, validates brainRoundTurns, and keeps both through other saves', () => {
    const store = new SqliteStore(BrainSettings.MemoryDb);
    try {
      const saved = store.updateSettings({ models: { brainRound: BrainSettings.PaddedModel } });
      assert.equal(saved.models.brainRound, BrainSettings.TrimmedModel);
      assert.equal(saved.models.director, BrainSettings.Blank);
      assert.equal(saved.brainRoundTurns, BrainSettings.DefaultTurns);

      const afterOtherSave = store.updateSettings({
        models: { director: BrainSettings.OtherModel },
        publicOdds: BrainSettings.OtherOdds,
      });
      assert.equal(afterOtherSave.models.brainRound, BrainSettings.TrimmedModel);
      assert.equal(afterOtherSave.brainRoundTurns, BrainSettings.DefaultTurns);

      const slotPatchKeepsOthers = store.updateSettings({ models: { brainRound: BrainSettings.Blank } });
      assert.equal(slotPatchKeepsOthers.models.brainRound, BrainSettings.Blank);
      assert.equal(slotPatchKeepsOthers.models.director, BrainSettings.OtherModel);
      assert.throws(() => store.updateSettings({ models: { brainRound: null } }), TypeError);

      assert.equal(store.updateSettings({ brainRoundTurns: BrainSettings.MinTurns }).brainRoundTurns, BrainSettings.MinTurns);
      assert.equal(store.updateSettings({ brainRoundTurns: BrainSettings.HugeTurns }).brainRoundTurns, BrainSettings.HugeTurns);
      const seqBeforeRefusals = store.getLocalChangeSeq();
      for (const invalidValue of BrainSettings.InvalidTurns) {
        assert.throws(
          () => store.updateSettings({ brainRoundTurns: invalidValue }),
          new RangeError(BrainSettings.TurnsRefusal),
        );
      }
      assert.throws(() => store.updateSettings({ brainRoundTurns: undefined, [BrainSettings.UnknownKey]: BrainSettings.UnknownValue }), RangeError);
      assert.equal(store.updateSettings({ brainRoundTurns: undefined }).brainRoundTurns, BrainSettings.HugeTurns);
      assert.equal(store.getLocalChangeSeq(), seqBeforeRefusals);
    } finally {
      store.close();
    }
  });

  it('reads an existing database with five stored slots and no turns row as a blank slot and 50', () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), BrainSettings.TempPrefix));
    tempDirs.push(tempDir);
    const dbPath = path.join(tempDir, BrainSettings.DbName);
    const seedStore = new SqliteStore(dbPath);
    seedStore.close();
    const rawDb = new DatabaseSync(dbPath);
    try {
      rawDb.prepare(BrainSettings.InsertSettingSql).run(
        BrainSettings.ModelsKey,
        JSON.stringify(BrainSettings.OldModels),
      );
    } finally {
      rawDb.close();
    }
    const store = new SqliteStore(dbPath);
    try {
      const before = store.getSettings();
      const blankNewSlots = {
        pedant: BrainSettings.Blank,
        muse: BrainSettings.Blank,
        bookPass: BrainSettings.Blank,
        proseFallback: BrainSettings.Blank,
        logicFallback: BrainSettings.Blank,
      };
      assert.deepEqual(before.models, { ...BrainSettings.OldModels, ...blankNewSlots, brainRound: BrainSettings.Blank });
      assert.equal(before.brainRoundTurns, BrainSettings.DefaultTurns);

      const afterOtherSave = store.updateSettings({ publicOdds: BrainSettings.OtherOdds });
      assert.deepEqual(afterOtherSave.models, { ...BrainSettings.OldModels, ...blankNewSlots, brainRound: BrainSettings.Blank });
      assert.equal(afterOtherSave.brainRoundTurns, BrainSettings.DefaultTurns);

      const afterSlotSave = store.updateSettings({ models: { brainRound: BrainSettings.TrimmedModel } });
      assert.deepEqual(afterSlotSave.models, { ...BrainSettings.OldModels, ...blankNewSlots, brainRound: BrainSettings.TrimmedModel });
    } finally {
      store.close();
    }
  });

  it('validates soloDirectorHistoryTurns in [2, 100], defaults to 24, and preserves saved value on refusals', () => {
    const SoloHistorySuite = Object.freeze({
      MemoryDb: ':memory:',
      DefaultTurns: SqliteStore.Settings.SoloDirectorHistoryTurnsDefault,
      MinTurns: SqliteStore.Settings.SoloDirectorHistoryTurnsMin,
      MaxTurns: SqliteStore.Settings.SoloDirectorHistoryTurnsMax,
      OtherOdds: 2,
      InvalidTurns: Object.freeze([1, 101, 12.5, '24', null, Number.NaN, Number.POSITIVE_INFINITY, 0, -5]),
      TurnsRefusal: 'soloDirectorHistoryTurns must be an integer from 2 to 100.',
      UnknownKey: 'unknownKey',
      UnknownValue: 1,
    });
    const store = new SqliteStore(SoloHistorySuite.MemoryDb);
    try {
      assert.equal(store.getSettings().soloDirectorHistoryTurns, SoloHistorySuite.DefaultTurns);
      assert.equal(
        store.updateSettings({ soloDirectorHistoryTurns: SoloHistorySuite.MinTurns }).soloDirectorHistoryTurns,
        SoloHistorySuite.MinTurns,
      );
      assert.equal(
        store.updateSettings({ soloDirectorHistoryTurns: SoloHistorySuite.DefaultTurns }).soloDirectorHistoryTurns,
        SoloHistorySuite.DefaultTurns,
      );
      assert.equal(
        store.updateSettings({ soloDirectorHistoryTurns: SoloHistorySuite.MaxTurns }).soloDirectorHistoryTurns,
        SoloHistorySuite.MaxTurns,
      );
      const seqBeforeRefusals = store.getLocalChangeSeq();
      for (const invalidValue of SoloHistorySuite.InvalidTurns) {
        assert.throws(
          () => store.updateSettings({ soloDirectorHistoryTurns: invalidValue }),
          new RangeError(SoloHistorySuite.TurnsRefusal),
        );
      }
      assert.throws(
        () => store.updateSettings({
          soloDirectorHistoryTurns: undefined,
          [SoloHistorySuite.UnknownKey]: SoloHistorySuite.UnknownValue,
        }),
        RangeError,
      );
      assert.equal(
        store.updateSettings({ soloDirectorHistoryTurns: undefined }).soloDirectorHistoryTurns,
        SoloHistorySuite.MaxTurns,
      );
      assert.equal(store.getLocalChangeSeq(), seqBeforeRefusals);
      assert.equal(
        store.updateSettings({ publicOdds: SoloHistorySuite.OtherOdds }).soloDirectorHistoryTurns,
        SoloHistorySuite.MaxTurns,
      );
    } finally {
      store.close();
    }
  });

  it('paginates campaigns, validates scene state invariants, and deletes campaigns cleanly', () => {
    const store = new SqliteStore(':memory:');
    try {
      store.updateSettings({ publicOdds: 12, privateOdds: 40, scribeInterval: 5 });
      const createdIds = [];
      for (let index = 0; index < 30; index += 1) {
        const campaign = store.createCampaign({
          title: `Chronicle ${index + 1}`,
          premise: 'Fictional frontier tale.',
        });
        assert.equal(campaign.encounterPublicOdds, 12);
        assert.equal(campaign.encounterPrivateOdds, 40);
        assert.equal(campaign.scribeInterval, 5);
        createdIds.push(campaign.id);
      }

      const firstPage = store.listCampaigns({ limit: 20 });
      assert.equal(firstPage.total, 30);
      assert.equal(firstPage.items.length, 20);
      assert.notEqual(firstPage.nextCursor, null);

      const secondPage = store.listCampaigns({ limit: 20, after: firstPage.nextCursor });
      assert.equal(secondPage.total, 30);
      assert.equal(secondPage.items.length, 10);
      assert.equal(secondPage.nextCursor, null);

      const collectedIds = new Set([
        ...firstPage.items.map((item) => item.id),
        ...secondPage.items.map((item) => item.id),
      ]);
      assert.equal(collectedIds.size, 30);

      const targetId = createdIds[0];
      const otherId = createdIds[1];
      const hero = store.createCharacter(targetId, {
        slug: 'rowan',
        name: 'Rowan',
        isPlayer: true,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Sage,
      });
      const outsider = store.createCharacter(otherId, {
        slug: 'rowan',
        name: 'Rowan Other',
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Rose,
      });

      assert.throws(
        () => store.updateCampaign(targetId, { playerCharacterId: outsider.id }),
        RangeError,
      );
      assert.throws(
        () => store.updateCampaign(targetId, {
          sceneState: buildSceneState('Harbor', 1, [hero.id], [hero.id]),
        }),
        /both present and remote/,
      );
      assert.throws(
        () => store.updateCampaign(targetId, {
          sceneState: buildSceneState('Harbor', 1, [hero.id, hero.id]),
        }),
        /duplicate entry/,
      );
      assert.throws(
        () => store.updateCampaign(targetId, {
          sceneState: { activeWalkOns: ['   '] },
        }),
        /non-empty strings/,
      );

      const updatedTarget = store.updateCampaign(targetId, { playerCharacterId: hero.id });
      assert.equal(updatedTarget.playerCharacterId, hero.id);

      const spendRow = store.recordSpend({
        campaignId: targetId,
        stage: SpendStage.Director,
        model: 'openrouter/director',
        promptTokens: 100,
        completionTokens: 50,
        costUsd: 0.015,
        createdAt: '2026-11-24T12:00:00.000Z',
      });

      store.commitTurnPair({
        campaignId: targetId,
        userTurn: { mode: TurnMode.Normal, rawText: 'Hello.', witnessIds: [hero.id] },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: hero.id,
          speakerName: 'Rowan',
          text: 'Hello.',
        },
        assistantTurn: { mode: TurnMode.Normal, rawText: 'Wind blows.', witnessIds: [hero.id] },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: hero.id,
            speakerName: 'Rowan',
            text: 'Silence.',
          },
        ],
        nextSceneState: buildSceneState('Harbor', 1, [hero.id]),
        spendIds: [spendRow.id],
      });

      assert.equal(store.deleteCampaign(targetId), true);
      assert.equal(store.deleteCampaign(targetId), false);
      assert.equal(store.getCampaign(targetId), null);
      assert.deepEqual(store.getDailySpend('2026-11-24'), {
        totalUsd: 0.015,
        unpricedCount: 0,
        callCount: 1,
      });
    } finally {
      store.close();
    }
  });
});

describe('SqliteStore characters and deletion guards', () => {
  it('enforces unique slug per campaign and blocks deleting characters referenced anywhere', () => {
    const store = new SqliteStore(':memory:');
    try {
      const campaignAlpha = store.createCampaign({ title: 'Alpha' });
      const campaignBeta = store.createCampaign({ title: 'Beta' });

      const lyra = store.createCharacter(campaignAlpha.id, {
        slug: 'lyra_01',
        name: 'Lyra Vance',
        aliases: ['Lye'],
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Plum,
      });
      assert.equal(lyra.avatarInitials, 'LV');

      const lyraBeta = store.createCharacter(campaignBeta.id, {
        slug: 'lyra_01',
        name: 'Lyra Twin',
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Teal,
      });
      assert.equal(lyraBeta.slug, 'lyra_01');

      assert.throws(
        () => store.createCharacter(campaignAlpha.id, {
          slug: 'lyra_01',
          name: 'Duplicate Slug',
          tier: CharacterTier.Main,
          avatarToken: AvatarToken.Amber,
        }),
        /UNIQUE constraint failed/,
      );

      const badSlugs = ['', 'Upper', '-dash', '_under', 'has space', 'a'.repeat(49)];
      for (const badSlug of badSlugs) {
        assert.throws(
          () => store.createCharacter(campaignAlpha.id, {
            slug: badSlug,
            name: 'Invalid',
            tier: CharacterTier.Main,
            avatarToken: AvatarToken.Sage,
          }),
          RangeError,
        );
      }

      assert.throws(
        () => store.createCharacter(campaignAlpha.id, {
          slug: 'bram',
          name: 'Bram',
          tier: 'walkon',
          avatarToken: AvatarToken.Sage,
        }),
        RangeError,
      );
      assert.throws(
        () => store.createCharacter(campaignAlpha.id, {
          slug: 'bram',
          name: 'Bram',
          tier: CharacterTier.Main,
          avatarToken: 'neon-pink',
        }),
        RangeError,
      );

      const presentChar = store.createCharacter(campaignAlpha.id, {
        slug: 'corin',
        name: 'Corin',
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Coral,
      });
      const remoteChar = store.createCharacter(campaignAlpha.id, {
        slug: 'mira',
        name: 'Mira',
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Rose,
      });
      const turnWitnessChar = store.createCharacter(campaignAlpha.id, {
        slug: 'dara',
        name: 'Dara',
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Amber,
      });
      const beatWitnessChar = store.createCharacter(campaignAlpha.id, {
        slug: 'owen',
        name: 'Owen',
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Slate,
      });
      const findingSpeakerChar = store.createCharacter(campaignAlpha.id, {
        slug: 'sable',
        name: 'Sable',
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Indigo,
      });
      const unreferenced = store.createCharacter(campaignAlpha.id, {
        slug: 'tessa',
        name: 'Tessa',
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Coral,
      });
      assert.equal(store.deleteCharacter(campaignAlpha.id, unreferenced.id), true);

      const pair = store.commitTurnPair({
        campaignId: campaignAlpha.id,
        userTurn: {
          mode: TurnMode.Narrator,
          rawText: 'Night falls.',
          witnessIds: [turnWitnessChar.id],
        },
        userBeat: {
          speakerType: SpeakerType.Narrator,
          characterId: null,
          speakerName: 'Narrator',
          text: 'Night falls.',
          witnessIds: [],
        },
        assistantTurn: {
          mode: TurnMode.Narrator,
          rawText: 'Lyra nods.',
          witnessIds: [],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: lyra.id,
            speakerName: 'Lyra Vance',
            text: 'We move at dawn.',
            witnessIds: [beatWitnessChar.id],
          },
        ],
        nextSceneState: buildSceneState('Camp', 1, [presentChar.id], [remoteChar.id]),
      });

      store.insertFindings(campaignAlpha.id, pair.assistantTurn.id, [
        {
          kind: FindingKind.SecretLeak,
          speakerCharacterId: findingSpeakerChar.id,
          summary: 'Spoke about unseen letter.',
        },
      ]);

      const referencedIds = [
        lyra.id,
        presentChar.id,
        remoteChar.id,
        turnWitnessChar.id,
        beatWitnessChar.id,
        findingSpeakerChar.id,
      ];
      for (const referencedId of referencedIds) {
        assert.throws(
          () => store.deleteCharacter(campaignAlpha.id, referencedId),
          /Cannot delete referenced character/,
        );
      }

      const archivedLyra = store.updateCharacter(campaignAlpha.id, lyra.id, { archived: true });
      assert.equal(archivedLyra.archived, true);
      assert.equal(store.listCharacters(campaignAlpha.id).total, 5);
      assert.equal(store.listCharacters(campaignAlpha.id, { includeArchived: true }).total, 6);
    } finally {
      store.close();
    }
  });

  it('enforces unique trimmed character names via assertUniqueCharacterName, updateCharacter, and createCampaignFromWizard while allowing createCharacter homonyms', () => {
    const NameGuardSuite = Object.freeze({
      MemoryDb: ':memory:',
      AlphaTitle: 'Alpha Keep',
      BetaTitle: 'Beta Harbor',
      WizardTitle: 'Wizard Keep',
      LyraSlug: 'lyra',
      LyraName: 'Lyra Vance',
      LyraPaddedName: '  Lyra Vance  ',
      LyraLowerName: 'lyra vance',
      LyraHomonymSlug: 'lyra_homonym',
      BramSlug: 'bram',
      BramName: 'Bram',
      BramLowerName: 'bram',
      ArchivedSlug: 'tessa',
      ArchivedName: 'Tessa',
      OtherCampaignSlug: 'lyra_beta',
      WizardPlayerSlug: 'frost',
      WizardPlayerName: 'Frost',
      WizardCastOneSlug: 'viola',
      WizardCastOneName: 'Viola',
      WizardCastTwoSlug: 'viola_twin',
      WizardCastFrostSlug: 'frost_twin',
      EmptyString: '   ',
      DuplicateLyraMessage: 'A character named Lyra Vance already exists in Alpha Keep.',
      DuplicateTessaMessage: 'A character named Tessa already exists in Alpha Keep.',
      DuplicateWizardFrostMessage: 'A character named Frost already exists in Wizard Keep.',
      DuplicateWizardViolaMessage: 'A character named Viola already exists in Wizard Keep.',
    });
    const store = new SqliteStore(NameGuardSuite.MemoryDb);
    try {
      const alpha = store.createCampaign({ title: NameGuardSuite.AlphaTitle });
      const beta = store.createCampaign({ title: NameGuardSuite.BetaTitle });

      const lyra = store.createCharacter(alpha.id, {
        slug: NameGuardSuite.LyraSlug,
        name: NameGuardSuite.LyraName,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Plum,
      });
      const bram = store.createCharacter(alpha.id, {
        slug: NameGuardSuite.BramSlug,
        name: NameGuardSuite.BramName,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Sage,
      });
      store.createCharacter(alpha.id, {
        slug: NameGuardSuite.ArchivedSlug,
        name: NameGuardSuite.ArchivedName,
        archived: true,
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Slate,
      });

      assert.throws(
        () => store.assertUniqueCharacterName(alpha.id, NameGuardSuite.LyraPaddedName),
        (error) => error instanceof ConflictError && error.message === NameGuardSuite.DuplicateLyraMessage,
      );
      assert.throws(
        () => store.assertUniqueCharacterName(alpha.id, NameGuardSuite.ArchivedName),
        (error) => error instanceof ConflictError && error.message === NameGuardSuite.DuplicateTessaMessage,
      );
      store.assertUniqueCharacterName(alpha.id, NameGuardSuite.LyraPaddedName, lyra.id);
      store.assertUniqueCharacterName(alpha.id, NameGuardSuite.LyraLowerName);
      store.assertUniqueCharacterName(beta.id, NameGuardSuite.LyraName);

      assert.throws(() => store.assertUniqueCharacterName(NameGuardSuite.EmptyString, NameGuardSuite.LyraName), RangeError);
      assert.throws(() => store.assertUniqueCharacterName(alpha.id, NameGuardSuite.EmptyString), RangeError);
      assert.throws(
        () => store.assertUniqueCharacterName(alpha.id, NameGuardSuite.LyraName, NameGuardSuite.EmptyString),
        RangeError,
      );

      assert.throws(
        () => store.updateCharacter(alpha.id, bram.id, { name: NameGuardSuite.LyraPaddedName }),
        (error) => error instanceof ConflictError && error.message === NameGuardSuite.DuplicateLyraMessage,
      );
      assert.throws(
        () => store.updateCharacter(alpha.id, bram.id, { name: NameGuardSuite.ArchivedName }),
        (error) => error instanceof ConflictError && error.message === NameGuardSuite.DuplicateTessaMessage,
      );

      const selfUpdated = store.updateCharacter(alpha.id, lyra.id, { name: NameGuardSuite.LyraPaddedName });
      assert.equal(selfUpdated.name, NameGuardSuite.LyraName);

      const bramLower = store.updateCharacter(alpha.id, bram.id, { name: NameGuardSuite.BramLowerName });
      assert.equal(bramLower.name, NameGuardSuite.BramLowerName);

      const homonym = store.createCharacter(alpha.id, {
        slug: NameGuardSuite.LyraHomonymSlug,
        name: NameGuardSuite.LyraName,
        tier: CharacterTier.Recurring,
        avatarToken: AvatarToken.Teal,
      });
      assert.equal(homonym.name, NameGuardSuite.LyraName);

      const campaignsBeforeWizard = store.listCampaigns().total;
      assert.throws(
        () => store.createCampaignFromWizard({
          title: NameGuardSuite.WizardTitle,
          player: { slug: NameGuardSuite.WizardPlayerSlug, name: NameGuardSuite.WizardPlayerName },
          cast: [{ slug: NameGuardSuite.WizardCastFrostSlug, name: NameGuardSuite.WizardPlayerName }],
        }),
        (error) => error instanceof ConflictError && error.message === NameGuardSuite.DuplicateWizardFrostMessage,
      );
      assert.equal(store.listCampaigns().total, campaignsBeforeWizard);

      assert.throws(
        () => store.createCampaignFromWizard({
          title: NameGuardSuite.WizardTitle,
          player: { slug: NameGuardSuite.WizardPlayerSlug, name: NameGuardSuite.WizardPlayerName },
          cast: [
            { slug: NameGuardSuite.WizardCastOneSlug, name: NameGuardSuite.WizardCastOneName },
            { slug: NameGuardSuite.WizardCastTwoSlug, name: NameGuardSuite.WizardCastOneName },
          ],
        }),
        (error) => error instanceof ConflictError && error.message === NameGuardSuite.DuplicateWizardViolaMessage,
      );
      assert.equal(store.listCampaigns().total, campaignsBeforeWizard);

      const betaLyra = store.createCharacter(beta.id, {
        slug: NameGuardSuite.OtherCampaignSlug,
        name: NameGuardSuite.LyraName,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Plum,
      });
      assert.equal(betaLyra.name, NameGuardSuite.LyraName);
    } finally {
      store.close();
    }
  });
});

describe('SqliteStore.listModelOverrides', () => {
  it('returns the distinct overrides of non-archived characters across campaigns and skips blanks', () => {
    const store = new SqliteStore(':memory:');
    try {
      const campaignAlpha = store.createCampaign({ title: 'Alpha' });
      const campaignBeta = store.createCampaign({ title: 'Beta' });
      assert.deepEqual(store.listModelOverrides(), []);

      store.createCharacter(campaignAlpha.id, { slug: 'one', name: 'One', modelOverride: 'a/shared' });
      store.createCharacter(campaignAlpha.id, { slug: 'two', name: 'Two', modelOverride: '   ' });
      store.createCharacter(campaignAlpha.id, { slug: 'three', name: 'Three' });
      store.createCharacter(campaignBeta.id, { slug: 'four', name: 'Four', modelOverride: '  a/shared  ' });
      store.createCharacter(campaignBeta.id, { slug: 'five', name: 'Five', modelOverride: 'b/other' });
      const archived = store.createCharacter(campaignBeta.id, { slug: 'six', name: 'Six', modelOverride: 'c/archived' });
      store.updateCharacter(campaignBeta.id, archived.id, { archived: true });

      assert.deepEqual(store.listModelOverrides().toSorted(), ['a/shared', 'b/other']);
    } finally {
      store.close();
    }
  });
});

describe('SqliteStore turns, beat editing, rollback, pagination, and Scribe tracking', () => {
  it('rolls back commitTurnPair completely on beat FK failure or invalid spendIds linking', () => {
    const store = new SqliteStore(':memory:');
    try {
      const initialSceneState = buildSceneState('Courtyard', 1, []);
      const campaign = store.createCampaign({
        title: 'Rollback Proof',
        sceneState: initialSceneState,
      });
      const otherCampaign = store.createCampaign({ title: 'Other' });
      const lyra = store.createCharacter(campaign.id, {
        slug: 'lyra',
        name: 'Lyra',
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Indigo,
      });
      const spend = store.recordSpend({
        campaignId: campaign.id,
        stage: SpendStage.Mind,
        model: 'openrouter/main',
        costUsd: 0.02,
      });
      const otherSpend = store.recordSpend({
        campaignId: otherCampaign.id,
        stage: SpendStage.Mind,
        model: 'openrouter/main',
        costUsd: 0.03,
      });
      const unscopedSpend = store.recordSpend({
        campaignId: null,
        stage: SpendStage.Director,
        model: 'openrouter/fast',
        costUsd: 0.01,
      });
      const seqBeforeFailure = store.getLocalChangeSeq();

      assert.throws(
        () => store.commitTurnPair({
          campaignId: campaign.id,
          userTurn: { mode: TurnMode.Normal, rawText: 'Walk inside.', witnessIds: [lyra.id] },
          userBeat: {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: 'Narrator',
            text: 'Walk inside.',
          },
          assistantTurn: {
            mode: TurnMode.Normal,
            rawText: 'Lyra speaks then phantom fails.',
            witnessIds: [lyra.id],
          },
          assistantBeats: [
            {
              speakerType: SpeakerType.Character,
              characterId: lyra.id,
              speakerName: 'Lyra',
              text: 'Wait here.',
            },
            {
              speakerType: SpeakerType.Character,
              characterId: 'nonexistent-character-uuid',
              speakerName: 'Phantom',
              text: 'Should trigger FK rollback.',
            },
          ],
          nextSceneState: buildSceneState('Hallway', 2, [lyra.id]),
          spendIds: [spend.id],
        }),
        /FOREIGN KEY constraint failed/,
      );

      const badSpendLists = [
        ['missing-spend-id'],
        [otherSpend.id],
        [spend.id, spend.id],
      ];
      for (const badSpendList of badSpendLists) {
        assert.throws(
          () => store.commitTurnPair({
            campaignId: campaign.id,
            userTurn: { mode: TurnMode.Normal, rawText: 'Retry.' },
            userBeat: {
              speakerType: SpeakerType.Narrator,
              characterId: null,
              speakerName: 'Narrator',
              text: 'Retry.',
            },
            assistantTurn: { mode: TurnMode.Normal, rawText: 'Reply.' },
            assistantBeats: [
              {
                speakerType: SpeakerType.Narrator,
                characterId: null,
                speakerName: 'Narrator',
                text: 'Reply.',
              },
            ],
            nextSceneState: buildSceneState('Hallway', 2, [lyra.id]),
            spendIds: badSpendList,
          }),
          /Unable to link spend entry/,
        );
      }

      assert.equal(store.listTurns(campaign.id).total, 0);
      assert.equal(store.getLatestTurnPair(campaign.id), null);
      assert.deepEqual(store.getCampaign(campaign.id).sceneState, initialSceneState);
      assert.equal(store.getLocalChangeSeq(), seqBeforeFailure);

      const committed = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: 'Good turn.' },
        userBeat: {
          speakerType: SpeakerType.Narrator,
          characterId: null,
          speakerName: 'Narrator',
          text: 'Good turn.',
        },
        assistantTurn: { mode: TurnMode.Normal, rawText: 'Good reply.' },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: 'Narrator',
            text: 'Good reply.',
          },
        ],
        nextSceneState: buildSceneState('Hallway', 2, [lyra.id]),
        spendIds: [spend.id, unscopedSpend.id],
      });
      assert.equal(committed.assistantTurn.seq, 2);

      assert.throws(
        () => store.commitTurnPair({
          campaignId: campaign.id,
          userTurn: { mode: TurnMode.Normal, rawText: 'Reuse spend.' },
          userBeat: {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: 'Narrator',
            text: 'Reuse spend.',
          },
          assistantTurn: { mode: TurnMode.Normal, rawText: 'Should fail.' },
          assistantBeats: [
            {
              speakerType: SpeakerType.Narrator,
              characterId: null,
              speakerName: 'Narrator',
              text: 'Should fail.',
            },
          ],
          nextSceneState: buildSceneState('Hallway', 2, [lyra.id]),
          spendIds: [spend.id],
        }),
        /Unable to link spend entry/,
      );
    } finally {
      store.close();
    }
  });

  it('edits single-beat and multi-beat turns via updateBeatText and clamps scribe_books.last_turn_seq on deletes', () => {
    const store = new SqliteStore(':memory:');
    try {
      const stateZero = buildSceneState('Gate', 1, []);
      const campaign = store.createCampaign({ title: 'Restore Test', sceneState: stateZero });
      const otherCampaign = store.createCampaign({ title: 'Other Campaign' });
      const bram = store.createCharacter(campaign.id, {
        slug: 'bram',
        name: 'Bram',
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Amber,
      });

      const stateOne = buildSceneState('Inn', 1, [bram.id]);
      const pairOne = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: 'Enter inn.', witnessIds: [bram.id] },
        userBeat: {
          speakerType: SpeakerType.Narrator,
          characterId: null,
          speakerName: 'Narrator',
          text: 'Enter inn.',
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: 'The fire crackles.\n\nWelcome in.',
          witnessIds: [bram.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: 'Narrator',
            text: 'The fire crackles.',
          },
          {
            speakerType: SpeakerType.Character,
            characterId: bram.id,
            speakerName: 'Bram',
            text: 'Welcome in.',
          },
        ],
        nextSceneState: stateOne,
      });

      const editedUser = store.updateBeatText(
        campaign.id,
        pairOne.userTurn.beats[0].id,
        'Step quietly into the inn.',
      );
      assert.equal(editedUser.rawText, 'Step quietly into the inn.');
      assert.equal(editedUser.beats[0].text, 'Step quietly into the inn.');

      const editedMulti = store.updateBeatText(
        campaign.id,
        pairOne.assistantTurn.beats[1].id,
        'Sit by the hearth.',
      );
      assert.equal(editedMulti.beats[0].text, 'The fire crackles.');
      assert.equal(editedMulti.beats[1].text, 'Sit by the hearth.');
      assert.equal(editedMulti.rawText, 'The fire crackles.\n\nSit by the hearth.');
      assert.equal(
        store.updateBeatText(otherCampaign.id, pairOne.assistantTurn.beats[1].id, 'Hijack'),
        null,
      );

      const stateTwo = buildSceneState('Cellar', 2, [bram.id]);
      const pairTwo = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Encounter, rawText: 'Head downstairs.', witnessIds: [bram.id] },
        userBeat: {
          speakerType: SpeakerType.Narrator,
          characterId: null,
          speakerName: 'Narrator',
          text: 'Head downstairs.',
        },
        assistantTurn: { mode: TurnMode.Encounter, rawText: 'A noise echoes.', witnessIds: [bram.id] },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: 'Narrator',
            text: 'A noise echoes.',
          },
        ],
        nextSceneState: stateTwo,
      });

      assert.equal(store.countTurnsSinceScribe(campaign.id), 2);
      assert.equal(store.markScribeDirty(campaign.id), false);

      assert.throws(
        () => store.saveScribeBook(campaign.id, { bookJson: 'null', lastTurnSeq: 0 }),
        TypeError,
      );
      assert.throws(
        () => store.saveScribeBook(campaign.id, { bookJson: '[]', lastTurnSeq: 0 }),
        TypeError,
      );
      assert.throws(
        () => store.saveScribeBook(campaign.id, { bookJson: '123', lastTurnSeq: 0 }),
        TypeError,
      );

      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify({ version: 1, entries: [] }),
        lastTurnSeq: pairTwo.assistantTurn.seq,
        dirty: false,
      });
      assert.equal(store.countTurnsSinceScribe(campaign.id), 0);
      assert.equal(store.markScribeDirty(campaign.id), true);
      assert.equal(store.getScribeBook(campaign.id).dirty, true);

      store.insertFindings(campaign.id, pairTwo.assistantTurn.id, [
        {
          kind: FindingKind.SecretLeak,
          subjectId: 'S1',
          subjectName: 'Bram',
          speakerCharacterId: bram.id,
          factId: 'F1',
          summary: 'Mentioned hidden cellar key.',
        },
      ]);
      assert.equal(store.listFindings(campaign.id).total, 1);

      const deletedPair = store.deleteLastTurnPair(campaign.id);
      assert.deepEqual(deletedPair.deletedSeqs, [pairTwo.userTurn.seq, pairTwo.assistantTurn.seq]);
      assert.deepEqual(deletedPair.restoredSceneState, stateOne);
      assert.deepEqual(store.getCampaign(campaign.id).sceneState, stateOne);
      assert.equal(store.getScribeBook(campaign.id).lastTurnSeq, pairOne.assistantTurn.seq);
      assert.equal(store.listFindings(campaign.id).total, 0);

      const replacementPair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: 'Ask Bram about the cellar.' },
        userBeat: {
          speakerType: SpeakerType.Narrator,
          characterId: null,
          speakerName: 'Narrator',
          text: 'Ask Bram about the cellar.',
        },
        assistantTurn: { mode: TurnMode.Normal, rawText: 'He shakes his head.' },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: bram.id,
            speakerName: 'Bram',
            text: 'Stay clear of those stairs.',
          },
        ],
        nextSceneState: stateOne,
      });
      assert.equal(store.countTurnsSinceScribe(campaign.id), 1);

      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify({ version: 1, entries: [] }),
        lastTurnSeq: replacementPair.assistantTurn.seq,
        dirty: false,
      });
      const deletedAssistant = store.deleteLastAssistantTurn(campaign.id);
      assert.equal(deletedAssistant.deletedTurnId, replacementPair.assistantTurn.id);
      assert.equal(store.getScribeBook(campaign.id).lastTurnSeq, replacementPair.userTurn.seq);

      assert.throws(() => store.deleteLastAssistantTurn(campaign.id), /not an assistant turn/);
      assert.throws(() => store.deleteLastTurnPair(campaign.id), /complete user and assistant pair/);
    } finally {
      store.close();
    }
  });

  it('paginates accurately across 60 turns with SQL ordering and cursors', () => {
    const store = new SqliteStore(':memory:');
    try {
      const campaign = store.createCampaign({ title: 'Sixty Turns' });
      for (let pairIndex = 0; pairIndex < 30; pairIndex += 1) {
        store.commitTurnPair({
          campaignId: campaign.id,
          userTurn: { mode: TurnMode.Normal, rawText: `User turn ${pairIndex + 1}` },
          userBeat: {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: 'Narrator',
            text: `User turn ${pairIndex + 1}`,
          },
          assistantTurn: { mode: TurnMode.Normal, rawText: `Assistant turn ${pairIndex + 1}` },
          assistantBeats: [
            {
              speakerType: SpeakerType.Narrator,
              characterId: null,
              speakerName: 'Narrator',
              text: `Beat A ${pairIndex + 1}`,
            },
            {
              speakerType: SpeakerType.Narrator,
              characterId: null,
              speakerName: 'Narrator',
              text: `Beat B ${pairIndex + 1}`,
            },
          ],
          nextSceneState: buildSceneState('Road', 1, []),
        });
      }

      const pageOne = store.listTurns(campaign.id, { limit: 25 });
      assert.equal(pageOne.total, 60);
      assert.equal(pageOne.items.length, 25);
      assert.equal(pageOne.items[0].seq, 60);
      assert.equal(pageOne.items[24].seq, 36);
      assert.equal(pageOne.nextCursor, 36);
      assert.equal(pageOne.items[0].beats.length, 2);
      assert.equal(pageOne.items[0].beats[0].seq, 1);
      assert.equal(pageOne.items[0].beats[1].seq, 2);

      const pageTwo = store.listTurns(campaign.id, { limit: 25, beforeSeq: pageOne.nextCursor });
      assert.equal(pageTwo.total, 60);
      assert.equal(pageTwo.items.length, 25);
      assert.equal(pageTwo.items[0].seq, 35);
      assert.equal(pageTwo.items[24].seq, 11);
      assert.equal(pageTwo.nextCursor, 11);

      const pageThree = store.listTurns(campaign.id, { limit: 25, beforeSeq: pageTwo.nextCursor });
      assert.equal(pageThree.total, 60);
      assert.equal(pageThree.items.length, 10);
      assert.equal(pageThree.items[0].seq, 10);
      assert.equal(pageThree.items[9].seq, 1);
      assert.equal(pageThree.nextCursor, null);

      assert.throws(() => store.listTurns(campaign.id, { limit: 0 }), RangeError);
      assert.throws(() => store.listTurns(campaign.id, { limit: 51 }), RangeError);
      assert.throws(() => store.listTurns(campaign.id, { beforeSeq: 0 }), RangeError);
    } finally {
      store.close();
    }
  });
});

describe('SqliteStore findings, spend aggregation, and vacuumInto', () => {
  it('filters findings by status, blocks cross-campaign speakerCharacterId, and resolves findings', () => {
    const store = new SqliteStore(':memory:');
    try {
      const campaign = store.createCampaign({ title: 'Pedant Test' });
      const otherCampaign = store.createCampaign({ title: 'Other Campaign' });
      const outsider = store.createCharacter(otherCampaign.id, {
        slug: 'outsider',
        name: 'Outsider',
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Rose,
      });
      const pair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: 'Ask about map.' },
        userBeat: { speakerType: SpeakerType.Narrator, characterId: null, speakerName: 'Narrator', text: 'Ask about map.' },
        assistantTurn: { mode: TurnMode.Normal, rawText: 'Map is burned.' },
        assistantBeats: [{ speakerType: SpeakerType.Narrator, characterId: null, speakerName: 'Narrator', text: 'Map is burned.' }],
        nextSceneState: buildSceneState('Study', 1, []),
      });

      const inserted = store.insertFindings(campaign.id, pair.assistantTurn.id, [
        { kind: FindingKind.Contradiction, summary: 'Map was intact yesterday.' },
        { kind: FindingKind.NameMismatch, summary: 'Called Rowan by wrong name.' },
      ]);
      assert.equal(inserted.length, 2);

      const ruled = store.resolveFinding(campaign.id, inserted[0].id, FindingStatus.Ruled);
      assert.equal(ruled.status, FindingStatus.Ruled);

      const openPage = store.listFindings(campaign.id, { status: FindingStatus.Open });
      assert.equal(openPage.total, 1);
      assert.equal(openPage.items[0].id, inserted[1].id);

      assert.throws(
        () => store.insertFindings(campaign.id, pair.assistantTurn.id, [{ kind: 'bogus', summary: 'x' }]),
        RangeError,
      );
      assert.throws(
        () => store.resolveFinding(campaign.id, inserted[1].id, 'bogus'),
        RangeError,
      );
      assert.throws(
        () => store.insertFindings(otherCampaign.id, pair.assistantTurn.id, [
          { kind: FindingKind.Contradiction, summary: 'Cross-campaign turn.' },
        ]),
        RangeError,
      );
      assert.throws(
        () => store.insertFindings(campaign.id, pair.assistantTurn.id, [
          {
            kind: FindingKind.SecretLeak,
            speakerCharacterId: outsider.id,
            summary: 'Cross-campaign speaker.',
          },
        ]),
        /Speaker character does not belong to campaign/,
      );
      assert.throws(
        () => store.recordSpend({
          campaignId: otherCampaign.id,
          turnId: pair.assistantTurn.id,
          stage: SpendStage.Pedant,
          model: 'openrouter/a',
          costUsd: 0.01,
        }),
        /Turn does not belong to campaign/,
      );
      assert.throws(
        () => store.recordSpend({
          campaignId: campaign.id,
          turnId: 'nonexistent-turn-id',
          stage: SpendStage.Pedant,
          model: 'openrouter/a',
          costUsd: 0.01,
        }),
        /Turn not found/,
      );
    } finally {
      store.close();
    }
  });

  it('aggregates daily spend across UTC day boundaries including 9999-12-31 and null costUsd calls', () => {
    const store = new SqliteStore(':memory:');
    try {
      store.recordSpend({
        stage: SpendStage.Director,
        model: 'openrouter/a',
        promptTokens: 50,
        completionTokens: 20,
        costUsd: 0.1,
        createdAt: '2026-11-23T23:59:59.999Z',
      });
      store.recordSpend({
        stage: SpendStage.Mind,
        model: 'openrouter/b',
        promptTokens: 200,
        completionTokens: 80,
        costUsd: 0.25,
        createdAt: '2026-11-24T00:00:00.000Z',
      });
      store.recordSpend({
        stage: SpendStage.Composer,
        model: 'openrouter/c',
        promptTokens: 300,
        completionTokens: 150,
        costUsd: null,
        createdAt: '2026-11-24T23:59:59Z',
      });
      store.recordSpend({
        stage: SpendStage.Scribe,
        model: 'openrouter/d',
        promptTokens: 120,
        completionTokens: 40,
        costUsd: 0.15,
        createdAt: '2026-11-24T23:59:59.999Z',
      });
      store.recordSpend({
        stage: SpendStage.Muse,
        model: 'openrouter/e',
        promptTokens: 60,
        completionTokens: 30,
        costUsd: 0.5,
        createdAt: '2026-11-25T00:00:00.000Z',
      });
      store.recordSpend({
        stage: SpendStage.Pedant,
        model: 'openrouter/f',
        promptTokens: 10,
        completionTokens: 10,
        costUsd: 0.07,
        createdAt: '9999-12-31T23:59:59.999Z',
      });

      const daySpend = store.getDailySpend('2026-11-24');
      assert.ok(Math.abs(daySpend.totalUsd - 0.4) < 1e-9);
      assert.equal(daySpend.unpricedCount, 1);
      assert.equal(daySpend.callCount, 3);

      const maxDateSpend = store.getDailySpend('9999-12-31');
      assert.ok(Math.abs(maxDateSpend.totalUsd - 0.07) < 1e-9);
      assert.equal(maxDateSpend.unpricedCount, 0);
      assert.equal(maxDateSpend.callCount, 1);

      assert.deepEqual(store.getDailySpend('2026-11-26'), {
        totalUsd: 0,
        unpricedCount: 0,
        callCount: 0,
      });

      assert.throws(() => store.getDailySpend('2026-02-30'), RangeError);
      assert.throws(() => store.getDailySpend('not-a-date'), RangeError);
      assert.throws(() => store.recordSpend({ stage: 'invalid', model: 'm' }), RangeError);
      assert.throws(() => store.recordSpend({ stage: SpendStage.Pedant, model: 'm', costUsd: -1 }), RangeError);
      assert.throws(() => store.recordSpend({ stage: SpendStage.Pedant, model: 'm', costUsd: Number.NaN }), RangeError);
    } finally {
      store.close();
    }
  });

  it('produces standalone WAL-complete snapshots via vacuumInto and blocks SQL injection or overwrite', () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'worlds-store-test-'));
    tempDirs.push(tempDir);
    const liveDbPath = path.join(tempDir, 'live.sqlite');
    const store = new SqliteStore(liveDbPath);
    try {
      const campaign = store.createCampaign({ title: 'WAL Snapshot Campaign' });
      store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: 'Uncheckpointed WAL turn.' },
        userBeat: {
          speakerType: SpeakerType.Narrator,
          characterId: null,
          speakerName: 'Narrator',
          text: 'Uncheckpointed WAL turn.',
        },
        assistantTurn: { mode: TurnMode.Normal, rawText: 'Captured in snapshot.' },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: 'Narrator',
            text: 'Captured in snapshot.',
          },
        ],
        nextSceneState: buildSceneState('Dock', 1, []),
      });

      const snapshotPath = path.join(tempDir, 'snapshot.sqlite');
      store.vacuumInto(snapshotPath);

      assert.throws(() => store.vacuumInto(snapshotPath), /already exists/);
      assert.throws(() => store.vacuumInto(`${snapshotPath}\0bad`), RangeError);

      const injectedPath = path.join(tempDir, "evil'; DROP TABLE campaigns; --.sqlite");
      store.vacuumInto(injectedPath);
      assert.equal(fs.existsSync(injectedPath), true);
      assert.equal(store.getCampaign(campaign.id).title, 'WAL Snapshot Campaign');

      const isolatedCopyPath = path.join(tempDir, 'isolated-copy.sqlite');
      fs.copyFileSync(snapshotPath, isolatedCopyPath);
      const snapshotDb = new DatabaseSync(isolatedCopyPath, { readOnly: true });
      try {
        const campaignRow = snapshotDb.prepare('SELECT title FROM campaigns WHERE id = ?').get(campaign.id);
        const turnCountRow = snapshotDb.prepare('SELECT COUNT(*) AS turn_count FROM turns WHERE campaign_id = ?').get(campaign.id);
        assert.equal(campaignRow.title, 'WAL Snapshot Campaign');
        assert.equal(Number(turnCountRow.turn_count), 2);
      } finally {
        snapshotDb.close();
      }
    } finally {
      store.close();
    }
  });

  it('supports nested savepoints via runTransaction, rolls back inner/outer errors atomically, and rejects async operations', async () => {
    const store = new SqliteStore(':memory:');
    try {
      const campaign = store.createCampaign({ title: 'Savepoint Campaign' });
      const initialSeq = store.getLocalChangeSeq();

      assert.throws(() => store.runTransaction('not-a-function'), TypeError);

      assert.throws(() => {
        store.runTransaction(() => {
          store.updateCampaign(campaign.id, { premise: 'Outer update' });
          store.runTransaction(() => {
            store.createCharacter(campaign.id, {
              slug: 'innerchar',
              name: 'Inner Char',
              tier: CharacterTier.Main,
              avatarToken: AvatarToken.Sage,
            });
            throw new Error('Inner boom');
          });
        });
      }, /Inner boom/);

      assert.equal(store.getCampaign(campaign.id).premise, '');
      assert.equal(store.listCharacters(campaign.id).total, 0);
      assert.equal(store.getLocalChangeSeq(), initialSeq);

      const caughtSavepointResult = store.runTransaction(() => {
        store.updateCampaign(campaign.id, { premise: 'Kept outer premise' });
        let caughtInnerMessage = '';
        try {
          store.runTransaction(() => {
            store.createCharacter(campaign.id, {
              slug: 'rolledback',
              name: 'Rolled Back',
              tier: CharacterTier.Recurring,
              avatarToken: AvatarToken.Amber,
            });
            throw new Error('Handled inner failure');
          });
        } catch (innerError) {
          caughtInnerMessage = innerError.message;
        }
        assert.equal(caughtInnerMessage, 'Handled inner failure');
        return store.getCampaign(campaign.id).premise;
      });
      assert.equal(caughtSavepointResult, 'Kept outer premise');
      assert.equal(store.getCampaign(campaign.id).premise, 'Kept outer premise');
      assert.equal(store.listCharacters(campaign.id).total, 0);

      assert.throws(() => {
        store.runTransaction(async () => {
          store.updateCampaign(campaign.id, { title: 'Should Never Commit' });
        });
      }, /synchronous/);
      assert.equal(store.getCampaign(campaign.id).title, 'Savepoint Campaign');

      const seqAfterAsyncRejection = store.runTransaction(() => {
        store.updateCampaign(campaign.id, { title: 'Clean After Error' });
        return store.getCampaign(campaign.id).title;
      });
      assert.equal(seqAfterAsyncRejection, 'Clean After Error');
    } finally {
      store.close();
    }
  });
});

const VERSION_ZERO_FIXTURE = `
CREATE TABLE campaigns (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL CHECK (length(trim(title)) > 0),
  premise TEXT NOT NULL DEFAULT '',
  style_notes TEXT NOT NULL DEFAULT '',
  player_character_id TEXT REFERENCES characters(id) ON DELETE SET NULL,
  scene_state_json TEXT NOT NULL,
  encounter_public_odds INTEGER NOT NULL DEFAULT 8 CHECK (encounter_public_odds >= 0),
  encounter_private_odds INTEGER NOT NULL DEFAULT 30 CHECK (encounter_private_odds >= 0),
  scribe_interval INTEGER NOT NULL DEFAULT 10 CHECK (scribe_interval >= 0),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE characters (
  id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  slug TEXT NOT NULL CHECK (length(slug) > 0),
  scribe_subject_id TEXT,
  name TEXT NOT NULL CHECK (length(trim(name)) > 0),
  aliases_json TEXT NOT NULL DEFAULT '[]',
  is_player INTEGER NOT NULL DEFAULT 0 CHECK (is_player IN (0, 1)),
  tier TEXT NOT NULL CHECK (tier IN ('main', 'recurring')),
  model_override TEXT,
  persona TEXT NOT NULL DEFAULT '',
  voice_notes TEXT NOT NULL DEFAULT '',
  avatar_token TEXT NOT NULL CHECK (avatar_token IN ('sage', 'rose', 'amber', 'slate', 'plum', 'teal', 'indigo', 'coral')),
  avatar_initials TEXT NOT NULL CHECK (length(trim(avatar_initials)) > 0),
  archived INTEGER NOT NULL DEFAULT 0 CHECK (archived IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (campaign_id, slug)
);

CREATE TABLE turns (
  id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  seq INTEGER NOT NULL CHECK (seq > 0),
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  mode TEXT NOT NULL CHECK (mode IN ('normal', 'narrator', 'encounter')),
  raw_text TEXT NOT NULL,
  ooc_nudge TEXT,
  scene_number INTEGER NOT NULL CHECK (scene_number >= 1),
  witness_ids_json TEXT NOT NULL DEFAULT '[]',
  scene_state_before_json TEXT,
  scene_state_after_json TEXT,
  director_plan_json TEXT,
  truncated INTEGER NOT NULL DEFAULT 0 CHECK (truncated IN (0, 1)),
  created_at TEXT NOT NULL,
  UNIQUE (campaign_id, seq)
);

CREATE TABLE spend_log (
  id TEXT PRIMARY KEY,
  campaign_id TEXT REFERENCES campaigns(id) ON DELETE SET NULL,
  turn_id TEXT REFERENCES turns(id) ON DELETE SET NULL,
  stage TEXT NOT NULL CHECK (stage IN ('director', 'mind', 'composer', 'scribe', 'pedant', 'muse')),
  model TEXT NOT NULL CHECK (length(trim(model)) > 0),
  prompt_tokens INTEGER NOT NULL DEFAULT 0 CHECK (prompt_tokens >= 0),
  completion_tokens INTEGER NOT NULL DEFAULT 0 CHECK (completion_tokens >= 0),
  cost_usd REAL CHECK (cost_usd IS NULL OR cost_usd >= 0),
  created_at TEXT NOT NULL
);
`;

const VERSION_ZERO_CAMPAIGN_ID = 'campaign-old';
const VERSION_ZERO_TIMESTAMP = '2026-01-01T00:00:00.000Z';

/**
 * @param {string} [extraSql]
 * @returns {string}
 * @throws {Error}
 */
function buildVersionZeroDatabase(extraSql = '') {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'worlds-store-upgrade-test-'));
  tempDirs.push(tempDir);
  const dbPath = path.join(tempDir, 'old.sqlite');
  const rawDb = new DatabaseSync(dbPath);
  try {
    rawDb.exec(VERSION_ZERO_FIXTURE);
    rawDb.prepare(
      `INSERT INTO campaigns (id, title, scene_state_json, created_at, updated_at)
       VALUES (?, 'Old Campaign', ?, ?, ?)`,
    ).run(VERSION_ZERO_CAMPAIGN_ID, JSON.stringify(ClockStoreSuite.BaseSceneState), VERSION_ZERO_TIMESTAMP, VERSION_ZERO_TIMESTAMP);
    const insertCharacter = rawDb.prepare(
      `INSERT INTO characters (
        id, campaign_id, slug, name, tier, persona, voice_notes, avatar_token, avatar_initials, created_at, updated_at
      ) VALUES (?, ?, ?, ?, 'main', ?, ?, 'sage', 'OL', ?, ?)`,
    );
    insertCharacter.run(
      'char-old-1', VERSION_ZERO_CAMPAIGN_ID, 'old-one', 'Old One', 'Wary scout.', 'Terse.',
      VERSION_ZERO_TIMESTAMP, VERSION_ZERO_TIMESTAMP,
    );
    insertCharacter.run(
      'char-old-2', VERSION_ZERO_CAMPAIGN_ID, 'old-two', 'Old Two', '', 'Warm and blunt.',
      VERSION_ZERO_TIMESTAMP, VERSION_ZERO_TIMESTAMP,
    );
    rawDb.prepare(
      `INSERT INTO spend_log (id, campaign_id, stage, model, prompt_tokens, completion_tokens, created_at)
       VALUES ('spend-old', ?, 'mind', 'old/model', 900, 50, ?)`,
    ).run(VERSION_ZERO_CAMPAIGN_ID, VERSION_ZERO_TIMESTAMP);
    if (extraSql.length > 0) {
      rawDb.exec(extraSql);
    }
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

const ProtocolCopySuite = Object.freeze({
  MemoryDb: ':memory:',
  EmptyStyleText: '',
  CampaignTitle: 'Rules Campaign',
  OtherCampaignTitle: 'Other Campaign',
  ChangedTension: 'Changed global tension text.',
  LaterTension: 'Later global tension text.',
  EditedTension: 'Edited campaign tension text.',
  PaddedRuleText: '   Padded edited rule text.   ',
  TrimmedRuleText: 'Padded edited rule text.',
  BlankRuleText: '   ',
  BlankMessage: 'Rule text cannot be empty. Switch the rule off instead.',
  UnknownRuleId: 'ZZ99',
  UnknownCampaignId: 'campaign-never-created',
  NonEditableStyle: 'unknown_style',
  NotAStyleText: 5,
  NotABoolean: 'yes',
  NotAnObject: 'switches',
  NotAnArray: 'rules',
  EditedRuleIndex: 0,
  SecondRuleIndex: 1,
  FirstUntouchedIndex: 2,
  AsteriskRuleId: 'C13',
  CustomC13Text: '   Custom asterisk formatting rule.   ',
  TrimmedC13Text: 'Custom asterisk formatting rule.',
  DeleteRuleSql: 'DELETE FROM campaign_rules WHERE campaign_id = ? AND rule_id = ?',
  TiePosition: 100,
  TieRuleIds: Object.freeze(['Z9', 'A0']),
  ExpectedTieOrder: Object.freeze(['A0', 'Z9']),
  InsertTieRuleSql: `INSERT INTO campaign_rules (
    id, campaign_id, rule_id, title, stages_json, style, text, enabled, position, created_at, updated_at
  ) VALUES (?, ?, ?, ?, '["character"]', NULL, ?, 1, ?, ?, ?)`,
  TieTimestamp: '2026-12-07T00:00:00.000Z',
  TieTitle: 'Tie rule',
  TieText: 'Tie rule text.',
  TieIdSeparator: '-',
  TempPrefix: 'worlds-store-protocol-copy-',
  DbName: 'protocol.sqlite',
  DropRulesSql: 'DROP TABLE campaign_rules',
  DropStylesSql: 'DROP TABLE campaign_scene_styles',
  SetPreviousVersionSql: 'PRAGMA user_version = 2',
  ReadSeqSql: 'SELECT local_change_seq FROM sync_meta WHERE id = 1',
  CountRulesSql: 'SELECT COUNT(*) AS total FROM campaign_rules',
});

const ClockStoreSuite = Object.freeze({
  MemoryDb: ':memory:',
  CampaignTitle: 'Clock Campaign',
  OtherCampaignTitle: 'Other Clock Campaign',
  WizardTitle: 'Clock Wizard Campaign',
  LateAfternoon: 'late afternoon',
  Midnight: 'midnight',
  ClockText: '3pm',
  EmptyText: '',
  ChosenOdds: 7,
  WizardOdds: 2,
  OffOdds: 0,
  BadOdds: Object.freeze([-1, 1.5, '4']),
  OddsMessage: 'timeRollOdds must be a non-negative integer.',
  TurnText: 'The lamps are lit.',
  DropOddsSql: 'ALTER TABLE campaigns DROP COLUMN time_roll_odds',
  SetSceneSql: 'UPDATE campaigns SET scene_state_json = ? WHERE id = ?',
  SetSnapshotsSql: 'UPDATE turns SET scene_state_before_json = ?, scene_state_after_json = ? WHERE id = ?',
  SetPreviousVersionSql: 'PRAGMA user_version = 3',
  BaseSceneState: Object.freeze({
    sceneNumber: 1,
    day: 1,
    timeLabel: TimeOfDay.label(TimeOfDay.Morning),
    location: '',
    sceneType: SceneType.Public,
    presentIds: Object.freeze([]),
    remoteIds: Object.freeze([]),
    offscreenNotes: Object.freeze({}),
    activeWalkOns: Object.freeze([]),
  }),
});

/**
 * @param {string} timeLabel
 * @returns {Record<string, unknown>}
 */
function clockSceneState(timeLabel) {
  return { ...ClockStoreSuite.BaseSceneState, timeLabel };
}

/**
 * @param {string} beforeLabel
 * @param {string} afterLabel
 * @returns {Record<string, unknown>}
 */
function clockImportTurn(beforeLabel, afterLabel) {
  return {
    role: TurnRole.Assistant,
    rawText: ClockStoreSuite.TurnText,
    sceneNumber: ClockStoreSuite.BaseSceneState.sceneNumber,
    sceneStateBefore: clockSceneState(beforeLabel),
    sceneStateAfter: clockSceneState(afterLabel),
    beats: [{
      speakerType: SpeakerType.Narrator,
      characterId: null,
      speakerName: SpeakerType.label(SpeakerType.Narrator),
      text: ClockStoreSuite.TurnText,
    }],
  };
}

/**
 * @param {SqliteStore} store
 * @returns {{campaignTotal: number, changeSeq: number}}
 * @throws {Error}
 */
function readStoreMarks(store) {
  return {
    campaignTotal: store.listCampaigns().total,
    changeSeq: store.getLocalChangeSeq(),
  };
}

describe('SqliteStore schema upgrades', () => {
  it('upgrades a version-0 database and keeps every row', () => {
    const dbPath = buildVersionZeroDatabase();
    assert.equal(readUserVersion(dbPath), 0);

    const firstOpen = new SqliteStore(dbPath);
    try {
      const characters = firstOpen.listCharacters(VERSION_ZERO_CAMPAIGN_ID).items;
      assert.deepEqual(characters.map((character) => character.slug), ['old-one', 'old-two']);
      assert.equal(characters[0].card.personalitySummary, 'Wary scout.');
      assert.equal(characters[0].card.speakingStyle, 'Terse.');
      assert.equal(characters[1].card.personalitySummary, '');
      assert.equal(characters[1].card.speakingStyle, 'Warm and blunt.');
      assert.equal(characters[0].card.hair, '');
      assert.deepEqual(characters[0].card.speechExamples, []);
      assert.equal(Object.hasOwn(characters[0], 'persona'), false);
      assert.equal(Object.hasOwn(characters[0], 'voiceNotes'), false);
      assert.equal(firstOpen.lowestCharsPerToken('old/model'), null);
      assert.equal(firstOpen.getCampaign(VERSION_ZERO_CAMPAIGN_ID).title, 'Old Campaign');
    } finally {
      firstOpen.close();
    }
    assert.equal(readUserVersion(dbPath), SchemaUpgrades.Latest);

    const rawDb = new DatabaseSync(dbPath);
    try {
      const spendColumns = rawDb.prepare('PRAGMA table_info(spend_log)').all().map((column) => column.name);
      assert.ok(spendColumns.includes('prompt_chars'));
      const spendRows = rawDb.prepare('SELECT id, prompt_chars, prompt_tokens FROM spend_log').all();
      assert.deepEqual(spendRows.map((row) => ({ ...row })), [{ id: 'spend-old', prompt_chars: null, prompt_tokens: 900 }]);
      const legacy = rawDb.prepare('SELECT persona, voice_notes FROM characters WHERE id = ?').get('char-old-1');
      assert.equal(legacy.persona, 'Wary scout.');
      assert.equal(legacy.voice_notes, 'Terse.');
    } finally {
      rawDb.close();
    }

    const secondOpen = new SqliteStore(dbPath);
    try {
      const characters = secondOpen.listCharacters(VERSION_ZERO_CAMPAIGN_ID).items;
      assert.equal(characters.length, 2);
      assert.equal(characters[0].card.personalitySummary, 'Wary scout.');
      assert.equal(secondOpen.getLocalChangeSeq(), 0);
    } finally {
      secondOpen.close();
    }
    assert.equal(readUserVersion(dbPath), SchemaUpgrades.Latest);
  });

  it('rolls the whole upgrade back when the fill step fails and succeeds once the data is repaired', () => {
    const dbPath = buildVersionZeroDatabase("UPDATE characters SET persona = x'0102' WHERE id = 'char-old-2'");
    assert.throws(() => new SqliteStore(dbPath), /personalitySummary/);
    assert.equal(readUserVersion(dbPath), 0);
    const rawDb = new DatabaseSync(dbPath);
    try {
      const characterColumns = rawDb.prepare('PRAGMA table_info(characters)').all().map((column) => column.name);
      assert.equal(characterColumns.includes('card_json'), false);
      const spendColumns = rawDb.prepare('PRAGMA table_info(spend_log)').all().map((column) => column.name);
      assert.equal(spendColumns.includes('prompt_chars'), false);
      assert.equal(rawDb.prepare('SELECT COUNT(*) AS total FROM characters').get().total, 2);
      rawDb.exec("UPDATE characters SET persona = 'Fixed.' WHERE id = 'char-old-2'");
    } finally {
      rawDb.close();
    }
    const store = new SqliteStore(dbPath);
    try {
      assert.equal(store.getCharacter(VERSION_ZERO_CAMPAIGN_ID, 'char-old-2').card.personalitySummary, 'Fixed.');
    } finally {
      store.close();
    }
    assert.equal(readUserVersion(dbPath), SchemaUpgrades.Latest);
  });

  it('opens a database whose schema was applied but whose version write never happened', () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'worlds-store-interrupted-test-'));
    tempDirs.push(tempDir);
    const dbPath = path.join(tempDir, 'interrupted.sqlite');
    const schemaSql = fs.readFileSync(new URL('../src/store/schema.sql', import.meta.url), 'utf8');
    const rawDb = new DatabaseSync(dbPath);
    try {
      rawDb.exec(schemaSql);
      rawDb.prepare(
        `INSERT INTO campaigns (id, title, scene_state_json, created_at, updated_at)
         VALUES ('c-1', 'Kept', ?, ?, ?)`,
      ).run(JSON.stringify(ClockStoreSuite.BaseSceneState), VERSION_ZERO_TIMESTAMP, VERSION_ZERO_TIMESTAMP);
    } finally {
      rawDb.close();
    }
    assert.equal(readUserVersion(dbPath), 0);

    const store = new SqliteStore(dbPath);
    try {
      assert.equal(store.getCampaign('c-1').title, 'Kept');
    } finally {
      store.close();
    }
    assert.equal(readUserVersion(dbPath), SchemaUpgrades.Latest);
  });

  it('upgrades a version-0 database that has characters but no spend_log', () => {
    const dbPath = buildVersionZeroDatabase('DROP TABLE spend_log');
    const store = new SqliteStore(dbPath);
    try {
      assert.equal(store.listCharacters(VERSION_ZERO_CAMPAIGN_ID).total, 2);
      store.recordSpend({ stage: SpendStage.Mind, model: 'm/a', promptChars: 30, promptTokens: 10 });
      assert.equal(store.lowestCharsPerToken('m/a'), 3);
    } finally {
      store.close();
    }
    assert.equal(readUserVersion(dbPath), SchemaUpgrades.Latest);
  });

  it('never overwrites a card that was already written when an upgrade runs again', () => {
    const dbPath = buildVersionZeroDatabase();
    const first = new SqliteStore(dbPath);
    first.updateCharacter(VERSION_ZERO_CAMPAIGN_ID, 'char-old-1', { card: { hair: 'red', personalitySummary: 'Edited.' } });
    first.close();

    const rawDb = new DatabaseSync(dbPath);
    try {
      rawDb.exec('PRAGMA user_version = 0');
    } finally {
      rawDb.close();
    }
    const second = new SqliteStore(dbPath);
    try {
      const character = second.getCharacter(VERSION_ZERO_CAMPAIGN_ID, 'char-old-1');
      assert.equal(character.card.hair, 'red');
      assert.equal(character.card.personalitySummary, 'Edited.');
    } finally {
      second.close();
    }
    assert.equal(readUserVersion(dbPath), SchemaUpgrades.Latest);
  });

  it('refuses a database that is newer than this app and says so with both version numbers', () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'worlds-store-newer-test-'));
    tempDirs.push(tempDir);
    const dbPath = path.join(tempDir, 'newer.sqlite');
    const rawDb = new DatabaseSync(dbPath);
    try {
      rawDb.exec('PRAGMA journal_mode = DELETE');
      rawDb.exec('PRAGMA user_version = 99');
    } finally {
      rawDb.close();
    }
    assert.throws(
      () => new SqliteStore(dbPath),
      new RegExp(`version 99 is newer than this app supports \\(${SchemaUpgrades.Latest}\\)`),
    );
    assert.equal(readUserVersion(dbPath), 99);
    const inspector = new DatabaseSync(dbPath);
    try {
      assert.equal(inspector.prepare('PRAGMA journal_mode').get().journal_mode, 'delete');
    } finally {
      inspector.close();
    }
  });

  it('creates nothing when schema.sql fails on a fresh file', () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'worlds-store-atomic-test-'));
    tempDirs.push(tempDir);
    const dbPath = path.join(tempDir, 'atomic.sqlite');
    const rawDb = new DatabaseSync(dbPath);
    try {
      rawDb.exec('CREATE TABLE beats (id TEXT PRIMARY KEY)');
    } finally {
      rawDb.close();
    }
    assert.throws(() => new SqliteStore(dbPath), /turn_id/);
    const inspector = new DatabaseSync(dbPath);
    try {
      const tableNames = inspector
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
        .all()
        .map((row) => row.name);
      assert.deepEqual(tableNames, ['beats']);
    } finally {
      inspector.close();
    }
    assert.equal(readUserVersion(dbPath), 0);
  });

  it('leaves no open handle after a failed open', () => {
    const dbPath = buildVersionZeroDatabase("UPDATE characters SET persona = x'0102' WHERE id = 'char-old-2'");
    const tempDir = path.dirname(dbPath);
    for (let attempt = 0; attempt < 20; attempt += 1) {
      assert.throws(() => new SqliteStore(dbPath), /personalitySummary/);
    }
    assert.deepEqual(fs.readdirSync(tempDir).filter((name) => name.endsWith('-wal')), []);
    const writer = new DatabaseSync(dbPath);
    try {
      writer.exec("UPDATE campaigns SET title = 'After failures'");
      assert.equal(writer.prepare('SELECT title FROM campaigns').get().title, 'After failures');
    } finally {
      writer.close();
    }
  });

  it('a fresh database declares scribe_interval with default 1 and the newest columns', () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'worlds-store-schema-test-'));
    tempDirs.push(tempDir);
    const dbPath = path.join(tempDir, 'schema.sqlite');
    new SqliteStore(dbPath).close();
    const rawDb = new DatabaseSync(dbPath);
    try {
      const campaignColumns = rawDb.prepare('PRAGMA table_info(campaigns)').all();
      assert.equal(campaignColumns.find((column) => column.name === 'scribe_interval').dflt_value, '1');
      const characterColumns = rawDb.prepare('PRAGMA table_info(characters)').all().map((column) => column.name);
      assert.ok(characterColumns.includes('card_json'));
      const spendColumns = rawDb.prepare('PRAGMA table_info(spend_log)').all().map((column) => column.name);
      assert.ok(spendColumns.includes('prompt_chars'));
    } finally {
      rawDb.close();
    }
  });

  it('a fresh database starts at the latest version', () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'worlds-store-fresh-test-'));
    tempDirs.push(tempDir);
    const dbPath = path.join(tempDir, 'fresh.sqlite');
    const store = new SqliteStore(dbPath);
    try {
      assert.equal(store.getSettings().scribeInterval, 1);
      const campaign = store.createCampaign({ title: 'Fresh' });
      assert.equal(campaign.scribeInterval, 1);
      const character = store.createCharacter(campaign.id, { slug: 'fresh-one', name: 'Fresh One' });
      assert.deepEqual(character.card.toObject(), CharacterCard.empty().toObject());
    } finally {
      store.close();
    }
    const expectedSchema = Object.freeze({
      LatestVersion: 35,
      Steps: Object.freeze([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35]),
    });
    assert.equal(readUserVersion(dbPath), SchemaUpgrades.Latest);
    assert.equal(SchemaUpgrades.Latest, expectedSchema.LatestVersion);
    assert.deepEqual(SchemaUpgrades.steps.map((step) => step.version), expectedSchema.Steps);
    assert.equal(Object.isFrozen(SchemaUpgrades.steps), true);

    const reopened = new SqliteStore(dbPath);
    reopened.close();
    assert.equal(readUserVersion(dbPath), SchemaUpgrades.Latest);
  });

  it('gives a version-0 campaign every default rule on and the default style texts, once', () => {
    const defaultRules = new RuleDefaults().list();
    const dbPath = buildVersionZeroDatabase();
    const firstOpen = new SqliteStore(dbPath);
    try {
      const rules = firstOpen.listCampaignRules(VERSION_ZERO_CAMPAIGN_ID);
      assert.deepEqual(rules.map((rule) => rule.ruleId), defaultRules.map((rule) => rule.ruleId));
      assert.deepEqual(rules.map((rule) => rule.enabled), defaultRules.map((rule) => rule.enabled));
      assert.deepEqual(firstOpen.getCampaignSceneStyles(VERSION_ZERO_CAMPAIGN_ID), SceneStyle.Defaults);
      assert.equal(firstOpen.getLocalChangeSeq(), 0);
    } finally {
      firstOpen.close();
    }
    assert.equal(readUserVersion(dbPath), SchemaUpgrades.Latest);

    const secondOpen = new SqliteStore(dbPath);
    try {
      assert.equal(secondOpen.listCampaignRules(VERSION_ZERO_CAMPAIGN_ID).length, defaultRules.length);
      assert.equal(secondOpen.getLocalChangeSeq(), 0);
    } finally {
      secondOpen.close();
    }
  });

  it('copies the stored global style texts, an empty one included, into a version-2 campaign', () => {
    const suite = ProtocolCopySuite;
    const defaultRules = new RuleDefaults().list();
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), suite.TempPrefix));
    tempDirs.push(tempDir);
    const dbPath = path.join(tempDir, suite.DbName);
    const seeded = new SqliteStore(dbPath);
    let campaignId;
    try {
      seeded.updateSettings({
        sceneStyles: { [SceneStyle.Explicit]: suite.EmptyStyleText, [SceneStyle.Tension]: suite.ChangedTension },
      });
      campaignId = seeded.createCampaign({ title: suite.CampaignTitle }).id;
    } finally {
      seeded.close();
    }
    const rawDb = new DatabaseSync(dbPath);
    let changeSeqBefore;
    try {
      rawDb.exec(suite.DropRulesSql);
      rawDb.exec(suite.DropStylesSql);
      rawDb.exec(suite.SetPreviousVersionSql);
      changeSeqBefore = Number(rawDb.prepare(suite.ReadSeqSql).get().local_change_seq);
    } finally {
      rawDb.close();
    }

    const reopened = new SqliteStore(dbPath);
    try {
      const rules = reopened.listCampaignRules(campaignId);
      assert.deepEqual(rules.map((rule) => rule.ruleId), defaultRules.map((rule) => rule.ruleId));
      assert.deepEqual(rules.map((rule) => rule.enabled), defaultRules.map((rule) => rule.enabled));
      const styles = reopened.getCampaignSceneStyles(campaignId);
      assert.equal(styles[SceneStyle.Explicit], '');
      assert.equal(styles[SceneStyle.Tension], suite.ChangedTension);
      assert.equal(styles[SceneStyle.Combat], SceneStyle.Defaults[SceneStyle.Combat]);
      assert.equal(reopened.getLocalChangeSeq(), changeSeqBefore);
    } finally {
      reopened.close();
    }
    assert.equal(readUserVersion(dbPath), SchemaUpgrades.Latest);
  });

  it('adds no second rule set to a campaign that already holds one when the version is lowered', () => {
    const suite = ProtocolCopySuite;
    const defaultRules = new RuleDefaults().list();
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), suite.TempPrefix));
    tempDirs.push(tempDir);
    const dbPath = path.join(tempDir, suite.DbName);
    const seeded = new SqliteStore(dbPath);
    try {
      seeded.createCampaign({ title: suite.CampaignTitle });
    } finally {
      seeded.close();
    }
    const rawDb = new DatabaseSync(dbPath);
    try {
      rawDb.exec(suite.SetPreviousVersionSql);
    } finally {
      rawDb.close();
    }

    const reopened = new SqliteStore(dbPath);
    reopened.close();
    const inspector = new DatabaseSync(dbPath);
    try {
      assert.equal(Number(inspector.prepare(suite.CountRulesSql).get().total), defaultRules.length);
    } finally {
      inspector.close();
    }
  });
});

describe('SqliteStore clock steps and time roll odds', () => {
  it('stores a step for a new, a created and an updated time', () => {
    const suite = ClockStoreSuite;
    const store = new SqliteStore(suite.MemoryDb);
    try {
      const created = store.createCampaign({ title: suite.CampaignTitle });
      assert.equal(created.sceneState.timeLabel, TimeOfDay.label(TimeOfDay.Default));

      const fromText = store.createCampaign({
        title: suite.OtherCampaignTitle,
        sceneState: { timeLabel: suite.LateAfternoon },
      });
      assert.equal(fromText.sceneState.timeLabel, TimeOfDay.label(TimeOfDay.Afternoon));
      assert.equal(store.getCampaign(fromText.id).sceneState.timeLabel, TimeOfDay.label(TimeOfDay.Afternoon));

      const updated = store.updateCampaign(fromText.id, { sceneState: { timeLabel: suite.ClockText } });
      assert.equal(updated.sceneState.timeLabel, TimeOfDay.label(TimeOfDay.Morning));
      assert.equal(store.getCampaign(fromText.id).sceneState.timeLabel, TimeOfDay.label(TimeOfDay.Morning));
    } finally {
      store.close();
    }
  });

  it('stores a step for imported turn snapshots', () => {
    const suite = ClockStoreSuite;
    const store = new SqliteStore(suite.MemoryDb);
    try {
      const campaign = store.createCampaign({ title: suite.CampaignTitle });
      const imported = store.importTurns(campaign.id, [clockImportTurn(suite.Midnight, suite.EmptyText)]);
      const [importedTurn] = imported;
      const turn = store.getTurn(campaign.id, importedTurn.id);
      assert.equal(turn.sceneStateBefore.timeLabel, TimeOfDay.label(TimeOfDay.Midnight));
      assert.equal(turn.sceneStateAfter.timeLabel, TimeOfDay.label(TimeOfDay.Morning));
    } finally {
      store.close();
    }
  });

  it('an upgrade from version 3 gives every campaign the default odds and reads every stored time as a step', () => {
    const suite = ClockStoreSuite;
    const { store: seeded, dbPath } = openEntryStore();
    let first;
    let second;
    let imported;
    let changeSeqBefore;
    try {
      first = seeded.createCampaign({ title: suite.CampaignTitle });
      second = seeded.createCampaign({ title: suite.OtherCampaignTitle });
      imported = seeded.importTurns(first.id, [
        clockImportTurn(suite.BaseSceneState.timeLabel, suite.BaseSceneState.timeLabel),
      ]);
      changeSeqBefore = seeded.getLocalChangeSeq();
    } finally {
      seeded.close();
    }
    const [importedTurn] = imported;

    const rawDb = new DatabaseSync(dbPath);
    try {
      rawDb.exec(suite.DropOddsSql);
      const setScene = rawDb.prepare(suite.SetSceneSql);
      setScene.run(JSON.stringify(clockSceneState(suite.LateAfternoon)), first.id);
      setScene.run(JSON.stringify(clockSceneState(suite.EmptyText)), second.id);
      rawDb.prepare(suite.SetSnapshotsSql).run(
        JSON.stringify(clockSceneState(suite.Midnight)),
        JSON.stringify(clockSceneState(suite.ClockText)),
        importedTurn.id,
      );
      rawDb.exec(suite.SetPreviousVersionSql);
    } finally {
      rawDb.close();
    }

    const reopened = new SqliteStore(dbPath);
    try {
      const defaultOdds = new RuleDefaults().timeRollOdds();
      assert.equal(reopened.getCampaign(first.id).timeRollOdds, defaultOdds);
      assert.equal(reopened.getCampaign(second.id).timeRollOdds, defaultOdds);
      assert.equal(reopened.getCampaign(first.id).sceneState.timeLabel, TimeOfDay.label(TimeOfDay.Afternoon));
      assert.equal(reopened.getCampaign(second.id).sceneState.timeLabel, TimeOfDay.label(TimeOfDay.Morning));
      const turn = reopened.getTurn(first.id, importedTurn.id);
      assert.equal(turn.sceneStateBefore.timeLabel, TimeOfDay.label(TimeOfDay.Midnight));
      assert.equal(turn.sceneStateAfter.timeLabel, TimeOfDay.label(TimeOfDay.Morning));
      assert.equal(reopened.getLocalChangeSeq(), changeSeqBefore);
    } finally {
      reopened.close();
    }
    assert.equal(readUserVersion(dbPath), SchemaUpgrades.Latest);
  });

  it('keeps the time roll odds per campaign on create, wizard create and update', () => {
    const suite = ClockStoreSuite;
    const defaultOdds = new RuleDefaults().timeRollOdds();
    const store = new SqliteStore(suite.MemoryDb);
    try {
      const defaulted = store.createCampaign({ title: suite.CampaignTitle });
      assert.equal(defaulted.timeRollOdds, defaultOdds);

      const chosen = store.createCampaign({ title: suite.OtherCampaignTitle, timeRollOdds: suite.ChosenOdds });
      assert.equal(chosen.timeRollOdds, suite.ChosenOdds);
      assert.equal(store.getCampaign(chosen.id).timeRollOdds, suite.ChosenOdds);

      const wizard = store.createCampaignFromWizard({ title: suite.WizardTitle, timeRollOdds: suite.WizardOdds }).campaign;
      assert.equal(wizard.timeRollOdds, suite.WizardOdds);
      assert.equal(store.getCampaign(wizard.id).timeRollOdds, suite.WizardOdds);

      const updated = store.updateCampaign(chosen.id, { timeRollOdds: suite.OffOdds });
      assert.equal(updated.timeRollOdds, suite.OffOdds);
      assert.equal(store.getCampaign(chosen.id).timeRollOdds, suite.OffOdds);
      assert.equal(store.getCampaign(defaulted.id).timeRollOdds, defaultOdds);
    } finally {
      store.close();
    }
  });

  it('refuses a negative, fractional or text time roll odds on create and update', () => {
    const suite = ClockStoreSuite;
    const store = new SqliteStore(suite.MemoryDb);
    try {
      const kept = store.createCampaign({ title: suite.CampaignTitle, timeRollOdds: suite.ChosenOdds });
      const totalBefore = store.listCampaigns().total;
      const refusal = { name: RangeError.name, message: suite.OddsMessage };
      for (const badOdds of suite.BadOdds) {
        assert.throws(
          () => store.createCampaign({ title: suite.OtherCampaignTitle, timeRollOdds: badOdds }),
          refusal,
        );
        assert.throws(() => store.updateCampaign(kept.id, { timeRollOdds: badOdds }), refusal);
      }
      assert.equal(store.listCampaigns().total, totalBefore);
      assert.equal(store.getCampaign(kept.id).timeRollOdds, suite.ChosenOdds);
    } finally {
      store.close();
    }
  });
});

describe('Campaign rules and scene style copies', () => {
  it('copies every default rule on and the global style texts on creation', () => {
    const suite = ProtocolCopySuite;
    const defaultRules = new RuleDefaults().list();
    const store = new SqliteStore(suite.MemoryDb);
    try {
      store.updateSettings({ sceneStyles: { [SceneStyle.Tension]: suite.ChangedTension } });
      const campaign = store.createCampaign({ title: suite.CampaignTitle });
      const rules = store.listCampaignRules(campaign.id);
      assert.deepEqual(rules.map((rule) => rule.ruleId), defaultRules.map((rule) => rule.ruleId));
      assert.deepEqual(rules.map((rule) => rule.position), defaultRules.map((rule) => rule.position));
      assert.deepEqual(rules.map((rule) => rule.enabled), defaultRules.map((rule) => rule.enabled));
      assert.equal(Object.isFrozen(rules), true);
      const styles = store.getCampaignSceneStyles(campaign.id);
      assert.deepEqual(styles, store.getSettings().sceneStyles);
      assert.equal(styles[SceneStyle.Tension], suite.ChangedTension);
      assert.equal(Object.isFrozen(styles), true);
    } finally {
      store.close();
    }
  });

  it('applies ruleSwitches on creation and refuses unknown ids or non-booleans', () => {
    const suite = ProtocolCopySuite;
    const defaultRules = new RuleDefaults().list();
    const switchedOffId = defaultRules.find((rule) => rule.enabled).ruleId;
    const switchedOnId = defaultRules.find((rule) => !rule.enabled).ruleId;
    const store = new SqliteStore(suite.MemoryDb);
    try {
      const campaign = store.createCampaign({
        title: suite.CampaignTitle,
        ruleSwitches: { [switchedOffId]: false, [switchedOnId]: true },
      });
      const actualRules = store.listCampaignRules(campaign.id);
      assert.deepEqual(
        actualRules.map((rule) => rule.enabled),
        defaultRules.map((rule) => {
          if (rule.ruleId === switchedOffId) {
            return false;
          }
          if (rule.ruleId === switchedOnId) {
            return true;
          }
          return rule.enabled;
        }),
      );

      const marks = readStoreMarks(store);
      assert.throws(
        () => store.createCampaign({ title: suite.OtherCampaignTitle, ruleSwitches: { [suite.UnknownRuleId]: true } }),
        RangeError,
      );
      assert.throws(
        () => store.createCampaign({ title: suite.OtherCampaignTitle, ruleSwitches: { [switchedOffId]: suite.NotABoolean } }),
        TypeError,
      );
      assert.throws(
        () => store.createCampaign({ title: suite.OtherCampaignTitle, ruleSwitches: suite.NotAnObject }),
        TypeError,
      );
      assert.deepEqual(readStoreMarks(store), marks);
    } finally {
      store.close();
    }
  });

  it("edits a rule's text and switch and a style text, and bumps the change sequence once", () => {
    const suite = ProtocolCopySuite;
    const defaultRules = new RuleDefaults().list();
    const editedId = defaultRules[suite.EditedRuleIndex].ruleId;
    const secondId = defaultRules[suite.SecondRuleIndex].ruleId;
    const store = new SqliteStore(suite.MemoryDb);
    try {
      const campaign = store.createCampaign({ title: suite.CampaignTitle });
      const marks = readStoreMarks(store);
      const updated = store.updateCampaign(campaign.id, {
        rules: [
          { ruleId: editedId, text: suite.PaddedRuleText, enabled: false },
          { ruleId: secondId, enabled: false },
          { ruleId: secondId, enabled: true },
        ],
        sceneStyles: { [SceneStyle.Tension]: suite.EditedTension },
      });
      assert.equal(updated.id, campaign.id);
      const rules = store.listCampaignRules(campaign.id);
      assert.equal(rules[suite.EditedRuleIndex].text, suite.TrimmedRuleText);
      assert.equal(rules[suite.EditedRuleIndex].enabled, false);
      assert.deepEqual(rules[suite.SecondRuleIndex], defaultRules[suite.SecondRuleIndex]);
      assert.deepEqual(rules.slice(suite.FirstUntouchedIndex), defaultRules.slice(suite.FirstUntouchedIndex));
      const styles = store.getCampaignSceneStyles(campaign.id);
      assert.equal(styles[SceneStyle.Tension], suite.EditedTension);
      assert.equal(styles[SceneStyle.Combat], SceneStyle.Defaults[SceneStyle.Combat]);
      assert.equal(store.getLocalChangeSeq(), marks.changeSeq + 1);
    } finally {
      store.close();
    }
  });

  it('refuses an empty rule text, an unknown rule id, an unknown style key and leaves the other campaign alone', () => {
    const suite = ProtocolCopySuite;
    const defaultRules = new RuleDefaults().list();
    const editedId = defaultRules[suite.EditedRuleIndex].ruleId;
    const store = new SqliteStore(suite.MemoryDb);
    try {
      const campaignA = store.createCampaign({ title: suite.CampaignTitle });
      const campaignB = store.createCampaign({ title: suite.OtherCampaignTitle });
      const rulesBeforeA = store.listCampaignRules(campaignA.id);
      const stylesBeforeA = store.getCampaignSceneStyles(campaignA.id);
      const marks = readStoreMarks(store);

      assert.throws(
        () => store.updateCampaign(campaignA.id, { rules: [{ ruleId: editedId, text: suite.BlankRuleText }] }),
        (error) => error instanceof RangeError && error.message === suite.BlankMessage,
      );
      const refusals = [
        { patch: { rules: [{ ruleId: suite.UnknownRuleId, enabled: false }] }, errorType: RangeError },
        { patch: { rules: [{ ruleId: editedId }] }, errorType: RangeError },
        { patch: { rules: [{ ruleId: editedId, enabled: suite.NotABoolean }] }, errorType: TypeError },
        { patch: { rules: suite.NotAnArray }, errorType: TypeError },
        {
          patch: { rules: [{ ruleId: editedId, enabled: false }, { ruleId: suite.UnknownRuleId, enabled: false }] },
          errorType: RangeError,
        },
        { patch: { sceneStyles: { [suite.NonEditableStyle]: suite.EditedTension } }, errorType: RangeError },
        { patch: { sceneStyles: { [SceneStyle.Tension]: suite.NotAStyleText } }, errorType: TypeError },
        {
          patch: { sceneStyles: { [SceneStyle.Combat]: suite.EditedTension, [SceneStyle.Tension]: suite.NotAStyleText } },
          errorType: TypeError,
        },
      ];
      for (const refusal of refusals) {
        assert.throws(() => store.updateCampaign(campaignA.id, refusal.patch), refusal.errorType);
      }
      assert.deepEqual(store.listCampaignRules(campaignA.id), rulesBeforeA);
      assert.deepEqual(store.getCampaignSceneStyles(campaignA.id), stylesBeforeA);
      assert.deepEqual(readStoreMarks(store), marks);

      const rulesBeforeB = store.listCampaignRules(campaignB.id);
      const stylesBeforeB = store.getCampaignSceneStyles(campaignB.id);
      store.updateCampaign(campaignA.id, {
        rules: [{ ruleId: editedId, text: suite.TrimmedRuleText, enabled: false }],
        sceneStyles: { [SceneStyle.Tension]: suite.EditedTension },
      });
      assert.deepEqual(store.listCampaignRules(campaignB.id), rulesBeforeB);
      assert.deepEqual(store.getCampaignSceneStyles(campaignB.id), stylesBeforeB);
    } finally {
      store.close();
    }
  });

  it('keeps its copy when the global style text changes later', () => {
    const suite = ProtocolCopySuite;
    const store = new SqliteStore(suite.MemoryDb);
    try {
      const campaign = store.createCampaign({ title: suite.CampaignTitle });
      const stylesBefore = store.getCampaignSceneStyles(campaign.id);
      store.updateSettings({ sceneStyles: { [SceneStyle.Tension]: suite.LaterTension } });
      assert.deepEqual(store.getCampaignSceneStyles(campaign.id), stylesBefore);
      assert.equal(store.getSettings().sceneStyles[SceneStyle.Tension], suite.LaterTension);
    } finally {
      store.close();
    }
  });

  it('deletes the copy with the campaign', () => {
    const suite = ProtocolCopySuite;
    const store = new SqliteStore(suite.MemoryDb);
    try {
      const campaign = store.createCampaign({ title: suite.CampaignTitle });
      assert.equal(store.deleteCampaign(campaign.id), true);
      assert.deepEqual(store.listCampaignRules(campaign.id), []);
      assert.equal(store.getCampaignSceneStyles(campaign.id), null);
      assert.deepEqual(store.listCampaignRules(suite.UnknownCampaignId), []);
      assert.equal(store.getCampaignSceneStyles(suite.UnknownCampaignId), null);
    } finally {
      store.close();
    }
  });

  it('upserts a missing default rule on updateCampaign across enabled+text, enabled-only, and text-only patches, and sorts deterministically', () => {
    const suite = ProtocolCopySuite;
    const defaultRules = new RuleDefaults().list();
    const defaultAsterisk = defaultRules.find((rule) => rule.ruleId === suite.AsteriskRuleId);
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), suite.TempPrefix));
    tempDirs.push(tempDir);
    const dbPath = path.join(tempDir, suite.DbName);
    const seeded = new SqliteStore(dbPath);
    let campaignFull;
    let campaignEnabledOnly;
    let campaignTextOnly;
    let campaignTie;
    try {
      campaignFull = seeded.createCampaign({ title: suite.CampaignTitle });
      campaignEnabledOnly = seeded.createCampaign({ title: suite.OtherCampaignTitle });
      campaignTextOnly = seeded.createCampaign({ title: suite.CampaignTitle });
      campaignTie = seeded.createCampaign({ title: suite.OtherCampaignTitle });
    } finally {
      seeded.close();
    }

    const rawDb = new DatabaseSync(dbPath);
    try {
      for (const campaign of [campaignFull, campaignEnabledOnly, campaignTextOnly]) {
        rawDb.prepare(suite.DeleteRuleSql).run(campaign.id, suite.AsteriskRuleId);
      }
      for (const tieRuleId of suite.TieRuleIds) {
        rawDb.prepare(suite.InsertTieRuleSql).run(
          `${campaignTie.id}${suite.TieIdSeparator}${tieRuleId}`,
          campaignTie.id,
          tieRuleId,
          suite.TieTitle,
          suite.TieText,
          suite.TiePosition,
          suite.TieTimestamp,
          suite.TieTimestamp,
        );
      }
    } finally {
      rawDb.close();
    }

    const store = new SqliteStore(dbPath);
    try {
      assert.equal(
        store.listCampaignRules(campaignFull.id).some((rule) => rule.ruleId === suite.AsteriskRuleId),
        false,
      );

      store.updateCampaign(campaignFull.id, {
        rules: [{ ruleId: suite.AsteriskRuleId, enabled: true, text: suite.CustomC13Text }],
      });
      const fullRules = store.listCampaignRules(campaignFull.id);
      assert.deepEqual(
        fullRules.map((rule) => rule.ruleId),
        defaultRules.map((rule) => rule.ruleId),
      );
      const insertedFull = fullRules.find((rule) => rule.ruleId === suite.AsteriskRuleId);
      assert.equal(insertedFull.enabled, true);
      assert.equal(insertedFull.text, suite.TrimmedC13Text);
      assert.equal(insertedFull.position, defaultAsterisk.position);
      assert.equal(insertedFull.title, defaultAsterisk.title);
      assert.deepEqual(insertedFull.stages, defaultAsterisk.stages);
      assert.equal(insertedFull.style, defaultAsterisk.style);

      store.updateCampaign(campaignEnabledOnly.id, {
        rules: [{ ruleId: suite.AsteriskRuleId, enabled: false }],
      });
      const insertedEnabledOnly = store
        .listCampaignRules(campaignEnabledOnly.id)
        .find((rule) => rule.ruleId === suite.AsteriskRuleId);
      assert.equal(insertedEnabledOnly.enabled, false);
      assert.equal(insertedEnabledOnly.text, defaultAsterisk.text);

      store.updateCampaign(campaignTextOnly.id, {
        rules: [{ ruleId: suite.AsteriskRuleId, text: suite.CustomC13Text }],
      });
      const insertedTextOnly = store
        .listCampaignRules(campaignTextOnly.id)
        .find((rule) => rule.ruleId === suite.AsteriskRuleId);
      assert.equal(insertedTextOnly.enabled, defaultAsterisk.enabled);
      assert.equal(insertedTextOnly.text, suite.TrimmedC13Text);

      assert.throws(
        () => store.updateCampaign(campaignFull.id, { rules: [{ ruleId: suite.UnknownRuleId, enabled: true }] }),
        RangeError,
      );

      const tieRules = store
        .listCampaignRules(campaignTie.id)
        .filter((rule) => rule.position === suite.TiePosition);
      assert.deepEqual(
        tieRules.map((rule) => rule.ruleId),
        suite.ExpectedTieOrder,
      );
    } finally {
      store.close();
    }
  });
});

describe('CharacterCard and character card storage', () => {
  it('CharacterCard.fromObject refuses a number in hair and a string speechExamples', () => {
    assert.throws(() => CharacterCard.fromObject({ hair: 5 }), (error) => {
      return error instanceof TypeError && /hair/.test(error.message);
    });
    assert.throws(() => CharacterCard.fromObject({ speechExamples: 'Hello there.' }), (error) => {
      return error instanceof TypeError && /speechExamples/.test(error.message);
    });
    assert.throws(() => CharacterCard.fromObject({ speechExamples: ['ok', 3] }), TypeError);
    assert.throws(() => CharacterCard.fromObject({ persona: 'old key' }), /persona/);
    assert.throws(() => CharacterCard.fromObject(null), TypeError);
    assert.throws(() => CharacterCard.fromObject([]), TypeError);
    assert.throws(() => CharacterCard.fromObject({ filedFactIds: { hair: 7 } }), /filedFactIds\.hair/);
    assert.throws(() => CharacterCard.fromObject({ filedFactIds: { traits: 'F1' } }), /traits/);
    assert.throws(() => CharacterCard.fromObject(JSON.parse('{"__proto__": {"x": "y"}}')), /__proto__/);
  });

  it('CharacterCard refuses sparse arrays, a direct bad constructor call, and non-plain objects', () => {
    const sparse = [];
    sparse[1] = 'a';
    assert.throws(() => CharacterCard.fromObject({ speechExamples: sparse }), TypeError);
    let hairReads = 0;
    const shifting = {
      get hair() {
        hairReads += 1;
        return hairReads === 1 ? 'red' : 5;
      },
    };
    const readOnce = CharacterCard.fromObject(shifting);
    assert.equal(readOnce.hair, 'red');
    assert.equal(hairReads, 1);
    let examplesReads = 0;
    const shiftingExamples = {
      get speechExamples() {
        examplesReads += 1;
        return examplesReads === 1 ? ['a'] : [5];
      },
    };
    assert.deepEqual(CharacterCard.fromObject(shiftingExamples).speechExamples, ['a']);

    let entryReads = 0;
    const shiftingEntries = [];
    Object.defineProperty(shiftingEntries, 0, {
      enumerable: true,
      get() {
        entryReads += 1;
        return entryReads === 1 ? 'a' : 5;
      },
    });
    assert.deepEqual(CharacterCard.fromObject({ speechExamples: shiftingEntries }).speechExamples, ['a']);
    assert.equal(entryReads, 1);

    let filedReads = 0;
    const shiftingFiled = {
      get hair() {
        filedReads += 1;
        return filedReads === 1 ? 'F1' : 5;
      },
    };
    assert.deepEqual(CharacterCard.fromObject({ filedFactIds: shiftingFiled }).filedFactIds, { hair: 'F1' });
    assert.equal(filedReads, 1);

    assert.throws(
      () => CharacterCard.fromObject({ filedFactIds: { [Symbol('hair')]: 'F1' } }),
      (error) => error instanceof TypeError && /filedFactIds/.test(error.message),
    );
    assert.throws(() => new CharacterCard({ hair: 5 }), (error) => error instanceof TypeError && /hair/.test(error.message));
    assert.throws(() => new CharacterCard({ speechExamples: [1] }), TypeError);
    assert.throws(() => new CharacterCard({ filedFactIds: { hair: '' } }), TypeError);
    assert.throws(() => new CharacterCard(null), TypeError);
    assert.throws(() => CharacterCard.fromObject(new Date()), TypeError);
    assert.throws(() => CharacterCard.fromObject(new Map()), TypeError);
    assert.throws(() => CharacterCard.fromObject(new (class Holder { hair = 'red'; })()), TypeError);
    assert.throws(() => CharacterCard.fromObject({ filedFactIds: new Map() }), TypeError);
    assert.equal(CharacterCard.fromObject(Object.create(null)).hair, '');
  });

  it('CharacterCard is frozen, round-trips through toObject, and empty() has every field', () => {
    const card = CharacterCard.fromObject({
      hair: 'red',
      speechExamples: ['Hm.'],
      filedFactIds: { hair: 'F1' },
    });
    assert.equal(Object.isFrozen(card), true);
    assert.equal(Object.isFrozen(card.speechExamples), true);
    assert.equal(Object.isFrozen(card.filedFactIds), true);
    assert.deepEqual(CharacterCard.fromObject(card.toObject()).toObject(), card.toObject());
    const emptyObject = CharacterCard.empty().toObject();
    for (const field of CharacterCard.TextFields) {
      assert.equal(emptyObject[field], '');
    }
    assert.deepEqual(emptyObject.speechExamples, []);
    assert.deepEqual(emptyObject.hiddenFeaturesKnownBy, []);
    assert.deepEqual(emptyObject.filedFactIds, {});
    assert.equal(CharacterCard.TextFields.length, 22);
    assert.deepEqual(
      [...CharacterCard.AppearanceFields],
      ['age', 'hair', 'eyes', 'height', 'body', 'face', 'features', 'hiddenFeatures'],
    );
  });

  it('stores the card on create and update and keeps untouched cards on other patches', () => {
    const store = new SqliteStore(':memory:');
    try {
      const campaign = store.createCampaign({ title: 'Cards' });
      const created = store.createCharacter(campaign.id, {
        slug: 'card-one',
        name: 'Card One',
        card: { hair: 'red', speechExamples: ['Well, then.'] },
      });
      assert.equal(created.card.hair, 'red');
      assert.deepEqual(created.card.speechExamples, ['Well, then.']);

      const renamed = store.updateCharacter(campaign.id, created.id, { name: 'Card Prime' });
      assert.equal(renamed.card.hair, 'red');

      const merged = store.updateCharacter(campaign.id, created.id, { card: { eyes: 'green' } });
      assert.equal(merged.card.eyes, 'green');
      assert.equal(merged.card.hair, 'red');
      assert.deepEqual(merged.card.speechExamples, ['Well, then.']);

      const filed = store.setCardFiledFactIds(campaign.id, created.id, { hair: 'F9' });
      assert.deepEqual(filed.card.filedFactIds, { hair: 'F9' });
      assert.equal(filed.card.eyes, 'green');
      const partial = store.updateCharacter(campaign.id, created.id, {
        card: { hair: 'black', filedFactIds: { eyes: 'F1' } },
      });
      assert.equal(partial.card.hair, 'black');
      assert.equal(partial.card.eyes, 'green');
      assert.deepEqual(partial.card.filedFactIds, { hair: 'F9' });
      const skipped = store.updateCharacter(campaign.id, created.id, {
        card: { hair: undefined, eyes: 'grey' },
      });
      assert.equal(skipped.card.hair, 'black');
      assert.equal(skipped.card.eyes, 'grey');
      let faceReads = 0;
      const shiftingPatch = {
        get face() {
          faceReads += 1;
          return faceReads === 1 ? undefined : 'wide';
        },
      };
      const faceKept = store.updateCharacter(campaign.id, created.id, { card: shiftingPatch });
      assert.equal(faceReads, 1);
      assert.equal(faceKept.card.face, '');
      store.updateCharacter(campaign.id, created.id, { card: { face: 'narrow' } });
      faceReads = 0;
      const faceStillKept = store.updateCharacter(campaign.id, created.id, { card: shiftingPatch });
      assert.equal(faceStillKept.card.face, 'narrow');
      for (const invalidCard of [null, 5, 'text', []]) {
        assert.throws(() => store.updateCharacter(campaign.id, created.id, { card: invalidCard }), TypeError);
      }
      const cleared = store.updateCharacter(campaign.id, created.id, { card: { speechExamples: [] } });
      assert.deepEqual(cleared.card.speechExamples, []);
      assert.equal(cleared.card.hair, 'black');

      assert.throws(() => store.setCardFiledFactIds(campaign.id, created.id, { traits: 'F1' }), /traits/);
      assert.throws(() => store.setCardFiledFactIds(campaign.id, created.id, { hair: 4 }), /filedFactIds\.hair/);
      assert.throws(() => store.setCardFiledFactIds(campaign.id, created.id, 'F1'), TypeError);
      for (const invalidFiled of [undefined, null, []]) {
        assert.throws(() => store.setCardFiledFactIds(campaign.id, created.id, invalidFiled), TypeError);
      }
      assert.deepEqual(store.getCharacter(campaign.id, created.id).card.filedFactIds, { hair: 'F9' });
      const emptied = store.setCardFiledFactIds(campaign.id, created.id, {});
      assert.deepEqual(emptied.card.filedFactIds, {});
      store.setCardFiledFactIds(campaign.id, created.id, { hair: 'F9' });
      assert.equal(store.setCardFiledFactIds(campaign.id, 'missing-id', { hair: 'F1' }), null);
      assert.deepEqual(store.getCharacter(campaign.id, created.id).card.filedFactIds, { hair: 'F9' });

      assert.throws(() => store.createCharacter(campaign.id, { slug: 'bad', name: 'Bad', card: { hair: 5 } }), /hair/);
      assert.throws(
        () => store.createCharacter(campaign.id, { slug: 'old', name: 'Old', persona: 'x' }),
        (error) => error instanceof TypeError && /persona/.test(error.message),
      );
      assert.throws(() => store.createCharacter(campaign.id, { slug: 'old', name: 'Old', voiceNotes: 'x' }), TypeError);
      assert.equal(store.listCharacters(campaign.id).total, 1);
      assert.throws(() => store.updateCharacter(campaign.id, created.id, { card: 'text' }), TypeError);
      assert.equal(store.getCharacter(campaign.id, created.id).card.eyes, 'grey');
    } finally {
      store.close();
    }
  });

  it('updateCharacter refuses persona and voiceNotes', () => {
    const store = new SqliteStore(':memory:');
    try {
      const campaign = store.createCampaign({ title: 'Refusals' });
      const character = store.createCharacter(campaign.id, { slug: 'refuser', name: 'Refuser' });
      assert.throws(() => store.updateCharacter(campaign.id, character.id, { persona: 'Sharp.' }), /persona/);
      assert.throws(() => store.updateCharacter(campaign.id, character.id, { voiceNotes: 'Dry.' }), /voiceNotes/);
      assert.equal(store.getCharacter(campaign.id, character.id).card.personalitySummary, '');
    } finally {
      store.close();
    }
  });
});

describe('SqliteStore measured characters per token', () => {
  it('lowestCharsPerToken returns the minimum ratio and ignores rows without prompt_chars or with zero prompt_chars', () => {
    const store = new SqliteStore(':memory:');
    try {
      assert.equal(store.lowestCharsPerToken('model/a'), null);
      assert.equal(store.lowestCharsPerTokenOverall(), null);
      const spendRows = [
        { model: 'model/a', promptChars: 4000, promptTokens: 1000 },
        { model: 'model/a', promptChars: 3000, promptTokens: 1000 },
        { model: 'model/a', promptChars: null, promptTokens: 500 },
        { model: 'model/a', promptChars: 100, promptTokens: 0 },
        { model: 'model/a', promptChars: 0, promptTokens: 800 },
        { model: 'model/b', promptChars: 1000, promptTokens: 1000 },
        { model: 'model/c', promptChars: 0, promptTokens: 100 },
      ];
      for (const spendRow of spendRows) {
        store.recordSpend({ stage: SpendStage.Mind, ...spendRow });
      }
      assert.equal(store.lowestCharsPerToken('model/a'), 3);
      assert.equal(store.lowestCharsPerToken('model/b'), 1);
      assert.equal(store.lowestCharsPerToken('model/c'), null);
      assert.equal(store.lowestCharsPerToken('model/none'), null);
      assert.equal(store.lowestCharsPerTokenOverall(), 1);
      assert.throws(() => store.lowestCharsPerToken(''), RangeError);
    } finally {
      store.close();
    }
  });

  it('recordSpend stores promptChars, defaults it to null, and refuses bad values', () => {
    const store = new SqliteStore(':memory:');
    try {
      const stored = store.recordSpend({ stage: SpendStage.Composer, model: 'model/a', promptChars: 12, promptTokens: 4 });
      assert.equal(stored.promptChars, 12);
      const unmeasured = store.recordSpend({ stage: SpendStage.Composer, model: 'model/a', promptTokens: 4 });
      assert.equal(unmeasured.promptChars, null);
      for (const invalidValue of [-1, 1.5, '12']) {
        assert.throws(
          () => store.recordSpend({ stage: SpendStage.Composer, model: 'model/a', promptChars: invalidValue }),
          RangeError,
        );
      }
      assert.equal(store.lowestCharsPerToken('model/a'), 3);
    } finally {
      store.close();
    }
  });

  it('labels the Mind stage Brain and the Composer stage Narrator while keeping stored values', () => {
    assert.equal(SpendStage.label('mind'), 'Brain');
    assert.equal(SpendStage.label('composer'), 'Narrator');
    assert.equal(SpendStage.Mind, 'mind');
    assert.equal(SpendStage.Composer, 'composer');
  });
});

describe('SqliteStore.commitTurnPair extra player beats', () => {
  /**
   * @param {SqliteStore} store
   * @param {Array<Record<string, unknown>> | undefined} userExtraBeats
   * @returns {{pair: {userTurn: {id: string, seq: number, beats: Array<object>}, assistantTurn: {id: string}}, campaign: {id: string}}}
   * @throws {Error}
   */
  const commit = (store, userExtraBeats) => {
    const campaign = store.createCampaign({ title: 'Extra Beats', sceneState: buildSceneState('Courtyard', 1, []) });
    const lyra = store.createCharacter(campaign.id, {
      slug: 'lyra',
      name: 'Lyra',
      tier: CharacterTier.Main,
      avatarToken: AvatarToken.Indigo,
    });
    const pair = store.commitTurnPair({
      campaignId: campaign.id,
      userTurn: { mode: TurnMode.Normal, rawText: 'I wave.', witnessIds: [lyra.id] },
      userBeat: { speakerType: SpeakerType.Player, characterId: lyra.id, speakerName: 'Lyra', text: 'I wave.' },
      ...(userExtraBeats === undefined ? {} : { userExtraBeats }),
      assistantTurn: { mode: TurnMode.Normal, rawText: 'Hello.', witnessIds: [lyra.id] },
      assistantBeats: [{ speakerType: SpeakerType.Character, characterId: lyra.id, speakerName: 'Lyra', text: 'Hello.' }],
      nextSceneState: buildSceneState('Courtyard', 1, [lyra.id]),
    });
    return { pair, campaign };
  };

  it('stores extra beats after the player beat from seq 2 with the turn witnesses by default', () => {
    const store = new SqliteStore(':memory:');
    try {
      const { pair } = commit(store, [
        { speakerType: SpeakerType.Narrator, speakerName: ' Narrator ', text: 'Her hair is dyed black.' },
        { speakerType: SpeakerType.Narrator, characterId: null, speakerName: 'Narrator', text: 'Rain.', witnessIds: [] },
      ]);
      const beats = pair.userTurn.beats;

      assert.deepEqual(beats.map((beat) => [beat.seq, beat.speakerType, beat.speakerName, beat.text]), [
        [1, SpeakerType.Player, 'Lyra', 'I wave.'],
        [2, SpeakerType.Narrator, 'Narrator', 'Her hair is dyed black.'],
        [3, SpeakerType.Narrator, 'Narrator', 'Rain.'],
      ]);
      assert.deepEqual(beats[1].witnessIds, pair.userTurn.witnessIds);
      assert.deepEqual(beats[2].witnessIds, []);
      assert.equal(beats[1].mindPacket, null);
      assert.equal(pair.userTurn.rawText, 'I wave.');
    } finally {
      store.close();
    }
  });

  it('replaces only the assistant turn with commitAssistantTurn and leaves the player turn identical', () => {
    const store = new SqliteStore(':memory:');
    try {
      const { pair, campaign } = commit(store, [{ speakerType: SpeakerType.Narrator, speakerName: 'Narrator', text: 'Rain.' }]);
      const savedPlayerTurn = store.getTurn(campaign.id, pair.userTurn.id);
      const deleted = store.deleteLastAssistantTurn(campaign.id);
      assert.equal(deleted.deletedTurnId, pair.assistantTurn.id);

      const replacement = store.commitAssistantTurn({
        campaignId: campaign.id,
        userTurnId: pair.userTurn.id,
        assistantTurn: { mode: TurnMode.Normal, rawText: 'Again.', witnessIds: [] },
        assistantBeats: [{ speakerType: SpeakerType.Narrator, speakerName: 'Narrator', text: 'Again.' }],
        nextSceneState: buildSceneState('Courtyard', 1, []),
        spendIds: [],
      });

      assert.deepEqual(store.getTurn(campaign.id, pair.userTurn.id), savedPlayerTurn);
      assert.equal(replacement.seq, pair.userTurn.seq + 1);
      assert.equal(replacement.role, TurnRole.Assistant);
      assert.equal(store.listTurns(campaign.id, { limit: 50 }).total, 2);
      assert.throws(
        () => store.commitAssistantTurn({
          campaignId: campaign.id,
          userTurnId: pair.userTurn.id,
          assistantTurn: { mode: TurnMode.Normal, rawText: 'Twice.' },
          assistantBeats: [{ speakerType: SpeakerType.Narrator, speakerName: 'Narrator', text: 'Twice.' }],
          nextSceneState: buildSceneState('Courtyard', 1, []),
          spendIds: [],
        }),
        /not the given user turn/,
      );
      assert.equal(store.listTurns(campaign.id, { limit: 50 }).total, 2);
    } finally {
      store.close();
    }
  });

  it('stores one beat without the option or with an empty list', () => {
    const store = new SqliteStore(':memory:');
    try {
      assert.equal(commit(store, undefined).pair.userTurn.beats.length, 1);
      assert.equal(commit(store, []).pair.userTurn.beats.length, 1);
    } finally {
      store.close();
    }
  });

  it('refuses a bad extra beat and rolls the whole commit back', () => {
    const store = new SqliteStore(':memory:');
    try {
      const campaign = store.createCampaign({ title: 'Rollback', sceneState: buildSceneState('Courtyard', 1, []) });
      const lyra = store.createCharacter(campaign.id, {
        slug: 'lyra',
        name: 'Lyra',
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Indigo,
      });
      const narrator = { speakerType: SpeakerType.Narrator, speakerName: 'Narrator', text: 'y' };
      const badLists = [
        'text',
        [null],
        [{ ...narrator, speakerType: 'robot' }],
        [{ ...narrator, speakerName: '' }],
        [{ ...narrator, text: 5 }],
        [narrator, { ...narrator, characterId: 'phantom' }],
      ];
      const changesBefore = store.getLocalChangeSeq();
      for (const bad of badLists) {
        assert.throws(
          () => store.commitTurnPair({
            campaignId: campaign.id,
            userTurn: { mode: TurnMode.Normal, rawText: 'I wave.', witnessIds: [lyra.id] },
            userBeat: { speakerType: SpeakerType.Player, characterId: lyra.id, speakerName: 'Lyra', text: 'I wave.' },
            userExtraBeats: bad,
            assistantTurn: { mode: TurnMode.Normal, rawText: 'Hello.', witnessIds: [lyra.id] },
            assistantBeats: [{ speakerType: SpeakerType.Character, characterId: lyra.id, speakerName: 'Lyra', text: 'Hello.' }],
            nextSceneState: buildSceneState('Courtyard', 1, [lyra.id]),
          }),
          undefined,
          JSON.stringify(bad),
        );
      }
      assert.equal(store.listTurns(campaign.id, { limit: 50 }).total, 0);
      assert.equal(store.getLocalChangeSeq(), changesBefore);
    } finally {
      store.close();
    }
  });
});

describe('SceneStyle enum and SqliteStore sceneStyles settings', () => {
  const EXPECTED_SPEC_DEFAULTS = Object.freeze({
    [SceneStyle.None]:
      'Plain, grounded everyday prose that matches the scale of what was just said—ordinary remarks get direct, natural answers without artificial drama. Keep sentence rhythm relaxed and conversational, anchored in what each person is actually doing right now.',
    [SceneStyle.Explicit]:
      "Write physical intimacy plainly and directly—naming bodies, arousal, fluids, touch, and acts in concrete sensory detail without euphemism. Let rhythm follow the moment with lingering physical responsiveness and distinct, vocal character voices that match the world's mood.",
    [SceneStyle.Combat]:
      'Crisp, kinetic blow-by-blow prose in short, punchy sentences grounded in distance, footing, weight, pain, and shifting openings. Keep introspection minimal during exchanges and let every heavy clash visibly cost stamina, balance, or position.',
    [SceneStyle.Tension]:
      'Taut, economical prose with sharp timing and concrete physical pressure—glances, shifting weight, interruptions, and what hangs unsaid. Carry the stakes through specific changes in the room and pointed dialogue rather than melodrama.',
    [SceneStyle.Emotional]:
      'Unhurried, plain-spoken prose that gives weight and breathing room to what passes between people. Convey feeling through posture, hesitation, silences, and what goes unsaid rather than naming or lecturing the emotion.',
    [SceneStyle.Banter]:
      "Quick, light-footed back-and-forth built directly off the last line spoken, with lean staging and snappy conversational timing. Let each character's own cadence, wit, and small physical gestures carry the rhythm.",
    [SceneStyle.Travel]:
      'Steady, forward-moving rhythm anchored in distance, terrain, weather, light, and physical fatigue. Surface concrete roadside details and passing people with business of their own, keeping routine transitions brisk unless something earns a closer look.',
    [SceneStyle.Investigation]:
      'Patient, exact observation in clear, uncluttered sentences. Present what can be seen, read, overheard, or found one concrete detail at a time, letting characters speak only from what they actually know while leaving conclusions to the player.',
  });

  const EXPECTED_LABELS = Object.freeze({
    [SceneStyle.Explicit]: 'Explicit',
    [SceneStyle.Combat]: 'Combat',
    [SceneStyle.Tension]: 'Tension',
    [SceneStyle.Emotional]: 'Emotional',
    [SceneStyle.Banter]: 'Banter',
    [SceneStyle.Travel]: 'Travel',
    [SceneStyle.Investigation]: 'Investigation',
    [SceneStyle.None]: 'Normal',
  });

  const UNKNOWN_STYLE_KEY = 'dance';
  const EMPTY_STYLE_KEY = '';
  const INVALID_STYLE_KEYS = Object.freeze([UNKNOWN_STYLE_KEY, '__proto__', 'constructor', EMPTY_STYLE_KEY]);
  const KEPT_SHEET_SUITE = Object.freeze({
    TempPrefix: 'worlds-store-kept-sheet-',
    DbName: 'kept-sheet.sqlite',
    CampaignTitle: 'Untouched Sheets',
    EditedCampaignTitle: 'Edited Sheet',
    EditedText: 'My own tension sheet.',
  });

  it('freezes SceneStyle, validates EditableValues/AllValues, matches exact spec defaults, and labels every case', () => {
    assert.equal(Object.isFrozen(SceneStyle), true);
    assert.equal(Object.isFrozen(SceneStyle.EditableValues), true);
    assert.equal(Object.isFrozen(SceneStyle.AllValues), true);
    assert.equal(Object.isFrozen(SceneStyle.Defaults), true);
    assert.equal(Object.getPrototypeOf(SceneStyle.Defaults), Object.prototype);

    assert.equal(SceneStyle.EditableValues.length, 8);
    assert.equal(SceneStyle.EditableValues[0], SceneStyle.None);
    assert.equal(SceneStyle.AllValues.length, 8);
    assert.equal(SceneStyle.AllValues[7], SceneStyle.None);
    assert.deepEqual(new Set(SceneStyle.AllValues), new Set(SceneStyle.EditableValues));
    assert.deepEqual(SceneStyle.Defaults, EXPECTED_SPEC_DEFAULTS);
    assert.equal(SceneStyle.PlainText, EXPECTED_SPEC_DEFAULTS[SceneStyle.None]);

    for (const styleKey of SceneStyle.AllValues) {
      assert.equal(SceneStyle.label(styleKey), EXPECTED_LABELS[styleKey]);
    }
    assert.throws(() => SceneStyle.label(UNKNOWN_STYLE_KEY), RangeError);
    assert.throws(() => SceneStyle.label(EMPTY_STYLE_KEY), RangeError);
  });

  it('merges partial sceneStyles updates, preserves untouched defaults, and rejects invalid keys or values', () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'worlds-store-styles-test-'));
    tempDirs.push(tempDir);
    const dbPath = path.join(tempDir, 'styles.sqlite');
    const store = new SqliteStore(dbPath);
    try {
      const initial = store.getSettings();
      assert.deepEqual(initial.sceneStyles, EXPECTED_SPEC_DEFAULTS);

      const seqBefore = store.getLocalChangeSeq();
      const noOp = store.updateSettings({ sceneStyles: { [SceneStyle.Combat]: undefined } });
      assert.deepEqual(noOp.sceneStyles, EXPECTED_SPEC_DEFAULTS);
      assert.equal(store.getLocalChangeSeq(), seqBefore);

      const merged = store.updateSettings({
        sceneStyles: { [SceneStyle.Combat]: 'Custom fight instructions.' },
      });
      assert.equal(merged.sceneStyles[SceneStyle.Combat], 'Custom fight instructions.');
      assert.equal(merged.sceneStyles[SceneStyle.Explicit], EXPECTED_SPEC_DEFAULTS[SceneStyle.Explicit]);
      assert.equal(merged.sceneStyles[SceneStyle.Investigation], EXPECTED_SPEC_DEFAULTS[SceneStyle.Investigation]);
      assert.equal(store.getLocalChangeSeq(), seqBefore + 1);

      const mergedSecond = store.updateSettings({
        sceneStyles: { [SceneStyle.Tension]: 'Custom tension instructions.' },
      });
      assert.equal(mergedSecond.sceneStyles[SceneStyle.Combat], 'Custom fight instructions.');
      assert.equal(mergedSecond.sceneStyles[SceneStyle.Tension], 'Custom tension instructions.');

      for (const badShape of [null, [], SceneStyle.Combat, 5, new Map()]) {
        assert.throws(() => store.updateSettings({ sceneStyles: badShape }), TypeError);
      }

      for (const badKey of INVALID_STYLE_KEYS) {
        const badPatch = JSON.parse(`{"sceneStyles":{"${badKey}":"bad text"}}`);
        assert.throws(() => store.updateSettings(badPatch), RangeError);
      }

      for (const badValue of [null, 42, false, ['line'], { text: 'obj' }]) {
        assert.throws(() => store.updateSettings({ sceneStyles: { [SceneStyle.Banter]: badValue } }), TypeError);
      }

      const persisted = store.getSettings();
      assert.equal(persisted.sceneStyles[SceneStyle.Combat], 'Custom fight instructions.');
      assert.equal(persisted.sceneStyles[SceneStyle.Tension], 'Custom tension instructions.');
      assert.equal(persisted.sceneStyles[SceneStyle.Banter], EXPECTED_SPEC_DEFAULTS[SceneStyle.Banter]);
    } finally {
      store.close();
    }

    const rawDb = new DatabaseSync(dbPath);
    try {
      rawDb.prepare('INSERT OR REPLACE INTO settings (key, value_json) VALUES (?, ?)').run(
        'sceneStyles',
        JSON.stringify({ [SceneStyle.Combat]: 99, [UNKNOWN_STYLE_KEY]: 'forbidden', [SceneStyle.Banter]: 'Kept string' }),
      );
    } finally {
      rawDb.close();
    }

    const reopened = new SqliteStore(dbPath);
    try {
      const recovered = reopened.getSettings();
      assert.equal(recovered.sceneStyles[SceneStyle.Combat], EXPECTED_SPEC_DEFAULTS[SceneStyle.Combat]);
      assert.equal(recovered.sceneStyles[SceneStyle.Banter], 'Kept string');
      assert.equal(recovered.sceneStyles[SceneStyle.None], EXPECTED_SPEC_DEFAULTS[SceneStyle.None]);
      assert.equal(Object.hasOwn(recovered.sceneStyles, UNKNOWN_STYLE_KEY), false);
    } finally {
      reopened.close();
    }
  });

  it('a new campaign reads the current sheets and an edited one keeps its own', () => {
    const suite = KEPT_SHEET_SUITE;
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), suite.TempPrefix));
    tempDirs.push(tempDir);
    const dbPath = path.join(tempDir, suite.DbName);
    let untouchedId;
    let editedId;
    const store = new SqliteStore(dbPath);
    try {
      untouchedId = store.createCampaign({ title: suite.CampaignTitle }).id;
      editedId = store.createCampaign({ title: suite.EditedCampaignTitle }).id;
      store.updateCampaign(editedId, { sceneStyles: { [SceneStyle.Tension]: suite.EditedText } });
    } finally {
      store.close();
    }

    const reopened = new SqliteStore(dbPath);
    try {
      assert.deepEqual(reopened.getCampaignSceneStyles(untouchedId), EXPECTED_SPEC_DEFAULTS);
      assert.deepEqual(reopened.getCampaignSceneStyles(editedId), {
        ...EXPECTED_SPEC_DEFAULTS,
        [SceneStyle.Tension]: suite.EditedText,
      });
    } finally {
      reopened.close();
    }
  });

  it('defaults sceneState.style and pinnedStyle, validates updates, and backfills legacy JSON rows on read', () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'worlds-store-scene-style-'));
    tempDirs.push(tempDir);
    const dbPath = path.join(tempDir, 'scene-style.sqlite');
    const store = new SqliteStore(dbPath);
    let campaignId;
    try {
      const campaign = store.createCampaign({ title: 'Scene Style Store Check' });
      campaignId = campaign.id;
      assert.equal(campaign.sceneState.style, SceneStyle.None);
      assert.equal(campaign.sceneState.pinnedStyle, null);

      const pinned = store.updateCampaign(campaignId, {
        sceneState: { pinnedStyle: SceneStyle.Explicit, style: SceneStyle.Combat },
      });
      assert.equal(pinned.sceneState.pinnedStyle, SceneStyle.Explicit);
      assert.equal(pinned.sceneState.style, SceneStyle.Combat);

      const clearedPin = store.updateCampaign(campaignId, {
        sceneState: { pinnedStyle: null },
      });
      assert.equal(clearedPin.sceneState.pinnedStyle, null);
      assert.equal(clearedPin.sceneState.style, SceneStyle.Combat);

      for (const badType of [42, true, {}]) {
        assert.throws(
          () => store.updateCampaign(campaignId, { sceneState: { style: badType } }),
          TypeError,
        );
        assert.throws(
          () => store.updateCampaign(campaignId, { sceneState: { pinnedStyle: badType } }),
          TypeError,
        );
      }
      assert.throws(
        () => store.updateCampaign(campaignId, { sceneState: { style: UNKNOWN_STYLE_KEY } }),
        RangeError,
      );
      assert.throws(
        () => store.updateCampaign(campaignId, { sceneState: { pinnedStyle: UNKNOWN_STYLE_KEY } }),
        RangeError,
      );
      assert.throws(
        () => store.updateCampaign(campaignId, { sceneState: { pinnedStyle: EMPTY_STYLE_KEY } }),
        RangeError,
      );

      store.commitTurnPair({
        campaignId,
        userTurn: { mode: TurnMode.Normal, rawText: 'Step inside.' },
        userBeat: { speakerType: SpeakerType.Narrator, characterId: null, speakerName: SpeakerType.label(SpeakerType.Narrator), text: 'Step inside.' },
        assistantTurn: { mode: TurnMode.Normal, rawText: 'Lantern light.' },
        assistantBeats: [{ speakerType: SpeakerType.Narrator, characterId: null, speakerName: SpeakerType.label(SpeakerType.Narrator), text: 'Lantern light.' }],
        nextSceneState: buildSceneState('Inn', 1, []),
      });
    } finally {
      store.close();
    }

    const legacySceneJson = JSON.stringify({
      sceneNumber: 1,
      day: 1,
      timeLabel: 'Morning',
      location: 'Legacy Pier',
      sceneType: SceneType.Public,
      presentIds: [],
      remoteIds: [],
      offscreenNotes: {},
      activeWalkOns: [],
    });
    const rawDb = new DatabaseSync(dbPath);
    try {
      rawDb.prepare('UPDATE campaigns SET scene_state_json = ? WHERE id = ?').run(legacySceneJson, campaignId);
      rawDb.prepare(
        'UPDATE turns SET scene_state_before_json = ?, scene_state_after_json = ? WHERE campaign_id = ?',
      ).run(legacySceneJson, legacySceneJson, campaignId);
    } finally {
      rawDb.close();
    }

    const reopened = new SqliteStore(dbPath);
    try {
      const mappedCampaign = reopened.getCampaign(campaignId);
      assert.equal(mappedCampaign.sceneState.style, SceneStyle.None);
      assert.equal(mappedCampaign.sceneState.pinnedStyle, null);
      assert.equal(reopened.listCampaigns().items[0].sceneState.style, SceneStyle.None);
      assert.equal(reopened.listCampaigns().items[0].sceneState.pinnedStyle, null);

      const turnsPage = reopened.listTurns(campaignId);
      for (const turn of turnsPage.items) {
        assert.equal(turn.sceneStateBefore.style, SceneStyle.None);
        assert.equal(turn.sceneStateBefore.pinnedStyle, null);
        assert.equal(turn.sceneStateAfter.style, SceneStyle.None);
        assert.equal(turn.sceneStateAfter.pinnedStyle, null);
      }

      const deletedAssistant = reopened.deleteLastAssistantTurn(campaignId);
      assert.equal(deletedAssistant.restoredSceneState.style, SceneStyle.None);
      assert.equal(deletedAssistant.restoredSceneState.pinnedStyle, null);
      assert.equal(reopened.getCampaign(campaignId).sceneState.style, SceneStyle.None);
      assert.equal(reopened.getCampaign(campaignId).sceneState.pinnedStyle, null);
    } finally {
      reopened.close();
    }
  });
});

describe('SqliteStore hardened character search', () => {
  const COMMA_PROBE = ',';
  const SEARCH_CONSTANTS = Object.freeze({
    ExpectedMaxQueryLength: 100,
    ExpectedEscapeChar: '\\',
    ExpectedControlPatternSource: '\\p{Cc}',
    ExpectedControlPatternFlags: 'u',
    ExpectedMaxLengthMessage: 'query must be at most 100 characters.',
    ExpectedControlMessage: 'query must not contain control characters.',
    PaddingPrefix: '   ',
    AshQuery: 'ash',
    VaultSlug: 'vault_keeper',
    FillerChar: 'a',
    UnderscoreName: 'under_score',
    BackslashName: 'back\\slash',
    EscapedPercentAlias: 'Rate\\%Split',
    CaptainAshAlias: 'Captain Ash',
    SmallPageSize: 2,
    LargePageSize: 4,
    ControlRanges: Object.freeze([
      Object.freeze({ first: 0x00, last: 0x1f }),
      Object.freeze({ first: 0x7f, last: 0x9f }),
    ]),
    AcceptedNeighbourCodes: Object.freeze([0x20, 0x7e, 0xa0, 0x200b, 0x202e]),
    ExactNonAsciiName: 'Élodie',
    LowerNonAsciiQuery: 'élodie',
    ArchivedMatchName: 'Ashby Archived',
    SqlInjectionOr: "' OR 1=1 --",
    SqlInjectionDrop: '\'"; DROP TABLE characters; --',
    CommaProbe: COMMA_PROBE,
    JsonProbes: Object.freeze(['[', ']', '"', COMMA_PROBE]),
  });

  /**
   * @param {number} code
   * @returns {string}
   */
  function buildFilledProbe(code) {
    return `${SEARCH_CONSTANTS.FillerChar}${String.fromCharCode(code)}${SEARCH_CONSTANTS.FillerChar}`;
  }

  /**
   * @param {SqliteStore} store
   * @param {string} campaignId
   * @returns {Record<string, object>}
   * @throws {Error}
   */
  function seedSearchCast(store, campaignId) {
    const lyra = store.createCharacter(campaignId, {
      slug: 'lyra-vale',
      name: 'Lyra Vale',
      aliases: ['Starling', SEARCH_CONSTANTS.CaptainAshAlias],
      tier: CharacterTier.Main,
      avatarToken: AvatarToken.Sage,
    });
    const elodie = store.createCharacter(campaignId, {
      slug: 'elodie-marsh',
      name: SEARCH_CONSTANTS.ExactNonAsciiName,
      aliases: ['Marsh Lantern'],
      tier: CharacterTier.Main,
      avatarToken: AvatarToken.Rose,
    });
    const percentChar = store.createCharacter(campaignId, {
      slug: 'pct-broker',
      name: '100% Pure',
      aliases: ['Esc\\Pct', SEARCH_CONSTANTS.EscapedPercentAlias],
      tier: CharacterTier.Recurring,
      avatarToken: AvatarToken.Amber,
    });
    const underscoreChar = store.createCharacter(campaignId, {
      slug: 'under-score',
      name: SEARCH_CONSTANTS.UnderscoreName,
      aliases: ['Agent_Zero'],
      tier: CharacterTier.Recurring,
      avatarToken: AvatarToken.Slate,
    });
    const backslashChar = store.createCharacter(campaignId, {
      slug: 'slash-scout',
      name: SEARCH_CONSTANTS.BackslashName,
      aliases: ['Path\\Marker'],
      tier: CharacterTier.Recurring,
      avatarToken: AvatarToken.Teal,
    });
    const ashOne = store.createCharacter(campaignId, {
      slug: 'ash-alpha',
      name: 'Ash Alpha',
      aliases: ['Cinder'],
      tier: CharacterTier.Recurring,
      avatarToken: AvatarToken.Indigo,
    });
    const ashTwo = store.createCharacter(campaignId, {
      slug: 'ash-beta',
      name: 'Ash Beta',
      aliases: ['Ember'],
      tier: CharacterTier.Recurring,
      avatarToken: AvatarToken.Coral,
    });
    const ashSlug = store.createCharacter(campaignId, {
      slug: 'cinder-ash-three',
      name: 'Bram Mercer',
      aliases: ['Quiet Watch'],
      tier: CharacterTier.Recurring,
      avatarToken: AvatarToken.Plum,
    });
    const archivedAsh = store.createCharacter(campaignId, {
      slug: 'ashby-archived',
      name: SEARCH_CONSTANTS.ArchivedMatchName,
      aliases: ['Old Ash'],
      archived: true,
      tier: CharacterTier.Recurring,
      avatarToken: AvatarToken.Slate,
    });

    return {
      lyra,
      elodie,
      percentChar,
      underscoreChar,
      backslashChar,
      ashOne,
      ashTwo,
      ashSlug,
      archivedAsh,
    };
  }

  it('exposes frozen query validation constants and matches name, slug, and json_each aliases case-insensitively for ASCII', () => {
    assert.equal(Object.isFrozen(SqliteStore.Settings), true);
    assert.equal(SqliteStore.Settings.MaxCharacterQueryLength, SEARCH_CONSTANTS.ExpectedMaxQueryLength);
    assert.equal(SqliteStore.Settings.LikeEscapeChar, SEARCH_CONSTANTS.ExpectedEscapeChar);
    assert.notEqual(SqliteStore.Settings.AsciiUpperPattern, SqliteStore.Settings.AsciiUpperPattern);
    assert.equal(SqliteStore.Settings.ControlCharPattern.source, SEARCH_CONSTANTS.ExpectedControlPatternSource);
    assert.equal(SqliteStore.Settings.ControlCharPattern.flags, SEARCH_CONSTANTS.ExpectedControlPatternFlags);

    const store = new SqliteStore(':memory:');
    try {
      const campaign = store.createCampaign({ title: 'Cast Search' });
      const otherCampaign = store.createCampaign({ title: 'Other Campaign' });
      const cast = seedSearchCast(store, campaign.id);
      store.createCharacter(otherCampaign.id, {
        slug: 'lyra-outsider',
        name: 'Lyra Outsider',
        aliases: [SEARCH_CONSTANTS.CaptainAshAlias],
      });

      const byName = store.listCharacters(campaign.id, { query: 'LYRA' });
      assert.equal(byName.total, 1);
      assert.deepEqual(byName.items.map((character) => character.id), [cast.lyra.id]);

      const bySlug = store.listCharacters(campaign.id, { query: 'CINDER-ASH-THREE' });
      assert.equal(bySlug.total, 1);
      assert.deepEqual(bySlug.items.map((character) => character.id), [cast.ashSlug.id]);

      const byAlias = store.listCharacters(campaign.id, { query: 'STARLING' });
      assert.equal(byAlias.total, 1);
      assert.deepEqual(byAlias.items.map((character) => character.id), [cast.lyra.id]);

      const byExactNonAscii = store.listCharacters(campaign.id, { query: SEARCH_CONSTANTS.ExactNonAsciiName });
      assert.equal(byExactNonAscii.total, 1);
      assert.deepEqual(byExactNonAscii.items.map((character) => character.id), [cast.elodie.id]);

      const byLowerNonAscii = store.listCharacters(campaign.id, { query: SEARCH_CONSTANTS.LowerNonAsciiQuery });
      assert.equal(byLowerNonAscii.total, 0);

      const paddedAllowed = store.listCharacters(campaign.id, { query: '  starling  ' });
      assert.equal(paddedAllowed.total, 1);
      assert.equal(paddedAllowed.items[0].id, cast.lyra.id);

      const exactMaxQuery = SEARCH_CONSTANTS.FillerChar.repeat(SqliteStore.Settings.MaxCharacterQueryLength);
      assert.equal(store.listCharacters(campaign.id, { query: exactMaxQuery }).total, 0);
    } finally {
      store.close();
    }
  });

  it('escapes LIKE wildcards and backslashes in order, blocks SQL injection, and avoids JSON syntax false positives', () => {
    const store = new SqliteStore(':memory:');
    try {
      const campaign = store.createCampaign({ title: 'Wildcard Safety' });
      const cast = seedSearchCast(store, campaign.id);
      const commaChar = store.createCharacter(campaign.id, {
        slug: 'comma-alias',
        name: 'Comma Carrier',
        aliases: ['East,West'],
      });
      const vaultChar = store.createCharacter(campaign.id, {
        slug: SEARCH_CONSTANTS.VaultSlug,
        name: 'Dara Quill',
        aliases: ['Night Clerk'],
      });

      const injectOne = store.listCharacters(campaign.id, { query: SEARCH_CONSTANTS.SqlInjectionOr });
      assert.equal(injectOne.total, 0);
      assert.equal(injectOne.items.length, 0);

      const injectTwo = store.listCharacters(campaign.id, { query: SEARCH_CONSTANTS.SqlInjectionDrop });
      assert.equal(injectTwo.total, 0);
      assert.equal(store.listCharacters(campaign.id).total, 10);

      const vaultSlugMatch = store.listCharacters(campaign.id, { query: SEARCH_CONSTANTS.VaultSlug });
      assert.equal(vaultSlugMatch.total, 1);
      assert.deepEqual(vaultSlugMatch.items.map((character) => character.id), [vaultChar.id]);

      const pctMatch = store.listCharacters(campaign.id, { query: '100%' });
      assert.equal(pctMatch.total, 1);
      assert.deepEqual(pctMatch.items.map((character) => character.id), [cast.percentChar.id]);

      const lonePctMatch = store.listCharacters(campaign.id, { query: '%' });
      assert.equal(lonePctMatch.total, 1);
      assert.deepEqual(lonePctMatch.items.map((character) => character.id), [cast.percentChar.id]);

      const escapedSlashPctMatch = store.listCharacters(campaign.id, { query: SEARCH_CONSTANTS.EscapedPercentAlias });
      assert.equal(escapedSlashPctMatch.total, 1);
      assert.deepEqual(escapedSlashPctMatch.items.map((character) => character.id), [cast.percentChar.id]);

      const missSlashPctMatch = store.listCharacters(campaign.id, { query: 'Esc\\%' });
      assert.equal(missSlashPctMatch.total, 0);

      const underscoreMatch = store.listCharacters(campaign.id, { query: SEARCH_CONSTANTS.UnderscoreName });
      assert.equal(underscoreMatch.total, 1);
      assert.deepEqual(underscoreMatch.items.map((character) => character.id), [cast.underscoreChar.id]);

      const loneUnderscoreMatch = store.listCharacters(campaign.id, { query: '_' });
      assert.equal(loneUnderscoreMatch.total, 2);
      assert.deepEqual(
        loneUnderscoreMatch.items.map((character) => character.id),
        [vaultChar.id, cast.underscoreChar.id],
      );

      const backslashMatch = store.listCharacters(campaign.id, { query: SEARCH_CONSTANTS.BackslashName });
      assert.equal(backslashMatch.total, 1);
      assert.deepEqual(backslashMatch.items.map((character) => character.id), [cast.backslashChar.id]);

      const loneBackslashMatch = store.listCharacters(campaign.id, { query: SEARCH_CONSTANTS.ExpectedEscapeChar });
      assert.equal(loneBackslashMatch.total, 2);
      assert.deepEqual(
        loneBackslashMatch.items.map((character) => character.id),
        [cast.percentChar.id, cast.backslashChar.id],
      );

      for (const jsonProbe of SEARCH_CONSTANTS.JsonProbes) {
        const probeResult = store.listCharacters(campaign.id, { query: jsonProbe });
        if (jsonProbe === SEARCH_CONSTANTS.CommaProbe) {
          assert.equal(probeResult.total, 1);
          assert.deepEqual(probeResult.items.map((character) => character.id), [commaChar.id]);
        } else {
          assert.equal(probeResult.total, 0);
        }
      }
    } finally {
      store.close();
    }
  });

  it('paginates filtered results with accurate total, keyset cursor ordering, and includeArchived support', () => {
    const store = new SqliteStore(':memory:');
    try {
      const campaign = store.createCampaign({ title: 'Filtered Pagination' });
      const cast = seedSearchCast(store, campaign.id);

      const pageOne = store.listCharacters(campaign.id, {
        query: SEARCH_CONSTANTS.AshQuery,
        limit: SEARCH_CONSTANTS.SmallPageSize,
      });
      assert.equal(pageOne.total, 5);
      assert.equal(pageOne.items.length, 2);
      assert.notEqual(pageOne.nextCursor, null);

      const pageTwo = store.listCharacters(campaign.id, {
        query: SEARCH_CONSTANTS.AshQuery,
        limit: SEARCH_CONSTANTS.SmallPageSize,
        after: pageOne.nextCursor,
      });
      assert.equal(pageTwo.total, 5);
      assert.equal(pageTwo.items.length, 2);
      assert.notEqual(pageTwo.nextCursor, null);

      const pageThree = store.listCharacters(campaign.id, {
        query: SEARCH_CONSTANTS.AshQuery,
        limit: SEARCH_CONSTANTS.SmallPageSize,
        after: pageTwo.nextCursor,
      });
      assert.equal(pageThree.total, 5);
      assert.equal(pageThree.items.length, 1);
      assert.equal(pageThree.nextCursor, null);

      const activeOrderedIds = [...pageOne.items, ...pageTwo.items, ...pageThree.items].map((character) => character.id);
      assert.deepEqual(activeOrderedIds, [
        cast.ashOne.id,
        cast.ashTwo.id,
        cast.ashSlug.id,
        cast.lyra.id,
        cast.backslashChar.id,
      ]);

      const archivedPageOne = store.listCharacters(campaign.id, {
        query: SEARCH_CONSTANTS.AshQuery,
        includeArchived: true,
        limit: SEARCH_CONSTANTS.LargePageSize,
      });
      assert.equal(archivedPageOne.total, 6);
      assert.equal(archivedPageOne.items.length, 4);
      assert.notEqual(archivedPageOne.nextCursor, null);

      const archivedPageTwo = store.listCharacters(campaign.id, {
        query: SEARCH_CONSTANTS.AshQuery,
        includeArchived: true,
        limit: SEARCH_CONSTANTS.LargePageSize,
        after: archivedPageOne.nextCursor,
      });
      assert.equal(archivedPageTwo.total, 6);
      assert.equal(archivedPageTwo.items.length, 2);
      assert.equal(archivedPageTwo.nextCursor, null);

      const archivedIncludedIds = [...archivedPageOne.items, ...archivedPageTwo.items].map((character) => character.id);
      assert.deepEqual(archivedIncludedIds, [
        cast.ashOne.id,
        cast.ashTwo.id,
        cast.archivedAsh.id,
        cast.ashSlug.id,
        cast.lyra.id,
        cast.backslashChar.id,
      ]);
    } finally {
      store.close();
    }
  });

  it('rejects non-string, over-length padded, and control-char queries while normalizing whitespace-only queries to unfiltered', () => {
    const store = new SqliteStore(':memory:');
    try {
      const campaign = store.createCampaign({ title: 'Validation' });
      seedSearchCast(store, campaign.id);

      for (const nonString of [
        123,
        true,
        {},
        [SEARCH_CONSTANTS.AshQuery],
        {
          /**
           * @returns {string}
           */
          trim() {
            return SEARCH_CONSTANTS.AshQuery;
          },
        },
        new String(SEARCH_CONSTANTS.AshQuery),
      ]) {
        assert.throws(
          () => store.listCharacters(campaign.id, { query: nonString }),
          (error) => error instanceof TypeError && /query must be null or a string/.test(error.message),
        );
      }

      const paddingPrefix = SEARCH_CONSTANTS.PaddingPrefix;
      const maxQueryLength = SqliteStore.Settings.MaxCharacterQueryLength;
      const paddedTooLong = `${paddingPrefix}${SEARCH_CONSTANTS.FillerChar.repeat(
        SEARCH_CONSTANTS.ExpectedMaxQueryLength - paddingPrefix.length + 1,
      )}`;
      assert.equal(paddedTooLong.length, maxQueryLength + 1);
      assert.throws(
        () => store.listCharacters(campaign.id, { query: paddedTooLong }),
        (error) => error instanceof RangeError && error.message === SEARCH_CONSTANTS.ExpectedMaxLengthMessage,
      );

      /**
       * @param {unknown} error
       * @returns {boolean}
       */
      const isControlError = (error) => error instanceof RangeError
        && error.message === SEARCH_CONSTANTS.ExpectedControlMessage;

      for (const controlRange of SEARCH_CONSTANTS.ControlRanges) {
        for (let code = controlRange.first; code <= controlRange.last; code += 1) {
          assert.throws(
            () => store.listCharacters(campaign.id, { query: buildFilledProbe(code) }),
            isControlError,
          );
        }
      }

      assert.throws(
        () => store.listCharacters(campaign.id, { query: '  \n  ' }),
        isControlError,
      );

      for (const neighbourCode of SEARCH_CONSTANTS.AcceptedNeighbourCodes) {
        assert.doesNotThrow(
          () => store.listCharacters(campaign.id, { query: buildFilledProbe(neighbourCode) }),
        );
      }

      assert.equal(store.listCharacters(campaign.id, { query: '' }).total, 8);
      assert.equal(store.listCharacters(campaign.id, { query: paddingPrefix }).total, 8);
      assert.equal(store.listCharacters(campaign.id, { query: ' '.repeat(maxQueryLength) }).total, 8);
    } finally {
      store.close();
    }
  });
});

const ENTRY_SUITE = Object.freeze({
  TempDirPrefix: 'worlds-store-entries-test-',
  DbFileName: 'entries.sqlite',
  CampaignTitle: 'Entries Chronicle',
  OtherCampaignTitle: 'Other Chronicle',
  LizeSlug: 'lize',
  LizeName: 'Lize',
  FrostSlug: 'frost',
  FrostName: 'Frost Weaver',
  FrostAliases: Object.freeze(['Frosty', 'The Weaver']),
  GamelSlug: 'gamel',
  GamelName: 'Gamel',
  HeroSlug: 'hero',
  HeroName: 'Hero',
  GhostSlug: 'ghost',
  GhostName: 'Ghost',
  TwinOneSlug: 'twin-one',
  TwinOneName: 'Twin One',
  TwinTwoSlug: 'twin-two',
  TwinTwoName: 'Twin Two',
  TwinAlias: 'Twin',
  MiraSlug: 'mira',
  MiraStoneName: 'Mira Stone',
  MiraName: 'Mira',
  FrostyName: 'Frosty',
  FrostSlugName: 'frost',
  WeaverAliasName: 'the weaver',
  FrostShoutName: 'FROST WEAVER',
  FrostLongerName: 'Frost Weaver Jr',
  PaddedFrostName: '  frost weaver  ',
  TrimmedFrostName: 'frost weaver',
  NobodyName: 'Nobody',
  InjectionAbout: "Frost'; DROP TABLE card_entries; --",
  InjectionText: "it's 1' OR '1'='1",
  InjectionKind: "status'; DROP TABLE card_entries; --",
  InjectionEntryId: "x' OR '1'='1",
  FirstText: 'Wants to leave the harbor.',
  SecondText: 'Wants to stay in the harbor.',
  ThirdText: 'Wants to sail at dawn.',
  EditedText: 'Wants nothing at all.',
  PaddedText: '  padded text  ',
  PaddedTrimmedText: 'padded text',
  TabText: 'tab\tinside',
  NewlineText: 'line one\nline two',
  NulText: 'nul\u0000inside',
  DelText: 'del\u007finside',
  NextLineText: 'next\u0085line',
  LessThanText: 'a < b',
  GreaterThanText: 'a > b',
  TagText: '<reply>hi</reply>',
  MinimumLength: 1,
  FirstPlace: 1,
  BelowFirstPlace: 0,
  BelowMinimumLimit: 0,
  TextLimit: 500,
  OverTextLimit: 501,
  AboutLimit: 60,
  BadMaxLengths: Object.freeze([0, -1, Number.NaN, 1.5, '500']),
  FillerChar: 'a',
  AstralCodePoint: 0x1f600,
  FixedTimestamp: '2026-01-01T00:00:00.000Z',
  InvalidLimits: Object.freeze([0, 51, -1, 1.5, '5', null, Number.NaN]),
  InvalidStates: Object.freeze(['replaced', 'all', 'CURRENT', '', null, 5]),
  OnePastPage: 26,
  PageSize: 25,
  LikeTextPrefix: 'Like number ',
  WantTexts: Object.freeze(['Want one', 'Want two', 'Want three', 'Want four']),
  OlderTimestamps: Object.freeze([
    '2026-03-01T00:00:00.000Z',
    '2026-02-01T00:00:00.000Z',
    '2026-01-01T00:00:00.000Z',
    '2025-12-01T00:00:00.000Z',
  ]),
  RoundId: 'round-one',
  RoundCharacterId: 'round-character-one',
  OtherRoundCharacterId: 'round-character-two',
  RawEntryIds: Object.freeze(['raw-entry-one', 'raw-entry-two', 'raw-entry-three', 'raw-entry-four', 'raw-entry-five']),
  PaddedAbout: '  ',
  LikeLinePrefix: 'Like: ',
  RawRelationshipAbout: 'Raw person',
  RawText: 'Raw text',
  TextSuffix: ' text',
  EmptyText: '',
  BlankText: '   ',
  WhitespaceControlText: '\t\n',
  TrailingNewline: '\n',
  Padding: '  ',
  TrailingPadding: ' ',
  ArrayText: 'x',
  PaddedGamelName: ' GAMEL ',
  LineSeparatorText: `a${String.fromCodePoint(0x2028)}b`,
  ParagraphSeparatorText: `a${String.fromCodePoint(0x2029)}b`,
  ZeroWidthText: String.fromCodePoint(0x200b),
  NoBreakSpaceText: String.fromCodePoint(0xa0),
  ZeroWidthAndSpacesText: ` ${String.fromCodePoint(0x200b, 0x200b)} `,
  CombiningMarkText: String.fromCodePoint(0x301),
  AccentedText: `cafe${String.fromCodePoint(0x301)}`,
  EmojiText: String.fromCodePoint(0x1f600),
  QuestionBangText: '?!',
  EllipsisText: '...',
  HighSurrogate: String.fromCharCode(0xd800),
  LowSurrogate: String.fromCharCode(0xdc00),
  FullPage: 50,
  LoneHead: 'ab',
  LoneTail: 'cd',
  PlaceTexts: Object.freeze(['Place one', 'Place two', 'Place three', 'Place four']),
  PunctuationAbout: '.',
  DoublePunctuationAbout: '..',
  StarAbout: '***',
  TypeofString: 'string',
  Lines: Object.freeze({
    Other: 'other text',
    Secret: 'secret text',
    WantOne: 'want one text',
    WantTwo: 'want two text',
    RelationshipFrost: 'frost text',
    RelationshipGamel: 'gamel text',
    Status: 'status text',
    Preference: 'preference text',
    Gone: 'gone text',
    Old: 'old text',
  }),
  ExpectedLines: Object.freeze([
    'Status: status text',
    'Knows about Frost Weaver: frost text',
    'Knows about Gamel: gamel text',
    'Want: want one text',
    'Want: want two text',
    'Sexual preference: preference text',
    'Other: other text',
  ]),
  ExpectedKinds: Object.freeze([
    Object.freeze({ caseName: 'Direction', stored: 'direction', label: 'Direction' }),
    Object.freeze({ caseName: 'Status', stored: 'status', label: 'Status' }),
    Object.freeze({ caseName: 'Relationship', stored: 'relationship', label: 'Relationship' }),
    Object.freeze({ caseName: 'Knowledge', stored: 'knowledge', label: 'Knowledge' }),
    Object.freeze({ caseName: 'Want', stored: 'want', label: 'Want' }),
    Object.freeze({ caseName: 'Belief', stored: 'belief', label: 'Belief' }),
    Object.freeze({ caseName: 'Like', stored: 'like', label: 'Like' }),
    Object.freeze({ caseName: 'Dislike', stored: 'dislike', label: 'Dislike' }),
    Object.freeze({ caseName: 'SexualPreference', stored: 'sexual_preference', label: 'Sexual preference' }),
    Object.freeze({ caseName: 'Trait', stored: 'trait', label: 'Trait' }),
    Object.freeze({ caseName: 'Habit', stored: 'habit', label: 'Habit' }),
    Object.freeze({ caseName: 'Ability', stored: 'ability', label: 'Ability' }),
    Object.freeze({ caseName: 'Other', stored: 'other', label: 'Other' }),
  ]),
  ExpectedAuthors: Object.freeze([
    Object.freeze({ caseName: 'Operator', stored: 'operator', label: 'You' }),
    Object.freeze({ caseName: 'Round', stored: 'round', label: 'Brain' }),
  ]),
  ExpectedStates: Object.freeze([
    Object.freeze({ caseName: 'Current', stored: 'current', label: 'Current' }),
    Object.freeze({ caseName: 'Replaced', stored: 'replaced', label: 'Replaced' }),
    Object.freeze({ caseName: 'Retired', stored: 'retired', label: 'Retired' }),
  ]),
  ConflictName: 'ConflictError',
  ConflictStatus: 409,
  RoundKindCount: 11,
  KindCount: 13,
  BadKindValues: Object.freeze(['Status', 'STATUS', ' status', '', null, undefined, 5, {}, ['status']]),
  BadPayloads: Object.freeze([null, undefined, [], 'text', 5]),
  InvalidIds: Object.freeze(['', '   ', null, undefined, 5]),
  BadStateProbe: 'bogus',
  EmptyCursor: '',
  ForgedCursor: Object.freeze({ kindRank: '1', position: '1' }),
  CursorTampers: Object.freeze([{ kindRank: 'x' }, { position: '-1' }, { position: '1 OR 1=1' }, { kindRank: '' }]),
  InjectedPosition: Object.freeze({ position: "1' OR '1'='1" }),
  HistoryCursorDepth: '1',
  HistoryCursorBadDepth: 'x',
  CursorEncoding: 'base64url',
  CursorSegment: 'not-a-cursor',
  UnknownId: 'unknown-id',
  Messages: Object.freeze({
    TextType: 'text must be a string.',
    TextLength: 'text must be 1 to 500 characters.',
    TextLine: 'text must be a single line without control characters.',
    TextTag: 'text must not contain < or >.',
    AboutType: 'about must be a string.',
    AboutLength: 'about must be 1 to 60 characters.',
    AboutOnly: 'about is only accepted for knowledge.',
    AboutLine: 'about must be a single line without control characters.',
    AboutTag: 'about must not contain < or >.',
    UnknownKind: 'kind is not a known entry kind.',
    PayloadNotObject: 'Entry payload must be an object.',
    BadState: 'state must be "current" or "retired".',
    BadCursor: 'Invalid pagination cursor.',
    PlayerNoLorebook: 'The player character has no lorebook.',
    NotCurrent: 'This entry is not current.',
    NotRetired: 'This entry is not retired.',
    StatusTaken: 'Lize already has a status entry. Edit that one.',
    TextWellFormed: 'text must be well-formed text.',
    AboutWellFormed: 'about must be well-formed text.',
    TextVisible: 'text must hold visible characters.',
    BadMaxLength: 'maxLength must be null or a positive integer.',
    AboutVisible: 'about must hold visible characters.',
    AboutName: 'about must hold a name.',
    CharacterIdsNotArray: 'characterIds must be an array.',
  }),
  Sql: Object.freeze({
    MarkEntry: 'UPDATE card_entries SET needs_review = 1 WHERE id = ?',
    MarkCharacter: 'UPDATE card_entries SET needs_review = 1 WHERE character_id = ?',
    MarkRound: "UPDATE card_entries SET author = 'round' WHERE id = ?",
    FixTimestamps: 'UPDATE card_entries SET created_at = ? WHERE character_id = ?',
    ReadMark: 'SELECT needs_review AS marked FROM card_entries WHERE id = ?',
    CountByCharacter: 'SELECT COUNT(*) AS total FROM card_entries WHERE character_id = ?',
    CountByCampaign: 'SELECT COUNT(*) AS total FROM card_entries WHERE campaign_id = ?',
    CountAll: 'SELECT COUNT(*) AS total FROM card_entries',
    FixCreatedAt: 'UPDATE card_entries SET created_at = ? WHERE id = ?',
    ReadPosition: 'SELECT position FROM card_entries WHERE id = ?',
    ReadDecision: `SELECT needs_review AS marked, retired_by_round_character_id AS retiredBy,
      round_character_id AS roundId FROM card_entries WHERE id = ?`,
    InsertRound: `INSERT INTO brain_rounds (id, campaign_id, state, model, to_seq, started_at)
      VALUES (?, ?, 'done', 'test/model', 0, ?)`,
    InsertRoundCharacter: `INSERT INTO brain_round_characters (id, round_id, character_id, state, from_seq, to_seq)
      VALUES (?, ?, ?, 'done', 0, 0)`,
    SetRoundCharacter: 'UPDATE card_entries SET round_character_id = ? WHERE id = ?',
    SetRetiredBy: 'UPDATE card_entries SET retired_by_round_character_id = ? WHERE id = ?',
    InsertRaw: `INSERT INTO card_entries (id, campaign_id, character_id, kind, about_name, text, author, state,
      position, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 'operator', 'current', ?, ?, ?)`,
  }),
});

/**
 * @returns {{store: SqliteStore, dbPath: string}}
 * @throws {Error}
 */
function openEntryStore() {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), ENTRY_SUITE.TempDirPrefix));
  tempDirs.push(tempDir);
  const dbPath = path.join(tempDir, ENTRY_SUITE.DbFileName);
  return { store: new SqliteStore(dbPath), dbPath };
}

/**
 * @param {string} dbPath
 * @param {string} statement
 * @param {...unknown} parameters
 * @returns {Array<Record<string, unknown>>}
 * @throws {Error}
 */
function runRawStatement(dbPath, statement, ...parameters) {
  const rawDb = new DatabaseSync(dbPath);
  try {
    return rawDb.prepare(statement).all(...parameters);
  } finally {
    rawDb.close();
  }
}

/**
 * @param {string} dbPath
 * @param {string} statement
 * @param {...unknown} parameters
 * @returns {number}
 * @throws {Error}
 */
function countRawRows(dbPath, statement, ...parameters) {
  return Number(runRawStatement(dbPath, statement, ...parameters)[0].total);
}

/**
 * @param {SqliteStore} store
 * @param {string} campaignId
 * @param {string} slug
 * @param {string} name
 * @param {Record<string, unknown>} [extra]
 * @returns {object}
 * @throws {Error}
 */
function addEntryCharacter(store, campaignId, slug, name, extra = {}) {
  return store.createCharacter(campaignId, {
    slug,
    name,
    tier: CharacterTier.Main,
    avatarToken: AvatarToken.Rose,
    ...extra,
  });
}

/**
 * @param {SqliteStore} store
 * @returns {{campaign: object, lize: object, frost: object, gamel: object, hero: object}}
 * @throws {Error}
 */
function seedEntryWorld(store) {
  const campaign = store.createCampaign({ title: ENTRY_SUITE.CampaignTitle });
  return {
    campaign,
    lize: addEntryCharacter(store, campaign.id, ENTRY_SUITE.LizeSlug, ENTRY_SUITE.LizeName),
    frost: addEntryCharacter(store, campaign.id, ENTRY_SUITE.FrostSlug, ENTRY_SUITE.FrostName, {
      aliases: [...ENTRY_SUITE.FrostAliases],
    }),
    gamel: addEntryCharacter(store, campaign.id, ENTRY_SUITE.GamelSlug, ENTRY_SUITE.GamelName),
    hero: addEntryCharacter(store, campaign.id, ENTRY_SUITE.HeroSlug, ENTRY_SUITE.HeroName, { isPlayer: true }),
  };
}

/**
 * @param {string} kind
 * @param {string} [text]
 * @returns {{kind: string, text: string, about?: string}}
 * @throws {RangeError}
 */
function buildEntryPayload(kind, text = `${EntryKind.label(kind)}${ENTRY_SUITE.TextSuffix}`) {
  if (kind === EntryKind.Knowledge) {
    return { kind, about: ENTRY_SUITE.GamelName, text };
  }
  return { kind, text };
}

/**
 * @param {SqliteStore} store
 * @param {string} campaignId
 * @param {string} characterId
 * @param {string} about
 * @param {string} [text]
 * @returns {object | null}
 * @throws {Error}
 */
function addKnowledgeAbout(store, campaignId, characterId, about, text = ENTRY_SUITE.FirstText) {
  return store.createCardEntry(campaignId, characterId, { kind: EntryKind.Knowledge, about, text });
}

/**
 * @param {() => unknown} action
 * @param {string} message
 * @returns {void}
 * @throws {Error}
 */
function assertConflict(action, message) {
  assert.throws(action, (error) => error instanceof ConflictError
    && error.message === message
    && error.name === ENTRY_SUITE.ConflictName
    && error.statusCode === ENTRY_SUITE.ConflictStatus);
}

/**
 * @param {() => unknown} action
 * @param {Function} errorType
 * @param {string} message
 * @returns {void}
 * @throws {Error}
 */
function assertRefused(action, errorType, message) {
  assert.throws(action, (error) => error instanceof errorType && error.message === message);
}

/**
 * @param {number} length
 * @returns {string}
 */
function buildFiller(length) {
  return ENTRY_SUITE.FillerChar.repeat(length);
}

/**
 * @param {Record<string, string>} payload
 * @returns {string}
 */
function encodeRawCursor(payload) {
  return Buffer.from(JSON.stringify(payload)).toString(ENTRY_SUITE.CursorEncoding);
}

/**
 * @param {string} dbPath
 * @param {string} entryId
 * @returns {{marked: number, retiredBy: string | null, roundId: string | null}}
 * @throws {Error}
 */
function readDecisionRow(dbPath, entryId) {
  const row = runRawStatement(dbPath, ENTRY_SUITE.Sql.ReadDecision, entryId)[0];
  return { marked: Number(row.marked), retiredBy: row.retiredBy, roundId: row.roundId };
}

/**
 * @param {string} dbPath
 * @param {string} entryId
 * @returns {number}
 * @throws {Error}
 */
function readPosition(dbPath, entryId) {
  return Number(runRawStatement(dbPath, ENTRY_SUITE.Sql.ReadPosition, entryId)[0].position);
}

/**
 * @param {string} dbPath
 * @param {string} campaignId
 * @param {string} characterId
 * @returns {void}
 * @throws {Error}
 */
function seedRoundRows(dbPath, campaignId, characterId) {
  runRawStatement(dbPath, ENTRY_SUITE.Sql.InsertRound, ENTRY_SUITE.RoundId, campaignId, ENTRY_SUITE.FixedTimestamp);
  runRawStatement(
    dbPath,
    ENTRY_SUITE.Sql.InsertRoundCharacter,
    ENTRY_SUITE.RoundCharacterId,
    ENTRY_SUITE.RoundId,
    characterId,
  );
  runRawStatement(
    dbPath,
    ENTRY_SUITE.Sql.InsertRoundCharacter,
    ENTRY_SUITE.OtherRoundCharacterId,
    ENTRY_SUITE.RoundId,
    characterId,
  );
}

/**
 * @param {string} dbPath
 * @param {{entryId: string, campaignId: string, characterId: string, kind: string, aboutName: string | null, position: number}} fields
 * @returns {void}
 * @throws {Error}
 */
function insertRawEntry(dbPath, fields) {
  runRawStatement(
    dbPath,
    ENTRY_SUITE.Sql.InsertRaw,
    fields.entryId,
    fields.campaignId,
    fields.characterId,
    fields.kind,
    fields.aboutName,
    ENTRY_SUITE.RawText,
    fields.position,
    ENTRY_SUITE.FixedTimestamp,
    ENTRY_SUITE.FixedTimestamp,
  );
}

describe('Entry enums and ConflictError', () => {
  it('labels kinds, authors and states and carries the conflict status', () => {
    const pinned = [
      { enumObject: EntryKind, expected: ENTRY_SUITE.ExpectedKinds },
      { enumObject: EntryAuthor, expected: ENTRY_SUITE.ExpectedAuthors },
      { enumObject: EntryState, expected: ENTRY_SUITE.ExpectedStates },
    ];
    for (const { enumObject, expected } of pinned) {
      assert.deepEqual([...enumObject.AllValues], expected.map((expectedCase) => expectedCase.stored));
      for (const expectedCase of expected) {
        assert.equal(enumObject[expectedCase.caseName], expectedCase.stored);
        assert.equal(enumObject.label(expectedCase.stored), expectedCase.label);
      }
    }
    assert.equal(EntryKind.AllValues.length, ENTRY_SUITE.KindCount);
    const conflict = new ConflictError(ENTRY_SUITE.Messages.NotCurrent);
    assert.equal(conflict instanceof Error, true);
    assert.equal(conflict.name, ENTRY_SUITE.ConflictName);
    assert.equal(conflict.statusCode, ENTRY_SUITE.ConflictStatus);
    assert.equal(conflict.message, ENTRY_SUITE.Messages.NotCurrent);
    assert.equal(Object.isFrozen(CardEntryRules), true);
    assert.equal(Object.isFrozen(CardEntryRules.Settings.RequestOrder), true);
    assert.equal(CardEntryRules.Settings.RequestOrder.includes(EntryKind.Direction), false);
    assert.equal(CardEntryRules.Settings.RoundKinds.length, ENTRY_SUITE.RoundKindCount);
    assert.deepEqual([...CardEntryRules.Settings.SingleSlotKinds], [EntryKind.Status]);
  });
});

describe('AbortError', () => {
  const NOT_A_SIGNAL = 'not a signal';
  const OBJECT_WITHOUT_ABORTED = Object.freeze({ reason: 'no aborted flag' });
  const ABORT_ERROR_SUITE = Object.freeze({
    Message: 'Stopped for the test.',
    OtherMessage: 'Some other failure.',
    InvalidSignals: Object.freeze([NOT_A_SIGNAL, OBJECT_WITHOUT_ABORTED, Object.freeze([])]),
  });

  it('carries its name and message and is an Error', () => {
    const abortError = new AbortError(ABORT_ERROR_SUITE.Message);
    assert.equal(abortError.name, AbortError.Settings.Name);
    assert.equal(abortError.message, ABORT_ERROR_SUITE.Message);
    assert.equal(abortError instanceof Error, true);
    assert.equal(abortError instanceof AbortError, true);
  });

  it('throwIfAborted throws for an aborted signal and does nothing for null or a live signal', () => {
    const abortedController = new AbortController();
    abortedController.abort();
    assert.throws(
      () => AbortError.throwIfAborted(abortedController.signal, ABORT_ERROR_SUITE.Message),
      (caughtError) => caughtError instanceof AbortError && caughtError.message === ABORT_ERROR_SUITE.Message,
    );
    assert.doesNotThrow(() => AbortError.throwIfAborted(null, ABORT_ERROR_SUITE.Message));
    assert.doesNotThrow(() => AbortError.throwIfAborted(new AbortController().signal, ABORT_ERROR_SUITE.Message));
  });

  it('requireSignal refuses a string, an object without aborted and an array, and accepts null and a live signal', () => {
    for (const invalidSignal of ABORT_ERROR_SUITE.InvalidSignals) {
      assert.throws(
        () => AbortError.requireSignal(invalidSignal),
        { name: TypeError.name, message: AbortError.Settings.InvalidSignalMessage },
      );
    }
    assert.doesNotThrow(() => AbortError.requireSignal(null));
    assert.doesNotThrow(() => AbortError.requireSignal(new AbortController().signal));
  });

  it('is recognises an AbortError and any Error with its name, and nothing else', () => {
    const renamedError = new Error(ABORT_ERROR_SUITE.Message);
    renamedError.name = AbortError.Settings.Name;
    assert.equal(AbortError.is(new AbortError(ABORT_ERROR_SUITE.Message)), true);
    assert.equal(AbortError.is(renamedError), true);
    assert.equal(AbortError.is(new Error(ABORT_ERROR_SUITE.OtherMessage)), false);
    assert.equal(AbortError.is({ name: AbortError.Settings.Name }), false);
    assert.equal(AbortError.is(null), false);
  });
});

describe('CardEntryRules', () => {
  it('checks text at every length edge, with control characters, tags and non-strings', () => {
    const messages = ENTRY_SUITE.Messages;
    const astral = String.fromCodePoint(ENTRY_SUITE.AstralCodePoint);
    assert.equal(CardEntryRules.checkText(buildFiller(ENTRY_SUITE.MinimumLength)), buildFiller(ENTRY_SUITE.MinimumLength));
    assert.equal(CardEntryRules.checkText(buildFiller(ENTRY_SUITE.TextLimit)), buildFiller(ENTRY_SUITE.TextLimit));
    assert.equal(CardEntryRules.checkText(astral.repeat(ENTRY_SUITE.TextLimit)).length, ENTRY_SUITE.TextLimit * 2);
    assert.equal(CardEntryRules.checkText(ENTRY_SUITE.PaddedText), ENTRY_SUITE.PaddedTrimmedText);
    assert.equal(
      CardEntryRules.checkText(`${ENTRY_SUITE.Padding}${buildFiller(ENTRY_SUITE.TextLimit)}${ENTRY_SUITE.Padding}`),
      buildFiller(ENTRY_SUITE.TextLimit),
    );
    assert.equal(CardEntryRules.checkText(`${buildFiller(ENTRY_SUITE.MinimumLength)}${ENTRY_SUITE.TrailingNewline}`), buildFiller(ENTRY_SUITE.MinimumLength));

    const refusals = [
      { text: ENTRY_SUITE.EmptyText, type: RangeError, message: messages.TextLength },
      { text: ENTRY_SUITE.BlankText, type: RangeError, message: messages.TextLength },
      { text: ENTRY_SUITE.WhitespaceControlText, type: RangeError, message: messages.TextLength },
      { text: ENTRY_SUITE.NoBreakSpaceText, type: RangeError, message: messages.TextLength },
      { text: ENTRY_SUITE.LineSeparatorText, type: RangeError, message: messages.TextLine },
      { text: ENTRY_SUITE.ParagraphSeparatorText, type: RangeError, message: messages.TextLine },
      { text: ENTRY_SUITE.ZeroWidthText, type: RangeError, message: messages.TextVisible },
      { text: ENTRY_SUITE.ZeroWidthAndSpacesText, type: RangeError, message: messages.TextVisible },
      { text: buildFiller(ENTRY_SUITE.TextLimit + 1), type: RangeError, message: messages.TextLength },
      { text: astral.repeat(ENTRY_SUITE.TextLimit + 1), type: RangeError, message: messages.TextLength },
      { text: ENTRY_SUITE.TabText, type: RangeError, message: messages.TextLine },
      { text: ENTRY_SUITE.NewlineText, type: RangeError, message: messages.TextLine },
      { text: ENTRY_SUITE.NulText, type: RangeError, message: messages.TextLine },
      { text: ENTRY_SUITE.DelText, type: RangeError, message: messages.TextLine },
      { text: ENTRY_SUITE.NextLineText, type: RangeError, message: messages.TextLine },
      { text: ENTRY_SUITE.LessThanText, type: RangeError, message: messages.TextTag },
      { text: ENTRY_SUITE.GreaterThanText, type: RangeError, message: messages.TextTag },
      { text: ENTRY_SUITE.TagText, type: RangeError, message: messages.TextTag },
      { text: undefined, type: TypeError, message: messages.TextType },
      { text: null, type: TypeError, message: messages.TextType },
      { text: 5, type: TypeError, message: messages.TextType },
      { text: [ENTRY_SUITE.ArrayText], type: TypeError, message: messages.TextType },
      { text: {}, type: TypeError, message: messages.TextType },
    ];
    for (const refusal of refusals) {
      assertRefused(() => CardEntryRules.checkText(refusal.text), refusal.type, refusal.message);
    }
  });

  it('finds line problems with a length cap, without one, and refuses a bad cap', () => {
    const messages = ENTRY_SUITE.Messages;
    const field = CardEntryRules.Settings.TextField;
    const overLimit = buildFiller(ENTRY_SUITE.OverTextLimit);
    assert.equal(CardEntryRules.findLineProblem(overLimit, field), null);
    assert.equal(CardEntryRules.findLineProblem(overLimit, field, null), null);
    assert.equal(CardEntryRules.findLineProblem(overLimit, field, ENTRY_SUITE.TextLimit), messages.TextLength);
    assert.equal(
      CardEntryRules.findLineProblem(buildFiller(ENTRY_SUITE.TextLimit), field, ENTRY_SUITE.TextLimit),
      null,
    );

    const uncappedProblems = [
      { text: ENTRY_SUITE.EmptyText, message: messages.TextVisible },
      { text: ENTRY_SUITE.BlankText, message: messages.TextVisible },
      { text: ENTRY_SUITE.LessThanText, message: messages.TextTag },
      { text: ENTRY_SUITE.GreaterThanText, message: messages.TextTag },
      { text: ENTRY_SUITE.TabText, message: messages.TextLine },
      { text: ENTRY_SUITE.NulText, message: messages.TextLine },
      {
        text: `${ENTRY_SUITE.LoneHead}${ENTRY_SUITE.HighSurrogate}${ENTRY_SUITE.LoneTail}`,
        message: messages.TextWellFormed,
      },
      {
        text: `${ENTRY_SUITE.LoneHead}${ENTRY_SUITE.LowSurrogate}${ENTRY_SUITE.LoneTail}`,
        message: messages.TextWellFormed,
      },
    ];
    for (const problem of uncappedProblems) {
      assert.equal(CardEntryRules.findLineProblem(problem.text, field), problem.message);
    }

    for (const badMaxLength of ENTRY_SUITE.BadMaxLengths) {
      assertRefused(
        () => CardEntryRules.findLineProblem(overLimit, field, badMaxLength),
        RangeError,
        messages.BadMaxLength,
      );
    }
  });

  it('checks about only for knowledge, at every length edge', () => {
    const messages = ENTRY_SUITE.Messages;
    assert.equal(CardEntryRules.checkAbout(EntryKind.Knowledge, undefined), null);
    assert.equal(CardEntryRules.checkAbout(EntryKind.Knowledge, null), null);
    assert.equal(CardEntryRules.checkAbout(EntryKind.Knowledge, ENTRY_SUITE.EmptyText), null);
    assert.equal(CardEntryRules.checkAbout(EntryKind.Knowledge, ENTRY_SUITE.BlankText), null);
    assert.equal(CardEntryRules.checkAbout(EntryKind.Knowledge, ENTRY_SUITE.NoBreakSpaceText), null);
    assert.equal(CardEntryRules.checkAbout(EntryKind.Knowledge, buildFiller(ENTRY_SUITE.MinimumLength)), buildFiller(ENTRY_SUITE.MinimumLength));
    assert.equal(
      CardEntryRules.checkAbout(EntryKind.Knowledge, buildFiller(ENTRY_SUITE.AboutLimit)),
      buildFiller(ENTRY_SUITE.AboutLimit),
    );
    assert.equal(
      CardEntryRules.checkAbout(
        EntryKind.Knowledge,
        `${ENTRY_SUITE.Padding}${buildFiller(ENTRY_SUITE.AboutLimit)}${ENTRY_SUITE.TrailingPadding}`,
      ),
      buildFiller(ENTRY_SUITE.AboutLimit),
    );
    const refusals = [
      { about: buildFiller(ENTRY_SUITE.AboutLimit + 1), type: RangeError, message: messages.AboutLength },
      { about: ENTRY_SUITE.LineSeparatorText, type: RangeError, message: messages.AboutLine },
      { about: ENTRY_SUITE.ParagraphSeparatorText, type: RangeError, message: messages.AboutLine },
      { about: ENTRY_SUITE.ZeroWidthText, type: RangeError, message: messages.AboutVisible },
      { about: ENTRY_SUITE.PunctuationAbout, type: RangeError, message: messages.AboutName },
      { about: ENTRY_SUITE.DoublePunctuationAbout, type: RangeError, message: messages.AboutName },
      { about: ENTRY_SUITE.StarAbout, type: RangeError, message: messages.AboutName },
      { about: ENTRY_SUITE.TabText, type: RangeError, message: messages.AboutLine },
      { about: ENTRY_SUITE.NewlineText, type: RangeError, message: messages.AboutLine },
      { about: ENTRY_SUITE.LessThanText, type: RangeError, message: messages.AboutTag },
      { about: 5, type: TypeError, message: messages.AboutType },
      { about: {}, type: TypeError, message: messages.AboutType },
    ];
    for (const refusal of refusals) {
      assertRefused(
        () => CardEntryRules.checkAbout(EntryKind.Knowledge, refusal.about),
        refusal.type,
        refusal.message,
      );
    }
    for (const kind of EntryKind.AllValues.filter((candidate) => candidate !== EntryKind.Knowledge)) {
      assert.equal(CardEntryRules.checkAbout(kind, undefined), null);
      assert.equal(CardEntryRules.checkAbout(kind, null), null);
      for (const about of [ENTRY_SUITE.GamelName, ENTRY_SUITE.EmptyText, 0, false, {}]) {
        assertRefused(() => CardEntryRules.checkAbout(kind, about), RangeError, messages.AboutOnly);
      }
    }
  });

  it('decides whether two relationship targets are the same person', () => {
    const frostLinked = {
      name: ENTRY_SUITE.FrostName,
      slug: ENTRY_SUITE.FrostSlug,
      aliases: [...ENTRY_SUITE.FrostAliases],
    };
    /**
     * @param {string} aboutName
     * @returns {{aboutName: string, aboutCharacterId: null, linked: null}}
     */
    const named = (aboutName) => ({ aboutName, aboutCharacterId: null, linked: null });
    /**
     * @param {string} aboutName
     * @param {string} aboutCharacterId
     * @returns {{aboutName: string, aboutCharacterId: string, linked: object}}
     */
    const linkedTo = (aboutName, aboutCharacterId) => ({ aboutName, aboutCharacterId, linked: frostLinked });

    assert.equal(CardEntryRules.samePerson(named(ENTRY_SUITE.GamelName), named(ENTRY_SUITE.PaddedGamelName)), true);
    assert.equal(CardEntryRules.samePerson(named(ENTRY_SUITE.GamelName), named(ENTRY_SUITE.FrostName)), false);
    assert.equal(CardEntryRules.samePerson(
      linkedTo(ENTRY_SUITE.FrostName, ENTRY_SUITE.UnknownId),
      linkedTo(ENTRY_SUITE.FrostyName, ENTRY_SUITE.UnknownId),
    ), true);
    for (const alternative of [
      ENTRY_SUITE.FrostyName,
      ENTRY_SUITE.FrostSlugName,
      ENTRY_SUITE.WeaverAliasName,
      ENTRY_SUITE.FrostShoutName,
    ]) {
      assert.equal(CardEntryRules.samePerson(linkedTo(ENTRY_SUITE.FrostName, ENTRY_SUITE.UnknownId), named(alternative)), true);
      assert.equal(CardEntryRules.samePerson(named(alternative), linkedTo(ENTRY_SUITE.FrostName, ENTRY_SUITE.UnknownId)), true);
    }
    assert.equal(CardEntryRules.samePerson(
      linkedTo(ENTRY_SUITE.FrostName, ENTRY_SUITE.UnknownId),
      named(ENTRY_SUITE.FrostLongerName),
    ), false);
    assert.equal(CardEntryRules.samePerson(
      linkedTo(ENTRY_SUITE.FrostName, ENTRY_SUITE.UnknownId),
      { aboutName: ENTRY_SUITE.NobodyName, aboutCharacterId: ENTRY_SUITE.UnknownId, linked: frostLinked },
    ), true);
    assert.equal(CardEntryRules.samePerson(
      { aboutName: ENTRY_SUITE.NobodyName, aboutCharacterId: null, linked: null },
      { aboutName: ENTRY_SUITE.GamelName, aboutCharacterId: null, linked: null },
    ), false);
  });

  it('builds request lines for current non-direction entries in the request order', () => {
    const lineTexts = ENTRY_SUITE.Lines;
    /**
     * @param {string} kind
     * @param {string} text
     * @param {string | null} [aboutName]
     * @param {string} [state]
     * @returns {{kind: string, aboutName: string | null, text: string, state: string}}
     */
    const entry = (kind, text, aboutName = null, state = EntryState.Current) => ({ kind, aboutName, text, state });
    assert.deepEqual(CardEntryRules.requestLines([]), []);
    const lines = CardEntryRules.requestLines([
      entry(EntryKind.Other, lineTexts.Other),
      entry(EntryKind.Direction, lineTexts.Secret),
      entry(EntryKind.Want, lineTexts.WantOne),
      entry(EntryKind.Knowledge, lineTexts.RelationshipFrost, ENTRY_SUITE.FrostName),
      entry(EntryKind.Want, lineTexts.WantTwo),
      entry(EntryKind.Status, lineTexts.Status),
      entry(EntryKind.SexualPreference, lineTexts.Preference),
      entry(EntryKind.Like, lineTexts.Gone, null, EntryState.Retired),
      entry(EntryKind.Like, lineTexts.Old, null, EntryState.Replaced),
      entry(EntryKind.Knowledge, lineTexts.RelationshipGamel, ENTRY_SUITE.GamelName),
    ]);
    assert.deepEqual(lines, [...ENTRY_SUITE.ExpectedLines]);
    assert.deepEqual(CardEntryRules.requestLines([entry(EntryKind.Direction, lineTexts.Secret)]), []);
  });
});

describe('SqliteStore card entries: create, list, order and validation', () => {
  it('creates every kind and lists direction first, then the request order, then oldest first', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const created = [];
      for (const kind of [...SqliteStore.Settings.EntryListKindOrder].reverse()) {
        created.push(store.createCardEntry(world.campaign.id, world.lize.id, buildEntryPayload(kind)));
      }
      const secondWant = store.createCardEntry(
        world.campaign.id,
        world.lize.id,
        buildEntryPayload(EntryKind.Want, ENTRY_SUITE.SecondText),
      );
      for (const entry of created) {
        assert.equal(typeof entry.id, ENTRY_SUITE.TypeofString);
        assert.ok(entry.id.length > 0);
        assert.equal(Number.isFinite(Date.parse(entry.createdAt)), true);
        assert.equal(entry.updatedAt, entry.createdAt);
        assert.deepEqual({ ...entry, id: null, createdAt: null, updatedAt: null }, {
          id: null,
          campaignId: world.campaign.id,
          characterId: world.lize.id,
          kind: entry.kind,
          aboutName: entry.kind === EntryKind.Knowledge ? ENTRY_SUITE.GamelName : null,
          aboutCharacterId: entry.kind === EntryKind.Knowledge ? world.gamel.id : null,
          text: `${EntryKind.label(entry.kind)}${ENTRY_SUITE.TextSuffix}`,
          author: EntryAuthor.Operator,
          state: EntryState.Current,
          replacesEntryId: null,
          roundCharacterId: null,
          retiredByRoundCharacterId: null,
          needsReview: false,
          hasHistory: false,
          createdAt: null,
          updatedAt: null,
        });
      }

      runRawStatement(dbPath, ENTRY_SUITE.Sql.FixTimestamps, ENTRY_SUITE.FixedTimestamp, world.lize.id);
      const listed = store.listCardEntries(world.campaign.id, world.lize.id, { limit: ENTRY_SUITE.FullPage });
      const expectedKinds = [...SqliteStore.Settings.EntryListKindOrder];
      expectedKinds.splice(expectedKinds.indexOf(EntryKind.Want) + 1, 0, EntryKind.Want);
      assert.deepEqual(listed.items.map((entry) => entry.kind), expectedKinds);
      assert.equal(listed.total, created.length + 1);
      assert.equal(listed.total, expectedKinds.length);
      assert.equal(listed.nextCursor, null);
      const wants = listed.items.filter((entry) => entry.kind === EntryKind.Want);
      assert.deepEqual(wants.map((entry) => entry.id), [
        created.find((entry) => entry.kind === EntryKind.Want).id,
        secondWant.id,
      ]);
      assert.equal(store.listCardEntries(world.campaign.id, world.lize.id, { state: EntryState.Retired }).total, 0);
    } finally {
      store.close();
    }
  });

  it('refuses every bad text, about, kind and payload and leaves no row or sequence change', () => {
    const { store } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const messages = ENTRY_SUITE.Messages;
      const sequenceBefore = store.getLocalChangeSeq();
      /**
       * @param {unknown} payload
       * @returns {() => unknown}
       */
      const create = (payload) => () => store.createCardEntry(world.campaign.id, world.lize.id, payload);
      /**
       * @param {unknown} text
       * @returns {{kind: string, text: unknown}}
       */
      const wantWith = (text) => ({ kind: EntryKind.Want, text });
      /**
       * @param {unknown} about
       * @returns {{kind: string, about: unknown, text: string}}
       */
      const knowledgeWith = (about) => ({ kind: EntryKind.Knowledge, about, text: ENTRY_SUITE.FirstText });

      assertRefused(create(wantWith(ENTRY_SUITE.EmptyText)), RangeError, messages.TextLength);
      for (const separatorText of [ENTRY_SUITE.LineSeparatorText, ENTRY_SUITE.ParagraphSeparatorText]) {
        assertRefused(create(wantWith(separatorText)), RangeError, messages.TextLine);
        assertRefused(create(knowledgeWith(separatorText)), RangeError, messages.AboutLine);
      }
      assertRefused(create(wantWith(ENTRY_SUITE.ZeroWidthText)), RangeError, messages.TextVisible);
      assertRefused(create(wantWith(ENTRY_SUITE.NoBreakSpaceText)), RangeError, messages.TextLength);
      assertRefused(create(knowledgeWith(ENTRY_SUITE.ZeroWidthText)), RangeError, messages.AboutVisible);
      assertRefused(create(knowledgeWith(ENTRY_SUITE.PunctuationAbout)), RangeError, messages.AboutName);
      assertRefused(create(knowledgeWith(ENTRY_SUITE.DoublePunctuationAbout)), RangeError, messages.AboutName);
      assertRefused(create(wantWith(buildFiller(ENTRY_SUITE.TextLimit + 1))), RangeError, messages.TextLength);
      assertRefused(create(wantWith(ENTRY_SUITE.TabText)), RangeError, messages.TextLine);
      assertRefused(create(wantWith(ENTRY_SUITE.NewlineText)), RangeError, messages.TextLine);
      assertRefused(create(wantWith(ENTRY_SUITE.LessThanText)), RangeError, messages.TextTag);
      assertRefused(create(wantWith(ENTRY_SUITE.GreaterThanText)), RangeError, messages.TextTag);
      assertRefused(create(wantWith(5)), TypeError, messages.TextType);
      assertRefused(create({ kind: EntryKind.Want }), TypeError, messages.TextType);
      assertRefused(create(knowledgeWith(buildFiller(ENTRY_SUITE.AboutLimit + 1))), RangeError, messages.AboutLength);
      assertRefused(create(knowledgeWith(ENTRY_SUITE.TabText)), RangeError, messages.AboutLine);
      assertRefused(create(knowledgeWith(ENTRY_SUITE.GreaterThanText)), RangeError, messages.AboutTag);
      assertRefused(
        create({ kind: EntryKind.Want, about: ENTRY_SUITE.GamelName, text: ENTRY_SUITE.FirstText }),
        RangeError,
        messages.AboutOnly,
      );
      for (const kind of [EntryKind.Relationship, ENTRY_SUITE.InjectionKind, ...ENTRY_SUITE.BadKindValues]) {
        assertRefused(create({ kind, text: ENTRY_SUITE.FirstText }), RangeError, messages.UnknownKind);
      }
      for (const payload of ENTRY_SUITE.BadPayloads) {
        assertRefused(create(payload), TypeError, messages.PayloadNotObject);
      }

      assert.equal(store.listCardEntries(world.campaign.id, world.lize.id).total, 0);
      assert.equal(store.getLocalChangeSeq(), sequenceBefore);

      const edges = [
        wantWith(buildFiller(ENTRY_SUITE.MinimumLength)),
        wantWith(buildFiller(ENTRY_SUITE.TextLimit)),
        wantWith(ENTRY_SUITE.PaddedText),
        knowledgeWith(buildFiller(ENTRY_SUITE.MinimumLength)),
        knowledgeWith(buildFiller(ENTRY_SUITE.AboutLimit)),
        wantWith(ENTRY_SUITE.InjectionText),
        knowledgeWith(ENTRY_SUITE.InjectionAbout),
      ];
      const stored = edges.map((payload) => store.createCardEntry(world.campaign.id, world.lize.id, payload));
      assert.equal(stored[2].text, ENTRY_SUITE.PaddedTrimmedText);
      assert.equal(stored[5].text, ENTRY_SUITE.InjectionText);
      assert.equal(stored[6].aboutName, ENTRY_SUITE.InjectionAbout);
      assert.equal(stored[6].aboutCharacterId, null);
      assert.equal(
        store.listCardEntries(world.campaign.id, world.lize.id, { limit: ENTRY_SUITE.FullPage }).total,
        edges.length,
      );
      assert.equal(store.getLocalChangeSeq(), sequenceBefore + edges.length);
    } finally {
      store.close();
    }
  });

  it('links about to exactly one non-archived character by name, slug or alias and keeps the text as written', () => {
    const { store } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      addEntryCharacter(store, world.campaign.id, ENTRY_SUITE.TwinOneSlug, ENTRY_SUITE.TwinOneName, {
        aliases: [ENTRY_SUITE.TwinAlias],
      });
      addEntryCharacter(store, world.campaign.id, ENTRY_SUITE.TwinTwoSlug, ENTRY_SUITE.TwinTwoName, {
        aliases: [ENTRY_SUITE.TwinAlias],
      });
      addEntryCharacter(store, world.campaign.id, ENTRY_SUITE.GhostSlug, ENTRY_SUITE.GhostName, { archived: true });
      const cases = [
        { about: ENTRY_SUITE.FrostName, stored: ENTRY_SUITE.FrostName, linkedId: world.frost.id },
        { about: ENTRY_SUITE.PaddedFrostName, stored: ENTRY_SUITE.TrimmedFrostName, linkedId: world.frost.id },
        { about: ENTRY_SUITE.FrostShoutName, stored: ENTRY_SUITE.FrostShoutName, linkedId: world.frost.id },
        { about: ENTRY_SUITE.FrostyName, stored: ENTRY_SUITE.FrostyName, linkedId: world.frost.id },
        { about: ENTRY_SUITE.FrostSlugName, stored: ENTRY_SUITE.FrostSlugName, linkedId: world.frost.id },
        { about: ENTRY_SUITE.WeaverAliasName, stored: ENTRY_SUITE.WeaverAliasName, linkedId: world.frost.id },
        { about: ENTRY_SUITE.LizeName, stored: ENTRY_SUITE.LizeName, linkedId: world.lize.id },
        { about: ENTRY_SUITE.HeroName, stored: ENTRY_SUITE.HeroName, linkedId: world.hero.id },
        { about: ENTRY_SUITE.TwinAlias, stored: ENTRY_SUITE.TwinAlias, linkedId: null },
        { about: ENTRY_SUITE.GhostName, stored: ENTRY_SUITE.GhostName, linkedId: null },
        { about: ENTRY_SUITE.NobodyName, stored: ENTRY_SUITE.NobodyName, linkedId: null },
        { about: ENTRY_SUITE.FrostLongerName, stored: ENTRY_SUITE.FrostLongerName, linkedId: null },
      ];
      for (const linkCase of cases) {
        const entry = addKnowledgeAbout(store, world.campaign.id, world.lize.id, linkCase.about);
        assert.equal(entry.aboutName, linkCase.stored);
        assert.equal(entry.aboutCharacterId, linkCase.linkedId);
        store.retireCardEntry(world.campaign.id, world.lize.id, entry.id);
      }
    } finally {
      store.close();
    }
  });
});

describe('SqliteStore card entries: slots', () => {
  it('allows one current status and refuses a second, an edit never trips on itself, retire frees the slot', () => {
    const { store } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const status = store.createCardEntry(world.campaign.id, world.lize.id, buildEntryPayload(EntryKind.Status));
      const sequenceBefore = store.getLocalChangeSeq();
      assertConflict(
        () => store.createCardEntry(world.campaign.id, world.lize.id, buildEntryPayload(EntryKind.Status, ENTRY_SUITE.SecondText)),
        ENTRY_SUITE.Messages.StatusTaken,
      );
      assert.equal(store.getLocalChangeSeq(), sequenceBefore);
      assert.equal(store.listCardEntries(world.campaign.id, world.lize.id).total, 1);

      const edited = store.editCardEntry(world.campaign.id, world.lize.id, status.id, { text: ENTRY_SUITE.EditedText });
      assert.equal(edited.state, EntryState.Current);

      assert.equal(
        store.createCardEntry(world.campaign.id, world.gamel.id, buildEntryPayload(EntryKind.Status)).kind,
        EntryKind.Status,
      );

      store.retireCardEntry(world.campaign.id, world.lize.id, edited.id);
      const second = store.createCardEntry(
        world.campaign.id,
        world.lize.id,
        buildEntryPayload(EntryKind.Status, ENTRY_SUITE.SecondText),
      );
      assertConflict(
        () => store.restoreCardEntry(world.campaign.id, world.lize.id, edited.id),
        ENTRY_SUITE.Messages.StatusTaken,
      );
      assert.equal(store.listCardEntries(world.campaign.id, world.lize.id, { state: EntryState.Retired }).total, 1);
      store.retireCardEntry(world.campaign.id, world.lize.id, second.id);
      assert.equal(
        store.restoreCardEntry(world.campaign.id, world.lize.id, edited.id).state,
        EntryState.Current,
      );

      for (const kind of [EntryKind.Want, EntryKind.Belief, EntryKind.Direction, EntryKind.Other]) {
        store.createCardEntry(world.campaign.id, world.lize.id, buildEntryPayload(kind, ENTRY_SUITE.FirstText));
        assert.equal(
          store.createCardEntry(world.campaign.id, world.lize.id, buildEntryPayload(kind, ENTRY_SUITE.SecondText)).kind,
          kind,
        );
      }
    } finally {
      store.close();
    }
  });

  it('rejects retired relationship kind on createCardEntry and allows multiple knowledge entries about the same person', () => {
    const { store } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const lizeId = world.lize.id;
      assertRefused(
        () => store.createCardEntry(campaignId, lizeId, {
          kind: EntryKind.Relationship,
          about: ENTRY_SUITE.FrostName,
          text: ENTRY_SUITE.FirstText,
        }),
        RangeError,
        ENTRY_SUITE.Messages.UnknownKind,
      );
      const firstKnowledge = addKnowledgeAbout(store, campaignId, lizeId, ENTRY_SUITE.FrostName, ENTRY_SUITE.FirstText);
      const secondKnowledge = addKnowledgeAbout(store, campaignId, lizeId, ENTRY_SUITE.FrostyName, ENTRY_SUITE.SecondText);
      assert.equal(firstKnowledge.aboutCharacterId, world.frost.id);
      assert.equal(secondKnowledge.aboutCharacterId, world.frost.id);
      assert.equal(store.listCardEntries(campaignId, lizeId).total, 2);
    } finally {
      store.close();
    }
  });
});

describe('SqliteStore card entries: edit, retire, restore, keep and history', () => {
  it('makes a version on edit, keeps the chain, changes nothing for the same text and pages the history', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const lizeId = world.lize.id;
      const first = store.createCardEntry(campaignId, lizeId, buildEntryPayload(EntryKind.Want, ENTRY_SUITE.FirstText));
      let sequence = store.getLocalChangeSeq();

      const unchanged = store.editCardEntry(campaignId, lizeId, first.id, {
        text: `${ENTRY_SUITE.Padding}${ENTRY_SUITE.FirstText}${ENTRY_SUITE.TrailingPadding}`,
      });
      assert.deepEqual(unchanged, first);
      assert.equal(store.getLocalChangeSeq(), sequence);
      assert.equal(countRawRows(dbPath, ENTRY_SUITE.Sql.CountByCharacter, lizeId), 1);

      runRawStatement(dbPath, ENTRY_SUITE.Sql.MarkRound, first.id);
      runRawStatement(dbPath, ENTRY_SUITE.Sql.MarkEntry, first.id);
      const versions = [first];
      for (let edit = 1; edit <= 5; edit += 1) {
        const next = store.editCardEntry(campaignId, lizeId, versions[versions.length - 1].id, {
          text: `${ENTRY_SUITE.EditedText} ${edit}`,
        });
        sequence += 1;
        assert.equal(store.getLocalChangeSeq(), sequence);
        assert.notEqual(next.id, versions[versions.length - 1].id);
        assert.equal(next.replacesEntryId, versions[versions.length - 1].id);
        assert.equal(next.hasHistory, true);
        assert.equal(next.state, EntryState.Current);
        assert.equal(next.author, EntryAuthor.Operator);
        assert.equal(next.roundCharacterId, null);
        assert.equal(next.needsReview, false);
        assert.equal(next.kind, EntryKind.Want);
        versions.push(next);
      }
      assert.equal(countRawRows(dbPath, ENTRY_SUITE.Sql.CountByCharacter, lizeId), 6);

      const current = store.listCardEntries(campaignId, lizeId, { limit: ENTRY_SUITE.FullPage });
      assert.deepEqual(current.items.map((entry) => entry.id), [versions[5].id]);
      assert.equal(current.total, 1);
      assert.equal(store.listCardEntries(campaignId, lizeId, { state: EntryState.Retired }).total, 0);

      const newest = versions[5];
      const expectedOrder = versions.slice(0, 5).reverse().map((entry) => entry.id);
      const fullHistory = store.listCardEntryHistory(campaignId, lizeId, newest.id, {
        limit: ENTRY_SUITE.FullPage,
      });
      assert.deepEqual(fullHistory.items.map((entry) => entry.id), expectedOrder);
      assert.equal(fullHistory.total, 5);
      assert.equal(fullHistory.nextCursor, null);
      assert.equal(fullHistory.items.every((entry) => entry.state === EntryState.Replaced), true);
      assert.equal(fullHistory.items[4].id, first.id);
      assert.equal(fullHistory.items[4].hasHistory, false);

      const paged = [];
      let cursor = null;
      do {
        const page = store.listCardEntryHistory(campaignId, lizeId, newest.id, {
          limit: 2,
          after: cursor,
        });
        assert.equal(page.total, 5);
        assert.ok(page.items.length <= 2);
        paged.push(...page.items.map((entry) => entry.id));
        cursor = page.nextCursor;
      } while (cursor !== null);
      assert.deepEqual(paged, expectedOrder);

      const middle = store.listCardEntryHistory(campaignId, lizeId, versions[2].id, {
        limit: ENTRY_SUITE.FullPage,
      });
      assert.deepEqual(middle.items.map((entry) => entry.id), [versions[1].id, versions[0].id]);
      assert.deepEqual(store.listCardEntryHistory(campaignId, lizeId, first.id), { items: [], total: 0, nextCursor: null });
      assert.equal(store.listCardEntryHistory(campaignId, lizeId, ENTRY_SUITE.UnknownId), null);

      const retired = store.retireCardEntry(campaignId, lizeId, newest.id);
      assert.equal(retired.hasHistory, true);
      assert.equal(store.restoreCardEntry(campaignId, lizeId, newest.id).hasHistory, true);
    } finally {
      store.close();
    }
  });

  it('refuses every state change from the wrong state and clears marks with keep', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const lizeId = world.lize.id;
      const original = store.createCardEntry(campaignId, lizeId, buildEntryPayload(EntryKind.Want, ENTRY_SUITE.FirstText));
      const replacing = store.editCardEntry(campaignId, lizeId, original.id, { text: ENTRY_SUITE.EditedText });
      const retiredEntry = store.createCardEntry(campaignId, lizeId, buildEntryPayload(EntryKind.Like, ENTRY_SUITE.FirstText));
      store.retireCardEntry(campaignId, lizeId, retiredEntry.id);
      const sequence = store.getLocalChangeSeq();

      const messages = ENTRY_SUITE.Messages;
      assertConflict(() => store.editCardEntry(campaignId, lizeId, original.id, { text: ENTRY_SUITE.ThirdText }), messages.NotCurrent);
      assertConflict(() => store.editCardEntry(campaignId, lizeId, retiredEntry.id, { text: ENTRY_SUITE.ThirdText }), messages.NotCurrent);
      assertConflict(() => store.retireCardEntry(campaignId, lizeId, original.id), messages.NotCurrent);
      assertConflict(() => store.retireCardEntry(campaignId, lizeId, retiredEntry.id), messages.NotCurrent);
      assertConflict(() => store.restoreCardEntry(campaignId, lizeId, original.id), messages.NotRetired);
      assertConflict(() => store.restoreCardEntry(campaignId, lizeId, replacing.id), messages.NotRetired);
      assert.equal(store.getLocalChangeSeq(), sequence);
      assert.equal(countRawRows(dbPath, ENTRY_SUITE.Sql.CountByCharacter, lizeId), 3);

      assert.equal(store.retireCardEntry(campaignId, lizeId, replacing.id).state, EntryState.Retired);
      assertConflict(() => store.retireCardEntry(campaignId, lizeId, replacing.id), messages.NotCurrent);
      assert.equal(store.restoreCardEntry(campaignId, lizeId, replacing.id).state, EntryState.Current);
      assertConflict(() => store.restoreCardEntry(campaignId, lizeId, replacing.id), messages.NotRetired);

      const markedIds = [original.id, replacing.id, retiredEntry.id];
      for (const markedId of markedIds) {
        runRawStatement(dbPath, ENTRY_SUITE.Sql.MarkEntry, markedId);
        assert.equal(Number(runRawStatement(dbPath, ENTRY_SUITE.Sql.ReadMark, markedId)[0].marked), 1);
      }
      for (const markedId of markedIds) {
        const sequenceBeforeKeep = store.getLocalChangeSeq();
        const kept = store.keepCardEntry(campaignId, lizeId, markedId);
        assert.equal(kept.needsReview, false);
        assert.equal(store.getLocalChangeSeq(), sequenceBeforeKeep + 1);
        assert.equal(Number(runRawStatement(dbPath, ENTRY_SUITE.Sql.ReadMark, markedId)[0].marked), 0);
        assert.deepEqual(store.keepCardEntry(campaignId, lizeId, markedId), kept);
        assert.equal(store.getLocalChangeSeq(), sequenceBeforeKeep + 1);
      }
      assert.equal(store.keepCardEntry(campaignId, lizeId, ENTRY_SUITE.UnknownId), null);
    } finally {
      store.close();
    }
  });
});

describe('SqliteStore card entries: paging', () => {
  it('pages across kinds with ties on created_at and rejects foreign, tampered and injected cursors', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const lizeId = world.lize.id;
      const kinds = [
        EntryKind.Other,
        EntryKind.Want,
        EntryKind.Like,
        EntryKind.Knowledge,
        EntryKind.Direction,
        EntryKind.Want,
        EntryKind.Status,
      ];
      const retiredWant = store.createCardEntry(campaignId, lizeId, buildEntryPayload(EntryKind.Want, ENTRY_SUITE.SecondText));
      store.retireCardEntry(campaignId, lizeId, retiredWant.id);
      const retiredStatus = store.createCardEntry(campaignId, lizeId, buildEntryPayload(EntryKind.Status, ENTRY_SUITE.SecondText));
      store.retireCardEntry(campaignId, lizeId, retiredStatus.id);
      for (const kind of kinds) {
        store.createCardEntry(campaignId, lizeId, buildEntryPayload(kind, `${kind}${ENTRY_SUITE.TextSuffix}`));
      }
      runRawStatement(dbPath, ENTRY_SUITE.Sql.FixTimestamps, ENTRY_SUITE.FixedTimestamp, lizeId);

      const everything = store.listCardEntries(campaignId, lizeId, { limit: ENTRY_SUITE.FullPage });
      assert.deepEqual(everything.items.map((entry) => entry.kind), [
        EntryKind.Direction,
        EntryKind.Status,
        EntryKind.Knowledge,
        EntryKind.Want,
        EntryKind.Want,
        EntryKind.Like,
        EntryKind.Other,
      ]);
      assert.equal(everything.total, kinds.length);

      for (const pageSize of [1, 2, 3, 4, 7]) {
        const walked = [];
        let cursor = null;
        let pages = 0;
        do {
          const page = store.listCardEntries(campaignId, lizeId, { limit: pageSize, after: cursor });
          assert.equal(page.total, kinds.length);
          assert.ok(page.items.length <= pageSize);
          walked.push(...page.items.map((entry) => entry.id));
          cursor = page.nextCursor;
          pages += 1;
        } while (cursor !== null);
        assert.deepEqual(walked, everything.items.map((entry) => entry.id));
        assert.equal(pages, Math.ceil(kinds.length / pageSize));
      }

      const retiredList = store.listCardEntries(campaignId, lizeId, { state: EntryState.Retired, limit: 1 });
      assert.equal(retiredList.total, 2);
      assert.deepEqual(retiredList.items.map((entry) => entry.id), [retiredStatus.id]);
      const retiredNext = store.listCardEntries(campaignId, lizeId, {
        state: EntryState.Retired,
        limit: 1,
        after: retiredList.nextCursor,
      });
      assert.deepEqual(retiredNext.items.map((entry) => entry.id), [retiredWant.id]);
      assert.equal(retiredNext.nextCursor, null);

      const currentCursor = store.listCardEntries(campaignId, lizeId, { limit: 2 }).nextCursor;
      const messages = ENTRY_SUITE.Messages;
      assertRefused(
        () => store.listCardEntries(campaignId, lizeId, { state: EntryState.Retired, after: currentCursor }),
        RangeError,
        messages.BadCursor,
      );
      assertRefused(
        () => store.listCardEntries(campaignId, world.gamel.id, { after: currentCursor }),
        RangeError,
        messages.BadCursor,
      );
      const characterCursor = store.listCharacters(campaignId, { limit: 1 }).nextCursor;
      assert.throws(() => store.listCardEntries(campaignId, lizeId, { after: characterCursor }), RangeError);
      assert.throws(() => store.listCardEntries(campaignId, lizeId, { after: ENTRY_SUITE.CursorSegment }), RangeError);
      assert.throws(() => store.listCardEntries(campaignId, lizeId, { after: ENTRY_SUITE.EmptyCursor }), RangeError);
      const forged = { characterId: lizeId, state: EntryState.Current, ...ENTRY_SUITE.ForgedCursor };
      for (const tamper of [...ENTRY_SUITE.CursorTampers, ENTRY_SUITE.InjectedPosition]) {
        assertRefused(
          () => store.listCardEntries(campaignId, lizeId, { after: encodeRawCursor({ ...forged, ...tamper }) }),
          RangeError,
          messages.BadCursor,
        );
      }
      const forgedPage = store.listCardEntries(campaignId, lizeId, { after: encodeRawCursor(forged) });
      assert.equal(forgedPage.items.every((entry) => entry.characterId === lizeId), true);
      assert.equal(countRawRows(dbPath, ENTRY_SUITE.Sql.CountAll) > 0, true);

      for (const limit of ENTRY_SUITE.InvalidLimits) {
        assert.throws(() => store.listCardEntries(campaignId, lizeId, { limit }), RangeError);
        assert.throws(() => store.listCardEntryHistory(campaignId, lizeId, retiredWant.id, { limit }), RangeError);
      }
      assert.equal(store.listCardEntries(campaignId, lizeId, { limit: 1 }).items.length, 1);
      assert.equal(
        store.listCardEntries(campaignId, lizeId, { limit: ENTRY_SUITE.FullPage }).items.length,
        kinds.length,
      );
      for (const state of ENTRY_SUITE.InvalidStates) {
        assertRefused(() => store.listCardEntries(campaignId, lizeId, { state }), RangeError, messages.BadState);
      }
      const history = store.listCardEntryHistory(campaignId, lizeId, retiredWant.id);
      const foreignHistoryCursor = encodeRawCursor({
        entryId: retiredStatus.id,
        depth: ENTRY_SUITE.HistoryCursorDepth,
      });
      assertRefused(
        () => store.listCardEntryHistory(campaignId, lizeId, retiredWant.id, { after: foreignHistoryCursor }),
        RangeError,
        messages.BadCursor,
      );
      assertRefused(
        () => store.listCardEntryHistory(campaignId, lizeId, retiredWant.id, {
          after: encodeRawCursor({
            entryId: retiredWant.id,
            depth: ENTRY_SUITE.HistoryCursorBadDepth,
          }),
        }),
        RangeError,
        messages.BadCursor,
      );
      assert.throws(() => store.listCardEntryHistory(campaignId, lizeId, retiredWant.id, { after: currentCursor }), RangeError);
      assert.deepEqual(history, { items: [], total: 0, nextCursor: null });
    } finally {
      store.close();
    }
  });
});

describe('SqliteStore card entries: the player, isolation, writes and loading', () => {
  it('refuses create, edit and restore for the player, allows list, history, retire and keep, and clears marks once', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const lizeId = world.lize.id;
      const messages = ENTRY_SUITE.Messages;
      const wantEntry = store.createCardEntry(campaignId, lizeId, buildEntryPayload(EntryKind.Want, ENTRY_SUITE.FirstText));
      const likeEntry = store.createCardEntry(campaignId, lizeId, buildEntryPayload(EntryKind.Like, ENTRY_SUITE.FirstText));
      const retiredEntry = store.createCardEntry(campaignId, lizeId, buildEntryPayload(EntryKind.Other, ENTRY_SUITE.FirstText));
      store.retireCardEntry(campaignId, lizeId, retiredEntry.id);
      const gamelEntry = store.createCardEntry(campaignId, world.gamel.id, buildEntryPayload(EntryKind.Want, ENTRY_SUITE.FirstText));
      runRawStatement(dbPath, ENTRY_SUITE.Sql.MarkCharacter, lizeId);
      runRawStatement(dbPath, ENTRY_SUITE.Sql.MarkCharacter, world.gamel.id);

      store.updateCharacter(campaignId, lizeId, { name: ENTRY_SUITE.LizeName, isPlayer: false });
      store.updateCharacter(campaignId, lizeId, { aliases: [ENTRY_SUITE.TwinAlias] });
      assert.equal(Number(runRawStatement(dbPath, ENTRY_SUITE.Sql.ReadMark, wantEntry.id)[0].marked), 1);

      const sequenceBefore = store.getLocalChangeSeq();
      store.updateCharacter(campaignId, lizeId, { isPlayer: true });
      assert.equal(store.getLocalChangeSeq(), sequenceBefore + 1);
      assert.equal(Number(runRawStatement(dbPath, ENTRY_SUITE.Sql.ReadMark, wantEntry.id)[0].marked), 0);
      assert.equal(Number(runRawStatement(dbPath, ENTRY_SUITE.Sql.ReadMark, likeEntry.id)[0].marked), 0);
      assert.equal(Number(runRawStatement(dbPath, ENTRY_SUITE.Sql.ReadMark, retiredEntry.id)[0].marked), 0);
      assert.equal(Number(runRawStatement(dbPath, ENTRY_SUITE.Sql.ReadMark, gamelEntry.id)[0].marked), 1);

      runRawStatement(dbPath, ENTRY_SUITE.Sql.MarkEntry, wantEntry.id);
      store.updateCharacter(campaignId, lizeId, { isPlayer: true });
      assert.equal(Number(runRawStatement(dbPath, ENTRY_SUITE.Sql.ReadMark, wantEntry.id)[0].marked), 1);

      const sequenceBeforeRefusals = store.getLocalChangeSeq();
      assertConflict(
        () => store.createCardEntry(campaignId, lizeId, buildEntryPayload(EntryKind.Trait)),
        messages.PlayerNoLorebook,
      );
      assertConflict(
        () => store.editCardEntry(campaignId, lizeId, wantEntry.id, { text: ENTRY_SUITE.EditedText }),
        messages.PlayerNoLorebook,
      );
      assertConflict(() => store.restoreCardEntry(campaignId, lizeId, retiredEntry.id), messages.PlayerNoLorebook);
      assert.equal(store.getLocalChangeSeq(), sequenceBeforeRefusals);

      assert.equal(store.listCardEntries(campaignId, lizeId).total, 2);
      assert.equal(store.listCardEntries(campaignId, lizeId, { state: EntryState.Retired }).total, 1);
      assert.equal(store.listCardEntryHistory(campaignId, lizeId, wantEntry.id).total, 0);
      assert.equal(store.keepCardEntry(campaignId, lizeId, wantEntry.id).needsReview, false);
      assert.equal(store.retireCardEntry(campaignId, lizeId, likeEntry.id).state, EntryState.Retired);
      assert.equal(store.listCardEntries(campaignId, lizeId).total, 1);

      store.updateCharacter(campaignId, lizeId, { isPlayer: false });
      runRawStatement(dbPath, ENTRY_SUITE.Sql.MarkEntry, wantEntry.id);
      store.updateCharacter(campaignId, lizeId, { isPlayer: true });
      assert.equal(Number(runRawStatement(dbPath, ENTRY_SUITE.Sql.ReadMark, wantEntry.id)[0].marked), 0);
      assert.equal(Number(runRawStatement(dbPath, ENTRY_SUITE.Sql.ReadMark, gamelEntry.id)[0].marked), 1);
      store.updateCharacter(campaignId, lizeId, { isPlayer: false });
      assert.equal(store.createCardEntry(campaignId, lizeId, buildEntryPayload(EntryKind.Trait)).kind, EntryKind.Trait);
    } finally {
      store.close();
    }
  });

  it('treats an entry or character of another campaign or character as unknown and survives injected ids', () => {
    const { store } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const otherCampaign = store.createCampaign({ title: ENTRY_SUITE.OtherCampaignTitle });
      const otherLize = addEntryCharacter(store, otherCampaign.id, ENTRY_SUITE.LizeSlug, ENTRY_SUITE.LizeName);
      const campaignId = world.campaign.id;
      const lizeEntry = store.createCardEntry(campaignId, world.lize.id, buildEntryPayload(EntryKind.Want, ENTRY_SUITE.FirstText));
      const otherEntry = store.createCardEntry(otherCampaign.id, otherLize.id, buildEntryPayload(EntryKind.Want, ENTRY_SUITE.FirstText));
      const sequenceBefore = store.getLocalChangeSeq();

      const probes = [
        { campaign: campaignId, character: world.gamel.id, entry: lizeEntry.id },
        { campaign: campaignId, character: world.lize.id, entry: otherEntry.id },
        { campaign: campaignId, character: otherLize.id, entry: otherEntry.id },
        { campaign: otherCampaign.id, character: world.lize.id, entry: lizeEntry.id },
        { campaign: campaignId, character: world.lize.id, entry: ENTRY_SUITE.InjectionEntryId },
        { campaign: campaignId, character: ENTRY_SUITE.InjectionEntryId, entry: lizeEntry.id },
        { campaign: ENTRY_SUITE.UnknownId, character: world.lize.id, entry: lizeEntry.id },
      ];
      for (const probe of probes) {
        assert.equal(store.editCardEntry(probe.campaign, probe.character, probe.entry, { text: ENTRY_SUITE.EditedText }), null);
        assert.equal(store.retireCardEntry(probe.campaign, probe.character, probe.entry), null);
        assert.equal(store.restoreCardEntry(probe.campaign, probe.character, probe.entry), null);
        assert.equal(store.keepCardEntry(probe.campaign, probe.character, probe.entry), null);
        assert.equal(store.listCardEntryHistory(probe.campaign, probe.character, probe.entry), null);
      }
      assert.equal(store.createCardEntry(campaignId, otherLize.id, buildEntryPayload(EntryKind.Want)), null);
      assert.equal(store.createCardEntry(otherCampaign.id, world.lize.id, buildEntryPayload(EntryKind.Want)), null);
      assert.equal(store.createCardEntry(campaignId, ENTRY_SUITE.UnknownId, buildEntryPayload(EntryKind.Want)), null);
      assert.equal(store.listCardEntries(campaignId, otherLize.id), null);
      assert.equal(store.listCardEntries(otherCampaign.id, world.lize.id), null);
      assert.equal(store.listCardEntries(ENTRY_SUITE.UnknownId, world.lize.id), null);
      assert.equal(store.getLocalChangeSeq(), sequenceBefore);
      assert.equal(store.listCardEntries(campaignId, world.lize.id).items[0].id, lizeEntry.id);
      assert.equal(store.listCardEntries(otherCampaign.id, otherLize.id).items[0].id, otherEntry.id);

      for (const invalid of ENTRY_SUITE.InvalidIds) {
        assert.throws(() => store.listCardEntries(invalid, world.lize.id), RangeError);
        assert.throws(() => store.listCardEntries(campaignId, invalid), RangeError);
        assert.throws(() => store.editCardEntry(campaignId, world.lize.id, invalid, { text: ENTRY_SUITE.EditedText }), RangeError);
        assert.throws(() => store.keepCardEntry(campaignId, world.lize.id, invalid), RangeError);
      }
    } finally {
      store.close();
    }
  });

  it('moves the change sequence once per write, cascades on delete and nulls a deleted link', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const lizeId = world.lize.id;
      let sequence = store.getLocalChangeSeq();
      /**
       * @returns {void}
       * @throws {Error}
       */
      const expectBump = () => {
        sequence += 1;
        assert.equal(store.getLocalChangeSeq(), sequence);
      };

      const created = store.createCardEntry(campaignId, lizeId, buildEntryPayload(EntryKind.Want, ENTRY_SUITE.FirstText));
      expectBump();
      const edited = store.editCardEntry(campaignId, lizeId, created.id, { text: ENTRY_SUITE.EditedText });
      expectBump();
      store.retireCardEntry(campaignId, lizeId, edited.id);
      expectBump();
      store.restoreCardEntry(campaignId, lizeId, edited.id);
      expectBump();
      runRawStatement(dbPath, ENTRY_SUITE.Sql.MarkEntry, edited.id);
      store.keepCardEntry(campaignId, lizeId, edited.id);
      expectBump();
      store.listCardEntries(campaignId, lizeId);
      store.listCardEntryHistory(campaignId, lizeId, edited.id);
      store.loadCurrentCardEntries(campaignId, [lizeId]);
      assert.equal(store.getLocalChangeSeq(), sequence);

      const knowledge = addKnowledgeAbout(store, campaignId, lizeId, ENTRY_SUITE.FrostName);
      assert.equal(knowledge.aboutCharacterId, world.frost.id);
      addKnowledgeAbout(store, campaignId, world.gamel.id, ENTRY_SUITE.FrostName);
      assert.equal(store.deleteCharacter(campaignId, world.frost.id), true);
      const afterDelete = store.listCardEntries(campaignId, lizeId, { limit: ENTRY_SUITE.FullPage }).items.find((entry) => entry.id === knowledge.id);
      assert.equal(afterDelete.aboutName, ENTRY_SUITE.FrostName);
      assert.equal(afterDelete.aboutCharacterId, null);

      assert.equal(countRawRows(dbPath, ENTRY_SUITE.Sql.CountByCharacter, lizeId), 3);
      assert.equal(store.deleteCharacter(campaignId, lizeId), true);
      assert.equal(countRawRows(dbPath, ENTRY_SUITE.Sql.CountByCharacter, lizeId), 0);
      assert.equal(countRawRows(dbPath, ENTRY_SUITE.Sql.CountByCharacter, world.gamel.id), 1);

      const otherCampaign = store.createCampaign({ title: ENTRY_SUITE.OtherCampaignTitle });
      const otherLize = addEntryCharacter(store, otherCampaign.id, ENTRY_SUITE.LizeSlug, ENTRY_SUITE.LizeName);
      store.createCardEntry(otherCampaign.id, otherLize.id, buildEntryPayload(EntryKind.Want));
      assert.equal(store.deleteCampaign(campaignId), true);
      assert.equal(countRawRows(dbPath, ENTRY_SUITE.Sql.CountByCampaign, campaignId), 0);
      assert.equal(countRawRows(dbPath, ENTRY_SUITE.Sql.CountAll), 1);
    } finally {
      store.close();
    }
  });

  it('loads current entries for several characters, oldest first, without replaced or retired ones', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const otherCampaign = store.createCampaign({ title: ENTRY_SUITE.OtherCampaignTitle });
      const otherLize = addEntryCharacter(store, otherCampaign.id, ENTRY_SUITE.LizeSlug, ENTRY_SUITE.LizeName);
      store.createCardEntry(otherCampaign.id, otherLize.id, buildEntryPayload(EntryKind.Want));

      const first = store.createCardEntry(campaignId, world.lize.id, buildEntryPayload(EntryKind.Want, ENTRY_SUITE.FirstText));
      const second = store.createCardEntry(campaignId, world.lize.id, buildEntryPayload(EntryKind.Direction, ENTRY_SUITE.SecondText));
      const third = store.createCardEntry(campaignId, world.lize.id, buildEntryPayload(EntryKind.Want, ENTRY_SUITE.ThirdText));
      const replacedOriginal = store.createCardEntry(campaignId, world.lize.id, buildEntryPayload(EntryKind.Like, ENTRY_SUITE.FirstText));
      const replacement = store.editCardEntry(campaignId, world.lize.id, replacedOriginal.id, { text: ENTRY_SUITE.EditedText });
      const retired = store.createCardEntry(campaignId, world.lize.id, buildEntryPayload(EntryKind.Trait, ENTRY_SUITE.FirstText));
      store.retireCardEntry(campaignId, world.lize.id, retired.id);
      const gamelEntry = store.createCardEntry(campaignId, world.gamel.id, buildEntryPayload(EntryKind.Status, ENTRY_SUITE.FirstText));
      runRawStatement(dbPath, ENTRY_SUITE.Sql.FixTimestamps, ENTRY_SUITE.FixedTimestamp, world.lize.id);

      const loaded = store.loadCurrentCardEntries(campaignId, [world.lize.id, world.gamel.id, world.frost.id, otherLize.id]);
      assert.equal(loaded.size, 4);
      assert.deepEqual(loaded.get(world.lize.id).map((entry) => entry.id), [first.id, second.id, third.id, replacement.id]);
      assert.deepEqual(loaded.get(world.gamel.id).map((entry) => entry.id), [gamelEntry.id]);
      assert.deepEqual(loaded.get(world.frost.id), []);
      assert.deepEqual(loaded.get(otherLize.id), []);
      assert.equal(Object.isFrozen(loaded.get(world.lize.id)), true);
      assert.equal(Object.isFrozen(loaded.get(world.frost.id)), true);
      assert.equal(loaded.get(world.lize.id).every((entry) => entry.state === EntryState.Current), true);

      assert.equal(store.loadCurrentCardEntries(campaignId, []).size, 0);
      assert.equal(store.loadCurrentCardEntries(campaignId, [world.lize.id, world.lize.id]).size, 1);
      assert.equal(store.loadCurrentCardEntries(campaignId, [ENTRY_SUITE.InjectionEntryId]).get(ENTRY_SUITE.InjectionEntryId).length, 0);
      assert.throws(() => store.loadCurrentCardEntries(campaignId, world.lize.id), TypeError);
      assert.throws(() => store.loadCurrentCardEntries(campaignId, [ENTRY_SUITE.EmptyText]), RangeError);
      assert.throws(() => store.loadCurrentCardEntries(campaignId, [5]), RangeError);
      assert.throws(() => store.loadCurrentCardEntries(ENTRY_SUITE.EmptyText, [world.lize.id]), RangeError);
      assertRefused(
        () => store.loadCurrentCardEntries(campaignId, world.lize.id),
        TypeError,
        ENTRY_SUITE.Messages.CharacterIdsNotArray,
      );
    } finally {
      store.close();
    }
  });
});

describe('SqliteStore card entries: decisions on marked entries, places, unknown scopes', () => {
  it('clears the mark on retire, restore and edit and clears the retirement link on restore', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const lizeId = world.lize.id;
      seedRoundRows(dbPath, campaignId, lizeId);
      const wantEntry = store.createCardEntry(campaignId, lizeId, buildEntryPayload(EntryKind.Want, ENTRY_SUITE.FirstText));
      const likeEntry = store.createCardEntry(campaignId, lizeId, buildEntryPayload(EntryKind.Like, ENTRY_SUITE.FirstText));

      runRawStatement(dbPath, ENTRY_SUITE.Sql.MarkEntry, wantEntry.id);
      assert.equal(readDecisionRow(dbPath, wantEntry.id).marked, 1);
      assert.equal(store.retireCardEntry(campaignId, lizeId, wantEntry.id).needsReview, false);
      assert.equal(readDecisionRow(dbPath, wantEntry.id).marked, 0);

      runRawStatement(dbPath, ENTRY_SUITE.Sql.MarkEntry, wantEntry.id);
      runRawStatement(dbPath, ENTRY_SUITE.Sql.SetRetiredBy, ENTRY_SUITE.RoundCharacterId, wantEntry.id);
      runRawStatement(dbPath, ENTRY_SUITE.Sql.SetRoundCharacter, ENTRY_SUITE.OtherRoundCharacterId, wantEntry.id);
      assert.equal(readDecisionRow(dbPath, wantEntry.id).retiredBy, ENTRY_SUITE.RoundCharacterId);
      const restored = store.restoreCardEntry(campaignId, lizeId, wantEntry.id);
      assert.equal(restored.needsReview, false);
      assert.equal(restored.retiredByRoundCharacterId, null);
      assert.deepEqual(readDecisionRow(dbPath, wantEntry.id), {
        marked: 0,
        retiredBy: null,
        roundId: ENTRY_SUITE.OtherRoundCharacterId,
      });

      runRawStatement(dbPath, ENTRY_SUITE.Sql.MarkEntry, likeEntry.id);
      const edited = store.editCardEntry(campaignId, lizeId, likeEntry.id, { text: ENTRY_SUITE.EditedText });
      assert.equal(edited.needsReview, false);
      assert.equal(readDecisionRow(dbPath, edited.id).marked, 0);
      assert.equal(readDecisionRow(dbPath, likeEntry.id).marked, 0);
    } finally {
      store.close();
    }
  });

  it('keeps an edited entry in its place across pages and in the request lines', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const lizeId = world.lize.id;
      const likes = [];
      for (let index = 0; index < ENTRY_SUITE.OnePastPage; index += 1) {
        likes.push(store.createCardEntry(
          campaignId,
          lizeId,
          buildEntryPayload(EntryKind.Like, `${ENTRY_SUITE.LikeTextPrefix}${index}`),
        ));
      }
      const edited = store.editCardEntry(campaignId, lizeId, likes[0].id, { text: ENTRY_SUITE.EditedText });
      assert.equal(readPosition(dbPath, edited.id), readPosition(dbPath, likes[0].id));
      assert.equal(readPosition(dbPath, edited.id), ENTRY_SUITE.FirstPlace);

      const firstPage = store.listCardEntries(campaignId, lizeId, { limit: ENTRY_SUITE.PageSize });
      assert.equal(firstPage.items[0].id, edited.id);
      assert.equal(firstPage.items.length, ENTRY_SUITE.PageSize);
      assert.equal(firstPage.total, ENTRY_SUITE.OnePastPage);
      const secondPage = store.listCardEntries(campaignId, lizeId, {
        limit: ENTRY_SUITE.PageSize,
        after: firstPage.nextCursor,
      });
      assert.deepEqual(secondPage.items.map((entry) => entry.id), [likes[ENTRY_SUITE.OnePastPage - 1].id]);

      const lines = CardEntryRules.requestLines(store.loadCurrentCardEntries(campaignId, [lizeId]).get(lizeId));
      assert.equal(lines.length, ENTRY_SUITE.OnePastPage);
      assert.equal(lines[0], `${ENTRY_SUITE.LikeLinePrefix}${ENTRY_SUITE.EditedText}`);

      const added = store.createCardEntry(campaignId, lizeId, buildEntryPayload(EntryKind.Like, ENTRY_SUITE.FirstText));
      assert.equal(readPosition(dbPath, added.id), ENTRY_SUITE.OnePastPage + 1);
    } finally {
      store.close();
    }
  });

  it('orders by creation whatever the timestamps say and keeps the place of a restored entry', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const lizeId = world.lize.id;
      const wants = ENTRY_SUITE.WantTexts.map((wantText) => store.createCardEntry(
        campaignId,
        lizeId,
        buildEntryPayload(EntryKind.Want, wantText),
      ));
      /**
       * @returns {string[]}
       * @throws {Error}
       */
      const orderedTexts = () => store
        .listCardEntries(campaignId, lizeId, { limit: ENTRY_SUITE.FullPage })
        .items.map((entry) => entry.text);
      assert.deepEqual(orderedTexts(), [...ENTRY_SUITE.WantTexts]);

      wants.forEach((want, index) => {
        runRawStatement(dbPath, ENTRY_SUITE.Sql.FixCreatedAt, ENTRY_SUITE.OlderTimestamps[index], want.id);
      });
      assert.deepEqual(orderedTexts(), [...ENTRY_SUITE.WantTexts]);
      runRawStatement(dbPath, ENTRY_SUITE.Sql.FixTimestamps, ENTRY_SUITE.FixedTimestamp, lizeId);
      assert.deepEqual(orderedTexts(), [...ENTRY_SUITE.WantTexts]);

      store.retireCardEntry(campaignId, lizeId, wants[1].id);
      assert.deepEqual(orderedTexts(), [
        ENTRY_SUITE.WantTexts[0],
        ENTRY_SUITE.WantTexts[2],
        ENTRY_SUITE.WantTexts[3],
      ]);
      store.restoreCardEntry(campaignId, lizeId, wants[1].id);
      assert.deepEqual(orderedTexts(), [...ENTRY_SUITE.WantTexts]);
      assert.deepEqual(wants.map((want) => readPosition(dbPath, want.id)), [1, 2, 3, 4]);
    } finally {
      store.close();
    }
  });

  it('holds the person rule in the table itself', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const base = { campaignId: world.campaign.id, characterId: world.lize.id, position: ENTRY_SUITE.FirstPlace };
      const [wantWithPerson, relationshipWithout, relationshipBlank, zeroPosition, validRelationship] = ENTRY_SUITE.RawEntryIds;
      assert.throws(() => insertRawEntry(dbPath, {
        ...base,
        entryId: wantWithPerson,
        kind: EntryKind.Want,
        aboutName: ENTRY_SUITE.RawRelationshipAbout,
      }));
      assert.throws(() => insertRawEntry(dbPath, {
        ...base,
        entryId: relationshipWithout,
        kind: EntryKind.Relationship,
        aboutName: null,
      }));
      assert.throws(() => insertRawEntry(dbPath, {
        ...base,
        entryId: relationshipBlank,
        kind: EntryKind.Relationship,
        aboutName: ENTRY_SUITE.PaddedAbout,
      }));
      assert.throws(() => insertRawEntry(dbPath, {
        ...base,
        entryId: zeroPosition,
        kind: EntryKind.Want,
        aboutName: null,
        position: ENTRY_SUITE.BelowFirstPlace,
      }));
      assert.equal(countRawRows(dbPath, ENTRY_SUITE.Sql.CountAll), 0);
      insertRawEntry(dbPath, {
        ...base,
        entryId: validRelationship,
        kind: EntryKind.Knowledge,
        aboutName: ENTRY_SUITE.RawRelationshipAbout,
      });
      assert.equal(countRawRows(dbPath, ENTRY_SUITE.Sql.CountAll), 1);
    } finally {
      store.close();
    }
  });

  it('answers null for an unknown campaign, character or entry before it validates anything', () => {
    const { store } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const lizeId = world.lize.id;
      const entry = store.createCardEntry(campaignId, lizeId, buildEntryPayload(EntryKind.Want, ENTRY_SUITE.FirstText));
      const unknownScopes = [
        { campaign: ENTRY_SUITE.UnknownId, character: lizeId, entry: entry.id },
        { campaign: campaignId, character: ENTRY_SUITE.UnknownId, entry: entry.id },
        { campaign: campaignId, character: lizeId, entry: ENTRY_SUITE.UnknownId },
      ];
      const sequenceBefore = store.getLocalChangeSeq();
      for (const scope of unknownScopes) {
        assert.equal(store.hasCardEntry(scope.campaign, scope.character, scope.entry), false);
        assert.equal(store.editCardEntry(scope.campaign, scope.character, scope.entry, null), null);
        assert.equal(store.editCardEntry(scope.campaign, scope.character, scope.entry, {}), null);
        assert.equal(store.retireCardEntry(scope.campaign, scope.character, scope.entry), null);
        assert.equal(store.restoreCardEntry(scope.campaign, scope.character, scope.entry), null);
        assert.equal(store.keepCardEntry(scope.campaign, scope.character, scope.entry), null);
        assert.equal(store.listCardEntryHistory(scope.campaign, scope.character, scope.entry, {
          limit: ENTRY_SUITE.BelowMinimumLimit,
        }), null);
        assert.equal(store.listCardEntryHistory(scope.campaign, scope.character, scope.entry, {
          after: ENTRY_SUITE.CursorSegment,
        }), null);
      }
      for (const scope of unknownScopes.slice(0, 2)) {
        assert.equal(store.listCardEntries(scope.campaign, scope.character, { state: ENTRY_SUITE.BadStateProbe }), null);
        assert.equal(store.listCardEntries(scope.campaign, scope.character, { limit: ENTRY_SUITE.BelowMinimumLimit }), null);
        assert.equal(store.listCardEntries(scope.campaign, scope.character, { after: ENTRY_SUITE.CursorSegment }), null);
        assert.equal(store.createCardEntry(scope.campaign, scope.character, null), null);
        assert.equal(store.createCardEntry(scope.campaign, scope.character, {}), null);
      }
      assert.equal(store.hasCardEntry(campaignId, lizeId, entry.id), true);
      assert.equal(store.getLocalChangeSeq(), sequenceBefore);
    } finally {
      store.close();
    }
  });

  it('takes the next place from all of the character rows, not only the current ones', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const lizeId = world.lize.id;
      const [firstText, secondText, thirdText, fourthText] = ENTRY_SUITE.PlaceTexts;
      const created = [firstText, secondText, thirdText].map((placeText) => store.createCardEntry(
        campaignId,
        lizeId,
        buildEntryPayload(EntryKind.Want, placeText),
      ));
      store.retireCardEntry(campaignId, lizeId, created[2].id);
      const fourth = store.createCardEntry(campaignId, lizeId, buildEntryPayload(EntryKind.Want, fourthText));
      store.restoreCardEntry(campaignId, lizeId, created[2].id);
      const all = [...created, fourth];

      const places = all.map((entry) => readPosition(dbPath, entry.id));
      assert.equal(new Set(places).size, 4);
      const listed = store.listCardEntries(campaignId, lizeId, { limit: ENTRY_SUITE.FullPage });
      assert.deepEqual(listed.items.map((entry) => entry.text), [firstText, secondText, thirdText, fourthText]);
      assert.equal(listed.total, 4);

      const walked = [];
      let cursor = null;
      do {
        const page = store.listCardEntries(campaignId, lizeId, { limit: 1, after: cursor });
        walked.push(...page.items.map((entry) => entry.id));
        cursor = page.nextCursor;
      } while (cursor !== null);
      assert.deepEqual(walked, listed.items.map((entry) => entry.id));
      assert.equal(new Set(walked).size, 4);
    } finally {
      store.close();
    }
  });

  it('refuses text and person that are not well-formed and holds a mark-only text invalid', () => {
    const { store } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const messages = ENTRY_SUITE.Messages;
      const sequenceBefore = store.getLocalChangeSeq();
      for (const lone of [ENTRY_SUITE.HighSurrogate, ENTRY_SUITE.LowSurrogate]) {
        const variants = [
          `${lone}${ENTRY_SUITE.LoneHead}${ENTRY_SUITE.LoneTail}`,
          `${ENTRY_SUITE.LoneHead}${lone}${ENTRY_SUITE.LoneTail}`,
          `${ENTRY_SUITE.LoneHead}${ENTRY_SUITE.LoneTail}${lone}`,
        ];
        for (const variant of variants) {
          assertRefused(() => CardEntryRules.checkText(variant), RangeError, messages.TextWellFormed);
          assertRefused(
            () => CardEntryRules.checkAbout(EntryKind.Knowledge, variant),
            RangeError,
            messages.AboutWellFormed,
          );
          assertRefused(
            () => store.createCardEntry(world.campaign.id, world.lize.id, { kind: EntryKind.Want, text: variant }),
            RangeError,
            messages.TextWellFormed,
          );
          assertRefused(
            () => store.createCardEntry(world.campaign.id, world.lize.id, {
              kind: EntryKind.Knowledge,
              about: variant,
              text: ENTRY_SUITE.FirstText,
            }),
            RangeError,
            messages.AboutWellFormed,
          );
        }
      }
      assert.equal(store.getLocalChangeSeq(), sequenceBefore);
      assert.equal(store.listCardEntries(world.campaign.id, world.lize.id).total, 0);

      assertRefused(() => CardEntryRules.checkText(ENTRY_SUITE.CombiningMarkText), RangeError, messages.TextVisible);
      assertRefused(
        () => CardEntryRules.checkAbout(EntryKind.Knowledge, ENTRY_SUITE.CombiningMarkText),
        RangeError,
        messages.AboutVisible,
      );
      for (const passing of [
        ENTRY_SUITE.AccentedText,
        ENTRY_SUITE.EmojiText,
        ENTRY_SUITE.QuestionBangText,
        ENTRY_SUITE.EllipsisText,
      ]) {
        assert.equal(CardEntryRules.checkText(passing), passing);
        assert.equal(
          store.createCardEntry(world.campaign.id, world.lize.id, { kind: EntryKind.Want, text: passing }).text,
          passing,
        );
      }
    } finally {
      store.close();
    }
  });
});

const BRAIN_SUITE = Object.freeze({
  Model: 'vendor/brain-round-model',
  FromSeq: 4,
  OtherFromSeq: 9,
  ToSeq: 20,
  LaterToSeq: 35,
  NoReadPoint: 0,
  StoredFlag: Object.freeze({ Yes: 1, No: 0 }),
  FailMessage: 'The model did not answer.',
  OtherFailMessage: 'The answer arrived too late.',
  FieldText: 'Copper, cut short.',
  TurnText: 'The tide turned at the harbor wall.',
  SceneNumber: 1,
  LongTurnCount: 1500,
  OtherTurnCount: 12,
  AfterSeq: 250,
  UpToSeq: 1250,
  UnknownEnumValue: 'unheard-of',
  UnknownRowId: 'no-such-round-row',
  FirstRow: 0,
  EmptySpendId: '',
  Titles: Object.freeze({
    ReadsOneRow: 'reads one round row and nothing for an unknown or deleted one',
    FailStoresSpend: 'fail stores the spend it is given',
    FailEmptySpend: 'a fail with an empty spend id is refused',
    ChangedKeepsSpend: 'a row failed because her character changed keeps the spend it was given',
  }),
  ChangedSummary: Object.freeze({ fromSeq: 5, toSeq: 12, turnCount: 6, text: 'Lize hid the map under the pier.' }),
  ChangedRewrite: Object.freeze({ turnCount: 7, text: 'Lize moved the map to the lighthouse.' }),
  FailedSpend: Object.freeze({ stage: SpendStage.Mind, model: 'vendor/brain-round-model', costUsd: 0.0042 }),
  Finish: Object.freeze({
    proposals: Object.freeze([]),
    readFromSeq: 5,
    readToSeq: 18,
    readTurns: 6,
    summarisedTurns: 3,
    skippedTurns: 2,
    droppedTags: 7,
    truncated: true,
    spendId: null,
  }),
  AddProposal: Object.freeze({
    action: ProposalAction.Add,
    entryId: null,
    kind: EntryKind.Want,
    aboutName: null,
    field: null,
    text: ENTRY_SUITE.ThirdText,
  }),
  LeavingPatches: Object.freeze([
    Object.freeze({ archived: true }),
    Object.freeze({ tier: CharacterTier.Recurring }),
    Object.freeze({ isPlayer: true }),
  ]),
  ReturningPatch: Object.freeze({ archived: false, tier: CharacterTier.Main, isPlayer: false }),
  Messages: Object.freeze({
    RoundRunning: 'A brain round is already running for this campaign.',
    AppStopped: 'The app stopped during this round.',
    LizeNoLongerMain: 'Lize is no longer a main character in play.',
    BadEndState: 'state must be "done" or "interrupted".',
  }),
  Enums: Object.freeze([
    Object.freeze({
      enumObject: RoundState,
      unknownPrefix: 'Unknown RoundState: ',
      cases: Object.freeze([
        Object.freeze({ stored: 'running', label: 'Running' }),
        Object.freeze({ stored: 'done', label: 'Done' }),
        Object.freeze({ stored: 'interrupted', label: 'Interrupted' }),
      ]),
    }),
    Object.freeze({
      enumObject: RoundCharacterState,
      unknownPrefix: 'Unknown RoundCharacterState: ',
      cases: Object.freeze([
        Object.freeze({ stored: 'queued', label: 'Queued' }),
        Object.freeze({ stored: 'running', label: 'Running' }),
        Object.freeze({ stored: 'done', label: 'Done' }),
        Object.freeze({ stored: 'failed', label: 'Failed' }),
        Object.freeze({ stored: 'interrupted', label: 'Interrupted' }),
      ]),
    }),
    Object.freeze({
      enumObject: ProposalAction,
      unknownPrefix: 'Unknown ProposalAction: ',
      cases: Object.freeze([
        Object.freeze({ stored: 'add', label: 'Add' }),
        Object.freeze({ stored: 'replace', label: 'Replace' }),
        Object.freeze({ stored: 'retire', label: 'Retire' }),
        Object.freeze({ stored: 'field', label: 'Field' }),
        Object.freeze({ stored: 'rel_root', label: 'Update relationship' }),
        Object.freeze({ stored: 'rel_facet_add', label: 'Add feeling' }),
        Object.freeze({ stored: 'rel_facet_update', label: 'Update feeling' }),
        Object.freeze({ stored: 'rel_facet_fade', label: 'Fade feeling' }),
        Object.freeze({ stored: 'rel_milestone', label: 'Record turning point' }),
      ]),
    }),
    Object.freeze({
      enumObject: ProposalState,
      unknownPrefix: 'Unknown ProposalState: ',
      cases: Object.freeze([
        Object.freeze({ stored: 'pending', label: 'Pending' }),
        Object.freeze({ stored: 'accepted', label: 'Accepted' }),
        Object.freeze({ stored: 'dropped', label: 'Dropped' }),
      ]),
    }),
  ]),
  Sql: Object.freeze({
    ReadRound: 'SELECT * FROM brain_rounds WHERE id = ?',
    ReadRow: 'SELECT * FROM brain_round_characters WHERE id = ?',
    ReadProposals: `SELECT campaign_id AS campaignId, round_character_id AS roundCharacterId,
      character_id AS characterId, action, entry_id AS entryId, kind, about_name AS aboutName, field, text, state,
      created_at AS createdAt, decided_at AS decidedAt
      FROM brain_proposals WHERE round_character_id = ? ORDER BY rowid`,
    CountRoundsByCampaign: 'SELECT COUNT(*) AS total FROM brain_rounds WHERE campaign_id = ?',
    CountRowsByRound: 'SELECT COUNT(*) AS total FROM brain_round_characters WHERE round_id = ?',
    CountRowsByCharacter: 'SELECT COUNT(*) AS total FROM brain_round_characters WHERE character_id = ?',
    CountProposalsByRow: 'SELECT COUNT(*) AS total FROM brain_proposals WHERE round_character_id = ?',
    CountProposalsByCharacter: 'SELECT COUNT(*) AS total FROM brain_proposals WHERE character_id = ?',
    CountProposalsByCampaign: 'SELECT COUNT(*) AS total FROM brain_proposals WHERE campaign_id = ?',
    CountReadsByCharacter: 'SELECT COUNT(*) AS total FROM brain_reads WHERE character_id = ?',
    CountReadsByCampaign: 'SELECT COUNT(*) AS total FROM brain_reads WHERE campaign_id = ?',
    DropProposals: 'DROP TABLE brain_proposals',
    DropReads: 'DROP TABLE brain_reads',
  }),
});

/**
 * @param {SqliteStore} store
 * @param {string} campaignId
 * @param {ReadonlyArray<{id: string}>} characters
 * @param {number} [toSeq]
 * @param {number} [fromSeq]
 * @returns {{round: object, rows: Array<object>}}
 * @throws {Error}
 */
function openBrainRound(store, campaignId, characters, toSeq = BRAIN_SUITE.ToSeq, fromSeq = BRAIN_SUITE.FromSeq) {
  return store.createBrainRound(campaignId, {
    model: BRAIN_SUITE.Model,
    toSeq,
    characters: characters.map((character) => ({
      characterId: character.id,
      fromSeq,
      draft: false,
    })),
  });
}

/**
 * @param {SqliteStore} store
 * @param {ReadonlyArray<{id: string}>} rows
 * @returns {void}
 * @throws {Error}
 */
function finishBrainRows(store, rows) {
  for (const row of rows) {
    store.startBrainRoundCharacter(row.id);
    store.finishBrainRoundCharacter(row.id, { ...BRAIN_SUITE.Finish, proposals: [BRAIN_SUITE.AddProposal] });
  }
}

/**
 * @param {SqliteStore} store
 * @param {string} campaignId
 * @param {ReadonlyArray<{id: string}>} characters
 * @returns {{round: object, queued: object, running: object, done: object, failed: object}}
 * @throws {Error}
 */
function seedMixedRound(store, campaignId, characters) {
  const { round, rows } = openBrainRound(store, campaignId, characters);
  const [queued, running, done, failed] = rows;
  store.startBrainRoundCharacter(running.id);
  finishBrainRows(store, [done]);
  store.startBrainRoundCharacter(failed.id);
  store.failBrainRoundCharacter(failed.id, BRAIN_SUITE.FailMessage);
  return { round, queued, running, done, failed };
}

/**
 * @param {string} dbPath
 * @param {string} statement
 * @param {string} recordId
 * @returns {Record<string, unknown>}
 * @throws {Error}
 */
function readBrainRecord(dbPath, statement, recordId) {
  return { ...runRawStatement(dbPath, statement, recordId)[0] };
}

/**
 * @param {unknown} value
 * @returns {void}
 * @throws {Error}
 */
function assertTimestamp(value) {
  assert.equal(new Date(value).toISOString(), value);
}

/**
 * @param {string} dbPath
 * @param {string} rowId
 * @param {string | null} spendId
 * @returns {void}
 * @throws {Error}
 */
function assertNoLongerMainWithSpend(dbPath, rowId, spendId) {
  assertNoLongerMain(dbPath, rowId);
  assert.equal(readBrainRecord(dbPath, BRAIN_SUITE.Sql.ReadRow, rowId).spend_id, spendId);
}

/**
 * @param {string} dbPath
 * @param {string} rowId
 * @returns {void}
 * @throws {Error}
 */
function assertNoLongerMain(dbPath, rowId) {
  const row = readBrainRecord(dbPath, BRAIN_SUITE.Sql.ReadRow, rowId);
  assert.equal(row.state, RoundCharacterState.Failed);
  assert.equal(row.message, BRAIN_SUITE.Messages.LizeNoLongerMain);
  assertTimestamp(row.finished_at);
}

/**
 * @param {{id: string, name: string}} speaker
 * @param {ReadonlyArray<ReadonlyArray<string>>} beatWitnessLists
 * @returns {{role: string, rawText: string, sceneNumber: number, beats: Array<object>}}
 */
function buildWitnessTurn(speaker, beatWitnessLists) {
  return {
    role: TurnRole.Assistant,
    rawText: BRAIN_SUITE.TurnText,
    sceneNumber: BRAIN_SUITE.SceneNumber,
    beats: beatWitnessLists.map((witnessIds) => ({
      speakerType: SpeakerType.Character,
      characterId: speaker.id,
      speakerName: speaker.name,
      text: BRAIN_SUITE.TurnText,
      witnessIds,
    })),
  };
}

describe('SqliteStore brain rounds: lifecycle, read points and proposals', () => {
  it('lists the values of each round enum in order, labels each value and refuses an unknown one', () => {
    for (const { enumObject, unknownPrefix, cases } of BRAIN_SUITE.Enums) {
      assert.deepEqual([...enumObject.AllValues], cases.map((expectedCase) => expectedCase.stored));
      for (const expectedCase of cases) {
        assert.equal(enumObject.label(expectedCase.stored), expectedCase.label);
      }
      assertRefused(
        () => enumObject.label(BRAIN_SUITE.UnknownEnumValue),
        RangeError,
        `${unknownPrefix}${BRAIN_SUITE.UnknownEnumValue}`,
      );
    }
  });

  it('keeps the read point at 0 before any round, moves it to the round end on finish and holds it on a failure', () => {
    const { store } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const lizeId = world.lize.id;
      assert.equal(store.getBrainReadSeq(lizeId), BRAIN_SUITE.NoReadPoint);

      const first = openBrainRound(store, campaignId, [world.lize]);
      finishBrainRows(store, first.rows);
      assert.equal(store.getBrainReadSeq(lizeId), BRAIN_SUITE.ToSeq);
      store.endBrainRound(first.round.id, RoundState.Done);

      const failing = openBrainRound(store, campaignId, [world.lize], BRAIN_SUITE.LaterToSeq);
      store.startBrainRoundCharacter(failing.rows[0].id);
      assert.equal(store.failBrainRoundCharacter(failing.rows[0].id, BRAIN_SUITE.FailMessage), true);
      assert.equal(store.getBrainReadSeq(lizeId), BRAIN_SUITE.ToSeq);
      store.endBrainRound(failing.round.id, RoundState.Done);

      const later = openBrainRound(store, campaignId, [world.lize], BRAIN_SUITE.LaterToSeq);
      finishBrainRows(store, later.rows);
      assert.equal(store.getBrainReadSeq(lizeId), BRAIN_SUITE.LaterToSeq);
    } finally {
      store.close();
    }
  });

  it('counts and lists the turns she witnessed on a long campaign, once per turn and only in that campaign', () => {
    const { store } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const lizeId = world.lize.id;
      const frostId = world.frost.id;
      const gamelId = world.gamel.id;
      const patterns = [
        { beats: [[lizeId, frostId], [lizeId]], witnessed: true },
        { beats: [[frostId], [gamelId, lizeId]], witnessed: true },
        { beats: [[frostId], [gamelId]], witnessed: false },
        { beats: [[gamelId]], witnessed: false },
      ];
      const imported = store.importTurns(campaignId, Array.from(
        { length: BRAIN_SUITE.LongTurnCount },
        (unusedSlot, index) => buildWitnessTurn(world.frost, patterns[index % patterns.length].beats),
      ));
      const otherCampaign = store.createCampaign({ title: ENTRY_SUITE.OtherCampaignTitle });
      const otherLize = addEntryCharacter(store, otherCampaign.id, ENTRY_SUITE.LizeSlug, ENTRY_SUITE.LizeName);
      store.importTurns(otherCampaign.id, Array.from(
        { length: BRAIN_SUITE.OtherTurnCount },
        () => buildWitnessTurn(otherLize, [[lizeId]]),
      ));

      const witnessedSeqs = imported
        .filter((turn, index) => patterns[index % patterns.length].witnessed)
        .map((turn) => turn.seq);
      const laterSeqs = witnessedSeqs.filter((seq) => seq > BRAIN_SUITE.AfterSeq);
      const boundedSeqs = laterSeqs.filter((seq) => seq <= BRAIN_SUITE.UpToSeq);
      const fromStart = { afterSeq: BRAIN_SUITE.NoReadPoint };
      const afterOnly = { afterSeq: BRAIN_SUITE.AfterSeq };
      const bounded = { afterSeq: BRAIN_SUITE.AfterSeq, upToSeq: BRAIN_SUITE.UpToSeq };

      assert.equal(store.countWitnessedTurns(campaignId, lizeId, fromStart), witnessedSeqs.length);
      assert.deepEqual(store.listWitnessedTurnSeqs(campaignId, lizeId, fromStart), witnessedSeqs);
      assert.equal(store.countWitnessedTurns(campaignId, lizeId, afterOnly), laterSeqs.length);
      assert.deepEqual(store.listWitnessedTurnSeqs(campaignId, lizeId, afterOnly), laterSeqs);
      assert.equal(store.countWitnessedTurns(campaignId, lizeId, bounded), boundedSeqs.length);
      assert.deepEqual(store.listWitnessedTurnSeqs(campaignId, lizeId, bounded), boundedSeqs);
    } finally {
      store.close();
    }
  });

  it('creates a running round with one queued row each, refuses a second one for the campaign and allows the next after the end', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const otherCampaign = store.createCampaign({ title: ENTRY_SUITE.OtherCampaignTitle });
      const otherLize = addEntryCharacter(store, otherCampaign.id, ENTRY_SUITE.LizeSlug, ENTRY_SUITE.LizeName);
      const { round, rows } = store.createBrainRound(campaignId, {
        model: BRAIN_SUITE.Model,
        toSeq: BRAIN_SUITE.ToSeq,
        characters: [
          { characterId: world.lize.id, fromSeq: BRAIN_SUITE.FromSeq, draft: false },
          { characterId: world.frost.id, fromSeq: BRAIN_SUITE.OtherFromSeq, draft: true },
        ],
      });

      assertTimestamp(round.startedAt);
      assert.deepEqual(round, {
        id: round.id,
        campaignId,
        state: RoundState.Running,
        model: BRAIN_SUITE.Model,
        toSeq: BRAIN_SUITE.ToSeq,
        startedAt: round.startedAt,
        finishedAt: null,
      });
      const storedRound = readBrainRecord(dbPath, BRAIN_SUITE.Sql.ReadRound, round.id);
      assert.deepEqual(
        {
          state: storedRound.state,
          model: storedRound.model,
          toSeq: storedRound.to_seq,
          finishedAt: storedRound.finished_at,
        },
        { state: RoundState.Running, model: BRAIN_SUITE.Model, toSeq: BRAIN_SUITE.ToSeq, finishedAt: null },
      );

      assert.deepEqual(rows, [
        {
          id: rows[0].id,
          roundId: round.id,
          characterId: world.lize.id,
          state: RoundCharacterState.Queued,
          fromSeq: BRAIN_SUITE.FromSeq,
          toSeq: BRAIN_SUITE.ToSeq,
          draft: false,
        },
        {
          id: rows[1].id,
          roundId: round.id,
          characterId: world.frost.id,
          state: RoundCharacterState.Queued,
          fromSeq: BRAIN_SUITE.OtherFromSeq,
          toSeq: BRAIN_SUITE.ToSeq,
          draft: true,
        },
      ]);
      assert.equal(countRawRows(dbPath, BRAIN_SUITE.Sql.CountRowsByRound, round.id), rows.length);
      for (const row of rows) {
        const stored = readBrainRecord(dbPath, BRAIN_SUITE.Sql.ReadRow, row.id);
        assert.deepEqual(
          {
            roundId: stored.round_id,
            characterId: stored.character_id,
            state: stored.state,
            fromSeq: stored.from_seq,
            toSeq: stored.to_seq,
            draft: stored.draft,
          },
          {
            roundId: row.roundId,
            characterId: row.characterId,
            state: row.state,
            fromSeq: row.fromSeq,
            toSeq: row.toSeq,
            draft: row.draft ? BRAIN_SUITE.StoredFlag.Yes : BRAIN_SUITE.StoredFlag.No,
          },
        );
      }
      assert.deepEqual(store.getRunningBrainRound(campaignId), round);

      const sequenceBefore = store.getLocalChangeSeq();
      assertConflict(() => openBrainRound(store, campaignId, [world.gamel]), BRAIN_SUITE.Messages.RoundRunning);
      assert.equal(countRawRows(dbPath, BRAIN_SUITE.Sql.CountRoundsByCampaign, campaignId), 1);
      assert.equal(countRawRows(dbPath, BRAIN_SUITE.Sql.CountRowsByCharacter, world.gamel.id), 0);
      assert.equal(store.getLocalChangeSeq(), sequenceBefore);

      const otherRound = openBrainRound(store, otherCampaign.id, [otherLize]).round;
      assert.deepEqual(store.getRunningBrainRound(otherCampaign.id), otherRound);
      assert.deepEqual(store.getRunningBrainRound(campaignId), round);

      store.endBrainRound(round.id, RoundState.Done);
      assert.equal(store.getRunningBrainRound(campaignId), null);
      const nextRound = openBrainRound(store, campaignId, [world.gamel]).round;
      assert.notEqual(nextRound.id, round.id);
      assert.deepEqual(store.getRunningBrainRound(campaignId), nextRound);
    } finally {
      store.close();
    }
  });

  it('starts, fails and finishes a row from the right state and refuses every wrong state without a write', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const mira = addEntryCharacter(store, campaignId, ENTRY_SUITE.MiraSlug, ENTRY_SUITE.MiraName);
      const { rows } = openBrainRound(store, campaignId, [world.lize, world.frost, world.gamel, mira]);
      const [runningRow, failedRow, doneRow, queuedRow] = rows;
      const finish = BRAIN_SUITE.Finish;
      /**
       * @param {{id: string}} row
       * @returns {Record<string, unknown>}
       * @throws {Error}
       */
      const readRow = (row) => readBrainRecord(dbPath, BRAIN_SUITE.Sql.ReadRow, row.id);

      assert.equal(store.startBrainRoundCharacter(runningRow.id), true);
      const started = readRow(runningRow);
      assert.equal(started.state, RoundCharacterState.Running);
      assertTimestamp(started.started_at);

      store.startBrainRoundCharacter(failedRow.id);
      assert.equal(store.failBrainRoundCharacter(failedRow.id, BRAIN_SUITE.FailMessage), true);
      const failed = readRow(failedRow);
      assert.equal(failed.state, RoundCharacterState.Failed);
      assert.equal(failed.message, BRAIN_SUITE.FailMessage);
      assertTimestamp(failed.finished_at);

      const spend = store.recordSpend({ campaignId, stage: SpendStage.Mind, model: BRAIN_SUITE.Model });
      store.startBrainRoundCharacter(doneRow.id);
      assert.equal(store.finishBrainRoundCharacter(doneRow.id, { ...finish, spendId: spend.id }), true);
      const done = readRow(doneRow);
      assert.deepEqual(
        {
          state: done.state,
          readFromSeq: done.read_from_seq,
          readToSeq: done.read_to_seq,
          readTurns: done.read_turns,
          summarisedTurns: done.summarised_turns,
          skippedTurns: done.skipped_turns,
          droppedTags: done.dropped_tags,
          truncated: done.truncated,
          spendId: done.spend_id,
        },
        {
          state: RoundCharacterState.Done,
          readFromSeq: finish.readFromSeq,
          readToSeq: finish.readToSeq,
          readTurns: finish.readTurns,
          summarisedTurns: finish.summarisedTurns,
          skippedTurns: finish.skippedTurns,
          droppedTags: finish.droppedTags,
          truncated: BRAIN_SUITE.StoredFlag.Yes,
          spendId: spend.id,
        },
      );
      assertTimestamp(done.finished_at);

      const snapshots = rows.map(readRow);
      const sequenceBefore = store.getLocalChangeSeq();
      for (const wrongRow of [runningRow, failedRow, doneRow]) {
        assert.equal(store.startBrainRoundCharacter(wrongRow.id), false);
      }
      for (const wrongRow of [queuedRow, failedRow, doneRow]) {
        assert.equal(store.failBrainRoundCharacter(wrongRow.id, BRAIN_SUITE.OtherFailMessage), false);
        assert.equal(store.finishBrainRoundCharacter(wrongRow.id, finish), false);
      }
      assert.deepEqual(rows.map(readRow), snapshots);
      assert.equal(store.getLocalChangeSeq(), sequenceBefore);
    } finally {
      store.close();
    }
  });

  it('fails her row once she leaves the main cast, keeps nothing of hers, and answers false once she is deleted', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const lizeId = world.lize.id;
      for (const patch of BRAIN_SUITE.LeavingPatches) {
        const starting = openBrainRound(store, campaignId, [world.lize]);
        store.updateCharacter(campaignId, lizeId, patch);
        assert.equal(store.startBrainRoundCharacter(starting.rows[0].id), false);
        assertNoLongerMain(dbPath, starting.rows[0].id);
        store.updateCharacter(campaignId, lizeId, BRAIN_SUITE.ReturningPatch);
        store.endBrainRound(starting.round.id, RoundState.Done);

        const failing = openBrainRound(store, campaignId, [world.lize]);
        store.startBrainRoundCharacter(failing.rows[0].id);
        store.updateCharacter(campaignId, lizeId, patch);
        assert.equal(store.failBrainRoundCharacter(failing.rows[0].id, BRAIN_SUITE.FailMessage), false);
        assertNoLongerMain(dbPath, failing.rows[0].id);
        store.updateCharacter(campaignId, lizeId, BRAIN_SUITE.ReturningPatch);
        store.endBrainRound(failing.round.id, RoundState.Done);

        const finishing = openBrainRound(store, campaignId, [world.lize]);
        store.startBrainRoundCharacter(finishing.rows[0].id);
        store.updateCharacter(campaignId, lizeId, patch);
        assert.equal(store.finishBrainRoundCharacter(finishing.rows[0].id, {
          ...BRAIN_SUITE.Finish,
          proposals: [BRAIN_SUITE.AddProposal],
        }), false);
        assertNoLongerMain(dbPath, finishing.rows[0].id);
        assert.equal(countRawRows(dbPath, BRAIN_SUITE.Sql.CountProposalsByCharacter, lizeId), 0);
        assert.equal(store.getBrainReadSeq(lizeId), BRAIN_SUITE.NoReadPoint);
        store.updateCharacter(campaignId, lizeId, BRAIN_SUITE.ReturningPatch);
        store.endBrainRound(finishing.round.id, RoundState.Done);
      }

      const { rows } = openBrainRound(store, campaignId, [world.lize, world.frost]);
      const [queuedRow, runningRow] = rows;
      store.startBrainRoundCharacter(runningRow.id);
      assert.equal(store.deleteCharacter(campaignId, lizeId), true);
      assert.equal(store.deleteCharacter(campaignId, world.frost.id), true);
      assert.equal(store.startBrainRoundCharacter(queuedRow.id), false);
      assert.equal(store.failBrainRoundCharacter(runningRow.id, BRAIN_SUITE.FailMessage), false);
      assert.equal(store.finishBrainRoundCharacter(runningRow.id, BRAIN_SUITE.Finish), false);
    } finally {
      store.close();
    }
  });

  it(BRAIN_SUITE.Titles.ReadsOneRow, () => {
    const { store } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const { round, rows } = openBrainRound(store, campaignId, [world.lize]);
      const [row] = rows;
      assert.deepEqual(store.getBrainRoundCharacter(row.id), {
        id: row.id,
        roundId: round.id,
        characterId: world.lize.id,
        state: RoundCharacterState.Queued,
        message: null,
      });
      store.startBrainRoundCharacter(row.id);
      store.failBrainRoundCharacter(row.id, BRAIN_SUITE.FailMessage);
      assert.deepEqual(store.getBrainRoundCharacter(row.id), {
        id: row.id,
        roundId: round.id,
        characterId: world.lize.id,
        state: RoundCharacterState.Failed,
        message: BRAIN_SUITE.FailMessage,
      });
      assert.equal(store.getBrainRoundCharacter(BRAIN_SUITE.UnknownRowId), null);
      assert.equal(store.deleteCharacter(campaignId, world.lize.id), true);
      assert.equal(store.getBrainRoundCharacter(row.id), null);
    } finally {
      store.close();
    }
  });

  it(BRAIN_SUITE.Titles.FailStoresSpend, () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const spend = store.recordSpend({ campaignId, ...BRAIN_SUITE.FailedSpend });
      const { rows } = openBrainRound(store, campaignId, [world.lize, world.gamel]);
      const [paidRow, freeRow] = rows;
      store.startBrainRoundCharacter(paidRow.id);
      store.startBrainRoundCharacter(freeRow.id);
      assert.equal(store.failBrainRoundCharacter(freeRow.id, BRAIN_SUITE.FailMessage), true);
      assert.equal(readBrainRecord(dbPath, BRAIN_SUITE.Sql.ReadRow, freeRow.id).spend_id, null);
      assert.equal(store.getLastBrainRound(campaignId).costUsd, null);
      assert.equal(store.failBrainRoundCharacter(paidRow.id, BRAIN_SUITE.FailMessage, spend.id), true);
      assert.equal(readBrainRecord(dbPath, BRAIN_SUITE.Sql.ReadRow, paidRow.id).spend_id, spend.id);
      assert.equal(store.getLastBrainRound(campaignId).costUsd, BRAIN_SUITE.FailedSpend.costUsd);
    } finally {
      store.close();
    }
  });

  it(BRAIN_SUITE.Titles.FailEmptySpend, () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const { rows } = openBrainRound(store, world.campaign.id, [world.lize]);
      const row = rows[BRAIN_SUITE.FirstRow];
      store.startBrainRoundCharacter(row.id);
      assert.throws(
        () => store.failBrainRoundCharacter(row.id, BRAIN_SUITE.FailMessage, BRAIN_SUITE.EmptySpendId),
        RangeError,
      );
      assert.equal(readBrainRecord(dbPath, BRAIN_SUITE.Sql.ReadRow, row.id).state, RoundCharacterState.Running);
    } finally {
      store.close();
    }
  });

  it(BRAIN_SUITE.Titles.ChangedKeepsSpend, () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const lizeId = world.lize.id;
      const [archivePatch] = BRAIN_SUITE.LeavingPatches;
      const expectedCost = BRAIN_SUITE.FailedSpend.costUsd;

      const starting = openBrainRound(store, campaignId, [world.lize]);
      store.updateCharacter(campaignId, lizeId, archivePatch);
      const startingRow = starting.rows[BRAIN_SUITE.FirstRow];
      assert.equal(store.startBrainRoundCharacter(startingRow.id), false);
      assertNoLongerMainWithSpend(dbPath, startingRow.id, null);
      store.updateCharacter(campaignId, lizeId, BRAIN_SUITE.ReturningPatch);
      store.endBrainRound(starting.round.id, RoundState.Done);

      const finishing = openRunningRows(store, campaignId, [world.lize]);
      const finishSpend = store.recordSpend({ campaignId, ...BRAIN_SUITE.FailedSpend });
      store.updateCharacter(campaignId, lizeId, archivePatch);
      const finishingRow = finishing.rows[BRAIN_SUITE.FirstRow];
      assert.equal(
        store.finishBrainRoundCharacter(finishingRow.id, { ...BRAIN_SUITE.Finish, spendId: finishSpend.id }),
        false,
      );
      assertNoLongerMainWithSpend(dbPath, finishingRow.id, finishSpend.id);
      assert.equal(store.getLastBrainRound(campaignId).costUsd, expectedCost);
      store.updateCharacter(campaignId, lizeId, BRAIN_SUITE.ReturningPatch);
      store.endBrainRound(finishing.round.id, RoundState.Done);

      const saving = openRunningRows(store, campaignId, [world.lize]);
      const saveSpend = store.recordSpend({ campaignId, ...BRAIN_SUITE.FailedSpend });
      store.updateCharacter(campaignId, lizeId, archivePatch);
      const savingRow = saving.rows[BRAIN_SUITE.FirstRow];
      assert.equal(
        store.saveBrainSummary(savingRow.id, { ...BRAIN_SUITE.ChangedSummary, spendId: saveSpend.id }),
        false,
      );
      assertNoLongerMainWithSpend(dbPath, savingRow.id, saveSpend.id);
      assert.equal(store.getLastBrainRound(campaignId).costUsd, expectedCost);
      store.updateCharacter(campaignId, lizeId, BRAIN_SUITE.ReturningPatch);
      store.endBrainRound(saving.round.id, RoundState.Done);

      const seeding = openRunningRows(store, campaignId, [world.lize]);
      assert.equal(
        store.saveBrainSummary(seeding.rows[BRAIN_SUITE.FirstRow].id, { ...BRAIN_SUITE.ChangedSummary, spendId: null }),
        true,
      );
      store.endBrainRound(seeding.round.id, RoundState.Done);
      const [stored] = store.loadBrainSummaries(lizeId);
      const rewriting = openRunningRows(store, campaignId, [world.lize]);
      const rewriteSpend = store.recordSpend({ campaignId, ...BRAIN_SUITE.FailedSpend });
      store.updateCharacter(campaignId, lizeId, archivePatch);
      const rewritingRow = rewriting.rows[BRAIN_SUITE.FirstRow];
      assert.equal(
        store.rewriteBrainSummary(rewritingRow.id, stored.id, { ...BRAIN_SUITE.ChangedRewrite, spendId: rewriteSpend.id }),
        false,
      );
      assertNoLongerMainWithSpend(dbPath, rewritingRow.id, rewriteSpend.id);
      assert.equal(store.getLastBrainRound(campaignId).costUsd, expectedCost);
    } finally {
      store.close();
    }
  });

  it('stores one pending proposal of each action with its columns as given, for her campaign, row and character', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const lizeId = world.lize.id;
      const wantEntry = store.createCardEntry(campaignId, lizeId, buildEntryPayload(EntryKind.Want, ENTRY_SUITE.FirstText));
      const likeEntry = store.createCardEntry(campaignId, lizeId, buildEntryPayload(EntryKind.Like, ENTRY_SUITE.FirstText));
      const proposals = [
        {
          action: ProposalAction.Add,
          entryId: null,
          kind: EntryKind.Knowledge,
          aboutName: ENTRY_SUITE.GamelName,
          field: null,
          text: ENTRY_SUITE.SecondText,
        },
        {
          action: ProposalAction.Replace,
          entryId: wantEntry.id,
          kind: EntryKind.Want,
          aboutName: null,
          field: null,
          text: ENTRY_SUITE.EditedText,
        },
        {
          action: ProposalAction.Retire,
          entryId: likeEntry.id,
          kind: EntryKind.Like,
          aboutName: null,
          field: null,
          text: null,
        },
        {
          action: ProposalAction.Field,
          entryId: null,
          kind: null,
          aboutName: null,
          field: CharacterCard.Field.Hair,
          text: BRAIN_SUITE.FieldText,
        },
      ];
      const { rows } = openBrainRound(store, campaignId, [world.frost, world.lize]);
      const lizeRow = rows[1];
      store.startBrainRoundCharacter(lizeRow.id);
      assert.equal(store.finishBrainRoundCharacter(lizeRow.id, { ...BRAIN_SUITE.Finish, proposals }), true);

      const stored = runRawStatement(dbPath, BRAIN_SUITE.Sql.ReadProposals, lizeRow.id).map((row) => ({ ...row }));
      assert.equal(stored.length, proposals.length);
      stored.forEach(({ createdAt, ...columns }, index) => {
        assertTimestamp(createdAt);
        assert.deepEqual(columns, {
          ...proposals[index],
          campaignId,
          roundCharacterId: lizeRow.id,
          characterId: lizeId,
          state: ProposalState.Pending,
          decidedAt: null,
        });
      });
    } finally {
      store.close();
    }
  });

  it('leaves the rows on a done end, interrupts the open rows on an interrupted end and refuses another state', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const mira = addEntryCharacter(store, campaignId, ENTRY_SUITE.MiraSlug, ENTRY_SUITE.MiraName);
      const cast = [world.lize, world.frost, world.gamel, mira];
      /**
       * @param {{id: string}} row
       * @returns {Record<string, unknown>}
       * @throws {Error}
       */
      const readRow = (row) => readBrainRecord(dbPath, BRAIN_SUITE.Sql.ReadRow, row.id);

      const finished = seedMixedRound(store, campaignId, cast);
      const finishedRows = [finished.queued, finished.running, finished.done, finished.failed];
      const beforeDone = finishedRows.map(readRow);
      store.endBrainRound(finished.round.id, RoundState.Done);
      const doneRound = readBrainRecord(dbPath, BRAIN_SUITE.Sql.ReadRound, finished.round.id);
      assert.equal(doneRound.state, RoundState.Done);
      assertTimestamp(doneRound.finished_at);
      assert.deepEqual(finishedRows.map(readRow), beforeDone);

      const stopped = seedMixedRound(store, campaignId, cast);
      assertRefused(
        () => store.endBrainRound(stopped.round.id, RoundState.Running),
        RangeError,
        BRAIN_SUITE.Messages.BadEndState,
      );
      assert.equal(readBrainRecord(dbPath, BRAIN_SUITE.Sql.ReadRound, stopped.round.id).state, RoundState.Running);
      const closedRows = [stopped.done, stopped.failed];
      const beforeInterrupt = closedRows.map(readRow);
      store.endBrainRound(stopped.round.id, RoundState.Interrupted);
      const interruptedRound = readBrainRecord(dbPath, BRAIN_SUITE.Sql.ReadRound, stopped.round.id);
      assert.equal(interruptedRound.state, RoundState.Interrupted);
      assertTimestamp(interruptedRound.finished_at);
      for (const openRow of [stopped.queued, stopped.running]) {
        const interrupted = readRow(openRow);
        assert.equal(interrupted.state, RoundCharacterState.Interrupted);
        assert.equal(interrupted.message, null);
        assertTimestamp(interrupted.finished_at);
      }
      assert.deepEqual(closedRows.map(readRow), beforeInterrupt);
    } finally {
      store.close();
    }
  });

  it('interrupts every running round and its open rows at app start and leaves a finished round alone', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const mira = addEntryCharacter(store, campaignId, ENTRY_SUITE.MiraSlug, ENTRY_SUITE.MiraName);
      const cast = [world.lize, world.frost, world.gamel, mira];
      const otherCampaign = store.createCampaign({ title: ENTRY_SUITE.OtherCampaignTitle });
      const otherLize = addEntryCharacter(store, otherCampaign.id, ENTRY_SUITE.LizeSlug, ENTRY_SUITE.LizeName);
      const otherFrost = addEntryCharacter(store, otherCampaign.id, ENTRY_SUITE.FrostSlug, ENTRY_SUITE.FrostName);
      /**
       * @param {{id: string}} row
       * @returns {Record<string, unknown>}
       * @throws {Error}
       */
      const readRow = (row) => readBrainRecord(dbPath, BRAIN_SUITE.Sql.ReadRow, row.id);
      /**
       * @param {{id: string}} round
       * @returns {Record<string, unknown>}
       * @throws {Error}
       */
      const readRound = (round) => readBrainRecord(dbPath, BRAIN_SUITE.Sql.ReadRound, round.id);

      const finished = seedMixedRound(store, campaignId, cast);
      store.endBrainRound(finished.round.id, RoundState.Done);
      const running = seedMixedRound(store, campaignId, cast);
      const other = openBrainRound(store, otherCampaign.id, [otherLize, otherFrost]);
      store.startBrainRoundCharacter(other.rows[1].id);
      const untouchedRows = [
        finished.queued,
        finished.running,
        finished.done,
        finished.failed,
        running.done,
        running.failed,
      ];
      const finishedRoundBefore = readRound(finished.round);
      const untouchedBefore = untouchedRows.map(readRow);

      assert.equal(store.interruptOpenBrainRounds(), 2);
      for (const round of [running.round, other.round]) {
        const interruptedRound = readRound(round);
        assert.equal(interruptedRound.state, RoundState.Interrupted);
        assertTimestamp(interruptedRound.finished_at);
      }
      for (const openRow of [running.queued, running.running, ...other.rows]) {
        const interrupted = readRow(openRow);
        assert.equal(interrupted.state, RoundCharacterState.Interrupted);
        assert.equal(interrupted.message, BRAIN_SUITE.Messages.AppStopped);
        assertTimestamp(interrupted.finished_at);
      }
      assert.deepEqual(readRound(finished.round), finishedRoundBefore);
      assert.deepEqual(untouchedRows.map(readRow), untouchedBefore);

      const sequenceBefore = store.getLocalChangeSeq();
      assert.equal(store.interruptOpenBrainRounds(), 0);
      assert.equal(store.getLocalChangeSeq(), sequenceBefore);
    } finally {
      store.close();
    }
  });

  it('removes her rows, proposals and read point with the character, and everything of the campaign with it', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const lizeId = world.lize.id;
      const frostId = world.frost.id;
      const otherCampaign = store.createCampaign({ title: ENTRY_SUITE.OtherCampaignTitle });
      const otherLize = addEntryCharacter(store, otherCampaign.id, ENTRY_SUITE.LizeSlug, ENTRY_SUITE.LizeName);
      const { round, rows } = openBrainRound(store, campaignId, [world.lize, world.frost]);
      finishBrainRows(store, rows);
      const other = openBrainRound(store, otherCampaign.id, [otherLize]);
      finishBrainRows(store, other.rows);
      const characterCounts = [
        BRAIN_SUITE.Sql.CountRowsByCharacter,
        BRAIN_SUITE.Sql.CountProposalsByCharacter,
        BRAIN_SUITE.Sql.CountReadsByCharacter,
      ];
      const campaignCounts = [
        BRAIN_SUITE.Sql.CountRoundsByCampaign,
        BRAIN_SUITE.Sql.CountProposalsByCampaign,
        BRAIN_SUITE.Sql.CountReadsByCampaign,
      ];

      for (const statement of characterCounts) {
        assert.equal(countRawRows(dbPath, statement, lizeId), 1);
      }
      assert.equal(store.deleteCharacter(campaignId, lizeId), true);
      for (const statement of characterCounts) {
        assert.equal(countRawRows(dbPath, statement, lizeId), 0);
        assert.equal(countRawRows(dbPath, statement, frostId), 1);
      }

      for (const statement of campaignCounts) {
        assert.equal(countRawRows(dbPath, statement, campaignId), 1);
      }
      assert.equal(countRawRows(dbPath, BRAIN_SUITE.Sql.CountRowsByRound, round.id), 1);
      assert.equal(store.deleteCampaign(campaignId), true);
      for (const statement of campaignCounts) {
        assert.equal(countRawRows(dbPath, statement, campaignId), 0);
        assert.equal(countRawRows(dbPath, statement, otherCampaign.id), 1);
      }
      assert.equal(countRawRows(dbPath, BRAIN_SUITE.Sql.CountRowsByRound, round.id), 0);
      assert.equal(countRawRows(dbPath, BRAIN_SUITE.Sql.CountRowsByRound, other.round.id), 1);
    } finally {
      store.close();
    }
  });

  it('moves the change sequence once on each successful write', () => {
    const { store } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      let sequence = store.getLocalChangeSeq();
      /**
       * @returns {void}
       * @throws {Error}
       */
      const expectBump = () => {
        sequence += 1;
        assert.equal(store.getLocalChangeSeq(), sequence);
      };

      const { round, rows } = openBrainRound(store, campaignId, [world.lize, world.frost]);
      expectBump();
      const [finishingRow, failingRow] = rows;
      store.startBrainRoundCharacter(finishingRow.id);
      expectBump();
      store.startBrainRoundCharacter(failingRow.id);
      expectBump();
      store.failBrainRoundCharacter(failingRow.id, BRAIN_SUITE.FailMessage);
      expectBump();
      store.finishBrainRoundCharacter(finishingRow.id, BRAIN_SUITE.Finish);
      expectBump();
      store.endBrainRound(round.id, RoundState.Done);
      expectBump();
      openBrainRound(store, campaignId, [world.lize]);
      expectBump();
      assert.equal(store.interruptOpenBrainRounds(), 1);
      expectBump();
    } finally {
      store.close();
    }
  });

  it('adds the two new tables to a database file that lacks them, and a round runs on it', () => {
    const { store, dbPath } = openEntryStore();
    let world;
    try {
      world = seedEntryWorld(store);
    } finally {
      store.close();
    }
    runRawStatement(dbPath, BRAIN_SUITE.Sql.DropProposals);
    runRawStatement(dbPath, BRAIN_SUITE.Sql.DropReads);

    const reopened = new SqliteStore(dbPath);
    try {
      const { rows } = openBrainRound(reopened, world.campaign.id, [world.lize]);
      assert.equal(reopened.startBrainRoundCharacter(rows[0].id), true);
      assert.equal(reopened.finishBrainRoundCharacter(rows[0].id, {
        ...BRAIN_SUITE.Finish,
        proposals: [BRAIN_SUITE.AddProposal],
      }), true);
      assert.equal(countRawRows(dbPath, BRAIN_SUITE.Sql.CountProposalsByRow, rows[0].id), 1);
      assert.equal(reopened.getBrainReadSeq(world.lize.id), BRAIN_SUITE.ToSeq);
    } finally {
      reopened.close();
    }
  });
});

const SUMMARY_SUITE = Object.freeze({
  ScribeModel: 'vendor/scribe-model',
  PageLimit: 2,
  ClashingText: 'Lize argued with the harbor master about the toll.',
  StretchText: 'Lize watched the ferry leave without her.',
  SpeechExample: 'Keep your voice down near the docks.',
  Summaries: Object.freeze({
    Oldest: Object.freeze({
      fromSeq: 101,
      toSeq: 140,
      turnCount: 33,
      text: 'Lize found the map under the floorboards.',
    }),
    Middle: Object.freeze({
      fromSeq: 141,
      toSeq: 190,
      turnCount: 44,
      text: 'Lize sold the map to a stranger in grey.',
    }),
    Newest: Object.freeze({
      fromSeq: 191,
      toSeq: 230,
      turnCount: 27,
      text: 'Lize promised Frost she would buy the map back.',
    }),
  }),
  Rewrite: Object.freeze({ turnCount: 31, text: 'Lize found the map and showed it to Gamel.' }),
  RoundProposals: Object.freeze([
    BRAIN_SUITE.AddProposal,
    Object.freeze({
      action: ProposalAction.Field,
      entryId: null,
      kind: null,
      aboutName: null,
      field: CharacterCard.Field.Hair,
      text: BRAIN_SUITE.FieldText,
    }),
  ]),
  Prices: Object.freeze({
    OlderSummary: 1.5,
    OlderRound: 3,
    LizeSummary: 0.25,
    LizeRound: 0.5,
    FrostSummary: 0.125,
  }),
  DuplicateRefusal: /UNIQUE constraint failed: brain_summaries\.character_id, brain_summaries\.from_seq/,
  Reasons: Object.freeze({
    unknownPrefix: 'Unknown CoverageReason: ',
    cases: Object.freeze([
      Object.freeze({ stored: 'nothing_new', label: 'nothing new' }),
      Object.freeze({ stored: 'proposals_waiting', label: 'proposals waiting' }),
    ]),
  }),
  Sql: Object.freeze({
    ReadSummary: 'SELECT * FROM brain_summaries WHERE id = ?',
    ReadAllSummaries: 'SELECT * FROM brain_summaries ORDER BY id',
    MarkStale: 'UPDATE brain_summaries SET stale = ? WHERE id = ?',
    DecideProposals: 'UPDATE brain_proposals SET state = ? WHERE character_id = ?',
    CountSummariesByCharacter: 'SELECT COUNT(*) AS total FROM brain_summaries WHERE character_id = ?',
    CountSummariesByCampaign: 'SELECT COUNT(*) AS total FROM brain_summaries WHERE campaign_id = ?',
  }),
});

/**
 * @param {SqliteStore} store
 * @param {string} campaignId
 * @param {ReadonlyArray<{id: string}>} characters
 * @param {number} [toSeq]
 * @param {number} [fromSeq]
 * @returns {{round: object, rows: Array<object>}}
 * @throws {Error}
 */
function openRunningRows(store, campaignId, characters, toSeq = BRAIN_SUITE.ToSeq, fromSeq = BRAIN_SUITE.FromSeq) {
  const opened = openBrainRound(store, campaignId, characters, toSeq, fromSeq);
  for (const row of opened.rows) {
    store.startBrainRoundCharacter(row.id);
  }
  return opened;
}

/**
 * @param {SqliteStore} store
 * @param {string} rowId
 * @param {ReadonlyArray<{fromSeq: number, toSeq: number, turnCount: number, text: string}>} summaries
 * @returns {void}
 * @throws {Error}
 */
function saveSummaries(store, rowId, summaries) {
  for (const summary of summaries) {
    assert.equal(store.saveBrainSummary(rowId, { ...summary, spendId: null }), true);
  }
}

/**
 * @param {SqliteStore} store
 * @param {string} campaignId
 * @param {number | null} costUsd
 * @returns {{id: string}}
 * @throws {Error}
 */
function recordScribeSpend(store, campaignId, costUsd) {
  return store.recordSpend({ campaignId, stage: SpendStage.Scribe, model: SUMMARY_SUITE.ScribeModel, costUsd });
}

/**
 * @param {SqliteStore} store
 * @param {string} campaignId
 * @param {string} characterId
 * @returns {object | undefined}
 * @throws {Error}
 */
function findCoverage(store, campaignId, characterId) {
  return store.loadBrainCoverage(campaignId).find((item) => item.characterId === characterId);
}

/**
 * @param {string} dbPath
 * @returns {Array<Record<string, unknown>>}
 * @throws {Error}
 */
function readAllSummaries(dbPath) {
  return runRawStatement(dbPath, SUMMARY_SUITE.Sql.ReadAllSummaries).map((row) => ({ ...row }));
}

/**
 * @param {ReadonlyArray<{seq: number}>} turns
 * @returns {{fromSeq: number, toSeq: number, turnCount: number, text: string, spendId: null}}
 * @throws {TypeError}
 */
function buildStretch(turns) {
  return {
    fromSeq: turns[0].seq,
    toSeq: turns[turns.length - 1].seq,
    turnCount: turns.length,
    text: SUMMARY_SUITE.StretchText,
    spendId: null,
  };
}

describe('SqliteStore brain rounds: summaries, coverage and the last round', () => {
  it('lists the coverage reasons in order, labels each and refuses an unknown one', () => {
    const { unknownPrefix, cases } = SUMMARY_SUITE.Reasons;
    assert.deepEqual([...CoverageReason.AllValues], cases.map((expectedCase) => expectedCase.stored));
    assert.deepEqual([CoverageReason.NothingNew, CoverageReason.ProposalsWaiting], [...CoverageReason.AllValues]);
    for (const expectedCase of cases) {
      assert.equal(CoverageReason.label(expectedCase.stored), expectedCase.label);
    }
    assertRefused(
      () => CoverageReason.label(BRAIN_SUITE.UnknownEnumValue),
      RangeError,
      `${unknownPrefix}${BRAIN_SUITE.UnknownEnumValue}`,
    );
  });

  it('stores a summary from a running row for her, loads hers by first turn and refuses a second for that first turn', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const lizeId = world.lize.id;
      const frostId = world.frost.id;
      const { Oldest, Newest } = SUMMARY_SUITE.Summaries;
      const spend = recordScribeSpend(store, campaignId, null);
      const { rows } = openRunningRows(store, campaignId, [world.lize, world.frost]);
      const [lizeRow, frostRow] = rows;
      saveSummaries(store, lizeRow.id, [Newest]);
      assert.equal(store.saveBrainSummary(lizeRow.id, { ...Oldest, spendId: spend.id }), true);
      saveSummaries(store, frostRow.id, [Oldest]);

      const summaries = store.loadBrainSummaries(lizeId);
      assert.equal(Object.isFrozen(summaries), true);
      assert.deepEqual(summaries.map((summary) => summary.fromSeq), [Oldest.fromSeq, Newest.fromSeq]);
      assert.deepEqual(summaries.map((summary) => summary.characterId), [lizeId, lizeId]);
      const [saved] = summaries;
      assertTimestamp(saved.createdAt);
      assert.deepEqual(saved, {
        id: saved.id,
        characterId: lizeId,
        ...Oldest,
        sceneNumber: null,
        stale: false,
        createdAt: saved.createdAt,
        updatedAt: saved.createdAt,
      });
      const stored = readBrainRecord(dbPath, SUMMARY_SUITE.Sql.ReadSummary, saved.id);
      assert.deepEqual(
        {
          campaignId: stored.campaign_id,
          characterId: stored.character_id,
          stale: stored.stale,
          roundCharacterId: stored.round_character_id,
          spendId: stored.spend_id,
        },
        {
          campaignId,
          characterId: lizeId,
          stale: BRAIN_SUITE.StoredFlag.No,
          roundCharacterId: lizeRow.id,
          spendId: spend.id,
        },
      );
      assert.deepEqual(store.loadBrainSummaries(frostId).map((summary) => summary.characterId), [frostId]);

      const snapshot = readAllSummaries(dbPath);
      const sequenceBefore = store.getLocalChangeSeq();
      assert.throws(
        () => store.saveBrainSummary(lizeRow.id, { ...Oldest, text: SUMMARY_SUITE.ClashingText, spendId: null }),
        SUMMARY_SUITE.DuplicateRefusal,
      );
      assert.deepEqual(readAllSummaries(dbPath), snapshot);
      assert.equal(store.getLocalChangeSeq(), sequenceBefore);
    } finally {
      store.close();
    }
  });

  it('lists her summaries newest first in pages, answers null outside her campaign and refuses a cursor of another character', () => {
    const { store } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const lizeId = world.lize.id;
      const { Oldest, Middle, Newest } = SUMMARY_SUITE.Summaries;
      const otherCampaign = store.createCampaign({ title: ENTRY_SUITE.OtherCampaignTitle });
      const lizeSummaries = [Middle, Newest, Oldest];
      const { rows } = openRunningRows(store, campaignId, [world.lize, world.frost]);
      const [lizeRow, frostRow] = rows;
      saveSummaries(store, lizeRow.id, lizeSummaries);
      saveSummaries(store, frostRow.id, [Oldest, Middle, Newest]);
      const pageOptions = { limit: SUMMARY_SUITE.PageLimit };

      const first = store.listBrainSummaries(campaignId, lizeId, pageOptions);
      const last = store.listBrainSummaries(campaignId, lizeId, { ...pageOptions, after: first.nextCursor });
      assert.deepEqual(first.items.map((summary) => summary.fromSeq), [Newest.fromSeq, Middle.fromSeq]);
      assert.notEqual(first.nextCursor, null);
      assert.deepEqual(last.items.map((summary) => summary.fromSeq), [Oldest.fromSeq]);
      assert.equal(last.nextCursor, null);
      for (const page of [first, last]) {
        assert.equal(page.total, lizeSummaries.length);
      }
      assert.deepEqual([...first.items, ...last.items], [...store.loadBrainSummaries(lizeId)].reverse());

      assert.equal(store.listBrainSummaries(otherCampaign.id, lizeId), null);
      const frostPage = store.listBrainSummaries(campaignId, world.frost.id, pageOptions);
      assertRefused(
        () => store.listBrainSummaries(campaignId, lizeId, { ...pageOptions, after: frostPage.nextCursor }),
        RangeError,
        ENTRY_SUITE.Messages.BadCursor,
      );
    } finally {
      store.close();
    }
  });

  it('refuses save and rewrite from a row that is not running and fails her row once she has left the main cast', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const lizeId = world.lize.id;
      const { Oldest, Middle } = SUMMARY_SUITE.Summaries;
      const middle = { ...Middle, spendId: null };
      const rewrite = { ...SUMMARY_SUITE.Rewrite, spendId: null };
      const mira = addEntryCharacter(store, campaignId, ENTRY_SUITE.MiraSlug, ENTRY_SUITE.MiraName);
      const cast = [world.lize, world.frost, world.gamel, mira];
      const stopped = openRunningRows(store, campaignId, cast);
      for (const row of stopped.rows) {
        saveSummaries(store, row.id, [Oldest]);
      }
      store.endBrainRound(stopped.round.id, RoundState.Interrupted);
      const mixed = seedMixedRound(store, campaignId, cast);
      const summaryIds = new Map(cast.map((character) => [
        character.id,
        store.loadBrainSummaries(character.id)[0].id,
      ]));

      const snapshot = readAllSummaries(dbPath);
      const sequenceBefore = store.getLocalChangeSeq();
      for (const row of [...stopped.rows, mixed.queued, mixed.done, mixed.failed]) {
        assert.equal(store.saveBrainSummary(row.id, middle), false);
        assert.equal(store.rewriteBrainSummary(row.id, summaryIds.get(row.characterId), rewrite), false);
      }
      assert.deepEqual(readAllSummaries(dbPath), snapshot);
      assert.equal(store.getLocalChangeSeq(), sequenceBefore);
      store.endBrainRound(mixed.round.id, RoundState.Done);

      const [archivePatch] = BRAIN_SUITE.LeavingPatches;
      const saving = openRunningRows(store, campaignId, [world.lize]);
      store.updateCharacter(campaignId, lizeId, archivePatch);
      assert.equal(store.saveBrainSummary(saving.rows[0].id, middle), false);
      assertNoLongerMain(dbPath, saving.rows[0].id);
      store.updateCharacter(campaignId, lizeId, BRAIN_SUITE.ReturningPatch);
      store.endBrainRound(saving.round.id, RoundState.Done);

      const rewriting = openRunningRows(store, campaignId, [world.lize]);
      store.updateCharacter(campaignId, lizeId, archivePatch);
      assert.equal(store.rewriteBrainSummary(rewriting.rows[0].id, summaryIds.get(lizeId), rewrite), false);
      assertNoLongerMain(dbPath, rewriting.rows[0].id);
      assert.deepEqual(readAllSummaries(dbPath), snapshot);
    } finally {
      store.close();
    }
  });

  it('rewrites an out-of-date summary for the rewriting row, keeps its range, and refuses an unknown or foreign summary', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const lizeId = world.lize.id;
      const { Oldest } = SUMMARY_SUITE.Summaries;
      const rewrite = SUMMARY_SUITE.Rewrite;
      const firstSpend = recordScribeSpend(store, campaignId, null);
      const writing = openRunningRows(store, campaignId, [world.lize, world.frost]);
      const [lizeWriter, frostWriter] = writing.rows;
      assert.equal(store.saveBrainSummary(lizeWriter.id, { ...Oldest, spendId: firstSpend.id }), true);
      saveSummaries(store, frostWriter.id, [Oldest]);
      store.endBrainRound(writing.round.id, RoundState.Done);
      const [original] = store.loadBrainSummaries(lizeId);
      const [frostSummary] = store.loadBrainSummaries(world.frost.id);
      runRawStatement(dbPath, SUMMARY_SUITE.Sql.MarkStale, BRAIN_SUITE.StoredFlag.Yes, original.id);
      assert.equal(store.loadBrainSummaries(lizeId)[0].stale, true);

      const rewriter = openRunningRows(store, campaignId, [world.lize]).rows[0];
      const secondSpend = recordScribeSpend(store, campaignId, null);
      assert.equal(store.rewriteBrainSummary(rewriter.id, original.id, { ...rewrite, spendId: secondSpend.id }), true);
      const [rewritten] = store.loadBrainSummaries(lizeId);
      assertTimestamp(rewritten.updatedAt);
      assert.ok(rewritten.updatedAt >= original.updatedAt);
      assert.deepEqual(rewritten, { ...original, ...rewrite, stale: false, updatedAt: rewritten.updatedAt });
      const stored = readBrainRecord(dbPath, SUMMARY_SUITE.Sql.ReadSummary, original.id);
      assert.deepEqual(
        { stale: stored.stale, roundCharacterId: stored.round_character_id, spendId: stored.spend_id },
        { stale: BRAIN_SUITE.StoredFlag.No, roundCharacterId: rewriter.id, spendId: secondSpend.id },
      );

      const snapshot = readAllSummaries(dbPath);
      const sequenceBefore = store.getLocalChangeSeq();
      const refused = { ...rewrite, spendId: null };
      assert.equal(store.rewriteBrainSummary(rewriter.id, ENTRY_SUITE.UnknownId, refused), false);
      assert.equal(store.rewriteBrainSummary(rewriter.id, frostSummary.id, refused), false);
      assert.deepEqual(readAllSummaries(dbPath), snapshot);
      assert.equal(store.getLocalChangeSeq(), sequenceBefore);
    } finally {
      store.close();
    }
  });

  it('deletes a summary and moves the change sequence, and changes nothing for an unknown id', () => {
    const { store } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const lizeId = world.lize.id;
      const { Oldest, Middle } = SUMMARY_SUITE.Summaries;
      const { rows } = openRunningRows(store, world.campaign.id, [world.lize]);
      saveSummaries(store, rows[0].id, [Oldest, Middle]);
      const [gone, kept] = store.loadBrainSummaries(lizeId);
      const sequenceBefore = store.getLocalChangeSeq();

      store.deleteBrainSummary(gone.id);
      assert.deepEqual(store.loadBrainSummaries(lizeId), [kept]);
      assert.equal(store.getLocalChangeSeq(), sequenceBefore + 1);

      store.deleteBrainSummary(ENTRY_SUITE.UnknownId);
      assert.deepEqual(store.loadBrainSummaries(lizeId), [kept]);
      assert.equal(store.getLocalChangeSeq(), sequenceBefore + 1);
    } finally {
      store.close();
    }
  });

  it('lists exactly the main cast in play by name, in pages, and nothing for an unknown campaign', () => {
    const { store } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const [archivePatch, recurringPatch] = BRAIN_SUITE.LeavingPatches;
      const mira = addEntryCharacter(store, campaignId, ENTRY_SUITE.MiraSlug, ENTRY_SUITE.MiraName);
      addEntryCharacter(store, campaignId, ENTRY_SUITE.GhostSlug, ENTRY_SUITE.GhostName, archivePatch);
      addEntryCharacter(store, campaignId, ENTRY_SUITE.TwinOneSlug, ENTRY_SUITE.TwinOneName, recurringPatch);
      const castIds = [world.frost.id, world.gamel.id, world.lize.id, mira.id];

      const coverage = store.loadBrainCoverage(campaignId);
      assert.equal(Object.isFrozen(coverage), true);
      assert.deepEqual(coverage.map((item) => item.characterId), castIds);

      const pageOptions = { limit: SUMMARY_SUITE.PageLimit };
      const first = store.listBrainCharacters(campaignId, pageOptions);
      const last = store.listBrainCharacters(campaignId, { ...pageOptions, after: first.nextCursor });
      assert.deepEqual(first.items, coverage.slice(0, SUMMARY_SUITE.PageLimit));
      assert.notEqual(first.nextCursor, null);
      assert.deepEqual(last.items, coverage.slice(SUMMARY_SUITE.PageLimit));
      assert.equal(last.nextCursor, null);
      for (const page of [first, last]) {
        assert.equal(page.total, castIds.length);
      }
      assert.equal(store.listBrainCharacters(ENTRY_SUITE.UnknownId), null);
    } finally {
      store.close();
    }
  });

  it('follows her through play: first round, proposals waiting, decided, nothing new, out of date, stored ahead', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const lizeId = world.lize.id;
      const frostId = world.frost.id;
      /**
       * @returns {object | undefined}
       * @throws {Error}
       */
      const readLize = () => findCoverage(store, campaignId, lizeId);
      /**
       * @param {number} count
       * @returns {Array<{id: string, seq: number, role: string}>}
       * @throws {Error}
       */
      const importSeen = (count) => store.importTurns(campaignId, Array.from(
        { length: count },
        () => buildWitnessTurn(world.frost, [[lizeId]]),
      ));

      const opening = store.importTurns(campaignId, [
        buildWitnessTurn(world.frost, [[lizeId]]),
        buildWitnessTurn(world.frost, [[frostId]]),
        buildWitnessTurn(world.frost, [[frostId], [lizeId]]),
      ]);
      const unread = readLize();
      assert.deepEqual(unread, {
        characterId: lizeId,
        name: ENTRY_SUITE.LizeName,
        slug: ENTRY_SUITE.LizeSlug,
        readSeq: BRAIN_SUITE.NoReadPoint,
        firstRound: true,
        newTurns: 2,
        storedSummaries: 0,
        staleSummaries: 0,
        summaryCount: 0,
        pendingProposals: 0,
        draft: true,
        covered: true,
        reason: null,
        lastRow: null,
      });
      const gamel = findCoverage(store, campaignId, world.gamel.id);
      assert.deepEqual(
        { newTurns: gamel.newTurns, covered: gamel.covered, reason: gamel.reason, firstRound: gamel.firstRound },
        { newTurns: 0, covered: false, reason: CoverageReason.NothingNew, firstRound: true },
      );

      const first = openRunningRows(store, campaignId, [world.lize], opening[opening.length - 1].seq);
      store.finishBrainRoundCharacter(first.rows[0].id, {
        ...BRAIN_SUITE.Finish,
        proposals: SUMMARY_SUITE.RoundProposals,
      });
      store.endBrainRound(first.round.id, RoundState.Done);
      const waiting = readLize();
      assert.deepEqual(waiting, {
        ...unread,
        readSeq: first.round.toSeq,
        firstRound: false,
        newTurns: 0,
        pendingProposals: SUMMARY_SUITE.RoundProposals.length,
        covered: false,
        reason: CoverageReason.ProposalsWaiting,
        lastRow: waiting.lastRow,
      });

      const later = importSeen(2);
      const stillWaiting = readLize();
      assert.deepEqual(stillWaiting, { ...waiting, newTurns: later.length });

      runRawStatement(dbPath, SUMMARY_SUITE.Sql.DecideProposals, ProposalState.Accepted, lizeId);
      const decided = readLize();
      assert.deepEqual(decided, { ...stillWaiting, pendingProposals: 0, covered: true, reason: null });

      const second = openRunningRows(store, campaignId, [world.lize], later[later.length - 1].seq, decided.readSeq);
      assert.equal(store.saveBrainSummary(second.rows[0].id, buildStretch(later)), true);
      store.finishBrainRoundCharacter(second.rows[0].id, BRAIN_SUITE.Finish);
      store.endBrainRound(second.round.id, RoundState.Done);
      const quiet = readLize();
      assert.deepEqual(quiet, {
        ...decided,
        readSeq: second.round.toSeq,
        newTurns: 0,
        summaryCount: 1,
        covered: false,
        reason: CoverageReason.NothingNew,
        lastRow: quiet.lastRow,
      });
      assert.equal(quiet.storedSummaries, 0);
      assert.equal(quiet.summaryCount, store.loadBrainSummaries(lizeId).length);

      const [behind] = store.loadBrainSummaries(lizeId);
      runRawStatement(dbPath, SUMMARY_SUITE.Sql.MarkStale, BRAIN_SUITE.StoredFlag.Yes, behind.id);
      const outOfDate = readLize();
      assert.deepEqual(outOfDate, { ...quiet, staleSummaries: 1, covered: true, reason: null });

      const newer = importSeen(2);
      const third = openRunningRows(store, campaignId, [world.lize], newer[newer.length - 1].seq);
      assert.equal(store.saveBrainSummary(third.rows[0].id, buildStretch(newer)), true);
      const ahead = readLize();
      assert.equal(store.loadBrainSummaries(lizeId).length, 2);
      assert.deepEqual(ahead, {
        ...outOfDate,
        newTurns: newer.length,
        storedSummaries: 1,
        summaryCount: 2,
        lastRow: ahead.lastRow,
      });
    } finally {
      store.close();
    }
  });

  it('counts only her own summaries in her summaryCount when another character has summaries too', () => {
    const { store } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const { Oldest, Middle, Newest } = SUMMARY_SUITE.Summaries;
      const lizeSummaries = [Oldest];
      const frostSummaries = [Oldest, Middle, Newest];
      const { rows } = openRunningRows(store, campaignId, [world.lize, world.frost]);
      const [lizeRow, frostRow] = rows;
      saveSummaries(store, lizeRow.id, lizeSummaries);
      saveSummaries(store, frostRow.id, frostSummaries);

      const lize = findCoverage(store, campaignId, world.lize.id);
      const frost = findCoverage(store, campaignId, world.frost.id);
      assert.equal(lize.summaryCount, lizeSummaries.length);
      assert.equal(frost.summaryCount, frostSummaries.length);
      assert.equal(lize.summaryCount, store.loadBrainSummaries(world.lize.id).length);
      assert.equal(frost.summaryCount, store.loadBrainSummaries(world.frost.id).length);
    } finally {
      store.close();
    }
  });

  it('asks for a draft only for an entirely empty card that has no finished draft row', () => {
    const { store } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const lizeId = world.lize.id;
      const frostId = world.frost.id;
      /**
       * @param {string} characterId
       * @returns {boolean}
       * @throws {Error}
       */
      const readDraft = (characterId) => findCoverage(store, campaignId, characterId).draft;

      assert.equal(readDraft(lizeId), true);
      for (const field of CharacterCard.TextFields) {
        store.updateCharacter(campaignId, frostId, { card: { [field]: BRAIN_SUITE.FieldText } });
        assert.equal(readDraft(frostId), false);
        store.updateCharacter(campaignId, frostId, { card: { [field]: ENTRY_SUITE.EmptyText } });
      }
      assert.equal(readDraft(frostId), true);
      store.updateCharacter(campaignId, frostId, { card: { speechExamples: [SUMMARY_SUITE.SpeechExample] } });
      assert.equal(readDraft(frostId), false);

      const { rows } = store.createBrainRound(campaignId, {
        model: BRAIN_SUITE.Model,
        toSeq: BRAIN_SUITE.ToSeq,
        characters: [{ characterId: lizeId, fromSeq: BRAIN_SUITE.FromSeq, draft: true }],
      });
      store.startBrainRoundCharacter(rows[0].id);
      assert.equal(readDraft(lizeId), true);
      store.finishBrainRoundCharacter(rows[0].id, BRAIN_SUITE.Finish);
      assert.equal(readDraft(lizeId), false);
    } finally {
      store.close();
    }
  });

  it('shows her row of the newest round with its outcome, and none once a newer round ran without her', () => {
    const { store } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const finish = BRAIN_SUITE.Finish;
      /**
       * @param {{id: string}} character
       * @returns {object | null}
       * @throws {Error}
       */
      const readLastRow = (character) => findCoverage(store, campaignId, character.id).lastRow;

      assert.equal(readLastRow(world.lize), null);
      const first = openRunningRows(store, campaignId, [world.lize, world.frost]);
      const [lizeRow, frostRow] = first.rows;
      store.finishBrainRoundCharacter(lizeRow.id, { ...finish, proposals: SUMMARY_SUITE.RoundProposals });
      store.failBrainRoundCharacter(frostRow.id, BRAIN_SUITE.FailMessage);
      store.endBrainRound(first.round.id, RoundState.Done);
      assert.deepEqual(readLastRow(world.lize), {
        id: lizeRow.id,
        roundId: first.round.id,
        state: RoundCharacterState.Done,
        message: null,
        proposals: SUMMARY_SUITE.RoundProposals.length,
        readTurns: finish.readTurns,
        summarisedTurns: finish.summarisedTurns,
        skippedTurns: finish.skippedTurns,
        droppedTags: finish.droppedTags,
        truncated: finish.truncated,
      });
      assert.deepEqual(readLastRow(world.frost), {
        id: frostRow.id,
        roundId: first.round.id,
        state: RoundCharacterState.Failed,
        message: BRAIN_SUITE.FailMessage,
        proposals: 0,
        readTurns: 0,
        summarisedTurns: 0,
        skippedTurns: 0,
        droppedTags: 0,
        truncated: false,
      });

      const newer = openBrainRound(store, campaignId, [world.gamel]);
      finishBrainRows(store, newer.rows);
      store.endBrainRound(newer.round.id, RoundState.Done);
      assert.equal(readLastRow(world.lize), null);
      assert.equal(readLastRow(world.frost), null);
      assert.equal(readLastRow(world.gamel).id, newer.rows[0].id);
    } finally {
      store.close();
    }
  });

  it('reports the newest round with the cost of its rows and of the summaries they wrote, and no cost without prices', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const { Oldest, Middle, Newest } = SUMMARY_SUITE.Summaries;
      const prices = SUMMARY_SUITE.Prices;
      /**
       * @param {{id: string}} row
       * @param {{fromSeq: number, toSeq: number, turnCount: number, text: string}} summary
       * @param {number | null} costUsd
       * @returns {void}
       * @throws {Error}
       */
      const savePriced = (row, summary, costUsd) => {
        const spend = recordScribeSpend(store, campaignId, costUsd);
        assert.equal(store.saveBrainSummary(row.id, { ...summary, spendId: spend.id }), true);
      };
      /**
       * @param {{id: string}} row
       * @param {ReadonlyArray<object>} proposals
       * @param {number | null} costUsd
       * @returns {void}
       * @throws {Error}
       */
      const finishPriced = (row, proposals, costUsd) => {
        const spend = store.recordSpend({ campaignId, stage: SpendStage.Mind, model: BRAIN_SUITE.Model, costUsd });
        assert.equal(
          store.finishBrainRoundCharacter(row.id, { ...BRAIN_SUITE.Finish, proposals, spendId: spend.id }),
          true,
        );
      };

      assert.equal(store.getLastBrainRound(campaignId), null);
      const older = openRunningRows(store, campaignId, [world.lize]);
      savePriced(older.rows[0], Oldest, prices.OlderSummary);
      finishPriced(older.rows[0], [], prices.OlderRound);
      store.endBrainRound(older.round.id, RoundState.Done);

      const newer = openRunningRows(store, campaignId, [world.lize, world.frost, world.gamel]);
      const [lizeRow, frostRow, gamelRow] = newer.rows;
      savePriced(lizeRow, Middle, prices.LizeSummary);
      finishPriced(lizeRow, SUMMARY_SUITE.RoundProposals, prices.LizeRound);
      savePriced(frostRow, Oldest, prices.FrostSummary);
      finishPriced(frostRow, [], null);
      store.failBrainRoundCharacter(gamelRow.id, BRAIN_SUITE.FailMessage);
      store.endBrainRound(newer.round.id, RoundState.Done);
      const newerStored = readBrainRecord(dbPath, BRAIN_SUITE.Sql.ReadRound, newer.round.id);
      assertTimestamp(newerStored.finished_at);
      assert.deepEqual(store.getLastBrainRound(campaignId), {
        id: newer.round.id,
        state: RoundState.Done,
        startedAt: newer.round.startedAt,
        finishedAt: newerStored.finished_at,
        characters: newer.rows.length,
        proposals: SUMMARY_SUITE.RoundProposals.length,
        costUsd: prices.LizeSummary + prices.LizeRound + prices.FrostSummary,
      });

      const unpriced = openRunningRows(store, campaignId, [world.lize]);
      savePriced(unpriced.rows[0], Newest, null);
      finishPriced(unpriced.rows[0], [], null);
      store.endBrainRound(unpriced.round.id, RoundState.Done);
      assert.equal(store.getLastBrainRound(campaignId).costUsd, null);
    } finally {
      store.close();
    }
  });

  it('removes her summaries with the character, and the summaries of the campaign with it', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const lizeId = world.lize.id;
      const { Oldest } = SUMMARY_SUITE.Summaries;
      const { CountSummariesByCharacter, CountSummariesByCampaign } = SUMMARY_SUITE.Sql;
      const otherCampaign = store.createCampaign({ title: ENTRY_SUITE.OtherCampaignTitle });
      const otherLize = addEntryCharacter(store, otherCampaign.id, ENTRY_SUITE.LizeSlug, ENTRY_SUITE.LizeName);
      const { rows } = openRunningRows(store, campaignId, [world.lize, world.frost]);
      for (const row of rows) {
        saveSummaries(store, row.id, [Oldest]);
      }
      const other = openRunningRows(store, otherCampaign.id, [otherLize]);
      saveSummaries(store, other.rows[0].id, [Oldest]);

      assert.equal(countRawRows(dbPath, CountSummariesByCharacter, lizeId), 1);
      assert.equal(store.deleteCharacter(campaignId, lizeId), true);
      assert.equal(countRawRows(dbPath, CountSummariesByCharacter, lizeId), 0);
      assert.equal(countRawRows(dbPath, CountSummariesByCharacter, world.frost.id), 1);

      assert.equal(countRawRows(dbPath, CountSummariesByCampaign, campaignId), 1);
      assert.equal(store.deleteCampaign(campaignId), true);
      assert.equal(countRawRows(dbPath, CountSummariesByCampaign, campaignId), 0);
      assert.equal(countRawRows(dbPath, CountSummariesByCampaign, otherCampaign.id), 1);
    } finally {
      store.close();
    }
  });
});

const REVIEW_SUITE = Object.freeze({
  PageLimit: 2,
  Texts: Object.freeze({
    Like: 'Likes the smell of tar.',
    Habit: 'Counts the boats at dusk.',
    Replacing: 'Likes the smell of rain.',
    OperatorStatus: 'Waiting at the pier.',
    OperatorHair: 'Black, worn long.',
  }),
  Proposals: Object.freeze({
    FrostRelationship: Object.freeze({
      action: ProposalAction.Add,
      entryId: null,
      kind: EntryKind.Knowledge,
      aboutName: ENTRY_SUITE.FrostName,
      field: null,
      text: 'Trusts Frost with the map.',
    }),
    StatusAdd: Object.freeze({
      action: ProposalAction.Add,
      entryId: null,
      kind: EntryKind.Status,
      aboutName: null,
      field: null,
      text: 'Hiding in the boathouse.',
    }),
    DislikeAdd: Object.freeze({
      action: ProposalAction.Add,
      entryId: null,
      kind: EntryKind.Dislike,
      aboutName: null,
      field: null,
      text: 'Dislikes the harbor master.',
    }),
    HairField: Object.freeze({
      action: ProposalAction.Field,
      entryId: null,
      kind: null,
      aboutName: null,
      field: CharacterCard.Field.Hair,
      text: BRAIN_SUITE.FieldText,
    }),
  }),
  Messages: Object.freeze({
    AlreadyDecided: 'This proposal has already been decided.',
    EntryChanged: 'This entry changed since the round ran.',
    FieldFilled: 'This field has been filled in since the round ran.',
    LizeStatusTaken: 'Lize already has a status entry.',
    ProposalIdsNotArray: 'proposalIds must be a non-empty array of distinct non-empty strings.',
  }),
  BadIdLists: Object.freeze({
    Empty: Object.freeze([]),
    Repeated: Object.freeze([ENTRY_SUITE.UnknownId, ENTRY_SUITE.UnknownId]),
    NonString: Object.freeze([ENTRY_SUITE.UnknownId, 42]),
  }),
  AcceptAllCounts: Object.freeze({
    LizeListed: Object.freeze({ accepted: 2, skipped: 1 }),
    StillPending: Object.freeze({ accepted: 1, skipped: 1 }),
    NoneLeft: Object.freeze({ accepted: 0, skipped: 2 }),
  }),
  Sql: Object.freeze({
    MarkRowStale: 'UPDATE brain_round_characters SET stale = ? WHERE id = ?',
    MarkEntry: 'UPDATE card_entries SET needs_review = ? WHERE id = ?',
    ReadDecisions: 'SELECT state, decided_at AS decidedAt FROM brain_proposals WHERE character_id = ?',
  }),
});

/**
 * @param {SqliteStore} store
 * @param {string} campaignId
 * @param {ReadonlyArray<{character: {id: string}, proposals: ReadonlyArray<object>}>} plans
 * @returns {Array<{id: string, characterId: string}>}
 * @throws {Error}
 */
function runProposalRound(store, campaignId, plans) {
  const { round, rows } = openRunningRows(store, campaignId, plans.map((plan) => plan.character));
  rows.forEach((row, index) => {
    assert.equal(
      store.finishBrainRoundCharacter(row.id, { ...BRAIN_SUITE.Finish, proposals: plans[index].proposals }),
      true,
    );
  });
  store.endBrainRound(round.id, RoundState.Done);
  return rows;
}

/**
 * @param {string} action
 * @param {{id: string, kind: string, aboutName: string | null}} entry
 * @param {string | null} text
 * @returns {{action: string, entryId: string, kind: string, aboutName: string | null, field: null, text: string | null}}
 * @throws {TypeError}
 */
function buildEntryProposal(action, entry, text) {
  return { action, entryId: entry.id, kind: entry.kind, aboutName: entry.aboutName, field: null, text };
}

/**
 * @param {SqliteStore} store
 * @param {string} campaignId
 * @returns {Array<object>}
 * @throws {Error}
 */
function listAllPending(store, campaignId) {
  return store.listPendingBrainProposals(campaignId, { limit: ENTRY_SUITE.FullPage }).items;
}

describe('SqliteStore brain rounds: proposals and review', () => {
  it('accepts an add, a replace, a retire and a field each as its own change and counts one fewer waiting after each', () => {
    const { store } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const lizeId = world.lize.id;
      const { Texts, Proposals } = REVIEW_SUITE;
      const likeEntry = store.createCardEntry(campaignId, lizeId, buildEntryPayload(EntryKind.Like, Texts.Like));
      const habitEntry = store.createCardEntry(campaignId, lizeId, buildEntryPayload(EntryKind.Habit, Texts.Habit));
      const proposals = [
        Proposals.FrostRelationship,
        buildEntryProposal(ProposalAction.Replace, likeEntry, Texts.Replacing),
        buildEntryProposal(ProposalAction.Retire, habitEntry, null),
        Proposals.HairField,
      ];
      const [lizeRow] = runProposalRound(store, campaignId, [{ character: world.lize, proposals }]);
      const pending = listAllPending(store, campaignId);
      /**
       * @returns {string[]}
       * @throws {Error}
       */
      const readCurrentTexts = () => store
        .loadCurrentCardEntries(campaignId, [lizeId])
        .get(lizeId)
        .map((entry) => entry.text);
      /**
       * @param {string} action
       * @returns {{proposal: object, entry: object | null}}
       * @throws {Error}
       */
      const acceptAction = (action) => {
        const waitingBefore = store.countBrainWaiting(campaignId).pending;
        const outcome = store.acceptBrainProposal(campaignId, pending.find((item) => item.action === action).id);
        assert.equal(outcome.proposal.state, ProposalState.Accepted);
        assertTimestamp(outcome.proposal.decidedAt);
        assert.equal(store.countBrainWaiting(campaignId).pending, waitingBefore - 1);
        return outcome;
      };

      assert.equal(pending.length, proposals.length);
      assert.deepEqual(readCurrentTexts(), [Texts.Like, Texts.Habit]);

      const added = acceptAction(ProposalAction.Add).entry;
      assert.deepEqual(
        {
          state: added.state,
          kind: added.kind,
          aboutName: added.aboutName,
          author: added.author,
          roundCharacterId: added.roundCharacterId,
          aboutCharacterId: added.aboutCharacterId,
          text: added.text,
          needsReview: added.needsReview,
        },
        {
          state: EntryState.Current,
          kind: EntryKind.Knowledge,
          aboutName: ENTRY_SUITE.FrostName,
          author: EntryAuthor.Round,
          roundCharacterId: lizeRow.id,
          aboutCharacterId: world.frost.id,
          text: Proposals.FrostRelationship.text,
          needsReview: false,
        },
      );

      const replacing = acceptAction(ProposalAction.Replace).entry;
      assert.deepEqual(
        {
          state: replacing.state,
          replacesEntryId: replacing.replacesEntryId,
          kind: replacing.kind,
          author: replacing.author,
          text: replacing.text,
        },
        {
          state: EntryState.Current,
          replacesEntryId: likeEntry.id,
          kind: likeEntry.kind,
          author: EntryAuthor.Round,
          text: Texts.Replacing,
        },
      );
      const listedIds = store
        .listCardEntries(campaignId, lizeId, { limit: ENTRY_SUITE.FullPage })
        .items.map((entry) => entry.id);
      assert.equal(listedIds.includes(likeEntry.id), false);
      assert.equal(listedIds.includes(replacing.id), true);

      const retired = acceptAction(ProposalAction.Retire).entry;
      assert.deepEqual(
        { id: retired.id, state: retired.state, retiredByRoundCharacterId: retired.retiredByRoundCharacterId },
        { id: habitEntry.id, state: EntryState.Retired, retiredByRoundCharacterId: lizeRow.id },
      );

      assert.equal(acceptAction(ProposalAction.Field).entry, null);
      assert.equal(store.getCharacter(campaignId, lizeId).card[CharacterCard.Field.Hair], Proposals.HairField.text);
      assert.deepEqual(readCurrentTexts(), [Texts.Replacing, Proposals.FrostRelationship.text]);
    } finally {
      store.close();
    }
  });

  it('writes an edited text into the entry only and leaves the proposal pending when the edited text fails the entry check', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const lizeId = world.lize.id;
      const wantAdd = BRAIN_SUITE.AddProposal;
      const dislikeAdd = REVIEW_SUITE.Proposals.DislikeAdd;
      runProposalRound(store, campaignId, [{ character: world.lize, proposals: [wantAdd, dislikeAdd] }]);
      const pending = listAllPending(store, campaignId);
      const wantProposal = pending.find((item) => item.kind === wantAdd.kind);
      const dislikeProposal = pending.find((item) => item.kind === dislikeAdd.kind);

      const edited = store.acceptBrainProposal(campaignId, wantProposal.id, { text: ENTRY_SUITE.EditedText });
      assert.equal(edited.entry.text, ENTRY_SUITE.EditedText);
      assert.equal(edited.proposal.text, wantAdd.text);

      const sequenceBefore = store.getLocalChangeSeq();
      assertRefused(
        () => store.acceptBrainProposal(campaignId, dislikeProposal.id, { text: ENTRY_SUITE.EmptyText }),
        RangeError,
        ENTRY_SUITE.Messages.TextLength,
      );
      assert.deepEqual(listAllPending(store, campaignId).map((item) => item.id), [dislikeProposal.id]);
      assert.equal(countRawRows(dbPath, ENTRY_SUITE.Sql.CountByCharacter, lizeId), 1);
      assert.equal(store.getLocalChangeSeq(), sequenceBefore);
    } finally {
      store.close();
    }
  });

  it('refuses each proposal that no longer fits after the operator acted, keeps all four pending and moves nothing', () => {
    const { store } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const lizeId = world.lize.id;
      const { Texts, Proposals, Messages } = REVIEW_SUITE;
      const wantEntry = store.createCardEntry(campaignId, lizeId, buildEntryPayload(EntryKind.Want, ENTRY_SUITE.FirstText));
      const likeEntry = store.createCardEntry(campaignId, lizeId, buildEntryPayload(EntryKind.Like, Texts.Like));
      runProposalRound(store, campaignId, [{
        character: world.lize,
        proposals: [
          Proposals.StatusAdd,
          buildEntryProposal(ProposalAction.Replace, wantEntry, ENTRY_SUITE.SecondText),
          buildEntryProposal(ProposalAction.Retire, likeEntry, null),
          Proposals.HairField,
        ],
      }]);
      const fitting = listAllPending(store, campaignId);
      assert.deepEqual(fitting.map((item) => item.refusal), fitting.map(() => null));
      store.createCardEntry(campaignId, lizeId, buildEntryPayload(EntryKind.Status, Texts.OperatorStatus));
      store.editCardEntry(campaignId, lizeId, wantEntry.id, { text: ENTRY_SUITE.EditedText });
      store.retireCardEntry(campaignId, lizeId, likeEntry.id);
      store.updateCharacter(campaignId, lizeId, { card: { [CharacterCard.Field.Hair]: Texts.OperatorHair } });
      const sequenceBefore = store.getLocalChangeSeq();
      const pending = listAllPending(store, campaignId);
      assert.equal(store.getLocalChangeSeq(), sequenceBefore);
      const refusals = [
        { action: ProposalAction.Add, message: Messages.LizeStatusTaken },
        { action: ProposalAction.Replace, message: Messages.EntryChanged },
        { action: ProposalAction.Retire, message: Messages.EntryChanged },
        { action: ProposalAction.Field, message: Messages.FieldFilled },
      ];

      for (const { action, message } of refusals) {
        const item = pending.find((candidate) => candidate.action === action);
        assert.equal(item.refusal, message);
        assertConflict(() => store.acceptBrainProposal(campaignId, item.id), message);
      }
      assert.equal(pending.length, refusals.length);
      assert.deepEqual(listAllPending(store, campaignId), pending);
      assert.equal(store.getLocalChangeSeq(), sequenceBefore);
    } finally {
      store.close();
    }
  });

  it('lists a proposal as fitting again once the operator undoes what blocked it, and keeps the refusal for a replace whose target stays edited', () => {
    const { store } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const lizeId = world.lize.id;
      const { Texts, Proposals, Messages } = REVIEW_SUITE;
      const wantEntry = store.createCardEntry(campaignId, lizeId, buildEntryPayload(EntryKind.Want, ENTRY_SUITE.FirstText));
      const likeEntry = store.createCardEntry(campaignId, lizeId, buildEntryPayload(EntryKind.Like, Texts.Like));
      runProposalRound(store, campaignId, [{
        character: world.lize,
        proposals: [
          Proposals.StatusAdd,
          buildEntryProposal(ProposalAction.Replace, wantEntry, ENTRY_SUITE.SecondText),
          buildEntryProposal(ProposalAction.Retire, likeEntry, null),
          Proposals.HairField,
        ],
      }]);
      const operatorStatus = store.createCardEntry(
        campaignId,
        lizeId,
        buildEntryPayload(EntryKind.Status, Texts.OperatorStatus),
      );
      store.editCardEntry(campaignId, lizeId, wantEntry.id, { text: ENTRY_SUITE.EditedText });
      store.retireCardEntry(campaignId, lizeId, likeEntry.id);
      store.updateCharacter(campaignId, lizeId, { card: { [CharacterCard.Field.Hair]: Texts.OperatorHair } });
      /**
       * @param {string} action
       * @returns {string | null}
       * @throws {Error}
       */
      const readRefusal = (action) => listAllPending(store, campaignId).find((item) => item.action === action).refusal;

      assert.equal(readRefusal(ProposalAction.Add), Messages.LizeStatusTaken);
      store.retireCardEntry(campaignId, lizeId, operatorStatus.id);
      assert.equal(readRefusal(ProposalAction.Add), null);

      assert.equal(readRefusal(ProposalAction.Retire), Messages.EntryChanged);
      store.restoreCardEntry(campaignId, lizeId, likeEntry.id);
      assert.equal(readRefusal(ProposalAction.Retire), null);

      assert.equal(readRefusal(ProposalAction.Field), Messages.FieldFilled);
      store.updateCharacter(campaignId, lizeId, { card: { [CharacterCard.Field.Hair]: ENTRY_SUITE.EmptyText } });
      assert.equal(readRefusal(ProposalAction.Field), null);

      assert.equal(readRefusal(ProposalAction.Replace), Messages.EntryChanged);
    } finally {
      store.close();
    }
  });

  it('refuses a rel_root proposal when the operator pinned that relationship after the round', () => {
    const { store } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const relProposal = {
        action: ProposalAction.RelRoot,
        entryId: null,
        kind: null,
        aboutName: ENTRY_SUITE.FrostName,
        field: null,
        text: REVIEW_SUITE.Proposals.FrostRelationship.text,
        payload: {
          toKind: EntityRefKind.Character,
          toRef: world.frost.id,
          toLabel: ENTRY_SUITE.FrostName,
          bond: REVIEW_SUITE.Proposals.FrostRelationship.text,
        },
      };
      runProposalRound(store, campaignId, [{ character: world.lize, proposals: [relProposal] }]);
      const [fitting] = listAllPending(store, campaignId);
      assert.equal(fitting.refusal, null);

      store.worldState.upsertRelationship(campaignId, {
        fromKind: EntityRefKind.Character,
        fromRef: world.lize.id,
        fromLabel: ENTRY_SUITE.LizeName,
        toKind: EntityRefKind.Character,
        toRef: world.frost.id,
        toLabel: ENTRY_SUITE.FrostName,
        bond: ENTRY_SUITE.FirstText,
        pinned: true,
      });

      const [refused] = listAllPending(store, campaignId);
      assert.equal(refused.id, fitting.id);
      assert.equal(refused.refusal, SqliteStore.Settings.BrainMessages.RelationshipPinned);
      assertConflict(
        () => store.acceptBrainProposal(campaignId, refused.id),
        SqliteStore.Settings.BrainMessages.RelationshipPinned,
      );
    } finally {
      store.close();
    }
  });

  it('refuses a second decision on a proposal, drops one without touching the lorebook and answers null outside its campaign', () => {
    const { store } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const lizeId = world.lize.id;
      const { AlreadyDecided } = REVIEW_SUITE.Messages;
      const wantAdd = BRAIN_SUITE.AddProposal;
      const dislikeAdd = REVIEW_SUITE.Proposals.DislikeAdd;
      const otherCampaign = store.createCampaign({ title: ENTRY_SUITE.OtherCampaignTitle });
      runProposalRound(store, campaignId, [{ character: world.lize, proposals: [wantAdd, dislikeAdd] }]);
      const pending = listAllPending(store, campaignId);
      const accepting = pending.find((item) => item.kind === wantAdd.kind);
      const dropping = pending.find((item) => item.kind === dislikeAdd.kind);
      /**
       * @returns {ReadonlyArray<object>}
       * @throws {Error}
       */
      const readCurrent = () => store.loadCurrentCardEntries(campaignId, [lizeId]).get(lizeId);

      store.acceptBrainProposal(campaignId, accepting.id);
      assertConflict(() => store.acceptBrainProposal(campaignId, accepting.id), AlreadyDecided);
      assertConflict(() => store.dropBrainProposal(campaignId, accepting.id), AlreadyDecided);

      assert.equal(store.acceptBrainProposal(campaignId, ENTRY_SUITE.UnknownId), null);
      assert.equal(store.dropBrainProposal(campaignId, ENTRY_SUITE.UnknownId), null);
      assert.equal(store.acceptBrainProposal(otherCampaign.id, dropping.id), null);
      assert.equal(store.dropBrainProposal(otherCampaign.id, dropping.id), null);
      assert.deepEqual(listAllPending(store, campaignId).map((item) => item.id), [dropping.id]);

      const currentBefore = readCurrent();
      const dropped = store.dropBrainProposal(campaignId, dropping.id);
      assertTimestamp(dropped.decidedAt);
      assert.deepEqual(dropped, {
        id: dropping.id,
        characterId: lizeId,
        action: dislikeAdd.action,
        kind: dislikeAdd.kind,
        aboutName: dislikeAdd.aboutName,
        field: dislikeAdd.field,
        text: dislikeAdd.text,
        payload: null,
        entryId: dislikeAdd.entryId,
        state: ProposalState.Dropped,
        decidedAt: dropped.decidedAt,
      });
      assert.deepEqual(readCurrent(), currentBefore);
      assertConflict(() => store.acceptBrainProposal(campaignId, dropping.id), AlreadyDecided);
    } finally {
      store.close();
    }
  });

  it('accepts the listed proposals that still fit, skips the rest, moves nothing when none fit and refuses a bad list of ids', () => {
    const { store } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const lizeId = world.lize.id;
      const frostId = world.frost.id;
      const { Texts, Proposals } = REVIEW_SUITE;
      const likeEntry = store.createCardEntry(campaignId, lizeId, buildEntryPayload(EntryKind.Like, Texts.Like));
      runProposalRound(store, campaignId, [
        {
          character: world.lize,
          proposals: [
            BRAIN_SUITE.AddProposal,
            Proposals.DislikeAdd,
            buildEntryProposal(ProposalAction.Replace, likeEntry, Texts.Replacing),
          ],
        },
        { character: world.frost, proposals: [BRAIN_SUITE.AddProposal] },
      ]);
      store.editCardEntry(campaignId, lizeId, likeEntry.id, { text: ENTRY_SUITE.EditedText });
      const lizeIds = listAllPending(store, campaignId)
        .filter((item) => item.characterId === lizeId)
        .map((item) => item.id);

      assert.deepEqual(
        store.acceptAllBrainProposals(campaignId, { proposalIds: lizeIds }),
        REVIEW_SUITE.AcceptAllCounts.LizeListed,
      );
      const stillPending = listAllPending(store, campaignId);
      assert.deepEqual(
        stillPending.map((item) => ({ characterId: item.characterId, action: item.action })),
        [
          { characterId: frostId, action: ProposalAction.Add },
          { characterId: lizeId, action: ProposalAction.Replace },
        ],
      );
      assert.deepEqual(
        store.acceptAllBrainProposals(campaignId, { proposalIds: stillPending.map((item) => item.id) }),
        REVIEW_SUITE.AcceptAllCounts.StillPending,
      );

      const acceptedId = lizeIds.find((lizeProposalId) => !stillPending.some((item) => item.id === lizeProposalId));
      const sequenceBefore = store.getLocalChangeSeq();
      assert.deepEqual(
        store.acceptAllBrainProposals(campaignId, { proposalIds: [ENTRY_SUITE.UnknownId, acceptedId] }),
        REVIEW_SUITE.AcceptAllCounts.NoneLeft,
      );
      assert.equal(store.getLocalChangeSeq(), sequenceBefore);

      for (const proposalIds of Object.values(REVIEW_SUITE.BadIdLists)) {
        assertRefused(
          () => store.acceptAllBrainProposals(campaignId, { proposalIds }),
          TypeError,
          REVIEW_SUITE.Messages.ProposalIdsNotArray,
        );
      }
    } finally {
      store.close();
    }
  });

  it('lists the pending proposals by character name in pages, with the current text and whether her turns changed since', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const lizeId = world.lize.id;
      const frostId = world.frost.id;
      const { Texts, Proposals } = REVIEW_SUITE;
      const wantKind = BRAIN_SUITE.AddProposal.kind;
      const likeEntry = store.createCardEntry(campaignId, lizeId, buildEntryPayload(EntryKind.Like, Texts.Like));
      const [lizeRow] = runProposalRound(store, campaignId, [
        {
          character: world.lize,
          proposals: [
            buildEntryProposal(ProposalAction.Replace, likeEntry, Texts.Replacing),
            BRAIN_SUITE.AddProposal,
            Proposals.DislikeAdd,
          ],
        },
        { character: world.frost, proposals: [BRAIN_SUITE.AddProposal, Proposals.DislikeAdd] },
      ]);
      const frostTag = { characterId: frostId, characterName: ENTRY_SUITE.FrostName };
      const lizeTag = { characterId: lizeId, characterName: ENTRY_SUITE.LizeName };

      const full = store.listPendingBrainProposals(campaignId, { limit: ENTRY_SUITE.FullPage });
      assert.deepEqual(
        full.items.map((item) => ({ characterId: item.characterId, characterName: item.characterName })),
        [frostTag, frostTag, lizeTag, lizeTag, lizeTag],
      );
      assert.deepEqual(full.items.map((item) => item.basedOnChangedTurn), [false, false, false, false, false]);
      const replaceItem = full.items.find((item) => item.action === ProposalAction.Replace);
      assert.deepEqual(replaceItem, {
        id: replaceItem.id,
        ...lizeTag,
        action: ProposalAction.Replace,
        kind: likeEntry.kind,
        aboutName: null,
        field: null,
        text: Texts.Replacing,
        payload: null,
        entryId: likeEntry.id,
        currentText: Texts.Like,
        currentBond: null,
        currentTemperature: null,
        basedOnChangedTurn: false,
        refusal: null,
      });
      for (const addItem of full.items.filter((item) => item.action === ProposalAction.Add)) {
        assert.equal(addItem.currentText, null);
      }

      const pageOptions = { limit: REVIEW_SUITE.PageLimit };
      const first = store.listPendingBrainProposals(campaignId, pageOptions);
      const second = store.listPendingBrainProposals(campaignId, { ...pageOptions, after: first.nextCursor });
      const last = store.listPendingBrainProposals(campaignId, { ...pageOptions, after: second.nextCursor });
      assert.deepEqual([...first.items, ...second.items, ...last.items], full.items);
      assert.equal(last.nextCursor, null);
      for (const page of [full, first, second, last]) {
        assert.equal(page.total, full.items.length);
      }
      assert.equal(store.countBrainWaiting(campaignId).pending, full.items.length);

      runRawStatement(dbPath, REVIEW_SUITE.Sql.MarkRowStale, BRAIN_SUITE.StoredFlag.Yes, lizeRow.id);
      const stale = store.listPendingBrainProposals(campaignId, { limit: ENTRY_SUITE.FullPage });
      assert.deepEqual(stale.items.map((item) => item.basedOnChangedTurn), [false, false, true, true, true]);
      const staleAdd = stale.items.find((item) => item.characterId === lizeId && item.kind === wantKind);
      assert.equal(store.acceptBrainProposal(campaignId, staleAdd.id).entry.needsReview, false);

      const decided = store.listPendingBrainProposals(campaignId, { limit: ENTRY_SUITE.FullPage });
      assert.equal(decided.items.some((item) => item.id === staleAdd.id), false);
      assert.equal(decided.total, full.items.length - 1);
      assert.equal(store.listPendingBrainProposals(ENTRY_SUITE.UnknownId), null);
    } finally {
      store.close();
    }
  });

  it('lists the marked current and retired entries by character name in pages and no longer lists one once kept', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const lizeId = world.lize.id;
      const frostId = world.frost.id;
      const { Texts } = REVIEW_SUITE;
      const lizeMarked = store.createCardEntry(campaignId, lizeId, buildEntryPayload(EntryKind.Want, ENTRY_SUITE.FirstText));
      const lizeLike = store.createCardEntry(campaignId, lizeId, buildEntryPayload(EntryKind.Like, Texts.Like));
      store.createCardEntry(campaignId, lizeId, buildEntryPayload(EntryKind.Habit, Texts.Habit));
      const frostMarked = store.createCardEntry(campaignId, frostId, buildEntryPayload(EntryKind.Want, ENTRY_SUITE.FirstText));
      const lizeRetired = store.retireCardEntry(campaignId, lizeId, lizeLike.id);
      for (const entry of [lizeMarked, lizeRetired, frostMarked]) {
        runRawStatement(dbPath, REVIEW_SUITE.Sql.MarkEntry, BRAIN_SUITE.StoredFlag.Yes, entry.id);
      }
      const expected = [
        { ...frostMarked, needsReview: true, characterName: ENTRY_SUITE.FrostName },
        { ...lizeMarked, needsReview: true, characterName: ENTRY_SUITE.LizeName },
        { ...lizeRetired, needsReview: true, characterName: ENTRY_SUITE.LizeName },
      ];

      const full = store.listEntriesNeedingReview(campaignId, { limit: ENTRY_SUITE.FullPage });
      assert.deepEqual(full.items, expected);
      const pageOptions = { limit: REVIEW_SUITE.PageLimit };
      const first = store.listEntriesNeedingReview(campaignId, pageOptions);
      const last = store.listEntriesNeedingReview(campaignId, { ...pageOptions, after: first.nextCursor });
      assert.deepEqual([...first.items, ...last.items], expected);
      assert.equal(last.nextCursor, null);
      for (const page of [full, first, last]) {
        assert.equal(page.total, expected.length);
      }
      assert.deepEqual(store.countBrainWaiting(campaignId), { pending: 0, needsReview: expected.length });
      assert.equal(store.listEntriesNeedingReview(ENTRY_SUITE.UnknownId), null);

      store.keepCardEntry(campaignId, lizeId, lizeMarked.id);
      const kept = store.listEntriesNeedingReview(campaignId, { limit: ENTRY_SUITE.FullPage });
      assert.deepEqual(kept.items.map((item) => item.id), [frostMarked.id, lizeRetired.id]);
      assert.equal(kept.total, 2);
      assert.equal(store.countBrainWaiting(campaignId).needsReview, 2);
    } finally {
      store.close();
    }
  });

  it('drops her pending proposals and clears her marks when she is made the player, and leaves the others waiting', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const lizeId = world.lize.id;
      const frostId = world.frost.id;
      const lizeProposals = [BRAIN_SUITE.AddProposal, REVIEW_SUITE.Proposals.DislikeAdd];
      const lizeEntry = store.createCardEntry(campaignId, lizeId, buildEntryPayload(EntryKind.Like, REVIEW_SUITE.Texts.Like));
      runRawStatement(dbPath, REVIEW_SUITE.Sql.MarkEntry, BRAIN_SUITE.StoredFlag.Yes, lizeEntry.id);
      runProposalRound(store, campaignId, [
        { character: world.lize, proposals: lizeProposals },
        { character: world.frost, proposals: [BRAIN_SUITE.AddProposal] },
      ]);
      assert.deepEqual(store.countBrainWaiting(campaignId), { pending: lizeProposals.length + 1, needsReview: 1 });

      store.updateCharacter(campaignId, lizeId, { isPlayer: true });
      const lizeDecisions = runRawStatement(dbPath, REVIEW_SUITE.Sql.ReadDecisions, lizeId);
      assert.equal(lizeDecisions.length, lizeProposals.length);
      for (const decision of lizeDecisions) {
        assert.equal(decision.state, ProposalState.Dropped);
        assertTimestamp(decision.decidedAt);
      }
      assert.equal(readDecisionRow(dbPath, lizeEntry.id).marked, 0);
      assert.deepEqual(
        runRawStatement(dbPath, REVIEW_SUITE.Sql.ReadDecisions, frostId).map((decision) => ({ ...decision })),
        [{ state: ProposalState.Pending, decidedAt: null }],
      );
      assert.deepEqual(store.countBrainWaiting(campaignId), { pending: 1, needsReview: 0 });
    } finally {
      store.close();
    }
  });
});

describe('SqliteStore brain rounds: changed turns', () => {
  const CHANGED_SUITE = Object.freeze({
    Seqs: Object.freeze({
      Inside: 10,
      BeforeInside: 9,
      Before: 4,
      After: 19,
      Removed: 15,
      KeptBeforeRemoved: 14,
      RemovedNext: 16,
      BehindSummary: 3,
      AheadSummary: 27,
      BeyondEverything: 100,
    }),
    Summaries: Object.freeze({
      Behind: Object.freeze({ fromSeq: 2, toSeq: 4, turnCount: 3, text: 'Lize counted the crates on the pier.' }),
      Ahead: Object.freeze({ fromSeq: 25, toSeq: 30, turnCount: 6, text: 'Lize rowed out to the buoy at night.' }),
      Around: Object.freeze({ fromSeq: 8, toSeq: 12, turnCount: 5, text: 'Lize argued with the ferryman.' }),
      Late: Object.freeze({ fromSeq: 22, toSeq: 24, turnCount: 3, text: 'Lize waited for the tide.' }),
      Reaching: Object.freeze({ fromSeq: 10, toSeq: 16, turnCount: 7, text: 'Lize followed the smugglers.' }),
      Wide: Object.freeze({ fromSeq: 10, toSeq: 20, turnCount: 11, text: 'Lize followed the smugglers home.' }),
      StartsAtRemoved: Object.freeze({ fromSeq: 15, toSeq: 20, turnCount: 6, text: 'Frost mended the net.' }),
      StartsLater: Object.freeze({ fromSeq: 21, toSeq: 30, turnCount: 10, text: 'Frost sold the catch.' }),
    }),
    FrostRange: Object.freeze({ readFromSeq: 16, readToSeq: 19 }),
    GamelRange: Object.freeze({ readFromSeq: 2, readToSeq: 9 }),
    GamelToSeq: 10,
    Flag: Object.freeze({ Yes: 1, No: 0 }),
    MadeEntries: 3,
    First: 0,
    NoRows: 0,
    One: 1,
    Two: 2,
    NoIds: Object.freeze([]),
    SpendCosts: Object.freeze([0.5, 0.25, 0.125, 0.0625]),
    NothingChanged: Object.freeze({ failedRows: 0, markedEntries: 0, staleSummaries: 0 }),
    EmptyId: '',
    EmptyWitness: '',
    BlankWitness: '  ',
    NotAnArray: 'lize',
    NotABoolean: 'yes',
    ArrayTurn: Object.freeze([]),
    FractionalSeq: 1.5,
    ZeroSeq: 0,
    NegativeSeq: -1,
    Messages: Object.freeze({
      CampaignId: 'campaignId must be a non-empty string.',
      CharacterId: 'characterId must be a non-empty string.',
      TurnsNotArray: 'turns must be a non-empty array.',
      TurnNotObject: 'each turn must be an object with seq and witnessIds.',
      SeqInvalid: 'turn seq must be a positive integer.',
      WitnessIdsNotArray: 'witnessIds must be an array.',
      WitnessIdInvalid: 'witnessIds must contain only non-empty strings.',
      RemovedNotBoolean: 'removed must be a boolean.',
      LizeTurnChanged: "A turn changed while Lize's round was running. Run it again.",
      FrostTurnChanged: "A turn changed while Frost Weaver's round was running. Run it again.",
    }),
    Sql: Object.freeze({
      ReadFlags: 'SELECT id, character_id AS characterId, needs_review AS marked FROM card_entries ORDER BY id',
      ReadSummaryRanges: `SELECT character_id AS characterId, from_seq AS fromSeq, to_seq AS toSeq, stale
        FROM brain_summaries ORDER BY character_id, from_seq`,
      SetSpend: 'UPDATE brain_round_characters SET spend_id = ? WHERE id = ?',
      Snapshot: Object.freeze([
        'SELECT * FROM brain_round_characters ORDER BY id',
        'SELECT * FROM card_entries ORDER BY id',
        'SELECT * FROM brain_summaries ORDER BY id',
        'SELECT * FROM brain_reads ORDER BY character_id',
      ]),
    }),
  });

  /**
   * @param {SqliteStore} store
   * @param {string} campaignId
   * @param {ReadonlyArray<{character: {id: string}, proposals?: ReadonlyArray<object>, summaries?: ReadonlyArray<object>, finish?: Record<string, unknown>}>} plans
   * @param {number} [toSeq]
   * @returns {Array<{id: string, characterId: string}>}
   * @throws {Error}
   */
  function runChangedRound(store, campaignId, plans, toSeq = BRAIN_SUITE.ToSeq) {
    const { round, rows } = openRunningRows(store, campaignId, plans.map((plan) => plan.character), toSeq);
    rows.forEach((row, index) => {
      const { proposals = [], summaries = [], finish = {} } = plans[index];
      saveSummaries(store, row.id, summaries);
      assert.equal(store.finishBrainRoundCharacter(row.id, { ...BRAIN_SUITE.Finish, proposals, ...finish }), true);
    });
    store.endBrainRound(round.id, RoundState.Done);
    return rows;
  }

  /**
   * @param {SqliteStore} store
   * @param {string} campaignId
   * @param {ReadonlyArray<string | null>} [keptKinds]
   * @returns {Array<{proposal: object, entry: object | null}>}
   * @throws {Error}
   */
  function acceptPendingExcept(store, campaignId, keptKinds = []) {
    return listAllPending(store, campaignId)
      .filter((item) => !keptKinds.includes(item.kind))
      .map((item) => store.acceptBrainProposal(campaignId, item.id));
  }

  /**
   * @param {SqliteStore} store
   * @param {string} campaignId
   * @param {ReadonlyArray<number>} seqs
   * @param {ReadonlyArray<string>} witnessIds
   * @param {boolean} removed
   * @returns {{failedRows: number, markedEntries: number, staleSummaries: number}}
   * @throws {Error}
   */
  function reportTurns(store, campaignId, seqs, witnessIds, removed) {
    return store.reportChangedTurns(campaignId, {
      turns: seqs.map((seq) => ({ seq, witnessIds })),
      removed,
    });
  }

  /**
   * @param {string} dbPath
   * @returns {Array<{id: string, characterId: string, marked: number}>}
   * @throws {Error}
   */
  function readReviewFlags(dbPath) {
    return runRawStatement(dbPath, CHANGED_SUITE.Sql.ReadFlags).map((row) => ({ ...row }));
  }

  /**
   * @param {string} dbPath
   * @returns {Array<{characterId: string, fromSeq: number, toSeq: number, stale: number}>}
   * @throws {Error}
   */
  function readSummaryRanges(dbPath) {
    return runRawStatement(dbPath, CHANGED_SUITE.Sql.ReadSummaryRanges).map((row) => ({ ...row }));
  }

  /**
   * @param {string} dbPath
   * @returns {Array<Array<Record<string, unknown>>>}
   * @throws {Error}
   */
  function readBrainSnapshot(dbPath) {
    return CHANGED_SUITE.Sql.Snapshot.map((statement) => runRawStatement(dbPath, statement).map((row) => ({ ...row })));
  }

  /**
   * @param {string} dbPath
   * @param {string} rowId
   * @returns {{readFromSeq: number | null, readToSeq: number | null, toSeq: number}}
   * @throws {Error}
   */
  function readRowRange(dbPath, rowId) {
    const row = readBrainRecord(dbPath, BRAIN_SUITE.Sql.ReadRow, rowId);
    return { readFromSeq: row.read_from_seq, readToSeq: row.read_to_seq, toSeq: row.to_seq };
  }

  /**
   * @param {string} dbPath
   * @param {string} rowId
   * @returns {number}
   * @throws {Error}
   */
  function readRowStale(dbPath, rowId) {
    return Number(readBrainRecord(dbPath, BRAIN_SUITE.Sql.ReadRow, rowId).stale);
  }

  /**
   * @param {string} dbPath
   * @param {string} rowId
   * @returns {Record<string, unknown>}
   * @throws {Error}
   */
  function readRowRecord(dbPath, rowId) {
    return readBrainRecord(dbPath, BRAIN_SUITE.Sql.ReadRow, rowId);
  }

  /**
   * @param {SqliteStore} store
   * @param {string} campaignId
   * @param {number} costUsd
   * @returns {{id: string}}
   * @throws {Error}
   */
  function recordMindSpend(store, campaignId, costUsd) {
    return store.recordSpend({ campaignId, ...BRAIN_SUITE.FailedSpend, costUsd });
  }

  /**
   * @returns {void}
   */
  function advanceClock() {
    const startedAt = Date.now();
    let now = startedAt;
    while (now <= startedAt) {
      now = Date.now();
    }
  }


  it('an edit inside a finished read range marks the row and the entries it made', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const lizeId = world.lize.id;
      const { Texts, Proposals } = REVIEW_SUITE;
      const likeEntry = store.createCardEntry(campaignId, lizeId, buildEntryPayload(EntryKind.Like, Texts.Like));
      const habitEntry = store.createCardEntry(campaignId, lizeId, buildEntryPayload(EntryKind.Habit, Texts.Habit));
      const operatorStatus = store.createCardEntry(
        campaignId,
        lizeId,
        buildEntryPayload(EntryKind.Status, Texts.OperatorStatus),
      );
      const [lizeRow] = runChangedRound(store, campaignId, [{
        character: world.lize,
        proposals: [
          BRAIN_SUITE.AddProposal,
          buildEntryProposal(ProposalAction.Replace, likeEntry, Texts.Replacing),
          buildEntryProposal(ProposalAction.Retire, habitEntry, null),
          Proposals.HairField,
          Proposals.DislikeAdd,
        ],
      }]);
      const outcomes = acceptPendingExcept(store, campaignId, [Proposals.DislikeAdd.kind]);
      const madeIds = outcomes.map((outcome) => outcome.entry).filter((entry) => entry !== null).map((entry) => entry.id);
      const cardBefore = store.getCharacter(campaignId, lizeId).card;
      const sequenceBefore = store.getLocalChangeSeq();

      assert.equal(madeIds.length, CHANGED_SUITE.MadeEntries);
      assert.equal(listAllPending(store, campaignId).length, CHANGED_SUITE.One);
      assert.equal(listAllPending(store, campaignId)[CHANGED_SUITE.First].basedOnChangedTurn, false);
      assert.equal(readRowStale(dbPath, lizeRow.id), CHANGED_SUITE.Flag.No);

      const counts = reportTurns(store, campaignId, [CHANGED_SUITE.Seqs.Inside], [lizeId], false);

      assert.deepEqual(counts, { ...CHANGED_SUITE.NothingChanged, markedEntries: madeIds.length });
      assert.equal(readRowStale(dbPath, lizeRow.id), CHANGED_SUITE.Flag.Yes);
      for (const flag of readReviewFlags(dbPath)) {
        const expectedMarked = madeIds.includes(flag.id) ? CHANGED_SUITE.Flag.Yes : CHANGED_SUITE.Flag.No;
        assert.equal(flag.marked, expectedMarked);
      }
      assert.equal(readReviewFlags(dbPath).find((flag) => flag.id === likeEntry.id).marked, CHANGED_SUITE.Flag.No);
      assert.equal(readReviewFlags(dbPath).find((flag) => flag.id === operatorStatus.id).marked, CHANGED_SUITE.Flag.No);
      assert.deepEqual(store.getCharacter(campaignId, lizeId).card, cardBefore);
      assert.equal(listAllPending(store, campaignId)[CHANGED_SUITE.First].basedOnChangedTurn, true);
      assert.equal(store.countBrainWaiting(campaignId).needsReview, madeIds.length);
      assert.equal(store.getLocalChangeSeq(), sequenceBefore + CHANGED_SUITE.One);
    } finally {
      store.close();
    }
  });

  it('an edit before or after a read range marks nothing', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const lizeId = world.lize.id;
      runChangedRound(store, campaignId, [{
        character: world.lize,
        proposals: [BRAIN_SUITE.AddProposal],
        summaries: [CHANGED_SUITE.Summaries.Late],
      }]);
      acceptPendingExcept(store, campaignId);
      const snapshotBefore = readBrainSnapshot(dbPath);
      const sequenceBefore = store.getLocalChangeSeq();

      for (const seq of [CHANGED_SUITE.Seqs.Before, CHANGED_SUITE.Seqs.After]) {
        assert.deepEqual(reportTurns(store, campaignId, [seq], [lizeId], false), CHANGED_SUITE.NothingChanged);
        assert.deepEqual(readBrainSnapshot(dbPath), snapshotBefore);
        assert.equal(store.getLocalChangeSeq(), sequenceBefore);
      }
    } finally {
      store.close();
    }
  });

  it('a character who did not witness the box is untouched', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const lizeId = world.lize.id;
      const frostId = world.frost.id;
      const [lizeRow, frostRow] = runChangedRound(store, campaignId, [
        { character: world.lize, proposals: [BRAIN_SUITE.AddProposal], summaries: [CHANGED_SUITE.Summaries.Around] },
        { character: world.frost, proposals: [BRAIN_SUITE.AddProposal], summaries: [CHANGED_SUITE.Summaries.Around] },
      ]);
      acceptPendingExcept(store, campaignId);

      const counts = reportTurns(store, campaignId, [CHANGED_SUITE.Seqs.Inside], [frostId], false);

      assert.deepEqual(counts, {
        failedRows: CHANGED_SUITE.NothingChanged.failedRows,
        markedEntries: CHANGED_SUITE.One,
        staleSummaries: CHANGED_SUITE.One,
      });
      assert.equal(readRowStale(dbPath, lizeRow.id), CHANGED_SUITE.Flag.No);
      assert.equal(readRowStale(dbPath, frostRow.id), CHANGED_SUITE.Flag.Yes);
      for (const flag of readReviewFlags(dbPath)) {
        const expectedMarked = flag.characterId === frostId ? CHANGED_SUITE.Flag.Yes : CHANGED_SUITE.Flag.No;
        assert.equal(flag.marked, expectedMarked);
      }
      for (const summary of readSummaryRanges(dbPath)) {
        const expectedStale = summary.characterId === frostId ? CHANGED_SUITE.Flag.Yes : CHANGED_SUITE.Flag.No;
        assert.equal(summary.stale, expectedStale);
      }
      assert.equal(readReviewFlags(dbPath).filter((flag) => flag.characterId === lizeId).length, CHANGED_SUITE.One);
    } finally {
      store.close();
    }
  });

  it('an edit moves no read point', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const rows = runChangedRound(store, campaignId, [
        { character: world.lize, summaries: [CHANGED_SUITE.Summaries.Around] },
        { character: world.frost },
      ]);
      const readsBefore = [world.lize, world.frost].map((character) => store.getBrainReadSeq(character.id));
      const rangesBefore = rows.map((row) => readRowRange(dbPath, row.id));
      const summariesBefore = readSummaryRanges(dbPath).map((summary) => ({ ...summary, stale: CHANGED_SUITE.Flag.No }));

      reportTurns(store, campaignId, [CHANGED_SUITE.Seqs.Inside], [world.lize.id, world.frost.id], false);

      assert.deepEqual(readsBefore, [BRAIN_SUITE.ToSeq, BRAIN_SUITE.ToSeq]);
      assert.deepEqual([world.lize, world.frost].map((character) => store.getBrainReadSeq(character.id)), readsBefore);
      assert.deepEqual(rows.map((row) => readRowRange(dbPath, row.id)), rangesBefore);
      assert.deepEqual(
        readSummaryRanges(dbPath).map((summary) => ({ ...summary, stale: CHANGED_SUITE.Flag.No })),
        summariesBefore,
      );
    } finally {
      store.close();
    }
  });

  it('an edit of a summarised turn marks her summary and no entry', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const lizeId = world.lize.id;
      const { Behind, Ahead } = CHANGED_SUITE.Summaries;
      const [lizeRow] = runChangedRound(store, campaignId, [{
        character: world.lize,
        proposals: [BRAIN_SUITE.AddProposal],
        summaries: [Behind, Ahead],
      }]);
      acceptPendingExcept(store, campaignId);
      const readBefore = store.getBrainReadSeq(lizeId);
      /**
       * @returns {number[]}
       * @throws {Error}
       */
      const staleFlags = () => readSummaryRanges(dbPath).map((summary) => summary.stale);

      assert.deepEqual(
        reportTurns(store, campaignId, [CHANGED_SUITE.Seqs.BehindSummary], [lizeId], false),
        { ...CHANGED_SUITE.NothingChanged, staleSummaries: CHANGED_SUITE.One },
      );
      assert.deepEqual(staleFlags(), [CHANGED_SUITE.Flag.Yes, CHANGED_SUITE.Flag.No]);

      assert.deepEqual(
        reportTurns(store, campaignId, [CHANGED_SUITE.Seqs.AheadSummary], [lizeId], false),
        { ...CHANGED_SUITE.NothingChanged, staleSummaries: CHANGED_SUITE.One },
      );
      assert.deepEqual(staleFlags(), [CHANGED_SUITE.Flag.Yes, CHANGED_SUITE.Flag.Yes]);

      assert.deepEqual(
        reportTurns(store, campaignId, [CHANGED_SUITE.Seqs.AheadSummary], [lizeId], false),
        CHANGED_SUITE.NothingChanged,
      );
      assert.equal(readRowStale(dbPath, lizeRow.id), CHANGED_SUITE.Flag.No);
      assert.equal(store.getBrainReadSeq(lizeId), readBefore);
      assert.equal(readBefore > Behind.toSeq, true);
      assert.equal(readBefore < Ahead.fromSeq, true);
      for (const flag of readReviewFlags(dbPath)) {
        assert.equal(flag.marked, CHANGED_SUITE.Flag.No);
      }
    } finally {
      store.close();
    }
  });

  it('a removed turn moves read points back and cuts read ranges', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const { Seqs } = CHANGED_SUITE;
      const [gamelRow] = runChangedRound(
        store,
        campaignId,
        [{ character: world.gamel, finish: CHANGED_SUITE.GamelRange }],
        CHANGED_SUITE.GamelToSeq,
      );
      const [lizeRow, frostRow] = runChangedRound(store, campaignId, [
        { character: world.lize },
        { character: world.frost, finish: CHANGED_SUITE.FrostRange },
      ]);
      const otherCampaign = store.createCampaign({ title: ENTRY_SUITE.OtherCampaignTitle });
      const otherLize = addEntryCharacter(store, otherCampaign.id, ENTRY_SUITE.LizeSlug, ENTRY_SUITE.LizeName);
      const [otherRow] = runChangedRound(store, otherCampaign.id, [{ character: otherLize }]);
      const gamelRangeBefore = readRowRange(dbPath, gamelRow.id);
      const otherRangeBefore = readRowRange(dbPath, otherRow.id);
      const witnessIds = [world.lize.id, world.frost.id, world.gamel.id];

      reportTurns(store, campaignId, [Seqs.RemovedNext, Seqs.Removed], witnessIds, true);

      assert.equal(store.getBrainReadSeq(world.lize.id), Seqs.KeptBeforeRemoved);
      assert.equal(store.getBrainReadSeq(world.frost.id), Seqs.KeptBeforeRemoved);
      assert.equal(store.getBrainReadSeq(world.gamel.id), CHANGED_SUITE.GamelToSeq);
      assert.deepEqual(readRowRange(dbPath, lizeRow.id), {
        readFromSeq: BRAIN_SUITE.Finish.readFromSeq,
        readToSeq: Seqs.KeptBeforeRemoved,
        toSeq: BRAIN_SUITE.ToSeq,
      });
      assert.deepEqual(readRowRange(dbPath, frostRow.id), { readFromSeq: null, readToSeq: null, toSeq: BRAIN_SUITE.ToSeq });
      assert.deepEqual(readRowRange(dbPath, gamelRow.id), gamelRangeBefore);
      assert.equal(store.getBrainReadSeq(otherLize.id), BRAIN_SUITE.ToSeq);
      assert.deepEqual(readRowRange(dbPath, otherRow.id), otherRangeBefore);
    } finally {
      store.close();
    }
  });

  it('a removed turn cuts or deletes summaries', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const lizeId = world.lize.id;
      const { Summaries, Seqs } = CHANGED_SUITE;
      runChangedRound(store, campaignId, [
        { character: world.lize, summaries: [Summaries.Behind, Summaries.Reaching] },
        { character: world.frost, summaries: [Summaries.StartsAtRemoved, Summaries.StartsLater] },
      ]);

      reportTurns(store, campaignId, [Seqs.Removed], [], true);

      assert.deepEqual(readSummaryRanges(dbPath), [
        {
          characterId: lizeId,
          fromSeq: Summaries.Behind.fromSeq,
          toSeq: Summaries.Behind.toSeq,
          stale: CHANGED_SUITE.Flag.No,
        },
        {
          characterId: lizeId,
          fromSeq: Summaries.Reaching.fromSeq,
          toSeq: Seqs.KeptBeforeRemoved,
          stale: CHANGED_SUITE.Flag.Yes,
        },
      ]);
    } finally {
      store.close();
    }
  });

  it('a reported turn fails the open rows of characters who witnessed it', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const mira = addEntryCharacter(store, campaignId, ENTRY_SUITE.MiraSlug, ENTRY_SUITE.MiraName);
      const { round, rows } = openBrainRound(store, campaignId, [world.lize, world.frost, world.gamel, mira]);
      const [lizeRow, frostRow, gamelRow, miraRow] = rows;
      store.startBrainRoundCharacter(lizeRow.id);
      store.startBrainRoundCharacter(gamelRow.id);
      finishBrainRows(store, [miraRow]);
      const spend = store.recordSpend({ campaignId, ...BRAIN_SUITE.FailedSpend });
      runRawStatement(dbPath, CHANGED_SUITE.Sql.SetSpend, spend.id, lizeRow.id);
      /**
       * @param {{id: string}} row
       * @returns {Record<string, unknown>}
       * @throws {Error}
       */
      const readRow = (row) => readBrainRecord(dbPath, BRAIN_SUITE.Sql.ReadRow, row.id);

      assert.deepEqual(
        reportTurns(store, campaignId, [CHANGED_SUITE.Seqs.Inside], [world.lize.id], false),
        { ...CHANGED_SUITE.NothingChanged, failedRows: CHANGED_SUITE.One },
      );
      const failedLize = readRow(lizeRow);
      assert.equal(failedLize.state, RoundCharacterState.Failed);
      assert.equal(failedLize.message, CHANGED_SUITE.Messages.LizeTurnChanged);
      assert.equal(failedLize.spend_id, spend.id);
      assertTimestamp(failedLize.finished_at);
      assert.equal(readRow(frostRow).state, RoundCharacterState.Queued);
      assert.equal(readRow(gamelRow).state, RoundCharacterState.Running);
      assert.equal(readRow(gamelRow).to_seq, BRAIN_SUITE.ToSeq);
      assert.equal(readRow(miraRow).stale, CHANGED_SUITE.Flag.No);

      assert.deepEqual(
        reportTurns(store, campaignId, [CHANGED_SUITE.Seqs.Inside], [world.frost.id, mira.id], true),
        { ...CHANGED_SUITE.NothingChanged, failedRows: CHANGED_SUITE.One },
      );
      const failedFrost = readRow(frostRow);
      assert.equal(failedFrost.state, RoundCharacterState.Failed);
      assert.equal(failedFrost.message, CHANGED_SUITE.Messages.FrostTurnChanged);
      assert.equal(failedFrost.spend_id, null);
      assert.equal(readRow(lizeRow).message, CHANGED_SUITE.Messages.LizeTurnChanged);
      assert.equal(readRow(gamelRow).state, RoundCharacterState.Running);
      assert.equal(readRow(gamelRow).to_seq, CHANGED_SUITE.Seqs.BeforeInside);
      assert.equal(readRow(miraRow).stale, CHANGED_SUITE.Flag.Yes);
      assert.equal(readRow(miraRow).read_to_seq, CHANGED_SUITE.Seqs.BeforeInside);

      assert.equal(
        store.finishBrainRoundCharacter(lizeRow.id, { ...BRAIN_SUITE.Finish, proposals: [BRAIN_SUITE.AddProposal] }),
        false,
      );
      assert.equal(store.failBrainRoundCharacter(lizeRow.id, BRAIN_SUITE.FailMessage), false);
      assert.equal(countRawRows(dbPath, BRAIN_SUITE.Sql.CountProposalsByRow, lizeRow.id), CHANGED_SUITE.NoRows);
      assert.equal(store.finishBrainRoundCharacter(gamelRow.id, { ...BRAIN_SUITE.Finish, proposals: [] }), true);
      assert.equal(store.getBrainReadSeq(world.gamel.id), CHANGED_SUITE.Seqs.BeforeInside);
      store.endBrainRound(round.id, RoundState.Done);
    } finally {
      store.close();
    }
  });

  it('a turn number reused after a delete is new to every old row', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const lizeId = world.lize.id;
      const { Seqs, Summaries } = CHANGED_SUITE;
      runChangedRound(store, campaignId, [{
        character: world.lize,
        proposals: [BRAIN_SUITE.AddProposal],
        summaries: [Summaries.Wide],
      }]);
      acceptPendingExcept(store, campaignId);

      reportTurns(store, campaignId, [Seqs.Removed, Seqs.RemovedNext], [lizeId], true);
      const snapshotAfterRemoval = readBrainSnapshot(dbPath);
      const sequenceAfterRemoval = store.getLocalChangeSeq();

      assert.deepEqual(reportTurns(store, campaignId, [Seqs.Removed], [lizeId], false), CHANGED_SUITE.NothingChanged);
      assert.deepEqual(readBrainSnapshot(dbPath), snapshotAfterRemoval);
      assert.equal(store.getLocalChangeSeq(), sequenceAfterRemoval);
    } finally {
      store.close();
    }
  });

  it('bad input is refused and nothing changes', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const lizeId = world.lize.id;
      const { Messages, Seqs } = CHANGED_SUITE;
      runChangedRound(store, campaignId, [{
        character: world.lize,
        proposals: [BRAIN_SUITE.AddProposal],
        summaries: [CHANGED_SUITE.Summaries.Around],
      }]);
      acceptPendingExcept(store, campaignId);
      const validTurn = { seq: Seqs.Inside, witnessIds: [lizeId] };
      const cases = [
        { campaign: CHANGED_SUITE.EmptyId, turns: [validTurn], removed: false, type: RangeError, message: Messages.CampaignId },
        { campaign: campaignId, turns: [], removed: false, type: TypeError, message: Messages.TurnsNotArray },
        { campaign: campaignId, turns: null, removed: false, type: TypeError, message: Messages.TurnsNotArray },
        { campaign: campaignId, turns: [null], removed: false, type: TypeError, message: Messages.TurnNotObject },
        {
          campaign: campaignId,
          turns: [CHANGED_SUITE.ArrayTurn],
          removed: false,
          type: TypeError,
          message: Messages.TurnNotObject,
        },
        {
          campaign: campaignId,
          turns: [{ seq: CHANGED_SUITE.ZeroSeq, witnessIds: [lizeId] }],
          removed: false,
          type: RangeError,
          message: Messages.SeqInvalid,
        },
        {
          campaign: campaignId,
          turns: [{ seq: CHANGED_SUITE.FractionalSeq, witnessIds: [lizeId] }],
          removed: false,
          type: RangeError,
          message: Messages.SeqInvalid,
        },
        {
          campaign: campaignId,
          turns: [validTurn, { seq: CHANGED_SUITE.NegativeSeq, witnessIds: [lizeId] }],
          removed: true,
          type: RangeError,
          message: Messages.SeqInvalid,
        },
        {
          campaign: campaignId,
          turns: [{ seq: Seqs.Inside, witnessIds: CHANGED_SUITE.NotAnArray }],
          removed: false,
          type: TypeError,
          message: Messages.WitnessIdsNotArray,
        },
        {
          campaign: campaignId,
          turns: [{ seq: Seqs.Inside, witnessIds: [CHANGED_SUITE.EmptyWitness] }],
          removed: false,
          type: RangeError,
          message: Messages.WitnessIdInvalid,
        },
        {
          campaign: campaignId,
          turns: [{ seq: Seqs.Inside, witnessIds: [CHANGED_SUITE.BlankWitness] }],
          removed: false,
          type: RangeError,
          message: Messages.WitnessIdInvalid,
        },
        {
          campaign: campaignId,
          turns: [validTurn],
          removed: CHANGED_SUITE.NotABoolean,
          type: TypeError,
          message: Messages.RemovedNotBoolean,
        },
      ];
      const snapshotBefore = readBrainSnapshot(dbPath);
      const sequenceBefore = store.getLocalChangeSeq();

      for (const { campaign, turns, removed, type, message } of cases) {
        assertRefused(() => store.reportChangedTurns(campaign, { turns, removed }), type, message);
        assert.deepEqual(readBrainSnapshot(dbPath), snapshotBefore);
        assert.equal(store.getLocalChangeSeq(), sequenceBefore);
      }
    } finally {
      store.close();
    }
  });

  it('nothing to mark leaves the change sequence alone', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const lizeId = world.lize.id;
      const emptyCampaign = store.createCampaign({ title: ENTRY_SUITE.OtherCampaignTitle });
      runChangedRound(store, campaignId, [{
        character: world.lize,
        proposals: [BRAIN_SUITE.AddProposal],
        summaries: [CHANGED_SUITE.Summaries.Late],
      }]);
      acceptPendingExcept(store, campaignId);
      const snapshotBefore = readBrainSnapshot(dbPath);
      const sequenceBefore = store.getLocalChangeSeq();
      const { Seqs } = CHANGED_SUITE;
      const reports = [
        { campaign: campaignId, seq: Seqs.Inside, witnessIds: [], removed: false },
        { campaign: campaignId, seq: Seqs.Inside, witnessIds: [world.frost.id], removed: false },
        { campaign: campaignId, seq: Seqs.Before, witnessIds: [lizeId], removed: false },
        { campaign: campaignId, seq: Seqs.BeyondEverything, witnessIds: [lizeId], removed: true },
        { campaign: emptyCampaign.id, seq: Seqs.Inside, witnessIds: [lizeId], removed: true },
      ];

      for (const { campaign, seq, witnessIds, removed } of reports) {
        assert.deepEqual(reportTurns(store, campaign, [seq], witnessIds, removed), CHANGED_SUITE.NothingChanged);
        assert.deepEqual(readBrainSnapshot(dbPath), snapshotBefore);
        assert.equal(store.getLocalChangeSeq(), sequenceBefore);
      }
    } finally {
      store.close();
    }
  });

  it('a reported turn inside her summary fails her open row outside her window', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const { Seqs, Summaries, Messages, Flag } = CHANGED_SUITE;
      runChangedRound(store, campaignId, [
        { character: world.lize, summaries: [Summaries.Behind] },
        { character: world.frost, summaries: [Summaries.Behind] },
        { character: world.gamel, summaries: [Summaries.Behind] },
      ]);
      reportTurns(store, campaignId, [Seqs.BehindSummary], [world.frost.id], false);
      const { rows } = openRunningRows(store, campaignId, [world.lize, world.frost, world.gamel]);
      const [lizeRow, frostRow, gamelRow] = rows;
      const staleBefore = readSummaryRanges(dbPath).map((summary) => ({
        characterId: summary.characterId,
        stale: summary.stale,
      }));

      assert.equal(Seqs.BehindSummary <= BRAIN_SUITE.FromSeq, true);
      assert.equal(
        staleBefore.find((summary) => summary.characterId === world.frost.id).stale,
        Flag.Yes,
      );
      assert.equal(
        staleBefore.find((summary) => summary.characterId === world.lize.id).stale,
        Flag.No,
      );

      const counts = reportTurns(store, campaignId, [Seqs.BehindSummary], [world.lize.id, world.frost.id], false);

      assert.deepEqual(counts, { ...CHANGED_SUITE.NothingChanged, failedRows: CHANGED_SUITE.Two, staleSummaries: CHANGED_SUITE.One });
      const failedLize = readRowRecord(dbPath, lizeRow.id);
      const failedFrost = readRowRecord(dbPath, frostRow.id);
      assert.equal(failedLize.state, RoundCharacterState.Failed);
      assert.equal(failedLize.message, Messages.LizeTurnChanged);
      assert.equal(failedFrost.state, RoundCharacterState.Failed);
      assert.equal(failedFrost.message, Messages.FrostTurnChanged);
      assert.equal(readRowRecord(dbPath, gamelRow.id).state, RoundCharacterState.Running);
      assert.equal(readRowRecord(dbPath, gamelRow.id).message, null);
    } finally {
      store.close();
    }
  });

  it('an edit at her read point does not fail her open row', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const { rows: [lizeRow] } = openRunningRows(store, campaignId, [world.lize]);
      const sequenceBefore = store.getLocalChangeSeq();

      assert.equal(readRowRecord(dbPath, lizeRow.id).from_seq, BRAIN_SUITE.FromSeq);
      assert.deepEqual(
        reportTurns(store, campaignId, [BRAIN_SUITE.FromSeq], [world.lize.id], false),
        CHANGED_SUITE.NothingChanged,
      );

      assert.equal(readRowRecord(dbPath, lizeRow.id).state, RoundCharacterState.Running);
      assert.equal(store.getLocalChangeSeq(), sequenceBefore);
    } finally {
      store.close();
    }
  });

  it('an edit of the first turn of a read range marks the row', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const [lizeRow] = runChangedRound(store, campaignId, [{ character: world.lize }]);

      assert.equal(readRowRecord(dbPath, lizeRow.id).read_from_seq, BRAIN_SUITE.Finish.readFromSeq);
      assert.equal(readRowStale(dbPath, lizeRow.id), CHANGED_SUITE.Flag.No);

      reportTurns(store, campaignId, [BRAIN_SUITE.Finish.readFromSeq], [world.lize.id], false);

      assert.equal(readRowStale(dbPath, lizeRow.id), CHANGED_SUITE.Flag.Yes);
    } finally {
      store.close();
    }
  });

  it('a second change re-marks an entry accepted after the first', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      runChangedRound(store, campaignId, [{ character: world.lize, proposals: [BRAIN_SUITE.AddProposal] }]);

      assert.deepEqual(
        reportTurns(store, campaignId, [CHANGED_SUITE.Seqs.Inside], [world.lize.id], false),
        CHANGED_SUITE.NothingChanged,
      );
      const [accepted] = acceptPendingExcept(store, campaignId);
      /**
       * @returns {number}
       * @throws {Error}
       */
      const acceptedFlag = () => readReviewFlags(dbPath).find((flag) => flag.id === accepted.entry.id).marked;
      assert.equal(acceptedFlag(), CHANGED_SUITE.Flag.No);
      const sequenceBefore = store.getLocalChangeSeq();

      const counts = reportTurns(store, campaignId, [CHANGED_SUITE.Seqs.Inside], [world.lize.id], false);

      assert.deepEqual(counts, { ...CHANGED_SUITE.NothingChanged, markedEntries: CHANGED_SUITE.One });
      assert.equal(acceptedFlag(), CHANGED_SUITE.Flag.Yes);
      assert.equal(store.getLocalChangeSeq(), sequenceBefore + CHANGED_SUITE.One);
    } finally {
      store.close();
    }
  });

  it('a removed turn at an open row\'s last turn cuts it', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const { rows: [lizeRow] } = openRunningRows(store, campaignId, [world.lize]);

      assert.equal(readRowRecord(dbPath, lizeRow.id).to_seq, BRAIN_SUITE.ToSeq);
      assert.deepEqual(
        reportTurns(store, campaignId, [BRAIN_SUITE.ToSeq], [], true),
        CHANGED_SUITE.NothingChanged,
      );

      assert.equal(readRowRange(dbPath, lizeRow.id).toSeq, BRAIN_SUITE.ToSeq - CHANGED_SUITE.One);
      assert.equal(readRowRecord(dbPath, lizeRow.id).state, RoundCharacterState.Running);
    } finally {
      store.close();
    }
  });

  it('a paid request landing on a row the report failed keeps its spend', () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const mira = addEntryCharacter(store, campaignId, ENTRY_SUITE.MiraSlug, ENTRY_SUITE.MiraName);
      const { SpendCosts, Seqs, Summaries, Messages } = CHANGED_SUITE;
      runChangedRound(store, campaignId, [{ character: world.gamel, summaries: [Summaries.Behind] }]);
      const [gamelSummary] = store.loadBrainSummaries(world.gamel.id);
      const characters = [world.lize, world.frost, world.gamel, mira];
      const { round, rows } = openRunningRows(store, campaignId, characters);
      const [lizeRow, frostRow, gamelRow, miraRow] = rows;
      const [lizeSpend, frostSpend, gamelSpend, miraSpend] = SpendCosts.map(
        (costUsd) => recordMindSpend(store, campaignId, costUsd),
      );

      assert.deepEqual(
        reportTurns(store, campaignId, [Seqs.Inside], characters.map((character) => character.id), false),
        { ...CHANGED_SUITE.NothingChanged, failedRows: rows.length },
      );
      const sequenceBefore = store.getLocalChangeSeq();

      assert.equal(
        store.finishBrainRoundCharacter(lizeRow.id, { ...BRAIN_SUITE.Finish, spendId: lizeSpend.id }),
        false,
      );
      assert.equal(store.getLocalChangeSeq(), sequenceBefore + CHANGED_SUITE.One);
      assert.equal(
        store.saveBrainSummary(frostRow.id, { ...BRAIN_SUITE.ChangedSummary, spendId: frostSpend.id }),
        false,
      );
      assert.equal(
        store.rewriteBrainSummary(gamelRow.id, gamelSummary.id, { ...BRAIN_SUITE.ChangedRewrite, spendId: gamelSpend.id }),
        false,
      );
      assert.equal(store.failBrainRoundCharacter(miraRow.id, BRAIN_SUITE.FailMessage, miraSpend.id), false);

      assert.equal(readRowRecord(dbPath, lizeRow.id).spend_id, lizeSpend.id);
      assert.equal(readRowRecord(dbPath, frostRow.id).spend_id, frostSpend.id);
      assert.equal(readRowRecord(dbPath, gamelRow.id).spend_id, gamelSpend.id);
      assert.equal(readRowRecord(dbPath, miraRow.id).spend_id, miraSpend.id);
      assert.equal(readRowRecord(dbPath, lizeRow.id).state, RoundCharacterState.Failed);
      assert.equal(readRowRecord(dbPath, lizeRow.id).message, Messages.LizeTurnChanged);
      assert.equal(store.loadBrainSummaries(world.frost.id).length, CHANGED_SUITE.NoRows);
      assert.equal(
        store.getLastBrainRound(campaignId).costUsd,
        SpendCosts.reduce((total, costUsd) => total + costUsd, CHANGED_SUITE.NoRows),
      );

      const lateSpend = recordMindSpend(store, campaignId, SpendCosts[CHANGED_SUITE.First]);
      const sequenceAfter = store.getLocalChangeSeq();
      assert.equal(store.failBrainRoundCharacter(lizeRow.id, BRAIN_SUITE.FailMessage, lateSpend.id), false);
      assert.equal(readRowRecord(dbPath, lizeRow.id).spend_id, lizeSpend.id);
      assert.equal(store.getLocalChangeSeq(), sequenceAfter);
      store.endBrainRound(round.id, RoundState.Done);

      const { round: stoppedRound, rows: [stoppedRow] } = openRunningRows(store, campaignId, [world.lize]);
      store.endBrainRound(stoppedRound.id, RoundState.Interrupted);
      const stoppedSpend = recordMindSpend(store, campaignId, SpendCosts[CHANGED_SUITE.First]);
      const sequenceStopped = store.getLocalChangeSeq();
      assert.equal(
        store.finishBrainRoundCharacter(stoppedRow.id, { ...BRAIN_SUITE.Finish, spendId: stoppedSpend.id }),
        false,
      );
      assert.equal(readRowRecord(dbPath, stoppedRow.id).state, RoundCharacterState.Interrupted);
      assert.equal(readRowRecord(dbPath, stoppedRow.id).spend_id, null);
      assert.equal(store.getLocalChangeSeq(), sequenceStopped);
    } finally {
      store.close();
    }
  });

  it('undelivered rewritten summaries', () => {
    const { store } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const lizeId = world.lize.id;
      const { Summaries, Seqs, Messages, NoIds } = CHANGED_SUITE;
      runChangedRound(store, campaignId, [{ character: world.lize, summaries: [Summaries.Behind, Summaries.Ahead] }]);
      const [behind, ahead] = store.loadBrainSummaries(lizeId);

      assert.deepEqual(store.listUndeliveredBrainSummaryIds(lizeId), NoIds);

      const { round: secondRound, rows: [secondRow] } = openRunningRows(store, campaignId, [world.lize]);
      advanceClock();
      assert.equal(
        store.rewriteBrainSummary(secondRow.id, behind.id, { ...BRAIN_SUITE.ChangedRewrite, spendId: null }),
        true,
      );
      assert.deepEqual(store.listUndeliveredBrainSummaryIds(lizeId), [behind.id]);
      advanceClock();
      assert.equal(store.finishBrainRoundCharacter(secondRow.id, { ...BRAIN_SUITE.Finish }), true);
      assert.deepEqual(store.listUndeliveredBrainSummaryIds(lizeId), NoIds);
      store.endBrainRound(secondRound.id, RoundState.Done);

      const { round: thirdRound, rows: [thirdRow] } = openRunningRows(store, campaignId, [world.lize]);
      advanceClock();
      for (const summary of [ahead, behind]) {
        assert.equal(
          store.rewriteBrainSummary(thirdRow.id, summary.id, { ...BRAIN_SUITE.ChangedRewrite, spendId: null }),
          true,
        );
      }
      assert.deepEqual(store.listUndeliveredBrainSummaryIds(lizeId), [behind.id, ahead.id]);
      assert.equal(store.failBrainRoundCharacter(thirdRow.id, BRAIN_SUITE.FailMessage), true);
      assert.deepEqual(store.listUndeliveredBrainSummaryIds(lizeId), [behind.id, ahead.id]);
      reportTurns(store, campaignId, [Seqs.AheadSummary], [lizeId], false);
      assert.deepEqual(store.listUndeliveredBrainSummaryIds(lizeId), [behind.id]);
      store.endBrainRound(thirdRound.id, RoundState.Done);

      assertRefused(() => store.listUndeliveredBrainSummaryIds(CHANGED_SUITE.EmptyId), RangeError, Messages.CharacterId);
    } finally {
      store.close();
    }
  });

  it("a reported turn inside another character's summary does not fail her open row", () => {
    const { store, dbPath } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const { Seqs, Summaries, NoRows } = CHANGED_SUITE;
      runChangedRound(store, campaignId, [
        { character: world.lize },
        { character: world.frost, summaries: [Summaries.Behind] },
      ]);
      const { rows: [lizeRow, frostRow] } = openRunningRows(store, campaignId, [world.lize, world.frost]);

      assert.equal(Seqs.BehindSummary <= BRAIN_SUITE.FromSeq, true);

      const counts = reportTurns(store, campaignId, [Seqs.BehindSummary], [world.lize.id], false);

      assert.equal(counts.failedRows, NoRows);
      const openLize = readRowRecord(dbPath, lizeRow.id);
      assert.equal(openLize.state, RoundCharacterState.Running);
      assert.equal(openLize.message, null);
      assert.equal(readRowRecord(dbPath, frostRow.id).state, RoundCharacterState.Running);
    } finally {
      store.close();
    }
  });

  it('an edit of the first or last turn of her summary fails her open row', () => {
    const { Summaries, Messages } = CHANGED_SUITE;
    for (const seq of [Summaries.Behind.fromSeq, Summaries.Behind.toSeq]) {
      const { store, dbPath } = openEntryStore();
      try {
        const world = seedEntryWorld(store);
        const campaignId = world.campaign.id;
        runChangedRound(store, campaignId, [{ character: world.lize, summaries: [Summaries.Behind] }]);
        const { rows: [lizeRow] } = openRunningRows(store, campaignId, [world.lize]);

        assert.equal(seq <= readRowRecord(dbPath, lizeRow.id).from_seq, true);

        reportTurns(store, campaignId, [seq], [world.lize.id], false);

        const failedLize = readRowRecord(dbPath, lizeRow.id);
        assert.equal(failedLize.state, RoundCharacterState.Failed);
        assert.equal(failedLize.message, Messages.LizeTurnChanged);
      } finally {
        store.close();
      }
    }
  });

  it("another character's finished row does not deliver her rewritten summary", () => {
    const { store } = openEntryStore();
    try {
      const world = seedEntryWorld(store);
      const campaignId = world.campaign.id;
      const lizeId = world.lize.id;
      runChangedRound(store, campaignId, [{ character: world.lize, summaries: [CHANGED_SUITE.Summaries.Behind] }]);
      const [behind] = store.loadBrainSummaries(lizeId);
      const { rows: [lizeRow, frostRow] } = openRunningRows(store, campaignId, [world.lize, world.frost]);
      advanceClock();
      assert.equal(
        store.rewriteBrainSummary(lizeRow.id, behind.id, { ...BRAIN_SUITE.ChangedRewrite, spendId: null }),
        true,
      );
      advanceClock();
      assert.equal(store.finishBrainRoundCharacter(frostRow.id, { ...BRAIN_SUITE.Finish }), true);

      const undelivered = store.listUndeliveredBrainSummaryIds(lizeId);

      assert.deepEqual(undelivered, [behind.id]);
      assert.equal(Object.isFrozen(undelivered), true);
    } finally {
      store.close();
    }
  });
});

const SAMPLING_STORE_SUITE = Object.freeze({
  Defaults: Object.freeze({
    director: Object.freeze({
      temperature: 0.3,
      minP: null,
      frequencyPenalty: null,
      presencePenalty: null,
      reasoning: ReasoningEffort.Minimal,
    }),
    composer: Object.freeze({
      temperature: 0.7,
      minP: 0.06,
      frequencyPenalty: 0.15,
      presencePenalty: 0.15,
      reasoning: ReasoningEffort.Minimal,
    }),
    main: Object.freeze({
      temperature: 0.7,
      minP: 0.06,
      frequencyPenalty: 0.15,
      presencePenalty: 0.15,
      reasoning: ReasoningEffort.Minimal,
    }),
    recurring: Object.freeze({
      temperature: 0.7,
      minP: 0.06,
      frequencyPenalty: 0.15,
      presencePenalty: 0.15,
      reasoning: ReasoningEffort.None,
    }),
    scribe: Object.freeze({
      temperature: 0.2,
      minP: null,
      frequencyPenalty: null,
      presencePenalty: null,
      reasoning: ReasoningEffort.Minimal,
    }),
    pedant: Object.freeze({
      temperature: 0.2,
      minP: null,
      frequencyPenalty: null,
      presencePenalty: null,
      reasoning: ReasoningEffort.None,
    }),
    muse: Object.freeze({
      temperature: 0.7,
      minP: 0.06,
      frequencyPenalty: 0.15,
      presencePenalty: 0.15,
      reasoning: ReasoningEffort.Minimal,
    }),
    bookPass: Object.freeze({
      temperature: 0.2,
      minP: null,
      frequencyPenalty: null,
      presencePenalty: null,
      reasoning: ReasoningEffort.Low,
    }),
    brainRound: Object.freeze({
      temperature: 0.3,
      minP: null,
      frequencyPenalty: null,
      presencePenalty: null,
      reasoning: ReasoningEffort.Minimal,
    }),
    proseFallback: Object.freeze({
      temperature: 0.7,
      minP: 0.06,
      frequencyPenalty: 0.15,
      presencePenalty: 0.15,
      reasoning: ReasoningEffort.Minimal,
    }),
    logicFallback: Object.freeze({
      temperature: 0.3,
      minP: null,
      frequencyPenalty: null,
      presencePenalty: null,
      reasoning: ReasoningEffort.Minimal,
    }),
  }),
  SamplingKey: 'sampling',
  UpdatedComposerTemp: 0.85,
  ZeroValue: 0,
  TypeErrors: Object.freeze([
    { sampling: null },
    { sampling: [] },
    { sampling: 'bad' },
    { sampling: Object.create({ director: { temperature: 0.4 } }) },
    { sampling: { composer: null } },
    { sampling: { composer: [] } },
    { sampling: { composer: 'bad' } },
    { sampling: { composer: Object.create({ temperature: 0.4 }) } },
    { sampling: { composer: { temperature: '0.7' } } },
    { sampling: { composer: { minP: '0.1' } } },
  ]),
  RangeErrors: Object.freeze([
    { sampling: { unknownSlot: { temperature: 0.5 } } },
    { sampling: { composer: { topP: 0.9 } } },
    { sampling: { composer: { temperature: 2.1 } } },
    { sampling: { composer: { temperature: -0.1 } } },
    { sampling: { composer: { temperature: Number.NaN } } },
    { sampling: { composer: { minP: 1.1 } } },
    { sampling: { composer: { minP: -0.01 } } },
    { sampling: { composer: { minP: Number.POSITIVE_INFINITY } } },
  ]),
  MalformedRows: Object.freeze([
    JSON.stringify('bad-non-object'),
    JSON.stringify({ director: { temperature: 99, minP: 'bad' }, composer: null }),
  ]),
});

describe('SqliteStore per-slot sampling settings', () => {
  it('preserves partial slot updates, persists null clears and zero values, and keeps no-op seq stable', () => {
    const store = new SqliteStore(BrainSettings.MemoryDb);
    try {
      const seqStart = store.getLocalChangeSeq();
      const noOpEmpty = store.updateSettings({ sampling: {} });
      assert.deepEqual(noOpEmpty.sampling.composer, SAMPLING_STORE_SUITE.Defaults.composer);
      assert.equal(store.getLocalChangeSeq(), seqStart);

      const noOpUndefined = store.updateSettings({ sampling: { composer: { temperature: undefined } } });
      assert.deepEqual(noOpUndefined.sampling.composer, SAMPLING_STORE_SUITE.Defaults.composer);
      assert.equal(store.getLocalChangeSeq(), seqStart);

      const partialUpdate = store.updateSettings({
        sampling: { composer: { temperature: SAMPLING_STORE_SUITE.UpdatedComposerTemp } },
      });
      assert.equal(partialUpdate.sampling.composer.temperature, SAMPLING_STORE_SUITE.UpdatedComposerTemp);
      assert.equal(partialUpdate.sampling.composer.minP, SAMPLING_STORE_SUITE.Defaults.composer.minP);
      assert.deepEqual(partialUpdate.sampling.director, SAMPLING_STORE_SUITE.Defaults.director);
      assert.deepEqual(partialUpdate.sampling.main, SAMPLING_STORE_SUITE.Defaults.main);
      const seqAfterPartial = store.getLocalChangeSeq();
      assert.ok(seqAfterPartial > seqStart);

      const clearedAndZero = store.updateSettings({
        sampling: {
          composer: { minP: null },
          director: { temperature: SAMPLING_STORE_SUITE.ZeroValue, minP: SAMPLING_STORE_SUITE.ZeroValue },
        },
      });
      assert.equal(clearedAndZero.sampling.composer.temperature, SAMPLING_STORE_SUITE.UpdatedComposerTemp);
      assert.equal(clearedAndZero.sampling.composer.minP, null);
      assert.equal(clearedAndZero.sampling.director.temperature, SAMPLING_STORE_SUITE.ZeroValue);
      assert.equal(clearedAndZero.sampling.director.minP, SAMPLING_STORE_SUITE.ZeroValue);

      const reloaded = store.getSettings();
      assert.deepEqual(reloaded.sampling, clearedAndZero.sampling);
    } finally {
      store.close();
    }
  });

  it('rejects invalid sampling types, keys, and ranges without bumping change seq, and heals malformed stored rows', () => {
    const store = new SqliteStore(BrainSettings.MemoryDb);
    try {
      const seqBefore = store.getLocalChangeSeq();
      for (const badTypePatch of SAMPLING_STORE_SUITE.TypeErrors) {
        assert.throws(() => store.updateSettings(badTypePatch), TypeError);
      }
      for (const badRangePatch of SAMPLING_STORE_SUITE.RangeErrors) {
        assert.throws(() => store.updateSettings(badRangePatch), RangeError);
      }
      assert.equal(store.getLocalChangeSeq(), seqBefore);
    } finally {
      store.close();
    }

    for (const malformedJson of SAMPLING_STORE_SUITE.MalformedRows) {
      const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), BrainSettings.TempPrefix));
      tempDirs.push(tempDir);
      const dbPath = path.join(tempDir, BrainSettings.DbName);
      const seedStore = new SqliteStore(dbPath);
      seedStore.close();
      const rawDb = new DatabaseSync(dbPath);
      try {
        rawDb.prepare(BrainSettings.InsertSettingSql).run(SAMPLING_STORE_SUITE.SamplingKey, malformedJson);
      } finally {
        rawDb.close();
      }
      const reopened = new SqliteStore(dbPath);
      try {
        const settings = reopened.getSettings();
        assert.deepEqual(settings.sampling.director, SAMPLING_STORE_SUITE.Defaults.director);
        assert.deepEqual(settings.sampling.composer, SAMPLING_STORE_SUITE.Defaults.composer);
      } finally {
        reopened.close();
      }
    }
  });
});

const CAMPAIGN_MODEL_SETTINGS_SUITE = Object.freeze({
  MemoryDb: ':memory:',
  TempPrefix: 'worlds-store-campaign-models-',
  DbName: 'v4-upgrade.sqlite',
  DropModelsSql: 'ALTER TABLE campaigns DROP COLUMN models_json',
  DropSamplingSql: 'ALTER TABLE campaigns DROP COLUMN sampling_json',
  DeleteSettingsSql: 'DELETE FROM settings WHERE key IN (?, ?)',
  SetVersionFourSql: 'PRAGMA user_version = 4',
  ModelsKey: 'models',
  SamplingKey: 'sampling',
  CampaignATitle: 'Campaign Alpha',
  CampaignBTitle: 'Campaign Beta',
  CampaignCTitle: 'Campaign Gamma',
  WizardTitle: 'Wizard Campaign',
  BulkTitlePrefix: 'Bulk Campaign ',
  BulkCount: 55,
  PageLimit: 50,
  ExtraModelA: 'bulk/model-a',
  ExtraModelB: 'bulk/model-b',
  InitialGlobalModels: Object.freeze({
    director: 'global/dir-1',
    composer: 'global/comp-1',
    main: 'global/main-1',
    recurring: 'global/rec-1',
    scribe: 'global/scribe-1',
    pedant: 'global/pedant-1',
    muse: 'global/muse-1',
    bookPass: 'global/book-pass-1',
    brainRound: 'global/brain-1',
    proseFallback: '',
    logicFallback: '',
  }),
  InitialGlobalSampling: Object.freeze({
    director: Object.freeze({
      temperature: 0.4,
      minP: 0.05,
      frequencyPenalty: null,
      presencePenalty: null,
      reasoning: ReasoningEffort.Minimal,
    }),
    composer: Object.freeze({
      temperature: 0.8,
      minP: 0.08,
      frequencyPenalty: 0.15,
      presencePenalty: 0.15,
      reasoning: ReasoningEffort.None,
    }),
    main: Object.freeze({
      temperature: 0.75,
      minP: 0.07,
      frequencyPenalty: 0.15,
      presencePenalty: 0.15,
      reasoning: ReasoningEffort.None,
    }),
    recurring: Object.freeze({
      temperature: 0.72,
      minP: 0.06,
      frequencyPenalty: 0.15,
      presencePenalty: 0.15,
      reasoning: ReasoningEffort.None,
    }),
    scribe: Object.freeze({
      temperature: 0.15,
      minP: null,
      frequencyPenalty: null,
      presencePenalty: null,
      reasoning: ReasoningEffort.Minimal,
    }),
    pedant: Object.freeze({
      temperature: 0.18,
      minP: null,
      frequencyPenalty: null,
      presencePenalty: null,
      reasoning: ReasoningEffort.Minimal,
    }),
    muse: Object.freeze({
      temperature: 0.78,
      minP: 0.06,
      frequencyPenalty: 0.15,
      presencePenalty: 0.15,
      reasoning: ReasoningEffort.Minimal,
    }),
    bookPass: Object.freeze({
      temperature: 0.22,
      minP: null,
      frequencyPenalty: null,
      presencePenalty: null,
      reasoning: ReasoningEffort.Low,
    }),
    brainRound: Object.freeze({
      temperature: 0.25,
      minP: 0.02,
      frequencyPenalty: null,
      presencePenalty: null,
      reasoning: ReasoningEffort.Minimal,
    }),
    proseFallback: Object.freeze({
      temperature: 0.7,
      minP: 0.06,
      frequencyPenalty: 0.15,
      presencePenalty: 0.15,
      reasoning: ReasoningEffort.Minimal,
    }),
    logicFallback: Object.freeze({
      temperature: 0.3,
      minP: null,
      frequencyPenalty: null,
      presencePenalty: null,
      reasoning: ReasoningEffort.Minimal,
    }),
  }),
  NextGlobalModels: Object.freeze({
    director: 'global/dir-2',
    composer: 'global/comp-2',
  }),
  NextGlobalSampling: Object.freeze({
    director: Object.freeze({
      temperature: 0.55,
      minP: null,
      frequencyPenalty: 0.2,
      presencePenalty: -0.1,
      reasoning: ReasoningEffort.Low,
    }),
  }),
  CampaignAModelPatch: Object.freeze({
    director: 'camp-a/dir',
    scribe: '  camp-a/scribe  ',
  }),
  CampaignAModelTrimmedScribe: 'camp-a/scribe',
  CampaignASamplingPatch: Object.freeze({
    director: Object.freeze({
      temperature: 0,
      minP: 0.12,
      frequencyPenalty: 0.1,
      presencePenalty: 0.2,
      reasoning: ReasoningEffort.Medium,
    }),
    composer: Object.freeze({
      temperature: 1.1,
      minP: null,
      frequencyPenalty: 0,
      presencePenalty: 0.3,
      reasoning: ReasoningEffort.Default,
    }),
  }),
  CampaignACreatedDirector: 'created-a/dir',
  WizardDirector: 'wizard/dir',
  WizardSamplingDirector: Object.freeze({
    temperature: 0.1,
    minP: 0.03,
    frequencyPenalty: -0.25,
    presencePenalty: 0.4,
    reasoning: ReasoningEffort.High,
  }),
  ZeroValue: 0,
  OneValue: 1,
  LastBulkIndex: 54,
  BadModelTypePatches: Object.freeze([
    Object.freeze({ models: null }),
    Object.freeze({ models: [] }),
    Object.freeze({ models: { director: 123 } }),
  ]),
  BadModelRangePatches: Object.freeze([
    Object.freeze({ models: { unknownSlot: 'ok/model' } }),
  ]),
});

describe('Per-campaign models and sampling isolation', () => {
  it('upgrades v4 campaigns with and without global settings rows cleanly into isolated snapshots', () => {
    const suite = CAMPAIGN_MODEL_SETTINGS_SUITE;
    for (const seedGlobalRows of [true, false]) {
      const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), suite.TempPrefix));
      tempDirs.push(tempDir);
      const dbPath = path.join(tempDir, suite.DbName);
      const seedStore = new SqliteStore(dbPath);
      let firstCampaignId;
      let secondCampaignId;
      let seqBefore;
      try {
        if (seedGlobalRows) {
          seedStore.updateSettings({
            models: suite.InitialGlobalModels,
            sampling: suite.InitialGlobalSampling,
          });
        }
        firstCampaignId = seedStore.createCampaign({ title: suite.CampaignATitle }).id;
        secondCampaignId = seedStore.createCampaign({ title: suite.CampaignBTitle }).id;
        seqBefore = seedStore.getLocalChangeSeq();
      } finally {
        seedStore.close();
      }

      const rawDb = new DatabaseSync(dbPath);
      try {
        rawDb.exec(suite.DropModelsSql);
        rawDb.exec(suite.DropSamplingSql);
        if (!seedGlobalRows) {
          rawDb.prepare(suite.DeleteSettingsSql).run(suite.ModelsKey, suite.SamplingKey);
        }
        rawDb.exec(suite.SetVersionFourSql);
      } finally {
        rawDb.close();
      }

      const upgraded = new SqliteStore(dbPath);
      try {
        assert.equal(readUserVersion(dbPath), SchemaUpgrades.Latest);
        assert.equal(upgraded.getLocalChangeSeq(), seqBefore);
        const firstAfter = upgraded.getCampaign(firstCampaignId);
        const secondAfter = upgraded.getCampaign(secondCampaignId);
        const expectedModels = seedGlobalRows
          ? suite.InitialGlobalModels
          : Object.fromEntries(BrainSettings.SlotKeys.map((slotKey) => [slotKey, BrainSettings.Blank]));
        const expectedSampling = seedGlobalRows ? suite.InitialGlobalSampling : SAMPLING_STORE_SUITE.Defaults;
        assert.deepEqual(firstAfter.models, expectedModels);
        assert.deepEqual(firstAfter.sampling, expectedSampling);
        assert.deepEqual(secondAfter.models, expectedModels);
        assert.deepEqual(secondAfter.sampling, expectedSampling);

        upgraded.updateCampaign(firstCampaignId, {
          models: { director: suite.CampaignAModelPatch.director },
        });
        assert.equal(upgraded.getCampaign(firstCampaignId).models.director, suite.CampaignAModelPatch.director);
        assert.equal(upgraded.getCampaign(secondCampaignId).models.director, expectedModels.director);
        assert.equal(upgraded.getSettings().models.director, expectedModels.director);
      } finally {
        upgraded.close();
      }
    }
  });

  it('snapshots defaults on create, isolates campaign edits from other campaigns and globals, and validates patches', () => {
    const suite = CAMPAIGN_MODEL_SETTINGS_SUITE;
    const store = new SqliteStore(suite.MemoryDb);
    try {
      store.updateSettings({
        models: suite.InitialGlobalModels,
        sampling: suite.InitialGlobalSampling,
      });

      const campA = store.createCampaign({ title: suite.CampaignATitle });
      const campB = store.createCampaign({ title: suite.CampaignBTitle });
      assert.deepEqual(campA.models, suite.InitialGlobalModels);
      assert.deepEqual(campA.sampling, suite.InitialGlobalSampling);
      assert.deepEqual(campB.models, suite.InitialGlobalModels);
      assert.deepEqual(campB.sampling, suite.InitialGlobalSampling);

      const updatedA = store.updateCampaign(campA.id, {
        models: suite.CampaignAModelPatch,
        sampling: suite.CampaignASamplingPatch,
      });
      assert.equal(updatedA.models.director, suite.CampaignAModelPatch.director);
      assert.equal(updatedA.models.scribe, suite.CampaignAModelTrimmedScribe);
      assert.equal(updatedA.models.composer, suite.InitialGlobalModels.composer);
      assert.deepEqual(updatedA.sampling.director, suite.CampaignASamplingPatch.director);
      assert.deepEqual(updatedA.sampling.composer, suite.CampaignASamplingPatch.composer);
      assert.deepEqual(updatedA.sampling.main, suite.InitialGlobalSampling.main);

      assert.deepEqual(store.getCampaign(campB.id).models, suite.InitialGlobalModels);
      assert.deepEqual(store.getCampaign(campB.id).sampling, suite.InitialGlobalSampling);
      assert.deepEqual(store.getSettings().models, suite.InitialGlobalModels);
      assert.deepEqual(store.getSettings().sampling, suite.InitialGlobalSampling);

      store.updateSettings({
        models: suite.NextGlobalModels,
        sampling: suite.NextGlobalSampling,
      });
      assert.equal(store.getCampaign(campA.id).models.director, suite.CampaignAModelPatch.director);
      assert.equal(store.getCampaign(campB.id).models.director, suite.InitialGlobalModels.director);

      const campC = store.createCampaign({ title: suite.CampaignCTitle });
      assert.equal(campC.models.director, suite.NextGlobalModels.director);
      assert.equal(campC.models.composer, suite.NextGlobalModels.composer);
      assert.deepEqual(campC.sampling.director, suite.NextGlobalSampling.director);

      const overrideCamp = store.createCampaign({
        title: suite.CampaignATitle,
        models: { director: suite.CampaignACreatedDirector },
        sampling: { director: suite.WizardSamplingDirector },
      });
      assert.equal(overrideCamp.models.director, suite.CampaignACreatedDirector);
      assert.equal(overrideCamp.models.composer, suite.NextGlobalModels.composer);
      assert.deepEqual(overrideCamp.sampling.director, suite.WizardSamplingDirector);

      const wizardResult = store.createCampaignFromWizard({
        title: suite.WizardTitle,
        models: { director: suite.WizardDirector },
        sampling: { director: suite.WizardSamplingDirector },
      });
      assert.equal(wizardResult.campaign.models.director, suite.WizardDirector);
      assert.deepEqual(wizardResult.campaign.sampling.director, suite.WizardSamplingDirector);

      for (const badPatch of [...suite.BadModelTypePatches, ...SAMPLING_STORE_SUITE.TypeErrors]) {
        assert.throws(() => store.createCampaign({ title: suite.CampaignATitle, ...badPatch }), TypeError);
        assert.throws(() => store.updateCampaign(campB.id, badPatch), TypeError);
      }
      for (const badPatch of [...suite.BadModelRangePatches, ...SAMPLING_STORE_SUITE.RangeErrors]) {
        assert.throws(() => store.createCampaign({ title: suite.CampaignATitle, ...badPatch }), RangeError);
        assert.throws(() => store.updateCampaign(campB.id, badPatch), RangeError);
      }
      assert.deepEqual(store.getCampaign(campB.id).models, suite.InitialGlobalModels);
      assert.deepEqual(store.getCampaign(campB.id).sampling, suite.InitialGlobalSampling);
    } finally {
      store.close();
    }
  });

  it('collects deduplicated campaign models past the 50-campaign page cap via listAllCampaignModels', () => {
    const suite = CAMPAIGN_MODEL_SETTINGS_SUITE;
    const store = new SqliteStore(suite.MemoryDb);
    try {
      for (let index = suite.ZeroValue; index < suite.BulkCount; index += suite.OneValue) {
        const models = index === suite.ZeroValue
          ? { director: suite.ExtraModelA, scribe: suite.ExtraModelA }
          : (index === suite.LastBulkIndex ? { director: suite.ExtraModelB } : undefined);
        store.createCampaign({
          title: `${suite.BulkTitlePrefix}${index}`,
          models,
        });
      }
      const firstPage = store.listCampaigns({ limit: suite.PageLimit });
      assert.equal(firstPage.items.length, suite.PageLimit);
      const allModels = store.listAllCampaignModels();
      assert.equal(allModels.includes(suite.ExtraModelA), true);
      assert.equal(allModels.includes(suite.ExtraModelB), true);
      assert.equal(new Set(allModels).size, allModels.length);
    } finally {
      store.close();
    }
  });
});

const DISMISS_ALL_FINDINGS_STORE_SUITE = Object.freeze({
  SuiteName: 'SqliteStore dismissAllOpenFindings',
  TestBehavior: 'dismisses only open findings in target campaign, preserves resolved/other-campaign findings, freezes result, and bumps local_change_seq only when rows change',
  TestValidation: 'rejects empty, whitespace, and non-string campaignId with RangeError',
  MemoryDb: ':memory:',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  CampaignOneTitle: 'Bulk Dismiss One',
  CampaignTwoTitle: 'Bulk Dismiss Two',
  LocationStudy: 'Study',
  LocationHarbor: 'Harbor',
  SceneOne: 1,
  UserPrompt: 'Check the ledger.',
  AssistantReply: 'Ink stains the page.',
  NarratorName: 'Narrator',
  FindingOneSummary: 'Open finding one.',
  FindingTwoSummary: 'Open finding two.',
  FindingRuledSummary: 'Ruled finding.',
  FindingToldSummary: 'Told finding.',
  OtherCampaignSummary: 'Other campaign open finding.',
  InvalidCampaignIds: Object.freeze(['', '   ', '\t\n', null, undefined, 42, {}]),
});

describe(DISMISS_ALL_FINDINGS_STORE_SUITE.SuiteName, () => {
  /**
   * @param {SqliteStore} store
   * @param {string} campaignId
   * @param {string} location
   * @returns {object}
   * @throws {Error}
   */
  function commitSampleTurnPair(store, campaignId, location) {
    const suite = DISMISS_ALL_FINDINGS_STORE_SUITE;
    return store.commitTurnPair({
      campaignId,
      userTurn: { mode: TurnMode.Normal, rawText: suite.UserPrompt },
      userBeat: { speakerType: SpeakerType.Narrator, characterId: null, speakerName: suite.NarratorName, text: suite.UserPrompt },
      assistantTurn: { mode: TurnMode.Normal, rawText: suite.AssistantReply },
      assistantBeats: [{ speakerType: SpeakerType.Narrator, characterId: null, speakerName: suite.NarratorName, text: suite.AssistantReply }],
      nextSceneState: buildSceneState(location, suite.SceneOne, []),
    });
  }

  it(DISMISS_ALL_FINDINGS_STORE_SUITE.TestBehavior, () => {
    const suite = DISMISS_ALL_FINDINGS_STORE_SUITE;
    const store = new SqliteStore(suite.MemoryDb);
    try {
      const campaignOne = store.createCampaign({ title: suite.CampaignOneTitle });
      const campaignTwo = store.createCampaign({ title: suite.CampaignTwoTitle });
      const pairOne = commitSampleTurnPair(store, campaignOne.id, suite.LocationStudy);
      const pairTwo = commitSampleTurnPair(store, campaignTwo.id, suite.LocationHarbor);

      const insertedOne = store.insertFindings(campaignOne.id, pairOne.assistantTurn.id, [
        { kind: FindingKind.Contradiction, summary: suite.FindingOneSummary },
        { kind: FindingKind.NameMismatch, summary: suite.FindingTwoSummary },
        { kind: FindingKind.Contradiction, summary: suite.FindingRuledSummary },
        { kind: FindingKind.SecretLeak, summary: suite.FindingToldSummary },
      ]);
      store.resolveFinding(campaignOne.id, insertedOne[suite.Two].id, FindingStatus.Ruled);
      store.resolveFinding(campaignOne.id, insertedOne[suite.Three].id, FindingStatus.Told);

      store.insertFindings(campaignTwo.id, pairTwo.assistantTurn.id, [
        { kind: FindingKind.Contradiction, summary: suite.OtherCampaignSummary },
      ]);

      const seqBeforeDismiss = store.getLocalChangeSeq();
      const firstResult = store.dismissAllOpenFindings(campaignOne.id);
      assert.deepEqual(firstResult, { dismissed: suite.Two });
      assert.equal(Object.isFrozen(firstResult), true);
      assert.equal(store.getLocalChangeSeq(), seqBeforeDismiss + suite.One);

      assert.equal(store.listFindings(campaignOne.id, { status: FindingStatus.Open }).total, suite.Zero);
      assert.equal(store.listFindings(campaignOne.id, { status: FindingStatus.Dismissed }).total, suite.Two);
      assert.equal(store.listFindings(campaignOne.id, { status: FindingStatus.Ruled }).total, suite.One);
      assert.equal(store.listFindings(campaignOne.id, { status: FindingStatus.Told }).total, suite.One);
      assert.equal(store.listFindings(campaignTwo.id, { status: FindingStatus.Open }).total, suite.One);

      const seqBeforeZero = store.getLocalChangeSeq();
      const secondResult = store.dismissAllOpenFindings(campaignOne.id);
      assert.deepEqual(secondResult, { dismissed: suite.Zero });
      assert.equal(Object.isFrozen(secondResult), true);
      assert.equal(store.getLocalChangeSeq(), seqBeforeZero);
    } finally {
      store.close();
    }
  });

  it(DISMISS_ALL_FINDINGS_STORE_SUITE.TestValidation, () => {
    const suite = DISMISS_ALL_FINDINGS_STORE_SUITE;
    const store = new SqliteStore(suite.MemoryDb);
    try {
      for (const badId of suite.InvalidCampaignIds) {
        assert.throws(() => store.dismissAllOpenFindings(badId), RangeError);
      }
    } finally {
      store.close();
    }
  });
});

const SECRET_PREMISE_STORE_SUITE = Object.freeze({
  SuiteName: 'SqliteStore secretPremise persistence and v6 upgrade',
  TestUpgrade: 'upgrades a v5 database to v6 with secret_premise, preserves premise, defaults secretPremise to empty, and does not bump local_change_seq',
  TestCrud: 'persists multiline secretPremise on create, update, and wizard create, defaults omitted values, preserves on unrelated patch, and rejects non-strings',
  MemoryDb: ':memory:',
  TempPrefix: 'worlds-store-secret-premise-',
  DbName: 'v5-upgrade.sqlite',
  DropSecretPremiseSql: 'ALTER TABLE campaigns DROP COLUMN secret_premise',
  SetVersionFiveSql: 'PRAGMA user_version = 5',
  ExpectedLatest: 35,
  EmptyText: '',
  Newline: '\n',
  CampaignTitle: 'Lantern Harbor',
  OtherCampaignTitle: 'Omitted Secret',
  WizardTitle: 'Wizard Secret',
  PublicPremise: 'A quiet harbor town.',
  SecretPremiseLineOne: 'The harbormaster runs a smuggling ring.',
  SecretPremiseLineTwo: 'Only the player knows the signal.',
  UpdatedSecretPremise: 'Line one updated.\nLine two updated.',
  UpdatedStyleNotes: 'Tense noir.',
  WizardSecretPremise: 'Wizard hidden line 1.\nWizard hidden line 2.',
  InvalidValues: Object.freeze([123, null, Object.freeze({}), Object.freeze([]), true]),
});

describe(SECRET_PREMISE_STORE_SUITE.SuiteName, () => {
  it(SECRET_PREMISE_STORE_SUITE.TestUpgrade, () => {
    const suite = SECRET_PREMISE_STORE_SUITE;
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), suite.TempPrefix));
    tempDirs.push(tempDir);
    const dbPath = path.join(tempDir, suite.DbName);
    const seedStore = new SqliteStore(dbPath);
    let campaignId;
    let seqBefore;
    try {
      campaignId = seedStore.createCampaign({
        title: suite.CampaignTitle,
        premise: suite.PublicPremise,
      }).id;
      seqBefore = seedStore.getLocalChangeSeq();
    } finally {
      seedStore.close();
    }

    const rawDb = new DatabaseSync(dbPath);
    try {
      rawDb.exec(suite.DropSecretPremiseSql);
      rawDb.exec(suite.SetVersionFiveSql);
    } finally {
      rawDb.close();
    }

    const upgraded = new SqliteStore(dbPath);
    try {
      assert.equal(readUserVersion(dbPath), suite.ExpectedLatest);
      assert.equal(upgraded.getLocalChangeSeq(), seqBefore);
      const campaign = upgraded.getCampaign(campaignId);
      assert.equal(campaign.premise, suite.PublicPremise);
      assert.equal(campaign.secretPremise, suite.EmptyText);
    } finally {
      upgraded.close();
    }
  });

  it(SECRET_PREMISE_STORE_SUITE.TestCrud, () => {
    const suite = SECRET_PREMISE_STORE_SUITE;
    const multilineSecret = `${suite.SecretPremiseLineOne}${suite.Newline}${suite.SecretPremiseLineTwo}`;
    const store = new SqliteStore(suite.MemoryDb);
    try {
      const createdWithSecret = store.createCampaign({
        title: suite.CampaignTitle,
        premise: suite.PublicPremise,
        secretPremise: multilineSecret,
      });
      assert.equal(createdWithSecret.secretPremise, multilineSecret);
      assert.equal(store.getCampaign(createdWithSecret.id).secretPremise, multilineSecret);

      const createdOmitted = store.createCampaign({ title: suite.OtherCampaignTitle });
      assert.equal(createdOmitted.secretPremise, suite.EmptyText);
      assert.equal(store.getCampaign(createdOmitted.id).secretPremise, suite.EmptyText);

      const patchedStyleOnly = store.updateCampaign(createdWithSecret.id, {
        styleNotes: suite.UpdatedStyleNotes,
      });
      assert.equal(patchedStyleOnly.secretPremise, multilineSecret);

      const patchedSecret = store.updateCampaign(createdWithSecret.id, {
        secretPremise: suite.UpdatedSecretPremise,
      });
      assert.equal(patchedSecret.secretPremise, suite.UpdatedSecretPremise);
      assert.equal(store.getCampaign(createdWithSecret.id).secretPremise, suite.UpdatedSecretPremise);

      const wizardCreated = store.createCampaignFromWizard({
        title: suite.WizardTitle,
        premise: suite.PublicPremise,
        secretPremise: suite.WizardSecretPremise,
      });
      assert.equal(wizardCreated.campaign.secretPremise, suite.WizardSecretPremise);
      assert.equal(store.getCampaign(wizardCreated.campaign.id).secretPremise, suite.WizardSecretPremise);

      const wizardOmitted = store.createCampaignFromWizard({ title: suite.OtherCampaignTitle });
      assert.equal(wizardOmitted.campaign.secretPremise, suite.EmptyText);

      for (const badValue of suite.InvalidValues) {
        assert.throws(
          () => store.createCampaign({ title: suite.CampaignTitle, secretPremise: badValue }),
          TypeError,
        );
        assert.throws(
          () => store.updateCampaign(createdWithSecret.id, { secretPremise: badValue }),
          TypeError,
        );
        assert.throws(
          () => store.createCampaignFromWizard({ title: suite.WizardTitle, secretPremise: badValue }),
          TypeError,
        );
      }
      assert.equal(store.getCampaign(createdWithSecret.id).secretPremise, suite.UpdatedSecretPremise);
    } finally {
      store.close();
    }
  });
});

const WAVE_4_PROSE_STORE_SUITE = Object.freeze({
  SuiteName: 'Wave 4 prose enums, v7 schema upgrade, and SqliteStore prose persistence',
  TestEnums: 'freezes ReplyLength, ProsePov, ProseTense, and ReasoningEffort, maps all labels, and throws RangeError on invalid values',
  TestUpgrade: 'upgrades v6 and partially upgraded v6 databases to v7 with default prose fields without bumping local_change_seq',
  TestCrudAndValidation: 'persists and validates replyLength, prosePov, proseTense, and 2000-codepoint proseSample across create, update, and wizard create',
  MemoryDb: ':memory:',
  TempPrefix: 'worlds-store-wave4-prose-',
  FullUpgradeDbName: 'v6-full-upgrade.sqlite',
  PartialUpgradeDbName: 'v6-partial-upgrade.sqlite',
  ExpectedLatest: 35,
  EmptyText: '',
  CampaignTitle: 'Ashen Spire',
  OtherCampaignTitle: 'Default Prose',
  WizardTitle: 'Wizard Prose',
  PublicPremise: 'A salt-crusted lighthouse.',
  StyleNotes: 'Sparse sentences.',
  AstralChar: '\u{1D49C}',
  SamplePrefix: 'Line 1\nLine 2\r\n\t"Quoted" \'single\' <angle> & ',
  MaxCodepoints: 2000,
  OverLimitCodepoints: 2001,
  WizardProseSample: 'Wizard prose sample.\nSecond line with <tag-like> words.',
  UpdatedProseSample: 'Updated prose sample.\nRain on slate.',
  InvalidEnumValues: Object.freeze(['invalid', 'toString', '__proto__', null, 42, '']),
  EnumFields: Object.freeze([
    SqliteStore.Settings.ProseKeys.ReplyLength,
    SqliteStore.Settings.ProseKeys.ProsePov,
    SqliteStore.Settings.ProseKeys.ProseTense,
  ]),
  InvalidSampleTypes: Object.freeze([123, null, Object.freeze({}), Object.freeze([]), true]),
  ForbiddenSampleChars: Object.freeze(['\u0000', '\u0007', '\u000b', '\u000c', '\u001b', '\u007f']),
  DropAllProseColumnsSql: `
    ALTER TABLE campaigns DROP COLUMN reply_length;
    ALTER TABLE campaigns DROP COLUMN prose_pov;
    ALTER TABLE campaigns DROP COLUMN prose_tense;
    ALTER TABLE campaigns DROP COLUMN prose_sample;
  `,
  DropPartialProseColumnsSql: `
    ALTER TABLE campaigns DROP COLUMN prose_pov;
    ALTER TABLE campaigns DROP COLUMN prose_tense;
    ALTER TABLE campaigns DROP COLUMN prose_sample;
  `,
  SetVersionSixSql: 'PRAGMA user_version = 6',
  ExpectedReplyLengthLabels: Object.freeze({
    [ReplyLength.Compact]: 'Compact',
    [ReplyLength.Standard]: 'Standard',
    [ReplyLength.Detailed]: 'Detailed',
    [ReplyLength.Novelistic]: 'Novelistic',
  }),
  ExpectedProsePovLabels: Object.freeze({
    [ProsePov.ThirdPerson]: 'Third person',
    [ProsePov.SecondPerson]: 'Second person',
  }),
  ExpectedProseTenseLabels: Object.freeze({
    [ProseTense.Past]: 'Past',
    [ProseTense.Present]: 'Present',
  }),
  ExpectedReasoningLabels: Object.freeze({
    [ReasoningEffort.Default]: 'Provider default',
    [ReasoningEffort.None]: 'Off (none)',
    [ReasoningEffort.Minimal]: 'Minimal',
    [ReasoningEffort.Low]: 'Low',
    [ReasoningEffort.Medium]: 'Medium',
    [ReasoningEffort.High]: 'High',
  }),
});

describe(WAVE_4_PROSE_STORE_SUITE.SuiteName, () => {
  it(WAVE_4_PROSE_STORE_SUITE.TestEnums, () => {
    const suite = WAVE_4_PROSE_STORE_SUITE;
    const enumSpecs = [
      { enumObj: ReplyLength, labels: suite.ExpectedReplyLengthLabels, defaultValue: ReplyLength.Detailed },
      { enumObj: ProsePov, labels: suite.ExpectedProsePovLabels, defaultValue: ProsePov.ThirdPerson },
      { enumObj: ProseTense, labels: suite.ExpectedProseTenseLabels, defaultValue: ProseTense.Past },
      { enumObj: ReasoningEffort, labels: suite.ExpectedReasoningLabels, defaultValue: ReasoningEffort.Default },
    ];
    for (const spec of enumSpecs) {
      assert.equal(Object.isFrozen(spec.enumObj), true);
      assert.equal(Object.isFrozen(spec.enumObj.AllValues), true);
      assert.equal(spec.enumObj.Default, spec.defaultValue);
      assert.deepEqual(spec.enumObj.AllValues, Object.keys(spec.labels));
      for (const value of spec.enumObj.AllValues) {
        assert.equal(spec.enumObj.label(value), spec.labels[value]);
      }
      for (const badValue of suite.InvalidEnumValues) {
        assert.throws(() => spec.enumObj.label(badValue), RangeError);
      }
    }
  });

  it(WAVE_4_PROSE_STORE_SUITE.TestUpgrade, () => {
    const suite = WAVE_4_PROSE_STORE_SUITE;
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), suite.TempPrefix));
    tempDirs.push(tempDir);

    const migrationPlans = [
      { dbName: suite.FullUpgradeDbName, dropSql: suite.DropAllProseColumnsSql },
      { dbName: suite.PartialUpgradeDbName, dropSql: suite.DropPartialProseColumnsSql },
    ];
    for (const plan of migrationPlans) {
      const dbPath = path.join(tempDir, plan.dbName);
      const seedStore = new SqliteStore(dbPath);
      let campaignId;
      let seqBefore;
      try {
        campaignId = seedStore.createCampaign({
          title: suite.CampaignTitle,
          premise: suite.PublicPremise,
          styleNotes: suite.StyleNotes,
        }).id;
        seqBefore = seedStore.getLocalChangeSeq();
      } finally {
        seedStore.close();
      }

      const rawDb = new DatabaseSync(dbPath);
      try {
        rawDb.exec(plan.dropSql);
        rawDb.exec(suite.SetVersionSixSql);
      } finally {
        rawDb.close();
      }

      const upgraded = new SqliteStore(dbPath);
      try {
        assert.equal(readUserVersion(dbPath), suite.ExpectedLatest);
        assert.equal(upgraded.getLocalChangeSeq(), seqBefore);
        const campaign = upgraded.getCampaign(campaignId);
        assert.equal(campaign.title, suite.CampaignTitle);
        assert.equal(campaign.premise, suite.PublicPremise);
        assert.equal(campaign.styleNotes, suite.StyleNotes);
        assert.equal(campaign.replyLength, ReplyLength.Default);
        assert.equal(campaign.prosePov, ProsePov.Default);
        assert.equal(campaign.proseTense, ProseTense.Default);
        assert.equal(campaign.proseSample, suite.EmptyText);
      } finally {
        upgraded.close();
      }
    }
  });

  it(WAVE_4_PROSE_STORE_SUITE.TestCrudAndValidation, () => {
    const suite = WAVE_4_PROSE_STORE_SUITE;
    const prefixCodepoints = Array.from(suite.SamplePrefix).length;
    const maxSample = `${suite.SamplePrefix}${suite.AstralChar.repeat(suite.MaxCodepoints - prefixCodepoints)}`;
    const overLimitSample = `${suite.SamplePrefix}${suite.AstralChar.repeat(suite.OverLimitCodepoints - prefixCodepoints)}`;
    assert.equal(Array.from(maxSample).length, suite.MaxCodepoints);
    assert.equal(Array.from(overLimitSample).length, suite.OverLimitCodepoints);

    const store = new SqliteStore(suite.MemoryDb);
    try {
      const createdDefault = store.createCampaign({ title: suite.OtherCampaignTitle });
      assert.equal(createdDefault.replyLength, ReplyLength.Default);
      assert.equal(createdDefault.prosePov, ProsePov.Default);
      assert.equal(createdDefault.proseTense, ProseTense.Default);
      assert.equal(createdDefault.proseSample, suite.EmptyText);

      const createdCustom = store.createCampaign({
        title: suite.CampaignTitle,
        replyLength: ReplyLength.Compact,
        prosePov: ProsePov.SecondPerson,
        proseTense: ProseTense.Present,
        proseSample: maxSample,
      });
      assert.equal(createdCustom.replyLength, ReplyLength.Compact);
      assert.equal(createdCustom.prosePov, ProsePov.SecondPerson);
      assert.equal(createdCustom.proseTense, ProseTense.Present);
      assert.equal(createdCustom.proseSample, maxSample);
      const reloadedCustom = store.getCampaign(createdCustom.id);
      assert.equal(reloadedCustom.replyLength, ReplyLength.Compact);
      assert.equal(reloadedCustom.prosePov, ProsePov.SecondPerson);
      assert.equal(reloadedCustom.proseTense, ProseTense.Present);
      assert.equal(reloadedCustom.proseSample, maxSample);

      const unrelatedPatch = store.updateCampaign(createdCustom.id, { styleNotes: suite.StyleNotes });
      assert.equal(unrelatedPatch.replyLength, ReplyLength.Compact);
      assert.equal(unrelatedPatch.prosePov, ProsePov.SecondPerson);
      assert.equal(unrelatedPatch.proseTense, ProseTense.Present);
      assert.equal(unrelatedPatch.proseSample, maxSample);

      const updatedProse = store.updateCampaign(createdCustom.id, {
        replyLength: ReplyLength.Novelistic,
        prosePov: ProsePov.ThirdPerson,
        proseTense: ProseTense.Past,
        proseSample: suite.UpdatedProseSample,
      });
      assert.equal(updatedProse.replyLength, ReplyLength.Novelistic);
      assert.equal(updatedProse.prosePov, ProsePov.ThirdPerson);
      assert.equal(updatedProse.proseTense, ProseTense.Past);
      assert.equal(updatedProse.proseSample, suite.UpdatedProseSample);

      const wizardCreated = store.createCampaignFromWizard({
        title: suite.WizardTitle,
        replyLength: ReplyLength.Standard,
        prosePov: ProsePov.SecondPerson,
        proseTense: ProseTense.Present,
        proseSample: suite.WizardProseSample,
      });
      assert.equal(wizardCreated.campaign.replyLength, ReplyLength.Standard);
      assert.equal(wizardCreated.campaign.prosePov, ProsePov.SecondPerson);
      assert.equal(wizardCreated.campaign.proseTense, ProseTense.Present);
      assert.equal(wizardCreated.campaign.proseSample, suite.WizardProseSample);

      for (const fieldName of suite.EnumFields) {
        for (const badEnum of suite.InvalidEnumValues) {
          assert.throws(
            () => store.createCampaign({ title: suite.CampaignTitle, [fieldName]: badEnum }),
            RangeError,
          );
          assert.throws(
            () => store.updateCampaign(createdCustom.id, { [fieldName]: badEnum }),
            RangeError,
          );
          assert.throws(
            () => store.createCampaignFromWizard({ title: suite.WizardTitle, [fieldName]: badEnum }),
            RangeError,
          );
        }
      }

      for (const badType of suite.InvalidSampleTypes) {
        assert.throws(
          () => store.createCampaign({ title: suite.CampaignTitle, proseSample: badType }),
          TypeError,
        );
        assert.throws(
          () => store.updateCampaign(createdCustom.id, { proseSample: badType }),
          TypeError,
        );
        assert.throws(
          () => store.createCampaignFromWizard({ title: suite.WizardTitle, proseSample: badType }),
          TypeError,
        );
      }

      const rangeInvalidSamples = [
        overLimitSample,
        ...suite.ForbiddenSampleChars.map((badChar) => `${suite.StyleNotes}${badChar}`),
      ];
      for (const badSample of rangeInvalidSamples) {
        assert.throws(
          () => store.createCampaign({ title: suite.CampaignTitle, proseSample: badSample }),
          RangeError,
        );
        assert.throws(
          () => store.updateCampaign(createdCustom.id, { proseSample: badSample }),
          RangeError,
        );
        assert.throws(
          () => store.createCampaignFromWizard({ title: suite.WizardTitle, proseSample: badSample }),
          RangeError,
        );
      }

      const persistedAfterErrors = store.getCampaign(createdCustom.id);
      assert.equal(persistedAfterErrors.replyLength, ReplyLength.Novelistic);
      assert.equal(persistedAfterErrors.prosePov, ProsePov.ThirdPerson);
      assert.equal(persistedAfterErrors.proseTense, ProseTense.Past);
      assert.equal(persistedAfterErrors.proseSample, suite.UpdatedProseSample);
    } finally {
      store.close();
    }
  });
});

const WAVE_4_SAMPLING_STORE_SUITE = Object.freeze({
  SuiteName: 'Wave 4 per-slot frequencyPenalty, presencePenalty, and reasoning normalization and validation',
  TestLegacy: 'preserves legacy temperature and minP while inheriting Wave 4 defaults across normalizeSampling and SQLite reads',
  TestBoundsAndErrors: 'normalizes -0 to 0, accepts boundary penalties and all ReasoningEffort values, and rejects invalid penalties and reasoning without bumping local_change_seq',
  MemoryDb: ':memory:',
  TempPrefix: 'worlds-store-w4-sampling-',
  DbName: 'legacy-sampling.sqlite',
  SamplingKey: 'sampling',
  UpdateCampaignSamplingSql: 'UPDATE campaigns SET sampling_json = ? WHERE id = ?',
  CampaignTitle: 'Legacy Sampling Campaign',
  LegacyTemperature: 0.9,
  LegacyMinP: 0.1,
  LegacyDirectorTemperature: 0.45,
  LegacyDirectorMinP: 0.04,
  NegativeZero: -0,
  PositiveZero: 0,
  BoundaryLow: -2,
  BoundaryHigh: 2,
  DefaultProsePenalty: 0.15,
  InvalidPenaltyTypePatches: Object.freeze([
    Object.freeze({ composer: Object.freeze({ frequencyPenalty: '0.1' }) }),
    Object.freeze({ composer: Object.freeze({ frequencyPenalty: {} }) }),
    Object.freeze({ composer: Object.freeze({ presencePenalty: true }) }),
    Object.freeze({ composer: Object.freeze({ presencePenalty: [] }) }),
    Object.freeze({ director: Object.freeze({ reasoning: null }) }),
    Object.freeze({ director: Object.freeze({ reasoning: 123 }) }),
    Object.freeze({ director: Object.freeze({ reasoning: {} }) }),
    Object.freeze({ director: Object.freeze({ reasoning: true }) }),
  ]),
  InvalidPenaltyRangePatches: Object.freeze([
    Object.freeze({ composer: Object.freeze({ frequencyPenalty: -2.01 }) }),
    Object.freeze({ composer: Object.freeze({ frequencyPenalty: 2.01 }) }),
    Object.freeze({ composer: Object.freeze({ frequencyPenalty: Number.NaN }) }),
    Object.freeze({ composer: Object.freeze({ frequencyPenalty: Number.POSITIVE_INFINITY }) }),
    Object.freeze({ composer: Object.freeze({ presencePenalty: -2.01 }) }),
    Object.freeze({ composer: Object.freeze({ presencePenalty: 2.01 }) }),
    Object.freeze({ composer: Object.freeze({ presencePenalty: Number.NEGATIVE_INFINITY }) }),
    Object.freeze({ director: Object.freeze({ reasoning: 'turbo' }) }),
    Object.freeze({ director: Object.freeze({ reasoning: 'toString' }) }),
    Object.freeze({ director: Object.freeze({ reasoning: '__proto__' }) }),
    Object.freeze({ director: Object.freeze({ reasoning: '' }) }),
  ]),
});

describe(WAVE_4_SAMPLING_STORE_SUITE.SuiteName, () => {
  it(WAVE_4_SAMPLING_STORE_SUITE.TestLegacy, () => {
    const suite = WAVE_4_SAMPLING_STORE_SUITE;
    const legacyBlob = {
      composer: { temperature: suite.LegacyTemperature, minP: suite.LegacyMinP },
      main: { temperature: suite.LegacyTemperature, minP: suite.LegacyMinP },
      recurring: { temperature: suite.LegacyTemperature, minP: suite.LegacyMinP },
      director: { temperature: suite.LegacyDirectorTemperature, minP: suite.LegacyDirectorMinP },
      scribe: { temperature: suite.LegacyDirectorTemperature, minP: null },
      brainRound: { temperature: suite.LegacyDirectorTemperature, minP: null },
    };

    const normalizedDirect = CampaignModelSettings.normalizeSampling(legacyBlob);
    assert.deepEqual(normalizedDirect.composer, {
      temperature: suite.LegacyTemperature,
      minP: suite.LegacyMinP,
      frequencyPenalty: suite.DefaultProsePenalty,
      presencePenalty: suite.DefaultProsePenalty,
      reasoning: ReasoningEffort.Minimal,
    });
    assert.deepEqual(normalizedDirect.main, {
      temperature: suite.LegacyTemperature,
      minP: suite.LegacyMinP,
      frequencyPenalty: suite.DefaultProsePenalty,
      presencePenalty: suite.DefaultProsePenalty,
      reasoning: ReasoningEffort.Minimal,
    });
    assert.deepEqual(normalizedDirect.recurring, {
      temperature: suite.LegacyTemperature,
      minP: suite.LegacyMinP,
      frequencyPenalty: suite.DefaultProsePenalty,
      presencePenalty: suite.DefaultProsePenalty,
      reasoning: ReasoningEffort.None,
    });
    assert.deepEqual(normalizedDirect.director, {
      temperature: suite.LegacyDirectorTemperature,
      minP: suite.LegacyDirectorMinP,
      frequencyPenalty: null,
      presencePenalty: null,
      reasoning: ReasoningEffort.Minimal,
    });
    assert.deepEqual(normalizedDirect.scribe, {
      temperature: suite.LegacyDirectorTemperature,
      minP: null,
      frequencyPenalty: null,
      presencePenalty: null,
      reasoning: ReasoningEffort.Minimal,
    });
    assert.deepEqual(normalizedDirect.brainRound, {
      temperature: suite.LegacyDirectorTemperature,
      minP: null,
      frequencyPenalty: null,
      presencePenalty: null,
      reasoning: ReasoningEffort.Minimal,
    });

    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), suite.TempPrefix));
    tempDirs.push(tempDir);
    const dbPath = path.join(tempDir, suite.DbName);
    const seedStore = new SqliteStore(dbPath);
    let campaignId;
    try {
      campaignId = seedStore.createCampaign({ title: suite.CampaignTitle }).id;
    } finally {
      seedStore.close();
    }

    const rawDb = new DatabaseSync(dbPath);
    try {
      rawDb.prepare(BrainSettings.InsertSettingSql).run(suite.SamplingKey, JSON.stringify(legacyBlob));
      rawDb.prepare(suite.UpdateCampaignSamplingSql).run(JSON.stringify(legacyBlob), campaignId);
    } finally {
      rawDb.close();
    }

    const reopened = new SqliteStore(dbPath);
    try {
      const globalLoaded = reopened.getSettings();
      assert.deepEqual(globalLoaded.sampling, normalizedDirect);
      const campaignLoaded = reopened.getCampaign(campaignId);
      assert.deepEqual(campaignLoaded.sampling, normalizedDirect);
    } finally {
      reopened.close();
    }
  });

  it(WAVE_4_SAMPLING_STORE_SUITE.TestBoundsAndErrors, () => {
    const suite = WAVE_4_SAMPLING_STORE_SUITE;
    const negZeroNormalized = CampaignModelSettings.normalizeSampling({
      composer: { frequencyPenalty: suite.NegativeZero, presencePenalty: suite.NegativeZero },
    });
    assert.equal(Object.is(negZeroNormalized.composer.frequencyPenalty, suite.PositiveZero), true);
    assert.equal(Object.is(negZeroNormalized.composer.presencePenalty, suite.PositiveZero), true);

    const store = new SqliteStore(suite.MemoryDb);
    try {
      const camp = store.createCampaign({ title: suite.CampaignTitle });
      const mergedNegZero = store.updateCampaign(camp.id, {
        sampling: {
          composer: { frequencyPenalty: suite.NegativeZero, presencePenalty: suite.NegativeZero },
        },
      });
      assert.equal(Object.is(mergedNegZero.sampling.composer.frequencyPenalty, suite.PositiveZero), true);
      assert.equal(Object.is(mergedNegZero.sampling.composer.presencePenalty, suite.PositiveZero), true);

      const boundaryUpdated = store.updateSettings({
        sampling: {
          composer: { frequencyPenalty: suite.BoundaryLow, presencePenalty: suite.BoundaryHigh },
          director: { frequencyPenalty: null, presencePenalty: suite.BoundaryLow },
        },
      });
      assert.equal(boundaryUpdated.sampling.composer.frequencyPenalty, suite.BoundaryLow);
      assert.equal(boundaryUpdated.sampling.composer.presencePenalty, suite.BoundaryHigh);
      assert.equal(boundaryUpdated.sampling.director.frequencyPenalty, null);
      assert.equal(boundaryUpdated.sampling.director.presencePenalty, suite.BoundaryLow);

      for (const reasoningValue of ReasoningEffort.AllValues) {
        const updatedReasoning = store.updateCampaign(camp.id, {
          sampling: { director: { reasoning: reasoningValue } },
        });
        assert.equal(updatedReasoning.sampling.director.reasoning, reasoningValue);
      }

      const seqBefore = store.getLocalChangeSeq();
      for (const badTypePatch of suite.InvalidPenaltyTypePatches) {
        assert.throws(() => store.updateSettings({ sampling: badTypePatch }), TypeError);
        assert.throws(() => store.updateCampaign(camp.id, { sampling: badTypePatch }), TypeError);
      }
      for (const badRangePatch of suite.InvalidPenaltyRangePatches) {
        assert.throws(() => store.updateSettings({ sampling: badRangePatch }), RangeError);
        assert.throws(() => store.updateCampaign(camp.id, { sampling: badRangePatch }), RangeError);
      }
      assert.equal(store.getLocalChangeSeq(), seqBefore);
    } finally {
      store.close();
    }
  });
});

const V9_RETIRED_MODEL_UPGRADE_SUITE = Object.freeze({
  SuiteName: 'SchemaUpgrades v9 retired default and :batch migration',
  TestMigratesRetiredAndBatch: 'replaces retired Hermes and :batch models in settings and campaigns on v8->v9 while preserving custom picks and empty campaign overrides',
  TestHandlesMalformedAndMissing: 'bumps v8 to v9 without throwing when settings.models is missing or settings/campaign JSON is malformed',
  TempPrefix: 'worlds-store-v9-migration-',
  ValidDbName: 'v8-valid.sqlite',
  MalformedDbName: 'v8-malformed.sqlite',
  MissingRowDbName: 'v8-missing-row.sqlite',
  SetVersionEightSql: 'PRAGMA user_version = 8',
  SelectSettingSql: 'SELECT value_json FROM settings WHERE key = ?',
  UpsertSettingSql: 'INSERT INTO settings (key, value_json) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json',
  DeleteSettingSql: 'DELETE FROM settings WHERE key = ?',
  SelectCampaignModelsSql: 'SELECT models_json FROM campaigns WHERE id = ?',
  UpdateCampaignModelsSql: 'UPDATE campaigns SET models_json = ? WHERE id = ?',
  ModelsKey: 'models',
  ExpectedLatest: 35,
  ParentDir: '..',
  SrcDir: 'src',
  OpenRouterDir: 'openrouter',
  RecommendedFile: 'recommended-models.json',
  Utf8Encoding: 'utf8',
  CampaignCustomTitle: 'V8 Custom Campaign',
  CampaignEmptyTitle: 'V8 Empty Campaign',
  PaddedMixedRetiredModel: '  NousResearch/Hermes-4-405B  ',
  RetiredModel: 'nousresearch/hermes-4-405b',
  BatchModel: 'google/gemini-3.8-flash:batch',
  BatchUpperModel: 'google/gemini-3.8-flash:BATCH',
  BatchFreeModel: 'google/gemini-3.8-flash:batch:free',
  CustomModel: 'anthropic/claude-sonnet-4.5',
  FreeModel: 'google/gemini-3.8-flash:free',
  EmptyModelsJson: '{}',
  MalformedJson: '{broken-json',
  EmptyString: '',
  DirectorSlot: 'director',
  ComposerSlot: 'composer',
  MainSlot: 'main',
  RecurringSlot: 'recurring',
  ScribeSlot: 'scribe',
  PedantSlot: 'pedant',
  MuseSlot: 'muse',
  BookPassSlot: 'bookPass',
  BrainRoundSlot: 'brainRound',
  ProseFallbackSlot: 'proseFallback',
  LogicFallbackSlot: 'logicFallback',
});

describe(V9_RETIRED_MODEL_UPGRADE_SUITE.SuiteName, () => {
  it(V9_RETIRED_MODEL_UPGRADE_SUITE.TestMigratesRetiredAndBatch, () => {
    const suite = V9_RETIRED_MODEL_UPGRADE_SUITE;
    const defaultSlots = JSON.parse(
      fs.readFileSync(
        path.resolve(import.meta.dirname, suite.ParentDir, suite.SrcDir, suite.OpenRouterDir, suite.RecommendedFile),
        suite.Utf8Encoding,
      ),
    ).defaultSlots;

    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), suite.TempPrefix));
    try {
      const dbPath = path.join(tempDir, suite.ValidDbName);
      const seedStore = new SqliteStore(dbPath);
      let customCampaignId;
      let emptyCampaignId;
      let seqBefore;
      try {
        customCampaignId = seedStore.createCampaign({ title: suite.CampaignCustomTitle }).id;
        emptyCampaignId = seedStore.createCampaign({ title: suite.CampaignEmptyTitle }).id;
        seqBefore = seedStore.getLocalChangeSeq();
      } finally {
        seedStore.close();
      }

      const globalSeed = {
        [suite.DirectorSlot]: suite.PaddedMixedRetiredModel,
        [suite.ComposerSlot]: suite.CustomModel,
        [suite.MainSlot]: suite.BatchModel,
        [suite.RecurringSlot]: suite.BatchUpperModel,
        [suite.ScribeSlot]: suite.BatchFreeModel,
        [suite.BrainRoundSlot]: suite.EmptyString,
      };
      const campaignCustomSeed = {
        [suite.DirectorSlot]: suite.RetiredModel,
        [suite.ComposerSlot]: suite.CustomModel,
        [suite.MainSlot]: suite.BatchModel,
        [suite.RecurringSlot]: suite.FreeModel,
        [suite.ScribeSlot]: suite.EmptyString,
        [suite.BrainRoundSlot]: suite.EmptyString,
      };

      const rawDb = new DatabaseSync(dbPath);
      try {
        rawDb.prepare(suite.UpsertSettingSql).run(suite.ModelsKey, JSON.stringify(globalSeed));
        rawDb.prepare(suite.UpdateCampaignModelsSql).run(JSON.stringify(campaignCustomSeed), customCampaignId);
        rawDb.prepare(suite.UpdateCampaignModelsSql).run(suite.EmptyModelsJson, emptyCampaignId);
        rawDb.exec(suite.SetVersionEightSql);
      } finally {
        rawDb.close();
      }

      const upgraded = new SqliteStore(dbPath);
      try {
        assert.equal(readUserVersion(dbPath), suite.ExpectedLatest);
        assert.equal(upgraded.getLocalChangeSeq(), seqBefore);
        assert.deepEqual(upgraded.getSettings().models, {
          [suite.DirectorSlot]: defaultSlots[suite.DirectorSlot],
          [suite.ComposerSlot]: suite.CustomModel,
          [suite.MainSlot]: defaultSlots[suite.MainSlot],
          [suite.RecurringSlot]: defaultSlots[suite.RecurringSlot],
          [suite.ScribeSlot]: defaultSlots[suite.ScribeSlot],
          [suite.PedantSlot]: defaultSlots[suite.ScribeSlot],
          [suite.MuseSlot]: defaultSlots[suite.MuseSlot],
          [suite.BookPassSlot]: defaultSlots[suite.BookPassSlot],
          [suite.BrainRoundSlot]: suite.EmptyString,
          [suite.ProseFallbackSlot]: suite.EmptyString,
          [suite.LogicFallbackSlot]: suite.EmptyString,
        });
        assert.deepEqual(upgraded.getCampaign(customCampaignId).models, {
          [suite.DirectorSlot]: defaultSlots[suite.DirectorSlot],
          [suite.ComposerSlot]: suite.CustomModel,
          [suite.MainSlot]: defaultSlots[suite.MainSlot],
          [suite.RecurringSlot]: suite.FreeModel,
          [suite.ScribeSlot]: suite.EmptyString,
          [suite.PedantSlot]: defaultSlots[suite.PedantSlot],
          [suite.MuseSlot]: defaultSlots[suite.MuseSlot],
          [suite.BookPassSlot]: defaultSlots[suite.BookPassSlot],
          [suite.BrainRoundSlot]: suite.EmptyString,
          [suite.ProseFallbackSlot]: suite.EmptyString,
          [suite.LogicFallbackSlot]: suite.EmptyString,
        });
      } finally {
        upgraded.close();
      }

      const verifyDb = new DatabaseSync(dbPath);
      try {
        const emptyRow = verifyDb.prepare(suite.SelectCampaignModelsSql).get(emptyCampaignId);
        assert.equal(emptyRow.models_json, suite.EmptyModelsJson);
      } finally {
        verifyDb.close();
      }
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it(V9_RETIRED_MODEL_UPGRADE_SUITE.TestHandlesMalformedAndMissing, () => {
    const suite = V9_RETIRED_MODEL_UPGRADE_SUITE;
    const defaultSlots = JSON.parse(
      fs.readFileSync(
        path.resolve(import.meta.dirname, suite.ParentDir, suite.SrcDir, suite.OpenRouterDir, suite.RecommendedFile),
        suite.Utf8Encoding,
      ),
    ).defaultSlots;

    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), suite.TempPrefix));
    try {
      const malformedDbPath = path.join(tempDir, suite.MalformedDbName);
      const malformedSeedStore = new SqliteStore(malformedDbPath);
      let malformedCampaignId;
      try {
        malformedCampaignId = malformedSeedStore.createCampaign({ title: suite.CampaignCustomTitle }).id;
      } finally {
        malformedSeedStore.close();
      }

      const malformedRawDb = new DatabaseSync(malformedDbPath);
      try {
        malformedRawDb.prepare(suite.UpsertSettingSql).run(suite.ModelsKey, suite.MalformedJson);
        malformedRawDb.prepare(suite.UpdateCampaignModelsSql).run(suite.MalformedJson, malformedCampaignId);
        malformedRawDb.exec(suite.SetVersionEightSql);
      } finally {
        malformedRawDb.close();
      }

      const upgradedMalformed = new SqliteStore(malformedDbPath);
      try {
        assert.equal(readUserVersion(malformedDbPath), suite.ExpectedLatest);
      } finally {
        upgradedMalformed.close();
      }

      const verifyMalformedDb = new DatabaseSync(malformedDbPath);
      try {
        const settingRow = verifyMalformedDb.prepare(suite.SelectSettingSql).get(suite.ModelsKey);
        const campaignRow = verifyMalformedDb.prepare(suite.SelectCampaignModelsSql).get(malformedCampaignId);
        assert.equal(settingRow.value_json, suite.MalformedJson);
        assert.equal(campaignRow.models_json, suite.MalformedJson);
      } finally {
        verifyMalformedDb.close();
      }

      const missingRowDbPath = path.join(tempDir, suite.MissingRowDbName);
      const missingSeedStore = new SqliteStore(missingRowDbPath);
      let missingCampaignId;
      try {
        missingCampaignId = missingSeedStore.createCampaign({ title: suite.CampaignCustomTitle }).id;
      } finally {
        missingSeedStore.close();
      }

      const missingRawDb = new DatabaseSync(missingRowDbPath);
      try {
        missingRawDb.prepare(suite.DeleteSettingSql).run(suite.ModelsKey);
        missingRawDb.prepare(suite.UpdateCampaignModelsSql).run(
          JSON.stringify({ [suite.DirectorSlot]: suite.RetiredModel }),
          missingCampaignId,
        );
        missingRawDb.exec(suite.SetVersionEightSql);
      } finally {
        missingRawDb.close();
      }

      const upgradedMissing = new SqliteStore(missingRowDbPath);
      try {
        assert.equal(readUserVersion(missingRowDbPath), suite.ExpectedLatest);
      } finally {
        upgradedMissing.close();
      }

      const verifyMissingDb = new DatabaseSync(missingRowDbPath);
      try {
        const deletedSetting = verifyMissingDb.prepare(suite.SelectSettingSql).get(suite.ModelsKey);
        const migratedCampaign = verifyMissingDb.prepare(suite.SelectCampaignModelsSql).get(missingCampaignId);
        assert.equal(deletedSetting, undefined);
        assert.deepEqual(JSON.parse(migratedCampaign.models_json), {
          [suite.DirectorSlot]: defaultSlots[suite.DirectorSlot],
          [suite.PedantSlot]: defaultSlots[suite.PedantSlot],
          [suite.MuseSlot]: defaultSlots[suite.MuseSlot],
          [suite.BookPassSlot]: defaultSlots[suite.BookPassSlot],
          [suite.ProseFallbackSlot]: suite.EmptyString,
          [suite.LogicFallbackSlot]: suite.EmptyString,
        });
      } finally {
        verifyMissingDb.close();
      }
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });
});

describe('SqliteStore.setOnChange', () => {
  it('fires only after outer commit with transactionDepth reset, ignores rollbacks, and validates listener', () => {
    const OnChangeSuite = Object.freeze({
      MemoryDb: ':memory:',
      InvalidListener: 'not-a-fn',
      ListenerErrorMessage: 'onChange listener must be null or a function.',
      AlphaTitle: 'Committed Realm',
      FollowUpTitle: 'Listener Write Realm',
      RolledBackTitle: 'Rolled Back Realm',
      SavepointRollbackTitle: 'Savepoint Rolled Back',
      SavepointCommitTitle: 'Savepoint Committed',
      InnerErrorMessage: 'abort transaction',
      SavepointErrorMessage: 'abort savepoint',
      One: 1,
      Two: 2,
      Three: 3,
      Four: 4,
    });

    const store = new SqliteStore(OnChangeSuite.MemoryDb);
    try {
      assert.throws(
        () => store.setOnChange(OnChangeSuite.InvalidListener),
        new TypeError(OnChangeSuite.ListenerErrorMessage),
      );

      const observedSeqs = [];
      let triggerNestedWrite = true;
      store.setOnChange((localChangeSeq) => {
        observedSeqs.push(localChangeSeq);
        if (triggerNestedWrite) {
          triggerNestedWrite = false;
          store.createCampaign({ title: OnChangeSuite.FollowUpTitle });
        }
      });

      store.createCampaign({ title: OnChangeSuite.AlphaTitle });
      assert.deepEqual(observedSeqs, [OnChangeSuite.One, OnChangeSuite.Two]);

      assert.throws(
        () => store.runTransaction(() => {
          store.createCampaign({ title: OnChangeSuite.RolledBackTitle });
          throw new Error(OnChangeSuite.InnerErrorMessage);
        }),
        new Error(OnChangeSuite.InnerErrorMessage),
      );
      assert.deepEqual(observedSeqs, [OnChangeSuite.One, OnChangeSuite.Two]);

      store.runTransaction(() => {
        try {
          store.runTransaction(() => {
            store.createCampaign({ title: OnChangeSuite.SavepointRollbackTitle });
            throw new Error(OnChangeSuite.SavepointErrorMessage);
          });
        } catch {
        }
      });
      assert.deepEqual(observedSeqs, [OnChangeSuite.One, OnChangeSuite.Two]);

      store.runTransaction(() => {
        store.runTransaction(() => {
          store.createCampaign({ title: OnChangeSuite.SavepointCommitTitle });
        });
        assert.equal(observedSeqs.length, OnChangeSuite.Two);
      });
      assert.deepEqual(observedSeqs, [OnChangeSuite.One, OnChangeSuite.Two, OnChangeSuite.Three]);

      store.setOnChange(null);
      store.createCampaign({ title: OnChangeSuite.RolledBackTitle });
      assert.equal(store.getLocalChangeSeq(), OnChangeSuite.Four);
      assert.deepEqual(observedSeqs, [OnChangeSuite.One, OnChangeSuite.Two, OnChangeSuite.Three]);
    } finally {
      store.close();
    }
  });
});

const RP18_TASK1_STORE_SUITE = Object.freeze({
  SuiteName: 'RP #18 Task 1: Schema v11 migration, bookPassInterval, lastBookPassScene clamp, and brain repairSpendId',
  TestMigration: 'upgrades v10 database to v11, adds columns, backfills populated global/campaign slots without breaking blank global seeding or empty campaign inheritance',
  TestBookPassInterval: 'validates bookPassInterval bounds [0, 50], defaults to 1, and preserves local_change_seq on refusal',
  TestBookPassSceneAndClamp: 'persists lastBookPassScene, fires onChange, preserves it on saveScribeBook, and clamps on turn delete/replace rollback',
  TestBrainRepairSpend: 'persists repairSpendId on finish/fail brain round rows, validates it, and sums it in getLastBrainRound().costUsd',
  MemoryDb: ':memory:',
  TempPrefix: 'worlds-store-rp18-v11-',
  PopulatedDbName: 'v10-populated.sqlite',
  BlankDbName: 'v10-blank.sqlite',
  SetVersionTenSql: 'PRAGMA user_version = 10',
  DropV11ColumnsSql: `
    ALTER TABLE scribe_books DROP COLUMN last_book_pass_scene;
    ALTER TABLE brain_round_characters DROP COLUMN repair_spend_id;
  `,
  UpsertSettingSql: 'INSERT INTO settings (key, value_json) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json',
  UpdateCampaignModelsSql: 'UPDATE campaigns SET models_json = ? WHERE id = ?',
  SelectCampaignModelsSql: 'SELECT models_json FROM campaigns WHERE id = ?',
  TableInfoScribeBooksSql: 'PRAGMA table_info(scribe_books)',
  TableInfoBrainRoundCharsSql: 'PRAGMA table_info(brain_round_characters)',
  LastBookPassSceneColumn: 'last_book_pass_scene',
  RepairSpendIdColumn: 'repair_spend_id',
  ModelsKey: CampaignModelSettings.Settings.ModelsKey,
  ParentDir: '..',
  SrcDir: 'src',
  OpenRouterDir: 'openrouter',
  RecommendedFile: 'recommended-models.json',
  Utf8Encoding: 'utf8',
  EmptyModelsJson: '{}',
  EmptyText: '',
  CampaignInheritedTitle: 'Inherited Global',
  CampaignPopulatedTitle: 'Populated Override',
  CampaignExplicitBlankPedantTitle: 'Explicit Blank Pedant',
  CampaignBlankScribeTitle: 'Blank Scribe Override',
  CampaignTitle: 'Book Pass Realm',
  PlayerSlug: 'kael',
  PlayerName: 'Kael',
  CastSlug: 'lyra',
  CastName: 'Lyra',
  ThirdCastSlug: 'toren',
  ThirdCastName: 'Toren',
  LocationTavern: 'Harbor Tavern',
  LocationDock: 'Foggy Dock',
  LocationVault: 'Salt Vault',
  TurnTextOne: 'We leave the tavern.',
  TurnReplyOne: 'Rain lashes the dock.',
  TurnTextTwo: 'We enter the vault.',
  TurnReplyTwo: 'Cold air rises from the steps.',
  EncounterText: 'A watchman steps out of the mist.',
  EncounterReplacementText: 'The watchman fades back into the fog.',
  BookJsonInitial: JSON.stringify({ entries: [], read: {}, nextSequence: 1, nextThread: 1, revision: 1 }),
  BookJsonUpdated: JSON.stringify({ entries: [], read: {}, nextSequence: 2, nextThread: 1, revision: 2 }),
  CustomDirector: 'custom/dir',
  CustomScribe: 'custom/scribe-v2',
  OverrideScribe: 'override/scribe-v3',
  SpendModel: 'openai/gpt-4.1-mini',
  BrainFailMessage: 'Malformed proposals.',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  PrimaryCostUsd: 0.0125,
  RepairCostUsd: 0.0075,
  FailedPrimaryCostUsd: 0.004,
  FailedRepairCostUsd: 0.006,
  InterruptedPrimaryCostUsd: 0.003,
  InterruptedRepairCostUsd: 0.007,
  ExpectedTotalCostUsd: 0.04,
  CostEpsilon: 1e-9,
  PromptTokens: 100,
  CompletionTokens: 50,
  InvalidBookPassIntervals: Object.freeze([
    -1,
    51,
    1.5,
    '1',
    null,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.MAX_SAFE_INTEGER + 1,
  ]),
  BookPassIntervalRefusal: 'bookPassInterval must be an integer from 0 to 50.',
  InvalidSceneNumbers: Object.freeze([-1, 1.5, '2', null, Number.NaN, Number.MAX_SAFE_INTEGER + 1]),
  InvalidCampaignIds: Object.freeze(['', '   ', null, 42]),
  InvalidRepairSpendIds: Object.freeze(['', '   ', 42]),
  UnknownCampaignId: 'camp-missing-book',
});

describe(RP18_TASK1_STORE_SUITE.SuiteName, () => {
  it(RP18_TASK1_STORE_SUITE.TestMigration, () => {
    const suite = RP18_TASK1_STORE_SUITE;
    const slotNames = CampaignModelSettings.Settings.SlotNames;
    const defaultSlots = JSON.parse(
      fs.readFileSync(
        path.resolve(import.meta.dirname, suite.ParentDir, suite.SrcDir, suite.OpenRouterDir, suite.RecommendedFile),
        suite.Utf8Encoding,
      ),
    ).defaultSlots;

    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), suite.TempPrefix));
    tempDirs.push(tempDir);

    const populatedDbPath = path.join(tempDir, suite.PopulatedDbName);
    const seedPopulated = new SqliteStore(populatedDbPath);
    let inheritedId;
    let populatedOverrideId;
    let explicitBlankPedantId;
    let blankScribeOverrideId;
    let seqBefore;
    try {
      inheritedId = seedPopulated.createCampaign({ title: suite.CampaignInheritedTitle }).id;
      populatedOverrideId = seedPopulated.createCampaign({ title: suite.CampaignPopulatedTitle }).id;
      explicitBlankPedantId = seedPopulated.createCampaign({ title: suite.CampaignExplicitBlankPedantTitle }).id;
      blankScribeOverrideId = seedPopulated.createCampaign({ title: suite.CampaignBlankScribeTitle }).id;
      seqBefore = seedPopulated.getLocalChangeSeq();
    } finally {
      seedPopulated.close();
    }

    const rawPopulatedDb = new DatabaseSync(populatedDbPath);
    try {
      rawPopulatedDb.exec(suite.DropV11ColumnsSql);
      rawPopulatedDb.prepare(suite.UpsertSettingSql).run(
        suite.ModelsKey,
        JSON.stringify({
          [slotNames.Director]: suite.CustomDirector,
          [slotNames.Scribe]: suite.CustomScribe,
        }),
      );
      rawPopulatedDb.prepare(suite.UpdateCampaignModelsSql).run(suite.EmptyModelsJson, inheritedId);
      rawPopulatedDb.prepare(suite.UpdateCampaignModelsSql).run(
        JSON.stringify({
          [slotNames.Director]: suite.CustomDirector,
          [slotNames.Scribe]: suite.OverrideScribe,
        }),
        populatedOverrideId,
      );
      rawPopulatedDb.prepare(suite.UpdateCampaignModelsSql).run(
        JSON.stringify({
          [slotNames.Director]: suite.CustomDirector,
          [slotNames.Scribe]: suite.OverrideScribe,
          [slotNames.Pedant]: suite.EmptyText,
        }),
        explicitBlankPedantId,
      );
      rawPopulatedDb.prepare(suite.UpdateCampaignModelsSql).run(
        JSON.stringify({
          [slotNames.Director]: suite.CustomDirector,
          [slotNames.Scribe]: suite.EmptyText,
        }),
        blankScribeOverrideId,
      );
      rawPopulatedDb.exec(suite.SetVersionTenSql);
    } finally {
      rawPopulatedDb.close();
    }

    const upgradedPopulated = new SqliteStore(populatedDbPath);
    try {
      assert.equal(readUserVersion(populatedDbPath), SchemaUpgrades.Latest);
      assert.equal(upgradedPopulated.getLocalChangeSeq(), seqBefore);

      const globalModels = upgradedPopulated.getSettings().models;
      assert.equal(globalModels[slotNames.Pedant], suite.CustomScribe);
      assert.equal(globalModels[slotNames.Muse], defaultSlots[slotNames.Muse]);
      assert.equal(globalModels[slotNames.BookPass], defaultSlots[slotNames.BookPass]);

      const overrideModels = upgradedPopulated.getCampaign(populatedOverrideId).models;
      assert.equal(overrideModels[slotNames.Pedant], suite.OverrideScribe);
      assert.equal(overrideModels[slotNames.Muse], defaultSlots[slotNames.Muse]);
      assert.equal(overrideModels[slotNames.BookPass], defaultSlots[slotNames.BookPass]);

      const explicitBlankModels = upgradedPopulated.getCampaign(explicitBlankPedantId).models;
      assert.equal(explicitBlankModels[slotNames.Pedant], suite.EmptyText);
      assert.equal(explicitBlankModels[slotNames.Muse], defaultSlots[slotNames.Muse]);
      assert.equal(explicitBlankModels[slotNames.BookPass], defaultSlots[slotNames.BookPass]);

      const blankScribeModels = upgradedPopulated.getCampaign(blankScribeOverrideId).models;
      assert.equal(blankScribeModels[slotNames.Pedant], defaultSlots[slotNames.Pedant]);
      assert.equal(blankScribeModels[slotNames.Muse], defaultSlots[slotNames.Muse]);
      assert.equal(blankScribeModels[slotNames.BookPass], defaultSlots[slotNames.BookPass]);
    } finally {
      upgradedPopulated.close();
    }

    const verifyPopulatedDb = new DatabaseSync(populatedDbPath);
    try {
      const inheritedRow = verifyPopulatedDb.prepare(suite.SelectCampaignModelsSql).get(inheritedId);
      assert.equal(inheritedRow.models_json, suite.EmptyModelsJson);
      const bookCols = verifyPopulatedDb.prepare(suite.TableInfoScribeBooksSql).all().map((column) => column.name);
      const roundCols = verifyPopulatedDb.prepare(suite.TableInfoBrainRoundCharsSql).all().map((column) => column.name);
      assert.equal(bookCols.includes(suite.LastBookPassSceneColumn), true);
      assert.equal(roundCols.includes(suite.RepairSpendIdColumn), true);
    } finally {
      verifyPopulatedDb.close();
    }

    const blankDbPath = path.join(tempDir, suite.BlankDbName);
    const seedBlank = new SqliteStore(blankDbPath);
    seedBlank.close();
    const rawBlankDb = new DatabaseSync(blankDbPath);
    try {
      rawBlankDb.exec(suite.DropV11ColumnsSql);
      rawBlankDb.prepare(suite.UpsertSettingSql).run(
        suite.ModelsKey,
        JSON.stringify({
          [slotNames.Director]: suite.EmptyText,
          [slotNames.Composer]: suite.EmptyText,
          [slotNames.Main]: suite.EmptyText,
          [slotNames.Recurring]: suite.EmptyText,
          [slotNames.Scribe]: suite.EmptyText,
          [slotNames.BrainRound]: suite.EmptyText,
        }),
      );
      rawBlankDb.exec(suite.SetVersionTenSql);
    } finally {
      rawBlankDb.close();
    }

    const upgradedBlank = new SqliteStore(blankDbPath);
    try {
      const blankModels = upgradedBlank.getSettings().models;
      for (const slotKey of CampaignModelSettings.Settings.Slots) {
        assert.equal(blankModels[slotKey], suite.EmptyText);
      }
      const seeded = WorldsServer.seedDefaultModelsIfEmpty(upgradedBlank, {
        /**
         * @returns {Record<string, string>}
         */
        getDefaults() {
          return defaultSlots;
        },
      });
      assert.equal(seeded, true);
      assert.deepEqual(upgradedBlank.getSettings().models, defaultSlots);
    } finally {
      upgradedBlank.close();
    }
  });

  it(RP18_TASK1_STORE_SUITE.TestBookPassInterval, () => {
    const suite = RP18_TASK1_STORE_SUITE;
    const store = new SqliteStore(suite.MemoryDb);
    try {
      assert.equal(store.getSettings().bookPassInterval, SqliteStore.Settings.BookPassIntervalDefault);
      assert.equal(
        store.updateSettings({ bookPassInterval: SqliteStore.Settings.BookPassIntervalMin }).bookPassInterval,
        SqliteStore.Settings.BookPassIntervalMin,
      );
      assert.equal(
        store.updateSettings({ bookPassInterval: SqliteStore.Settings.BookPassIntervalMax }).bookPassInterval,
        SqliteStore.Settings.BookPassIntervalMax,
      );
      const seqBeforeRefusals = store.getLocalChangeSeq();
      for (const invalidInterval of suite.InvalidBookPassIntervals) {
        assert.throws(
          () => store.updateSettings({ bookPassInterval: invalidInterval }),
          new RangeError(suite.BookPassIntervalRefusal),
        );
      }
      assert.equal(store.getLocalChangeSeq(), seqBeforeRefusals);
      assert.equal(store.getSettings().bookPassInterval, SqliteStore.Settings.BookPassIntervalMax);
    } finally {
      store.close();
    }
  });

  it(RP18_TASK1_STORE_SUITE.TestBookPassSceneAndClamp, () => {
    const suite = RP18_TASK1_STORE_SUITE;
    const store = new SqliteStore(suite.MemoryDb);
    try {
      const campaign = store.createCampaign({
        title: suite.CampaignTitle,
        sceneState: buildSceneState(suite.LocationTavern, suite.One, []),
      });
      const player = store.createCharacter(campaign.id, {
        slug: suite.PlayerSlug,
        name: suite.PlayerName,
        isPlayer: true,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Slate,
      });
      store.updateCampaign(campaign.id, { playerCharacterId: player.id });

      for (const badId of suite.InvalidCampaignIds) {
        assert.throws(() => store.updateScribeBookPassScene(badId, suite.One), RangeError);
      }
      for (const badScene of suite.InvalidSceneNumbers) {
        assert.throws(() => store.updateScribeBookPassScene(campaign.id, badScene), RangeError);
      }

      const observedSeqs = [];
      store.setOnChange((changeSeq) => {
        observedSeqs.push(changeSeq);
      });
      assert.equal(store.updateScribeBookPassScene(suite.UnknownCampaignId, suite.One), false);
      assert.equal(observedSeqs.length, suite.Zero);

      store.saveScribeBook(campaign.id, {
        bookJson: suite.BookJsonInitial,
        lastTurnSeq: suite.Zero,
        dirty: false,
      });
      assert.equal(store.getScribeBook(campaign.id).lastBookPassScene, suite.Zero);

      const seqBeforeUpdate = observedSeqs.length;
      assert.equal(store.updateScribeBookPassScene(campaign.id, suite.Two), true);
      assert.equal(observedSeqs.length, seqBeforeUpdate + suite.One);
      assert.equal(store.getScribeBook(campaign.id).lastBookPassScene, suite.Two);

      store.saveScribeBook(campaign.id, {
        bookJson: suite.BookJsonUpdated,
        lastTurnSeq: suite.Two,
        dirty: false,
      });
      assert.equal(store.getScribeBook(campaign.id).lastBookPassScene, suite.Two);

      const sceneTwoState = buildSceneState(suite.LocationDock, suite.Two, [player.id]);
      const sceneThreeState = buildSceneState(suite.LocationVault, suite.Three, [player.id]);
      store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: suite.TurnTextOne, sceneNumber: suite.One, witnessIds: [player.id] },
        userBeat: { speakerType: SpeakerType.Player, characterId: player.id, speakerName: player.name, text: suite.TurnTextOne },
        assistantTurn: { mode: TurnMode.Normal, rawText: suite.TurnReplyOne, sceneNumber: suite.Two, witnessIds: [player.id] },
        assistantBeats: [{ speakerType: SpeakerType.Narrator, speakerName: SqliteStore.Settings.NarratorSpeakerName, text: suite.TurnReplyOne }],
        nextSceneState: sceneTwoState,
      });
      store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: suite.TurnTextTwo, sceneNumber: suite.Two, witnessIds: [player.id] },
        userBeat: { speakerType: SpeakerType.Player, characterId: player.id, speakerName: player.name, text: suite.TurnTextTwo },
        assistantTurn: { mode: TurnMode.Normal, rawText: suite.TurnReplyTwo, sceneNumber: suite.Three, witnessIds: [player.id] },
        assistantBeats: [{ speakerType: SpeakerType.Narrator, speakerName: SqliteStore.Settings.NarratorSpeakerName, text: suite.TurnReplyTwo }],
        nextSceneState: sceneThreeState,
      });

      store.updateScribeBookPassScene(campaign.id, suite.Two);
      store.deleteLastAssistantTurn(campaign.id);
      assert.equal(store.getScribeBook(campaign.id).lastBookPassScene, suite.One);

      store.commitAssistantTurn({
        campaignId: campaign.id,
        userTurnId: store.listTurns(campaign.id).items[suite.Zero].id,
        assistantTurn: { mode: TurnMode.Normal, rawText: suite.TurnReplyTwo, sceneNumber: suite.Three, witnessIds: [player.id] },
        assistantBeats: [{ speakerType: SpeakerType.Narrator, speakerName: SqliteStore.Settings.NarratorSpeakerName, text: suite.TurnReplyTwo }],
        nextSceneState: sceneThreeState,
        spendIds: [],
        sceneStateBefore: sceneTwoState,
      });
      store.updateScribeBookPassScene(campaign.id, suite.Two);
      store.deleteLastTurnPair(campaign.id);
      assert.equal(store.getScribeBook(campaign.id).lastBookPassScene, suite.One);

      const sceneOneState = buildSceneState(suite.LocationTavern, suite.One, [player.id]);
      store.updateScribeBookPassScene(campaign.id, suite.One);
      const forwardStandalone = store.commitStandaloneAssistantTurn({
        campaignId: campaign.id,
        assistantTurn: { mode: TurnMode.Encounter, rawText: suite.EncounterText, sceneNumber: suite.One, witnessIds: [player.id] },
        assistantBeats: [{ speakerType: SpeakerType.Narrator, speakerName: SqliteStore.Settings.NarratorSpeakerName, text: suite.EncounterText }],
        nextSceneState: sceneOneState,
        sceneStateBefore: sceneOneState,
      });
      assert.equal(store.getScribeBook(campaign.id).lastBookPassScene, suite.One);
      assert.ok(forwardStandalone.assistantTurn !== null);

      const standaloneCommitted = store.commitStandaloneAssistantTurn({
        campaignId: campaign.id,
        assistantTurn: { mode: TurnMode.Encounter, rawText: suite.EncounterText, sceneNumber: suite.Three, witnessIds: [player.id] },
        assistantBeats: [{ speakerType: SpeakerType.Narrator, speakerName: SqliteStore.Settings.NarratorSpeakerName, text: suite.EncounterText }],
        nextSceneState: sceneThreeState,
        sceneStateBefore: sceneTwoState,
      });
      store.updateScribeBookPassScene(campaign.id, suite.Two);
      store.replaceStandaloneAssistantTurn({
        campaignId: campaign.id,
        previousAssistantTurnId: standaloneCommitted.assistantTurn.id,
        assistantTurn: { mode: TurnMode.Encounter, rawText: suite.EncounterReplacementText, sceneNumber: suite.Two, witnessIds: [player.id] },
        assistantBeats: [{ speakerType: SpeakerType.Narrator, speakerName: SqliteStore.Settings.NarratorSpeakerName, text: suite.EncounterReplacementText }],
        nextSceneState: sceneTwoState,
        sceneStateBefore: sceneTwoState,
      });
      assert.equal(store.getScribeBook(campaign.id).lastBookPassScene, suite.One);
    } finally {
      store.close();
    }
  });

  it(RP18_TASK1_STORE_SUITE.TestBrainRepairSpend, () => {
    const suite = RP18_TASK1_STORE_SUITE;
    const store = new SqliteStore(suite.MemoryDb);
    try {
      const campaign = store.createCampaign({ title: suite.CampaignTitle });
      const firstChar = store.createCharacter(campaign.id, {
        slug: suite.CastSlug,
        name: suite.CastName,
        isPlayer: false,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Rose,
      });
      const secondChar = store.createCharacter(campaign.id, {
        slug: suite.PlayerSlug,
        name: suite.PlayerName,
        isPlayer: false,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Amber,
      });
      const thirdChar = store.createCharacter(campaign.id, {
        slug: suite.ThirdCastSlug,
        name: suite.ThirdCastName,
        isPlayer: false,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Teal,
      });
      const opened = store.createBrainRound(campaign.id, {
        model: suite.SpendModel,
        toSeq: suite.Four,
        characters: [
          { characterId: firstChar.id, fromSeq: suite.Zero, draft: false },
          { characterId: secondChar.id, fromSeq: suite.Zero, draft: false },
          { characterId: thirdChar.id, fromSeq: suite.Zero, draft: false },
        ],
      });
      const { round, rows } = opened;
      const [firstRow, secondRow, thirdRow] = rows;

      const primarySpend = store.recordSpend({
        campaignId: campaign.id,
        stage: SpendStage.Mind,
        model: suite.SpendModel,
        promptTokens: suite.PromptTokens,
        completionTokens: suite.CompletionTokens,
        costUsd: suite.PrimaryCostUsd,
      });
      const repairSpend = store.recordSpend({
        campaignId: campaign.id,
        stage: SpendStage.Mind,
        model: suite.SpendModel,
        promptTokens: suite.PromptTokens,
        completionTokens: suite.CompletionTokens,
        costUsd: suite.RepairCostUsd,
      });
      const failedPrimarySpend = store.recordSpend({
        campaignId: campaign.id,
        stage: SpendStage.Mind,
        model: suite.SpendModel,
        promptTokens: suite.PromptTokens,
        completionTokens: suite.CompletionTokens,
        costUsd: suite.FailedPrimaryCostUsd,
      });
      const failedRepairSpend = store.recordSpend({
        campaignId: campaign.id,
        stage: SpendStage.Mind,
        model: suite.SpendModel,
        promptTokens: suite.PromptTokens,
        completionTokens: suite.CompletionTokens,
        costUsd: suite.FailedRepairCostUsd,
      });
      const interruptedPrimarySpend = store.recordSpend({
        campaignId: campaign.id,
        stage: SpendStage.Mind,
        model: suite.SpendModel,
        promptTokens: suite.PromptTokens,
        completionTokens: suite.CompletionTokens,
        costUsd: suite.InterruptedPrimaryCostUsd,
      });
      const interruptedRepairSpend = store.recordSpend({
        campaignId: campaign.id,
        stage: SpendStage.Mind,
        model: suite.SpendModel,
        promptTokens: suite.PromptTokens,
        completionTokens: suite.CompletionTokens,
        costUsd: suite.InterruptedRepairCostUsd,
      });

      assert.equal(store.startBrainRoundCharacter(firstRow.id), true);
      for (const badRepairSpend of suite.InvalidRepairSpendIds) {
        assert.throws(
          () => store.finishBrainRoundCharacter(firstRow.id, {
            proposals: [],
            readFromSeq: suite.One,
            readToSeq: suite.Four,
            readTurns: suite.Four,
            summarisedTurns: suite.Zero,
            skippedTurns: suite.Zero,
            droppedTags: suite.Zero,
            truncated: false,
            spendId: primarySpend.id,
            repairSpendId: badRepairSpend,
          }),
          RangeError,
        );
      }
      assert.equal(
        store.finishBrainRoundCharacter(firstRow.id, {
          proposals: [],
          readFromSeq: suite.One,
          readToSeq: suite.Four,
          readTurns: suite.Four,
          summarisedTurns: suite.Zero,
          skippedTurns: suite.Zero,
          droppedTags: suite.Zero,
          truncated: false,
          spendId: primarySpend.id,
          repairSpendId: repairSpend.id,
        }),
        true,
      );

      assert.equal(store.startBrainRoundCharacter(secondRow.id), true);
      for (const badRepairSpend of suite.InvalidRepairSpendIds) {
        assert.throws(
          () => store.failBrainRoundCharacter(secondRow.id, suite.BrainFailMessage, failedPrimarySpend.id, badRepairSpend),
          RangeError,
        );
      }
      assert.equal(
        store.failBrainRoundCharacter(
          secondRow.id,
          suite.BrainFailMessage,
          failedPrimarySpend.id,
          failedRepairSpend.id,
        ),
        true,
      );

      assert.equal(store.startBrainRoundCharacter(thirdRow.id), true);
      store.reportChangedTurns(campaign.id, {
        turns: [{ seq: suite.Two, witnessIds: [thirdChar.id] }],
        removed: false,
      });
      assert.equal(
        store.finishBrainRoundCharacter(thirdRow.id, {
          proposals: [],
          readFromSeq: suite.One,
          readToSeq: suite.Four,
          readTurns: suite.Four,
          summarisedTurns: suite.Zero,
          skippedTurns: suite.Zero,
          droppedTags: suite.Zero,
          truncated: false,
          spendId: interruptedPrimarySpend.id,
          repairSpendId: interruptedRepairSpend.id,
        }),
        false,
      );
      store.endBrainRound(round.id, RoundState.Done);

      const summary = store.getLastBrainRound(campaign.id);
      assert.ok(summary !== null);
      assert.ok(Math.abs(summary.costUsd - suite.ExpectedTotalCostUsd) < suite.CostEpsilon);
    } finally {
      store.close();
    }
  });
});

const REGEN_USER_TURN_STORE_SUITE = Object.freeze({
  SuiteName: 'SqliteStore.commitAssistantTurn userTurnUpdate',
  TestUpdatesUserTurn: 'atomically updates user turn sceneNumber, witnessIds, sceneStateAfter, and beat witnessIds while keeping immutable fields intact',
  TestRejectsInvalidBeatUpdates: 'rejects invalid userTurnUpdate payloads and partial, duplicate, or foreign beatUpdates without mutating DB',
  TestRewindsNewWitnessesOnly: 'rewinds brain_reads strictly for newly added witnesses at or past userTurn.seq',
  MemoryDb: ':memory:',
  CampaignOneTitle: 'Harbor Watch',
  CampaignTwoTitle: 'Other Watch',
  FrostSlug: 'frost',
  FrostName: 'Frost',
  LizeSlug: 'lize',
  LizeName: 'Lize',
  AdaSlug: 'ada',
  AdaName: 'Ada',
  ViolaSlug: 'viola',
  ViolaName: 'Viola',
  OtherSlug: 'other',
  OtherName: 'Other',
  InitialLocation: 'Oak Bedroom',
  RegenLocation: 'Harbor Pier',
  Evening: 'Evening',
  Night: 'Night',
  RawUserText: 'I step inside.\n\n@Ada: Wait outside.',
  UserBeatOneText: 'I step inside.',
  UserBeatTwoText: '@Ada: Wait outside.',
  OocNudge: 'Stay sharp.',
  SecondUserText: 'I check the lock.',
  SecondBeatTwoText: '@Viola: Watch the gate.',
  ReplyTextOne: 'The lamp flickers.',
  ReplyTextTwo: 'Wind rattles the shutters.',
  RegenReplyText: 'Waves slap against the pilings.',
  BrainModel: 'openai/gpt-4.1-mini',
  EmptyBeatUpdates: Object.freeze([]),
  InvalidPayloads: Object.freeze(['not-an-object', Object.freeze([])]),
  UnsupportedPayload: Object.freeze({ sceneNumber: 1, witnessIds: Object.freeze([]), beatUpdates: Object.freeze([]), extraKey: true }),
  InvalidSceneNumbers: Object.freeze([0, -1, 1.5, '2']),
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  Five: 5,
  NotABoolean: 'yes',
  ImportedLine: '@Lize: I kept the door.',
  WalkOnId: 'walk-on-hearth-woman',
  WalkOnHandle: 'hearth-woman',
  WalkOnName: 'Hearth Woman',
  WalkOnTimestamp: '2026-12-25T10:00:00.000Z',
  FlashbackEra: 'Last winter',
  FlashbackLocation: 'Old Mill',
  UpgradeTempPrefix: 'worlds-store-v29-',
  UpgradeDbName: 'v28-to-v29.sqlite',
  DowngradeToV28Sql: `
    ALTER TABLE beats DROP COLUMN scene_line;
    ALTER TABLE encounter_npcs DROP COLUMN merged_into_character_id;
    PRAGMA user_version = 28;
  `,
  UpgradedVersion: 35,
  BeatColumnsSql: 'PRAGMA table_info(beats)',
  WalkOnColumnsSql: 'PRAGMA table_info(encounter_npcs)',
  SceneLineColumn: 'scene_line',
  MergedIntoColumn: 'merged_into_character_id',
  Six: 6,
  SummaryText: 'She waited by the hearth.',
  Blank: '',
  NotAList: 'hearth-woman',
  MissingId: 'missing',
  UnknownEntryField: Object.freeze({ note: 'extra' }),
});

describe(REGEN_USER_TURN_STORE_SUITE.SuiteName, () => {
  /**
   * @param {string} location
   * @param {number} sceneNumber
   * @param {ReadonlyArray<string>} presentIds
   * @returns {object}
   */
  function buildRegenSceneState(location, sceneNumber, presentIds) {
    return {
      sceneNumber,
      day: REGEN_USER_TURN_STORE_SUITE.One,
      timeLabel: REGEN_USER_TURN_STORE_SUITE.Evening,
      slotMinutes: REGEN_USER_TURN_STORE_SUITE.Zero,
      dayOfWeek: null,
      location,
      sceneType: SceneType.Private,
      busyLevel: null,
      setting: null,
      facts: [],
      presentIds: [...presentIds],
      remoteIds: [],
      offscreenNotes: {},
      activeWalkOns: [],
      style: SceneStyle.None,
      pinnedStyle: null,
    };
  }

  /**
   * @param {SqliteStore} store
   * @param {string} campaignId
   * @param {string} slug
   * @param {string} name
   * @param {boolean} isPlayer
   * @returns {object}
   * @throws {Error}
   */
  function addCampaignCharacter(store, campaignId, slug, name, isPlayer) {
    return store.createCharacter(campaignId, {
      slug,
      name,
      isPlayer,
      tier: CharacterTier.Main,
      avatarToken: AvatarToken.Slate,
    });
  }

  /**
   * @param {SqliteStore} store
   * @param {string} campaignId
   * @param {ReadonlyArray<string>} characterIds
   * @param {number} fromSeq
   * @param {number} toSeq
   * @returns {{round: object, rows: Array<object>}}
   * @throws {Error}
   */
  function openRunningRound(store, campaignId, characterIds, fromSeq, toSeq) {
    const opened = store.createBrainRound(campaignId, {
      model: REGEN_USER_TURN_STORE_SUITE.BrainModel,
      toSeq,
      characters: characterIds.map((characterId) => ({ characterId, fromSeq, draft: false })),
    });
    for (const row of opened.rows) {
      store.startBrainRoundCharacter(row.id);
    }
    return opened;
  }

  /**
   * @param {SqliteStore} store
   * @param {string} rowId
   * @param {number} readToSeq
   * @returns {void}
   * @throws {Error}
   */
  function finishReadRow(store, rowId, readToSeq) {
    const suite = REGEN_USER_TURN_STORE_SUITE;
    store.finishBrainRoundCharacter(rowId, {
      proposals: [],
      readFromSeq: suite.One,
      readToSeq,
      readTurns: readToSeq,
      summarisedTurns: suite.Zero,
      skippedTurns: suite.Zero,
      droppedTags: suite.Zero,
      truncated: false,
      spendId: null,
    });
  }

  /**
   * @param {SqliteStore} store
   * @param {string} campaignId
   * @param {ReadonlyArray<{characterId: string, readToSeq: number}>} targets
   * @param {number} toSeq
   * @returns {void}
   * @throws {Error}
   */
  function seedBrainReadSeqs(store, campaignId, targets, toSeq) {
    const characterIds = targets.map((target) => target.characterId);
    const opened = openRunningRound(store, campaignId, characterIds, REGEN_USER_TURN_STORE_SUITE.Zero, toSeq);
    opened.rows.forEach((row, rowIndex) => {
      finishReadRow(store, row.id, targets[rowIndex].readToSeq);
    });
    store.endBrainRound(opened.round.id, RoundState.Done);
  }

  it(REGEN_USER_TURN_STORE_SUITE.TestUpdatesUserTurn, () => {
    const suite = REGEN_USER_TURN_STORE_SUITE;
    const store = new SqliteStore(suite.MemoryDb);
    try {
      const { campaign, frost, lize, sceneState: sceneBefore } = createSceneCast(store);
      const ada = addCampaignCharacter(store, campaign.id, suite.AdaSlug, suite.AdaName, false);

      const pair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: suite.RawUserText,
          oocNudge: suite.OocNudge,
          sceneNumber: suite.One,
          witnessIds: [frost.id, lize.id, ada.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: frost.id,
          speakerName: frost.name,
          text: suite.UserBeatOneText,
          witnessIds: [frost.id, lize.id],
        },
        userExtraBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: ada.id,
            speakerName: ada.name,
            text: suite.UserBeatTwoText,
            witnessIds: [ada.id],
          },
        ],
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: suite.ReplyTextOne,
          sceneNumber: suite.One,
          witnessIds: [frost.id, lize.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            speakerName: SqliteStore.Settings.NarratorSpeakerName,
            text: suite.ReplyTextOne,
            witnessIds: [frost.id, lize.id],
          },
        ],
        nextSceneState: sceneBefore,
        spendIds: [],
      });

      const userBefore = store.getTurn(campaign.id, pair.userTurn.id);
      store.deleteLastAssistantTurn(campaign.id);

      const regenScene = {
        ...buildRegenSceneState(suite.RegenLocation, suite.Two, [frost.id]),
        timeLabel: suite.Night,
      };
      store.commitAssistantTurn({
        campaignId: campaign.id,
        userTurnId: pair.userTurn.id,
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: suite.RegenReplyText,
          sceneNumber: suite.Two,
          witnessIds: [frost.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            speakerName: SqliteStore.Settings.NarratorSpeakerName,
            text: suite.RegenReplyText,
            witnessIds: [frost.id],
          },
        ],
        nextSceneState: regenScene,
        spendIds: [],
        sceneStateBefore: sceneBefore,
        userTurnUpdate: {
          sceneNumber: suite.Two,
          witnessIds: [frost.id, ada.id],
          beatUpdates: [
            { beatId: userBefore.beats[suite.Zero].id, witnessIds: [frost.id] },
            { beatId: userBefore.beats[suite.One].id, witnessIds: [ada.id] },
          ],
        },
      });

      const userAfter = store.getTurn(campaign.id, pair.userTurn.id);
      assert.equal(userAfter.sceneNumber, suite.Two);
      assert.deepEqual(userAfter.witnessIds, [frost.id, ada.id]);
      assert.equal(userAfter.sceneStateAfter.location, suite.RegenLocation);
      assert.equal(userAfter.sceneStateAfter.timeLabel, suite.Night);
      assert.equal(userAfter.sceneStateAfter.sceneNumber, suite.Two);
      assert.deepEqual(userAfter.beats[suite.Zero].witnessIds, [frost.id]);
      assert.deepEqual(userAfter.beats[suite.One].witnessIds, [ada.id]);
      assert.equal(userAfter.rawText, userBefore.rawText);
      assert.equal(userAfter.mode, userBefore.mode);
      assert.equal(userAfter.oocNudge, userBefore.oocNudge);
      assert.deepEqual(userAfter.sceneStateBefore, userBefore.sceneStateBefore);
      assert.equal(userAfter.beats[suite.Zero].text, userBefore.beats[suite.Zero].text);
      assert.equal(userAfter.beats[suite.One].text, userBefore.beats[suite.One].text);
    } finally {
      store.close();
    }
  });

  it(REGEN_USER_TURN_STORE_SUITE.TestRejectsInvalidBeatUpdates, () => {
    const suite = REGEN_USER_TURN_STORE_SUITE;
    const store = new SqliteStore(suite.MemoryDb);
    try {
      const { campaign, frost, lize, sceneState } = createSceneCast(store);
      const viola = addCampaignCharacter(store, campaign.id, suite.ViolaSlug, suite.ViolaName, false);

      const firstPair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: suite.UserBeatOneText, sceneNumber: suite.One, witnessIds: [frost.id] },
        userBeat: { speakerType: SpeakerType.Player, characterId: frost.id, speakerName: frost.name, text: suite.UserBeatOneText, witnessIds: [frost.id] },
        assistantTurn: { mode: TurnMode.Normal, rawText: suite.ReplyTextOne, sceneNumber: suite.One, witnessIds: [frost.id] },
        assistantBeats: [{ speakerType: SpeakerType.Narrator, speakerName: SqliteStore.Settings.NarratorSpeakerName, text: suite.ReplyTextOne, witnessIds: [frost.id] }],
        nextSceneState: sceneState,
      });

      const secondPair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: suite.SecondUserText, sceneNumber: suite.One, witnessIds: [frost.id, lize.id, viola.id] },
        userBeat: { speakerType: SpeakerType.Player, characterId: frost.id, speakerName: frost.name, text: suite.SecondUserText, witnessIds: [frost.id, lize.id] },
        userExtraBeats: [{ speakerType: SpeakerType.Character, characterId: viola.id, speakerName: viola.name, text: suite.SecondBeatTwoText, witnessIds: [viola.id] }],
        assistantTurn: { mode: TurnMode.Normal, rawText: suite.ReplyTextTwo, sceneNumber: suite.One, witnessIds: [frost.id, lize.id] },
        assistantBeats: [{ speakerType: SpeakerType.Narrator, speakerName: SqliteStore.Settings.NarratorSpeakerName, text: suite.ReplyTextTwo, witnessIds: [frost.id, lize.id] }],
        nextSceneState: sceneState,
      });

      store.deleteLastAssistantTurn(campaign.id);
      const beatOneId = secondPair.userTurn.beats[suite.Zero].id;
      const beatTwoId = secondPair.userTurn.beats[suite.One].id;
      const foreignBeatId = firstPair.userTurn.beats[suite.Zero].id;

      /**
       * @param {unknown} userTurnUpdate
       * @returns {object}
       * @throws {Error}
       */
      const tryCommit = (userTurnUpdate) => store.commitAssistantTurn({
        campaignId: campaign.id,
        userTurnId: secondPair.userTurn.id,
        assistantTurn: { mode: TurnMode.Normal, rawText: suite.RegenReplyText, sceneNumber: suite.Two, witnessIds: [frost.id] },
        assistantBeats: [{ speakerType: SpeakerType.Narrator, speakerName: SqliteStore.Settings.NarratorSpeakerName, text: suite.RegenReplyText, witnessIds: [frost.id] }],
        nextSceneState: buildRegenSceneState(suite.RegenLocation, suite.Two, [frost.id]),
        spendIds: [],
        userTurnUpdate,
      });

      for (const badPayload of suite.InvalidPayloads) {
        assert.throws(() => tryCommit(badPayload), TypeError);
      }
      assert.throws(() => tryCommit(suite.UnsupportedPayload), RangeError);
      for (const badScene of suite.InvalidSceneNumbers) {
        assert.throws(
          () => tryCommit({
            sceneNumber: badScene,
            witnessIds: [frost.id],
            beatUpdates: [{ beatId: beatOneId, witnessIds: [frost.id] }, { beatId: beatTwoId, witnessIds: [viola.id] }],
          }),
          RangeError,
        );
      }
      assert.throws(
        () => tryCommit({ sceneNumber: suite.Two, witnessIds: [frost.id], beatUpdates: suite.EmptyBeatUpdates }),
        RangeError,
      );
      assert.throws(
        () => tryCommit({
          sceneNumber: suite.Two,
          witnessIds: [frost.id],
          beatUpdates: [{ beatId: beatOneId, witnessIds: [frost.id] }, { beatId: beatOneId, witnessIds: [frost.id] }],
        }),
        RangeError,
      );
      assert.throws(
        () => tryCommit({
          sceneNumber: suite.Two,
          witnessIds: [frost.id],
          beatUpdates: [{ beatId: beatOneId, witnessIds: [frost.id] }],
        }),
        RangeError,
      );
      assert.throws(
        () => tryCommit({
          sceneNumber: suite.Two,
          witnessIds: [frost.id],
          beatUpdates: [{ beatId: beatOneId, witnessIds: [frost.id] }, { beatId: foreignBeatId, witnessIds: [viola.id] }],
        }),
        RangeError,
      );

      assert.equal(store.getLatestTurnPair(campaign.id).assistantTurn, null);
      const untouchedUser = store.getTurn(campaign.id, secondPair.userTurn.id);
      assert.equal(untouchedUser.sceneNumber, suite.One);
      assert.deepEqual(untouchedUser.witnessIds, [frost.id, lize.id, viola.id]);
      assert.deepEqual(untouchedUser.beats[suite.Zero].witnessIds, [frost.id, lize.id]);
      assert.deepEqual(untouchedUser.beats[suite.One].witnessIds, [viola.id]);
    } finally {
      store.close();
    }
  });

  it(REGEN_USER_TURN_STORE_SUITE.TestRewindsNewWitnessesOnly, () => {
    const suite = REGEN_USER_TURN_STORE_SUITE;
    const store = new SqliteStore(suite.MemoryDb);
    try {
      const { campaign, frost, lize, sceneState } = createSceneCast(store);
      const otherCampaign = store.createCampaign({
        title: suite.CampaignTwoTitle,
        sceneState: buildRegenSceneState(suite.InitialLocation, suite.One, []),
      });
      const ada = addCampaignCharacter(store, campaign.id, suite.AdaSlug, suite.AdaName, false);
      const viola = addCampaignCharacter(store, campaign.id, suite.ViolaSlug, suite.ViolaName, false);
      const otherChar = addCampaignCharacter(store, otherCampaign.id, suite.OtherSlug, suite.OtherName, false);

      store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: suite.UserBeatOneText, sceneNumber: suite.One, witnessIds: [frost.id, lize.id, ada.id, viola.id] },
        userBeat: { speakerType: SpeakerType.Player, characterId: frost.id, speakerName: frost.name, text: suite.UserBeatOneText, witnessIds: [frost.id, lize.id, ada.id, viola.id] },
        assistantTurn: { mode: TurnMode.Normal, rawText: suite.ReplyTextOne, sceneNumber: suite.One, witnessIds: [frost.id, lize.id, ada.id, viola.id] },
        assistantBeats: [{ speakerType: SpeakerType.Narrator, speakerName: SqliteStore.Settings.NarratorSpeakerName, text: suite.ReplyTextOne, witnessIds: [frost.id, lize.id, ada.id, viola.id] }],
        nextSceneState: sceneState,
      });

      const secondPair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: suite.SecondUserText, sceneNumber: suite.One, witnessIds: [frost.id, lize.id] },
        userBeat: { speakerType: SpeakerType.Player, characterId: frost.id, speakerName: frost.name, text: suite.SecondUserText, witnessIds: [frost.id, lize.id] },
        assistantTurn: { mode: TurnMode.Normal, rawText: suite.ReplyTextTwo, sceneNumber: suite.One, witnessIds: [frost.id, lize.id] },
        assistantBeats: [{ speakerType: SpeakerType.Narrator, speakerName: SqliteStore.Settings.NarratorSpeakerName, text: suite.ReplyTextTwo, witnessIds: [frost.id, lize.id] }],
        nextSceneState: sceneState,
      });

      seedBrainReadSeqs(
        store,
        campaign.id,
        [
          { characterId: lize.id, readToSeq: suite.Four },
          { characterId: ada.id, readToSeq: suite.Four },
          { characterId: viola.id, readToSeq: suite.Two },
        ],
        suite.Four,
      );
      seedBrainReadSeqs(store, otherCampaign.id, [{ characterId: otherChar.id, readToSeq: suite.Five }], suite.Five);

      store.deleteLastAssistantTurn(campaign.id);
      assert.equal(secondPair.userTurn.seq, suite.Three);

      store.commitAssistantTurn({
        campaignId: campaign.id,
        userTurnId: secondPair.userTurn.id,
        assistantTurn: { mode: TurnMode.Normal, rawText: suite.RegenReplyText, sceneNumber: suite.Two, witnessIds: [frost.id, lize.id, ada.id, viola.id] },
        assistantBeats: [{ speakerType: SpeakerType.Narrator, speakerName: SqliteStore.Settings.NarratorSpeakerName, text: suite.RegenReplyText, witnessIds: [frost.id, lize.id, ada.id, viola.id] }],
        nextSceneState: buildRegenSceneState(suite.RegenLocation, suite.Two, [frost.id, lize.id, ada.id, viola.id]),
        spendIds: [],
        userTurnUpdate: {
          sceneNumber: suite.Two,
          witnessIds: [frost.id, lize.id, ada.id, viola.id],
          beatUpdates: [{ beatId: secondPair.userTurn.beats[suite.Zero].id, witnessIds: [frost.id, lize.id, ada.id, viola.id] }],
        },
      });

      assert.equal(store.getBrainReadSeq(lize.id), suite.Four);
      assert.equal(store.getBrainReadSeq(ada.id), suite.Two);
      assert.equal(store.getBrainReadSeq(viola.id), suite.Two);
      assert.equal(store.getBrainReadSeq(otherChar.id), suite.Five);
    } finally {
      store.close();
    }
  });

  /**
   * @param {SqliteStore} store
   * @returns {{campaign: object, frost: object, lize: object, sceneState: object}}
   * @throws {Error}
   */
  function createSceneCast(store) {
    const suite = REGEN_USER_TURN_STORE_SUITE;
    const campaign = store.createCampaign({
      title: suite.CampaignOneTitle,
      sceneState: buildRegenSceneState(suite.InitialLocation, suite.One, []),
    });
    const frost = addCampaignCharacter(store, campaign.id, suite.FrostSlug, suite.FrostName, true);
    const lize = addCampaignCharacter(store, campaign.id, suite.LizeSlug, suite.LizeName, false);
    const sceneState = buildRegenSceneState(suite.InitialLocation, suite.One, [frost.id, lize.id]);
    return { campaign, frost, lize, sceneState };
  }

  /**
   * @param {SqliteStore} store
   * @param {{campaign: object, frost: object, lize: object, sceneState: object}} cast
   * @param {{userBeatFields?: object, extraBeatFields?: object, payloadFields?: object}} [fields]
   * @returns {{userTurn: object, assistantTurn: object}}
   * @throws {Error}
   */
  function commitLinePair(store, cast, { userBeatFields = {}, extraBeatFields = {}, payloadFields = {} } = {}) {
    const suite = REGEN_USER_TURN_STORE_SUITE;
    const witnessIds = [cast.frost.id, cast.lize.id];
    return store.commitTurnPair({
      campaignId: cast.campaign.id,
      userTurn: { mode: TurnMode.Normal, rawText: suite.RawUserText, witnessIds },
      userBeat: {
        speakerType: SpeakerType.Player,
        characterId: cast.frost.id,
        speakerName: cast.frost.name,
        text: suite.UserBeatOneText,
        ...userBeatFields,
      },
      userExtraBeats: [{
        speakerType: SpeakerType.Character,
        characterId: cast.lize.id,
        speakerName: cast.lize.name,
        text: suite.UserBeatTwoText,
        ...extraBeatFields,
      }],
      assistantTurn: { mode: TurnMode.Normal, rawText: suite.ReplyTextOne, witnessIds },
      assistantBeats: [{
        speakerType: SpeakerType.Narrator,
        speakerName: SqliteStore.Settings.NarratorSpeakerName,
        text: suite.ReplyTextOne,
      }],
      nextSceneState: cast.sceneState,
      ...payloadFields,
    });
  }

  /**
   * @param {SqliteStore} store
   * @param {object} scene
   * @returns {{beatWitnesses: Array<Array<Array<string>>>, turnWitnesses: Array<Array<string>>, walkOns: Array<object>, sceneState: object}}
   * @throws {Error}
   */
  function readStoredState(store, scene) {
    const turns = scene.turnIds.map((turnId) => store.getTurn(scene.campaign.id, turnId));
    return {
      beatWitnesses: turns.map((turn) => turn.beats.map((beat) => beat.witnessIds)),
      turnWitnesses: turns.map((turn) => turn.witnessIds),
      walkOns: store.listAllEncounterNpcs(scene.campaign.id).map((npc) => ({ ...npc, updatedAt: null })),
      sceneState: store.getCampaign(scene.campaign.id).sceneState,
    };
  }

  /**
   * @param {(store: SqliteStore, scene: object) => void} run
   * @returns {void}
   * @throws {Error}
   */
  function withMergeScene(run) {
    const suite = REGEN_USER_TURN_STORE_SUITE;
    const store = new SqliteStore(suite.MemoryDb);
    try {
      const cast = createSceneCast(store);
      const ada = addCampaignCharacter(store, cast.campaign.id, suite.AdaSlug, suite.AdaName, false);
      const viola = addCampaignCharacter(store, cast.campaign.id, suite.ViolaSlug, suite.ViolaName, false);
      store.createEncounterNpc(cast.campaign.id, { handle: suite.WalkOnHandle, name: suite.WalkOnName });
      const first = commitLinePair(store, cast);
      const second = commitLinePair(store, cast);
      seedBrainReadSeqs(
        store,
        cast.campaign.id,
        [{ characterId: ada.id, readToSeq: suite.Four }, { characterId: viola.id, readToSeq: suite.Four }],
        suite.Four,
      );
      const scene = {
        ...cast,
        ada,
        viola,
        walkOns: store.listAllEncounterNpcs(cast.campaign.id),
        turnIds: [first.userTurn.id, first.assistantTurn.id, second.userTurn.id, second.assistantTurn.id],
        handedBeatIds: [first.assistantTurn.beats[suite.Zero].id, ...second.userTurn.beats.map((beat) => beat.id)],
      };
      run(store, { ...scene, before: readStoredState(store, scene) });
    } finally {
      store.close();
    }
  }

  /**
   * @param {object} scene
   * @returns {{handle: string, characterId: string, witnessBeatIds: Array<string>}}
   */
  function buildMergeEntry(scene) {
    return {
      handle: REGEN_USER_TURN_STORE_SUITE.WalkOnHandle,
      characterId: scene.ada.id,
      witnessBeatIds: scene.handedBeatIds,
    };
  }

  /**
   * @param {object} scene
   * @param {object | null} directorPlan
   * @returns {object}
   */
  function buildReplyFields(scene, directorPlan) {
    return {
      assistantTurn: {
        mode: TurnMode.Normal,
        rawText: REGEN_USER_TURN_STORE_SUITE.ReplyTextTwo,
        witnessIds: [scene.frost.id, scene.lize.id],
        directorPlan,
      },
      nextSceneState: scene.sceneState,
      encounterNpcsBefore: scene.walkOns,
      nextEncounterNpcs: scene.walkOns,
    };
  }

  /**
   * @param {object} scene
   * @param {unknown} [mergedWalkOns]
   * @param {object} [planFields]
   * @returns {object}
   */
  function buildMergeFields(scene, mergedWalkOns = [buildMergeEntry(scene)], planFields = {}) {
    const suite = REGEN_USER_TURN_STORE_SUITE;
    return {
      ...buildReplyFields(scene, { ...planFields, mergedWalkOns }),
      nextSceneState: buildRegenSceneState(suite.RegenLocation, suite.One, [scene.frost.id, scene.lize.id, scene.ada.id]),
      nextEncounterNpcs: scene.walkOns.map((npc) => ({
        ...npc,
        presence: EncounterNpcPresence.Departed,
        active: false,
        leftTurnSeq: suite.Six,
        mergedIntoCharacterId: scene.ada.id,
      })),
    };
  }

  /**
   * @param {object} scene
   * @returns {Array<object>}
   */
  function buildReplyBeats(scene) {
    return [{
      speakerType: SpeakerType.Narrator,
      speakerName: SqliteStore.Settings.NarratorSpeakerName,
      text: REGEN_USER_TURN_STORE_SUITE.ReplyTextTwo,
      witnessIds: [scene.frost.id, scene.lize.id],
    }];
  }

  /**
   * @param {SqliteStore} store
   * @param {object} scene
   * @param {string} userTurnId
   * @param {object} fields
   * @returns {object}
   * @throws {Error}
   */
  function commitReply(store, scene, userTurnId, fields) {
    return store.commitAssistantTurn({
      campaignId: scene.campaign.id,
      userTurnId,
      assistantBeats: buildReplyBeats(scene),
      spendIds: [],
      ...fields,
    });
  }

  /**
   * @param {SqliteStore} store
   * @param {object} scene
   * @returns {{userTurn: object, assistantTurn: object}}
   * @throws {Error}
   */
  function commitMergingPair(store, scene) {
    return commitLinePair(store, scene, { payloadFields: buildMergeFields(scene) });
  }

  /**
   * @param {SqliteStore} store
   * @param {object} scene
   * @returns {void}
   * @throws {Error}
   */
  function commitMergingReply(store, scene) {
    const pair = commitLinePair(store, scene, { payloadFields: buildReplyFields(scene, null) });
    store.deleteLastAssistantTurn(scene.campaign.id);
    commitReply(store, scene, pair.userTurn.id, buildMergeFields(scene));
  }

  /**
   * @param {SqliteStore} store
   * @param {object} scene
   * @returns {{assistantTurn: object}}
   * @throws {Error}
   */
  function commitMergingStandalone(store, scene) {
    return store.commitStandaloneAssistantTurn({
      campaignId: scene.campaign.id,
      assistantBeats: buildReplyBeats(scene),
      sceneStateBefore: scene.sceneState,
      ...buildMergeFields(scene, [buildMergeEntry(scene)], { continueScene: true }),
    });
  }

  /**
   * @param {SqliteStore} store
   * @param {object} scene
   * @param {{assistantTurn: {id: string}}} committed
   * @returns {void}
   * @throws {Error}
   */
  function replaceMergingStandalone(store, scene, committed) {
    store.replaceStandaloneAssistantTurn({
      campaignId: scene.campaign.id,
      previousAssistantTurnId: committed.assistantTurn.id,
      assistantBeats: buildReplyBeats(scene),
      sceneStateBefore: scene.sceneState,
      ...buildReplyFields(scene, { continueScene: true }),
    });
  }

  const undoPaths = Object.freeze([
    Object.freeze({ merge: commitMergingPair, undo: (store, scene) => store.deleteLastTurnPair(scene.campaign.id) }),
    Object.freeze({
      merge: commitMergingPair,
      undo: (store, scene) => store.deleteLastAssistantTurn(scene.campaign.id),
    }),
    Object.freeze({ merge: commitMergingStandalone, undo: replaceMergingStandalone }),
  ]);

  /**
   * @param {SqliteStore} store
   * @param {object} scene
   * @param {{id: string}} character
   * @returns {void}
   * @throws {Error}
   */
  function saveStretchSummary(store, scene, character) {
    const suite = REGEN_USER_TURN_STORE_SUITE;
    store.saveBrainSummary(null, {
      campaignId: scene.campaign.id,
      characterId: character.id,
      fromSeq: suite.Two,
      toSeq: suite.Three,
      turnCount: suite.Two,
      text: suite.SummaryText,
    });
  }

  /**
   * @param {SqliteStore} store
   * @param {ReadonlyArray<{id: string}>} characters
   * @returns {Array<Array<boolean>>}
   * @throws {Error}
   */
  function readStaleMarks(store, characters) {
    return characters.map((character) => store.loadBrainSummaries(character.id).map((summary) => summary.stale));
  }

  /**
   * @param {object} turn
   * @returns {Array<boolean>}
   */
  function sceneLinesOf(turn) {
    return turn.beats.map((beat) => beat.sceneLine);
  }

  /**
   * @param {string} dbPath
   * @param {string} sql
   * @returns {Array<string>}
   * @throws {Error}
   */
  function readColumnNames(dbPath, sql) {
    const rawDb = new DatabaseSync(dbPath);
    try {
      return rawDb.prepare(sql).all().map((column) => column.name);
    } finally {
      rawDb.close();
    }
  }

  it('stores and maps a line\'s scene mark', () => {
    const suite = REGEN_USER_TURN_STORE_SUITE;
    const store = new SqliteStore(suite.MemoryDb);
    try {
      const cast = createSceneCast(store);
      const firstMarked = commitLinePair(store, cast, { userBeatFields: { sceneLine: true } });
      assert.deepEqual(sceneLinesOf(firstMarked.userTurn), [true, false]);
      assert.deepEqual(sceneLinesOf(firstMarked.assistantTurn), [false]);
      const extraMarked = commitLinePair(store, cast, { extraBeatFields: { sceneLine: true } });
      assert.deepEqual(sceneLinesOf(extraMarked.userTurn), [false, true]);

      store.deleteLastAssistantTurn(cast.campaign.id);
      const [firstBeat, extraBeat] = extraMarked.userTurn.beats;

      /**
       * @param {unknown} firstMark
       * @param {unknown} extraMark
       * @returns {object}
       * @throws {Error}
       */
      const regenerate = (firstMark, extraMark) => store.commitAssistantTurn({
        campaignId: cast.campaign.id,
        userTurnId: extraMarked.userTurn.id,
        assistantTurn: { mode: TurnMode.Normal, rawText: suite.RegenReplyText },
        assistantBeats: [{
          speakerType: SpeakerType.Narrator,
          speakerName: SqliteStore.Settings.NarratorSpeakerName,
          text: suite.RegenReplyText,
        }],
        nextSceneState: cast.sceneState,
        spendIds: [],
        userTurnUpdate: {
          sceneNumber: suite.One,
          witnessIds: [cast.frost.id],
          beatUpdates: [
            { beatId: firstBeat.id, witnessIds: [cast.frost.id], sceneLine: firstMark },
            { beatId: extraBeat.id, witnessIds: [cast.frost.id], sceneLine: extraMark },
          ],
        },
      });

      assert.throws(() => regenerate(suite.NotABoolean, false), TypeError);
      regenerate(true, false);
      assert.deepEqual(sceneLinesOf(store.getTurn(cast.campaign.id, extraMarked.userTurn.id)), [true, false]);

      assert.throws(
        () => commitLinePair(store, cast, { userBeatFields: { sceneLine: suite.NotABoolean } }),
        TypeError,
      );
      assert.throws(
        () => commitLinePair(store, cast, { extraBeatFields: { sceneLine: suite.NotABoolean } }),
        TypeError,
      );

      const [imported] = store.importTurns(cast.campaign.id, [{
        role: TurnRole.User,
        rawText: suite.ImportedLine,
        sceneNumber: suite.One,
        beats: [{
          speakerType: SpeakerType.Character,
          characterId: cast.lize.id,
          speakerName: cast.lize.name,
          text: suite.ImportedLine,
        }],
      }]);
      assert.deepEqual(sceneLinesOf(store.getTurn(cast.campaign.id, imported.id)), [false]);
    } finally {
      store.close();
    }
  });

  it('keeps a walk-on\'s merged link through snapshot, restore and flashback', () => {
    const suite = REGEN_USER_TURN_STORE_SUITE;
    const store = new SqliteStore(suite.MemoryDb);
    try {
      const cast = createSceneCast(store);
      const ada = addCampaignCharacter(store, cast.campaign.id, suite.AdaSlug, suite.AdaName, false);
      store.replaceEncounterNpcs(cast.campaign.id, [{
        id: suite.WalkOnId,
        handle: suite.WalkOnHandle,
        name: suite.WalkOnName,
        presence: EncounterNpcPresence.Departed,
        introducedScene: suite.One,
        introducedTurnSeq: suite.Zero,
        mergedIntoCharacterId: ada.id,
        createdAt: suite.WalkOnTimestamp,
        updatedAt: suite.WalkOnTimestamp,
      }]);

      /**
       * @returns {Array<string | null>}
       * @throws {Error}
       */
      const mergedLinks = () => store.listAllEncounterNpcs(cast.campaign.id).map((npc) => npc.mergedIntoCharacterId);

      assert.deepEqual(mergedLinks(), [ada.id]);

      commitLinePair(store, cast, {
        payloadFields: { encounterNpcsBefore: store.listAllEncounterNpcs(cast.campaign.id), nextEncounterNpcs: [] },
      });
      assert.deepEqual(mergedLinks(), []);
      store.deleteLastTurnPair(cast.campaign.id);
      assert.deepEqual(mergedLinks(), [ada.id]);

      store.startFlashback({
        campaignId: cast.campaign.id,
        mode: FlashbackMode.Told,
        povCharacterId: cast.frost.id,
        povName: cast.frost.name,
        eraLabel: suite.FlashbackEra,
        location: suite.FlashbackLocation,
        castIds: [cast.frost.id],
        listenerIds: [cast.lize.id],
      });
      assert.deepEqual(mergedLinks(), []);
      store.restoreSuspendedFlashback(cast.campaign.id);
      assert.deepEqual(mergedLinks(), [ada.id]);

      assert.equal(store.deleteCharacter(cast.campaign.id, ada.id), true);
      assert.deepEqual(mergedLinks(), [null]);
    } finally {
      store.close();
    }
  });

  it('upgrades a version 28 database', () => {
    const suite = REGEN_USER_TURN_STORE_SUITE;
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), suite.UpgradeTempPrefix));
    tempDirs.push(tempDir);
    const dbPath = path.join(tempDir, suite.UpgradeDbName);
    const seedStore = new SqliteStore(dbPath);
    const cast = createSceneCast(seedStore);
    const pair = commitLinePair(seedStore, cast);
    seedStore.createEncounterNpc(cast.campaign.id, { handle: suite.WalkOnHandle, name: suite.WalkOnName });
    seedStore.close();
    const rawDb = new DatabaseSync(dbPath);
    try {
      rawDb.exec(suite.DowngradeToV28Sql);
    } finally {
      rawDb.close();
    }

    const upgraded = new SqliteStore(dbPath);
    try {
      assert.deepEqual(sceneLinesOf(upgraded.getTurn(cast.campaign.id, pair.userTurn.id)), [false, false]);
      const [walkOn] = upgraded.listAllEncounterNpcs(cast.campaign.id);
      assert.equal(walkOn.mergedIntoCharacterId, null);
    } finally {
      upgraded.close();
    }
    const beatColumns = readColumnNames(dbPath, suite.BeatColumnsSql);
    const walkOnColumns = readColumnNames(dbPath, suite.WalkOnColumnsSql);
    assert.ok(beatColumns.includes(suite.SceneLineColumn));
    assert.ok(walkOnColumns.includes(suite.MergedIntoColumn));
    assert.equal(readUserVersion(dbPath), suite.UpgradedVersion);

    new SqliteStore(dbPath).close();
    assert.deepEqual(readColumnNames(dbPath, suite.BeatColumnsSql), beatColumns);
    assert.deepEqual(readColumnNames(dbPath, suite.WalkOnColumnsSql), walkOnColumns);
    assert.equal(readUserVersion(dbPath), suite.UpgradedVersion);
  });

  it('a merging commit writes the entry and adds the witness to exactly the handed lines', () => {
    const suite = REGEN_USER_TURN_STORE_SUITE;
    for (const merge of [commitMergingPair, commitMergingReply]) {
      withMergeScene((store, scene) => {
        saveStretchSummary(store, scene, scene.ada);
        merge(store, scene);

        const [walkOn] = store.listAllEncounterNpcs(scene.campaign.id);
        assert.equal(walkOn.presence, EncounterNpcPresence.Departed);
        assert.equal(walkOn.leftTurnSeq, suite.Six);
        assert.equal(walkOn.mergedIntoCharacterId, scene.ada.id);
        const unlisted = [scene.frost.id, scene.lize.id];
        const listed = [...unlisted, scene.ada.id];
        const state = readStoredState(store, scene);
        assert.deepEqual(state.beatWitnesses, [[unlisted, unlisted], [listed], [listed, listed], [unlisted]]);
        assert.deepEqual(state.turnWitnesses, scene.before.turnWitnesses);
        assert.equal(store.getBrainReadSeq(scene.ada.id), suite.One);
        assert.equal(store.getBrainReadSeq(scene.viola.id), suite.Four);
        assert.deepEqual(readStaleMarks(store, [scene.ada]), [[true]]);
      });
    }
  });

  it('undoing a merge leaves the stored state from before it', () => {
    for (const undoPath of undoPaths) {
      withMergeScene((store, scene) => {
        const committed = undoPath.merge(store, scene);
        assert.notDeepEqual(readStoredState(store, scene), scene.before);
        undoPath.undo(store, scene, committed);
        assert.deepEqual(readStoredState(store, scene), scene.before);
      });
    }
    for (const isSameAnswer of [true, false]) {
      withMergeScene((store, scene) => {
        const pair = commitMergingPair(store, scene);
        const merged = readStoredState(store, scene);
        store.deleteLastAssistantTurn(scene.campaign.id);
        const fields = isSameAnswer ? buildMergeFields(scene) : buildReplyFields(scene, null);
        commitReply(store, scene, pair.userTurn.id, fields);
        assert.deepEqual(readStoredState(store, scene), isSameAnswer ? merged : scene.before);
      });
    }
  });

  it('a round that finishes after a merge keeps her mark moved back', () => {
    const suite = REGEN_USER_TURN_STORE_SUITE;
    withMergeScene((store, scene) => {
      commitLinePair(store, scene);
      const characterIds = [scene.ada.id, scene.viola.id];
      const { rows } = openRunningRound(store, scene.campaign.id, characterIds, suite.Four, suite.Six);

      commitMergingPair(store, scene);
      for (const row of rows) {
        finishReadRow(store, row.id, suite.Six);
      }

      assert.equal(store.getBrainReadSeq(scene.ada.id), suite.One);
      assert.equal(store.getBrainReadSeq(scene.viola.id), suite.Six);
    });
  });

  it('a brain summary made after the merge is marked stale by the undo', () => {
    for (const undoPath of undoPaths) {
      withMergeScene((store, scene) => {
        const committed = undoPath.merge(store, scene);
        const characters = [scene.ada, scene.viola];
        for (const character of characters) {
          saveStretchSummary(store, scene, character);
        }
        assert.deepEqual(readStaleMarks(store, characters), [[false], [false]]);
        undoPath.undo(store, scene, committed);
        assert.deepEqual(readStaleMarks(store, characters), [[true], [false]]);
      });
    }
  });

  it('rejects a bad merge list', () => {
    const suite = REGEN_USER_TURN_STORE_SUITE;
    withMergeScene((store, scene) => {
      const foreign = createSceneCast(store);
      const foreignBeatId = commitLinePair(store, foreign).userTurn.beats[suite.Zero].id;
      const entry = buildMergeEntry(scene);
      const refusals = [
        [TypeError, suite.NotAList],
        [TypeError, null],
        [TypeError, [suite.NotAList]],
        [TypeError, [null]],
        [TypeError, [{ ...entry, ...suite.UnknownEntryField }]],
        [TypeError, [{ ...entry, handle: suite.Blank }]],
        [TypeError, [{ ...entry, characterId: suite.Zero }]],
        [TypeError, [{ ...entry, witnessBeatIds: suite.NotAList }]],
        [TypeError, [{ ...entry, witnessBeatIds: [suite.Blank] }]],
        [RangeError, [{ ...entry, witnessBeatIds: [suite.MissingId] }]],
        [RangeError, [entry, { ...entry, witnessBeatIds: [foreignBeatId] }]],
        [RangeError, [{ ...entry, characterId: foreign.lize.id, witnessBeatIds: [] }]],
        [RangeError, [{ ...entry, characterId: suite.MissingId }]],
      ];
      for (const [errorType, mergedWalkOns] of refusals) {
        assert.throws(
          () => commitLinePair(store, scene, { payloadFields: buildMergeFields(scene, mergedWalkOns) }),
          errorType,
        );
      }
      assert.deepEqual(readStoredState(store, scene), scene.before);
      assert.equal(store.listTurns(scene.campaign.id).items.length, suite.Four);
      assert.equal(store.getBrainReadSeq(scene.ada.id), suite.Four);
    });
  });
});

const ENCOUNTER_NPC_PRESENCE_STORE_SUITE = Object.freeze({
  SuiteName: 'Task 2: EncounterNpcPresence enum, schema v12 migration, legacy rollback, and presence pagination',
  TestEnumName: 'validates EncounterNpcPresence enum values, labels, ranks, and fromName lookups',
  TestUpgradeName: 'upgrades v11 database to v12 backfilling presence without bumping local_change_seq and restores pre-v12 encounter_npcs_before_json snapshots',
  TestCrudPaginationName: 'supports presence CRUD, rejects conflicting active/presence pairs, and paginates deterministically across active, remote, and departed',
  TempPrefix: 'worlds-store-v12-presence-',
  DbName: 'v11-presence.sqlite',
  DropPresenceIndexSql: 'DROP INDEX IF EXISTS idx_encounter_npcs_campaign_presence',
  DropPresenceColumnSql: 'ALTER TABLE encounter_npcs DROP COLUMN presence',
  SetVersionElevenSql: 'PRAGMA user_version = 11',
  UpdateLegacySnapshotSql: 'UPDATE turns SET encounter_npcs_before_json = ? WHERE id = ?',
  ReadIndexSql: "SELECT name FROM sqlite_master WHERE type = 'index' AND name = 'idx_encounter_npcs_campaign_presence'",
  MemoryDb: ':memory:',
  ExpectedLatest: 35,
  LabelActive: 'In scene',
  LabelRemote: 'Remote',
  LabelDeparted: 'Departed',
  RankActive: 2,
  RankRemote: 1,
  RankDeparted: 0,
  InvalidPresenceValues: Object.freeze(['away', 'present', null, 42]),
  CampaignTitle: 'Signal Tower',
  LocationTower: 'Signal Tower',
  TimeEvening: 'Evening',
  HandleActiveOne: 'active-one',
  NameActiveOne: 'Maren',
  HandleActiveTwo: 'active-two',
  NameActiveTwo: 'Tovin',
  HandleRemoteOne: 'remote-one',
  NameRemoteOne: 'Sera',
  HandleRemoteTwo: 'remote-two',
  NameRemoteTwo: 'Kael',
  HandleDepartedOne: 'departed-one',
  NameDepartedOne: 'Orin',
  HandleDepartedTwo: 'departed-two',
  NameDepartedTwo: 'Bram',
  SpeciesHuman: 'Human',
  UserTurnText: 'Check the dispatch log.',
  ReplyTurnText: 'Static hums across the relay.',
  PlayerName: 'Frost',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Six: 6,
});

describe(ENCOUNTER_NPC_PRESENCE_STORE_SUITE.SuiteName, () => {
  it(ENCOUNTER_NPC_PRESENCE_STORE_SUITE.TestEnumName, () => {
    const suite = ENCOUNTER_NPC_PRESENCE_STORE_SUITE;
    assert.equal(Object.isFrozen(EncounterNpcPresence), true);
    assert.equal(Object.isFrozen(EncounterNpcPresence.AllValues), true);
    assert.equal(Object.isFrozen(EncounterNpcPresence.OrderRank), true);
    assert.equal(EncounterNpcPresence.label(EncounterNpcPresence.Active), suite.LabelActive);
    assert.equal(EncounterNpcPresence.label(EncounterNpcPresence.Remote), suite.LabelRemote);
    assert.equal(EncounterNpcPresence.label(EncounterNpcPresence.Departed), suite.LabelDeparted);
    assert.equal(EncounterNpcPresence.OrderRank[EncounterNpcPresence.Active], suite.RankActive);
    assert.equal(EncounterNpcPresence.OrderRank[EncounterNpcPresence.Remote], suite.RankRemote);
    assert.equal(EncounterNpcPresence.OrderRank[EncounterNpcPresence.Departed], suite.RankDeparted);
    assert.equal(EncounterNpcPresence.fromName(suite.LabelActive), EncounterNpcPresence.Active);
    assert.equal(EncounterNpcPresence.fromName(suite.LabelRemote), EncounterNpcPresence.Remote);
    assert.equal(EncounterNpcPresence.fromName(suite.LabelDeparted), EncounterNpcPresence.Departed);
    for (const validValue of EncounterNpcPresence.AllValues) {
      assert.equal(EncounterNpcPresence.isValid(validValue), true);
    }
    for (const badValue of suite.InvalidPresenceValues) {
      assert.equal(EncounterNpcPresence.isValid(badValue), false);
      assert.throws(() => EncounterNpcPresence.label(badValue), RangeError);
    }
  });

  it(ENCOUNTER_NPC_PRESENCE_STORE_SUITE.TestUpgradeName, () => {
    const suite = ENCOUNTER_NPC_PRESENCE_STORE_SUITE;
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), suite.TempPrefix));
    tempDirs.push(tempDir);
    const dbPath = path.join(tempDir, suite.DbName);
    const seedStore = new SqliteStore(dbPath);
    let campaignId;
    let activeNpcId;
    let departedNpcId;
    let userTurnId;
    let seqBefore;
    let legacyBeforeSnapshot;
    try {
      const campaign = seedStore.createCampaign({ title: suite.CampaignTitle });
      campaignId = campaign.id;
      const activeNpc = seedStore.createEncounterNpc(campaignId, {
        handle: suite.HandleActiveOne,
        name: suite.NameActiveOne,
        species: suite.SpeciesHuman,
      });
      const departedNpc = seedStore.createEncounterNpc(campaignId, {
        handle: suite.HandleDepartedOne,
        name: suite.NameDepartedOne,
        species: suite.SpeciesHuman,
        active: false,
      });
      activeNpcId = activeNpc.id;
      departedNpcId = departedNpc.id;
      legacyBeforeSnapshot = [activeNpc, departedNpc].map((npc) => {
        const legacyCopy = { ...npc };
        delete legacyCopy.presence;
        return legacyCopy;
      });
      const nextSceneState = {
        sceneNumber: suite.One,
        day: suite.One,
        timeLabel: suite.TimeEvening,
        location: suite.LocationTower,
        sceneType: SceneType.Private,
        presentIds: [],
        remoteIds: [],
        offscreenNotes: {},
        activeWalkOns: [],
      };
      const pair = seedStore.commitTurnPair({
        campaignId,
        userTurn: { mode: TurnMode.Normal, rawText: suite.UserTurnText, sceneNumber: suite.One, witnessIds: [] },
        userBeat: { speakerType: SpeakerType.Player, characterId: null, speakerName: suite.PlayerName, text: suite.UserTurnText, witnessIds: [] },
        assistantTurn: { mode: TurnMode.Normal, rawText: suite.ReplyTurnText, sceneNumber: suite.One, witnessIds: [] },
        assistantBeats: [{ speakerType: SpeakerType.Narrator, speakerName: SqliteStore.Settings.NarratorSpeakerName, text: suite.ReplyTurnText, witnessIds: [] }],
        nextSceneState,
        encounterNpcsBefore: [activeNpc, departedNpc],
        nextEncounterNpcs: [
          { ...activeNpc, presence: EncounterNpcPresence.Remote, active: false },
          departedNpc,
        ],
      });
      userTurnId = pair.userTurn.id;
      seedStore.updateEncounterNpc(campaignId, activeNpcId, { active: true });
      seqBefore = seedStore.getLocalChangeSeq();
    } finally {
      seedStore.close();
    }

    const rawDb = new DatabaseSync(dbPath);
    try {
      rawDb.prepare(suite.UpdateLegacySnapshotSql).run(JSON.stringify(legacyBeforeSnapshot), userTurnId);
      rawDb.exec(suite.DropPresenceIndexSql);
      rawDb.exec(suite.DropPresenceColumnSql);
      rawDb.exec(suite.SetVersionElevenSql);
    } finally {
      rawDb.close();
    }

    const upgraded = new SqliteStore(dbPath);
    try {
      assert.equal(readUserVersion(dbPath), suite.ExpectedLatest);
      assert.equal(upgraded.getLocalChangeSeq(), seqBefore);
      const backfilledActive = upgraded.getEncounterNpc(campaignId, activeNpcId);
      const backfilledDeparted = upgraded.getEncounterNpc(campaignId, departedNpcId);
      assert.equal(backfilledActive.presence, EncounterNpcPresence.Active);
      assert.equal(backfilledActive.active, true);
      assert.equal(backfilledDeparted.presence, EncounterNpcPresence.Departed);
      assert.equal(backfilledDeparted.active, false);

      upgraded.updateEncounterNpc(campaignId, activeNpcId, { presence: EncounterNpcPresence.Remote });
      const deleted = upgraded.deleteLastTurnPair(campaignId);
      assert.equal(deleted.restoredEncounterNpcs.length, suite.Two);
      const restoredById = new Map(deleted.restoredEncounterNpcs.map((npc) => [npc.id, npc]));
      assert.equal(restoredById.get(activeNpcId).presence, EncounterNpcPresence.Active);
      assert.equal(restoredById.get(activeNpcId).active, true);
      assert.equal(restoredById.get(departedNpcId).presence, EncounterNpcPresence.Departed);
      assert.equal(restoredById.get(departedNpcId).active, false);
    } finally {
      upgraded.close();
    }

    const verifyDb = new DatabaseSync(dbPath);
    try {
      const indexRow = verifyDb.prepare(suite.ReadIndexSql).get();
      assert.ok(indexRow !== undefined);
    } finally {
      verifyDb.close();
    }
  });

  it(ENCOUNTER_NPC_PRESENCE_STORE_SUITE.TestCrudPaginationName, () => {
    const suite = ENCOUNTER_NPC_PRESENCE_STORE_SUITE;
    const store = new SqliteStore(suite.MemoryDb);
    try {
      const campaign = store.createCampaign({ title: suite.CampaignTitle });
      const activeOne = store.createEncounterNpc(campaign.id, {
        handle: suite.HandleActiveOne,
        name: suite.NameActiveOne,
        presence: EncounterNpcPresence.Active,
      });
      const activeTwo = store.createEncounterNpc(campaign.id, {
        handle: suite.HandleActiveTwo,
        name: suite.NameActiveTwo,
      });
      const remoteOne = store.createEncounterNpc(campaign.id, {
        handle: suite.HandleRemoteOne,
        name: suite.NameRemoteOne,
        presence: EncounterNpcPresence.Remote,
      });
      const remoteTwo = store.createEncounterNpc(campaign.id, {
        handle: suite.HandleRemoteTwo,
        name: suite.NameRemoteTwo,
        presence: EncounterNpcPresence.Remote,
        active: false,
      });
      const departedOne = store.createEncounterNpc(campaign.id, {
        handle: suite.HandleDepartedOne,
        name: suite.NameDepartedOne,
        presence: EncounterNpcPresence.Departed,
      });
      const departedTwo = store.createEncounterNpc(campaign.id, {
        handle: suite.HandleDepartedTwo,
        name: suite.NameDepartedTwo,
        active: false,
      });

      assert.equal(activeOne.active, true);
      assert.equal(activeOne.leftTurnSeq, null);
      assert.equal(remoteOne.presence, EncounterNpcPresence.Remote);
      assert.equal(remoteOne.active, false);
      assert.equal(remoteOne.leftTurnSeq, null);
      assert.equal(remoteTwo.presence, EncounterNpcPresence.Remote);
      assert.equal(departedOne.presence, EncounterNpcPresence.Departed);
      assert.equal(departedOne.active, false);
      assert.equal(departedOne.leftTurnSeq, suite.Zero);
      assert.equal(departedTwo.presence, EncounterNpcPresence.Departed);
      assert.equal(departedTwo.leftTurnSeq, suite.Zero);

      assert.throws(
        () => store.createEncounterNpc(campaign.id, {
          name: suite.NameRemoteOne,
          presence: EncounterNpcPresence.Remote,
          active: true,
        }),
        RangeError,
      );
      assert.throws(
        () => store.createEncounterNpc(campaign.id, {
          name: suite.NameActiveOne,
          presence: EncounterNpcPresence.Active,
          active: false,
        }),
        RangeError,
      );
      assert.throws(
        () => store.updateEncounterNpc(campaign.id, activeTwo.id, {
          presence: EncounterNpcPresence.Departed,
          active: true,
        }),
        RangeError,
      );
      assert.throws(
        () => store.listEncounterNpcs(campaign.id, {
          active: true,
          presence: EncounterNpcPresence.Active,
        }),
        RangeError,
      );

      const allOrdered = store.listAllEncounterNpcs(campaign.id);
      assert.equal(allOrdered.length, suite.Six);
      assert.deepEqual(
        allOrdered.map((npc) => npc.presence),
        [
          EncounterNpcPresence.Active,
          EncounterNpcPresence.Active,
          EncounterNpcPresence.Remote,
          EncounterNpcPresence.Remote,
          EncounterNpcPresence.Departed,
          EncounterNpcPresence.Departed,
        ],
      );

      const paginatedHandles = [];
      let cursor = null;
      for (let pageStep = suite.Zero; pageStep < suite.Three; pageStep += suite.One) {
        const page = store.listEncounterNpcs(campaign.id, { limit: suite.Two, after: cursor });
        assert.equal(page.total, suite.Six);
        assert.equal(page.items.length, suite.Two);
        paginatedHandles.push(...page.items.map((npc) => npc.handle));
        cursor = page.nextCursor;
      }
      assert.equal(cursor, null);
      assert.deepEqual(paginatedHandles, allOrdered.map((npc) => npc.handle));

      const remotePageOne = store.listEncounterNpcs(campaign.id, {
        presence: EncounterNpcPresence.Remote,
        limit: suite.One,
      });
      assert.equal(remotePageOne.total, suite.Two);
      assert.equal(remotePageOne.items.length, suite.One);
      assert.ok(remotePageOne.nextCursor !== null);
      const remotePageTwo = store.listEncounterNpcs(campaign.id, {
        presence: EncounterNpcPresence.Remote,
        limit: suite.One,
        after: remotePageOne.nextCursor,
      });
      assert.equal(remotePageTwo.items.length, suite.One);
      assert.equal(remotePageTwo.nextCursor, null);
      assert.throws(
        () => store.listEncounterNpcs(campaign.id, {
          presence: EncounterNpcPresence.Active,
          after: remotePageOne.nextCursor,
        }),
        RangeError,
      );

      const legacyActive = store.listEncounterNpcs(campaign.id, { active: true });
      const legacyPast = store.listEncounterNpcs(campaign.id, { active: false });
      assert.equal(legacyActive.total, suite.Two);
      assert.equal(legacyPast.total, suite.Two);
      assert.equal(legacyPast.items.every((npc) => npc.presence === EncounterNpcPresence.Departed), true);

      const movedRemote = store.updateEncounterNpc(campaign.id, departedOne.id, {
        presence: EncounterNpcPresence.Remote,
      });
      assert.equal(movedRemote.presence, EncounterNpcPresence.Remote);
      assert.equal(movedRemote.active, false);
      assert.equal(movedRemote.leftTurnSeq, null);

      const movedDeparted = store.updateEncounterNpc(campaign.id, remoteOne.id, {
        presence: EncounterNpcPresence.Departed,
      });
      assert.equal(movedDeparted.presence, EncounterNpcPresence.Departed);
      assert.equal(movedDeparted.active, false);
      assert.equal(movedDeparted.leftTurnSeq, suite.Zero);
    } finally {
      store.close();
    }
  });
});

const REFUSAL_ROUTING_TASK1_STORE_SUITE = Object.freeze({
  SuiteName: 'Refusal Routing Task 1: ContentCeiling, RefusalPolicy, Schema v13, and optional fallback inherit/clear semantics',
  TestEnums: 'freezes ContentCeiling and RefusalPolicy, validates labels/fromName/isValid, and throws RangeError/TypeError on invalid inputs',
  TestMigrationV12ToV13: 'upgrades v12 database to v13 adding content_ceiling/refusal_policy and backfilling optional fallback slots without bumping local_change_seq',
  TestInheritAndClear: 'inherits later-configured global fallback models, isolates explicit campaign overrides, preserves inheritance across unrelated edits, and clears global/campaign fallbacks cleanly',
  TestCampaignCrudAndWizard: 'persists and validates contentCeiling and refusalPolicy across create, update, and wizard without bumping local_change_seq on invalid values',
  MemoryDb: ':memory:',
  TempPrefix: 'worlds-store-refusal-v13-',
  DbName: 'v12-upgrade.sqlite',
  DropV13ColumnsSql: `
    ALTER TABLE campaigns DROP COLUMN content_ceiling;
    ALTER TABLE campaigns DROP COLUMN refusal_policy;
  `,
  SetVersionTwelveSql: 'PRAGMA user_version = 12',
  UpsertSettingSql: 'INSERT INTO settings (key, value_json) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json',
  SelectSettingSql: 'SELECT value_json FROM settings WHERE key = ?',
  UpdateCampaignModelsSql: 'UPDATE campaigns SET models_json = ? WHERE id = ?',
  SelectCampaignModelsSql: 'SELECT models_json FROM campaigns WHERE id = ?',
  TableInfoCampaignsSql: 'PRAGMA table_info(campaigns)',
  ContentCeilingColumn: 'content_ceiling',
  RefusalPolicyColumn: 'refusal_policy',
  ExpectedLatest: 35,
  EmptyModelsJson: '{}',
  EmptyText: '',
  WhitespaceText: '   ',
  GlobalDirector: 'openrouter/dir-v1',
  CampaignDirectorOverride: 'openrouter/dir-override',
  GlobalProseFallbackA: 'openrouter/prose-fb-a',
  GlobalProseFallbackB: 'openrouter/prose-fb-b',
  GlobalLogicFallbackA: 'openrouter/logic-fb-a',
  CampaignProseFallback: 'openrouter/camp-prose-fb',
  CampaignLogicFallback: 'openrouter/camp-logic-fb',
  TitleDefault: 'V12 Legacy Realm',
  TitleEmptyModels: 'V12 Inherit All Realm',
  TitlePrePopulated: 'V12 Existing Fallback Realm',
  TitleInherit: 'Fallback Inherit Realm',
  TitleRenamed: 'Fallback Inherit Realm Renamed',
  TitleExplicitCreate: 'Explicit Ceiling Realm',
  TitleWizard: 'Wizard Ceiling Realm',
  ExpectedContentCeilingLabels: Object.freeze({
    [ContentCeiling.FadeToBlack]: 'Fade to black',
    [ContentCeiling.Sensual]: 'Sensual (non-graphic)',
    [ContentCeiling.Explicit]: 'Explicit (player-led)',
    [ContentCeiling.ExplicitOpen]: 'Explicit (world-driven)',
    [ContentCeiling.ExplicitNsfw]: 'Explicit / NSFW',
  }),
  ExpectedRefusalPolicyLabels: Object.freeze({
    [RefusalPolicy.NonExplicitThenFallback]: 'Non-explicit retry, then fallback',
    [RefusalPolicy.FallbackThenNonExplicit]: 'Fallback model, then non-explicit',
    [RefusalPolicy.NonExplicitOnly]: 'Non-explicit retry only',
    [RefusalPolicy.FallbackOnly]: 'Fallback model only',
  }),
  InvalidEnumValues: Object.freeze(['unknown_value', 'toString', '__proto__', '', null, 42, false]),
  UnknownLabelName: 'Not A Real Label',
  NonStringLabelInput: 123,
  ExpectedSlotCount: 11,
});

describe(REFUSAL_ROUTING_TASK1_STORE_SUITE.SuiteName, () => {
  it(REFUSAL_ROUTING_TASK1_STORE_SUITE.TestEnums, () => {
    const suite = REFUSAL_ROUTING_TASK1_STORE_SUITE;
    assert.equal(Object.isFrozen(ContentCeiling), true);
    assert.equal(Object.isFrozen(ContentCeiling.AllValues), true);
    assert.equal(ContentCeiling.Default, ContentCeiling.Sensual);
    for (const ceilingValue of ContentCeiling.AllValues) {
      const expectedLabel = suite.ExpectedContentCeilingLabels[ceilingValue];
      assert.equal(ContentCeiling.isValid(ceilingValue), true);
      assert.equal(ContentCeiling.label(ceilingValue), expectedLabel);
      assert.equal(ContentCeiling.fromName(expectedLabel), ceilingValue);
      assert.equal(ContentCeiling.fromName(expectedLabel.toUpperCase()), ceilingValue);
    }
    assert.equal(ContentCeiling.fromName(suite.UnknownLabelName), null);
    assert.throws(() => ContentCeiling.fromName(suite.NonStringLabelInput), TypeError);
    for (const invalidValue of suite.InvalidEnumValues) {
      assert.equal(ContentCeiling.isValid(invalidValue), false);
      assert.throws(() => ContentCeiling.label(invalidValue), RangeError);
    }

    assert.equal(Object.isFrozen(RefusalPolicy), true);
    assert.equal(Object.isFrozen(RefusalPolicy.AllValues), true);
    assert.equal(RefusalPolicy.Default, RefusalPolicy.NonExplicitThenFallback);
    for (const policyValue of RefusalPolicy.AllValues) {
      const expectedLabel = suite.ExpectedRefusalPolicyLabels[policyValue];
      assert.equal(RefusalPolicy.isValid(policyValue), true);
      assert.equal(RefusalPolicy.label(policyValue), expectedLabel);
      assert.equal(RefusalPolicy.fromName(expectedLabel), policyValue);
      assert.equal(RefusalPolicy.fromName(expectedLabel.toUpperCase()), policyValue);
    }
    assert.equal(RefusalPolicy.fromName(suite.UnknownLabelName), null);
    assert.throws(() => RefusalPolicy.fromName(suite.NonStringLabelInput), TypeError);
    for (const invalidValue of suite.InvalidEnumValues) {
      assert.equal(RefusalPolicy.isValid(invalidValue), false);
      assert.throws(() => RefusalPolicy.label(invalidValue), RangeError);
    }

    assert.equal(CampaignModelSettings.Settings.Slots.length, suite.ExpectedSlotCount);
    assert.equal(
      CampaignModelSettings.Settings.OptionalSlotSet.has(CampaignModelSettings.Settings.SlotNames.ProseFallback),
      true,
    );
    assert.equal(
      CampaignModelSettings.Settings.OptionalSlotSet.has(CampaignModelSettings.Settings.SlotNames.LogicFallback),
      true,
    );
    assert.deepEqual(
      CampaignModelSettings.Settings.DefaultSampling[CampaignModelSettings.Settings.SlotNames.ProseFallback],
      CampaignModelSettings.Settings.DefaultSampling[CampaignModelSettings.Settings.SlotNames.Composer],
    );
    assert.deepEqual(
      CampaignModelSettings.Settings.DefaultSampling[CampaignModelSettings.Settings.SlotNames.LogicFallback],
      CampaignModelSettings.Settings.DefaultSampling[CampaignModelSettings.Settings.SlotNames.Director],
    );
  });

  it(REFUSAL_ROUTING_TASK1_STORE_SUITE.TestMigrationV12ToV13, () => {
    const suite = REFUSAL_ROUTING_TASK1_STORE_SUITE;
    const slotNames = CampaignModelSettings.Settings.SlotNames;
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), suite.TempPrefix));
    tempDirs.push(tempDir);
    const dbPath = path.join(tempDir, suite.DbName);

    const seedStore = new SqliteStore(dbPath);
    let legacyCampaignId;
    let emptyModelsCampaignId;
    let prePopulatedCampaignId;
    let seqBefore;
    try {
      legacyCampaignId = seedStore.createCampaign({ title: suite.TitleDefault }).id;
      emptyModelsCampaignId = seedStore.createCampaign({ title: suite.TitleEmptyModels }).id;
      prePopulatedCampaignId = seedStore.createCampaign({ title: suite.TitlePrePopulated }).id;
      seqBefore = seedStore.getLocalChangeSeq();
    } finally {
      seedStore.close();
    }

    const rawDb = new DatabaseSync(dbPath);
    try {
      rawDb.exec(suite.DropV13ColumnsSql);
      rawDb.prepare(suite.UpsertSettingSql).run(
        CampaignModelSettings.Settings.ModelsKey,
        JSON.stringify({ [slotNames.Director]: suite.GlobalDirector }),
      );
      rawDb.prepare(suite.UpdateCampaignModelsSql).run(
        JSON.stringify({ [slotNames.Director]: suite.GlobalDirector }),
        legacyCampaignId,
      );
      rawDb.prepare(suite.UpdateCampaignModelsSql).run(suite.EmptyModelsJson, emptyModelsCampaignId);
      rawDb.prepare(suite.UpdateCampaignModelsSql).run(
        JSON.stringify({
          [slotNames.Director]: suite.GlobalDirector,
          [slotNames.ProseFallback]: suite.CampaignProseFallback,
        }),
        prePopulatedCampaignId,
      );
      rawDb.exec(suite.SetVersionTwelveSql);
    } finally {
      rawDb.close();
    }

    const upgraded = new SqliteStore(dbPath);
    try {
      assert.equal(readUserVersion(dbPath), suite.ExpectedLatest);
      assert.equal(upgraded.getLocalChangeSeq(), seqBefore);

      const legacyCampaign = upgraded.getCampaign(legacyCampaignId);
      assert.equal(legacyCampaign.contentCeiling, ContentCeiling.Default);
      assert.equal(legacyCampaign.refusalPolicy, RefusalPolicy.Default);
      assert.equal(legacyCampaign.models[slotNames.ProseFallback], suite.EmptyText);
      assert.equal(legacyCampaign.models[slotNames.LogicFallback], suite.EmptyText);

      const prePopulatedCampaign = upgraded.getCampaign(prePopulatedCampaignId);
      assert.equal(prePopulatedCampaign.models[slotNames.ProseFallback], suite.CampaignProseFallback);
      assert.equal(prePopulatedCampaign.models[slotNames.LogicFallback], suite.EmptyText);
    } finally {
      upgraded.close();
    }

    const verifyDb = new DatabaseSync(dbPath);
    try {
      const campaignColumns = verifyDb.prepare(suite.TableInfoCampaignsSql).all().map((column) => column.name);
      assert.equal(campaignColumns.includes(suite.ContentCeilingColumn), true);
      assert.equal(campaignColumns.includes(suite.RefusalPolicyColumn), true);

      const globalModelsRow = verifyDb.prepare(suite.SelectSettingSql).get(CampaignModelSettings.Settings.ModelsKey);
      const parsedGlobal = JSON.parse(globalModelsRow.value_json);
      assert.equal(Object.hasOwn(parsedGlobal, slotNames.ProseFallback), true);
      assert.equal(Object.hasOwn(parsedGlobal, slotNames.LogicFallback), true);
      assert.equal(parsedGlobal[slotNames.ProseFallback], suite.EmptyText);
      assert.equal(parsedGlobal[slotNames.LogicFallback], suite.EmptyText);

      const legacyModelsRow = verifyDb.prepare(suite.SelectCampaignModelsSql).get(legacyCampaignId);
      const parsedLegacy = JSON.parse(legacyModelsRow.models_json);
      assert.equal(parsedLegacy[slotNames.ProseFallback], suite.EmptyText);
      assert.equal(parsedLegacy[slotNames.LogicFallback], suite.EmptyText);

      const emptyModelsRow = verifyDb.prepare(suite.SelectCampaignModelsSql).get(emptyModelsCampaignId);
      assert.equal(emptyModelsRow.models_json, suite.EmptyModelsJson);
    } finally {
      verifyDb.close();
    }
  });

  it(REFUSAL_ROUTING_TASK1_STORE_SUITE.TestInheritAndClear, () => {
    const suite = REFUSAL_ROUTING_TASK1_STORE_SUITE;
    const slotNames = CampaignModelSettings.Settings.SlotNames;
    const store = new SqliteStore(suite.MemoryDb);
    try {
      store.updateSettings({ models: { [slotNames.Director]: suite.GlobalDirector } });
      const campaign = store.createCampaign({ title: suite.TitleInherit });
      assert.equal(campaign.models[slotNames.ProseFallback], suite.EmptyText);
      assert.equal(campaign.models[slotNames.LogicFallback], suite.EmptyText);

      store.updateSettings({
        models: {
          [slotNames.ProseFallback]: suite.GlobalProseFallbackA,
          [slotNames.LogicFallback]: suite.GlobalLogicFallbackA,
        },
      });
      const afterGlobalSet = store.getCampaign(campaign.id);
      assert.equal(afterGlobalSet.models[slotNames.ProseFallback], suite.GlobalProseFallbackA);
      assert.equal(afterGlobalSet.models[slotNames.LogicFallback], suite.GlobalLogicFallbackA);
      const resolvedAfterGlobalSet = CampaignModelSettings.resolveForCampaign(store, campaign.id);
      assert.equal(resolvedAfterGlobalSet.models[slotNames.ProseFallback], suite.GlobalProseFallbackA);
      assert.equal(resolvedAfterGlobalSet.models[slotNames.LogicFallback], suite.GlobalLogicFallbackA);

      store.updateCampaign(campaign.id, { title: suite.TitleRenamed });
      store.updateCampaign(campaign.id, { models: { [slotNames.Director]: suite.CampaignDirectorOverride } });
      store.updateSettings({ models: { [slotNames.ProseFallback]: suite.GlobalProseFallbackB } });
      const afterUnrelatedEdits = store.getCampaign(campaign.id);
      assert.equal(afterUnrelatedEdits.models[slotNames.Director], suite.CampaignDirectorOverride);
      assert.equal(afterUnrelatedEdits.models[slotNames.ProseFallback], suite.GlobalProseFallbackB);

      const overridden = store.updateCampaign(campaign.id, {
        models: {
          [slotNames.ProseFallback]: suite.CampaignProseFallback,
          [slotNames.LogicFallback]: suite.CampaignLogicFallback,
        },
      });
      assert.equal(overridden.models[slotNames.ProseFallback], suite.CampaignProseFallback);
      assert.equal(overridden.models[slotNames.LogicFallback], suite.CampaignLogicFallback);

      const revertedToInherit = store.updateCampaign(campaign.id, {
        models: {
          [slotNames.ProseFallback]: suite.WhitespaceText,
          [slotNames.LogicFallback]: suite.EmptyText,
        },
      });
      assert.equal(revertedToInherit.models[slotNames.ProseFallback], suite.GlobalProseFallbackB);
      assert.equal(revertedToInherit.models[slotNames.LogicFallback], suite.GlobalLogicFallbackA);

      const clearedGlobal = store.updateSettings({
        models: {
          [slotNames.ProseFallback]: suite.EmptyText,
          [slotNames.LogicFallback]: suite.EmptyText,
        },
      });
      assert.equal(clearedGlobal.models[slotNames.ProseFallback], suite.EmptyText);
      assert.equal(clearedGlobal.models[slotNames.LogicFallback], suite.EmptyText);
      const campaignAfterGlobalClear = store.getCampaign(campaign.id);
      assert.equal(campaignAfterGlobalClear.models[slotNames.ProseFallback], suite.EmptyText);
      assert.equal(campaignAfterGlobalClear.models[slotNames.LogicFallback], suite.EmptyText);
    } finally {
      store.close();
    }
  });

  it(REFUSAL_ROUTING_TASK1_STORE_SUITE.TestCampaignCrudAndWizard, () => {
    const suite = REFUSAL_ROUTING_TASK1_STORE_SUITE;
    const store = new SqliteStore(suite.MemoryDb);
    try {
      const defaultCampaign = store.createCampaign({ title: suite.TitleDefault });
      assert.equal(defaultCampaign.contentCeiling, ContentCeiling.Sensual);
      assert.equal(defaultCampaign.refusalPolicy, RefusalPolicy.NonExplicitThenFallback);

      const explicitCampaign = store.createCampaign({
        title: suite.TitleExplicitCreate,
        contentCeiling: ContentCeiling.Explicit,
        refusalPolicy: RefusalPolicy.FallbackThenNonExplicit,
      });
      assert.equal(explicitCampaign.contentCeiling, ContentCeiling.Explicit);
      assert.equal(explicitCampaign.refusalPolicy, RefusalPolicy.FallbackThenNonExplicit);

      const patchedCampaign = store.updateCampaign(explicitCampaign.id, {
        contentCeiling: ContentCeiling.FadeToBlack,
        refusalPolicy: RefusalPolicy.FallbackOnly,
      });
      assert.equal(patchedCampaign.contentCeiling, ContentCeiling.FadeToBlack);
      assert.equal(patchedCampaign.refusalPolicy, RefusalPolicy.FallbackOnly);

      const wizardResult = store.createCampaignFromWizard({
        title: suite.TitleWizard,
        contentCeiling: ContentCeiling.Explicit,
        refusalPolicy: RefusalPolicy.NonExplicitOnly,
      });
      assert.equal(wizardResult.campaign.contentCeiling, ContentCeiling.Explicit);
      assert.equal(wizardResult.campaign.refusalPolicy, RefusalPolicy.NonExplicitOnly);

      const seqBeforeErrors = store.getLocalChangeSeq();
      for (const invalidValue of suite.InvalidEnumValues) {
        assert.throws(
          () => store.createCampaign({ title: suite.TitleDefault, contentCeiling: invalidValue }),
          RangeError,
        );
        assert.throws(
          () => store.createCampaign({ title: suite.TitleDefault, refusalPolicy: invalidValue }),
          RangeError,
        );
        assert.throws(
          () => store.updateCampaign(explicitCampaign.id, { contentCeiling: invalidValue }),
          RangeError,
        );
        assert.throws(
          () => store.updateCampaign(explicitCampaign.id, { refusalPolicy: invalidValue }),
          RangeError,
        );
        assert.throws(
          () => store.createCampaignFromWizard({ title: suite.TitleWizard, contentCeiling: invalidValue }),
          RangeError,
        );
        assert.throws(
          () => store.createCampaignFromWizard({ title: suite.TitleWizard, refusalPolicy: invalidValue }),
          RangeError,
        );
      }
      assert.equal(store.getLocalChangeSeq(), seqBeforeErrors);
      const reloaded = store.getCampaign(explicitCampaign.id);
      assert.equal(reloaded.contentCeiling, ContentCeiling.FadeToBlack);
      assert.equal(reloaded.refusalPolicy, RefusalPolicy.FallbackOnly);
    } finally {
      store.close();
    }
  });
});

const ATOMIC_NPC_PRESENCE_STORE_SUITE = Object.freeze({
  SuiteName: 'SqliteStore atomic updateCampaign encounterNpcPresence',
  MemoryDb: ':memory:',
  PrimaryTitle: 'Eldoria March',
  ForeignTitle: 'Other Kingdom',
  HeroSlug: 'frost',
  HeroName: 'Frost',
  CompanionSlug: 'seraphina',
  CompanionName: 'Seraphina',
  AlricHandle: 'alric',
  AlricName: 'Captain Alric',
  TobinHandle: 'runner',
  TobinName: 'Tobin',
  ForeignHandle: 'outsider',
  ForeignName: 'Outsider',
  MissingNpcId: 'npc-missing-id',
  InitialLocation: 'Broken Ward Inn',
  UpdatedLocation: 'North Road',
  RolledBackLocation: 'Must Never Commit',
  NarratorName: 'Narrator',
  TurnOneText: 'The column forms up.',
  TurnOneReply: 'Boots crunch on gravel.',
  TurnTwoText: 'We march north.',
  TurnTwoReply: 'Cold rain begins.',
  InvalidPresence: 'hovering',
  BlankId: '   ',
  ExtraFieldValue: 'bad',
  NotArrayValue: 'not-an-array',
  Zero: 0,
  One: 1,
  Two: 2,
  Four: 4,
  OverLimitCount: 201,
  NpcIdPrefix: 'npc-limit-',
});

describe(ATOMIC_NPC_PRESENCE_STORE_SUITE.SuiteName, () => {
  it('commits sceneState and encounterNpcPresence atomically with one change-seq bump, handles left_turn_seq semantics, rolls back on foreign/missing id, and validates inputs', () => {
    const suite = ATOMIC_NPC_PRESENCE_STORE_SUITE;
    const store = new SqliteStore(suite.MemoryDb);
    try {
      const primary = store.createCampaign({
        title: suite.PrimaryTitle,
        sceneState: { location: suite.InitialLocation },
      });
      const foreign = store.createCampaign({ title: suite.ForeignTitle });
      const hero = store.createCharacter(primary.id, {
        slug: suite.HeroSlug,
        name: suite.HeroName,
        isPlayer: true,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Slate,
      });
      const companion = store.createCharacter(primary.id, {
        slug: suite.CompanionSlug,
        name: suite.CompanionName,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Rose,
      });
      const alric = store.createEncounterNpc(primary.id, {
        handle: suite.AlricHandle,
        name: suite.AlricName,
        presence: EncounterNpcPresence.Active,
      });
      const tobin = store.createEncounterNpc(primary.id, {
        handle: suite.TobinHandle,
        name: suite.TobinName,
        presence: EncounterNpcPresence.Departed,
      });
      const outsider = store.createEncounterNpc(foreign.id, {
        handle: suite.ForeignHandle,
        name: suite.ForeignName,
        presence: EncounterNpcPresence.Active,
      });

      store.commitTurnPair({
        campaignId: primary.id,
        userTurn: { mode: TurnMode.Normal, rawText: suite.TurnOneText, witnessIds: [hero.id] },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: hero.id,
          speakerName: suite.HeroName,
          text: suite.TurnOneText,
        },
        assistantTurn: { mode: TurnMode.Normal, rawText: suite.TurnOneReply, witnessIds: [hero.id] },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: suite.NarratorName,
            text: suite.TurnOneReply,
          },
        ],
        nextSceneState: primary.sceneState,
      });

      const seqBeforeAtomic = store.getLocalChangeSeq();
      const updated = store.updateCampaign(primary.id, {
        sceneState: {
          location: suite.UpdatedLocation,
          presentIds: [hero.id, companion.id],
          remoteIds: [],
        },
        encounterNpcPresence: [
          { id: alric.id, presence: EncounterNpcPresence.Departed },
          { id: tobin.id, presence: EncounterNpcPresence.Remote },
        ],
      });
      assert.equal(store.getLocalChangeSeq(), seqBeforeAtomic + suite.One);
      assert.equal(updated.sceneState.location, suite.UpdatedLocation);
      assert.deepEqual(updated.sceneState.presentIds, [hero.id, companion.id]);

      const npcsAfterAtomic = store.listAllEncounterNpcs(primary.id);
      const alricAfterDepart = npcsAfterAtomic.find((npc) => npc.id === alric.id);
      const tobinAfterRemote = npcsAfterAtomic.find((npc) => npc.id === tobin.id);
      assert.equal(alricAfterDepart.presence, EncounterNpcPresence.Departed);
      assert.equal(alricAfterDepart.active, false);
      assert.equal(alricAfterDepart.leftTurnSeq, suite.Two);
      assert.equal(tobinAfterRemote.presence, EncounterNpcPresence.Remote);
      assert.equal(tobinAfterRemote.active, false);
      assert.equal(tobinAfterRemote.leftTurnSeq, null);

      store.commitTurnPair({
        campaignId: primary.id,
        userTurn: { mode: TurnMode.Normal, rawText: suite.TurnTwoText, witnessIds: [hero.id] },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: hero.id,
          speakerName: suite.HeroName,
          text: suite.TurnTwoText,
        },
        assistantTurn: { mode: TurnMode.Normal, rawText: suite.TurnTwoReply, witnessIds: [hero.id] },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: suite.NarratorName,
            text: suite.TurnTwoReply,
          },
        ],
        nextSceneState: updated.sceneState,
      });

      const seqBeforeNpcOnly = store.getLocalChangeSeq();
      store.updateCampaign(primary.id, {
        encounterNpcPresence: [
          { id: alric.id, presence: EncounterNpcPresence.Departed },
          { id: tobin.id, presence: EncounterNpcPresence.Active },
        ],
      });
      assert.equal(store.getLocalChangeSeq(), seqBeforeNpcOnly + suite.One);
      const npcsAfterPreserve = store.listAllEncounterNpcs(primary.id);
      const alricPreserved = npcsAfterPreserve.find((npc) => npc.id === alric.id);
      const tobinActive = npcsAfterPreserve.find((npc) => npc.id === tobin.id);
      assert.equal(alricPreserved.leftTurnSeq, suite.Two);
      assert.equal(tobinActive.presence, EncounterNpcPresence.Active);
      assert.equal(tobinActive.active, true);
      assert.equal(tobinActive.leftTurnSeq, null);

      store.updateCampaign(primary.id, {
        encounterNpcPresence: [{ id: tobin.id, presence: EncounterNpcPresence.Departed }],
      });
      const tobinDepartedLater = store.listAllEncounterNpcs(primary.id).find((npc) => npc.id === tobin.id);
      assert.equal(tobinDepartedLater.leftTurnSeq, suite.Four);

      const seqBeforeRollback = store.getLocalChangeSeq();
      assert.throws(
        () => store.updateCampaign(primary.id, {
          sceneState: { location: suite.RolledBackLocation, presentIds: [hero.id], remoteIds: [] },
          encounterNpcPresence: [
            { id: alric.id, presence: EncounterNpcPresence.Active },
            { id: outsider.id, presence: EncounterNpcPresence.Remote },
          ],
        }),
        RangeError,
      );
      assert.throws(
        () => store.updateCampaign(primary.id, {
          sceneState: { location: suite.RolledBackLocation },
          encounterNpcPresence: [
            { id: alric.id, presence: EncounterNpcPresence.Active },
            { id: suite.MissingNpcId, presence: EncounterNpcPresence.Active },
          ],
        }),
        RangeError,
      );
      assert.equal(store.getLocalChangeSeq(), seqBeforeRollback);
      const campaignAfterRollback = store.getCampaign(primary.id);
      assert.equal(campaignAfterRollback.sceneState.location, suite.UpdatedLocation);
      assert.deepEqual(campaignAfterRollback.sceneState.presentIds, [hero.id, companion.id]);
      const alricAfterRollback = store.listAllEncounterNpcs(primary.id).find((npc) => npc.id === alric.id);
      assert.equal(alricAfterRollback.presence, EncounterNpcPresence.Departed);
      assert.equal(alricAfterRollback.active, false);
      assert.equal(alricAfterRollback.leftTurnSeq, suite.Two);

      assert.throws(
        () => store.updateCampaign(primary.id, { encounterNpcPresence: suite.NotArrayValue }),
        TypeError,
      );
      assert.throws(
        () => store.updateCampaign(primary.id, {
          encounterNpcPresence: [
            { id: alric.id, presence: EncounterNpcPresence.Active },
            { id: alric.id, presence: EncounterNpcPresence.Remote },
          ],
        }),
        RangeError,
      );
      assert.throws(
        () => store.updateCampaign(primary.id, {
          encounterNpcPresence: [{ id: alric.id, presence: suite.InvalidPresence }],
        }),
        RangeError,
      );
      assert.throws(
        () => store.updateCampaign(primary.id, {
          encounterNpcPresence: [{ id: suite.BlankId, presence: EncounterNpcPresence.Active }],
        }),
        RangeError,
      );
      assert.throws(
        () => store.updateCampaign(primary.id, {
          encounterNpcPresence: [{ id: alric.id, presence: EncounterNpcPresence.Active, extra: suite.ExtraFieldValue }],
        }),
        RangeError,
      );
      const oversizedBatch = Array.from({ length: suite.OverLimitCount }, (unusedItem, idx) => ({
        id: `${suite.NpcIdPrefix}${idx}`,
        presence: EncounterNpcPresence.Active,
      }));
      assert.throws(
        () => store.updateCampaign(primary.id, { encounterNpcPresence: oversizedBatch }),
        RangeError,
      );
      assert.equal(store.getLocalChangeSeq(), seqBeforeRollback);
    } finally {
      store.close();
    }
  });
});

const FINDING_EXCERPT_STORE_SUITE = Object.freeze({
  SuiteName: 'FindingExcerpt & SqliteStore.listFindings context enrichment',
  CampaignTitle: 'Excerpt Vale',
  LocationGate: 'North Gate',
  TimeDusk: 'Dusk',
  HeroSlug: 'rowan',
  HeroName: 'Rowan',
  LyraSlug: 'lyra',
  LyraName: 'Lyra',
  CorinSlug: 'corin',
  CorinName: 'Corin',
  NarratorName: 'Narrator',
  SubjectBram: 'S_BRAM',
  SubjectBramName: 'Bram Oakhart',
  SubjectLyra: 'S_LYRA',
  FactEyesId: 'fact-eyes',
  CategoryEyes: 'eyes',
  BookEyes: 'storm-grey eyes',
  NameMismatchSummary: 'Unrecognized name Bran',
  ContradictionSummary: 'Eye color mismatch',
  BranQuote: 'Bran',
  ContradictionQuote: 'two small unshod mountain ponies',
  SecretQuote: 'secret vault beneath the mill',
  PunctuationQuote: '...',
  TokenFallbackBeatText: 'Before the bell tolled, she whispered, "Ask BRAN — quickly!" while stepping back from the lantern.',
  TokenFallbackQuote: 'ask bran quickly',
  UserTurnPrompt: 'Check the north gate.',
  SoloTurnReply: 'Rain hammered the cobbles beside the watchtower while the gatekeeper held the iron key.',
  SoloQuote: 'gatekeeper held the iron key',
  SharedPhraseQuote: 'silver lantern',
  BeatOneId: 'beat-1',
  BeatTwoId: 'beat-2',
  BeatThreeId: 'beat-3',
  CharLyraId: 'char-lyra',
  CharCorinId: 'char-corin',
  ShortText: 'Bran waited beside the north gate.',
  LeadChunk: 'alpha bravo charlie delta echo foxtrot golf hotel india juliet kilo lima mike november oscar papa quebec romeo sierra tango uniform victor whiskey xray yankee zulu ',
  TailChunk: 'amber bronze copper silver platinum cobalt nickel iron steel brass pewter granite marble basalt slate quartz flint jasper onyx opal ruby emerald sapphire topaz ',
  BranSentence: 'and asked Bran to check the north gate bolt before midnight ',
  ContradictionSentence: 'while two small unshod mountain ponies scrambled up the rocky grade ',
  SecretSentence: 'near the secret vault beneath the mill before the watch changed ',
  NarratorNoMatchText: 'The fog rolled across the courtyard.',
  SpeakerBeatText: 'Lyra spotted a silver lantern near the cellar steps.',
  OtherBeatText: 'Corin raised a silver lantern over the gate.',
  LongQuotePrefix: 'meadow ',
  RepeatTwentyFour: 24,
  RepeatTwo: 2,
  TurnSeqOne: 1,
  TurnSeqFour: 4,
  TurnSeqSeven: 7,
  NameMismatchMaxChars: 180,
  DefaultMaxChars: 220,
  EllipsisLength: 3,
  DoubleEllipsisLength: 6,
  One: 1,
  Two: 2,
  Ellipsis: '...',
  EllipsisLeftSpace: '... ',
  EllipsisRightSpace: ' ...',
  BlankText: '   ',
  TempPrefix: 'worlds-finding-excerpt-',
  DbName: 'finding-excerpt.sqlite',
  DeleteBeatsSql: 'DELETE FROM beats WHERE turn_id = ?',
  BranchWord: 'branch',
  BranchBeatText: 'She gripped the oak branch beside the stone wall.',
  BranBeatText: 'Then she called out to Bran near the inner gate.',
  DottedI: 'İ',
  RepeatTwoHundred: 200,
  BranSpaced: ' Bran ',
});

describe(FINDING_EXCERPT_STORE_SUITE.SuiteName, () => {
  it('centers NameMismatch (~180 chars) and Contradiction/SecretLeak (~220 chars) excerpts cleanly, handles short text verbatim, and enforces boundary safety', () => {
    const suite = FINDING_EXCERPT_STORE_SUITE;
    const longPrefix = suite.LeadChunk.repeat(suite.RepeatTwo);
    const longSuffix = suite.TailChunk.repeat(suite.RepeatTwo);

    const branText = `${longPrefix}${suite.BranSentence}${longSuffix}`;
    const branResult = FindingExcerpt.build({
      kind: FindingKind.NameMismatch,
      quote: suite.BranQuote,
      speakerCharacterId: suite.CharLyraId,
      turn: { seq: suite.TurnSeqFour, raw_text: branText },
      beats: [
        {
          id: suite.BeatOneId,
          character_id: suite.CharLyraId,
          speaker_name: suite.LyraName,
          text: branText,
        },
      ],
    });
    assert.equal(branResult.turnSeq, suite.TurnSeqFour);
    assert.equal(branResult.turnBeatId, suite.BeatOneId);
    assert.equal(branResult.turnSpeaker, suite.LyraName);
    assert.equal(branResult.turnExcerpt.includes(suite.BranQuote), true);
    assert.equal(branResult.turnExcerpt.startsWith(suite.Ellipsis), true);
    assert.equal(branResult.turnExcerpt.endsWith(suite.Ellipsis), true);
    assert.equal(branResult.turnExcerpt.startsWith(suite.EllipsisLeftSpace), false);
    assert.equal(branResult.turnExcerpt.endsWith(suite.EllipsisRightSpace), false);
    assert.equal(
      branResult.turnExcerpt.length <= suite.NameMismatchMaxChars + suite.DoubleEllipsisLength,
      true,
    );

    const contradictionText = `${longPrefix}${suite.ContradictionSentence}${longSuffix}`;
    const contradictionResult = FindingExcerpt.build({
      kind: FindingKind.Contradiction,
      quote: suite.ContradictionQuote,
      speakerCharacterId: suite.CharLyraId,
      turn: { seq: suite.TurnSeqFour, raw_text: contradictionText },
      beats: [
        {
          id: suite.BeatOneId,
          character_id: suite.CharLyraId,
          speaker_name: suite.LyraName,
          text: contradictionText,
        },
      ],
    });
    assert.equal(contradictionResult.turnExcerpt.includes(suite.ContradictionQuote), true);
    assert.equal(contradictionResult.turnExcerpt.startsWith(suite.Ellipsis), true);
    assert.equal(contradictionResult.turnExcerpt.endsWith(suite.Ellipsis), true);
    assert.equal(contradictionResult.turnExcerpt.startsWith(suite.EllipsisLeftSpace), false);
    assert.equal(contradictionResult.turnExcerpt.endsWith(suite.EllipsisRightSpace), false);
    assert.equal(
      contradictionResult.turnExcerpt.length > suite.NameMismatchMaxChars + suite.DoubleEllipsisLength,
      true,
    );
    assert.equal(
      contradictionResult.turnExcerpt.length <= suite.DefaultMaxChars + suite.DoubleEllipsisLength,
      true,
    );

    const secretText = `${longPrefix}${suite.SecretSentence}${longSuffix}`;
    const secretResult = FindingExcerpt.build({
      kind: FindingKind.SecretLeak,
      quote: suite.SecretQuote,
      speakerCharacterId: suite.CharCorinId,
      turn: { seq: suite.TurnSeqSeven, raw_text: secretText },
      beats: [
        {
          id: suite.BeatTwoId,
          character_id: suite.CharCorinId,
          speaker_name: suite.CorinName,
          text: secretText,
        },
      ],
    });
    assert.equal(secretResult.turnSeq, suite.TurnSeqSeven);
    assert.equal(secretResult.turnBeatId, suite.BeatTwoId);
    assert.equal(secretResult.turnSpeaker, suite.CorinName);
    assert.equal(secretResult.turnExcerpt.includes(suite.SecretQuote), true);
    assert.equal(
      secretResult.turnExcerpt.length <= suite.DefaultMaxChars + suite.DoubleEllipsisLength,
      true,
    );

    const shortResult = FindingExcerpt.build({
      kind: FindingKind.NameMismatch,
      quote: suite.BranQuote,
      speakerCharacterId: suite.CharLyraId,
      turn: { seq: suite.TurnSeqOne, raw_text: suite.ShortText },
      beats: [
        {
          id: suite.BeatOneId,
          character_id: suite.CharLyraId,
          speaker_name: suite.LyraName,
          text: suite.ShortText,
        },
      ],
    });
    assert.equal(shortResult.turnExcerpt, suite.ShortText);
    assert.equal(shortResult.turnExcerpt.includes(suite.Ellipsis), false);
  });

  it('enforces candidate priority, token-sequence matching, null-speaker safety, punctuation/long quotes, and empty/null turn fallbacks', () => {
    const suite = FINDING_EXCERPT_STORE_SUITE;

    const speakerPreferred = FindingExcerpt.build({
      kind: FindingKind.Contradiction,
      quote: suite.SharedPhraseQuote,
      speakerCharacterId: suite.CharLyraId,
      turn: { seq: suite.TurnSeqFour, raw_text: suite.OtherBeatText },
      beats: [
        {
          id: suite.BeatOneId,
          character_id: suite.CharCorinId,
          speaker_name: suite.CorinName,
          text: suite.OtherBeatText,
        },
        {
          id: suite.BeatTwoId,
          character_id: suite.CharLyraId,
          speaker_name: suite.LyraName,
          text: suite.SpeakerBeatText,
        },
      ],
    });
    assert.equal(speakerPreferred.turnBeatId, suite.BeatTwoId);
    assert.equal(speakerPreferred.turnSpeaker, suite.LyraName);
    assert.equal(speakerPreferred.turnExcerpt, suite.SpeakerBeatText);

    const anyQuoteFallback = FindingExcerpt.build({
      kind: FindingKind.Contradiction,
      quote: suite.SharedPhraseQuote,
      speakerCharacterId: suite.CharLyraId,
      turn: { seq: suite.TurnSeqFour, raw_text: suite.OtherBeatText },
      beats: [
        {
          id: suite.BeatOneId,
          character_id: suite.CharLyraId,
          speaker_name: suite.LyraName,
          text: suite.NarratorNoMatchText,
        },
        {
          id: suite.BeatTwoId,
          character_id: suite.CharCorinId,
          speaker_name: suite.CorinName,
          text: suite.OtherBeatText,
        },
      ],
    });
    assert.equal(anyQuoteFallback.turnBeatId, suite.BeatTwoId);
    assert.equal(anyQuoteFallback.turnSpeaker, suite.CorinName);

    const tokenMatched = FindingExcerpt.build({
      kind: FindingKind.NameMismatch,
      quote: suite.TokenFallbackQuote,
      speakerCharacterId: null,
      turn: { seq: suite.TurnSeqFour, raw_text: suite.TokenFallbackBeatText },
      beats: [
        {
          id: suite.BeatOneId,
          character_id: null,
          speaker_name: suite.NarratorName,
          text: suite.NarratorNoMatchText,
        },
        {
          id: suite.BeatThreeId,
          character_id: suite.CharLyraId,
          speaker_name: suite.LyraName,
          text: suite.TokenFallbackBeatText,
        },
      ],
    });
    assert.equal(tokenMatched.turnBeatId, suite.BeatThreeId);
    assert.equal(tokenMatched.turnSpeaker, suite.LyraName);
    assert.equal(tokenMatched.turnExcerpt, suite.TokenFallbackBeatText);

    const nullSpeakerNoMatch = FindingExcerpt.build({
      kind: FindingKind.Contradiction,
      quote: suite.SharedPhraseQuote,
      speakerCharacterId: null,
      turn: { seq: suite.TurnSeqFour, raw_text: suite.NarratorNoMatchText },
      beats: [
        {
          id: suite.BeatOneId,
          character_id: null,
          speaker_name: suite.NarratorName,
          text: suite.NarratorNoMatchText,
        },
        {
          id: suite.BeatTwoId,
          character_id: suite.CharCorinId,
          speaker_name: suite.CorinName,
          text: suite.OtherBeatText,
        },
      ],
    });
    assert.equal(nullSpeakerNoMatch.turnBeatId, suite.BeatTwoId);
    assert.equal(nullSpeakerNoMatch.turnSpeaker, suite.CorinName);

    const longText = `${suite.LeadChunk.repeat(suite.RepeatTwo)}${suite.TailChunk.repeat(suite.RepeatTwo)}`;
    const punctuationResult = FindingExcerpt.build({
      kind: FindingKind.Contradiction,
      quote: suite.PunctuationQuote,
      speakerCharacterId: null,
      turn: { seq: suite.TurnSeqFour, raw_text: longText },
      beats: [],
    });
    assert.equal(punctuationResult.turnBeatId, null);
    assert.equal(punctuationResult.turnSpeaker, null);
    assert.equal(punctuationResult.turnExcerpt.endsWith(suite.Ellipsis), true);
    assert.equal(punctuationResult.turnExcerpt.startsWith(suite.Ellipsis), false);
    assert.equal(
      punctuationResult.turnExcerpt.length <= suite.DefaultMaxChars + suite.EllipsisLength,
      true,
    );

    const hugeQuote = suite.LongQuotePrefix.repeat(suite.RepeatTwentyFour) + suite.LongQuotePrefix.repeat(suite.RepeatTwentyFour);
    const hugeBeatText = `${suite.LeadChunk}${hugeQuote}${suite.TailChunk}`;
    const hugeQuoteResult = FindingExcerpt.build({
      kind: FindingKind.Contradiction,
      quote: hugeQuote.trim(),
      speakerCharacterId: suite.CharLyraId,
      turn: { seq: suite.TurnSeqFour, raw_text: hugeBeatText },
      beats: [
        {
          id: suite.BeatOneId,
          character_id: suite.CharLyraId,
          speaker_name: suite.LyraName,
          text: hugeBeatText,
        },
      ],
    });
    assert.equal(
      hugeQuoteResult.turnExcerpt.length <= suite.DefaultMaxChars + suite.DoubleEllipsisLength,
      true,
    );

    const rawFallback = FindingExcerpt.build({
      kind: FindingKind.Contradiction,
      quote: suite.SoloQuote,
      speakerCharacterId: null,
      turn: { seq: suite.TurnSeqFour, raw_text: suite.SoloTurnReply },
      beats: [],
    });
    assert.equal(rawFallback.turnSeq, suite.TurnSeqFour);
    assert.equal(rawFallback.turnBeatId, null);
    assert.equal(rawFallback.turnSpeaker, null);
    assert.equal(rawFallback.turnExcerpt, suite.SoloTurnReply);

    assert.deepEqual(
      FindingExcerpt.build({ kind: FindingKind.NameMismatch, quote: suite.BranQuote, turn: null, beats: [] }),
      { turnSeq: null, turnBeatId: null, turnSpeaker: null, turnExcerpt: null },
    );
    assert.deepEqual(
      FindingExcerpt.build({
        kind: FindingKind.NameMismatch,
        quote: suite.BranQuote,
        turn: { seq: suite.TurnSeqOne, raw_text: suite.BlankText },
        beats: [{ id: suite.BeatOneId, text: suite.BlankText }],
      }),
      { turnSeq: suite.TurnSeqOne, turnBeatId: null, turnSpeaker: null, turnExcerpt: null },
    );
  });

  it('enforces whole-word token boundaries against substring traps and preserves UTF-16 indices across case-folding expansion', () => {
    const suite = FINDING_EXCERPT_STORE_SUITE;

    const branchThenBran = `${suite.BranchBeatText} ${suite.LeadChunk.repeat(suite.RepeatTwo)}${suite.BranSentence}${suite.TailChunk.repeat(suite.RepeatTwo)}`;
    const sameBeatResult = FindingExcerpt.build({
      kind: FindingKind.NameMismatch,
      quote: suite.BranQuote,
      speakerCharacterId: suite.CharLyraId,
      turn: { seq: suite.TurnSeqFour, raw_text: branchThenBran },
      beats: [
        {
          id: suite.BeatOneId,
          character_id: suite.CharLyraId,
          speaker_name: suite.LyraName,
          text: branchThenBran,
        },
      ],
    });
    assert.equal(sameBeatResult.turnExcerpt.includes(suite.BranQuote), true);
    assert.equal(sameBeatResult.turnExcerpt.includes(suite.BranchWord), false);

    const sameSpeakerMultiBeat = FindingExcerpt.build({
      kind: FindingKind.NameMismatch,
      quote: suite.BranQuote,
      speakerCharacterId: suite.CharLyraId,
      turn: { seq: suite.TurnSeqFour, raw_text: `${suite.BranchBeatText} ${suite.BranBeatText}` },
      beats: [
        {
          id: suite.BeatOneId,
          character_id: suite.CharLyraId,
          speaker_name: suite.LyraName,
          text: suite.BranchBeatText,
        },
        {
          id: suite.BeatTwoId,
          character_id: suite.CharLyraId,
          speaker_name: suite.LyraName,
          text: suite.BranBeatText,
        },
      ],
    });
    assert.equal(sameSpeakerMultiBeat.turnBeatId, suite.BeatTwoId);
    assert.equal(sameSpeakerMultiBeat.turnExcerpt.includes(suite.BranQuote), true);

    const nullSpeakerMultiBeat = FindingExcerpt.build({
      kind: FindingKind.NameMismatch,
      quote: suite.BranQuote,
      speakerCharacterId: null,
      turn: { seq: suite.TurnSeqFour, raw_text: `${suite.BranchBeatText} ${suite.BranBeatText}` },
      beats: [
        {
          id: suite.BeatOneId,
          character_id: null,
          speaker_name: suite.NarratorName,
          text: suite.BranchBeatText,
        },
        {
          id: suite.BeatTwoId,
          character_id: suite.CharLyraId,
          speaker_name: suite.LyraName,
          text: suite.BranBeatText,
        },
      ],
    });
    assert.equal(nullSpeakerMultiBeat.turnBeatId, suite.BeatTwoId);
    assert.equal(nullSpeakerMultiBeat.turnSpeaker, suite.LyraName);
    assert.equal(nullSpeakerMultiBeat.turnExcerpt.includes(suite.BranQuote), true);

    const utf16ExpansionText = `${suite.DottedI.repeat(suite.RepeatTwoHundred)}${suite.BranSpaced}${suite.TailChunk.repeat(suite.RepeatTwo)}`;
    const utf16Result = FindingExcerpt.build({
      kind: FindingKind.NameMismatch,
      quote: suite.BranQuote,
      speakerCharacterId: suite.CharLyraId,
      turn: { seq: suite.TurnSeqFour, raw_text: utf16ExpansionText },
      beats: [
        {
          id: suite.BeatOneId,
          character_id: suite.CharLyraId,
          speaker_name: suite.LyraName,
          text: utf16ExpansionText,
        },
      ],
    });
    assert.equal(utf16Result.turnExcerpt.includes(suite.BranQuote), true);
  });

  it('SqliteStore.listFindings batch-enriches multi-beat ensemble turns and solo raw_text turns while preserving all finding fields', () => {
    const suite = FINDING_EXCERPT_STORE_SUITE;
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), suite.TempPrefix));
    tempDirs.push(tempDir);
    const dbPath = path.join(tempDir, suite.DbName);
    const store = new SqliteStore(dbPath);
    let campaign;
    let lyra;
    let ensemblePair;
    let soloPair;
    let nameFinding;
    let soloFinding;
    try {
      campaign = store.createCampaign({
        title: suite.CampaignTitle,
        sceneState: {
          sceneNumber: suite.One,
          day: suite.One,
          timeLabel: suite.TimeDusk,
          location: suite.LocationGate,
          sceneType: SceneType.Private,
          presentIds: [],
          remoteIds: [],
          offscreenNotes: {},
          activeWalkOns: [],
        },
      });
      const rowan = store.createCharacter(campaign.id, {
        slug: suite.HeroSlug,
        name: suite.HeroName,
        isPlayer: true,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Slate,
      });
      lyra = store.createCharacter(campaign.id, {
        slug: suite.LyraSlug,
        name: suite.LyraName,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Rose,
      });
      const corin = store.createCharacter(campaign.id, {
        slug: suite.CorinSlug,
        name: suite.CorinName,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Amber,
      });

      const longPrefix = suite.LeadChunk.repeat(suite.RepeatTwo);
      const longSuffix = suite.TailChunk.repeat(suite.RepeatTwo);
      const lyraLongText = `${longPrefix}${suite.BranSentence}${longSuffix}`;
      ensemblePair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: suite.UserTurnPrompt, witnessIds: [rowan.id, lyra.id, corin.id] },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: rowan.id,
          speakerName: rowan.name,
          text: suite.UserTurnPrompt,
        },
        assistantTurn: { mode: TurnMode.Normal, rawText: lyraLongText, witnessIds: [rowan.id, lyra.id, corin.id] },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: suite.NarratorName,
            text: suite.OtherBeatText,
          },
          {
            speakerType: SpeakerType.Character,
            characterId: corin.id,
            speakerName: corin.name,
            text: suite.OtherBeatText,
          },
          {
            speakerType: SpeakerType.Character,
            characterId: lyra.id,
            speakerName: lyra.name,
            text: lyraLongText,
          },
        ],
        nextSceneState: campaign.sceneState,
      });

      soloPair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: suite.UserTurnPrompt, witnessIds: [rowan.id] },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: rowan.id,
          speakerName: rowan.name,
          text: suite.UserTurnPrompt,
        },
        assistantTurn: { mode: TurnMode.Normal, rawText: suite.SoloTurnReply, witnessIds: [rowan.id] },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: suite.NarratorName,
            text: suite.SoloTurnReply,
          },
        ],
        nextSceneState: campaign.sceneState,
      });

      [nameFinding] = store.insertFindings(campaign.id, ensemblePair.assistantTurn.id, [
        {
          kind: FindingKind.NameMismatch,
          subjectId: suite.SubjectBram,
          subjectName: suite.SubjectBramName,
          speakerCharacterId: lyra.id,
          summary: suite.NameMismatchSummary,
          quote: suite.BranQuote,
        },
      ]);
      [soloFinding] = store.insertFindings(campaign.id, soloPair.assistantTurn.id, [
        {
          kind: FindingKind.Contradiction,
          subjectId: suite.SubjectLyra,
          subjectName: lyra.name,
          speakerCharacterId: null,
          factId: suite.FactEyesId,
          category: suite.CategoryEyes,
          bookText: suite.BookEyes,
          summary: suite.ContradictionSummary,
          quote: suite.SoloQuote,
        },
      ]);
    } finally {
      store.close();
    }

    const rawDb = new DatabaseSync(dbPath);
    try {
      rawDb.prepare(suite.DeleteBeatsSql).run(soloPair.assistantTurn.id);
    } finally {
      rawDb.close();
    }

    const reopened = new SqliteStore(dbPath);
    try {
      const page = reopened.listFindings(campaign.id);
      assert.equal(page.total, suite.Two);
      const listedName = page.items.find((item) => item.id === nameFinding.id);
      const listedSolo = page.items.find((item) => item.id === soloFinding.id);

      assert.equal(listedName.kind, FindingKind.NameMismatch);
      assert.equal(listedName.quote, suite.BranQuote);
      assert.equal(listedName.subjectName, suite.SubjectBramName);
      assert.equal(listedName.speakerCharacterId, lyra.id);
      assert.equal(listedName.turnSeq, ensemblePair.assistantTurn.seq);
      assert.equal(listedName.turnBeatId, ensemblePair.assistantTurn.beats[suite.Two].id);
      assert.equal(listedName.turnSpeaker, lyra.name);
      assert.equal(listedName.turnExcerpt.includes(suite.BranQuote), true);
      assert.equal(
        listedName.turnExcerpt.length <= suite.NameMismatchMaxChars + suite.DoubleEllipsisLength,
        true,
      );

      assert.equal(listedSolo.kind, FindingKind.Contradiction);
      assert.equal(listedSolo.factId, suite.FactEyesId);
      assert.equal(listedSolo.bookText, suite.BookEyes);
      assert.equal(listedSolo.quote, suite.SoloQuote);
      assert.equal(listedSolo.turnSeq, soloPair.assistantTurn.seq);
      assert.equal(listedSolo.turnBeatId, null);
      assert.equal(listedSolo.turnSpeaker, null);
      assert.equal(listedSolo.turnExcerpt, suite.SoloTurnReply);
    } finally {
      reopened.close();
    }
  });
});

describe('Task A1: Schema v17 live protocol defaults and legacy stock upgrade', () => {
  const LiveDefaultsSuite = Object.freeze({
    TempPrefix: 'worlds-store-v17-',
    DbName: 'v17-protocol.sqlite',
    VersionSeventeen: 17,
    Zero: 0,
    One: 1,
    FirstIndex: 0,
    SecondIndex: 1,
    CampaignTitle: 'V17 Upgraded Campaign',
    FreshTitle: 'Fresh Post-V17 Campaign',
    SecondFreshTitle: 'Second Fresh Campaign',
    ThirdFreshTitle: 'Third Fresh Campaign',
    CustomCombatStyle: 'Custom combat style preserved across v17.',
    CustomTravelStyle: 'Custom travel global style.',
    CustomCampaignBanter: 'Operator custom banter for one campaign.',
    CustomRuleText: 'Operator custom rule text preserved across v17.',
    StaleDbStyleText: 'Stale snapshot text that live default must shadow.',
    StaleDbRuleText: 'Stale rule snapshot text that live default must shadow.',
    LegacyRuleId: 'D2',
    LegacyDisabledRuleId: 'N12',
    CustomRuleId: 'W1',
    ToggleRuleId: 'D5',
    SceneStylesKey: 'sceneStyles',
    SetVersionSixteenSql: 'PRAGMA user_version = 16',
    SelectSettingSql: 'SELECT value_json FROM settings WHERE key = ?',
    UpsertSettingSql: 'INSERT OR REPLACE INTO settings (key, value_json) VALUES (?, ?)',
    RebuildV16StylesSql: `
      CREATE TABLE campaign_scene_styles_v16 (
        campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
        style TEXT NOT NULL,
        text TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        PRIMARY KEY (campaign_id, style)
      );
      INSERT INTO campaign_scene_styles_v16 (campaign_id, style, text, created_at, updated_at)
      SELECT campaign_id, style, text, created_at, updated_at FROM campaign_scene_styles;
      DROP TABLE campaign_scene_styles;
      ALTER TABLE campaign_scene_styles_v16 RENAME TO campaign_scene_styles;
    `,
    RebuildV16RulesSql: `
      CREATE TABLE campaign_rules_v16 (
        id TEXT PRIMARY KEY,
        campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
        rule_id TEXT NOT NULL CHECK (length(trim(rule_id)) > 0),
        title TEXT NOT NULL CHECK (length(trim(title)) > 0),
        stages_json TEXT NOT NULL,
        style TEXT,
        text TEXT NOT NULL CHECK (length(trim(text)) > 0),
        enabled INTEGER NOT NULL CHECK (enabled IN (0, 1)),
        position INTEGER NOT NULL CHECK (position >= 1),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE (campaign_id, rule_id)
      );
      INSERT INTO campaign_rules_v16 (id, campaign_id, rule_id, title, stages_json, style, text, enabled, position, created_at, updated_at)
      SELECT id, campaign_id, rule_id, title, stages_json, style, text, enabled, position, created_at, updated_at FROM campaign_rules;
      DROP TABLE campaign_rules;
      ALTER TABLE campaign_rules_v16 RENAME TO campaign_rules;
      CREATE INDEX IF NOT EXISTS idx_campaign_rules_campaign_pos ON campaign_rules (campaign_id, position);
    `,
    UpdateRawStyleSql: 'UPDATE campaign_scene_styles SET text = ? WHERE campaign_id = ? AND style = ?',
    UpdateRawRuleSql: 'UPDATE campaign_rules SET text = ?, enabled = ? WHERE campaign_id = ? AND rule_id = ?',
    SelectStyleMetaSql: 'SELECT style, text, customized FROM campaign_scene_styles WHERE campaign_id = ?',
    SelectRuleMetaSql: 'SELECT rule_id, text, enabled, text_customized FROM campaign_rules WHERE campaign_id = ?',
    UpdateRawRuleTextOnlySql: 'UPDATE campaign_rules SET text = ? WHERE campaign_id = ? AND rule_id = ?',
  });

  it('upgrades v16 stale stock styles and rules to live defaults without bumping local_change_seq while preserving custom edits and enabled flags', () => {
    const suite = LiveDefaultsSuite;
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), suite.TempPrefix));
    tempDirs.push(tempDir);
    const dbPath = path.join(tempDir, suite.DbName);
    const ruleDefaults = new RuleDefaults();

    let campaignId;
    let changeSeqBefore;
    const seeded = new SqliteStore(dbPath);
    try {
      campaignId = seeded.createCampaign({ title: suite.CampaignTitle }).id;
      changeSeqBefore = seeded.getLocalChangeSeq();
    } finally {
      seeded.close();
    }

    const legacyBanter = SceneStyle.LegacyDefaults[SceneStyle.Banter][suite.FirstIndex];
    const legacyTensionOld = SceneStyle.LegacyDefaults[SceneStyle.Tension][suite.FirstIndex];
    const legacyTensionWave3 = SceneStyle.LegacyDefaults[SceneStyle.Tension][suite.SecondIndex];
    const legacyExplicit = SceneStyle.LegacyDefaults[SceneStyle.Explicit][suite.FirstIndex];
    const legacyEmotional = SceneStyle.LegacyDefaults[SceneStyle.Emotional][suite.FirstIndex];
    const legacyD2Text = RuleDefaults.LegacyRuleTexts[suite.LegacyRuleId][suite.FirstIndex];
    const legacyN12Text = RuleDefaults.LegacyRuleTexts[suite.LegacyDisabledRuleId][suite.SecondIndex];

    const rawDb = new DatabaseSync(dbPath);
    try {
      rawDb.exec(suite.RebuildV16StylesSql);
      rawDb.exec(suite.RebuildV16RulesSql);

      rawDb.prepare(suite.UpsertSettingSql).run(
        suite.SceneStylesKey,
        JSON.stringify({
          [SceneStyle.Banter]: legacyBanter,
          [SceneStyle.Tension]: legacyTensionOld,
          [SceneStyle.Explicit]: legacyExplicit,
          [SceneStyle.Emotional]: legacyEmotional,
          [SceneStyle.Combat]: suite.CustomCombatStyle,
          [SceneStyle.Travel]: SceneStyle.Defaults[SceneStyle.Travel],
          [SceneStyle.Investigation]: SceneStyle.Defaults[SceneStyle.Investigation],
        }),
      );

      const updateStyle = rawDb.prepare(suite.UpdateRawStyleSql);
      updateStyle.run(legacyBanter, campaignId, SceneStyle.Banter);
      updateStyle.run(legacyTensionWave3, campaignId, SceneStyle.Tension);
      updateStyle.run(legacyExplicit, campaignId, SceneStyle.Explicit);
      updateStyle.run(legacyEmotional, campaignId, SceneStyle.Emotional);
      updateStyle.run(suite.CustomCombatStyle, campaignId, SceneStyle.Combat);

      const updateRule = rawDb.prepare(suite.UpdateRawRuleSql);
      updateRule.run(legacyD2Text, suite.One, campaignId, suite.LegacyRuleId);
      updateRule.run(legacyN12Text, suite.Zero, campaignId, suite.LegacyDisabledRuleId);
      updateRule.run(suite.CustomRuleText, suite.Zero, campaignId, suite.CustomRuleId);

      rawDb.exec(suite.SetVersionSixteenSql);
    } finally {
      rawDb.close();
    }

    const upgraded = new SqliteStore(dbPath);
    try {
      assert.equal(upgraded.getLocalChangeSeq(), changeSeqBefore);

      const settings = upgraded.getSettings();
      assert.equal(settings.sceneStyles[SceneStyle.Banter], SceneStyle.Defaults[SceneStyle.Banter]);
      assert.equal(settings.sceneStyles[SceneStyle.Tension], SceneStyle.Defaults[SceneStyle.Tension]);
      assert.equal(settings.sceneStyles[SceneStyle.Explicit], SceneStyle.Defaults[SceneStyle.Explicit]);
      assert.equal(settings.sceneStyles[SceneStyle.Emotional], SceneStyle.Defaults[SceneStyle.Emotional]);
      assert.equal(settings.sceneStyles[SceneStyle.Combat], suite.CustomCombatStyle);

      const styles = upgraded.getCampaignSceneStyles(campaignId);
      assert.equal(styles[SceneStyle.Banter], SceneStyle.Defaults[SceneStyle.Banter]);
      assert.equal(styles[SceneStyle.Tension], SceneStyle.Defaults[SceneStyle.Tension]);
      assert.equal(styles[SceneStyle.Explicit], SceneStyle.Defaults[SceneStyle.Explicit]);
      assert.equal(styles[SceneStyle.Emotional], SceneStyle.Defaults[SceneStyle.Emotional]);
      assert.equal(styles[SceneStyle.Combat], suite.CustomCombatStyle);
      assert.deepEqual(upgraded.listCampaignCustomizedSceneStyles(campaignId), [SceneStyle.Combat]);

      const rules = upgraded.listCampaignRules(campaignId);
      const migratedD2 = rules.find((rule) => rule.ruleId === suite.LegacyRuleId);
      const migratedN12 = rules.find((rule) => rule.ruleId === suite.LegacyDisabledRuleId);
      const preservedW1 = rules.find((rule) => rule.ruleId === suite.CustomRuleId);

      assert.equal(migratedD2.text, ruleDefaults.byId(suite.LegacyRuleId).text);
      assert.equal(migratedD2.enabled, true);
      assert.equal(migratedD2.textCustomized, false);

      assert.equal(migratedN12.text, ruleDefaults.byId(suite.LegacyDisabledRuleId).text);
      assert.equal(migratedN12.enabled, false);
      assert.equal(migratedN12.textCustomized, false);

      assert.equal(preservedW1.text, suite.CustomRuleText);
      assert.equal(preservedW1.enabled, false);
      assert.equal(preservedW1.textCustomized, true);
    } finally {
      upgraded.close();
    }

    const inspectDb = new DatabaseSync(dbPath);
    try {
      assert.equal(readUserVersion(dbPath), SchemaUpgrades.Latest);
      const rawSettingRow = inspectDb.prepare(suite.SelectSettingSql).get(suite.SceneStylesKey);
      assert.deepEqual(JSON.parse(rawSettingRow.value_json), {
        [SceneStyle.Combat]: suite.CustomCombatStyle,
      });

      const styleRows = new Map(
        inspectDb.prepare(suite.SelectStyleMetaSql).all(campaignId).map((row) => [row.style, row]),
      );
      assert.equal(styleRows.get(SceneStyle.Banter).customized, suite.Zero);
      assert.equal(styleRows.get(SceneStyle.Tension).customized, suite.Zero);
      assert.equal(styleRows.get(SceneStyle.Combat).customized, suite.One);

      const ruleRows = new Map(
        inspectDb.prepare(suite.SelectRuleMetaSql).all(campaignId).map((row) => [row.rule_id, row]),
      );
      assert.equal(ruleRows.get(suite.LegacyRuleId).text_customized, suite.Zero);
      assert.equal(ruleRows.get(suite.LegacyDisabledRuleId).text_customized, suite.Zero);
      assert.equal(ruleRows.get(suite.LegacyDisabledRuleId).enabled, suite.Zero);
      assert.equal(ruleRows.get(suite.CustomRuleId).text_customized, suite.One);

      const stepSeventeen = SchemaUpgrades.steps.find((step) => step.version === suite.VersionSeventeen);
      stepSeventeen.apply(inspectDb);
      const styleRowsAfterReplay = new Map(
        inspectDb.prepare(suite.SelectStyleMetaSql).all(campaignId).map((row) => [row.style, row]),
      );
      assert.equal(styleRowsAfterReplay.get(SceneStyle.Banter).customized, suite.Zero);
      assert.equal(styleRowsAfterReplay.get(SceneStyle.Combat).customized, suite.One);
      assert.equal(styleRowsAfterReplay.get(SceneStyle.Combat).text, suite.CustomCombatStyle);
    } finally {
      inspectDb.close();
    }
  });

  it('tracks live inheritance on untouched rows, persists global overrides only, preserves text_customized on enabled toggles, and resets flags on restore', () => {
    const suite = LiveDefaultsSuite;
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), suite.TempPrefix));
    tempDirs.push(tempDir);
    const dbPath = path.join(tempDir, suite.DbName);
    const ruleDefaults = new RuleDefaults();

    let firstCampaignId;
    let secondCampaignId;
    let thirdCampaignId;
    const store = new SqliteStore(dbPath);
    try {
      firstCampaignId = store.createCampaign({ title: suite.FreshTitle }).id;
      assert.deepEqual(store.listCampaignCustomizedSceneStyles(firstCampaignId), []);
      assert.deepEqual(store.getCampaignSceneStyles(firstCampaignId), SceneStyle.Defaults);

      store.updateSettings({ sceneStyles: { [SceneStyle.Travel]: suite.CustomTravelStyle } });
      secondCampaignId = store.createCampaign({ title: suite.SecondFreshTitle }).id;
      assert.deepEqual(store.listCampaignCustomizedSceneStyles(secondCampaignId), [SceneStyle.Travel]);
      assert.equal(store.getCampaignSceneStyles(secondCampaignId)[SceneStyle.Travel], suite.CustomTravelStyle);
      assert.equal(
        store.getCampaignSceneStyles(secondCampaignId)[SceneStyle.Banter],
        SceneStyle.Defaults[SceneStyle.Banter],
      );

      store.updateSettings({ sceneStyles: { [SceneStyle.Travel]: SceneStyle.Defaults[SceneStyle.Travel] } });
      thirdCampaignId = store.createCampaign({ title: suite.ThirdFreshTitle }).id;
      assert.deepEqual(store.listCampaignCustomizedSceneStyles(thirdCampaignId), []);
      assert.equal(
        store.getCampaignSceneStyles(thirdCampaignId)[SceneStyle.Travel],
        SceneStyle.Defaults[SceneStyle.Travel],
      );

      store.updateCampaign(firstCampaignId, {
        rules: [
          { ruleId: suite.ToggleRuleId, enabled: false },
          { ruleId: suite.CustomRuleId, text: suite.CustomRuleText },
        ],
        sceneStyles: { [SceneStyle.Banter]: suite.CustomCampaignBanter },
      });

      const rulesAfterEdit = store.listCampaignRules(firstCampaignId);
      const toggledRule = rulesAfterEdit.find((rule) => rule.ruleId === suite.ToggleRuleId);
      const editedRule = rulesAfterEdit.find((rule) => rule.ruleId === suite.CustomRuleId);
      assert.equal(toggledRule.enabled, false);
      assert.equal(toggledRule.textCustomized, false);
      assert.equal(toggledRule.text, ruleDefaults.byId(suite.ToggleRuleId).text);
      assert.equal(editedRule.textCustomized, true);
      assert.equal(editedRule.text, suite.CustomRuleText);
      assert.deepEqual(store.listCampaignCustomizedSceneStyles(firstCampaignId), [SceneStyle.Banter]);

      store.updateCampaign(firstCampaignId, {
        rules: [{ ruleId: suite.CustomRuleId, text: ruleDefaults.byId(suite.CustomRuleId).text }],
        sceneStyles: { [SceneStyle.Banter]: SceneStyle.Defaults[SceneStyle.Banter] },
      });
      assert.equal(
        store.listCampaignRules(firstCampaignId).find((rule) => rule.ruleId === suite.CustomRuleId).textCustomized,
        false,
      );
      assert.deepEqual(store.listCampaignCustomizedSceneStyles(firstCampaignId), []);
    } finally {
      store.close();
    }

    const rawDb = new DatabaseSync(dbPath);
    try {
      const storedSetting = rawDb.prepare(suite.SelectSettingSql).get(suite.SceneStylesKey);
      assert.deepEqual(JSON.parse(storedSetting.value_json), {});

      rawDb.prepare(suite.UpdateRawStyleSql).run(suite.StaleDbStyleText, firstCampaignId, SceneStyle.Banter);
      rawDb.prepare(suite.UpdateRawRuleTextOnlySql).run(suite.StaleDbRuleText, firstCampaignId, suite.ToggleRuleId);
    } finally {
      rawDb.close();
    }

    const reopened = new SqliteStore(dbPath);
    try {
      assert.equal(
        reopened.getCampaignSceneStyles(firstCampaignId)[SceneStyle.Banter],
        SceneStyle.Defaults[SceneStyle.Banter],
      );
      const liveRule = reopened.listCampaignRules(firstCampaignId).find((rule) => rule.ruleId === suite.ToggleRuleId);
      assert.equal(liveRule.enabled, false);
      assert.equal(liveRule.textCustomized, false);
      assert.equal(liveRule.text, ruleDefaults.byId(suite.ToggleRuleId).text);
    } finally {
      reopened.close();
    }
  });
});

describe('Task B1: Schema v18 upgrade, brainRoundAutoApply/brainAutoApply, Recurring summaries & direct auto-apply', () => {
  const suite = Object.freeze({
    TempPrefix: 'worlds-store-v18-',
    DbName: 'v18-memory.sqlite',
    MemoryDb: ':memory:',
    VersionSeventeen: 17,
    VersionEighteen: 18,
    ExpectedLatest: 35,
    DropV18ColumnsSql: `
      ALTER TABLE campaigns DROP COLUMN brain_auto_apply;
      ALTER TABLE brain_summaries DROP COLUMN scene_number;
    `,
    SetVersionSeventeenSql: 'PRAGMA user_version = 17',
    TableInfoCampaignsSql: 'PRAGMA table_info(campaigns)',
    TableInfoSummariesSql: 'PRAGMA table_info(brain_summaries)',
    BrainAutoApplyColumn: 'brain_auto_apply',
    SceneNumberColumn: 'scene_number',
    CampaignTitle: 'V18 Frontier',
    WizardTitle: 'V18 Wizard Frontier',
    PlayerSlug: 'frost',
    PlayerName: 'Frost',
    MainSlug: 'lize',
    MainName: 'Lize',
    RecurringSlug: 'bram',
    RecurringName: 'Bram',
    ArchivedSlug: 'ghost',
    ArchivedName: 'Ghost',
    SummaryTextOne: 'Scene one ended at the harbor watchtower.',
    SummaryTextUpdated: 'Scene one ended at the harbor watchtower after the oath.',
    SummaryTextRewritten: 'Scene one revised summary after transcript edit.',
    StatusTextFirst: 'Alert and watching the quay.',
    StatusTextDuplicate: 'Second conflicting status in same round.',
    BeliefTextInitial: 'Frost keeps his word.',
    BeliefTextReplaced: 'Frost acts fast when cornered.',
    WantTextRetire: 'Secure dry lantern oil before dusk.',
    BadBoolText: 'yes',
    Zero: 0,
    One: 1,
    Two: 2,
    Three: 3,
    Four: 4,
    ModelId: 'openrouter/b1-brain',
  });

  it('upgrades a v17 database to v18 idempotently without bumping local_change_seq', () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), suite.TempPrefix));
    const dbPath = path.join(tempDir, suite.DbName);
    try {
      const seedStore = new SqliteStore(dbPath);
      const campaign = seedStore.createCampaign({ title: suite.CampaignTitle });
      const seqBeforeUpgrade = seedStore.getLocalChangeSeq();
      seedStore.close();

      const rawDb = new DatabaseSync(dbPath);
      try {
        rawDb.exec(suite.DropV18ColumnsSql);
        rawDb.exec(suite.SetVersionSeventeenSql);
      } finally {
        rawDb.close();
      }

      const upgraded = new SqliteStore(dbPath);
      try {
        assert.equal(readUserVersion(dbPath), SchemaUpgrades.Latest);
        assert.equal(SchemaUpgrades.Latest, suite.ExpectedLatest);
        assert.equal(upgraded.getLocalChangeSeq(), seqBeforeUpgrade);
        const loaded = upgraded.getCampaign(campaign.id);
        assert.equal(loaded.brainAutoApply, null);
        assert.equal(upgraded.getSettings().brainRoundAutoApply, true);
      } finally {
        upgraded.close();
      }

      const inspectDb = new DatabaseSync(dbPath);
      try {
        const campaignColumns = inspectDb.prepare(suite.TableInfoCampaignsSql).all().map((column) => column.name);
        const summaryColumns = inspectDb.prepare(suite.TableInfoSummariesSql).all().map((column) => column.name);
        assert.equal(campaignColumns.includes(suite.BrainAutoApplyColumn), true);
        assert.equal(summaryColumns.includes(suite.SceneNumberColumn), true);

        const stepEighteen = SchemaUpgrades.steps.find((step) => step.version === suite.VersionEighteen);
        stepEighteen.apply(inspectDb);
      } finally {
        inspectDb.close();
      }

      const reopened = new SqliteStore(dbPath);
      try {
        assert.equal(reopened.getLocalChangeSeq(), seqBeforeUpgrade);
      } finally {
        reopened.close();
      }
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('persists brainRoundAutoApply, campaign brainAutoApply, Recurring scene summaries, and transactional autoApply rounds', () => {
    const store = new SqliteStore(suite.MemoryDb);
    try {
      assert.equal(store.getSettings().brainRoundAutoApply, true);
      assert.equal(store.updateSettings({ brainRoundAutoApply: false }).brainRoundAutoApply, false);
      assert.throws(() => store.updateSettings({ brainRoundAutoApply: suite.BadBoolText }), TypeError);

      const campaign = store.createCampaign({ title: suite.CampaignTitle, brainAutoApply: false });
      assert.equal(campaign.brainAutoApply, false);
      assert.equal(store.updateCampaign(campaign.id, { brainAutoApply: true }).brainAutoApply, true);
      assert.equal(store.updateCampaign(campaign.id, { brainAutoApply: null }).brainAutoApply, null);
      assert.throws(() => store.updateCampaign(campaign.id, { brainAutoApply: suite.BadBoolText }), TypeError);

      const wizardResult = store.createCampaignFromWizard({
        title: suite.WizardTitle,
        brainAutoApply: false,
      });
      assert.equal(wizardResult.campaign.brainAutoApply, false);

      const player = store.createCharacter(campaign.id, {
        slug: suite.PlayerSlug,
        name: suite.PlayerName,
        isPlayer: true,
        tier: CharacterTier.Main,
      });
      const mainChar = store.createCharacter(campaign.id, {
        slug: suite.MainSlug,
        name: suite.MainName,
        tier: CharacterTier.Main,
      });
      const recurringChar = store.createCharacter(campaign.id, {
        slug: suite.RecurringSlug,
        name: suite.RecurringName,
        tier: CharacterTier.Recurring,
      });
      const archivedChar = store.createCharacter(campaign.id, {
        slug: suite.ArchivedSlug,
        name: suite.ArchivedName,
        tier: CharacterTier.Recurring,
      });
      store.updateCharacter(campaign.id, archivedChar.id, { archived: true });

      assert.equal(
        store.saveBrainSummary(null, {
          campaignId: campaign.id,
          characterId: recurringChar.id,
          fromSeq: suite.One,
          toSeq: suite.Three,
          turnCount: suite.Two,
          sceneNumber: suite.One,
          text: suite.SummaryTextOne,
        }),
        true,
      );
      assert.equal(
        store.saveBrainSummary(null, {
          campaignId: campaign.id,
          characterId: recurringChar.id,
          fromSeq: suite.One,
          toSeq: suite.Four,
          turnCount: suite.Three,
          sceneNumber: suite.One,
          text: suite.SummaryTextUpdated,
        }),
        true,
      );
      const recurringSummaries = store.loadBrainSummaries(recurringChar.id);
      assert.equal(recurringSummaries.length, suite.One);
      assert.equal(recurringSummaries[suite.Zero].sceneNumber, suite.One);
      assert.equal(recurringSummaries[suite.Zero].toSeq, suite.Four);
      assert.equal(recurringSummaries[suite.Zero].text, suite.SummaryTextUpdated);
      assert.equal(store.getBrainReadSeq(recurringChar.id), suite.Zero);

      assert.equal(
        store.rewriteBrainSummary(null, recurringSummaries[suite.Zero].id, {
          campaignId: campaign.id,
          characterId: recurringChar.id,
          turnCount: suite.Three,
          text: suite.SummaryTextRewritten,
        }),
        true,
      );
      const afterRewrite = store.loadBrainSummaries(recurringChar.id);
      assert.equal(afterRewrite[suite.Zero].sceneNumber, suite.One);
      assert.equal(afterRewrite[suite.Zero].text, suite.SummaryTextRewritten);

      assert.equal(
        store.saveBrainSummary(null, {
          campaignId: campaign.id,
          characterId: player.id,
          fromSeq: suite.One,
          toSeq: suite.Two,
          turnCount: suite.One,
          sceneNumber: suite.One,
          text: suite.SummaryTextOne,
        }),
        false,
      );
      assert.equal(
        store.saveBrainSummary(null, {
          campaignId: campaign.id,
          characterId: archivedChar.id,
          fromSeq: suite.One,
          toSeq: suite.Two,
          turnCount: suite.One,
          sceneNumber: suite.One,
          text: suite.SummaryTextOne,
        }),
        false,
      );
      assert.throws(
        () => store.saveBrainSummary(null, {
          campaignId: campaign.id,
          characterId: recurringChar.id,
          fromSeq: suite.One,
          toSeq: suite.Two,
          turnCount: suite.One,
          sceneNumber: suite.Zero,
          text: suite.SummaryTextOne,
        }),
        RangeError,
      );

      const initialBelief = store.createCardEntry(campaign.id, mainChar.id, {
        kind: EntryKind.Belief,
        text: suite.BeliefTextInitial,
      });
      const initialWant = store.createCardEntry(campaign.id, mainChar.id, {
        kind: EntryKind.Want,
        text: suite.WantTextRetire,
      });

      const createdRound = store.createBrainRound(campaign.id, {
        model: suite.ModelId,
        toSeq: suite.Four,
        characters: [{ characterId: mainChar.id, fromSeq: suite.Zero, draft: false }],
      });
      const roundRowId = createdRound.rows[suite.Zero].id;
      assert.equal(store.startBrainRoundCharacter(roundRowId), true);
      assert.equal(
        store.finishBrainRoundCharacter(roundRowId, {
          proposals: [
            {
              action: ProposalAction.Add,
              entryId: null,
              kind: EntryKind.Status,
              aboutName: null,
              field: null,
              text: suite.StatusTextFirst,
            },
            {
              action: ProposalAction.Add,
              entryId: null,
              kind: EntryKind.Status,
              aboutName: null,
              field: null,
              text: suite.StatusTextDuplicate,
            },
            {
              action: ProposalAction.Replace,
              entryId: initialBelief.id,
              kind: null,
              aboutName: null,
              field: null,
              text: suite.BeliefTextReplaced,
            },
            {
              action: ProposalAction.Retire,
              entryId: initialWant.id,
              kind: null,
              aboutName: null,
              field: null,
              text: null,
            },
          ],
          readFromSeq: suite.One,
          readToSeq: suite.Four,
          readTurns: suite.Four,
          summarisedTurns: suite.Zero,
          skippedTurns: suite.Zero,
          droppedTags: suite.Zero,
          truncated: false,
          spendId: null,
          autoApply: true,
        }),
        true,
      );
      store.endBrainRound(createdRound.round.id, RoundState.Done);

      assert.equal(store.countBrainWaiting(campaign.id).pending, suite.Zero);
      assert.equal(store.getBrainReadSeq(mainChar.id), suite.Four);
      const currentEntries = store.loadCurrentCardEntries(campaign.id, [mainChar.id]).get(mainChar.id);
      assert.equal(
        currentEntries.some((entry) => entry.kind === EntryKind.Status && entry.text === suite.StatusTextFirst),
        true,
      );
      assert.equal(
        currentEntries.some((entry) => entry.kind === EntryKind.Status && entry.text === suite.StatusTextDuplicate),
        false,
      );
      assert.equal(
        currentEntries.some((entry) => entry.kind === EntryKind.Belief && entry.text === suite.BeliefTextReplaced),
        true,
      );
      assert.equal(
        currentEntries.some((entry) => entry.kind === EntryKind.Want && entry.text === suite.WantTextRetire),
        false,
      );
    } finally {
      store.close();
    }
  });
});

describe('Task C1: Schema v19 upgrade & 3-tier knowledge depth store CRUD', () => {
  const suite = Object.freeze({
    TempPrefix: 'worlds-store-v19-',
    DbName: 'v19-knowledge-depth.sqlite',
    MemoryDb: ':memory:',
    VersionNineteen: 19,
    ExpectedLatestVersion: 35,
    DowngradeToV18Sql: `
      CREATE TABLE glossary_entries_v18 (
        id TEXT PRIMARY KEY,
        campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
        term TEXT NOT NULL CHECK (length(trim(term)) > 0),
        aliases_json TEXT NOT NULL DEFAULT '[]',
        definition TEXT NOT NULL CHECK (length(trim(definition)) > 0),
        category TEXT NOT NULL DEFAULT 'lore' CHECK (category IN ('faction', 'location', 'lore', 'rule', 'item', 'other')),
        secret_notes TEXT NOT NULL DEFAULT '',
        always_active INTEGER NOT NULL DEFAULT 0 CHECK (always_active IN (0, 1)),
        position INTEGER NOT NULL CHECK (position >= 1),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      INSERT INTO glossary_entries_v18 (
        id, campaign_id, term, aliases_json, definition, category, secret_notes,
        always_active, position, created_at, updated_at
      )
      SELECT
        id, campaign_id, term, aliases_json, definition, category, secret_notes,
        always_active, position, created_at, updated_at
      FROM glossary_entries;
      DROP TABLE glossary_entries;
      ALTER TABLE glossary_entries_v18 RENAME TO glossary_entries;
      CREATE INDEX idx_glossary_campaign_pos
        ON glossary_entries (campaign_id, always_active DESC, position ASC, id ASC);
      ALTER TABLE characters DROP COLUMN knowledge_domains_json;
      ALTER TABLE encounter_npcs DROP COLUMN knowledge_domains_json;
      PRAGMA user_version = 18;
    `,
    IndexListGlossarySql: 'PRAGMA index_list(glossary_entries)',
    TableInfoGlossarySql: 'PRAGMA table_info(glossary_entries)',
    TableInfoCharactersSql: 'PRAGMA table_info(characters)',
    TableInfoEncounterNpcsSql: 'PRAGMA table_info(encounter_npcs)',
    GlossaryIndexName: 'idx_glossary_campaign_pos',
    DeepNotesColumn: 'deep_notes',
    KnowledgeDomainsColumn: 'knowledge_domains_json',
    KnownByColumn: 'known_by_json',
    CampaignTitle: 'V19 Eldoria Depth',
    WizardTitle: 'V19 Wizard Depth',
    TarynSlug: 'taryn',
    TarynName: 'Taryn',
    MorwenSlug: 'morwen',
    MorwenName: 'Morwen',
    NpcHandle: 'archivist-renn',
    NpcName: 'Archivist Renn',
    NpcSpecies: 'Human',
    NpcAppearance: 'Ink-stained sleeves and brass spectacles',
    LegacyTermOne: 'Schism Pillars',
    LegacyDefOne: 'Broken basalt monoliths ringing the valley.',
    LegacyTermTwo: 'Silver Charter',
    LegacyDefTwo: 'Guild compact governing river tolls.',
    SpecialistTerm: 'Pre-Schism Runes',
    SpecialistDeepNotes: 'Pre-Schism rune geometry anchors planar wards along ley intersections.',
    TwoTierTerm: 'Amber Vault',
    TwoTierCommon: 'A locked treasury beneath the old citadel.',
    TwoTierDeep: 'Requires a twin-resonance harmonic key to unseal.',
    TwoTierSecret: 'The Regent emptied the vault two winters ago.',
    SearchDeepQuery: 'harmonic key',
    DomainArcaneRaw: '  Arcane ',
    DomainArcane: 'arcane',
    DomainNobilityRaw: 'Nobility',
    DomainNobility: 'nobility',
    DomainMilitary: 'military',
    DomainRuins: 'ruins',
    EmptyText: '',
    SpaceOnly: '   ',
    BlankSpaces: '   \n  ',
    InvalidStringInput: 'arcane',
    InvalidNumberItem: 42,
    Zero: 0,
    One: 1,
    Two: 2,
    Timestamp: '2026-12-16T12:00:00.000Z',
  });

  it('upgrades v18 database to v19 rebuilding glossary_entries, preserving order and index, adding knowledge_domains_json, staying idempotent with zero seq bump', () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), suite.TempPrefix));
    const dbPath = path.join(tempDir, suite.DbName);
    try {
      const seedStore = new SqliteStore(dbPath);
      const campaign = seedStore.createCampaign({ title: suite.CampaignTitle });
      const firstEntry = seedStore.createGlossaryEntry(campaign.id, {
        term: suite.LegacyTermOne,
        definition: suite.LegacyDefOne,
      });
      const secondEntry = seedStore.createGlossaryEntry(campaign.id, {
        term: suite.LegacyTermTwo,
        definition: suite.LegacyDefTwo,
      });
      const character = seedStore.createCharacter(campaign.id, {
        slug: suite.TarynSlug,
        name: suite.TarynName,
      });
      const npc = seedStore.createEncounterNpc(campaign.id, {
        handle: suite.NpcHandle,
        name: suite.NpcName,
        species: suite.NpcSpecies,
      });
      const seqBeforeUpgrade = seedStore.getLocalChangeSeq();
      seedStore.close();

      const rawDb = new DatabaseSync(dbPath);
      try {
        rawDb.exec(suite.DowngradeToV18Sql);
      } finally {
        rawDb.close();
      }

      const upgraded = new SqliteStore(dbPath);
      try {
        assert.equal(readUserVersion(dbPath), suite.ExpectedLatestVersion);
        assert.equal(SchemaUpgrades.Latest, suite.ExpectedLatestVersion);
        assert.equal(upgraded.getLocalChangeSeq(), seqBeforeUpgrade);

        const entries = upgraded.listAllGlossaryEntries(campaign.id);
        assert.equal(entries.length, suite.Two);
        assert.equal(entries[suite.Zero].id, firstEntry.id);
        assert.equal(entries[suite.One].id, secondEntry.id);
        assert.equal(entries[suite.Zero].position, suite.One);
        assert.equal(entries[suite.One].position, suite.Two);
        assert.equal(entries[suite.Zero].deepNotes, suite.EmptyText);
        assert.deepEqual(entries[suite.Zero].knowledgeDomains, []);
        assert.deepEqual(entries[suite.Zero].knownBy, []);

        const loadedChar = upgraded.getCharacter(campaign.id, character.id);
        assert.deepEqual(loadedChar.knowledgeDomains, []);
        const loadedNpc = upgraded.getEncounterNpc(campaign.id, npc.id);
        assert.deepEqual(loadedNpc.knowledgeDomains, []);

        const specialist = upgraded.createGlossaryEntry(campaign.id, {
          term: suite.SpecialistTerm,
          definition: suite.EmptyText,
          deepNotes: suite.SpecialistDeepNotes,
          knowledgeDomains: [suite.DomainArcaneRaw],
        });
        assert.equal(specialist.definition, suite.EmptyText);
        assert.equal(specialist.deepNotes, suite.SpecialistDeepNotes);
        assert.deepEqual(specialist.knowledgeDomains, [suite.DomainArcane]);
      } finally {
        upgraded.close();
      }

      const inspectDb = new DatabaseSync(dbPath);
      try {
        const glossaryCols = inspectDb.prepare(suite.TableInfoGlossarySql).all().map((column) => column.name);
        const charCols = inspectDb.prepare(suite.TableInfoCharactersSql).all().map((column) => column.name);
        const npcCols = inspectDb.prepare(suite.TableInfoEncounterNpcsSql).all().map((column) => column.name);
        const glossaryIndexes = inspectDb.prepare(suite.IndexListGlossarySql).all().map((indexRow) => indexRow.name);

        assert.equal(glossaryCols.includes(suite.DeepNotesColumn), true);
        assert.equal(glossaryCols.includes(suite.KnowledgeDomainsColumn), true);
        assert.equal(glossaryCols.includes(suite.KnownByColumn), false);
        assert.equal(charCols.includes(suite.KnowledgeDomainsColumn), true);
        assert.equal(npcCols.includes(suite.KnowledgeDomainsColumn), true);
        assert.equal(glossaryIndexes.includes(suite.GlossaryIndexName), true);

        const stepNineteen = SchemaUpgrades.steps.find((step) => step.version === suite.VersionNineteen);
        stepNineteen.apply(inspectDb);
      } finally {
        inspectDb.close();
      }

      const seqAfterSpecialist = new SqliteStore(dbPath);
      try {
        assert.equal(seqAfterSpecialist.getLocalChangeSeq(), seqBeforeUpgrade + suite.One);
      } finally {
        seqAfterSpecialist.close();
      }
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('validates and persists 3-tier glossary entries, character knowledgeDomains, and encounter NPC knowledgeDomains', () => {
    const store = new SqliteStore(suite.MemoryDb);
    try {
      const campaign = store.createCampaign({ title: suite.CampaignTitle });
      const taryn = store.createCharacter(campaign.id, {
        slug: suite.TarynSlug,
        name: suite.TarynName,
        knowledgeDomains: [suite.DomainArcaneRaw, suite.DomainArcane, suite.DomainRuins, suite.SpaceOnly],
      });
      assert.deepEqual(taryn.knowledgeDomains, [suite.DomainArcane, suite.DomainRuins]);
      assert.equal(Object.isFrozen(taryn.knowledgeDomains), true);

      const morwen = store.updateCharacter(
        campaign.id,
        store.createCharacter(campaign.id, { slug: suite.MorwenSlug, name: suite.MorwenName }).id,
        { knowledgeDomains: [suite.DomainMilitary] },
      );
      assert.deepEqual(morwen.knowledgeDomains, [suite.DomainMilitary]);

      const specialistEntry = store.createGlossaryEntry(campaign.id, {
        term: suite.SpecialistTerm,
        definition: suite.EmptyText,
        deepNotes: suite.SpecialistDeepNotes,
        knowledgeDomains: [suite.DomainArcaneRaw, suite.DomainArcane],
        knownBy: [morwen.id, morwen.id],
      });
      assert.equal(specialistEntry.definition, suite.EmptyText);
      assert.equal(specialistEntry.deepNotes, suite.SpecialistDeepNotes);
      assert.deepEqual(specialistEntry.knowledgeDomains, [suite.DomainArcane]);
      assert.deepEqual(specialistEntry.knownBy, [morwen.id]);
      assert.equal(Object.isFrozen(specialistEntry.knowledgeDomains), true);
      assert.equal(Object.isFrozen(specialistEntry.knownBy), true);

      const twoTierEntry = store.createGlossaryEntry(campaign.id, {
        term: suite.TwoTierTerm,
        definition: suite.TwoTierCommon,
        deepNotes: suite.TwoTierDeep,
        knowledgeDomains: [suite.DomainArcane],
        secretNotes: suite.TwoTierSecret,
      });
      const deepSearch = store.listGlossaryEntries(campaign.id, { query: suite.SearchDeepQuery });
      assert.equal(deepSearch.items.length, suite.One);
      assert.equal(deepSearch.items[suite.Zero].id, twoTierEntry.id);

      assert.throws(
        () => store.createGlossaryEntry(campaign.id, {
          term: suite.LegacyTermOne,
          definition: suite.BlankSpaces,
          deepNotes: suite.BlankSpaces,
          secretNotes: suite.BlankSpaces,
        }),
        RangeError,
      );
      assert.throws(
        () => store.updateGlossaryEntry(campaign.id, specialistEntry.id, {
          definition: suite.EmptyText,
          deepNotes: suite.EmptyText,
          secretNotes: suite.EmptyText,
        }),
        RangeError,
      );
      assert.throws(
        () => store.createGlossaryEntry(campaign.id, {
          term: suite.LegacyTermOne,
          definition: suite.LegacyDefOne,
          knowledgeDomains: suite.InvalidStringInput,
        }),
        TypeError,
      );
      assert.throws(
        () => store.createGlossaryEntry(campaign.id, {
          term: suite.LegacyTermOne,
          definition: suite.LegacyDefOne,
          knowledgeDomains: [suite.InvalidNumberItem],
        }),
        TypeError,
      );
      assert.throws(
        () => store.createGlossaryEntry(campaign.id, {
          term: suite.LegacyTermOne,
          definition: suite.LegacyDefOne,
          knownBy: suite.InvalidStringInput,
        }),
        TypeError,
      );
      assert.throws(
        () => store.createGlossaryEntry(campaign.id, {
          term: suite.LegacyTermOne,
          definition: suite.LegacyDefOne,
          knownBy: [suite.InvalidNumberItem],
        }),
        TypeError,
      );
      assert.throws(
        () => store.createGlossaryEntry(campaign.id, {
          term: suite.LegacyTermOne,
          definition: suite.LegacyDefOne,
          knownBy: [suite.BlankSpaces],
        }),
        RangeError,
      );

      const npc = store.createEncounterNpc(campaign.id, {
        handle: suite.NpcHandle,
        name: suite.NpcName,
        species: suite.NpcSpecies,
        appearance: suite.NpcAppearance,
        knowledgeDomains: [suite.DomainArcaneRaw, suite.DomainNobilityRaw],
      });
      assert.deepEqual(npc.knowledgeDomains, [suite.DomainArcane, suite.DomainNobility]);
      const updatedNpc = store.updateEncounterNpc(campaign.id, npc.id, {
        knowledgeDomains: [suite.DomainNobilityRaw],
      });
      assert.deepEqual(updatedNpc.knowledgeDomains, [suite.DomainNobility]);

      const replacedNpcs = store.replaceEncounterNpcs(campaign.id, [
        {
          id: npc.id,
          handle: npc.handle,
          name: npc.name,
          species: npc.species,
          appearance: npc.appearance,
          knowledgeDomains: [suite.DomainArcaneRaw, suite.DomainNobilityRaw],
          presence: EncounterNpcPresence.Active,
          introducedScene: suite.One,
          introducedTurnSeq: suite.Zero,
          createdAt: suite.Timestamp,
          updatedAt: suite.Timestamp,
        },
      ]);
      assert.deepEqual(replacedNpcs[suite.Zero].knowledgeDomains, [suite.DomainArcane, suite.DomainNobility]);

      const wizardResult = store.createCampaignFromWizard({
        title: suite.WizardTitle,
        cast: [
          {
            slug: suite.TarynSlug,
            name: suite.TarynName,
            knowledgeDomains: [suite.DomainArcaneRaw],
          },
        ],
        openingEncounterNpcs: [
          {
            handle: suite.NpcHandle,
            name: suite.NpcName,
            species: suite.NpcSpecies,
            knowledgeDomains: [suite.DomainNobilityRaw],
          },
        ],
      });
      assert.deepEqual(wizardResult.characters[suite.Zero].knowledgeDomains, [suite.DomainArcane]);
      const wizardNpcs = store.listAllEncounterNpcs(wizardResult.campaign.id);
      assert.deepEqual(wizardNpcs[suite.Zero].knowledgeDomains, [suite.DomainNobility]);
    } finally {
      store.close();
    }
  });
});

describe('Task D1: CharacterCard hiddenFeaturesKnownBy, BrainRound hiddenFeatures guard, and Schema v20 upgrade', () => {
  const suite = Object.freeze({
    MemoryDb: ':memory:',
    EmptyText: '',
    TempPrefix: 'worlds-v20-upgrade-',
    DbFileName: 'v19-to-v20.sqlite',
    VersionTwenty: 20,
    ExpectedLatestVersion: 35,
    Zero: 0,
    One: 1,
    TurnLimit: 10,
    CampaignTitle: 'V20 Visibility',
    PlayerName: 'Frost',
    PlayerSlug: 'frost',
    CastName: 'Lysandra',
    CastSlug: 'lysandra',
    TarynName: 'Taryn',
    TarynSlug: 'taryn',
    InitialsFrost: 'FR',
    InitialsLysandra: 'LM',
    InitialsTaryn: 'TA',
    Space: ' ',
    VisibleFeature: 'silver house brooch',
    HiddenFeature: 'hidden brand beneath cloak',
    StoryHiddenSecret: 'forged travel papers',
    TurnUserText: 'They walk toward Bellford.',
    TurnAssistantText: 'Lysandra adjusts her silver house brooch.',
    KnownByRawFirst: ' char-frost ',
    KnownByFirst: 'char-frost',
    KnownBySecond: 'char-taryn',
    InvalidKnownByString: 'char-frost',
    InvalidKnownByBlank: '   ',
    InvalidKnownByNumber: 42,
    DraftHiddenFeaturesXml: '<field name="hiddenFeatures">secret brand</field>',
    FieldProposalText: 'attempted overwrite',
    Timestamp: '2026-12-16T12:00:00.000Z',
    ProposalId: 'prop-hidden-field',
    SetVersionNineteenSql: 'PRAGMA user_version = 19',
    InsertProposalSql: `INSERT INTO brain_proposals (
      id, campaign_id, round_character_id, character_id, action, entry_id, kind, about_name, field, text, state, created_at
    ) VALUES (?, ?, ?, ?, ?, NULL, NULL, NULL, ?, ?, ?, ?)`,
  });

  it('validates, trims, deduplicates, freezes, and persists hiddenFeatures and hiddenFeaturesKnownBy', () => {
    const sparse = [];
    sparse[suite.One] = suite.KnownByFirst;
    assert.throws(() => CharacterCard.fromObject({ hiddenFeaturesKnownBy: suite.InvalidKnownByString }), TypeError);
    assert.throws(() => CharacterCard.fromObject({ hiddenFeaturesKnownBy: [suite.InvalidKnownByBlank] }), TypeError);
    assert.throws(() => CharacterCard.fromObject({ hiddenFeaturesKnownBy: [suite.InvalidKnownByNumber] }), TypeError);
    assert.throws(() => CharacterCard.fromObject({ hiddenFeaturesKnownBy: sparse }), TypeError);

    const card = CharacterCard.fromObject({
      hiddenFeatures: suite.HiddenFeature,
      hiddenFeaturesKnownBy: [suite.KnownByRawFirst, suite.KnownByFirst, suite.KnownBySecond],
    });
    assert.equal(Object.isFrozen(card.hiddenFeaturesKnownBy), true);
    assert.deepEqual(card.hiddenFeaturesKnownBy, [suite.KnownByFirst, suite.KnownBySecond]);
    assert.equal(CharacterCard.TextFields.includes(CharacterCard.Field.HiddenFeatures), true);
    assert.equal(CharacterCard.AppearanceFields.includes(CharacterCard.Field.HiddenFeatures), true);
    assert.equal(CharacterCard.TextFields.includes(CharacterCard.SpecialField.HiddenFeaturesKnownBy), false);
    assert.equal(CharacterCard.AppearanceFields.includes(CharacterCard.SpecialField.HiddenFeaturesKnownBy), false);

    const store = new SqliteStore(suite.MemoryDb);
    try {
      const campaign = store.createCampaign({ title: suite.CampaignTitle });
      const frost = store.createCharacter(campaign.id, {
        slug: suite.PlayerSlug,
        name: suite.PlayerName,
        isPlayer: true,
        avatarToken: AvatarToken.Slate,
        avatarInitials: suite.InitialsFrost,
      });
      const taryn = store.createCharacter(campaign.id, {
        slug: suite.TarynSlug,
        name: suite.TarynName,
        avatarToken: AvatarToken.Sage,
        avatarInitials: suite.InitialsTaryn,
      });
      const created = store.createCharacter(campaign.id, {
        slug: suite.CastSlug,
        name: suite.CastName,
        avatarToken: AvatarToken.Rose,
        avatarInitials: suite.InitialsLysandra,
        card: {
          hiddenFeatures: suite.HiddenFeature,
          hiddenFeaturesKnownBy: [`${suite.Space}${frost.id}${suite.Space}`, taryn.id],
        },
      });
      assert.equal(created.card.hiddenFeatures, suite.HiddenFeature);
      assert.deepEqual(created.card.hiddenFeaturesKnownBy, [frost.id, taryn.id].sort());

      const updated = store.updateCharacter(campaign.id, created.id, {
        card: { hiddenFeaturesKnownBy: [taryn.id] },
      });
      assert.equal(updated.card.hiddenFeatures, suite.HiddenFeature);
      assert.deepEqual(updated.card.hiddenFeaturesKnownBy, [taryn.id]);
    } finally {
      store.close();
    }
  });

  it('blocks BrainRound Field proposals from mutating hiddenFeatures in parser, finishBrainRoundCharacter, and acceptBrainProposal', () => {
    const parsedAnswer = BrainRoundAnswer.read({
      text: suite.DraftHiddenFeaturesXml,
      aliases: new Map(),
      entries: [],
      draft: true,
      cast: [],
    });
    assert.equal(parsedAnswer.proposals.length, suite.Zero);
    assert.equal(parsedAnswer.droppedTags, suite.One);

    const store = new SqliteStore(suite.MemoryDb);
    try {
      const campaign = store.createCampaign({ title: suite.CampaignTitle });
      const character = store.createCharacter(campaign.id, {
        slug: suite.CastSlug,
        name: suite.CastName,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Rose,
        avatarInitials: suite.InitialsLysandra,
      });
      const { rows } = openBrainRound(store, campaign.id, [character]);
      const roundCharacterId = rows[suite.Zero].id;
      store.startBrainRoundCharacter(roundCharacterId);

      assert.throws(
        () => store.finishBrainRoundCharacter(roundCharacterId, {
          proposals: [
            {
              action: ProposalAction.Field,
              entryId: null,
              kind: null,
              aboutName: null,
              field: CharacterCard.Field.HiddenFeatures,
              text: suite.FieldProposalText,
            },
          ],
          readFromSeq: null,
          readToSeq: null,
          readTurns: suite.Zero,
          summarisedTurns: suite.Zero,
          skippedTurns: suite.Zero,
          droppedTags: suite.Zero,
          truncated: false,
          autoApply: true,
        }),
        RangeError,
      );
      assert.equal(store.getCharacter(campaign.id, character.id).card.hiddenFeatures, suite.EmptyText);

      const dbDir = fs.mkdtempSync(path.join(os.tmpdir(), suite.TempPrefix));
      tempDirs.push(dbDir);
      const dbPath = path.join(dbDir, suite.DbFileName);
      const fileStore = new SqliteStore(dbPath);
      let fileCampaignId = '';
      let fileCharId = '';
      let fileRoundCharId = '';
      try {
        const fileCampaign = fileStore.createCampaign({ title: suite.CampaignTitle });
        fileCampaignId = fileCampaign.id;
        const fileChar = fileStore.createCharacter(fileCampaign.id, {
          slug: suite.CastSlug,
          name: suite.CastName,
          tier: CharacterTier.Main,
          avatarToken: AvatarToken.Rose,
          avatarInitials: suite.InitialsLysandra,
        });
        fileCharId = fileChar.id;
        const { rows: fileRows } = openBrainRound(fileStore, fileCampaign.id, [fileChar]);
        fileRoundCharId = fileRows[suite.Zero].id;
        fileStore.startBrainRoundCharacter(fileRoundCharId);
        fileStore.finishBrainRoundCharacter(fileRoundCharId, {
          proposals: [],
          readFromSeq: null,
          readToSeq: null,
          readTurns: suite.Zero,
          summarisedTurns: suite.Zero,
          skippedTurns: suite.Zero,
          droppedTags: suite.Zero,
          truncated: false,
          spendId: null,
        });
      } finally {
        fileStore.close();
      }

      const rawDb = new DatabaseSync(dbPath);
      try {
        rawDb.prepare(suite.InsertProposalSql).run(
          suite.ProposalId,
          fileCampaignId,
          fileRoundCharId,
          fileCharId,
          ProposalAction.Field,
          CharacterCard.Field.HiddenFeatures,
          suite.FieldProposalText,
          ProposalState.Pending,
          suite.Timestamp,
        );
      } finally {
        rawDb.close();
      }

      const reopened = new SqliteStore(dbPath);
      try {
        assert.throws(
          () => reopened.acceptBrainProposal(fileCampaignId, suite.ProposalId),
          ConflictError,
        );
        assert.equal(reopened.getCharacter(fileCampaignId, fileCharId).card.hiddenFeatures, suite.EmptyText);
      } finally {
        reopened.close();
      }
    } finally {
      store.close();
    }
  });

  it('upgrades v19 to v20 widening Turn-0 card-filed features without touching position > 0 hidden facts, hiddenFeatures, or local_change_seq', () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), suite.TempPrefix));
    tempDirs.push(tempDir);
    const dbPath = path.join(tempDir, suite.DbFileName);
    let campaignId = '';
    let frostSubjectId = '';
    let lysandraSubjectId = '';
    let cardFeatureFactId = '';
    let hiddenFeatureFactId = '';
    let storyHiddenFactId = '';
    let sameTextStoryHiddenFactId = '';
    let seqBeforeUpgrade = suite.Zero;

    const initialStore = new SqliteStore(dbPath);
    try {
      const campaign = initialStore.createCampaign({ title: suite.CampaignTitle });
      campaignId = campaign.id;
      const frost = initialStore.createCharacter(campaign.id, {
        slug: suite.PlayerSlug,
        name: suite.PlayerName,
        isPlayer: true,
        avatarToken: AvatarToken.Sage,
        avatarInitials: suite.InitialsFrost,
      });
      const lysandra = initialStore.createCharacter(campaign.id, {
        slug: suite.CastSlug,
        name: suite.CastName,
        avatarToken: AvatarToken.Rose,
        avatarInitials: suite.InitialsLysandra,
        card: {
          features: suite.VisibleFeature,
          hiddenFeatures: suite.HiddenFeature,
        },
      });
      const pair = initialStore.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: suite.TurnUserText,
          sceneNumber: suite.One,
          witnessIds: [frost.id, lysandra.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: frost.id,
          speakerName: frost.name,
          text: suite.TurnUserText,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: suite.TurnAssistantText,
          sceneNumber: suite.One,
          witnessIds: [frost.id, lysandra.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: lysandra.id,
            speakerName: lysandra.name,
            text: suite.TurnAssistantText,
          },
        ],
        nextSceneState: {
          ...campaign.sceneState,
          presentIds: [frost.id, lysandra.id],
        },
      });

      const log = ScribeLogCore.create();
      let state = ScribeReplay.run(log, []);
      frostSubjectId = ScribeLogCore.syncCharacterSubject(log, state, { name: frost.name }).subjectId;
      state = ScribeReplay.run(log, []);
      lysandraSubjectId = ScribeLogCore.syncCharacterSubject(log, state, { name: lysandra.name }).subjectId;
      state = ScribeReplay.run(log, []);
      initialStore.updateCharacter(campaign.id, frost.id, { scribeSubjectId: frostSubjectId });
      initialStore.updateCharacter(campaign.id, lysandra.id, { scribeSubjectId: lysandraSubjectId });

      const featureEntry = ScribeLogCore.rule(log, state, {
        type: ScribeLogCore.Ruling.AddFact,
        subject: lysandraSubjectId,
        category: ScribeCategory.Names.Feature,
        target: null,
        text: suite.VisibleFeature,
        hidden: true,
        cite: null,
        position: CardFiling.CardPosition,
      });
      cardFeatureFactId = featureEntry.operations[suite.Zero].fact;
      state = ScribeReplay.run(log, []);

      const hiddenFeatureEntry = ScribeLogCore.rule(log, state, {
        type: ScribeLogCore.Ruling.AddFact,
        subject: lysandraSubjectId,
        category: ScribeCategory.Names.Feature,
        target: null,
        text: suite.HiddenFeature,
        hidden: true,
        cite: null,
        position: CardFiling.CardPosition,
      });
      hiddenFeatureFactId = hiddenFeatureEntry.operations[suite.Zero].fact;
      state = ScribeReplay.run(log, []);

      const storyHiddenEntry = ScribeLogCore.rule(log, state, {
        type: ScribeLogCore.Ruling.AddFact,
        subject: lysandraSubjectId,
        category: ScribeCategory.Names.Feature,
        target: null,
        text: suite.StoryHiddenSecret,
        hidden: true,
        cite: pair.assistantTurn.id,
        position: pair.assistantTurn.seq,
      });
      storyHiddenFactId = storyHiddenEntry.operations[suite.Zero].fact;
      state = ScribeReplay.run(log, [{ id: pair.userTurn.id, position: pair.userTurn.seq }, { id: pair.assistantTurn.id, position: pair.assistantTurn.seq }]);

      const sameTextStoryHiddenEntry = ScribeLogCore.rule(log, state, {
        type: ScribeLogCore.Ruling.AddFact,
        subject: lysandraSubjectId,
        category: ScribeCategory.Names.Feature,
        target: null,
        text: suite.VisibleFeature,
        hidden: true,
        cite: pair.assistantTurn.id,
        position: pair.assistantTurn.seq,
      });
      sameTextStoryHiddenFactId = sameTextStoryHiddenEntry.operations[suite.Zero].fact;

      initialStore.setCardFiledFactIds(campaign.id, lysandra.id, {
        features: cardFeatureFactId,
        hiddenFeatures: hiddenFeatureFactId,
      });
      initialStore.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(log),
        lastTurnSeq: pair.assistantTurn.seq,
        dirty: false,
      });
      seqBeforeUpgrade = initialStore.getLocalChangeSeq();
    } finally {
      initialStore.close();
    }

    const rawDb = new DatabaseSync(dbPath);
    try {
      rawDb.exec(suite.SetVersionNineteenSql);
    } finally {
      rawDb.close();
    }

    const upgradedStore = new SqliteStore(dbPath);
    let widenCountAfterFirstRun = suite.Zero;
    try {
      assert.equal(readUserVersion(dbPath), suite.ExpectedLatestVersion);
      assert.equal(SchemaUpgrades.Latest, suite.ExpectedLatestVersion);
      assert.equal(upgradedStore.getLocalChangeSeq(), seqBeforeUpgrade);

      const book = upgradedStore.getScribeBook(campaignId);
      const upgradedLog = JSON.parse(book.bookJson);
      const turns = upgradedStore.listTurns(campaignId, { limit: suite.TurnLimit }).items;
      const order = turns.map((turn) => ({ id: turn.id, position: turn.seq }));
      const replayed = ScribeReplay.run(upgradedLog, order);

      const widenedFeature = replayed.facts.find((fact) => fact.id === cardFeatureFactId);
      const keptHiddenFeature = replayed.facts.find((fact) => fact.id === hiddenFeatureFactId);
      const keptStoryHidden = replayed.facts.find((fact) => fact.id === storyHiddenFactId);
      const keptSameTextStoryHidden = replayed.facts.find((fact) => fact.id === sameTextStoryHiddenFactId);

      assert.equal(widenedFeature.widened, ScribeLogCore.Settings.Everyone);
      assert.equal(ScribeKnowledge.knows(replayed, frostSubjectId, widenedFeature), true);

      assert.equal(keptHiddenFeature.hidden, true);
      assert.equal(keptHiddenFeature.widened, null);
      assert.equal(ScribeKnowledge.knows(replayed, frostSubjectId, keptHiddenFeature), false);

      assert.equal(keptStoryHidden.hidden, true);
      assert.equal(keptStoryHidden.widened, null);
      assert.equal(ScribeKnowledge.knows(replayed, frostSubjectId, keptStoryHidden), false);

      assert.equal(keptSameTextStoryHidden.hidden, true);
      assert.equal(keptSameTextStoryHidden.widened, null);
      assert.equal(ScribeKnowledge.knows(replayed, frostSubjectId, keptSameTextStoryHidden), false);

      const widenOperations = upgradedLog.entries
        .flatMap((entry) => entry.operations)
        .filter((operation) => operation.type === ScribeLogCore.Ruling.Widen);
      widenCountAfterFirstRun = widenOperations.length;
      assert.equal(widenCountAfterFirstRun, suite.One);
      assert.equal(widenOperations[suite.Zero].exact, true);
    } finally {
      upgradedStore.close();
    }

    const rawDbAgain = new DatabaseSync(dbPath);
    try {
      const stepTwenty = SchemaUpgrades.steps.find((step) => step.version === suite.VersionTwenty);
      stepTwenty.apply(rawDbAgain);
    } finally {
      rawDbAgain.close();
    }

    const recheckedStore = new SqliteStore(dbPath);
    try {
      assert.equal(recheckedStore.getLocalChangeSeq(), seqBeforeUpgrade);
      const bookAgain = recheckedStore.getScribeBook(campaignId);
      const logAgain = JSON.parse(bookAgain.bookJson);
      const widenCountAfterSecondRun = logAgain.entries
        .flatMap((entry) => entry.operations)
        .filter((operation) => operation.type === ScribeLogCore.Ruling.Widen).length;
      assert.equal(widenCountAfterSecondRun, widenCountAfterFirstRun);
    } finally {
      recheckedStore.close();
    }
  });
});

describe('Schema v26 upgrade and the fixed_by_hand finding status', () => {
  const suite = Object.freeze({
    TempPrefix: 'worlds-store-v26-',
    DbName: 'v26-findings-status.sqlite',
    NewerDbName: 'v26-newer-version.sqlite',
    MemoryDb: ':memory:',
    CampaignTitle: 'Pedant Status Test',
    OtherCampaignTitle: 'Pedant Status Other Campaign',
    BlankText: '   ',
    MorwenSlug: 'morwen',
    MorwenName: 'Morwen Halgrave',
    MorwenMarker: 'morwen-marker',
    Location: 'Study',
    SceneNumber: 1,
    UserText: 'Ask about the writ.',
    AssistantText: 'The writ is in the pouch.',
    NarratorName: 'Narrator',
    ExpectedLatestVersion: 35,
    NewerVersionSql: 'PRAGMA user_version = 36',
    NewerVersionPattern: /Database schema version 36 is newer than this app supports \(35\)\./,
    UnknownStatus: 'nonsense',
    FixedByHandValue: 'fixed_by_hand',
    FixedByHandLabel: 'Fixed by hand',
    LastStepIndex: -1,
    ExpectedTotal: 1,
    ExpectedRowCount: 4,
    ExpectedForeignKeyCount: 3,
    ExpectedCleanTotal: 0,
    OpenFindingId: 'finding-open',
    DismissedFindingId: 'finding-dismissed',
    StatusIndexName: 'idx_findings_campaign_status',
    CreatedIndexName: 'idx_findings_campaign_created',
    SecondSummary: 'The reply calls the rogue Syphira.',
    FirstSummary: 'The reply gives Harlan iron-gray eyes.',
    FirstQuote: 'his iron-gray eyes',
    SecondQuote: 'Syphira',
    ReadColumnsSql: 'PRAGMA table_info(findings)',
    ReadIndexesSql: 'PRAGMA index_list(findings)',
    ReadForeignKeysSql: 'PRAGMA foreign_key_list(findings)',
    ReadForeignKeyCheckSql: 'PRAGMA foreign_key_check',
    ReadLeftoverSql: "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'findings_v26'",
    CountFindingsSql: 'SELECT COUNT(*) AS total FROM findings',
    UpdateStatusSql: 'UPDATE findings SET status = ? WHERE id = ?',
    CheckFailurePattern: /CHECK constraint failed/,
    SelectFindingsSql: `SELECT id, campaign_id, turn_id, kind, subject_id, subject_name, speaker_character_id,
      speaker_kind, speaker_ref, speaker_label, fact_id, category, book_text, summary, quote, status, created_at
      FROM findings ORDER BY id`,
    InsertFindingSql: `INSERT INTO findings (
      id, campaign_id, turn_id, kind, subject_id, subject_name, speaker_character_id,
      speaker_kind, speaker_ref, speaker_label, fact_id, category, book_text, summary,
      quote, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ExpectedColumns: Object.freeze([
      'id', 'campaign_id', 'turn_id', 'kind', 'subject_id', 'subject_name', 'speaker_character_id',
      'speaker_kind', 'speaker_ref', 'speaker_label', 'fact_id', 'category', 'book_text', 'summary',
      'quote', 'status', 'created_at',
    ]),
    ExpectedForeignKeys: Object.freeze([
      Object.freeze({ table: 'campaigns', from: 'campaign_id', on_delete: 'CASCADE' }),
      Object.freeze({ table: 'characters', from: 'speaker_character_id', on_delete: 'SET NULL' }),
      Object.freeze({ table: 'turns', from: 'turn_id', on_delete: 'CASCADE' }),
    ]),
    DowngradeToV25Sql: `
      PRAGMA foreign_keys = OFF;
      DROP TABLE findings;
      CREATE TABLE findings (
        id TEXT PRIMARY KEY,
        campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
        turn_id TEXT NOT NULL REFERENCES turns(id) ON DELETE CASCADE,
        kind TEXT NOT NULL CHECK (kind IN ('contradiction', 'secret_leak', 'name_mismatch')),
        subject_id TEXT,
        subject_name TEXT NOT NULL DEFAULT '',
        speaker_character_id TEXT REFERENCES characters(id) ON DELETE SET NULL,
        fact_id TEXT,
        category TEXT,
        book_text TEXT NOT NULL DEFAULT '',
        summary TEXT NOT NULL CHECK (length(trim(summary)) > 0),
        quote TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'dismissed', 'ruled', 'told')),
        created_at TEXT NOT NULL
      );
      ALTER TABLE findings ADD COLUMN speaker_kind TEXT;
      ALTER TABLE findings ADD COLUMN speaker_ref TEXT;
      ALTER TABLE findings ADD COLUMN speaker_label TEXT;
      CREATE INDEX idx_findings_campaign_status ON findings (campaign_id, status);
      CREATE INDEX idx_findings_campaign_created ON findings (campaign_id, created_at DESC, id DESC);
      PRAGMA user_version = 25;
    `,
    SeedRows: Object.freeze([
      Object.freeze({
        id: 'finding-dismissed',
        campaign_id: null,
        turn_id: null,
        kind: 'contradiction',
        subject_id: 'S10',
        subject_name: 'Nora Bramble',
        speaker_character_id: null,
        speaker_kind: null,
        speaker_ref: null,
        speaker_label: null,
        fact_id: 'F51',
        category: 'eyes',
        book_text: 'Quick, merry brown eyes that miss nothing in her common room',
        summary: 'The reply gives Nora hazel eyes.',
        quote: 'Her quick hazel eyes',
        status: 'dismissed',
        created_at: '2026-12-17T15:56:00.000Z',
      }),
      Object.freeze({
        id: 'finding-open',
        campaign_id: null,
        turn_id: null,
        kind: 'secret_leak',
        subject_id: 'S41',
        subject_name: 'Lysandra Mirelen',
        speaker_character_id: 'morwen-marker',
        speaker_kind: 'character',
        speaker_ref: 'morwen-marker',
        speaker_label: 'Morwen Halgrave',
        fact_id: 'F859',
        category: 'belonging',
        book_text: 'the altered Marillion Gorge writ, now slid into her belt-pouch',
        summary: 'Morwen names the writ in the pouch.',
        quote: "a writ in Lysandra's pouch",
        status: 'open',
        created_at: '2026-12-18T14:21:00.000Z',
      }),
      Object.freeze({
        id: 'finding-ruled',
        campaign_id: null,
        turn_id: null,
        kind: 'contradiction',
        subject_id: 'S8',
        subject_name: 'Harlan Pike',
        speaker_character_id: null,
        speaker_kind: null,
        speaker_ref: null,
        speaker_label: null,
        fact_id: 'F45',
        category: 'eyes',
        book_text: "Weathered hazel eyes that measure a fighter's stance in two seconds",
        summary: 'The reply gives Harlan iron-gray eyes.',
        quote: 'his iron-gray eyes',
        status: 'ruled',
        created_at: '2026-12-17T10:37:00.000Z',
      }),
      Object.freeze({
        id: 'finding-told',
        campaign_id: null,
        turn_id: null,
        kind: 'secret_leak',
        subject_id: null,
        subject_name: 'Tralliska the Gray',
        speaker_character_id: 'morwen-marker',
        speaker_kind: null,
        speaker_ref: null,
        speaker_label: null,
        fact_id: 'F36',
        category: 'feature',
        book_text: 'Originally female; now exists primarily as an immortal mana/energy core',
        summary: "The surge is described in Morwen's beat.",
        quote: "the fourfold surge hit Morwen's blood like ice-water poured into a hot furnace",
        status: 'told',
        created_at: '2026-12-15T22:18:00.000Z',
      }),
    ]),
  });

  /**
   * @param {SqliteStore} store
   * @param {string} campaignId
   * @returns {object}
   * @throws {Error}
   */
  const commitSuitePair = (store, campaignId) => store.commitTurnPair({
    campaignId,
    userTurn: { mode: TurnMode.Normal, rawText: suite.UserText },
    userBeat: { speakerType: SpeakerType.Narrator, characterId: null, speakerName: suite.NarratorName, text: suite.UserText },
    assistantTurn: { mode: TurnMode.Normal, rawText: suite.AssistantText },
    assistantBeats: [{ speakerType: SpeakerType.Narrator, characterId: null, speakerName: suite.NarratorName, text: suite.AssistantText }],
    nextSceneState: buildSceneState(suite.Location, suite.SceneNumber, []),
  });

  it('upgrades a v25 database whose findings table holds the speaker columns last, keeping every value, both indexes and the three foreign keys', () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), suite.TempPrefix));
    const dbPath = path.join(tempDir, suite.DbName);
    try {
      const seedStore = new SqliteStore(dbPath);
      const campaign = seedStore.createCampaign({ title: suite.CampaignTitle });
      const morwen = seedStore.createCharacter(campaign.id, {
        slug: suite.MorwenSlug,
        name: suite.MorwenName,
        tier: CharacterTier.Main,
        avatarToken: AvatarToken.Rose,
      });
      const pair = commitSuitePair(seedStore, campaign.id);
      seedStore.close();

      const seededRows = suite.SeedRows.map((row) => ({
        ...row,
        campaign_id: campaign.id,
        turn_id: pair.assistantTurn.id,
        speaker_character_id: row.speaker_character_id === suite.MorwenMarker ? morwen.id : row.speaker_character_id,
        speaker_ref: row.speaker_ref === suite.MorwenMarker ? morwen.id : row.speaker_ref,
      }));

      const rawDb = new DatabaseSync(dbPath);
      try {
        rawDb.exec(suite.DowngradeToV25Sql);
        const insertStmt = rawDb.prepare(suite.InsertFindingSql);
        for (const row of seededRows) {
          insertStmt.run(...Object.values(row));
        }
      } finally {
        rawDb.close();
      }

      const upgraded = new SqliteStore(dbPath);
      try {
        assert.equal(readUserVersion(dbPath), suite.ExpectedLatestVersion);
        assert.equal(SchemaUpgrades.Latest, suite.ExpectedLatestVersion);
        const resolved = upgraded.resolveFinding(campaign.id, suite.OpenFindingId, FindingStatus.FixedByHand);
        assert.equal(resolved.status, FindingStatus.FixedByHand);
      } finally {
        upgraded.close();
      }

      const inspectDb = new DatabaseSync(dbPath);
      try {
        const rows = inspectDb.prepare(suite.SelectFindingsSql).all().map((row) => ({ ...row }));
        const expectedRows = seededRows.map((row) => ({
          ...row,
          status: row.id === suite.OpenFindingId ? FindingStatus.FixedByHand : row.status,
        }));
        assert.equal(rows.length, suite.ExpectedRowCount);
        assert.deepEqual(rows, expectedRows);

        const columnNames = inspectDb.prepare(suite.ReadColumnsSql).all().map((column) => column.name);
        assert.deepEqual(columnNames, suite.ExpectedColumns);

        assert.equal(inspectDb.prepare(suite.ReadLeftoverSql).get(), undefined);

        const indexNames = inspectDb.prepare(suite.ReadIndexesSql).all().map((index) => index.name);
        assert.ok(indexNames.includes(suite.StatusIndexName));
        assert.ok(indexNames.includes(suite.CreatedIndexName));

        const foreignKeys = inspectDb.prepare(suite.ReadForeignKeysSql).all();
        assert.equal(foreignKeys.length, suite.ExpectedForeignKeyCount);
        const foreignKeyShapes = foreignKeys
          .map((foreignKey) => ({
            table: foreignKey.table,
            from: foreignKey.from,
            on_delete: foreignKey.on_delete,
          }))
          .sort((left, right) => left.from.localeCompare(right.from));
        assert.deepEqual(foreignKeyShapes, suite.ExpectedForeignKeys);

        assert.equal(inspectDb.prepare(suite.ReadForeignKeyCheckSql).all().length, suite.ExpectedCleanTotal);

        assert.throws(
          () => inspectDb.prepare(suite.UpdateStatusSql).run(suite.UnknownStatus, suite.DismissedFindingId),
          suite.CheckFailurePattern,
        );
      } finally {
        inspectDb.close();
      }

      const cascadeStore = new SqliteStore(dbPath);
      try {
        cascadeStore.deleteCampaign(campaign.id);
      } finally {
        cascadeStore.close();
      }
      const countDb = new DatabaseSync(dbPath);
      try {
        assert.equal(countDb.prepare(suite.CountFindingsSql).get().total, suite.ExpectedCleanTotal);
      } finally {
        countDb.close();
      }
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('stores, filters and labels fixed_by_hand on a fresh database', () => {
    const store = new SqliteStore(suite.MemoryDb);
    try {
      const campaign = store.createCampaign({ title: suite.CampaignTitle });
      const pair = commitSuitePair(store, campaign.id);
      const [fixedFinding, openFinding] = store.insertFindings(campaign.id, pair.assistantTurn.id, [
        {
          kind: FindingKind.Contradiction,
          summary: suite.FirstSummary,
          quote: suite.FirstQuote,
          status: FindingStatus.FixedByHand,
        },
        { kind: FindingKind.NameMismatch, summary: suite.SecondSummary, quote: suite.SecondQuote },
      ]);
      assert.equal(fixedFinding.status, FindingStatus.FixedByHand);
      assert.equal(openFinding.status, FindingStatus.Open);

      const fixedPage = store.listFindings(campaign.id, { status: FindingStatus.FixedByHand });
      assert.equal(fixedPage.total, suite.ExpectedTotal);
      const [listedFixed] = fixedPage.items;
      assert.equal(listedFixed.id, fixedFinding.id);

      const openPage = store.listFindings(campaign.id, { status: FindingStatus.Open });
      assert.equal(openPage.total, suite.ExpectedTotal);
      const [listedOpen] = openPage.items;
      assert.equal(listedOpen.id, openFinding.id);

      assert.throws(() => store.listFindings(campaign.id, { status: suite.UnknownStatus }), RangeError);

      assert.equal(FindingStatus.FixedByHand, suite.FixedByHandValue);
      assert.equal(FindingStatus.label(FindingStatus.FixedByHand), suite.FixedByHandLabel);
      assert.equal(SchemaUpgrades.Latest, suite.ExpectedLatestVersion);
      assert.equal(SchemaUpgrades.steps.at(suite.LastStepIndex).version, suite.ExpectedLatestVersion);
    } finally {
      store.close();
    }
  });

  it('refuses a database whose schema version is newer than 32', () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), suite.TempPrefix));
    const dbPath = path.join(tempDir, suite.NewerDbName);
    try {
      new SqliteStore(dbPath).close();
      const rawDb = new DatabaseSync(dbPath);
      try {
        rawDb.exec(suite.NewerVersionSql);
      } finally {
        rawDb.close();
      }
      assert.throws(() => new SqliteStore(dbPath), suite.NewerVersionPattern);
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('lists only the open findings of one turn, oldest first', () => {
    const store = new SqliteStore(suite.MemoryDb);
    try {
      const firstCampaign = store.createCampaign({ title: suite.CampaignTitle });
      const otherCampaign = store.createCampaign({ title: suite.OtherCampaignTitle });
      const firstTurn = commitSuitePair(store, firstCampaign.id).assistantTurn;
      const secondTurn = commitSuitePair(store, firstCampaign.id).assistantTurn;
      const otherTurn = commitSuitePair(store, otherCampaign.id).assistantTurn;
      const findingItem = { kind: FindingKind.Contradiction, summary: suite.FirstSummary, quote: suite.FirstQuote };
      const [keptFirst, dismissedFinding, keptSecond] = store.insertFindings(firstCampaign.id, firstTurn.id, [
        findingItem,
        findingItem,
        findingItem,
      ]);
      store.resolveFinding(firstCampaign.id, dismissedFinding.id, FindingStatus.Dismissed);
      store.insertFindings(firstCampaign.id, secondTurn.id, [findingItem]);
      store.insertFindings(otherCampaign.id, otherTurn.id, [findingItem]);

      const listed = store.listOpenFindingsForTurn(firstCampaign.id, firstTurn.id);
      assert.deepEqual(listed.map((finding) => finding.id).sort(), [keptFirst.id, keptSecond.id].sort());
      assert.ok(listed.every((finding) => finding.status === FindingStatus.Open));
      const ascending = (left, right) => (
        Number(left.createdAt > right.createdAt) - Number(left.createdAt < right.createdAt)
        || Number(left.id > right.id) - Number(left.id < right.id)
      );
      assert.deepEqual(listed, [...listed].sort(ascending));

      assert.throws(() => store.listOpenFindingsForTurn(suite.BlankText, firstTurn.id), RangeError);
      assert.throws(() => store.listOpenFindingsForTurn(firstCampaign.id, suite.BlankText), RangeError);
    } finally {
      store.close();
    }
  });
});

describe('DirectorInitiative enum, v30 schema upgrade, and SqliteStore persistence', () => {
  const suite = Object.freeze({
    MemoryDb: ':memory:',
    TempPrefix: 'worlds-store-v30-',
    DbName: 'v29-to-v30.sqlite',
    VersionThirty: 30,
    ExpectedLatestVersion: 35,
    DowngradeToV29Sql: `
      ALTER TABLE campaigns DROP COLUMN director_initiative;
      PRAGMA user_version = 29;
    `,
    TableInfoCampaignsSql: 'PRAGMA table_info(campaigns)',
    DirectorInitiativeColumn: 'director_initiative',
    CampaignTitle: 'Echoes of Eldoria',
    WizardTitle: 'Eldoria Wizard',
    OtherTitle: 'Default Initiative',
    WaitLabel: 'Wait for player',
    BalancedLabel: 'Balanced',
    PullLabel: 'Pull the plot',
    UnknownName: 'Auto Pilot',
    InvalidValues: Object.freeze(['pull_plot', 'aggressive', '', null, 42]),
    PlayerSlug: 'frost',
    PlayerName: 'Frost',
    LocationKeep: 'Ashvale Keep',
    SceneOne: 1,
    UserText: 'Lead the way.',
    AssistantText: 'Artemis swings into the saddle.',
    NarratorName: 'Narrator',
  });

  it('freezes DirectorInitiative, maps all labels and names, and rejects invalid values', () => {
    assert.equal(Object.isFrozen(DirectorInitiative), true);
    assert.equal(Object.isFrozen(DirectorInitiative.AllValues), true);
    assert.equal(DirectorInitiative.Default, DirectorInitiative.Balanced);
    assert.deepEqual(DirectorInitiative.AllValues, [
      DirectorInitiative.WaitForPlayer,
      DirectorInitiative.Balanced,
      DirectorInitiative.PullThePlot,
    ]);
    assert.equal(DirectorInitiative.isValid(DirectorInitiative.WaitForPlayer), true);
    assert.equal(DirectorInitiative.isValid(DirectorInitiative.Balanced), true);
    assert.equal(DirectorInitiative.isValid(DirectorInitiative.PullThePlot), true);
    assert.equal(DirectorInitiative.label(DirectorInitiative.WaitForPlayer), suite.WaitLabel);
    assert.equal(DirectorInitiative.label(DirectorInitiative.Balanced), suite.BalancedLabel);
    assert.equal(DirectorInitiative.label(DirectorInitiative.PullThePlot), suite.PullLabel);
    assert.equal(DirectorInitiative.fromName(suite.WaitLabel), DirectorInitiative.WaitForPlayer);
    assert.equal(DirectorInitiative.fromName(suite.BalancedLabel), DirectorInitiative.Balanced);
    assert.equal(DirectorInitiative.fromName(suite.PullLabel), DirectorInitiative.PullThePlot);
    assert.equal(DirectorInitiative.fromName(suite.UnknownName), null);

    for (const badValue of suite.InvalidValues) {
      assert.equal(DirectorInitiative.isValid(badValue), false);
      assert.throws(() => DirectorInitiative.label(badValue), RangeError);
    }
  });

  it('upgrades a v29 database to v30 with default balanced initiative without bumping local_change_seq', () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), suite.TempPrefix));
    tempDirs.push(tempDir);
    const dbPath = path.join(tempDir, suite.DbName);
    let campaignId;
    let seqBeforeUpgrade;

    const seedStore = new SqliteStore(dbPath);
    try {
      const created = seedStore.createCampaign({ title: suite.CampaignTitle });
      campaignId = created.id;
      seqBeforeUpgrade = seedStore.getLocalChangeSeq();
    } finally {
      seedStore.close();
    }

    const rawDb = new DatabaseSync(dbPath);
    try {
      rawDb.exec(suite.DowngradeToV29Sql);
    } finally {
      rawDb.close();
    }

    const upgraded = new SqliteStore(dbPath);
    try {
      assert.equal(readUserVersion(dbPath), suite.ExpectedLatestVersion);
      assert.equal(SchemaUpgrades.Latest, suite.ExpectedLatestVersion);
      assert.equal(upgraded.getLocalChangeSeq(), seqBeforeUpgrade);
      assert.equal(upgraded.getCampaign(campaignId).directorInitiative, DirectorInitiative.Balanced);
    } finally {
      upgraded.close();
    }

    const inspectDb = new DatabaseSync(dbPath);
    try {
      const columnNames = inspectDb.prepare(suite.TableInfoCampaignsSql).all().map((column) => column.name);
      assert.equal(columnNames.includes(suite.DirectorInitiativeColumn), true);
      const stepThirty = SchemaUpgrades.steps.find((step) => step.version === suite.VersionThirty);
      stepThirty.apply(inspectDb);
    } finally {
      inspectDb.close();
    }

    const reopened = new SqliteStore(dbPath);
    try {
      assert.equal(reopened.getLocalChangeSeq(), seqBeforeUpgrade);
      assert.equal(reopened.getCampaign(campaignId).directorInitiative, DirectorInitiative.Balanced);
    } finally {
      reopened.close();
    }
  });

  it('persists directorInitiative across create, update, wizard, and reset while rejecting invalid values without bumping local_change_seq', () => {
    const store = new SqliteStore(suite.MemoryDb);
    try {
      const defaultCampaign = store.createCampaign({ title: suite.OtherTitle });
      assert.equal(defaultCampaign.directorInitiative, DirectorInitiative.Balanced);

      for (const tier of DirectorInitiative.AllValues) {
        const created = store.createCampaign({
          title: suite.CampaignTitle,
          directorInitiative: tier,
        });
        assert.equal(created.directorInitiative, tier);
        assert.equal(store.getCampaign(created.id).directorInitiative, tier);

        const wizardCreated = store.createCampaignFromWizard({
          title: suite.WizardTitle,
          directorInitiative: tier,
        });
        assert.equal(wizardCreated.campaign.directorInitiative, tier);
        assert.equal(store.getCampaign(wizardCreated.campaign.id).directorInitiative, tier);
      }

      const updatedPull = store.updateCampaign(defaultCampaign.id, {
        directorInitiative: DirectorInitiative.PullThePlot,
      });
      assert.equal(updatedPull.directorInitiative, DirectorInitiative.PullThePlot);

      const player = store.createCharacter(defaultCampaign.id, {
        slug: suite.PlayerSlug,
        name: suite.PlayerName,
        isPlayer: true,
      });
      store.commitTurnPair({
        campaignId: defaultCampaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: suite.UserText },
        userBeat: { speakerType: SpeakerType.Player, characterId: player.id, speakerName: player.name, text: suite.UserText },
        assistantTurn: { mode: TurnMode.Normal, rawText: suite.AssistantText },
        assistantBeats: [{ speakerType: SpeakerType.Narrator, characterId: null, speakerName: suite.NarratorName, text: suite.AssistantText }],
        nextSceneState: buildSceneState(suite.LocationKeep, suite.SceneOne, [player.id]),
      });
      store.resetCampaignToTurnOne(defaultCampaign.id);
      assert.equal(store.getCampaign(defaultCampaign.id).directorInitiative, DirectorInitiative.PullThePlot);

      const seqBeforeInvalid = store.getLocalChangeSeq();
      for (const badValue of suite.InvalidValues) {
        assert.throws(
          () => store.createCampaign({ title: suite.CampaignTitle, directorInitiative: badValue }),
          RangeError,
        );
        assert.throws(
          () => store.updateCampaign(defaultCampaign.id, { directorInitiative: badValue }),
          RangeError,
        );
        assert.throws(
          () => store.createCampaignFromWizard({ title: suite.WizardTitle, directorInitiative: badValue }),
          RangeError,
        );
      }
      assert.equal(store.getLocalChangeSeq(), seqBeforeInvalid);
      assert.equal(store.getCampaign(defaultCampaign.id).directorInitiative, DirectorInitiative.PullThePlot);
    } finally {
      store.close();
    }
  });
});

describe('SqliteStore transcript helpers (getTurnContextWindow and listTranscriptTurns)', () => {
  const TranscriptSuite = Object.freeze({
    MemoryDb: ':memory:',
    Title: 'Transcript Helper Campaign',
    LocationPresent: 'Lantern Quay',
    LocationFlashback: 'Old Foundry',
    EraPast: 'Five years earlier',
    PlayerSlug: 'rowan',
    PlayerName: 'Rowan',
    MaraSlug: 'mara',
    MaraName: 'Mara',
    NarratorName: 'Narrator',
    Zero: 0,
    One: 1,
    Two: 2,
    Three: 3,
    Eleven: 11,
    NegativeOne: -1,
    FractionalRadius: 1.5,
    NonNumberRadius: '2',
    MissingId: 'missing-turn-id',
    BlankString: '   ',
    UserTurnOne: 'Present user turn one.',
    AssistantTurnTwo: 'Present assistant turn two.',
    UserTurnThree: 'Present user turn three.',
    AssistantTurnFour: 'Present assistant turn four.',
    FlashbackUserOne: 'Flashback user turn one.',
    FlashbackAssistantTwo: 'Flashback assistant turn two.',
    FlashbackUserThree: 'Flashback user turn three.',
    FlashbackAssistantFour: 'Flashback assistant turn four.',
    UserTurnNine: 'Present user turn after flashback.',
    AssistantTurnTen: 'Present assistant turn after flashback.',
    MaraSecretThought: 'Mara hides the brass key.',
    MaraSceneLineText: 'Mara steps through the rain.',
    TurnSeqOne: 1,
    TurnSeqTwo: 2,
    TurnSeqThree: 3,
    TurnSeqFour: 4,
    TurnSeqFive: 5,
    TurnSeqSix: 6,
    TurnSeqSeven: 7,
    TurnSeqEight: 8,
    TurnSeqNine: 9,
    TurnSeqTen: 10,
  });

  it('hydrates present-day and flashback context windows, thoughts, sceneLine, and User-only sceneStateBefore while validating arguments', () => {
    const suite = TranscriptSuite;
    const store = new SqliteStore(suite.MemoryDb);
    try {
      const campaign = store.createCampaign({ title: suite.Title });
      const player = store.createCharacter(campaign.id, {
        slug: suite.PlayerSlug,
        name: suite.PlayerName,
        isPlayer: true,
      });
      const mara = store.createCharacter(campaign.id, {
        slug: suite.MaraSlug,
        name: suite.MaraName,
      });

      assert.deepEqual(store.listTranscriptTurns(campaign.id), []);
      assert.equal(Object.isFrozen(store.listTranscriptTurns(campaign.id)), true);

      const presentScene = buildSceneState(suite.LocationPresent, suite.One, [player.id, mara.id]);
      const pairOne = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: suite.UserTurnOne, sceneNumber: suite.One, witnessIds: [player.id, mara.id] },
        userBeat: { speakerType: SpeakerType.Player, characterId: player.id, speakerName: player.name, text: suite.UserTurnOne, sceneLine: true },
        assistantTurn: { mode: TurnMode.Normal, rawText: suite.AssistantTurnTwo, sceneNumber: suite.One, witnessIds: [player.id, mara.id] },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: mara.id,
            speakerName: mara.name,
            text: suite.AssistantTurnTwo,
            witnessIds: [player.id, mara.id],
            mindPacket: { thoughts: suite.MaraSecretThought },
          },
        ],
        nextSceneState: presentScene,
      });

      const pairTwo = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: suite.UserTurnThree, sceneNumber: suite.One, witnessIds: [player.id, mara.id] },
        userBeat: { speakerType: SpeakerType.Player, characterId: player.id, speakerName: player.name, text: suite.UserTurnThree },
        assistantTurn: { mode: TurnMode.Normal, rawText: suite.AssistantTurnFour, sceneNumber: suite.One, witnessIds: [player.id, mara.id] },
        assistantBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: mara.id,
            speakerName: mara.name,
            text: suite.MaraSceneLineText,
            witnessIds: [player.id, mara.id],
            sceneLine: true,
          },
        ],
        nextSceneState: presentScene,
      });

      const startedFlashback = store.startFlashback({
        campaignId: campaign.id,
        mode: FlashbackMode.Private,
        povCharacterId: mara.id,
        povName: mara.name,
        eraLabel: suite.EraPast,
        location: suite.LocationFlashback,
        castIds: [mara.id],
        listenerIds: [],
        initialNpcs: [],
      });
      const flashbackId = startedFlashback.campaign.sceneState.flashback.id;

      const fbPairOne = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: suite.FlashbackUserOne, sceneNumber: suite.Two, witnessIds: [mara.id] },
        userBeat: { speakerType: SpeakerType.Narrator, characterId: null, speakerName: suite.NarratorName, text: suite.FlashbackUserOne },
        assistantTurn: { mode: TurnMode.Normal, rawText: suite.FlashbackAssistantTwo, sceneNumber: suite.Two, witnessIds: [mara.id] },
        assistantBeats: [{ speakerType: SpeakerType.Character, characterId: mara.id, speakerName: mara.name, text: suite.FlashbackAssistantTwo, witnessIds: [mara.id] }],
        nextSceneState: startedFlashback.campaign.sceneState,
        flashbackId,
        flashbackMode: FlashbackMode.Private,
      });

      const fbPairTwo = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: suite.FlashbackUserThree, sceneNumber: suite.Two, witnessIds: [mara.id] },
        userBeat: { speakerType: SpeakerType.Narrator, characterId: null, speakerName: suite.NarratorName, text: suite.FlashbackUserThree },
        assistantTurn: { mode: TurnMode.Normal, rawText: suite.FlashbackAssistantFour, sceneNumber: suite.Two, witnessIds: [mara.id] },
        assistantBeats: [{ speakerType: SpeakerType.Character, characterId: mara.id, speakerName: mara.name, text: suite.FlashbackAssistantFour, witnessIds: [mara.id] }],
        nextSceneState: startedFlashback.campaign.sceneState,
        flashbackId,
        flashbackMode: FlashbackMode.Private,
      });

      store.restoreSuspendedFlashback(campaign.id);

      const pairAfter = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: { mode: TurnMode.Normal, rawText: suite.UserTurnNine, sceneNumber: suite.One, witnessIds: [player.id, mara.id] },
        userBeat: { speakerType: SpeakerType.Player, characterId: player.id, speakerName: player.name, text: suite.UserTurnNine },
        assistantTurn: { mode: TurnMode.Normal, rawText: suite.AssistantTurnTen, sceneNumber: suite.One, witnessIds: [player.id, mara.id] },
        assistantBeats: [{ speakerType: SpeakerType.Narrator, characterId: null, speakerName: suite.NarratorName, text: suite.AssistantTurnTen, witnessIds: [player.id, mara.id] }],
        nextSceneState: presentScene,
      });

      const allTurns = store.listTranscriptTurns(campaign.id);
      assert.equal(allTurns.length, suite.TurnSeqTen);
      assert.deepEqual(
        allTurns.map((turn) => turn.seq),
        [
          suite.TurnSeqOne,
          suite.TurnSeqTwo,
          suite.TurnSeqThree,
          suite.TurnSeqFour,
          suite.TurnSeqFive,
          suite.TurnSeqSix,
          suite.TurnSeqSeven,
          suite.TurnSeqEight,
          suite.TurnSeqNine,
          suite.TurnSeqTen,
        ],
      );

      assert.equal(allTurns[suite.Zero].sceneStateBefore !== null, true);
      assert.equal(allTurns[suite.Zero].beats[suite.Zero].sceneLine, true);
      assert.equal(allTurns[suite.One].sceneStateBefore, null);
      assert.equal(allTurns[suite.One].beats[suite.Zero].characterId, mara.id);
      assert.equal(allTurns[suite.One].beats[suite.Zero].thoughts, suite.MaraSecretThought);
      assert.equal(allTurns[suite.One].beats[suite.Zero].sceneLine, false);
      assert.equal(allTurns[suite.Three].beats[suite.Zero].thoughts, null);
      assert.equal(allTurns[suite.Three].beats[suite.Zero].sceneLine, true);

      const presentWindow = store.getTurnContextWindow(campaign.id, pairAfter.userTurn.id, suite.Two);
      assert.equal(presentWindow !== null, true);
      assert.equal(presentWindow.targetTurn.id, pairAfter.userTurn.id);
      assert.deepEqual(
        presentWindow.turns.map((turn) => turn.seq),
        [suite.TurnSeqThree, suite.TurnSeqFour, suite.TurnSeqNine, suite.TurnSeqTen],
      );
      assert.equal(presentWindow.turns.every((turn) => turn.flashbackId === null), true);

      const flashbackWindow = store.getTurnContextWindow(campaign.id, fbPairOne.assistantTurn.id, suite.One);
      assert.equal(flashbackWindow !== null, true);
      assert.equal(flashbackWindow.targetTurn.id, fbPairOne.assistantTurn.id);
      assert.deepEqual(
        flashbackWindow.turns.map((turn) => turn.seq),
        [suite.TurnSeqFive, suite.TurnSeqSix, suite.TurnSeqSeven],
      );
      assert.equal(flashbackWindow.turns.every((turn) => turn.flashbackId === flashbackId), true);

      const radiusZeroWindow = store.getTurnContextWindow(campaign.id, pairOne.assistantTurn.id, suite.Zero);
      assert.equal(radiusZeroWindow.turns.length, suite.One);
      assert.equal(radiusZeroWindow.turns[suite.Zero].id, pairOne.assistantTurn.id);
      assert.equal(fbPairTwo.assistantTurn.seq, suite.TurnSeqEight);
      assert.equal(pairTwo.userTurn.seq, suite.TurnSeqThree);

      assert.equal(store.getTurnContextWindow(campaign.id, suite.MissingId), null);
      assert.throws(() => store.getTurnContextWindow(campaign.id, pairOne.userTurn.id, suite.NonNumberRadius), TypeError);
      assert.throws(() => store.getTurnContextWindow(campaign.id, pairOne.userTurn.id, suite.NegativeOne), RangeError);
      assert.throws(() => store.getTurnContextWindow(campaign.id, pairOne.userTurn.id, suite.Eleven), RangeError);
      assert.throws(() => store.getTurnContextWindow(campaign.id, pairOne.userTurn.id, suite.FractionalRadius), RangeError);
      assert.throws(() => store.getTurnContextWindow(suite.BlankString, pairOne.userTurn.id), RangeError);
      assert.throws(() => store.getTurnContextWindow(campaign.id, suite.BlankString), RangeError);
      assert.throws(() => store.listTranscriptTurns(suite.BlankString), RangeError);
    } finally {
      store.close();
    }
  });
});

describe('AmbienceCadence, ContentCeiling.ExplicitOpen, v31 schema upgrade, and street life persistence', () => {
  const suite = Object.freeze({
    MemoryDb: ':memory:',
    TempPrefix: 'worlds-store-v31-',
    DbName: 'v30-to-v31.sqlite',
    ExpectedLatestVersion: 35,
    Zero: 0,
    One: 1,
    ModernSetKey: 'modern_day',
    ModernPoolCount: 6,
    OffLabel: 'Off',
    OccasionalLabel: 'Occasional',
    SteadyLabel: 'Steady',
    ExplicitOpenLabel: 'Explicit (world-driven)',
    UnknownName: 'Always On',
    InvalidCadenceValues: Object.freeze(['always', '', null, 42]),
    NonStringValue: 99,
    InvalidCeilingValue: 'unrestricted',
    CampaignTitleExplicit: 'Everyday Ecstasy',
    CampaignTitlePull: 'Office Drama',
    CampaignTitleWizardNoOpen: 'Wizard No Opening',
    CampaignTitleWizardOpen: 'Wizard With Opening',
    CampaignTitleWizardCustom: 'Wizard Custom Pools',
    OpeningText: 'The glass elevator chimes on the twelfth floor.',
    PlayerSlug: 'alex',
    PlayerName: 'Alex',
    CastSlug: 'wren',
    CastName: 'Wren',
    GlossaryTerm: 'Softward Inc.',
    GlossaryDef: 'A glass-walled software firm downtown.',
    HookText: 'A memo circulates about the quarterly review.',
    UserText: 'I step out of the elevator.',
    AssistantText: 'Keyboards clack across the floor.',
    NarratorName: 'Narrator',
    LocationOffice: 'Softward Office',
    LocationLobby: 'Ground Lobby',
    LocationRooftop: 'Roof Terrace',
    LocationFlashback: 'Old Campus',
    FlashbackId: 'fb-line-edit',
    FlashbackEra: 'Last quarter',
    PlaceOffice: 'Office',
    PlaceCity: 'City',
    PlaceLobby: 'Lobby',
    StrokeOne: 'keyboards clacking across an open-plan floor',
    StrokeTwo: 'the espresso machine hissing near the break counter',
    StrokeThree: 'a copier humming through a thick stack',
    StrokeOutdoor: 'steady street traffic and braking tires',
    NonePlacePadded: '  NONE ',
    BadPlaceTypes: Object.freeze(['Bad<Place', 'Bad>Place', 'Bad|Place', 'Bad\nPlace', 'Bad\tPlace', 'a\uD800b']),
    BadStrokes: Object.freeze(['Bad<stroke', 'Bad>stroke', 'Bad\nstroke', 'x\uDC00y']),
    OverflowPlaceLength: 61,
    OverflowStrokeLength: 241,
    TooManyStrokesCount: 51,
    FillerChar: 'a',
    StrokeItemPrefix: 'stroke ',
    StrokeListFields: Object.freeze(['dealtStreetLife', 'ambienceDeck', 'lastTurnAmbience']),
    TableInfoCampaignsSql: 'PRAGMA table_info(campaigns)',
    PragmaForeignKeysOffSql: 'PRAGMA foreign_keys = OFF;',
    PragmaForeignKeysOnSql: 'PRAGMA foreign_keys = ON;',
    PragmaForeignKeyCheckSql: 'PRAGMA foreign_key_check;',
    SelectIndexSql: "SELECT name FROM sqlite_master WHERE type = 'index' AND name = 'idx_campaigns_updated_at'",
    SelectSceneStateSql: 'SELECT scene_state_json FROM campaigns WHERE id = ?',
    UpdateSceneStateSql: 'UPDATE campaigns SET scene_state_json = ? WHERE id = ?',
    SetVersion27Sql: 'PRAGMA user_version = 27;',
    SetVersion30Sql: 'PRAGMA user_version = 30;',
    DowngradeToV30Sql: `
      CREATE TABLE campaigns_v30_old (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL CHECK (length(trim(title)) > 0),
        premise TEXT NOT NULL DEFAULT '',
        secret_premise TEXT NOT NULL DEFAULT '',
        style_notes TEXT NOT NULL DEFAULT '',
        reply_length TEXT NOT NULL DEFAULT 'detailed',
        prose_pov TEXT NOT NULL DEFAULT 'third_person',
        prose_tense TEXT NOT NULL DEFAULT 'past',
        prose_sample TEXT NOT NULL DEFAULT '',
        content_ceiling TEXT NOT NULL DEFAULT 'sensual' CHECK (content_ceiling IN ('fade_to_black', 'sensual', 'explicit')),
        refusal_policy TEXT NOT NULL DEFAULT 'non_explicit_then_fallback' CHECK (refusal_policy IN ('non_explicit_then_fallback', 'fallback_then_non_explicit', 'non_explicit_only', 'fallback_only')),
        director_initiative TEXT NOT NULL DEFAULT 'balanced' CHECK (director_initiative IN ('wait_for_player', 'balanced', 'pull_the_plot')),
        player_character_id TEXT REFERENCES characters(id) ON DELETE SET NULL,
        scene_state_json TEXT NOT NULL,
        encounter_public_odds INTEGER NOT NULL DEFAULT 8 CHECK (encounter_public_odds >= 0),
        encounter_private_odds INTEGER NOT NULL DEFAULT 30 CHECK (encounter_private_odds >= 0),
        scribe_interval INTEGER NOT NULL DEFAULT 1 CHECK (scribe_interval >= 0),
        brain_auto_apply INTEGER CHECK (brain_auto_apply IS NULL OR brain_auto_apply IN (0, 1)),
        campaign_type TEXT NOT NULL DEFAULT 'ensemble' CHECK (campaign_type IN ('ensemble', 'solo')),
        encounter_config_json TEXT NOT NULL DEFAULT '{}',
        time_roll_odds INTEGER NOT NULL DEFAULT 4 CHECK (time_roll_odds >= 0),
        models_json TEXT NOT NULL DEFAULT '{}',
        sampling_json TEXT NOT NULL DEFAULT '{}',
        visual_style_json TEXT NOT NULL DEFAULT '{}',
        world_state_migrated_at TEXT,
        world_state_last_turn_seq INTEGER NOT NULL DEFAULT 0 CHECK (world_state_last_turn_seq >= 0),
        relationships_restructured_at TEXT,
        world_default TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      INSERT INTO campaigns_v30_old (
        id, title, premise, secret_premise, style_notes, reply_length, prose_pov, prose_tense,
        prose_sample, content_ceiling, refusal_policy, director_initiative, player_character_id,
        scene_state_json, encounter_public_odds, encounter_private_odds, scribe_interval,
        brain_auto_apply, campaign_type, encounter_config_json, time_roll_odds, models_json,
        sampling_json, visual_style_json, world_state_migrated_at, world_state_last_turn_seq,
        relationships_restructured_at, world_default, created_at, updated_at
      )
      SELECT
        id, title, premise, secret_premise, style_notes, reply_length, prose_pov, prose_tense,
        prose_sample, content_ceiling, refusal_policy, director_initiative, player_character_id,
        scene_state_json, encounter_public_odds, encounter_private_odds, scribe_interval,
        brain_auto_apply, campaign_type, encounter_config_json, time_roll_odds, models_json,
        sampling_json, visual_style_json, world_state_migrated_at, world_state_last_turn_seq,
        relationships_restructured_at, world_default, created_at, updated_at
      FROM campaigns;
      DROP TABLE campaigns;
      ALTER TABLE campaigns_v30_old RENAME TO campaigns;
      PRAGMA user_version = 30;
    `,
    ExpectedCampaignColumns: Object.freeze([
      'id',
      'title',
      'premise',
      'secret_premise',
      'style_notes',
      'reply_length',
      'prose_pov',
      'prose_tense',
      'prose_sample',
      'content_ceiling',
      'refusal_policy',
      'director_initiative',
      'player_character_id',
      'scene_state_json',
      'encounter_public_odds',
      'encounter_private_odds',
      'scribe_interval',
      'brain_auto_apply',
      'campaign_type',
      'encounter_config_json',
      'time_roll_odds',
      'models_json',
      'sampling_json',
      'visual_style_json',
      'world_state_migrated_at',
      'world_state_last_turn_seq',
      'relationships_restructured_at',
      'world_default',
      'world_default_explicit',
      'ambience_cadence',
      'street_life_pools_json',
      'created_at',
      'updated_at',
      'world_direction',
      'prose_content_guidance',
      'director_content_guidance',
      'style_anchor',
      'prose_density',
      'vocabulary_register',
      'show_tell',
      'pov_tightness',
      'genre_flavor',
      'avoid_words',
      'session_focus',
    ]),
  });

  it('freezes AmbienceCadence and extends ContentCeiling with ExplicitOpen and allowsExplicit', () => {
    assert.equal(Object.isFrozen(AmbienceCadence), true);
    assert.equal(Object.isFrozen(AmbienceCadence.AllValues), true);
    assert.equal(AmbienceCadence.Default, AmbienceCadence.Occasional);
    assert.deepEqual(AmbienceCadence.AllValues, [
      AmbienceCadence.Off,
      AmbienceCadence.Occasional,
      AmbienceCadence.Steady,
    ]);
    assert.equal(AmbienceCadence.label(AmbienceCadence.Off), suite.OffLabel);
    assert.equal(AmbienceCadence.label(AmbienceCadence.Occasional), suite.OccasionalLabel);
    assert.equal(AmbienceCadence.label(AmbienceCadence.Steady), suite.SteadyLabel);
    assert.equal(AmbienceCadence.fromName(suite.OffLabel), AmbienceCadence.Off);
    assert.equal(AmbienceCadence.fromName(suite.OccasionalLabel), AmbienceCadence.Occasional);
    assert.equal(AmbienceCadence.fromName(suite.SteadyLabel), AmbienceCadence.Steady);
    assert.equal(AmbienceCadence.fromName(suite.UnknownName), null);
    assert.throws(() => AmbienceCadence.fromName(suite.NonStringValue), TypeError);
    for (const badValue of suite.InvalidCadenceValues) {
      assert.equal(AmbienceCadence.isValid(badValue), false);
      assert.throws(() => AmbienceCadence.label(badValue), RangeError);
    }

    assert.equal(ContentCeiling.isValid(ContentCeiling.ExplicitOpen), true);
    assert.equal(ContentCeiling.label(ContentCeiling.ExplicitOpen), suite.ExplicitOpenLabel);
    assert.equal(ContentCeiling.fromName(suite.ExplicitOpenLabel), ContentCeiling.ExplicitOpen);
    assert.equal(ContentCeiling.allowsExplicit(ContentCeiling.FadeToBlack), false);
    assert.equal(ContentCeiling.allowsExplicit(ContentCeiling.Sensual), false);
    assert.equal(ContentCeiling.allowsExplicit(suite.InvalidCeilingValue), false);
    assert.equal(ContentCeiling.allowsExplicit(ContentCeiling.Explicit), true);
    assert.equal(ContentCeiling.allowsExplicit(ContentCeiling.ExplicitOpen), true);
  });

  it('upgrades a v30 database with full child FK rows to v31 and preserves ambience state on downgrade-reopen', () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), suite.TempPrefix));
    tempDirs.push(tempDir);
    const dbPath = path.join(tempDir, suite.DbName);
    let explicitId;
    let pullId;
    let seqBeforeUpgrade;

    const seedStore = new SqliteStore(dbPath);
    try {
      const explicitCampaign = seedStore.createCampaign({
        title: suite.CampaignTitleExplicit,
        contentCeiling: ContentCeiling.Explicit,
      });
      explicitId = explicitCampaign.id;
      const pullCampaign = seedStore.createCampaign({
        title: suite.CampaignTitlePull,
        directorInitiative: DirectorInitiative.PullThePlot,
      });
      pullId = pullCampaign.id;

      const player = seedStore.createCharacter(explicitId, {
        slug: suite.PlayerSlug,
        name: suite.PlayerName,
        isPlayer: true,
      });
      seedStore.updateCampaign(explicitId, { playerCharacterId: player.id });
      seedStore.createGlossaryEntry(explicitId, {
        term: suite.GlossaryTerm,
        definition: suite.GlossaryDef,
      });
      seedStore.createCampaignHook(explicitId, { text: suite.HookText });
      seedStore.commitTurnPair({
        campaignId: explicitId,
        userTurn: { mode: TurnMode.Normal, rawText: suite.UserText, witnessIds: [player.id] },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: player.id,
          speakerName: player.name,
          text: suite.UserText,
        },
        assistantTurn: { mode: TurnMode.Normal, rawText: suite.AssistantText, witnessIds: [player.id] },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: suite.NarratorName,
            text: suite.AssistantText,
          },
        ],
        nextSceneState: buildSceneState(suite.LocationOffice, suite.One, [player.id]),
      });
      seqBeforeUpgrade = seedStore.getLocalChangeSeq();
    } finally {
      seedStore.close();
    }

    const rawDb = new DatabaseSync(dbPath);
    try {
      rawDb.exec(suite.PragmaForeignKeysOffSql);
      rawDb.exec(suite.DowngradeToV30Sql);
      rawDb.exec(suite.PragmaForeignKeysOnSql);
    } finally {
      rawDb.close();
    }

    const upgraded = new SqliteStore(dbPath);
    try {
      assert.equal(readUserVersion(dbPath), suite.ExpectedLatestVersion);
      assert.equal(SchemaUpgrades.Latest, suite.ExpectedLatestVersion);
      assert.equal(upgraded.getLocalChangeSeq(), seqBeforeUpgrade);

      const explicitRestored = upgraded.getCampaign(explicitId);
      assert.equal(explicitRestored.contentCeiling, ContentCeiling.Explicit);
      assert.equal(explicitRestored.ambienceCadence, AmbienceCadence.Occasional);
      assert.deepEqual(explicitRestored.streetLifePools, []);
      assert.equal(upgraded.listCharacters(explicitId).items.length, suite.One);
      assert.equal(upgraded.listAllGlossaryEntries(explicitId).length, suite.One);
      assert.equal(upgraded.listCampaignHooks(explicitId).length, suite.One);
      assert.equal(upgraded.listCampaignRules(explicitId).length > suite.Zero, true);
      assert.equal(Object.keys(upgraded.getCampaignSceneStyles(explicitId)).length > suite.Zero, true);
      assert.equal(upgraded.listTurns(explicitId).items.length > suite.Zero, true);

      const pullRestored = upgraded.getCampaign(pullId);
      assert.equal(pullRestored.directorInitiative, DirectorInitiative.PullThePlot);

      const customPools = [
        {
          label: suite.PlaceOffice,
          setting: SceneSetting.Indoors,
          lines: [suite.StrokeOne, suite.StrokeTwo],
        },
      ];
      const opened = upgraded.updateCampaign(explicitId, {
        contentCeiling: ContentCeiling.ExplicitOpen,
        ambienceCadence: AmbienceCadence.Steady,
        streetLifePools: customPools,
      });
      assert.equal(opened.contentCeiling, ContentCeiling.ExplicitOpen);
      assert.equal(opened.ambienceCadence, AmbienceCadence.Steady);
      assert.equal(opened.streetLifePools.length, suite.One);
    } finally {
      upgraded.close();
    }

    const inspectDb = new DatabaseSync(dbPath);
    try {
      const columnNames = inspectDb.prepare(suite.TableInfoCampaignsSql).all().map((column) => column.name);
      assert.deepEqual(columnNames, suite.ExpectedCampaignColumns);
      assert.deepEqual(inspectDb.prepare(suite.PragmaForeignKeyCheckSql).all(), []);
      assert.notEqual(inspectDb.prepare(suite.SelectIndexSql).get(), undefined);

      inspectDb.exec(suite.SetVersion27Sql);
    } finally {
      inspectDb.close();
    }

    const reopenedFrom27 = new SqliteStore(dbPath);
    try {
      assert.equal(readUserVersion(dbPath), suite.ExpectedLatestVersion);
      const preserved = reopenedFrom27.getCampaign(explicitId);
      assert.equal(preserved.contentCeiling, ContentCeiling.ExplicitOpen);
      assert.equal(preserved.ambienceCadence, AmbienceCadence.Steady);
      assert.equal(preserved.streetLifePools.length, suite.One);
      assert.equal(preserved.streetLifePools[suite.Zero].label, suite.PlaceOffice);
    } finally {
      reopenedFrom27.close();
    }

    const resetVersion30Db = new DatabaseSync(dbPath);
    try {
      resetVersion30Db.exec(suite.SetVersion30Sql);
    } finally {
      resetVersion30Db.close();
    }

    const reopenedFrom30 = new SqliteStore(dbPath);
    try {
      assert.equal(readUserVersion(dbPath), suite.ExpectedLatestVersion);
      const preservedAgain = reopenedFrom30.getCampaign(explicitId);
      assert.equal(preservedAgain.ambienceCadence, AmbienceCadence.Steady);
      assert.equal(preservedAgain.streetLifePools.length, suite.One);
    } finally {
      reopenedFrom30.close();
    }
  });

  it('persists ambienceCadence and streetLifePools across create, wizard (with and without opening), and update clearing', () => {
    const store = new SqliteStore(suite.MemoryDb);
    try {
      const copiedOnCreate = store.createCampaign({
        title: suite.CampaignTitleExplicit,
        worldDefault: suite.ModernSetKey,
        ambienceCadence: AmbienceCadence.Steady,
        contentCeiling: ContentCeiling.ExplicitOpen,
      });
      assert.equal(copiedOnCreate.ambienceCadence, AmbienceCadence.Steady);
      assert.equal(copiedOnCreate.contentCeiling, ContentCeiling.ExplicitOpen);
      assert.equal(copiedOnCreate.streetLifePools.length, suite.ModernPoolCount);
      assert.equal(copiedOnCreate.streetLifePools[suite.Zero] instanceof WorldDefaultPool, true);

      const skippedCopy = store.createCampaign(
        { title: suite.CampaignTitlePull, worldDefault: suite.ModernSetKey },
        { copyWorldDefaults: false },
      );
      assert.deepEqual(skippedCopy.streetLifePools, []);

      assert.throws(
        () => store.createCampaign({ title: suite.CampaignTitlePull, ambienceCadence: suite.NonStringValue }),
        TypeError,
      );
      assert.throws(
        () => store.createCampaign({ title: suite.CampaignTitlePull, ambienceCadence: null }),
        TypeError,
      );
      assert.throws(
        () => store.createCampaign({ title: suite.CampaignTitlePull, ambienceCadence: suite.UnknownName }),
        RangeError,
      );

      const wizardNoOpening = store.createCampaignFromWizard({
        title: suite.CampaignTitleWizardNoOpen,
        worldDefault: suite.ModernSetKey,
        ambienceCadence: AmbienceCadence.Off,
      });
      assert.equal(wizardNoOpening.hasOpeningTurn, false);
      assert.equal(wizardNoOpening.campaign.ambienceCadence, AmbienceCadence.Off);
      assert.equal(wizardNoOpening.campaign.streetLifePools.length, suite.ModernPoolCount);

      const wizardWithOpening = store.createCampaignFromWizard({
        title: suite.CampaignTitleWizardOpen,
        worldDefault: suite.ModernSetKey,
        ambienceCadence: AmbienceCadence.Steady,
        openingMessage: suite.OpeningText,
      });
      assert.equal(wizardWithOpening.hasOpeningTurn, true);
      assert.equal(wizardWithOpening.campaign.streetLifePools.length, suite.ModernPoolCount);

      const wizardExplicitEmptyPools = store.createCampaignFromWizard({
        title: suite.CampaignTitleWizardCustom,
        worldDefault: suite.ModernSetKey,
        streetLifePools: [],
      });
      assert.deepEqual(wizardExplicitEmptyPools.campaign.streetLifePools, []);

      const activePoolCampaign = store.createCampaign({
        title: suite.CampaignTitlePull,
        streetLifePools: [
          {
            label: suite.PlaceOffice,
            setting: SceneSetting.Indoors,
            lines: [suite.StrokeOne, suite.StrokeTwo, suite.StrokeThree],
          },
          {
            label: suite.PlaceCity,
            setting: SceneSetting.Outdoors,
            lines: [suite.StrokeOutdoor],
          },
        ],
      });
      const seededScene = store.updateCampaign(activePoolCampaign.id, {
        sceneState: {
          location: suite.LocationOffice,
          setting: SceneSetting.Indoors,
          placeType: suite.PlaceOffice,
          dealtStreetLife: [suite.StrokeOne],
          ambienceDeck: [suite.StrokeTwo, suite.StrokeThree],
          lastTurnAmbience: [suite.StrokeOne],
          flashback: {
            id: suite.FlashbackId,
            mode: FlashbackMode.Private,
            povCharacterId: null,
            povName: suite.PlayerName,
            eraLabel: suite.FlashbackEra,
            startedAfterSeq: suite.Zero,
            listenerIds: [],
            suspendedScene: {
              ...activePoolCampaign.sceneState,
              location: suite.LocationOffice,
              setting: SceneSetting.Indoors,
              placeType: suite.PlaceOffice,
              dealtStreetLife: [suite.StrokeOne],
              ambienceDeck: [suite.StrokeTwo, suite.StrokeThree],
              lastTurnAmbience: [suite.StrokeOne],
            },
            suspendedEncounterNpcs: [],
          },
        },
      });
      assert.equal(seededScene.sceneState.placeType, suite.PlaceOffice);
      assert.deepEqual(seededScene.sceneState.dealtStreetLife, [suite.StrokeOne]);

      const keptOnNoopPoolSave = store.updateCampaign(activePoolCampaign.id, {
        streetLifePools: [
          {
            label: suite.PlaceOffice,
            setting: SceneSetting.Indoors,
            lines: [suite.StrokeOne, suite.StrokeTwo, suite.StrokeThree],
          },
          {
            label: suite.PlaceCity,
            setting: SceneSetting.Outdoors,
            lines: [suite.StrokeOutdoor],
          },
        ],
      });
      assert.equal(keptOnNoopPoolSave.sceneState.placeType, suite.PlaceOffice);
      assert.deepEqual(keptOnNoopPoolSave.sceneState.dealtStreetLife, [suite.StrokeOne]);
      assert.deepEqual(keptOnNoopPoolSave.sceneState.ambienceDeck, [suite.StrokeTwo, suite.StrokeThree]);
      assert.deepEqual(keptOnNoopPoolSave.sceneState.lastTurnAmbience, [suite.StrokeOne]);
      assert.deepEqual(
        keptOnNoopPoolSave.sceneState.flashback.suspendedScene.ambienceDeck,
        [suite.StrokeTwo, suite.StrokeThree],
      );

      const clearedDecksOnLineEdit = store.updateCampaign(activePoolCampaign.id, {
        streetLifePools: [
          {
            label: suite.PlaceOffice,
            setting: SceneSetting.Indoors,
            lines: [suite.StrokeOne, suite.StrokeThree],
          },
          {
            label: suite.PlaceCity,
            setting: SceneSetting.Outdoors,
            lines: [suite.StrokeOutdoor],
          },
        ],
      });
      assert.equal(clearedDecksOnLineEdit.sceneState.placeType, suite.PlaceOffice);
      assert.deepEqual(clearedDecksOnLineEdit.sceneState.dealtStreetLife, []);
      assert.deepEqual(clearedDecksOnLineEdit.sceneState.ambienceDeck, []);
      assert.deepEqual(clearedDecksOnLineEdit.sceneState.lastTurnAmbience, []);
      assert.equal(clearedDecksOnLineEdit.sceneState.flashback.suspendedScene.placeType, suite.PlaceOffice);
      assert.deepEqual(clearedDecksOnLineEdit.sceneState.flashback.suspendedScene.dealtStreetLife, []);
      assert.deepEqual(clearedDecksOnLineEdit.sceneState.flashback.suspendedScene.ambienceDeck, []);
      assert.deepEqual(clearedDecksOnLineEdit.sceneState.flashback.suspendedScene.lastTurnAmbience, []);

      const clearedOnSettingFlip = store.updateCampaign(activePoolCampaign.id, {
        streetLifePools: [
          {
            label: suite.PlaceOffice,
            setting: SceneSetting.Outdoors,
            lines: [suite.StrokeOne],
          },
        ],
      });
      assert.equal(clearedOnSettingFlip.sceneState.placeType, null);
      assert.deepEqual(clearedOnSettingFlip.sceneState.dealtStreetLife, []);
      assert.deepEqual(clearedOnSettingFlip.sceneState.ambienceDeck, []);
      assert.deepEqual(clearedOnSettingFlip.sceneState.lastTurnAmbience, []);

      store.updateCampaign(activePoolCampaign.id, {
        streetLifePools: [
          {
            label: suite.PlaceOffice,
            setting: SceneSetting.Indoors,
            lines: [suite.StrokeOne],
          },
        ],
        sceneState: {
          placeType: suite.PlaceOffice,
          dealtStreetLife: [suite.StrokeOne],
          ambienceDeck: [suite.StrokeTwo],
          lastTurnAmbience: [suite.StrokeOne],
        },
      });
      const clearedOnPoolRemoval = store.updateCampaign(activePoolCampaign.id, {
        streetLifePools: [
          {
            label: suite.PlaceCity,
            setting: SceneSetting.Outdoors,
            lines: [suite.StrokeOutdoor],
          },
        ],
      });
      assert.equal(clearedOnPoolRemoval.sceneState.placeType, null);
      assert.deepEqual(clearedOnPoolRemoval.sceneState.ambienceDeck, []);

      store.updateCampaign(activePoolCampaign.id, {
        sceneState: {
          location: suite.LocationOffice,
          setting: SceneSetting.Indoors,
          placeType: suite.PlaceOffice,
          dealtStreetLife: [suite.StrokeOne],
          ambienceDeck: [suite.StrokeTwo],
          lastTurnAmbience: [suite.StrokeOne],
        },
      });
      const clearedOnLocationEdit = store.updateCampaign(activePoolCampaign.id, {
        sceneState: { location: suite.LocationLobby },
      });
      assert.equal(clearedOnLocationEdit.sceneState.placeType, null);
      assert.deepEqual(clearedOnLocationEdit.sceneState.dealtStreetLife, []);
      assert.deepEqual(clearedOnLocationEdit.sceneState.ambienceDeck, []);
      assert.deepEqual(clearedOnLocationEdit.sceneState.lastTurnAmbience, []);

      const explicitPlaceOnLocationEdit = store.updateCampaign(activePoolCampaign.id, {
        sceneState: { location: suite.LocationRooftop, placeType: suite.PlaceLobby },
      });
      assert.equal(explicitPlaceOnLocationEdit.sceneState.placeType, suite.PlaceLobby);

      const clearedOnSettingEdit = store.updateCampaign(activePoolCampaign.id, {
        sceneState: { setting: SceneSetting.Outdoors },
      });
      assert.equal(clearedOnSettingEdit.sceneState.placeType, null);
      assert.deepEqual(clearedOnSettingEdit.sceneState.ambienceDeck, []);

      store.updateCampaign(activePoolCampaign.id, {
        sceneState: {
          location: suite.LocationOffice,
          setting: SceneSetting.Indoors,
          placeType: suite.PlaceOffice,
          dealtStreetLife: [suite.StrokeOne],
          ambienceDeck: [suite.StrokeTwo],
          lastTurnAmbience: [suite.StrokeOne],
        },
      });
      const clearedOnPlaceNull = store.updateCampaign(activePoolCampaign.id, {
        sceneState: { placeType: null },
      });
      assert.equal(clearedOnPlaceNull.sceneState.placeType, null);
      assert.deepEqual(clearedOnPlaceNull.sceneState.dealtStreetLife, []);
      assert.deepEqual(clearedOnPlaceNull.sceneState.ambienceDeck, []);
      assert.deepEqual(clearedOnPlaceNull.sceneState.lastTurnAmbience, []);

      store.updateCampaign(activePoolCampaign.id, {
        sceneState: {
          location: suite.LocationOffice,
          setting: SceneSetting.Indoors,
          placeType: suite.PlaceOffice,
          dealtStreetLife: [suite.StrokeOne],
          ambienceDeck: [suite.StrokeTwo],
          lastTurnAmbience: [suite.StrokeOne],
        },
      });
      const clearedDeckOnPlaceChange = store.updateCampaign(activePoolCampaign.id, {
        sceneState: { location: suite.LocationRooftop, placeType: suite.PlaceLobby },
      });
      assert.equal(clearedDeckOnPlaceChange.sceneState.placeType, suite.PlaceLobby);
      assert.deepEqual(clearedDeckOnPlaceChange.sceneState.dealtStreetLife, []);
      assert.deepEqual(clearedDeckOnPlaceChange.sceneState.ambienceDeck, []);
      assert.deepEqual(clearedDeckOnPlaceChange.sceneState.lastTurnAmbience, []);

      assert.throws(
        () => store.updateCampaign(activePoolCampaign.id, { sceneState: { placeType: suite.NonePlacePadded } }),
        RangeError,
      );
      assert.throws(
        () => store.updateCampaign(activePoolCampaign.id, {
          sceneState: { placeType: suite.FillerChar.repeat(suite.OverflowPlaceLength) },
        }),
        RangeError,
      );
      for (const badPlace of suite.BadPlaceTypes) {
        assert.throws(
          () => store.updateCampaign(activePoolCampaign.id, { sceneState: { placeType: badPlace } }),
          RangeError,
        );
      }

      const tooManyStrokes = Array.from(
        { length: suite.TooManyStrokesCount },
        (unused, index) => `${suite.StrokeItemPrefix}${index}`,
      );
      for (const listField of suite.StrokeListFields) {
        assert.throws(
          () => store.updateCampaign(activePoolCampaign.id, {
            sceneState: { placeType: suite.PlaceOffice, [listField]: tooManyStrokes },
          }),
          RangeError,
        );
        assert.throws(
          () => store.updateCampaign(activePoolCampaign.id, {
            sceneState: {
              placeType: suite.PlaceOffice,
              [listField]: [suite.FillerChar.repeat(suite.OverflowStrokeLength)],
            },
          }),
          RangeError,
        );
        for (const badStroke of suite.BadStrokes) {
          assert.throws(
            () => store.updateCampaign(activePoolCampaign.id, {
              sceneState: { placeType: suite.PlaceOffice, [listField]: [badStroke] },
            }),
            RangeError,
          );
        }
      }
    } finally {
      store.close();
    }
  });

  it('clears suspendedScene ambience when streetLifePools deletes or flips the active pool during a flashback', () => {
    const store = new SqliteStore(suite.MemoryDb);
    try {
      const campaign = store.createCampaign({
        title: suite.CampaignTitleExplicit,
        streetLifePools: [
          {
            label: suite.PlaceOffice,
            setting: SceneSetting.Indoors,
            lines: [suite.StrokeOne, suite.StrokeTwo, suite.StrokeThree],
          },
          {
            label: suite.PlaceCity,
            setting: SceneSetting.Outdoors,
            lines: [suite.StrokeOutdoor],
          },
        ],
      });
      const castMember = store.createCharacter(campaign.id, {
        slug: suite.CastSlug,
        name: suite.CastName,
        isPlayer: false,
      });
      store.updateCampaign(campaign.id, {
        sceneState: {
          location: suite.LocationOffice,
          setting: SceneSetting.Indoors,
          placeType: suite.PlaceOffice,
          dealtStreetLife: [suite.StrokeOne],
          ambienceDeck: [suite.StrokeTwo, suite.StrokeThree],
          lastTurnAmbience: [suite.StrokeOne],
        },
      });
      store.startFlashback({
        campaignId: campaign.id,
        mode: FlashbackMode.Private,
        povCharacterId: castMember.id,
        povName: castMember.name,
        location: suite.LocationFlashback,
        castIds: [castMember.id],
      });

      const deletedPoolMidFlashback = store.updateCampaign(campaign.id, {
        streetLifePools: [
          {
            label: suite.PlaceCity,
            setting: SceneSetting.Outdoors,
            lines: [suite.StrokeOutdoor],
          },
        ],
      });
      assert.equal(deletedPoolMidFlashback.sceneState.flashback.suspendedScene.placeType, null);
      assert.deepEqual(deletedPoolMidFlashback.sceneState.flashback.suspendedScene.dealtStreetLife, []);
      assert.deepEqual(deletedPoolMidFlashback.sceneState.flashback.suspendedScene.ambienceDeck, []);
      assert.deepEqual(deletedPoolMidFlashback.sceneState.flashback.suspendedScene.lastTurnAmbience, []);

      const restoredAfterDelete = store.restoreSuspendedFlashback(campaign.id).campaign;
      assert.equal(restoredAfterDelete.sceneState.placeType, null);
      assert.deepEqual(restoredAfterDelete.sceneState.dealtStreetLife, []);
      assert.deepEqual(restoredAfterDelete.sceneState.ambienceDeck, []);
      assert.deepEqual(restoredAfterDelete.sceneState.lastTurnAmbience, []);

      store.updateCampaign(campaign.id, {
        streetLifePools: [
          {
            label: suite.PlaceOffice,
            setting: SceneSetting.Indoors,
            lines: [suite.StrokeOne, suite.StrokeTwo],
          },
        ],
        sceneState: {
          location: suite.LocationOffice,
          setting: SceneSetting.Indoors,
          placeType: suite.PlaceOffice,
          dealtStreetLife: [suite.StrokeOne],
          ambienceDeck: [suite.StrokeTwo],
          lastTurnAmbience: [suite.StrokeOne],
        },
      });
      store.startFlashback({
        campaignId: campaign.id,
        mode: FlashbackMode.Private,
        povCharacterId: castMember.id,
        povName: castMember.name,
        location: suite.LocationFlashback,
        castIds: [castMember.id],
      });

      const flippedSettingMidFlashback = store.updateCampaign(campaign.id, {
        streetLifePools: [
          {
            label: suite.PlaceOffice,
            setting: SceneSetting.Outdoors,
            lines: [suite.StrokeOne],
          },
        ],
      });
      assert.equal(flippedSettingMidFlashback.sceneState.flashback.suspendedScene.placeType, null);
      assert.deepEqual(flippedSettingMidFlashback.sceneState.flashback.suspendedScene.ambienceDeck, []);

      const restoredAfterFlip = store.restoreSuspendedFlashback(campaign.id).campaign;
      assert.equal(restoredAfterFlip.sceneState.placeType, null);
      assert.deepEqual(restoredAfterFlip.sceneState.ambienceDeck, []);
    } finally {
      store.close();
    }
  });

  it('defaults ambience fields on flashback.suspendedScene when reading legacy mid-flashback scene state', () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), suite.TempPrefix));
    tempDirs.push(tempDir);
    const dbPath = path.join(tempDir, suite.DbName);
    let campaignId;

    const store = new SqliteStore(dbPath);
    try {
      const campaign = store.createCampaign({ title: suite.CampaignTitleExplicit });
      campaignId = campaign.id;
      const castMember = store.createCharacter(campaignId, {
        slug: suite.CastSlug,
        name: suite.CastName,
        isPlayer: false,
      });
      store.startFlashback({
        campaignId,
        mode: FlashbackMode.Private,
        povCharacterId: castMember.id,
        povName: castMember.name,
        location: suite.LocationFlashback,
        castIds: [castMember.id],
      });
    } finally {
      store.close();
    }

    const rawDb = new DatabaseSync(dbPath);
    try {
      const row = rawDb.prepare(suite.SelectSceneStateSql).get(campaignId);
      const parsed = JSON.parse(row.scene_state_json);
      delete parsed.placeType;
      delete parsed.dealtStreetLife;
      delete parsed.ambienceDeck;
      delete parsed.lastTurnAmbience;
      delete parsed.flashback.suspendedScene.placeType;
      delete parsed.flashback.suspendedScene.dealtStreetLife;
      delete parsed.flashback.suspendedScene.ambienceDeck;
      delete parsed.flashback.suspendedScene.lastTurnAmbience;
      rawDb.prepare(suite.UpdateSceneStateSql).run(JSON.stringify(parsed), campaignId);
    } finally {
      rawDb.close();
    }

    const reopened = new SqliteStore(dbPath);
    try {
      const hydrated = reopened.getCampaign(campaignId);
      assert.equal(hydrated.sceneState.placeType, null);
      assert.deepEqual(hydrated.sceneState.dealtStreetLife, []);
      assert.deepEqual(hydrated.sceneState.ambienceDeck, []);
      assert.deepEqual(hydrated.sceneState.lastTurnAmbience, []);
      assert.equal(hydrated.sceneState.flashback.suspendedScene.placeType, null);
      assert.deepEqual(hydrated.sceneState.flashback.suspendedScene.dealtStreetLife, []);
      assert.deepEqual(hydrated.sceneState.flashback.suspendedScene.ambienceDeck, []);
      assert.deepEqual(hydrated.sceneState.flashback.suspendedScene.lastTurnAmbience, []);

      const exited = reopened.restoreSuspendedFlashback(campaignId).campaign;
      assert.equal(exited.sceneState.flashback, null);
      assert.equal(exited.sceneState.placeType, null);
      assert.deepEqual(exited.sceneState.ambienceDeck, []);
    } finally {
      reopened.close();
    }
  });
});

describe('ContentCeiling.ExplicitNsfw, worldDefaultExplicit, and v32 schema upgrade', () => {
  const suite = Object.freeze({
    MemoryDb: ':memory:',
    TempPrefix: 'worlds-store-v32-',
    DbName: 'v31-to-v32.sqlite',
    ExpectedLatestVersion: 35,
    Zero: 0,
    One: 1,
    Three: 3,
    ModernSetKey: 'modern_day',
    ModernPoolCount: 6,
    DayKey: 'day',
    StrangersKey: 'strangers',
    EyesKey: 'eyes',
    IntimacyKey: 'intimacy',
    ExplicitNsfwLabel: 'Explicit / NSFW',
    CampaignTitleV31: 'Freeuse World V2',
    CampaignTitleAuto: 'Auto Explicit Modern',
    CampaignTitleVanilla: 'Vanilla Modern',
    CampaignTitleManualOn: 'Manual Opt-In Sensual',
    CampaignTitleManualOff: 'Manual Opt-Out Nsfw',
    CampaignTitleWizard: 'Wizard Explicit Modern',
    CampaignTitleNoSet: 'No World Default Set',
    PlayerSlug: 'claire',
    PlayerName: 'Claire',
    CustomStrangersDef: 'Custom strangers etiquette written by the operator.',
    CustomPoolLabel: 'Private Lounge',
    CustomPoolLine: 'Candlelight reflecting across polished oak.',
    NonBooleanValues: Object.freeze(['true', 1, null, {}]),
    TableInfoCampaignsSql: 'PRAGMA table_info(campaigns)',
    PragmaForeignKeysOffSql: 'PRAGMA foreign_keys = OFF;',
    PragmaForeignKeysOnSql: 'PRAGMA foreign_keys = ON;',
    PragmaForeignKeyCheckSql: 'PRAGMA foreign_key_check;',
    SelectIndexSql: "SELECT name FROM sqlite_master WHERE type = 'index' AND name = 'idx_campaigns_updated_at'",
    SetVersion31Sql: 'PRAGMA user_version = 31;',
    DowngradeToV31Sql: `
      CREATE TABLE campaigns_v31_old (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL CHECK (length(trim(title)) > 0),
        premise TEXT NOT NULL DEFAULT '',
        secret_premise TEXT NOT NULL DEFAULT '',
        style_notes TEXT NOT NULL DEFAULT '',
        reply_length TEXT NOT NULL DEFAULT 'detailed',
        prose_pov TEXT NOT NULL DEFAULT 'third_person',
        prose_tense TEXT NOT NULL DEFAULT 'past',
        prose_sample TEXT NOT NULL DEFAULT '',
        content_ceiling TEXT NOT NULL DEFAULT 'sensual' CHECK (content_ceiling IN ('fade_to_black', 'sensual', 'explicit', 'explicit_open')),
        refusal_policy TEXT NOT NULL DEFAULT 'non_explicit_then_fallback' CHECK (refusal_policy IN ('non_explicit_then_fallback', 'fallback_then_non_explicit', 'non_explicit_only', 'fallback_only')),
        director_initiative TEXT NOT NULL DEFAULT 'balanced' CHECK (director_initiative IN ('wait_for_player', 'balanced', 'pull_the_plot')),
        player_character_id TEXT REFERENCES characters(id) ON DELETE SET NULL,
        scene_state_json TEXT NOT NULL,
        encounter_public_odds INTEGER NOT NULL DEFAULT 8 CHECK (encounter_public_odds >= 0),
        encounter_private_odds INTEGER NOT NULL DEFAULT 30 CHECK (encounter_private_odds >= 0),
        scribe_interval INTEGER NOT NULL DEFAULT 1 CHECK (scribe_interval >= 0),
        brain_auto_apply INTEGER CHECK (brain_auto_apply IS NULL OR brain_auto_apply IN (0, 1)),
        campaign_type TEXT NOT NULL DEFAULT 'ensemble' CHECK (campaign_type IN ('ensemble', 'solo')),
        encounter_config_json TEXT NOT NULL DEFAULT '{}',
        time_roll_odds INTEGER NOT NULL DEFAULT 4 CHECK (time_roll_odds >= 0),
        models_json TEXT NOT NULL DEFAULT '{}',
        sampling_json TEXT NOT NULL DEFAULT '{}',
        visual_style_json TEXT NOT NULL DEFAULT '{}',
        world_state_migrated_at TEXT,
        world_state_last_turn_seq INTEGER NOT NULL DEFAULT 0 CHECK (world_state_last_turn_seq >= 0),
        relationships_restructured_at TEXT,
        world_default TEXT,
        ambience_cadence TEXT NOT NULL DEFAULT 'occasional' CHECK (ambience_cadence IN ('off', 'occasional', 'steady')),
        street_life_pools_json TEXT NOT NULL DEFAULT '[]',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      INSERT INTO campaigns_v31_old (
        id, title, premise, secret_premise, style_notes, reply_length, prose_pov, prose_tense,
        prose_sample, content_ceiling, refusal_policy, director_initiative, player_character_id,
        scene_state_json, encounter_public_odds, encounter_private_odds, scribe_interval,
        brain_auto_apply, campaign_type, encounter_config_json, time_roll_odds, models_json,
        sampling_json, visual_style_json, world_state_migrated_at, world_state_last_turn_seq,
        relationships_restructured_at, world_default, ambience_cadence, street_life_pools_json,
        created_at, updated_at
      )
      SELECT
        id, title, premise, secret_premise, style_notes, reply_length, prose_pov, prose_tense,
        prose_sample, content_ceiling, refusal_policy, director_initiative, player_character_id,
        scene_state_json, encounter_public_odds, encounter_private_odds, scribe_interval,
        brain_auto_apply, campaign_type, encounter_config_json, time_roll_odds, models_json,
        sampling_json, visual_style_json, world_state_migrated_at, world_state_last_turn_seq,
        relationships_restructured_at, world_default, ambience_cadence, street_life_pools_json,
        created_at, updated_at
      FROM campaigns;
      DROP TABLE campaigns;
      ALTER TABLE campaigns_v31_old RENAME TO campaigns;
      PRAGMA user_version = 31;
    `,
    ExpectedCampaignColumns: Object.freeze([
      'id',
      'title',
      'premise',
      'secret_premise',
      'style_notes',
      'reply_length',
      'prose_pov',
      'prose_tense',
      'prose_sample',
      'content_ceiling',
      'refusal_policy',
      'director_initiative',
      'player_character_id',
      'scene_state_json',
      'encounter_public_odds',
      'encounter_private_odds',
      'scribe_interval',
      'brain_auto_apply',
      'campaign_type',
      'encounter_config_json',
      'time_roll_odds',
      'models_json',
      'sampling_json',
      'visual_style_json',
      'world_state_migrated_at',
      'world_state_last_turn_seq',
      'relationships_restructured_at',
      'world_default',
      'world_default_explicit',
      'ambience_cadence',
      'street_life_pools_json',
      'created_at',
      'updated_at',
      'world_direction',
      'prose_content_guidance',
      'director_content_guidance',
      'style_anchor',
      'prose_density',
      'vocabulary_register',
      'show_tell',
      'pov_tightness',
      'genre_flavor',
      'avoid_words',
      'session_focus',
    ]),
  });

  it('exposes ContentCeiling.ExplicitNsfw and usesExplicitWorldDefaults across all five tiers', () => {
    assert.equal(ContentCeiling.isValid(ContentCeiling.ExplicitNsfw), true);
    assert.equal(ContentCeiling.label(ContentCeiling.ExplicitNsfw), suite.ExplicitNsfwLabel);
    assert.equal(ContentCeiling.fromName(suite.ExplicitNsfwLabel), ContentCeiling.ExplicitNsfw);
    assert.equal(ContentCeiling.allowsExplicit(ContentCeiling.ExplicitNsfw), true);
    assert.equal(ContentCeiling.usesExplicitWorldDefaults(ContentCeiling.FadeToBlack), false);
    assert.equal(ContentCeiling.usesExplicitWorldDefaults(ContentCeiling.Sensual), false);
    assert.equal(ContentCeiling.usesExplicitWorldDefaults(ContentCeiling.Explicit), false);
    assert.equal(ContentCeiling.usesExplicitWorldDefaults(ContentCeiling.ExplicitOpen), true);
    assert.equal(ContentCeiling.usesExplicitWorldDefaults(ContentCeiling.ExplicitNsfw), true);
  });

  it('upgrades a v31 database to v32 with 33 campaign columns, intact FKs, and idempotent re-run', () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), suite.TempPrefix));
    try {
      const dbPath = path.join(tempDir, suite.DbName);
      let campaignId;
      let seqBeforeUpgrade;

      const seedStore = new SqliteStore(dbPath);
      try {
        const campaign = seedStore.createCampaign({
          title: suite.CampaignTitleV31,
          contentCeiling: ContentCeiling.ExplicitOpen,
          worldDefault: suite.ModernSetKey,
          worldDefaultExplicit: false,
        });
        campaignId = campaign.id;
        const player = seedStore.createCharacter(campaignId, {
          slug: suite.PlayerSlug,
          name: suite.PlayerName,
          isPlayer: true,
        });
        seedStore.updateCampaign(campaignId, { playerCharacterId: player.id });
        seqBeforeUpgrade = seedStore.getLocalChangeSeq();
      } finally {
        seedStore.close();
      }

      const rawDb = new DatabaseSync(dbPath);
      try {
        rawDb.exec(suite.PragmaForeignKeysOffSql);
        rawDb.exec(suite.DowngradeToV31Sql);
        rawDb.exec(suite.PragmaForeignKeysOnSql);
      } finally {
        rawDb.close();
      }

      const upgraded = new SqliteStore(dbPath);
      try {
        assert.equal(readUserVersion(dbPath), suite.ExpectedLatestVersion);
        assert.equal(SchemaUpgrades.Latest, suite.ExpectedLatestVersion);
        assert.equal(upgraded.getLocalChangeSeq(), seqBeforeUpgrade);

        const loaded = upgraded.getCampaign(campaignId);
        assert.equal(loaded.contentCeiling, ContentCeiling.ExplicitOpen);
        assert.equal(loaded.worldDefaultExplicit, false);
        assert.equal(upgraded.listCharacters(campaignId).items.length, suite.One);

        const updated = upgraded.updateCampaign(campaignId, {
          contentCeiling: ContentCeiling.ExplicitNsfw,
          worldDefaultExplicit: true,
        });
        assert.equal(updated.contentCeiling, ContentCeiling.ExplicitNsfw);
        assert.equal(updated.worldDefaultExplicit, true);
      } finally {
        upgraded.close();
      }

      const inspectDb = new DatabaseSync(dbPath);
      try {
        const columnNames = inspectDb.prepare(suite.TableInfoCampaignsSql).all().map((column) => column.name);
        assert.deepEqual(columnNames, suite.ExpectedCampaignColumns);
        assert.deepEqual(inspectDb.prepare(suite.PragmaForeignKeyCheckSql).all(), []);
        assert.notEqual(inspectDb.prepare(suite.SelectIndexSql).get(), undefined);
        inspectDb.exec(suite.SetVersion31Sql);
      } finally {
        inspectDb.close();
      }

      const reopened = new SqliteStore(dbPath);
      try {
        assert.equal(readUserVersion(dbPath), suite.ExpectedLatestVersion);
        const preserved = reopened.getCampaign(campaignId);
        assert.equal(preserved.contentCeiling, ContentCeiling.ExplicitNsfw);
        assert.equal(preserved.worldDefaultExplicit, true);
      } finally {
        reopened.close();
      }
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('auto-defaults, validates, upgrades, and resets worldDefaultExplicit across create, wizard, update, copyWorldDefaults, and resetWorldDefaultEntry', () => {
    const defaults = new WorldDefaults();
    const modernSet = defaults.setByKey(suite.ModernSetKey);
    const store = new SqliteStore(suite.MemoryDb);
    try {
      const autoNsfw = store.createCampaign({
        title: suite.CampaignTitleAuto,
        contentCeiling: ContentCeiling.ExplicitNsfw,
        worldDefault: suite.ModernSetKey,
      });
      assert.equal(autoNsfw.contentCeiling, ContentCeiling.ExplicitNsfw);
      assert.equal(autoNsfw.worldDefaultExplicit, true);
      assert.equal(WorldDefaults.poolsEqual(autoNsfw.streetLifePools, modernSet.poolsFor(true)), true);
      const autoNsfwEntries = store.listAllGlossaryEntries(autoNsfw.id);
      const autoIntimacy = autoNsfwEntries.find((entry) => entry.worldDefaultHeading === suite.IntimacyKey);
      const autoDay = autoNsfwEntries.find((entry) => entry.worldDefaultHeading === suite.DayKey);
      const autoStrangers = autoNsfwEntries.find((entry) => entry.worldDefaultHeading === suite.StrangersKey);
      assert.ok(autoIntimacy !== undefined);
      assert.equal(autoDay.definition, modernSet.headingByKey(suite.DayKey, true).text);
      assert.equal(autoStrangers.definition, modernSet.headingByKey(suite.StrangersKey, true).text);

      const vanillaSensual = store.createCampaign({
        title: suite.CampaignTitleVanilla,
        contentCeiling: ContentCeiling.Sensual,
        worldDefault: suite.ModernSetKey,
      });
      assert.equal(vanillaSensual.worldDefaultExplicit, false);
      assert.equal(WorldDefaults.poolsEqual(vanillaSensual.streetLifePools, modernSet.poolsFor(false)), true);
      assert.equal(
        store.listAllGlossaryEntries(vanillaSensual.id).some((entry) => entry.worldDefaultHeading === suite.IntimacyKey),
        false,
      );

      const playerLedExplicit = store.createCampaign({
        title: suite.CampaignTitleVanilla,
        contentCeiling: ContentCeiling.Explicit,
        worldDefault: suite.ModernSetKey,
      });
      assert.equal(playerLedExplicit.worldDefaultExplicit, false);

      const manualOn = store.createCampaign({
        title: suite.CampaignTitleManualOn,
        contentCeiling: ContentCeiling.Sensual,
        worldDefault: suite.ModernSetKey,
        worldDefaultExplicit: true,
      });
      assert.equal(manualOn.worldDefaultExplicit, true);
      assert.equal(WorldDefaults.poolsEqual(manualOn.streetLifePools, modernSet.poolsFor(true)), true);

      const manualOff = store.createCampaign({
        title: suite.CampaignTitleManualOff,
        contentCeiling: ContentCeiling.ExplicitNsfw,
        worldDefault: suite.ModernSetKey,
        worldDefaultExplicit: false,
      });
      assert.equal(manualOff.worldDefaultExplicit, false);
      assert.equal(WorldDefaults.poolsEqual(manualOff.streetLifePools, modernSet.poolsFor(false)), true);

      const wizardResult = store.createCampaignFromWizard({
        title: suite.CampaignTitleWizard,
        contentCeiling: ContentCeiling.ExplicitNsfw,
        worldDefault: suite.ModernSetKey,
        player: { slug: suite.PlayerSlug, name: suite.PlayerName },
      });
      assert.equal(wizardResult.campaign.worldDefaultExplicit, true);
      assert.equal(WorldDefaults.poolsEqual(wizardResult.campaign.streetLifePools, modernSet.poolsFor(true)), true);
      assert.equal(
        store.listAllGlossaryEntries(wizardResult.campaign.id).some((entry) => entry.worldDefaultHeading === suite.IntimacyKey),
        true,
      );

      const clearedWorldDefault = store.updateCampaign(manualOn.id, { worldDefault: null });
      assert.equal(clearedWorldDefault.worldDefault, null);
      assert.equal(clearedWorldDefault.worldDefaultExplicit, false);

      const noSet = store.createCampaign({ title: suite.CampaignTitleNoSet });
      assert.equal(noSet.worldDefaultExplicit, false);
      assert.throws(
        () => store.createCampaign({ title: suite.CampaignTitleNoSet, worldDefaultExplicit: true }),
        RangeError,
      );
      assert.throws(
        () => store.createCampaignFromWizard({ title: suite.CampaignTitleNoSet, worldDefaultExplicit: true }),
        RangeError,
      );
      assert.throws(
        () => store.updateCampaign(noSet.id, { worldDefaultExplicit: true }),
        RangeError,
      );
      assert.throws(
        () => store.updateCampaign(autoNsfw.id, { worldDefault: null, worldDefaultExplicit: true }),
        RangeError,
      );
      for (const badBool of suite.NonBooleanValues) {
        assert.throws(
          () => store.createCampaign({
            title: suite.CampaignTitleAuto,
            worldDefault: suite.ModernSetKey,
            worldDefaultExplicit: badBool,
          }),
          TypeError,
        );
        assert.throws(
          () => store.createCampaignFromWizard({
            title: suite.CampaignTitleWizard,
            worldDefault: suite.ModernSetKey,
            worldDefaultExplicit: badBool,
          }),
          TypeError,
        );
        assert.throws(
          () => store.updateCampaign(autoNsfw.id, { worldDefaultExplicit: badBool }),
          TypeError,
        );
        assert.throws(
          () => store.copyWorldDefaults(autoNsfw.id, { worldDefaultExplicit: badBool }),
          TypeError,
        );
      }

      const upgradeResult = store.copyWorldDefaults(vanillaSensual.id, {
        worldDefault: suite.ModernSetKey,
        worldDefaultExplicit: true,
      });
      assert.equal(upgradeResult.copied, suite.One);
      assert.equal(upgradeResult.updated, suite.Three);
      assert.deepEqual(upgradeResult.skippedWorldDefaultHeadings, []);
      assert.equal(upgradeResult.poolsCopied, suite.ModernPoolCount);
      assert.equal(upgradeResult.campaign.worldDefaultExplicit, true);
      assert.equal(WorldDefaults.poolsEqual(upgradeResult.campaign.streetLifePools, modernSet.poolsFor(true)), true);

      const repeatUpgrade = store.copyWorldDefaults(vanillaSensual.id, {
        worldDefault: suite.ModernSetKey,
        worldDefaultExplicit: true,
      });
      assert.equal(repeatUpgrade.copied, suite.Zero);
      assert.equal(repeatUpgrade.updated, suite.Zero);
      assert.equal(repeatUpgrade.poolsCopied, suite.Zero);

      const upgradedEntries = store.listAllGlossaryEntries(vanillaSensual.id);
      const strangersEntry = upgradedEntries.find((entry) => entry.worldDefaultHeading === suite.StrangersKey);
      const eyesEntry = upgradedEntries.find((entry) => entry.worldDefaultHeading === suite.EyesKey);
      const dayEntry = upgradedEntries.find((entry) => entry.worldDefaultHeading === suite.DayKey);
      const intimacyEntry = upgradedEntries.find((entry) => entry.worldDefaultHeading === suite.IntimacyKey);
      assert.equal(strangersEntry.definition, modernSet.headingByKey(suite.StrangersKey, true).text);
      assert.equal(eyesEntry.definition, modernSet.headingByKey(suite.EyesKey, true).text);
      assert.equal(dayEntry.definition, modernSet.headingByKey(suite.DayKey, true).text);
      assert.equal(intimacyEntry.definition, modernSet.headingByKey(suite.IntimacyKey, true).text);

      store.updateGlossaryEntry(vanillaSensual.id, strangersEntry.id, {
        definition: modernSet.headingByKey(suite.StrangersKey, false).text,
      });
      const seqBeforeUpdateOnly = store.getLocalChangeSeq();
      const updateOnlyResult = store.copyWorldDefaults(vanillaSensual.id);
      assert.equal(updateOnlyResult.copied, suite.Zero);
      assert.equal(updateOnlyResult.updated, suite.One);
      assert.equal(updateOnlyResult.poolsCopied, suite.Zero);
      assert.ok(store.getLocalChangeSeq() > seqBeforeUpdateOnly);

      store.updateGlossaryEntry(vanillaSensual.id, strangersEntry.id, { definition: suite.CustomStrangersDef });
      store.updateCampaign(vanillaSensual.id, {
        streetLifePools: [
          {
            label: suite.CustomPoolLabel,
            setting: SceneSetting.Indoors,
            lines: [suite.CustomPoolLine],
          },
        ],
      });
      const downgradeResult = store.copyWorldDefaults(vanillaSensual.id, {
        worldDefault: suite.ModernSetKey,
        worldDefaultExplicit: false,
      });
      assert.equal(downgradeResult.copied, suite.Zero);
      assert.equal(downgradeResult.updated, suite.Three - suite.One);
      assert.equal(downgradeResult.poolsCopied, suite.Zero);
      assert.equal(store.getGlossaryEntry(vanillaSensual.id, strangersEntry.id).definition, suite.CustomStrangersDef);
      assert.equal(downgradeResult.campaign.streetLifePools.length, suite.One);
      assert.equal(downgradeResult.campaign.streetLifePools[suite.Zero].label, suite.CustomPoolLabel);

      const resetIntimacyWhileUnchecked = store.resetWorldDefaultEntry(vanillaSensual.id, intimacyEntry.id);
      assert.equal(resetIntimacyWhileUnchecked.definition, modernSet.headingByKey(suite.IntimacyKey, true).text);
      const resetStrangersWhileUnchecked = store.resetWorldDefaultEntry(vanillaSensual.id, strangersEntry.id);
      assert.equal(resetStrangersWhileUnchecked.definition, modernSet.headingByKey(suite.StrangersKey, false).text);

      store.updateCampaign(vanillaSensual.id, { worldDefaultExplicit: true });
      const resetStrangersWhileChecked = store.resetWorldDefaultEntry(vanillaSensual.id, strangersEntry.id);
      assert.equal(resetStrangersWhileChecked.definition, modernSet.headingByKey(suite.StrangersKey, true).text);
      const resetDayWhileChecked = store.resetWorldDefaultEntry(vanillaSensual.id, dayEntry.id);
      assert.equal(resetDayWhileChecked.definition, modernSet.headingByKey(suite.DayKey, true).text);
      const resetEyesWhileChecked = store.resetWorldDefaultEntry(vanillaSensual.id, eyesEntry.id);
      assert.equal(resetEyesWhileChecked.definition, modernSet.headingByKey(suite.EyesKey, true).text);
    } finally {
      store.close();
    }
  });

  it('upgrades cross-set stock headings and pools on single-call and two-step switches while clearing stale ambience decks on matching pools', () => {
    const crossSet = Object.freeze({
      FantasySetKey: 'fantasy',
      FantasyPoolCount: 5,
      ExpectedUpdatedAll: 8,
      ExpectedUpdatedWithCustom: 7,
      ExpectedCopiedFantasyExplicit: 2,
      MagicKey: 'magic',
      SchoolPattern: /\bschool\b/i,
      KidsBusPattern: /\b(?:kids|school\s+bus)\b/i,
      PlaceSuburb: 'Suburb',
      LocationSuburb: 'Maple Lane',
      StaleKidsStroke: 'kids weaving past on bikes',
      StaleSchoolBusStroke: 'a school bus braking at the corner',
      FlashbackId: 'fb-suburb-1',
      FlashbackEra: 'Earlier that afternoon',
      TitleSingleCall: 'Cross-Set Single Call',
      TitleSingleCallCustom: 'Cross-Set Single Call Custom',
      TitleTwoStep: 'Cross-Set Two Step',
      TitleStaleAmbience: 'Same-Place Stale Ambience',
    });
    const defaults = new WorldDefaults();
    const fantasySet = defaults.setByKey(crossSet.FantasySetKey);
    const store = new SqliteStore(suite.MemoryDb);
    try {
      const singleCall = store.createCampaign({
        title: crossSet.TitleSingleCall,
        contentCeiling: ContentCeiling.Sensual,
        worldDefault: suite.ModernSetKey,
      });
      const singleCallResult = store.copyWorldDefaults(singleCall.id, {
        worldDefault: crossSet.FantasySetKey,
        worldDefaultExplicit: true,
      });
      assert.equal(singleCallResult.updated, crossSet.ExpectedUpdatedAll);
      assert.equal(singleCallResult.copied, crossSet.ExpectedCopiedFantasyExplicit);
      assert.equal(singleCallResult.poolsCopied, crossSet.FantasyPoolCount);
      assert.equal(WorldDefaults.poolsEqual(singleCallResult.campaign.streetLifePools, fantasySet.poolsFor(true)), true);
      const singleEntries = store.listAllGlossaryEntries(singleCall.id);
      assert.equal(singleEntries.some((entry) => entry.worldDefaultHeading === crossSet.MagicKey), true);
      assert.equal(singleEntries.some((entry) => entry.worldDefaultHeading === suite.IntimacyKey), true);
      for (const entry of singleEntries) {
        if (entry.worldDefaultHeading !== suite.IntimacyKey) {
          assert.equal(crossSet.SchoolPattern.test(entry.definition), false, entry.worldDefaultHeading);
        }
      }

      const withCustom = store.createCampaign({
        title: crossSet.TitleSingleCallCustom,
        contentCeiling: ContentCeiling.Sensual,
        worldDefault: suite.ModernSetKey,
      });
      const customTarget = store.listAllGlossaryEntries(withCustom.id)
        .find((entry) => entry.worldDefaultHeading === suite.StrangersKey);
      store.updateGlossaryEntry(withCustom.id, customTarget.id, { definition: suite.CustomStrangersDef });
      const withCustomResult = store.copyWorldDefaults(withCustom.id, {
        worldDefault: crossSet.FantasySetKey,
        worldDefaultExplicit: true,
      });
      assert.equal(withCustomResult.updated, crossSet.ExpectedUpdatedWithCustom);
      assert.equal(withCustomResult.copied, crossSet.ExpectedCopiedFantasyExplicit);
      assert.equal(store.getGlossaryEntry(withCustom.id, customTarget.id).definition, suite.CustomStrangersDef);

      const twoStep = store.createCampaign({
        title: crossSet.TitleTwoStep,
        contentCeiling: ContentCeiling.Sensual,
        worldDefault: suite.ModernSetKey,
      });
      const twoStepUpdated = store.updateCampaign(twoStep.id, {
        worldDefault: crossSet.FantasySetKey,
        worldDefaultExplicit: true,
      });
      assert.equal(WorldDefaults.poolsEqual(twoStepUpdated.streetLifePools, fantasySet.poolsFor(true)), true);
      const twoStepEntries = store.listAllGlossaryEntries(twoStep.id);
      assert.equal(twoStepEntries.some((entry) => entry.worldDefaultHeading === crossSet.MagicKey), true);
      assert.equal(twoStepEntries.some((entry) => entry.worldDefaultHeading === suite.IntimacyKey), true);
      const twoStepResult = store.copyWorldDefaults(twoStep.id);
      assert.equal(twoStepResult.poolsCopied, suite.Zero);
      assert.equal(twoStepResult.updated, suite.Zero);
      assert.equal(twoStepResult.copied, suite.Zero);
      assert.equal(WorldDefaults.poolsEqual(twoStepResult.campaign.streetLifePools, fantasySet.poolsFor(true)), true);
      for (const pool of twoStepResult.campaign.streetLifePools) {
        for (const line of pool.lines) {
          assert.equal(crossSet.KidsBusPattern.test(line), false, line);
        }
      }

      const staleAmbienceCampaign = store.createCampaign({
        title: crossSet.TitleStaleAmbience,
        contentCeiling: ContentCeiling.Sensual,
        worldDefault: suite.ModernSetKey,
        sceneState: {
          location: crossSet.LocationSuburb,
          setting: SceneSetting.Outdoors,
          placeType: crossSet.PlaceSuburb,
          dealtStreetLife: [crossSet.StaleKidsStroke, crossSet.StaleSchoolBusStroke],
          ambienceDeck: [crossSet.StaleSchoolBusStroke],
          lastTurnAmbience: [crossSet.StaleKidsStroke],
          flashback: {
            id: crossSet.FlashbackId,
            mode: FlashbackMode.Private,
            povCharacterId: null,
            povName: suite.PlayerName,
            eraLabel: crossSet.FlashbackEra,
            startedAfterSeq: suite.Zero,
            listenerIds: [],
            suspendedScene: {
              ...singleCall.sceneState,
              location: crossSet.LocationSuburb,
              setting: SceneSetting.Outdoors,
              placeType: crossSet.PlaceSuburb,
              dealtStreetLife: [crossSet.StaleKidsStroke],
              ambienceDeck: [crossSet.StaleSchoolBusStroke],
              lastTurnAmbience: [crossSet.StaleKidsStroke],
            },
            suspendedEncounterNpcs: [],
          },
        },
      });
      const upgradedAmbience = store.copyWorldDefaults(staleAmbienceCampaign.id, {
        worldDefault: suite.ModernSetKey,
        worldDefaultExplicit: true,
      });
      assert.equal(upgradedAmbience.poolsCopied, suite.ModernPoolCount);
      assert.equal(upgradedAmbience.campaign.sceneState.placeType, crossSet.PlaceSuburb);
      assert.deepEqual(upgradedAmbience.campaign.sceneState.dealtStreetLife, []);
      assert.deepEqual(upgradedAmbience.campaign.sceneState.ambienceDeck, []);
      assert.deepEqual(upgradedAmbience.campaign.sceneState.lastTurnAmbience, []);
      assert.equal(upgradedAmbience.campaign.sceneState.flashback.suspendedScene.placeType, crossSet.PlaceSuburb);
      assert.deepEqual(upgradedAmbience.campaign.sceneState.flashback.suspendedScene.dealtStreetLife, []);
      assert.deepEqual(upgradedAmbience.campaign.sceneState.flashback.suspendedScene.ambienceDeck, []);
      assert.deepEqual(upgradedAmbience.campaign.sceneState.flashback.suspendedScene.lastTurnAmbience, []);
    } finally {
      store.close();
    }
  });
});

describe('Schema Step 33, content guidance overrides, worldDirection, and updateCampaign Save sync', () => {
  it('upgrades a v32 database to v33 idempotently, adds new campaign columns, and refreshes stock scene styles while preserving custom styles', () => {
    const suite = Object.freeze({
      TempPrefix: 'worlds-v33-upgrade-',
      DbFileName: 'v32.sqlite',
      CampaignTitle: 'V32 Legacy Campaign',
      CustomTensionText: 'Custom taut tension prose authored by player.',
      DropWorldDirectionSql: 'ALTER TABLE campaigns DROP COLUMN world_direction',
      DropProseGuidanceSql: 'ALTER TABLE campaigns DROP COLUMN prose_content_guidance',
      DropDirectorGuidanceSql: 'ALTER TABLE campaigns DROP COLUMN director_content_guidance',
      SetVersion32Sql: 'PRAGMA user_version = 32',
      UpdateStyleSql: 'UPDATE campaign_scene_styles SET text = ?, customized = ? WHERE campaign_id = ? AND style = ?',
      SelectStyleSql: 'SELECT text, customized FROM campaign_scene_styles WHERE campaign_id = ? AND style = ?',
      ExpectedLatestVersion: 35,
      Step33Version: 33,
      DisabledFlag: 0,
      EnabledFlag: 1,
      FirstIndex: 0,
      EmptyText: '',
    });
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), suite.TempPrefix));
    const dbPath = path.join(tempDir, suite.DbFileName);
    try {
      const seedStore = new SqliteStore(dbPath);
      let campaignId;
      try {
        const created = seedStore.createCampaign({ title: suite.CampaignTitle });
        campaignId = created.id;
      } finally {
        seedStore.close();
      }

      const rawDb = new DatabaseSync(dbPath);
      try {
        rawDb.exec(suite.DropWorldDirectionSql);
        rawDb.exec(suite.DropProseGuidanceSql);
        rawDb.exec(suite.DropDirectorGuidanceSql);
        const updateStyle = rawDb.prepare(suite.UpdateStyleSql);
        updateStyle.run(
          SceneStyle.LegacyDefaults[SceneStyle.Explicit][suite.FirstIndex],
          suite.DisabledFlag,
          campaignId,
          SceneStyle.Explicit,
        );
        updateStyle.run(
          SceneStyle.LegacyDefaults[SceneStyle.Combat][suite.FirstIndex],
          suite.EnabledFlag,
          campaignId,
          SceneStyle.Combat,
        );
        updateStyle.run(
          suite.CustomTensionText,
          suite.EnabledFlag,
          campaignId,
          SceneStyle.Tension,
        );
        rawDb.exec(suite.SetVersion32Sql);
      } finally {
        rawDb.close();
      }

      const upgradedStore = new SqliteStore(dbPath);
      try {
        assert.equal(SchemaUpgrades.Latest, suite.ExpectedLatestVersion);
        assert.equal(readUserVersion(dbPath), suite.ExpectedLatestVersion);
        const loaded = upgradedStore.getCampaign(campaignId);
        assert.equal(loaded.worldDirection, suite.EmptyText);
        assert.equal(loaded.proseContentGuidance, null);
        assert.equal(loaded.directorContentGuidance, null);
        const styles = upgradedStore.getCampaignSceneStyles(campaignId);
        assert.equal(styles[SceneStyle.Explicit], SceneStyle.Defaults[SceneStyle.Explicit]);
        assert.equal(styles[SceneStyle.Combat], SceneStyle.Defaults[SceneStyle.Combat]);
        assert.equal(styles[SceneStyle.Tension], suite.CustomTensionText);
        assert.equal(styles[SceneStyle.Banter], SceneStyle.Defaults[SceneStyle.Banter]);
        const customizedStyles = upgradedStore.listCampaignCustomizedSceneStyles(campaignId);
        assert.deepEqual(customizedStyles, [SceneStyle.Tension]);
      } finally {
        upgradedStore.close();
      }

      const recheckDb = new DatabaseSync(dbPath);
      try {
        SchemaUpgrades.steps.find((step) => step.version === suite.Step33Version).apply(recheckDb);
        const explicitRow = recheckDb.prepare(suite.SelectStyleSql).get(campaignId, SceneStyle.Explicit);
        const combatRow = recheckDb.prepare(suite.SelectStyleSql).get(campaignId, SceneStyle.Combat);
        const tensionRow = recheckDb.prepare(suite.SelectStyleSql).get(campaignId, SceneStyle.Tension);
        assert.equal(explicitRow.text, SceneStyle.Defaults[SceneStyle.Explicit]);
        assert.equal(Number(explicitRow.customized), suite.DisabledFlag);
        assert.equal(combatRow.text, SceneStyle.Defaults[SceneStyle.Combat]);
        assert.equal(Number(combatRow.customized), suite.DisabledFlag);
        assert.equal(tensionRow.text, suite.CustomTensionText);
        assert.equal(Number(tensionRow.customized), suite.EnabledFlag);
      } finally {
        recheckDb.close();
      }

      const reopenedStore = new SqliteStore(dbPath);
      try {
        assert.equal(readUserVersion(dbPath), suite.ExpectedLatestVersion);
        assert.equal(reopenedStore.getCampaign(campaignId).worldDirection, suite.EmptyText);
      } finally {
        reopenedStore.close();
      }
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('persists, normalizes, and strictly validates worldDirection and content guidance overrides across create, update, and wizard flows', () => {
    const suite = Object.freeze({
      MemoryDb: ':memory:',
      TitleBase: 'Guidance Base Campaign',
      TitleWizard: 'Guidance Wizard Campaign',
      WorldDirectionWithTags: 'NPCs speak bluntly.\nUse <style>explicit</style> cues openly.',
      UpdatedWorldDirection: 'Late-night rain, candid strangers, and direct <direction> framing.',
      CustomProseGuidance: 'Write <narrator> prose directly without euphemism.',
      CustomDirectorGuidance: 'Stage <style>explicit</style> beats plainly in <situation>.',
      WhitespaceOnly: '   \n\t  ',
      PaddedCustomProse: '  Custom prose guidance with padding  ',
      TrimmedCustomProse: 'Custom prose guidance with padding',
      AstralLetter: '\u{10400}',
      MaxLength: 2000,
      OverflowLength: 2001,
      ControlCharValue: 'Bad\u0007control',
      NulCharValue: 'Bad\u0000nul',
      NotAStringNumber: 42,
      EmptyText: '',
    });
    const store = new SqliteStore(suite.MemoryDb);
    try {
      const defaultsCampaign = store.createCampaign({ title: suite.TitleBase });
      assert.equal(defaultsCampaign.worldDirection, suite.EmptyText);
      assert.equal(defaultsCampaign.proseContentGuidance, null);
      assert.equal(defaultsCampaign.directorContentGuidance, null);

      const exact2000Astral = suite.AstralLetter.repeat(suite.MaxLength);
      const customCreated = store.createCampaign({
        title: suite.TitleBase,
        contentCeiling: ContentCeiling.ExplicitNsfw,
        worldDirection: exact2000Astral,
        proseContentGuidance: suite.PaddedCustomProse,
        directorContentGuidance: suite.CustomDirectorGuidance,
      });
      assert.equal(customCreated.worldDirection, exact2000Astral);
      assert.equal(customCreated.proseContentGuidance, suite.TrimmedCustomProse);
      assert.equal(customCreated.directorContentGuidance, suite.CustomDirectorGuidance);

      const stockNormalized = store.createCampaign({
        title: suite.TitleBase,
        contentCeiling: ContentCeiling.ExplicitNsfw,
        worldDirection: suite.WorldDirectionWithTags,
        proseContentGuidance: ContentGuidance.defaultProseText(ContentCeiling.ExplicitNsfw),
        directorContentGuidance: suite.WhitespaceOnly,
      });
      assert.equal(stockNormalized.worldDirection, suite.WorldDirectionWithTags);
      assert.equal(stockNormalized.proseContentGuidance, null);
      assert.equal(stockNormalized.directorContentGuidance, null);

      const patchedCustom = store.updateCampaign(defaultsCampaign.id, {
        worldDirection: suite.UpdatedWorldDirection,
        proseContentGuidance: suite.CustomProseGuidance,
        directorContentGuidance: suite.CustomDirectorGuidance,
      });
      assert.equal(patchedCustom.worldDirection, suite.UpdatedWorldDirection);
      assert.equal(patchedCustom.proseContentGuidance, suite.CustomProseGuidance);
      assert.equal(patchedCustom.directorContentGuidance, suite.CustomDirectorGuidance);

      const ceilingSwappedToStock = store.updateCampaign(defaultsCampaign.id, {
        contentCeiling: ContentCeiling.ExplicitNsfw,
        proseContentGuidance: ContentGuidance.defaultProseText(ContentCeiling.ExplicitNsfw),
        directorContentGuidance: ContentGuidance.defaultDirectorText(ContentCeiling.ExplicitNsfw),
      });
      assert.equal(ceilingSwappedToStock.contentCeiling, ContentCeiling.ExplicitNsfw);
      assert.equal(ceilingSwappedToStock.proseContentGuidance, null);
      assert.equal(ceilingSwappedToStock.directorContentGuidance, null);

      store.updateCampaign(defaultsCampaign.id, {
        contentCeiling: ContentCeiling.Sensual,
        proseContentGuidance: ContentGuidance.defaultProseText(ContentCeiling.ExplicitNsfw),
      });
      const autoNormalizedOnCeilingMatch = store.updateCampaign(defaultsCampaign.id, {
        contentCeiling: ContentCeiling.ExplicitNsfw,
      });
      assert.equal(autoNormalizedOnCeilingMatch.proseContentGuidance, null);

      const clearedToNull = store.updateCampaign(customCreated.id, {
        proseContentGuidance: null,
        directorContentGuidance: null,
      });
      assert.equal(clearedToNull.proseContentGuidance, null);
      assert.equal(clearedToNull.directorContentGuidance, null);

      const wizardResult = store.createCampaignFromWizard({
        title: suite.TitleWizard,
        contentCeiling: ContentCeiling.ExplicitNsfw,
        worldDirection: suite.WorldDirectionWithTags,
        proseContentGuidance: suite.CustomProseGuidance,
        directorContentGuidance: ContentGuidance.defaultDirectorText(ContentCeiling.ExplicitNsfw),
      });
      assert.equal(wizardResult.campaign.worldDirection, suite.WorldDirectionWithTags);
      assert.equal(wizardResult.campaign.proseContentGuidance, suite.CustomProseGuidance);
      assert.equal(wizardResult.campaign.directorContentGuidance, null);

      const overflowText = suite.AstralLetter.repeat(suite.OverflowLength);
      assert.throws(
        () => store.createCampaign({ title: suite.TitleBase, worldDirection: suite.NotAStringNumber }),
        TypeError,
      );
      assert.throws(
        () => store.createCampaign({ title: suite.TitleBase, worldDirection: suite.ControlCharValue }),
        RangeError,
      );
      assert.throws(
        () => store.createCampaign({ title: suite.TitleBase, worldDirection: overflowText }),
        RangeError,
      );
      assert.throws(
        () => store.updateCampaign(defaultsCampaign.id, { proseContentGuidance: suite.NotAStringNumber }),
        TypeError,
      );
      assert.throws(
        () => store.updateCampaign(defaultsCampaign.id, { proseContentGuidance: suite.NulCharValue }),
        RangeError,
      );
      assert.throws(
        () => store.updateCampaign(defaultsCampaign.id, { proseContentGuidance: overflowText }),
        RangeError,
      );
      assert.throws(
        () => store.updateCampaign(defaultsCampaign.id, { directorContentGuidance: suite.NotAStringNumber }),
        TypeError,
      );
      assert.throws(
        () => store.updateCampaign(defaultsCampaign.id, { directorContentGuidance: suite.ControlCharValue }),
        RangeError,
      );
      assert.throws(
        () => store.updateCampaign(defaultsCampaign.id, { directorContentGuidance: overflowText }),
        RangeError,
      );
    } finally {
      store.close();
    }
  });

  it('syncs world-default glossary, stock pools, and clears ambience decks in updateCampaign even when matching-label streetLifePools are supplied', () => {
    const suite = Object.freeze({
      MemoryDb: ':memory:',
      TitleExplicitPools: 'Save Sync Explicit Pools',
      TitleCustomPools: 'Save Sync Custom Pools',
      ModernSetKey: 'modern_day',
      LocationSuburb: 'Maple Street',
      PlaceSuburb: 'Suburb',
      StaleVanillaStroke: 'Kids ride bikes down the sidewalk',
      StaleBusStroke: 'A yellow school bus rumbles past',
      CustomPoolLabel: 'Custom Alley',
      CustomPoolLine: 'Neon flickers over wet cobblestones.',
      StrangersKey: 'strangers',
      EyesKey: 'eyes',
      DayKey: 'day',
      IntimacyKey: 'intimacy',
      CustomStrangersDef: 'Strangers keep to themselves in this district.',
      FlashbackId: 'fb-save-sync',
      FlashbackEra: 'Last spring',
      PlayerName: 'Avery',
      MorningLabel: 'Morning',
      Zero: 0,
      One: 1,
    });
    const store = new SqliteStore(suite.MemoryDb);
    try {
      const defaults = new WorldDefaults();
      const modernSet = defaults.setByKey(suite.ModernSetKey);
      const explicitPools = modernSet.poolsFor(true);

      const campaign = store.createCampaign({
        title: suite.TitleExplicitPools,
        contentCeiling: ContentCeiling.ExplicitNsfw,
        worldDefault: suite.ModernSetKey,
        worldDefaultExplicit: false,
        sceneState: {
          location: suite.LocationSuburb,
          setting: SceneSetting.Outdoors,
          placeType: suite.PlaceSuburb,
          dealtStreetLife: [suite.StaleVanillaStroke, suite.StaleBusStroke],
          ambienceDeck: [suite.StaleBusStroke],
          lastTurnAmbience: [suite.StaleVanillaStroke],
          flashback: {
            id: suite.FlashbackId,
            mode: FlashbackMode.Private,
            povCharacterId: null,
            povName: suite.PlayerName,
            eraLabel: suite.FlashbackEra,
            startedAfterSeq: suite.Zero,
            listenerIds: [],
            suspendedScene: {
              sceneNumber: suite.One,
              day: suite.One,
              timeLabel: suite.MorningLabel,
              slotMinutes: suite.Zero,
              dayOfWeek: null,
              location: suite.LocationSuburb,
              sceneType: SceneType.Public,
              busyLevel: null,
              setting: SceneSetting.Outdoors,
              placeType: suite.PlaceSuburb,
              dealtStreetLife: [suite.StaleVanillaStroke],
              ambienceDeck: [suite.StaleBusStroke],
              lastTurnAmbience: [suite.StaleVanillaStroke],
              facts: [],
              presentIds: [],
              remoteIds: [],
              offscreenNotes: {},
              activeWalkOns: [],
              style: SceneStyle.None,
              pinnedStyle: null,
            },
            suspendedEncounterNpcs: [],
          },
        },
      });
      const strangersEntry = store.listAllGlossaryEntries(campaign.id)
        .find((entry) => entry.worldDefaultHeading === suite.StrangersKey);
      store.updateGlossaryEntry(campaign.id, strangersEntry.id, { definition: suite.CustomStrangersDef });

      const updated = store.updateCampaign(campaign.id, {
        worldDefaultExplicit: true,
        streetLifePools: explicitPools.map((pool) => ({
          label: pool.label,
          setting: pool.setting,
          lines: [...pool.lines],
        })),
      });
      assert.equal(updated.worldDefaultExplicit, true);
      assert.equal(updated.sceneState.placeType, suite.PlaceSuburb);
      assert.deepEqual(updated.sceneState.dealtStreetLife, []);
      assert.deepEqual(updated.sceneState.ambienceDeck, []);
      assert.deepEqual(updated.sceneState.lastTurnAmbience, []);
      assert.equal(updated.sceneState.flashback.suspendedScene.placeType, suite.PlaceSuburb);
      assert.deepEqual(updated.sceneState.flashback.suspendedScene.dealtStreetLife, []);
      assert.deepEqual(updated.sceneState.flashback.suspendedScene.ambienceDeck, []);
      assert.deepEqual(updated.sceneState.flashback.suspendedScene.lastTurnAmbience, []);

      const glossaryAfter = store.listAllGlossaryEntries(campaign.id);
      assert.equal(glossaryAfter.some((entry) => entry.worldDefaultHeading === suite.IntimacyKey), true);
      assert.equal(store.getGlossaryEntry(campaign.id, strangersEntry.id).definition, suite.CustomStrangersDef);
      const eyesEntry = glossaryAfter.find((entry) => entry.worldDefaultHeading === suite.EyesKey);
      const dayEntry = glossaryAfter.find((entry) => entry.worldDefaultHeading === suite.DayKey);
      assert.equal(eyesEntry.definition, modernSet.headingByKey(suite.EyesKey, true).text);
      assert.equal(dayEntry.definition, modernSet.headingByKey(suite.DayKey, true).text);

      const customPoolCampaign = store.createCampaign({
        title: suite.TitleCustomPools,
        contentCeiling: ContentCeiling.ExplicitNsfw,
        worldDefault: suite.ModernSetKey,
        worldDefaultExplicit: false,
        streetLifePools: [
          {
            label: suite.CustomPoolLabel,
            setting: SceneSetting.Outdoors,
            lines: [suite.CustomPoolLine],
          },
        ],
      });
      const customPoolsUpdated = store.updateCampaign(customPoolCampaign.id, {
        worldDefaultExplicit: true,
      });
      assert.equal(customPoolsUpdated.streetLifePools.length, suite.One);
      assert.equal(customPoolsUpdated.streetLifePools[suite.Zero].label, suite.CustomPoolLabel);
      assert.equal(
        store.listAllGlossaryEntries(customPoolCampaign.id).some((entry) => entry.worldDefaultHeading === suite.IntimacyKey),
        true,
      );
    } finally {
      store.close();
    }
  });
});

describe('Schema Step 34 explicit craft rules X2 and X3 migration', () => {
  it('upgrades v33 campaigns idempotently, preserves customized X1/X2, avoids custom position collisions, and leaves bare campaigns untouched', () => {
    const suite = Object.freeze({
      TempPrefix: 'worlds-v34-upgrade-',
      DbFileName: 'v33.sqlite',
      StandardTitle: 'Standard V33 Campaign',
      CustomPosTitle: 'Custom Positions V33 Campaign',
      ExistingX2Title: 'Existing Customized X2 Campaign',
      BareTitle: 'Bare Zero-Rule Campaign',
      RuleX1: 'X1',
      RuleX2: 'X2',
      RuleX3: 'X3',
      CustomX1Text: 'Custom X1 transition rule authored by operator.',
      CustomX2Text: 'Custom X2 intimate pacing rule authored by operator.',
      CustomRuleIds: Object.freeze(['U1', 'U2', 'U3']),
      CustomRuleTitle: 'Custom Rule',
      CustomRuleText: 'Operator custom rule text.',
      CustomRuleStagesJson: '["narrator"]',
      CustomStartPosition: 58,
      ExpectedStandardCount: 69,
      ExpectedStandardX2Pos: 58,
      ExpectedStandardX3Pos: 59,
      ExpectedCustomTotalCount: 72,
      ExpectedCustomX2Pos: 61,
      ExpectedCustomX3Pos: 62,
      ExpectedZeroCount: 0,
      StepThirtyFourVersion: 34,
      ExpectedLatestVersion: 35,
      SetVersion33Sql: 'PRAGMA user_version = 33',
      DeleteAddedRulesSql:
        "DELETE FROM campaign_rules WHERE campaign_id = ? AND rule_id IN ('X2', 'X3', 'A1', 'A2', 'A3', 'P1', 'P2', 'K3', 'K4', 'V2', 'I3', 'I4')",
      DeleteX3OnlySql:
        "DELETE FROM campaign_rules WHERE campaign_id = ? AND rule_id IN ('X3', 'A1', 'A2', 'A3', 'P1', 'P2', 'K3', 'K4', 'V2', 'I3', 'I4')",
      DeleteAllRulesSql: 'DELETE FROM campaign_rules WHERE campaign_id = ?',
      UpdateRuleTextSql: 'UPDATE campaign_rules SET text = ?, text_customized = 1 WHERE campaign_id = ? AND rule_id = ?',
      InsertCustomRuleSql: `INSERT INTO campaign_rules (
        id, campaign_id, rule_id, title, stages_json, style, text, enabled,
        text_customized, position, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, NULL, ?, 1, 1, ?, ?, ?)`,
      SelectRulesSql: 'SELECT rule_id, text, enabled, text_customized, position FROM campaign_rules WHERE campaign_id = ? ORDER BY position ASC',
      Timestamp: '2026-12-29T00:00:00.000Z',
      EnabledFlag: 1,
      DisabledFlag: 0,
    });
    const defaults = new RuleDefaults();
    const expectedX2 = defaults.byId(suite.RuleX2);
    const expectedX3 = defaults.byId(suite.RuleX3);
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), suite.TempPrefix));
    const dbPath = path.join(tempDir, suite.DbFileName);
    try {
      const seedStore = new SqliteStore(dbPath);
      let standardId;
      let customPosId;
      let existingX2Id;
      let bareId;
      try {
        standardId = seedStore.createCampaign({ title: suite.StandardTitle }).id;
        customPosId = seedStore.createCampaign({ title: suite.CustomPosTitle }).id;
        existingX2Id = seedStore.createCampaign({ title: suite.ExistingX2Title }).id;
        bareId = seedStore.createCampaign({ title: suite.BareTitle }).id;
      } finally {
        seedStore.close();
      }

      const rawDb = new DatabaseSync(dbPath);
      try {
        const deleteAddedStmt = rawDb.prepare(suite.DeleteAddedRulesSql);
        const deleteX3Stmt = rawDb.prepare(suite.DeleteX3OnlySql);
        const deleteAllStmt = rawDb.prepare(suite.DeleteAllRulesSql);
        const updateRuleStmt = rawDb.prepare(suite.UpdateRuleTextSql);
        const insertCustomStmt = rawDb.prepare(suite.InsertCustomRuleSql);

        deleteAddedStmt.run(standardId);
        updateRuleStmt.run(suite.CustomX1Text, standardId, suite.RuleX1);

        deleteAddedStmt.run(customPosId);
        for (let index = suite.ExpectedZeroCount; index < suite.CustomRuleIds.length; index += suite.EnabledFlag) {
          const customRuleId = suite.CustomRuleIds[index];
          insertCustomStmt.run(
            `${customPosId}-${customRuleId}`,
            customPosId,
            customRuleId,
            suite.CustomRuleTitle,
            suite.CustomRuleStagesJson,
            suite.CustomRuleText,
            suite.CustomStartPosition + index,
            suite.Timestamp,
            suite.Timestamp,
          );
        }

        deleteX3Stmt.run(existingX2Id);
        updateRuleStmt.run(suite.CustomX2Text, existingX2Id, suite.RuleX2);

        deleteAllStmt.run(bareId);

        rawDb.exec(suite.SetVersion33Sql);
      } finally {
        rawDb.close();
      }

      const upgradedStore = new SqliteStore(dbPath);
      try {
        assert.equal(SchemaUpgrades.Latest, suite.ExpectedLatestVersion);
        assert.equal(readUserVersion(dbPath), suite.ExpectedLatestVersion);

        const standardRules = upgradedStore.listCampaignRules(standardId);
        assert.equal(standardRules.length, suite.ExpectedStandardCount);
        const standardX1 = standardRules.find((rule) => rule.ruleId === suite.RuleX1);
        const standardX2 = standardRules.find((rule) => rule.ruleId === suite.RuleX2);
        const standardX3 = standardRules.find((rule) => rule.ruleId === suite.RuleX3);
        assert.equal(standardX1.text, suite.CustomX1Text);
        assert.equal(standardX1.textCustomized, true);
        assert.equal(standardX2.position, suite.ExpectedStandardX2Pos);
        assert.equal(standardX2.text, expectedX2.text);
        assert.equal(standardX2.enabled, true);
        assert.equal(standardX2.textCustomized, false);
        assert.equal(standardX3.position, suite.ExpectedStandardX3Pos);
        assert.equal(standardX3.text, expectedX3.text);
        assert.equal(standardX3.enabled, true);
        assert.equal(standardX3.textCustomized, false);

        const customPosRules = upgradedStore.listCampaignRules(customPosId);
        assert.equal(customPosRules.length, suite.ExpectedCustomTotalCount);
        assert.equal(customPosRules.find((rule) => rule.ruleId === suite.RuleX2).position, suite.ExpectedCustomX2Pos);
        assert.equal(customPosRules.find((rule) => rule.ruleId === suite.RuleX3).position, suite.ExpectedCustomX3Pos);

        const existingX2Rules = upgradedStore.listCampaignRules(existingX2Id);
        assert.equal(existingX2Rules.length, suite.ExpectedStandardCount);
        const preservedX2 = existingX2Rules.find((rule) => rule.ruleId === suite.RuleX2);
        const addedX3 = existingX2Rules.find((rule) => rule.ruleId === suite.RuleX3);
        assert.equal(preservedX2.text, suite.CustomX2Text);
        assert.equal(preservedX2.textCustomized, true);
        assert.equal(addedX3.text, expectedX3.text);
        assert.equal(addedX3.position, suite.ExpectedStandardX3Pos);
        assert.equal(addedX3.textCustomized, false);

        assert.equal(upgradedStore.listCampaignRules(bareId).length, suite.ExpectedZeroCount);
      } finally {
        upgradedStore.close();
      }

      const recheckDb = new DatabaseSync(dbPath);
      try {
        SchemaUpgrades.steps.find((step) => step.version === suite.StepThirtyFourVersion).apply(recheckDb);
        const standardRows = recheckDb.prepare(suite.SelectRulesSql).all(standardId);
        assert.equal(standardRows.length, suite.ExpectedStandardCount);
        const recheckX2 = standardRows.find((row) => row.rule_id === suite.RuleX2);
        const recheckX3 = standardRows.find((row) => row.rule_id === suite.RuleX3);
        assert.equal(recheckX2.position, suite.ExpectedStandardX2Pos);
        assert.equal(Number(recheckX2.enabled), suite.EnabledFlag);
        assert.equal(Number(recheckX2.text_customized), suite.DisabledFlag);
        assert.equal(recheckX3.position, suite.ExpectedStandardX3Pos);
        assert.equal(Number(recheckX3.enabled), suite.EnabledFlag);
        assert.equal(Number(recheckX3.text_customized), suite.DisabledFlag);

        const customPosRows = recheckDb.prepare(suite.SelectRulesSql).all(customPosId);
        assert.equal(customPosRows.length, suite.ExpectedCustomTotalCount);
        assert.equal(customPosRows.find((row) => row.rule_id === suite.RuleX2).position, suite.ExpectedCustomX2Pos);
        assert.equal(customPosRows.find((row) => row.rule_id === suite.RuleX3).position, suite.ExpectedCustomX3Pos);

        const bareRows = recheckDb.prepare(suite.SelectRulesSql).all(bareId);
        assert.equal(bareRows.length, suite.ExpectedZeroCount);
      } finally {
        recheckDb.close();
      }
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('seeds X2 and X3 on createCampaign and createCampaignFromWizard and restores stock textCustomized via updateCampaign', () => {
    const suite = Object.freeze({
      MemoryDb: ':memory:',
      Title: 'Fresh Explicit Rules Campaign',
      WizardTitle: 'Wizard Explicit Rules Campaign',
      RuleX2: 'X2',
      RuleX3: 'X3',
      EditedX2Text: 'Temporary operator edit to X2.',
      ExpectedCount: 69,
      ExpectedX2Pos: 58,
      ExpectedX3Pos: 59,
    });
    const defaults = new RuleDefaults();
    const store = new SqliteStore(suite.MemoryDb);
    try {
      const campaign = store.createCampaign({ title: suite.Title });
      const createdRules = store.listCampaignRules(campaign.id);
      assert.equal(createdRules.length, suite.ExpectedCount);
      const createdX2 = createdRules.find((rule) => rule.ruleId === suite.RuleX2);
      const createdX3 = createdRules.find((rule) => rule.ruleId === suite.RuleX3);
      assert.equal(createdX2.position, suite.ExpectedX2Pos);
      assert.equal(createdX2.text, defaults.byId(suite.RuleX2).text);
      assert.equal(createdX2.enabled, true);
      assert.equal(createdX3.position, suite.ExpectedX3Pos);
      assert.equal(createdX3.text, defaults.byId(suite.RuleX3).text);
      assert.equal(createdX3.enabled, true);

      store.updateCampaign(campaign.id, {
        rules: [{ ruleId: suite.RuleX2, text: suite.EditedX2Text, enabled: false }],
      });
      const editedX2 = store.listCampaignRules(campaign.id).find((rule) => rule.ruleId === suite.RuleX2);
      assert.equal(editedX2.text, suite.EditedX2Text);
      assert.equal(editedX2.enabled, false);
      assert.equal(editedX2.textCustomized, true);

      store.updateCampaign(campaign.id, {
        rules: [{ ruleId: suite.RuleX2, text: defaults.byId(suite.RuleX2).text, enabled: true }],
      });
      const restoredX2 = store.listCampaignRules(campaign.id).find((rule) => rule.ruleId === suite.RuleX2);
      assert.equal(restoredX2.text, defaults.byId(suite.RuleX2).text);
      assert.equal(restoredX2.enabled, true);
      assert.equal(restoredX2.textCustomized, false);

      const wizardResult = store.createCampaignFromWizard({ title: suite.WizardTitle });
      const wizardRules = store.listCampaignRules(wizardResult.campaign.id);
      assert.equal(wizardRules.length, suite.ExpectedCount);
      const wizardX2 = wizardRules.find((rule) => rule.ruleId === suite.RuleX2);
      const wizardX3 = wizardRules.find((rule) => rule.ruleId === suite.RuleX3);
      assert.equal(wizardX2.position, suite.ExpectedX2Pos);
      assert.equal(wizardX2.enabled, true);
      assert.equal(wizardX3.position, suite.ExpectedX3Pos);
      assert.equal(wizardX3.enabled, true);
    } finally {
      store.close();
    }
  });
});

describe('RP #43 Task 1: Prose dial enums, SceneStyleProfile, ProseDials, persistence & Schema Step 35', () => {
  it('freezes and validates ProseDensity, VocabularyRegister, ShowTell, and PovTightness enums', () => {
    const suite = Object.freeze({
      UnknownValue: 'unknown_enum_val',
      NotAString: 12,
      DensityLabels: Object.freeze({
        [ProseDensity.Unset]: 'Default (unset)',
        [ProseDensity.Sparse]: 'Sparse (lean)',
        [ProseDensity.Balanced]: 'Balanced',
        [ProseDensity.Dense]: 'Dense (atmospheric)',
      }),
      RegisterLabels: Object.freeze({
        [VocabularyRegister.Unset]: 'Default (unset)',
        [VocabularyRegister.Plain]: 'Plain (modern everyday)',
        [VocabularyRegister.Conversational]: 'Conversational',
        [VocabularyRegister.Hardboiled]: 'Hardboiled (punchy)',
        [VocabularyRegister.Literary]: 'Literary',
        [VocabularyRegister.Ornate]: 'Ornate (high fantasy)',
      }),
      ShowTellLabels: Object.freeze({
        [ShowTell.Unset]: 'Default (unset)',
        [ShowTell.StrictShow]: 'Strict show (action & dialogue)',
        [ShowTell.Balanced]: 'Balanced',
        [ShowTell.DirectTell]: 'Direct tell (brisk summary ok)',
      }),
      PovLabels: Object.freeze({
        [PovTightness.Unset]: 'Default (unset)',
        [PovTightness.Tight]: 'Tight limited (observable only)',
        [PovTightness.Balanced]: 'Balanced',
        [PovTightness.Loose]: 'Loose omniscient (brief glances)',
      }),
      InheritLabel: 'Inherit campaign',
    });

    assert.equal(Object.isFrozen(ProseDensity), true);
    assert.equal(Object.isFrozen(VocabularyRegister), true);
    assert.equal(Object.isFrozen(ShowTell), true);
    assert.equal(Object.isFrozen(PovTightness), true);

    for (const value of ProseDensity.AllValues) {
      assert.equal(ProseDensity.isValid(value), true);
      assert.equal(ProseDensity.label(value), suite.DensityLabels[value]);
    }
    assert.equal(ProseDensity.isValid(suite.UnknownValue), false);
    assert.equal(ProseDensity.isValid(suite.NotAString), false);
    assert.throws(() => ProseDensity.label(suite.UnknownValue), RangeError);
    assert.equal(ProseDensity.isValidOverride(ProseDensity.Inherit), true);
    assert.equal(ProseDensity.isValidOverride(ProseDensity.Unset), false);
    assert.equal(ProseDensity.overrideLabel(ProseDensity.Inherit), suite.InheritLabel);
    assert.equal(ProseDensity.overrideLabel(ProseDensity.Sparse), suite.DensityLabels[ProseDensity.Sparse]);
    assert.throws(() => ProseDensity.overrideLabel(ProseDensity.Unset), RangeError);
    assert.throws(() => ProseDensity.overrideLabel(suite.UnknownValue), RangeError);

    for (const value of VocabularyRegister.AllValues) {
      assert.equal(VocabularyRegister.isValid(value), true);
      assert.equal(VocabularyRegister.label(value), suite.RegisterLabels[value]);
    }
    assert.equal(VocabularyRegister.isValid(suite.UnknownValue), false);
    assert.throws(() => VocabularyRegister.label(suite.UnknownValue), RangeError);

    for (const value of ShowTell.AllValues) {
      assert.equal(ShowTell.isValid(value), true);
      assert.equal(ShowTell.label(value), suite.ShowTellLabels[value]);
    }
    assert.equal(ShowTell.isValidOverride(ShowTell.Inherit), true);
    assert.equal(ShowTell.isValidOverride(ShowTell.Unset), false);
    assert.equal(ShowTell.overrideLabel(ShowTell.Inherit), suite.InheritLabel);
    assert.equal(ShowTell.overrideLabel(ShowTell.StrictShow), suite.ShowTellLabels[ShowTell.StrictShow]);
    assert.throws(() => ShowTell.overrideLabel(ShowTell.Unset), RangeError);
    assert.throws(() => ShowTell.overrideLabel(suite.UnknownValue), RangeError);

    for (const value of PovTightness.AllValues) {
      assert.equal(PovTightness.isValid(value), true);
      assert.equal(PovTightness.label(value), suite.PovLabels[value]);
    }
    assert.equal(PovTightness.isValid(suite.UnknownValue), false);
    assert.throws(() => PovTightness.label(suite.UnknownValue), RangeError);
  });

  it('validates SceneStyleProfile strictly including Reflect.ownKeys symbol rejection and control chars', () => {
    const suite = Object.freeze({
      EmptyText: '',
      CustomText: 'Custom normal style with\nmultiline support.',
      CustomSample: 'Lantern light slid down the rail.',
      NullByteText: 'Bad\u0000text',
      LoneSurrogate: 'Bad\uD800surrogate',
      OverLimitCount: 2001,
      FillChar: 'a',
      UnknownStyle: 'opera',
      UnknownKey: 'extraField',
      SymbolName: 'profileSym',
      NotAString: 42,
      NotAnObject: 'raw-string',
      CustomizedOne: 1,
      CustomizedZero: 0,
    });

    const defaultNone = SceneStyleProfile.defaultProfile(SceneStyle.None);
    assert.equal(Object.isFrozen(defaultNone), true);
    assert.equal(defaultNone.text, SceneStyle.Defaults[SceneStyle.None]);
    assert.equal(defaultNone.proseDensity, ProseDensity.Inherit);
    assert.equal(defaultNone.showTell, ShowTell.Inherit);
    assert.equal(defaultNone.proseSample, suite.EmptyText);
    assert.equal(SceneStyleProfile.isDefaultProfile(SceneStyle.None, defaultNone), true);

    const emptyTextProfile = SceneStyleProfile.fromText(SceneStyle.Explicit, suite.EmptyText);
    assert.equal(emptyTextProfile.text, suite.EmptyText);
    assert.equal(SceneStyleProfile.isDefaultProfile(SceneStyle.Explicit, emptyTextProfile), false);

    const validated = SceneStyleProfile.validate(SceneStyle.Combat, {
      text: suite.CustomText,
      proseDensity: ProseDensity.Sparse,
      showTell: ShowTell.StrictShow,
      proseSample: suite.CustomSample,
    });
    assert.equal(validated.text, suite.CustomText);
    assert.equal(validated.proseDensity, ProseDensity.Sparse);
    assert.equal(validated.showTell, ShowTell.StrictShow);
    assert.equal(validated.proseSample, suite.CustomSample);

    assert.equal(
      SceneStyleProfile.isCustomizedRow({
        customized: suite.CustomizedZero,
        prose_density: ProseDensity.Inherit,
        show_tell: ShowTell.Inherit,
        prose_sample: suite.EmptyText,
      }),
      false,
    );
    assert.equal(
      SceneStyleProfile.isCustomizedRow({
        customized: suite.CustomizedZero,
        prose_density: ProseDensity.Dense,
        show_tell: ShowTell.Inherit,
        prose_sample: suite.EmptyText,
      }),
      true,
    );
    assert.equal(
      SceneStyleProfile.isCustomizedRow({
        customized: suite.CustomizedZero,
        prose_density: ProseDensity.Inherit,
        show_tell: ShowTell.Inherit,
        prose_sample: suite.CustomSample,
      }),
      true,
    );
    assert.equal(
      SceneStyleProfile.isCustomizedRow({
        customized: suite.CustomizedOne,
        prose_density: ProseDensity.Inherit,
        show_tell: ShowTell.Inherit,
        prose_sample: suite.EmptyText,
      }),
      true,
    );

    const symbolKey = Symbol(suite.SymbolName);
    assert.throws(() => SceneStyleProfile.defaultProfile(suite.UnknownStyle), RangeError);
    assert.throws(() => SceneStyleProfile.fromText(SceneStyle.None, suite.NotAString), TypeError);
    assert.throws(() => SceneStyleProfile.fromText(SceneStyle.None, suite.NullByteText), RangeError);
    assert.throws(() => SceneStyleProfile.fromText(SceneStyle.None, suite.LoneSurrogate), RangeError);
    assert.throws(
      () => SceneStyleProfile.fromText(SceneStyle.None, suite.FillChar.repeat(suite.OverLimitCount)),
      RangeError,
    );
    assert.throws(() => SceneStyleProfile.validate(SceneStyle.None, suite.NotAnObject), TypeError);
    assert.throws(() => SceneStyleProfile.validate(SceneStyle.None, { [suite.UnknownKey]: suite.CustomText }), TypeError);
    assert.throws(() => SceneStyleProfile.validate(SceneStyle.None, { [symbolKey]: suite.CustomText }), TypeError);
    assert.throws(
      () => SceneStyleProfile.validate(SceneStyle.None, { proseDensity: ProseDensity.Unset }),
      RangeError,
    );
    assert.throws(
      () => SceneStyleProfile.validate(SceneStyle.None, { showTell: ShowTell.Unset }),
      RangeError,
    );
  });

  it('validates ProseDials, normalizes avoidWords, and resolves effective descriptors with nonExplicitRetry safety', () => {
    const suite = Object.freeze({
      StyleAnchor: 'Ursula K. Le Guin',
      GenreFlavor: 'Quiet maritime realism',
      SessionFocus: 'Negotiate harbor passage before dawn',
      RawAvoidWords: 'suddenly,  SUDDENLY;\napparently\t smirk, suddenly',
      ExpectedAvoidWords: 'suddenly, apparently, smirk',
      CampaignSample: 'Campaign voice sample line.',
      SceneSample: 'Scene combat sample line.',
      EmptyText: '',
      Zero: 0,
      One: 1,
      TwentyOne: 21,
      WordPrefix: 'word',
      CommaSep: ', ',
      LongTermLen: 41,
      FillChar: 'x',
      AngleBracket: 'bad <tag>',
      NullControl: 'bad\u0000word',
      LineSepChar: 'bad\u2028line',
      LoneSurrogate: 'bad\uD800pair',
      UnknownKey: 'extraDial',
      UnknownStage: 'director',
      SymbolName: 'dialSym',
      ExpectedStyleAnchorLine: 'Style anchor: Match the cadence, sentence rhythm, and aesthetic voice of Ursula K. Le Guin.',
      ExpectedGenreLine: 'Genre flavor: Quiet maritime realism',
      ExpectedSessionLine: 'Session focus: Negotiate harbor passage before dawn',
      ExpectedAvoidLine: 'Avoid stale words: suddenly, apparently, smirk (choose fresher, concrete alternatives).',
    });

    const unsetResult = ProseDials.resolveEffective({
      campaign: {},
      sceneProfile: SceneStyleProfile.defaultProfile(SceneStyle.None),
      stage: ProseDials.Settings.StageNarrator,
      nonExplicitRetry: false,
    });
    assert.deepEqual(unsetResult.dialLines, []);
    assert.equal(unsetResult.proseSample, suite.EmptyText);

    assert.equal(ProseDials.normalizeAvoidWords(suite.RawAvoidWords), suite.ExpectedAvoidWords);

    const tooManyTerms = [];
    for (let index = suite.Zero; index < suite.TwentyOne; index += suite.One) {
      tooManyTerms.push(`${suite.WordPrefix}${index}`);
    }
    assert.throws(() => ProseDials.normalizeAvoidWords(tooManyTerms.join(suite.CommaSep)), RangeError);
    assert.throws(() => ProseDials.normalizeAvoidWords(suite.FillChar.repeat(suite.LongTermLen)), RangeError);
    assert.throws(() => ProseDials.normalizeAvoidWords(suite.AngleBracket), RangeError);
    assert.throws(() => ProseDials.normalizeAvoidWords(suite.NullControl), RangeError);
    assert.throws(() => ProseDials.normalizeAvoidWords(suite.LineSepChar), RangeError);
    assert.throws(() => ProseDials.normalizeAvoidWords(suite.LoneSurrogate), RangeError);

    const campaign = {
      styleAnchor: suite.StyleAnchor,
      proseDensity: ProseDensity.Dense,
      vocabularyRegister: VocabularyRegister.Literary,
      showTell: ShowTell.DirectTell,
      povTightness: PovTightness.Tight,
      genreFlavor: suite.GenreFlavor,
      avoidWords: suite.RawAvoidWords,
      sessionFocus: suite.SessionFocus,
      proseSample: suite.CampaignSample,
    };
    const overridingProfile = SceneStyleProfile.validate(SceneStyle.Combat, {
      proseDensity: ProseDensity.Sparse,
      showTell: ShowTell.StrictShow,
      proseSample: suite.SceneSample,
    });

    const narratorEffective = ProseDials.resolveEffective({
      campaign,
      sceneProfile: overridingProfile,
      stage: ProseDials.Settings.StageNarrator,
      nonExplicitRetry: false,
    });
    assert.deepEqual(narratorEffective.dialLines, [
      suite.ExpectedStyleAnchorLine,
      ProseDials.Settings.Descriptors.ProseDensity[ProseDensity.Sparse],
      ProseDials.Settings.Descriptors.VocabularyRegister[VocabularyRegister.Literary],
      ProseDials.Settings.Descriptors.ShowTell[ShowTell.StrictShow],
      ProseDials.Settings.Descriptors.PovTightnessNarrator[PovTightness.Tight],
      suite.ExpectedGenreLine,
      suite.ExpectedSessionLine,
      suite.ExpectedAvoidLine,
    ]);
    assert.equal(narratorEffective.proseSample, suite.SceneSample);

    const characterInherited = ProseDials.resolveEffective({
      campaign,
      sceneProfile: SceneStyleProfile.defaultProfile(SceneStyle.None),
      stage: ProseDials.Settings.StageCharacter,
      nonExplicitRetry: false,
    });
    assert.equal(
      characterInherited.dialLines.includes(ProseDials.Settings.Descriptors.ProseDensity[ProseDensity.Dense]),
      true,
    );
    assert.equal(
      characterInherited.dialLines.includes(ProseDials.Settings.Descriptors.ShowTell[ShowTell.DirectTell]),
      true,
    );
    assert.equal(
      characterInherited.dialLines.includes(ProseDials.Settings.Descriptors.PovTightnessCharacter[PovTightness.Tight]),
      true,
    );
    assert.equal(characterInherited.proseSample, suite.CampaignSample);

    const retryEffective = ProseDials.resolveEffective({
      campaign,
      sceneProfile: overridingProfile,
      stage: ProseDials.Settings.StageNarrator,
      nonExplicitRetry: true,
    });
    assert.equal(retryEffective.proseSample, suite.EmptyText);

    const sym = Symbol(suite.SymbolName);
    assert.throws(() => ProseDials.validateCampaignDials({ [suite.UnknownKey]: suite.StyleAnchor }), TypeError);
    assert.throws(() => ProseDials.validateCampaignDials({ [sym]: suite.StyleAnchor }), TypeError);
    assert.throws(
      () => ProseDials.resolveEffective({
        campaign,
        sceneProfile: overridingProfile,
        stage: ProseDials.Settings.StageNarrator,
        nonExplicitRetry: false,
        [suite.UnknownKey]: true,
      }),
      TypeError,
    );
    assert.throws(
      () => ProseDials.resolveEffective({
        campaign,
        sceneProfile: overridingProfile,
        stage: ProseDials.Settings.StageNarrator,
        nonExplicitRetry: false,
        [sym]: true,
      }),
      TypeError,
    );
    assert.throws(
      () => ProseDials.resolveEffective({
        campaign,
        sceneProfile: overridingProfile,
        stage: suite.UnknownStage,
        nonExplicitRetry: false,
      }),
      RangeError,
    );
  });

  it('persists campaign prose dials, unified settings/campaign sceneStyleProfiles, preserves overrides on legacy writes, and enforces mutual exclusion and symbol checks', () => {
    const suite = Object.freeze({
      MemoryDb: ':memory:',
      Title: 'Prose Dials Campaign',
      WizardTitle: 'Wizard Dials Campaign',
      StyleAnchor: 'Raymond Chandler',
      GenreFlavor: 'Rain-soaked noir detective',
      RawAvoidWords: 'suddenly, Suddenly;\napparently',
      NormalizedAvoidWords: 'suddenly, apparently',
      SessionFocus: 'Find the missing manifest before midnight',
      UpdatedSessionFocus: 'Confront the harbormaster',
      CustomNormalText: 'Custom normal everyday prose sheet.',
      CustomCombatText: 'Custom sharp combat prose sheet.',
      CustomCombatSample: 'Steel rang against the lantern post.',
      UpdatedCombatText: 'Updated combat text via legacy sceneStyles.',
      BadControlText: 'Bad\u0000style',
      SymbolName: 'storeSym',
      One: 1,
    });

    const store = new SqliteStore(suite.MemoryDb);
    try {
      const symbolKey = Symbol(suite.SymbolName);
      assert.throws(() => store.updateSettings({ [symbolKey]: true }), TypeError);
      assert.throws(() => store.updateSettings({ sceneStyles: { [symbolKey]: suite.CustomCombatText } }), TypeError);
      assert.throws(
        () => store.updateSettings({ sceneStyleProfiles: { [symbolKey]: { text: suite.CustomCombatText } } }),
        TypeError,
      );
      assert.throws(
        () => store.updateSettings({
          sceneStyles: { [SceneStyle.Combat]: suite.CustomCombatText },
          sceneStyleProfiles: { [SceneStyle.Combat]: { text: suite.CustomCombatText } },
        }),
        RangeError,
      );
      assert.throws(
        () => store.updateSettings({ sceneStyles: { [SceneStyle.Combat]: suite.BadControlText } }),
        RangeError,
      );

      const seqBeforeNoOp = store.getLocalChangeSeq();
      store.updateSettings({ sceneStyles: { [SceneStyle.Combat]: SceneStyle.Defaults[SceneStyle.Combat] } });
      assert.equal(store.getLocalChangeSeq(), seqBeforeNoOp);
      store.updateSettings({
        sceneStyleProfiles: { [SceneStyle.Combat]: SceneStyleProfile.defaultProfile(SceneStyle.Combat) },
      });
      assert.equal(store.getLocalChangeSeq(), seqBeforeNoOp);

      const afterProfileSave = store.updateSettings({
        sceneStyleProfiles: {
          [SceneStyle.None]: { text: suite.CustomNormalText },
          [SceneStyle.Combat]: {
            text: suite.CustomCombatText,
            proseDensity: ProseDensity.Sparse,
            showTell: ShowTell.StrictShow,
            proseSample: suite.CustomCombatSample,
          },
        },
      });
      assert.equal(store.getLocalChangeSeq(), seqBeforeNoOp + suite.One);
      assert.equal(afterProfileSave.sceneStyles[SceneStyle.None], suite.CustomNormalText);
      assert.equal(afterProfileSave.sceneStyles[SceneStyle.Combat], suite.CustomCombatText);
      assert.equal(afterProfileSave.sceneStyleProfiles[SceneStyle.Combat].proseDensity, ProseDensity.Sparse);
      assert.equal(afterProfileSave.sceneStyleProfiles[SceneStyle.Combat].showTell, ShowTell.StrictShow);
      assert.equal(afterProfileSave.sceneStyleProfiles[SceneStyle.Combat].proseSample, suite.CustomCombatSample);

      const seqBeforeLegacyMerge = store.getLocalChangeSeq();
      const afterLegacyMerge = store.updateSettings({
        sceneStyles: { [SceneStyle.Combat]: suite.UpdatedCombatText },
      });
      assert.equal(store.getLocalChangeSeq(), seqBeforeLegacyMerge + suite.One);
      assert.equal(afterLegacyMerge.sceneStyles[SceneStyle.Combat], suite.UpdatedCombatText);
      assert.equal(afterLegacyMerge.sceneStyleProfiles[SceneStyle.Combat].proseDensity, ProseDensity.Sparse);
      assert.equal(afterLegacyMerge.sceneStyleProfiles[SceneStyle.Combat].showTell, ShowTell.StrictShow);
      assert.equal(afterLegacyMerge.sceneStyleProfiles[SceneStyle.Combat].proseSample, suite.CustomCombatSample);

      const seqBeforeLegacyNoOp = store.getLocalChangeSeq();
      store.updateSettings({ sceneStyles: { [SceneStyle.Combat]: suite.UpdatedCombatText } });
      assert.equal(store.getLocalChangeSeq(), seqBeforeLegacyNoOp);

      const campaign = store.createCampaign({
        title: suite.Title,
        styleAnchor: suite.StyleAnchor,
        proseDensity: ProseDensity.Balanced,
        vocabularyRegister: VocabularyRegister.Hardboiled,
        showTell: ShowTell.StrictShow,
        povTightness: PovTightness.Tight,
        genreFlavor: suite.GenreFlavor,
        avoidWords: suite.RawAvoidWords,
        sessionFocus: suite.SessionFocus,
      });
      assert.equal(campaign.styleAnchor, suite.StyleAnchor);
      assert.equal(campaign.proseDensity, ProseDensity.Balanced);
      assert.equal(campaign.vocabularyRegister, VocabularyRegister.Hardboiled);
      assert.equal(campaign.showTell, ShowTell.StrictShow);
      assert.equal(campaign.povTightness, PovTightness.Tight);
      assert.equal(campaign.genreFlavor, suite.GenreFlavor);
      assert.equal(campaign.avoidWords, suite.NormalizedAvoidWords);
      assert.equal(campaign.sessionFocus, suite.SessionFocus);

      const inheritedProfiles = store.getCampaignSceneStyleProfiles(campaign.id);
      assert.equal(inheritedProfiles[SceneStyle.None].text, suite.CustomNormalText);
      assert.equal(inheritedProfiles[SceneStyle.Combat].text, suite.UpdatedCombatText);
      assert.equal(inheritedProfiles[SceneStyle.Combat].proseDensity, ProseDensity.Sparse);
      assert.equal(inheritedProfiles[SceneStyle.Combat].showTell, ShowTell.StrictShow);
      assert.equal(inheritedProfiles[SceneStyle.Combat].proseSample, suite.CustomCombatSample);
      assert.deepEqual(
        [...store.listCampaignCustomizedSceneStyles(campaign.id)].sort(),
        [SceneStyle.Combat, SceneStyle.None],
      );

      assert.throws(() => store.updateCampaign(campaign.id, { [symbolKey]: true }), TypeError);
      assert.throws(
        () => store.updateCampaign(campaign.id, {
          sceneStyles: { [SceneStyle.Combat]: suite.CustomCombatText },
          sceneStyleProfiles: { [SceneStyle.Combat]: { text: suite.CustomCombatText } },
        }),
        RangeError,
      );
      assert.throws(
        () => store.updateCampaign(campaign.id, { sceneStyles: { [SceneStyle.Combat]: suite.BadControlText } }),
        RangeError,
      );

      const updatedCampaign = store.updateCampaign(campaign.id, {
        sessionFocus: suite.UpdatedSessionFocus,
        sceneStyles: { [SceneStyle.Combat]: SceneStyle.Defaults[SceneStyle.Combat] },
      });
      assert.equal(updatedCampaign.sessionFocus, suite.UpdatedSessionFocus);
      const afterResetCombatText = store.getCampaignSceneStyleProfiles(campaign.id);
      assert.equal(afterResetCombatText[SceneStyle.Combat].text, SceneStyle.Defaults[SceneStyle.Combat]);
      assert.equal(afterResetCombatText[SceneStyle.Combat].proseDensity, ProseDensity.Sparse);
      assert.equal(afterResetCombatText[SceneStyle.Combat].proseSample, suite.CustomCombatSample);
      assert.equal(
        store.listCampaignCustomizedSceneStyles(campaign.id).includes(SceneStyle.Combat),
        true,
      );

      const wizardResult = store.createCampaignFromWizard({
        title: suite.WizardTitle,
        styleAnchor: suite.StyleAnchor,
        proseDensity: ProseDensity.Dense,
        vocabularyRegister: VocabularyRegister.Literary,
        showTell: ShowTell.Balanced,
        povTightness: PovTightness.Loose,
        genreFlavor: suite.GenreFlavor,
        avoidWords: suite.RawAvoidWords,
        sessionFocus: suite.SessionFocus,
      });
      assert.equal(wizardResult.campaign.styleAnchor, suite.StyleAnchor);
      assert.equal(wizardResult.campaign.proseDensity, ProseDensity.Dense);
      assert.equal(wizardResult.campaign.vocabularyRegister, VocabularyRegister.Literary);
      assert.equal(wizardResult.campaign.showTell, ShowTell.Balanced);
      assert.equal(wizardResult.campaign.povTightness, PovTightness.Loose);
      assert.equal(wizardResult.campaign.avoidWords, suite.NormalizedAvoidWords);
      assert.equal(wizardResult.campaign.sessionFocus, suite.SessionFocus);
    } finally {
      store.close();
    }
  });

  it('upgrades a v34 database to v35 idempotently, preserves custom style text and profile overrides, appends 10 new rules safely, skips 0-rule campaigns, and preserves profile objects on Step 17 replay', () => {
    const suite = Object.freeze({
      TempPrefix: 'worlds-v35-upgrade-',
      DbFileName: 'v34.sqlite',
      StandardTitle: 'Standard V34 Campaign',
      BareTitle: 'Bare Zero-Rule V34 Campaign',
      CustomTensionText: 'Operator bespoke tension prose.',
      LegacyCombatText:
        'Crisp, kinetic blow-by-blow prose grounded in distance, footing, weight, pain, and shifting openings. Let every heavy clash cost stamina, balance, or position.',
      CustomGlobalSample: 'Global combat sample preserved across Step 17.',
      ExpectedLatestVersion: 35,
      StepSeventeenVersion: 17,
      StepThirtyFiveVersion: 35,
      ExpectedRuleCount: 69,
      ExpectedStyleCount: 8,
      ExpectedZeroCount: 0,
      EmptyText: '',
      V35RuleIds: Object.freeze(['A1', 'A2', 'A3', 'P1', 'P2', 'K3', 'K4', 'V2', 'I3', 'I4']),
      SetVersion34Sql: 'PRAGMA user_version = 34',
      DeleteNoneStyleSql: "DELETE FROM campaign_scene_styles WHERE campaign_id = ? AND style = 'none'",
      SetLegacyCombatSql: "UPDATE campaign_scene_styles SET text = ?, customized = 1 WHERE campaign_id = ? AND style = 'combat'",
      SetCustomTensionSql: "UPDATE campaign_scene_styles SET text = ?, customized = 1 WHERE campaign_id = ? AND style = 'tension'",
      DeleteV35RulesSql:
        "DELETE FROM campaign_rules WHERE campaign_id = ? AND rule_id IN ('A1', 'A2', 'A3', 'P1', 'P2', 'K3', 'K4', 'V2', 'I3', 'I4')",
      DeleteAllRulesSql: 'DELETE FROM campaign_rules WHERE campaign_id = ?',
      DeleteAllStylesSql: 'DELETE FROM campaign_scene_styles WHERE campaign_id = ?',
      SelectSettingSql: 'SELECT value_json FROM settings WHERE key = ?',
      SceneStylesKey: 'sceneStyles',
    });

    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), suite.TempPrefix));
    const dbPath = path.join(tempDir, suite.DbFileName);
    try {
      const seedStore = new SqliteStore(dbPath);
      let standardId;
      let bareId;
      let seqBeforeUpgrade;
      try {
        seedStore.updateSettings({
          sceneStyleProfiles: {
            [SceneStyle.Combat]: {
              proseDensity: ProseDensity.Sparse,
              proseSample: suite.CustomGlobalSample,
            },
          },
        });
        standardId = seedStore.createCampaign({ title: suite.StandardTitle }).id;
        bareId = seedStore.createCampaign({ title: suite.BareTitle }).id;
        seqBeforeUpgrade = seedStore.getLocalChangeSeq();
      } finally {
        seedStore.close();
      }

      const rawDb = new DatabaseSync(dbPath);
      try {
        rawDb.prepare(suite.DeleteNoneStyleSql).run(standardId);
        rawDb.prepare(suite.SetLegacyCombatSql).run(suite.LegacyCombatText, standardId);
        rawDb.prepare(suite.SetCustomTensionSql).run(suite.CustomTensionText, standardId);
        rawDb.prepare(suite.DeleteV35RulesSql).run(standardId);
        rawDb.prepare(suite.DeleteAllRulesSql).run(bareId);
        rawDb.prepare(suite.DeleteAllStylesSql).run(bareId);
        rawDb.exec(suite.SetVersion34Sql);
      } finally {
        rawDb.close();
      }

      const upgraded = new SqliteStore(dbPath);
      try {
        assert.equal(readUserVersion(dbPath), suite.ExpectedLatestVersion);
        assert.equal(upgraded.getLocalChangeSeq(), seqBeforeUpgrade);

        const campaign = upgraded.getCampaign(standardId);
        assert.equal(campaign.styleAnchor, suite.EmptyText);
        assert.equal(campaign.proseDensity, ProseDensity.Unset);
        assert.equal(campaign.vocabularyRegister, VocabularyRegister.Unset);
        assert.equal(campaign.showTell, ShowTell.Unset);
        assert.equal(campaign.povTightness, PovTightness.Unset);
        assert.equal(campaign.genreFlavor, suite.EmptyText);
        assert.equal(campaign.avoidWords, suite.EmptyText);
        assert.equal(campaign.sessionFocus, suite.EmptyText);

        const profiles = upgraded.getCampaignSceneStyleProfiles(standardId);
        assert.equal(Object.keys(profiles).length, suite.ExpectedStyleCount);
        assert.equal(profiles[SceneStyle.None].text, SceneStyle.Defaults[SceneStyle.None]);
        assert.equal(profiles[SceneStyle.Combat].text, SceneStyle.Defaults[SceneStyle.Combat]);
        assert.equal(profiles[SceneStyle.Combat].proseDensity, ProseDensity.Sparse);
        assert.equal(profiles[SceneStyle.Combat].proseSample, suite.CustomGlobalSample);
        assert.equal(profiles[SceneStyle.Tension].text, suite.CustomTensionText);

        const rules = upgraded.listCampaignRules(standardId);
        assert.equal(rules.length, suite.ExpectedRuleCount);
        const ruleIds = new Set(rules.map((rule) => rule.ruleId));
        for (const addedId of suite.V35RuleIds) {
          assert.equal(ruleIds.has(addedId), true, addedId);
        }

        assert.equal(upgraded.listCampaignRules(bareId).length, suite.ExpectedZeroCount);
        assert.equal(upgraded.getCampaignSceneStyleProfiles(bareId), null);
      } finally {
        upgraded.close();
      }

      const recheckDb = new DatabaseSync(dbPath);
      try {
        SchemaUpgrades.steps.find((step) => step.version === suite.StepThirtyFiveVersion).apply(recheckDb);
        SchemaUpgrades.steps.find((step) => step.version === suite.StepSeventeenVersion).apply(recheckDb);
        const settingRow = recheckDb.prepare(suite.SelectSettingSql).get(suite.SceneStylesKey);
        const parsedSetting = JSON.parse(settingRow.value_json);
        assert.equal(parsedSetting[SceneStyle.Combat].proseDensity, ProseDensity.Sparse);
        assert.equal(parsedSetting[SceneStyle.Combat].proseSample, suite.CustomGlobalSample);
      } finally {
        recheckDb.close();
      }

      const reopened = new SqliteStore(dbPath);
      try {
        assert.equal(reopened.listCampaignRules(standardId).length, suite.ExpectedRuleCount);
        assert.equal(reopened.getCampaignSceneStyleProfiles(standardId)[SceneStyle.Tension].text, suite.CustomTensionText);
        assert.equal(reopened.getSettings().sceneStyleProfiles[SceneStyle.Combat].proseDensity, ProseDensity.Sparse);
      } finally {
        reopened.close();
      }
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('upserts missing campaign_scene_styles rows, overlays 8 keys on partial rows, skips unchanged row rewrites, and enforces plain-object, allowed-key, and multiline validation parity', () => {
    const suite = Object.freeze({
      TempPrefix: 'worlds-rp43-fix1-',
      DbFileName: 'fix1.sqlite',
      Title: 'Fix Round 1 Campaign',
      MisspelledKey: 'proseDnsity',
      SparseValue: ProseDensity.Sparse,
      CustomNoneText: 'Upserted normal style text.',
      CustomCombatText: 'Upserted combat style text.',
      CustomCombatSample: 'Steel rang across stone.',
      SentinelTimestamp: '2020-01-01T00:00:00.000Z',
      LoneSurrogate: 'Bad\uD800sample',
      NullByteText: 'Bad\u0000sample',
      RawFallbackAvoid: 'suddenly, Suddenly;\napparently',
      NormalizedFallbackAvoid: 'suddenly, apparently',
      ExpectedStyleCount: 8,
      DeleteAllStylesSql: 'DELETE FROM campaign_scene_styles WHERE campaign_id = ?',
      DeleteNoneStyleSql: "DELETE FROM campaign_scene_styles WHERE campaign_id = ? AND style = 'none'",
      SetCombatTimestampSql: "UPDATE campaign_scene_styles SET updated_at = ? WHERE campaign_id = ? AND style = 'combat'",
      SelectCombatUpdatedAtSql: "SELECT updated_at FROM campaign_scene_styles WHERE campaign_id = ? AND style = 'combat'",
      NotAString: 99,
      EmptyText: '',
    });

    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), suite.TempPrefix));
    const dbPath = path.join(tempDir, suite.DbFileName);
    try {
      const store = new SqliteStore(dbPath);
      let campaignId;
      try {
        assert.throws(
          () => store.createCampaign({ title: suite.Title, [suite.MisspelledKey]: suite.SparseValue }),
          RangeError,
        );
        for (const nonPlain of [new Map(), new Set(), new Date(), Object.create({ title: suite.Title })]) {
          assert.throws(() => store.createCampaign(nonPlain), TypeError);
          assert.throws(() => store.updateSettings(nonPlain), TypeError);
        }

        const created = store.createCampaign({ title: suite.Title });
        campaignId = created.id;

        for (const nonPlain of [new Map(), new Set(), new Date(), Object.create({ title: suite.Title })]) {
          assert.throws(() => store.updateCampaign(campaignId, nonPlain), TypeError);
          assert.throws(
            () => ProseDials.resolveEffective({
              campaign: nonPlain,
              sceneProfile: SceneStyleProfile.defaultProfile(SceneStyle.None),
              stage: ProseDials.Settings.StageNarrator,
              nonExplicitRetry: false,
            }),
            TypeError,
          );
        }

        assert.throws(
          () => store.createCampaign({ title: suite.Title, proseSample: suite.LoneSurrogate }),
          RangeError,
        );
        assert.throws(
          () => store.updateCampaign(campaignId, { proseSample: suite.LoneSurrogate }),
          RangeError,
        );
        assert.throws(
          () => ProseDials.resolveEffective({
            campaign: { proseSample: suite.LoneSurrogate },
            sceneProfile: SceneStyleProfile.defaultProfile(SceneStyle.None),
            stage: ProseDials.Settings.StageNarrator,
            nonExplicitRetry: false,
          }),
          RangeError,
        );
        assert.throws(
          () => ProseDials.resolveEffective({
            campaign: {},
            sceneProfile: {
              text: suite.NullByteText,
              proseDensity: ProseDensity.Inherit,
              showTell: ShowTell.Inherit,
              proseSample: suite.EmptyText,
            },
            stage: ProseDials.Settings.StageNarrator,
            nonExplicitRetry: false,
          }),
          RangeError,
        );
        assert.throws(
          () => ProseDials.resolveEffective({
            campaign: {},
            sceneProfile: {
              proseDensity: ProseDensity.Inherit,
              showTell: ShowTell.Inherit,
              proseSample: suite.NullByteText,
            },
            stage: ProseDials.Settings.StageNarrator,
            nonExplicitRetry: false,
          }),
          RangeError,
        );

        const inheritedCampaign = Object.create({ styleAnchor: suite.Title, proseSample: suite.CustomCombatSample });
        assert.throws(
          () => ProseDials.resolveEffective({
            campaign: inheritedCampaign,
            sceneProfile: SceneStyleProfile.defaultProfile(SceneStyle.None),
            stage: ProseDials.Settings.StageNarrator,
            nonExplicitRetry: false,
          }),
          TypeError,
        );

        assert.throws(
          () => SceneStyleProfile.validate(SceneStyle.Combat, {}, {
            text: suite.NullByteText,
            proseDensity: ProseDensity.Inherit,
            showTell: ShowTell.Inherit,
            proseSample: suite.EmptyText,
          }),
          RangeError,
        );
        const normalizedFromFallback = ProseDials.validateCampaignDials({}, {
          ...ProseDials.defaultValues(),
          avoidWords: suite.RawFallbackAvoid,
        });
        assert.equal(normalizedFromFallback.avoidWords, suite.NormalizedFallbackAvoid);

        assert.deepEqual(
          CampaignProtocolCopy.styleProfileOverridesFrom({
            [SceneStyle.Combat]: {
              text: suite.CustomCombatText,
              proseDensity: ProseDensity.Inherit,
              showTell: ShowTell.Inherit,
              proseSample: null,
            },
            [SceneStyle.Tension]: {
              text: suite.NotAString,
              proseDensity: ProseDensity.Inherit,
              showTell: ShowTell.Inherit,
              proseSample: suite.EmptyText,
            },
          }),
          {},
        );
      } finally {
        store.close();
      }

      const rawDb = new DatabaseSync(dbPath);
      try {
        rawDb.prepare(suite.DeleteNoneStyleSql).run(campaignId);
      } finally {
        rawDb.close();
      }

      const partialStore = new SqliteStore(dbPath);
      try {
        const partialProfiles = partialStore.getCampaignSceneStyleProfiles(campaignId);
        assert.equal(Object.keys(partialProfiles).length, suite.ExpectedStyleCount);
        assert.equal(partialProfiles[SceneStyle.None].text, SceneStyle.Defaults[SceneStyle.None]);
      } finally {
        partialStore.close();
      }

      const wipeDb = new DatabaseSync(dbPath);
      try {
        wipeDb.prepare(suite.DeleteAllStylesSql).run(campaignId);
      } finally {
        wipeDb.close();
      }

      const upsertStore = new SqliteStore(dbPath);
      try {
        assert.equal(upsertStore.getCampaignSceneStyleProfiles(campaignId), null);
        upsertStore.updateCampaign(campaignId, {
          sceneStyles: { [SceneStyle.None]: suite.CustomNoneText },
        });
        upsertStore.updateCampaign(campaignId, {
          sceneStyleProfiles: {
            [SceneStyle.Combat]: {
              text: suite.CustomCombatText,
              proseDensity: ProseDensity.Sparse,
              showTell: ShowTell.StrictShow,
              proseSample: suite.CustomCombatSample,
            },
          },
        });
        const afterUpsert = upsertStore.getCampaignSceneStyleProfiles(campaignId);
        assert.equal(Object.keys(afterUpsert).length, suite.ExpectedStyleCount);
        assert.equal(afterUpsert[SceneStyle.None].text, suite.CustomNoneText);
        assert.equal(afterUpsert[SceneStyle.Combat].text, suite.CustomCombatText);
        assert.equal(afterUpsert[SceneStyle.Combat].proseDensity, ProseDensity.Sparse);
        assert.equal(afterUpsert[SceneStyle.Combat].showTell, ShowTell.StrictShow);
        assert.equal(afterUpsert[SceneStyle.Combat].proseSample, suite.CustomCombatSample);
      } finally {
        upsertStore.close();
      }

      const sentinelDb = new DatabaseSync(dbPath);
      try {
        sentinelDb.prepare(suite.SetCombatTimestampSql).run(suite.SentinelTimestamp, campaignId);
      } finally {
        sentinelDb.close();
      }

      const noOpStore = new SqliteStore(dbPath);
      try {
        noOpStore.updateCampaign(campaignId, {
          sceneStyles: { [SceneStyle.Combat]: suite.CustomCombatText },
        });
        noOpStore.updateCampaign(campaignId, {
          sceneStyleProfiles: {
            [SceneStyle.Combat]: {
              text: suite.CustomCombatText,
              proseDensity: ProseDensity.Sparse,
              showTell: ShowTell.StrictShow,
              proseSample: suite.CustomCombatSample,
            },
          },
        });
      } finally {
        noOpStore.close();
      }

      const checkDb = new DatabaseSync(dbPath);
      try {
        const combatRow = checkDb.prepare(suite.SelectCombatUpdatedAtSql).get(campaignId);
        assert.equal(combatRow.updated_at, suite.SentinelTimestamp);
      } finally {
        checkDb.close();
      }
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });
});
