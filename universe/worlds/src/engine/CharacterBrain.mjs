import { CardEntryRules } from '../store/CardEntryRules.mjs';
import { CharacterCard } from '../store/CharacterCard.mjs';
import { SpendStage } from '../store/enums/SpendStage.mjs';
import { ArgumentCheck } from './ArgumentCheck.mjs';
import { CampaignLines } from './CampaignLines.mjs';
import { Clock } from './Clock.mjs';
import { PlayerOverrules } from './PlayerOverrules.mjs';
import { ReplyStream } from './ReplyStream.mjs';
import { RuleLines } from './RuleLines.mjs';
import { TagBlock } from './TagBlock.mjs';
import { TagReader } from './TagReader.mjs';
import { ToneBlock } from './ToneBlock.mjs';

export class CharacterBrain {
  static Settings = Object.freeze({
    Tag: Object.freeze({
      Thoughts: 'thoughts',
      Reply: 'reply',
      Next: 'next',
      Campaign: 'campaign',
      Identity: 'identity',
      Lorebook: 'lorebook',
      VoiceExamples: 'voice_examples',
      Rules: 'rules',
      CampaignRules: RuleLines.Settings.BlockTag,
      PlayerOverrules: PlayerOverrules.Settings.BlockTag,
      StoryState: 'story_state',
      History: 'history',
      ThisTurn: 'this_turn',
      Portrayal: 'portrayal',
      Clock: Clock.Settings.BlockTag,
      ToneAndStyle: ToneBlock.Settings.BlockTag,
      PlayerNote: 'player_note',
      Direction: 'direction',
    }),
    Attr: Object.freeze({
      Reacting: 'reacting',
      Length: 'length',
    }),
    Label: Object.freeze({
      Personality: 'Personality',
      Traits: 'Traits',
      Habits: 'Habits',
      Behaviour: 'Behaviour',
      Likes: 'Likes',
      Dislikes: 'Dislikes',
      Sexuality: 'Sexuality',
      Kinks: 'Kinks',
      SpeakingStyle: 'Speaking style',
      Quirks: 'Quirks',
      RoleInStory: 'Role in the story',
    }),
    NextNone: 'none',
    EntriesNotArrayMessage: 'entries must be an array.',
    LorebookRule: 'Your lorebook is what you have come to feel, believe and want. Let it colour what you say and do; do not recite it.',
    RoleSystem: 'system',
    RoleUser: 'user',
    LineSeparator: '\n',
    SectionSeparator: '\n\n',
    PipeSeparator: ' | ',
    ColonSeparator: ': ',
    EmptyText: '',
    UnclosedThoughtsPattern: /<thoughts(?=\s|\/|>|$)/i,
    UnclosedReplyPattern: /<reply(?=\s|\/|>|$)/i,
    UnclosedNextPattern: /<next(?=\s|\/|>|$)/i,
  });

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  static #isPlainObject(value) {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
      return false;
    }
    const prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  }

  /**
   * @param {ReadonlyArray<readonly [string, string]>} pairs
   * @returns {string | null}
   */
  static formatIdentityLine(pairs) {
    const settings = CharacterBrain.Settings;
    const parts = [];
    for (const [label, value] of pairs) {
      if (value.length > 0) {
        parts.push(`${label}${settings.ColonSeparator}${value}`);
      }
    }
    return parts.length > 0 ? parts.join(settings.PipeSeparator) : null;
  }

  /**
   * @param {CharacterCard} card
   * @returns {ReadonlyArray<readonly [string, string]>}
   */
  static sexualPreferencePairs(card) {
    const settings = CharacterBrain.Settings;
    return [
      [settings.Label.Kinks, CharacterCard.requestValue(card.sexualityKinks).trim()],
      [settings.Label.Likes, CharacterCard.requestValue(card.sexualityLikes).trim()],
      [settings.Label.Dislikes, CharacterCard.requestValue(card.sexualityDislikes).trim()],
    ];
  }

  /**
   * @param {string} text
   * @param {ReadonlyArray<RegExp>} patterns
   * @returns {string}
   */
  static #stripAtEarliestMatch(text, patterns) {
    let earliestIndex = -1;
    for (const pattern of patterns) {
      const match = pattern.exec(text);
      if (match !== null && (earliestIndex === -1 || match.index < earliestIndex)) {
        earliestIndex = match.index;
      }
    }
    return earliestIndex === -1 ? text : text.slice(0, earliestIndex);
  }

  /**
   * @param {CharacterCard} card
   * @returns {string | null}
   */
  static identityBlock(card) {
    const settings = CharacterBrain.Settings;
    const identityLines = [];
    const personalityValue = CharacterCard.requestValue(card.personalitySummary).trim();
    if (personalityValue.length > 0) {
      identityLines.push(`${settings.Label.Personality}${settings.ColonSeparator}${personalityValue}`);
    }
    const temperamentLine = CharacterBrain.formatIdentityLine([
      [settings.Label.Traits, CharacterCard.requestValue(card.traits).trim()],
      [settings.Label.Habits, CharacterCard.requestValue(card.habits).trim()],
      [settings.Label.Behaviour, CharacterCard.requestValue(card.behavior).trim()],
    ]);
    if (temperamentLine !== null) {
      identityLines.push(temperamentLine);
    }
    const preferenceLine = CharacterBrain.formatIdentityLine([
      [settings.Label.Likes, CharacterCard.requestValue(card.likes).trim()],
      [settings.Label.Dislikes, CharacterCard.requestValue(card.dislikes).trim()],
    ]);
    if (preferenceLine !== null) {
      identityLines.push(preferenceLine);
    }
    const intimacyLine = CharacterBrain.formatIdentityLine([
      [settings.Label.Sexuality, CharacterCard.requestValue(card.sexualityOrientation).trim()],
      ...CharacterBrain.sexualPreferencePairs(card),
    ]);
    if (intimacyLine !== null) {
      identityLines.push(intimacyLine);
    }
    const voiceLine = CharacterBrain.formatIdentityLine([
      [settings.Label.SpeakingStyle, CharacterCard.requestValue(card.speakingStyle).trim()],
      [settings.Label.Quirks, CharacterCard.requestValue(card.speakingQuirks).trim()],
    ]);
    if (voiceLine !== null) {
      identityLines.push(voiceLine);
    }
    const scenarioValue = CharacterCard.requestValue(card.scenario).trim();
    if (scenarioValue.length > 0) {
      identityLines.push(`${settings.Label.RoleInStory}${settings.ColonSeparator}${scenarioValue}`);
    }
    return identityLines.length > 0 ? TagBlock.wrap(settings.Tag.Identity, identityLines) : null;
  }

  /**
   * @param {{campaign: {id?: string, premise?: string, styleNotes?: string}, character: {name: string}, card: CharacterCard | Record<string, unknown>, entries?: ReadonlyArray<object>, playerName?: string | null, storyState?: string, history?: string, thisTurn?: string, styleText?: string, clockLine?: string, ruleLines?: ReadonlyArray<string>, styleRuleLines?: ReadonlyArray<string>, overruleLines?: ReadonlyArray<string>, playerNote?: string, direction: {reacting: string, length: string, beatGoal: string}}} [options]
   * @returns {readonly [Readonly<{role: string, content: string}>, Readonly<{role: string, content: string}>]}
   * @throws {TypeError | RangeError}
   */
  static buildMessages(options = {}) {
    if (!CharacterBrain.#isPlainObject(options)) {
      throw new TypeError('CharacterBrain options must be a plain object.');
    }

    const settings = CharacterBrain.Settings;
    const {
      campaign,
      character,
      card,
      entries = [],
      playerName = null,
      storyState = settings.EmptyText,
      history = settings.EmptyText,
      thisTurn = settings.EmptyText,
      styleText = settings.EmptyText,
      clockLine = settings.EmptyText,
      ruleLines = TagBlock.Settings.NoLines,
      styleRuleLines = TagBlock.Settings.NoLines,
      overruleLines = TagBlock.Settings.NoLines,
      playerNote = settings.EmptyText,
      direction,
    } = options;

    if (!Array.isArray(entries)) {
      throw new TypeError(settings.EntriesNotArrayMessage);
    }
    RuleLines.requireLines(ruleLines);
    RuleLines.requireLines(styleRuleLines);
    RuleLines.requireLines(overruleLines);
    if (campaign === null || typeof campaign !== 'object' || Array.isArray(campaign)) {
      throw new TypeError('campaign must be an object.');
    }
    if (campaign.premise !== undefined) {
      ArgumentCheck.requireString(campaign.premise, 'campaign.premise');
    }
    if (campaign.styleNotes !== undefined) {
      ArgumentCheck.requireString(campaign.styleNotes, 'campaign.styleNotes');
    }

    if (character === null || typeof character !== 'object' || Array.isArray(character)) {
      throw new TypeError('character must be an object.');
    }
    const characterName = ArgumentCheck.requireNonEmptyString(character.name, 'character.name');

    const parsedCard = CharacterCard.fromObject(card);

    if (playerName !== null && typeof playerName !== 'string') {
      throw new TypeError('playerName must be null or a string.');
    }
    const trimmedStoryState = ArgumentCheck.requireString(storyState, 'storyState').trim();
    const trimmedHistory = ArgumentCheck.requireString(history, 'history').trim();
    const trimmedThisTurn = ArgumentCheck.requireString(thisTurn, 'thisTurn').trim();
    const trimmedStyleText = ArgumentCheck.requireString(styleText, 'styleText').trim();
    const trimmedClockLine = ArgumentCheck.requireString(clockLine, Clock.Settings.LineField).trim();
    const trimmedPlayerNote = ArgumentCheck.requireString(playerNote, 'playerNote').trim();

    if (!CharacterBrain.#isPlainObject(direction)) {
      throw new TypeError('direction must be a plain object.');
    }
    const trimmedReacting = ArgumentCheck.requireNonEmptyString(direction.reacting, 'direction.reacting');
    const trimmedLength = ArgumentCheck.requireNonEmptyString(direction.length, 'direction.length');
    const trimmedBeatGoal = ArgumentCheck.requireString(direction.beatGoal, 'direction.beatGoal').trim();

    const systemSections = [
      [
        `You are ${characterName} in an ongoing adult fiction roleplay. You write only ${characterName}'s own reply.`,
        RuleLines.Settings.AuthorityLine,
      ].join(settings.LineSeparator),
    ];

    systemSections.push(...TagBlock.wrapIfAny(settings.Tag.Campaign, CampaignLines.premise(campaign)));

    const identityBlock = CharacterBrain.identityBlock(parsedCard);
    if (identityBlock !== null) {
      systemSections.push(identityBlock);
    }

    const lorebookLines = CardEntryRules.requestLines(entries);
    systemSections.push(...TagBlock.wrapIfAny(settings.Tag.Lorebook, lorebookLines));

    const voiceExamples = parsedCard.speechExamples
      .map((example) => example.trim())
      .filter((example) => example.length > 0);
    if (voiceExamples.length > 0) {
      systemSections.push(TagBlock.wrap(settings.Tag.VoiceExamples, voiceExamples));
    }

    const trimmedPlayerName = playerName === null ? settings.EmptyText : playerName.trim();
    const boundaryLine = trimmedPlayerName.length > 0
      ? `Never speak, act or decide for ${trimmedPlayerName} or for anyone else.`
      : 'Never speak, act or decide for anyone else.';
    const nextShapeLine = trimmedPlayerName.length > 0
      ? `<${settings.Tag.Next}>the name of who should answer you, or ${trimmedPlayerName}, or ${settings.NextNone}</${settings.Tag.Next}>`
      : `<${settings.Tag.Next}>the name of who should answer you, or ${settings.NextNone}</${settings.Tag.Next}>`;
    const rulesLines = [
      `Write speech in "quotes" and ${characterName}'s actions in third person between *asterisks*, together in one reply.`,
      'Never write first-person narration of your own actions.',
      boundaryLine,
      'Know only what is in your story state and what you witnessed.',
      ...(lorebookLines.length > 0 ? [settings.LorebookRule] : []),
      `Start directly with <${settings.Tag.Thoughts}>. Write nothing before <${settings.Tag.Thoughts}> or after </${settings.Tag.Next}>. Answer in exactly this shape:`,
      `<${settings.Tag.Thoughts}>what ${characterName} privately thinks and feels now</${settings.Tag.Thoughts}>`,
      `<${settings.Tag.Reply}>the visible reply</${settings.Tag.Reply}>`,
      nextShapeLine,
    ];
    systemSections.push(...TagBlock.wrapIfAny(settings.Tag.CampaignRules, ruleLines));
    systemSections.push(...TagBlock.wrapIfAny(settings.Tag.PlayerOverrules, overruleLines));
    systemSections.push(TagBlock.wrap(settings.Tag.Rules, rulesLines));

    const userSections = [];
    if (trimmedStoryState.length > 0) {
      userSections.push(TagBlock.wrapIfNeeded(settings.Tag.StoryState, trimmedStoryState));
    }
    userSections.push(...TagBlock.wrapTextIfAny(settings.Tag.History, trimmedHistory));
    userSections.push(...TagBlock.wrapTextIfAny(settings.Tag.ThisTurn, trimmedThisTurn));
    const portrayalValue = CharacterCard.requestValue(parsedCard.characterNote).trim();
    userSections.push(...TagBlock.wrapTextIfAny(settings.Tag.Portrayal, portrayalValue));
    userSections.push(...TagBlock.wrapTextIfAny(settings.Tag.Clock, trimmedClockLine));
    userSections.push(...TagBlock.wrapIfAny(
      settings.Tag.ToneAndStyle,
      ToneBlock.lines({ styleNotes: campaign.styleNotes, styleText: trimmedStyleText, styleRuleLines }),
    ));
    userSections.push(...TagBlock.wrapTextIfAny(settings.Tag.PlayerNote, trimmedPlayerNote));
    userSections.push(
      `<${settings.Tag.Direction} ${settings.Attr.Reacting}="${trimmedReacting}" ${settings.Attr.Length}="${trimmedLength}">${trimmedBeatGoal}</${settings.Tag.Direction}>`,
    );

    return Object.freeze([
      Object.freeze({ role: settings.RoleSystem, content: systemSections.join(settings.SectionSeparator) }),
      Object.freeze({ role: settings.RoleUser, content: userSections.join(settings.SectionSeparator) }),
    ]);
  }

  /**
   * @param {{campaign: {id: string, premise?: string, styleNotes?: string}, character: {name: string}, card: CharacterCard | Record<string, unknown>, entries?: readonly object[], playerName?: string | null, storyState?: string, history?: string, thisTurn?: string, styleText?: string, clockLine?: string, ruleLines?: readonly string[], styleRuleLines?: readonly string[], overruleLines?: readonly string[], playerNote?: string, direction: {reacting: string, length: string, beatGoal: string}, model: string, temperature?: number | null, minP?: number | null, replyReserve: number, client: {stream: (requestOptions: object) => Promise<{text?: string, truncated?: boolean, spendId?: string | null}>}, signal?: AbortSignal | null, onDelta?: ((delta: string) => void | Promise<void>) | null}} [options]
   * @returns {Promise<Readonly<{reply: string, thoughts: string, next: string | null, truncated: boolean, spendId: string | null}>>}
   * @throws {TypeError | RangeError | Error}
   */
  static async reply(options = {}) {
    if (!CharacterBrain.#isPlainObject(options)) {
      throw new TypeError('CharacterBrain options must be a plain object.');
    }

    const settings = CharacterBrain.Settings;
    const {
      campaign,
      character,
      card,
      entries = [],
      playerName = null,
      storyState = settings.EmptyText,
      history = settings.EmptyText,
      thisTurn = settings.EmptyText,
      styleText = settings.EmptyText,
      clockLine = settings.EmptyText,
      ruleLines = TagBlock.Settings.NoLines,
      styleRuleLines = TagBlock.Settings.NoLines,
      overruleLines = TagBlock.Settings.NoLines,
      playerNote = settings.EmptyText,
      direction,
      model,
      temperature = null,
      minP = null,
      replyReserve,
      client,
      signal = null,
      onDelta = null,
    } = options;

    if (campaign === null || typeof campaign !== 'object' || Array.isArray(campaign)) {
      throw new TypeError('campaign must be an object.');
    }
    const campaignId = ArgumentCheck.requireNonEmptyString(campaign.id, 'campaign.id');
    const messages = CharacterBrain.buildMessages({
      campaign,
      character,
      card,
      entries,
      playerName,
      storyState,
      history,
      thisTurn,
      styleText,
      clockLine,
      ruleLines,
      styleRuleLines,
      overruleLines,
      playerNote,
      direction,
    });

    const { raw, visible: resolvedVisible, truncated, spendId } = await ReplyStream.run({
      model,
      messages,
      temperature,
      minP,
      replyReserve,
      client,
      signal,
      onDelta,
      stage: SpendStage.Mind,
      campaignId,
      splitterOptions: { visibleTag: settings.Tag.Reply, hiddenTags: [settings.Tag.Thoughts, settings.Tag.Next] },
    });

    const thoughts = TagReader.read(raw, settings.Tag.Thoughts)
      .map((tag) => tag.body.trim())
      .filter((body) => body.length > 0)
      .join(settings.SectionSeparator);

    const withoutClosedThoughts = TagReader.outside(raw, [settings.Tag.Thoughts]);
    const hasThoughtsOutsideReply = settings.UnclosedThoughtsPattern.test(
      TagReader.outside(withoutClosedThoughts, [settings.Tag.Reply]),
    );
    const unclosedThoughtsMatch = hasThoughtsOutsideReply
      ? settings.UnclosedThoughtsPattern.exec(withoutClosedThoughts)
      : null;
    const sanitizedForReplyAndNext = unclosedThoughtsMatch === null
      ? withoutClosedThoughts
      : withoutClosedThoughts.slice(0, unclosedThoughtsMatch.index);

    const replyBodies = TagReader.read(sanitizedForReplyAndNext, settings.Tag.Reply)
      .map((tag) => TagReader.outside(tag.body, [settings.Tag.Next]).trim())
      .filter((body) => body.length > 0);
    let reply;
    if (replyBodies.length > 0) {
      reply = replyBodies.join(settings.SectionSeparator);
    } else if (resolvedVisible.trim().length > 0) {
      const cleanedVisible = TagReader.outside(resolvedVisible, [settings.Tag.Thoughts, settings.Tag.Next]);
      reply = CharacterBrain.#stripAtEarliestMatch(cleanedVisible, [
        settings.UnclosedThoughtsPattern,
        settings.UnclosedNextPattern,
      ]).trim();
    } else {
      const outsideText = TagReader.outside(sanitizedForReplyAndNext, [
        settings.Tag.Reply,
        settings.Tag.Next,
      ]);
      reply = CharacterBrain.#stripAtEarliestMatch(outsideText, [
        settings.UnclosedReplyPattern,
        settings.UnclosedNextPattern,
      ]).trim();
    }

    const nextTags = TagReader.read(sanitizedForReplyAndNext, settings.Tag.Next);
    let next = null;
    if (nextTags.length > 0) {
      const candidateNext = nextTags[0].body.trim();
      if (candidateNext.length > 0 && candidateNext.toLowerCase() !== settings.NextNone) {
        next = candidateNext;
      }
    }

    return Object.freeze({
      reply,
      thoughts,
      next,
      truncated,
      spendId,
    });
  }

  static {
    Object.freeze(this);
  }
}
