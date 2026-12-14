import { AbortError } from '../store/AbortError.mjs';

export class FormatRepair {
  static Settings = Object.freeze({
    PreviousOutputHeading: 'Previous invalid output:',
    OriginalInputHeading: 'Original input:',
    TrailingLeadSurrogatePattern: /[\uD800-\uDBFF]$/u,
    RoleSystem: 'system',
    RoleUser: 'user',
    EmptyText: '',
    LineSeparator: '\n',
    Zero: 0,
    One: 1,
    HalfDivisor: 2,
    Types: Object.freeze({
      String: 'string',
      Object: 'object',
      Function: 'function',
      Number: 'number',
    }),
    Messages: Object.freeze({
      InvalidOptions: 'FormatRepair options must be a plain object.',
      InvalidRepairInstructions: 'repairInstructions must be a non-empty array of non-empty strings.',
      InvalidOutput: 'invalidOutput must be a string.',
      InvalidOriginalUserPrompt: 'originalUserPrompt must be a string.',
      InvalidPreviousOutputHeading: 'previousOutputHeading must be a non-empty string.',
      InvalidOriginalInputHeading: 'originalInputHeading must be a non-empty string.',
      InvalidClient: 'client must provide a complete() method.',
      InvalidModel: 'model must be a non-empty string.',
      InvalidSystemPrompt: 'systemPrompt must be a string.',
      InvalidBudget: 'budget must provide limitTokens, estimate(), and fits().',
      InvalidSampling: 'sampling must be a plain object.',
      InvalidMaxTokens: 'maxTokens must be null or a positive integer.',
      InvalidMaxReasoningHeadroom: 'maxReasoningHeadroom must be null or a non-negative safe integer.',
      InvalidStage: 'stage must be a non-empty string.',
      InvalidCampaignId: 'campaignId must be a non-empty string.',
    }),
  });

  /**
   * @param {{repairInstructions: ReadonlyArray<string>, invalidOutput: string, originalUserPrompt: string, previousOutputHeading?: string, originalInputHeading?: string}} [options]
   * @returns {string}
   * @throws {TypeError}
   */
  static buildUserPrompt(options = {}) {
    const settings = FormatRepair.Settings;
    const types = settings.Types;
    const messages = settings.Messages;
    if (options === null || typeof options !== types.Object || Array.isArray(options)) {
      throw new TypeError(messages.InvalidOptions);
    }
    const {
      repairInstructions,
      invalidOutput,
      originalUserPrompt,
      previousOutputHeading = settings.PreviousOutputHeading,
      originalInputHeading = settings.OriginalInputHeading,
    } = options;

    if (
      !Array.isArray(repairInstructions) ||
      repairInstructions.length === settings.Zero ||
      !repairInstructions.every((line) => typeof line === types.String && line.trim().length > settings.Zero)
    ) {
      throw new TypeError(messages.InvalidRepairInstructions);
    }
    if (typeof invalidOutput !== types.String) {
      throw new TypeError(messages.InvalidOutput);
    }
    if (typeof originalUserPrompt !== types.String) {
      throw new TypeError(messages.InvalidOriginalUserPrompt);
    }
    if (typeof previousOutputHeading !== types.String || previousOutputHeading.trim().length === settings.Zero) {
      throw new TypeError(messages.InvalidPreviousOutputHeading);
    }
    if (typeof originalInputHeading !== types.String || originalInputHeading.trim().length === settings.Zero) {
      throw new TypeError(messages.InvalidOriginalInputHeading);
    }

    return [
      ...repairInstructions,
      settings.EmptyText,
      previousOutputHeading,
      invalidOutput,
      settings.EmptyText,
      originalInputHeading,
      originalUserPrompt,
    ].join(settings.LineSeparator);
  }

