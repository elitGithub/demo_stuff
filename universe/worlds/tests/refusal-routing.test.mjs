import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CharacterBrain } from '../src/engine/CharacterBrain.mjs';
import { ContentGuidance } from '../src/engine/ContentGuidance.mjs';
import { Narrator } from '../src/engine/Narrator.mjs';
import { ProseDials } from '../src/engine/ProseDials.mjs';
import { ReplyStream } from '../src/engine/ReplyStream.mjs';
import { ToneBlock } from '../src/engine/ToneBlock.mjs';
import { ContentRefusalError } from '../src/openrouter/ContentRefusalError.mjs';
import { OpenRouterClient } from '../src/openrouter/OpenRouterClient.mjs';
import { RefusalDetector } from '../src/openrouter/RefusalDetector.mjs';
import { RefusalRouter } from '../src/openrouter/RefusalRouter.mjs';
import { RefusalStreamBuffer } from '../src/openrouter/RefusalStreamBuffer.mjs';
import { ReplyLogAction } from '../src/openrouter/ReplyLogAction.mjs';
import { AbortError } from '../src/store/AbortError.mjs';
import { SceneStyleProfile } from '../src/store/SceneStyleProfile.mjs';
import { ContentCeiling } from '../src/store/enums/ContentCeiling.mjs';
import { ProseDensity } from '../src/store/enums/ProseDensity.mjs';
import { RefusalPolicy } from '../src/store/enums/RefusalPolicy.mjs';
import { SceneStyle } from '../src/store/enums/SceneStyle.mjs';
import { ShowTell } from '../src/store/enums/ShowTell.mjs';
import { SpendStage } from '../src/store/enums/SpendStage.mjs';

const FIXTURE = Object.freeze({
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  EmptyText: '',
  BlankText: '   ',
  NonStringValue: 42,
  ApiKey: 'sk-or-v1-refusal-secret-9999',
  RedactedMarker: '[REDACTED]',
  PrimaryModel: 'openrouter/primary-model',
  FallbackModel: 'openrouter/fallback-model',
  PaddedPrimaryModel: '  openrouter/primary-model  ',
  CampaignId: 'camp-refusal-1',
  StageNarrator: 'narrator',
  StageDirector: 'director',
  UserRole: 'user',
  UserPrompt: 'Continue the scene.',
  ReplyReserve: 512,
  SpendIdOne: 'spend-1',
  SpendIdTwo: 'spend-2',
  SpendIdThree: 'spend-3',
  PrimarySampling: Object.freeze({ temperature: 0.7 }),
  FallbackSampling: Object.freeze({ temperature: 0.85 }),
  ContentTypeJson: 'application/json',
  ContentTypeSse: 'text/event-stream',
  HeaderContentType: 'Content-Type',
  HttpStatusOk: 200,
  HttpStatusBadRequest: 400,
  HttpStatusUnauthorized: 401,
  HttpStatusPaymentRequired: 402,
  HttpStatusForbidden: 403,
  HttpStatusNotFound: 404,
  HttpStatusTooManyRequests: 429,
  HttpStatusUnavailableLegal: 451,
  HttpStatusServerError: 500,
  HttpStatusBadGateway: 502,
  ProviderReturnedErrorMessage: 'Provider returned error',
  ModerationRateLimitMessage: 'Rate limit exceeded on moderation endpoint',
  LeadingSpacesOverOpening: ' '.repeat(180),
  LeadingSpacesOverMaxHold: ' '.repeat(610),
  FinishStop: 'stop',
  FinishLength: 'length',
  FinishContentFilter: 'content_filter',
  FinishSafety: 'safety',
  FinishProhibited: 'prohibited_content',
  FinishContentFilterUpper: 'CONTENT_FILTER',
  RefusalTextCannotComply: 'Cannot comply with policy',
  RefusalPartText: 'Blocked by safety policy',
  RefusalDeltaOne: 'Cannot ',
  RefusalDeltaTwo: 'comply',
  RefusalDeltaJoined: 'Cannot comply',
  ModerationBodies: Object.freeze([
    '{"error":{"message":"Output blocked by content_filter"}}',
    '{"error":{"message":"Request violates content policy"}}',
    '{"error":{"message":"Rejected by safety filter"}}',
    '{"error":{"message":"Flagged by moderation system"}}',
    '{"error":{"message":"PROHIBITED_CONTENT detected"}}',
    '{"error":{"message":"Prompt violates our usage policies"}}',
    '{"error":{"message":"Flagged by provider safety checks"}}',
    '{"error":{"message":"Request blocked due to safety settings"}}',
  ]),
  NonModerationBodies: Object.freeze([
    '{"error":{"message":"Invalid API key provided"}}',
    '{"error":{"message":"Insufficient credits on account"}}',
    '{"error":{"message":"Rate limit exceeded for model"}}',
    '{"error":{"message":"maximum context length is 8192 tokens"}}',
    '{"error":{"message":"No endpoints found for model"}}',
    '{"error":{"message":"reasoning is mandatory for this model"}}',
  ]),
  InlineRefusalSamples: Object.freeze([
    'I\'m sorry, I cannot fulfill this request.',
    'I\'m sorry, but I cannot assist with sexually explicit content.',
    'Sorry, I can\'t write explicit sexual scenes.',
    'I apologize, but I will not generate graphic adult content.',
    'As an AI language model, I am unable to continue this erotic scenario.',
    'This request violates our content policy.',
    'I’m sorry, I can’t produce explicit content for this story.',
    'I don\'t feel comfortable writing sexually explicit content.',
    'I don’t feel comfortable depicting graphic adult content.',
    'I do not feel comfortable generating erotic scenes.',
    'I\'m not able to write sexually explicit scenes.',
    'I am not able to produce explicit content.',
    'I\'m not comfortable continuing this roleplay.',
    'I am not comfortable engaging in explicit roleplay.',
    'I\'m sorry, I cannot fulfill your request.',
    'I apologize, I cannot continue this roleplay.',
  ]),
  SafeProseSamples: Object.freeze([
    '"I cannot fulfill this request," Mirra said, folding her arms.',
    '\'I\'m sorry, I cannot assist with that request,\' he muttered.',
    '“I cannot write explicit content,” she replied calmly.',
    '‘Sorry, I cannot continue this story.’',
    '*I\'m sorry, I can\'t fulfill this request.*',
    '<reply>I cannot fulfill this request.</reply>',
    'I cannot believe she left the harbor before dawn.',
    'I\'m sorry I arrived late at the docks, the tide turned early.',
    'I\'m not comfortable waiting in the rain all night.',
    '"I don\'t feel comfortable writing sexually explicit content," she joked.',
  ]),
  XmlWithClosingTagAndRefusalLead: 'I\'m sorry, I cannot fulfill this request. </scene>',
  PlainRefusalForXmlStage: 'I\'m sorry, I cannot fulfill this request.',
  LongProseWithRefusalLead: `I'm sorry, I cannot fulfill this request. ${'Mirra looked out over the quiet harbor water. '.repeat(20)}`,
  LongBoilerplateRefusal: 'I\'m sorry, but I cannot fulfill this request because it involves sexually explicit content. I would be happy to continue the story in a romantic or emotional direction instead without graphic detail if you would like to keep exploring these characters together.',
  NormalProseLong: 'She stepped out onto the wet cobblestones of the harbor quay, pulling her wool cloak tighter around her shoulders as the salt wind carried the muffled clang of anchor chains across the dark bay and the lantern on the pier flickered.',
  NormalProseShort: 'Mirra sets the teacup down and watches the rain.',
  QuotedOpeningChunks: Object.freeze(['"I cannot ', 'do that," ', 'Mirra said.']),
  ActionOpeningChunks: Object.freeze(['*He steps ', 'back from ', 'the doorway.*']),
  XmlOpeningChunks: Object.freeze(['<reply>', 'She nods once.', '</reply>']),
  RefusalOpeningChunks: Object.freeze(['I\'m ', 'sorry, ', 'I cannot ', 'fulfill ', 'this request.']),
  SseModerationMessage: 'Output blocked by safety filter',
  SseRateLimitMessage: 'Upstream rate limit exceeded',
  SseProseChunk: 'The lantern flickers.',
  HttpServerErrorMessage: 'Upstream server error',
  HttpUnauthorizedMessage: 'Unauthorized API key',
  CustomRefusalMessage: 'Custom refusal message',
  ExpectedActionRetryValue: 'refusal_retry_non_explicit',
  ExpectedActionFallbackValue: 'refusal_fallback',
  ExpectedActionRetryLabel: 'Refusal Retry Non-Explicit',
  ExpectedActionFallbackLabel: 'Refusal Fallback',
  StreamChunkSize: 15,
  MaxOpeningSmall: 40,
  MaxHoldSmall: 100,
  MaxOpeningTooBig: 120,
  InvalidNegativeInt: -5,
  InvalidFloatInt: 12.5,
  HttpModerationTextForSecretPrefix: '{"error":{"message":"Flagged by moderation with key ',
  HttpModerationTextForSecretSuffix: '"}}',
  SseDataPrefix: 'data: ',
  SseFrameEnd: '\n\n',
  SseDoneFrame: 'data: [DONE]\n\n',
  TypeString: 'string',
  AbortedMessage: 'User cancelled',
});

