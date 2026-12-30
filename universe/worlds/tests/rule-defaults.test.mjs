import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, describe, it } from 'node:test';
import { CampaignProtocolCopy } from '../src/store/CampaignProtocolCopy.mjs';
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
    'C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8', 'C9', 'C10', 'C11', 'C12', 'C13',
    'W1',
    'T1', 'T2', 'T3', 'E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'B1', 'B2', 'B3', 'B4',
    'K1', 'K2', 'V1', 'I1', 'I2', 'X1', 'X2', 'X3',
    'A1', 'A2', 'A3', 'P1', 'P2', 'K3', 'K4', 'V2', 'I3', 'I4',
  ]),
  ActiveIds: Object.freeze([
    'D2', 'D5', 'D6', 'D7', 'D9', 'D10',
    'N6', 'N7', 'N12', 'N13', 'N14',
    'C2', 'C3', 'C4', 'C7', 'C8',
    'W1',
    'T1', 'T2', 'T3', 'E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'B1', 'B2', 'B3', 'B4',
    'K1', 'K2', 'V1', 'I1', 'I2', 'X1', 'X2', 'X3',
    'A1', 'A2', 'A3', 'P1', 'P2', 'K3', 'K4', 'V2', 'I3', 'I4',
  ]),
  OptInIds: Object.freeze([
    'D1', 'D3', 'D4', 'D8',
    'N1', 'N2', 'N3', 'N4', 'N5', 'N8', 'N9', 'N10', 'N11',
    'C1', 'C5', 'C6', 'C9', 'C10', 'C11', 'C12', 'C13',
  ]),
  StageCoreCounts: Object.freeze({
    director: Object.freeze({ active: 6, optIn: 4 }),
    narrator: Object.freeze({ active: 5, optIn: 9 }),
    character: Object.freeze({ active: 5, optIn: 8 }),
  }),
  AsteriskRule: Object.freeze({
    ruleId: 'C13',
    title: 'Asterisk actions',
    stages: Object.freeze(['character']),
    style: null,
    enabled: false,
    text: 'Format your spoken dialogue in "double quotes" and wrap your third-person actions and expressions in *asterisks* (for example, *She set the brush down.* "Nine.").',
  }),
  Texts: Object.freeze({
    D1: 'Keep external surprises (alarms, ambushes, storms, surprise messages) tied to triggered encounter rolls or player input, while freely placing people who naturally belong to the current location (shopkeepers, barkeeps, slavers, guards).',
    D2: 'Advance something every turn in line with the campaign premise and tone—a reaction, a shared moment, a choice, a reveal, or a shift in the room. Never invent artificial conflict or scolding that contradicts a relaxed or consensual setting.',
    D7: "Grow the story out of the player's choices, the people present, rolled encounters, and active campaign hooks, keeping multiple paths open.",
    C2: 'Act from your own desires, pride, and stakes. When you resist, push back, or set conditions, pair it with a concrete counter-offer, challenge, reveal, or move that keeps the scene alive.',
    C3: 'Take initiative from your own goals—raise topics, test boundaries, propose plans, or make the next move so the player always has something vivid to play off.',
    D9: 'When a scene slows down or pauses, have a present NPC act on their wants or surface an active hook as a fresh move, leaving the player room to answer.',
    D10: 'In <narrator>, name what active NPCs want or press toward this turn as macro intent—leave their gestures, phrasing, and pacing to the Narrator.',
    N1: "Keep the focus on the world and NPCs, leaving the player character's feelings, intentions, and outcomes for the player to write.",
    N12: 'Accept what the player just wrote and build on it in the spirit of the campaign premise and tone: show how the place and the people present respond, deepen the moment, or open the next beat.',
    N13: 'Weave concrete sensory details of the current place and lived details of the world (customs, prices, objects, bystanders) naturally into the flow of the beat.',
    N14: "Have present NPCs act on their wants in a way that fits the campaign premise and tone—offering, conversing, teasing, bargaining, or pressing forward as the setting calls for—while keeping the player's next move open.",
    W1: "Follow the campaign premise and what is actually written over stock tropes—match the world's declared norms (relaxed where the premise is casual, gritty where it is dark), treat 'mostly empty' as few people even in a market, and give every character individual nuance.",
    T2: 'Use grounded, character-specific pressure instead of stock intimidation clichés.',
    E1: 'Give serious moments full emotional weight and breathing room.',
    E4: 'When someone opens up, respond to what they shared first before shifting to your own angle.',
    E5: 'Respect a clear refusal or boundary and pivot the scene onto a new beat.',
    B2: 'Treat banter and small talk as a rewarding scene in its own right.',
    B3: 'Build playfully on answers to keep conversation flowing smoothly.',
    X1: 'Once an intimate beat reaches its natural finish, transition smoothly into whatever fits the campaign premise and moment—conversation, daily routine, rest, or the next scene.',
    X2: 'Let active intimate beats unfold across multiple turns with concrete physical sensation, rhythm, and responsiveness—escalate one notch at a time instead of rushing straight to completion or back to errands.',
    X3: 'Keep characters vocal, expressive, and genuinely engaged in their own distinct voices—let them tease, react, and show real enjoyment that fits the character and world rather than turning detached or generic.',
    A1: "State physical actions, expressions, and sensory facts directly—drop hedging fillers ('it seems', 'apparently', 'as if') and let shown behavior stand without explaining the emotion afterward.",
    A2: "Vary sentence openings, structures, and physical tells across turns—drop recycled ticks, 'not X, but Y' contrast loops, and filler transitions ('suddenly', 'at that moment') in favor of specific in-scene movement.",
    A3: 'Close each reply on a concrete physical beat, remark, or live shift in the room so the player has something vivid to answer instead of an NPC asking what to do next.',
    P1: 'Match everyday moments with natural, proportional replies—ordinary greetings, errands, and routine exchanges stay grounded without manufacturing sudden crises or heavy subtext.',
    P2: 'Show people engaged in their own ordinary tasks, habits, and small reactions so quiet scenes feel naturally inhabited while leaving space for the player.',
    K3: 'Track who stands where, what lies between fighters, and how each exchange shifts balance, cover, or weapon reach so every beat reads clearly in space.',
    K4: 'Keep spoken lines during active clashes short and functional—warnings, orders, curses, or taunts delivered on the move rather than speeches.',
    V2: 'Move smoothly through uneventful stretches of road or corridor, slowing down only when terrain, weather, a landmark, or a person met on the way gives the scene something concrete to play off.',
    I3: 'Surface clues, records, and answers one concrete piece at a time from what the character actually examined or asked, letting the player connect the dots.',
    I4: 'Let witnesses answer from their own limited vantage, biases, or hesitation—people may be vague, mistaken, or guarded in ways that fit who they are.',
  }),
  ExpectedStyleDefaults: Object.freeze({
    none:
      'Plain, grounded everyday prose that matches the scale of what was just said—ordinary remarks get direct, natural answers without artificial drama. Keep sentence rhythm relaxed and conversational, anchored in what each person is actually doing right now.',
    explicit:
      "Write physical intimacy plainly and directly—naming bodies, arousal, fluids, touch, and acts in concrete sensory detail without euphemism. Let rhythm follow the moment with lingering physical responsiveness and distinct, vocal character voices that match the world's mood.",
    combat:
      'Crisp, kinetic blow-by-blow prose in short, punchy sentences grounded in distance, footing, weight, pain, and shifting openings. Keep introspection minimal during exchanges and let every heavy clash visibly cost stamina, balance, or position.',
    tension:
      'Taut, economical prose with sharp timing and concrete physical pressure—glances, shifting weight, interruptions, and what hangs unsaid. Carry the stakes through specific changes in the room and pointed dialogue rather than melodrama.',
    emotional:
      'Unhurried, plain-spoken prose that gives weight and breathing room to what passes between people. Convey feeling through posture, hesitation, silences, and what goes unsaid rather than naming or lecturing the emotion.',
    banter:
      "Quick, light-footed back-and-forth built directly off the last line spoken, with lean staging and snappy conversational timing. Let each character's own cadence, wit, and small physical gestures carry the rhythm.",
    travel:
      'Steady, forward-moving rhythm anchored in distance, terrain, weather, light, and physical fatigue. Surface concrete roadside details and passing people with business of their own, keeping routine transitions brisk unless something earns a closer look.',
    investigation:
      'Patient, exact observation in clear, uncluttered sentences. Present what can be seen, read, overheard, or found one concrete detail at a time, letting characters speak only from what they actually know while leaving conclusions to the player.',
  }),
  ReplacedStyleDefaults: Object.freeze({
    none:
      'Plain, natural prose grounded in what was just said and what each person is in the middle of. Match the scale of the moment—ordinary greetings get ordinary replies.',
    explicit:
      'Write physical intimacy plainly and directly—naming bodies, arousal, fluids, and acts in concrete sensory detail without euphemism. Keep characters in their own voices and let the mood follow the world: casual where it is everyday, charged or tender where it is not.',
    combat:
      'Crisp, kinetic blow-by-blow prose grounded in distance, footing, weight, pain, and shifting openings. Let every heavy clash cost stamina, balance, or position.',
    tension:
      'Taut and spare. Let subtext, timing, and what is at stake carry the pressure through concrete shifts in the room rather than melodrama.',
    emotional:
      'Plain, unhurried prose that lets moments breathe. Show feeling through behavior, hesitation, and what goes unsaid rather than naming it.',
    banter:
      "Quick, light-footed exchanges built directly off the last line spoken, letting each character's own cadence and small gestures carry the timing.",
    travel:
      'Steady rhythm anchored in distance, weather, light, and fatigue, surfacing concrete roadside details and people with business of their own.',
    investigation:
      'Patient, exact observation. Present what can be seen, overheard, or found plainly, one concrete detail at a time, leaving conclusions to the player.',
  }),
  CustomExplicitStyleText: 'Custom explicit style override authored by the operator.',
  LastIndex: -1,
  ForbiddenExplicitPhrases: Object.freeze([
    'sexual tension',
    'hesitation and dominance',
  ]),
  ForbiddenRulePhrases: Object.freeze({
    D2: 'counter-offer',
    N12: 'escalate',
  }),
  ForbiddenStylePatterns: Object.freeze([
    /slow the pace/i,
    /hold back/i,
    /guard their words/i,
    /keep replies short/i,
    /keep descriptions brief/i,
  ]),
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
  NarratorCharacterKey: 'narrator+character',
  ConflictStages: Object.freeze(['narrator', 'character']),
  ConflictStyle: 'tension',
  StageLabels: Object.freeze({
    director: 'Director',
    narrator: 'Narrator',
    character: 'Character',
  }),
  StyleKey: 'style',
  EnabledKey: 'enabled',
  RenamedKey: 'mood',
  SingleStageCount: 1,
  FirstStageIndex: 0,
  BooleanType: 'boolean',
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
    EmptyString: '',
    Spaces: '   ',
    NotAString: 7,
    OddsText: '4',
    NotABoolean: 'yes',
    EnabledString: 'true',
    EnabledNumber: 1,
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
    enabled: true,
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
    assert.ok(list.every((rule) => typeof rule.enabled === Suite.BooleanType));
    assert.ok(Object.isFrozen(list));
    assert.ok(list.every((rule) => Object.isFrozen(rule) && Object.isFrozen(rule.stages)));
  });

  it('ships the exact active-core vs opt-in split, per-stage counts, and C13', () => {
    const list = new RuleDefaults().list();
    const activeIds = list.filter((rule) => rule.enabled).map((rule) => rule.ruleId);
    const optInIds = list.filter((rule) => !rule.enabled).map((rule) => rule.ruleId);

    assert.deepEqual(activeIds, Suite.ActiveIds);
    assert.deepEqual(optInIds, Suite.OptInIds);

    for (const [stage, counts] of Object.entries(Suite.StageCoreCounts)) {
      const stageCore = list.filter(
        (rule) =>
          rule.style === null && rule.stages.length === Suite.SingleStageCount && rule.stages[Suite.FirstStageIndex] === stage,
      );
      assert.equal(stageCore.filter((rule) => rule.enabled).length, counts.active, stage);
      assert.equal(stageCore.filter((rule) => !rule.enabled).length, counts.optIn, stage);
    }

    const asteriskRule = shippedRule(Suite.AsteriskRule.ruleId);
    assert.equal(asteriskRule.title, Suite.AsteriskRule.title);
    assert.deepEqual(asteriskRule.stages, Suite.AsteriskRule.stages);
    assert.equal(asteriskRule.style, Suite.AsteriskRule.style);
    assert.equal(asteriskRule.enabled, Suite.AsteriskRule.enabled);
    assert.equal(asteriskRule.text, Suite.AsteriskRule.text);
  });

  it('ships premise-steered SceneStyle.Defaults and all 69 rules without brevity, stalling, or forced-tension cues', () => {
    for (const [styleKey, expectedText] of Object.entries(Suite.ExpectedStyleDefaults)) {
      assert.equal(SceneStyle.Defaults[styleKey], expectedText);
    }
    assert.equal(SceneStyle.PlainText, SceneStyle.Defaults[SceneStyle.None]);
    const sheets = [...Object.entries(SceneStyle.Defaults), [SceneStyle.None, SceneStyle.PlainText]];
    for (const [styleKey, sheet] of sheets) {
      for (const pattern of Suite.ForbiddenStylePatterns) {
        assert.equal(pattern.test(sheet), false, `${styleKey} matched ${String(pattern)}`);
      }
    }
    for (const rule of new RuleDefaults().list()) {
      for (const pattern of Suite.ForbiddenStylePatterns) {
        assert.equal(pattern.test(rule.text), false, `${rule.ruleId} matched ${String(pattern)}`);
      }
    }
    const explicitText = SceneStyle.Defaults[SceneStyle.Explicit].toLowerCase();
    for (const forbiddenPhrase of Suite.ForbiddenExplicitPhrases) {
      assert.equal(explicitText.includes(forbiddenPhrase), false, forbiddenPhrase);
    }
  });

  it("still knows each of today's eight texts as stock", () => {
    assert.deepEqual(Object.keys(Suite.ReplacedStyleDefaults), [...SceneStyle.EditableValues]);
    for (const [styleKey, replacedText] of Object.entries(Suite.ReplacedStyleDefaults)) {
      assert.equal(SceneStyle.isStockDefaultText(styleKey, replacedText), true, styleKey);
      assert.equal(SceneStyle.LegacyDefaults[styleKey].at(Suite.LastIndex), replacedText);
    }
  });

  it('upgrades stored legacy stock explicit text via CampaignProtocolCopy.styleTextsFrom while keeping custom text', () => {
    const upgraded = CampaignProtocolCopy.styleTextsFrom({
      [SceneStyle.Explicit]: Suite.ReplacedStyleDefaults.explicit,
      [SceneStyle.Combat]: Suite.CustomExplicitStyleText,
    });
    assert.equal(upgraded[SceneStyle.Explicit], SceneStyle.Defaults[SceneStyle.Explicit]);
    assert.equal(upgraded[SceneStyle.Combat], Suite.CustomExplicitStyleText);

    const preservedCustom = CampaignProtocolCopy.styleTextsFrom({
      [SceneStyle.Explicit]: Suite.CustomExplicitStyleText,
    });
    assert.equal(preservedCustom[SceneStyle.Explicit], Suite.CustomExplicitStyleText);
  });

  it('keeps D2 and N12 free of forced counter-offer or escalate wording', () => {
    for (const [ruleId, forbiddenPhrase] of Object.entries(Suite.ForbiddenRulePhrases)) {
      const ruleText = shippedRule(ruleId).text.toLowerCase();
      assert.equal(ruleText.includes(forbiddenPhrase), false, `${ruleId} included ${forbiddenPhrase}`);
    }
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

  it('ships explicit craft rules X2 and X3 at positions 58 and 59 under Explicit without forbidden style patterns', () => {
    const explicitCraftSuite = Object.freeze({
      ExplicitRuleIds: Object.freeze(['X1', 'X2', 'X3']),
      X2Id: 'X2',
      X2Title: 'Stay in the moment',
      X2Position: 58,
      X3Id: 'X3',
      X3Title: 'Playful, distinct voices',
      X3Position: 59,
      Stages: Object.freeze([RuleStage.Narrator, RuleStage.Character]),
    });
    const defaults = new RuleDefaults().list();
    const x2Rule = shippedRule(explicitCraftSuite.X2Id);
    const x3Rule = shippedRule(explicitCraftSuite.X3Id);

    assert.equal(x2Rule.title, explicitCraftSuite.X2Title);
    assert.equal(x2Rule.position, explicitCraftSuite.X2Position);
    assert.deepEqual(x2Rule.stages, explicitCraftSuite.Stages);
    assert.equal(x2Rule.style, SceneStyle.Explicit);
    assert.equal(x2Rule.enabled, true);
    assert.equal(x2Rule.text, Suite.Texts.X2);

    assert.equal(x3Rule.title, explicitCraftSuite.X3Title);
    assert.equal(x3Rule.position, explicitCraftSuite.X3Position);
    assert.deepEqual(x3Rule.stages, explicitCraftSuite.Stages);
    assert.equal(x3Rule.style, SceneStyle.Explicit);
    assert.equal(x3Rule.enabled, true);
    assert.equal(x3Rule.text, Suite.Texts.X3);

    for (const rule of [x2Rule, x3Rule]) {
      for (const pattern of Suite.ForbiddenStylePatterns) {
        assert.equal(pattern.test(rule.text), false, `${rule.ruleId} matched ${String(pattern)}`);
      }
    }

    const explicitGroup = RuleGroups.group(defaults).find((group) => group.key === SceneStyle.Explicit);
    assert.ok(explicitGroup);
    assert.deepEqual(
      explicitGroup.rules.map((rule) => rule.ruleId),
      explicitCraftSuite.ExplicitRuleIds,
    );
  });

  it('looks up rules via byId and identifies current and legacy stock rule and style texts', () => {
    const lookupSuite = Object.freeze({
      UnknownId: 'ZZ99',
      ProtoKey: 'toString',
      CustomText: 'Operator-authored custom wording.',
      LegacyD2Index: 0,
      LegacyBanterIndex: 0,
      LegacyTensionIndex: 1,
    });
    const defaults = new RuleDefaults();
    const plotRule = defaults.byId(Suite.RuleIds.Plot);
    assert.ok(plotRule);
    assert.equal(plotRule.ruleId, Suite.RuleIds.Plot);
    assert.equal(plotRule.text, Suite.Texts.D7);
    assert.equal(plotRule.textCustomized, false);
    assert.equal(defaults.byId(lookupSuite.UnknownId), null);
    assert.equal(defaults.byId(lookupSuite.ProtoKey), null);
    assert.equal(defaults.byId(Suite.Bad.NotAString), null);

    assert.equal(defaults.isStockDefaultText(Suite.RuleIds.Plot, Suite.Texts.D7), true);
    assert.equal(
      defaults.isStockDefaultText(
        Suite.RuleIds.BuildOnPlayer,
        RuleDefaults.LegacyRuleTexts[Suite.RuleIds.BuildOnPlayer][lookupSuite.LegacyD2Index],
      ),
      true,
    );
    assert.equal(defaults.isStockDefaultText(Suite.RuleIds.Plot, lookupSuite.CustomText), false);
    assert.equal(defaults.isStockDefaultText(lookupSuite.UnknownId, lookupSuite.CustomText), false);
    assert.equal(defaults.isStockDefaultText(lookupSuite.ProtoKey, lookupSuite.CustomText), false);
    assert.equal(defaults.isStockDefaultText(Suite.RuleIds.Plot, Suite.Bad.NotAString), false);

    assert.equal(SceneStyle.isStockDefaultText(SceneStyle.Banter, SceneStyle.Defaults[SceneStyle.Banter]), true);
    assert.equal(
      SceneStyle.isStockDefaultText(
        SceneStyle.Banter,
        SceneStyle.LegacyDefaults[SceneStyle.Banter][lookupSuite.LegacyBanterIndex],
      ),
      true,
    );
    assert.equal(
      SceneStyle.isStockDefaultText(
        SceneStyle.Tension,
        SceneStyle.LegacyDefaults[SceneStyle.Tension][lookupSuite.LegacyTensionIndex],
      ),
      true,
    );
    assert.equal(SceneStyle.isStockDefaultText(SceneStyle.Banter, lookupSuite.CustomText), false);
    assert.equal(SceneStyle.isStockDefaultText(SceneStyle.Banter, Suite.Bad.EmptyString), false);
    assert.equal(SceneStyle.isStockDefaultText(SceneStyle.None, lookupSuite.CustomText), false);
    assert.equal(SceneStyle.isStockDefaultText(lookupSuite.ProtoKey, lookupSuite.CustomText), false);
    assert.equal(SceneStyle.isStockDefaultText(Suite.Bad.NotAString, lookupSuite.CustomText), false);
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
      name: 'missing enabled key',
      content: { timeRollOdds: Suite.Valid.TimeRollOdds, rules: [withoutKey(validEntry(), Suite.EnabledKey)] },
      errorClass: RangeError,
    },
    {
      name: 'non-boolean enabled string',
      content: { timeRollOdds: Suite.Valid.TimeRollOdds, rules: [validEntry({ enabled: Suite.Bad.EnabledString })] },
      errorClass: TypeError,
    },
    {
      name: 'non-boolean enabled number',
      content: { timeRollOdds: Suite.Valid.TimeRollOdds, rules: [validEntry({ enabled: Suite.Bad.EnabledNumber })] },
      errorClass: TypeError,
    },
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

  it('a valid temp file loads including style none rules', () => {
    const rulesPath = writeRulesFile({
      timeRollOdds: Suite.Valid.TimeRollOdds,
      rules: [
        validEntry(),
        validEntry({ id: Suite.Valid.OtherId, stages: [Suite.Valid.OtherStage], style: SceneStyle.None }),
      ],
    });

    const defaults = new RuleDefaults({ rulesPath });

    assert.deepEqual(
      defaults.list().map((rule) => rule.ruleId),
      [Suite.Valid.Id, Suite.Valid.OtherId],
    );
    assert.equal(defaults.list()[Suite.SingleStageCount].style, SceneStyle.None);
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
    assert.throws(() => new CampaignRule(validFields({ textCustomized: Suite.Bad.NotABoolean })), TypeError);
    assert.throws(() => new CampaignRule(validFields({ position: Suite.Bad.NotAnInteger })), TypeError);
  });

  it('tracks optional textCustomized flag defaulting to false', () => {
    const defaultRule = new CampaignRule(validFields());
    const customRule = new CampaignRule(validFields({ textCustomized: true }));

    assert.equal(defaultRule.textCustomized, false);
    assert.equal(customRule.textCustomized, true);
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
    NarratorCharacterLabel: 'Narrator, Character',
    TensionLabel: 'Tension',
    NormalLabel: 'Normal',
    ExpectedKeys: Object.freeze([
      RuleStage.Director,
      RuleStage.Narrator,
      RuleStage.Character,
      Suite.AllStagesKey,
      Suite.NarratorCharacterKey,
      SceneStyle.Tension,
      SceneStyle.Emotional,
      SceneStyle.Banter,
      SceneStyle.Combat,
      SceneStyle.Travel,
      SceneStyle.Investigation,
      SceneStyle.Explicit,
      SceneStyle.None,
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

  it('groups the shipped defaults with core stage groups ahead of style groups', () => {
    const defaults = new RuleDefaults().list();

    const groups = RuleGroups.group(defaults);

    assert.deepEqual(
      groups.map((group) => group.key),
      GroupSuite.ExpectedKeys,
    );
    assert.equal(groups[GroupSuite.FirstGroupIndex].label, Suite.StageLabels.director);
    const allStages = groups.find((group) => group.key === Suite.AllStagesKey);
    assert.equal(allStages.label, GroupSuite.AllStagesLabel);
    const narratorCharacter = groups.find((group) => group.key === Suite.NarratorCharacterKey);
    assert.equal(narratorCharacter.label, GroupSuite.NarratorCharacterLabel);
    const tension = groups.find((group) => group.key === SceneStyle.Tension);
    assert.equal(tension.label, GroupSuite.TensionLabel);
    const normalGroup = groups.find((group) => group.key === SceneStyle.None);
    assert.equal(normalGroup.label, GroupSuite.NormalLabel);
    const groupedRules = groups.flatMap((group) => group.rules);
    assert.equal(groupedRules.length, defaults.length);
    assert.deepEqual(
      new Set(groupedRules.map((rule) => rule.ruleId)),
      new Set(defaults.map((rule) => rule.ruleId)),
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
