import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { after, describe, it } from 'node:test';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { WorldDefaults } from '../src/store/WorldDefaults.mjs';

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
  UpgradedVersion: 28,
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
    const seed = JSON.parse(fs.readFileSync(Suite.SeedFile, Suite.Encoding))
      .flatMap((template) => template.entries)
      .find((entry) => entry.id === Suite.SeedEntryId);
    const store = new SqliteStore(Suite.MemoryDb);
    try {
      const campaign = store.createCampaign({ title: Suite.CampaignTitle });
      const entry = store.createGlossaryEntry(campaign.id, {
        term: seed.term,
        aliases: seed.aliases,
        category: seed.category,
        definition: seed.definition,
        alwaysActive: seed.alwaysActive,
        worldDefaultHeading: Suite.MoneyKey,
      });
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
