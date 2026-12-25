import { AbortError } from '../store/AbortError.mjs';
import { ContentRefusalError } from './ContentRefusalError.mjs';
import { DegenerateOutputDetector } from './DegenerateOutputDetector.mjs';
import { DegenerateOutputError } from './DegenerateOutputError.mjs';
import { RefusalDetector } from './RefusalDetector.mjs';
import { RefusalRouter } from './RefusalRouter.mjs';
import { ReplyLogAction } from './ReplyLogAction.mjs';

export class ProseRecoveryRunner {
  static Settings = Object.freeze({
    Zero: 0,
    One: 1,
    NotStartedIndex: -1,
    EmptyText: '',
    RecoveryKind: Object.freeze({
      DegenerateRetry: 'degenerate_retry',
      DegenerateFallback: 'degenerate_fallback',
    }),
    AllowedOptionKeys: Object.freeze([
      'refusalPolicy',
      'primaryModel',
      'primarySampling',
      'fallbackModel',
      'fallbackSampling',
      'expectXmlTags',
      'stage',
      'executeAttempt',
      'extractDetection',
      'isExtraDegenerate',
      'onResetStream',
      'onDegenerateRetry',
      'signal',
    ]),
    Types: Object.freeze({
      Object: 'object',
      String: 'string',
      Function: 'function',
      Boolean: 'boolean',
      Number: 'number',
    }),
    Messages: Object.freeze({
      InvalidOptions: 'ProseRecoveryRunner options must be a plain object.',
      UnknownOptionPrefix: 'Unknown ProseRecoveryRunner option: ',
      InvalidPrimarySampling: 'primarySampling must be null or a plain object.',
      InvalidFallbackSampling: 'fallbackSampling must be null or a plain object.',
      InvalidStageType: 'stage must be a string.',
      InvalidStageEmpty: 'stage must be a non-empty string.',
      InvalidExecuteAttempt: 'executeAttempt must be a function.',
      InvalidExtractDetection: 'extractDetection must be null or a function.',
      InvalidIsExtraDegenerate: 'isExtraDegenerate must be null or a function.',
      InvalidOnResetStream: 'onResetStream must be null or a function.',
      InvalidOnDegenerateRetry: 'onDegenerateRetry must be null or a function.',
      InvalidExpectXmlTags: 'expectXmlTags must be a boolean.',
    }),
  });

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  static #isPlainObject(value) {
    return (
      value !== null &&
      typeof value === ProseRecoveryRunner.Settings.Types.Object &&
      !Array.isArray(value) &&
      (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null)
    );
  }

  /**
   * @param {unknown} source
   * @param {string[]} target
   * @returns {void}
   */
  static #collectSpendIds(source, target) {
    const settings = ProseRecoveryRunner.Settings;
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
   * @param {string} model
   * @param {string[]} attemptedModels
   * @returns {void}
   */
  static #recordAttemptModel(model, attemptedModels) {
    if (!attemptedModels.includes(model)) {
      attemptedModels.push(model);
    }
  }

  /**
   * @param {unknown} attemptResult
   * @param {((attemptResult: unknown) => {text?: string, rawText?: string, refusalText?: string | null, finishReason?: string | null, expectXmlTags?: boolean} | null) | null} extractDetection
   * @param {boolean} expectXmlTags
   * @returns {{text?: string, rawText?: string, refusalText?: string | null, finishReason?: string | null, expectXmlTags?: boolean} | null}
   */
  static #extractDetectionInput(attemptResult, extractDetection, expectXmlTags) {
    const settings = ProseRecoveryRunner.Settings;
    if (extractDetection !== null) {
      return extractDetection(attemptResult);
    }
    if (attemptResult !== null && typeof attemptResult === settings.Types.Object) {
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
      return { text, rawText, refusalText, finishReason, expectXmlTags };
    }
    return null;
  }

  /**
   * @param {unknown} attemptResult
   * @param {{text?: string, rawText?: string, expectXmlTags?: boolean} | null} detectionInput
   * @param {boolean} defaultExpectXmlTags
   * @param {((attemptResult: unknown) => string | boolean | null | undefined) | null} isExtraDegenerate
   * @returns {Readonly<{degenerate: boolean, reason: string | null}>}
   */
  static #evaluateDegenerate(attemptResult, detectionInput, defaultExpectXmlTags, isExtraDegenerate) {
    const settings = ProseRecoveryRunner.Settings;
    const resolvedExpectXmlTags = typeof detectionInput?.expectXmlTags === settings.Types.Boolean
      ? detectionInput.expectXmlTags
      : defaultExpectXmlTags;
    const detection = DegenerateOutputDetector.detect({
      text: detectionInput?.text,
      rawText: detectionInput?.rawText,
      expectXmlTags: resolvedExpectXmlTags,
    });
    if (detection.degenerate) {
      return detection;
    }
    if (isExtraDegenerate !== null) {
      const extraResult = isExtraDegenerate(attemptResult);
      if (typeof extraResult === settings.Types.String && extraResult.trim().length > settings.Zero) {
        return Object.freeze({ degenerate: true, reason: extraResult.trim() });
      }
      if (extraResult === true) {
        return Object.freeze({
          degenerate: true,
          reason: DegenerateOutputDetector.Settings.Reason.EmptyVisibleText,
        });
      }
    }
    return Object.freeze({ degenerate: false, reason: null });
  }

  /**
   * @param {readonly Readonly<{model: string}>[]} recoverySteps
   * @param {number} currentStepIndex
   * @param {string} currentModel
   * @returns {boolean}
   */
  static #hasDistinctFallbackStep(recoverySteps, currentStepIndex, currentModel) {
    const settings = ProseRecoveryRunner.Settings;
    for (let nextIndex = currentStepIndex + settings.One; nextIndex < recoverySteps.length; nextIndex += settings.One) {
      if (recoverySteps[nextIndex].model !== currentModel) {
        return true;
      }
    }
    return false;
  }

  /**
   * @template AttemptResult
   * @param {{refusalPolicy: string, primaryModel: string, primarySampling?: object | null, fallbackModel?: string | null, fallbackSampling?: object | null, expectXmlTags?: boolean, stage: string, executeAttempt: (context: Readonly<{step: Readonly<{kind: string, model: string, nonExplicit: boolean, useFallbackSampling: boolean, action: string | null}>, attemptIndex: number, model: string, sampling: unknown, nonExplicit: boolean, action: string | null}>) => Promise<AttemptResult>, extractDetection?: ((attemptResult: AttemptResult) => {text?: string, rawText?: string, refusalText?: string | null, finishReason?: string | null, expectXmlTags?: boolean} | null) | null, isExtraDegenerate?: ((attemptResult: AttemptResult) => string | boolean | null | undefined) | null, onResetStream?: ((info: Readonly<{model: string, reason: string | null, action: string | null}>) => void | Promise<void>) | null, onDegenerateRetry?: ((info: Readonly<{stage: string, model: string, action: string, reason: string | null}>) => void | Promise<void>) | null, signal?: AbortSignal | null}} [options]
   * @returns {Promise<Readonly<{result: AttemptResult, spendIds: ReadonlyArray<string>, recovered: boolean, recoveryKind: string, degenerateReason: string | null, finalModel: string}>>}
   * @throws {TypeError | RangeError | AbortError | ContentRefusalError | DegenerateOutputError | Error}
   */
  static async run(options = {}) {
    const settings = ProseRecoveryRunner.Settings;
    if (!ProseRecoveryRunner.#isPlainObject(options)) {
      throw new TypeError(settings.Messages.InvalidOptions);
    }
    for (const optionKey of Object.keys(options)) {
      if (!settings.AllowedOptionKeys.includes(optionKey)) {
        throw new TypeError(`${settings.Messages.UnknownOptionPrefix}${optionKey}`);
      }
    }

    const {
      refusalPolicy,
      primaryModel,
      primarySampling = null,
      fallbackModel = null,
      fallbackSampling = null,
      expectXmlTags = false,
      stage,
      executeAttempt,
      extractDetection = null,
      isExtraDegenerate = null,
      onResetStream = null,
      onDegenerateRetry = null,
      signal = null,
    } = options;

    RefusalRouter.planSteps({ policy: refusalPolicy, primaryModel, fallbackModel });
    const normalizedPrimary = primaryModel.trim();
    const trimmedFallback = typeof fallbackModel === settings.Types.String ? fallbackModel.trim() : settings.EmptyText;
    const normalizedFallback =
      trimmedFallback.length > settings.Zero && trimmedFallback !== normalizedPrimary
        ? trimmedFallback
        : null;

    if (primarySampling !== null && !ProseRecoveryRunner.#isPlainObject(primarySampling)) {
      throw new TypeError(settings.Messages.InvalidPrimarySampling);
    }
    if (fallbackSampling !== null && !ProseRecoveryRunner.#isPlainObject(fallbackSampling)) {
      throw new TypeError(settings.Messages.InvalidFallbackSampling);
    }
    if (typeof expectXmlTags !== settings.Types.Boolean) {
      throw new TypeError(settings.Messages.InvalidExpectXmlTags);
    }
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
    if (isExtraDegenerate !== null && typeof isExtraDegenerate !== settings.Types.Function) {
      throw new TypeError(settings.Messages.InvalidIsExtraDegenerate);
    }
    if (onResetStream !== null && typeof onResetStream !== settings.Types.Function) {
      throw new TypeError(settings.Messages.InvalidOnResetStream);
    }
    if (onDegenerateRetry !== null && typeof onDegenerateRetry !== settings.Types.Function) {
      throw new TypeError(settings.Messages.InvalidOnDegenerateRetry);
    }
    AbortError.requireSignal(signal);

    const attemptedModels = [];
    let attemptedNonExplicit = false;
    let lastAttemptIndex = settings.NotStartedIndex;

    const routed = await RefusalRouter.run({
      policy: refusalPolicy,
      primaryModel: normalizedPrimary,
      primarySampling,
      fallbackModel: normalizedFallback,
      fallbackSampling,
      expectXmlTags,
      stage: trimmedStage,
      signal,
      extractDetection,
      onResetStream: onResetStream === null
        ? null
        : async (resetInfo) => {
            await onResetStream(
              Object.freeze({
                model: resetInfo.step.model,
                reason: resetInfo.reason,
                action: resetInfo.step.action,
              }),
            );
          },
      executeAttempt: async (attemptContext) => {
        lastAttemptIndex = Math.max(lastAttemptIndex, attemptContext.attemptIndex);
        ProseRecoveryRunner.#recordAttemptModel(attemptContext.model, attemptedModels);
        if (attemptContext.nonExplicit) {
          attemptedNonExplicit = true;
        }
        return await executeAttempt(attemptContext);
      },
    });

    const initialDetectionInput = ProseRecoveryRunner.#extractDetectionInput(
      routed.result,
      extractDetection,
      expectXmlTags,
    );
    const initialDegenerate = ProseRecoveryRunner.#evaluateDegenerate(
      routed.result,
      initialDetectionInput,
      expectXmlTags,
      isExtraDegenerate,
    );
    if (!initialDegenerate.degenerate) {
      return Object.freeze({
        result: routed.result,
        spendIds: routed.spendIds,
        recovered: routed.recovered,
        recoveryKind: routed.recoveryKind,
        degenerateReason: null,
        finalModel: routed.finalModel,
      });
    }

    const firstReason = initialDegenerate.reason;
    const collectedSpendIds = [];
    ProseRecoveryRunner.#collectSpendIds(routed, collectedSpendIds);
    ProseRecoveryRunner.#collectSpendIds(routed.result, collectedSpendIds);

    if (
      routed.result !== null &&
      typeof routed.result === settings.Types.Object &&
      routed.result.flushed === true &&
      onResetStream !== null
    ) {
      await onResetStream(
        Object.freeze({
          model: routed.finalModel,
          reason: firstReason,
          action: null,
        }),
      );
    }

    const routedNonExplicit = routed.recoveryKind === RefusalRouter.Settings.StepKind.RetryNonExplicit;
    const recoverySteps = [];
    if (routed.finalModel === normalizedPrimary) {
      recoverySteps.push(
        Object.freeze({
          kind: settings.RecoveryKind.DegenerateRetry,
          model: normalizedPrimary,
          sampling: primarySampling,
          nonExplicit: routedNonExplicit,
          useFallbackSampling: false,
          action: ReplyLogAction.DegenerateRetry,
        }),
      );
      if (normalizedFallback !== null) {
        recoverySteps.push(
          Object.freeze({
            kind: settings.RecoveryKind.DegenerateFallback,
            model: normalizedFallback,
            sampling: fallbackSampling,
            nonExplicit: false,
            useFallbackSampling: true,
            action: ReplyLogAction.DegenerateFallback,
          }),
        );
      }
    } else {
      recoverySteps.push(
        Object.freeze({
          kind: settings.RecoveryKind.DegenerateRetry,
          model: routed.finalModel,
          sampling: fallbackSampling,
          nonExplicit: false,
          useFallbackSampling: true,
          action: ReplyLogAction.DegenerateRetry,
        }),
      );
    }

    let lastModel = routed.finalModel;
    let lastReason = firstReason;
    let nextAttemptIndex = lastAttemptIndex + settings.One;

    for (let stepIndex = settings.Zero; stepIndex < recoverySteps.length; stepIndex += settings.One) {
      AbortError.throwIfAborted(signal, AbortError.Settings.RequestMessage);
      const step = recoverySteps[stepIndex];
      const attemptIndex = nextAttemptIndex;
      nextAttemptIndex += settings.One;

      ProseRecoveryRunner.#recordAttemptModel(step.model, attemptedModels);
      if (step.nonExplicit) {
        attemptedNonExplicit = true;
      }

      if (onDegenerateRetry !== null) {
        await onDegenerateRetry(
          Object.freeze({
            stage: trimmedStage,
            model: step.model,
            action: step.action,
            reason: lastReason,
          }),
        );
      }

      let attemptResult;
      try {
        attemptResult = await executeAttempt(
          Object.freeze({
            step,
            attemptIndex,
            model: step.model,
            sampling: step.sampling,
            nonExplicit: step.nonExplicit,
            action: step.action,
          }),
        );
      } catch (caughtError) {
        if (AbortError.is(caughtError) || signal?.aborted === true) {
          throw caughtError;
        }
        const errorStatus =
          caughtError !== null &&
          typeof caughtError === settings.Types.Object &&
          typeof caughtError.statusCode === settings.Types.Number
            ? caughtError.statusCode
            : null;
        const errorMessage = caughtError instanceof Error ? caughtError.message : null;
        const isRefusalError =
          caughtError !== null &&
          typeof caughtError === settings.Types.Object &&
          (
            caughtError.isContentRefusal === true ||
            RefusalDetector.isHttpModerationError(errorStatus, errorMessage)
          );
        if (!isRefusalError) {
          throw caughtError;
        }

        ProseRecoveryRunner.#collectSpendIds(caughtError, collectedSpendIds);
        const refusalReason =
          typeof caughtError.reason === settings.Types.String &&
          caughtError.reason.trim().length > settings.Zero
            ? caughtError.reason.trim()
            : (
                typeof errorMessage === settings.Types.String &&
                errorMessage.trim().length > settings.Zero
                  ? errorMessage.trim()
                  : RefusalRouter.Settings.HttpModerationReason
              );

        if (caughtError.streamFlushed === true && onResetStream !== null) {
          await onResetStream(
            Object.freeze({
              model: step.model,
              reason: refusalReason,
              action: step.action,
            }),
          );
        }

        if (ProseRecoveryRunner.#hasDistinctFallbackStep(recoverySteps, stepIndex, step.model)) {
          lastModel = step.model;
          lastReason = refusalReason;
          continue;
        }

        throw new ContentRefusalError({
          stage: trimmedStage,
          reason: refusalReason,
          attemptedModels,
          attemptedNonExplicit,
          spendIds: collectedSpendIds,
        });
      }

      AbortError.throwIfAborted(signal, AbortError.Settings.RequestMessage);
      ProseRecoveryRunner.#collectSpendIds(attemptResult, collectedSpendIds);

      const attemptFlushed =
        attemptResult !== null &&
        typeof attemptResult === settings.Types.Object &&
        attemptResult.flushed === true;

      const detectionInput = ProseRecoveryRunner.#extractDetectionInput(
        attemptResult,
        extractDetection,
        expectXmlTags,
      );
      const resolvedExpectXmlTags = typeof detectionInput?.expectXmlTags === settings.Types.Boolean
        ? detectionInput.expectXmlTags
        : expectXmlTags;
      const refusalDetection = RefusalDetector.detect({
        text: detectionInput?.text,
        rawText: detectionInput?.rawText,
        refusalText: detectionInput?.refusalText,
        finishReason: detectionInput?.finishReason,
        expectXmlTags: resolvedExpectXmlTags,
      });
      const isRefused = refusalDetection.refused || (
        extractDetection === null &&
        attemptResult !== null &&
        typeof attemptResult === settings.Types.Object &&
        attemptResult.refused === true
      );

      if (isRefused) {
        const refusalReason = refusalDetection.refused
          ? refusalDetection.reason
          : RefusalDetector.Settings.Reason.ApiRefusalField;
        if (attemptFlushed && onResetStream !== null) {
          await onResetStream(
            Object.freeze({
              model: step.model,
              reason: refusalReason,
              action: step.action,
            }),
          );
        }
        if (ProseRecoveryRunner.#hasDistinctFallbackStep(recoverySteps, stepIndex, step.model)) {
          lastModel = step.model;
          lastReason = refusalReason;
          continue;
        }
        throw new ContentRefusalError({
          stage: trimmedStage,
          reason: refusalReason,
          attemptedModels,
          attemptedNonExplicit,
          spendIds: collectedSpendIds,
        });
      }

      const attemptDegenerate = ProseRecoveryRunner.#evaluateDegenerate(
        attemptResult,
        detectionInput,
        expectXmlTags,
        isExtraDegenerate,
      );
      if (!attemptDegenerate.degenerate) {
        return Object.freeze({
          result: attemptResult,
          spendIds: Object.freeze([...collectedSpendIds]),
          recovered: true,
          recoveryKind: step.kind,
          degenerateReason: firstReason,
          finalModel: step.model,
        });
      }

      if (attemptFlushed && onResetStream !== null) {
        await onResetStream(
          Object.freeze({
            model: step.model,
            reason: attemptDegenerate.reason,
            action: step.action,
          }),
        );
      }
      lastModel = step.model;
      lastReason = attemptDegenerate.reason;
    }

    throw new DegenerateOutputError({
      stage: trimmedStage,
      model: lastModel,
      reason: lastReason,
      attemptedModels,
      spendIds: collectedSpendIds,
    });
  }

  static {
    Object.freeze(this);
  }
}
