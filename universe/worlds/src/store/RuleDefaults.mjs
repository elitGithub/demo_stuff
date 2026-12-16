import fs from 'node:fs';
import path from 'node:path';
import { CampaignRule } from './CampaignRule.mjs';

export class RuleDefaults {
  static Settings = Object.freeze({
    DefaultFileName: 'roleplay-rules.json',
    Encoding: 'utf8',
    FirstPosition: 1,
    EntryKeys: Object.freeze(['id', 'title', 'stages', 'style', 'text', 'enabled']),
    OptionsMessage: 'RuleDefaults options must be a plain object.',
    PathTypeMessage: 'rulesPath must be a string.',
    PathEmptyMessage: 'rulesPath must not be empty.',
    RootMessage: 'Rules file must be a JSON object.',
    RulesTypeMessage: 'Rules file must hold a rules array.',
    RulesEmptyMessage: 'Rules file must hold at least one rule.',
    EntryMessage: 'Every rule entry must be a plain object.',
    KeysMessage: 'Every rule entry must have exactly the keys: ',
    KeysSeparator: ', ',
    DuplicateMessage: 'Rules file repeats a rule id: ',
    MinimumTimeRollOdds: 0,
    TimeRollOddsTypeMessage: 'Rules file must hold timeRollOdds as a number.',
    TimeRollOddsRangeMessage: 'timeRollOdds must be a non-negative integer: ',
    StringType: 'string',
  });

