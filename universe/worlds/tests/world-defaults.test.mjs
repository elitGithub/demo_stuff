import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { after, describe, it } from 'node:test';
import { GlossaryMatcher } from '../src/engine/GlossaryMatcher.mjs';
import { RequestBudget } from '../src/engine/RequestBudget.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { WorldDefaultPool } from '../src/store/WorldDefaultPool.mjs';
import { WorldDefaults } from '../src/store/WorldDefaults.mjs';
import { CampaignType } from '../src/store/enums/CampaignType.mjs';
import { FlashbackMode } from '../src/store/enums/FlashbackMode.mjs';
import { LoreCategory } from '../src/store/enums/LoreCategory.mjs';
import { SceneSetting } from '../src/store/enums/SceneSetting.mjs';
import { TurnRole } from '../src/store/enums/TurnRole.mjs';

const Suite = Object.freeze({
  ShippedFile: new URL('../src/store/world-defaults.json', import.meta.url),
  TempPrefix: 'world-defaults-',
  FileName: 'world-defaults.json',
  Encoding: 'utf8',
  LastIndex: -1,
  ModernSetIndex: 0,
  FantasySetIndex: 1,
  WorldHeadingIndex: 0,
  MoneyHeadingIndex: 1,
  SetKeys: Object.freeze(['modern_day', 'fantasy', 'science_fiction']),
  ModernSetKey: 'modern_day',
  FantasySetKey: 'fantasy',
  ScienceSetKey: 'science_fiction',
  UnknownSetKey: 'western',
  ModernHeadingKeys: Object.freeze(['world', 'money', 'day', 'order', 'word', 'mending', 'strangers', 'eyes']),
  MagicVariantKeys: Object.freeze(['with', 'without']),
  MoneyKey: 'money',
  StrangersKey: 'strangers',
  MagicKey: 'magic',
  MachinesKey: 'machines',
  WithVariantKey: 'with',
  WithoutVariantKey: 'without',
  UnknownVariantKey: 'maybe',
  MoneyTerm: 'World default: Money',
  WithoutText: 'There is none.',
  WithTextStart: 'Real, rare and a trade: ',
  FantasyMoneyStart: 'Coins of copper',
  ModernMoneyStart: 'Card or phone',
  ExtraSetKey: 'extraKey',
  OtherHeadingKey: 'coins',
  OtherHeadingLabel: 'Other',
  SameLabelOtherCase: 'money',
  ExtraText: 'A text.',
  EmptyText: '',
  WrongOptions: Object.freeze({ path: 'x' }),
  MemoryDb: ':memory:',
  DbFileName: 'world-defaults.sqlite',
  CampaignTitle: 'Salt Road',
  RenamedTitle: 'Salt Road Again',
  EditedDefinition: 'Trade runs on barter.',
  OtherTerm: 'Market Days',
  UpgradeTerm: 'Toll Bridge',
  UnknownHeadingKey: 'weather',
  NotAString: 3,
  NoEntries: 0,
  FirstIndex: 0,
  SeedFile: new URL('../src/store/world-template-seeds.json', import.meta.url),
  SeedEntryId: 'gmf-coinage-wages',
  DowngradeToV27Sql: `
    ALTER TABLE campaigns DROP COLUMN world_default;
    ALTER TABLE glossary_entries DROP COLUMN world_default_heading;
    PRAGMA user_version = 27;
  `,
  ReadUserVersionSql: 'PRAGMA user_version',
  UpgradedVersion: 35,
  FantasyHeadingKeys: Object.freeze(['world', 'money', 'day', 'order', 'word', 'mending', 'strangers', 'eyes', 'magic']),
  EntryTermStart: 'World default: ',
  SkippedKey: 'skippedWorldDefaultHeadings',
  UnknownOption: Object.freeze({ copyDefaults: false }),
  OrderKey: 'order',
  OwnOrderTerm: 'world default: order',
  OwnOrderDefinition: 'The guild keeps the peace.',
  SkippedLabels: Object.freeze(['Order']),
  OneEntry: 1,
  FantasyEntryCount: 9,
  PayloadGlossaryCount: 2,
  PlayerSlug: 'mira',
  PlayerName: 'Mira',
  WizardCampaignTypes: Object.freeze([CampaignType.Solo, CampaignType.Ensemble]),
  FailedTitle: 'Broken Road',
  BlankOpening: '   ',
  RemainingEntryCount: 8,
  UnknownId: 'missing-id',
  EditedTerm: 'Harbour Coin',
  EditedSecretNotes: 'The mint skims every tenth coin.',
  FantasyMoneyText: 'Coins of copper, silver and gold, with haggling, and credit between neighbours.',
  UnknownResetOption: Object.freeze({ variant: 'with' }),
  StandardSeedId: 'gmf-world-standard',
  GuildSeedId: 'gmf-adventurer-merchant-guilds',
  WorldEntryTerm: 'World default: World',
  MagicEntryTerm: 'World default: Magic',
  EntryTitleWords: 'World default',
  LabelSeparator: ': ',
  LinePartCount: 2,
  ReplyReserve: 100,
  CharsPerToken: 1,
  TinyContextLength: 150,
  NumberHeading: 4,
  Selections: Object.freeze(['selectForDirector', 'selectForNarrator', 'selectForCharacter']),
  ExpectedOpeningDealCount: 5,
  ExpectedTurnDealCount: 2,
  ExpectedTotalPools: 14,
  MinStockPoolLines: 8,
  MaxStockPoolLines: 10,
  ExpectedPoolLabelsBySet: Object.freeze({
    modern_day: Object.freeze(['Suburb', 'City', 'Office', 'Shop / Mall', 'Transit', 'Cafe / Bar']),
    fantasy: Object.freeze(['Village', 'Town', 'Road', 'Tavern / Inn', 'Hall / Guild']),
    science_fiction: Object.freeze(['Ship', 'Station', 'Colony']),
  }),
  InvalidDealString: 'five',
  ZeroDealCount: 0,
  FractionalDealCount: 2.5,
  CustomPoolLabel: 'Office',
  CustomPoolLabelPadded: '  Office  ',
  CustomPoolLabelOtherCase: 'office',
  CustomPoolSecondLabel: 'Harbor',
  CustomLineOne: '  Keyboards clacking  ',
  CustomLineOneTrimmed: 'Keyboards clacking',
  CustomLineOneDupCase: 'keyboards clacking',
  CustomLineTwo: 'Espresso hissing',
  NoneLabelMixed: '  NoNe ',
  ForbiddenLabels: Object.freeze(['Bad<Pool', 'Bad>Pool', 'Bad|Pool', 'Bad\nPool', 'Bad\tPool', '   ', 'a\uD800b']),
  ForbiddenLines: Object.freeze(['Bad<line', 'Bad>line', 'Bad\nline', 'Bad\u0007line', '   ', 'x\uDC00y']),
  UnknownSetting: 'underground',
  TooManyPoolsCount: 33,
  TooManyLinesCount: 51,
  OverflowLabelLength: 61,
  OverflowLineLength: 241,
  FillerChar: 'a',
  PoolPrefix: 'Pool ',
  LinePrefix: 'Stroke ',
  UnknownNormalizeOption: Object.freeze({ allowEmpty: true }),
  SymbolDescription: 'poolSym',
  ExtraPoolKey: 'extra',
  ExtraPoolValue: 'nope',
  FantasyPoolCount: 5,
  CustomStrokeOnly: Object.freeze(['A lone bell tolls']),
  ModernPoolCount: 6,
  HumLine: 'Hum',
  ExplicitOverlay: Object.freeze({
    IntimacyKey: 'intimacy',
    DayKey: 'day',
    StrangersKey: 'strangers',
    EyesKey: 'eyes',
    ExpectedExplicitPoolLineCount: 8,
    ExpectedTotalExplicitLines: 112,
    ForbiddenMinorPattern: /\b(?:kid|kids|child|children|school|schools|teen|teens|teenager|teenagers|minor|minors|youth|youths|toddler|toddlers|baby|babies)\b/i,
    ConsentingAdultsPattern: /consenting adults?/i,
    NoMinorsPattern: /(?:never|no)\s+children\s+or\s+minors/i,
    ExtraOverlayKey: 'extraOverlay',
    MismatchedLabel: 'Different Label',
    CollidingKey: 'fresh_key',
    CollidingLabel: 'World',
    MismatchedPoolLabel: 'Unmatched Place',
    VariantText: 'Variant text.',
    CustomPoolLine: 'A custom tavern song.',
    ModernExplicitHeadingKeys: Object.freeze(['world', 'money', 'day', 'order', 'word', 'mending', 'strangers', 'eyes', 'intimacy']),
    FantasyExplicitHeadingKeys: Object.freeze(['world', 'money', 'day', 'order', 'word', 'mending', 'strangers', 'eyes', 'magic', 'intimacy']),
    ScienceExplicitHeadingKeys: Object.freeze(['world', 'money', 'day', 'order', 'word', 'mending', 'strangers', 'eyes', 'machines', 'intimacy']),
  }),
});

