import { FormatRepair } from '../openrouter/FormatRepair.mjs';
import { RefusalRouter } from '../openrouter/RefusalRouter.mjs';
import { ReplyLogAction } from '../openrouter/ReplyLogAction.mjs';
import { AbortError } from '../store/AbortError.mjs';
import { CampaignModelSettings } from '../store/CampaignModelSettings.mjs';
import { CardEntryRules } from '../store/CardEntryRules.mjs';
import { CharacterCard } from '../store/CharacterCard.mjs';
import { ProsePov } from '../store/enums/ProsePov.mjs';
import { ProseTense } from '../store/enums/ProseTense.mjs';
import { RefusalPolicy } from '../store/enums/RefusalPolicy.mjs';
import { SpeakerType } from '../store/enums/SpeakerType.mjs';
import { SpendStage } from '../store/enums/SpendStage.mjs';
import { ContentGuidance } from './ContentGuidance.mjs';
import { RequestBudget } from './RequestBudget.mjs';

export class FlashbackSummarizer {
  static Settings = Object.freeze({
    Zero: 0,
    One: 1,
    MaxKnowledgeLength: 450,
    MaxExcerptLength: 180,
    MaxOutputTokens: 1200,
    MaxReasoningHeadroom: 2000,
    DefaultReplyReserve: 1200,
    Ellipsis: '...',
    EmptyText: '',
    Space: ' ',
    LineSeparator: '\n',
    ParagraphSeparator: '\n\n',
    CommaSeparator: ', ',
    SpeakerSeparator: ': ',
    RoleSystem: 'system',
    RoleUser: 'user',
    Types: Object.freeze({
      String: 'string',
      Number: 'number',
      Object: 'object',
      Function: 'function',
    }),
    CaseInsensitiveFlag: 'i',
    BridgeOpenTag: '<bridge>',
    BridgeCloseTag: '</bridge>',
    KnowledgeOpenTag: '<knowledge>',
    KnowledgeCloseTag: '</knowledge>',
    TranscriptOpenTag: '<flashback_transcript>',
    TranscriptCloseTag: '</flashback_transcript>',
    SystemPromptLines: Object.freeze([
      'You are closing a told flashback in a tabletop roleplay story and returning to the present scene.',
      'Write ONLY two XML blocks and nothing else:',
      '1. <bridge>...</bridge>: 1 to 3 sentences of grounded narrator prose transitioning from the storyteller finishing their account back into the present location.',
      '2. <knowledge>...</knowledge>: one single-line factual summary (max 450 characters, no line breaks, no < or > characters) capturing what the listeners now know from the account.',
      'Stay strictly faithful to the transcript. Do not invent facts or add commentary outside the two tags.',
    ]),
    RepairInstructions: Object.freeze([
      'Your previous response did not contain both required <bridge>...</bridge> and <knowledge>...</knowledge> XML blocks with valid non-empty content.',
      'Re-output strictly <bridge>...</bridge> followed by <knowledge>...</knowledge> and nothing else.',
      'The <knowledge> block must be a single line of at most 450 characters with no < or > characters inside.',
    ]),
    PromptLabels: Object.freeze({
      TellerPrefix: 'Teller: ',
      ListenersPrefix: 'Listeners: ',
      ListenersNone: '(none)',
      EraPrefix: 'Era: ',
      EraUnspecified: 'Unspecified past',
      FlashbackLocationPrefix: 'Flashback location: ',
      PresentLocationPrefix: 'Present location: ',
      ProseStylePrefix: 'Prose style: ',
      ProseStyleSeparator: ' / ',
    }),
    FallbackCopy: Object.freeze({
      BridgeFinished: ' finishes recounting the events at ',
      BridgeEraOpen: ' (',
      BridgeEraClose: ')',
      BridgeListenersPrefix: ' for ',
      BridgeReturnPrefix: ', and the moment settles back into ',
      BridgePeriod: '.',
      KnowledgeRecounted: ' recounted what happened at ',
      KnowledgeExcerptSeparator: ': ',
    }),
    Messages: Object.freeze({
      InvalidOptions: 'FlashbackSummarizer.summarize options must be a plain object.',
      InvalidPovName: 'povName must be a non-empty string.',
      InvalidListenerNames: 'listenerNames must be an array of strings.',
      InvalidEraLabel: 'eraLabel must be a string.',
      InvalidFlashbackLocation: 'flashbackLocation must be a non-empty string.',
      InvalidPresentLocation: 'presentLocation must be a non-empty string.',
      InvalidTurns: 'turns must be an array.',
      InvalidModel: 'model must be a non-empty string.',
      InvalidFallbackModel: 'fallbackModel must be null or a string.',
      InvalidSampling: 'sampling must be null or a plain object.',
      InvalidFallbackSampling: 'fallbackSampling must be null or a plain object.',
      InvalidClient: 'client must provide a complete() method.',
      InvalidCampaignId: 'campaignId must be a non-empty string.',
      InvalidRefusalPolicy: 'Unknown RefusalPolicy: ',
      InvalidLogContext: 'logContext must be null or a plain object.',
    }),

    /**
     * @returns {RegExp}
     */
    get BridgeTagPattern() {
      const settings = FlashbackSummarizer.Settings;
      return new RegExp(`${settings.BridgeOpenTag}([\\s\\S]*?)${settings.BridgeCloseTag}`, settings.CaseInsensitiveFlag);
    },

    /**
     * @returns {RegExp}
     */
    get KnowledgeTagPattern() {
      const settings = FlashbackSummarizer.Settings;
      return new RegExp(
        `${settings.KnowledgeOpenTag}([\\s\\S]*?)${settings.KnowledgeCloseTag}`,
        settings.CaseInsensitiveFlag,
      );
    },

    /**
     * @returns {RegExp}
     */
    get AngleBracketPattern() {
      return /[<>]/gu;
    },

    /**
     * @returns {RegExp}
     */
    get WhitespaceAndControlPattern() {
      return /[\p{Cc}\p{Zl}\p{Zp}\s]+/gu;
    },
  });

