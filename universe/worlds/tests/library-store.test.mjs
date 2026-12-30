import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { describe, it } from 'node:test';
import { AvatarImage } from '../src/store/AvatarImage.mjs';
import { CharacterCard } from '../src/store/CharacterCard.mjs';
import { CharacterTemplate } from '../src/store/CharacterTemplate.mjs';
import { ConflictError } from '../src/store/ConflictError.mjs';
import { LibraryStore } from '../src/store/LibraryStore.mjs';
import { RuleDefaults } from '../src/store/RuleDefaults.mjs';
import { SchemaUpgrades } from '../src/store/SchemaUpgrades.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { WorldStateStore } from '../src/store/WorldStateStore.mjs';
import { WorldTemplate } from '../src/store/WorldTemplate.mjs';
import { WorldTemplateSeeds } from '../src/store/WorldTemplateSeeds.mjs';
import { AvatarToken } from '../src/store/enums/AvatarToken.mjs';
import { CharacterTemplateRole } from '../src/store/enums/CharacterTemplateRole.mjs';
import { CharacterTier } from '../src/store/enums/CharacterTier.mjs';
import { EntityRefKind } from '../src/store/enums/EntityRefKind.mjs';
import { EntryKind } from '../src/store/enums/EntryKind.mjs';
import { LoreCategory } from '../src/store/enums/LoreCategory.mjs';
import { RelationshipFacetKind } from '../src/store/enums/RelationshipFacetKind.mjs';
import { RelationshipFacetStrength } from '../src/store/enums/RelationshipFacetStrength.mjs';
import { RelationshipMilestoneWeight } from '../src/store/enums/RelationshipMilestoneWeight.mjs';
import { TemplateVariableType } from '../src/store/enums/TemplateVariableType.mjs';
import { WorldStateVisibility } from '../src/store/enums/WorldStateVisibility.mjs';

const Fixture = Object.freeze({
  MemoryDb: ':memory:',
  TempPrefix: 'worlds-library-store-test-',
  FreshDbName: 'fresh-library.sqlite',
  UpgradeDbName: 'v14-upgrade.sqlite',
  PersistDbName: 'starter-persist.sqlite',
  ExpectedLatestVersion: 35,
  VersionFourteen: 14,
  Zero: 0,
  One: 1,
  Two: 2,
  Four: 4,
  Six: 6,
  SixtyOne: 61,
  MaxLabelOverflow: 81,
  MaxWeightOverflow: 10001,
  DefinitionChunkLength: 3900,
  SecretChunkLength: 1950,
  LongOverrideLength: 200,
  WebpPaddingBytes: 12,
  PngPaddingBytes: 8,
  FillerChar: 'a',
  EmptyText: '',
  PragmaUserVersionSql: 'PRAGMA user_version',
  SetVersionFourteenSql: 'PRAGMA user_version = 14',
  DropV15Sql: `
    DROP INDEX IF EXISTS idx_characters_source_template_id;
    ALTER TABLE characters DROP COLUMN source_template_id;
    DROP TABLE IF EXISTS character_template_avatars;
    DROP TABLE IF EXISTS character_templates;
    DROP TABLE IF EXISTS world_templates;
    DELETE FROM settings WHERE key = 'worldTemplatesSeeded';
  `,
  ExpectedStarterKeys: Object.freeze([
    'grounded-medieval-fantasy',
    'guild-dungeon-expedition',
    'module-tactical-magic',
    'module-multi-guild-politics',
    'module-biome-encounters',
    'module-feudal-marriage-polygyny',
  ]),
  ForbiddenSeedPatterns: Object.freeze([
    /\byen\b/i,
    /¥/,
    /\{\{user\}\}/i,
    /[<>]/,
    /\bservant\b/i,
    /\belyndor\b/i,
  ]),
  UnknownEnumText: 'not-a-valid-enum',
  PlayerRoleLabel: 'Player Persona',
  CastRoleLabel: 'Cast Card',
  TextTypeLabel: 'Text',
  SelectTypeLabel: 'Select',
  MultilineTypeLabel: 'Multiline',
  PlayerRoleLabelLower: 'player persona',
  CastRoleLabelUpper: 'CAST CARD',
  SelectTypeLabelMixed: 'SeLeCt',
  CampaignTitle: 'Iron Crown Chronicles',
  WizardCampaignTitle: 'Wizard Library Campaign',
  CharacterSlug: 'mira-vale',
  CharacterName: 'Mira Vale',
  PlayerSlug: 'rowan-ash',
  PlayerName: 'Rowan Ash',
  CastSlug: 'ser-corvus',
  CastName: 'Ser Corvus',
  CastLabel: 'Ser Corvus (Starter)',
  PlayerLabel: 'Rowan Ash (Default Hero)',
  RenamedLabel: 'Ser Corvus Edited',
  MimeWebp: AvatarImage.Settings.MimeWebp,
  MimePng: AvatarImage.Settings.MimePng,
  AvatarPrompt: 'Oil painting portrait of a weathered knight in lamplight.',
  CampaignAvatarPrompt: 'Warm ink portrait in tavern light.',
  InvalidMagicBytes: Buffer.from('not-an-image-payload'),
  ValidTemplateName: 'Ashen Frontier',
  UpdatedTemplateName: 'Ashen Frontier Revised',
  CustomCopyName: 'Silver Basin Variant',
  RolledBackTemplateName: 'Rolled Back Realm',
  TemplateDescription: 'A windswept borderland of watchtowers and salt marshes.',
  TemplateTagPrimary: 'frontier',
  TemplateTagSecondary: 'gritty',
  EntryTermOne: 'Salt Watch',
  EntryTermTwo: 'Iron Toll',
  EntryDefinitionOne: 'Border garrison watching [[frontier_name]] roads.',
  EntryDefinitionTwo: 'Customs levy paid in [[currency_unit]].',
  EntrySecretOne: 'Smugglers bribe gate clerks at dusk.',
  VariableKeyFrontier: 'frontier_name',
  VariableLabelFrontier: 'Frontier Name',
  VariableDefaultFrontier: 'The Grey Marches',
  VariableLabelCurrency: 'Currency Unit',
  VariableKeyAlpha: 'alpha',
  VariableKeyBeta: 'beta',
  VariableKeyOptionalAlias: 'alias_token',
  VariableDefaultConstructor: 'Custom Constructor Label',
  AlphaOverrideRecursive: '[[beta]]',
  BetaValue: 'EXPANDED_VALUE',
  UnknownPlaceholderText: 'Uses [[missing_key]] and [[constructor]] and [[toString]].',
  UnknownPlaceholderKey: 'missing_key',
  ConstructorKey: 'constructor',
  ToStringKey: 'toString',
  ProtoOverrideJson: '{"__proto__":"polluted"}',
  InvalidVariableKeys: Object.freeze(['Bad-Key', '1abc', '_leading', 'has space']),
  SelectKey: 'magic_law',
  SelectLabel: 'Magic Law',
  SelectOptionOne: 'Licensed by guilds',
  SelectOptionTwo: 'Outlawed by crown',
  SelectOutsideOption: 'Unrestricted',
  ForbiddenCharsSamples: Object.freeze(['Bad <tag>', 'Bad >tag', 'Has\tTab', 'Line\u2028Sep']),
  UnknownDefaultsKey: 'unsupportedSection',
  UnknownRuleId: 'Z999',
  RuleIdK1: 'K1',
  RuleIdD1: 'D1',
  EncounterSpeciesLabel: 'Human',
  EncounterWeightValid: 50,
  NarratorNameMixed: '  NaRrAtOr ',
  NarratorSlug: 'narrator',
  InvalidSlugs: Object.freeze(['Bad Slug', '-leading', 'UPPER', 'bad!slug']),
  NonAsciiName: 'アイリス・星影',
  LegacyFieldPersona: 'persona',
  LegacyFieldVoiceNotes: 'voiceNotes',
  LegacyFieldValue: 'Old text',
  FiledFactIdSample: 'F42',
  FactFieldHair: 'hair',
  HairText: 'Dark braided hair',
  PersonalityText: 'Measured, dryly humorous, and stubbornly loyal.',
  LorebookRelationshipAbout: 'Rowan Ash',
  LorebookRelationshipText: 'Owes Rowan a blood debt from the river crossing.',
  LorebookTraitText: 'Checks every doorway twice before sitting.',
  MissingId: '00000000-0000-0000-0000-000000000000',
  RollbackErrorMessage: 'Force transaction rollback',
  BadCursor: 'not-valid-cursor!!!',
  SearchWildcardTemplateName: '100% Pure_Wildcard Realm',
  SearchWildcardQuery: '100% Pure_',
  SearchNoMatchQuery: 'definitely-no-match-xyz',
  TermPrefix: 'Lore Entry ',
  DefinitionPrefix: 'Detailed note for entry ',
  CardEntryPrefix: 'Observed habit number ',
  PageSizeTwo: 2,
  PageSizeThree: 3,
  GlossaryLimitExceededCount: 81,
  CardEntryLimitExceededCount: 41,
  EncounterRegionNotes: 'Fog-bound coastal trade posts.',
  EncounterGenderLabel: 'Woman',
  EncounterAgeLabel: 'Adult',
  EncounterStanceLabel: 'Guarded',
  StarterEditName: 'User Customized Starter',
  UnknownStarterKey: 'nonexistent-starter-key',
  MultilineKey: 'multi_note',
  MultilineLabel: 'Multiline Note',
  MultilineOverrideValue: 'Line one\nLine two',
  AlphaToken: '[[alpha]]',
  AliasToken: '[[alias_token]]',
  MultiNoteToken: '[[multi_note]]',
  OverflowEntryTerm: 'Overflow [[beta]]',
  OptionalEntryTerm: 'Optional Entry',
  OptionalEntryDefinition: 'Excluded by default.',
  SinglePassDefPrefix: 'Single-pass test [[alpha]] ',
  ConstructorDefTemplate: 'Value is [[constructor]].',
  ConstructorDefPrefix: 'Value is ',
  PeriodSuffix: '.',
  RuleToggleTrueSuffix: ':true',
  RuleToggleFalseSuffix: ':false',
  AliasPrefix: 'Alias',
  AliasSearchTarget: 'Alias3',
  AngleBracketCampaignTitle: 'Chronicles of <Eldoria>',
  SanitizedAngleBracketLabel: 'Ser Corvus (Chronicles of  Eldoria)',
  NumericLabel: 12345,
  ControlWhitespaceLabel: '\t\n',
  DirectionEntryCount: 5,
  CopyableTraitCount: 36,
  DirectionEntryPrefix: 'Stage direction note ',
  CursorGarbageSuffix: '!!!',
  CursorUtf8: 'utf8',
  CursorBase64Url: 'base64url',
  ExtraCursorKey: 'extra',
  ExtraCursorValue: 'unexpected',
  CursorTimestampSample: '2026-12-15T00:00:00.000Z',
});

