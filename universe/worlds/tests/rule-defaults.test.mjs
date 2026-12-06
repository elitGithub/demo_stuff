import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, describe, it } from 'node:test';
import { CampaignRule } from '../src/store/CampaignRule.mjs';
import { RuleDefaults } from '../src/store/RuleDefaults.mjs';
import { RuleGroup } from '../src/store/RuleGroup.mjs';
import { RuleGroups } from '../src/store/RuleGroups.mjs';
import { RuleStage } from '../src/store/enums/RuleStage.mjs';
import { SceneStyle } from '../src/store/enums/SceneStyle.mjs';

const Suite = Object.freeze({
  TempPrefix: 'rule-defaults-',
  FileName: 'rules.json',
  Encoding: 'utf8',
  FirstPosition: 1,
  ExpectedIds: Object.freeze([
    'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10',
    'N1', 'N2', 'N3', 'N4', 'N5', 'N6', 'N7', 'N8', 'N9', 'N10', 'N11', 'N12', 'N13', 'N14',
    'C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8', 'C9', 'C10', 'C11', 'C12',
    'W1',
    'T1', 'T2', 'T3', 'E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'B1', 'B2', 'B3', 'B4',
    'K1', 'K2', 'V1', 'I1', 'I2', 'X1',
  ]),
  Texts: Object.freeze({
    D1: 'Bring in no unrolled external event (alarms, quakes, ambushes, flickering lights, surprise messages, attacks) unless the encounter roll triggered or the player brought it in; people who naturally belong to the current place (such as a shopkeeper, barkeep, or slaver) may be present.',
    D7: "The plot comes from the characters' and the player's choices, the people present, rolled encounters and the campaign's hooks: no single path the player must take, no stock events (a jealousy scene, nursing someone, accidental contact) as filler.",
    C3: 'Take initiative from your own goals: raise topics, make plans, test people, act, so the player has something to answer, without deciding anything for the player.',
    D9: 'When the scene goes quiet or circles, push: a present NPC acts on their wants, or an unused hook comes in as conflict. Leave the player free to answer.',
    D10: 'In <narrator>, say what the NPCs present want this turn and what they do about it.',
    N12: 'Take what the player just wrote and build on it: show how the place and the people present answer it.',
    N13: 'Every reply adds a concrete sensory detail of the current place and a detail of the world (customs, prices, objects, other people) that fits the scene.',
    N14: 'NPCs present act on their manner and wants without being asked: they offer, demand, haggle, interrupt, refuse, within their limit.',
    W1: 'What was written beats a word\'s usual picture: "mostly empty" means few people, even in a mall; a sleazy merchant is not a liar unless shown to be.',
  }),
  RuleIds: Object.freeze({
    Plot: 'D7',
    Initiative: 'C3',
    Quiet: 'D9',
    NpcMoves: 'D10',
    BuildOnPlayer: 'N12',
    Texture: 'N13',
    NpcsAct: 'N14',
    Stereotypes: 'W1',
    Conflict: 'T1',
  }),
  AllStages: Object.freeze(['director', 'narrator', 'character']),
  AllStagesKey: 'director+narrator+character',
  ConflictStages: Object.freeze(['narrator', 'character']),
  ConflictStyle: 'tension',
  StageLabels: Object.freeze({
    director: 'Director',
    narrator: 'Narrator',
    character: 'Character',
  }),
  StyleKey: 'style',
  RenamedKey: 'mood',
  ShippedTimeRollOdds: 4,
  Valid: Object.freeze({
    TimeRollOdds: 2,
    Id: 'Z1',
    OtherId: 'Z2',
    Title: 'A title',
    Stage: 'narrator',
    OtherStage: 'character',
    Style: 'combat',
    Text: 'A text.',
    Position: 1,
  }),
  Bad: Object.freeze({
    UnknownStage: 'narration',
    UnknownStyle: 'dread',
    NoneStyle: SceneStyle.None,
    EmptyString: '',
    Spaces: '   ',
    NotAString: 7,
    OddsText: '4',
    NotABoolean: 'yes',
    NotAnInteger: 1.5,
    Zero: 0,
    Negative: -1,
    StagesString: 'narrator',
    ExtraKey: 'extra',
    ExtraValue: 'x',
  }),
});

const tempDirs = [];

/**
 * @param {unknown} content
 * @returns {string}
 */
function writeRulesFile(content) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), Suite.TempPrefix));
  tempDirs.push(directory);
  const filePath = path.join(directory, Suite.FileName);
  fs.writeFileSync(filePath, typeof content === 'string' ? content : JSON.stringify(content), Suite.Encoding);
  return filePath;
}

/**
 * @param {Record<string, unknown>} [overrides]
 * @returns {Record<string, unknown>}
 */