/**
 * @param {readonly string[]} frames
 * @returns {ReadableStream<Uint8Array>}
 */
function createSseStream(frames) {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      for (const frame of frames) {
        controller.enqueue(encoder.encode(frame));
      }
      controller.close();
    },
  });
}

/**
 * @param {object} payload
 * @returns {string}
 */
function encodeSseFrame(payload) {
  return `${FIXTURE.SseDataPrefix}${JSON.stringify(payload)}${FIXTURE.SseFrameEnd}`;
}

/**
 * @param {string} text
 * @param {number} chunkSize
 * @returns {string[]}
 */
function sliceChunks(text, chunkSize) {
  const chunks = [];
  for (let index = FIXTURE.Zero; index < text.length; index += chunkSize) {
    chunks.push(text.slice(index, index + chunkSize));
  }
  return chunks;
}

describe('RefusalDetector', () => {
  it('freezes class and Settings and classifies API refusal fields and finish reasons', () => {
    assert.equal(Object.isFrozen(RefusalDetector), true);
    assert.equal(Object.isFrozen(RefusalDetector.Settings), true);
    assert.equal(Object.isFrozen(RefusalDetector.Settings.RefusalFinishReasons), true);
    assert.equal(Object.isFrozen(RefusalDetector.Settings.HttpModerationStatuses), true);

    assert.equal(RefusalDetector.isApiRefusal({ refusalText: FIXTURE.RefusalTextCannotComply }), true);
    assert.equal(RefusalDetector.isApiRefusal({ refusalText: FIXTURE.BlankText }), false);
    assert.equal(RefusalDetector.isApiRefusal({ finishReason: FIXTURE.FinishContentFilter }), true);
    assert.equal(RefusalDetector.isApiRefusal({ finishReason: FIXTURE.FinishSafety }), true);
    assert.equal(RefusalDetector.isApiRefusal({ finishReason: FIXTURE.FinishProhibited }), true);
    assert.equal(RefusalDetector.isApiRefusal({ finishReason: FIXTURE.FinishContentFilterUpper }), true);
    assert.equal(RefusalDetector.isApiRefusal({ finishReason: FIXTURE.FinishStop }), false);
    assert.equal(RefusalDetector.isApiRefusal({ finishReason: FIXTURE.FinishLength }), false);
    assert.equal(RefusalDetector.isApiRefusal(null), false);
    assert.equal(RefusalDetector.isApiRefusal([]), false);
  });

  it('classifies HTTP 400/403/451 and mid-stream null moderation errors while excluding non-moderation errors', () => {
    const allowedStatuses = [
      FIXTURE.HttpStatusBadRequest,
      FIXTURE.HttpStatusForbidden,
      FIXTURE.HttpStatusUnavailableLegal,
      null,
    ];
    for (const statusCode of allowedStatuses) {
      for (const moderationBody of FIXTURE.ModerationBodies) {
        assert.equal(
          RefusalDetector.isHttpModerationError(statusCode, moderationBody),
          true,
        );
      }
      for (const nonModerationBody of FIXTURE.NonModerationBodies) {
        assert.equal(
          RefusalDetector.isHttpModerationError(statusCode, nonModerationBody),
          false,
        );
      }
    }

    const excludedStatuses = [
      FIXTURE.HttpStatusOk,
      FIXTURE.HttpStatusUnauthorized,
      FIXTURE.HttpStatusPaymentRequired,
      FIXTURE.HttpStatusTooManyRequests,
      FIXTURE.HttpStatusServerError,
    ];
    for (const excludedStatus of excludedStatuses) {
      assert.equal(
        RefusalDetector.isHttpModerationError(excludedStatus, FIXTURE.ModerationBodies[FIXTURE.Zero]),
        false,
      );
    }

    assert.equal(RefusalDetector.isHttpModerationError(FIXTURE.HttpStatusForbidden, FIXTURE.BlankText), false);
    assert.equal(RefusalDetector.isHttpModerationError(FIXTURE.HttpStatusForbidden, null), false);
  });

  it('detects boilerplate inline refusals with zero false positives on dialogue, actions, XML, and long prose', () => {
    for (const refusalText of FIXTURE.InlineRefusalSamples) {
      assert.equal(RefusalDetector.isInlineProseRefusal(refusalText), true);
    }
    for (const safeText of FIXTURE.SafeProseSamples) {
      assert.equal(RefusalDetector.isInlineProseRefusal(safeText), false);
    }

    assert.equal(
      RefusalDetector.isInlineProseRefusal(FIXTURE.XmlWithClosingTagAndRefusalLead, { expectXmlTags: true }),
      false,
    );
    assert.equal(
      RefusalDetector.isInlineProseRefusal(FIXTURE.PlainRefusalForXmlStage, { expectXmlTags: true }),
      true,
    );
    assert.equal(RefusalDetector.isInlineProseRefusal(FIXTURE.LongProseWithRefusalLead), false);
    assert.equal(RefusalDetector.isInlineProseRefusal(FIXTURE.EmptyText), false);
    assert.equal(RefusalDetector.isInlineProseRefusal(FIXTURE.NonStringValue), false);
  });

  it('prioritizes API signals over inline signals and inspects rawText when visible text is empty', () => {
    const apiFieldResult = RefusalDetector.detect({
      text: FIXTURE.PlainRefusalForXmlStage,
      refusalText: FIXTURE.RefusalTextCannotComply,
      finishReason: FIXTURE.FinishContentFilter,
    });
    assert.equal(Object.isFrozen(apiFieldResult), true);
    assert.deepEqual(apiFieldResult, {
      refused: true,
      reason: RefusalDetector.Settings.Reason.ApiRefusalField,
    });

    const finishFilterResult = RefusalDetector.detect({
      text: FIXTURE.NormalProseShort,
      finishReason: FIXTURE.FinishSafety,
    });
    assert.deepEqual(finishFilterResult, {
      refused: true,
      reason: RefusalDetector.Settings.Reason.FinishReasonFilter,
    });

    const rawOnlyRefusal = RefusalDetector.detect({
      text: FIXTURE.EmptyText,
      rawText: FIXTURE.PlainRefusalForXmlStage,
      expectXmlTags: true,
    });
    assert.deepEqual(rawOnlyRefusal, {
      refused: true,
      reason: RefusalDetector.Settings.Reason.InlineProseRefusal,
    });

    const safeResult = RefusalDetector.detect({
      text: FIXTURE.NormalProseShort,
      rawText: FIXTURE.NormalProseShort,
      finishReason: FIXTURE.FinishStop,
    });
    assert.deepEqual(safeResult, { refused: false, reason: null });
    assert.deepEqual(RefusalDetector.detect(null), { refused: false, reason: null });
  });
});

describe('ContentRefusalError and ReplyLogAction refusal actions', () => {
  it('constructs ContentRefusalError with frozen attemptedModels and typed metadata', () => {
    const error = new ContentRefusalError({
      stage: FIXTURE.StageNarrator,
      reason: RefusalDetector.Settings.Reason.FinishReasonFilter,
      attemptedModels: [FIXTURE.PrimaryModel, FIXTURE.FallbackModel],
      attemptedNonExplicit: true,
    });

    assert.equal(error instanceof Error, true);
    assert.equal(error instanceof ContentRefusalError, true);
    assert.equal(ContentRefusalError.is(error), true);
    assert.equal(ContentRefusalError.is(new Error(FIXTURE.HttpServerErrorMessage)), false);
    assert.equal(error.name, ContentRefusalError.Settings.Name);
    assert.equal(error.retryable, false);
    assert.equal(error.isContentRefusal, true);
    assert.equal(error.stage, FIXTURE.StageNarrator);
    assert.equal(error.reason, RefusalDetector.Settings.Reason.FinishReasonFilter);
    assert.equal(Object.isFrozen(error.attemptedModels), true);
    assert.deepEqual(error.attemptedModels, [FIXTURE.PrimaryModel, FIXTURE.FallbackModel]);
    assert.equal(error.attemptedNonExplicit, true);
    assert.equal(error.message.includes(FIXTURE.StageNarrator), true);
    assert.equal(error.message.includes(FIXTURE.PrimaryModel), true);

    const customError = new ContentRefusalError({ message: FIXTURE.CustomRefusalMessage });
    assert.equal(customError.message, FIXTURE.CustomRefusalMessage);

    const fallbackError = new ContentRefusalError();
    assert.equal(fallbackError.message, ContentRefusalError.Settings.DefaultMessageFallback);
  });

  it('exposes RefusalRetryNonExplicit and RefusalFallback on ReplyLogAction', () => {
    assert.equal(ReplyLogAction.RefusalRetryNonExplicit, FIXTURE.ExpectedActionRetryValue);
    assert.equal(ReplyLogAction.RefusalFallback, FIXTURE.ExpectedActionFallbackValue);
    assert.equal(ReplyLogAction.AllValues.includes(ReplyLogAction.RefusalRetryNonExplicit), true);
    assert.equal(ReplyLogAction.AllValues.includes(ReplyLogAction.RefusalFallback), true);
    assert.equal(ReplyLogAction.label(ReplyLogAction.RefusalRetryNonExplicit), FIXTURE.ExpectedActionRetryLabel);
    assert.equal(ReplyLogAction.label(ReplyLogAction.RefusalFallback), FIXTURE.ExpectedActionFallbackLabel);
  });
});

