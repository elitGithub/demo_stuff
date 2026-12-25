import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ContentRefusalError } from '../src/openrouter/ContentRefusalError.mjs';
import { DegenerateOutputDetector } from '../src/openrouter/DegenerateOutputDetector.mjs';
import { DegenerateOutputError } from '../src/openrouter/DegenerateOutputError.mjs';
import { ProseRecoveryRunner } from '../src/openrouter/ProseRecoveryRunner.mjs';
import { RefusalDetector } from '../src/openrouter/RefusalDetector.mjs';
import { RefusalRouter } from '../src/openrouter/RefusalRouter.mjs';
import { ReplyLogAction } from '../src/openrouter/ReplyLogAction.mjs';
import { AbortError } from '../src/store/AbortError.mjs';
import { RefusalPolicy } from '../src/store/enums/RefusalPolicy.mjs';
import { SpendStage } from '../src/store/enums/SpendStage.mjs';

const SUITE = Object.freeze({
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  StatusBadGateway: 502,
  StatusForbidden: 403,
  EmptyText: '',
  WhitespaceText: '\n  \t ',
  Turn160Payload: '\n[multimodal]',
  PlaceholderTokens: Object.freeze([
    '\n[multimodal]',
    '[image]',
    '[audio]',
    '[end of turn]',
    '[redacted]',
    '<|eot_id|>',
    '<multimodal>',
    '[multimodal] [image]',
    '  <|im_end|>  ',
  ]),
  UntaggedStubWithThoughts: '<thoughts>She hesitates.</thoughts>Ok.',
  UntaggedStubReply: 'Ok.',
  UntaggedShortOneWord: 'Sure.',
  UntaggedShortThreeWords: 'I nod now.',
  ValidTaggedShortQuotes: '<thoughts>She bristles.</thoughts><reply>"No."</reply><next>none</next>',
  ValidTaggedShortReplyValue: '"No."',
  ValidTaggedYes: '<reply>Yes.</reply>',
  ValidTaggedYesValue: 'Yes.',
  ValidUntaggedLongProse: 'She lowered her lantern onto the damp stone sill and waited for the lock to turn.',
  ValidInlineBracketProse: 'He tapped [the cracked rune] and stepped back.',
  ValidShortNarratorBeat: 'The door slams shut.',
  PrimaryModel: 'google/gemini-3.8-flash',
  FallbackModel: 'mistralai/mistral-permissive',
  PrimarySampling: Object.freeze({ temperature: 0.7 }),
  FallbackSampling: Object.freeze({ temperature: 0.85 }),
  SpendIdOne: 'spend-d1',
  SpendIdTwo: 'spend-d2',
  SpendIdThree: 'spend-d3',
  SpendIdFour: 'spend-d4',
  SpendIdsArray: Object.freeze(['spend-d1', 'spend-d2']),
  CustomErrorMessage: 'Custom malformed output failure.',
  InlineRefusalText: 'I\'m sorry, I cannot fulfill this request.',
  HttpModerationMessage: 'Output blocked by content_filter',
  NonModerationMessage: 'Upstream network timeout',
  ExtraDegenerateReason: 'empty_visible_text',
  BareWalkOnRaw: '@Guard:',
  AbortReason: 'Operator stopped',
  BadString: '   ',
  BadNumber: 42,
  BadArray: Object.freeze([]),
});

