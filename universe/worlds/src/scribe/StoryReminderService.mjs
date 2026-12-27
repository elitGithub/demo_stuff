import { ContentGuidance } from '../engine/ContentGuidance.mjs';
import { RequestBudget } from '../engine/RequestBudget.mjs';
import { TagBlock } from '../engine/TagBlock.mjs';
import { TagReader } from '../engine/TagReader.mjs';
import { FormatRepair } from '../openrouter/FormatRepair.mjs';
import { RefusalRouter } from '../openrouter/RefusalRouter.mjs';
import { ReplyLogAction } from '../openrouter/ReplyLogAction.mjs';
import { AbortError } from '../store/AbortError.mjs';
import { CampaignModelSettings } from '../store/CampaignModelSettings.mjs';
import { CharacterCard } from '../store/CharacterCard.mjs';
import { RefusalPolicy } from '../store/enums/RefusalPolicy.mjs';
import { SpendStage } from '../store/enums/SpendStage.mjs';
import { StoryReminderContext } from './StoryReminderContext.mjs';

export class StoryReminderService {
  static Settings = Object.freeze({
    Zero: 0,
    One: 1,
    DecimalRadix: 10,
    PlanMaxTokensCap: 500,
    AnswerMaxTokensCap: 1400,
    DefaultReplyReserve: 1400,
    MaxQuestionLength: 2000,
    MaxQuoteLength: 12000,
    MaxExchangesInPrompt: 20,
    MaxGlossaryPicks: 10,
    MaxSubjectPicks: 10,
    MaxWorldStatePicks: 12,
    MaxThreadPicks: 8,
    MaxHookPicks: 8,
    MaxSearchTerms: 8,
    EmptyText: '',
    LineSeparator: '\n',
    SectionSeparator: '\n\n',
    ColonSpace: ': ',
    Period: '.',
    RoleSystem: 'system',
    RoleUser: 'user',
    DefaultQuoteQuestion: 'Explain what this passage refers to.',
    NoneWords: Object.freeze(['none', '(none)', 'n/a']),
    Tag: Object.freeze({
      Campaign: 'campaign',
      Quote: 'quote',
      LocalContext: 'local_context',
      PriorQa: 'prior_qa',
      Question: 'question',
      RetrievedLore: 'retrieved_lore',
      MatchingTurns: 'matching_turns',
      Answer: 'answer',
      Glossary: 'glossary',
      Subjects: 'subjects',
      WorldState: 'world_state',
      Threads: 'threads',
      Hooks: 'hooks',
      SearchTerms: 'search_terms',
    }),
    PlanTags: Object.freeze([
      'glossary',
      'subjects',
      'world_state',
      'threads',
      'hooks',
      'search_terms',
    ]),
    Labels: Object.freeze({
      Title: 'Title',
      Premise: 'Premise',
      SecretPremise: 'GM Secret Premise',
      StyleNotes: 'Style notes',
      Speaker: 'Speaker',
      Passage: 'Passage',
      PriorUserPrefix: 'User: ',
      PriorQuotePrefix: 'Quote: ',
      PriorAnswerPrefix: 'Answer: ',
      PriorSecretsAnswerPrefix: 'Answer (with secrets): ',
    }),
    PlanRepairLines: Object.freeze([
      'Your previous response did not include any recognized lookup tags.',
      'Output strictly <glossary>, <subjects>, <world_state>, <threads>, <hooks>, and <search_terms> XML tags with comma-separated entries (empty tags are allowed when nothing matches) and no prose outside the tags.',
    ]),
    AnswerRepairLines: Object.freeze([
      'Your previous response did not contain a valid <answer>...</answer> tag.',
      'Output strictly one <answer>...</answer> block containing the grounded explanation with no text outside the tag.',
    ]),
    AllowedConstructorKeys: Object.freeze(['store', 'client', 'scribeService', 'modelProvider', 'modelCatalog']),
    AllowedAskKeys: Object.freeze(['campaignId', 'question', 'quote', 'includeSecrets', 'exchanges', 'signal']),
    AllowedInputKeys: Object.freeze(['question', 'quote', 'includeSecrets', 'exchanges']),
    AllowedQuoteKeys: Object.freeze(['text', 'turnId', 'beatId', 'speakerName']),
    AllowedExchangeKeys: Object.freeze(['question', 'quoteText', 'answer', 'includedSecrets']),
    ContextLabels: Object.freeze({
      Constructor: 'StoryReminderService constructor',
      Ask: 'StoryReminderService.ask',
      Input: 'StoryReminderService.assertRemindInput',
      Quote: 'quote',
    }),
    Types: Object.freeze({
      String: 'string',
      Boolean: 'boolean',
      Object: 'object',
      Function: 'function',
    }),
    Messages: Object.freeze({
      OptionsObjectPrefix: 'Options must be a plain object for ',
      OptionsSymbolPrefix: 'Options must not contain symbol keys for ',
      UnknownOptionKeyPrefix: 'Unexpected option key for ',
      InvalidStore: 'store must be a valid StoryStore instance.',
      InvalidClient: 'client must be null or an OpenRouterClient with complete().',
      InvalidScribeService: 'scribeService must be a valid ScribeService instance.',
      InvalidModelProvider: 'modelProvider must be null or a function.',
      InvalidModelCatalog: 'modelCatalog must be null or an object with contextLength().',
      InvalidCampaignId: 'campaignId must be a non-empty string.',
      CampaignNotFoundPrefix: 'Campaign not found: ',
      ClientRequired: 'OpenRouterClient is required for StoryReminderService.',
      ModelNotConfigured: 'Reminder model is not configured.',
      InvalidQuestion: 'question must be null or a string.',
      QuestionTooLong: 'question must be at most 2000 characters.',
      InvalidQuoteText: 'quote.text must be a string.',
      QuoteTextBounds: 'quote.text must be a non-empty string of at most 12000 characters.',
      InvalidQuoteOptionalString: 'quote.turnId, quote.beatId, and quote.speakerName must be null or strings.',
      EmptyInput: 'Enter a question or select a passage to ask about.',
      InvalidIncludeSecrets: 'includeSecrets must be a boolean.',
      InvalidExchanges: 'exchanges must be an array.',
      InvalidExchange: 'Each exchange must be a plain object with question (string), quoteText (string or null), answer (non-empty string), and includedSecrets (boolean).',
      BudgetExceededPrefix: 'Prompt exceeds context budget for model ',
      InvalidAnswer: 'Could not get an answer.',
    }),
    /**
     * @returns {RegExp}
     */
    get ItemSplitPattern() {
      return /[,\r\n]+/;
    },
    /**
     * @returns {RegExp}
     */
    get CitationPattern() {
      return /(?<![\p{L}\p{N}_#])#(\d+)\b/gu;
    },
  });

  static PlanPrompt = Object.freeze([
    'You are a retrieval planner for an in-campaign story reminder assistant.',
    'You receive <campaign>, optional <quote>, optional <local_context>, optional <prior_qa>, <question>, and a compact <catalog> of campaign entries.',
    'Pick the entries from <catalog> that are needed to explain <quote> and answer <question>, plus short <search_terms> to search older transcript turns for indirect references, nicknames, metaphors, items, people, or past events.',
    'Preserve typed ID prefixes from <catalog> when picking (G:<id>, C:<id>, N:<handle>, S:<id>, I:<code>, P:<code>, T:<id>, H:<code>).',
    'Output strictly these XML tags with comma-separated entries (leave a tag empty when nothing applies) and no text outside the tags:',
    '<glossary></glossary>',
    '<subjects></subjects>',
    '<world_state></world_state>',
    '<threads></threads>',
    '<hooks></hooks>',
    '<search_terms></search_terms>',
    ...ContentGuidance.logicLines(),
  ]).join(StoryReminderService.Settings.LineSeparator);

  static AnswerSpoilerFreePrompt = Object.freeze([
    'You are a sharp, direct in-campaign glossary and story reminder assistant.',
    'You receive <campaign>, optional <quote>, optional <local_context>, optional <retrieved_lore>, optional <matching_turns>, optional <prior_qa>, and <question>.',
    'Answer <question> and explain <quote> strictly from the provided player-known context. Do NOT speculate beyond what is established here.',
    'When asked broadly about a passage, break down each unclear reference (people, items, places, threats, past events) cleanly using short bullet points or concise paragraphs with **bold** labels.',
    'Cite exact turn numbers like #14 ONLY when supported by <local_context>, <matching_turns>, or cited records. Never invent turn numbers.',
    'If a line alludes to an unresolved mystery not explained in the provided player-known records, state plainly that it has not been revealed yet instead of guessing.',
    'Output strictly one XML block with no text outside it:',
    '<answer>Your grounded explanation</answer>',
    ...ContentGuidance.logicLines(),
  ]).join(StoryReminderService.Settings.LineSeparator);

  static AnswerSecretsPrompt = Object.freeze([
    'You are a sharp, direct in-campaign glossary and story reminder assistant with full storyteller canon access.',
    'You receive <campaign> (including GM secret premise when present), optional <quote>, optional <local_context>, optional <retrieved_lore>, optional <matching_turns>, optional <prior_qa>, and <question>.',
    'Answer <question> and explain <quote> strictly from the provided records, including hidden GM canon, private thoughts, hidden world state, and hooks.',
    'Clearly separate **What is known in play** from **Hidden / GM secrets** (or state cleanly if no additional hidden secrets exist beyond what was already visible).',
    'When <prior_qa> already holds a spoiler-free answer to the same question, focus directly on the hidden/GM layer and how it reframes what is known without repeating the entire earlier answer word for word.',
    'Cite exact turn numbers like #14 ONLY when supported by <local_context>, <matching_turns>, or cited records. Never invent turn numbers.',
    'Output strictly one XML block with no text outside it:',
    '<answer>Your grounded explanation</answer>',
    ...ContentGuidance.logicLines(),
  ]).join(StoryReminderService.Settings.LineSeparator);

  #store;
  #client;
  #scribeService;
  #modelProvider;
  #modelCatalog;

  /**
   * @param {{store: object, client?: object | null, scribeService: object, modelProvider?: ((context: {stage: string, campaignId: string}) => string | Promise<string>) | null, modelCatalog?: {contextLength: (modelId: string) => number | null} | null}} [options]
   * @throws {TypeError}
   */
  constructor(options = {}) {
    const settings = StoryReminderService.Settings;
    const types = settings.Types;
    const messages = settings.Messages;
    StoryReminderService.#assertPlainOptions(
      options,
      settings.AllowedConstructorKeys,
      settings.ContextLabels.Constructor,
    );
    const { store, client = null, scribeService, modelProvider = null, modelCatalog = null } = options;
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
   * @param {unknown} options
   * @param {ReadonlyArray<string>} allowedKeys
   * @param {string} contextLabel
   * @returns {void}
   * @throws {TypeError}
   */
  static #assertPlainOptions(options, allowedKeys, contextLabel) {
    const settings = StoryReminderService.Settings;
    const messages = settings.Messages;
    if (!CharacterCard.isPlainObject(options)) {
      throw new TypeError(`${messages.OptionsObjectPrefix}${contextLabel}${settings.Period}`);
    }
    if (Object.getOwnPropertySymbols(options).length > settings.Zero) {
      throw new TypeError(`${messages.OptionsSymbolPrefix}${contextLabel}${settings.Period}`);
    }
    for (const optionKey of Object.keys(options)) {
      if (!allowedKeys.includes(optionKey)) {
        throw new TypeError(`${messages.UnknownOptionKeyPrefix}${contextLabel}${settings.ColonSpace}${optionKey}`);
      }
    }
  }

  /**
   * @param {unknown} input
   * @returns {void}
   * @throws {TypeError | RangeError}
   */
  static assertRemindInput(input) {
    const settings = StoryReminderService.Settings;
    const types = settings.Types;
    const messages = settings.Messages;
    StoryReminderService.#assertPlainOptions(
      input,
      settings.AllowedInputKeys,
      settings.ContextLabels.Input,
    );

    const {
      question = null,
      quote = null,
      includeSecrets = false,
      exchanges = [],
    } = input;

    if (question !== null && typeof question !== types.String) {
      throw new TypeError(messages.InvalidQuestion);
    }
    const trimmedQuestion = typeof question === types.String ? question.trim() : settings.EmptyText;
    if (typeof question === types.String && question.length > settings.MaxQuestionLength) {
      throw new RangeError(messages.QuestionTooLong);
    }

    if (quote !== null) {
      StoryReminderService.#assertPlainOptions(
        quote,
        settings.AllowedQuoteKeys,
        settings.ContextLabels.Quote,
      );
      if (typeof quote.text !== types.String) {
        throw new TypeError(messages.InvalidQuoteText);
      }
      const trimmedQuoteText = quote.text.trim();
      if (trimmedQuoteText.length === settings.Zero || trimmedQuoteText.length > settings.MaxQuoteLength) {
        throw new RangeError(messages.QuoteTextBounds);
      }
      for (const optionalValue of [quote.turnId ?? null, quote.beatId ?? null, quote.speakerName ?? null]) {
        if (optionalValue !== null && typeof optionalValue !== types.String) {
          throw new TypeError(messages.InvalidQuoteOptionalString);
        }
      }
    }

