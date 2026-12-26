import { ContentGuidance } from '../engine/ContentGuidance.mjs';
import { FlashbackDraft } from '../engine/FlashbackDraft.mjs';
import { FlashbackFrame } from '../engine/FlashbackFrame.mjs';
import { PlayerMessageReader } from '../engine/PlayerMessageReader.mjs';
import { RequestBudget } from '../engine/RequestBudget.mjs';
import { SpeakerLabel } from '../engine/SpeakerLabel.mjs';
import { TagBlock } from '../engine/TagBlock.mjs';
import { TagReader } from '../engine/TagReader.mjs';
import { FormatRepair } from '../openrouter/FormatRepair.mjs';
import { RefusalRouter } from '../openrouter/RefusalRouter.mjs';
import { ReplyLogAction } from '../openrouter/ReplyLogAction.mjs';
import { AbortError } from '../store/AbortError.mjs';
import { CampaignModelSettings } from '../store/CampaignModelSettings.mjs';
import { CharacterCard } from '../store/CharacterCard.mjs';
import { ConflictError } from '../store/ConflictError.mjs';
import { BusyLevel } from '../store/enums/BusyLevel.mjs';
import { CampaignType } from '../store/enums/CampaignType.mjs';
import { HookStatus } from '../store/enums/HookStatus.mjs';
import { ProsePov } from '../store/enums/ProsePov.mjs';
import { ProseTense } from '../store/enums/ProseTense.mjs';
import { RefusalPolicy } from '../store/enums/RefusalPolicy.mjs';
import { SceneSetting } from '../store/enums/SceneSetting.mjs';
import { SceneStyle } from '../store/enums/SceneStyle.mjs';
import { SceneType } from '../store/enums/SceneType.mjs';
import { SpeakerType } from '../store/enums/SpeakerType.mjs';
import { SpendStage } from '../store/enums/SpendStage.mjs';
import { TurnRole } from '../store/enums/TurnRole.mjs';
import { ScribeAnalyzer } from './ScribeAnalyzer.mjs';
import { ScribeCategory } from './ScribeCategory.mjs';
import { ScribeIntakeAdapter } from './ScribeIntakeAdapter.mjs';

export class MuseService {
  static Settings = Object.freeze({
    EmptyText: '',
    Space: ' ',
    LineSeparator: '\n',
    SectionSeparator: '\n\n',
    CommaSpace: ', ',
    ColonSpace: ': ',
    PipeSeparator: ' | ',
    BulletPrefix: '- ',
    OpenParen: ' (',
    CloseParen: ')',
    PositionOpen: '[#',
    PositionClose: '] ',
    NarratorLinePrefix: '@: ',
    HookIdPrefix: 'hook:',
    RoleSystem: 'system',
    RoleUser: 'user',
    SourceKind: Object.freeze({
      Hook: 'hook',
      Thread: 'thread',
    }),
    Tag: Object.freeze({
      Campaign: 'campaign',
      StorytellerSecret: 'storyteller_secret',
      Player: 'player',
      Scene: 'scene',
      Target: 'target',
      RecentMessages: 'recent_messages',
      Suggestion: 'suggestion',
      Option: 'option',
      CurrentDraft: 'current_draft',
      Talk: 'talk',
      Question: 'question',
      Say: 'say',
      Draft: 'draft',
    }),
    Attr: Object.freeze({
      Label: 'label',
    }),
    Labels: Object.freeze({
      Premise: 'Premise',
      StyleNotes: 'Style notes',
      Tone: 'Tone',
      ProsePov: 'Prose POV',
      ProseTense: 'Prose tense',
      DayPrefix: 'Day ',
      EraPrefix: 'Era: ',
      FlashbackDefaultEra: 'Past',
      FlashbackLocationFallback: 'Flashback scene',
      Location: 'Location',
      Setting: 'Setting',
      Busy: 'Busy',
      SceneType: 'Scene type',
      Situation: 'Situation',
      SceneFacts: 'Scene facts:',
      Present: 'Present',
      Remote: 'Remote',
      ActiveEncounters: 'Active encounter NPCs:',
      HookSourcePrefix: 'Source: Campaign Hook (',
      ThreadSourcePrefix: 'Source: Open Story Thread (',
      Status: 'Status',
      Hook: 'Hook',
      Consequence: 'Consequence',
      Thread: 'Thread',
      Name: 'Name',
      AliasesOpen: ' (also: ',
      OptionPrefix: 'Option ',
      PlayerFallback: 'Player',
      NarratorFallback: 'Narrator',
      None: '(none)',
      CurrentScene: 'Current scene',
      UnnamedNpc: 'Unnamed NPC',
      NpcRole: 'role',
      NpcDemeanor: 'demeanor',
      NpcStatus: 'status',
      NpcSpecies: 'species',
      NpcGender: 'gender',
      NpcAge: 'age',
      NpcAppearance: 'appearance',
      NpcManner: 'manner',
      NpcWants: 'wants',
      NpcLimit: 'limit',
      TalkPlayerPrefix: 'Player: ',
      TalkMusePrefix: 'Muse: ',
      TalkDraftPrefix: 'Muse draft: ',
    }),
    PlayerCardFields: Object.freeze([
      Object.freeze({ key: 'age', label: 'Age' }),
      Object.freeze({ key: 'hair', label: 'Hair' }),
      Object.freeze({ key: 'eyes', label: 'Eyes' }),
      Object.freeze({ key: 'height', label: 'Height' }),
      Object.freeze({ key: 'body', label: 'Body' }),
      Object.freeze({ key: 'face', label: 'Face' }),
      Object.freeze({ key: 'features', label: 'Features' }),
      Object.freeze({ key: 'personalitySummary', label: 'Personality' }),
      Object.freeze({ key: 'traits', label: 'Traits' }),
      Object.freeze({ key: 'habits', label: 'Habits' }),
      Object.freeze({ key: 'behavior', label: 'Behaviour' }),
      Object.freeze({ key: 'likes', label: 'Likes' }),
      Object.freeze({ key: 'dislikes', label: 'Dislikes' }),
      Object.freeze({ key: 'speakingStyle', label: 'Speaking style' }),
      Object.freeze({ key: 'speakingQuirks', label: 'Speaking quirks' }),
      Object.freeze({ key: 'scenario', label: 'Background' }),
      Object.freeze({ key: 'characterNote', label: 'Notes' }),
    ]),
    OuterQuotePairs: Object.freeze([
      Object.freeze(['"', '"']),
      Object.freeze(["'", "'"]),
      Object.freeze(['\u201c', '\u201d']),
      Object.freeze(['\u2018', '\u2019']),
    ]),
    SuggestRepairLines: Object.freeze([
      'Your previous response did not contain a valid <suggestion>...</suggestion> tag.',
      'Output strictly one <suggestion>...</suggestion> block containing one vivid narrator event (at most 40 words) with no text outside the tag.',
    ]),
    ReplyOptionsRepairLines: Object.freeze([
      'Your previous response did not contain valid <option label="...">...</option> tags.',
      'Output strictly 3 distinct player-perspective candidate messages wrapped in <option label="2-4 word cue">message text</option> tags with no commentary outside the tags.',
    ]),
    DiscussRepairLines: Object.freeze([
      'Your previous response did not contain a valid <say>...</say> tag.',
      'Output strictly one <say>...</say> block answering the player\'s question concisely, optionally followed by one <draft>...</draft> block holding a candidate player message, with no text outside the tags.',
    ]),
    DefaultQuestion: 'What\'s the better way to move this along?',
    SuggestMaxTokensCap: 600,
    RepliesMaxTokensCap: 1200,
    SuggestRecentLimit: 12,
    RepliesRecentLimit: 16,
    DiscussRecentLimit: 20,
    DiscussSceneFloor: 10,
    NonFlashbackPageSize: 50,
    MaxReplyOptions: 3,
    DefaultReplyReserve: 1200,
    Zero: 0,
    One: 1,
    MinQuoteLength: 2,
    SuggestContextLabel: 'suggestDevelopment',
    RepliesContextLabel: 'suggestPlayerReplies',
    DiscussContextLabel: 'discussNextBeat',
    OptionKeys: Object.freeze({
      SuggestDevelopment: Object.freeze(['campaignId', 'excludeThreadIds', 'signal']),
      SuggestPlayerReplies: Object.freeze(['campaignId', 'flashbackDraft', 'signal']),
      DiscussNextBeat: Object.freeze(['campaignId', 'question', 'exchanges', 'currentDraft', 'flashbackDraft', 'signal']),
    }),
    ExchangeKeys: Object.freeze(['question', 'say', 'draft']),
    Types: Object.freeze({
      String: 'string',
      Object: 'object',
      Function: 'function',
    }),
    Messages: Object.freeze({
      InvalidStore: 'store must be a valid StoryStore instance.',
      InvalidClient: 'client must be null or an OpenRouterClient with complete().',
      InvalidScribeService: 'scribeService must be a valid ScribeService instance.',
      InvalidModelProvider: 'modelProvider must be null or a function.',
      InvalidModelCatalog: 'modelCatalog must be null or an object with contextLength().',
      InvalidCampaignId: 'campaignId must be a non-empty string.',
      InvalidExcludeThreadIds: 'excludeThreadIds must be an array.',
      CampaignNotFoundPrefix: 'Campaign not found: ',
      ClientRequired: 'OpenRouterClient is required for MuseService.',
      ModelNotConfigured: 'Muse model is not configured.',
      InvalidSuggestionFormat: 'Muse returned an invalid suggestion format.',
      InvalidReplyOptions: 'Muse could not draft reply options.',
      InvalidQuestion: 'question must be null or a string.',
      InvalidExchanges: 'exchanges must be an array.',
      InvalidExchange: 'Each exchange must be a plain object with question (string), say (non-empty string) and draft (string or null).',
      InvalidCurrentDraft: 'currentDraft must be null or a string.',
      InvalidDiscussion: 'Could not get an answer.',
      BudgetExceededPrefix: 'Muse mandatory prompt exceeds context budget for model ',
      FlashbackSuggestEventDisabled: 'Story event suggestions are disabled during a flashback.',
      FlashbackPlayerAbsentRepliesDisabled: 'The player character is not in this flashback and cannot suggest replies.',
      OptionsObjectPrefix: 'Options must be a plain object for ',
      OptionsSymbolPrefix: 'Options must not contain symbol keys for ',
      UnknownOptionKeyPrefix: 'Unexpected option key for ',
      Period: '.',
    }),
    /**
     * @returns {RegExp}
     */
    get StripPrefixPattern() {
      return /^(?:@(?:\s*narrator)?|narrator):\s*/i;
    },
    /**
     * @returns {RegExp}
     */
    get WhitespacePattern() {
      return /\s+/g;
    },
  });