const tempDirs = [];

/**
 * @returns {string}
 * @throws {Error}
 */
function makeTempDir() {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), Suite.TempPrefix));
  tempDirs.push(directory);
  return directory;
}

/**
 * @param {(content: any) => void} change
 * @returns {string}
 * @throws {Error}
 */
function writeChangedCopy(change) {
  const content = JSON.parse(fs.readFileSync(Suite.ShippedFile, Suite.Encoding));
  change(content);
  const filePath = path.join(makeTempDir(), Suite.FileName);
  fs.writeFileSync(filePath, JSON.stringify(content), Suite.Encoding);
  return filePath;
}

/**
 * @param {string} seedId
 * @returns {{term: string, aliases: string[], category: string, definition: string, alwaysActive: boolean}}
 * @throws {Error}
 */
function seedLorePayload(seedId) {
  const seed = JSON.parse(fs.readFileSync(Suite.SeedFile, Suite.Encoding))
    .flatMap((template) => template.entries)
    .find((entry) => entry.id === seedId);
  return {
    term: seed.term,
    aliases: seed.aliases,
    category: seed.category,
    definition: seed.definition,
    alwaysActive: seed.alwaysActive,
  };
}

/**
 * @returns {{term: string, aliases: string[], category: string, definition: string, alwaysActive: boolean, worldDefaultHeading: string}}
 * @throws {Error}
 */
function seedCoinagePayload() {
  return { ...seedLorePayload(Suite.SeedEntryId), worldDefaultHeading: Suite.MoneyKey };
}

/**
 * @param {{campaignType: string, title: string, glossary: Array<object>}} fields
 * @returns {Record<string, unknown>}
 */
function wizardPayload({ campaignType, title, glossary }) {
  return {
    campaignType,
    title,
    player: { slug: Suite.PlayerSlug, name: Suite.PlayerName },
    glossary,
  };
}

/**
 * @param {Array<{worldDefaultHeading: ?string}>} entries
 * @param {string} headingKey
 * @returns {Array<object>}
 */
function standingFor(entries, headingKey) {
  return entries.filter((entry) => entry.worldDefaultHeading === headingKey);
}

