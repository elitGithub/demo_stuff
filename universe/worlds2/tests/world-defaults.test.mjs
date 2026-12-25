import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, describe, it } from 'node:test';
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
});

const tempDirs = [];

/**
 * @param {(content: any) => void} change
 * @returns {string}
 * @throws {Error}
 */
function writeChangedCopy(change) {
  const content = JSON.parse(fs.readFileSync(Suite.ShippedFile, Suite.Encoding));
  change(content);
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), Suite.TempPrefix));
  tempDirs.push(directory);
  const filePath = path.join(directory, Suite.FileName);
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