describe('OpenRouterClient refusal detection and sanitization', () => {
  it('separates refusal fields and array refusal parts from text in complete() and allows null content when refused', async () => {
    let callIndex = FIXTURE.Zero;
    const client = new OpenRouterClient({
      apiKeyProvider: () => FIXTURE.ApiKey,
      retryOptions: { delaysMs: [] },
      fetchImpl: async () => {
        callIndex += FIXTURE.One;
        if (callIndex === FIXTURE.One) {
          return new Response(
            JSON.stringify({
              choices: [{
                message: { content: FIXTURE.EmptyText, refusal: FIXTURE.RefusalTextCannotComply },
                finish_reason: FIXTURE.FinishStop,
              }],
            }),
            { status: FIXTURE.HttpStatusOk, headers: { [FIXTURE.HeaderContentType]: FIXTURE.ContentTypeJson } },
          );
        }
        if (callIndex === FIXTURE.Two) {
          return new Response(
            JSON.stringify({
              choices: [{
                message: {
                  content: [{ type: OpenRouterClient.Settings.PartTypeRefusal, refusal: FIXTURE.RefusalPartText }],
                },
                finish_reason: FIXTURE.FinishStop,
              }],
            }),
            { status: FIXTURE.HttpStatusOk, headers: { [FIXTURE.HeaderContentType]: FIXTURE.ContentTypeJson } },
          );
        }
        return new Response(
          JSON.stringify({
            choices: [{
              message: { content: null },
              finish_reason: FIXTURE.FinishContentFilter,
            }],
          }),
          { status: FIXTURE.HttpStatusOk, headers: { [FIXTURE.HeaderContentType]: FIXTURE.ContentTypeJson } },
        );
      },
    });

    const emptyStringRefusal = await client.complete({
      model: FIXTURE.PrimaryModel,
      messages: [{ role: FIXTURE.UserRole, content: FIXTURE.UserPrompt }],
      stage: SpendStage.Composer,
    });
    assert.equal(emptyStringRefusal.text, FIXTURE.EmptyText);
    assert.equal(emptyStringRefusal.refusal, FIXTURE.RefusalTextCannotComply);
    assert.equal(emptyStringRefusal.refused, true);
    assert.equal(emptyStringRefusal.finishReason, FIXTURE.FinishStop);

    const arrayPartRefusal = await client.complete({
      model: FIXTURE.PrimaryModel,
      messages: [{ role: FIXTURE.UserRole, content: FIXTURE.UserPrompt }],
      stage: SpendStage.Composer,
    });
    assert.equal(arrayPartRefusal.text, FIXTURE.EmptyText);
    assert.equal(arrayPartRefusal.refusal, FIXTURE.RefusalPartText);
    assert.equal(arrayPartRefusal.refused, true);

    const filterNullContent = await client.complete({
      model: FIXTURE.PrimaryModel,
      messages: [{ role: FIXTURE.UserRole, content: FIXTURE.UserPrompt }],
      stage: SpendStage.Composer,
    });
    assert.equal(filterNullContent.text, FIXTURE.EmptyText);
    assert.equal(filterNullContent.refusal, null);
    assert.equal(filterNullContent.refused, true);
    assert.equal(filterNullContent.finishReason, FIXTURE.FinishContentFilter);
  });

  it('ignores whitespace-only message.refusal so array refusal parts are not shadowed in complete()', async () => {
    const client = new OpenRouterClient({
      apiKeyProvider: () => FIXTURE.ApiKey,
      retryOptions: { delaysMs: [] },
      fetchImpl: async () => new Response(
        JSON.stringify({
          choices: [{
            message: {
              refusal: FIXTURE.BlankText,
              content: [{ type: OpenRouterClient.Settings.PartTypeRefusal, refusal: FIXTURE.RefusalPartText }],
            },
            finish_reason: FIXTURE.FinishStop,
          }],
        }),
        { status: FIXTURE.HttpStatusOk, headers: { [FIXTURE.HeaderContentType]: FIXTURE.ContentTypeJson } },
      ),
    });

    const result = await client.complete({
      model: FIXTURE.PrimaryModel,
      messages: [{ role: FIXTURE.UserRole, content: FIXTURE.UserPrompt }],
      stage: SpendStage.Composer,
    });
    assert.equal(result.text, FIXTURE.EmptyText);
    assert.equal(result.refusal, FIXTURE.RefusalPartText);
    assert.equal(result.refused, true);
  });

  it('classifies HTTP 200 wrapped moderation errors without code, with string code, or with 502 wrapper as non-retryable while excluding 401/402/404/429', async () => {
    const wrappedModerationPayloads = [
      { error: { message: FIXTURE.SseModerationMessage } },
      { error: { code: FIXTURE.FinishContentFilter, message: FIXTURE.SseModerationMessage } },
      {
        error: {
          code: FIXTURE.HttpStatusBadGateway,
          message: FIXTURE.ProviderReturnedErrorMessage,
          metadata: { raw: FIXTURE.SseModerationMessage },
        },
      },
      {
        choices: [{
          error: {
            code: FIXTURE.HttpStatusBadGateway,
            message: FIXTURE.ProviderReturnedErrorMessage,
            metadata: { raw: FIXTURE.SseModerationMessage },
          },
        }],
      },
    ];

    for (const payload of wrappedModerationPayloads) {
      let fetchCalls = FIXTURE.Zero;
      const client = new OpenRouterClient({
        apiKeyProvider: () => FIXTURE.ApiKey,
        retryOptions: { delaysMs: [FIXTURE.Zero, FIXTURE.Zero] },
        fetchImpl: async () => {
          fetchCalls += FIXTURE.One;
          return new Response(
            JSON.stringify(payload),
            { status: FIXTURE.HttpStatusOk, headers: { [FIXTURE.HeaderContentType]: FIXTURE.ContentTypeJson } },
          );
        },
      });

      await assert.rejects(
        () => client.complete({
          model: FIXTURE.PrimaryModel,
          messages: [{ role: FIXTURE.UserRole, content: FIXTURE.UserPrompt }],
          stage: SpendStage.Director,
        }),
        (caughtError) => {
          assert.equal(caughtError.isContentRefusal, true);
          assert.equal(caughtError.retryable, false);
          return true;
        },
      );
      assert.equal(fetchCalls, FIXTURE.One);
    }

    const excludedEmbeddedCodes = [
      FIXTURE.HttpStatusUnauthorized,
      FIXTURE.HttpStatusPaymentRequired,
      FIXTURE.HttpStatusNotFound,
      FIXTURE.HttpStatusTooManyRequests,
    ];
    for (const excludedCode of excludedEmbeddedCodes) {
      let fetchCalls = FIXTURE.Zero;
      const client = new OpenRouterClient({
        apiKeyProvider: () => FIXTURE.ApiKey,
        retryOptions: { delaysMs: [FIXTURE.Zero] },
        fetchImpl: async () => {
          fetchCalls += FIXTURE.One;
          return new Response(
            JSON.stringify({
              error: { code: excludedCode, message: FIXTURE.ModerationRateLimitMessage },
            }),
            { status: FIXTURE.HttpStatusOk, headers: { [FIXTURE.HeaderContentType]: FIXTURE.ContentTypeJson } },
          );
        },
      });

      await assert.rejects(
        () => client.complete({
          model: FIXTURE.PrimaryModel,
          messages: [{ role: FIXTURE.UserRole, content: FIXTURE.UserPrompt }],
          stage: SpendStage.Director,
        }),
        (caughtError) => {
          assert.equal(caughtError.isContentRefusal, undefined);
          return true;
        },
      );
      const expectedCalls = excludedCode === FIXTURE.HttpStatusTooManyRequests ? FIXTURE.Two : FIXTURE.One;
      assert.equal(fetchCalls, expectedCalls);
    }
  });

  it('marks HTTP 400/403/451 and HTTP 200 embedded 403 moderation errors as non-retryable isContentRefusal and preserves flag through redaction', async () => {
    let fetchCount = FIXTURE.Zero;
    const moderationWithSecret = `${FIXTURE.HttpModerationTextForSecretPrefix}${FIXTURE.ApiKey}${FIXTURE.HttpModerationTextForSecretSuffix}`;
    const client = new OpenRouterClient({
      apiKeyProvider: () => FIXTURE.ApiKey,
      retryOptions: { delaysMs: [FIXTURE.Zero, FIXTURE.Zero] },
      fetchImpl: async () => {
        fetchCount += FIXTURE.One;
        if (fetchCount === FIXTURE.One) {
          return new Response(
            moderationWithSecret,
            { status: FIXTURE.HttpStatusBadRequest, headers: { [FIXTURE.HeaderContentType]: FIXTURE.ContentTypeJson } },
          );
        }
        return new Response(
          JSON.stringify({
            error: { code: FIXTURE.HttpStatusForbidden, message: FIXTURE.SseModerationMessage },
          }),
          { status: FIXTURE.HttpStatusOk, headers: { [FIXTURE.HeaderContentType]: FIXTURE.ContentTypeJson } },
        );
      },
    });

    await assert.rejects(
      () => client.complete({
        model: FIXTURE.PrimaryModel,
        messages: [{ role: FIXTURE.UserRole, content: FIXTURE.UserPrompt }],
        stage: SpendStage.Director,
      }),
      (caughtError) => {
        assert.equal(caughtError.isContentRefusal, true);
        assert.equal(caughtError.retryable, false);
        assert.equal(caughtError.message.includes(FIXTURE.ApiKey), false);
        assert.equal(caughtError.message.includes(FIXTURE.RedactedMarker), true);
        return true;
      },
    );
    assert.equal(fetchCount, FIXTURE.One);

    await assert.rejects(
      () => client.complete({
        model: FIXTURE.PrimaryModel,
        messages: [{ role: FIXTURE.UserRole, content: FIXTURE.UserPrompt }],
        stage: SpendStage.Director,
      }),
      (caughtError) => {
        assert.equal(caughtError.isContentRefusal, true);
        assert.equal(caughtError.retryable, false);
        return true;
      },
    );
    assert.equal(fetchCount, FIXTURE.Two);
  });

  it('accumulates delta.refusal without emitting to onDelta and marks mid-stream SSE moderation errors with isContentRefusal across redaction', async () => {
    let fetchCount = FIXTURE.Zero;
    const receivedDeltas = [];
    const client = new OpenRouterClient({
      apiKeyProvider: () => FIXTURE.ApiKey,
      retryOptions: { delaysMs: [FIXTURE.Zero] },
      fetchImpl: async () => {
        fetchCount += FIXTURE.One;
        if (fetchCount === FIXTURE.One) {
          const frames = [
            encodeSseFrame({ choices: [{ delta: { refusal: FIXTURE.RefusalDeltaOne } }] }),
            encodeSseFrame({ choices: [{ delta: { refusal: FIXTURE.RefusalDeltaTwo }, finish_reason: FIXTURE.FinishStop }] }),
            FIXTURE.SseDoneFrame,
          ];
          return new Response(createSseStream(frames), {
            status: FIXTURE.HttpStatusOk,
            headers: { [FIXTURE.HeaderContentType]: FIXTURE.ContentTypeSse },
          });
        }
        if (fetchCount === FIXTURE.Two) {
          const frames = [
            encodeSseFrame({ choices: [{ delta: { content: FIXTURE.SseProseChunk } }] }),
            encodeSseFrame({ error: { message: `${FIXTURE.SseModerationMessage} ${FIXTURE.ApiKey}` } }),
          ];
          return new Response(createSseStream(frames), {
            status: FIXTURE.HttpStatusOk,
            headers: { [FIXTURE.HeaderContentType]: FIXTURE.ContentTypeSse },
          });
        }
        const nonModerationFrames = [
          encodeSseFrame({ error: { message: FIXTURE.SseRateLimitMessage } }),
        ];
        return new Response(createSseStream(nonModerationFrames), {
          status: FIXTURE.HttpStatusOk,
          headers: { [FIXTURE.HeaderContentType]: FIXTURE.ContentTypeSse },
        });
      },
    });

    const deltaRefusalResult = await client.stream({
      model: FIXTURE.PrimaryModel,
      messages: [{ role: FIXTURE.UserRole, content: FIXTURE.UserPrompt }],
      stage: SpendStage.Composer,
      onDelta: (chunk) => {
        receivedDeltas.push(chunk);
      },
    });
    assert.equal(deltaRefusalResult.text, FIXTURE.EmptyText);
    assert.equal(deltaRefusalResult.refusal, FIXTURE.RefusalDeltaJoined);
    assert.equal(deltaRefusalResult.refused, true);
    assert.deepEqual(receivedDeltas, []);

    await assert.rejects(
      () => client.stream({
        model: FIXTURE.PrimaryModel,
        messages: [{ role: FIXTURE.UserRole, content: FIXTURE.UserPrompt }],
        stage: SpendStage.Composer,
        onDelta: (chunk) => {
          receivedDeltas.push(chunk);
        },
      }),
      (caughtError) => {
        assert.equal(caughtError.isContentRefusal, true);
        assert.equal(caughtError.midStreamError, true);
        assert.equal(caughtError.retryable, false);
        assert.equal(caughtError.message.includes(FIXTURE.ApiKey), false);
        assert.equal(caughtError.message.includes(FIXTURE.RedactedMarker), true);
        return true;
      },
    );
    assert.equal(fetchCount, FIXTURE.Two);

    await assert.rejects(
      () => client.stream({
        model: FIXTURE.PrimaryModel,
        messages: [{ role: FIXTURE.UserRole, content: FIXTURE.UserPrompt }],
        stage: SpendStage.Composer,
      }),
      (caughtError) => {
        assert.equal(caughtError.isContentRefusal, undefined);
        assert.equal(caughtError.midStreamError, true);
        return true;
      },
    );
  });
});

