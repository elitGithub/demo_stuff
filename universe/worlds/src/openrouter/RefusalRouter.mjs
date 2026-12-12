import { AbortError } from '../store/AbortError.mjs';
import { RefusalPolicy } from '../store/enums/RefusalPolicy.mjs';
import { ContentRefusalError } from './ContentRefusalError.mjs';
import { RefusalDetector } from './RefusalDetector.mjs';
import { ReplyLogAction } from './ReplyLogAction.mjs';

export class RefusalRouter {
  static Settings = Object.freeze({
    Zero: 0,
    One: 1,
    EmptyText: '',
    StepKind: Object.freeze({
      Primary: 'primary',
      RetryNonExplicit: 'retry_non_explicit',
      Fallback: 'fallback',
    }),
    HttpModerationReason: 'http_moderation_error',
    Types: Object.freeze({
      Object: 'object',
      String: 'string',
      Function: 'function',
      Boolean: 'boolean',
    }),
    Messages: Object.freeze({
      InvalidOptions: 'RefusalRouter options must be a plain object.',
      InvalidPolicy: 'Unknown RefusalPolicy: ',
      InvalidPrimaryModelType: 'primaryModel must be a string.',
      InvalidPrimaryModelEmpty: 'primaryModel must be a non-empty string.',
      InvalidFallbackModel: 'fallbackModel must be null or a string.',
      InvalidStageType: 'stage must be a string.',
      InvalidStageEmpty: 'stage must be a non-empty string.',
      InvalidExecuteAttempt: 'executeAttempt must be a function.',
      InvalidExtractDetection: 'extractDetection must be null or a function.',
      InvalidOnResetStream: 'onResetStream must be null or a function.',
      InvalidExpectXmlTags: 'expectXmlTags must be a boolean.',
    }),
  });

  /**
   * @param {{policy: string, primaryModel: string, fallbackModel?: string | null}} [options]
   * @returns {ReadonlyArray<Readonly<{kind: string, model: string, nonExplicit: boolean, useFallbackSampling: boolean, action: string | null}>>}
   * @throws {TypeError | RangeError}
   */
  static planSteps(options = {}) {
    const settings = RefusalRouter.Settings;
    if (options === null || typeof options !== settings.Types.Object || Array.isArray(options)) {
      throw new TypeError(settings.Messages.InvalidOptions);
    }
    const { policy, primaryModel, fallbackModel = null } = options;

    if (!RefusalPolicy.isValid(policy)) {
      throw new RangeError(`${settings.Messages.InvalidPolicy}${String(policy)}`);
    }
    if (typeof primaryModel !== settings.Types.String) {
      throw new TypeError(settings.Messages.InvalidPrimaryModelType);
    }
    const normalizedPrimary = primaryModel.trim();
    if (normalizedPrimary.length === settings.Zero) {
      throw new RangeError(settings.Messages.InvalidPrimaryModelEmpty);
    }

    let normalizedFallback = null;
    if (fallbackModel !== null && fallbackModel !== undefined) {
      if (typeof fallbackModel !== settings.Types.String) {
        throw new TypeError(settings.Messages.InvalidFallbackModel);
      }
      const trimmedFallback = fallbackModel.trim();
      if (trimmedFallback.length > settings.Zero && trimmedFallback !== normalizedPrimary) {
        normalizedFallback = trimmedFallback;
      }
    }

    const primaryStep = Object.freeze({
      kind: settings.StepKind.Primary,
      model: normalizedPrimary,
      nonExplicit: false,
      useFallbackSampling: false,
      action: null,
    });
    const retryNonExplicitStep = Object.freeze({
      kind: settings.StepKind.RetryNonExplicit,
      model: normalizedPrimary,
      nonExplicit: true,
      useFallbackSampling: false,
      action: ReplyLogAction.RefusalRetryNonExplicit,
    });
    const fallbackStep = normalizedFallback !== null
      ? Object.freeze({
        kind: settings.StepKind.Fallback,
        model: normalizedFallback,
        nonExplicit: false,
        useFallbackSampling: true,
        action: ReplyLogAction.RefusalFallback,
      })
      : null;

    const steps = [primaryStep];
    switch (policy) {
      case RefusalPolicy.NonExplicitThenFallback: {
        steps.push(retryNonExplicitStep);
        if (fallbackStep !== null) {
          steps.push(fallbackStep);
        }
        break;
      }
      case RefusalPolicy.FallbackThenNonExplicit: {
        if (fallbackStep !== null) {
          steps.push(fallbackStep);
        }
        steps.push(retryNonExplicitStep);
        break;
      }
      case RefusalPolicy.NonExplicitOnly: {
        steps.push(retryNonExplicitStep);
        break;
      }
      case RefusalPolicy.FallbackOnly: {
        if (fallbackStep !== null) {
          steps.push(fallbackStep);
        }
        break;
      }
    }

    return Object.freeze(steps);
  }