/**
 * @param {import('node:test').TestContext} testContext
 * @returns {string}
 * @throws {Error}
 */
function createTempDir(testContext) {
  const dirPath = fs.mkdtempSync(path.join(os.tmpdir(), Fixture.TempPrefix));
  testContext.after(() => {
    fs.rmSync(dirPath, { recursive: true, force: true });
  });
  return dirPath;
}

/**
 * @param {string} mimeType
 * @param {number} paddingBytes
 * @returns {Buffer}
 */
function buildImageBytes(mimeType, paddingBytes) {
  const padding = Buffer.alloc(paddingBytes, Fixture.One);
  if (mimeType === AvatarImage.Settings.MimeWebp) {
    const header = Buffer.from([
      ...AvatarImage.Settings.WebpRiffBytes,
      Fixture.Zero,
      Fixture.Zero,
      Fixture.Zero,
      Fixture.Zero,
      ...AvatarImage.Settings.WebpBrandBytes,
    ]);
    return Buffer.concat([header, padding]);
  }
  return Buffer.concat([Buffer.from(AvatarImage.Settings.PngSignatureBytes), padding]);
}

/**
 * @param {string} dbPath
 * @returns {number}
 * @throws {Error}
 */
function readUserVersion(dbPath) {
  const rawDb = new DatabaseSync(dbPath);
  try {
    return Number(rawDb.prepare(Fixture.PragmaUserVersionSql).get().user_version);
  } finally {
    rawDb.close();
  }
}

describe('Library enums (CharacterTemplateRole & TemplateVariableType)', () => {
  it('validates values, exposes labels, and resolves fromName cleanly', () => {
    assert.equal(CharacterTemplateRole.label(CharacterTemplateRole.Player), Fixture.PlayerRoleLabel);
    assert.equal(CharacterTemplateRole.label(CharacterTemplateRole.Cast), Fixture.CastRoleLabel);
    assert.equal(CharacterTemplateRole.fromName(Fixture.PlayerRoleLabelLower), CharacterTemplateRole.Player);
    assert.equal(CharacterTemplateRole.fromName(Fixture.CastRoleLabelUpper), CharacterTemplateRole.Cast);
    assert.equal(CharacterTemplateRole.fromName(Fixture.UnknownEnumText), null);
    assert.throws(() => CharacterTemplateRole.label(Fixture.UnknownEnumText), RangeError);

    assert.equal(TemplateVariableType.label(TemplateVariableType.Text), Fixture.TextTypeLabel);
    assert.equal(TemplateVariableType.label(TemplateVariableType.Select), Fixture.SelectTypeLabel);
    assert.equal(TemplateVariableType.label(TemplateVariableType.Multiline), Fixture.MultilineTypeLabel);
    assert.equal(TemplateVariableType.fromName(Fixture.SelectTypeLabelMixed), TemplateVariableType.Select);
    assert.equal(TemplateVariableType.fromName(Fixture.UnknownEnumText), null);
    assert.throws(() => TemplateVariableType.label(Fixture.UnknownEnumText), RangeError);
  });
});

describe('Schema v15, starter seeding & v14 -> v15 upgrade', () => {
  it('boots a fresh database at v15 with all 6 clean starter templates and zero seq bump', (testContext) => {
    const tempDir = createTempDir(testContext);
    const dbPath = path.join(tempDir, Fixture.FreshDbName);
    const store = new SqliteStore(dbPath);
    try {
      assert.equal(SchemaUpgrades.Latest, Fixture.ExpectedLatestVersion);
      assert.equal(readUserVersion(dbPath), Fixture.ExpectedLatestVersion);
      assert.equal(store.getLocalChangeSeq(), Fixture.Zero);

      const listed = store.listWorldTemplates({ limit: Fixture.Six });
      assert.equal(listed.total, Fixture.Six);
      assert.equal(listed.nextCursor, null);
      const seededKeys = listed.items.map((item) => item.builtinKey).sort();
      assert.deepEqual(seededKeys, [...Fixture.ExpectedStarterKeys].sort());

      const seeds = WorldTemplateSeeds.load({ ruleDefaults: new RuleDefaults() });
      assert.equal(seeds.length, Fixture.Six);

      for (const summary of listed.items) {
        const fullTemplate = store.getWorldTemplate(summary.id);
        assert.notEqual(fullTemplate, null);
        const resolved = WorldTemplate.resolve(fullTemplate, {
          selectedEntryIds: fullTemplate.entries.map((entry) => entry.id),
        });
        assert.deepEqual(resolved.warnings, []);
        assert.deepEqual(resolved.errors, []);

        const serialized = JSON.stringify(fullTemplate);
        for (const forbiddenPattern of Fixture.ForbiddenSeedPatterns) {
          assert.equal(
            forbiddenPattern.test(serialized),
            false,
            `Seed ${fullTemplate.builtinKey} matched forbidden pattern ${forbiddenPattern}`,
          );
        }
      }
    } finally {
      store.close();
    }

    const reopened = new SqliteStore(dbPath);
    try {
      assert.equal(reopened.getLocalChangeSeq(), Fixture.Zero);
      assert.equal(reopened.listWorldTemplates().total, Fixture.Six);
    } finally {
      reopened.close();
    }
  });

  it('upgrades an existing v14 database with campaigns, characters, and avatars without crashing and stays idempotent', (testContext) => {
    const tempDir = createTempDir(testContext);
    const dbPath = path.join(tempDir, Fixture.UpgradeDbName);
    let campaignId;
    let characterId;
    let seqBeforeUpgrade;
    const avatarBytes = buildImageBytes(Fixture.MimeWebp, Fixture.WebpPaddingBytes);

    const seedStore = new SqliteStore(dbPath);
    try {
      const campaign = seedStore.createCampaign({ title: Fixture.CampaignTitle });
      campaignId = campaign.id;
      const character = seedStore.createCharacter(campaignId, {
        slug: Fixture.CharacterSlug,
        name: Fixture.CharacterName,
      });
      characterId = character.id;
      seedStore.upsertCharacterAvatar(campaignId, characterId, {
        mimeType: Fixture.MimeWebp,
        imageBlob: avatarBytes,
        prompt: Fixture.CampaignAvatarPrompt,
      });
      seqBeforeUpgrade = seedStore.getLocalChangeSeq();
    } finally {
      seedStore.close();
    }

    const rawDb = new DatabaseSync(dbPath);
    try {
      rawDb.exec(Fixture.DropV15Sql);
      rawDb.exec(Fixture.SetVersionFourteenSql);
    } finally {
      rawDb.close();
    }
    assert.equal(readUserVersion(dbPath), Fixture.VersionFourteen);

    const upgradedStore = new SqliteStore(dbPath);
    try {
      assert.equal(readUserVersion(dbPath), Fixture.ExpectedLatestVersion);
      assert.equal(upgradedStore.getLocalChangeSeq(), seqBeforeUpgrade);
      assert.equal(upgradedStore.listWorldTemplates().total, Fixture.Six);

      const preservedCampaign = upgradedStore.getCampaign(campaignId);
      assert.equal(preservedCampaign.title, Fixture.CampaignTitle);
      const preservedCharacter = upgradedStore.getCharacter(campaignId, characterId);
      assert.equal(preservedCharacter.name, Fixture.CharacterName);
      assert.equal(preservedCharacter.sourceTemplateId, null);
      const preservedAvatar = upgradedStore.getCharacterAvatar(campaignId, characterId);
      assert.notEqual(preservedAvatar, null);
      assert.deepEqual(preservedAvatar.imageBlob, avatarBytes);
    } finally {
      upgradedStore.close();
    }

    const checkDb = new DatabaseSync(dbPath);
    try {
      const stepFifteen = SchemaUpgrades.steps.find(
        (step) => step.version === SchemaUpgrades.Settings.LibraryStepVersion,
      );
      stepFifteen.apply(checkDb);
      assert.equal(
        SchemaUpgrades.hasColumn(
          checkDb,
          SchemaUpgrades.Settings.CharactersTable,
          SchemaUpgrades.Settings.SourceTemplateIdColumn,
        ),
        true,
      );
    } finally {
      checkDb.close();
    }

    const reopened = new SqliteStore(dbPath);
    try {
      assert.equal(reopened.getLocalChangeSeq(), seqBeforeUpgrade);
      assert.equal(reopened.listWorldTemplates().total, Fixture.Six);
    } finally {
      reopened.close();
    }
  });

  it('never resurrects deleted starters on reopen and restores selectively or with overwrite preserving ids', (testContext) => {
    const tempDir = createTempDir(testContext);
    const dbPath = path.join(tempDir, Fixture.PersistDbName);
    let deletedKey;
    let modifiedId;
    let modifiedKey;

    const firstOpen = new SqliteStore(dbPath);
    try {
      const items = firstOpen.listWorldTemplates({ limit: Fixture.Six }).items;
      const toDelete = items[Fixture.Zero];
      const toModify = items[Fixture.One];
      deletedKey = toDelete.builtinKey;
      modifiedId = toModify.id;
      modifiedKey = toModify.builtinKey;

      assert.equal(firstOpen.deleteWorldTemplate(toDelete.id), true);
      firstOpen.updateWorldTemplate(modifiedId, { name: Fixture.StarterEditName });
    } finally {
      firstOpen.close();
    }

    const secondOpen = new SqliteStore(dbPath);
    try {
      const seqAfterReopen = secondOpen.getLocalChangeSeq();
      const afterReopen = secondOpen.listWorldTemplates({ limit: Fixture.Six });
      assert.equal(afterReopen.total, Fixture.Six - Fixture.One);
      assert.equal(afterReopen.items.some((item) => item.builtinKey === deletedKey), false);

      const restoreMissing = secondOpen.restoreStarterWorldTemplates();
      assert.equal(restoreMissing.restoredIds.length, Fixture.One);
      assert.equal(restoreMissing.skippedKeys.length, Fixture.Six - Fixture.One);
      assert.equal(restoreMissing.skippedKeys.includes(modifiedKey), true);
      assert.equal(secondOpen.getLocalChangeSeq(), seqAfterReopen + Fixture.One);
      assert.equal(secondOpen.getWorldTemplate(modifiedId).name, Fixture.StarterEditName);

      const seqBeforeNoopRestore = secondOpen.getLocalChangeSeq();
      const noopRestore = secondOpen.restoreStarterWorldTemplates();
      assert.deepEqual(noopRestore.restoredIds, []);
      assert.equal(noopRestore.skippedKeys.length, Fixture.Six);
      assert.equal(secondOpen.getLocalChangeSeq(), seqBeforeNoopRestore);

      const targetedRestore = secondOpen.restoreStarterWorldTemplates({ builtinKey: modifiedKey });
      assert.deepEqual(targetedRestore.restoredIds, [modifiedId]);
      assert.deepEqual(targetedRestore.skippedKeys, []);
      assert.notEqual(secondOpen.getWorldTemplate(modifiedId).name, Fixture.StarterEditName);

      secondOpen.updateWorldTemplate(modifiedId, { name: Fixture.StarterEditName });
      const overwriteRestore = secondOpen.restoreStarterWorldTemplates({ overwriteExisting: true });
      assert.equal(overwriteRestore.restoredIds.length, Fixture.Six);
      assert.equal(overwriteRestore.restoredIds.includes(modifiedId), true);
      assert.deepEqual(overwriteRestore.skippedKeys, []);
      assert.notEqual(secondOpen.getWorldTemplate(modifiedId).name, Fixture.StarterEditName);

      assert.throws(
        () => secondOpen.restoreStarterWorldTemplates({ builtinKey: Fixture.UnknownStarterKey }),
        RangeError,
      );
    } finally {
      secondOpen.close();
    }
  });
});

