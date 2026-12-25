import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { after, describe, it } from 'node:test';
import { GlossaryMatcher } from '../src/engine/GlossaryMatcher.mjs';
import { RequestBudget } from '../src/engine/RequestBudget.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { WorldDefaults } from '../src/store/WorldDefaults.mjs';
import { CampaignType } from '../src/store/enums/CampaignType.mjs';
import { LoreCategory } from '../src/store/enums/LoreCategory.mjs';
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
  ExtraSetKey: 'pools',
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
  UpgradedVersion: 29,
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
  it('stores, patches and clears a campaign\'s world default without copying anything', () => {
    const store = new SqliteStore(Suite.MemoryDb);
    try {
      const made = store.createCampaign({ title: Suite.CampaignTitle, worldDefault: Suite.FantasySetKey });
      assert.equal(made.worldDefault, Suite.FantasySetKey);
      const campaign = store.createCampaign({ title: Suite.CampaignTitle });
      const patched = store.updateCampaign(campaign.id, { worldDefault: Suite.FantasySetKey });
      assert.equal(patched.worldDefault, Suite.FantasySetKey);
      assert.equal(store.listAllGlossaryEntries(campaign.id).length, Suite.NoEntries);
      const renamed = store.updateCampaign(campaign.id, { title: Suite.RenamedTitle });
      assert.equal(renamed.worldDefault, Suite.FantasySetKey);
      assert.equal(store.updateCampaign(campaign.id, { worldDefault: null }).worldDefault, null);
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

      assert.deepEqual(store.copyWorldDefaults(campaign.id), {
        copied: Suite.OneEntry,
        skippedWorldDefaultHeadings: [],
      });
      assert.equal(store.getGlossaryEntry(campaign.id, money.id).definition, Suite.EditedDefinition);
      assert.equal(store.copyWorldDefaults(campaign.id).copied, Suite.NoEntries);

      const noSet = store.createCampaign({ title: Suite.CampaignTitle });
      assert.throws(() => store.copyWorldDefaults(noSet.id), RangeError);
      assert.equal(store.copyWorldDefaults(Suite.UnknownId), null);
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