  /**
   * @param {unknown} source
   * @param {string[]} target
   * @returns {void}
   */
  static #collectSpendIds(source, target) {
    const settings = RefusalRouter.Settings;
    if (source === null || typeof source !== settings.Types.Object) {
      return;
    }
    if (
      typeof source.spendId === settings.Types.String &&
      source.spendId.length > settings.Zero &&
      !target.includes(source.spendId)
    ) {
      target.push(source.spendId);
    }
    if (Array.isArray(source.spendIds)) {
      for (const spendIdEntry of source.spendIds) {
        if (
          typeof spendIdEntry === settings.Types.String &&
          spendIdEntry.length > settings.Zero &&
          !target.includes(spendIdEntry)
        ) {
          target.push(spendIdEntry);
        }
      }
    }
  }

  /**
   * @template AttemptResult
   * @param {{policy: string, primaryModel: string, primarySampling?: unknown, fallbackModel?: string | null, fallbackSampling?: unknown, expectXmlTags?: boolean, stage: string, executeAttempt: (context: Readonly<{step: Readonly<{kind: string, model: string, nonExplicit: boolean, useFallbackSampling: boolean, action: string | null}>, attemptIndex: number, model: string, sampling: unknown, nonExplicit: boolean, action: string | null}>) => Promise<AttemptResult>, extractDetection?: ((attemptResult: AttemptResult) => {text?: string, rawText?: string, refusalText?: string | null, finishReason?: string | null, expectXmlTags?: boolean} | null) | null, onResetStream?: ((info: Readonly<{step: Readonly<{kind: string, model: string, nonExplicit: boolean, useFallbackSampling: boolean, action: string | null}>, attemptIndex: number, reason: string | null}>) => void | Promise<void>) | null, signal?: AbortSignal | null}} [options]
   * @returns {Promise<Readonly<{result: AttemptResult, recovered: boolean, recoveryKind: string, finalModel: string, finalSampling: unknown, spendIds: ReadonlyArray<string>, refusalCount: number}>>}
   * @throws {TypeError | RangeError | AbortError | ContentRefusalError | Error}
   */
  static async run(options = {}) {
    const settings = RefusalRouter.Settings;
    if (options === null || typeof options !== settings.Types.Object || Array.isArray(options)) {
      throw new TypeError(settings.Messages.InvalidOptions);
    }
    const {
      policy,
      primaryModel,
      primarySampling = null,
      fallbackModel = null,
      fallbackSampling = null,
      expectXmlTags = false,
      stage,
      executeAttempt,
      extractDetection = null,
      onResetStream = null,
      signal = null,
    } = options;

    const steps = RefusalRouter.planSteps({ policy, primaryModel, fallbackModel });
    if (typeof stage !== settings.Types.String) {
      throw new TypeError(settings.Messages.InvalidStageType);
    }
    const trimmedStage = stage.trim();
    if (trimmedStage.length === settings.Zero) {
      throw new RangeError(settings.Messages.InvalidStageEmpty);
    }
    if (typeof executeAttempt !== settings.Types.Function) {
      throw new TypeError(settings.Messages.InvalidExecuteAttempt);
    }
    if (extractDetection !== null && typeof extractDetection !== settings.Types.Function) {
      throw new TypeError(settings.Messages.InvalidExtractDetection);
    }
    if (onResetStream !== null && typeof onResetStream !== settings.Types.Function) {
      throw new TypeError(settings.Messages.InvalidOnResetStream);
    }
    if (typeof expectXmlTags !== settings.Types.Boolean) {
      throw new TypeError(settings.Messages.InvalidExpectXmlTags);
    }
    AbortError.requireSignal(signal);

    const collectedSpendIds = [];
    const attemptedModels = [];
    let attemptedNonExplicit = false;
    let refusalCount = settings.Zero;
    let lastRefusalReason = null;

    for (let attemptIndex = settings.Zero; attemptIndex < steps.length; attemptIndex += settings.One) {
      AbortError.throwIfAborted(signal, AbortError.Settings.RequestMessage);
      const step = steps[attemptIndex];
      const sampling = step.useFallbackSampling ? fallbackSampling : primarySampling;
      const isLastStep = attemptIndex === steps.length - settings.One;

      if (!attemptedModels.includes(step.model)) {
        attemptedModels.push(step.model);
      }
      if (step.nonExplicit) {
        attemptedNonExplicit = true;
      }

      let attemptResult;
      try {
        attemptResult = await executeAttempt(
          Object.freeze({
            step,
            attemptIndex,
            model: step.model,
            sampling,
            nonExplicit: step.nonExplicit,
            action: step.action,
          }),
        );
      } catch (caughtError) {
        if (AbortError.is(caughtError) || signal?.aborted === true) {
          throw caughtError;
        }
        const isRefusalError =
          caughtError !== null &&
          typeof caughtError === settings.Types.Object &&
          caughtError.isContentRefusal === true;
        if (!isRefusalError) {
          throw caughtError;
        }
        RefusalRouter.#collectSpendIds(caughtError, collectedSpendIds);
        refusalCount += settings.One;
        if (
          typeof caughtError.reason === settings.Types.String &&
          caughtError.reason.trim().length > settings.Zero
        ) {
          lastRefusalReason = caughtError.reason.trim();
        } else if (
          typeof caughtError.message === settings.Types.String &&
          caughtError.message.trim().length > settings.Zero
        ) {
          lastRefusalReason = caughtError.message.trim();
        } else {
          lastRefusalReason = settings.HttpModerationReason;
        }

        if (isLastStep) {
          break;
        }
        if (caughtError.streamFlushed === true && onResetStream !== null) {
          await onResetStream(Object.freeze({ step, attemptIndex, reason: lastRefusalReason }));
        }
        continue;
      }

      AbortError.throwIfAborted(signal, AbortError.Settings.RequestMessage);
      RefusalRouter.#collectSpendIds(attemptResult, collectedSpendIds);

      let detectionInput;
      if (extractDetection !== null) {
        detectionInput = extractDetection(attemptResult);
      } else if (attemptResult !== null && typeof attemptResult === settings.Types.Object) {
        const text = typeof attemptResult.text === settings.Types.String
          ? attemptResult.text
          : (typeof attemptResult.visible === settings.Types.String ? attemptResult.visible : settings.EmptyText);
        const rawText = typeof attemptResult.raw === settings.Types.String
          ? attemptResult.raw
          : (typeof attemptResult.rawText === settings.Types.String ? attemptResult.rawText : settings.EmptyText);
        const refusalText = typeof attemptResult.refusal === settings.Types.String
          ? attemptResult.refusal
          : (typeof attemptResult.refusalText === settings.Types.String ? attemptResult.refusalText : null);
        const finishReason = typeof attemptResult.finishReason === settings.Types.String
          ? attemptResult.finishReason
          : null;
        detectionInput = { text, rawText, refusalText, finishReason, expectXmlTags };
      } else {
        detectionInput = null;
      }

      const detection = RefusalDetector.detect({
        text: detectionInput?.text,
        rawText: detectionInput?.rawText,
        refusalText: detectionInput?.refusalText,
        finishReason: detectionInput?.finishReason,
        expectXmlTags: typeof detectionInput?.expectXmlTags === settings.Types.Boolean
          ? detectionInput.expectXmlTags
          : expectXmlTags,
      });

      const isRefused = detection.refused || (
        extractDetection === null &&
        attemptResult !== null &&
        typeof attemptResult === settings.Types.Object &&
        attemptResult.refused === true
      );

      if (!isRefused) {
        return Object.freeze({
          result: attemptResult,
          recovered: attemptIndex > settings.Zero,
          recoveryKind: step.kind,
          finalModel: step.model,
          finalSampling: sampling,
          spendIds: Object.freeze([...collectedSpendIds]),
          refusalCount,
        });
      }

      refusalCount += settings.One;
      lastRefusalReason = detection.refused
        ? detection.reason
        : RefusalDetector.Settings.Reason.ApiRefusalField;

      if (isLastStep) {
        break;
      }
      if (
        attemptResult !== null &&
        typeof attemptResult === settings.Types.Object &&
        attemptResult.flushed === true &&
        onResetStream !== null
      ) {
        await onResetStream(Object.freeze({ step, attemptIndex, reason: lastRefusalReason }));
      }
    }

    throw new ContentRefusalError({
      stage: trimmedStage,
      reason: lastRefusalReason,
      attemptedModels,
      attemptedNonExplicit,
      spendIds: collectedSpendIds,
    });
  }

  static {
    Object.freeze(this);
  }
}
