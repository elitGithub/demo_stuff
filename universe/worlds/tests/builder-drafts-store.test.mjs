import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { describe, it } from 'node:test';
import { AvatarImage } from '../src/store/AvatarImage.mjs';
import { BuilderDraft } from '../src/store/BuilderDraft.mjs';
import { BuilderDraftStore } from '../src/store/BuilderDraftStore.mjs';
import { RuleDefaults } from '../src/store/RuleDefaults.mjs';
import { SchemaUpgrades } from '../src/store/SchemaUpgrades.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { WorldTemplate } from '../src/store/WorldTemplate.mjs';
import { AmbienceCadence } from '../src/store/enums/AmbienceCadence.mjs';
import { BuilderSection } from '../src/store/enums/BuilderSection.mjs';
import { CampaignType } from '../src/store/enums/CampaignType.mjs';
import { CharacterTemplateRole } from '../src/store/enums/CharacterTemplateRole.mjs';
import { PovTightness } from '../src/store/enums/PovTightness.mjs';
import { ProseDensity } from '../src/store/enums/ProseDensity.mjs';
import { ShowTell } from '../src/store/enums/ShowTell.mjs';
import { VocabularyRegister } from '../src/store/enums/VocabularyRegister.mjs';
import { BuilderDraftState } from '../public/components/BuilderDraftState.mjs';