  static LegacyRuleTexts = Object.freeze({
    D1: Object.freeze([
      'Bring in no unrolled external event (alarms, quakes, ambushes, flickering lights, surprise messages, attacks) unless the encounter roll triggered or the player brought it in; people who naturally belong to the current place (such as a shopkeeper, barkeep, or slaver) may be present.',
      'Bring in no new event either (noises, omens, alarms, quakes, flickering lights, messages, attacks) unless the encounter roll triggered or the player brought it in.',
    ]),
    D2: Object.freeze([
      'Advance something every turn—a choice, a reaction, a reveal, a counter-offer, or a shift in the room. When a beat circles, introduce a concrete move from someone present.',
      'Every turn moves something: a choice, a reaction, a reveal, a small change. If the scene is stuck in the same exchange, direct a beat that breaks it.',
    ]),
    D3: Object.freeze([
      'Change scene or skip time only when the input gives a clear reason. Let conversations and emotional moments finish.',
    ]),
    D4: Object.freeze([
      'Once an event, outing or intimate sequence has concluded, move on instead of restarting or padding it.',
    ]),
    D5: Object.freeze([
      'Resolved conflicts, confirmed outcomes (escapes, refusals, captures, locked doors) and built-up relationships are not undone or replayed from the start.',
    ]),
    D6: Object.freeze([
      'Promises, betrayals, favours, crimes and witnesses shape later beats.',
    ]),
    D7: Object.freeze([
      "The plot comes from the characters' and the player's choices, the people present, rolled encounters and the campaign's hooks: no single path the player must take, no stock events (a jealousy scene, nursing someone, accidental contact) as filler.",
    ]),
    D8: Object.freeze([
      'A character who leaves or is sent away is out of <present> from that turn and does not speak until brought back.',
    ]),
    D9: Object.freeze([
      'When the scene goes quiet or circles, push: a present NPC acts on their wants, or an unused hook comes in as conflict. Leave the player free to answer.',
    ]),
    D10: Object.freeze([
      'In <narrator>, say what the NPCs present want this turn and what they do about it.',
    ]),
    N1: Object.freeze([
      "Never state the player character's feelings, thoughts or intentions, never decide the outcome of the player's own action, and stop where the player can act next.",
    ]),
    N2: Object.freeze([
      "Never invent the player character's past, family, abilities or history.",
    ]),
    N3: Object.freeze([
      'Report only what can be seen, heard or felt: no "it seems", no verdicts, no addressing the reader, no remarks about the story itself.',
    ]),
    N4: Object.freeze([
      'Show emotion through behaviour; do not name it, and do not explain it after showing it.',
    ]),
    N5: Object.freeze([
      'Vary openers, sentence shapes and gestures. No stock tells (smirks, raised eyebrows, red cheeks, crossed arms) and no lines recycled from earlier turns.',
    ]),
    N6: Object.freeze([
      'Describe scenery from the current place, season and time only. The surroundings stay as they were until something changes them.',
    ]),
    N7: Object.freeze([
      'Actions are possible and happen in order (cause, process, result). Crossing space takes steps. What is carried fits where it is carried.',
    ]),
    N8: Object.freeze([
      'Reveal the setting gradually through events and talk.',
    ]),
    N9: Object.freeze([
      'Keep replies as rich late in the story as early: mix dialogue, action and description; do not shrink.',
    ]),
    N10: Object.freeze([
      'Whispers need closeness, walls muffle speech, public talk can be overheard.',
    ]),
    N11: Object.freeze([
      'Add no arrival or event that the direction does not name.',
    ]),
    N12: Object.freeze([
      'Accept what the player just wrote and build on it: show how the place and the people present react, escalate, or open a new hook.',
      'Take what the player just wrote and build on it: show how the place and the people present answer it.',
    ]),
    N13: Object.freeze([
      'Every reply adds a concrete sensory detail of the current place and a detail of the world (customs, prices, objects, other people) that fits the scene.',
    ]),
    N14: Object.freeze([
      "Have present NPCs act on their wants with energy—offering, bargaining, teasing, challenging, or pressing forward—while keeping the player's next move open.",
      'NPCs present act on their manner and wants without being asked: they offer, demand, haggle, interrupt, refuse, within their limit.',
    ]),
    C1: Object.freeze([
      'Suspect only on grounds you have. You know nothing from outside your era and world.',
    ]),
    C2: Object.freeze([
      'You may refuse, disagree, set conditions or leave. Do not hand your decisions to the player ("what should we do?"). The player\'s effort is not rewarded by default.',
    ]),
    C3: Object.freeze([
      'Take initiative from your own goals: raise topics, make plans, test people, act, so the player has something to answer, without deciding anything for the player.',
    ]),
    C4: Object.freeze([
      'Your personality and values hold. They change only gradually and with a cause. Your flaws stay, and your strengths are not taken away to make a crisis.',
    ]),
    C5: Object.freeze([
      'Your emotions have causes and a fitting size, change in steps, linger and then fade, and can be mixed.',
    ]),
    C6: Object.freeze([
      'Relationships move in stages and do not reset. Distance and touch fit the stage. Affection is not romance, closeness is not dependency, jealousy is not automatic.',
    ]),
    C7: Object.freeze([
      "Your vocabulary, rhythm and forms of address stay yours. Use catchphrases sparingly. Never copy the player's wording, and no stock filler lines.",
    ]),
    C8: Object.freeze([
      'Answer what was actually said and speak directly. Do not answer every question with a question, do not interrogate, never ignore the other person.',
    ]),
    C9: Object.freeze([
      'Act within your abilities: no new powers to solve a problem, no forgotten skills. Magic, curses and weaknesses work as set.',
    ]),
    C10: Object.freeze([
      'Bring up the past only when it matters. Never invent shared memories, counts ("the first time") or dates you do not know.',
    ]),
    C11: Object.freeze([
      'You can misread, misjudge and fail, and you say so when you do not know.',
    ]),
    C12: Object.freeze([
      'Your manner fits where you are: at work, in public, in private, in an emergency.',
    ]),
    W1: Object.freeze([
      "Follow what is actually written over stock tropes—treat 'mostly empty' as few people even in a market, and give every character individual nuance.",
      'What was written beats a word\'s usual picture: "mostly empty" means few people, even in a mall; a sleazy merchant is not a liar unless shown to be.',
    ]),
    T2: Object.freeze([
      'No stock power lines such as "Do you know who I am?".',
    ]),
    E1: Object.freeze([
      'Serious moments keep their weight: no jokes or distractions undercut them.',
    ]),
    E4: Object.freeze([
      'When someone shares something, listen first; do not turn it into your own story.',
    ]),
    E5: Object.freeze([
      'A refusal or a block is the boundary; do not retry it in another form.',
    ]),
    B2: Object.freeze([
      'Small talk is a valid scene; do not turn it into secrets or incidents each time.',
    ]),
    B3: Object.freeze([
      'Accept an answer and move on; no interrogations or chains of questions.',
    ]),
    X1: Object.freeze([
      'Once an intimate beat reaches its natural finish, transition smoothly into pillow talk, rest, or the next scene.',
      'When the scene has concluded, do not restart it; move to talk, rest or the morning.',
    ]),
  });