  /**
   * @param {{client: {complete: Function}, model: string, systemPrompt: string, originalUserPrompt: string, invalidOutput: string, repairInstructions: ReadonlyArray<string>, budget: {limitTokens: number | null, estimate: (text: string) => number, fits: (usedTokens: number, text: string) => boolean}, sampling: Readonly<{temperature?: number | null, minP?: number | null, frequencyPenalty?: number | null, presencePenalty?: number | null, reasoning?: string | null}>, maxTokens?: number | null, maxReasoningHeadroom?: number | null, stage: string, campaignId: string, logContext?: object | null, previousOutputHeading?: string, originalInputHeading?: string, signal?: AbortSignal | null}} [options]
   * @returns {Promise<Readonly<{completion: object | null, skippedBudget: boolean}>>}
   * @throws {TypeError | RangeError | Error}
   */
  static async run(options = {}) {
    const settings = FormatRepair.Settings;
    const types = settings.Types;
    const messages = settings.Messages;
    if (options === null || typeof options !== types.Object || Array.isArray(options)) {
      throw new TypeError(messages.InvalidOptions);
    }
    const {
      client,
      model,
      systemPrompt,
      originalUserPrompt,
      invalidOutput,
      repairInstructions,
      budget,
      sampling,
      maxTokens = null,
      maxReasoningHeadroom = null,
      stage,
      campaignId,
      logContext = null,
      previousOutputHeading = settings.PreviousOutputHeading,
      originalInputHeading = settings.OriginalInputHeading,
      signal = null,
    } = options;

    if (client === null || typeof client !== types.Object || typeof client.complete !== types.Function) {
      throw new TypeError(messages.InvalidClient);
    }
    if (typeof model !== types.String || model.trim().length === settings.Zero) {
      throw new TypeError(messages.InvalidModel);
    }
    if (typeof systemPrompt !== types.String) {
      throw new TypeError(messages.InvalidSystemPrompt);
    }
    if (
      budget === null ||
      typeof budget !== types.Object ||
      Array.isArray(budget) ||
      typeof budget.estimate !== types.Function ||
      typeof budget.fits !== types.Function ||
      (
        budget.limitTokens !== null &&
        (
          typeof budget.limitTokens !== types.Number ||
          !Number.isInteger(budget.limitTokens) ||
          budget.limitTokens < settings.Zero
        )
      )
    ) {
      throw new TypeError(messages.InvalidBudget);
    }
    if (sampling === null || typeof sampling !== types.Object || Array.isArray(sampling)) {
      throw new TypeError(messages.InvalidSampling);
    }
    if (
      maxTokens !== null &&
      (typeof maxTokens !== types.Number || !Number.isInteger(maxTokens) || maxTokens <= settings.Zero)
    ) {
      throw new TypeError(messages.InvalidMaxTokens);
    }
    if (
      maxReasoningHeadroom !== null &&
      (
        typeof maxReasoningHeadroom !== types.Number ||
        !Number.isSafeInteger(maxReasoningHeadroom) ||
        maxReasoningHeadroom < settings.Zero
      )
    ) {
      throw new RangeError(messages.InvalidMaxReasoningHeadroom);
    }
    if (typeof stage !== types.String || stage.trim().length === settings.Zero) {
      throw new TypeError(messages.InvalidStage);
    }
    if (typeof campaignId !== types.String || campaignId.trim().length === settings.Zero) {
      throw new TypeError(messages.InvalidCampaignId);
    }
    AbortError.requireSignal(signal);
    AbortError.throwIfAborted(signal, AbortError.Settings.RequestMessage);

    const fullPrompt = FormatRepair.buildUserPrompt({
      repairInstructions,
      invalidOutput,
      originalUserPrompt,
      previousOutputHeading,
      originalInputHeading,
    });

    let fittedPrompt = fullPrompt;
    if (budget.limitTokens !== null) {
      const systemTokens = budget.estimate(systemPrompt);
      if (!budget.fits(systemTokens, fullPrompt)) {
        const emptyInvalidPrompt = FormatRepair.buildUserPrompt({
          repairInstructions,
          invalidOutput: settings.EmptyText,
          originalUserPrompt,
          previousOutputHeading,
          originalInputHeading,
        });
        if (!budget.fits(systemTokens, emptyInvalidPrompt)) {
          return Object.freeze({ completion: null, skippedBudget: true });
        }
        let lowLength = settings.Zero;
        let highLength = invalidOutput.length;
        while (lowLength < highLength) {
          const midLength = Math.ceil((lowLength + highLength) / settings.HalfDivisor);
          const candidatePrompt = FormatRepair.buildUserPrompt({
            repairInstructions,
            invalidOutput: invalidOutput.slice(settings.Zero, midLength),
            originalUserPrompt,
            previousOutputHeading,
            originalInputHeading,
          });
          if (budget.fits(systemTokens, candidatePrompt)) {
            lowLength = midLength;
          } else {
            highLength = midLength - settings.One;
          }
        }
        const trimmedInvalid = invalidOutput
          .slice(settings.Zero, lowLength)
          .replace(settings.TrailingLeadSurrogatePattern, settings.EmptyText);
        fittedPrompt = FormatRepair.buildUserPrompt({
          repairInstructions,
          invalidOutput: trimmedInvalid,
          originalUserPrompt,
          previousOutputHeading,
          originalInputHeading,
        });
      }
    }

    const completion = await client.complete({
      model: model.trim(),
      messages: [
        { role: settings.RoleSystem, content: systemPrompt },
        { role: settings.RoleUser, content: fittedPrompt },
      ],
      temperature: sampling.temperature,
      minP: sampling.minP,
      frequencyPenalty: sampling.frequencyPenalty,
      presencePenalty: sampling.presencePenalty,
      reasoning: sampling.reasoning,
      maxTokens,
      maxReasoningHeadroom,
      stage: stage.trim(),
      campaignId: campaignId.trim(),
      logContext,
      signal,
    });

    return Object.freeze({ completion, skippedBudget: false });
  }

  static {
    Object.freeze(this);
  }
}