describe('WorldTemplate validation & resolution break cases', () => {
  it('rejects malformed variables, select mismatches, duplicate terms, forbidden chars, bad defaults, and EncounterConfig overflows', () => {
    const ruleDefaults = new RuleDefaults();

    for (const invalidKey of Fixture.InvalidVariableKeys) {
      assert.throws(
        () => WorldTemplate.validateInput({
          name: Fixture.ValidTemplateName,
          variables: [{ key: invalidKey, label: Fixture.VariableLabelFrontier, type: TemplateVariableType.Text }],
        }, { ruleDefaults }),
        RangeError,
      );
    }

    assert.throws(
      () => WorldTemplate.validateInput({
        name: Fixture.ValidTemplateName,
        variables: [{
          key: Fixture.SelectKey,
          label: Fixture.SelectLabel,
          type: TemplateVariableType.Select,
          options: [Fixture.SelectOptionOne],
        }],
      }, { ruleDefaults }),
      RangeError,
    );

    assert.throws(
      () => WorldTemplate.validateInput({
        name: Fixture.ValidTemplateName,
        variables: [{
          key: Fixture.SelectKey,
          label: Fixture.SelectLabel,
          type: TemplateVariableType.Select,
          options: [Fixture.SelectOptionOne, Fixture.SelectOptionTwo],
          defaultValue: Fixture.SelectOutsideOption,
        }],
      }, { ruleDefaults }),
      RangeError,
    );

    assert.throws(
      () => WorldTemplate.validateInput({
        name: Fixture.ValidTemplateName,
        variables: [{
          key: Fixture.VariableKeyFrontier,
          label: Fixture.VariableLabelFrontier,
          type: TemplateVariableType.Text,
          options: [Fixture.SelectOptionOne],
        }],
      }, { ruleDefaults }),
      RangeError,
    );

    assert.throws(
      () => WorldTemplate.validateInput({
        name: Fixture.ValidTemplateName,
        entries: [
          { term: Fixture.EntryTermOne, definition: Fixture.EntryDefinitionOne },
          { term: Fixture.EntryTermOne.toLowerCase(), definition: Fixture.EntryDefinitionTwo },
        ],
      }, { ruleDefaults }),
      RangeError,
    );

    for (const badSample of Fixture.ForbiddenCharsSamples) {
      assert.throws(
        () => WorldTemplate.validateInput({ name: badSample }, { ruleDefaults }),
        RangeError,
      );
      assert.throws(
        () => WorldTemplate.validateInput({
          name: Fixture.ValidTemplateName,
          entries: [{ term: Fixture.EntryTermOne, definition: badSample }],
        }, { ruleDefaults }),
        RangeError,
      );
    }

    assert.throws(
      () => WorldTemplate.validateInput({
        name: Fixture.ValidTemplateName,
        defaults: { [Fixture.UnknownDefaultsKey]: {} },
      }, { ruleDefaults }),
      RangeError,
    );

    assert.throws(
      () => WorldTemplate.validateInput({
        name: Fixture.ValidTemplateName,
        defaults: { ruleToggles: [{ ruleId: Fixture.UnknownRuleId, enabled: true }] },
      }, { ruleDefaults }),
      RangeError,
    );

    assert.throws(
      () => WorldTemplate.validateInput({
        name: Fixture.ValidTemplateName,
        defaults: {
          encounterDefaults: {
            species: [{ label: Fixture.EncounterSpeciesLabel, weight: Fixture.MaxWeightOverflow }],
          },
        },
      }, { ruleDefaults }),
      RangeError,
    );

    assert.throws(
      () => WorldTemplate.validateInput({
        name: Fixture.ValidTemplateName,
        defaults: {
          encounterDefaults: {
            species: [{
              label: Fixture.FillerChar.repeat(Fixture.MaxLabelOverflow),
              weight: Fixture.EncounterWeightValid,
            }],
          },
        },
      }, { ruleDefaults }),
      RangeError,
    );
  });

  it('performs single-pass prototype-safe placeholder resolution and surfaces warnings and post-resolution errors', () => {
    const ruleDefaults = new RuleDefaults();
    const template = WorldTemplate.validateInput({
      name: Fixture.ValidTemplateName,
      variables: [
        {
          key: Fixture.VariableKeyAlpha,
          label: Fixture.VariableLabelFrontier,
          type: TemplateVariableType.Text,
          defaultValue: Fixture.VariableDefaultFrontier,
        },
        {
          key: Fixture.VariableKeyBeta,
          label: Fixture.VariableLabelCurrency,
          type: TemplateVariableType.Text,
          defaultValue: Fixture.BetaValue,
        },
        {
          key: Fixture.VariableKeyOptionalAlias,
          label: Fixture.SelectLabel,
          type: TemplateVariableType.Text,
          defaultValue: Fixture.EntryTermTwo,
        },
        {
          key: Fixture.MultilineKey,
          label: Fixture.MultilineLabel,
          type: TemplateVariableType.Multiline,
          defaultValue: Fixture.EntryTermOne,
        },
      ],
      entries: [
        {
          term: Fixture.AlphaToken,
          aliases: [Fixture.AliasToken],
          category: LoreCategory.Lore,
          definition: `${Fixture.SinglePassDefPrefix}${Fixture.UnknownPlaceholderText}`,
          secretNotes: Fixture.FillerChar.repeat(Fixture.SecretChunkLength),
          alwaysActive: true,
          defaultIncluded: true,
        },
        {
          term: Fixture.OverflowEntryTerm,
          aliases: [],
          category: LoreCategory.Rule,
          definition: `${Fixture.FillerChar.repeat(Fixture.DefinitionChunkLength)} ${Fixture.AlphaOverrideRecursive}`,
          secretNotes: `${Fixture.FillerChar.repeat(Fixture.SecretChunkLength)} ${Fixture.AlphaOverrideRecursive}`,
          alwaysActive: false,
          defaultIncluded: true,
        },
        {
          term: Fixture.OptionalEntryTerm,
          aliases: [],
          category: LoreCategory.Other,
          definition: Fixture.OptionalEntryDefinition,
          alwaysActive: false,
          defaultIncluded: false,
        },
      ],
    }, { ruleDefaults });

    const singlePass = WorldTemplate.resolve(template, {
      variableValues: { [Fixture.VariableKeyAlpha]: Fixture.AlphaOverrideRecursive },
    });
    assert.equal(singlePass.entries.length, Fixture.Two);
    assert.equal(singlePass.entries[Fixture.Zero].term, Fixture.AlphaOverrideRecursive);
    assert.equal(
      singlePass.entries[Fixture.Zero].definition.includes(Fixture.BetaValue),
      false,
    );
    const warningKeys = singlePass.warnings.map((warning) => warning.variableKey);
    assert.equal(warningKeys.includes(Fixture.UnknownPlaceholderKey), true);
    assert.equal(warningKeys.includes(Fixture.ConstructorKey), true);
    assert.equal(
      singlePass.entries[Fixture.Zero].definition.includes(`[[${Fixture.ToStringKey}]]`),
      true,
    );
    assert.equal(singlePass.errors.length, Fixture.Zero);

    assert.throws(
      () => WorldTemplate.resolve(template, { variableValues: { [Fixture.ConstructorKey]: Fixture.BetaValue } }),
      RangeError,
    );
    assert.throws(
      () => WorldTemplate.resolve(template, { variableValues: { [Fixture.ToStringKey]: Fixture.BetaValue } }),
      RangeError,
    );
    assert.throws(
      () => WorldTemplate.resolve(template, { variableValues: JSON.parse(Fixture.ProtoOverrideJson) }),
      RangeError,
    );

    const declaredConstructorTemplate = WorldTemplate.validateInput({
      name: Fixture.ValidTemplateName,
      variables: [{
        key: Fixture.ConstructorKey,
        label: Fixture.VariableLabelFrontier,
        type: TemplateVariableType.Text,
        defaultValue: Fixture.VariableDefaultConstructor,
      }],
      entries: [{
        term: Fixture.EntryTermOne,
        definition: Fixture.ConstructorDefTemplate,
      }],
    }, { ruleDefaults });
    const constructorResolved = WorldTemplate.resolve(declaredConstructorTemplate, { variableValues: {} });
    assert.equal(
      constructorResolved.resolvedVariables[Fixture.ConstructorKey],
      Fixture.VariableDefaultConstructor,
    );
    assert.equal(
      constructorResolved.entries[Fixture.Zero].definition,
      `${Fixture.ConstructorDefPrefix}${Fixture.VariableDefaultConstructor}${Fixture.PeriodSuffix}`,
    );

    const overflowResolved = WorldTemplate.resolve(template, {
      variableValues: {
        [Fixture.VariableKeyAlpha]: Fixture.FillerChar.repeat(Fixture.LongOverrideLength),
        [Fixture.VariableKeyBeta]: Fixture.FillerChar.repeat(Fixture.LongOverrideLength),
        [Fixture.VariableKeyOptionalAlias]: Fixture.EmptyText,
      },
    });
    const errorFields = new Set(overflowResolved.errors.map((errorItem) => errorItem.field));
    assert.equal(errorFields.has(WorldTemplate.Settings.Fields.Term), true);
    assert.equal(errorFields.has(WorldTemplate.Settings.Fields.Aliases), true);
    assert.equal(errorFields.has(WorldTemplate.Settings.Fields.Definition), true);
    assert.equal(errorFields.has(WorldTemplate.Settings.Fields.SecretNotes), true);

    const duplicateAndNewlineTemplate = WorldTemplate.validateInput({
      name: Fixture.ValidTemplateName,
      variables: [{
        key: Fixture.MultilineKey,
        label: Fixture.MultilineLabel,
        type: TemplateVariableType.Multiline,
        defaultValue: Fixture.EntryTermOne,
      }],
      entries: [
        { term: Fixture.MultiNoteToken, definition: Fixture.EntryDefinitionOne },
        { term: Fixture.EntryTermOne, definition: Fixture.EntryDefinitionTwo },
      ],
    }, { ruleDefaults });
    const duplicateResolved = WorldTemplate.resolve(duplicateAndNewlineTemplate);
    assert.equal(duplicateResolved.errors.some((errorItem) => errorItem.field === WorldTemplate.Settings.Fields.Term), true);

    const newlineInTermResolved = WorldTemplate.resolve(duplicateAndNewlineTemplate, {
      variableValues: { [Fixture.MultilineKey]: Fixture.MultilineOverrideValue },
    });
    assert.equal(
      newlineInTermResolved.errors.some((errorItem) => errorItem.field === WorldTemplate.Settings.Fields.Term),
      true,
    );

    const nullEncounterDefaultsResolved = WorldTemplate.resolve({
      variables: [],
      entries: [],
      defaults: { encounterDefaults: null },
    });
    assert.deepEqual(nullEncounterDefaultsResolved.entries, []);
    assert.deepEqual(nullEncounterDefaultsResolved.defaults, {});
    assert.deepEqual(nullEncounterDefaultsResolved.warnings, []);
    assert.deepEqual(nullEncounterDefaultsResolved.errors, []);
  });
});