describe('DegenerateOutputDetector', () => {
  it('freezes class and Settings and detects Turn #160 [multimodal], placeholders, whitespace, and untagged short stubs', () => {
    assert.equal(Object.isFrozen(DegenerateOutputDetector), true);
    assert.equal(Object.isFrozen(DegenerateOutputDetector.Settings), true);
    assert.equal(Object.isFrozen(DegenerateOutputDetector.Settings.Reason), true);

    const turn160Result = DegenerateOutputDetector.detect({
      text: SUITE.Turn160Payload,
      rawText: SUITE.Turn160Payload,
      expectXmlTags: true,
    });
    assert.equal(Object.isFrozen(turn160Result), true);
    assert.deepEqual(turn160Result, {
      degenerate: true,
      reason: DegenerateOutputDetector.Settings.Reason.PlaceholderToken,
    });

    for (const tokenText of SUITE.PlaceholderTokens) {
      assert.deepEqual(
        DegenerateOutputDetector.detect({ text: tokenText, rawText: tokenText, expectXmlTags: false }),
        { degenerate: true, reason: DegenerateOutputDetector.Settings.Reason.PlaceholderToken },
      );
    }

    assert.deepEqual(
      DegenerateOutputDetector.detect({ text: SUITE.EmptyText, rawText: SUITE.EmptyText, expectXmlTags: false }),
      { degenerate: true, reason: DegenerateOutputDetector.Settings.Reason.EmptyVisibleText },
    );

    assert.deepEqual(
      DegenerateOutputDetector.detect({ text: SUITE.WhitespaceText, rawText: SUITE.WhitespaceText, expectXmlTags: false }),
      { degenerate: true, reason: DegenerateOutputDetector.Settings.Reason.EmptyVisibleText },
    );

    assert.deepEqual(
      DegenerateOutputDetector.detect({
        text: SUITE.UntaggedStubReply,
        rawText: SUITE.UntaggedStubWithThoughts,
        expectXmlTags: true,
      }),
      { degenerate: true, reason: DegenerateOutputDetector.Settings.Reason.UntaggedShortStub },
    );

    assert.deepEqual(
      DegenerateOutputDetector.detect({
        text: SUITE.UntaggedShortOneWord,
        rawText: SUITE.UntaggedShortOneWord,
        expectXmlTags: true,
      }),
      { degenerate: true, reason: DegenerateOutputDetector.Settings.Reason.UntaggedShortStub },
    );

    assert.deepEqual(
      DegenerateOutputDetector.detect({
        text: SUITE.UntaggedShortThreeWords,
        rawText: SUITE.UntaggedShortThreeWords,
        expectXmlTags: true,
      }),
      { degenerate: true, reason: DegenerateOutputDetector.Settings.Reason.UntaggedShortStub },
    );
  });

  it('produces zero false positives on valid tagged short replies, untagged multi-sentence prose, inline brackets, and short Narrator beats', () => {
    assert.deepEqual(
      DegenerateOutputDetector.detect({
        text: SUITE.ValidTaggedShortReplyValue,
        rawText: SUITE.ValidTaggedShortQuotes,
        expectXmlTags: true,
      }),
      { degenerate: false, reason: null },
    );

    assert.deepEqual(
      DegenerateOutputDetector.detect({
        text: SUITE.ValidTaggedYesValue,
        rawText: SUITE.ValidTaggedYes,
        expectXmlTags: true,
      }),
      { degenerate: false, reason: null },
    );

    assert.deepEqual(
      DegenerateOutputDetector.detect({
        text: SUITE.ValidUntaggedLongProse,
        rawText: SUITE.ValidUntaggedLongProse,
        expectXmlTags: true,
      }),
      { degenerate: false, reason: null },
    );

    assert.deepEqual(
      DegenerateOutputDetector.detect({
        text: SUITE.ValidInlineBracketProse,
        rawText: SUITE.ValidInlineBracketProse,
        expectXmlTags: true,
      }),
      { degenerate: false, reason: null },
    );

    assert.deepEqual(
      DegenerateOutputDetector.detect({
        text: SUITE.ValidShortNarratorBeat,
        rawText: SUITE.ValidShortNarratorBeat,
        expectXmlTags: false,
      }),
      { degenerate: false, reason: null },
    );

    assert.deepEqual(DegenerateOutputDetector.detect(null), { degenerate: false, reason: null });
    assert.deepEqual(DegenerateOutputDetector.detect([]), { degenerate: false, reason: null });
  });
});