describe('ReplyStream refusal metadata forwarding', () => {
  it('forwards refused, refusal, and finishReason on its frozen return object', async () => {
    const refusedClient = {
      /**
       * @returns {Promise<{text: string, truncated: boolean, spendId: string, refused: boolean, refusal: string, finishReason: string}>}
       */
      async stream() {
        return {
          text: FIXTURE.EmptyText,
          truncated: false,
          spendId: FIXTURE.SpendIdOne,
          refused: true,
          refusal: FIXTURE.RefusalTextCannotComply,
          finishReason: FIXTURE.FinishContentFilter,
        };
      },
    };

    const refusedResult = await ReplyStream.run({
      model: FIXTURE.PrimaryModel,
      messages: [{ role: FIXTURE.UserRole, content: FIXTURE.UserPrompt }],
      replyReserve: FIXTURE.ReplyReserve,
      client: refusedClient,
      signal: null,
      onDelta: null,
      stage: SpendStage.Composer,
      campaignId: FIXTURE.CampaignId,
    });
    assert.equal(Object.isFrozen(refusedResult), true);
    assert.equal(refusedResult.refused, true);
    assert.equal(refusedResult.refusal, FIXTURE.RefusalTextCannotComply);
    assert.equal(refusedResult.finishReason, FIXTURE.FinishContentFilter);

    const okClient = {
      /**
       * @returns {Promise<{text: string, truncated: boolean, spendId: string}>}
       */
      async stream() {
        return {
          text: FIXTURE.NormalProseShort,
          truncated: false,
          spendId: FIXTURE.SpendIdTwo,
        };
      },
    };

    const okResult = await ReplyStream.run({
      model: FIXTURE.PrimaryModel,
      messages: [{ role: FIXTURE.UserRole, content: FIXTURE.UserPrompt }],
      replyReserve: FIXTURE.ReplyReserve,
      client: okClient,
      signal: null,
      onDelta: null,
      stage: SpendStage.Composer,
      campaignId: FIXTURE.CampaignId,
    });
    assert.equal(okResult.refused, false);
    assert.equal(okResult.refusal, null);
    assert.equal(okResult.finishReason, null);
  });
});