  /**
   * @param {string} rawText
   * @param {number} maxLength
   * @returns {string}
   */
  static #sanitizeKnowledge(rawText, maxLength) {
    const settings = FlashbackSummarizer.Settings;
    const cleaned = rawText
      .toWellFormed()
      .replace(settings.AngleBracketPattern, settings.EmptyText)
      .replace(settings.WhitespaceAndControlPattern, settings.Space)
      .trim();
    const codepoints = Array.from(cleaned);
    if (codepoints.length <= maxLength) {
      return cleaned;
    }
    const ellipsisLength = Array.from(settings.Ellipsis).length;
    const keepLength = Math.max(settings.One, maxLength - ellipsisLength);
    const truncated = codepoints.slice(settings.Zero, keepLength).join(settings.EmptyText).trim();
    return `${truncated}${settings.Ellipsis}`;
  }

  /**
   * @param {unknown} rawText
   * @returns {{bridgeText: string, knowledgeText: string} | null}
   */
  static #parseResponse(rawText) {
    const settings = FlashbackSummarizer.Settings;
    if (typeof rawText !== settings.Types.String) {
      return null;
    }
    const bridgeMatch = settings.BridgeTagPattern.exec(rawText);
    const knowledgeMatch = settings.KnowledgeTagPattern.exec(rawText);
    if (bridgeMatch === null || knowledgeMatch === null) {
      return null;
    }
    const bridgeText = bridgeMatch[settings.One].trim();
    if (bridgeText.length === settings.Zero) {
      return null;
    }
    const knowledgeText = FlashbackSummarizer.#sanitizeKnowledge(
      knowledgeMatch[settings.One],
      settings.MaxKnowledgeLength,
    );
    const knowledgeProblem = CardEntryRules.findLineProblem(
      knowledgeText,
      CardEntryRules.Settings.TextField,
      settings.MaxKnowledgeLength,
    );
    if (knowledgeProblem !== null) {
      return null;
    }
    return { bridgeText, knowledgeText };
  }

  /**
   * @param {unknown} source
   * @param {string[]} target
   * @returns {void}
   */
  static #collectSpendIds(source, target) {
    const settings = FlashbackSummarizer.Settings;
    if (source === null || typeof source !== settings.Types.Object) {
      return;
    }
    if (
      typeof source.spendId === settings.Types.String &&
      source.spendId.trim().length > settings.Zero &&
      !target.includes(source.spendId)
    ) {
      target.push(source.spendId);
    }
    if (Array.isArray(source.spendIds)) {
      for (const spendId of source.spendIds) {
        if (
          typeof spendId === settings.Types.String &&
          spendId.trim().length > settings.Zero &&
          !target.includes(spendId)
        ) {
          target.push(spendId);
        }
      }
    }
  }

  /**
   * @param {{povName: string, listenerNames: ReadonlyArray<string>, eraLabel?: string, flashbackLocation: string, presentLocation: string, prosePov?: string, proseTense?: string, turns: ReadonlyArray<object>, model: string, fallbackModel?: string | null, fallbackSampling?: object | null, sampling?: object | null, refusalPolicy?: string, client: {complete: Function}, modelCatalog?: {contextLength: (modelId: string) => number | null} | null, store?: {getSettings?: () => object, lowestCharsPerToken?: (model: string) => number | null, lowestCharsPerTokenOverall?: () => number | null} | null, campaignId: string, budget?: {limitTokens: number | null, estimate: (text: string) => number, fits: (usedTokens: number, text: string) => boolean} | null, signal?: AbortSignal | null, logContext?: object | null}} [options]
   * @returns {Promise<Readonly<{bridgeText: string, knowledgeText: string, spendIds: ReadonlyArray<string>, usedFallback: boolean}>>}
   * @throws {TypeError | RangeError | AbortError | Error}
   */
  static async summarize(options = {}) {
    const settings = FlashbackSummarizer.Settings;
    const types = settings.Types;
    const messages = settings.Messages;

    if (!CharacterCard.isPlainObject(options)) {
      throw new TypeError(messages.InvalidOptions);
    }
    const {
      povName,
      listenerNames,
      eraLabel = settings.EmptyText,
      flashbackLocation,
      presentLocation,
      prosePov = ProsePov.Default,
      proseTense = ProseTense.Default,
      turns,
      model,
      fallbackModel = null,
      fallbackSampling = null,
      sampling = null,
      refusalPolicy = RefusalPolicy.Default,
      client,
      modelCatalog = null,
      store = null,
      campaignId,
      budget = null,
      signal = null,
      logContext = null,
    } = options;

    if (typeof povName !== types.String || povName.trim().length === settings.Zero) {
      throw new RangeError(messages.InvalidPovName);
    }
    if (!Array.isArray(listenerNames) || !listenerNames.every((name) => typeof name === types.String)) {
      throw new TypeError(messages.InvalidListenerNames);
    }
    if (typeof eraLabel !== types.String) {
      throw new TypeError(messages.InvalidEraLabel);
    }
    if (typeof flashbackLocation !== types.String || flashbackLocation.trim().length === settings.Zero) {
      throw new RangeError(messages.InvalidFlashbackLocation);
    }
    if (typeof presentLocation !== types.String || presentLocation.trim().length === settings.Zero) {
      throw new RangeError(messages.InvalidPresentLocation);
    }
    ProsePov.label(prosePov);
    ProseTense.label(proseTense);
    if (!Array.isArray(turns)) {
      throw new TypeError(messages.InvalidTurns);
    }
    if (typeof model !== types.String || model.trim().length === settings.Zero) {
      throw new RangeError(messages.InvalidModel);
    }
    if (fallbackModel !== null && typeof fallbackModel !== types.String) {
      throw new TypeError(messages.InvalidFallbackModel);
    }
    if (sampling !== null && !CharacterCard.isPlainObject(sampling)) {
      throw new TypeError(messages.InvalidSampling);
    }
    if (fallbackSampling !== null && !CharacterCard.isPlainObject(fallbackSampling)) {
      throw new TypeError(messages.InvalidFallbackSampling);
    }
    if (!RefusalPolicy.isValid(refusalPolicy)) {
      throw new RangeError(`${messages.InvalidRefusalPolicy}${String(refusalPolicy)}`);
    }
    if (client === null || typeof client !== types.Object || typeof client.complete !== types.Function) {
      throw new TypeError(messages.InvalidClient);
    }
    if (typeof campaignId !== types.String || campaignId.trim().length === settings.Zero) {
      throw new RangeError(messages.InvalidCampaignId);
    }
    if (logContext !== null && !CharacterCard.isPlainObject(logContext)) {
      throw new TypeError(messages.InvalidLogContext);
    }
    AbortError.requireSignal(signal);

    const trimmedPovName = povName.trim();
    const cleanedListeners = listenerNames
      .map((name) => name.trim())
      .filter((name) => name.length > settings.Zero);
    const trimmedEraLabel = eraLabel.trim();
    const trimmedFlashbackLocation = flashbackLocation.trim();
    const trimmedPresentLocation = presentLocation.trim();
    const trimmedModel = model.trim();
    const trimmedFallbackModel = fallbackModel !== null && fallbackModel.trim().length > settings.Zero
      ? fallbackModel.trim()
      : null;

    const slotDefaults = CampaignModelSettings.Settings.DefaultSampling;
    const slotNames = CampaignModelSettings.Settings.SlotNames;
    const primarySampling = sampling ?? slotDefaults[slotNames.Scribe];
    const resolvedFallbackSampling = fallbackSampling ?? slotDefaults[slotNames.LogicFallback];

    const storeSettings = store !== null && typeof store.getSettings === types.Function
      ? store.getSettings()
      : null;
    const replyReserve = typeof storeSettings?.replyReserve === types.Number && Number.isInteger(storeSettings.replyReserve) && storeSettings.replyReserve > settings.Zero
      ? storeSettings.replyReserve
      : settings.DefaultReplyReserve;
    const maxTokens = Math.min(replyReserve, settings.MaxOutputTokens);

    if (budget !== null) {
      RequestBudget.validateUsage(budget, settings.Zero);
    }

    const systemPrompt = settings.SystemPromptLines.join(settings.LineSeparator);
    const labels = settings.PromptLabels;
    const headerLines = [
      `${labels.TellerPrefix}${trimmedPovName}`,
      `${labels.ListenersPrefix}${cleanedListeners.length > settings.Zero ? cleanedListeners.join(settings.CommaSeparator) : labels.ListenersNone}`,
      `${labels.EraPrefix}${trimmedEraLabel.length > settings.Zero ? trimmedEraLabel : labels.EraUnspecified}`,
      `${labels.FlashbackLocationPrefix}${trimmedFlashbackLocation}`,
      `${labels.PresentLocationPrefix}${trimmedPresentLocation}`,
      `${labels.ProseStylePrefix}${ProsePov.label(prosePov)}${labels.ProseStyleSeparator}${ProseTense.label(proseTense)}`,
      settings.EmptyText,
      settings.TranscriptOpenTag,
    ];
    const headerText = headerLines.join(settings.LineSeparator);

    const formattedEntries = [];
    for (const turn of turns) {
      if (turn === null || typeof turn !== types.Object) {
        continue;
      }
      const beatLines = [];
      if (Array.isArray(turn.beats) && turn.beats.length > settings.Zero) {
        for (const beat of turn.beats) {
          if (beat === null || typeof beat !== types.Object || typeof beat.text !== types.String) {
            continue;
          }
          const trimmedBeatText = beat.text.trim();
          if (trimmedBeatText.length === settings.Zero) {
            continue;
          }
          if (beat.speakerType === SpeakerType.Narrator) {
            beatLines.push(trimmedBeatText);
          } else {
            const speakerLabel = typeof beat.speakerName === types.String && beat.speakerName.trim().length > settings.Zero
              ? beat.speakerName.trim()
              : trimmedPovName;
            beatLines.push(`${speakerLabel}${settings.SpeakerSeparator}${trimmedBeatText}`);
          }
        }
      } else if (typeof turn.rawText === types.String && turn.rawText.trim().length > settings.Zero) {
        beatLines.push(turn.rawText.trim());
      }
      if (beatLines.length > settings.Zero) {
        formattedEntries.push(beatLines.join(settings.LineSeparator));
      }
    }

    let lastAttemptBudget = budget;
    let lastAttemptSystemPrompt = systemPrompt;
    let lastAttemptUserPrompt = settings.EmptyText;

    const baseLogContext = logContext === null ? {} : { ...logContext };
    const routed = await RefusalRouter.run({
      policy: refusalPolicy,
      primaryModel: trimmedModel,
      primarySampling,
      fallbackModel: trimmedFallbackModel,
      fallbackSampling: resolvedFallbackSampling,
      expectXmlTags: true,
      stage: SpendStage.Scribe,
      signal,
      executeAttempt: async ({ model: attemptModel, sampling: attemptSampling, nonExplicit, action }) => {
        const attemptSystemPrompt = ContentGuidance.withLogicRetry(systemPrompt, nonExplicit);
        let attemptBudget = budget;
        if (attemptBudget === null) {
          const contextLength = modelCatalog !== null && typeof modelCatalog.contextLength === types.Function
            ? modelCatalog.contextLength(attemptModel)
            : null;
          const charsPerToken =
            store !== null &&
            typeof store.lowestCharsPerToken === types.Function &&
            typeof store.lowestCharsPerTokenOverall === types.Function
              ? RequestBudget.charsPerToken({ store, model: attemptModel })
              : RequestBudget.StartingCharsPerToken;
          attemptBudget = RequestBudget.create({
            contextLength,
            replyReserve: maxTokens,
            charsPerToken,
          });
        }

        let usedTokens = attemptBudget.estimate(attemptSystemPrompt) +
          attemptBudget.estimate(headerText) +
          attemptBudget.estimate(settings.TranscriptCloseTag);
        const selectedEntries = [];
        for (let entryIndex = formattedEntries.length - settings.One; entryIndex >= settings.Zero; entryIndex -= settings.One) {
          const candidateEntry = formattedEntries[entryIndex];
          const paddedChunk = `${settings.ParagraphSeparator}${candidateEntry}`;
          if (selectedEntries.length > settings.Zero && !attemptBudget.fits(usedTokens, paddedChunk)) {
            break;
          }
          usedTokens += attemptBudget.estimate(paddedChunk);
          selectedEntries.push(candidateEntry);
        }
        selectedEntries.reverse();

        const attemptUserPrompt = [
          headerText,
          selectedEntries.join(settings.ParagraphSeparator),
          settings.TranscriptCloseTag,
        ].join(settings.LineSeparator);

        lastAttemptBudget = attemptBudget;
        lastAttemptSystemPrompt = attemptSystemPrompt;
        lastAttemptUserPrompt = attemptUserPrompt;

        return await client.complete({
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
          maxTokens,
          maxReasoningHeadroom: settings.MaxReasoningHeadroom,
          stage: SpendStage.Scribe,
          campaignId,
          logContext: Object.freeze({
            ...baseLogContext,
            action: action ?? baseLogContext.action ?? ReplyLogAction.ScribeUpdate,
          }),
          signal,
        });
      },
    });

    const spendIds = [];
    FlashbackSummarizer.#collectSpendIds(routed, spendIds);
    FlashbackSummarizer.#collectSpendIds(routed.result, spendIds);

    let parsed = FlashbackSummarizer.#parseResponse(routed.result?.text);
    if (parsed === null) {
      const repairResult = await FormatRepair.run({
        client,
        model: routed.finalModel,
        systemPrompt: lastAttemptSystemPrompt,
        originalUserPrompt: lastAttemptUserPrompt,
        invalidOutput: typeof routed.result?.text === types.String ? routed.result.text : settings.EmptyText,
        repairInstructions: settings.RepairInstructions,
        budget: lastAttemptBudget,
        sampling: routed.finalSampling,
        maxTokens,
        maxReasoningHeadroom: settings.MaxReasoningHeadroom,
        stage: SpendStage.Scribe,
        campaignId,
        logContext: Object.freeze({
          ...baseLogContext,
          action: ReplyLogAction.ScribeRepair,
        }),
        signal,
      });
      if (!repairResult.skippedBudget && repairResult.completion !== null) {
        FlashbackSummarizer.#collectSpendIds(repairResult.completion, spendIds);
        parsed = FlashbackSummarizer.#parseResponse(repairResult.completion.text);
      }
    }

    if (parsed !== null) {
      return Object.freeze({
        bridgeText: parsed.bridgeText,
        knowledgeText: parsed.knowledgeText,
        spendIds: Object.freeze(spendIds),
        usedFallback: false,
      });
    }

    const fallbackCopy = settings.FallbackCopy;
    const eraSegment = trimmedEraLabel.length > settings.Zero
      ? `${fallbackCopy.BridgeEraOpen}${trimmedEraLabel}${fallbackCopy.BridgeEraClose}`
      : settings.EmptyText;
    const listenerSegment = cleanedListeners.length > settings.Zero
      ? `${fallbackCopy.BridgeListenersPrefix}${cleanedListeners.join(settings.CommaSeparator)}`
      : settings.EmptyText;
    const fallbackBridge =
      `${trimmedPovName}${fallbackCopy.BridgeFinished}${trimmedFlashbackLocation}${eraSegment}` +
      `${listenerSegment}${fallbackCopy.BridgeReturnPrefix}${trimmedPresentLocation}${fallbackCopy.BridgePeriod}`;

    const lastEntry = formattedEntries.length > settings.Zero
      ? formattedEntries[formattedEntries.length - settings.One]
      : settings.EmptyText;
    const sanitizedExcerpt = lastEntry.length > settings.Zero
      ? FlashbackSummarizer.#sanitizeKnowledge(lastEntry, settings.MaxExcerptLength)
      : settings.EmptyText;
    const excerptSegment = sanitizedExcerpt.length > settings.Zero
      ? `${fallbackCopy.KnowledgeExcerptSeparator}${sanitizedExcerpt}`
      : settings.EmptyText;
    const rawFallbackKnowledge =
      `${trimmedPovName}${fallbackCopy.KnowledgeRecounted}${trimmedFlashbackLocation}${eraSegment}${excerptSegment}`;
    const fallbackKnowledge = CardEntryRules.checkText(
      FlashbackSummarizer.#sanitizeKnowledge(rawFallbackKnowledge, settings.MaxKnowledgeLength),
    );

    return Object.freeze({
      bridgeText: fallbackBridge,
      knowledgeText: fallbackKnowledge,
      spendIds: Object.freeze(spendIds),
      usedFallback: true,
    });
  }

  static {
    Object.freeze(this);
  }
}
