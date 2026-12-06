import { CampaignType } from '../store/enums/CampaignType.mjs';
import { SpendStage } from '../store/enums/SpendStage.mjs';
import { TurnRole } from '../store/enums/TurnRole.mjs';
import { ArgumentCheck } from './ArgumentCheck.mjs';
import { CampaignLines } from './CampaignLines.mjs';
import { Clock } from './Clock.mjs';
import { HistoryWindow } from './HistoryWindow.mjs';
import { PlayerOverrules } from './PlayerOverrules.mjs';
import { ReplyStream } from './ReplyStream.mjs';
import { RuleLines } from './RuleLines.mjs';
import { SpeakerLabel } from './SpeakerLabel.mjs';
import { TagBlock } from './TagBlock.mjs';
import { TagReader } from './TagReader.mjs';
import { ToneBlock } from './ToneBlock.mjs';

export class Narrator {
  static Settings = Object.freeze({
    Tag: Object.freeze({
      Campaign: 'campaign',
      Rules: 'rules',
      CampaignRules: RuleLines.Settings.BlockTag,
      PlayerOverrules: PlayerOverrules.Settings.BlockTag,
      Player: 'player',
      SceneState: 'scene_state',
      Glossary: 'glossary',
      ActiveEncounters: 'active_encounters',
      StoryState: 'story_state',
      ThisTurn: 'this_turn',
      Clock: Clock.Settings.BlockTag,
      ToneAndStyle: ToneBlock.Settings.BlockTag,
      Direction: 'direction',
      Narration: 'narration',
    }),
    RoleSystem: 'system',
    RoleUser: 'user',
    RoleAssistant: TurnRole.Assistant,
    OpeningLeadIn: HistoryWindow.Settings.OpeningLeadIn,
    EmptyHistoryMessages: Object.freeze([]),
    EmptyCastNames: Object.freeze([]),
    LineSeparator: '\n',
    SectionSeparator: '\n\n',
    EmptyText: '',
    DefaultPlayerLabel: 'the player character',
    PlayerNameTypeError: 'playerName must be null or a string.',
    CastNamesTypeError: 'castNames must be an array of strings.',
    CastNameSeparator: ', ',
    UnclosedNarrationPattern: /<narration(?=\s|\/|>|$)/i,
  });

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  static #isPlainObject(value) {
    return (
      value !== null &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null)
    );
  }

  /**
   * @param {{campaign: {id?: string, premise?: string, styleNotes?: string}, campaignType?: string, playerName?: string | null, playerSummary?: string, sceneStateText?: string, glossaryText?: string, activeEncountersText?: string, storyState?: string, historyMessages?: readonly Readonly<{role: string, content: string}>[], thisTurn?: string, styleText?: string, clockLine?: string, direction?: string, forcedRelation?: string, ruleLines?: readonly string[], styleRuleLines?: readonly string[], overruleLines?: readonly string[], castNames?: readonly string[]}} [options]
   * @returns {readonly Readonly<{role: string, content: string}>[]}
   * @throws {TypeError | RangeError}
   */
  static buildMessages(options = {}) {
    if (!Narrator.#isPlainObject(options)) {
      throw new TypeError('Narrator options must be a plain object.');
    }

    const settings = Narrator.Settings;
    const {
      campaign,
      campaignType = CampaignType.Ensemble,
      playerName = null,
      playerSummary = settings.EmptyText,
      sceneStateText = settings.EmptyText,
      glossaryText = settings.EmptyText,
      activeEncountersText = settings.EmptyText,
      storyState = settings.EmptyText,
      historyMessages = settings.EmptyHistoryMessages,
      thisTurn = settings.EmptyText,
      styleText = settings.EmptyText,
      clockLine = settings.EmptyText,
      direction = settings.EmptyText,
      forcedRelation = settings.EmptyText,
      ruleLines = TagBlock.Settings.NoLines,
      styleRuleLines = TagBlock.Settings.NoLines,
      overruleLines = TagBlock.Settings.NoLines,
      castNames = settings.EmptyCastNames,
    } = options;

    if (campaign === null || typeof campaign !== 'object' || Array.isArray(campaign)) {
      throw new TypeError('campaign must be an object.');
    }
    RuleLines.requireLines(ruleLines);
    RuleLines.requireLines(styleRuleLines);
    RuleLines.requireLines(overruleLines);
    if (!Array.isArray(castNames) || castNames.some((entry) => typeof entry !== 'string')) {
      throw new TypeError(settings.CastNamesTypeError);
    }
    const normalizedCastNames = castNames
      .map((entry) => entry.trim())
      .filter((entry) => entry.length > 0);
    CampaignType.label(campaignType);
    if (playerName !== null && typeof playerName !== 'string') {
      throw new TypeError(settings.PlayerNameTypeError);
    }
    if (campaign.premise !== undefined) {
      ArgumentCheck.requireString(campaign.premise, 'campaign.premise');
    }
    if (campaign.styleNotes !== undefined) {
      ArgumentCheck.requireString(campaign.styleNotes, 'campaign.styleNotes');
    }

    const trimmedPlayerName = playerName === null ? settings.EmptyText : playerName.trim();
    const playerRef = trimmedPlayerName.length > 0
      ? `${trimmedPlayerName} (${settings.DefaultPlayerLabel})`
      : settings.DefaultPlayerLabel;
    const playerShort = trimmedPlayerName.length > 0
      ? trimmedPlayerName
      : settings.DefaultPlayerLabel;
    const playerOwnershipRule = `Player boundary (strict): Never write speech, spoken lines, internal thoughts, feelings, choices, or actions for ${playerRef}. Never make ${playerShort}, "you", a pronoun referring to ${playerShort}, or a part of ${playerShort}'s body the grammatical subject of any verb of speech, musing, thought, feeling, movement, touch, gaze, or observation, and never write quoted speech or musing by ${playerShort}. Only exception: a brief involuntary body state the scene forces on ${playerShort} (sweat, hard breathing, a racing heartbeat).`;

    const trimmedPlayerSummary = ArgumentCheck.requireString(playerSummary, 'playerSummary').trim();
    const trimmedSceneStateText = ArgumentCheck.requireString(sceneStateText, 'sceneStateText').trim();
    const trimmedGlossaryText = ArgumentCheck.requireString(glossaryText, 'glossaryText').trim();
    const trimmedActiveEncountersText = ArgumentCheck.requireString(activeEncountersText, 'activeEncountersText').trim();
    const trimmedStoryState = ArgumentCheck.requireString(storyState, 'storyState').trim();
    if (!Array.isArray(historyMessages)) {
      throw new TypeError('historyMessages must be an array.');
    }
    const normalizedHistory = [];
    for (const historyEntry of historyMessages) {
      if (!Narrator.#isPlainObject(historyEntry)) {
        throw new TypeError('historyMessages entries must be plain objects.');
      }
      if (typeof historyEntry.role !== 'string') {
        throw new TypeError('historyMessages entry role must be a string.');
      }
      TurnRole.label(historyEntry.role);
      const trimmedContent = ArgumentCheck.requireString(historyEntry.content, 'historyMessages entry content').trim();
      if (trimmedContent.length === 0) {
        continue;
      }
      const previousEntry = normalizedHistory[normalizedHistory.length - 1];
      if (previousEntry !== undefined && previousEntry.role === historyEntry.role) {
        previousEntry.content += settings.SectionSeparator + trimmedContent;
      } else {
        normalizedHistory.push({ role: historyEntry.role, content: trimmedContent });
      }
    }
    if (normalizedHistory.length > 0 && normalizedHistory[0].role === settings.RoleAssistant) {
      normalizedHistory.unshift({ role: settings.RoleUser, content: settings.OpeningLeadIn });
    }
    const trimmedThisTurn = ArgumentCheck.requireString(thisTurn, 'thisTurn').trim();
    const trimmedStyleText = ArgumentCheck.requireString(styleText, 'styleText').trim();
    const trimmedClockLine = ArgumentCheck.requireString(clockLine, Clock.Settings.LineField).trim();
    const trimmedDirection = ArgumentCheck.requireString(direction, 'direction').trim();
    const trimmedForcedRelation = ArgumentCheck.requireString(forcedRelation, 'forcedRelation').trim();

    const isSolo = campaignType === CampaignType.Solo;
    const roleLine = isSolo
      ? 'You are the Game Master and voice of every non-player character in an ongoing solo adult fiction roleplay. Bring active NPCs to life through spoken dialogue, reactions, and actions woven with concrete scene prose; the player controls the player character.'
      : 'You are the Narrator and voice of walk-ons and non-cast NPCs in an ongoing adult fiction roleplay. Ground the scene in concrete prose and voice walk-ons or non-cast characters with active spoken dialogue and reactions while leaving named cast members to their own turns.';
    const systemSections = [[roleLine, RuleLines.Settings.AuthorityLine].join(settings.LineSeparator)];

    systemSections.push(...TagBlock.wrapIfAny(settings.Tag.Campaign, CampaignLines.premise(campaign)));

    if (isSolo && trimmedPlayerSummary.length > 0) {
      const playerHeader = trimmedPlayerName.length > 0
        ? `Player character (${playerShort}, controlled by the player):`
        : 'Player character (controlled by the player):';
      systemSections.push(TagBlock.wrap(settings.Tag.Player, [playerHeader, trimmedPlayerSummary]));
    }

    const ensembleCastBoundaryRule = normalizedCastNames.length > 0
      ? `2. Cast boundary: Never write dialogue, choices, actions, or private thoughts for named cast members (${normalizedCastNames.join(settings.CastNameSeparator)})—they have their own turns right after yours. Never use @Name: for them.`
      : '2. Cast boundary: Never decide a named cast member\'s choices, dialogue, or private thoughts.';
    const rulesLines = isSolo
      ? [
          `1. Role & division of labor: You narrate the world, environment, active NPCs, and walk-ons. The player controls ${playerRef}.`,
          `2. ${playerOwnershipRule}`,
          '3. Speaking & walk-ons: When active NPCs or walk-ons are present or enter the scene, weave their spoken dialogue in double quotes ("...") directly into continuous third-person book prose (for example, "Another curiosity," she says, tilting her head as the chain clanks). Never prefix lines with Name: speaker labels and never wrap narration or actions in *asterisks*. Give active NPCs a distinct spoken voice, attitude, and physical continuity; let walk-ons speak and react in grounded lines when present.',
          '4. Describing the scene: Pair action and dialogue with concrete sensory detail of the current moment (light, sound, movement, spatial cues); no static scenery paragraph that stops the action.',
          `5. Handing off the turn: End at a natural point where ${playerShort} can respond, act, or decide next. Never supply that choice or action.`,
          `6. Continuity & canon: Treat <glossary>, <scene_state>, and <active_encounters> as binding canon; never alter an active NPC's locked species, gender, age, or appearance. Follow player-established facts, ${SpeakerLabel.PlayerNarratorName}: lines, walk-on lines, and OOC direction without contradiction or railroading. <scene_state> and <this_turn> are background the player already knows—never quote, repeat, paraphrase, or summarize their wording; start from what happens next, building on any spoken or acted beats already in <this_turn>.`,
          '7. Direction: Treat <direction> as a beat brief for this turn, not prose to echo or continue.',
        ]
      : [
          '1. Role & walk-ons: Ground the scene with concrete sensory detail (light, sound, movement, arrivals) and bring walk-ons or non-cast NPCs to life—when a walk-on or unnamed NPC speaks or takes a distinct beat, start a new line with @Name: (using a short role or name like @Slaver: or @Barkeep:) and have them speak naturally in double quotes ("...") and react rather than summarizing them in silent narration. Start a new line with @: to return to scene narration.',
          ensembleCastBoundaryRule,
          `3. ${playerOwnershipRule}`,
          `4. Canon: Treat any ${SpeakerLabel.PlayerNarratorName}: lines in <this_turn> as established narrator facts.`,
          '5. Style: Write continuous third-person book prose with double-quoted ("...") dialogue (no Name: speaker prefixes inside prose and no *asterisk* stage-direction blocks; use @Name: / @: on its own line only to switch between scene narration and walk-on beats); no static scenery paragraph that stops the action.',
        ];
    if (trimmedForcedRelation.length > 0) {
      rulesLines.push(
        `Forced encounter disposition: Every newly arriving encounter NPC or walk-on starts with this attitude toward ${playerShort} unless the player explicitly overrides it: ${trimmedForcedRelation}.`,
      );
    }
    if (isSolo) {
      rulesLines.push(
        `WRONG: As ${playerShort} steps inside, ${playerShort}'s eyes scan the booth. "Must be closing soon," ${playerShort} muses.`,
        'RIGHT: Rain ticks against the streaked glass as the back door swings shut. A server in a stained apron sets two glasses down with a dull clink. "Kitchen\'s closing in ten, friend—unless you\'re just here to dry out," he says, nodding toward the corner booth.',
        `8. Output format: Output ONLY <${settings.Tag.Narration}>...</${settings.Tag.Narration}> with nothing outside the tags:`,
        `<${settings.Tag.Narration}>your in-scene response: NPC dialogue in double quotes, actions, and world reactions</${settings.Tag.Narration}>`,
      );
    } else {
      rulesLines.push(
        `6. Output format: Output ONLY <${settings.Tag.Narration}>...</${settings.Tag.Narration}> with nothing outside the tags:`,
        `<${settings.Tag.Narration}>your in-scene response: scene prose, with @Name: on a new line for walk-on beats and @: to return to scene narration</${settings.Tag.Narration}>`,
      );
    }
    systemSections.push(...TagBlock.wrapIfAny(settings.Tag.CampaignRules, ruleLines));
    systemSections.push(...TagBlock.wrapIfAny(settings.Tag.PlayerOverrules, overruleLines));
    systemSections.push(TagBlock.wrap(settings.Tag.Rules, rulesLines));

    const userSections = [];
    if (isSolo) {
      userSections.push(...TagBlock.wrapTextIfAny(settings.Tag.SceneState, trimmedSceneStateText));
      if (trimmedActiveEncountersText.length > 0) {
        userSections.push(TagBlock.wrapIfNeeded(settings.Tag.ActiveEncounters, trimmedActiveEncountersText));
      }
      if (trimmedGlossaryText.length > 0) {
        userSections.push(TagBlock.wrapIfNeeded(settings.Tag.Glossary, trimmedGlossaryText));
      }
    } else {
      if (trimmedGlossaryText.length > 0) {
        userSections.push(TagBlock.wrapIfNeeded(settings.Tag.Glossary, trimmedGlossaryText));
      }
      if (trimmedStoryState.length > 0) {
        userSections.push(TagBlock.wrapIfNeeded(settings.Tag.StoryState, trimmedStoryState));
      }
    }
    userSections.push(...TagBlock.wrapTextIfAny(settings.Tag.ThisTurn, trimmedThisTurn));
    userSections.push(...TagBlock.wrapTextIfAny(settings.Tag.Clock, trimmedClockLine));
    userSections.push(...TagBlock.wrapIfAny(
      settings.Tag.ToneAndStyle,
      ToneBlock.lines({ styleNotes: campaign.styleNotes, styleText: trimmedStyleText, styleRuleLines }),
    ));
    const directionCue = isSolo
      ? `Write active NPCs' spoken replies, physical reactions, and world consequences; stop where ${playerShort} acts next.`
      : `Ground the scene and voice any active walk-ons in dialogue; leave named cast replies and ${playerShort}'s next action open.`;
    const directionBody = trimmedDirection.length > 0
      ? [trimmedDirection, directionCue].join(settings.LineSeparator)
      : directionCue;
    userSections.push(`<${settings.Tag.Direction}>${directionBody}</${settings.Tag.Direction}>`);

    let finalUserContent = userSections.join(settings.SectionSeparator);
    const lastHistoryEntry = normalizedHistory[normalizedHistory.length - 1];
    if (lastHistoryEntry !== undefined && lastHistoryEntry.role === settings.RoleUser) {
      normalizedHistory.pop();
      finalUserContent = lastHistoryEntry.content + settings.SectionSeparator + finalUserContent;
    }

    return Object.freeze([
      Object.freeze({ role: settings.RoleSystem, content: systemSections.join(settings.SectionSeparator) }),
      ...normalizedHistory.map((historyEntry) => Object.freeze({ role: historyEntry.role, content: historyEntry.content })),
      Object.freeze({ role: settings.RoleUser, content: finalUserContent }),
    ]);
  }

  /**
   * @param {{campaign: {id: string, premise?: string, styleNotes?: string}, campaignType?: string, playerName?: string | null, playerSummary?: string, sceneStateText?: string, glossaryText?: string, activeEncountersText?: string, storyState?: string, historyMessages?: readonly Readonly<{role: string, content: string}>[], thisTurn?: string, styleText?: string, clockLine?: string, direction?: string, forcedRelation?: string, ruleLines?: readonly string[], styleRuleLines?: readonly string[], overruleLines?: readonly string[], castNames?: readonly string[], model: string, temperature?: number | null, minP?: number | null, replyReserve: number, client: {stream: (requestOptions: object) => Promise<{text?: string, truncated?: boolean, spendId?: string | null}>}, signal?: AbortSignal | null, onDelta?: ((delta: string) => void | Promise<void>) | null}} [options]
   * @returns {Promise<Readonly<{narration: string, truncated: boolean, spendId: string | null}>>}
   * @throws {TypeError | RangeError | Error}
   */
  static async narrate(options = {}) {
    if (!Narrator.#isPlainObject(options)) {
      throw new TypeError('Narrator options must be a plain object.');
    }

    const settings = Narrator.Settings;
    const {
      campaign,
      campaignType = CampaignType.Ensemble,
      playerName = null,
      playerSummary = settings.EmptyText,
      sceneStateText = settings.EmptyText,
      glossaryText = settings.EmptyText,
      activeEncountersText = settings.EmptyText,
      storyState = settings.EmptyText,
      historyMessages = settings.EmptyHistoryMessages,
      thisTurn = settings.EmptyText,
      styleText = settings.EmptyText,
      clockLine = settings.EmptyText,
      direction = settings.EmptyText,
      forcedRelation = settings.EmptyText,
      ruleLines = TagBlock.Settings.NoLines,
      styleRuleLines = TagBlock.Settings.NoLines,
      overruleLines = TagBlock.Settings.NoLines,
      castNames = settings.EmptyCastNames,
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
    const messages = Narrator.buildMessages({
      campaign,
      campaignType,
      playerName,
      playerSummary,
      sceneStateText,
      glossaryText,
      activeEncountersText,
      storyState,
      historyMessages,
      thisTurn,
      styleText,
      clockLine,
      direction,
      forcedRelation,
      ruleLines,
      styleRuleLines,
      overruleLines,
      castNames,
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
      stage: SpendStage.Composer,
      campaignId,
      splitterOptions: { visibleTag: settings.Tag.Narration },
    });

    const narrationBodies = TagReader.read(raw, settings.Tag.Narration)
      .map((tag) => tag.body.trim())
      .filter((body) => body.length > 0);
    let narration;
    if (narrationBodies.length > 0) {
      narration = narrationBodies.join(settings.SectionSeparator);
    } else if (resolvedVisible.trim().length > 0) {
      narration = resolvedVisible.trim();
    } else {
      const outsideText = TagReader.outside(raw, [settings.Tag.Narration]);
      const unclosedMatch = settings.UnclosedNarrationPattern.exec(outsideText);
      narration = (unclosedMatch === null ? outsideText : outsideText.slice(0, unclosedMatch.index)).trim();
    }

    return Object.freeze({
      narration,
      truncated,
      spendId,
    });
  }

  static {
    Object.freeze(this);
  }
}