function validEntry(overrides = {}) {
  return {
    id: Suite.Valid.Id,
    title: Suite.Valid.Title,
    stages: [Suite.Valid.Stage],
    style: null,
    text: Suite.Valid.Text,
    ...overrides,
  };
}

/**
 * @param {Record<string, unknown>} [overrides]
 * @returns {Record<string, unknown>}
 */
function validFields(overrides = {}) {
  return {
    ruleId: Suite.Valid.Id,
    title: Suite.Valid.Title,
    stages: [Suite.Valid.Stage],
    style: null,
    text: Suite.Valid.Text,
    enabled: true,
    position: Suite.Valid.Position,
    ...overrides,
  };
}

/**
 * @param {Record<string, unknown>} entry
 * @param {string} key
 * @returns {Record<string, unknown>}
 */
function withoutKey(entry, key) {
  const copy = { ...entry };
  delete copy[key];
  return copy;
}

/**
 * @param {string} id
 * @returns {CampaignRule}
 * @throws {Error}
 */
function shippedRule(id) {
  const rule = new RuleDefaults().list().find((candidate) => candidate.ruleId === id);
  assert.ok(rule);
  return rule;
}

after(() => {
  for (const directory of tempDirs) {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

describe('RuleDefaults shipped file', () => {
  it('loads the shipped defaults in file order', () => {
    const list = new RuleDefaults().list();

    assert.deepEqual(
      list.map((rule) => rule.ruleId),
      Suite.ExpectedIds,
    );
    assert.deepEqual(
      list.map((rule) => rule.position),
      Suite.ExpectedIds.map((id, index) => index + Suite.FirstPosition),
    );
    assert.ok(list.every((rule) => rule.enabled === true));
    assert.ok(Object.isFrozen(list));
    assert.ok(list.every((rule) => Object.isFrozen(rule) && Object.isFrozen(rule.stages)));
  });

  it('returns the same frozen list on every call', () => {
    const defaults = new RuleDefaults();

    assert.equal(defaults.list(), defaults.list());
    assert.throws(() => defaults.list().push(shippedRule(Suite.RuleIds.Plot)), TypeError);
  });

  it('refuses mutation of a rule and its stages', () => {
    const rule = shippedRule(Suite.RuleIds.Stereotypes);

    assert.throws(() => rule.stages.push(Suite.Valid.Stage), TypeError);
    assert.throws(() => {
      rule.text = Suite.Valid.Text;
    }, TypeError);
  });

  it('ships the story-drive texts', () => {
    for (const [id, text] of Object.entries(Suite.Texts)) {
      assert.equal(shippedRule(id).text, text);
    }
    assert.deepEqual(shippedRule(Suite.RuleIds.Stereotypes).stages, Suite.AllStages);
    assert.equal(shippedRule(Suite.RuleIds.Conflict).style, Suite.ConflictStyle);
    assert.deepEqual(shippedRule(Suite.RuleIds.Conflict).stages, Suite.ConflictStages);
  });
});

describe('RuleDefaults refuses malformed files', () => {
  const malformed = Object.freeze([
    { name: 'root array', content: [validEntry()], errorClass: TypeError },
    { name: 'missing rules', content: {}, errorClass: TypeError },
    { name: 'rules not an array', content: { rules: Suite.Bad.StagesString }, errorClass: TypeError },
    { name: 'empty rules', content: { rules: [] }, errorClass: RangeError },
    { name: 'entry not an object', content: { rules: [Suite.Bad.ExtraValue] }, errorClass: TypeError },
    { name: 'duplicate id', content: { rules: [validEntry(), validEntry()] }, errorClass: RangeError },
    { name: 'unknown stage', content: { rules: [validEntry({ stages: [Suite.Bad.UnknownStage] })] }, errorClass: RangeError },
    {
      name: 'duplicate stage',
      content: { rules: [validEntry({ stages: [Suite.Valid.Stage, Suite.Valid.Stage] })] },
      errorClass: RangeError,
    },
    { name: 'empty stages', content: { rules: [validEntry({ stages: [] })] }, errorClass: RangeError },
    { name: 'stages as a string', content: { rules: [validEntry({ stages: Suite.Bad.StagesString })] }, errorClass: TypeError },
    { name: 'unknown style', content: { rules: [validEntry({ style: Suite.Bad.UnknownStyle })] }, errorClass: RangeError },
    { name: 'style none', content: { rules: [validEntry({ style: Suite.Bad.NoneStyle })] }, errorClass: RangeError },
    { name: 'style empty string', content: { rules: [validEntry({ style: Suite.Bad.EmptyString })] }, errorClass: RangeError },
    { name: 'style not a string', content: { rules: [validEntry({ style: Suite.Bad.NotAString })] }, errorClass: TypeError },
    { name: 'empty text', content: { rules: [validEntry({ text: Suite.Bad.EmptyString })] }, errorClass: RangeError },
    { name: 'spaces-only id', content: { rules: [validEntry({ id: Suite.Bad.Spaces })] }, errorClass: RangeError },
    {
      name: 'extra key',
      content: { rules: [validEntry({ [Suite.Bad.ExtraKey]: Suite.Bad.ExtraValue })] },
      errorClass: RangeError,
    },
    { name: 'missing key', content: { rules: [withoutKey(validEntry(), Suite.StyleKey)] }, errorClass: RangeError },
    {
      name: 'renamed key',
      content: { rules: [{ ...withoutKey(validEntry(), Suite.StyleKey), [Suite.RenamedKey]: null }] },
      errorClass: RangeError,
    },
    { name: 'non-string title', content: { rules: [validEntry({ title: Suite.Bad.NotAString })] }, errorClass: TypeError },
    { name: 'non-string stage', content: { rules: [validEntry({ stages: [Suite.Bad.NotAString] })] }, errorClass: TypeError },
    { name: 'time roll odds missing', content: { rules: [validEntry()] }, errorClass: TypeError },
    {
      name: 'time roll odds as text',
      content: { rules: [validEntry()], timeRollOdds: Suite.Bad.OddsText },
      errorClass: TypeError,
    },
    {
      name: 'negative time roll odds',
      content: { rules: [validEntry()], timeRollOdds: Suite.Bad.Negative },
      errorClass: RangeError,
    },
    {
      name: 'fractional time roll odds',
      content: { rules: [validEntry()], timeRollOdds: Suite.Bad.NotAnInteger },
      errorClass: RangeError,
    },
  ]);

  for (const { name, content, errorClass } of malformed) {
    it(name, () => {
      const rulesPath = writeRulesFile(content);

      assert.throws(() => new RuleDefaults({ rulesPath }), errorClass);
    });
  }

  it('a valid temp file loads', () => {
    const rulesPath = writeRulesFile({
      timeRollOdds: Suite.Valid.TimeRollOdds,
      rules: [validEntry(), validEntry({ id: Suite.Valid.OtherId, stages: [Suite.Valid.OtherStage], style: Suite.Valid.Style })],
    });

    const defaults = new RuleDefaults({ rulesPath });

    assert.deepEqual(
      defaults.list().map((rule) => rule.ruleId),
      [Suite.Valid.Id, Suite.Valid.OtherId],
    );
    assert.equal(defaults.timeRollOdds(), Suite.Valid.TimeRollOdds);
  });

  it('the shipped file sets the time roll odds', () => {
    assert.equal(new RuleDefaults().timeRollOdds(), Suite.ShippedTimeRollOdds);
  });

  it('refuses a bad options object and a bad path', () => {
    assert.throws(() => new RuleDefaults(null), TypeError);
    assert.throws(() => new RuleDefaults({ rulesPath: Suite.Bad.NotAString }), TypeError);
    assert.throws(() => new RuleDefaults({ rulesPath: Suite.Bad.Spaces }), RangeError);
  });
});

describe('CampaignRule', () => {
  it('builds a frozen rule with a copied stages array', () => {
    const stages = [Suite.Valid.Stage];
    const rule = new CampaignRule(validFields({ stages, style: Suite.Valid.Style }));

    stages.push(Suite.Valid.OtherStage);

    assert.deepEqual(rule.stages, [Suite.Valid.Stage]);
    assert.ok(Object.isFrozen(rule));
    assert.ok(Object.isFrozen(rule.stages));
  });

  it('refuses a value of the wrong type with a TypeError', () => {
    assert.throws(() => new CampaignRule(null), TypeError);
    assert.throws(() => new CampaignRule(validFields({ ruleId: Suite.Bad.NotAString })), TypeError);
    assert.throws(() => new CampaignRule(validFields({ stages: Suite.Bad.StagesString })), TypeError);
    assert.throws(() => new CampaignRule(validFields({ stages: [Suite.Bad.NotAString] })), TypeError);
    assert.throws(() => new CampaignRule(validFields({ style: Suite.Bad.NotAString })), TypeError);
    assert.throws(() => new CampaignRule(validFields({ enabled: Suite.Bad.NotABoolean })), TypeError);
    assert.throws(() => new CampaignRule(validFields({ position: Suite.Bad.NotAnInteger })), TypeError);
  });

  it('refuses a bad value with a RangeError', () => {
    assert.throws(() => new CampaignRule(validFields({ title: Suite.Bad.Spaces })), RangeError);
    assert.throws(() => new CampaignRule(validFields({ stages: [Suite.Bad.UnknownStage] })), RangeError);
    assert.throws(() => new CampaignRule(validFields({ style: Suite.Bad.UnknownStyle })), RangeError);
    assert.throws(() => new CampaignRule(validFields({ position: Suite.Bad.Zero })), RangeError);
    assert.throws(() => new CampaignRule(validFields({ position: Suite.Bad.Negative })), RangeError);
  });
});

describe('RuleStage', () => {
  it('labels the three stages', () => {
    for (const stage of RuleStage.AllValues) {
      assert.equal(RuleStage.label(stage), Suite.StageLabels[stage]);
    }
    assert.deepEqual(RuleStage.AllValues, Suite.AllStages);
  });

  it('refuses a value outside the enum', () => {
    assert.throws(() => RuleStage.label(Suite.Bad.UnknownStage), RangeError);
  });
});

describe('RuleGroups and RuleGroup', () => {
  const GroupSuite = Object.freeze({
    FirstGroupIndex: 0,
    OneRule: 1,
    AllStagesLabel: 'Director, Narrator, Character',
    TensionLabel: 'Tension',
    ExpectedKeys: Object.freeze([
      RuleStage.Director,
      RuleStage.Narrator,
      RuleStage.Character,
      Suite.AllStagesKey,
      SceneStyle.Tension,
      SceneStyle.Emotional,
      SceneStyle.Banter,
      SceneStyle.Combat,
      SceneStyle.Travel,
      SceneStyle.Investigation,
      SceneStyle.Explicit,
    ]),
  });

  /**
   * @param {Record<string, unknown>} [overrides]
   * @returns {Record<string, unknown>}
   * @throws {TypeError | RangeError}
   */
  function groupFields(overrides = {}) {
    return {
      key: Suite.Valid.Id,
      label: Suite.Valid.Title,
      rules: [new CampaignRule(validFields())],
      ...overrides,
    };
  }

  it('groups the shipped defaults in order of first appearance', () => {
    const defaults = new RuleDefaults().list();

    const groups = RuleGroups.group(defaults);

    assert.deepEqual(
      groups.map((group) => group.key),
      GroupSuite.ExpectedKeys,
    );
    assert.equal(groups[GroupSuite.FirstGroupIndex].label, Suite.StageLabels.director);
    const allStages = groups.find((group) => group.key === Suite.AllStagesKey);
    assert.equal(allStages.label, GroupSuite.AllStagesLabel);
    const tension = groups.find((group) => group.key === SceneStyle.Tension);
    assert.equal(tension.label, GroupSuite.TensionLabel);
    assert.deepEqual(
      groups.flatMap((group) => group.rules),
      defaults,
    );
    assert.ok(Object.isFrozen(groups));
    assert.ok(groups.every((group) => Object.isFrozen(group) && Object.isFrozen(group.rules)));
  });

  it('returns no groups for no rules', () => {
    const groups = RuleGroups.group([]);

    assert.deepEqual(groups, []);
    assert.ok(Object.isFrozen(groups));
  });

  it('refuses a non-array and a non-rule item', () => {
    assert.throws(() => RuleGroups.group(Suite.Bad.StagesString), TypeError);
    assert.throws(() => RuleGroups.group(null), TypeError);
    assert.throws(() => RuleGroups.group([validFields()]), TypeError);
  });

  it('RuleGroup refuses bad fields', () => {
    assert.throws(() => new RuleGroup(null), TypeError);
    assert.throws(() => new RuleGroup(Suite.Bad.NotAString), TypeError);
    assert.throws(() => new RuleGroup(groupFields({ key: Suite.Bad.NotAString })), TypeError);
    assert.throws(() => new RuleGroup(groupFields({ label: Suite.Bad.NotAString })), TypeError);
    assert.throws(() => new RuleGroup(groupFields({ rules: Suite.Bad.StagesString })), TypeError);
    assert.throws(() => new RuleGroup(groupFields({ rules: [validFields()] })), TypeError);
    assert.throws(() => new RuleGroup(groupFields({ key: Suite.Bad.Spaces })), RangeError);
    assert.throws(() => new RuleGroup(groupFields({ label: Suite.Bad.EmptyString })), RangeError);
    assert.throws(() => new RuleGroup(groupFields({ rules: [] })), RangeError);
  });

  it('RuleGroup freezes itself and copies its rules', () => {
    const rules = [new CampaignRule(validFields())];
    const group = new RuleGroup(groupFields({ rules }));

    rules.push(new CampaignRule(validFields({ ruleId: Suite.Valid.OtherId })));

    assert.equal(group.rules.length, GroupSuite.OneRule);
    assert.ok(Object.isFrozen(group));
    assert.ok(Object.isFrozen(group.rules));
  });
});