after(() => {
  for (const directory of tempDirs) {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

describe('WorldDefaults', () => {
  it('loads the three sets with their heading keys in order', () => {
    const defaults = new WorldDefaults();
    const fantasyLast = defaults.setByKey(Suite.FantasySetKey).headings.at(Suite.LastIndex);

    assert.deepEqual(defaults.list().map((set) => set.key), Suite.SetKeys);
    assert.deepEqual(
      defaults.setByKey(Suite.ModernSetKey).headings.map((heading) => heading.key),
      Suite.ModernHeadingKeys,
    );
    assert.deepEqual(fantasyLast.variants.map((variant) => variant.key), Suite.MagicVariantKeys);
    assert.equal(defaults.setByKey(Suite.ScienceSetKey).headings.at(Suite.LastIndex).key, Suite.MachinesKey);
    assert.equal(defaults.entryTerm(defaults.headingByKey(Suite.MoneyKey)), Suite.MoneyTerm);
    assert.equal(fantasyLast.textFor(Suite.WithoutVariantKey), Suite.WithoutText);
    assert.ok(fantasyLast.textFor(null).startsWith(Suite.WithTextStart));
    assert.throws(() => defaults.headingByKey(Suite.MagicKey).textFor(Suite.UnknownVariantKey), RangeError);
    assert.throws(() => defaults.headingByKey(Suite.MoneyKey).textFor(Suite.WithVariantKey), RangeError);
    assert.equal(defaults.setByKey(Suite.UnknownSetKey), null);
    assert.equal(Object.isFrozen(defaults.list()[Suite.ModernSetIndex].headings), true);
    assert.ok(defaults.setByKey(Suite.FantasySetKey).headingByKey(Suite.MoneyKey).text.startsWith(Suite.FantasyMoneyStart));
    assert.ok(defaults.setByKey(Suite.ModernSetKey).headingByKey(Suite.MoneyKey).text.startsWith(Suite.ModernMoneyStart));
    assert.equal(defaults.setByKey(Suite.ModernSetKey).headingByKey(Suite.MagicKey), null);
    assert.equal(defaults.openingDealCount, Suite.ExpectedOpeningDealCount);
    assert.equal(defaults.turnDealCount, Suite.ExpectedTurnDealCount);

    let totalPools = Suite.NoEntries;
    for (const set of defaults.list()) {
      assert.equal(Object.isFrozen(set.pools), true);
      assert.deepEqual(
        set.pools.map((pool) => pool.label),
        Suite.ExpectedPoolLabelsBySet[set.key],
      );
      const settingsPresent = new Set(set.pools.map((pool) => pool.setting));
      assert.equal(settingsPresent.has(SceneSetting.Indoors), true);
      assert.equal(settingsPresent.has(SceneSetting.Outdoors), true);
      for (const pool of set.pools) {
        assert.equal(pool instanceof WorldDefaultPool, true);
        assert.equal(Object.isFrozen(pool), true);
        assert.equal(Object.isFrozen(pool.lines), true);
        assert.ok(pool.lines.length >= Suite.MinStockPoolLines && pool.lines.length <= Suite.MaxStockPoolLines);
        totalPools += Suite.OneEntry;
      }
    }
    assert.equal(totalPools, Suite.ExpectedTotalPools);
  });

  it('refuses a changed copy of the real file', () => {
    const refused = [
      {
        errorClass: TypeError,
        change: (content) => {
          content.sets[Suite.ModernSetIndex][Suite.ExtraSetKey] = [];
        },
      },
      {
        errorClass: TypeError,
        change: (content) => {
          content.openingDealCount = Suite.InvalidDealString;
        },
      },
      {
        errorClass: RangeError,
        change: (content) => {
          content.openingDealCount = Suite.ZeroDealCount;
        },
      },
      {
        errorClass: RangeError,
        change: (content) => {
          content.turnDealCount = Suite.FractionalDealCount;
        },
      },
      {
        errorClass: RangeError,
        change: (content) => {
          content.sets[Suite.ModernSetIndex].pools = [];
        },
      },
      {
        errorClass: TypeError,
        change: (content) => {
          content.sets[Suite.FantasySetIndex].headings.at(Suite.LastIndex).text = Suite.ExtraText;
        },
      },
      {
        errorClass: TypeError,
        change: (content) => {
          delete content.sets[Suite.ModernSetIndex].headings[Suite.WorldHeadingIndex].text;
        },
      },
      {
        errorClass: RangeError,
        change: (content) => {
          const { headings } = content.sets[Suite.ModernSetIndex];
          headings.push({ ...headings[Suite.MoneyHeadingIndex], label: Suite.OtherHeadingLabel });
        },
      },
      {
        errorClass: RangeError,
        change: (content) => {
          const { headings } = content.sets[Suite.ModernSetIndex];
          headings.push({
            ...headings[Suite.MoneyHeadingIndex],
            key: Suite.OtherHeadingKey,
            label: Suite.SameLabelOtherCase,
          });
        },
      },
      {
        errorClass: RangeError,
        change: (content) => {
          content.sets[Suite.ModernSetIndex].headings[Suite.WorldHeadingIndex].text = Suite.EmptyText;
        },
      },
    ];

    for (const { change, errorClass } of refused) {
      const filePath = writeChangedCopy(change);
      assert.throws(() => new WorldDefaults({ filePath }), errorClass);
    }
    assert.throws(() => new WorldDefaults(Suite.WrongOptions), TypeError);
  });

  it('normalizes, deduplicates, and strictly validates street life pools', () => {
    assert.deepEqual(WorldDefaults.normalizePools([]), []);
    assert.throws(() => WorldDefaults.normalizePools([], { requireNonEmpty: true }), RangeError);
    assert.throws(() => WorldDefaults.normalizePools([], Suite.UnknownNormalizeOption), TypeError);
    assert.throws(() => WorldDefaults.normalizePools([], { [Symbol(Suite.SymbolDescription)]: true }), TypeError);
    assert.throws(() => WorldDefaults.normalizePools([], { requireNonEmpty: Suite.InvalidDealString }), TypeError);
    assert.throws(() => WorldDefaults.normalizePools(Suite.InvalidDealString), TypeError);

    const normalized = WorldDefaults.normalizePools([
      {
        label: Suite.CustomPoolLabelPadded,
        setting: SceneSetting.Indoors,
        lines: [Suite.CustomLineOne, Suite.CustomLineOneDupCase, Suite.CustomLineTwo],
      },
    ]);
    assert.equal(Object.isFrozen(normalized), true);
    assert.equal(normalized.length, Suite.OneEntry);
    assert.equal(normalized[Suite.FirstIndex] instanceof WorldDefaultPool, true);
    assert.equal(normalized[Suite.FirstIndex].label, Suite.CustomPoolLabel);
    assert.equal(normalized[Suite.FirstIndex].setting, SceneSetting.Indoors);
    assert.deepEqual(normalized[Suite.FirstIndex].lines, [Suite.CustomLineOneTrimmed, Suite.CustomLineTwo]);

    assert.throws(() => WorldDefaults.normalizePools([null]), TypeError);
    assert.throws(
      () => WorldDefaults.normalizePools([{ label: Suite.CustomPoolLabel, setting: SceneSetting.Indoors }]),
      TypeError,
    );
    assert.throws(
      () => WorldDefaults.normalizePools([
        {
          label: Suite.CustomPoolLabel,
          setting: SceneSetting.Indoors,
          lines: [Suite.CustomLineTwo],
          [Suite.ExtraPoolKey]: Suite.ExtraPoolValue,
        },
      ]),
      TypeError,
    );
    assert.throws(
      () => WorldDefaults.normalizePools([
        {
          label: Suite.CustomPoolLabel,
          setting: SceneSetting.Indoors,
          lines: [Suite.CustomLineTwo],
          [Symbol(Suite.SymbolDescription)]: Suite.OneEntry,
        },
      ]),
      TypeError,
    );

    assert.throws(
      () => WorldDefaults.normalizePools([
        { label: Suite.NotAString, setting: SceneSetting.Indoors, lines: [Suite.CustomLineTwo] },
      ]),
      TypeError,
    );
    assert.throws(
      () => WorldDefaults.normalizePools([
        { label: Suite.NoneLabelMixed, setting: SceneSetting.Indoors, lines: [Suite.CustomLineTwo] },
      ]),
      RangeError,
    );
    assert.throws(
      () => WorldDefaults.normalizePools([
        { label: Suite.CustomPoolLabel, setting: SceneSetting.Indoors, lines: [Suite.CustomLineTwo] },
        { label: Suite.CustomPoolLabelOtherCase, setting: SceneSetting.Outdoors, lines: [Suite.CustomLineTwo] },
      ]),
      RangeError,
    );
    assert.throws(
      () => WorldDefaults.normalizePools([
        {
          label: Suite.FillerChar.repeat(Suite.OverflowLabelLength),
          setting: SceneSetting.Indoors,
          lines: [Suite.CustomLineTwo],
        },
      ]),
      RangeError,
    );
    for (const badLabel of Suite.ForbiddenLabels) {
      assert.throws(
        () => WorldDefaults.normalizePools([
          { label: badLabel, setting: SceneSetting.Indoors, lines: [Suite.CustomLineTwo] },
        ]),
        RangeError,
      );
    }

    assert.throws(
      () => WorldDefaults.normalizePools([
        { label: Suite.CustomPoolLabel, setting: Suite.NotAString, lines: [Suite.CustomLineTwo] },
      ]),
      TypeError,
    );
    assert.throws(
      () => WorldDefaults.normalizePools([
        { label: Suite.CustomPoolLabel, setting: Suite.UnknownSetting, lines: [Suite.CustomLineTwo] },
      ]),
      RangeError,
    );

    assert.throws(
      () => WorldDefaults.normalizePools([
        { label: Suite.CustomPoolLabel, setting: SceneSetting.Indoors, lines: Suite.CustomLineTwo },
      ]),
      TypeError,
    );
    assert.throws(
      () => WorldDefaults.normalizePools([
        { label: Suite.CustomPoolLabel, setting: SceneSetting.Indoors, lines: [] },
      ]),
      RangeError,
    );
    assert.throws(
      () => WorldDefaults.normalizePools([
        { label: Suite.CustomPoolLabel, setting: SceneSetting.Indoors, lines: [Suite.NotAString] },
      ]),
      TypeError,
    );
    for (const badLine of Suite.ForbiddenLines) {
      assert.throws(
        () => WorldDefaults.normalizePools([
          { label: Suite.CustomPoolLabel, setting: SceneSetting.Indoors, lines: [badLine] },
        ]),
        RangeError,
      );
    }
    assert.throws(
      () => WorldDefaults.normalizePools([
        {
          label: Suite.CustomPoolLabel,
          setting: SceneSetting.Indoors,
          lines: [Suite.FillerChar.repeat(Suite.OverflowLineLength)],
        },
      ]),
      RangeError,
    );

    const tooManyLines = Array.from(
      { length: Suite.TooManyLinesCount },
      (unused, index) => `${Suite.LinePrefix}${index}`,
    );
    assert.throws(
      () => WorldDefaults.normalizePools([
        { label: Suite.CustomPoolLabel, setting: SceneSetting.Indoors, lines: tooManyLines },
      ]),
      RangeError,
    );

    const tooManyPools = Array.from({ length: Suite.TooManyPoolsCount }, (unused, index) => ({
      label: `${Suite.PoolPrefix}${index}`,
      setting: SceneSetting.Outdoors,
      lines: [Suite.CustomLineTwo],
    }));
    assert.throws(() => WorldDefaults.normalizePools(tooManyPools), RangeError);

    assert.throws(() => new WorldDefaults(new Date()), TypeError);
    assert.throws(() => WorldDefaults.normalizePools([], new Date()), TypeError);
    const nonPlainPool = Object.assign(new Date(), {
      label: Suite.CustomPoolLabel,
      setting: SceneSetting.Indoors,
      lines: [Suite.HumLine],
    });
    assert.throws(() => WorldDefaults.normalizePools([nonPlainPool]), TypeError);

    const defaults = new WorldDefaults();
    const modernPools = defaults.setByKey(Suite.ModernSetKey).pools;
    const roundTripped = WorldDefaults.normalizePools(modernPools);
    assert.equal(roundTripped.length, Suite.ModernPoolCount);
    assert.deepEqual(
      roundTripped.map((pool) => pool.label),
      Suite.ExpectedPoolLabelsBySet.modern_day,
    );
  });

  it('ships filter-safe consenting-adult explicit overlays with exact pool parity and strict validation', () => {
    const overlay = Suite.ExplicitOverlay;
    const defaults = new WorldDefaults();

    assert.ok(defaults.headingByKey(overlay.IntimacyKey) !== null);
    assert.equal(defaults.requireHeadingKey(overlay.IntimacyKey), overlay.IntimacyKey);

    let totalExplicitLines = Suite.NoEntries;
    for (const set of defaults.list()) {
      assert.equal(Object.isFrozen(set.explicitHeadings), true);
      assert.equal(Object.isFrozen(set.explicitPools), true);
      assert.ok(set.explicitHeadings.length > Suite.NoEntries);
      assert.equal(set.explicitPools.length, set.pools.length);
      assert.equal(set.poolsFor(false), set.pools);
      assert.equal(set.poolsFor(true), set.explicitPools);
      assert.equal(set.headingsFor(false), set.headings);
      assert.equal(WorldDefaults.poolsEqual(set.poolsFor(false), set.pools), true);
      assert.equal(WorldDefaults.poolsEqual(set.poolsFor(true), set.explicitPools), true);
      assert.equal(WorldDefaults.poolsEqual(set.poolsFor(false), set.poolsFor(true)), false);

      const explicitMerged = set.headingsFor(true);
      assert.equal(Object.isFrozen(explicitMerged), true);
      assert.equal(set.headingByKey(overlay.IntimacyKey, false), null);
      const intimacyHeading = set.headingByKey(overlay.IntimacyKey, true);
      assert.ok(intimacyHeading !== null);
      assert.equal(overlay.ConsentingAdultsPattern.test(intimacyHeading.text), true, set.key);
      assert.equal(overlay.NoMinorsPattern.test(intimacyHeading.text), true, set.key);

      for (const heading of explicitMerged) {
        if (heading.key === overlay.IntimacyKey) {
          continue;
        }
        if (heading.variants.length > Suite.NoEntries) {
          for (const variant of heading.variants) {
            assert.equal(
              overlay.ForbiddenMinorPattern.test(variant.text),
              false,
              `${set.key}.${heading.key}.${variant.key}`,
            );
          }
        } else {
          assert.equal(
            overlay.ForbiddenMinorPattern.test(heading.text),
            false,
            `${set.key}.${heading.key}`,
          );
        }
      }

      for (let poolIndex = Suite.FirstIndex; poolIndex < set.pools.length; poolIndex += Suite.OneEntry) {
        const basePool = set.pools[poolIndex];
        const explicitPool = set.explicitPools[poolIndex];
        assert.equal(explicitPool.label, basePool.label, set.key);
        assert.equal(explicitPool.setting, basePool.setting, set.key);
        assert.equal(explicitPool.lines.length, overlay.ExpectedExplicitPoolLineCount, `${set.key}.${explicitPool.label}`);
        for (const line of explicitPool.lines) {
          assert.equal(
            overlay.ForbiddenMinorPattern.test(line),
            false,
            `${set.key}.${explicitPool.label}: ${line}`,
          );
          totalExplicitLines += Suite.OneEntry;
        }
      }
    }
    assert.equal(totalExplicitLines, overlay.ExpectedTotalExplicitLines);

    assert.deepEqual(
      defaults.setByKey(Suite.ModernSetKey).headingsFor(true).map((heading) => heading.key),
      overlay.ModernExplicitHeadingKeys,
    );
    assert.deepEqual(
      defaults.setByKey(Suite.FantasySetKey).headingsFor(true).map((heading) => heading.key),
      overlay.FantasyExplicitHeadingKeys,
    );
    assert.deepEqual(
      defaults.setByKey(Suite.ScienceSetKey).headingsFor(true).map((heading) => heading.key),
      overlay.ScienceExplicitHeadingKeys,
    );
    assert.notEqual(
      defaults.setByKey(Suite.ModernSetKey).headingByKey(overlay.DayKey, true).text,
      defaults.setByKey(Suite.ModernSetKey).headingByKey(overlay.DayKey, false).text,
    );
    assert.notEqual(
      defaults.setByKey(Suite.ModernSetKey).headingByKey(overlay.StrangersKey, true).text,
      defaults.setByKey(Suite.ModernSetKey).headingByKey(overlay.StrangersKey, false).text,
    );
    assert.notEqual(
      defaults.setByKey(Suite.ModernSetKey).headingByKey(overlay.EyesKey, true).text,
      defaults.setByKey(Suite.ModernSetKey).headingByKey(overlay.EyesKey, false).text,
    );

    const modernPools = defaults.setByKey(Suite.ModernSetKey).pools;
    const editedPools = [
      { ...modernPools[Suite.FirstIndex], lines: [overlay.CustomPoolLine] },
      ...modernPools.slice(Suite.OneEntry),
    ];
    assert.equal(WorldDefaults.poolsEqual(modernPools, editedPools), false);
    assert.equal(WorldDefaults.poolsEqual(modernPools, null), false);

    const malformedExplicitCases = [
      {
        errorClass: TypeError,
        change: (content) => {
          delete content.sets[Suite.ModernSetIndex].explicit;
        },
      },
      {
        errorClass: TypeError,
        change: (content) => {
          content.sets[Suite.ModernSetIndex].explicit[overlay.ExtraOverlayKey] = true;
        },
      },
      {
        errorClass: RangeError,
        change: (content) => {
          content.sets[Suite.ModernSetIndex].explicit.headings = [];
        },
      },
      {
        errorClass: TypeError,
        change: (content) => {
          content.sets[Suite.ModernSetIndex].explicit.headings[Suite.FirstIndex] = {
            key: overlay.StrangersKey,
            label: content.sets[Suite.ModernSetIndex].explicit.headings[Suite.OneEntry].label,
            variants: [{ key: Suite.WithVariantKey, label: Suite.OtherHeadingLabel, text: overlay.VariantText }],
          };
        },
      },
      {
        errorClass: RangeError,
        change: (content) => {
          content.sets[Suite.FantasySetIndex].explicit.headings.push({
            key: Suite.MagicKey,
            label: Suite.MagicEntryTerm.slice(Suite.EntryTermStart.length),
            text: Suite.ExtraText,
          });
        },
      },
      {
        errorClass: RangeError,
        change: (content) => {
          content.sets[Suite.ModernSetIndex].explicit.headings[Suite.FirstIndex].label = overlay.MismatchedLabel;
        },
      },
      {
        errorClass: RangeError,
        change: (content) => {
          content.sets[Suite.ModernSetIndex].explicit.headings.push({
            key: overlay.CollidingKey,
            label: overlay.CollidingLabel,
            text: Suite.ExtraText,
          });
        },
      },
      {
        errorClass: RangeError,
        change: (content) => {
          content.sets[Suite.ModernSetIndex].explicit.pools.pop();
        },
      },
      {
        errorClass: RangeError,
        change: (content) => {
          content.sets[Suite.ModernSetIndex].explicit.pools[Suite.FirstIndex].label = overlay.MismatchedPoolLabel;
        },
      },
      {
        errorClass: RangeError,
        change: (content) => {
          content.sets[Suite.ModernSetIndex].explicit.pools[Suite.FirstIndex].setting = SceneSetting.Indoors;
        },
      },
    ];
    for (const { change, errorClass } of malformedExplicitCases) {
      const filePath = writeChangedCopy(change);
      assert.throws(() => new WorldDefaults({ filePath }), errorClass);
    }
  });
});

describe('World default entries in the glossary matcher', () => {
  it('heading entries lead under their line for all three selections', () => {
    const store = new SqliteStore(Suite.MemoryDb);
    try {
      const campaign = store.createCampaign({ title: Suite.CampaignTitle });
      const worldStandard = store.createGlossaryEntry(campaign.id, seedLorePayload(Suite.StandardSeedId));
      store.createGlossaryEntry(campaign.id, seedLorePayload(Suite.GuildSeedId));
      store.updateCampaign(campaign.id, { worldDefault: Suite.FantasySetKey });
      store.copyWorldDefaults(campaign.id);
      const entries = store.listAllGlossaryEntries(campaign.id);
      const plainEntries = entries.filter((entry) => entry.worldDefaultHeading === null);
      const budget = RequestBudget.create({
        contextLength: null,
        replyReserve: Suite.ReplyReserve,
        charsPerToken: Suite.CharsPerToken,
      });
      const tinyBudget = RequestBudget.create({
        contextLength: Suite.TinyContextLength,
        replyReserve: Suite.ReplyReserve,
        charsPerToken: Suite.CharsPerToken,
      });
      const line = GlossaryMatcher.Settings.WorldDefaultsLine;

      for (const selectionName of Suite.Selections) {
        const { text } = GlossaryMatcher[selectionName]({ entries, budget });
        assert.equal(text.split(line).length, Suite.LinePartCount);
        assert.ok(text.indexOf(line) < text.indexOf(Suite.WorldEntryTerm));
        assert.ok(text.indexOf(Suite.MagicEntryTerm) < text.indexOf(worldStandard.term));
        assert.equal(GlossaryMatcher[selectionName]({ entries: plainEntries, budget }).text.includes(line), false);
        const tiny = GlossaryMatcher[selectionName]({ entries, budget: tinyBudget });
        assert.equal(tiny.text, Suite.EmptyText);
        assert.equal(tiny.alwaysIds.length, Suite.NoEntries);
      }

      const wrongEntry = { ...entries[Suite.FirstIndex], worldDefaultHeading: Suite.NumberHeading };
      assert.throws(() => GlossaryMatcher.selectForNarrator({ entries: [wrongEntry], budget }), TypeError);
      assert.ok(line.includes(`"${Suite.EntryTitleWords}"`));
      const defaults = new WorldDefaults();
      assert.ok(
        defaults.entryTerm(defaults.headingByKey(Suite.MoneyKey))
          .startsWith(`${Suite.EntryTitleWords}${Suite.LabelSeparator}`),
      );
    } finally {
      store.close();
    }
  });
});

describe('World default stored fields', () => {
  it('stores, patches with world-default Save sync, and clears a campaign\'s world default without deleting glossary entries', () => {
    const store = new SqliteStore(Suite.MemoryDb);
    try {
      const defaults = new WorldDefaults();
      const fantasySet = defaults.setByKey(Suite.FantasySetKey);
      const made = store.createCampaign({ title: Suite.CampaignTitle, worldDefault: Suite.FantasySetKey });
      assert.equal(made.worldDefault, Suite.FantasySetKey);
      const campaign = store.createCampaign({ title: Suite.CampaignTitle });
      const patched = store.updateCampaign(campaign.id, { worldDefault: Suite.FantasySetKey });
      assert.equal(patched.worldDefault, Suite.FantasySetKey);
      assert.equal(store.listAllGlossaryEntries(campaign.id).length, fantasySet.headingsFor(false).length);
      assert.equal(WorldDefaults.poolsEqual(patched.streetLifePools, fantasySet.poolsFor(false)), true);
      const strangersEntry = store.listAllGlossaryEntries(campaign.id)
        .find((entry) => entry.worldDefaultHeading === Suite.StrangersKey);
      assert.ok(strangersEntry !== undefined);
      store.updateGlossaryEntry(campaign.id, strangersEntry.id, { definition: Suite.EditedDefinition });
      const switched = store.updateCampaign(campaign.id, { worldDefaultExplicit: true });
      assert.equal(switched.worldDefaultExplicit, true);
      assert.equal(store.getGlossaryEntry(campaign.id, strangersEntry.id).definition, Suite.EditedDefinition);
      const renamed = store.updateCampaign(campaign.id, { title: Suite.RenamedTitle });
      assert.equal(renamed.worldDefault, Suite.FantasySetKey);
      const countBeforeClear = store.listAllGlossaryEntries(campaign.id).length;
      const cleared = store.updateCampaign(campaign.id, { worldDefault: null });
      assert.equal(cleared.worldDefault, null);
      assert.equal(cleared.worldDefaultExplicit, false);
      assert.equal(store.listAllGlossaryEntries(campaign.id).length, countBeforeClear);
      assert.throws(() => store.updateCampaign(campaign.id, { worldDefault: Suite.UnknownSetKey }), RangeError);
      assert.throws(
        () => store.createCampaign({ title: Suite.CampaignTitle, worldDefault: Suite.NotAString }),
        TypeError,
      );
      assert.equal(store.createCampaign({ title: Suite.CampaignTitle }).worldDefault, null);
    } finally {
      store.close();
    }
  });

  it('keeps the heading on a seed lore entry through create, update, list and get', () => {
    const store = new SqliteStore(Suite.MemoryDb);
    try {
      const campaign = store.createCampaign({ title: Suite.CampaignTitle });
      const entry = store.createGlossaryEntry(campaign.id, seedCoinagePayload());
      assert.equal(entry.worldDefaultHeading, Suite.MoneyKey);
      const edited = store.updateGlossaryEntry(campaign.id, entry.id, { definition: Suite.EditedDefinition });
      assert.equal(edited.worldDefaultHeading, Suite.MoneyKey);
      assert.equal(store.getGlossaryEntry(campaign.id, entry.id).worldDefaultHeading, Suite.MoneyKey);
      const listed = store.listGlossaryEntries(campaign.id).items[Suite.FirstIndex];
      assert.equal(listed.worldDefaultHeading, Suite.MoneyKey);
      const cleared = store.updateGlossaryEntry(campaign.id, entry.id, { worldDefaultHeading: null });
      assert.equal(cleared.worldDefaultHeading, null);
      assert.throws(
        () => store.updateGlossaryEntry(campaign.id, entry.id, { worldDefaultHeading: Suite.EmptyText }),
        RangeError,
      );
      assert.throws(
        () => store.createGlossaryEntry(campaign.id, {
          term: Suite.OtherTerm,
          definition: Suite.EditedDefinition,
          worldDefaultHeading: Suite.UnknownHeadingKey,
        }),
        RangeError,
      );
    } finally {
      store.close();
    }
  });

  it('copies every heading at plain creation in the chosen version', () => {
    const store = new SqliteStore(Suite.MemoryDb);
    try {
      const campaign = store.createCampaign({
        title: Suite.CampaignTitle,
        worldDefault: Suite.FantasySetKey,
        worldDefaultVariants: { [Suite.MagicKey]: Suite.WithoutVariantKey },
      });
      const entries = store.listAllGlossaryEntries(campaign.id);
      assert.deepEqual(entries.map((entry) => entry.worldDefaultHeading), Suite.FantasyHeadingKeys);
      assert.ok(entries.every((entry) => (
        entry.alwaysActive &&
        entry.category === LoreCategory.Lore &&
        entry.term.startsWith(Suite.EntryTermStart)
      )));
      assert.equal(entries.at(Suite.LastIndex).definition, Suite.WithoutText);
      assert.equal(Object.hasOwn(campaign, Suite.SkippedKey), false);
      assert.throws(
        () => store.createCampaign({
          title: Suite.CampaignTitle,
          worldDefault: Suite.ModernSetKey,
          worldDefaultVariants: { [Suite.MagicKey]: Suite.WithVariantKey },
        }),
        TypeError,
      );
      assert.throws(() => store.createCampaign({ title: Suite.CampaignTitle, worldDefaultVariants: {} }), RangeError);
      assert.throws(
        () => store.createCampaign({
          title: Suite.CampaignTitle,
          worldDefault: Suite.FantasySetKey,
          worldDefaultVariants: { [Suite.MagicKey]: Suite.UnknownVariantKey },
        }),
        RangeError,
      );
      assert.throws(() => store.createCampaign({ title: Suite.CampaignTitle }, Suite.UnknownOption), TypeError);
    } finally {
      store.close();
    }
  });

  it('a wizard campaign keeps its own heading entry and reports a name clash', () => {
    const ownEntry = { term: Suite.OwnOrderTerm, definition: Suite.OwnOrderDefinition };
    for (const campaignType of Suite.WizardCampaignTypes) {
      const store = new SqliteStore(Suite.MemoryDb);
      try {
        const result = store.createCampaignFromWizard({
          ...wizardPayload({
            campaignType,
            title: Suite.CampaignTitle,
            glossary: [seedCoinagePayload(), ownEntry],
          }),
          worldDefault: Suite.FantasySetKey,
        });
        const entries = store.listAllGlossaryEntries(result.campaign.id);
        assert.deepEqual(result.skippedWorldDefaultHeadings, Suite.SkippedLabels);
        assert.equal(standingFor(entries, Suite.MoneyKey).length, Suite.OneEntry);
        assert.equal(standingFor(entries, Suite.OrderKey).length, Suite.NoEntries);
        assert.equal(entries.length, Suite.FantasyEntryCount);
        assert.equal(result.glossaryCount, Suite.PayloadGlossaryCount);
        const [magic] = standingFor(entries, Suite.MagicKey);
        assert.ok(magic.definition.startsWith(Suite.WithTextStart));

        const noSet = store.createCampaignFromWizard(
          wizardPayload({ campaignType, title: Suite.RenamedTitle, glossary: [ownEntry] }),
        );
        assert.equal(noSet.skippedWorldDefaultHeadings.length, Suite.NoEntries);
        assert.ok(store.listAllGlossaryEntries(noSet.campaign.id).every((entry) => entry.worldDefaultHeading === null));
      } finally {
        store.close();
      }
    }
  });

  it('a wizard payload that fails after the lore loop leaves nothing behind', () => {
    const store = new SqliteStore(Suite.MemoryDb);
    try {
      assert.throws(
        () => store.createCampaignFromWizard({
          ...wizardPayload({
            campaignType: CampaignType.Solo,
            title: Suite.FailedTitle,
            glossary: [seedCoinagePayload()],
          }),
          worldDefault: Suite.FantasySetKey,
          openingTurns: [{ role: TurnRole.Assistant, text: Suite.BlankOpening }],
        }),
        RangeError,
      );
      assert.equal(store.listCampaigns().items.some((campaign) => campaign.title === Suite.FailedTitle), false);
    } finally {
      store.close();
    }
  });

  it('copy brings back only a deleted heading and never overwrites', () => {
    const store = new SqliteStore(Suite.MemoryDb);
    try {
      const campaign = store.createCampaign({ title: Suite.CampaignTitle, worldDefault: Suite.FantasySetKey });
      const copiedEntries = store.listAllGlossaryEntries(campaign.id);
      const [money] = standingFor(copiedEntries, Suite.MoneyKey);
      const [order] = standingFor(copiedEntries, Suite.OrderKey);
      store.updateGlossaryEntry(campaign.id, money.id, { definition: Suite.EditedDefinition });
      store.deleteGlossaryEntry(campaign.id, order.id);
      store.updateCampaign(campaign.id, { title: Suite.RenamedTitle, worldDefault: Suite.FantasySetKey });
      assert.equal(store.listAllGlossaryEntries(campaign.id).length, Suite.RemainingEntryCount);

      const copyResult = store.copyWorldDefaults(campaign.id);
      assert.deepEqual(copyResult, {
        copied: Suite.OneEntry,
        updated: Suite.NoEntries,
        skippedWorldDefaultHeadings: [],
        poolsCopied: Suite.NoEntries,
        campaign: store.getCampaign(campaign.id),
      });
      assert.equal(store.getGlossaryEntry(campaign.id, money.id).definition, Suite.EditedDefinition);
      assert.equal(store.copyWorldDefaults(campaign.id).copied, Suite.NoEntries);

      const emptyPoolsCampaign = store.createCampaign({
        title: Suite.CampaignTitle,
        worldDefault: Suite.FantasySetKey,
        streetLifePools: [],
      });
      assert.equal(emptyPoolsCampaign.streetLifePools.length, Suite.NoEntries);
      const copiedPoolsResult = store.copyWorldDefaults(emptyPoolsCampaign.id);
      assert.equal(copiedPoolsResult.poolsCopied, Suite.FantasyPoolCount);
      assert.equal(copiedPoolsResult.campaign.streetLifePools.length, Suite.FantasyPoolCount);

      store.updateCampaign(emptyPoolsCampaign.id, {
        streetLifePools: [
          {
            label: Suite.CustomPoolSecondLabel,
            setting: SceneSetting.Outdoors,
            lines: [...Suite.CustomStrokeOnly],
          },
        ],
      });
      const secondCopy = store.copyWorldDefaults(emptyPoolsCampaign.id);
      assert.equal(secondCopy.poolsCopied, Suite.NoEntries);
      assert.deepEqual(
        secondCopy.campaign.streetLifePools.map((pool) => pool.label),
        [Suite.CustomPoolSecondLabel],
      );

      const noSet = store.createCampaign({ title: Suite.CampaignTitle });
      assert.throws(() => store.copyWorldDefaults(noSet.id), RangeError);
      assert.equal(store.copyWorldDefaults(Suite.UnknownId), null);
    } finally {
      store.close();
    }
  });

  it('supports one-click copyWorldDefaults override, clears stale scene and flashback placeType, preserves non-empty pools, validates options strictly, and updates wizard pool copy cleanly', () => {
    const oneClick = Object.freeze({
      StalePlace: 'Stale Room',
      StaleFlashbackPlace: 'Stale Porch',
      StaleWizardPlace: 'Stale Wizard Room',
      StaleLocation: 'Old Corridor',
      StaleStroke: 'Flickering fluorescent tube.',
      StaleDeckStroke: 'Distant rain on corrugated tin.',
      StaleLastStroke: 'Footsteps fade down the hall.',
      FlashbackId: 'fb-stale-1',
      FlashbackPovName: 'Mira',
      FlashbackEra: 'Three years earlier',
      ExtraOption: Object.freeze({ extra: true }),
      SymbolDescription: 'copyWorldDefaultsSym',
      NumericWorldDefault: 42,
      PaddedModernSet: ' modern_day ',
      ZeroCount: 0,
      ModernHeadingCount: Suite.ModernHeadingKeys.length,
    });
    const store = new SqliteStore(Suite.MemoryDb);
    try {
      const nullDefaultCampaign = store.createCampaign({ title: Suite.CampaignTitle });
      assert.equal(nullDefaultCampaign.worldDefault, null);
      assert.equal(nullDefaultCampaign.streetLifePools.length, oneClick.ZeroCount);

      const seqBeforeFirst = store.getLocalChangeSeq();
      const firstResult = store.copyWorldDefaults(nullDefaultCampaign.id, { worldDefault: Suite.ModernSetKey });
      assert.equal(firstResult.campaign.worldDefault, Suite.ModernSetKey);
      assert.equal(firstResult.copied, oneClick.ModernHeadingCount);
      assert.equal(firstResult.poolsCopied, Suite.ModernPoolCount);
      assert.equal(firstResult.campaign.streetLifePools.length, Suite.ModernPoolCount);
      assert.ok(store.getLocalChangeSeq() > seqBeforeFirst);
      assert.equal(store.getCampaign(nullDefaultCampaign.id).worldDefault, Suite.ModernSetKey);

      const seqBeforeSwitch = store.getLocalChangeSeq();
      const switchResult = store.copyWorldDefaults(nullDefaultCampaign.id, { worldDefault: Suite.FantasySetKey });
      assert.equal(switchResult.campaign.worldDefault, Suite.FantasySetKey);
      assert.equal(switchResult.poolsCopied, Suite.FantasyPoolCount);
      assert.equal(switchResult.campaign.streetLifePools.length, Suite.FantasyPoolCount);
      assert.ok(store.getLocalChangeSeq() > seqBeforeSwitch);

      const seqBeforeWorldOnlySwitch = store.getLocalChangeSeq();
      const worldOnlyResult = store.copyWorldDefaults(nullDefaultCampaign.id, { worldDefault: Suite.ModernSetKey });
      assert.equal(worldOnlyResult.campaign.worldDefault, Suite.ModernSetKey);
      assert.equal(worldOnlyResult.copied, oneClick.ZeroCount);
      assert.equal(worldOnlyResult.poolsCopied, Suite.ModernPoolCount);
      assert.equal(worldOnlyResult.campaign.streetLifePools.length, Suite.ModernPoolCount);
      assert.ok(store.getLocalChangeSeq() > seqBeforeWorldOnlySwitch);

      store.updateCampaign(nullDefaultCampaign.id, {
        streetLifePools: [
          {
            label: Suite.CustomPoolSecondLabel,
            setting: SceneSetting.Outdoors,
            lines: [...Suite.CustomStrokeOnly],
          },
        ],
      });
      const customPoolSwitchResult = store.copyWorldDefaults(nullDefaultCampaign.id, {
        worldDefault: Suite.FantasySetKey,
      });
      assert.equal(customPoolSwitchResult.poolsCopied, oneClick.ZeroCount);
      assert.deepEqual(
        customPoolSwitchResult.campaign.streetLifePools.map((pool) => pool.label),
        [Suite.CustomPoolSecondLabel],
      );

      const staleCampaign = store.createCampaign({
        title: Suite.RenamedTitle,
        sceneState: {
          location: oneClick.StaleLocation,
          placeType: oneClick.StalePlace,
          dealtStreetLife: [oneClick.StaleStroke],
          ambienceDeck: [oneClick.StaleDeckStroke],
          lastTurnAmbience: [oneClick.StaleLastStroke],
          flashback: {
            id: oneClick.FlashbackId,
            mode: FlashbackMode.Private,
            povCharacterId: null,
            povName: oneClick.FlashbackPovName,
            eraLabel: oneClick.FlashbackEra,
            startedAfterSeq: oneClick.ZeroCount,
            listenerIds: [],
            suspendedScene: {
              ...nullDefaultCampaign.sceneState,
              location: oneClick.StaleLocation,
              placeType: oneClick.StaleFlashbackPlace,
              dealtStreetLife: [oneClick.StaleStroke],
              ambienceDeck: [oneClick.StaleDeckStroke],
              lastTurnAmbience: [oneClick.StaleLastStroke],
            },
            suspendedEncounterNpcs: [],
          },
        },
      });
      const clearedResult = store.copyWorldDefaults(staleCampaign.id, { worldDefault: Suite.ModernSetKey });
      assert.equal(clearedResult.poolsCopied, Suite.ModernPoolCount);
      assert.equal(clearedResult.campaign.sceneState.placeType, null);
      assert.deepEqual(clearedResult.campaign.sceneState.dealtStreetLife, []);
      assert.deepEqual(clearedResult.campaign.sceneState.ambienceDeck, []);
      assert.deepEqual(clearedResult.campaign.sceneState.lastTurnAmbience, []);
      assert.equal(clearedResult.campaign.sceneState.flashback.suspendedScene.placeType, null);
      assert.deepEqual(clearedResult.campaign.sceneState.flashback.suspendedScene.dealtStreetLife, []);
      assert.deepEqual(clearedResult.campaign.sceneState.flashback.suspendedScene.ambienceDeck, []);
      assert.deepEqual(clearedResult.campaign.sceneState.flashback.suspendedScene.lastTurnAmbience, []);

      const wizardResult = store.createCampaignFromWizard({
        ...wizardPayload({
          campaignType: CampaignType.Solo,
          title: Suite.CampaignTitle,
          glossary: [],
        }),
        worldDefault: Suite.ModernSetKey,
        sceneState: {
          location: oneClick.StaleLocation,
          placeType: oneClick.StaleWizardPlace,
          dealtStreetLife: [oneClick.StaleStroke],
          ambienceDeck: [oneClick.StaleDeckStroke],
          lastTurnAmbience: [oneClick.StaleLastStroke],
        },
      });
      assert.equal(wizardResult.campaign.streetLifePools.length, Suite.ModernPoolCount);
      assert.equal(wizardResult.campaign.sceneState.placeType, null);
      assert.deepEqual(wizardResult.campaign.sceneState.dealtStreetLife, []);
      assert.deepEqual(wizardResult.campaign.sceneState.ambienceDeck, []);
      assert.deepEqual(wizardResult.campaign.sceneState.lastTurnAmbience, []);

      assert.throws(() => store.copyWorldDefaults(nullDefaultCampaign.id, oneClick.ExtraOption), TypeError);
      assert.throws(
        () => store.copyWorldDefaults(nullDefaultCampaign.id, {
          [Symbol(oneClick.SymbolDescription)]: Suite.ModernSetKey,
        }),
        TypeError,
      );
      assert.throws(() => store.copyWorldDefaults(nullDefaultCampaign.id, null), TypeError);
      assert.throws(() => store.copyWorldDefaults(nullDefaultCampaign.id, []), TypeError);
      assert.throws(
        () => store.copyWorldDefaults(nullDefaultCampaign.id, { worldDefault: oneClick.NumericWorldDefault }),
        TypeError,
      );
      assert.throws(() => store.copyWorldDefaults(nullDefaultCampaign.id, { worldDefault: null }), TypeError);
      assert.throws(
        () => store.copyWorldDefaults(nullDefaultCampaign.id, { worldDefault: oneClick.PaddedModernSet }),
        RangeError,
      );
      assert.throws(
        () => store.copyWorldDefaults(nullDefaultCampaign.id, { worldDefault: Suite.EmptyText }),
        RangeError,
      );
      assert.throws(
        () => store.copyWorldDefaults(nullDefaultCampaign.id, { worldDefault: Suite.UnknownSetKey }),
        RangeError,
      );
    } finally {
      store.close();
    }
  });

  it('reset replaces Content only and swaps Magic', () => {
    const store = new SqliteStore(Suite.MemoryDb);
    try {
      const campaign = store.createCampaign({ title: Suite.CampaignTitle, worldDefault: Suite.FantasySetKey });
      const entries = store.listAllGlossaryEntries(campaign.id);
      const [money] = standingFor(entries, Suite.MoneyKey);
      const [magic] = standingFor(entries, Suite.MagicKey);
      store.updateGlossaryEntry(campaign.id, money.id, {
        term: Suite.EditedTerm,
        secretNotes: Suite.EditedSecretNotes,
        definition: Suite.EditedDefinition,
      });

      const reset = store.resetWorldDefaultEntry(campaign.id, money.id);
      assert.equal(reset.definition, Suite.FantasyMoneyText);
      assert.equal(reset.term, Suite.EditedTerm);
      assert.equal(reset.secretNotes, Suite.EditedSecretNotes);
      assert.equal(reset.worldDefaultHeading, Suite.MoneyKey);
      const without = { variantKey: Suite.WithoutVariantKey };
      assert.equal(store.resetWorldDefaultEntry(campaign.id, magic.id, without).definition, Suite.WithoutText);
      assert.throws(() => store.resetWorldDefaultEntry(campaign.id, magic.id), RangeError);
      assert.throws(
        () => store.resetWorldDefaultEntry(campaign.id, money.id, { variantKey: Suite.WithVariantKey }),
        RangeError,
      );
      const own = store.createGlossaryEntry(campaign.id, {
        term: Suite.OtherTerm,
        definition: Suite.EditedDefinition,
      });
      assert.throws(() => store.resetWorldDefaultEntry(campaign.id, own.id), RangeError);
      assert.throws(
        () => store.resetWorldDefaultEntry(campaign.id, money.id, Suite.UnknownResetOption),
        TypeError,
      );
      assert.equal(store.resetWorldDefaultEntry(campaign.id, Suite.UnknownId), null);
      store.updateCampaign(campaign.id, { worldDefault: Suite.ModernSetKey });
      assert.throws(() => store.resetWorldDefaultEntry(campaign.id, magic.id, without), RangeError);
    } finally {
      store.close();
    }
  });

  it('upgrades a version 27 database and keeps its rows', () => {
    const dbPath = path.join(makeTempDir(), Suite.DbFileName);
    const seedStore = new SqliteStore(dbPath);
    const campaign = seedStore.createCampaign({ title: Suite.CampaignTitle });
    seedStore.createGlossaryEntry(campaign.id, { term: Suite.UpgradeTerm, definition: Suite.EditedDefinition });
    seedStore.close();
    const rawDb = new DatabaseSync(dbPath);
    try {
      rawDb.exec(Suite.DowngradeToV27Sql);
    } finally {
      rawDb.close();
    }

    const store = new SqliteStore(dbPath);
    try {
      const inspectDb = new DatabaseSync(dbPath);
      try {
        const { user_version: userVersion } = inspectDb.prepare(Suite.ReadUserVersionSql).get();
        assert.equal(userVersion, Suite.UpgradedVersion);
      } finally {
        inspectDb.close();
      }
      const [entry] = store.listAllGlossaryEntries(campaign.id);
      assert.equal(store.getCampaign(campaign.id).worldDefault, null);
      assert.equal(entry.worldDefaultHeading, null);
      assert.equal(entry.term, Suite.UpgradeTerm);
    } finally {
      store.close();
    }
  });
});