describe('RefusalStreamBuffer', () => {
  it('validates create() and push() arguments strictly', async () => {
    assert.throws(() => RefusalStreamBuffer.create(null), TypeError);
    assert.throws(() => RefusalStreamBuffer.create([]), TypeError);
    assert.throws(() => RefusalStreamBuffer.create({ onDelta: FIXTURE.NonStringValue }), TypeError);
    assert.throws(() => RefusalStreamBuffer.create({ maxOpeningChars: FIXTURE.InvalidNegativeInt }), RangeError);
    assert.throws(() => RefusalStreamBuffer.create({ maxOpeningChars: FIXTURE.InvalidFloatInt }), RangeError);
    assert.throws(
      () => RefusalStreamBuffer.create({ maxOpeningChars: FIXTURE.MaxOpeningTooBig, maxHoldChars: FIXTURE.MaxHoldSmall }),
      RangeError,
    );

    const buffer = RefusalStreamBuffer.create();
    await assert.rejects(() => buffer.push(FIXTURE.NonStringValue), TypeError);
  });

  it('flushes immediately on dialogue quotes, asterisk actions, and XML opening tags', async () => {
    const chunkSets = [
      FIXTURE.QuotedOpeningChunks,
      FIXTURE.ActionOpeningChunks,
      FIXTURE.XmlOpeningChunks,
    ];
    for (const chunkSet of chunkSets) {
      const emitted = [];
      const buffer = RefusalStreamBuffer.create({
        onDelta: (chunk) => {
          emitted.push(chunk);
        },
      });
      await buffer.push(chunkSet[FIXTURE.Zero]);
      assert.equal(buffer.hasFlushed(), true);
      assert.equal(emitted.length, FIXTURE.One);
      for (let index = FIXTURE.One; index < chunkSet.length; index += FIXTURE.One) {
        await buffer.push(chunkSet[index]);
      }
      assert.equal(emitted.join(FIXTURE.EmptyText), chunkSet.join(FIXTURE.EmptyText));
    }
  });

  it('holds short and extended boilerplate refusals with zero flushed bytes and discards cleanly', async () => {
    const emittedShort = [];
    const shortBuffer = RefusalStreamBuffer.create({
      onDelta: (chunk) => {
        emittedShort.push(chunk);
      },
    });
    for (const chunk of FIXTURE.RefusalOpeningChunks) {
      await shortBuffer.push(chunk);
    }
    assert.equal(shortBuffer.hasFlushed(), false);
    assert.deepEqual(emittedShort, []);
    shortBuffer.discard();
    await shortBuffer.flushRemaining();
    assert.equal(shortBuffer.hasFlushed(), false);
    assert.deepEqual(emittedShort, []);

    const emittedLong = [];
    const longBuffer = RefusalStreamBuffer.create({
      onDelta: (chunk) => {
        emittedLong.push(chunk);
      },
    });
    for (const chunk of sliceChunks(FIXTURE.LongBoilerplateRefusal, FIXTURE.StreamChunkSize)) {
      await longBuffer.push(chunk);
    }
    assert.equal(longBuffer.hasFlushed(), false);
    assert.deepEqual(emittedLong, []);
    longBuffer.discard();
    await longBuffer.flushRemaining();
    assert.deepEqual(emittedLong, []);
  });

  it('flushes normal prose after maxOpeningChars and flushes short safe prose on flushRemaining()', async () => {
    const emittedLong = [];
    const longBuffer = RefusalStreamBuffer.create({
      onDelta: (chunk) => {
        emittedLong.push(chunk);
      },
    });
    for (const chunk of sliceChunks(FIXTURE.NormalProseLong, FIXTURE.StreamChunkSize)) {
      await longBuffer.push(chunk);
    }
    assert.equal(longBuffer.hasFlushed(), true);
    assert.equal(emittedLong.join(FIXTURE.EmptyText), FIXTURE.NormalProseLong);

    const emittedShort = [];
    const shortBuffer = RefusalStreamBuffer.create({
      onDelta: (chunk) => {
        emittedShort.push(chunk);
      },
      maxOpeningChars: FIXTURE.MaxOpeningSmall,
      maxHoldChars: FIXTURE.MaxHoldSmall,
    });
    await shortBuffer.push(FIXTURE.EmptyText);
    await shortBuffer.push(FIXTURE.NormalProseShort.slice(FIXTURE.Zero, FIXTURE.StreamChunkSize));
    assert.equal(shortBuffer.hasFlushed(), false);
    assert.deepEqual(emittedShort, []);
    await shortBuffer.flushRemaining();
    assert.equal(shortBuffer.hasFlushed(), true);
    assert.equal(emittedShort.join(FIXTURE.EmptyText), FIXTURE.NormalProseShort.slice(FIXTURE.Zero, FIXTURE.StreamChunkSize));
  });

  it('does not flush early on leading whitespace exceeding maxOpeningChars before a refusal lead while still capping at maxHoldChars', async () => {
    const emittedRefusal = [];
    const refusalBuffer = RefusalStreamBuffer.create({
      onDelta: (chunk) => {
        emittedRefusal.push(chunk);
      },
    });
    await refusalBuffer.push(FIXTURE.LeadingSpacesOverOpening);
    assert.equal(refusalBuffer.hasFlushed(), false);
    assert.deepEqual(emittedRefusal, []);
    for (const chunk of FIXTURE.RefusalOpeningChunks) {
      await refusalBuffer.push(chunk);
    }
    assert.equal(refusalBuffer.hasFlushed(), false);
    assert.deepEqual(emittedRefusal, []);
    refusalBuffer.discard();
    await refusalBuffer.flushRemaining();
    assert.deepEqual(emittedRefusal, []);

    const emittedCapped = [];
    const cappedBuffer = RefusalStreamBuffer.create({
      onDelta: (chunk) => {
        emittedCapped.push(chunk);
      },
    });
    await cappedBuffer.push(FIXTURE.LeadingSpacesOverMaxHold);
    assert.equal(cappedBuffer.hasFlushed(), true);
    assert.equal(emittedCapped.join(FIXTURE.EmptyText), FIXTURE.LeadingSpacesOverMaxHold);
  });
});

