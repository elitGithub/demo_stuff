import { CampaignType } from '../store/enums/CampaignType.mjs';
import { SpendStage } from '../store/enums/SpendStage.mjs';
import { ReplyStreamSplitter } from './ReplyStreamSplitter.mjs';
import { TagReader } from './TagReader.mjs';

export class Narrator {
  static Settings = Object.freeze({
    Tag: Object.freeze({
      Campaign: 'campaign',
      Rules: 'rules',
      Player: 'player',
      SceneState: 'scene_state',
      Glossary: 'glossary',
      ActiveEncounters: 'active_encounters',
      StoryState: 'story_state',
      History: 'history',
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
   * @param {string} tagName
   * @param {ReadonlyArray<string>} lines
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
   * @param {{campaign: {id?: string, premise?: string, styleNotes?: string}, campaignType?: string, playerName?: string | null, playerSummary?: string, sceneStateText?: string, glossaryText?: string, activeEncountersText?: string, storyState?: string, history?: string, thisTurn?: string, styleText?: string, direction?: string, forcedRelation?: string}} [options]
   * @returns {readonly [Readonly<{role: string, content: string}>, Readonly<{role: string, content: string}>]}
   * @throws {TypeError | RangeError}
   */
  static buildMessages(options = {}) {
    if (
      options === null ||
      typeof options !== 'object' ||
      Array.isArray(options) ||
      (Object.getPrototypeOf(options) !== Object.prototype && Object.getPrototypeOf(options) !== null)
    ) {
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
      history = settings.EmptyText,
      thisTurn = settings.EmptyText,
      styleText = settings.EmptyText,
      direction = settings.EmptyText,
      forcedRelation = settings.EmptyText,
    } = options;

    if (campaign === null || typeof campaign !== 'object' || Array.isArray(campaign)) {
      throw new TypeError('campaign must be an object.');
    }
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
    const playerOwnershipRule = `External-camera boundary: Only the player writes for ${playerRef}. NEVER make ${playerShort} (or "you" or pronouns referring to ${playerShort}) the grammatical subject of any verb of speech, musing, thought, feeling, movement, gaze, or observation. Never write "${playerShort} steps/scans/looks/notices/spots/muses/says", "As ${playerShort}...", "${playerShort}'s eyes/gaze...", or any quoted speech or musing by ${playerShort}.`;

    const trimmedPlayerSummary = Narrator.#requireString(playerSummary, 'playerSummary').trim();
    const trimmedSceneStateText = Narrator.#requireString(sceneStateText, 'sceneStateText').trim();
    const trimmedGlossaryText = Narrator.#requireString(glossaryText, 'glossaryText').trim();
    const trimmedActiveEncountersText = Narrator.#requireString(activeEncountersText, 'activeEncountersText').trim();
    const trimmedStoryState = Narrator.#requireString(storyState, 'storyState').trim();
    const trimmedHistory = Narrator.#requireString(history, 'history').trim();
    const trimmedThisTurn = Narrator.#requireString(thisTurn, 'thisTurn').trim();
    const trimmedStyleText = Narrator.#requireString(styleText, 'styleText').trim();
    const trimmedDirection = Narrator.#requireString(direction, 'direction').trim();
    const trimmedForcedRelation = Narrator.#requireString(forcedRelation, 'forcedRelation').trim();

    const isSolo = campaignType === CampaignType.Solo;
    const systemSections = [
      isSolo
        ? 'You are the Narrator and Game Master for an ongoing solo adult fiction RPG campaign. Write only the world and active encounter NPCs\' actions and dialogue; the player controls the player character.'
        : 'You are the Narrator in an ongoing adult fiction roleplay. You open the turn by grounding the scene in concrete prose.',
    ];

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

    const rulesLines = isSolo
      ? [
          'Turn order: The player writes the player character; you write the world\'s and active encounter NPCs\' responses.',
          playerOwnershipRule,
          `WRONG: "As ${playerShort} steps in, ${playerShort}'s eyes scan the room. 'Must be new,' ${playerShort} muses." | RIGHT: "Across the room, ... On the upper level, a banner announces the new bistro."`,
          'Reference, do not pattern: Treat <this_turn> as already complete. Do not quote, repeat, paraphrase, summarize, or re-narrate it; begin with its consequences.',
          'Direction is a brief, not source prose: Treat <direction> as instructions; do not repeat or continue its wording. Put NPC dialogue in double quotes.',
          'Stop rule: End when the player character must choose or act; never supply that choice or action.',
          'Player\'s word is final: Follow player-established facts, actions, characters, and OOC direction without contradiction or railroading.',
          'Locked NPC consistency: every NPC in <active_encounters> has locked species, gender, age, and appearance. Never alter or contradict those traits. Give each active NPC a distinct voice and physical continuity across turns.',
          'Glossary canon: treat every entry in <glossary> as binding world canon.',
          'Treat any Narrator: lines in <this_turn> as established narrator facts.',
          'Treat any non-player character or walk-on line in <this_turn> as already spoken or performed canon: never undo, contradict, or repeat it verbatim; react and continue the scene forward from it.',
        ]
      : [
          'Describe the scene: weather, time, light, sounds, scenery, where everyone is, visible actions, arrivals, and walk-on lines. Put NPC dialogue in double quotes.',
          'Never decide a cast member\'s choices, dialogue, or private thoughts.',
          playerOwnershipRule,
          'Treat any Narrator: lines in <this_turn> as established narrator facts.',
          'Write in third-person narrative prose.',
        ];
    if (trimmedForcedRelation.length > 0) {
      rulesLines.push(
        `Forced encounter disposition: every newly arriving encounter NPC or walk-on starts with this attitude toward the player unless the player explicitly overrides it: ${trimmedForcedRelation}.`,
      );
    }
    rulesLines.push(
      'Answer in exactly this shape and nothing else:',
      `<${settings.Tag.Narration}>the scene narration</${settings.Tag.Narration}>`,
    );
    systemSections.push(Narrator.#wrapTagBlock(settings.Tag.Rules, rulesLines));

    const userSections = [];
    if (isSolo) {
      if (trimmedPlayerSummary.length > 0) {
        userSections.push(
          Narrator.#wrapTagBlock(settings.Tag.Player, [
            `Reference only (what NPCs perceive about ${playerShort}); never narrate ${playerShort}'s actions, gaze, speech, or thoughts.`,
            trimmedPlayerSummary,
          ]),
        );
      }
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
    if (trimmedHistory.length > 0) {
      userSections.push(Narrator.#wrapTagBlock(settings.Tag.History, [trimmedHistory]));
    }
    if (trimmedThisTurn.length > 0) {
      userSections.push(Narrator.#wrapTagBlock(settings.Tag.ThisTurn, [trimmedThisTurn]));
    }
    if (trimmedStyleText.length > 0) {
      userSections.push(Narrator.#wrapTagBlock(settings.Tag.Style, [trimmedStyleText]));
    }
    const directionBody = trimmedDirection.length > 0
      ? [trimmedDirection, playerOwnershipRule].join(settings.LineSeparator)
      : playerOwnershipRule;
    userSections.push(`<${settings.Tag.Direction}>${directionBody}</${settings.Tag.Direction}>`);

    return Object.freeze([
      Object.freeze({ role: settings.RoleSystem, content: systemSections.join(settings.SectionSeparator) }),
      Object.freeze({ role: settings.RoleUser, content: userSections.join(settings.SectionSeparator) }),
    ]);
  }

  /**
   * @param {{campaign: {id: string, premise?: string, styleNotes?: string}, campaignType?: string, playerName?: string | null, playerSummary?: string, sceneStateText?: string, glossaryText?: string, activeEncountersText?: string, storyState?: string, history?: string, thisTurn?: string, styleText?: string, direction?: string, forcedRelation?: string, model: string, replyReserve: number, client: {stream: (requestOptions: object) => Promise<{text?: string, truncated?: boolean, spendId?: string | null}>}, signal?: AbortSignal | null, onDelta?: ((delta: string) => void | Promise<void>) | null}} [options]
   * @returns {Promise<Readonly<{narration: string, truncated: boolean, spendId: string | null}>>}
   * @throws {TypeError | RangeError | Error}
   */
  static async narrate(options = {}) {
    if (
      options === null ||
      typeof options !== 'object' ||
      Array.isArray(options) ||
      (Object.getPrototypeOf(options) !== Object.prototype && Object.getPrototypeOf(options) !== null)
    ) {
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
      history = settings.EmptyText,
      thisTurn = settings.EmptyText,
      styleText = settings.EmptyText,
      direction = settings.EmptyText,
      forcedRelation = settings.EmptyText,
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
      history,
      thisTurn,
      styleText,
      direction,
      forcedRelation,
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