  static SuggestPrompt = Object.freeze([
    'You help a storyteller keep an ongoing adult fiction roleplay moving. You do not continue the whole scene yourself.',
    'You receive <campaign>, <scene>, <target> (one open campaign hook or story thread), and <recent_messages>.',
    'Write one vivid narrator event, at most 40 words, that pulls the <target> hook or thread into the current scene as an arrival, discovery, interruption, message, or consequence that characters must react to.',
    'Fit the scene, match the campaign tone, contradict nothing in <recent_messages>, and NEVER speak, act, or decide for the player character.',
    'Output strictly one XML tag with no prefix or commentary outside it:',
    '<suggestion>One vivid narrator event (at most 40 words).</suggestion>',
    ...ContentGuidance.logicLines(),
  ]).join('\n');

  static ReplyOptionsPrompt = Object.freeze([
    'You help a player draft their next message in an ongoing adult fiction roleplay.',
    'You receive <campaign>, optional <player> character details, the observable <scene>, and <recent_messages> containing ONLY what the player character knows.',
    'Write 3 distinct candidate messages FROM THE PLAYER\'S PERSPECTIVE, varying approach or tone (for example: direct/inquisitive, cautious/observant, bold/action-oriented).',
    'Match the player card voice and quirks (when provided) and the campaign tone, using "spoken dialogue" and *actions* naturally. Keep each option concise (1 to 4 sentences).',
    'NEVER invent hidden secrets the player does not know and NEVER write replies for other characters.',
    'Output strictly 3 tags with no text before or after them:',
    '<option label="2-4 word cue">Candidate player message</option>',
    '<option label="2-4 word cue">Candidate player message</option>',
    '<option label="2-4 word cue">Candidate player message</option>',
    ...ContentGuidance.logicLines(),
  ]).join('\n');

  static DiscussPrompt = Object.freeze([
    'You are the player\'s writing partner in an ongoing adult fiction roleplay. You talk with the player out of character about the scene and where to take it. You do not continue the scene yourself.',
    'You receive <campaign>, optional <player> character details, the observable <scene>, <recent_messages> containing ONLY what the player character knows, an optional <current_draft> with what the player has started typing in the composer, an optional <talk> with what you and the player have said so far, and the player\'s <question>.',
    'Answer <question> directly like a sharp co-writer across the table, grounded in what just happened in <recent_messages>. When the player asks how to move the scene along or what the next beat should be, suggest a concrete next beat and briefly say why it works. When the player asks an open question, compares angles, or asks about <current_draft>, answer that directly. Keep it concise and focused. When <talk> shows the player pushed back on an earlier idea, offer a different angle instead of repeating it.',
    'When a concrete player message fits your advice, include one in <draft> FROM THE PLAYER\'S PERSPECTIVE: match the player card voice and quirks (when provided) and the campaign tone, use "spoken dialogue" and *actions* naturally, and keep it concise (1 to 4 sentences). If the player asked a general question or no message fits yet, leave <draft> out.',
    'NEVER invent hidden secrets the player does not know, NEVER write replies for other characters, and NEVER decide how other characters react.',
    'Output strictly these tags with no text before or after them:',
    '<say>Your concise response to the player</say>',
    '<draft>Optional candidate player message</draft>',
    ...ContentGuidance.logicLines(),
  ]).join('\n');

  #store;
  #client;
  #scribeService;
  #modelProvider;
  #modelCatalog;

  /**
   * @param {{store: object, client?: object | null, scribeService: object, modelProvider?: ((context: {stage: string, campaignId: string}) => string | Promise<string>) | null, modelCatalog?: {contextLength: (modelId: string) => number | null} | null}} [options]
   * @throws {TypeError}
   */
  constructor({ store, client = null, scribeService, modelProvider = null, modelCatalog = null } = {}) {
    const settings = MuseService.Settings;
    const types = settings.Types;
    const messages = settings.Messages;
    if (store === null || typeof store !== types.Object) {
      throw new TypeError(messages.InvalidStore);
    }
    if (client !== null && (typeof client !== types.Object || typeof client.complete !== types.Function)) {
      throw new TypeError(messages.InvalidClient);
    }
    if (
      scribeService === null ||
      typeof scribeService !== types.Object ||
      typeof scribeService.loadState !== types.Function
    ) {
      throw new TypeError(messages.InvalidScribeService);
    }
    if (modelProvider !== null && typeof modelProvider !== types.Function) {
      throw new TypeError(messages.InvalidModelProvider);
    }
    if (
      modelCatalog !== null &&
      (typeof modelCatalog !== types.Object || Array.isArray(modelCatalog) || typeof modelCatalog.contextLength !== types.Function)
    ) {
      throw new TypeError(messages.InvalidModelCatalog);
    }
    this.#store = store;
    this.#client = client;
    this.#scribeService = scribeService;
    this.#modelProvider = modelProvider;
    this.#modelCatalog = modelCatalog;
  }