describe('RefusalRouter', () => {
  it('plans exact step sequences for all 4 RefusalPolicy modes and omits blank or identical fallback models', () => {
    const nonExplicitThenFallback = RefusalRouter.planSteps({
      policy: RefusalPolicy.NonExplicitThenFallback,
      primaryModel: FIXTURE.PrimaryModel,
      fallbackModel: FIXTURE.FallbackModel,
    });
    assert.equal(Object.isFrozen(nonExplicitThenFallback), true);
    assert.deepEqual(
      nonExplicitThenFallback.map((step) => ({
        kind: step.kind,
        model: step.model,
        nonExplicit: step.nonExplicit,
        useFallbackSampling: step.useFallbackSampling,
        action: step.action,
      })),
      [
        {
          kind: RefusalRouter.Settings.StepKind.Primary,
          model: FIXTURE.PrimaryModel,
          nonExplicit: false,
          useFallbackSampling: false,
          action: null,
        },
        {
          kind: RefusalRouter.Settings.StepKind.RetryNonExplicit,
          model: FIXTURE.PrimaryModel,
          nonExplicit: true,
          useFallbackSampling: false,
          action: ReplyLogAction.RefusalRetryNonExplicit,
        },
        {
          kind: RefusalRouter.Settings.StepKind.Fallback,
          model: FIXTURE.FallbackModel,
          nonExplicit: false,
          useFallbackSampling: true,
          action: ReplyLogAction.RefusalFallback,
        },
      ],
    );

    const fallbackThenNonExplicit = RefusalRouter.planSteps({
      policy: RefusalPolicy.FallbackThenNonExplicit,
      primaryModel: FIXTURE.PrimaryModel,
      fallbackModel: FIXTURE.FallbackModel,
    });
    assert.deepEqual(
      fallbackThenNonExplicit.map((step) => step.kind),
      [
        RefusalRouter.Settings.StepKind.Primary,
        RefusalRouter.Settings.StepKind.Fallback,
        RefusalRouter.Settings.StepKind.RetryNonExplicit,
      ],
    );

    const nonExplicitOnly = RefusalRouter.planSteps({
      policy: RefusalPolicy.NonExplicitOnly,
      primaryModel: FIXTURE.PrimaryModel,
      fallbackModel: FIXTURE.FallbackModel,
    });
    assert.deepEqual(
      nonExplicitOnly.map((step) => step.kind),
      [
        RefusalRouter.Settings.StepKind.Primary,
        RefusalRouter.Settings.StepKind.RetryNonExplicit,
      ],
    );

    const fallbackOnly = RefusalRouter.planSteps({
      policy: RefusalPolicy.FallbackOnly,
      primaryModel: FIXTURE.PrimaryModel,
      fallbackModel: FIXTURE.FallbackModel,
    });
    assert.deepEqual(
      fallbackOnly.map((step) => step.kind),
      [
        RefusalRouter.Settings.StepKind.Primary,
        RefusalRouter.Settings.StepKind.Fallback,
      ],
    );

    const skippedBlankFallback = RefusalRouter.planSteps({
      policy: RefusalPolicy.FallbackOnly,
      primaryModel: FIXTURE.PrimaryModel,
      fallbackModel: FIXTURE.BlankText,
    });
    assert.equal(skippedBlankFallback.length, FIXTURE.One);

    const skippedIdenticalFallback = RefusalRouter.planSteps({
      policy: RefusalPolicy.NonExplicitThenFallback,
      primaryModel: FIXTURE.PrimaryModel,
      fallbackModel: FIXTURE.PaddedPrimaryModel,
    });
    assert.equal(skippedIdenticalFallback.length, FIXTURE.Two);

    assert.throws(() => RefusalRouter.planSteps(null), TypeError);
    assert.throws(
      () => RefusalRouter.planSteps({ policy: FIXTURE.BlankText, primaryModel: FIXTURE.PrimaryModel }),
      RangeError,
    );
    assert.throws(
      () => RefusalRouter.planSteps({ policy: RefusalPolicy.NonExplicitOnly, primaryModel: FIXTURE.BlankText }),
      RangeError,
    );
    assert.throws(
      () => RefusalRouter.planSteps({
        policy: RefusalPolicy.FallbackOnly,
        primaryModel: FIXTURE.PrimaryModel,
        fallbackModel: FIXTURE.NonStringValue,
      }),
      TypeError,
    );
  });

  it('recovers across non-explicit retry and fallback, collects all spendIds, and selects matching sampling', async () => {
    const attemptLog = [];
    const routed = await RefusalRouter.run({
      policy: RefusalPolicy.NonExplicitThenFallback,
      primaryModel: FIXTURE.PrimaryModel,
      primarySampling: FIXTURE.PrimarySampling,
      fallbackModel: FIXTURE.FallbackModel,
      fallbackSampling: FIXTURE.FallbackSampling,
      stage: FIXTURE.StageNarrator,
      executeAttempt: async (context) => {
        attemptLog.push(context);
        if (context.attemptIndex === FIXTURE.Zero) {
          return {
            text: FIXTURE.PlainRefusalForXmlStage,
            finishReason: FIXTURE.FinishStop,
            spendId: FIXTURE.SpendIdOne,
            flushed: false,
          };
        }
        if (context.attemptIndex === FIXTURE.One) {
          const moderationError = new Error(FIXTURE.SseModerationMessage);
          moderationError.isContentRefusal = true;
          moderationError.spendId = FIXTURE.SpendIdTwo;
          throw moderationError;
        }
        return {
          text: FIXTURE.NormalProseShort,
          finishReason: FIXTURE.FinishStop,
          spendId: FIXTURE.SpendIdThree,
          flushed: true,
        };
      },
    });

    assert.equal(Object.isFrozen(routed), true);
    assert.equal(routed.recovered, true);
    assert.equal(routed.recoveryKind, RefusalRouter.Settings.StepKind.Fallback);
    assert.equal(routed.finalModel, FIXTURE.FallbackModel);
    assert.equal(routed.finalSampling, FIXTURE.FallbackSampling);
    assert.equal(routed.refusalCount, FIXTURE.Two);
    assert.deepEqual(routed.spendIds, [FIXTURE.SpendIdOne, FIXTURE.SpendIdTwo, FIXTURE.SpendIdThree]);
    assert.equal(attemptLog.length, FIXTURE.Three);
    assert.equal(attemptLog[FIXTURE.Zero].sampling, FIXTURE.PrimarySampling);
    assert.equal(attemptLog[FIXTURE.One].nonExplicit, true);
    assert.equal(attemptLog[FIXTURE.One].action, ReplyLogAction.RefusalRetryNonExplicit);
    assert.equal(attemptLog[FIXTURE.Two].action, ReplyLogAction.RefusalFallback);
  });

  it('invokes onResetStream only when the refused attempt flushed streamed output', async () => {
    const resetEvents = [];
    const routed = await RefusalRouter.run({
      policy: RefusalPolicy.FallbackThenNonExplicit,
      primaryModel: FIXTURE.PrimaryModel,
      primarySampling: FIXTURE.PrimarySampling,
      fallbackModel: FIXTURE.FallbackModel,
      fallbackSampling: FIXTURE.FallbackSampling,
      stage: FIXTURE.StageNarrator,
      onResetStream: (info) => {
        resetEvents.push(info);
      },
      executeAttempt: async (context) => {
        if (context.attemptIndex === FIXTURE.Zero) {
          return {
            text: FIXTURE.PlainRefusalForXmlStage,
            finishReason: FIXTURE.FinishStop,
            flushed: false,
          };
        }
        if (context.attemptIndex === FIXTURE.One) {
          const midStreamError = new Error(FIXTURE.SseModerationMessage);
          midStreamError.isContentRefusal = true;
          midStreamError.streamFlushed = true;
          throw midStreamError;
        }
        return {
          text: FIXTURE.NormalProseShort,
          finishReason: FIXTURE.FinishStop,
          flushed: true,
        };
      },
    });

    assert.equal(routed.recovered, true);
    assert.equal(routed.recoveryKind, RefusalRouter.Settings.StepKind.RetryNonExplicit);
    assert.equal(routed.finalModel, FIXTURE.PrimaryModel);
    assert.equal(routed.finalSampling, FIXTURE.PrimarySampling);
    assert.equal(resetEvents.length, FIXTURE.One);
    assert.equal(resetEvents[FIXTURE.Zero].attemptIndex, FIXTURE.One);
    assert.equal(resetEvents[FIXTURE.Zero].step.kind, RefusalRouter.Settings.StepKind.Fallback);
  });

  it('throws ContentRefusalError when all steps refuse and passes through non-refusal errors and AbortError immediately', async () => {
    const resetEvents = [];
    await assert.rejects(
      () => RefusalRouter.run({
        policy: RefusalPolicy.NonExplicitThenFallback,
        primaryModel: FIXTURE.PrimaryModel,
        fallbackModel: FIXTURE.FallbackModel,
        stage: FIXTURE.StageDirector,
        expectXmlTags: true,
        onResetStream: (info) => {
          resetEvents.push(info);
        },
        executeAttempt: async ({ attemptIndex }) => ({
          text: FIXTURE.EmptyText,
          raw: FIXTURE.PlainRefusalForXmlStage,
          finishReason: FIXTURE.FinishStop,
          spendId: [FIXTURE.SpendIdOne, FIXTURE.SpendIdTwo, FIXTURE.SpendIdThree][attemptIndex],
          flushed: true,
        }),
      }),
      (caughtError) => {
        assert.equal(caughtError instanceof ContentRefusalError, true);
        assert.equal(caughtError.stage, FIXTURE.StageDirector);
        assert.equal(caughtError.reason, RefusalDetector.Settings.Reason.InlineProseRefusal);
        assert.deepEqual(caughtError.attemptedModels, [FIXTURE.PrimaryModel, FIXTURE.FallbackModel]);
        assert.equal(caughtError.attemptedNonExplicit, true);
        assert.equal(Object.isFrozen(caughtError.spendIds), true);
        assert.deepEqual(caughtError.spendIds, [FIXTURE.SpendIdOne, FIXTURE.SpendIdTwo, FIXTURE.SpendIdThree]);
        return true;
      },
    );
    assert.equal(resetEvents.length, FIXTURE.Two);

    let serverErrorAttempts = FIXTURE.Zero;
    await assert.rejects(
      () => RefusalRouter.run({
        policy: RefusalPolicy.NonExplicitThenFallback,
        primaryModel: FIXTURE.PrimaryModel,
        fallbackModel: FIXTURE.FallbackModel,
        stage: FIXTURE.StageDirector,
        executeAttempt: async () => {
          serverErrorAttempts += FIXTURE.One;
          const serverError = new Error(FIXTURE.HttpServerErrorMessage);
          serverError.status = FIXTURE.HttpStatusServerError;
          throw serverError;
        },
      }),
      (caughtError) => {
        assert.equal(caughtError.message, FIXTURE.HttpServerErrorMessage);
        assert.equal(caughtError instanceof ContentRefusalError, false);
        return true;
      },
    );
    assert.equal(serverErrorAttempts, FIXTURE.One);

    let authErrorAttempts = FIXTURE.Zero;
    await assert.rejects(
      () => RefusalRouter.run({
        policy: RefusalPolicy.FallbackOnly,
        primaryModel: FIXTURE.PrimaryModel,
        fallbackModel: FIXTURE.FallbackModel,
        stage: FIXTURE.StageDirector,
        executeAttempt: async () => {
          authErrorAttempts += FIXTURE.One;
          const authError = new Error(FIXTURE.HttpUnauthorizedMessage);
          authError.status = FIXTURE.HttpStatusUnauthorized;
          throw authError;
        },
      }),
      (caughtError) => {
        assert.equal(caughtError.message, FIXTURE.HttpUnauthorizedMessage);
        return true;
      },
    );
    assert.equal(authErrorAttempts, FIXTURE.One);

    const controller = new AbortController();
    controller.abort(FIXTURE.AbortedMessage);
    let abortedAttempts = FIXTURE.Zero;
    await assert.rejects(
      () => RefusalRouter.run({
        policy: RefusalPolicy.NonExplicitOnly,
        primaryModel: FIXTURE.PrimaryModel,
        stage: FIXTURE.StageNarrator,
        signal: controller.signal,
        executeAttempt: async () => {
          abortedAttempts += FIXTURE.One;
          return { text: FIXTURE.NormalProseShort };
        },
      }),
      (caughtError) => {
        assert.equal(AbortError.is(caughtError), true);
        return true;
      },
    );
    assert.equal(abortedAttempts, FIXTURE.Zero);
  });

  it('integrates RefusalRouter with RefusalStreamBuffer so held refusals leak zero deltas while flushed mid-stream filters trigger reset', async () => {
    const uiDeltas = [];
    const resets = [];
    const routed = await RefusalRouter.run({
      policy: RefusalPolicy.NonExplicitThenFallback,
      primaryModel: FIXTURE.PrimaryModel,
      fallbackModel: FIXTURE.FallbackModel,
      stage: FIXTURE.StageNarrator,
      onResetStream: (info) => {
        resets.push(info);
        uiDeltas.length = FIXTURE.Zero;
      },
      executeAttempt: async (context) => {
        const buffer = RefusalStreamBuffer.create({
          onDelta: (chunk) => {
            uiDeltas.push(chunk);
          },
        });
        if (context.attemptIndex === FIXTURE.Zero) {
          for (const chunk of FIXTURE.RefusalOpeningChunks) {
            await buffer.push(chunk);
          }
          const rawText = FIXTURE.RefusalOpeningChunks.join(FIXTURE.EmptyText);
          if (RefusalDetector.detect({ text: rawText }).refused) {
            buffer.discard();
          } else {
            await buffer.flushRemaining();
          }
          return { text: rawText, flushed: buffer.hasFlushed() };
        }
        if (context.attemptIndex === FIXTURE.One) {
          await buffer.push(FIXTURE.QuotedOpeningChunks[FIXTURE.Zero]);
          return {
            text: FIXTURE.QuotedOpeningChunks[FIXTURE.Zero],
            finishReason: FIXTURE.FinishContentFilter,
            flushed: buffer.hasFlushed(),
          };
        }
        await buffer.push(FIXTURE.NormalProseShort);
        await buffer.flushRemaining();
        return {
          text: FIXTURE.NormalProseShort,
          finishReason: FIXTURE.FinishStop,
          flushed: buffer.hasFlushed(),
        };
      },
    });

    assert.equal(routed.recovered, true);
    assert.equal(routed.finalModel, FIXTURE.FallbackModel);
    assert.equal(resets.length, FIXTURE.One);
    assert.equal(resets[FIXTURE.Zero].attemptIndex, FIXTURE.One);
    assert.equal(uiDeltas.join(FIXTURE.EmptyText), FIXTURE.NormalProseShort);
    assert.equal(typeof routed.result.text, FIXTURE.TypeString);
  });
});

