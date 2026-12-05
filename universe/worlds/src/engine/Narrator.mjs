import { CampaignType } from '../store/enums/CampaignType.mjs';
import { SpendStage } from '../store/enums/SpendStage.mjs';
import { TurnRole } from '../store/enums/TurnRole.mjs';
import { HistoryWindow } from './HistoryWindow.mjs';
import { ReplyStreamSplitter } from './ReplyStreamSplitter.mjs';
import { RuleLines } from './RuleLines.mjs';
import { TagReader } from './TagReader.mjs';

export class Narrator {
  static Settings = Object.freeze({
    Tag: Object.freeze({
      Campaign: 'campaign',
      Rules: 'rules',
      CampaignRules: RuleLines.Settings.BlockTag,
      Player: 'player',
      SceneState: 'scene_state',
      Glossary: 'glossary',
      ActiveEncounters: 'active_encounters',
      StoryState: 'story_state',
      ThisTurn: 'this_turn',
      Style: 'style',
      Direction: 'direction',
      Narration: 'narration',
    }),
    Label: Object.freeze({
      Premise: 'Premise',
      Style: 'Style',
    }),
    RoleSystem: 'system',
    RoleUser: 'user',
    RoleAssistant: TurnRole.Assistant,
    OpeningLeadIn: HistoryWindow.Settings.OpeningLeadIn,
    EmptyHistoryMessages: Object.freeze([]),
    LineSeparator: '\n',
    SectionSeparator: '\n\n',
    ColonSeparator: ': ',
    EmptyText: '',
    DefaultPlayerLabel: 'the player character',
    PlayerNameTypeError: 'playerName must be null or a string.',
    AbortName: 'AbortError',
    AbortMessage: 'Turn aborted',
    UnclosedNarrationPattern: /<narration(?=\s|\/|>|$)/i,
  });