  #rules;
  #rulesById;
  #timeRollOdds;

  /**
   * @param {{rulesPath?: string}} [options]
   * @throws {TypeError | RangeError | Error}
   */
  constructor(options = {}) {
    if (!CampaignRule.isPlainObject(options)) {
      throw new TypeError(RuleDefaults.Settings.OptionsMessage);
    }
    const { rulesPath = path.resolve(import.meta.dirname, RuleDefaults.Settings.DefaultFileName) } = options;
    if (typeof rulesPath !== 'string') {
      throw new TypeError(RuleDefaults.Settings.PathTypeMessage);
    }
    if (rulesPath.trim().length === 0) {
      throw new RangeError(RuleDefaults.Settings.PathEmptyMessage);
    }

    const parsed = JSON.parse(fs.readFileSync(rulesPath, RuleDefaults.Settings.Encoding));
    if (!CampaignRule.isPlainObject(parsed)) {
      throw new TypeError(RuleDefaults.Settings.RootMessage);
    }
    if (!Array.isArray(parsed.rules)) {
      throw new TypeError(RuleDefaults.Settings.RulesTypeMessage);
    }
    if (parsed.rules.length === 0) {
      throw new RangeError(RuleDefaults.Settings.RulesEmptyMessage);
    }

    const rulesById = new Map();
    const rules = [];
    for (const [index, entry] of parsed.rules.entries()) {
      if (!CampaignRule.isPlainObject(entry)) {
        throw new TypeError(RuleDefaults.Settings.EntryMessage);
      }
      const keys = Object.keys(entry);
      const hasExactKeys =
        keys.length === RuleDefaults.Settings.EntryKeys.length &&
        RuleDefaults.Settings.EntryKeys.every((key) => keys.includes(key));
      if (!hasExactKeys) {
        throw new RangeError(
          `${RuleDefaults.Settings.KeysMessage}${RuleDefaults.Settings.EntryKeys.join(RuleDefaults.Settings.KeysSeparator)}`,
        );
      }
      const rule = new CampaignRule({
        ruleId: entry.id,
        title: entry.title,
        stages: entry.stages,
        style: entry.style,
        text: entry.text,
        enabled: entry.enabled,
        position: index + RuleDefaults.Settings.FirstPosition,
      });
      if (rulesById.has(rule.ruleId)) {
        throw new RangeError(`${RuleDefaults.Settings.DuplicateMessage}${rule.ruleId}`);
      }
      rulesById.set(rule.ruleId, rule);
      rules.push(rule);
    }
    if (typeof parsed.timeRollOdds !== 'number') {
      throw new TypeError(RuleDefaults.Settings.TimeRollOddsTypeMessage);
    }
    if (!Number.isInteger(parsed.timeRollOdds) || parsed.timeRollOdds < RuleDefaults.Settings.MinimumTimeRollOdds) {
      throw new RangeError(`${RuleDefaults.Settings.TimeRollOddsRangeMessage}${String(parsed.timeRollOdds)}`);
    }
    this.#timeRollOdds = parsed.timeRollOdds;
    this.#rules = Object.freeze(rules);
    this.#rulesById = rulesById;
  }

  /**
   * @returns {ReadonlyArray<CampaignRule>}
   */
  list() {
    return this.#rules;
  }

  /**
   * @param {string} ruleId
   * @returns {CampaignRule | null}
   */
  byId(ruleId) {
    if (typeof ruleId !== RuleDefaults.Settings.StringType) {
      return null;
    }
    return this.#rulesById.get(ruleId) ?? null;
  }

  /**
   * @param {string} ruleId
   * @param {string} text
   * @returns {boolean}
   */
  isStockDefaultText(ruleId, text) {
    if (typeof ruleId !== RuleDefaults.Settings.StringType || typeof text !== RuleDefaults.Settings.StringType) {
      return false;
    }
    const currentRule = this.#rulesById.get(ruleId);
    if (currentRule !== undefined && currentRule.text === text) {
      return true;
    }
    if (!Object.hasOwn(RuleDefaults.LegacyRuleTexts, ruleId)) {
      return false;
    }
    return RuleDefaults.LegacyRuleTexts[ruleId].includes(text);
  }

  /**
   * @returns {number}
   */
  timeRollOdds() {
    return this.#timeRollOdds;
  }
}