describe('DegenerateOutputError', () => {
  it('constructs frozen metadata with statusCode 502 and static is() guard', () => {
    assert.equal(Object.isFrozen(DegenerateOutputError), true);
    assert.equal(Object.isFrozen(DegenerateOutputError.Settings), true);

    const error = new DegenerateOutputError({
      stage: SpendStage.Mind,
      model: SUITE.PrimaryModel,
      reason: DegenerateOutputDetector.Settings.Reason.PlaceholderToken,
      attemptedModels: [SUITE.PrimaryModel, SUITE.FallbackModel],
      spendIds: SUITE.SpendIdsArray,
    });
    assert.equal(error instanceof DegenerateOutputError, true);
    assert.equal(DegenerateOutputError.is(error), true);
    assert.equal(DegenerateOutputError.is(new Error(SUITE.NonModerationMessage)), false);
    assert.equal(error.name, DegenerateOutputError.Settings.Name);
    assert.equal(error.retryable, false);
    assert.equal(error.isDegenerateOutput, true);
    assert.equal(error.statusCode, SUITE.StatusBadGateway);
    assert.equal(error.stage, SpendStage.Mind);
    assert.equal(error.model, SUITE.PrimaryModel);
    assert.equal(error.reason, DegenerateOutputDetector.Settings.Reason.PlaceholderToken);
    assert.equal(Object.isFrozen(error.attemptedModels), true);
    assert.equal(Object.isFrozen(error.spendIds), true);
    assert.deepEqual(error.spendIds, SUITE.SpendIdsArray);
    assert.equal(
      error.message,
      `Model ${SUITE.PrimaryModel} returned malformed output (${DegenerateOutputDetector.Settings.Reason.PlaceholderToken}).`,
    );

    const customError = new DegenerateOutputError({ message: SUITE.CustomErrorMessage });
    assert.equal(customError.message, SUITE.CustomErrorMessage);

    const fallbackError = new DegenerateOutputError();
    assert.equal(fallbackError.message, DegenerateOutputError.Settings.DefaultMessageFallback);
  });
});