  /**
   * @param {unknown} value
   * @param {string} fieldName
   * @returns {string}
   * @throws {TypeError}
   */
  static #requireString(value, fieldName) {
    if (typeof value !== 'string') {
      throw new TypeError(`${fieldName} must be a string.`);
    }
    return value;
  }

  /**
   * @param {unknown} value
   * @param {string} fieldName
   * @returns {string}
   * @throws {TypeError | RangeError}
   */
  static #requireNonEmptyString(value, fieldName) {
    const stringValue = Narrator.#requireString(value, fieldName);
    const trimmed = stringValue.trim();
    if (trimmed.length === 0) {
      throw new RangeError(`${fieldName} must be a non-empty string.`);
    }
    return trimmed;
  }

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
   * @param {string} tagName
   * @param {readonly string[]} lines
   * @returns {string}
   */
  static #wrapTagBlock(tagName, lines) {
    const settings = Narrator.Settings;
    return `<${tagName}>${settings.LineSeparator}${lines.join(settings.LineSeparator)}${settings.LineSeparator}</${tagName}>`;
  }

  /**
   * @param {string} tagName
   * @param {string} trimmedText
   * @returns {string}
   */
  static #wrapIfNeeded(tagName, trimmedText) {
    const isAlreadyWrapped =
      TagReader.read(trimmedText, tagName).length === 1 &&
      TagReader.outside(trimmedText, [tagName]).length === 0;
    return isAlreadyWrapped ? trimmedText : Narrator.#wrapTagBlock(tagName, [trimmedText]);
  }

  /**
   * @param {{campaign: {id?: string, premise?: string, styleNotes?: string}, campaignType?: string, playerName?: string | null, playerSummary?: string, sceneStateText?: string, glossaryText?: string, activeEncountersText?: string, storyState?: string, historyMessages?: ReadonlyArray<Readonly<{role: string, content: string}>>, thisTurn?: string, styleText?: string, direction?: string, forcedRelation?: string, ruleLines?: ReadonlyArray<string>}} [options]
   * @returns {ReadonlyArray<Readonly<{role: string, content: string}>>}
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
      direction = settings.EmptyText,
      forcedRelation = settings.EmptyText,
      ruleLines = [],
    } = options;

    if (campaign === null || typeof campaign !== 'object' || Array.isArray(campaign)) {
      throw new TypeError('campaign must be an object.');
    }
    RuleLines.requireLines(ruleLines);
    CampaignType.label(campaignType);
    if (playerName !== null && typeof playerName !== 'string') {
      throw new TypeError(settings.PlayerNameTypeError);
    }
    if (campaign.premise !== undefined) {
      Narrator.#requireString(campaign.premise, 'campaign.premise');
    }
    if (campaign.styleNotes !== undefined) {
      Narrator.#requireString(campaign.styleNotes, 'campaign.styleNotes');
    }

    const trimmedPlayerName = playerName === null ? settings.EmptyText : playerName.trim();
    const playerRef = trimmedPlayerName.length > 0
      ? `${trimmedPlayerName} (${settings.DefaultPlayerLabel})`
      : settings.DefaultPlayerLabel;
    const playerShort = trimmedPlayerName.length > 0
      ? trimmedPlayerName
      : settings.DefaultPlayerLabel;
    const playerOwnershipRule = `Player boundary (strict): Never write speech, spoken lines, internal thoughts, feelings, choices, or actions for ${playerRef}. Never make ${playerShort}, "you", a pronoun referring to ${playerShort}, or a part of ${playerShort}'s body the grammatical subject of any verb of speech, musing, thought, feeling, movement, touch, gaze, or observation, and never write quoted speech or musing by ${playerShort}. Only exception: a brief involuntary body state the scene forces on ${playerShort} (sweat, hard breathing, a racing heartbeat).`;

    const trimmedPlayerSummary = Narrator.#requireString(playerSummary, 'playerSummary').trim();
    const trimmedSceneStateText = Narrator.#requireString(sceneStateText, 'sceneStateText').trim();
    const trimmedGlossaryText = Narrator.#requireString(glossaryText, 'glossaryText').trim();
    const trimmedActiveEncountersText = Narrator.#requireString(activeEncountersText, 'activeEncountersText').trim();
    const trimmedStoryState = Narrator.#requireString(storyState, 'storyState').trim();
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
      const trimmedContent = Narrator.#requireString(historyEntry.content, 'historyMessages entry content').trim();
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
    const trimmedThisTurn = Narrator.#requireString(thisTurn, 'thisTurn').trim();
    const trimmedStyleText = Narrator.#requireString(styleText, 'styleText').trim();
    const trimmedDirection = Narrator.#requireString(direction, 'direction').trim();
    const trimmedForcedRelation = Narrator.#requireString(forcedRelation, 'forcedRelation').trim();

    const isSolo = campaignType === CampaignType.Solo;
    const roleLine = isSolo
      ? 'You are the Game Master and voice of every non-player character in an ongoing solo adult fiction roleplay. Bring active NPCs to life through spoken dialogue, reactions, and actions woven with concrete scene prose; the player controls the player character.'
      : 'You are the Narrator and voice of walk-ons and non-cast NPCs in an ongoing adult fiction roleplay. Ground the scene in concrete prose and voice walk-ons or non-cast characters with active spoken dialogue and reactions while leaving named cast members to their own turns.';
    const systemSections = [[roleLine, RuleLines.Settings.AuthorityLine].join(settings.LineSeparator)];

    const premiseText = campaign.premise === undefined ? settings.EmptyText : campaign.premise.trim();
    const styleNotesText = campaign.styleNotes === undefined ? settings.EmptyText : campaign.styleNotes.trim();
    const campaignLines = [];
    if (premiseText.length > 0) {
      campaignLines.push(`${settings.Label.Premise}${settings.ColonSeparator}${premiseText}`);
    }
    if (styleNotesText.length > 0) {
      campaignLines.push(`${settings.Label.Style}${settings.ColonSeparator}${styleNotesText}`);
    }
    if (campaignLines.length > 0) {
      systemSections.push(Narrator.#wrapTagBlock(settings.Tag.Campaign, campaignLines));
    }

    if (isSolo && trimmedPlayerSummary.length > 0) {
      const playerHeader = trimmedPlayerName.length > 0
        ? `Player character (${playerShort}, controlled by the player):`
        : 'Player character (controlled by the player):';
      systemSections.push(Narrator.#wrapTagBlock(settings.Tag.Player, [playerHeader, trimmedPlayerSummary]));
    }

    const rulesLines = isSolo
      ? [
          `1. Role & division of labor: You narrate the world, environment, active NPCs, and brief walk-ons. The player controls ${playerRef}.`,
          `2. ${playerOwnershipRule}`,
          '3. Speaking & walk-ons: When active NPCs or walk-ons are present or enter the scene, have them speak and react naturally in character using double quotes ("..."). Give active NPCs a distinct spoken voice, attitude, and physical continuity; let walk-ons drop short, grounded lines or reactions when present.',
          '4. Describing the scene: Pair action and dialogue with brief, concrete sensory details (light, sound, movement, spatial cues) tied to the current moment—avoid long static scenery dumps when characters are interacting.',
          `5. Handing off the turn: End at a natural point where ${playerShort} can respond, act, or decide next. Never supply that choice or action.`,
          '6. Continuity & canon: Treat <glossary>, <scene_state>, and <active_encounters> as binding canon; never alter an active NPC\'s locked species, gender, age, or appearance. Follow player-established facts, Narrator: lines, walk-on lines, and OOC direction without contradiction or railroading. <scene_state> and <this_turn> are background the player already knows—never quote, repeat, paraphrase, or summarize their wording; start from what happens next, building on any spoken or acted beats already in <this_turn>.',
          '7. Direction: Treat <direction> as a beat brief for this turn, not prose to echo or continue.',
        ]
      : [
          '1. Role & walk-ons: Ground the scene with brief, concrete sensory details (light, sound, movement, arrivals) and bring walk-ons or non-cast NPCs to life—when walk-ons or bystanders are present or engaged, have them speak naturally in double quotes ("...") and react rather than summarizing them in silent narration.',
          '2. Cast boundary: Never decide a named cast member\'s choices, dialogue, or private thoughts.',
          `3. ${playerOwnershipRule}`,
          '4. Canon: Treat any Narrator: lines in <this_turn> as established narrator facts.',
          '5. Style: Write in third-person narrative prose with inline double-quoted ("...") dialogue for walk-ons and non-cast NPCs; avoid long static scenery dumps when walk-ons are interacting.',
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
        `<${settings.Tag.Narration}>your in-scene response: scene prose and walk-on dialogue in double quotes</${settings.Tag.Narration}>`,
      );
    }
    if (ruleLines.length > 0) {
      systemSections.push(Narrator.#wrapTagBlock(settings.Tag.CampaignRules, ruleLines));
    }
    systemSections.push(Narrator.#wrapTagBlock(settings.Tag.Rules, rulesLines));

    const userSections = [];
    if (isSolo) {
      if (trimmedSceneStateText.length > 0) {
        userSections.push(Narrator.#wrapTagBlock(settings.Tag.SceneState, [trimmedSceneStateText]));
      }
      if (trimmedActiveEncountersText.length > 0) {
        userSections.push(Narrator.#wrapIfNeeded(settings.Tag.ActiveEncounters, trimmedActiveEncountersText));
      }
      if (trimmedGlossaryText.length > 0) {
        userSections.push(Narrator.#wrapIfNeeded(settings.Tag.Glossary, trimmedGlossaryText));
      }
    } else {
      if (trimmedGlossaryText.length > 0) {
        userSections.push(Narrator.#wrapIfNeeded(settings.Tag.Glossary, trimmedGlossaryText));
      }
      if (trimmedStoryState.length > 0) {
        userSections.push(Narrator.#wrapIfNeeded(settings.Tag.StoryState, trimmedStoryState));
      }
    }
    if (trimmedThisTurn.length > 0) {
      userSections.push(Narrator.#wrapTagBlock(settings.Tag.ThisTurn, [trimmedThisTurn]));
    }
    if (trimmedStyleText.length > 0) {
      userSections.push(Narrator.#wrapTagBlock(settings.Tag.Style, [trimmedStyleText]));
    }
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
   * @param {{campaign: {id: string, premise?: string, styleNotes?: string}, campaignType?: string, playerName?: string | null, playerSummary?: string, sceneStateText?: string, glossaryText?: string, activeEncountersText?: string, storyState?: string, historyMessages?: ReadonlyArray<Readonly<{role: string, content: string}>>, thisTurn?: string, styleText?: string, direction?: string, forcedRelation?: string, ruleLines?: ReadonlyArray<string>, model: string, replyReserve: number, client: {stream: (requestOptions: object) => Promise<{text?: string, truncated?: boolean, spendId?: string | null}>}, signal?: AbortSignal | null, onDelta?: ((delta: string) => void | Promise<void>) | null}} [options]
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
      direction = settings.EmptyText,
      forcedRelation = settings.EmptyText,
      ruleLines = [],
      model,
      replyReserve,
      client,
      signal = null,
      onDelta = null,
    } = options;

    if (campaign === null || typeof campaign !== 'object' || Array.isArray(campaign)) {
      throw new TypeError('campaign must be an object.');
    }
    const campaignId = Narrator.#requireNonEmptyString(campaign.id, 'campaign.id');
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
      direction,
      forcedRelation,
      ruleLines,
    });

    const trimmedModel = Narrator.#requireNonEmptyString(model, 'model');

    if (typeof replyReserve !== 'number') {
      throw new TypeError('replyReserve must be a positive integer.');
    }
    if (!Number.isInteger(replyReserve) || replyReserve <= 0) {
      throw new RangeError('replyReserve must be a positive integer.');
    }
    if (client === null || typeof client !== 'object' || Array.isArray(client) || typeof client.stream !== 'function') {
      throw new TypeError('client must provide a stream() method.');
    }
    if (signal !== null && (typeof signal !== 'object' || typeof signal.aborted !== 'boolean')) {
      throw new TypeError('signal must be null or an AbortSignal.');
    }
    if (onDelta !== null && typeof onDelta !== 'function') {
      throw new TypeError('onDelta must be null or a function.');
    }

    if (signal !== null && signal.aborted) {
      const abortError = new Error(settings.AbortMessage);
      abortError.name = settings.AbortName;
      throw abortError;
    }

    const splitter = new ReplyStreamSplitter({
      visibleTag: settings.Tag.Narration,
    });

    const streamResult = await client.stream({
      model: trimmedModel,
      messages,
      maxTokens: replyReserve,
      stage: SpendStage.Composer,
      campaignId,
      signal,
      onDelta: async (deltaChunk) => {
        const visibleChunk = splitter.push(deltaChunk);
        if (onDelta !== null && visibleChunk.length > 0) {
          await onDelta(visibleChunk);
        }
      },
    });

    if (signal !== null && signal.aborted) {
      const abortError = new Error(settings.AbortMessage);
      abortError.name = settings.AbortName;
      throw abortError;
    }

    const splitResult = splitter.finish();
    const raw = typeof streamResult.text === 'string' && streamResult.text.length > 0
      ? streamResult.text
      : splitResult.raw;

    let resolvedVisible = splitResult.visible;
    if (splitResult.raw.length === 0 && raw.length > 0) {
      const fallbackSplitter = new ReplyStreamSplitter({
        visibleTag: settings.Tag.Narration,
      });
      fallbackSplitter.push(raw);
      resolvedVisible = fallbackSplitter.finish().visible;
    }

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
      truncated: Boolean(streamResult.truncated),
      spendId: typeof streamResult.spendId === 'string' && streamResult.spendId.length > 0 ? streamResult.spendId : null,
    });
  }

  static {
    Object.freeze(this);
  }
}