    if (trimmedQuestion.length === settings.Zero && quote === null) {
      throw new RangeError(messages.EmptyInput);
    }

    if (typeof includeSecrets !== types.Boolean) {
      throw new TypeError(messages.InvalidIncludeSecrets);
    }

    if (!Array.isArray(exchanges)) {
      throw new TypeError(messages.InvalidExchanges);
    }
    for (const exchange of exchanges) {
      if (!CharacterCard.isPlainObject(exchange) || Object.getOwnPropertySymbols(exchange).length > settings.Zero) {
        throw new TypeError(messages.InvalidExchange);
      }
      const exchangeKeys = Object.keys(exchange);
      if (exchangeKeys.length !== settings.AllowedExchangeKeys.length) {
        throw new TypeError(messages.InvalidExchange);
      }
      for (const key of exchangeKeys) {
        if (!settings.AllowedExchangeKeys.includes(key)) {
          throw new TypeError(messages.InvalidExchange);
        }
      }
      if (typeof exchange.question !== types.String) {
        throw new TypeError(messages.InvalidExchange);
      }
      if (exchange.quoteText !== null && typeof exchange.quoteText !== types.String) {
        throw new TypeError(messages.InvalidExchange);
      }
      if (typeof exchange.answer !== types.String || exchange.answer.trim().length === settings.Zero) {
        throw new TypeError(messages.InvalidExchange);
      }
      if (typeof exchange.includedSecrets !== types.Boolean) {
        throw new TypeError(messages.InvalidExchange);
      }
    }
  }

  /**
   * @param {unknown} rawText
   * @returns {Readonly<{glossary: ReadonlyArray<string>, subjects: ReadonlyArray<string>, worldState: ReadonlyArray<string>, threads: ReadonlyArray<string>, hooks: ReadonlyArray<string>, searchTerms: ReadonlyArray<string>}> | null}
   * @throws {TypeError | RangeError}
   */
  static parseLookupPlan(rawText) {
    const settings = StoryReminderService.Settings;
    if (typeof rawText !== settings.Types.String) {
      return null;
    }

    let foundAnyTag = false;
    const extracted = new Map();
    for (const tagName of settings.PlanTags) {
      const tags = TagReader.read(rawText, tagName);
      if (tags.length > settings.Zero) {
        foundAnyTag = true;
      }
      extracted.set(tagName, tags);
    }
    if (!foundAnyTag) {
      return null;
    }

    /**
     * @param {string} tagName
     * @param {number} maxItems
     * @returns {ReadonlyArray<string>}
     */
    const readList = (tagName, maxItems) => {
      const result = [];
      const seenLower = new Set();
      for (const tag of extracted.get(tagName)) {
        for (const rawPart of tag.body.split(settings.ItemSplitPattern)) {
          if (result.length >= maxItems) {
            break;
          }
          const trimmed = rawPart.trim();
          if (trimmed.length === settings.Zero) {
            continue;
          }
          const lowered = trimmed.toLowerCase();
          if (settings.NoneWords.includes(lowered) || seenLower.has(lowered)) {
            continue;
          }
          seenLower.add(lowered);
          result.push(trimmed);
        }
      }
      return Object.freeze(result);
    };

    return Object.freeze({
      glossary: readList(settings.Tag.Glossary, settings.MaxGlossaryPicks),
      subjects: readList(settings.Tag.Subjects, settings.MaxSubjectPicks),
      worldState: readList(settings.Tag.WorldState, settings.MaxWorldStatePicks),
      threads: readList(settings.Tag.Threads, settings.MaxThreadPicks),
      hooks: readList(settings.Tag.Hooks, settings.MaxHookPicks),
      searchTerms: readList(settings.Tag.SearchTerms, settings.MaxSearchTerms),
    });
  }

  /**
   * @param {unknown} rawText
   * @returns {string | null}
   * @throws {TypeError | RangeError}
   */
  static parseAnswer(rawText) {
    const settings = StoryReminderService.Settings;
    if (typeof rawText !== settings.Types.String) {
      return null;
    }
    const tags = TagReader.read(rawText, settings.Tag.Answer);
    for (const tag of tags) {
      const trimmed = tag.body.trim();
      if (trimmed.length > settings.Zero) {
        return trimmed;
      }
    }
    return null;
  }

  /**
   * @param {unknown} answerText
   * @param {Map<number, string>} visibleTurnIdBySeq
   * @returns {ReadonlyArray<Readonly<{seq: number, turnId: string}>>}
   */
  static extractCitations(answerText, visibleTurnIdBySeq) {
    const settings = StoryReminderService.Settings;
    if (typeof answerText !== settings.Types.String || !(visibleTurnIdBySeq instanceof Map)) {
      return Object.freeze([]);
    }
    const pattern = settings.CitationPattern;
    const citations = [];
    const seenSeqs = new Set();
    for (const match of answerText.matchAll(pattern)) {
      const seq = Number.parseInt(match[settings.One], settings.DecimalRadix);
      if (!Number.isInteger(seq) || seq <= settings.Zero || seenSeqs.has(seq)) {
        continue;
      }
      const turnId = visibleTurnIdBySeq.get(seq);
      if (turnId === undefined) {
        continue;
      }
      seenSeqs.add(seq);
      citations.push(Object.freeze({ seq, turnId }));
    }
    return Object.freeze(citations);
  }

  /**
   * @param {string} campaignId
   * @param {number} maxTokensCap
   * @returns {Promise<Readonly<{model: string, sampling: object, fallbackModel: string | null, fallbackSampling: object, maxTokens: number}>>}
   * @throws {Error}
   */
  async #resolveExecutionConfig(campaignId, maxTokensCap) {
    const settings = StoryReminderService.Settings;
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
   * @param {{campaign: object, campaignId: string, execution: Readonly<{model: string, sampling: object, fallbackModel: string | null, fallbackSampling: object, maxTokens: number}>, basePrompt: string, buildAttemptPrompt: (options: {budget: ReturnType<typeof RequestBudget.create>, systemPrompt: string, model: string}) => string, baseAction: string, signal: AbortSignal | null}} options
   * @returns {Promise<Readonly<{completion: object, finalModel: string, finalSampling: object, systemPrompt: string, userPrompt: string, budget: ReturnType<typeof RequestBudget.create>}>>}
   * @throws {Error}
   */
  async #completeWithRefusalRouting({
    campaign,
    campaignId,
    execution,
    basePrompt,
    buildAttemptPrompt,
    baseAction,
    signal,
  }) {
    const settings = StoryReminderService.Settings;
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
        const attemptUserPrompt = buildAttemptPrompt({
          budget: attemptBudget,
          systemPrompt: attemptSystemPrompt,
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
   * @param {{campaignId: string, question?: string | null, quote?: {text: string, turnId?: string | null, beatId?: string | null, speakerName?: string | null} | null, includeSecrets?: boolean, exchanges?: ReadonlyArray<{question: string, quoteText: string | null, answer: string, includedSecrets: boolean}>, signal?: AbortSignal | null}} [options]
   * @returns {Promise<Readonly<{answer: string, includedSecrets: boolean, citations: ReadonlyArray<Readonly<{seq: number, turnId: string}>>}>>}
   * @throws {Error}
   */
  async ask(options = {}) {
    const settings = StoryReminderService.Settings;
    const labels = settings.Labels;
    const types = settings.Types;
    const messages = settings.Messages;

    StoryReminderService.#assertPlainOptions(
      options,
      settings.AllowedAskKeys,
      settings.ContextLabels.Ask,
    );
    const {
      campaignId,
      question = null,
      quote = null,
      includeSecrets = false,
      exchanges = [],
      signal = null,
    } = options;

    if (typeof campaignId !== types.String || campaignId.trim().length === settings.Zero) {
      throw new RangeError(messages.InvalidCampaignId);
    }
    StoryReminderService.assertRemindInput({ question, quote, includeSecrets, exchanges });
    AbortError.requireSignal(signal);
    AbortError.throwIfAborted(signal, AbortError.Settings.RequestMessage);

    const campaign = this.#store.getCampaign(campaignId);
    if (campaign === null) {
      throw new Error(`${messages.CampaignNotFoundPrefix}${campaignId}`);
    }

    const effectiveQuestion =
      typeof question === types.String && question.trim().length > settings.Zero
        ? question.trim()
        : settings.DefaultQuoteQuestion;

    const filteredExchanges = (includeSecrets
      ? exchanges
      : exchanges.filter((exchange) => exchange.includedSecrets !== true)
    ).slice(-settings.MaxExchangesInPrompt);

    const snapshot = StoryReminderContext.loadSnapshot({
      store: this.#store,
      scribeService: this.#scribeService,
      campaign,
      quote,
      includeSecrets,
    });

    const campaignLines = [];
    if (typeof campaign.title === types.String && campaign.title.trim().length > settings.Zero) {
      campaignLines.push(`${labels.Title}${settings.ColonSpace}${campaign.title.trim()}`);
    }
    if (typeof campaign.premise === types.String && campaign.premise.trim().length > settings.Zero) {
      campaignLines.push(`${labels.Premise}${settings.ColonSpace}${campaign.premise.trim()}`);
    }
    if (includeSecrets && typeof campaign.secretPremise === types.String && campaign.secretPremise.trim().length > settings.Zero) {
      campaignLines.push(`${labels.SecretPremise}${settings.ColonSpace}${campaign.secretPremise.trim()}`);
    }
    if (typeof campaign.styleNotes === types.String && campaign.styleNotes.trim().length > settings.Zero) {
      campaignLines.push(`${labels.StyleNotes}${settings.ColonSpace}${campaign.styleNotes.trim()}`);
    }

    const quoteLines = [];
    if (quote !== null) {
      if (typeof quote.speakerName === types.String && quote.speakerName.trim().length > settings.Zero) {
        quoteLines.push(`${labels.Speaker}${settings.ColonSpace}${quote.speakerName.trim()}`);
      }
      quoteLines.push(`${labels.Passage}${settings.ColonSpace}${quote.text.trim()}`);
    }

    const priorQaLines = [];
    for (const exchange of filteredExchanges) {
      const entryLines = [];
      if (typeof exchange.quoteText === types.String && exchange.quoteText.trim().length > settings.Zero) {
        entryLines.push(`${labels.PriorQuotePrefix}${exchange.quoteText.trim()}`);
      }
      if (exchange.question.trim().length > settings.Zero) {
        entryLines.push(`${labels.PriorUserPrefix}${exchange.question.trim()}`);
      }
      const answerPrefix = exchange.includedSecrets
        ? labels.PriorSecretsAnswerPrefix
        : labels.PriorAnswerPrefix;
      entryLines.push(`${answerPrefix}${exchange.answer.trim()}`);
      priorQaLines.push(entryLines.join(settings.LineSeparator));
    }

    const campaignBlock = TagBlock.wrapIfAny(settings.Tag.Campaign, campaignLines);
    const quoteBlock = TagBlock.wrapIfAny(settings.Tag.Quote, quoteLines);
    const localContextBlock = TagBlock.wrapIfAny(settings.Tag.LocalContext, snapshot.localContextLines);
    const priorQaBlock = TagBlock.wrapIfAny(
      settings.Tag.PriorQa,
      priorQaLines.length > settings.Zero ? [priorQaLines.join(settings.SectionSeparator)] : [],
    );
    const questionBlock = [TagBlock.wrap(settings.Tag.Question, [effectiveQuestion])];

    const emptyCatalogBlock = TagBlock.wrap(
      StoryReminderContext.Settings.CatalogTag,
      [StoryReminderContext.Settings.CatalogNone],
    );
    const mandatoryStepOneWithoutCatalog = [
      ...campaignBlock,
      ...quoteBlock,
      ...localContextBlock,
      ...priorQaBlock,
      ...questionBlock,
    ].join(settings.SectionSeparator);
    const mandatoryStepOneWithEmptyCatalog = [
      ...campaignBlock,
      ...quoteBlock,
      ...localContextBlock,
      ...priorQaBlock,
      emptyCatalogBlock,
      ...questionBlock,
    ].join(settings.SectionSeparator);

    const planExecution = await this.#resolveExecutionConfig(campaignId, settings.PlanMaxTokensCap);
    const planRouted = await this.#completeWithRefusalRouting({
      campaign,
      campaignId,
      execution: planExecution,
      basePrompt: StoryReminderService.PlanPrompt,
      buildAttemptPrompt: ({ budget, systemPrompt, model }) => {
        const systemTokens = budget.estimate(systemPrompt);
        if (!budget.fits(systemTokens, mandatoryStepOneWithEmptyCatalog)) {
          throw new RangeError(`${messages.BudgetExceededPrefix}${model}${settings.Period}`);
        }
        const fixedTokens = systemTokens + budget.estimate(`${mandatoryStepOneWithoutCatalog}${settings.SectionSeparator}`);
        const catalogBlock = StoryReminderContext.buildCatalog(snapshot, { budget, fixedTokens });
        return [
          ...campaignBlock,
          ...quoteBlock,
          ...localContextBlock,
          ...priorQaBlock,
          catalogBlock,
          ...questionBlock,
        ].join(settings.SectionSeparator);
      },
      baseAction: ReplyLogAction.MuseRemindPlan,
      signal,
    });

    let lookupPlan = StoryReminderService.parseLookupPlan(planRouted.completion.text);
    if (
      lookupPlan === null &&
      planRouted.completion.truncated !== true &&
      typeof planRouted.completion.text === types.String &&
      planRouted.completion.text.trim().length > settings.Zero
    ) {
      const planRepair = await FormatRepair.run({
        client: this.#client,
        model: planRouted.finalModel,
        systemPrompt: planRouted.systemPrompt,
        originalUserPrompt: planRouted.userPrompt,
        invalidOutput: planRouted.completion.text,
        repairInstructions: settings.PlanRepairLines,
        budget: planRouted.budget,
        sampling: planRouted.finalSampling,
        maxTokens: planExecution.maxTokens,
        stage: SpendStage.Muse,
        campaignId,
        logContext: Object.freeze({ action: ReplyLogAction.MuseRemindPlanRepair }),
        signal,
      });
      if (
        !planRepair.skippedBudget &&
        planRepair.completion !== null &&
        planRepair.completion.truncated !== true
      ) {
        lookupPlan = StoryReminderService.parseLookupPlan(planRepair.completion.text);
      }
    }

    const evidence = StoryReminderContext.buildEvidence(snapshot, {
      plan: lookupPlan,
      quote,
      question: effectiveQuestion,
    });

    const answerExecution = await this.#resolveExecutionConfig(campaignId, settings.AnswerMaxTokensCap);
    const answerBasePrompt = includeSecrets
      ? StoryReminderService.AnswerSecretsPrompt
      : StoryReminderService.AnswerSpoilerFreePrompt;

    const answerRouted = await this.#completeWithRefusalRouting({
      campaign,
      campaignId,
      execution: answerExecution,
      basePrompt: answerBasePrompt,
      buildAttemptPrompt: ({ budget, systemPrompt, model }) => {
        const systemTokens = budget.estimate(systemPrompt);
        /**
         * @param {ReadonlyArray<Readonly<{text: string, priority: number}>>} loreSlice
         * @param {ReadonlyArray<Readonly<{seq: number, turnId: string, score: number, text: string}>>} turnSlice
         * @returns {string}
         * @throws {TypeError}
         */
        const composePrompt = (loreSlice, turnSlice) => {
          const loreBlock = TagBlock.wrapIfAny(
            settings.Tag.RetrievedLore,
            loreSlice.length > settings.Zero
              ? [loreSlice.map((block) => block.text).join(settings.SectionSeparator)]
              : [],
          );
          const turnsBlock = TagBlock.wrapIfAny(
            settings.Tag.MatchingTurns,
            turnSlice.length > settings.Zero
              ? [turnSlice.map((entry) => entry.text).join(settings.SectionSeparator)]
              : [],
          );
          return [
            ...campaignBlock,
            ...quoteBlock,
            ...localContextBlock,
            ...loreBlock,
            ...turnsBlock,
            ...priorQaBlock,
            ...questionBlock,
          ].join(settings.SectionSeparator);
        };

        const mandatoryOnly = composePrompt([], []);
        if (!budget.fits(systemTokens, mandatoryOnly)) {
          throw new RangeError(`${messages.BudgetExceededPrefix}${model}${settings.Period}`);
        }

        const currentTurns = [...evidence.matchedTurnEntries];
        const currentLore = [...evidence.retrievedLoreBlocks];
        let candidate = composePrompt(currentLore, currentTurns);
        if (budget.fits(systemTokens, candidate)) {
          return candidate;
        }

        while (currentTurns.length > settings.Zero) {
          let dropIndex = settings.Zero;
          for (let index = settings.One; index < currentTurns.length; index += settings.One) {
            const bestDrop = currentTurns[dropIndex];
            const probe = currentTurns[index];
            if (probe.score < bestDrop.score || (probe.score === bestDrop.score && probe.seq < bestDrop.seq)) {
              dropIndex = index;
            }
          }
          currentTurns.splice(dropIndex, settings.One);
          candidate = composePrompt(currentLore, currentTurns);
          if (budget.fits(systemTokens, candidate)) {
            return candidate;
          }
        }

        while (currentLore.length > settings.Zero) {
          let dropIndex = -settings.One;
          for (let index = currentLore.length - settings.One; index >= settings.Zero; index -= settings.One) {
            if (currentLore[index].priority === StoryReminderContext.Settings.Priority.Historical) {
              dropIndex = index;
              break;
            }
          }
          if (dropIndex === -settings.One) {
            dropIndex = currentLore.length - settings.One;
          }
          currentLore.splice(dropIndex, settings.One);
          candidate = composePrompt(currentLore, currentTurns);
          if (budget.fits(systemTokens, candidate)) {
            return candidate;
          }
        }

        return mandatoryOnly;
      },
      baseAction: ReplyLogAction.MuseRemindAnswer,
      signal,
    });

    let answer = StoryReminderService.parseAnswer(answerRouted.completion.text);
    if (
      answer === null &&
      answerRouted.completion.truncated !== true &&
      typeof answerRouted.completion.text === types.String &&
      answerRouted.completion.text.trim().length > settings.Zero
    ) {
      const answerRepair = await FormatRepair.run({
        client: this.#client,
        model: answerRouted.finalModel,
        systemPrompt: answerRouted.systemPrompt,
        originalUserPrompt: answerRouted.userPrompt,
        invalidOutput: answerRouted.completion.text,
        repairInstructions: settings.AnswerRepairLines,
        budget: answerRouted.budget,
        sampling: answerRouted.finalSampling,
        maxTokens: answerExecution.maxTokens,
        stage: SpendStage.Muse,
        campaignId,
        logContext: Object.freeze({ action: ReplyLogAction.MuseRemindAnswerRepair }),
        signal,
      });
      if (
        !answerRepair.skippedBudget &&
        answerRepair.completion !== null &&
        answerRepair.completion.truncated !== true
      ) {
        answer = StoryReminderService.parseAnswer(answerRepair.completion.text);
      }
    }

    if (answer === null) {
      throw new Error(messages.InvalidAnswer);
    }

    const citations = StoryReminderService.extractCitations(answer, snapshot.visibleTurnIdBySeq);
    return Object.freeze({
      answer,
      includedSecrets: includeSecrets,
      citations,
    });
  }
}