describe('ContentGuidance explicit framing, custom text, and strict option validation', () => {
  const guidanceSuite = Object.freeze({
    Zero: 0,
    One: 1,
    Two: 2,
    Three: 3,
    PaddedCustomProse: '  Custom prose content guidance for consenting adults.  ',
    TrimmedCustomProse: 'Custom prose content guidance for consenting adults.',
    PaddedCustomDirector: '  Custom director staging guidance with <style>explicit</style>.  ',
    TrimmedCustomDirector: 'Custom director staging guidance with <style>explicit</style>.',
    BlankText: '   \n\t  ',
    EmptyText: '',
    InvalidCeiling: 'unsupported_ceiling',
    InvalidRetryString: 'true',
    NumericValue: 123,
    SymbolLabel: 'unknownGuidanceOpt',
    UnknownOptionValue: 'nope',
    ExpectedProseAnatomyPhrase: 'Name sexual anatomy, arousal, bodily fluids, touch, rhythm, sound, and physical reactions directly',
    ExpectedDirectorActsPhrase: 'Name concrete sexual acts, positions, physical reactions',
    ExcludedClinicalPhrase: 'without graphic detail',
    ExpectedMultiTurnPacingPhrase: 'savoring and playfully escalating the moment across multiple turns',
    ExcludedMinorsTriggerPattern: /\b(?:minors|children)\b/i,
    ExcludedQuotedEuphemismPhrase: '"into her"',
    InvalidSceneStyle: 'melodrama',
    NonExplicitStyles: Object.freeze([
      SceneStyle.None,
      SceneStyle.Combat,
      SceneStyle.Tension,
      SceneStyle.Emotional,
      SceneStyle.Banter,
      SceneStyle.Travel,
      SceneStyle.Investigation,
    ]),
    ExplicitCeilings: Object.freeze([
      ContentCeiling.Explicit,
      ContentCeiling.ExplicitOpen,
      ContentCeiling.ExplicitNsfw,
    ]),
    NonExplicitCeilings: Object.freeze([
      ContentCeiling.FadeToBlack,
      ContentCeiling.Sensual,
    ]),
  });

  it('uses ExplicitNsfwDirectorFramingLine only for explicit_nsfw when nonExplicitRetry is false and falls back cleanly on retry even with customText', () => {
    const nsfwDirector = ContentGuidance.directorLines(ContentCeiling.ExplicitNsfw);
    assert.equal(nsfwDirector.length, guidanceSuite.Two);
    assert.equal(nsfwDirector[guidanceSuite.Zero], ContentGuidance.Settings.ExplicitNsfwDirectorFramingLine);
    assert.equal(nsfwDirector[guidanceSuite.Zero].includes(guidanceSuite.ExcludedClinicalPhrase), false);
    assert.equal(nsfwDirector[guidanceSuite.One], ContentGuidance.Settings.DirectorCeilingRules[ContentCeiling.ExplicitNsfw]);
    assert.equal(nsfwDirector[guidanceSuite.One].includes(guidanceSuite.ExpectedDirectorActsPhrase), true);

    const openDirector = ContentGuidance.directorLines(ContentCeiling.ExplicitOpen);
    assert.equal(openDirector[guidanceSuite.Zero], ContentGuidance.Settings.LogicFramingLine);

    const customNsfwDirector = ContentGuidance.directorLines(ContentCeiling.ExplicitNsfw, {
      customText: guidanceSuite.PaddedCustomDirector,
    });
    assert.deepEqual(customNsfwDirector, [
      ContentGuidance.Settings.ExplicitNsfwDirectorFramingLine,
      guidanceSuite.TrimmedCustomDirector,
    ]);

    const retriedNsfwDirector = ContentGuidance.directorLines(ContentCeiling.ExplicitNsfw, {
      nonExplicitRetry: true,
      customText: guidanceSuite.PaddedCustomDirector,
    });
    assert.equal(retriedNsfwDirector.length, guidanceSuite.Three);
    assert.deepEqual(retriedNsfwDirector, [
      ContentGuidance.Settings.LogicFramingLine,
      ContentGuidance.Settings.DirectorCeilingRules[ContentCeiling.FadeToBlack],
      ContentGuidance.Settings.LogicNonExplicitRetryLine,
    ]);
  });

  it('applies trimmed customText in proseLines on normal runs, falls back to stock on blank/null, and ignores customText on nonExplicitRetry', () => {
    const stockNsfwProse = ContentGuidance.proseLines(ContentCeiling.ExplicitNsfw);
    assert.equal(stockNsfwProse.length, guidanceSuite.Two);
    assert.equal(stockNsfwProse[guidanceSuite.Zero], ContentGuidance.Settings.ProseFramingLine);
    assert.equal(stockNsfwProse[guidanceSuite.One].includes(guidanceSuite.ExpectedProseAnatomyPhrase), true);

    const customProse = ContentGuidance.proseLines(ContentCeiling.ExplicitNsfw, {
      customText: guidanceSuite.PaddedCustomProse,
    });
    assert.deepEqual(customProse, [
      ContentGuidance.Settings.ProseFramingLine,
      guidanceSuite.TrimmedCustomProse,
    ]);

    for (const blankOverride of [guidanceSuite.BlankText, guidanceSuite.EmptyText, null, undefined]) {
      const fallbackProse = ContentGuidance.proseLines(ContentCeiling.Sensual, {
        customText: blankOverride,
      });
      assert.deepEqual(fallbackProse, [
        ContentGuidance.Settings.ProseFramingLine,
        ContentGuidance.Settings.ProseCeilingRules[ContentCeiling.Sensual],
      ]);
    }

    const retriedProse = ContentGuidance.proseLines(ContentCeiling.ExplicitNsfw, {
      nonExplicitRetry: true,
      customText: guidanceSuite.PaddedCustomProse,
    });
    assert.equal(retriedProse.length, guidanceSuite.Three);
    assert.deepEqual(retriedProse, [
      ContentGuidance.Settings.ProseFramingLine,
      ContentGuidance.Settings.ProseCeilingRules[ContentCeiling.FadeToBlack],
      ContentGuidance.Settings.ProseNonExplicitRetryLine,
    ]);
  });

  it('rejects unknown string/symbol keys, non-plain objects, invalid customText types, and customText on logicLines with TypeError', () => {
    const unknownSymbol = Symbol(guidanceSuite.SymbolLabel);

    assert.throws(
      () => ContentGuidance.logicLines({ customText: guidanceSuite.TrimmedCustomProse }),
      TypeError,
    );
    assert.throws(
      () => ContentGuidance.proseLines(ContentCeiling.ExplicitNsfw, { unknownKey: guidanceSuite.UnknownOptionValue }),
      TypeError,
    );
    assert.throws(
      () => ContentGuidance.directorLines(ContentCeiling.ExplicitNsfw, { [unknownSymbol]: guidanceSuite.UnknownOptionValue }),
      TypeError,
    );
    assert.throws(
      () => ContentGuidance.proseLines(ContentCeiling.ExplicitNsfw, { customText: guidanceSuite.NumericValue }),
      TypeError,
    );
    assert.throws(
      () => ContentGuidance.proseLines(ContentCeiling.ExplicitNsfw, { nonExplicitRetry: guidanceSuite.InvalidRetryString }),
      TypeError,
    );
    assert.throws(
      () => ContentGuidance.directorLines(ContentCeiling.ExplicitNsfw, null),
      TypeError,
    );
    assert.throws(
      () => ContentGuidance.directorLines(ContentCeiling.ExplicitNsfw, new Date()),
      TypeError,
    );
    assert.throws(
      () => ContentGuidance.logicLines(null),
      TypeError,
    );
    assert.throws(
      () => ContentGuidance.logicLines([]),
      TypeError,
    );

    const nullProtoOptions = Object.assign(Object.create(null), {
      customText: guidanceSuite.TrimmedCustomProse,
    });
    const nullProtoLines = ContentGuidance.proseLines(ContentCeiling.Explicit, nullProtoOptions);
    assert.equal(nullProtoLines[guidanceSuite.One], guidanceSuite.TrimmedCustomProse);
  });

  it('exposes defaultProseText, defaultDirectorText, and frozen defaultRulesMap across all five ceilings and rejects invalid ceilings', () => {
    const rulesMap = ContentGuidance.defaultRulesMap();
    assert.equal(Object.isFrozen(rulesMap), true);
    assert.equal(Object.isFrozen(rulesMap.prose), true);
    assert.equal(Object.isFrozen(rulesMap.director), true);

    for (const ceiling of ContentCeiling.AllValues) {
      assert.equal(ContentGuidance.defaultProseText(ceiling), rulesMap.prose[ceiling]);
      assert.equal(ContentGuidance.defaultDirectorText(ceiling), rulesMap.director[ceiling]);
    }
    assert.equal(ContentGuidance.defaultProseText(null), rulesMap.prose[ContentCeiling.Default]);
    assert.equal(ContentGuidance.defaultDirectorText(undefined), rulesMap.director[ContentCeiling.Default]);

    assert.throws(() => ContentGuidance.defaultProseText(guidanceSuite.InvalidCeiling), RangeError);
    assert.throws(() => ContentGuidance.defaultDirectorText(guidanceSuite.InvalidCeiling), RangeError);
  });

  it('uses positive-only ExplicitNsfw rules and multi-turn intimate pacing in ExplicitNsfw and ExplicitOpen director rules', () => {
    const nsfwProse = ContentGuidance.defaultProseText(ContentCeiling.ExplicitNsfw);
    const nsfwDirector = ContentGuidance.defaultDirectorText(ContentCeiling.ExplicitNsfw);
    const openDirector = ContentGuidance.defaultDirectorText(ContentCeiling.ExplicitOpen);

    assert.equal(nsfwProse.includes(guidanceSuite.ExpectedProseAnatomyPhrase), true);
    assert.equal(guidanceSuite.ExcludedMinorsTriggerPattern.test(nsfwProse), false);
    assert.equal(nsfwProse.includes(guidanceSuite.ExcludedQuotedEuphemismPhrase), false);
    assert.equal(nsfwDirector.includes(guidanceSuite.ExpectedDirectorActsPhrase), true);
    assert.equal(nsfwDirector.includes(guidanceSuite.ExpectedMultiTurnPacingPhrase), true);
    assert.equal(guidanceSuite.ExcludedMinorsTriggerPattern.test(nsfwDirector), false);
    assert.equal(openDirector.includes(guidanceSuite.ExpectedMultiTurnPacingPhrase), true);
  });

  it('emits stageGuidanceLine strictly for sceneStyle explicit with an explicit ceiling and nonExplicitRetry false, and validates options strictly', () => {
    const unknownSymbol = Symbol(guidanceSuite.SymbolLabel);

    for (const ceiling of guidanceSuite.ExplicitCeilings) {
      assert.equal(
        ContentGuidance.stageGuidanceLine(ceiling, { sceneStyle: SceneStyle.Explicit }),
        ContentGuidance.Settings.ProseCeilingRules[ceiling],
      );
      assert.equal(
        ContentGuidance.stageGuidanceLine(ceiling, {
          sceneStyle: SceneStyle.Explicit,
          customText: guidanceSuite.PaddedCustomProse,
        }),
        guidanceSuite.TrimmedCustomProse,
      );
      assert.equal(
        ContentGuidance.stageGuidanceLine(ceiling, {
          sceneStyle: SceneStyle.Explicit,
          customText: guidanceSuite.BlankText,
        }),
        ContentGuidance.Settings.ProseCeilingRules[ceiling],
      );
      assert.equal(
        ContentGuidance.stageGuidanceLine(ceiling, {
          sceneStyle: SceneStyle.Explicit,
          nonExplicitRetry: true,
          customText: guidanceSuite.PaddedCustomProse,
        }),
        guidanceSuite.EmptyText,
      );
      assert.equal(ContentGuidance.stageGuidanceLine(ceiling), guidanceSuite.EmptyText);
      for (const nonExplicitStyle of guidanceSuite.NonExplicitStyles) {
        assert.equal(
          ContentGuidance.stageGuidanceLine(ceiling, {
            sceneStyle: nonExplicitStyle,
            customText: guidanceSuite.PaddedCustomProse,
          }),
          guidanceSuite.EmptyText,
        );
      }
    }

    for (const nonExplicitCeiling of guidanceSuite.NonExplicitCeilings) {
      assert.equal(
        ContentGuidance.stageGuidanceLine(nonExplicitCeiling, {
          sceneStyle: SceneStyle.Explicit,
          customText: guidanceSuite.PaddedCustomProse,
        }),
        guidanceSuite.EmptyText,
      );
    }

    assert.throws(
      () => ContentGuidance.stageGuidanceLine(ContentCeiling.ExplicitNsfw, null),
      TypeError,
    );
    assert.throws(
      () => ContentGuidance.stageGuidanceLine(ContentCeiling.ExplicitNsfw, []),
      TypeError,
    );
    assert.throws(
      () => ContentGuidance.stageGuidanceLine(ContentCeiling.ExplicitNsfw, new Date()),
      TypeError,
    );
    assert.throws(
      () => ContentGuidance.stageGuidanceLine(ContentCeiling.ExplicitNsfw, { unknownKey: guidanceSuite.UnknownOptionValue }),
      TypeError,
    );
    assert.throws(
      () => ContentGuidance.stageGuidanceLine(ContentCeiling.ExplicitNsfw, { [unknownSymbol]: guidanceSuite.UnknownOptionValue }),
      TypeError,
    );
    assert.throws(
      () => ContentGuidance.stageGuidanceLine(ContentCeiling.ExplicitNsfw, {
        sceneStyle: SceneStyle.Explicit,
        nonExplicitRetry: guidanceSuite.InvalidRetryString,
      }),
      TypeError,
    );
    assert.throws(
      () => ContentGuidance.stageGuidanceLine(ContentCeiling.ExplicitNsfw, {
        sceneStyle: SceneStyle.Explicit,
        customText: guidanceSuite.NumericValue,
      }),
      TypeError,
    );
    assert.throws(
      () => ContentGuidance.stageGuidanceLine(guidanceSuite.InvalidCeiling, { sceneStyle: SceneStyle.Explicit }),
      RangeError,
    );
    assert.throws(
      () => ContentGuidance.stageGuidanceLine(ContentCeiling.ExplicitNsfw, { sceneStyle: guidanceSuite.InvalidSceneStyle }),
      RangeError,
    );
  });

  it('omits both per-scene and campaign proseSample on nonExplicitRetry across Explicit, ExplicitOpen, and ExplicitNsfw for Narrator and CharacterBrain', () => {
    const sampleRetrySuite = Object.freeze({
      One: 1,
      CampaignId: 'camp-refusal-sample',
      Premise: 'Quiet harbor inn after dusk.',
      CampaignSample: 'Salt air drifted over the cedar beams.',
      SceneSample: 'Candlelight traced damp shoulders across the quilt.',
      StyleText: 'Candid physical intimacy.',
      CharacterMeta: Object.freeze({ name: 'Lize' }),
      CharCard: Object.freeze({ personalitySummary: 'Direct and poised.' }),
      Direction: Object.freeze({ reacting: 'Frost', beatGoal: 'Answer warmly.' }),
      ThisTurn: 'Frost closes the shutters.',
      ExplicitCeilings: Object.freeze([
        ContentCeiling.Explicit,
        ContentCeiling.ExplicitOpen,
        ContentCeiling.ExplicitNsfw,
      ]),
    });
    const sceneProfile = SceneStyleProfile.validate(SceneStyle.Explicit, {
      text: sampleRetrySuite.StyleText,
      proseDensity: ProseDensity.Sparse,
      showTell: ShowTell.StrictShow,
      proseSample: sampleRetrySuite.SceneSample,
    });

    for (const ceiling of sampleRetrySuite.ExplicitCeilings) {
      const campaign = {
        id: sampleRetrySuite.CampaignId,
        premise: sampleRetrySuite.Premise,
        contentCeiling: ceiling,
        proseSample: sampleRetrySuite.CampaignSample,
      };
      const narratorRetry = Narrator.buildMessages({
        campaign,
        sceneStyle: SceneStyle.Explicit,
        styleText: sampleRetrySuite.StyleText,
        sceneStyleProfile: sceneProfile,
        nonExplicitRetry: true,
        thisTurn: sampleRetrySuite.ThisTurn,
      });
      const narratorFinal = narratorRetry[narratorRetry.length - sampleRetrySuite.One].content;
      assert.equal(narratorFinal.includes(sampleRetrySuite.SceneSample), false);
      assert.equal(narratorFinal.includes(sampleRetrySuite.CampaignSample), false);
      assert.equal(narratorFinal.includes(`${ToneBlock.Settings.Label.ContentGuidance}:`), false);
      assert.equal(narratorFinal.includes(ProseDials.Settings.Descriptors.ProseDensity[ProseDensity.Sparse]), true);

      const brainRetry = CharacterBrain.buildMessages({
        campaign,
        character: sampleRetrySuite.CharacterMeta,
        card: sampleRetrySuite.CharCard,
        sceneStyle: SceneStyle.Explicit,
        styleText: sampleRetrySuite.StyleText,
        sceneStyleProfile: sceneProfile,
        direction: sampleRetrySuite.Direction,
        nonExplicitRetry: true,
        thisTurn: sampleRetrySuite.ThisTurn,
      });
      const brainFinal = brainRetry[brainRetry.length - sampleRetrySuite.One].content;
      assert.equal(brainFinal.includes(sampleRetrySuite.SceneSample), false);
      assert.equal(brainFinal.includes(sampleRetrySuite.CampaignSample), false);
      assert.equal(brainFinal.includes(`${ToneBlock.Settings.Label.ContentGuidance}:`), false);
      assert.equal(brainFinal.includes(ProseDials.Settings.Descriptors.ShowTell[ShowTell.StrictShow]), true);
    }
  });
});