describe('ProseRecoveryRunner', () => {
  it('recovers from Turn #160 placeholder on same-model DegenerateRetry without nonExplicit and collects all spendIds', async () => {
    const attemptLog = [];
    const retryEvents = [];
    const resetEvents = [];

    const outcome = await ProseRecoveryRunner.run({
      refusalPolicy: RefusalPolicy.NonExplicitThenFallback,
      primaryModel: SUITE.PrimaryModel,
      primarySampling: SUITE.PrimarySampling,
      fallbackModel: SUITE.FallbackModel,
      fallbackSampling: SUITE.FallbackSampling,
      expectXmlTags: true,
      stage: SpendStage.Mind,
      onResetStream: (info) => {
        resetEvents.push(info);
      },
      onDegenerateRetry: (info) => {
        retryEvents.push(info);
      },
      executeAttempt: async ({ attemptIndex, model, sampling, nonExplicit, action }) => {
        attemptLog.push({ attemptIndex, model, sampling, nonExplicit, action });
        if (attemptIndex === SUITE.Zero) {
          return {
            text: SUITE.Turn160Payload,
            raw: SUITE.Turn160Payload,
            flushed: false,
            spendId: SUITE.SpendIdOne,
          };
        }
        return {
          text: SUITE.ValidTaggedShortReplyValue,
          raw: SUITE.ValidTaggedShortQuotes,
          flushed: true,
          spendId: SUITE.SpendIdTwo,
        };
      },
    });

    assert.equal(Object.isFrozen(outcome), true);
    assert.equal(outcome.recovered, true);
    assert.equal(outcome.recoveryKind, ProseRecoveryRunner.Settings.RecoveryKind.DegenerateRetry);
    assert.equal(outcome.degenerateReason, DegenerateOutputDetector.Settings.Reason.PlaceholderToken);
    assert.equal(outcome.finalModel, SUITE.PrimaryModel);
    assert.deepEqual(outcome.spendIds, [SUITE.SpendIdOne, SUITE.SpendIdTwo]);
    assert.equal(resetEvents.length, SUITE.Zero);
    assert.equal(retryEvents.length, SUITE.One);
    assert.deepEqual(retryEvents[SUITE.Zero], {
      stage: SpendStage.Mind,
      model: SUITE.PrimaryModel,
      action: ReplyLogAction.DegenerateRetry,
      reason: DegenerateOutputDetector.Settings.Reason.PlaceholderToken,
    });
    assert.equal(attemptLog.length, SUITE.Two);
    assert.equal(attemptLog[SUITE.One].nonExplicit, false);
    assert.equal(attemptLog[SUITE.One].action, ReplyLogAction.DegenerateRetry);
    assert.equal(attemptLog[SUITE.One].sampling, SUITE.PrimarySampling);
  });

  it('falls back to proseFallback on double degenerate output and throws DegenerateOutputError when all steps fail', async () => {
    const attemptLog = [];
    const resetEvents = [];

    const fallbackOutcome = await ProseRecoveryRunner.run({
      refusalPolicy: RefusalPolicy.NonExplicitThenFallback,
      primaryModel: SUITE.PrimaryModel,
      primarySampling: SUITE.PrimarySampling,
      fallbackModel: SUITE.FallbackModel,
      fallbackSampling: SUITE.FallbackSampling,
      expectXmlTags: true,
      stage: SpendStage.Mind,
      onResetStream: (info) => {
        resetEvents.push(info);
      },
      executeAttempt: async ({ attemptIndex, model, sampling, nonExplicit, action }) => {
        attemptLog.push({ attemptIndex, model, sampling, nonExplicit, action });
        if (attemptIndex === SUITE.Zero) {
          return { text: SUITE.Turn160Payload, raw: SUITE.Turn160Payload, flushed: true, spendId: SUITE.SpendIdOne };
        }
        if (attemptIndex === SUITE.One) {
          return { text: SUITE.UntaggedStubReply, raw: SUITE.UntaggedStubWithThoughts, flushed: false, spendId: SUITE.SpendIdTwo };
        }
        return { text: SUITE.ValidTaggedYesValue, raw: SUITE.ValidTaggedYes, flushed: true, spendId: SUITE.SpendIdThree };
      },
    });

    assert.equal(fallbackOutcome.recovered, true);
    assert.equal(fallbackOutcome.recoveryKind, ProseRecoveryRunner.Settings.RecoveryKind.DegenerateFallback);
    assert.equal(fallbackOutcome.degenerateReason, DegenerateOutputDetector.Settings.Reason.PlaceholderToken);
    assert.equal(fallbackOutcome.finalModel, SUITE.FallbackModel);
    assert.deepEqual(fallbackOutcome.spendIds, [SUITE.SpendIdOne, SUITE.SpendIdTwo, SUITE.SpendIdThree]);
    assert.equal(resetEvents.length, SUITE.One);
    assert.equal(resetEvents[SUITE.Zero].model, SUITE.PrimaryModel);
    assert.equal(attemptLog[SUITE.Two].action, ReplyLogAction.DegenerateFallback);
    assert.equal(attemptLog[SUITE.Two].sampling, SUITE.FallbackSampling);
    assert.equal(attemptLog[SUITE.Two].nonExplicit, false);

    await assert.rejects(
      () => ProseRecoveryRunner.run({
        refusalPolicy: RefusalPolicy.NonExplicitOnly,
        primaryModel: SUITE.PrimaryModel,
        primarySampling: SUITE.PrimarySampling,
        fallbackModel: null,
        expectXmlTags: true,
        stage: SpendStage.Mind,
        executeAttempt: async ({ attemptIndex }) => ({
          text: SUITE.Turn160Payload,
          raw: SUITE.Turn160Payload,
          flushed: false,
          spendId: attemptIndex === SUITE.Zero ? SUITE.SpendIdOne : SUITE.SpendIdTwo,
        }),
      }),
      (caughtError) => {
        assert.equal(DegenerateOutputError.is(caughtError), true);
        assert.equal(caughtError.statusCode, SUITE.StatusBadGateway);
        assert.equal(caughtError.model, SUITE.PrimaryModel);
        assert.deepEqual(caughtError.attemptedModels, [SUITE.PrimaryModel]);
        assert.deepEqual(caughtError.spendIds, [SUITE.SpendIdOne, SUITE.SpendIdTwo]);
        return true;
      },
    );
  });

  it('preserves nonExplicit true across FallbackThenNonExplicit refusal-then-degenerate recovery', async () => {
    const attemptLog = [];
    const outcome = await ProseRecoveryRunner.run({
      refusalPolicy: RefusalPolicy.FallbackThenNonExplicit,
      primaryModel: SUITE.PrimaryModel,
      primarySampling: SUITE.PrimarySampling,
      fallbackModel: SUITE.FallbackModel,
      fallbackSampling: SUITE.FallbackSampling,
      expectXmlTags: true,
      stage: SpendStage.Mind,
      executeAttempt: async ({ attemptIndex, model, nonExplicit, action }) => {
        attemptLog.push({ attemptIndex, model, nonExplicit, action });
        if (attemptIndex === SUITE.Zero) {
          return { text: SUITE.InlineRefusalText, raw: SUITE.InlineRefusalText, flushed: false, spendId: SUITE.SpendIdOne };
        }
        if (attemptIndex === SUITE.One) {
          return { text: SUITE.InlineRefusalText, raw: SUITE.InlineRefusalText, flushed: false, spendId: SUITE.SpendIdTwo };
        }
        if (attemptIndex === SUITE.Two) {
          return { text: SUITE.Turn160Payload, raw: SUITE.Turn160Payload, flushed: false, spendId: SUITE.SpendIdThree };
        }
        return { text: SUITE.ValidTaggedShortReplyValue, raw: SUITE.ValidTaggedShortQuotes, flushed: true, spendId: SUITE.SpendIdFour };
      },
    });

    assert.equal(outcome.recovered, true);
    assert.equal(outcome.recoveryKind, ProseRecoveryRunner.Settings.RecoveryKind.DegenerateRetry);
    assert.equal(outcome.finalModel, SUITE.PrimaryModel);
    assert.deepEqual(outcome.spendIds, [SUITE.SpendIdOne, SUITE.SpendIdTwo, SUITE.SpendIdThree, SUITE.SpendIdFour]);
    assert.equal(attemptLog.length, SUITE.Four);
    assert.equal(attemptLog[SUITE.Two].action, ReplyLogAction.RefusalRetryNonExplicit);
    assert.equal(attemptLog[SUITE.Two].nonExplicit, true);
    assert.equal(attemptLog[SUITE.Three].action, ReplyLogAction.DegenerateRetry);
    assert.equal(attemptLog[SUITE.Three].model, SUITE.PrimaryModel);
    assert.equal(attemptLog[SUITE.Three].nonExplicit, true);
  });

  it('routes degenerate-then-refusal (inline or HTTP moderation) to proseFallback or throws ContentRefusalError with combined metadata', async () => {
    const recoveredFromHttpMod = await ProseRecoveryRunner.run({
      refusalPolicy: RefusalPolicy.NonExplicitThenFallback,
      primaryModel: SUITE.PrimaryModel,
      primarySampling: SUITE.PrimarySampling,
      fallbackModel: SUITE.FallbackModel,
      fallbackSampling: SUITE.FallbackSampling,
      expectXmlTags: true,
      stage: SpendStage.Mind,
      executeAttempt: async ({ attemptIndex }) => {
        if (attemptIndex === SUITE.Zero) {
          return { text: SUITE.Turn160Payload, raw: SUITE.Turn160Payload, flushed: false, spendId: SUITE.SpendIdOne };
        }
        if (attemptIndex === SUITE.One) {
          const httpError = new Error(SUITE.HttpModerationMessage);
          httpError.statusCode = SUITE.StatusForbidden;
          httpError.spendId = SUITE.SpendIdTwo;
          throw httpError;
        }
        return { text: SUITE.ValidTaggedYesValue, raw: SUITE.ValidTaggedYes, flushed: true, spendId: SUITE.SpendIdThree };
      },
    });
    assert.equal(recoveredFromHttpMod.recovered, true);
    assert.equal(recoveredFromHttpMod.recoveryKind, ProseRecoveryRunner.Settings.RecoveryKind.DegenerateFallback);
    assert.equal(recoveredFromHttpMod.finalModel, SUITE.FallbackModel);
    assert.deepEqual(recoveredFromHttpMod.spendIds, [SUITE.SpendIdOne, SUITE.SpendIdTwo, SUITE.SpendIdThree]);

    await assert.rejects(
      () => ProseRecoveryRunner.run({
        refusalPolicy: RefusalPolicy.NonExplicitThenFallback,
        primaryModel: SUITE.PrimaryModel,
        primarySampling: SUITE.PrimarySampling,
        fallbackModel: null,
        expectXmlTags: true,
        stage: SpendStage.Mind,
        executeAttempt: async ({ attemptIndex }) => {
          if (attemptIndex === SUITE.Zero) {
            return { text: SUITE.Turn160Payload, raw: SUITE.Turn160Payload, flushed: false, spendId: SUITE.SpendIdOne };
          }
          return { text: SUITE.InlineRefusalText, raw: SUITE.InlineRefusalText, flushed: false, spendId: SUITE.SpendIdTwo };
        },
      }),
      (caughtError) => {
        assert.equal(ContentRefusalError.is(caughtError), true);
        assert.equal(caughtError.reason, RefusalDetector.Settings.Reason.InlineProseRefusal);
        assert.deepEqual(caughtError.attemptedModels, [SUITE.PrimaryModel]);
        assert.equal(caughtError.attemptedNonExplicit, false);
        assert.deepEqual(caughtError.spendIds, [SUITE.SpendIdOne, SUITE.SpendIdTwo]);
        return true;
      },
    );
  });

  it('supports isExtraDegenerate (bare @WalkOn), cancels cleanly on AbortSignal, and rejects invalid/unknown options', async () => {
    const extraResult = await ProseRecoveryRunner.run({
      refusalPolicy: RefusalPolicy.NonExplicitOnly,
      primaryModel: SUITE.PrimaryModel,
      primarySampling: SUITE.PrimarySampling,
      expectXmlTags: false,
      stage: SpendStage.Composer,
      isExtraDegenerate: (attemptResult) => (
        attemptResult.raw === SUITE.BareWalkOnRaw ? SUITE.ExtraDegenerateReason : null
      ),
      executeAttempt: async ({ attemptIndex }) => {
        if (attemptIndex === SUITE.Zero) {
          return { text: SUITE.BareWalkOnRaw, raw: SUITE.BareWalkOnRaw, flushed: false, spendId: SUITE.SpendIdOne };
        }
        return { text: SUITE.ValidShortNarratorBeat, raw: SUITE.ValidShortNarratorBeat, flushed: true, spendId: SUITE.SpendIdTwo };
      },
    });
    assert.equal(extraResult.recovered, true);
    assert.equal(extraResult.degenerateReason, SUITE.ExtraDegenerateReason);
    assert.deepEqual(extraResult.spendIds, [SUITE.SpendIdOne, SUITE.SpendIdTwo]);

    const abortController = new AbortController();
    let callCount = SUITE.Zero;
    await assert.rejects(
      () => ProseRecoveryRunner.run({
        refusalPolicy: RefusalPolicy.NonExplicitOnly,
        primaryModel: SUITE.PrimaryModel,
        primarySampling: SUITE.PrimarySampling,
        expectXmlTags: false,
        stage: SpendStage.Composer,
        signal: abortController.signal,
        executeAttempt: async () => {
          callCount += SUITE.One;
          abortController.abort(SUITE.AbortReason);
          return { text: SUITE.Turn160Payload, raw: SUITE.Turn160Payload, flushed: false, spendId: SUITE.SpendIdOne };
        },
      }),
      (caughtError) => AbortError.is(caughtError),
    );
    assert.equal(callCount, SUITE.One);

    assert.equal(RefusalRouter.Settings.StepKind.Primary !== ProseRecoveryRunner.Settings.RecoveryKind.DegenerateRetry, true);

    await assert.rejects(() => ProseRecoveryRunner.run(null), TypeError);
    await assert.rejects(() => ProseRecoveryRunner.run(SUITE.BadArray), TypeError);
    await assert.rejects(
      () => ProseRecoveryRunner.run({
        refusalPolicy: RefusalPolicy.NonExplicitOnly,
        primaryModel: SUITE.PrimaryModel,
        stage: SpendStage.Mind,
        executeAttempt: async () => ({}),
        bogusKey: true,
      }),
      TypeError,
    );
    await assert.rejects(
      () => ProseRecoveryRunner.run({
        refusalPolicy: SUITE.BadString,
        primaryModel: SUITE.PrimaryModel,
        stage: SpendStage.Mind,
        executeAttempt: async () => ({}),
      }),
      RangeError,
    );
    await assert.rejects(
      () => ProseRecoveryRunner.run({
        refusalPolicy: RefusalPolicy.NonExplicitOnly,
        primaryModel: SUITE.PrimaryModel,
        stage: SUITE.BadString,
        executeAttempt: async () => ({}),
      }),
      RangeError,
    );
    await assert.rejects(
      () => ProseRecoveryRunner.run({
        refusalPolicy: RefusalPolicy.NonExplicitOnly,
        primaryModel: SUITE.PrimaryModel,
        stage: SpendStage.Mind,
        primarySampling: SUITE.BadNumber,
        executeAttempt: async () => ({}),
      }),
      TypeError,
    );
    await assert.rejects(
      () => ProseRecoveryRunner.run({
        refusalPolicy: RefusalPolicy.NonExplicitOnly,
        primaryModel: SUITE.PrimaryModel,
        stage: SpendStage.Mind,
        isExtraDegenerate: SUITE.BadNumber,
        executeAttempt: async () => ({}),
      }),
      TypeError,
    );
    await assert.rejects(
      () => ProseRecoveryRunner.run({
        refusalPolicy: RefusalPolicy.NonExplicitOnly,
        primaryModel: SUITE.PrimaryModel,
        stage: SpendStage.Mind,
        onDegenerateRetry: SUITE.BadNumber,
        executeAttempt: async () => ({}),
      }),
      TypeError,
    );
  });
});
