import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { describe, it } from 'node:test';
import { AvatarImage } from '../src/store/AvatarImage.mjs';
import { BuilderDraft } from '../src/store/BuilderDraft.mjs';
import { CampaignVisualStyle } from '../src/store/CampaignVisualStyle.mjs';
import { SchemaUpgrades } from '../src/store/SchemaUpgrades.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { ImageAspectRatio } from '../src/store/enums/ImageAspectRatio.mjs';
import { SpeakerType } from '../src/store/enums/SpeakerType.mjs';
import { TurnMode } from '../src/store/enums/TurnMode.mjs';
import { VisualStylePreset } from '../src/store/enums/VisualStylePreset.mjs';

const SceneImagesSuite = Object.freeze({
  TempPrefix: 'worlds-scene-images-store-',
  DbFileName: 'test.db',
  StandaloneDbFileName: 'standalone-test.db',
  InMemoryDb: ':memory:',
  EncodingBase64: 'base64',
  PragmaUserVersionSql: 'PRAGMA user_version',
  SetUserVersionV21Sql: 'PRAGMA user_version = 21',
  PragmaForeignKeyCheckSql: 'PRAGMA foreign_key_check',
  PragmaForeignKeysOffSql: 'PRAGMA foreign_keys = OFF',
  PragmaForeignKeysOnSql: 'PRAGMA foreign_keys = ON',
  DropSceneImagesSql: 'DROP TABLE scene_images',
  RebuildCampaignsV21Sql: `CREATE TABLE campaigns_v21 (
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
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  CopyCampaignsV21Sql: `INSERT INTO campaigns_v21 (
    id, title, premise, secret_premise, style_notes, reply_length, prose_pov, prose_tense,
    prose_sample, content_ceiling, refusal_policy, player_character_id, scene_state_json,
    encounter_public_odds, encounter_private_odds, scribe_interval, brain_auto_apply,
    campaign_type, encounter_config_json, time_roll_odds, models_json, sampling_json,
    created_at, updated_at
  )
  SELECT
    id, title, premise, secret_premise, style_notes, reply_length, prose_pov, prose_tense,
    prose_sample, content_ceiling, refusal_policy, player_character_id, scene_state_json,
    encounter_public_odds, encounter_private_odds, scribe_interval, brain_auto_apply,
    campaign_type, encounter_config_json, time_roll_odds, models_json, sampling_json,
    created_at, updated_at
  FROM campaigns`,
  DropCampaignsSql: 'DROP TABLE campaigns',
  RenameCampaignsV21Sql: 'ALTER TABLE campaigns_v21 RENAME TO campaigns',
  RecreateCampaignsIndexSql: 'CREATE INDEX IF NOT EXISTS idx_campaigns_updated_at ON campaigns (updated_at DESC, id DESC)',
  SelectIndexNamesSql: "SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'scene_images'",
  ExpectedVersionV22: 22,
  ExpectedLatestVersion: 29,
  CampaignsTable: 'campaigns',
  SceneImagesTable: 'scene_images',
  VisualStyleColumn: 'visual_style_json',
  CampaignTurnIndexName: 'idx_scene_images_campaign_turn',
  CampaignSceneIndexName: 'idx_scene_images_campaign_scene',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Six: 6,
  Eight: 8,
  Five: 5,
  BurstImageCount: 16,
  WidthPx: 1280,
  HeightPx: 720,
  UpdatedWidthPx: 1024,
  UpdatedHeightPx: 1024,
  BadDimensionZero: 0,
  BadDimensionFloat: 12.5,
  OverCustomStyleLength: 501,
  OverDefaultPromptLength: 2001,
  ScenePromptLimit: 4000,
  OverScenePromptLength: 4001,
  TightComposeMaxChars: 170,
  SmallMaxChars: 40,
  NonStringValue: 123,
  StringType: 'string',
  UnknownEnumValue: 'unknown_value',
  FillerChar: 'a',
  Space: ' ',
  EmptyText: '',
  CampaignTitleA: 'Harbor of Glass',
  CampaignTitleB: 'Second Realm',
  WizardTitle: 'Wizard Styled Campaign',
  CustomStylePadded: '  muted charcoal washes, brass highlights  ',
  CustomStyleTrimmed: 'muted charcoal washes, brass highlights',
  CustomStyleWithNul: 'ink wash\0bad',
  CustomStylePunctuated: 'warm candlelight!',
  ReferenceLegend: 'Reference image 1: Lucia (short black hair) - match her face.',
  LongScenePrompt: 'Lucia leans over the rain-slicked harbor railing while lanterns sway above the stone quay, watching a dark cutter slip past the seawall beneath storm clouds and salt spray.',
  DuplicateSuffixScene: 'A sunlit courtyard with marble arches',
  ModelId: 'google/gemini-2.5-flash-image-preview',
  PromptModelId: 'anthropic/claude-sonnet-4',
  UpdatedModelId: 'openai/gpt-image-1',
  MimeWebp: 'image/webp',
  MimeJpeg: 'image/jpeg',
  MimePng: 'image/png',
  MimeSvg: 'image/svg+xml',
  SvgPayloadText: '<svg xmlns="http://www.w3.org/2000/svg"></svg>',
  BadBase64: 'not-valid-base64!!!',
  ScenePromptOne: 'Wide shot of Lucia stepping onto the lantern-lit pier at dusk.',
  ScenePromptTwo: 'Close-up of Lucia holding a brass compass by the harbor bell.',
  ScenePromptUpdated: 'Updated framing of Lucia standing beside the fog-shrouded bell tower.',
  OpeningPrompt: 'Establishing shot of the misty harbor skyline before play begins.',
  UserFocusOne: 'Focus on Lucia and the brass lantern',
  UserFocusUpdated: 'Tighter framing on the harbor bell',
  PlayerName: 'Rowan',
  PlayerSlug: 'rowan',
  NarratorName: 'Narrator',
  CharacterSpecs: Object.freeze([
    Object.freeze({ slug: 'lucia', name: 'Lucia' }),
    Object.freeze({ slug: 'bram', name: 'Bram' }),
    Object.freeze({ slug: 'tessa', name: 'Tessa' }),
    Object.freeze({ slug: 'corin', name: 'Corin' }),
    Object.freeze({ slug: 'sera', name: 'Sera' }),
    Object.freeze({ slug: 'daria', name: 'Daria' }),
    Object.freeze({ slug: 'kellan', name: 'Kellan' }),
    Object.freeze({ slug: 'mira', name: 'Mira' }),
    Object.freeze({ slug: 'soren', name: 'Soren' }),
  ]),
  ExpectedReferenceLimitError: 'referenceCharacterIds must contain at most 8 entries.',
  TurnTextOne: 'Rowan steps onto the dock.',
  TurnTextThree: 'Fog rolls across the cobblestones.',
  AssistantBeatOne: 'Lantern light shimmers across the wet timbers.',
  AssistantBeatRegenerated: 'The lantern swings gently in the harbor breeze.',
  AssistantBeatEdited: 'The harbor bell tolls twice across the quiet quay.',
  StandaloneBeatOne: 'A stray cat leaps onto a crate of salted fish.',
  StandaloneBeatReplaced: 'Two dockworkers haul a dripping canvas bundle ashore.',
  WebpHeaderBytes: Object.freeze([0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x20]),
  JpegHeaderBytes: Object.freeze([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]),
  PngHeaderBytes: Object.freeze([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]),
  ExpectedDefaultPromptError: 'Avatar prompt must be at most 2000 characters.',
  ExpectedDynamicPromptError: 'Prompt must be at most 4000 characters.',
  ImageBlobProp: 'imageBlob',
  ImageBlobSnakeProp: 'image_blob',
  UnknownId: 'nonexistent-id-1234',
});

/**
 * @param {import('node:test').TestContext} testContext
 * @returns {string}
 * @throws {Error}
 */
function createTempDir(testContext) {
  const dirPath = fs.mkdtempSync(path.join(os.tmpdir(), SceneImagesSuite.TempPrefix));
  testContext.after(() => {
    fs.rmSync(dirPath, { recursive: true, force: true });
  });
  return dirPath;
}

/**
 * @param {ReadonlyArray<number>} headerBytes
 * @param {number} [extraBytes]
 * @returns {string}
 */
function makeBase64Image(headerBytes, extraBytes = SceneImagesSuite.Zero) {
  const buffer = Buffer.alloc(headerBytes.length + extraBytes);
  for (let byteIndex = SceneImagesSuite.Zero; byteIndex < headerBytes.length; byteIndex += SceneImagesSuite.One) {
    buffer[byteIndex] = headerBytes[byteIndex];
  }
  return buffer.toString(SceneImagesSuite.EncodingBase64);
}

/**
 * @param {string} dbPath
 * @returns {{campaignId: string, seqBefore: number}}
 * @throws {Error}
 */
function createV21DatabaseOnDisk(dbPath) {
  const seedStore = new SqliteStore(dbPath);
  const campaign = seedStore.createCampaign({ title: SceneImagesSuite.CampaignTitleA });
  const seqBefore = seedStore.getLocalChangeSeq();
  seedStore.close();

  const rawDb = new DatabaseSync(dbPath);
  try {
    rawDb.exec(SceneImagesSuite.PragmaForeignKeysOffSql);
    rawDb.exec(SceneImagesSuite.DropSceneImagesSql);
    rawDb.exec(SceneImagesSuite.RebuildCampaignsV21Sql);
    rawDb.exec(SceneImagesSuite.CopyCampaignsV21Sql);
    rawDb.exec(SceneImagesSuite.DropCampaignsSql);
    rawDb.exec(SceneImagesSuite.RenameCampaignsV21Sql);
    rawDb.exec(SceneImagesSuite.RecreateCampaignsIndexSql);
    rawDb.exec(SceneImagesSuite.SetUserVersionV21Sql);
    rawDb.exec(SceneImagesSuite.PragmaForeignKeysOnSql);
  } finally {
    rawDb.close();
  }
  return { campaignId: campaign.id, seqBefore };
}

describe('VisualStylePreset, ImageAspectRatio, CampaignVisualStyle, and AvatarImage prompt limits', () => {
  it('freezes VisualStylePreset and ImageAspectRatio enums with labels, suffixes, and RangeError guards', () => {
    assert.equal(Object.isFrozen(VisualStylePreset), true);
    assert.equal(Object.isFrozen(VisualStylePreset.AllValues), true);
    assert.equal(VisualStylePreset.AllValues.length, SceneImagesSuite.Six);
    for (const presetValue of VisualStylePreset.AllValues) {
      assert.equal(typeof VisualStylePreset.label(presetValue), SceneImagesSuite.StringType);
      assert.equal(typeof VisualStylePreset.portraitSuffix(presetValue), SceneImagesSuite.StringType);
      assert.equal(typeof VisualStylePreset.sceneSuffix(presetValue), SceneImagesSuite.StringType);
    }
    assert.equal(VisualStylePreset.portraitSuffix(VisualStylePreset.Custom), SceneImagesSuite.EmptyText);
    assert.equal(VisualStylePreset.sceneSuffix(VisualStylePreset.Custom), SceneImagesSuite.EmptyText);
    assert.throws(() => VisualStylePreset.label(SceneImagesSuite.UnknownEnumValue), RangeError);
    assert.throws(() => VisualStylePreset.portraitSuffix(SceneImagesSuite.UnknownEnumValue), RangeError);
    assert.throws(() => VisualStylePreset.sceneSuffix(SceneImagesSuite.UnknownEnumValue), RangeError);

    assert.equal(Object.isFrozen(ImageAspectRatio), true);
    assert.equal(Object.isFrozen(ImageAspectRatio.AllValues), true);
    assert.equal(ImageAspectRatio.AllValues.length, SceneImagesSuite.Five);
    for (const ratioValue of ImageAspectRatio.AllValues) {
      assert.equal(typeof ImageAspectRatio.label(ratioValue), SceneImagesSuite.StringType);
    }
    assert.throws(() => ImageAspectRatio.label(SceneImagesSuite.UnknownEnumValue), RangeError);
  });

  it('validates CampaignVisualStyle strictly and preserves referenceLegend and styleSuffix under tight maxChars', () => {
    assert.deepEqual(CampaignVisualStyle.normalize(undefined), {
      stylePreset: VisualStylePreset.PainterlyFantasy,
      customStyle: SceneImagesSuite.EmptyText,
      aspectRatio: ImageAspectRatio.Wide16x9,
    });
    assert.deepEqual(CampaignVisualStyle.normalize(null), CampaignVisualStyle.defaults());

    const normalized = CampaignVisualStyle.normalize({
      stylePreset: VisualStylePreset.DarkOil,
      customStyle: SceneImagesSuite.CustomStylePadded,
      aspectRatio: ImageAspectRatio.Portrait3x4,
    });
    assert.equal(Object.isFrozen(normalized), true);
    assert.deepEqual(normalized, {
      stylePreset: VisualStylePreset.DarkOil,
      customStyle: SceneImagesSuite.CustomStyleTrimmed,
      aspectRatio: ImageAspectRatio.Portrait3x4,
    });

    assert.throws(() => CampaignVisualStyle.normalize({ extraKey: true }), TypeError);
    assert.throws(() => CampaignVisualStyle.normalize([]), TypeError);
    assert.throws(() => CampaignVisualStyle.normalize({ stylePreset: SceneImagesSuite.NonStringValue }), TypeError);
    assert.throws(() => CampaignVisualStyle.normalize({ customStyle: SceneImagesSuite.NonStringValue }), TypeError);
    assert.throws(() => CampaignVisualStyle.normalize({ aspectRatio: SceneImagesSuite.NonStringValue }), TypeError);
    assert.throws(() => CampaignVisualStyle.normalize({}, { badOpt: true }), TypeError);
    assert.throws(() => CampaignVisualStyle.normalize({ stylePreset: SceneImagesSuite.UnknownEnumValue }), RangeError);
    assert.throws(() => CampaignVisualStyle.normalize({ aspectRatio: SceneImagesSuite.UnknownEnumValue }), RangeError);
    assert.throws(() => CampaignVisualStyle.normalize({ customStyle: SceneImagesSuite.CustomStyleWithNul }), RangeError);
    assert.throws(
      () => CampaignVisualStyle.normalize({ customStyle: SceneImagesSuite.FillerChar.repeat(SceneImagesSuite.OverCustomStyleLength) }),
      RangeError,
    );

    const lenient = CampaignVisualStyle.normalize(
      {
        stylePreset: SceneImagesSuite.UnknownEnumValue,
        customStyle: SceneImagesSuite.CustomStyleTrimmed,
        aspectRatio: SceneImagesSuite.UnknownEnumValue,
        ignoredLegacyKey: true,
      },
      { strict: false },
    );
    assert.deepEqual(lenient, {
      stylePreset: VisualStylePreset.PainterlyFantasy,
      customStyle: SceneImagesSuite.CustomStyleTrimmed,
      aspectRatio: ImageAspectRatio.Wide16x9,
    });

    const resolvedDefault = CampaignVisualStyle.resolveStyleSuffix(CampaignVisualStyle.defaults());
    assert.equal(resolvedDefault.includes(VisualStylePreset.sceneSuffix(VisualStylePreset.PainterlyFantasy)), true);
    assert.equal(resolvedDefault.endsWith(CampaignVisualStyle.Settings.NegativeGuardrail), true);

    const resolvedCustom = CampaignVisualStyle.resolveStyleSuffix({
      stylePreset: VisualStylePreset.Custom,
      customStyle: SceneImagesSuite.CustomStylePunctuated,
      aspectRatio: ImageAspectRatio.Square1x1,
    });
    assert.equal(resolvedCustom, `${SceneImagesSuite.CustomStylePunctuated}${SceneImagesSuite.Space}${CampaignVisualStyle.Settings.NegativeGuardrail}`);

    const tightSuffix = CampaignVisualStyle.Settings.NegativeGuardrail;
    const clamped = CampaignVisualStyle.composeFinalPrompt({
      referenceLegend: SceneImagesSuite.ReferenceLegend,
      scenePrompt: SceneImagesSuite.LongScenePrompt,
      styleSuffix: tightSuffix,
      maxChars: SceneImagesSuite.TightComposeMaxChars,
    });
    assert.equal(clamped.length <= SceneImagesSuite.TightComposeMaxChars, true);
    assert.equal(clamped.startsWith(SceneImagesSuite.ReferenceLegend), true);
    assert.equal(clamped.endsWith(tightSuffix), true);
    assert.equal(clamped.includes(SceneImagesSuite.LongScenePrompt), false);

    const deduped = CampaignVisualStyle.composeFinalPrompt({
      scenePrompt: `${SceneImagesSuite.DuplicateSuffixScene}${SceneImagesSuite.Space}${tightSuffix}`,
      styleSuffix: tightSuffix,
    });
    assert.equal(deduped.indexOf(tightSuffix), deduped.lastIndexOf(tightSuffix));
    assert.equal(deduped.endsWith(tightSuffix), true);

    assert.throws(
      () => CampaignVisualStyle.composeFinalPrompt({ scenePrompt: SceneImagesSuite.ScenePromptOne, extraKey: true }),
      TypeError,
    );
    assert.throws(
      () => CampaignVisualStyle.composeFinalPrompt({
        scenePrompt: SceneImagesSuite.ScenePromptOne,
        styleSuffix: tightSuffix,
        maxChars: SceneImagesSuite.SmallMaxChars,
      }),
      RangeError,
    );
  });

  it('preserves AvatarImage.normalizePrompt 2000-char message and supports strict maxChars overrides', () => {
    const overDefault = SceneImagesSuite.FillerChar.repeat(SceneImagesSuite.OverDefaultPromptLength);
    assert.throws(
      () => AvatarImage.normalizePrompt(overDefault),
      (error) => error instanceof RangeError && error.message === SceneImagesSuite.ExpectedDefaultPromptError,
    );
    assert.throws(
      () => AvatarImage.normalizePrompt(overDefault, { maxChars: AvatarImage.Settings.MaxPromptChars }),
      (error) => error instanceof RangeError && error.message === SceneImagesSuite.ExpectedDefaultPromptError,
    );

    const exactSceneMax = SceneImagesSuite.FillerChar.repeat(SceneImagesSuite.ScenePromptLimit);
    assert.equal(
      AvatarImage.normalizePrompt(exactSceneMax, { maxChars: AvatarImage.Settings.MaxScenePromptChars }).length,
      SceneImagesSuite.ScenePromptLimit,
    );

    const overSceneMax = SceneImagesSuite.FillerChar.repeat(SceneImagesSuite.OverScenePromptLength);
    assert.throws(
      () => AvatarImage.normalizePrompt(overSceneMax, { maxChars: AvatarImage.Settings.MaxScenePromptChars }),
      (error) => error instanceof RangeError && error.message === SceneImagesSuite.ExpectedDynamicPromptError,
    );
    assert.throws(() => AvatarImage.normalizePrompt(SceneImagesSuite.ScenePromptOne, { unknownOpt: true }), TypeError);
    assert.throws(() => AvatarImage.normalizePrompt(SceneImagesSuite.ScenePromptOne, null), TypeError);
  });
});

describe('Schema v21 -> v22 migration and idempotency', () => {
  it('upgrades a v21 database via SqliteStore and standalone step.apply(db) idempotently without bumping local_change_seq', (testContext) => {
    const tempDir = createTempDir(testContext);
    const storeDbPath = path.join(tempDir, SceneImagesSuite.DbFileName);
    const { campaignId, seqBefore } = createV21DatabaseOnDisk(storeDbPath);

    const upgradedStore = new SqliteStore(storeDbPath);
    try {
      assert.equal(SchemaUpgrades.Latest, SceneImagesSuite.ExpectedLatestVersion);
      assert.equal(upgradedStore.getLocalChangeSeq(), seqBefore);
      const campaign = upgradedStore.getCampaign(campaignId);
      assert.deepEqual(campaign.visualStyle, CampaignVisualStyle.defaults());
    } finally {
      upgradedStore.close();
    }

    const reopenedStore = new SqliteStore(storeDbPath);
    try {
      assert.equal(reopenedStore.getLocalChangeSeq(), seqBefore);
    } finally {
      reopenedStore.close();
    }

    const standaloneDbPath = path.join(tempDir, SceneImagesSuite.StandaloneDbFileName);
    createV21DatabaseOnDisk(standaloneDbPath);
    const step22 = SchemaUpgrades.steps.find((step) => step.version === SceneImagesSuite.ExpectedVersionV22);
    assert.notEqual(step22, undefined);

    const rawDb = new DatabaseSync(standaloneDbPath);
    try {
      assert.equal(SchemaUpgrades.hasColumn(rawDb, SceneImagesSuite.CampaignsTable, SceneImagesSuite.VisualStyleColumn), false);
      assert.equal(SchemaUpgrades.hasTable(rawDb, SceneImagesSuite.SceneImagesTable), false);

      step22.apply(rawDb);
      step22.apply(rawDb);

      assert.equal(SchemaUpgrades.hasColumn(rawDb, SceneImagesSuite.CampaignsTable, SceneImagesSuite.VisualStyleColumn), true);
      assert.equal(SchemaUpgrades.hasTable(rawDb, SceneImagesSuite.SceneImagesTable), true);
      const indexNames = rawDb.prepare(SceneImagesSuite.SelectIndexNamesSql).all().map((row) => row.name);
      assert.equal(indexNames.includes(SceneImagesSuite.CampaignTurnIndexName), true);
      assert.equal(indexNames.includes(SceneImagesSuite.CampaignSceneIndexName), true);
      assert.deepEqual(rawDb.prepare(SceneImagesSuite.PragmaForeignKeyCheckSql).all(), []);
    } finally {
      rawDb.close();
    }

    const verifyStoreDb = new DatabaseSync(storeDbPath);
    try {
      assert.equal(
        Number(verifyStoreDb.prepare(SceneImagesSuite.PragmaUserVersionSql).get().user_version),
        SceneImagesSuite.ExpectedLatestVersion,
      );
      assert.deepEqual(verifyStoreDb.prepare(SceneImagesSuite.PragmaForeignKeyCheckSql).all(), []);
    } finally {
      verifyStoreDb.close();
    }
  });
});

describe('SqliteStore visualStyle, scene_images CRUD, cascades, pagination, and BuilderDraft', () => {
  it('persists campaign visualStyle across createCampaign, updateCampaign, and createCampaignFromWizard', () => {
    const store = new SqliteStore(SceneImagesSuite.InMemoryDb);
    try {
      const created = store.createCampaign({
        title: SceneImagesSuite.CampaignTitleA,
        visualStyle: {
          stylePreset: VisualStylePreset.AnimeCel,
          customStyle: SceneImagesSuite.CustomStylePadded,
          aspectRatio: ImageAspectRatio.Square1x1,
        },
      });
      assert.deepEqual(created.visualStyle, {
        stylePreset: VisualStylePreset.AnimeCel,
        customStyle: SceneImagesSuite.CustomStyleTrimmed,
        aspectRatio: ImageAspectRatio.Square1x1,
      });

      const updated = store.updateCampaign(created.id, {
        visualStyle: {
          stylePreset: VisualStylePreset.CinematicPortrait,
          customStyle: SceneImagesSuite.EmptyText,
          aspectRatio: ImageAspectRatio.Tall9x16,
        },
      });
      assert.deepEqual(updated.visualStyle, {
        stylePreset: VisualStylePreset.CinematicPortrait,
        customStyle: SceneImagesSuite.EmptyText,
        aspectRatio: ImageAspectRatio.Tall9x16,
      });

      const wizardResult = store.createCampaignFromWizard({
        title: SceneImagesSuite.WizardTitle,
        visualStyle: {
          stylePreset: VisualStylePreset.Photorealistic,
          customStyle: SceneImagesSuite.CustomStyleTrimmed,
          aspectRatio: ImageAspectRatio.Landscape4x3,
        },
      });
      assert.deepEqual(wizardResult.campaign.visualStyle, {
        stylePreset: VisualStylePreset.Photorealistic,
        customStyle: SceneImagesSuite.CustomStyleTrimmed,
        aspectRatio: ImageAspectRatio.Landscape4x3,
      });
    } finally {
      store.close();
    }
  });

  it('supports WebP/JPEG/PNG CRUD, enforces size/magic/ownership/key guards, monotonic updated_at, and local_change_seq', () => {
    const store = new SqliteStore(SceneImagesSuite.InMemoryDb);
    try {
      const campaignA = store.createCampaign({ title: SceneImagesSuite.CampaignTitleA });
      const campaignB = store.createCampaign({ title: SceneImagesSuite.CampaignTitleB });
      const charactersA = SceneImagesSuite.CharacterSpecs.map((spec) => store.createCharacter(campaignA.id, spec));
      const foreignCharacter = store.createCharacter(campaignB.id, {
        slug: SceneImagesSuite.PlayerSlug,
        name: SceneImagesSuite.PlayerName,
      });

      const webpBase64 = makeBase64Image(SceneImagesSuite.WebpHeaderBytes);
      const jpegBase64 = makeBase64Image(SceneImagesSuite.JpegHeaderBytes);
      const pngBase64 = makeBase64Image(SceneImagesSuite.PngHeaderBytes);

      const seqBeforeCreate = store.getLocalChangeSeq();
      const firstImage = store.createSceneImage(campaignA.id, {
        mimeType: SceneImagesSuite.MimeWebp,
        dataBase64: webpBase64,
        width: SceneImagesSuite.WidthPx,
        height: SceneImagesSuite.HeightPx,
        aspectRatio: ImageAspectRatio.Wide16x9,
        userFocus: SceneImagesSuite.UserFocusOne,
        prompt: SceneImagesSuite.ScenePromptOne,
        stylePreset: VisualStylePreset.PainterlyFantasy,
        customStyle: SceneImagesSuite.CustomStylePadded,
        safeFraming: true,
        model: SceneImagesSuite.ModelId,
        promptModel: SceneImagesSuite.PromptModelId,
        referenceCharacterIds: [charactersA[SceneImagesSuite.Zero].id, charactersA[SceneImagesSuite.Zero].id, charactersA[SceneImagesSuite.One].id],
      });
      assert.equal(store.getLocalChangeSeq(), seqBeforeCreate + SceneImagesSuite.One);
      assert.equal(firstImage.turnId, null);
      assert.equal(firstImage.sceneNumber, SceneImagesSuite.One);
      assert.equal(firstImage.customStyle, SceneImagesSuite.CustomStyleTrimmed);
      assert.deepEqual(firstImage.referenceCharacterIds, [
        charactersA[SceneImagesSuite.Zero].id,
        charactersA[SceneImagesSuite.One].id,
      ]);
      assert.equal(Object.hasOwn(firstImage, SceneImagesSuite.ImageBlobProp), false);
      assert.equal(Object.hasOwn(firstImage, SceneImagesSuite.ImageBlobSnakeProp), false);

      const fileResult = store.getSceneImageFile(campaignA.id, firstImage.id);
      assert.notEqual(fileResult, null);
      assert.equal(fileResult.mimeType, SceneImagesSuite.MimeWebp);
      assert.equal(fileResult.byteLength, SceneImagesSuite.WebpHeaderBytes.length);
      assert.equal(fileResult.imageBlob.toString(SceneImagesSuite.EncodingBase64), webpBase64);
      assert.equal(store.getSceneImage(campaignB.id, firstImage.id), null);
      assert.equal(store.getSceneImageFile(campaignB.id, firstImage.id), null);

      const secondImage = store.createSceneImage(campaignA.id, {
        mimeType: SceneImagesSuite.MimeJpeg,
        dataBase64: jpegBase64,
        prompt: SceneImagesSuite.ScenePromptTwo,
        model: SceneImagesSuite.ModelId,
        usedPreviousSceneImageId: firstImage.id,
      });
      assert.equal(secondImage.usedPreviousSceneImageId, firstImage.id);

      const thirdImage = store.createSceneImage(campaignA.id, {
        mimeType: SceneImagesSuite.MimePng,
        dataBase64: pngBase64,
        prompt: SceneImagesSuite.OpeningPrompt,
        model: SceneImagesSuite.ModelId,
        sceneNumber: SceneImagesSuite.Two,
      });
      assert.equal(thirdImage.sceneNumber, SceneImagesSuite.Two);

      const latestSceneOne = store.getLatestSceneImageForScene(campaignA.id, SceneImagesSuite.One);
      assert.equal(latestSceneOne.id, secondImage.id);
      assert.equal(Object.hasOwn(latestSceneOne, SceneImagesSuite.ImageBlobProp), false);

      const seqBeforeUpdate = store.getLocalChangeSeq();
      const updatedOnce = store.updateSceneImage(campaignA.id, firstImage.id, {
        mimeType: SceneImagesSuite.MimePng,
        dataBase64: pngBase64,
        width: SceneImagesSuite.UpdatedWidthPx,
        height: SceneImagesSuite.UpdatedHeightPx,
        aspectRatio: ImageAspectRatio.Square1x1,
        userFocus: SceneImagesSuite.UserFocusUpdated,
        prompt: SceneImagesSuite.ScenePromptUpdated,
        stylePreset: VisualStylePreset.DarkOil,
        customStyle: SceneImagesSuite.EmptyText,
        safeFraming: false,
        model: SceneImagesSuite.UpdatedModelId,
        promptModel: SceneImagesSuite.PromptModelId,
        referenceCharacterIds: [charactersA[SceneImagesSuite.Two].id],
      });
      assert.equal(store.getLocalChangeSeq(), seqBeforeUpdate + SceneImagesSuite.One);
      assert.equal(updatedOnce.turnId, firstImage.turnId);
      assert.equal(updatedOnce.sceneNumber, firstImage.sceneNumber);
      assert.equal(updatedOnce.createdAt, firstImage.createdAt);
      assert.equal(updatedOnce.safeFraming, false);
      assert.equal(updatedOnce.updatedAt > firstImage.updatedAt, true);

      const updatedTwice = store.updateSceneImage(campaignA.id, firstImage.id, {
        mimeType: SceneImagesSuite.MimeWebp,
        dataBase64: webpBase64,
        prompt: SceneImagesSuite.ScenePromptOne,
        model: SceneImagesSuite.ModelId,
      });
      assert.equal(updatedTwice.updatedAt > updatedOnce.updatedAt, true);
      assert.equal(
        store.updateSceneImage(campaignA.id, SceneImagesSuite.UnknownId, {
          mimeType: SceneImagesSuite.MimeWebp,
          dataBase64: webpBase64,
          prompt: SceneImagesSuite.ScenePromptOne,
          model: SceneImagesSuite.ModelId,
        }),
        null,
      );

      const oversizedWebp = makeBase64Image(
        SceneImagesSuite.WebpHeaderBytes,
        AvatarImage.Settings.SceneImageMaxBytes,
      );
      assert.throws(
        () => store.createSceneImage(campaignA.id, {
          mimeType: SceneImagesSuite.MimeWebp,
          dataBase64: oversizedWebp,
          prompt: SceneImagesSuite.ScenePromptOne,
          model: SceneImagesSuite.ModelId,
        }),
        (error) => error instanceof RangeError && error.statusCode === AvatarImage.Settings.PayloadTooLargeStatus,
      );
      assert.throws(
        () => store.createSceneImage(campaignA.id, {
          mimeType: SceneImagesSuite.MimePng,
          dataBase64: webpBase64,
          prompt: SceneImagesSuite.ScenePromptOne,
          model: SceneImagesSuite.ModelId,
        }),
        RangeError,
      );
      assert.throws(
        () => store.createSceneImage(campaignA.id, {
          mimeType: SceneImagesSuite.MimeSvg,
          dataBase64: Buffer.from(SceneImagesSuite.SvgPayloadText).toString(SceneImagesSuite.EncodingBase64),
          prompt: SceneImagesSuite.ScenePromptOne,
          model: SceneImagesSuite.ModelId,
        }),
        RangeError,
      );
      assert.throws(
        () => store.createSceneImage(campaignA.id, {
          mimeType: SceneImagesSuite.MimeWebp,
          dataBase64: SceneImagesSuite.BadBase64,
          prompt: SceneImagesSuite.ScenePromptOne,
          model: SceneImagesSuite.ModelId,
        }),
        RangeError,
      );
      assert.throws(
        () => store.createSceneImage(campaignA.id, {
          mimeType: SceneImagesSuite.MimeWebp,
          dataBase64: webpBase64,
          prompt: SceneImagesSuite.ScenePromptOne,
          model: SceneImagesSuite.ModelId,
          unknownKey: true,
        }),
        TypeError,
      );
      assert.throws(
        () => store.updateSceneImage(campaignA.id, firstImage.id, {
          mimeType: SceneImagesSuite.MimeWebp,
          dataBase64: webpBase64,
          prompt: SceneImagesSuite.ScenePromptOne,
          model: SceneImagesSuite.ModelId,
          turnId: null,
        }),
        TypeError,
      );
      const eightRefIds = charactersA.slice(SceneImagesSuite.Zero, SceneImagesSuite.Eight).map((character) => character.id);
      const eightRefImage = store.createSceneImage(campaignA.id, {
        mimeType: SceneImagesSuite.MimeWebp,
        dataBase64: webpBase64,
        prompt: SceneImagesSuite.ScenePromptOne,
        model: SceneImagesSuite.ModelId,
        referenceCharacterIds: eightRefIds,
      });
      assert.deepEqual(eightRefImage.referenceCharacterIds, eightRefIds);

      const updatedEightRefImage = store.updateSceneImage(campaignA.id, eightRefImage.id, {
        mimeType: SceneImagesSuite.MimeWebp,
        dataBase64: webpBase64,
        prompt: SceneImagesSuite.ScenePromptUpdated,
        model: SceneImagesSuite.ModelId,
        referenceCharacterIds: eightRefIds,
      });
      assert.deepEqual(updatedEightRefImage.referenceCharacterIds, eightRefIds);

      assert.throws(
        () => store.updateSceneImage(campaignA.id, eightRefImage.id, {
          mimeType: SceneImagesSuite.MimeWebp,
          dataBase64: webpBase64,
          prompt: SceneImagesSuite.ScenePromptUpdated,
          model: SceneImagesSuite.ModelId,
          referenceCharacterIds: charactersA.map((character) => character.id),
        }),
        (error) => error instanceof RangeError && error.message === SceneImagesSuite.ExpectedReferenceLimitError,
      );

      assert.equal(store.deleteSceneImage(campaignA.id, eightRefImage.id), true);

      assert.throws(
        () => store.createSceneImage(campaignA.id, {
          mimeType: SceneImagesSuite.MimeWebp,
          dataBase64: webpBase64,
          prompt: SceneImagesSuite.ScenePromptOne,
          model: SceneImagesSuite.ModelId,
          referenceCharacterIds: charactersA.map((character) => character.id),
        }),
        (error) => error instanceof RangeError && error.message === SceneImagesSuite.ExpectedReferenceLimitError,
      );
      assert.throws(
        () => store.createSceneImage(campaignA.id, {
          mimeType: SceneImagesSuite.MimeWebp,
          dataBase64: webpBase64,
          prompt: SceneImagesSuite.ScenePromptOne,
          model: SceneImagesSuite.ModelId,
          referenceCharacterIds: [foreignCharacter.id],
        }),
        RangeError,
      );
      assert.throws(
        () => store.createSceneImage(campaignB.id, {
          mimeType: SceneImagesSuite.MimeWebp,
          dataBase64: webpBase64,
          prompt: SceneImagesSuite.ScenePromptOne,
          model: SceneImagesSuite.ModelId,
          usedPreviousSceneImageId: firstImage.id,
        }),
        RangeError,
      );
      assert.throws(
        () => store.updateSceneImage(campaignA.id, firstImage.id, {
          mimeType: SceneImagesSuite.MimeWebp,
          dataBase64: webpBase64,
          prompt: SceneImagesSuite.ScenePromptOne,
          model: SceneImagesSuite.ModelId,
          usedPreviousSceneImageId: firstImage.id,
        }),
        RangeError,
      );
      assert.throws(
        () => store.createSceneImage(campaignA.id, {
          mimeType: SceneImagesSuite.MimeWebp,
          dataBase64: webpBase64,
          prompt: SceneImagesSuite.ScenePromptOne,
          model: SceneImagesSuite.ModelId,
          width: SceneImagesSuite.BadDimensionZero,
        }),
        RangeError,
      );
      assert.throws(
        () => store.createSceneImage(campaignA.id, {
          mimeType: SceneImagesSuite.MimeWebp,
          dataBase64: webpBase64,
          prompt: SceneImagesSuite.ScenePromptOne,
          model: SceneImagesSuite.ModelId,
          height: SceneImagesSuite.BadDimensionFloat,
        }),
        RangeError,
      );

      const foreignTurn = store.commitStandaloneAssistantTurn({
        campaignId: campaignB.id,
        assistantTurn: {
          mode: TurnMode.Encounter,
          rawText: SceneImagesSuite.StandaloneBeatOne,
          sceneNumber: SceneImagesSuite.One,
        },
        assistantBeats: [{
          speakerType: SpeakerType.Narrator,
          speakerName: SceneImagesSuite.NarratorName,
          text: SceneImagesSuite.StandaloneBeatOne,
        }],
        nextSceneState: campaignB.sceneState,
        sceneStateBefore: campaignB.sceneState,
      }).assistantTurn;
      assert.throws(
        () => store.createSceneImage(campaignA.id, {
          mimeType: SceneImagesSuite.MimeWebp,
          dataBase64: webpBase64,
          prompt: SceneImagesSuite.ScenePromptOne,
          model: SceneImagesSuite.ModelId,
          turnId: foreignTurn.id,
        }),
        RangeError,
      );

      const pageOne = store.listSceneImages(campaignA.id, { limit: SceneImagesSuite.Two });
      assert.equal(pageOne.total, SceneImagesSuite.Three);
      assert.equal(pageOne.items.length, SceneImagesSuite.Two);
      assert.notEqual(pageOne.nextCursor, null);
      const pageTwo = store.listSceneImages(campaignA.id, {
        limit: SceneImagesSuite.Two,
        beforeId: pageOne.nextCursor,
      });
      assert.equal(pageTwo.items.length, SceneImagesSuite.One);
      assert.equal(pageTwo.nextCursor, null);
      const sceneTwoOnly = store.listSceneImages(campaignA.id, { sceneNumber: SceneImagesSuite.Two });
      assert.equal(sceneTwoOnly.total, SceneImagesSuite.One);
      assert.equal(sceneTwoOnly.items[SceneImagesSuite.Zero].id, thirdImage.id);
      assert.throws(() => store.listSceneImages(campaignA.id, { badKey: true }), TypeError);

      const seqBeforeDelete = store.getLocalChangeSeq();
      assert.equal(store.deleteSceneImage(campaignA.id, SceneImagesSuite.UnknownId), false);
      assert.equal(store.getLocalChangeSeq(), seqBeforeDelete);
      assert.equal(store.deleteSceneImage(campaignA.id, firstImage.id), true);
      assert.equal(store.getLocalChangeSeq(), seqBeforeDelete + SceneImagesSuite.One);
      assert.equal(store.getSceneImage(campaignA.id, firstImage.id), null);

      const survivingSecond = store.getSceneImage(campaignA.id, secondImage.id);
      assert.notEqual(survivingSecond, null);
      assert.equal(survivingSecond.usedPreviousSceneImageId, null);
    } finally {
      store.close();
    }
  });

  it('attaches sceneImages across turn loaders, paginates openingSceneImages, and cascades on turn delete or replace', () => {
    const store = new SqliteStore(SceneImagesSuite.InMemoryDb);
    try {
      const campaign = store.createCampaign({ title: SceneImagesSuite.CampaignTitleA });
      const webpBase64 = makeBase64Image(SceneImagesSuite.WebpHeaderBytes);

      const openingImage = store.createSceneImage(campaign.id, {
        mimeType: SceneImagesSuite.MimeWebp,
        dataBase64: webpBase64,
        prompt: SceneImagesSuite.OpeningPrompt,
        model: SceneImagesSuite.ModelId,
      });
      assert.equal(openingImage.turnId, null);

      const zeroTurnPage = store.listTurns(campaign.id);
      assert.equal(zeroTurnPage.items.length, SceneImagesSuite.Zero);
      assert.equal(zeroTurnPage.nextCursor, null);
      assert.equal(zeroTurnPage.openingSceneImages.length, SceneImagesSuite.One);
      assert.equal(zeroTurnPage.openingSceneImages[SceneImagesSuite.Zero].id, openingImage.id);

      const firstPair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: SceneImagesSuite.TurnTextOne,
          sceneNumber: SceneImagesSuite.One,
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          speakerName: SceneImagesSuite.PlayerName,
          text: SceneImagesSuite.TurnTextOne,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: SceneImagesSuite.AssistantBeatOne,
          sceneNumber: SceneImagesSuite.One,
        },
        assistantBeats: [{
          speakerType: SpeakerType.Narrator,
          speakerName: SceneImagesSuite.NarratorName,
          text: SceneImagesSuite.AssistantBeatOne,
        }],
        nextSceneState: campaign.sceneState,
        spendIds: [],
      });
      assert.deepEqual(firstPair.userTurn.sceneImages, []);
      assert.deepEqual(firstPair.assistantTurn.sceneImages, []);

      const anchoredToTurnTwo = store.createSceneImage(campaign.id, {
        mimeType: SceneImagesSuite.MimeWebp,
        dataBase64: webpBase64,
        prompt: SceneImagesSuite.ScenePromptOne,
        model: SceneImagesSuite.ModelId,
      });
      assert.equal(anchoredToTurnTwo.turnId, firstPair.assistantTurn.id);

      const fetchedTurn = store.getTurn(campaign.id, firstPair.assistantTurn.id);
      assert.equal(fetchedTurn.sceneImages.length, SceneImagesSuite.One);
      assert.equal(fetchedTurn.sceneImages[SceneImagesSuite.Zero].id, anchoredToTurnTwo.id);

      const latestPair = store.getLatestTurnPair(campaign.id);
      assert.equal(latestPair.assistantTurn.sceneImages.length, SceneImagesSuite.One);

      const regenerable = store.getLatestRegenerableTurn(campaign.id);
      assert.equal(regenerable.assistantTurn.sceneImages.length, SceneImagesSuite.One);

      const beatEditedTurn = store.updateBeatText(
        campaign.id,
        firstPair.assistantTurn.beats[SceneImagesSuite.Zero].id,
        SceneImagesSuite.AssistantBeatEdited,
      );
      assert.equal(beatEditedTurn.sceneImages.length, SceneImagesSuite.One);
      assert.equal(beatEditedTurn.sceneImages[SceneImagesSuite.Zero].id, anchoredToTurnTwo.id);

      const standaloneTurn = store.commitStandaloneAssistantTurn({
        campaignId: campaign.id,
        assistantTurn: {
          mode: TurnMode.Encounter,
          rawText: SceneImagesSuite.StandaloneBeatOne,
          sceneNumber: SceneImagesSuite.One,
        },
        assistantBeats: [{
          speakerType: SpeakerType.Narrator,
          speakerName: SceneImagesSuite.NarratorName,
          text: SceneImagesSuite.StandaloneBeatOne,
        }],
        nextSceneState: campaign.sceneState,
        sceneStateBefore: campaign.sceneState,
      }).assistantTurn;
      assert.deepEqual(standaloneTurn.sceneImages, []);

      const anchoredToTurnThree = store.createSceneImage(campaign.id, {
        mimeType: SceneImagesSuite.MimeWebp,
        dataBase64: webpBase64,
        prompt: SceneImagesSuite.ScenePromptTwo,
        model: SceneImagesSuite.ModelId,
      });
      assert.equal(anchoredToTurnThree.turnId, standaloneTurn.id);

      const newestPage = store.listTurns(campaign.id, { limit: SceneImagesSuite.Two });
      assert.equal(newestPage.total, SceneImagesSuite.Three);
      assert.notEqual(newestPage.nextCursor, null);
      assert.deepEqual(newestPage.openingSceneImages, []);
      assert.equal(newestPage.items[SceneImagesSuite.Zero].sceneImages[SceneImagesSuite.Zero].id, anchoredToTurnThree.id);
      assert.equal(newestPage.items[SceneImagesSuite.One].sceneImages[SceneImagesSuite.Zero].id, anchoredToTurnTwo.id);

      const oldestPage = store.listTurns(campaign.id, {
        limit: SceneImagesSuite.Two,
        beforeSeq: newestPage.nextCursor,
      });
      assert.equal(oldestPage.nextCursor, null);
      assert.equal(oldestPage.openingSceneImages.length, SceneImagesSuite.One);
      assert.equal(oldestPage.openingSceneImages[SceneImagesSuite.Zero].id, openingImage.id);

      const replaced = store.replaceStandaloneAssistantTurn({
        campaignId: campaign.id,
        previousAssistantTurnId: standaloneTurn.id,
        assistantTurn: {
          mode: TurnMode.Encounter,
          rawText: SceneImagesSuite.StandaloneBeatReplaced,
          sceneNumber: SceneImagesSuite.One,
        },
        assistantBeats: [{
          speakerType: SpeakerType.Narrator,
          speakerName: SceneImagesSuite.NarratorName,
          text: SceneImagesSuite.StandaloneBeatReplaced,
        }],
        nextSceneState: campaign.sceneState,
        sceneStateBefore: campaign.sceneState,
      });
      assert.deepEqual(replaced.assistantTurn.sceneImages, []);
      assert.equal(store.getSceneImage(campaign.id, anchoredToTurnThree.id), null);

      const anchoredToReplaced = store.createSceneImage(campaign.id, {
        mimeType: SceneImagesSuite.MimeWebp,
        dataBase64: webpBase64,
        prompt: SceneImagesSuite.TurnTextThree,
        model: SceneImagesSuite.ModelId,
      });
      assert.equal(anchoredToReplaced.turnId, replaced.assistantTurn.id);
      store.deleteLastAssistantTurn(campaign.id);
      assert.equal(store.getSceneImage(campaign.id, anchoredToReplaced.id), null);

      store.deleteLastAssistantTurn(campaign.id);
      assert.equal(store.getSceneImage(campaign.id, anchoredToTurnTwo.id), null);
      const regeneratedAssistant = store.commitAssistantTurn({
        campaignId: campaign.id,
        userTurnId: firstPair.userTurn.id,
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: SceneImagesSuite.AssistantBeatRegenerated,
          sceneNumber: SceneImagesSuite.One,
        },
        assistantBeats: [{
          speakerType: SpeakerType.Narrator,
          speakerName: SceneImagesSuite.NarratorName,
          text: SceneImagesSuite.AssistantBeatRegenerated,
        }],
        nextSceneState: campaign.sceneState,
        spendIds: [],
      });
      assert.deepEqual(regeneratedAssistant.sceneImages, []);

      const anchoredToRegenerated = store.createSceneImage(campaign.id, {
        mimeType: SceneImagesSuite.MimeWebp,
        dataBase64: webpBase64,
        prompt: SceneImagesSuite.ScenePromptOne,
        model: SceneImagesSuite.ModelId,
      });
      assert.equal(anchoredToRegenerated.turnId, regeneratedAssistant.id);

      store.deleteLastTurnPair(campaign.id);
      assert.equal(store.getSceneImage(campaign.id, anchoredToRegenerated.id), null);
      assert.notEqual(store.getSceneImage(campaign.id, openingImage.id), null);
    } finally {
      store.close();
    }
  });

  it('validates scenario.visualStyle in BuilderDraft and rejects malformed values loudly', () => {
    const validDraft = BuilderDraft.validateInput({
      title: SceneImagesSuite.CampaignTitleA,
      draft: {
        scenario: {
          title: SceneImagesSuite.CampaignTitleA,
          visualStyle: {
            stylePreset: VisualStylePreset.CinematicPortrait,
            customStyle: SceneImagesSuite.CustomStylePadded,
            aspectRatio: ImageAspectRatio.Landscape4x3,
          },
        },
      },
    });
    assert.deepEqual(validDraft.draft.scenario.visualStyle, {
      stylePreset: VisualStylePreset.CinematicPortrait,
      customStyle: SceneImagesSuite.CustomStyleTrimmed,
      aspectRatio: ImageAspectRatio.Landscape4x3,
    });

    assert.throws(
      () => BuilderDraft.validateInput({
        draft: {
          scenario: {
            visualStyle: { unknownKey: true },
          },
        },
      }),
      TypeError,
    );
      assert.throws(
      () => BuilderDraft.validateInput({
        draft: {
          scenario: {
            visualStyle: { aspectRatio: SceneImagesSuite.UnknownEnumValue },
          },
        },
      }),
      RangeError,
    );
  });

  it('enforces monotonic created_at across rapid bursts and turn/scene consistency guards', () => {
    const store = new SqliteStore(SceneImagesSuite.InMemoryDb);
    try {
      const campaign = store.createCampaign({ title: SceneImagesSuite.CampaignTitleA });
      const webpBase64 = makeBase64Image(SceneImagesSuite.WebpHeaderBytes);

      const openingExplicitNull = store.createSceneImage(campaign.id, {
        mimeType: SceneImagesSuite.MimeWebp,
        dataBase64: webpBase64,
        prompt: SceneImagesSuite.OpeningPrompt,
        model: SceneImagesSuite.ModelId,
        turnId: null,
      });
      assert.equal(openingExplicitNull.turnId, null);

      const committedPair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: SceneImagesSuite.TurnTextOne,
          sceneNumber: SceneImagesSuite.One,
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          speakerName: SceneImagesSuite.PlayerName,
          text: SceneImagesSuite.TurnTextOne,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: SceneImagesSuite.AssistantBeatOne,
          sceneNumber: SceneImagesSuite.One,
        },
        assistantBeats: [{
          speakerType: SpeakerType.Narrator,
          speakerName: SceneImagesSuite.NarratorName,
          text: SceneImagesSuite.AssistantBeatOne,
        }],
        nextSceneState: campaign.sceneState,
        spendIds: [],
      });

      assert.throws(
        () => store.createSceneImage(campaign.id, {
          mimeType: SceneImagesSuite.MimeWebp,
          dataBase64: webpBase64,
          prompt: SceneImagesSuite.OpeningPrompt,
          model: SceneImagesSuite.ModelId,
          turnId: null,
        }),
        RangeError,
      );
      assert.throws(
        () => store.createSceneImage(campaign.id, {
          mimeType: SceneImagesSuite.MimeWebp,
          dataBase64: webpBase64,
          prompt: SceneImagesSuite.ScenePromptOne,
          model: SceneImagesSuite.ModelId,
          turnId: committedPair.assistantTurn.id,
          sceneNumber: SceneImagesSuite.Two,
        }),
        RangeError,
      );
      assert.throws(
        () => store.createSceneImage(campaign.id, {
          mimeType: SceneImagesSuite.MimeWebp,
          dataBase64: webpBase64,
          prompt: SceneImagesSuite.ScenePromptOne,
          model: SceneImagesSuite.ModelId,
          sceneNumber: SceneImagesSuite.Two,
        }),
        RangeError,
      );

      const createdBurst = [];
      for (let burstIndex = SceneImagesSuite.Zero; burstIndex < SceneImagesSuite.BurstImageCount; burstIndex += SceneImagesSuite.One) {
        const createdImage = store.createSceneImage(campaign.id, {
          mimeType: SceneImagesSuite.MimeWebp,
          dataBase64: webpBase64,
          prompt: `${SceneImagesSuite.ScenePromptOne}${SceneImagesSuite.Space}${burstIndex}`,
          model: SceneImagesSuite.ModelId,
        });
        assert.equal(createdImage.turnId, committedPair.assistantTurn.id);
        assert.equal(createdImage.sceneNumber, SceneImagesSuite.One);
        if (burstIndex > SceneImagesSuite.Zero) {
          assert.equal(createdImage.createdAt > createdBurst[burstIndex - SceneImagesSuite.One].createdAt, true);
        }
        createdBurst.push(createdImage);
      }

      const latestInScene = store.getLatestSceneImageForScene(campaign.id, SceneImagesSuite.One);
      assert.equal(latestInScene.id, createdBurst[createdBurst.length - SceneImagesSuite.One].id);

      const turnsPage = store.listTurns(campaign.id);
      const listedAssistant = turnsPage.items[SceneImagesSuite.Zero];
      assert.deepEqual(
        listedAssistant.sceneImages.map((image) => image.id),
        createdBurst.map((image) => image.id),
      );
    } finally {
      store.close();
    }
  });
});