describe('CharacterTemplate validation, avatars & campaign provenance', () => {
  it('enforces name/slug/narrator/tier/card/lorebook rules and clean non-ASCII slug fallbacks', () => {
    assert.throws(
      () => CharacterTemplate.validateInput({
        role: CharacterTemplateRole.Cast,
        label: Fixture.CastLabel,
        name: Fixture.FillerChar.repeat(Fixture.SixtyOne),
      }),
      RangeError,
    );

    assert.throws(
      () => CharacterTemplate.validateInput({
        role: CharacterTemplateRole.Cast,
        label: Fixture.CastLabel,
        name: Fixture.NarratorNameMixed,
      }),
      RangeError,
    );

    assert.throws(
      () => CharacterTemplate.validateInput({
        role: CharacterTemplateRole.Cast,
        label: Fixture.CastLabel,
        name: Fixture.CastName,
        slug: Fixture.NarratorSlug,
      }),
      RangeError,
    );

    for (const invalidSlug of Fixture.InvalidSlugs) {
      assert.throws(
        () => CharacterTemplate.validateInput({
          role: CharacterTemplateRole.Cast,
          label: Fixture.CastLabel,
          name: Fixture.CastName,
          slug: invalidSlug,
        }),
        RangeError,
      );
    }

    assert.throws(
      () => CharacterTemplate.validateInput({
        role: CharacterTemplateRole.Cast,
        label: Fixture.CastLabel,
        name: Fixture.CastName,
        [Fixture.LegacyFieldPersona]: Fixture.LegacyFieldValue,
      }),
      TypeError,
    );
    assert.throws(
      () => CharacterTemplate.validateInput({
        role: CharacterTemplateRole.Cast,
        label: Fixture.CastLabel,
        name: Fixture.CastName,
        [Fixture.LegacyFieldVoiceNotes]: Fixture.LegacyFieldValue,
      }),
      TypeError,
    );

    const nonAsciiPlayer = CharacterTemplate.validateInput({
      role: CharacterTemplateRole.Player,
      label: Fixture.PlayerLabel,
      name: Fixture.NonAsciiName,
      tier: CharacterTier.Recurring,
      card: {
        hair: Fixture.HairText,
        filedFactIds: { [Fixture.FactFieldHair]: Fixture.FiledFactIdSample },
      },
    });
    assert.equal(nonAsciiPlayer.slug, CharacterTemplate.Settings.FallbackPlayerSlug);
    assert.equal(nonAsciiPlayer.tier, CharacterTier.Main);
    assert.deepEqual(nonAsciiPlayer.card.filedFactIds, {});
    assert.equal(nonAsciiPlayer.card.hair, Fixture.HairText);

    const nonAsciiCast = CharacterTemplate.validateInput({
      role: CharacterTemplateRole.Cast,
      label: Fixture.CastLabel,
      name: Fixture.NonAsciiName,
    });
    assert.equal(nonAsciiCast.slug, CharacterTemplate.Settings.FallbackCastSlug);

    assert.throws(
      () => CharacterTemplate.validateInput({
        role: CharacterTemplateRole.Cast,
        label: Fixture.CastLabel,
        name: Fixture.CastName,
        lorebookEntries: [{ kind: EntryKind.Direction, about: null, text: Fixture.LorebookTraitText }],
      }),
      RangeError,
    );

    assert.throws(
      () => CharacterTemplate.validateInput({
        role: CharacterTemplateRole.Cast,
        label: Fixture.CastLabel,
        name: Fixture.CastName,
        lorebookEntries: [{ kind: EntryKind.Relationship, about: null, text: Fixture.LorebookRelationshipText }],
      }),
      TypeError,
    );

    assert.throws(
      () => CharacterTemplate.validateInput({
        role: CharacterTemplateRole.Cast,
        label: Fixture.CastLabel,
        name: Fixture.CastName,
        lorebookEntries: [{
          kind: EntryKind.Trait,
          about: Fixture.LorebookRelationshipAbout,
          text: Fixture.LorebookTraitText,
        }],
      }),
      RangeError,
    );
  });

  it('tracks sourceTemplateId provenance, validates unknown FKs, and preserves campaign characters/avatars on template delete', () => {
    const store = new SqliteStore(Fixture.MemoryDb);
    try {
      const playerTemplate = store.createCharacterTemplate({
        role: CharacterTemplateRole.Player,
        label: Fixture.PlayerLabel,
        name: Fixture.PlayerName,
        tier: CharacterTier.Recurring,
        card: {
          personalitySummary: Fixture.PersonalityText,
          filedFactIds: { [Fixture.FactFieldHair]: Fixture.FiledFactIdSample },
        },
        avatarToken: AvatarToken.Teal,
      });
      assert.equal(playerTemplate.tier, CharacterTier.Main);
      assert.deepEqual(playerTemplate.card.filedFactIds, {});

      const castTemplate = store.createCharacterTemplate({
        role: CharacterTemplateRole.Cast,
        label: Fixture.CastLabel,
        name: Fixture.CastName,
        tier: CharacterTier.Recurring,
        lorebookEntries: [
          {
            kind: EntryKind.Relationship,
            about: Fixture.LorebookRelationshipAbout,
            text: Fixture.LorebookRelationshipText,
          },
          { kind: EntryKind.Trait, about: null, text: Fixture.LorebookTraitText },
        ],
      });

      const webpBytes = buildImageBytes(Fixture.MimeWebp, Fixture.WebpPaddingBytes);
      assert.throws(
        () => store.upsertCharacterTemplateAvatar(castTemplate.id, {
          mimeType: Fixture.MimeWebp,
          imageBlob: Fixture.InvalidMagicBytes,
        }),
        RangeError,
      );

      const withAvatar = store.upsertCharacterTemplateAvatar(castTemplate.id, {
        mimeType: Fixture.MimeWebp,
        imageBlob: webpBytes,
        prompt: Fixture.AvatarPrompt,
      });
      assert.equal(withAvatar.hasAvatar, true);
      assert.equal(withAvatar.avatarPrompt, Fixture.AvatarPrompt);
      assert.deepEqual(store.getCharacterTemplateAvatar(castTemplate.id).imageBlob, webpBytes);

      assert.throws(
        () => store.duplicateCharacterTemplate(castTemplate.id, { role: null }),
        RangeError,
      );

      const duplicatedAsPlayer = store.duplicateCharacterTemplate(castTemplate.id, {
        role: CharacterTemplateRole.Player,
      });
      assert.equal(duplicatedAsPlayer.role, CharacterTemplateRole.Player);
      assert.equal(duplicatedAsPlayer.tier, CharacterTier.Main);
      assert.equal(duplicatedAsPlayer.hasAvatar, true);
      assert.deepEqual(store.getCharacterTemplateAvatar(duplicatedAsPlayer.id).imageBlob, webpBytes);

      const updatedStripped = store.updateCharacterTemplate(castTemplate.id, {
        label: Fixture.RenamedLabel,
        card: {
          hair: Fixture.HairText,
          filedFactIds: { [Fixture.FactFieldHair]: Fixture.FiledFactIdSample },
        },
      });
      assert.equal(updatedStripped.label, Fixture.RenamedLabel);
      assert.deepEqual(updatedStripped.card.filedFactIds, {});

      const wizardResult = store.createCampaignFromWizard({
        title: Fixture.WizardCampaignTitle,
        player: {
          slug: Fixture.PlayerSlug,
          name: Fixture.PlayerName,
          sourceTemplateId: playerTemplate.id,
        },
        cast: [{
          slug: Fixture.CastSlug,
          name: Fixture.CastName,
          sourceTemplateId: castTemplate.id,
        }],
      });
      const campaignId = wizardResult.campaign.id;
      const castMember = wizardResult.characters.find((character) => !character.isPlayer);
      const playerMember = wizardResult.characters.find((character) => character.isPlayer);
      assert.equal(playerMember.sourceTemplateId, playerTemplate.id);
      assert.equal(castMember.sourceTemplateId, castTemplate.id);

      const campaignAvatarBytes = buildImageBytes(Fixture.MimePng, Fixture.PngPaddingBytes);
      store.upsertCharacterAvatar(campaignId, castMember.id, {
        mimeType: Fixture.MimePng,
        imageBlob: campaignAvatarBytes,
        prompt: Fixture.CampaignAvatarPrompt,
      });

      assert.throws(
        () => store.createCharacter(campaignId, {
          slug: Fixture.CharacterSlug,
          name: Fixture.CharacterName,
          sourceTemplateId: Fixture.MissingId,
        }),
        RangeError,
      );

      assert.throws(
        () => store.createCampaignFromWizard({
          title: Fixture.CampaignTitle,
          player: {
            slug: Fixture.PlayerSlug,
            name: Fixture.PlayerName,
            sourceTemplateId: Fixture.MissingId,
          },
        }),
        RangeError,
      );

      assert.equal(store.deleteCharacterTemplate(castTemplate.id), true);
      assert.equal(store.getCharacterTemplateAvatar(castTemplate.id), null);

      const castAfterTemplateDelete = store.getCharacter(campaignId, castMember.id);
      assert.notEqual(castAfterTemplateDelete, null);
      assert.equal(castAfterTemplateDelete.sourceTemplateId, null);
      assert.deepEqual(store.getCharacterAvatar(campaignId, castMember.id).imageBlob, campaignAvatarBytes);
    } finally {
      store.close();
    }
  });
});