const Fixture = Object.freeze({
  MemoryDb: ':memory:',
  TempPrefix: 'worlds-builder-drafts-store-test-',
  FreshDbName: 'fresh-v16.sqlite',
  UpgradeDbName: 'upgrade-v15.sqlite',
  ExpectedLatestVersion: 35,
  VersionSixteen: 16,
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Five: 5,
  PageSizeTwo: 2,
  FillerChar: 'a',
  MultiByteFiller: 'é',
  TitleOverflowLength: 121,
  LongTitleLength: 120,
  WebpPaddingBytes: 12,
  PngPaddingBytes: 8,
  EmptyText: '',
  WhitespaceOnly: '   ',
  PragmaUserVersionSql: 'PRAGMA user_version',
  SetVersionFifteenSql: 'PRAGMA user_version = 15',
  DropV16Sql: `
    DROP INDEX IF EXISTS idx_campaign_builder_drafts_updated_at;
    DROP TABLE IF EXISTS campaign_builder_drafts;
  `,
  DraftsTableName: 'campaign_builder_drafts',
  SelectIndexExistsSql: "SELECT 1 AS present FROM sqlite_master WHERE type = 'index' AND name = ?",
  DraftsIndexName: 'idx_campaign_builder_drafts_updated_at',
  SetDraftUpdatedAtSql: 'UPDATE campaign_builder_drafts SET updated_at = ? WHERE id = ?',
  SectionLabels: Object.freeze({
    Scenario: 'Scenario',
    Player: 'Player',
    Cast: 'Cast',
    World: 'World',
    Opening: 'Opening',
  }),
  SectionNameMixed: '  wOrLd ',
  UnknownEnumValue: 'unknown-section',
  NumericValue: 42,
  CampaignTitle: 'Iron Watchtower',
  WizardCampaignTitle: 'Cinder Basin',
  DraftTitleOne: 'Sunken Citadel',
  DraftTitleTwo: 'Ashen Coast',
  DraftTitleExplicit: 'Pinned Draft Title',
  DraftTitleDirty: '  Realm of <Shadows>\nWest  ',
  DraftTitleSanitized: 'Realm of  Shadows  West',
  DraftTitleCustomCopy: '  Sunken Citadel Variant  ',
  DraftTitleCustomCopyTrimmed: 'Sunken Citadel Variant',
  UntitledCopyTitle: 'Untitled draft (Copy)',
  ExpectedCopySuffix: ' (Copy)',
  WildcardDraftTitle: '100% Pure_Wildcard\\Draft',
  WildcardPlainTitle: '1000 PureXWildcardYDraft',
  WildcardSearchQuery: '100% pure_wildcard\\',
  NoMatchSearchQuery: 'no-matching-draft-xyz',
  ForbiddenTitles: Object.freeze(['Bad <tag>', 'Bad >tag', 'Bad\tTab', 'Bad\nLine', 'Bad\u2028Sep']),
  UnknownKeyName: 'unexpectedField',
  UnknownKeyValue: 'nope',
  NotPlainValues: Object.freeze([null, [], 'text', 123, new Date()]),
  InvalidContainerValue: 'not-a-container',
  InvalidBooleanValue: 'yes',
  MissingId: '00000000-0000-0000-0000-000000000000',
  TieTimestamp: '2026-12-15T12:00:00.000Z',
  BadCursor: 'not-valid-cursor!!!',
  ExtraCursorKey: 'extra',
  ExtraCursorValue: 'boom',
  NonCanonicalBase64Suffix: 'A',
  Utf8Encoding: 'utf8',
  Base64UrlEncoding: 'base64url',
  RollbackErrorMessage: 'Force transaction rollback',
  PlayerSlug: 'rowan-ash',
  PlayerName: 'Rowan Ash',
  PlayerLabel: 'Rowan Ash Persona',
  CastSlugOne: 'ser-corvus',
  CastNameOne: 'Ser Corvus',
  CastLabelOne: 'Ser Corvus Card',
  CastSlugTwo: 'mira-vale',
  CastNameTwo: 'Mira Vale',
  CastLabelTwo: 'Mira Vale Card',
  MimeWebp: AvatarImage.Settings.MimeWebp,
  MimePng: AvatarImage.Settings.MimePng,
  PlayerAvatarPrompt: 'Warm lantern portrait of Rowan Ash.',
  CastAvatarPrompt: 'Charcoal portrait of Ser Corvus.',
  UpdatedTemplateAvatarPrompt: 'Replaced template prompt.',
  RuleToggleFieldLabel: 'ruleToggles',
  DefaultsRuleToggleFieldLabel: 'defaults.ruleToggles',
  UnknownRuleId: 'Z999',
  DraftIdWithControl: 'draft-\t-bad',
  GlossaryTermOne: 'Salt Gate',
  GlossaryDefinitionOne: 'Fortified toll bridge across the tidal flats.',
  GlossaryTermInvalid: 'Bad <Term>',
  HookTextOne: 'The harbor lantern went dark before midnight.',
  HookTextTwo: 'A sealed warrant bears the warden crest.',
  DraftModelName: 'anthropic/claude-sonnet-4.5',
  WorldTemplateName: 'Borderlands Pack',
  SummaryDraftTitlePrefix: 'Draft ',
  SymbolKeyDescription: 'draftSymbol',
  DuplicateErrorText: 'Duplicate',
  UnknownErrorText: 'Unknown',
  BadDraftDepsMessage: 'BuilderDraftStore',
  ClockValue: '2026-12-15T00:00:00.000Z',
  SoloExpeditionTitle: 'Solo Expedition',
  SoloExpeditionCopyTitle: 'Solo Expedition (Copy)',
  FoggyCoastPremise: 'Foggy coast',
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

describe('BuilderSection enum', () => {
  it('exposes all sections, validates labels, and resolves fromName cleanly', () => {
    assert.deepEqual(BuilderSection.AllValues, [
      BuilderSection.Scenario,
      BuilderSection.Player,
      BuilderSection.Cast,
      BuilderSection.World,
      BuilderSection.Opening,
    ]);
    assert.equal(BuilderSection.label(BuilderSection.Scenario), Fixture.SectionLabels.Scenario);
    assert.equal(BuilderSection.label(BuilderSection.Player), Fixture.SectionLabels.Player);
    assert.equal(BuilderSection.label(BuilderSection.Cast), Fixture.SectionLabels.Cast);
    assert.equal(BuilderSection.label(BuilderSection.World), Fixture.SectionLabels.World);
    assert.equal(BuilderSection.label(BuilderSection.Opening), Fixture.SectionLabels.Opening);
    assert.throws(() => BuilderSection.label(Fixture.UnknownEnumValue), RangeError);

    assert.equal(BuilderSection.fromName(Fixture.SectionNameMixed), BuilderSection.World);
    assert.equal(BuilderSection.fromName(Fixture.UnknownEnumValue), null);
    assert.throws(() => BuilderSection.fromName(Fixture.NumericValue), TypeError);
  });
});

describe('Schema v16 & v15 -> v16 upgrade', () => {
  it('boots a fresh database at v16 with zero local_change_seq and drafts table + index', (testContext) => {
    const tempDir = createTempDir(testContext);
    const dbPath = path.join(tempDir, Fixture.FreshDbName);
    const store = new SqliteStore(dbPath);
    try {
      assert.equal(SchemaUpgrades.Latest, Fixture.ExpectedLatestVersion);
      assert.equal(readUserVersion(dbPath), Fixture.ExpectedLatestVersion);
      assert.equal(store.getLocalChangeSeq(), Fixture.Zero);
      const created = store.createBuilderDraft();
      assert.equal(created.title, Fixture.EmptyText);
      assert.equal(created.campaignType, CampaignType.Ensemble);
      assert.equal(created.activeSection, BuilderSection.Scenario);
    } finally {
      store.close();
    }

    const rawDb = new DatabaseSync(dbPath);
    try {
      assert.equal(SchemaUpgrades.hasTable(rawDb, Fixture.DraftsTableName), true);
      const indexRow = rawDb.prepare(Fixture.SelectIndexExistsSql).get(Fixture.DraftsIndexName);
      assert.notEqual(indexRow, undefined);
    } finally {
      rawDb.close();
    }
  });

  it('upgrades an existing v15 database idempotently without bumping local_change_seq', (testContext) => {
    const tempDir = createTempDir(testContext);
    const dbPath = path.join(tempDir, Fixture.UpgradeDbName);
    let campaignId;
    let worldTemplateId;
    let characterTemplateId;
    let characterId;
    let seqBeforeUpgrade;

    const seedStore = new SqliteStore(dbPath);
    try {
      const campaign = seedStore.createCampaign({ title: Fixture.CampaignTitle });
      campaignId = campaign.id;
      const worldTemplate = seedStore.createWorldTemplate({ name: Fixture.WorldTemplateName });
      worldTemplateId = worldTemplate.id;
      const charTemplate = seedStore.createCharacterTemplate({
        role: CharacterTemplateRole.Cast,
        label: Fixture.CastLabelOne,
        name: Fixture.CastNameOne,
        slug: Fixture.CastSlugOne,
      });
      characterTemplateId = charTemplate.id;
      const character = seedStore.createCharacter(campaignId, {
        slug: Fixture.CastSlugOne,
        name: Fixture.CastNameOne,
        sourceTemplateId: characterTemplateId,
      });
      characterId = character.id;
      seqBeforeUpgrade = seedStore.getLocalChangeSeq();
    } finally {
      seedStore.close();
    }

    const rawDb = new DatabaseSync(dbPath);
    try {
      rawDb.exec(Fixture.DropV16Sql);
      rawDb.exec(Fixture.SetVersionFifteenSql);
      assert.equal(SchemaUpgrades.hasTable(rawDb, Fixture.DraftsTableName), false);
    } finally {
      rawDb.close();
    }

    const upgraded = new SqliteStore(dbPath);
    try {
      assert.equal(readUserVersion(dbPath), Fixture.ExpectedLatestVersion);
      assert.equal(upgraded.getLocalChangeSeq(), seqBeforeUpgrade);
      assert.equal(upgraded.getCampaign(campaignId).title, Fixture.CampaignTitle);
      assert.equal(upgraded.getWorldTemplate(worldTemplateId).name, Fixture.WorldTemplateName);
      assert.equal(upgraded.getCharacterTemplate(characterTemplateId).name, Fixture.CastNameOne);
      assert.equal(upgraded.getCharacter(campaignId, characterId).sourceTemplateId, characterTemplateId);

      const createdDraft = upgraded.createBuilderDraft({ title: Fixture.DraftTitleOne });
      assert.equal(upgraded.getBuilderDraft(createdDraft.id).title, Fixture.DraftTitleOne);
    } finally {
      upgraded.close();
    }

    const checkDb = new DatabaseSync(dbPath);
    try {
      const stepSixteen = SchemaUpgrades.steps.find((step) => step.version === Fixture.VersionSixteen);
      assert.notEqual(stepSixteen, undefined);
      stepSixteen.apply(checkDb);
      assert.equal(SchemaUpgrades.hasTable(checkDb, Fixture.DraftsTableName), true);
    } finally {
      checkDb.close();
    }
  });
});

describe('BuilderDraft validation', () => {
  it('validates emptyDraft and rejects unknown keys, invalid types, forbidden title chars, and >900 KB payloads', () => {
    const empty = BuilderDraft.emptyDraft();
    const validatedDefault = BuilderDraft.validateInput({ draft: empty });
    assert.equal(validatedDefault.title, Fixture.EmptyText);
    assert.equal(validatedDefault.campaignType, CampaignType.Ensemble);
    assert.equal(validatedDefault.activeSection, BuilderSection.Scenario);

    assert.throws(
      () => BuilderDraft.validateInput({ [Fixture.UnknownKeyName]: Fixture.UnknownKeyValue }),
      RangeError,
    );
    assert.throws(
      () => BuilderDraft.validateInput({ draft: { [Fixture.UnknownKeyName]: Fixture.UnknownKeyValue } }),
      RangeError,
    );
    assert.throws(
      () => BuilderDraft.validateInput({}, { partial: Fixture.InvalidBooleanValue }),
      TypeError,
    );

    for (const nonPlain of Fixture.NotPlainValues) {
      assert.throws(() => BuilderDraft.validateInput({ draft: nonPlain }), TypeError);
    }
    const symbolDraft = { [Symbol(Fixture.SymbolKeyDescription)]: Fixture.One };
    assert.throws(() => BuilderDraft.validateInput({ draft: symbolDraft }), TypeError);

    assert.throws(() => BuilderDraft.validateInput({ activeSection: Fixture.UnknownEnumValue }), RangeError);
    assert.throws(() => BuilderDraft.validateInput({ activeSection: Fixture.NumericValue }), TypeError);
    assert.throws(() => BuilderDraft.validateInput({ campaignType: Fixture.UnknownEnumValue }), RangeError);
    assert.throws(() => BuilderDraft.validateInput({ campaignType: Fixture.NumericValue }), TypeError);
    assert.throws(
      () => BuilderDraft.validateInput({ draft: { campaignType: Fixture.UnknownEnumValue } }),
      RangeError,
    );

    assert.throws(() => BuilderDraft.validateInput({ title: Fixture.NumericValue }), TypeError);
    assert.throws(
      () => BuilderDraft.validateInput({ title: Fixture.FillerChar.repeat(Fixture.TitleOverflowLength) }),
      RangeError,
    );
    for (const forbiddenTitle of Fixture.ForbiddenTitles) {
      assert.throws(() => BuilderDraft.validateInput({ title: forbiddenTitle }), RangeError);
    }

    for (const objectKey of BuilderDraft.Settings.PlainObjectDraftKeys) {
      assert.throws(
        () => BuilderDraft.validateInput({ draft: { [objectKey]: Fixture.InvalidContainerValue } }),
        TypeError,
      );
      assert.throws(
        () => BuilderDraft.validateInput({ draft: { [objectKey]: [] } }),
        TypeError,
      );
    }
    for (const arrayKey of BuilderDraft.Settings.ArrayDraftKeys) {
      assert.throws(
        () => BuilderDraft.validateInput({ draft: { [arrayKey]: {} } }),
        TypeError,
      );
    }
    for (const stringKey of BuilderDraft.Settings.StringDraftKeys) {
      assert.throws(
        () => BuilderDraft.validateInput({ draft: { [stringKey]: Fixture.NumericValue } }),
        TypeError,
      );
    }
    for (const booleanKey of BuilderDraft.Settings.BooleanDraftKeys) {
      assert.throws(
        () => BuilderDraft.validateInput({ draft: { [booleanKey]: Fixture.InvalidBooleanValue } }),
        TypeError,
      );
    }

    const oversizedAscii = Fixture.FillerChar.repeat(BuilderDraft.Settings.MaxDraftJsonBytes);
    assert.throws(
      () => BuilderDraft.validateInput({ draft: { scenario: { premise: oversizedAscii } } }),
      RangeError,
    );

    const multiByteCharCount = Math.floor(BuilderDraft.Settings.MaxDraftJsonBytes / Fixture.Two) + Fixture.One;
    const oversizedUtf8 = Fixture.MultiByteFiller.repeat(multiByteCharCount);
    assert.equal(oversizedUtf8.length < BuilderDraft.Settings.MaxDraftJsonBytes, true);
    assert.throws(
      () => BuilderDraft.validateInput({ draft: { scenario: { premise: oversizedUtf8 } } }),
      RangeError,
    );
  });

  it('a draft keeps its world default and refuses wrong types', () => {
    const suite = Object.freeze({
      Title: 'World Default Draft',
      SetKey: 'fantasy',
      Variants: Object.freeze({ magic: 'without' }),
      NotAString: 1,
      NotAnObject: Object.freeze([]),
    });
    const store = new SqliteStore(Fixture.MemoryDb);
    try {
      const created = store.createBuilderDraft({
        title: suite.Title,
        draft: {
          ...BuilderDraft.emptyDraft(),
          worldDefault: suite.SetKey,
          worldDefaultVariants: { ...suite.Variants },
        },
      });
      const fetched = store.getBuilderDraft(created.id);
      assert.equal(fetched.draft.worldDefault, suite.SetKey);
      assert.deepEqual(fetched.draft.worldDefaultVariants, { ...suite.Variants });
    } finally {
      store.close();
    }

    assert.throws(
      () => BuilderDraft.validateInput({ draft: { worldDefault: suite.NotAString } }, { partial: true }),
      TypeError,
    );
    assert.throws(
      () => BuilderDraft.validateInput({ draft: { worldDefaultVariants: suite.NotAnObject } }, { partial: true }),
      TypeError,
    );
    const olderDraft = BuilderDraft.emptyDraft();
    delete olderDraft.worldDefault;
    delete olderDraft.worldDefaultVariants;
    assert.deepEqual(BuilderDraft.validateInput({ draft: olderDraft }).draft, olderDraft);
  });

  it('validates scenario.ambienceCadence when present and persists valid values', () => {
    const suite = Object.freeze({
      Title: 'Ambience Draft',
      InvalidCadence: 'constant',
      NotAString: 7,
    });
    const store = new SqliteStore(Fixture.MemoryDb);
    try {
      const created = store.createBuilderDraft({
        title: suite.Title,
        draft: {
          ...BuilderDraft.emptyDraft(),
          scenario: { ambienceCadence: AmbienceCadence.Steady },
        },
      });
      const fetched = store.getBuilderDraft(created.id);
      assert.equal(fetched.draft.scenario.ambienceCadence, AmbienceCadence.Steady);
    } finally {
      store.close();
    }

    assert.throws(
      () => BuilderDraft.validateInput(
        { draft: { scenario: { ambienceCadence: suite.NotAString } } },
        { partial: true },
      ),
      TypeError,
    );
    assert.throws(
      () => BuilderDraft.validateInput(
        { draft: { scenario: { ambienceCadence: null } } },
        { partial: true },
      ),
      TypeError,
    );
    assert.throws(
      () => BuilderDraft.validateInput(
        { draft: { scenario: { ambienceCadence: suite.InvalidCadence } } },
        { partial: true },
      ),
      RangeError,
    );
  });

  it('validates and normalizes all 8 scenario prose dials when present while preserving empty scenario objects', () => {
    const suite = Object.freeze({
      Title: 'Prose Dials Draft',
      StyleAnchor: 'Raymond Chandler',
      GenreFlavor: 'Gritty maritime mystery',
      RawAvoidWords: 'suddenly, Suddenly;\napparently\t  suddenly ,smirk',
      ExpectedAvoidWords: 'suddenly, apparently, smirk',
      SessionFocus: 'Trace the harbor ledger tonight',
      InvalidEnum: 'invalid_mode',
      AngleBracketText: 'No <tags> allowed',
      NotAString: 42,
    });
    const emptyScenarioDraft = BuilderDraft.emptyDraft();
    const validatedEmpty = BuilderDraft.validateInput({ draft: emptyScenarioDraft });
    assert.deepEqual(validatedEmpty.draft.scenario, {});

    const store = new SqliteStore(Fixture.MemoryDb);
    try {
      const created = store.createBuilderDraft({
        title: suite.Title,
        draft: {
          ...BuilderDraft.emptyDraft(),
          scenario: {
            styleAnchor: suite.StyleAnchor,
            proseDensity: ProseDensity.Sparse,
            vocabularyRegister: VocabularyRegister.Hardboiled,
            showTell: ShowTell.StrictShow,
            povTightness: PovTightness.Tight,
            genreFlavor: suite.GenreFlavor,
            avoidWords: suite.RawAvoidWords,
            sessionFocus: suite.SessionFocus,
          },
        },
      });
      const fetched = store.getBuilderDraft(created.id);
      assert.equal(fetched.draft.scenario.styleAnchor, suite.StyleAnchor);
      assert.equal(fetched.draft.scenario.proseDensity, ProseDensity.Sparse);
      assert.equal(fetched.draft.scenario.vocabularyRegister, VocabularyRegister.Hardboiled);
      assert.equal(fetched.draft.scenario.showTell, ShowTell.StrictShow);
      assert.equal(fetched.draft.scenario.povTightness, PovTightness.Tight);
      assert.equal(fetched.draft.scenario.genreFlavor, suite.GenreFlavor);
      assert.equal(fetched.draft.scenario.avoidWords, suite.ExpectedAvoidWords);
      assert.equal(fetched.draft.scenario.sessionFocus, suite.SessionFocus);
    } finally {
      store.close();
    }

    assert.throws(
      () => BuilderDraft.validateInput({ draft: { scenario: { proseDensity: suite.InvalidEnum } } }, { partial: true }),
      RangeError,
    );
    assert.throws(
      () => BuilderDraft.validateInput({ draft: { scenario: { vocabularyRegister: suite.InvalidEnum } } }, { partial: true }),
      RangeError,
    );
    assert.throws(
      () => BuilderDraft.validateInput({ draft: { scenario: { showTell: suite.InvalidEnum } } }, { partial: true }),
      RangeError,
    );
    assert.throws(
      () => BuilderDraft.validateInput({ draft: { scenario: { povTightness: suite.InvalidEnum } } }, { partial: true }),
      RangeError,
    );
    assert.throws(
      () => BuilderDraft.validateInput({ draft: { scenario: { styleAnchor: suite.AngleBracketText } } }, { partial: true }),
      RangeError,
    );
    assert.throws(
      () => BuilderDraft.validateInput({ draft: { scenario: { genreFlavor: suite.NotAString } } }, { partial: true }),
      TypeError,
    );
  });
});

describe('BuilderDraftStore CRUD, auto-sync, pagination, search & rollback', () => {
  it('validates constructor dependencies cleanly', () => {
    assert.throws(() => new BuilderDraftStore(null), TypeError);
    assert.throws(() => new BuilderDraftStore({}), (error) => {
      return error instanceof TypeError && error.message.includes(Fixture.BadDraftDepsMessage);
    });
    assert.throws(
      () => new BuilderDraftStore({
        db: null,
        runTransaction: (operation) => operation(),
        bumpChangeSeq: () => {},
        clock: () => Fixture.ClockValue,
      }),
      TypeError,
    );
  });

  it('auto-syncs title/campaignType on update only when omitted, handles duplicate/delete seq, and rolls back cleanly', () => {
    const store = new SqliteStore(Fixture.MemoryDb);
    const observedSeqs = [];
    store.setOnChange((seq) => {
      observedSeqs.push(seq);
    });
    try {
      const created = store.createBuilderDraft({
        draft: {
          campaignType: CampaignType.Solo,
          generatorModelOverride: Fixture.DraftModelName,
          scenario: {
            title: Fixture.DraftTitleOne,
            hooks: [Fixture.HookTextOne, Fixture.HookTextTwo],
          },
          cast: [{ name: Fixture.CastNameOne }],
          world: {
            glossary: [{ term: Fixture.GlossaryTermOne, definition: Fixture.GlossaryDefinitionOne }],
          },
        },
      });
      assert.equal(created.title, Fixture.DraftTitleOne);
      assert.equal(created.campaignType, CampaignType.Solo);
      assert.equal(created.activeSection, BuilderSection.Scenario);
      assert.equal(store.getLocalChangeSeq(), Fixture.One);

      const sectionOnly = store.updateBuilderDraft(created.id, {
        activeSection: BuilderSection.World,
      });
      assert.equal(sectionOnly.title, Fixture.DraftTitleOne);
      assert.equal(sectionOnly.campaignType, CampaignType.Solo);
      assert.equal(sectionOnly.activeSection, BuilderSection.World);

      const syncedDirty = store.updateBuilderDraft(created.id, {
        draft: {
          campaignType: CampaignType.Ensemble,
          scenario: { title: Fixture.DraftTitleDirty },
        },
      });
      assert.equal(syncedDirty.title, Fixture.DraftTitleSanitized);
      assert.equal(syncedDirty.campaignType, CampaignType.Ensemble);

      const explicitOverrides = store.updateBuilderDraft(created.id, {
        title: Fixture.DraftTitleExplicit,
        campaignType: CampaignType.Solo,
        draft: {
          campaignType: CampaignType.Ensemble,
          scenario: { title: Fixture.DraftTitleTwo },
        },
      });
      assert.equal(explicitOverrides.title, Fixture.DraftTitleExplicit);
      assert.equal(explicitOverrides.campaignType, CampaignType.Solo);

      const withoutScenarioTitle = store.updateBuilderDraft(created.id, {
        draft: {
          world: { glossary: [] },
        },
      });
      assert.equal(withoutScenarioTitle.title, Fixture.DraftTitleExplicit);

      const clearedTitle = store.updateBuilderDraft(created.id, {
        draft: {
          scenario: { title: Fixture.EmptyText },
        },
      });
      assert.equal(clearedTitle.title, Fixture.EmptyText);

      const seqBeforeMissing = store.getLocalChangeSeq();
      assert.equal(store.updateBuilderDraft(Fixture.MissingId, { title: Fixture.DraftTitleTwo }), null);
      assert.equal(store.duplicateBuilderDraft(Fixture.MissingId), null);
      assert.equal(store.deleteBuilderDraft(Fixture.MissingId), false);
      assert.equal(store.getLocalChangeSeq(), seqBeforeMissing);

      const untitledCopy = store.duplicateBuilderDraft(created.id);
      assert.equal(untitledCopy.title, Fixture.UntitledCopyTitle);
      assert.equal(untitledCopy.draft.scenario.title, Fixture.UntitledCopyTitle);
      assert.notEqual(untitledCopy.id, created.id);

      const maxLenTitle = Fixture.FillerChar.repeat(Fixture.LongTitleLength);
      const longDraft = store.createBuilderDraft({ title: maxLenTitle });
      const clampedCopy = store.duplicateBuilderDraft(longDraft.id);
      assert.equal(clampedCopy.title.length, BuilderDraft.Settings.MaxTitleLength);
      assert.equal(clampedCopy.title.endsWith(Fixture.ExpectedCopySuffix), true);

      const customCopy = store.duplicateBuilderDraft(longDraft.id, { title: Fixture.DraftTitleCustomCopy });
      assert.equal(customCopy.title, Fixture.DraftTitleCustomCopyTrimmed);
      assert.equal(customCopy.draft.scenario.title, Fixture.DraftTitleCustomCopyTrimmed);

      const seqBeforeDelete = store.getLocalChangeSeq();
      assert.equal(store.deleteBuilderDraft(customCopy.id), true);
      assert.equal(store.getLocalChangeSeq(), seqBeforeDelete + Fixture.One);
      assert.equal(store.getBuilderDraft(customCopy.id), null);

      const seqBeforeRollback = store.getLocalChangeSeq();
      const observedBeforeRollback = observedSeqs.length;
      let rolledBackId = null;
      assert.throws(() => {
        store.runTransaction(() => {
          const tempDraft = store.createBuilderDraft({ title: Fixture.DraftTitleTwo });
          rolledBackId = tempDraft.id;
          throw new Error(Fixture.RollbackErrorMessage);
        });
      }, Error);
      assert.equal(store.getBuilderDraft(rolledBackId), null);
      assert.equal(store.getLocalChangeSeq(), seqBeforeRollback);
      assert.equal(observedSeqs.length, observedBeforeRollback);
    } finally {
      store.close();
    }
  });

  it('mirrors explicit title and campaignType into default draft on create and syncs campaignType on duplicate', () => {
    const store = new SqliteStore(Fixture.MemoryDb);
    try {
      const created = store.createBuilderDraft({
        title: Fixture.SoloExpeditionTitle,
        campaignType: CampaignType.Solo,
      });
      assert.equal(created.title, Fixture.SoloExpeditionTitle);
      assert.equal(created.campaignType, CampaignType.Solo);
      assert.equal(created.draft.campaignType, CampaignType.Solo);
      assert.equal(created.draft.scenario.title, Fixture.SoloExpeditionTitle);

      const updated = store.updateBuilderDraft(created.id, {
        draft: {
          ...created.draft,
          scenario: {
            ...created.draft.scenario,
            premise: Fixture.FoggyCoastPremise,
          },
        },
      });
      assert.equal(updated.title, Fixture.SoloExpeditionTitle);
      assert.equal(updated.campaignType, CampaignType.Solo);
      assert.equal(updated.draft.scenario.premise, Fixture.FoggyCoastPremise);

      const duplicated = store.duplicateBuilderDraft(created.id);
      assert.equal(duplicated.title, Fixture.SoloExpeditionCopyTitle);
      assert.equal(duplicated.campaignType, CampaignType.Solo);
      assert.equal(duplicated.draft.campaignType, CampaignType.Solo);
      assert.equal(duplicated.draft.scenario.title, Fixture.SoloExpeditionCopyTitle);

      const overridden = store.updateBuilderDraft(created.id, {
        campaignType: CampaignType.Solo,
        draft: {
          ...created.draft,
          campaignType: CampaignType.Ensemble,
        },
      });
      assert.equal(overridden.campaignType, CampaignType.Solo);
      const duplicatedOverride = store.duplicateBuilderDraft(created.id);
      assert.equal(duplicatedOverride.campaignType, CampaignType.Solo);
      assert.equal(duplicatedOverride.draft.campaignType, CampaignType.Solo);
    } finally {
      store.close();
    }
  });

  it('lists drafts with accurate counts, wildcard-escaped search, id DESC tie-breaking, and strict cursor validation', (testContext) => {
    const tempDir = createTempDir(testContext);
    const dbPath = path.join(tempDir, Fixture.FreshDbName);
    const store = new SqliteStore(dbPath);
    try {
      const createdIds = [];
      for (let index = Fixture.Zero; index < Fixture.Five; index += Fixture.One) {
        const draft = store.createBuilderDraft({
          title: `${Fixture.SummaryDraftTitlePrefix}${index}`,
          draft: {
            scenario: {
              title: `${Fixture.SummaryDraftTitlePrefix}${index}`,
              hooks: [Fixture.HookTextOne, Fixture.HookTextTwo],
            },
            cast: [{ name: Fixture.CastNameOne }, { name: Fixture.CastNameTwo }],
            world: {
              glossary: [
                { term: Fixture.GlossaryTermOne, definition: Fixture.GlossaryDefinitionOne },
              ],
            },
          },
        });
        createdIds.push(draft.id);
      }

      const rawDb = new DatabaseSync(dbPath);
      try {
        const updateStmt = rawDb.prepare(Fixture.SetDraftUpdatedAtSql);
        for (const draftId of createdIds) {
          updateStmt.run(Fixture.TieTimestamp, draftId);
        }
      } finally {
        rawDb.close();
      }

      const collectedIds = [];
      let cursor = null;
      do {
        const page = store.listBuilderDrafts({ limit: Fixture.PageSizeTwo, after: cursor });
        assert.equal(page.total, Fixture.Five);
        for (const item of page.items) {
          assert.equal(item.castCount, Fixture.Two);
          assert.equal(item.glossaryCount, Fixture.One);
          assert.equal(item.hookCount, Fixture.Two);
          collectedIds.push(item.id);
        }
        cursor = page.nextCursor;
      } while (cursor !== null);

      const expectedTieOrder = [...createdIds].sort((leftId, rightId) => {
        if (leftId < rightId) {
          return Fixture.One;
        }
        if (leftId > rightId) {
          return -Fixture.One;
        }
        return Fixture.Zero;
      });
      assert.deepEqual(collectedIds, expectedTieOrder);

      const firstPage = store.listBuilderDrafts({ limit: Fixture.PageSizeTwo });
      assert.notEqual(firstPage.nextCursor, null);
      assert.throws(() => store.listBuilderDrafts({ after: Fixture.BadCursor }), RangeError);
      assert.throws(
        () => store.listBuilderDrafts({ after: `${firstPage.nextCursor}${Fixture.NonCanonicalBase64Suffix}` }),
        RangeError,
      );
      const extraKeyCursor = Buffer.from(
        JSON.stringify({
          updatedAt: Fixture.TieTimestamp,
          id: Fixture.MissingId,
          [Fixture.ExtraCursorKey]: Fixture.ExtraCursorValue,
        }),
        Fixture.Utf8Encoding,
      ).toString(Fixture.Base64UrlEncoding);
      assert.throws(() => store.listBuilderDrafts({ after: extraKeyCursor }), RangeError);
      const missingKeyCursor = Buffer.from(
        JSON.stringify({ updatedAt: Fixture.TieTimestamp }),
        Fixture.Utf8Encoding,
      ).toString(Fixture.Base64UrlEncoding);
      assert.throws(() => store.listBuilderDrafts({ after: missingKeyCursor }), RangeError);

      const wildcardDraft = store.createBuilderDraft({ title: Fixture.WildcardDraftTitle });
      store.createBuilderDraft({ title: Fixture.WildcardPlainTitle });
      const wildcardMatches = store.listBuilderDrafts({ q: Fixture.WildcardSearchQuery });
      assert.equal(wildcardMatches.total, Fixture.One);
      assert.equal(wildcardMatches.items[Fixture.Zero].id, wildcardDraft.id);
      assert.equal(store.listBuilderDrafts({ q: Fixture.NoMatchSearchQuery }).total, Fixture.Zero);
    } finally {
      store.close();
    }
  });
});

describe('createCampaignFromWizard ruleToggles, template avatar copy & atomic draftId cleanup', () => {
  it('applies ruleToggles to campaign_rules and rejects unknown/duplicate/non-boolean toggles with ruleToggles label', () => {
    const store = new SqliteStore(Fixture.MemoryDb);
    try {
      const defaultRules = new RuleDefaults().list();
      const firstEnabledRule = defaultRules.find((rule) => rule.enabled === true);
      const firstDisabledRule = defaultRules.find((rule) => rule.enabled === false);
      assert.notEqual(firstEnabledRule, undefined);
      assert.notEqual(firstDisabledRule, undefined);

      const toggles = [
        { ruleId: firstEnabledRule.ruleId, enabled: false },
        { ruleId: firstDisabledRule.ruleId, enabled: true },
      ];
      const created = store.createCampaignFromWizard({
        title: Fixture.WizardCampaignTitle,
        ruleToggles: toggles,
      });
      const rules = store.listCampaignRules(created.campaign.id);
      const enabledById = new Map(rules.map((rule) => [rule.ruleId, rule.enabled]));
      assert.equal(enabledById.get(firstEnabledRule.ruleId), false);
      assert.equal(enabledById.get(firstDisabledRule.ruleId), true);

      const campaignCountBeforeErrors = store.listCampaigns().total;
      assert.throws(
        () => store.createCampaignFromWizard({
          title: Fixture.CampaignTitle,
          ruleToggles: [{ ruleId: Fixture.UnknownRuleId, enabled: true }],
        }),
        (error) => {
          return (
            error instanceof RangeError &&
            error.message.includes(Fixture.UnknownErrorText) &&
            error.message.includes(Fixture.RuleToggleFieldLabel) &&
            !error.message.includes(Fixture.DefaultsRuleToggleFieldLabel)
          );
        },
      );
      assert.throws(
        () => store.createCampaignFromWizard({
          title: Fixture.CampaignTitle,
          ruleToggles: [
            { ruleId: firstEnabledRule.ruleId, enabled: false },
            { ruleId: firstEnabledRule.ruleId, enabled: true },
          ],
        }),
        (error) => {
          return (
            error instanceof RangeError &&
            error.message.includes(Fixture.DuplicateErrorText) &&
            error.message.includes(Fixture.RuleToggleFieldLabel) &&
            !error.message.includes(Fixture.DefaultsRuleToggleFieldLabel)
          );
        },
      );
      assert.throws(
        () => store.createCampaignFromWizard({
          title: Fixture.CampaignTitle,
          ruleToggles: [{ ruleId: firstEnabledRule.ruleId, enabled: Fixture.InvalidBooleanValue }],
        }),
        (error) => {
          return (
            error instanceof TypeError &&
            error.message.includes(Fixture.RuleToggleFieldLabel) &&
            !error.message.includes(Fixture.DefaultsRuleToggleFieldLabel)
          );
        },
      );
      assert.equal(store.listCampaigns().total, campaignCountBeforeErrors);

      const directValidated = WorldTemplate.validateRuleToggles(toggles, {
        ruleDefaults: new RuleDefaults(),
        fieldLabel: Fixture.RuleToggleFieldLabel,
      });
      assert.equal(directValidated.length, Fixture.Two);
    } finally {
      store.close();
    }
  });

  it('atomically copies template avatars for player and cast, handles avatarless templates, and isolates post-launch edits/deletes', () => {
    const store = new SqliteStore(Fixture.MemoryDb);
    try {
      const playerTemplate = store.createCharacterTemplate({
        role: CharacterTemplateRole.Player,
        label: Fixture.PlayerLabel,
        name: Fixture.PlayerName,
        slug: Fixture.PlayerSlug,
      });
      const castWithAvatarTemplate = store.createCharacterTemplate({
        role: CharacterTemplateRole.Cast,
        label: Fixture.CastLabelOne,
        name: Fixture.CastNameOne,
        slug: Fixture.CastSlugOne,
      });
      const castWithoutAvatarTemplate = store.createCharacterTemplate({
        role: CharacterTemplateRole.Cast,
        label: Fixture.CastLabelTwo,
        name: Fixture.CastNameTwo,
        slug: Fixture.CastSlugTwo,
      });

      const playerBlob = buildImageBytes(Fixture.MimeWebp, Fixture.WebpPaddingBytes);
      const castBlob = buildImageBytes(Fixture.MimePng, Fixture.PngPaddingBytes);
      const replacedBlob = buildImageBytes(Fixture.MimePng, Fixture.WebpPaddingBytes);

      store.upsertCharacterTemplateAvatar(playerTemplate.id, {
        mimeType: Fixture.MimeWebp,
        imageBlob: playerBlob,
        prompt: Fixture.PlayerAvatarPrompt,
      });
      store.upsertCharacterTemplateAvatar(castWithAvatarTemplate.id, {
        mimeType: Fixture.MimePng,
        imageBlob: castBlob,
        prompt: Fixture.CastAvatarPrompt,
      });

      const created = store.createCampaignFromWizard({
        title: Fixture.WizardCampaignTitle,
        player: {
          slug: Fixture.PlayerSlug,
          name: Fixture.PlayerName,
          sourceTemplateId: playerTemplate.id,
        },
        cast: [
          {
            slug: Fixture.CastSlugOne,
            name: Fixture.CastNameOne,
            sourceTemplateId: castWithAvatarTemplate.id,
          },
          {
            slug: Fixture.CastSlugTwo,
            name: Fixture.CastNameTwo,
            sourceTemplateId: castWithoutAvatarTemplate.id,
          },
        ],
      });

      assert.equal(created.characters.length, Fixture.Three);
      const returnedPlayer = created.characters.find((character) => character.slug === Fixture.PlayerSlug);
      const returnedCastWithAvatar = created.characters.find((character) => character.slug === Fixture.CastSlugOne);
      const returnedCastWithoutAvatar = created.characters.find((character) => character.slug === Fixture.CastSlugTwo);

      assert.equal(returnedPlayer.hasAvatar, true);
      assert.notEqual(returnedPlayer.avatarUpdatedAt, null);
      assert.equal(returnedPlayer.avatarPrompt, Fixture.PlayerAvatarPrompt);

      assert.equal(returnedCastWithAvatar.hasAvatar, true);
      assert.notEqual(returnedCastWithAvatar.avatarUpdatedAt, null);
      assert.equal(returnedCastWithAvatar.avatarPrompt, Fixture.CastAvatarPrompt);

      assert.equal(returnedCastWithoutAvatar.hasAvatar, false);
      assert.equal(returnedCastWithoutAvatar.avatarUpdatedAt, null);

      const playerAvatarBeforeEdit = store.getCharacterAvatar(created.campaign.id, returnedPlayer.id);
      const castAvatarBeforeDelete = store.getCharacterAvatar(created.campaign.id, returnedCastWithAvatar.id);
      assert.equal(playerAvatarBeforeEdit.mimeType, Fixture.MimeWebp);
      assert.equal(playerAvatarBeforeEdit.imageBlob.equals(playerBlob), true);
      assert.equal(castAvatarBeforeDelete.mimeType, Fixture.MimePng);
      assert.equal(castAvatarBeforeDelete.imageBlob.equals(castBlob), true);

      store.upsertCharacterTemplateAvatar(playerTemplate.id, {
        mimeType: Fixture.MimePng,
        imageBlob: replacedBlob,
        prompt: Fixture.UpdatedTemplateAvatarPrompt,
      });
      store.deleteCharacterTemplateAvatar(castWithAvatarTemplate.id);
      store.deleteCharacterTemplate(castWithAvatarTemplate.id);

      const playerAvatarAfterEdit = store.getCharacterAvatar(created.campaign.id, returnedPlayer.id);
      const castAvatarAfterDelete = store.getCharacterAvatar(created.campaign.id, returnedCastWithAvatar.id);
      assert.equal(playerAvatarAfterEdit.mimeType, Fixture.MimeWebp);
      assert.equal(playerAvatarAfterEdit.imageBlob.equals(playerBlob), true);
      assert.equal(playerAvatarAfterEdit.prompt, Fixture.PlayerAvatarPrompt);
      assert.equal(castAvatarAfterDelete.mimeType, Fixture.MimePng);
      assert.equal(castAvatarAfterDelete.imageBlob.equals(castBlob), true);
      assert.equal(castAvatarAfterDelete.prompt, Fixture.CastAvatarPrompt);
    } finally {
      store.close();
    }
  });

  it('deletes draftId atomically on success, ignores missing draftId, rejects invalid draftId, and preserves draft on rollback', () => {
    const store = new SqliteStore(Fixture.MemoryDb);
    try {
      const keptDraft = store.createBuilderDraft({ title: Fixture.DraftTitleOne });
      const deletedDraft = store.createBuilderDraft({ title: Fixture.DraftTitleTwo });

      assert.throws(
        () => store.createCampaignFromWizard({
          title: Fixture.CampaignTitle,
          draftId: Fixture.NumericValue,
        }),
        TypeError,
      );
      assert.throws(
        () => store.createCampaignFromWizard({
          title: Fixture.CampaignTitle,
          draftId: Fixture.WhitespaceOnly,
        }),
        RangeError,
      );
      assert.throws(
        () => store.createCampaignFromWizard({
          title: Fixture.CampaignTitle,
          draftId: Fixture.DraftIdWithControl,
        }),
        RangeError,
      );

      const campaignsBeforeRollback = store.listCampaigns().total;
      assert.throws(
        () => store.createCampaignFromWizard({
          title: Fixture.CampaignTitle,
          draftId: keptDraft.id,
          glossary: [{ term: Fixture.GlossaryTermInvalid, definition: Fixture.GlossaryDefinitionOne }],
        }),
        RangeError,
      );
      assert.equal(store.listCampaigns().total, campaignsBeforeRollback);
      assert.notEqual(store.getBuilderDraft(keptDraft.id), null);
      assert.equal(store.getBuilderDraft(keptDraft.id).title, Fixture.DraftTitleOne);

      const launchedWithDraft = store.createCampaignFromWizard({
        title: Fixture.WizardCampaignTitle,
        draftId: deletedDraft.id,
      });
      assert.notEqual(store.getCampaign(launchedWithDraft.campaign.id), null);
      assert.equal(store.getBuilderDraft(deletedDraft.id), null);
      assert.notEqual(store.getBuilderDraft(keptDraft.id), null);

      const launchedWithMissingDraft = store.createCampaignFromWizard({
        title: Fixture.CampaignTitle,
        draftId: Fixture.MissingId,
      });
      assert.notEqual(store.getCampaign(launchedWithMissingDraft.campaign.id), null);
    } finally {
      store.close();
    }
  });

  it('Task C2: BuilderDraft round-trips glossary deepNotes/knowledgeDomains/knownBy and character knowledgeDomains without stripping', () => {
    const suite = Object.freeze({
      Zero: 0,
      EmptyText: '',
      DraftTitle: 'Knowledge Depth Draft',
      TermText: 'Cipher Gate',
      DeepNotesText: 'Unlocked only with resonant silver.',
      DomainsArcaneRuins: Object.freeze(['arcane', 'ruins']),
      DomainsMilitary: Object.freeze(['military']),
      KnownByIds: Object.freeze(['char-taryn']),
      CastName: 'Taryn',
      CastSlug: 'taryn',
      PlayerName: 'Frost',
      PlayerSlug: 'frost',
    });

    const store = new SqliteStore(Fixture.MemoryDb);
    try {
      const created = store.createBuilderDraft({
        title: suite.DraftTitle,
        draft: {
          ...BuilderDraft.emptyDraft(),
          playerIncluded: true,
          player: {
            slug: suite.PlayerSlug,
            name: suite.PlayerName,
            knowledgeDomains: [...suite.DomainsMilitary],
          },
          cast: [
            {
              slug: suite.CastSlug,
              name: suite.CastName,
              knowledgeDomains: [...suite.DomainsArcaneRuins],
            },
          ],
          world: {
            glossary: [
              {
                term: suite.TermText,
                definition: suite.EmptyText,
                deepNotes: suite.DeepNotesText,
                knowledgeDomains: [...suite.DomainsArcaneRuins],
                knownBy: [...suite.KnownByIds],
              },
            ],
          },
        },
      });

      const fetched = store.getBuilderDraft(created.id);
      assert.deepEqual(fetched.draft.player.knowledgeDomains, [...suite.DomainsMilitary]);
      assert.deepEqual(fetched.draft.cast[suite.Zero].knowledgeDomains, [...suite.DomainsArcaneRuins]);
      assert.equal(fetched.draft.world.glossary[suite.Zero].definition, suite.EmptyText);
      assert.equal(fetched.draft.world.glossary[suite.Zero].deepNotes, suite.DeepNotesText);
      assert.deepEqual(fetched.draft.world.glossary[suite.Zero].knowledgeDomains, [...suite.DomainsArcaneRuins]);
      assert.deepEqual(fetched.draft.world.glossary[suite.Zero].knownBy, [...suite.KnownByIds]);
    } finally {
      store.close();
    }
  });

  it('Task 2: BuilderDraftState normalizes, mutates, validates, and maps presetRelationships across drafts, wizard payload, and cast context', () => {
    const suite = Object.freeze({
      Zero: 0,
      One: 1,
      Two: 2,
      Five: 5,
      NegativeOne: -1,
      NonIntegerIndex: 1.5,
      Title: 'Preset Draft Campaign',
      CastName: 'Tralliska the Gray',
      CastSlug: 'tralliska',
      TargetFrostPadded: '  Frost Stormcrown  ',
      TargetFrost: 'Frost Stormcrown',
      TargetVeymar: 'Lord Veymar',
      BondPadded: '  Sworn sister in arms.  ',
      BondTrimmed: 'Sworn sister in arms.',
      BondUpdated: 'Former lovers bound by winter oath.',
      TempPadded: '  Quietly guarded today.  ',
      TempTrimmed: 'Quietly guarded today.',
      FacetTextPadded: '  Still loves him deeply.  ',
      FacetTextTrimmed: 'Still loves him deeply.',
      MilestoneSummaryPadded: '  Held the gate together.  ',
      MilestoneSummaryTrimmed: 'Held the gate together.',
      InvalidEnum: 'not-a-valid-enum',
      ForbiddenAngleText: 'Bad <tag> text',
      NotAnObject: 'not-an-object',
      EmptyText: '',
      OverToLabelCount: 201,
      OverBondCount: 601,
      OverFacetCount: 401,
      RepeatChar: 'x',
    });

    const draft = BuilderDraftState.createEmptyDraft();
    draft.scenario.title = suite.Title;
    const member = BuilderDraftState.createEmptyCharacter({ isPlayer: false });
    member.name = suite.CastName;
    member.slug = suite.CastSlug;
    assert.deepEqual(member.presetRelationships, []);

    assert.throws(() => BuilderDraftState.addPresetRelationship(null, {}), TypeError);
    assert.throws(() => BuilderDraftState.addPresetRelationship(member, suite.NotAnObject), TypeError);
    assert.throws(() => BuilderDraftState.updatePresetRelationship(member, suite.NonIntegerIndex, {}), TypeError);
    assert.throws(() => BuilderDraftState.updatePresetRelationship(member, suite.Zero, {}), RangeError);
    assert.throws(() => BuilderDraftState.removePresetRelationship(member, suite.NegativeOne), RangeError);

    const addedFirst = BuilderDraftState.addPresetRelationship(member, {
      toLabel: suite.TargetFrostPadded,
      bond: suite.BondPadded,
      temperature: suite.TempPadded,
      visibility: suite.InvalidEnum,
      facets: [
        {
          kind: BuilderDraftState.RelationshipFacetKind.Loves,
          text: suite.FacetTextPadded,
          strength: BuilderDraftState.RelationshipFacetStrength.Deep,
        },
      ],
      milestones: [
        {
          summary: suite.MilestoneSummaryPadded,
          weight: BuilderDraftState.RelationshipMilestoneWeight.Core,
          day: suite.Two,
          sceneNumber: suite.One,
          turnSeq: suite.Five,
        },
      ],
    });
    assert.equal(addedFirst.visibility, BuilderDraftState.RelationshipVisibility.Hidden);
    assert.equal(addedFirst.pinned, true);
    assert.equal(addedFirst.facets.length, suite.One);
    assert.equal(addedFirst.facets[suite.Zero].pinned, true);
    assert.equal(addedFirst.milestones.length, suite.One);
    assert.equal(addedFirst.milestones[suite.Zero].day, suite.Two);

    BuilderDraftState.addPresetRelationship(member, {
      toLabel: suite.TargetVeymar,
      bond: suite.BondUpdated,
      visibility: BuilderDraftState.RelationshipVisibility.Public,
      pinned: false,
    });
    assert.equal(member.presetRelationships.length, suite.Two);

    const updatedFirst = BuilderDraftState.updatePresetRelationship(member, suite.Zero, {
      bond: suite.BondUpdated,
    });
    assert.equal(updatedFirst.bond, suite.BondUpdated);
    assert.equal(updatedFirst.toLabel, suite.TargetFrostPadded);

    const removedSecond = BuilderDraftState.removePresetRelationship(member, suite.One);
    assert.equal(removedSecond.toLabel, suite.TargetVeymar);
    assert.equal(member.presetRelationships.length, suite.One);

    draft.cast.push(member);
    assert.equal(BuilderDraftState.validateFullDraft(draft).valid, true);

    const castContext = BuilderDraftState.buildCastContext(draft);
    assert.equal(castContext.length, suite.One);
    assert.equal(castContext[suite.Zero].presetRelationships.length, suite.One);
    assert.equal(castContext[suite.Zero].presetRelationships[suite.Zero].toLabel, suite.TargetFrost);
    assert.equal(castContext[suite.Zero].presetRelationships[suite.Zero].bond, suite.BondUpdated);
    assert.equal(castContext[suite.Zero].presetRelationships[suite.Zero].temperature, suite.TempTrimmed);
    assert.equal(castContext[suite.Zero].presetRelationships[suite.Zero].facets[suite.Zero].text, suite.FacetTextTrimmed);
    assert.equal(
      castContext[suite.Zero].presetRelationships[suite.Zero].milestones[suite.Zero].summary,
      suite.MilestoneSummaryTrimmed,
    );

    const wizardPayload = BuilderDraftState.toWizardPayload(draft);
    assert.deepEqual(wizardPayload.cast[suite.Zero].presetRelationships, castContext[suite.Zero].presetRelationships);

    const normalizedDraft = BuilderDraftState.normalizeDraft(draft);
    assert.equal(normalizedDraft.cast[suite.Zero].presetRelationships.length, suite.One);

    const invalidCases = [
      [{ toLabel: suite.EmptyText, bond: suite.BondTrimmed }],
      [{ toLabel: suite.RepeatChar.repeat(suite.OverToLabelCount), bond: suite.BondTrimmed }],
      [{ toLabel: suite.TargetFrost, bond: suite.EmptyText }],
      [{ toLabel: suite.TargetFrost, bond: suite.RepeatChar.repeat(suite.OverBondCount) }],
      [{ toLabel: suite.TargetFrost, bond: suite.BondTrimmed, temperature: suite.ForbiddenAngleText }],
      [{ toLabel: suite.TargetFrost, bond: suite.BondTrimmed, visibility: suite.InvalidEnum }],
      [{
        toLabel: suite.TargetFrost,
        bond: suite.BondTrimmed,
        facets: [{ kind: suite.InvalidEnum, text: suite.FacetTextTrimmed }],
      }],
      [{
        toLabel: suite.TargetFrost,
        bond: suite.BondTrimmed,
        facets: [{ kind: BuilderDraftState.RelationshipFacetKind.Loves, text: suite.EmptyText }],
      }],
      [{
        toLabel: suite.TargetFrost,
        bond: suite.BondTrimmed,
        facets: [{
          kind: BuilderDraftState.RelationshipFacetKind.Loves,
          text: suite.RepeatChar.repeat(suite.OverFacetCount),
        }],
      }],
      [{
        toLabel: suite.TargetFrost,
        bond: suite.BondTrimmed,
        facets: [{
          kind: BuilderDraftState.RelationshipFacetKind.Loves,
          text: suite.FacetTextTrimmed,
          strength: suite.InvalidEnum,
        }],
      }],
      [{
        toLabel: suite.TargetFrost,
        bond: suite.BondTrimmed,
        facets: [{
          kind: BuilderDraftState.RelationshipFacetKind.Loves,
          text: suite.FacetTextTrimmed,
          visibility: suite.InvalidEnum,
        }],
      }],
      [{
        toLabel: suite.TargetFrost,
        bond: suite.BondTrimmed,
        milestones: [{ summary: suite.EmptyText }],
      }],
      [{
        toLabel: suite.TargetFrost,
        bond: suite.BondTrimmed,
        milestones: [{ summary: suite.MilestoneSummaryTrimmed, weight: suite.InvalidEnum }],
      }],
      [{
        toLabel: suite.TargetFrost,
        bond: suite.BondTrimmed,
        milestones: [{ summary: suite.MilestoneSummaryTrimmed, visibility: suite.InvalidEnum }],
      }],
      [{
        toLabel: suite.TargetFrost,
        bond: suite.BondTrimmed,
        milestones: [{ summary: suite.MilestoneSummaryTrimmed, day: suite.Zero }],
      }],
      [{
        toLabel: suite.TargetFrost,
        bond: suite.BondTrimmed,
        milestones: [{ summary: suite.MilestoneSummaryTrimmed, sceneNumber: suite.Zero }],
      }],
      [{
        toLabel: suite.TargetFrost,
        bond: suite.BondTrimmed,
        milestones: [{ summary: suite.MilestoneSummaryTrimmed, turnSeq: suite.NegativeOne }],
      }],
    ];

    for (const invalidPresets of invalidCases) {
      const checkDraft = BuilderDraftState.normalizeDraft(draft);
      checkDraft.cast[suite.Zero].presetRelationships = invalidPresets;
      const result = BuilderDraftState.validateFullDraft(checkDraft);
      assert.equal(result.valid, false);
      assert.equal(result.errors.some((err) => err.section === BuilderDraftState.Section.Cast), true);
    }
  });

  it('Task 2 Fix Round 1: BuilderDraftState enforces strict plain objects, symbol/unknown key TypeErrors, lone surrogates, pinned booleans, non-array presets, and target hygiene', () => {
    const suite = Object.freeze({
      Zero: 0,
      One: 1,
      Title: 'Strict Preset Validation',
      CastName: 'Tralliska',
      CastSlug: 'tralliska',
      LegacyRelationshipKind: 'relationship',
      TargetFrost: 'Frost',
      TargetFrostLower: 'frost',
      TargetFrostQuoted: '"Frost"',
      TargetFrostSan: 'Frost-san',
      TargetTheWarden: 'The Gray Warden',
      TargetWarden: 'Gray Warden',
      TargetCurlyApostrophe: 'Kael\u2019s Blade',
      TargetStraightApostrophe: "Kael's Blade",
      BondText: 'Sworn allies in winter.',
      LegacyBondText: 'Older legacy bond text.',
      FacetText: 'Trusts Frost completely.',
      MilestoneSummary: 'Survived the northern gate collapse.',
      LoneSurrogateText: 'Broken \uD800 surrogate',
      PunctuationOnlyTarget: '---',
      BareHonorificTarget: '-san',
      HonorificPunctTarget: '???-san',
      LeadingThePunctTarget: 'The ---',
      BareArticleSanTarget: 'The ...-san',
      BareArticleEllipsis: 'The\u2026',
      ValidTheFrost: 'The Frost',
      ValidTheo: 'Theo',
      ValidTheOne: 'The-One',
      NotAnArrayValue: 'bad',
      NonBooleanPinnedString: 'false',
      NonBooleanPinnedZero: 0,
      UnknownPresetKey: 'bogusPresetKey',
      UnknownFacetKey: 'bogusFacetKey',
      UnknownMilestoneKey: 'bogusMilestoneKey',
      LorebookKindInvalidMessage: 'Lorebook entry kind is invalid.',
      PresetToLabelNeedsNameMessage: 'Preset relationship target must contain at least one letter or number.',
      ExtraSymbol: Symbol('extra'),
    });

    const draft = BuilderDraftState.createEmptyDraft();
    draft.scenario.title = suite.Title;
    const member = BuilderDraftState.createEmptyCharacter({ isPlayer: false });
    member.name = suite.CastName;
    member.slug = suite.CastSlug;
    BuilderDraftState.addPresetRelationship(member, {
      toLabel: suite.TargetFrost,
      bond: suite.BondText,
    });

    assert.throws(() => BuilderDraftState.addPresetRelationship(new Date(), {}), TypeError);
    assert.throws(() => BuilderDraftState.addPresetRelationship(member, new Date()), TypeError);
    assert.throws(
      () => BuilderDraftState.addPresetRelationship(member, {
        toLabel: suite.TargetFrost,
        bond: suite.BondText,
        [suite.UnknownPresetKey]: true,
      }),
      TypeError,
    );
    assert.throws(
      () => BuilderDraftState.addPresetRelationship(member, {
        toLabel: suite.TargetFrost,
        bond: suite.BondText,
        [suite.ExtraSymbol]: true,
      }),
      TypeError,
    );
    assert.throws(
      () => BuilderDraftState.addPresetRelationship(member, {
        toLabel: suite.TargetFrost,
        bond: suite.BondText,
        facets: suite.NotAnArrayValue,
      }),
      TypeError,
    );
    assert.throws(
      () => BuilderDraftState.addPresetRelationship(member, {
        toLabel: suite.TargetFrost,
        bond: suite.BondText,
        facets: [{
          kind: BuilderDraftState.RelationshipFacetKind.Trusts,
          text: suite.FacetText,
          [suite.UnknownFacetKey]: true,
        }],
      }),
      TypeError,
    );
    assert.throws(
      () => BuilderDraftState.addPresetRelationship(member, {
        toLabel: suite.TargetFrost,
        bond: suite.BondText,
        facets: [{
          kind: BuilderDraftState.RelationshipFacetKind.Trusts,
          text: suite.FacetText,
          [suite.ExtraSymbol]: true,
        }],
      }),
      TypeError,
    );
    assert.throws(
      () => BuilderDraftState.addPresetRelationship(member, {
        toLabel: suite.TargetFrost,
        bond: suite.BondText,
        milestones: suite.NotAnArrayValue,
      }),
      TypeError,
    );
    assert.throws(
      () => BuilderDraftState.addPresetRelationship(member, {
        toLabel: suite.TargetFrost,
        bond: suite.BondText,
        milestones: [{
          summary: suite.MilestoneSummary,
          [suite.UnknownMilestoneKey]: true,
        }],
      }),
      TypeError,
    );
    assert.throws(
      () => BuilderDraftState.addPresetRelationship(member, {
        toLabel: suite.TargetFrost,
        bond: suite.BondText,
        milestones: [{
          summary: suite.MilestoneSummary,
          [suite.ExtraSymbol]: true,
        }],
      }),
      TypeError,
    );
    assert.throws(
      () => BuilderDraftState.updatePresetRelationship(member, suite.Zero, new Date()),
      TypeError,
    );
    assert.throws(
      () => BuilderDraftState.updatePresetRelationship(member, suite.Zero, {
        [suite.UnknownPresetKey]: true,
      }),
      TypeError,
    );
    assert.throws(
      () => BuilderDraftState.updatePresetRelationship(member, suite.Zero, {
        facets: [{
          kind: BuilderDraftState.RelationshipFacetKind.Trusts,
          text: suite.FacetText,
          [suite.UnknownFacetKey]: true,
        }],
      }),
      TypeError,
    );
    assert.throws(
      () => BuilderDraftState.updatePresetRelationship(member, suite.Zero, {
        milestones: [{
          summary: suite.MilestoneSummary,
          [suite.ExtraSymbol]: true,
        }],
      }),
      TypeError,
    );
    assert.throws(
      () => BuilderDraftState.addPresetRelationship(member, {
        toLabel: suite.TargetFrost,
        bond: suite.BondText,
        pinned: suite.NonBooleanPinnedString,
      }),
      TypeError,
    );
    assert.throws(
      () => BuilderDraftState.addPresetRelationship(member, {
        toLabel: suite.TargetFrost,
        bond: suite.BondText,
        facets: [{
          kind: BuilderDraftState.RelationshipFacetKind.Trusts,
          text: suite.FacetText,
          pinned: suite.NonBooleanPinnedString,
        }],
      }),
      TypeError,
    );
    assert.throws(
      () => BuilderDraftState.addPresetRelationship(member, {
        toLabel: suite.TargetFrost,
        bond: suite.BondText,
        milestones: [{
          summary: suite.MilestoneSummary,
          pinned: suite.NonBooleanPinnedZero,
        }],
      }),
      TypeError,
    );
    assert.throws(
      () => BuilderDraftState.updatePresetRelationship(member, suite.Zero, {
        pinned: suite.NonBooleanPinnedString,
      }),
      TypeError,
    );
    assert.throws(
      () => BuilderDraftState.updatePresetRelationship(member, suite.Zero, {
        facets: [{
          kind: BuilderDraftState.RelationshipFacetKind.Trusts,
          text: suite.FacetText,
          pinned: suite.NonBooleanPinnedString,
        }],
      }),
      TypeError,
    );
    assert.throws(
      () => BuilderDraftState.updatePresetRelationship(member, suite.Zero, {
        milestones: [{
          summary: suite.MilestoneSummary,
          pinned: suite.NonBooleanPinnedZero,
        }],
      }),
      TypeError,
    );

    draft.cast.push(member);

    const invalidPresetPayloads = [
      suite.NotAnArrayValue,
      [{ toLabel: suite.LoneSurrogateText, bond: suite.BondText }],
      [{ toLabel: suite.TargetFrost, bond: suite.LoneSurrogateText }],
      [{ toLabel: suite.PunctuationOnlyTarget, bond: suite.BondText }],
      [{ toLabel: suite.BareHonorificTarget, bond: suite.BondText }],
      [{ toLabel: suite.HonorificPunctTarget, bond: suite.BondText }],
      [{ toLabel: suite.LeadingThePunctTarget, bond: suite.BondText }],
      [{ toLabel: suite.BareArticleSanTarget, bond: suite.BondText }],
      [{ toLabel: suite.BareArticleEllipsis, bond: suite.BondText }],
      [
        { toLabel: suite.TargetFrost, bond: suite.BondText },
        { toLabel: suite.TargetFrostLower, bond: suite.BondText },
      ],
      [
        { toLabel: suite.TargetTheWarden, bond: suite.BondText },
        { toLabel: suite.TargetWarden, bond: suite.BondText },
      ],
      [
        { toLabel: suite.TargetCurlyApostrophe, bond: suite.BondText },
        { toLabel: suite.TargetStraightApostrophe, bond: suite.BondText },
      ],
      [
        { toLabel: suite.TargetFrostQuoted, bond: suite.BondText },
        { toLabel: suite.TargetFrost, bond: suite.BondText },
      ],
      [
        { toLabel: suite.TargetFrostSan, bond: suite.BondText },
        { toLabel: suite.TargetFrost, bond: suite.BondText },
      ],
      [{ toLabel: suite.TargetFrost, bond: suite.BondText, pinned: suite.NonBooleanPinnedString }],
      [{ toLabel: suite.TargetFrost, bond: suite.BondText, pinned: suite.NonBooleanPinnedZero }],
      [{
        toLabel: suite.TargetFrost,
        bond: suite.BondText,
        facets: [{
          kind: BuilderDraftState.RelationshipFacetKind.Trusts,
          text: suite.FacetText,
          pinned: suite.NonBooleanPinnedString,
        }],
      }],
      [{
        toLabel: suite.TargetFrost,
        bond: suite.BondText,
        milestones: [{
          summary: suite.MilestoneSummary,
          pinned: suite.NonBooleanPinnedZero,
        }],
      }],
    ];

    for (const invalidPresets of invalidPresetPayloads) {
      const checkDraft = BuilderDraftState.normalizeDraft(draft);
      checkDraft.cast[suite.Zero].presetRelationships = invalidPresets;
      const result = BuilderDraftState.validateFullDraft(checkDraft);
      assert.equal(result.valid, false);
      assert.equal(result.errors.some((err) => err.section === BuilderDraftState.Section.Cast), true);
    }

    const rawLegacyRejectedDraft = BuilderDraftState.normalizeDraft(draft);
    rawLegacyRejectedDraft.cast[suite.Zero].lorebookEntries = [
      {
        kind: suite.LegacyRelationshipKind,
        about: suite.TargetFrostSan,
        text: suite.LegacyBondText,
      },
    ];
    const rawLegacyResult = BuilderDraftState.validateFullDraft(rawLegacyRejectedDraft);
    assert.equal(rawLegacyResult.valid, false);
    assert.equal(
      rawLegacyResult.errors.some(
        (err) => err.section === BuilderDraftState.Section.Cast && err.message === suite.LorebookKindInvalidMessage,
      ),
      true,
    );

    const rawCrossCollisionDraft = BuilderDraftState.normalizeDraft(draft);
    rawCrossCollisionDraft.cast[suite.Zero].lorebookEntries = [
      {
        kind: suite.LegacyRelationshipKind,
        about: suite.TargetFrostSan,
        text: suite.LegacyBondText,
      },
    ];
    rawCrossCollisionDraft.cast[suite.Zero].presetRelationships = [
      {
        toLabel: suite.TargetFrostQuoted,
        bond: suite.BondText,
      },
    ];
    const normalizedCrossDraft = BuilderDraftState.normalizeDraft(rawCrossCollisionDraft);
    assert.equal(normalizedCrossDraft.cast[suite.Zero].lorebookEntries.length, suite.Zero);
    assert.equal(normalizedCrossDraft.cast[suite.Zero].presetRelationships.length, suite.One);
    assert.equal(normalizedCrossDraft.cast[suite.Zero].presetRelationships[suite.Zero].toLabel, suite.TargetFrostQuoted);
    assert.equal(normalizedCrossDraft.cast[suite.Zero].presetRelationships[suite.Zero].bond, suite.BondText);
    assert.equal(BuilderDraftState.validateFullDraft(normalizedCrossDraft).valid, true);

    for (const badLegacyTarget of [
      suite.BareHonorificTarget,
      suite.HonorificPunctTarget,
      suite.LeadingThePunctTarget,
      suite.BareArticleSanTarget,
      suite.BareArticleEllipsis,
    ]) {
      const rawLegacyTargetDraft = BuilderDraftState.normalizeDraft(draft);
      rawLegacyTargetDraft.cast[suite.Zero].presetRelationships = [];
      rawLegacyTargetDraft.cast[suite.Zero].lorebookEntries = [
        {
          kind: suite.LegacyRelationshipKind,
          about: badLegacyTarget,
          text: suite.BondText,
        },
      ];
      const normalizedLegacyTargetDraft = BuilderDraftState.normalizeDraft(rawLegacyTargetDraft);
      assert.equal(normalizedLegacyTargetDraft.cast[suite.Zero].lorebookEntries.length, suite.Zero);
      assert.equal(normalizedLegacyTargetDraft.cast[suite.Zero].presetRelationships.length, suite.One);
      const legacyTargetResult = BuilderDraftState.validateFullDraft(normalizedLegacyTargetDraft);
      assert.equal(legacyTargetResult.valid, false);
      assert.equal(
        legacyTargetResult.errors.some(
          (err) => err.section === BuilderDraftState.Section.Cast && err.message === suite.PresetToLabelNeedsNameMessage,
        ),
        true,
      );
    }

    const validTheNamesDraft = BuilderDraftState.normalizeDraft(draft);
    validTheNamesDraft.cast[suite.Zero].lorebookEntries = [];
    validTheNamesDraft.cast[suite.Zero].presetRelationships = [
      { toLabel: suite.ValidTheFrost, bond: suite.BondText },
      { toLabel: suite.ValidTheo, bond: suite.BondText },
      { toLabel: suite.ValidTheOne, bond: suite.BondText },
    ];
    assert.equal(BuilderDraftState.validateFullDraft(validTheNamesDraft).valid, true);
  });

  it('defaults, persists, and validates boolean worldDefaultExplicit on BuilderDraft', () => {
    const explicitFixture = Object.freeze({
      Title: 'Explicit Draft Check',
      WorldDefault: 'modern_day',
      BadBooleans: Object.freeze(['true', 1, null, {}]),
    });

    const empty = BuilderDraft.emptyDraft();
    assert.equal(empty.worldDefaultExplicit, false);

    const validatedTrue = BuilderDraft.validateInput({
      title: explicitFixture.Title,
      draft: {
        ...empty,
        worldDefault: explicitFixture.WorldDefault,
        worldDefaultExplicit: true,
      },
    });
    assert.equal(validatedTrue.draft.worldDefaultExplicit, true);

    const store = new SqliteStore(Fixture.MemoryDb);
    try {
      const saved = store.createBuilderDraft({
        title: explicitFixture.Title,
        draft: {
          ...empty,
          worldDefault: explicitFixture.WorldDefault,
          worldDefaultExplicit: true,
        },
      });
      assert.equal(saved.draft.worldDefaultExplicit, true);

      const loaded = store.getBuilderDraft(saved.id);
      assert.equal(loaded.draft.worldDefaultExplicit, true);

      const updated = store.updateBuilderDraft(saved.id, {
        draft: {
          ...loaded.draft,
          worldDefaultExplicit: false,
        },
      });
      assert.equal(updated.draft.worldDefaultExplicit, false);
    } finally {
      store.close();
    }

    for (const badValue of explicitFixture.BadBooleans) {
      assert.throws(
        () => BuilderDraft.validateInput({
          title: explicitFixture.Title,
          draft: {
            ...empty,
            worldDefaultExplicit: badValue,
          },
        }),
        TypeError,
      );
    }
  });

  it('persists and validates scenario.worldDirection while allowing angle brackets and newlines', () => {
    const directionFixture = Object.freeze({
      Title: 'World Direction Draft',
      DuplicateTitle: 'World Direction Draft Copy',
      ValidDirection: 'Keep <style>explicit</style> beats blunt.\nNPCs initiate directly.',
      UpdatedDirection: 'Rainy docks; <narrator> stays spare and unsentimental.',
      AstralChar: '\u{10400}',
      MaxLength: 2000,
      OverflowLength: 2001,
      ControlCharValue: 'Bad\u0007bell',
      LoneSurrogateValue: 'Bad\uD800surrogate',
      NotAStringValue: 123,
    });
    const empty = BuilderDraft.emptyDraft();
    const maxDirection = directionFixture.AstralChar.repeat(directionFixture.MaxLength);
    const validated = BuilderDraft.validateInput({
      title: directionFixture.Title,
      draft: {
        ...empty,
        scenario: { worldDirection: maxDirection },
      },
    });
    assert.equal(validated.draft.scenario.worldDirection, maxDirection);

    const store = new SqliteStore(Fixture.MemoryDb);
    try {
      const saved = store.createBuilderDraft({
        title: directionFixture.Title,
        draft: {
          ...empty,
          scenario: { worldDirection: directionFixture.ValidDirection },
        },
      });
      assert.equal(saved.draft.scenario.worldDirection, directionFixture.ValidDirection);

      const loaded = store.getBuilderDraft(saved.id);
      assert.equal(loaded.draft.scenario.worldDirection, directionFixture.ValidDirection);

      const updated = store.updateBuilderDraft(saved.id, {
        draft: {
          ...loaded.draft,
          scenario: { worldDirection: directionFixture.UpdatedDirection },
        },
      });
      assert.equal(updated.draft.scenario.worldDirection, directionFixture.UpdatedDirection);

      const duplicated = store.duplicateBuilderDraft(saved.id, {
        title: directionFixture.DuplicateTitle,
      });
      assert.equal(duplicated.draft.scenario.worldDirection, directionFixture.UpdatedDirection);
    } finally {
      store.close();
    }

    assert.throws(
      () => BuilderDraft.validateInput({
        draft: { scenario: { worldDirection: directionFixture.NotAStringValue } },
      }, { partial: true }),
      TypeError,
    );
    assert.throws(
      () => BuilderDraft.validateInput({
        draft: { scenario: { worldDirection: directionFixture.ControlCharValue } },
      }, { partial: true }),
      RangeError,
    );
    assert.throws(
      () => BuilderDraft.validateInput({
        draft: { scenario: { worldDirection: directionFixture.LoneSurrogateValue } },
      }, { partial: true }),
      RangeError,
    );
    assert.throws(
      () => BuilderDraft.validateInput({
        draft: {
          scenario: {
            worldDirection: directionFixture.AstralChar.repeat(directionFixture.OverflowLength),
          },
        },
      }, { partial: true }),
      RangeError,
    );
  });
});