  /**
   * @param {string} text
   * @returns {string}
   */
  static #stripOuterQuotes(text) {
    const settings = MuseService.Settings;
    let current = text.trim();
    while (current.length >= settings.MinQuoteLength) {
      let unwrapped = false;
      for (const [openQuote, closeQuote] of settings.OuterQuotePairs) {
        if (current.startsWith(openQuote) && current.endsWith(closeQuote)) {
          const inner = current.slice(settings.One, -settings.One);
          if (!inner.includes(closeQuote)) {
            current = inner.trim();
            unwrapped = true;
            break;
          }
        }
      }
      if (!unwrapped) {
        break;
      }
    }
    return current;
  }

  /**
   * @param {unknown} rawText
   * @returns {string | null}
   * @throws {TypeError | RangeError}
   */
  static parseSuggestion(rawText) {
    const settings = MuseService.Settings;
    if (typeof rawText !== settings.Types.String) {
      return null;
    }
    const tags = TagReader.read(rawText, settings.Tag.Suggestion);
    for (const tag of tags) {
      const strippedQuotes = MuseService.#stripOuterQuotes(tag.body);
      const strippedPrefix = strippedQuotes.replace(settings.StripPrefixPattern, settings.EmptyText);
      const cleaned = MuseService.#stripOuterQuotes(strippedPrefix).trim();
      if (cleaned.length > settings.Zero) {
        return cleaned;
      }
    }
    return null;
  }

  /**
   * @param {unknown} rawText
   * @returns {ReadonlyArray<Readonly<{label: string, text: string}>>}
   * @throws {TypeError | RangeError}
   */
  static parseReplyOptions(rawText) {
    const settings = MuseService.Settings;
    if (typeof rawText !== settings.Types.String) {
      return Object.freeze([]);
    }
    const tags = TagReader.read(rawText, settings.Tag.Option);
    const options = [];
    const seenKeys = new Set();
    for (const tag of tags) {
      if (options.length >= settings.MaxReplyOptions) {
        break;
      }
      const body = tag.body.trim();
      if (body.length === settings.Zero) {
        continue;
      }
      const dedupeKey = body.replace(settings.WhitespacePattern, settings.Space).toLowerCase();
      if (seenKeys.has(dedupeKey)) {
        continue;
      }
      seenKeys.add(dedupeKey);
      const rawLabel = tag.attributes[settings.Attr.Label];
      const trimmedLabel = typeof rawLabel === settings.Types.String ? rawLabel.trim() : settings.EmptyText;
      const label = trimmedLabel.length > settings.Zero
        ? trimmedLabel
        : `${settings.Labels.OptionPrefix}${options.length + settings.One}`;
      options.push(Object.freeze({ label, text: body }));
    }
    return Object.freeze(options);
  }

  /**
   * @param {unknown} rawText
   * @returns {Readonly<{say: string, draft: string | null}> | null}
   * @throws {TypeError | RangeError}
   */
  static parseDiscussion(rawText) {
    const settings = MuseService.Settings;
    if (typeof rawText !== settings.Types.String) {
      return null;
    }
    let say = null;
    const sayTags = TagReader.read(rawText, settings.Tag.Say);
    for (const tag of sayTags) {
      const body = tag.body.trim();
      if (body.length > settings.Zero) {
        say = body;
        break;
      }
    }
    if (say === null) {
      return null;
    }
    let draft = null;
    const draftTags = TagReader.read(rawText, settings.Tag.Draft);
    for (const tag of draftTags) {
      const body = tag.body.trim();
      if (body.length > settings.Zero) {
        draft = body;
        break;
      }
    }
    return Object.freeze({ say, draft });
  }

  /**
   * @param {unknown} question
   * @param {unknown} exchanges
   * @param {unknown} [currentDraft]
   * @returns {void}
   * @throws {TypeError}
   */
  static assertDiscussionInput(question, exchanges, currentDraft = null) {
    const settings = MuseService.Settings;
    const types = settings.Types;
    const messages = settings.Messages;
    if (question !== null && typeof question !== types.String) {
      throw new TypeError(messages.InvalidQuestion);
    }
    if (!Array.isArray(exchanges)) {
      throw new TypeError(messages.InvalidExchanges);
    }
    if (currentDraft !== null && typeof currentDraft !== types.String) {
      throw new TypeError(messages.InvalidCurrentDraft);
    }
    for (const exchange of exchanges) {
      if (!CharacterCard.isPlainObject(exchange)) {
        throw new TypeError(messages.InvalidExchange);
      }
      if (Object.getOwnPropertySymbols(exchange).length > settings.Zero) {
        throw new TypeError(messages.InvalidExchange);
      }
      const keys = Object.keys(exchange);
      if (keys.length !== settings.ExchangeKeys.length) {
        throw new TypeError(messages.InvalidExchange);
      }
      for (const key of keys) {
        if (!settings.ExchangeKeys.includes(key)) {
          throw new TypeError(messages.InvalidExchange);
        }
      }
      if (typeof exchange.question !== types.String) {
        throw new TypeError(messages.InvalidExchange);
      }
      if (typeof exchange.say !== types.String || exchange.say.trim().length === settings.Zero) {
        throw new TypeError(messages.InvalidExchange);
      }
      if (exchange.draft !== null && typeof exchange.draft !== types.String) {
        throw new TypeError(messages.InvalidExchange);
      }
    }
  }

  /**
   * @param {{hooks: ReadonlyArray<object>, state?: object | null, presentSubjectIds?: ReadonlySet<string> | null, excludeThreadIds?: ReadonlyArray<string>}} options
   * @returns {Readonly<{id: string, title: string, sourceKind: string, hook: object | null, thread: object | null}> | null}
   */
  static selectCandidate({ hooks, state = null, presentSubjectIds = null, excludeThreadIds = [] }) {
    const settings = MuseService.Settings;
    const excludeSet = new Set(excludeThreadIds);

    const activeHooks = [];
    const unusedHooks = [];
    for (const hook of hooks) {
      const candidateId = `${settings.HookIdPrefix}${hook.id}`;
      if (excludeSet.has(candidateId)) {
        continue;
      }
      if (hook.status === HookStatus.Active) {
        activeHooks.push(
          Object.freeze({
            id: candidateId,
            title: hook.text,
            sourceKind: settings.SourceKind.Hook,
            hook,
            thread: null,
          }),
        );
      } else if (hook.status === HookStatus.Unused) {
        unusedHooks.push(
          Object.freeze({
            id: candidateId,
            title: hook.text,
            sourceKind: settings.SourceKind.Hook,
            hook,
            thread: null,
          }),
        );
      }
    }

    const relevantThreads = [];
    const remainingThreads = [];
    if (state !== null && Array.isArray(state.threads)) {
      const openThreads = state.threads.filter((threadEntry) => {
        return threadEntry.closed === null && !excludeSet.has(threadEntry.id);
      });
      const worldSubjectIds = new Set();
      if (Array.isArray(state.subjects)) {
        for (const subject of state.subjects) {
          if (subject.kind === ScribeCategory.SubjectKinds.World) {
            worldSubjectIds.add(subject.id);
          }
        }
      }
      const nonWorldPresent = new Set();
      if (presentSubjectIds !== null) {
        for (const subjectId of presentSubjectIds) {
          if (!worldSubjectIds.has(subjectId)) {
            nonWorldPresent.add(subjectId);
          }
        }
      }
      for (const threadEntry of openThreads) {
        const isRelevant = nonWorldPresent.size > settings.Zero && ScribeAnalyzer.select(
          state,
          threadEntry.text,
          settings.EmptyText,
          settings.Zero,
        ).some((subjectId) => nonWorldPresent.has(subjectId));
        const candidate = Object.freeze({
          id: threadEntry.id,
          title: threadEntry.text,
          sourceKind: settings.SourceKind.Thread,
          hook: null,
          thread: threadEntry,
        });
        if (isRelevant) {
          relevantThreads.push(candidate);
        } else {
          remainingThreads.push(candidate);
        }
      }
    }

    const orderedCandidates = [
      ...activeHooks,
      ...relevantThreads,
      ...unusedHooks,
      ...remainingThreads,
    ];
    return orderedCandidates.length > settings.Zero ? orderedCandidates[settings.Zero] : null;
  }

  /**
   * @param {unknown} options
   * @param {ReadonlyArray<string>} allowedKeys
   * @param {string} contextLabel
   * @returns {void}
   * @throws {TypeError}
   */
  #assertPlainOptions(options, allowedKeys, contextLabel) {
    const settings = MuseService.Settings;
    const messages = settings.Messages;
    if (!CharacterCard.isPlainObject(options)) {
      throw new TypeError(`${messages.OptionsObjectPrefix}${contextLabel}${messages.Period}`);
    }
    if (Object.getOwnPropertySymbols(options).length > settings.Zero) {
      throw new TypeError(`${messages.OptionsSymbolPrefix}${contextLabel}${messages.Period}`);
    }
    for (const key of Object.keys(options)) {
      if (!allowedKeys.includes(key)) {
        throw new TypeError(`${messages.UnknownOptionKeyPrefix}${contextLabel}${settings.ColonSpace}${key}`);
      }
    }
  }

  /**
   * @param {string} campaignId
   * @param {number} targetCount
   * @returns {Array<object>}
   * @throws {Error}
   */
  #loadRecentNonFlashbackTurns(campaignId, targetCount) {
    const settings = MuseService.Settings;
    const collected = [];
    let beforeSeq = null;
    while (collected.length < targetCount) {
      const page = this.#store.listTurns(campaignId, {
        limit: settings.NonFlashbackPageSize,
        beforeSeq,
      });
      const items = Array.isArray(page?.items) ? page.items : [];
      for (const turn of items) {
        if (turn.flashbackId === null || turn.flashbackId === undefined) {
          collected.push(turn);
          if (collected.length >= targetCount) {
            break;
          }
        }
      }
      const nextCursor = page?.nextCursor ?? null;
      if (collected.length >= targetCount || nextCursor === null) {
        break;
      }
      beforeSeq = nextCursor;
    }
    return collected.reverse();
  }

  /**
   * @param {string} campaignId
   * @returns {Array<object>}
   * @throws {Error}
   */
  #listAllCharacters(campaignId) {
    const settings = MuseService.Settings;
    if (typeof this.#scribeService?.listAllCharacters === settings.Types.Function) {
      return this.#scribeService.listAllCharacters(campaignId);
    }
    const characters = [];
    let after = null;
    while (true) {
      const page = this.#store.listCharacters(campaignId, {
        includeArchived: true,
        limit: settings.NonFlashbackPageSize,
        after,
      });
      const items = Array.isArray(page?.items) ? page.items : [];
      characters.push(...items);
      const nextCursor = page?.nextCursor ?? null;
      if (nextCursor === null) {
        break;
      }
      after = nextCursor;
    }
    return characters;
  }

  /**
   * @param {string} campaignId
   * @returns {Array<object>}
   * @throws {Error}
   */
  #loadActiveEncounterNpcs(campaignId) {
    const types = MuseService.Settings.Types;
    return this.#store
      .listAllEncounterNpcs(campaignId)
      .filter((npc) => npc !== null && typeof npc === types.Object && npc.active === true);
  }

  /**
   * @param {string} campaignId
   * @param {number} maxTokensCap
   * @returns {Promise<Readonly<{model: string, sampling: object, fallbackModel: string | null, fallbackSampling: object, maxTokens: number}>>}
   * @throws {Error}
   */
  async #resolveExecutionConfig(campaignId, maxTokensCap) {
    const settings = MuseService.Settings;
    const types = settings.Types;
    const messages = settings.Messages;
    if (this.#client === null) {
      throw new Error(messages.ClientRequired);
    }
    const storeSettings = this.#store.getSettings();
    const resolved = CampaignModelSettings.resolveForCampaign(this.#store, campaignId, storeSettings);
    const slotNames = CampaignModelSettings.Settings.SlotNames;
    const museSlot = slotNames.Muse;
    const rawModel = this.#modelProvider !== null
      ? await this.#modelProvider({ stage: SpendStage.Muse, campaignId })
      : resolved.models[museSlot];
    if (typeof rawModel !== types.String || rawModel.trim().length === settings.Zero) {
      throw new Error(messages.ModelNotConfigured);
    }
    const model = rawModel.trim();
    const sampling = resolved.sampling[museSlot];
    const logicFallbackSlot = slotNames.LogicFallback;
    const rawFallbackModel = resolved.models[logicFallbackSlot];
    const fallbackModel =
      typeof rawFallbackModel === types.String && rawFallbackModel.trim().length > settings.Zero
        ? rawFallbackModel.trim()
        : null;
    const fallbackSampling = resolved.sampling[logicFallbackSlot]
      ?? CampaignModelSettings.Settings.DefaultSampling[logicFallbackSlot];
    const replyReserve = Number.isInteger(storeSettings.replyReserve) && storeSettings.replyReserve > settings.Zero
      ? storeSettings.replyReserve
      : settings.DefaultReplyReserve;
    const maxTokens = Math.min(replyReserve, maxTokensCap);
    return Object.freeze({ model, sampling, fallbackModel, fallbackSampling, maxTokens });
  }

  /**
   * @param {{campaign: object, campaignId: string, execution: Readonly<{model: string, sampling: object, fallbackModel: string | null, fallbackSampling: object, maxTokens: number}>, basePrompt: string, buildUserPrompt: (recentSlice: ReadonlyArray<string>) => string, entries: ReadonlyArray<string>, baseAction: string, signal: AbortSignal | null}} options
   * @returns {Promise<Readonly<{completion: object, finalModel: string, finalSampling: object, systemPrompt: string, userPrompt: string, budget: ReturnType<typeof RequestBudget.create>}>>}
   * @throws {Error}
   */
  async #completeWithRefusalRouting({
    campaign,
    campaignId,
    execution,
    basePrompt,
    buildUserPrompt,
    entries,
    baseAction,
    signal,
  }) {
    const settings = MuseService.Settings;
    const refusalPolicy = RefusalPolicy.isValid(campaign.refusalPolicy)
      ? campaign.refusalPolicy
      : RefusalPolicy.Default;
    const routed = await RefusalRouter.run({
      policy: refusalPolicy,
      primaryModel: execution.model,
      primarySampling: execution.sampling,
      fallbackModel: execution.fallbackModel,
      fallbackSampling: execution.fallbackSampling,
      expectXmlTags: true,
      stage: SpendStage.Muse,
      signal,
      executeAttempt: async ({ model: attemptModel, sampling: attemptSampling, nonExplicit, action }) => {
        const attemptSystemPrompt = ContentGuidance.withLogicRetry(basePrompt, nonExplicit);
        const contextLength = this.#modelCatalog === null ? null : this.#modelCatalog.contextLength(attemptModel);
        const charsPerToken = RequestBudget.charsPerToken({ store: this.#store, model: attemptModel });
        const attemptBudget = RequestBudget.create({
          contextLength,
          replyReserve: execution.maxTokens,
          charsPerToken,
        });
        const attemptUserPrompt = this.#fitRecentMessages({
          budget: attemptBudget,
          systemPrompt: attemptSystemPrompt,
          buildUserPrompt,
          entries,
          model: attemptModel,
        });
        const attemptCompletion = await this.#client.complete({
          model: attemptModel,
          messages: [
            { role: settings.RoleSystem, content: attemptSystemPrompt },
            { role: settings.RoleUser, content: attemptUserPrompt },
          ],
          temperature: attemptSampling.temperature,
          minP: attemptSampling.minP,
          frequencyPenalty: attemptSampling.frequencyPenalty,
          presencePenalty: attemptSampling.presencePenalty,
          reasoning: attemptSampling.reasoning,
          maxTokens: execution.maxTokens,
          stage: SpendStage.Muse,
          campaignId,
          logContext: Object.freeze({ action: action ?? baseAction }),
          signal,
        });
        return {
          ...attemptCompletion,
          systemPrompt: attemptSystemPrompt,
          userPrompt: attemptUserPrompt,
          budget: attemptBudget,
        };
      },
    });
    return Object.freeze({
      completion: routed.result,
      finalModel: routed.finalModel,
      finalSampling: routed.finalSampling,
      systemPrompt: routed.result.systemPrompt,
      userPrompt: routed.result.userPrompt,
      budget: routed.result.budget,
    });
  }

  /**
   * @param {{budget: {limitTokens: number | null, estimate: (text: string) => number, fits: (usedTokens: number, text: string) => boolean}, systemPrompt: string, buildUserPrompt: (recentSlice: ReadonlyArray<string>) => string, entries: ReadonlyArray<string>, model: string}} options
   * @returns {string}
   * @throws {RangeError}
   */
  #fitRecentMessages({ budget, systemPrompt, buildUserPrompt, entries, model }) {
    const settings = MuseService.Settings;
    const systemTokens = budget.estimate(systemPrompt);
    const mandatoryPrompt = buildUserPrompt([]);
    if (!budget.fits(systemTokens, mandatoryPrompt)) {
      throw new RangeError(`${settings.Messages.BudgetExceededPrefix}${model}${settings.Messages.Period}`);
    }
    const kept = [];
    for (let entryIndex = entries.length - settings.One; entryIndex >= settings.Zero; entryIndex -= settings.One) {
      const candidateSlice = [entries[entryIndex], ...kept];
      if (budget.fits(systemTokens, buildUserPrompt(candidateSlice))) {
        kept.unshift(entries[entryIndex]);
      } else {
        break;
      }
    }
    return buildUserPrompt(kept);
  }

  /**
   * @param {{campaign: object, includeSecret: boolean}} options
   * @returns {ReadonlyArray<string>}
   * @throws {TypeError | RangeError}
   */
  #formatCampaignBlock({ campaign, includeSecret }) {
    const settings = MuseService.Settings;
    const labels = settings.Labels;
    const types = settings.Types;
    const lines = [];
    const premise = typeof campaign.premise === types.String ? campaign.premise.trim() : settings.EmptyText;
    if (premise.length > settings.Zero) {
      lines.push(`${labels.Premise}${settings.ColonSpace}${premise}`);
    }
    if (includeSecret) {
      const secretPremise = typeof campaign.secretPremise === types.String
        ? campaign.secretPremise.trim()
        : settings.EmptyText;
      if (secretPremise.length > settings.Zero) {
        lines.push(...TagBlock.wrapTextIfAny(settings.Tag.StorytellerSecret, secretPremise));
      }
    }
    const styleNotes = typeof campaign.styleNotes === types.String ? campaign.styleNotes.trim() : settings.EmptyText;
    if (styleNotes.length > settings.Zero) {
      lines.push(`${labels.StyleNotes}${settings.ColonSpace}${styleNotes}`);
    }
    const activeStyle = campaign.sceneState !== null &&
      typeof campaign.sceneState === types.Object &&
      typeof campaign.sceneState.style === types.String
      ? campaign.sceneState.style
      : SceneStyle.None;
    const toneText = activeStyle !== SceneStyle.None &&
      campaign.sceneStyles !== null &&
      typeof campaign.sceneStyles === types.Object &&
      typeof campaign.sceneStyles[activeStyle] === types.String
      ? campaign.sceneStyles[activeStyle].trim()
      : settings.EmptyText;
    if (toneText.length > settings.Zero) {
      lines.push(`${labels.Tone}${settings.ColonSpace}${toneText}`);
    }
    if (typeof campaign.prosePov === types.String && ProsePov.AllValues.includes(campaign.prosePov)) {
      lines.push(`${labels.ProsePov}${settings.ColonSpace}${ProsePov.label(campaign.prosePov)}`);
    }
    if (typeof campaign.proseTense === types.String && ProseTense.AllValues.includes(campaign.proseTense)) {
      lines.push(`${labels.ProseTense}${settings.ColonSpace}${ProseTense.label(campaign.proseTense)}`);
    }
    return TagBlock.wrapIfAny(settings.Tag.Campaign, lines);
  }

  /**
   * @param {{sceneState: object | null, situation: string, charactersById: Map<string, object>, activeNpcs: ReadonlyArray<object>, observableOnly: boolean}} options
   * @returns {ReadonlyArray<string>}
   * @throws {TypeError | RangeError}
   */
  #formatSceneBlock({ sceneState, situation, charactersById, activeNpcs, observableOnly }) {
    const settings = MuseService.Settings;
    const labels = settings.Labels;
    const types = settings.Types;
    const lines = [];

    if (sceneState !== null && typeof sceneState === types.Object) {
      if (sceneState.flashback !== null && typeof sceneState.flashback === types.Object) {
        const rawEra = typeof sceneState.flashback.eraLabel === types.String
          ? sceneState.flashback.eraLabel.trim()
          : settings.EmptyText;
        lines.push(`${labels.EraPrefix}${rawEra.length > settings.Zero ? rawEra : labels.FlashbackDefaultEra}`);
      } else {
        const dayNumber = Number.isInteger(sceneState.day) && sceneState.day >= settings.One
          ? sceneState.day
          : settings.One;
        const dayOfWeek = typeof sceneState.dayOfWeek === types.String && sceneState.dayOfWeek.trim().length > settings.Zero
          ? `${settings.OpenParen}${sceneState.dayOfWeek.trim()}${settings.CloseParen}`
          : settings.EmptyText;
        const timeLabel = typeof sceneState.timeLabel === types.String && sceneState.timeLabel.trim().length > settings.Zero
          ? `${settings.CommaSpace}${sceneState.timeLabel.trim()}`
          : settings.EmptyText;
        lines.push(`${labels.DayPrefix}${dayNumber}${dayOfWeek}${timeLabel}`);
      }

      const location = typeof sceneState.location === types.String && sceneState.location.trim().length > settings.Zero
        ? sceneState.location.trim()
        : labels.CurrentScene;
      lines.push(`${labels.Location}${settings.ColonSpace}${location}`);

      if (typeof sceneState.setting === types.String && SceneSetting.AllValues.includes(sceneState.setting)) {
        lines.push(`${labels.Setting}${settings.ColonSpace}${SceneSetting.label(sceneState.setting)}`);
      }
      if (typeof sceneState.busyLevel === types.String && BusyLevel.AllValues.includes(sceneState.busyLevel)) {
        lines.push(`${labels.Busy}${settings.ColonSpace}${BusyLevel.label(sceneState.busyLevel)}`);
      }
      if (sceneState.sceneType === SceneType.Public || sceneState.sceneType === SceneType.Private) {
        lines.push(`${labels.SceneType}${settings.ColonSpace}${SceneType.label(sceneState.sceneType)}`);
      }
      if (situation.length > settings.Zero) {
        lines.push(`${labels.Situation}${settings.ColonSpace}${situation}`);
      }
      if (Array.isArray(sceneState.facts)) {
        const factLines = sceneState.facts
          .filter((fact) => {
            return (
              fact !== null &&
              typeof fact === types.Object &&
              typeof fact.key === types.String &&
              typeof fact.text === types.String &&
              fact.key.trim().length > settings.Zero &&
              fact.text.trim().length > settings.Zero
            );
          })
          .map((fact) => `${settings.BulletPrefix}${fact.key.trim()}${settings.ColonSpace}${fact.text.trim()}`);
        if (factLines.length > settings.Zero) {
          lines.push(labels.SceneFacts, ...factLines);
        }
      }
      if (Array.isArray(sceneState.presentIds) && sceneState.presentIds.length > settings.Zero) {
        const presentNames = sceneState.presentIds
          .map((characterId) => charactersById.get(characterId)?.name ?? settings.EmptyText)
          .filter((name) => name.length > settings.Zero);
        if (presentNames.length > settings.Zero) {
          lines.push(`${labels.Present}${settings.ColonSpace}${presentNames.join(settings.CommaSpace)}`);
        }
      }
      if (Array.isArray(sceneState.remoteIds) && sceneState.remoteIds.length > settings.Zero) {
        const remoteNames = sceneState.remoteIds
          .map((characterId) => charactersById.get(characterId)?.name ?? settings.EmptyText)
          .filter((name) => name.length > settings.Zero);
        if (remoteNames.length > settings.Zero) {
          lines.push(`${labels.Remote}${settings.ColonSpace}${remoteNames.join(settings.CommaSpace)}`);
        }
      }
    } else if (situation.length > settings.Zero) {
      lines.push(`${labels.Situation}${settings.ColonSpace}${situation}`);
    }

    if (activeNpcs.length > settings.Zero) {
      const npcLines = activeNpcs.map((npc) => {
        const displayName = typeof npc.name === types.String && npc.name.trim().length > settings.Zero
          ? npc.name.trim()
          : (typeof npc.handle === types.String && npc.handle.trim().length > settings.Zero
            ? npc.handle.trim()
            : labels.UnnamedNpc);
        const detailFields = observableOnly
          ? [
              [labels.NpcSpecies, npc.species],
              [labels.NpcGender, npc.gender],
              [labels.NpcAge, npc.age],
              [labels.NpcRole, npc.role],
              [labels.NpcDemeanor, npc.demeanor],
              [labels.NpcStatus, npc.status],
              [labels.NpcAppearance, npc.appearance],
            ]
          : [
              [labels.NpcSpecies, npc.species],
              [labels.NpcRole, npc.role],
              [labels.NpcDemeanor, npc.demeanor],
              [labels.NpcStatus, npc.status],
              [labels.NpcManner, npc.manner],
              [labels.NpcWants, npc.wants],
              [labels.NpcLimit, npc.limit],
            ];
        const details = detailFields
          .filter(([, rawValue]) => typeof rawValue === types.String && rawValue.trim().length > settings.Zero)
          .map(([fieldLabel, rawValue]) => `${fieldLabel}${settings.ColonSpace}${rawValue.trim()}`);
        return details.length > settings.Zero
          ? `${settings.BulletPrefix}${displayName}${settings.PipeSeparator}${details.join(settings.PipeSeparator)}`
          : `${settings.BulletPrefix}${displayName}`;
      });
      lines.push(labels.ActiveEncounters, ...npcLines);
    }

    return TagBlock.wrapIfAny(settings.Tag.Scene, lines);
  }

  /**
   * @param {{campaignId: string, excludeThreadIds?: ReadonlyArray<string>, signal?: AbortSignal | null}} [options]
   * @returns {Promise<Readonly<{threadId: string, threadTitle: string, sourceKind: string, text: string}> | null>}
   * @throws {Error}
   */
  async suggestDevelopment(options = {}) {
    const settings = MuseService.Settings;
    const types = settings.Types;
    const labels = settings.Labels;
    const messagesConfig = settings.Messages;

    this.#assertPlainOptions(options, settings.OptionKeys.SuggestDevelopment, settings.SuggestContextLabel);
    const { campaignId, excludeThreadIds = [], signal = null } = options;

    if (typeof campaignId !== types.String || campaignId.trim().length === settings.Zero) {
      throw new RangeError(messagesConfig.InvalidCampaignId);
    }
    if (!Array.isArray(excludeThreadIds)) {
      throw new TypeError(messagesConfig.InvalidExcludeThreadIds);
    }
    AbortError.requireSignal(signal);
    AbortError.throwIfAborted(signal, AbortError.Settings.RequestMessage);

    const campaign = this.#store.getCampaign(campaignId);
    if (campaign === null) {
      throw new Error(`${messagesConfig.CampaignNotFoundPrefix}${campaignId}`);
    }
    if (
      campaign.sceneState !== null &&
      typeof campaign.sceneState === types.Object &&
      campaign.sceneState.flashback !== null &&
      campaign.sceneState.flashback !== undefined
    ) {
      throw new ConflictError(messagesConfig.FlashbackSuggestEventDisabled);
    }

    const hooks = this.#store.listCampaignHooks(campaignId);
    const activeNpcs = this.#loadActiveEncounterNpcs(campaignId);
    const isSolo = campaign.campaignType === CampaignType.Solo;

    let state = null;
    let recentMessageEntries = [];
    let charactersById = new Map();
    let presentSubjectIds = new Set();
    let latestSituation = settings.EmptyText;

    if (isSolo) {
      const recentTurns = this.#loadRecentNonFlashbackTurns(campaignId, settings.SuggestRecentLimit);
      const playerChar = typeof campaign.playerCharacterId === types.String && campaign.playerCharacterId.length > settings.Zero
        ? this.#store.getCharacter(campaignId, campaign.playerCharacterId)
        : null;
      if (playerChar !== null) {
        charactersById.set(playerChar.id, playerChar);
      }
      const adapted = ScribeIntakeAdapter.fromTurns(recentTurns, {
        playerCharacterId: campaign.playerCharacterId ?? null,
        playerName: playerChar?.name ?? null,
      });
      recentMessageEntries = adapted.messages
        .filter((message) => typeof message.text === types.String && message.text.length > settings.Zero)
        .map((message) => `${settings.PositionOpen}${message.position}${settings.PositionClose}${message.text}`);
      const latestTurn = recentTurns.at(-settings.One) ?? null;
      if (
        latestTurn !== null &&
        latestTurn.directorPlan !== null &&
        typeof latestTurn.directorPlan === types.Object &&
        typeof latestTurn.directorPlan.situation === types.String
      ) {
        latestSituation = latestTurn.directorPlan.situation.trim();
      }
    } else {
      const loaded = this.#scribeService.loadState(campaignId);
      state = loaded.state;
      const allCharacters = this.#listAllCharacters(campaignId);
      charactersById = new Map(allCharacters.map((character) => [character.id, character]));
      const latestPresentScene = Array.isArray(state.scenes)
        ? (state.scenes.findLast((scene) => scene.flashback !== true) ?? null)
        : null;
      if (campaign.sceneState !== null && typeof campaign.sceneState === types.Object) {
        for (const idList of [campaign.sceneState.presentIds, campaign.sceneState.remoteIds]) {
          if (!Array.isArray(idList)) {
            continue;
          }
          for (const characterId of idList) {
            const character = charactersById.get(characterId);
            if (character !== undefined && typeof character.scribeSubjectId === types.String && character.scribeSubjectId.length > settings.Zero) {
              presentSubjectIds.add(character.scribeSubjectId);
            }
          }
        }
      } else if (latestPresentScene !== null) {
        for (const attendee of latestPresentScene.present) {
          if (typeof attendee.subject === types.String && attendee.subject.length > settings.Zero) {
            presentSubjectIds.add(attendee.subject);
          }
        }
      }
      const latestTurnSlice = this.#loadRecentNonFlashbackTurns(campaignId, settings.One);
      const latestTurn = latestTurnSlice.at(-settings.One) ?? null;
      if (
        latestTurn !== null &&
        latestTurn.directorPlan !== null &&
        typeof latestTurn.directorPlan === types.Object &&
        typeof latestTurn.directorPlan.situation === types.String &&
        latestTurn.directorPlan.situation.trim().length > settings.Zero
      ) {
        latestSituation = latestTurn.directorPlan.situation.trim();
      } else if (latestPresentScene !== null) {
        if (typeof latestPresentScene.summary === types.String) {
          latestSituation = latestPresentScene.summary.trim();
        }
      }
      recentMessageEntries = loaded.messages
        .filter((message) => message.flashbackId === null || message.flashbackId === undefined)
        .slice(-settings.SuggestRecentLimit)
        .filter((message) => typeof message.text === types.String && message.text.length > settings.Zero)
        .map((message) => `${settings.PositionOpen}${message.position}${settings.PositionClose}${message.text}`);
    }

    const candidate = MuseService.selectCandidate({
      hooks,
      state,
      presentSubjectIds,
      excludeThreadIds,
    });
    if (candidate === null) {
      return null;
    }

    const execution = await this.#resolveExecutionConfig(campaignId, settings.SuggestMaxTokensCap);

    const targetLines = [];
    if (candidate.sourceKind === settings.SourceKind.Hook) {
      const hook = candidate.hook;
      targetLines.push(`${labels.HookSourcePrefix}${hook.code}${settings.CloseParen}`);
      targetLines.push(`${labels.Status}${settings.ColonSpace}${HookStatus.label(hook.status)}`);
      targetLines.push(`${labels.Hook}${settings.ColonSpace}${hook.text}`);
      if (typeof hook.consequence === types.String && hook.consequence.trim().length > settings.Zero) {
        targetLines.push(`${labels.Consequence}${settings.ColonSpace}${hook.consequence.trim()}`);
      }
    } else {
      const threadEntry = candidate.thread;
      targetLines.push(`${labels.ThreadSourcePrefix}${threadEntry.id}${settings.CloseParen}`);
      targetLines.push(`${labels.Thread}${settings.ColonSpace}${threadEntry.text}`);
    }

    const fixedSections = [
      ...this.#formatCampaignBlock({ campaign, includeSecret: true }),
      ...this.#formatSceneBlock({
        sceneState: campaign.sceneState ?? null,
        situation: latestSituation,
        charactersById,
        activeNpcs,
        observableOnly: false,
      }),
      TagBlock.wrap(settings.Tag.Target, targetLines),
    ];

    /**
     * @param {ReadonlyArray<string>} recentSlice
     * @returns {string}
     * @throws {TypeError}
     */
    const buildUserPrompt = (recentSlice) => {
      const recentBody = recentSlice.length > settings.Zero
        ? recentSlice.join(settings.SectionSeparator)
        : labels.None;
      return [
        ...fixedSections,
        TagBlock.wrap(settings.Tag.RecentMessages, [recentBody]),
      ].join(settings.SectionSeparator);
    };

    const routed = await this.#completeWithRefusalRouting({
      campaign,
      campaignId,
      execution,
      basePrompt: MuseService.SuggestPrompt,
      buildUserPrompt,
      entries: recentMessageEntries,
      baseAction: ReplyLogAction.MuseSuggest,
      signal,
    });
    const completion = routed.completion;

    let body = MuseService.parseSuggestion(completion.text);
    if (
      body === null &&
      completion.truncated !== true &&
      typeof completion.text === types.String &&
      completion.text.trim().length > settings.Zero
    ) {
      const repairResult = await FormatRepair.run({
        client: this.#client,
        model: routed.finalModel,
        systemPrompt: routed.systemPrompt,
        originalUserPrompt: routed.userPrompt,
        invalidOutput: completion.text,
        repairInstructions: settings.SuggestRepairLines,
        budget: routed.budget,
        sampling: routed.finalSampling,
        maxTokens: execution.maxTokens,
        stage: SpendStage.Muse,
        campaignId,
        logContext: Object.freeze({ action: ReplyLogAction.MuseSuggestRepair }),
        signal,
      });
      if (
        !repairResult.skippedBudget &&
        repairResult.completion !== null &&
        repairResult.completion.truncated !== true
      ) {
        body = MuseService.parseSuggestion(repairResult.completion.text);
      }
    }

    if (body === null) {
      throw new Error(messagesConfig.InvalidSuggestionFormat);
    }

    return Object.freeze({
      threadId: candidate.id,
      threadTitle: candidate.title,
      sourceKind: candidate.sourceKind,
      text: `${settings.NarratorLinePrefix}${body}`,
    });
  }

  /**
   * @param {{campaignId: unknown, flashbackDraft: object | null, signal: AbortSignal | null, basePrompt: string, tailSections: ReadonlyArray<string>, recentLimit: number, sceneFloor: number | null, baseAction: string, repairAction: string, repairLines: ReadonlyArray<string>, parse: (rawText: unknown) => unknown}} options
   * @returns {Promise<unknown>}
   * @throws {Error}
   */
  async #runPlayerMuse({
    campaignId,
    flashbackDraft,
    signal,
    basePrompt,
    tailSections,
    recentLimit,
    sceneFloor,
    baseAction,
    repairAction,
    repairLines,
    parse,
  }) {
    const settings = MuseService.Settings;
    const types = settings.Types;
    const labels = settings.Labels;
    const messagesConfig = settings.Messages;

    if (typeof campaignId !== types.String || campaignId.trim().length === settings.Zero) {
      throw new RangeError(messagesConfig.InvalidCampaignId);
    }
    AbortError.requireSignal(signal);
    AbortError.throwIfAborted(signal, AbortError.Settings.RequestMessage);

    const campaign = this.#store.getCampaign(campaignId);
    if (campaign === null) {
      throw new Error(`${messagesConfig.CampaignNotFoundPrefix}${campaignId}`);
    }

    const rawPlayer = typeof campaign.playerCharacterId === types.String && campaign.playerCharacterId.length > settings.Zero
      ? this.#store.getCharacter(campaignId, campaign.playerCharacterId)
      : null;
    const playerCharacter = rawPlayer !== null && rawPlayer.archived !== true ? rawPlayer : null;

    const activeFlashback =
      campaign.sceneState !== null && typeof campaign.sceneState === types.Object
        ? (campaign.sceneState.flashback ?? null)
        : null;

    let resolvedDraft = null;
    if (flashbackDraft !== null && flashbackDraft !== undefined) {
      const allCharacters = this.#listAllCharacters(campaignId);
      resolvedDraft = FlashbackDraft.resolve({
        rawDraft: flashbackDraft,
        campaign,
        characters: allCharacters,
      });
      if (
        campaign.campaignType !== CampaignType.Solo &&
        playerCharacter !== null &&
        !resolvedDraft.castIds.includes(playerCharacter.id)
      ) {
        throw new ConflictError(messagesConfig.FlashbackPlayerAbsentRepliesDisabled);
      }
    } else if (
      activeFlashback !== null &&
      campaign.campaignType !== CampaignType.Solo &&
      playerCharacter !== null
    ) {
      const activePresentIds = Array.isArray(campaign.sceneState.presentIds) ? campaign.sceneState.presentIds : [];
      const activeRemoteIds = Array.isArray(campaign.sceneState.remoteIds) ? campaign.sceneState.remoteIds : [];
      if (!activePresentIds.includes(playerCharacter.id) && !activeRemoteIds.includes(playerCharacter.id)) {
        throw new ConflictError(messagesConfig.FlashbackPlayerAbsentRepliesDisabled);
      }
    }

    const execution = await this.#resolveExecutionConfig(campaignId, settings.RepliesMaxTokensCap);

    let effectiveSceneState = campaign.sceneState ?? null;
    let effectiveCampaign = campaign;
    let activeNpcs = [];
    let recentTurns = [];
    let flashbackFrameBlock = settings.EmptyText;

    if (activeFlashback !== null) {
      activeNpcs = this.#loadActiveEncounterNpcs(campaignId);
      recentTurns = this.#store
        .listFlashbackTurns(campaignId, activeFlashback.id)
        .slice(-recentLimit);
      const rawLocation = typeof effectiveSceneState.location === types.String
        ? effectiveSceneState.location.trim()
        : settings.EmptyText;
      flashbackFrameBlock = FlashbackFrame.formatBlock({
        mode: activeFlashback.mode,
        povName: activeFlashback.povName,
        eraLabel: activeFlashback.eraLabel,
        location: rawLocation.length > settings.Zero ? rawLocation : labels.FlashbackLocationFallback,
      });
    } else if (resolvedDraft !== null) {
      const effectiveLocation = resolvedDraft.location.length > settings.Zero
        ? resolvedDraft.location
        : labels.FlashbackLocationFallback;
      effectiveSceneState = {
        ...(campaign.sceneState ?? {}),
        location: effectiveLocation,
        sceneType: SceneType.Private,
        busyLevel: null,
        setting: null,
        facts: [],
        presentIds: resolvedDraft.castIds,
        remoteIds: [],
        style: SceneStyle.None,
        pinnedStyle: null,
        flashback: {
          mode: resolvedDraft.mode,
          povName: resolvedDraft.povName,
          eraLabel: resolvedDraft.eraLabel,
        },
      };
      effectiveCampaign = { ...campaign, sceneState: effectiveSceneState };
      flashbackFrameBlock = FlashbackFrame.formatBlock({
        mode: resolvedDraft.mode,
        povName: resolvedDraft.povName,
        eraLabel: resolvedDraft.eraLabel,
        location: effectiveLocation,
      });
    } else {
      activeNpcs = this.#loadActiveEncounterNpcs(campaignId);
      recentTurns = this.#loadRecentNonFlashbackTurns(campaignId, recentLimit);
      if (sceneFloor !== null && recentTurns.length > sceneFloor) {
        const latestSceneNumber = recentTurns.at(-settings.One).sceneNumber;
        let sceneRunCount = settings.Zero;
        for (let turnIndex = recentTurns.length - settings.One; turnIndex >= settings.Zero; turnIndex -= settings.One) {
          if (recentTurns[turnIndex].sceneNumber === latestSceneNumber) {
            sceneRunCount += settings.One;
          } else {
            break;
          }
        }
        const keepCount = Math.max(sceneFloor, sceneRunCount);
        recentTurns = recentTurns.slice(-keepCount);
      }
    }

    const charactersById = new Map();
    if (effectiveSceneState !== null && typeof effectiveSceneState === types.Object) {
      for (const idList of [effectiveSceneState.presentIds, effectiveSceneState.remoteIds]) {
        if (!Array.isArray(idList)) {
          continue;
        }
        for (const characterId of idList) {
          if (charactersById.has(characterId)) {
            continue;
          }
          const character = this.#store.getCharacter(campaignId, characterId);
          if (character !== null) {
            charactersById.set(characterId, Object.freeze({ id: character.id, name: character.name }));
          }
        }
      }
    }

    let latestSituation = settings.EmptyText;
    const latestTurn = recentTurns.at(-settings.One) ?? null;
    if (
      latestTurn !== null &&
      latestTurn.directorPlan !== null &&
      typeof latestTurn.directorPlan === types.Object &&
      typeof latestTurn.directorPlan.situation === types.String
    ) {
      let latestTurnWitnessed = true;
      if (playerCharacter !== null) {
        if (
          Array.isArray(latestTurn.witnessIds) &&
          latestTurn.witnessIds.length > settings.Zero &&
          !latestTurn.witnessIds.includes(playerCharacter.id)
        ) {
          latestTurnWitnessed = false;
        }
        if (
          latestTurnWitnessed &&
          Array.isArray(latestTurn.beats) &&
          latestTurn.beats.length > settings.Zero &&
          latestTurn.beats.every((beat) => {
            return (
              beat !== null &&
              typeof beat === types.Object &&
              Array.isArray(beat.witnessIds) &&
              beat.witnessIds.length > settings.Zero
            );
          }) &&
          !latestTurn.beats.some((beat) => beat.witnessIds.includes(playerCharacter.id))
        ) {
          latestTurnWitnessed = false;
        }
      }
      if (latestTurnWitnessed) {
        latestSituation = latestTurn.directorPlan.situation.trim();
      }
    }

    const recentTurnEntries = [];
    for (const turn of recentTurns) {
      const turnLines = [];
      if (Array.isArray(turn.beats) && turn.beats.length > settings.Zero) {
        const sortedBeats = [...turn.beats].sort((left, right) => (left.seq ?? settings.Zero) - (right.seq ?? settings.Zero));
        for (const beat of sortedBeats) {
          if (beat === null || typeof beat !== types.Object) {
            continue;
          }
          if (PlayerMessageReader.isAwayStoredBeat(turn, beat)) {
            continue;
          }
          if (
            playerCharacter !== null &&
            Array.isArray(beat.witnessIds) &&
            beat.witnessIds.length > settings.Zero &&
            !beat.witnessIds.includes(playerCharacter.id)
          ) {
            continue;
          }
          const rawBeatText = typeof beat.text === types.String ? beat.text.trim() : settings.EmptyText;
          if (rawBeatText.length === settings.Zero) {
            continue;
          }
          const speakerLabel = SpeakerLabel.of(
            {
              speakerType: beat.speakerType ?? SpeakerType.Narrator,
              speakerName: typeof beat.speakerName === types.String && beat.speakerName.trim().length > settings.Zero
                ? beat.speakerName.trim()
                : labels.NarratorFallback,
            },
            turn.role,
          );
          turnLines.push(`${speakerLabel}${settings.ColonSpace}${rawBeatText}`);
        }
      } else if (typeof turn.rawText === types.String && turn.rawText.trim().length > settings.Zero) {
        const rawTurnWitnessed =
          playerCharacter === null ||
          !Array.isArray(turn.witnessIds) ||
          turn.witnessIds.length === settings.Zero ||
          turn.witnessIds.includes(playerCharacter.id);
        if (rawTurnWitnessed) {
          const fallbackSpeaker = turn.role === TurnRole.User
            ? (playerCharacter?.name ?? labels.PlayerFallback)
            : labels.NarratorFallback;
          turnLines.push(`${fallbackSpeaker}${settings.ColonSpace}${turn.rawText.trim()}`);
        }
      }
      if (turnLines.length > settings.Zero) {
        recentTurnEntries.push(
          `${settings.PositionOpen}${turn.seq}${settings.PositionClose}${turnLines.join(settings.LineSeparator)}`,
        );
      }
    }

    const playerLines = [];
    if (playerCharacter !== null) {
      const trimmedName = typeof playerCharacter.name === types.String ? playerCharacter.name.trim() : settings.EmptyText;
      const aliases = Array.isArray(playerCharacter.aliases)
        ? playerCharacter.aliases
            .filter((alias) => typeof alias === types.String && alias.trim().length > settings.Zero)
            .map((alias) => alias.trim())
        : [];
      if (trimmedName.length > settings.Zero) {
        const aliasSuffix = aliases.length > settings.Zero
          ? `${labels.AliasesOpen}${aliases.join(settings.CommaSpace)}${settings.CloseParen}`
          : settings.EmptyText;
        playerLines.push(`${labels.Name}${settings.ColonSpace}${trimmedName}${aliasSuffix}`);
      }
      if (playerCharacter.card !== null && typeof playerCharacter.card === types.Object) {
        for (const fieldSpec of settings.PlayerCardFields) {
          const rawField = playerCharacter.card[fieldSpec.key];
          if (typeof rawField !== types.String) {
            continue;
          }
          const normalized = CharacterCard.requestValue(rawField)
            .replace(settings.WhitespacePattern, settings.Space)
            .trim();
          if (normalized.length > settings.Zero) {
            playerLines.push(`${fieldSpec.label}${settings.ColonSpace}${normalized}`);
          }
        }
      }
    }

    const fixedSections = [
      ...this.#formatCampaignBlock({ campaign: effectiveCampaign, includeSecret: false }),
      ...(flashbackFrameBlock.length > settings.Zero ? [flashbackFrameBlock] : []),
      ...TagBlock.wrapIfAny(settings.Tag.Player, playerLines),
      ...this.#formatSceneBlock({
        sceneState: effectiveSceneState,
        situation: latestSituation,
        charactersById,
        activeNpcs,
        observableOnly: true,
      }),
    ];

    /**
     * @param {ReadonlyArray<string>} recentSlice
     * @returns {string}
     * @throws {TypeError}
     */
    const buildUserPrompt = (recentSlice) => {
      const recentBody = recentSlice.length > settings.Zero
        ? recentSlice.join(settings.SectionSeparator)
        : labels.None;
      return [
        ...fixedSections,
        TagBlock.wrap(settings.Tag.RecentMessages, [recentBody]),
        ...tailSections,
      ].join(settings.SectionSeparator);
    };

    const routed = await this.#completeWithRefusalRouting({
      campaign,
      campaignId,
      execution,
      basePrompt,
      buildUserPrompt,
      entries: recentTurnEntries,
      baseAction,
      signal,
    });
    const completion = routed.completion;

    let parsed = parse(completion.text);
    if (
      parsed === null &&
      completion.truncated !== true &&
      typeof completion.text === types.String &&
      completion.text.trim().length > settings.Zero
    ) {
      const repairResult = await FormatRepair.run({
        client: this.#client,
        model: routed.finalModel,
        systemPrompt: routed.systemPrompt,
        originalUserPrompt: routed.userPrompt,
        invalidOutput: completion.text,
        repairInstructions: repairLines,
        budget: routed.budget,
        sampling: routed.finalSampling,
        maxTokens: execution.maxTokens,
        stage: SpendStage.Muse,
        campaignId,
        logContext: Object.freeze({ action: repairAction }),
        signal,
      });
      if (
        !repairResult.skippedBudget &&
        repairResult.completion !== null &&
        repairResult.completion.truncated !== true
      ) {
        parsed = parse(repairResult.completion.text);
      }
    }

    return parsed;
  }

  /**
   * @param {{campaignId: string, flashbackDraft?: object | null, signal?: AbortSignal | null}} [options]
   * @returns {Promise<Readonly<{options: ReadonlyArray<Readonly<{label: string, text: string}>>}>>}
   * @throws {Error}
   */
  async suggestPlayerReplies(options = {}) {
    const settings = MuseService.Settings;
    this.#assertPlainOptions(options, settings.OptionKeys.SuggestPlayerReplies, settings.RepliesContextLabel);
    const { campaignId, flashbackDraft = null, signal = null } = options;

    const replyOptions = await this.#runPlayerMuse({
      campaignId,
      flashbackDraft,
      signal,
      basePrompt: MuseService.ReplyOptionsPrompt,
      tailSections: [],
      recentLimit: settings.RepliesRecentLimit,
      sceneFloor: null,
      baseAction: ReplyLogAction.MuseReplyOptions,
      repairAction: ReplyLogAction.MuseReplyOptionsRepair,
      repairLines: settings.ReplyOptionsRepairLines,
      /**
       * @param {unknown} rawText
       * @returns {ReadonlyArray<Readonly<{label: string, text: string}>> | null}
       * @throws {TypeError | RangeError}
       */
      parse: (rawText) => {
        const parsedOptions = MuseService.parseReplyOptions(rawText);
        return parsedOptions.length > settings.Zero ? parsedOptions : null;
      },
    });

    if (replyOptions === null) {
      throw new Error(settings.Messages.InvalidReplyOptions);
    }

    return Object.freeze({ options: replyOptions });
  }

  /**
   * @param {{campaignId: string, question?: string | null, exchanges?: ReadonlyArray<{question: string, say: string, draft: string | null}>, currentDraft?: string | null, flashbackDraft?: object | null, signal?: AbortSignal | null}} [options]
   * @returns {Promise<Readonly<{say: string, draft: string | null}>>}
   * @throws {Error}
   */
  async discussNextBeat(options = {}) {
    const settings = MuseService.Settings;
    const labels = settings.Labels;
    this.#assertPlainOptions(options, settings.OptionKeys.DiscussNextBeat, settings.DiscussContextLabel);
    const {
      campaignId,
      question = null,
      exchanges = [],
      currentDraft = null,
      flashbackDraft = null,
      signal = null,
    } = options;
    MuseService.assertDiscussionInput(question, exchanges, currentDraft);

    const tailSections = [];
    const trimmedCurrentDraft = currentDraft === null ? settings.EmptyText : currentDraft.trim();
    if (trimmedCurrentDraft.length > settings.Zero) {
      tailSections.push(TagBlock.wrap(settings.Tag.CurrentDraft, [trimmedCurrentDraft]));
    }
    if (exchanges.length > settings.Zero) {
      const talkBlocks = exchanges.map((exchange) => {
        const trimmedExchangeQuestion = exchange.question.trim();
        const effectiveExchangeQuestion = trimmedExchangeQuestion.length > settings.Zero
          ? trimmedExchangeQuestion
          : settings.DefaultQuestion;
        const lines = [
          `${labels.TalkPlayerPrefix}${effectiveExchangeQuestion}`,
          `${labels.TalkMusePrefix}${exchange.say.trim()}`,
        ];
        const trimmedExchangeDraft = exchange.draft === null ? settings.EmptyText : exchange.draft.trim();
        if (trimmedExchangeDraft.length > settings.Zero) {
          lines.push(`${labels.TalkDraftPrefix}${trimmedExchangeDraft}`);
        }
        return lines.join(settings.LineSeparator);
      });
      tailSections.push(TagBlock.wrap(settings.Tag.Talk, [talkBlocks.join(settings.SectionSeparator)]));
    }
    const trimmedQuestion = question === null ? settings.EmptyText : question.trim();
    const effectiveQuestion = trimmedQuestion.length > settings.Zero
      ? trimmedQuestion
      : settings.DefaultQuestion;
    tailSections.push(TagBlock.wrap(settings.Tag.Question, [effectiveQuestion]));

    const discussion = await this.#runPlayerMuse({
      campaignId,
      flashbackDraft,
      signal,
      basePrompt: MuseService.DiscussPrompt,
      tailSections,
      recentLimit: settings.DiscussRecentLimit,
      sceneFloor: settings.DiscussSceneFloor,
      baseAction: ReplyLogAction.MuseDiscuss,
      repairAction: ReplyLogAction.MuseDiscussRepair,
      repairLines: settings.DiscussRepairLines,
      parse: MuseService.parseDiscussion,
    });

    if (discussion === null) {
      throw new Error(settings.Messages.InvalidDiscussion);
    }

    return discussion;
  }

  static {
    Object.freeze(this);
  }
}