describe('Save from campaign, pagination, search & commit-safe onChange', () => {
  it('saves campaigns to world templates with encounter/rule diffs and fails loudly past 80 glossary entries', () => {
    const store = new SqliteStore(Fixture.MemoryDb);
    try {
      assert.equal(
        store.saveWorldTemplateFromCampaign(Fixture.MissingId, { name: Fixture.ValidTemplateName }),
        null,
      );

      const campaign = store.createCampaign({
        title: Fixture.CampaignTitle,
        encounterConfig: {
          species: [{ label: Fixture.EncounterSpeciesLabel, weight: Fixture.EncounterWeightValid }],
          genders: [{ label: Fixture.EncounterGenderLabel, weight: Fixture.EncounterWeightValid }],
          ageBrackets: [{ label: Fixture.EncounterAgeLabel, weight: Fixture.EncounterWeightValid }],
          stances: [{ label: Fixture.EncounterStanceLabel, weight: Fixture.EncounterWeightValid }],
          regionNotes: Fixture.EncounterRegionNotes,
        },
        ruleSwitches: {
          [Fixture.RuleIdK1]: false,
          [Fixture.RuleIdD1]: true,
        },
      });
      store.createGlossaryEntry(campaign.id, {
        term: Fixture.EntryTermOne,
        definition: Fixture.EntryDefinitionOne,
        category: LoreCategory.Location,
        secretNotes: Fixture.EntrySecretOne,
        alwaysActive: true,
      });

      const savedTemplate = store.saveWorldTemplateFromCampaign(campaign.id, {
        name: Fixture.ValidTemplateName,
        description: Fixture.TemplateDescription,
        tags: [Fixture.TemplateTagPrimary, Fixture.TemplateTagSecondary],
        includeEncounters: true,
        includeRules: true,
      });
      assert.equal(savedTemplate.name, Fixture.ValidTemplateName);
      assert.equal(savedTemplate.entries.length, Fixture.One);
      assert.equal(savedTemplate.entries[Fixture.Zero].term, Fixture.EntryTermOne);
      assert.equal(savedTemplate.entries[Fixture.Zero].secretNotes, Fixture.EntrySecretOne);
      assert.equal(savedTemplate.defaults.encounterDefaults.regionNotes, Fixture.EncounterRegionNotes);
      assert.equal(savedTemplate.defaults.encounterDefaults.species[Fixture.Zero].label, Fixture.EncounterSpeciesLabel);
      assert.deepEqual(
        savedTemplate.defaults.ruleToggles.map((toggle) => `${toggle.ruleId}:${toggle.enabled}`).sort(),
        [
          `${Fixture.RuleIdD1}${Fixture.RuleToggleTrueSuffix}`,
          `${Fixture.RuleIdK1}${Fixture.RuleToggleFalseSuffix}`,
        ].sort(),
      );

      for (let index = Fixture.One; index < Fixture.GlossaryLimitExceededCount; index += Fixture.One) {
        store.createGlossaryEntry(campaign.id, {
          term: `${Fixture.TermPrefix}${index}`,
          definition: `${Fixture.DefinitionPrefix}${index}`,
        });
      }
      assert.throws(
        () => store.saveWorldTemplateFromCampaign(campaign.id, { name: Fixture.UpdatedTemplateName }),
        RangeError,
      );
    } finally {
      store.close();
    }
  });

  it('saves campaign characters to library with avatar copy, stripped filedFactIds, isolation, and 40-entry cap', () => {
    const store = new SqliteStore(Fixture.MemoryDb);
    try {
      const campaign = store.createCampaign({ title: Fixture.CampaignTitle });
      const character = store.createCharacter(campaign.id, {
        slug: Fixture.CastSlug,
        name: Fixture.CastName,
        card: {
          hair: Fixture.HairText,
          personalitySummary: Fixture.PersonalityText,
          filedFactIds: { [Fixture.FactFieldHair]: Fixture.FiledFactIdSample },
        },
      });
      store.createCardEntry(campaign.id, character.id, {
        kind: EntryKind.Trait,
        text: Fixture.LorebookTraitText,
      });
      const avatarBytes = buildImageBytes(Fixture.MimeWebp, Fixture.WebpPaddingBytes);
      store.upsertCharacterAvatar(campaign.id, character.id, {
        mimeType: Fixture.MimeWebp,
        imageBlob: avatarBytes,
        prompt: Fixture.CampaignAvatarPrompt,
      });

      assert.equal(store.saveCharacterTemplateFromCampaign(Fixture.MissingId, character.id), null);
      assert.equal(store.saveCharacterTemplateFromCampaign(campaign.id, Fixture.MissingId), null);
      assert.throws(
        () => store.saveCharacterTemplateFromCampaign(campaign.id, character.id, { label: Fixture.NumericLabel }),
        TypeError,
      );
      assert.throws(
        () => store.saveCharacterTemplateFromCampaign(campaign.id, character.id, {
          label: Fixture.ControlWhitespaceLabel,
        }),
        RangeError,
      );

      const angleBracketCampaign = store.createCampaign({ title: Fixture.AngleBracketCampaignTitle });
      const angleBracketChar = store.createCharacter(angleBracketCampaign.id, {
        slug: Fixture.CastSlug,
        name: Fixture.CastName,
      });
      const sanitizedSaved = store.saveCharacterTemplateFromCampaign(
        angleBracketCampaign.id,
        angleBracketChar.id,
      );
      assert.equal(sanitizedSaved.label, Fixture.SanitizedAngleBracketLabel);

      const savedChar = store.saveCharacterTemplateFromCampaign(campaign.id, character.id);
      assert.equal(savedChar.role, CharacterTemplateRole.Cast);
      assert.equal(savedChar.label, `${Fixture.CastName} (${Fixture.CampaignTitle})`);
      assert.deepEqual(savedChar.card.filedFactIds, {});
      assert.equal(savedChar.card.hair, Fixture.HairText);
      assert.equal(savedChar.lorebookEntries.length, Fixture.One);
      assert.equal(savedChar.lorebookEntries[Fixture.Zero].text, Fixture.LorebookTraitText);
      assert.equal(savedChar.hasAvatar, true);
      assert.deepEqual(store.getCharacterTemplateAvatar(savedChar.id).imageBlob, avatarBytes);

      store.updateCharacterTemplate(savedChar.id, {
        name: Fixture.CharacterName,
        card: { hair: Fixture.EmptyText },
      });
      store.deleteCharacterTemplateAvatar(savedChar.id);

      const originalAfterTemplateEdit = store.getCharacter(campaign.id, character.id);
      assert.equal(originalAfterTemplateEdit.name, Fixture.CastName);
      assert.equal(originalAfterTemplateEdit.card.hair, Fixture.HairText);
      assert.deepEqual(store.getCharacterAvatar(campaign.id, character.id).imageBlob, avatarBytes);

      for (let index = Fixture.Zero; index < Fixture.DirectionEntryCount; index += Fixture.One) {
        store.createCardEntry(campaign.id, character.id, {
          kind: EntryKind.Direction,
          text: `${Fixture.DirectionEntryPrefix}${index}`,
        });
      }
      for (let index = Fixture.One; index < Fixture.CopyableTraitCount; index += Fixture.One) {
        store.createCardEntry(campaign.id, character.id, {
          kind: EntryKind.Trait,
          text: `${Fixture.CardEntryPrefix}${index}`,
        });
      }
      const savedWithDirections = store.saveCharacterTemplateFromCampaign(campaign.id, character.id);
      assert.equal(savedWithDirections.lorebookEntries.length, Fixture.CopyableTraitCount);

      for (let index = Fixture.CopyableTraitCount; index < Fixture.CardEntryLimitExceededCount; index += Fixture.One) {
        store.createCardEntry(campaign.id, character.id, {
          kind: EntryKind.Trait,
          text: `${Fixture.CardEntryPrefix}${index}`,
        });
      }
      assert.throws(
        () => store.saveCharacterTemplateFromCampaign(campaign.id, character.id),
        RangeError,
      );
    } finally {
      store.close();
    }
  });

  it('paginates with after cursors, escapes search wildcards, rejects duplicate builtinKey, and fires onChange only on commit', () => {
    const store = new SqliteStore(Fixture.MemoryDb);
    try {
      const observedSeqs = [];
      store.setOnChange((seq) => {
        observedSeqs.push(seq);
      });

      assert.throws(
        () => store.createWorldTemplate({
          builtinKey: Fixture.ExpectedStarterKeys[Fixture.Zero],
          name: Fixture.ValidTemplateName,
        }),
        ConflictError,
      );
      assert.equal(observedSeqs.length, Fixture.Zero);

      const wildcardTemplate = store.createWorldTemplate({
        name: Fixture.SearchWildcardTemplateName,
        description: Fixture.TemplateDescription,
        tags: [Fixture.TemplateTagPrimary],
      });
      const seqAfterCreate = store.getLocalChangeSeq();
      assert.deepEqual(observedSeqs, [seqAfterCreate]);

      const duplicated = store.duplicateWorldTemplate(wildcardTemplate.id, {
        name: Fixture.CustomCopyName,
      });
      assert.equal(duplicated.builtinKey, null);
      assert.equal(duplicated.name, Fixture.CustomCopyName);

      assert.throws(
        () => store.runTransaction(() => {
          store.createWorldTemplate({ name: Fixture.RolledBackTemplateName });
          throw new Error(Fixture.RollbackErrorMessage);
        }),
        new Error(Fixture.RollbackErrorMessage),
      );
      assert.equal(observedSeqs.length, Fixture.Two);
      assert.equal(store.listWorldTemplates({ q: Fixture.RolledBackTemplateName }).total, Fixture.Zero);

      assert.equal(store.deleteWorldTemplate(Fixture.MissingId), false);
      assert.equal(store.deleteCharacterTemplate(Fixture.MissingId), false);
      assert.equal(observedSeqs.length, Fixture.Two);

      const wildcardSearch = store.listWorldTemplates({ q: Fixture.SearchWildcardQuery });
      assert.equal(wildcardSearch.total, Fixture.One);
      assert.equal(wildcardSearch.items[Fixture.Zero].id, wildcardTemplate.id);
      assert.equal(store.listWorldTemplates({ q: Fixture.SearchNoMatchQuery }).total, Fixture.Zero);

      const collectedWorldIds = [];
      let worldCursor = null;
      const expectedWorldTotal = store.listWorldTemplates().total;
      do {
        const page = store.listWorldTemplates({ limit: Fixture.PageSizeThree, after: worldCursor });
        assert.equal(page.total, expectedWorldTotal);
        for (const item of page.items) {
          collectedWorldIds.push(item.id);
        }
        worldCursor = page.nextCursor;
      } while (worldCursor !== null);
      assert.equal(new Set(collectedWorldIds).size, expectedWorldTotal);
      assert.equal(collectedWorldIds.length, expectedWorldTotal);

      const firstPage = store.listWorldTemplates({ limit: Fixture.PageSizeThree });
      assert.notEqual(firstPage.nextCursor, null);
      assert.throws(
        () => store.listWorldTemplates({ after: `${firstPage.nextCursor}${Fixture.CursorGarbageSuffix}` }),
        RangeError,
      );
      const extraKeyCursor = Buffer.from(
        JSON.stringify({
          updatedAt: Fixture.CursorTimestampSample,
          id: Fixture.MissingId,
          [Fixture.ExtraCursorKey]: Fixture.ExtraCursorValue,
        }),
        Fixture.CursorUtf8,
      ).toString(Fixture.CursorBase64Url);
      assert.throws(
        () => store.listWorldTemplates({ after: extraKeyCursor }),
        RangeError,
      );
      assert.throws(
        () => store.listWorldTemplates({ after: Fixture.BadCursor }),
        RangeError,
      );

      for (let index = Fixture.Zero; index < Fixture.Four; index += Fixture.One) {
        store.createCharacterTemplate({
          role: index % Fixture.Two === Fixture.Zero
            ? CharacterTemplateRole.Player
            : CharacterTemplateRole.Cast,
          label: `${Fixture.CastLabel} ${index}`,
          name: `${Fixture.CharacterName} ${index}`,
          aliases: [`${Fixture.AliasPrefix}${index}`],
        });
      }

      const playerOnly = store.listCharacterTemplates({ role: CharacterTemplateRole.Player });
      assert.equal(playerOnly.total, Fixture.Two);
      assert.equal(playerOnly.items.every((item) => item.role === CharacterTemplateRole.Player), true);

      const collectedCharIds = [];
      let charCursor = null;
      do {
        const page = store.listCharacterTemplates({ limit: Fixture.PageSizeTwo, after: charCursor });
        assert.equal(page.total, Fixture.Four);
        for (const item of page.items) {
          collectedCharIds.push(item.id);
        }
        charCursor = page.nextCursor;
      } while (charCursor !== null);
      assert.equal(new Set(collectedCharIds).size, Fixture.Four);
      assert.equal(collectedCharIds.length, Fixture.Four);

      assert.equal(store.listCharacterTemplates({ q: Fixture.AliasSearchTarget }).total, Fixture.One);
      assert.throws(
        () => store.listCharacterTemplates({ after: Fixture.BadCursor }),
        RangeError,
      );
    } finally {
      store.close();
    }
  });

  it('Task C2: WorldTemplate, CharacterTemplate, and LibraryStore round-trip knowledge depth fields and reject invalid shapes', () => {
    const suite = Object.freeze({
      Zero: 0,
      One: 1,
      EmptyText: '',
      TemplateName: 'Knowledge Depth World',
      VariableKey: 'vault_key',
      VariableLabel: 'Vault Key',
      VariableDefault: 'silver',
      EntryTerm: 'Archon Seal',
      EntryDeepTemplate: 'Turn the [[vault_key]] latch counterclockwise.',
      EntryDeepResolved: 'Turn the silver latch counterclockwise.',
      DomainArcaneRaw: ' Arcane ',
      DomainRuinsRaw: 'RUINS',
      DomainArcaneDup: 'arcane',
      ExpectedDomains: Object.freeze(['arcane', 'ruins']),
      DomainMilitary: 'military',
      KnowerOneRaw: ' char-1 ',
      KnowerOneTrimmed: 'char-1',
      KnowerTwo: 'char-2',
      ForbiddenDomain: 'bad<tag>',
      NotAnArray: 'arcane',
      WhitespaceOnly: '   ',
      CharLabel: 'Taryn Template',
      CharName: 'Taryn',
      CharSlug: 'taryn',
      CampaignTitle: 'Depth Export Campaign',
      SavedWorldName: 'Saved Depth World',
      SavedCharLabel: 'Saved Taryn',
    });

    const validatedWorld = WorldTemplate.validateInput({
      name: suite.TemplateName,
      variables: [
        {
          key: suite.VariableKey,
          label: suite.VariableLabel,
          type: TemplateVariableType.Text,
          defaultValue: suite.VariableDefault,
        },
      ],
      entries: [
        {
          term: suite.EntryTerm,
          definition: suite.EmptyText,
          deepNotes: suite.EntryDeepTemplate,
          knowledgeDomains: [suite.DomainArcaneRaw, suite.DomainRuinsRaw, suite.DomainArcaneDup, suite.WhitespaceOnly],
          knownBy: [suite.KnowerOneRaw, suite.KnowerTwo, suite.KnowerOneTrimmed],
        },
      ],
    });
    assert.equal(validatedWorld.entries[suite.Zero].definition, suite.EmptyText);
    assert.equal(validatedWorld.entries[suite.Zero].deepNotes, suite.EntryDeepTemplate);
    assert.deepEqual(validatedWorld.entries[suite.Zero].knowledgeDomains, [...suite.ExpectedDomains]);
    assert.deepEqual(validatedWorld.entries[suite.Zero].knownBy, [suite.KnowerOneTrimmed, suite.KnowerTwo]);

    const resolvedWorld = WorldTemplate.resolve(validatedWorld);
    assert.equal(resolvedWorld.errors.length, suite.Zero);
    assert.equal(resolvedWorld.entries[suite.Zero].deepNotes, suite.EntryDeepResolved);
    assert.deepEqual(resolvedWorld.entries[suite.Zero].knowledgeDomains, [...suite.ExpectedDomains]);
    assert.deepEqual(resolvedWorld.entries[suite.Zero].knownBy, [suite.KnowerOneTrimmed, suite.KnowerTwo]);

    const emptyAfterResolve = WorldTemplate.resolve(
      WorldTemplate.validateInput({
        name: suite.TemplateName,
        variables: [
          {
            key: suite.VariableKey,
            label: suite.VariableLabel,
            type: TemplateVariableType.Text,
            defaultValue: suite.EmptyText,
          },
        ],
        entries: [
          {
            term: suite.EntryTerm,
            definition: suite.EmptyText,
            deepNotes: `[[${suite.VariableKey}]]`,
          },
        ],
      }),
    );
    assert.equal(emptyAfterResolve.errors.length, suite.One);
    assert.equal(emptyAfterResolve.errors[suite.Zero].field, WorldTemplate.Settings.Fields.Definition);

    assert.throws(
      () => WorldTemplate.validateInput({
        name: suite.TemplateName,
        entries: [{ term: suite.EntryTerm, definition: suite.EmptyText, deepNotes: suite.EmptyText, secretNotes: suite.EmptyText }],
      }),
      RangeError,
    );
    assert.throws(
      () => WorldTemplate.validateInput({
        name: suite.TemplateName,
        entries: [{ term: suite.EntryTerm, deepNotes: suite.EntryDeepResolved, knowledgeDomains: suite.NotAnArray }],
      }),
      TypeError,
    );
    assert.throws(
      () => WorldTemplate.validateInput({
        name: suite.TemplateName,
        entries: [{ term: suite.EntryTerm, deepNotes: suite.EntryDeepResolved, knownBy: suite.NotAnArray }],
      }),
      TypeError,
    );
    assert.throws(
      () => WorldTemplate.validateInput({
        name: suite.TemplateName,
        entries: [{ term: suite.EntryTerm, deepNotes: suite.EntryDeepResolved, knownBy: [suite.WhitespaceOnly] }],
      }),
      RangeError,
    );

    const validatedChar = CharacterTemplate.validateInput({
      role: CharacterTemplateRole.Cast,
      label: suite.CharLabel,
      name: suite.CharName,
      knowledgeDomains: [suite.DomainArcaneRaw, suite.DomainRuinsRaw, suite.DomainArcaneDup],
    });
    assert.deepEqual(validatedChar.knowledgeDomains, [...suite.ExpectedDomains]);
    assert.throws(
      () => CharacterTemplate.validateInput({
        role: CharacterTemplateRole.Cast,
        label: suite.CharLabel,
        name: suite.CharName,
        knowledgeDomains: suite.NotAnArray,
      }),
      TypeError,
    );
    assert.throws(
      () => CharacterTemplate.validateInput({
        role: CharacterTemplateRole.Cast,
        label: suite.CharLabel,
        name: suite.CharName,
        knowledgeDomains: [suite.ForbiddenDomain],
      }),
      RangeError,
    );

    const store = new SqliteStore(Fixture.MemoryDb);
    try {
      const createdWorld = store.createWorldTemplate({
        name: suite.TemplateName,
        entries: [
          {
            term: suite.EntryTerm,
            definition: suite.EmptyText,
            deepNotes: suite.EntryDeepResolved,
            knowledgeDomains: [suite.DomainArcaneRaw, suite.DomainRuinsRaw],
            knownBy: [suite.KnowerOneTrimmed],
          },
        ],
      });
      const fetchedWorld = store.getWorldTemplate(createdWorld.id);
      assert.equal(fetchedWorld.entries[suite.Zero].deepNotes, suite.EntryDeepResolved);
      assert.deepEqual(fetchedWorld.entries[suite.Zero].knowledgeDomains, [...suite.ExpectedDomains]);
      assert.deepEqual(fetchedWorld.entries[suite.Zero].knownBy, [suite.KnowerOneTrimmed]);

      const createdCharTemplate = store.createCharacterTemplate({
        role: CharacterTemplateRole.Cast,
        label: suite.CharLabel,
        name: suite.CharName,
        knowledgeDomains: [suite.DomainArcaneRaw, suite.DomainRuinsRaw],
      });
      assert.deepEqual(createdCharTemplate.knowledgeDomains, [...suite.ExpectedDomains]);

      const updatedCharTemplate = store.updateCharacterTemplate(createdCharTemplate.id, {
        knowledgeDomains: [suite.DomainMilitary],
      });
      assert.deepEqual(updatedCharTemplate.knowledgeDomains, [suite.DomainMilitary]);

      const duplicatedCharTemplate = store.duplicateCharacterTemplate(createdCharTemplate.id);
      assert.deepEqual(duplicatedCharTemplate.knowledgeDomains, [suite.DomainMilitary]);

      const campaign = store.createCampaign({ title: suite.CampaignTitle });
      const campaignChar = store.createCharacter(campaign.id, {
        slug: suite.CharSlug,
        name: suite.CharName,
        knowledgeDomains: [suite.DomainArcaneRaw, suite.DomainRuinsRaw],
      });
      store.createGlossaryEntry(campaign.id, {
        term: suite.EntryTerm,
        definition: suite.EmptyText,
        deepNotes: suite.EntryDeepResolved,
        knowledgeDomains: [suite.DomainArcaneRaw],
        knownBy: [campaignChar.id],
      });

      const savedWorld = store.saveWorldTemplateFromCampaign(campaign.id, { name: suite.SavedWorldName });
      assert.equal(savedWorld.entries[suite.Zero].definition, suite.EmptyText);
      assert.equal(savedWorld.entries[suite.Zero].deepNotes, suite.EntryDeepResolved);
      assert.deepEqual(savedWorld.entries[suite.Zero].knowledgeDomains, [suite.DomainArcaneDup]);
      assert.deepEqual(savedWorld.entries[suite.Zero].knownBy, []);

      const savedChar = store.saveCharacterTemplateFromCampaign(campaign.id, campaignChar.id, {
        label: suite.SavedCharLabel,
      });
      assert.deepEqual(savedChar.knowledgeDomains, [...suite.ExpectedDomains]);
    } finally {
      store.close();
    }
  });

  it('Task 2: saveCharacterTemplateFromCampaign copies outgoing relationship trees (excluding faded facets), paginates past 200, and LibraryStore enforces loadOutgoingRelationships', () => {
    const suite = Object.freeze({
      Zero: 0,
      One: 1,
      Two: 2,
      DayTwo: 2,
      SceneThree: 3,
      TurnSeqFourteen: 14,
      PaginationCount: 205,
      CampaignTitle: 'Frozen Citadel',
      TralliskaSlug: 'tralliska',
      TralliskaName: 'Tralliska the Gray',
      FrostSlug: 'frost-stormcrown',
      FrostName: 'Frost Stormcrown',
      SavedLabel: 'Tralliska Exported',
      PagedLabel: 'Tralliska Many Links',
      BondText: 'Former lovers now sworn as brother and sister.',
      TemperatureText: 'Quiet warmth mixed with protective vigilance.',
      ActiveFacetText: 'Loves Frost deeply beyond their vow.',
      FadedFacetText: 'Once resented Frost for hiding his lineage.',
      MilestoneSummary: 'Swore the winter oath together in the ruined hall.',
      SubjectRefPrefix: 'acquaintance-',
      SubjectLabelPrefix: 'Acquaintance ',
      SubjectBondPrefix: 'Knows acquaintance number ',
      StubTimestamp: '2026-12-22T00:00:00.000Z',
    });

    const rawDb = new DatabaseSync(Fixture.MemoryDb);
    try {
      assert.throws(
        () => new LibraryStore({
          db: rawDb,
          ruleDefaults: new RuleDefaults(),
          runTransaction: (operation) => operation(),
          bumpChangeSeq: () => {},
          clock: () => suite.StubTimestamp,
          getCampaign: () => null,
          listAllGlossaryEntries: () => [],
          getCharacter: () => null,
          getCharacterAvatar: () => null,
          loadCurrentCardEntries: () => new Map(),
          listCampaignRules: () => [],
        }),
        TypeError,
      );
    } finally {
      rawDb.close();
    }

    const store = new SqliteStore(Fixture.MemoryDb);
    try {
      const campaign = store.createCampaign({ title: suite.CampaignTitle });
      const tralliska = store.createCharacter(campaign.id, {
        slug: suite.TralliskaSlug,
        name: suite.TralliskaName,
      });
      const frost = store.createCharacter(campaign.id, {
        slug: suite.FrostSlug,
        name: suite.FrostName,
      });

      const savedRel = store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: tralliska.id,
        fromLabel: tralliska.name,
        toKind: EntityRefKind.Character,
        toRef: frost.id,
        toLabel: frost.name,
        bond: suite.BondText,
        temperature: suite.TemperatureText,
        visibility: WorldStateVisibility.Hidden,
        pinned: true,
        knowers: [{
          knowerKind: EntityRefKind.Character,
          knowerRef: tralliska.id,
          knowerLabel: tralliska.name,
        }],
      });
      store.worldState.createFacet(campaign.id, savedRel.id, {
        kind: RelationshipFacetKind.Loves,
        text: suite.ActiveFacetText,
        strength: RelationshipFacetStrength.Deep,
        visibility: WorldStateVisibility.Hidden,
        pinned: true,
        knowers: [{
          knowerKind: EntityRefKind.Character,
          knowerRef: tralliska.id,
          knowerLabel: tralliska.name,
        }],
      });
      const fadedFacet = store.worldState.createFacet(campaign.id, savedRel.id, {
        kind: RelationshipFacetKind.Resents,
        text: suite.FadedFacetText,
        strength: RelationshipFacetStrength.Faint,
        visibility: WorldStateVisibility.Hidden,
        pinned: false,
      });
      store.worldState.fadeFacet(campaign.id, fadedFacet.id, {});
      store.worldState.createMilestone(campaign.id, savedRel.id, {
        summary: suite.MilestoneSummary,
        weight: RelationshipMilestoneWeight.Core,
        day: suite.DayTwo,
        sceneNumber: suite.SceneThree,
        turnSeq: suite.TurnSeqFourteen,
        visibility: WorldStateVisibility.Hidden,
        pinned: true,
      });

      const savedTemplate = store.saveCharacterTemplateFromCampaign(campaign.id, tralliska.id, {
        label: suite.SavedLabel,
      });
      assert.equal(savedTemplate.presetRelationships.length, suite.One);
      const copiedPreset = savedTemplate.presetRelationships[suite.Zero];
      assert.equal(copiedPreset.toLabel, suite.FrostName);
      assert.equal(copiedPreset.bond, suite.BondText);
      assert.equal(copiedPreset.temperature, suite.TemperatureText);
      assert.equal(copiedPreset.visibility, WorldStateVisibility.Hidden);
      assert.equal(copiedPreset.pinned, true);
      assert.equal(copiedPreset.facets.length, suite.One);
      assert.equal(copiedPreset.facets[suite.Zero].kind, RelationshipFacetKind.Loves);
      assert.equal(copiedPreset.facets[suite.Zero].text, suite.ActiveFacetText);
      assert.equal(copiedPreset.facets[suite.Zero].strength, RelationshipFacetStrength.Deep);
      assert.equal(copiedPreset.facets[suite.Zero].pinned, true);
      assert.equal(copiedPreset.milestones.length, suite.One);
      assert.equal(copiedPreset.milestones[suite.Zero].summary, suite.MilestoneSummary);
      assert.equal(copiedPreset.milestones[suite.Zero].weight, RelationshipMilestoneWeight.Core);
      assert.equal(copiedPreset.milestones[suite.Zero].day, suite.DayTwo);
      assert.equal(copiedPreset.milestones[suite.Zero].sceneNumber, suite.SceneThree);
      assert.equal(copiedPreset.milestones[suite.Zero].turnSeq, suite.TurnSeqFourteen);

      const duplicated = store.duplicateCharacterTemplate(savedTemplate.id);
      assert.deepEqual(duplicated.presetRelationships, savedTemplate.presetRelationships);

      for (let index = suite.One; index < suite.PaginationCount; index += suite.One) {
        store.worldState.upsertRelationship(campaign.id, {
          fromKind: EntityRefKind.Character,
          fromRef: tralliska.id,
          fromLabel: tralliska.name,
          toKind: EntityRefKind.Subject,
          toRef: `${suite.SubjectRefPrefix}${index}`,
          toLabel: `${suite.SubjectLabelPrefix}${index}`,
          bond: `${suite.SubjectBondPrefix}${index}`,
          visibility: WorldStateVisibility.Hidden,
        });
      }
      assert.ok(suite.PaginationCount > WorldStateStore.Settings.MaxPageSize);
      const pagedTemplate = store.saveCharacterTemplateFromCampaign(campaign.id, tralliska.id, {
        label: suite.PagedLabel,
      });
      assert.equal(pagedTemplate.presetRelationships.length, suite.PaginationCount);
    } finally {
      store.close();
    }
  });

  it('Task 2 Fix Round 1: sanitizes/deduplicates exported relationships, preserves existing trees on legacy lorebook update, and rejects punctuation-only or duplicate preset targets', () => {
    const suite = Object.freeze({
      Zero: 0,
      One: 1,
      Two: 2,
      CampaignTitle: 'Sanitize & Merge Citadel',
      TralliskaSlug: 'tralliska',
      TralliskaName: 'Tralliska the Gray',
      DirtyLabel: '  Lord\nVeymar <Elder>  ',
      CleanLabel: 'Lord Veymar Elder',
      DirtyBond: 'Sworn\n<oath>\u0007\uD800bound',
      CleanBond: 'Sworn oath \uFFFDbound',
      DirtyTemp: 'Wary\r\n<glare>',
      CleanTemp: 'Wary glare',
      DirtyFacetText: 'Respects\n<resolve>',
      CleanFacetText: 'Respects resolve',
      EmptyAfterSanitizeText: '<>\n\t',
      DirtyMilestoneSummary: 'Met\t<by>\nfirelight',
      CleanMilestoneSummary: 'Met by firelight',
      EmptyBondRef: 'empty-bond-subj',
      EmptyBondLabel: 'Empty Bond Target',
      DupLabelRefOne: 'dup-subj-1',
      DupLabelRefTwo: 'dup-subj-2',
      DupLabelText: 'Shared Display Name',
      DupBondFirst: 'First bond kept for shared display name.',
      DupBondSecond: 'Second bond dropped on display-name collision.',
      SavedDirtyLabel: 'Tralliska Sanitized Export',
      FrostName: 'Frost Stormcrown',
      FrostLower: 'frost stormcrown',
      FrostBondOriginal: 'Original deep bond with Frost.',
      FrostFacetOriginal: 'Loves Frost beyond measure.',
      FrostMilestoneOriginal: 'Swore the winter oath together.',
      FrostOverwriteAttempt: 'Legacy overwrite attempt.',
      VeymarName: 'Lord Veymar',
      VeymarLegacyBond: 'Appended legacy relationship to Lord Veymar.',
      TemplateLabel: 'Tralliska Merge Template',
      PunctuationOnlyTarget: '---',
      HonorificPunctTarget: '???-san',
      LeadingThePunctTarget: 'The ---',
      BareArticleSanTarget: 'The ...-san',
      BareHonorificTarget: '-san',
      BareArticleEllipsis: 'The\u2026',
      BareArticleEllipsisSan: 'The\u2026-san',
      BareArticleQuestion: 'The?',
      BareArticleDashes: 'The---',
      ValidTheFrost: 'The Frost',
      ValidTheo: 'Theo',
      ValidTheOne: 'The-One',
      ExpectedFrost: 'frost',
      ExpectedTheo: 'theo',
      ExpectedTheOne: 'the-one',
    });

    assert.equal(CharacterTemplate.normalizePresetTarget(suite.BareArticleEllipsis), null);
    assert.equal(CharacterTemplate.normalizePresetTarget(suite.BareArticleEllipsisSan), null);
    assert.equal(CharacterTemplate.normalizePresetTarget(suite.BareArticleQuestion), null);
    assert.equal(CharacterTemplate.normalizePresetTarget(suite.BareArticleDashes), null);
    assert.equal(CharacterTemplate.normalizePresetTarget(suite.ValidTheFrost), suite.ExpectedFrost);
    assert.equal(CharacterTemplate.normalizePresetTarget(suite.ValidTheo), suite.ExpectedTheo);
    assert.equal(CharacterTemplate.normalizePresetTarget(suite.ValidTheOne), suite.ExpectedTheOne);

    assert.throws(
      () => CharacterTemplate.validatePresetRelationships([
        { toLabel: suite.PunctuationOnlyTarget, bond: suite.FrostBondOriginal },
      ]),
      RangeError,
    );
    assert.throws(
      () => CharacterTemplate.validatePresetRelationships([
        { toLabel: suite.HonorificPunctTarget, bond: suite.FrostBondOriginal },
      ]),
      RangeError,
    );
    assert.throws(
      () => CharacterTemplate.validatePresetRelationships([
        { toLabel: suite.LeadingThePunctTarget, bond: suite.FrostBondOriginal },
      ]),
      RangeError,
    );
    assert.throws(
      () => CharacterTemplate.validatePresetRelationships([
        { toLabel: suite.BareArticleSanTarget, bond: suite.FrostBondOriginal },
      ]),
      RangeError,
    );
    assert.throws(
      () => CharacterTemplate.validatePresetRelationships([
        { toLabel: suite.BareHonorificTarget, bond: suite.FrostBondOriginal },
      ]),
      RangeError,
    );
    assert.throws(
      () => CharacterTemplate.validatePresetRelationships([
        { toLabel: suite.FrostName, bond: suite.FrostBondOriginal },
        { toLabel: suite.FrostLower, bond: suite.VeymarLegacyBond },
      ]),
      RangeError,
    );
    assert.throws(
      () => CharacterTemplate.validateInput({
        role: CharacterTemplateRole.Cast,
        label: suite.TemplateLabel,
        name: suite.TralliskaName,
        lorebookEntries: [
          { kind: EntryKind.Relationship, about: suite.FrostName, text: suite.FrostBondOriginal },
          { kind: EntryKind.Relationship, about: suite.FrostLower, text: suite.FrostOverwriteAttempt },
        ],
      }),
      RangeError,
    );
    assert.throws(
      () => CharacterTemplate.validateInput({
        role: CharacterTemplateRole.Cast,
        label: suite.TemplateLabel,
        name: suite.TralliskaName,
        presetRelationships: [
          { toLabel: suite.FrostName, bond: suite.FrostBondOriginal },
        ],
        lorebookEntries: [
          { kind: EntryKind.Relationship, about: suite.FrostLower, text: suite.FrostOverwriteAttempt },
        ],
      }),
      RangeError,
    );

    const store = new SqliteStore(Fixture.MemoryDb);
    try {
      const campaign = store.createCampaign({ title: suite.CampaignTitle });
      const tralliska = store.createCharacter(campaign.id, {
        slug: suite.TralliskaSlug,
        name: suite.TralliskaName,
      });

      const dirtyRel = store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: tralliska.id,
        fromLabel: tralliska.name,
        toKind: EntityRefKind.Subject,
        toRef: suite.DupLabelRefOne,
        toLabel: suite.DirtyLabel,
        bond: suite.DirtyBond,
        temperature: suite.DirtyTemp,
        visibility: WorldStateVisibility.Hidden,
        pinned: true,
      });
      store.worldState.createFacet(campaign.id, dirtyRel.id, {
        kind: RelationshipFacetKind.Respects,
        text: suite.DirtyFacetText,
        strength: RelationshipFacetStrength.Steady,
      });
      store.worldState.createFacet(campaign.id, dirtyRel.id, {
        kind: RelationshipFacetKind.Likes,
        text: suite.EmptyAfterSanitizeText,
        strength: RelationshipFacetStrength.Faint,
      });
      store.worldState.createMilestone(campaign.id, dirtyRel.id, {
        summary: suite.DirtyMilestoneSummary,
        weight: RelationshipMilestoneWeight.Core,
      });
      store.worldState.createMilestone(campaign.id, dirtyRel.id, {
        summary: suite.EmptyAfterSanitizeText,
        weight: RelationshipMilestoneWeight.Notable,
      });

      store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: tralliska.id,
        fromLabel: tralliska.name,
        toKind: EntityRefKind.Subject,
        toRef: suite.EmptyBondRef,
        toLabel: suite.EmptyBondLabel,
        bond: suite.EmptyAfterSanitizeText,
      });

      store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Subject,
        fromRef: suite.EmptyBondRef,
        fromLabel: suite.EmptyBondLabel,
        toKind: EntityRefKind.Subject,
        toRef: suite.DupLabelRefTwo,
        toLabel: suite.DupLabelText,
        bond: suite.DupBondFirst,
      });
      store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: tralliska.id,
        fromLabel: tralliska.name,
        toKind: EntityRefKind.Subject,
        toRef: suite.DupLabelRefTwo,
        toLabel: suite.DupLabelText,
        bond: suite.DupBondFirst,
      });
      store.worldState.upsertRelationship(campaign.id, {
        fromKind: EntityRefKind.Character,
        fromRef: tralliska.id,
        fromLabel: tralliska.name,
        toKind: EntityRefKind.Npc,
        toRef: suite.DupLabelRefTwo,
        toLabel: suite.DupLabelText,
        bond: suite.DupBondSecond,
      });

      const exported = store.saveCharacterTemplateFromCampaign(campaign.id, tralliska.id, {
        label: suite.SavedDirtyLabel,
      });
      assert.equal(exported.presetRelationships.length, suite.Two);
      const cleanExported = exported.presetRelationships.find((entry) => entry.toLabel === suite.CleanLabel);
      assert.notEqual(cleanExported, undefined);
      assert.equal(cleanExported.bond, suite.CleanBond);
      assert.equal(cleanExported.temperature, suite.CleanTemp);
      assert.equal(cleanExported.facets.length, suite.One);
      assert.equal(cleanExported.facets[suite.Zero].text, suite.CleanFacetText);
      assert.equal(cleanExported.milestones.length, suite.One);
      assert.equal(cleanExported.milestones[suite.Zero].summary, suite.CleanMilestoneSummary);

      const dedupedExported = exported.presetRelationships.find((entry) => entry.toLabel === suite.DupLabelText);
      assert.notEqual(dedupedExported, undefined);
      assert.equal(dedupedExported.bond, suite.DupBondFirst);

      const template = store.createCharacterTemplate({
        role: CharacterTemplateRole.Cast,
        label: suite.TemplateLabel,
        name: suite.TralliskaName,
        presetRelationships: [
          {
            toLabel: suite.FrostName,
            bond: suite.FrostBondOriginal,
            facets: [
              {
                kind: RelationshipFacetKind.Loves,
                text: suite.FrostFacetOriginal,
                strength: RelationshipFacetStrength.Deep,
              },
            ],
            milestones: [
              {
                summary: suite.FrostMilestoneOriginal,
                weight: RelationshipMilestoneWeight.Core,
              },
            ],
          },
        ],
      });

      const updated = store.updateCharacterTemplate(template.id, {
        lorebookEntries: [
          { kind: EntryKind.Relationship, about: suite.VeymarName, text: suite.VeymarLegacyBond },
          { kind: EntryKind.Relationship, about: suite.FrostName, text: suite.FrostOverwriteAttempt },
        ],
      });
      assert.equal(updated.presetRelationships.length, suite.Two);
      const preservedFrost = updated.presetRelationships[suite.Zero];
      assert.equal(preservedFrost.toLabel, suite.FrostName);
      assert.equal(preservedFrost.bond, suite.FrostBondOriginal);
      assert.equal(preservedFrost.facets.length, suite.One);
      assert.equal(preservedFrost.facets[suite.Zero].text, suite.FrostFacetOriginal);
      assert.equal(preservedFrost.milestones.length, suite.One);
      assert.equal(preservedFrost.milestones[suite.Zero].summary, suite.FrostMilestoneOriginal);
      const appendedVeymar = updated.presetRelationships[suite.One];
      assert.equal(appendedVeymar.toLabel, suite.VeymarName);
      assert.equal(appendedVeymar.bond, suite.VeymarLegacyBond);
    } finally {
      store.close();
    }
  });

  it('WorldTemplate.validateRuleToggles accepts all 69 shipped rules (MaxRuleToggles 120) and rejects 121 toggles', () => {
    const toggleSuite = Object.freeze({
      ExpectedShippedCount: 69,
      ExpectedMaxToggles: 120,
      ExcessCount: 121,
      Prefix: 'R',
      Zero: 0,
      One: 1,
    });
    assert.equal(WorldTemplate.Settings.MaxRuleToggles, toggleSuite.ExpectedMaxToggles);
    const ruleDefaults = new RuleDefaults();
    const allShippedToggles = ruleDefaults.list().map((rule) => ({
      ruleId: rule.ruleId,
      enabled: !rule.enabled,
    }));
    assert.equal(allShippedToggles.length, toggleSuite.ExpectedShippedCount);
    const validated = WorldTemplate.validateRuleToggles(allShippedToggles, { ruleDefaults });
    assert.equal(validated.length, toggleSuite.ExpectedShippedCount);

    const excessToggles = [];
    for (let index = toggleSuite.Zero; index < toggleSuite.ExcessCount; index += toggleSuite.One) {
      excessToggles.push({ ruleId: `${toggleSuite.Prefix}${index}`, enabled: true });
    }
    assert.throws(
      () => WorldTemplate.validateRuleToggles(excessToggles, { ruleDefaults }),
      RangeError,
    );
  });
});
