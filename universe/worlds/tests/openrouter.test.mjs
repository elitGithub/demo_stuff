import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, describe, it } from 'node:test';
import { ModelCatalog } from '../src/openrouter/ModelCatalog.mjs';
import { OpenRouterClient } from '../src/openrouter/OpenRouterClient.mjs';
import { ReplyLog } from '../src/openrouter/ReplyLog.mjs';
import { ReplyLogAction } from '../src/openrouter/ReplyLogAction.mjs';
import { ReplyLogRecordType } from '../src/openrouter/ReplyLogRecordType.mjs';
import { ReplyStatus } from '../src/openrouter/ReplyStatus.mjs';
import { RetryPolicy } from '../src/openrouter/RetryPolicy.mjs';
import { AbortError } from '../src/store/AbortError.mjs';
import { AvatarImage } from '../src/store/AvatarImage.mjs';
import { CampaignModelSettings } from '../src/store/CampaignModelSettings.mjs';
import { ReasoningEffort } from '../src/store/enums/ReasoningEffort.mjs';
import { SpendStage } from '../src/store/enums/SpendStage.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';

/**
 * @param {Array<Uint8Array | string>} chunks
 * @param {{failAfterIndex?: number, errorToThrow?: Error, onCancel?: () => void, closeAtEnd?: boolean}} [options]
 * @returns {ReadableStream<Uint8Array>}
 */
function createChunkedStream(chunks, options = {}) {
  const {
    failAfterIndex = -1,
    errorToThrow = new TypeError('Stream connection dropped'),
    onCancel = null,
    closeAtEnd = true,
  } = options;
  const encoder = new TextEncoder();
  let chunkCursor = 0;

  return new ReadableStream({
    /**
     * @param {ReadableStreamDefaultController<Uint8Array>} controller
     * @returns {void}
     */
    pull(controller) {
      if (failAfterIndex >= 0 && chunkCursor === failAfterIndex) {
        controller.error(errorToThrow);
        return;
      }
      if (chunkCursor >= chunks.length) {
        if (closeAtEnd) {
          controller.close();
        }
        return;
      }
      const nextItem = chunks[chunkCursor];
      chunkCursor += 1;
      const bytes = typeof nextItem === 'string' ? encoder.encode(nextItem) : nextItem;
      controller.enqueue(bytes);
    },

    /**
     * @returns {void}
     */
    cancel() {
      if (typeof onCancel === 'function') {
        onCancel();
      }
    },
  });
}

/**
 * @param {string} sseText
 * @param {{onCancel?: () => void}} [options]
 * @returns {Response}
 */
function createSingleByteSseResponse(sseText, options = {}) {
  const allBytes = new TextEncoder().encode(sseText);
  const singleByteChunks = [];
  for (let byteIndex = 0; byteIndex < allBytes.length; byteIndex += 1) {
    singleByteChunks.push(allBytes.slice(byteIndex, byteIndex + 1));
  }
  const stream = createChunkedStream(singleByteChunks, options);
  return new Response(stream, {
    status: 200,
    headers: { 'Content-Type': 'text/event-stream; charset=utf-8' },
  });
}

/**
 * @returns {{wait: (delayMs: number, signal?: AbortSignal | null) => Promise<void>, recordedDelays: Array<number>}}
 */
function createRecordedWait() {
  const recordedDelays = [];

  /**
   * @param {number} delayMs
   * @param {AbortSignal | null | undefined} signal
   * @returns {Promise<void>}
   * @throws {Error}
   */
  async function wait(delayMs, signal) {
    recordedDelays.push(delayMs);
    if (signal?.aborted) {
      const abortError = new Error('Request aborted');
      abortError.name = 'AbortError';
      throw abortError;
    }
  }

  return { wait, recordedDelays };
}

describe('RetryPolicy constants and classifyFailure', () => {
  it('exposes frozen retry constants matching expected backoff delays and status lists', () => {
    assert.equal(Object.isFrozen(RetryPolicy), true);
    assert.equal(Object.isFrozen(RetryPolicy.DelaysMs), true);
    assert.equal(Object.isFrozen(RetryPolicy.RetryStatuses), true);
    assert.equal(Object.isFrozen(RetryPolicy.NonRetryStatuses), true);
    assert.equal(Object.isFrozen(RetryPolicy.TransientReasons), true);
    assert.deepEqual([...RetryPolicy.DelaysMs], [2000, 5000, 10000]);
    assert.deepEqual([...RetryPolicy.RetryStatuses], [408, 429, 500, 502, 503, 504]);
    assert.deepEqual([...RetryPolicy.NonRetryStatuses], [401, 402, 403]);
  });

  it('marks 408, 429, 500, 502, 503, 504 and network errors as retryable when not aborted or quota-blocked', () => {
    for (const status of [408, 429, 500, 502, 503, 504]) {
      const result = RetryPolicy.classifyFailure({
        status,
        bodyText: `<html>${status} error</html>`,
      });
      assert.equal(Object.isFrozen(result), true);
      assert.equal(result.retryable, true);
      assert.match(result.reason, new RegExp(String(status)));
    }

    const networkResult = RetryPolicy.classifyFailure({
      status: null,
      error: new TypeError('fetch failed'),
      bytesEmitted: 0,
    });
    assert.equal(networkResult.retryable, true);
    assert.equal(networkResult.reason, 'fetch failed');

    const statusZeroResult = RetryPolicy.classifyFailure({
      status: 0,
      error: new Error('socket hang up'),
    });
    assert.equal(statusZeroResult.retryable, true);
    assert.equal(statusZeroResult.reason, 'socket hang up');
  });

  it('refuses retries for 401, 402, 403, other 4xx, aborts, partial streams, and nested quota errors', () => {
    for (const status of [400, 401, 402, 403, 404, 422, 501]) {
      const result = RetryPolicy.classifyFailure({
        status,
        bodyText: JSON.stringify({ error: { message: 'Denied' } }),
      });
      assert.equal(result.retryable, false);
    }

    assert.equal(
      RetryPolicy.classifyFailure({ status: 503, aborted: true }).retryable,
      false,
    );
    const abortError = new Error('The user aborted a request');
    abortError.name = 'AbortError';
    assert.equal(
      RetryPolicy.classifyFailure({ status: null, error: abortError }).retryable,
      false,
    );
    assert.equal(
      RetryPolicy.classifyFailure({ status: 503, bytesEmitted: 1 }).retryable,
      false,
    );
    assert.equal(
      RetryPolicy.classifyFailure({ status: null, error: new TypeError('drop'), bytesEmitted: 4 }).retryable,
      false,
    );

    const quotaPayloads = [
      JSON.stringify({ quota_error: true, error: { message: 'Out of credits' } }),
      JSON.stringify({ error: { message: 'Limit reached', quota_error: true } }),
      JSON.stringify({ error: { message: 'Rate limited', metadata: { quota_error: true } } }),
      JSON.stringify({ error: { message: 'Provider error', metadata: { raw: '{"quota_error":true}' } } }),
      JSON.stringify({ error: { message: 'Billing limit', code: 'insufficient_quota' } }),
      JSON.stringify({ error: { message: 'Billing limit', type: 'insufficient_quota' } }),
    ];

    for (const payload of quotaPayloads) {
      assert.equal(
        RetryPolicy.classifyFailure({ status: 429, bodyText: payload }).retryable,
        false,
      );
      assert.equal(
        RetryPolicy.classifyFailure({ status: 200, bodyText: payload }).retryable,
        false,
      );
    }
  });

  it('classifies HTTP 200 transient JSON errors as retryable and non-transient 200 errors as non-retryable', () => {
    for (const reasonText of RetryPolicy.TransientReasons) {
      const exactResult = RetryPolicy.classifyFailure({
        status: 200,
        bodyText: JSON.stringify({ error: { message: reasonText } }),
      });
      assert.equal(exactResult.retryable, true);

      const substringResult = RetryPolicy.classifyFailure({
        status: 200,
        bodyText: JSON.stringify({ error: { message: `Prefix: ${reasonText.toUpperCase()} suffix` } }),
      });
      assert.equal(substringResult.retryable, true);
    }

    assert.equal(
      RetryPolicy.classifyFailure({
        status: 200,
        bodyText: JSON.stringify({ error: { message: 'Unknown upstream fault', code: 502 } }),
      }).retryable,
      true,
    );
    assert.equal(
      RetryPolicy.classifyFailure({
        status: 200,
        bodyText: JSON.stringify({ error: { message: 'Unknown upstream fault', code: '503' } }),
      }).retryable,
      true,
    );
    assert.equal(
      RetryPolicy.classifyFailure({
        status: 200,
        bodyText: JSON.stringify({ error: { message: 'Invalid model ID', code: 400 } }),
      }).retryable,
      false,
    );
  });

  it('rejects malformed inputs to classifyFailure', () => {
    assert.throws(() => RetryPolicy.classifyFailure(null), TypeError);
    assert.throws(() => RetryPolicy.classifyFailure([]), TypeError);
    assert.throws(() => RetryPolicy.classifyFailure({ bytesEmitted: -1 }), RangeError);
    assert.throws(() => RetryPolicy.classifyFailure({ bytesEmitted: Number.NaN }), RangeError);
    assert.throws(() => RetryPolicy.classifyFailure({ status: 999 }), RangeError);
  });
});

describe('RetryPolicy.runWithRetry', () => {
  it('retries up to delaysMs.length with exact delays and notification metadata', async () => {
    const { wait, recordedDelays } = createRecordedWait();
    const notifications = [];
    const attempts = [];

    const finalValue = await RetryPolicy.runWithRetry(
      async (attempt) => {
        attempts.push(attempt);
        if (attempt < 4) {
          const transientError = new Error(`Failure ${attempt}`);
          transientError.retryable = true;
          transientError.reason = `HTTP 503 attempt ${attempt}`;
          throw transientError;
        }
        return 'ok';
      },
      {
        wait,
        notify: (info) => {
          notifications.push(info);
        },
      },
    );

    assert.equal(finalValue, 'ok');
    assert.deepEqual(attempts, [1, 2, 3, 4]);
    assert.deepEqual(recordedDelays, [2000, 5000, 10000]);
    assert.deepEqual(notifications, [
      { attempt: 1, maxRetries: 3, delayMs: 2000, reason: 'HTTP 503 attempt 1' },
      { attempt: 2, maxRetries: 3, delayMs: 5000, reason: 'HTTP 503 attempt 2' },
      { attempt: 3, maxRetries: 3, delayMs: 10000, reason: 'HTTP 503 attempt 3' },
    ]);
  });

  it('never retries non-retryable, mid-stream, or partial-stream errors even if retryable is true', async () => {
    const { wait, recordedDelays } = createRecordedWait();

    await assert.rejects(
      () => RetryPolicy.runWithRetry(
        async () => {
          const partialError = new Error('Interrupted after partial output');
          partialError.retryable = true;
          partialError.bytesEmitted = 12;
          throw partialError;
        },
        { wait },
      ),
      /Interrupted after partial output/,
    );

    await assert.rejects(
      () => RetryPolicy.runWithRetry(
        async () => {
          const midError = new Error('Mid-stream frame error');
          midError.retryable = true;
          midError.midStreamError = true;
          throw midError;
        },
        { wait },
      ),
      /Mid-stream frame error/,
    );

    assert.deepEqual(recordedDelays, []);
  });

  it('cancels default backoff timer immediately when AbortSignal aborts mid-wait', async () => {
    const controller = new AbortController();
    let operationCalls = 0;
    const startedAt = Date.now();

    const promise = RetryPolicy.runWithRetry(
      async () => {
        operationCalls += 1;
        const transientError = new Error('Temporary 429');
        transientError.retryable = true;
        throw transientError;
      },
      {
        signal: controller.signal,
        delaysMs: [10000],
        notify: () => {
          setTimeout(() => controller.abort(), 15);
        },
      },
    );

    await assert.rejects(promise, (error) => error.name === 'AbortError');
    const elapsedMs = Date.now() - startedAt;
    assert.equal(operationCalls, 1);
    assert.equal(elapsedMs < 2000, true);
  });

  it('aborts immediately before first attempt when signal is pre-aborted', async () => {
    const controller = new AbortController();
    controller.abort();
    let operationCalls = 0;

    await assert.rejects(
      () => RetryPolicy.runWithRetry(
        async () => {
          operationCalls += 1;
          return 'unreachable';
        },
        { signal: controller.signal },
      ),
      (error) => error.name === 'AbortError',
    );
    assert.equal(operationCalls, 0);
  });
});

describe('OpenRouterClient validation and key protection', () => {
  it('validates constructor options and normalizes trailing slashes on baseUrl', () => {
    assert.throws(() => new OpenRouterClient(null), TypeError);
    assert.throws(() => new OpenRouterClient({ apiKeyProvider: 'not-fn' }), TypeError);
    assert.throws(() => new OpenRouterClient({ apiKeyProvider: () => 'k', fetchImpl: null }), TypeError);
    assert.throws(() => new OpenRouterClient({ apiKeyProvider: () => 'k', baseUrl: 'ftp://bad.example' }), RangeError);
    assert.throws(() => new OpenRouterClient({ apiKeyProvider: () => 'k', baseUrl: 'https://openrouter.ai/api?x=1' }), RangeError);
    assert.throws(() => new OpenRouterClient({ apiKeyProvider: () => 'k', onSpend: 'bad' }), TypeError);
    assert.throws(() => new OpenRouterClient({ apiKeyProvider: () => 'k', appTitle: 'Bad\nTitle' }), RangeError);
    assert.throws(() => new OpenRouterClient({ apiKeyProvider: () => 'k', appReferer: '' }), RangeError);

    const validClient = new OpenRouterClient({
      apiKeyProvider: () => 'sk-or-test',
      fetchImpl: async () => new Response('{}'),
      baseUrl: 'https://proxy.example/api/v1///',
    });
    assert.ok(validClient instanceof OpenRouterClient);
  });

  it('fails loudly without calling fetch when API key or request inputs are invalid and never leaks key', async () => {
    let fetchCalls = 0;
    const secretBadKey = 'sk-or-super-secret-value\ninvalid';
    let currentKey = null;

    const client = new OpenRouterClient({
      apiKeyProvider: () => currentKey,
      fetchImpl: async () => {
        fetchCalls += 1;
        return new Response('{}');
      },
    });

    const baseRequest = {
      model: 'openrouter/test-model',
      messages: [{ role: 'user', content: 'Hello' }],
      stage: SpendStage.Director,
    };

    for (const invalidKey of [null, undefined, '', '   ']) {
      currentKey = invalidKey;
      await assert.rejects(() => client.complete(baseRequest), /API key is missing/);
      await assert.rejects(() => client.stream(baseRequest), /API key is missing/);
    }

    currentKey = secretBadKey;
    await assert.rejects(
      () => client.complete(baseRequest),
      (error) => error instanceof RangeError && !error.message.includes('sk-or-super-secret-value'),
    );
    await assert.rejects(
      () => client.stream(baseRequest),
      (error) => error instanceof RangeError && !error.message.includes('sk-or-super-secret-value'),
    );

    currentKey = 'sk-or-valid-key-xyz';
    await assert.rejects(() => client.complete({ ...baseRequest, model: '' }), RangeError);
    await assert.rejects(() => client.complete({ ...baseRequest, messages: [] }), RangeError);
    await assert.rejects(() => client.complete({ ...baseRequest, stage: 'invalid_stage' }), RangeError);
    await assert.rejects(() => client.complete({ ...baseRequest, maxTokens: 0 }), RangeError);
    await assert.rejects(() => client.complete({ ...baseRequest, temperature: -0.1 }), RangeError);
    await assert.rejects(() => client.stream({ ...baseRequest, onDelta: 'nope' }), TypeError);
    assert.equal(fetchCalls, 0);
  });

  it('redacts secret API key if upstream HTTP error echoes it', async () => {
    const secretKey = 'sk-or-echo-secret-9988';
    const client = new OpenRouterClient({
      apiKeyProvider: () => secretKey,
      fetchImpl: async () => new Response(
        JSON.stringify({ error: { message: `Unauthorized token ${secretKey}` } }),
        { status: 401, headers: { 'Content-Type': 'application/json' } },
      ),
    });

    await assert.rejects(
      () => client.complete({
        model: 'openrouter/test-model',
        messages: [{ role: 'user', content: 'Hi' }],
        stage: SpendStage.Mind,
      }),
      (error) => {
        assert.equal(error.message.includes(secretKey), false);
        assert.equal(error.bodyText.includes(secretKey), false);
        assert.equal(error.message.includes('[REDACTED]'), true);
        return true;
      },
    );
  });
});

describe('OpenRouterClient.complete', () => {
  it('retries transient HTTP statuses, network throws, and 200 transient JSON errors with 2s/5s/10s backoff', async () => {
    const { wait, recordedDelays } = createRecordedWait();
    const retryEvents = [];
    const seenRequests = [];

    const retryableScenarios = [408, 429, 500, 502, 503, 504, 'network', 'http200'];
    for (const scenario of retryableScenarios) {
      recordedDelays.length = 0;
      retryEvents.length = 0;
      let attemptCount = 0;

      const client = new OpenRouterClient({
        apiKeyProvider: () => 'sk-or-test-key',
        baseUrl: 'https://openrouter.example/api/v1/',
        retryOptions: { wait },
        fetchImpl: async (url, init) => {
          attemptCount += 1;
          seenRequests.push({ url, init });
          if (attemptCount <= 3) {
            if (scenario === 'network') {
              throw new TypeError('Connection reset');
            }
            if (scenario === 'http200') {
              return new Response(
                JSON.stringify({ error: { message: 'Provider returned error', code: 502 } }),
                { status: 200, headers: { 'Content-Type': 'application/json' } },
              );
            }
            return new Response(
              JSON.stringify({ error: { message: `Temporary ${scenario}` } }),
              { status: scenario, headers: { 'Content-Type': 'application/json' } },
            );
          }
          return new Response(
            JSON.stringify({
              choices: [{ message: { content: 'Success output' }, finish_reason: 'stop' }],
              usage: { prompt_tokens: 15, completion_tokens: 7, cost: 0.00025 },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        },
      });

      const response = await client.complete({
        model: 'openrouter/test-model',
        messages: [{ role: 'user', content: 'Ping' }],
        temperature: 0,
        maxTokens: 256,
        responseFormat: { type: 'json_object' },
        stage: SpendStage.Director,
        onRetry: (info) => {
          retryEvents.push(info);
        },
      });

      assert.equal(attemptCount, 4);
      assert.deepEqual(recordedDelays, [2000, 5000, 10000]);
      assert.equal(retryEvents.length, 3);
      assert.equal(response.text, 'Success output');
      assert.equal(response.finishReason, 'stop');
      assert.equal(response.truncated, false);
      assert.deepEqual(response.usage, {
        promptTokens: 15,
        completionTokens: 7,
        cachedTokens: null,
        cacheWriteTokens: null,
        costUsd: 0.00025,
      });
    }

    const lastRequest = seenRequests[seenRequests.length - 1];
    assert.equal(lastRequest.url, 'https://openrouter.example/api/v1/chat/completions');
    assert.equal(lastRequest.init.method, 'POST');
    assert.equal(lastRequest.init.headers.Authorization, 'Bearer sk-or-test-key');
    assert.equal(lastRequest.init.headers['X-Title'], 'Worlds');
    assert.equal(lastRequest.init.headers['HTTP-Referer'], 'http://127.0.0.1');
    const parsedRequestBody = JSON.parse(lastRequest.init.body);
    assert.equal(parsedRequestBody.stream, false);
    assert.equal(parsedRequestBody.temperature, 0);
    assert.equal(parsedRequestBody.max_tokens, 256);
    assert.deepEqual(parsedRequestBody.response_format, { type: 'json_object' });
    assert.deepEqual(parsedRequestBody.usage, { include: true });
  });

  it('never retries 401, 402, 403, quota_error, malformed JSON, missing content, or AbortError', async () => {
    const { wait, recordedDelays } = createRecordedWait();

    const nonRetryCases = [
      () => new Response('{"error":{"message":"Unauthorized"}}', { status: 401 }),
      () => new Response('{"error":{"message":"Payment required"}}', { status: 402 }),
      () => new Response('{"error":{"message":"Forbidden"}}', { status: 403 }),
      () => new Response(JSON.stringify({ quota_error: true, error: { message: 'Quota hit' } }), { status: 429 }),
      () => new Response(JSON.stringify({ error: { message: 'Provider returned error', metadata: { quota_error: true } } }), { status: 200 }),
      () => new Response(JSON.stringify({ error: { message: 'Bad model', code: 400 } }), { status: 200 }),
      () => new Response('{not valid json', { status: 200 }),
      () => new Response(JSON.stringify({ choices: [{ message: {} }] }), { status: 200 }),
      () => {
        const abortError = new Error('Aborted');
        abortError.name = 'AbortError';
        throw abortError;
      },
    ];

    for (const makeResponse of nonRetryCases) {
      let fetchCalls = 0;
      const client = new OpenRouterClient({
        apiKeyProvider: () => 'sk-or-test',
        retryOptions: { wait },
        fetchImpl: async () => {
          fetchCalls += 1;
          return makeResponse();
        },
      });

      await assert.rejects(() => client.complete({
        model: 'openrouter/model',
        messages: [{ role: 'user', content: 'Hi' }],
        stage: SpendStage.Mind,
      }));
      assert.equal(fetchCalls, 1);
      assert.deepEqual(recordedDelays, []);
    }
  });

  it('flags length truncation, handles omitted or invalid cost safely, and records spend into SqliteStore', async () => {
    const store = new SqliteStore(':memory:');
    try {
      const campaign = store.createCampaign({ title: 'Spend Integration' });
      let callNumber = 0;

      const client = new OpenRouterClient({
        apiKeyProvider: () => 'sk-or-test',
        onSpend: (spendDto) => store.recordSpend(spendDto),
        fetchImpl: async () => {
          callNumber += 1;
          if (callNumber === 1) {
            return new Response(
              JSON.stringify({
                choices: [{ message: { content: 'Truncated text' }, finish_reason: 'length' }],
                usage: { prompt_tokens: 100, completion_tokens: 50 },
              }),
              { status: 200 },
            );
          }
          if (callNumber === 2) {
            return new Response(
              JSON.stringify({
                choices: [{ message: { content: '' }, finish_reason: 'stop' }],
                usage: { prompt_tokens: 20, completion_tokens: 0, cost: -5 },
              }),
              { status: 200 },
            );
          }
          return new Response(
            JSON.stringify({
              choices: [{ message: { content: 'Priced reply' }, finish_reason: 'stop' }],
              usage: { prompt_tokens: 30, completion_tokens: 10, cost: 0.015 },
            }),
            { status: 200 },
          );
        },
      });

      const first = await client.complete({
        model: 'openrouter/composer',
        messages: [{ role: 'user', content: 'Turn 1' }],
        stage: SpendStage.Composer,
        campaignId: campaign.id,
      });
      assert.equal(first.truncated, true);
      assert.equal(first.usage.costUsd, null);
      assert.equal(Number.isNaN(first.usage.costUsd), false);
      assert.equal(typeof first.spendId, 'string');

      const second = await client.complete({
        model: 'openrouter/scribe',
        messages: [{ role: 'user', content: 'Turn 2' }],
        stage: SpendStage.Scribe,
        campaignId: null,
      });
      assert.equal(second.text, '');
      assert.equal(second.truncated, false);
      assert.equal(second.usage.costUsd, null);

      const third = await client.complete({
        model: 'openrouter/director',
        messages: [{ role: 'user', content: 'Turn 3' }],
        stage: SpendStage.Director,
        campaignId: campaign.id,
      });
      assert.equal(third.usage.costUsd, 0.015);
      assert.equal(typeof third.spendId, 'string');

      const todayUtc = new Date().toISOString().slice(0, 10);
      const dailySummary = store.getDailySpend(todayUtc);
      assert.equal(dailySummary.callCount, 3);
      assert.equal(dailySummary.unpricedCount, 2);
      assert.ok(Math.abs(dailySummary.totalUsd - 0.015) < 1e-9);
    } finally {
      store.close();
    }
  });
});

describe('OpenRouterClient.stream', () => {
  it('parses single-byte-split multi-byte UTF-8 SSE frames, keepalive comments, CRLF, and [DONE]', async () => {
    const deltas = [];
    const spendCalls = [];
    let cancelledOnDone = false;

    const ssePayload = [
      ': OPENROUTER PROCESSING\r\n',
      '\r\n',
      'data: {"choices":[{"delta":{"role":"assistant"}}]}\r\n',
      '\r\n',
      'data:{"choices":[{"delta":{"content":"Café — 世界"}}]}\r\n',
      '\r\n',
      'data: {"choices":[{"delta":{"content":"!"}}]}\n\n',
      'data: {"choices":[{"delta":{},"finish_reason":"length"}],"usage":{"prompt_tokens":40,"completion_tokens":12}}\r\n',
      '\r\n',
      'data: [DONE]\r\n',
      'data: {"choices":[{"delta":{"content":"IGNORED_AFTER_DONE"}}]}\r\n',
    ].join('');

    const client = new OpenRouterClient({
      apiKeyProvider: () => 'sk-or-stream',
      onSpend: (dto) => {
        spendCalls.push(dto);
        return { id: 'spend-stream-1' };
      },
      fetchImpl: async () => createSingleByteSseResponse(ssePayload, {
        onCancel: () => {
          cancelledOnDone = true;
        },
      }),
    });

    const result = await client.stream({
      model: 'openrouter/composer',
      messages: [{ role: 'user', content: 'Describe tavern' }],
      stage: SpendStage.Composer,
      campaignId: 'camp-1',
      onDelta: (chunk) => {
        deltas.push(chunk);
      },
    });

    assert.equal(cancelledOnDone, true);
    assert.deepEqual(deltas, ['Café — 世界', '!']);
    assert.equal(result.text, 'Café — 世界!');
    assert.equal(result.finishReason, 'length');
    assert.equal(result.truncated, true);
    assert.equal(result.spendId, 'spend-stream-1');
    assert.deepEqual(result.usage, {
      promptTokens: 40,
      completionTokens: 12,
      cachedTokens: null,
      cacheWriteTokens: null,
      costUsd: null,
    });
    assert.equal(spendCalls.length, 1);
    assert.deepEqual(spendCalls[0], {
      campaignId: 'camp-1',
      turnId: null,
      stage: 'composer',
      model: 'openrouter/composer',
      promptChars: 15,
      promptTokens: 40,
      completionTokens: 12,
      costUsd: null,
    });
  });

  it('handles EOF without trailing newline or [DONE] and separate final usage frame', async () => {
    const ssePayload = [
      'data: {"choices":[{"delta":{"content":"Hello"}}]}\n\n',
      'data: {"choices":[{"delta":{},"finish_reason":"stop"}]}\n\n',
      'data: {"choices":[],"usage":{"prompt_tokens":9,"completion_tokens":1,"cost":0}}',
    ].join('');

    const client = new OpenRouterClient({
      apiKeyProvider: () => 'sk-or-stream',
      fetchImpl: async () => createSingleByteSseResponse(ssePayload),
    });

    const result = await client.stream({
      model: 'openrouter/composer',
      messages: [{ role: 'user', content: 'Say hello' }],
      stage: SpendStage.Composer,
    });

    assert.equal(result.text, 'Hello');
    assert.equal(result.finishReason, 'stop');
    assert.equal(result.truncated, false);
    assert.deepEqual(result.usage, {
      promptTokens: 9,
      completionTokens: 1,
      cachedTokens: null,
      cacheWriteTokens: null,
      costUsd: 0,
    });
  });

  it('retries before first byte on 503, network drop, and 200 application/json transient errors', async () => {
    const { wait, recordedDelays } = createRecordedWait();
    const retryNotices = [];
    let attemptCount = 0;

    const client = new OpenRouterClient({
      apiKeyProvider: () => 'sk-or-stream',
      retryOptions: { wait },
      fetchImpl: async () => {
        attemptCount += 1;
        if (attemptCount === 1) {
          return new Response('Service Unavailable', { status: 503 });
        }
        if (attemptCount === 2) {
          throw new TypeError('ECONNRESET');
        }
        if (attemptCount === 3) {
          return new Response(
            JSON.stringify({ error: { message: 'Provider returned error' } }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        return createSingleByteSseResponse(
          'data: {"choices":[{"delta":{"content":"Recovered"},"finish_reason":"stop"}]}\n\ndata: [DONE]\n\n',
        );
      },
    });

    const result = await client.stream({
      model: 'openrouter/composer',
      messages: [{ role: 'user', content: 'Retry stream' }],
      stage: SpendStage.Composer,
      onRetry: (info) => {
        retryNotices.push(info);
      },
    });

    assert.equal(attemptCount, 4);
    assert.deepEqual(recordedDelays, [2000, 5000, 10000]);
    assert.equal(retryNotices.length, 3);
    assert.equal(result.text, 'Recovered');
  });

  it('never retries HTTP 200 application/json quota errors or non-transient JSON errors during stream()', async () => {
    const { wait, recordedDelays } = createRecordedWait();
    let fetchCalls = 0;

    const client = new OpenRouterClient({
      apiKeyProvider: () => 'sk-or-stream',
      retryOptions: { wait },
      fetchImpl: async () => {
        fetchCalls += 1;
        return new Response(
          JSON.stringify({ error: { message: 'Provider returned error', metadata: { quota_error: true } } }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      },
    });

    await assert.rejects(
      () => client.stream({
        model: 'openrouter/composer',
        messages: [{ role: 'user', content: 'Test' }],
        stage: SpendStage.Composer,
      }),
      /Quota error/,
    );
    assert.equal(fetchCalls, 1);
    assert.deepEqual(recordedDelays, []);
  });

  it('never retries mid-stream SSE { error } frames (both at 0 deltas and after deltas) and cancels reader', async () => {
    const { wait, recordedDelays } = createRecordedWait();
    const spendCalls = [];

    for (const hasPriorDelta of [false, true]) {
      recordedDelays.length = 0;
      let fetchCalls = 0;
      let readerCancelled = false;
      const receivedDeltas = [];

      const frames = hasPriorDelta
        ? [
            'data: {"choices":[{"delta":{"content":"Partial "}}]}\n\n',
            'data: {"error":{"message":"Provider returned error","code":502}}\n\n',
            'data: {"choices":[{"delta":{"content":"IGNORED_AFTER_ERROR"}}]}\n\n',
          ]
        : [
            ': OPENROUTER PROCESSING\n\n',
            'data: {"error":{"message":"Provider returned error","code":502}}\n\n',
            'data: {"choices":[{"delta":{"content":"IGNORED_AFTER_ERROR"}}]}\n\n',
          ];

      const client = new OpenRouterClient({
        apiKeyProvider: () => 'sk-or-stream',
        retryOptions: { wait },
        onSpend: (dto) => {
          spendCalls.push(dto);
          return { id: 'should-not-happen' };
        },
        fetchImpl: async () => {
          fetchCalls += 1;
          return new Response(
            createChunkedStream(frames, {
              onCancel: () => {
                readerCancelled = true;
              },
            }),
            { status: 200, headers: { 'Content-Type': 'text/event-stream' } },
          );
        },
      });

      await assert.rejects(
        () => client.stream({
          model: 'openrouter/composer',
          messages: [{ role: 'user', content: 'Test mid-stream error' }],
          stage: SpendStage.Composer,
          onDelta: (chunk) => {
            receivedDeltas.push(chunk);
          },
        }),
        /Provider returned error/,
      );

      assert.equal(fetchCalls, 1);
      assert.equal(readerCancelled, true);
      assert.deepEqual(recordedDelays, []);
      assert.deepEqual(receivedDeltas, hasPriorDelta ? ['Partial '] : []);
    }

    assert.equal(spendCalls.length, 0);
  });

  it('never retries if stream drops after emitting at least one delta, and records spend only if usage arrived', async () => {
    const { wait, recordedDelays } = createRecordedWait();
    const spendCalls = [];
    let fetchCalls = 0;

    const clientWithoutUsage = new OpenRouterClient({
      apiKeyProvider: () => 'sk-or-stream',
      retryOptions: { wait },
      onSpend: (dto) => {
        spendCalls.push(dto);
        return { id: 'spend-none' };
      },
      fetchImpl: async () => {
        fetchCalls += 1;
        return new Response(
          createChunkedStream(
            ['data: {"choices":[{"delta":{"content":"First chunk"}}]}\n\n'],
            { failAfterIndex: 1 },
          ),
          { status: 200, headers: { 'Content-Type': 'text/event-stream' } },
        );
      },
    });

    await assert.rejects(
      () => clientWithoutUsage.stream({
        model: 'openrouter/composer',
        messages: [{ role: 'user', content: 'Drop mid stream' }],
        stage: SpendStage.Composer,
      }),
      /Stream connection dropped/,
    );
    assert.equal(fetchCalls, 1);
    assert.deepEqual(recordedDelays, []);
    assert.equal(spendCalls.length, 0);

    let fetchCallsWithUsage = 0;
    const clientWithUsageBeforeDrop = new OpenRouterClient({
      apiKeyProvider: () => 'sk-or-stream',
      retryOptions: { wait },
      onSpend: (dto) => {
        spendCalls.push(dto);
        return { id: 'spend-partial' };
      },
      fetchImpl: async () => {
        fetchCallsWithUsage += 1;
        return new Response(
          createChunkedStream(
            [
              'data: {"choices":[{"delta":{"content":"Chunk"}}],"usage":{"prompt_tokens":11,"completion_tokens":3,"cost":0.004}}\n\n',
            ],
            { failAfterIndex: 1 },
          ),
          { status: 200, headers: { 'Content-Type': 'text/event-stream' } },
        );
      },
    });

    await assert.rejects(
      () => clientWithUsageBeforeDrop.stream({
        model: 'openrouter/composer',
        messages: [{ role: 'user', content: 'Drop after usage' }],
        stage: SpendStage.Composer,
      }),
      /Stream connection dropped/,
    );
    assert.equal(fetchCallsWithUsage, 1);
    assert.equal(spendCalls.length, 1);
    assert.equal(spendCalls[0].costUsd, 0.004);
    assert.equal(spendCalls[0].promptChars, 'Drop after usage'.length);
  });

  it('reports promptChars as the summed message lengths for complete, stream, and stream failure after usage', async () => {
    const spendCalls = [];
    const messages = [
      { role: 'system', content: 'Rules: be brief.' },
      { role: 'user', content: 'Café — 世界' },
      { role: 'assistant', content: '' },
    ];
    const expectedChars = 'Rules: be brief.'.length + 'Café — 世界'.length;
    const { wait } = createRecordedWait();
    const clientOptions = {
      apiKeyProvider: () => 'sk-or-chars',
      retryOptions: { wait },
      onSpend: (dto) => {
        spendCalls.push(dto);
        return { id: `spend-${spendCalls.length}` };
      },
    };

    let completeAttempts = 0;
    const completeClient = new OpenRouterClient({
      ...clientOptions,
      fetchImpl: async () => {
        completeAttempts += 1;
        if (completeAttempts === 1) {
          return new Response(JSON.stringify({ error: { message: 'Temporary 503' } }), {
            status: 503,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        return new Response(
          JSON.stringify({
            choices: [{ message: { content: 'Done' }, finish_reason: 'stop' }],
            usage: { prompt_tokens: 9, completion_tokens: 1 },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      },
    });
    await completeClient.complete({ model: 'm/a', messages, stage: SpendStage.Director });
    assert.equal(spendCalls.length, 1);
    assert.equal(spendCalls[0].promptChars, expectedChars);

    const streamClient = new OpenRouterClient({
      ...clientOptions,
      fetchImpl: async () => new Response(
        createChunkedStream([
          'data: {"choices":[{"delta":{"content":"Hi"}}]}\n\n',
          'data: {"choices":[],"usage":{"prompt_tokens":9,"completion_tokens":1}}\n\n',
          'data: [DONE]\n\n',
        ]),
        { status: 200, headers: { 'Content-Type': 'text/event-stream' } },
      ),
    });
    await streamClient.stream({ model: 'm/a', messages, stage: SpendStage.Mind });
    assert.equal(spendCalls.length, 2);
    assert.equal(spendCalls[1].promptChars, expectedChars);

    const failingClient = new OpenRouterClient({
      ...clientOptions,
      fetchImpl: async () => new Response(
        createChunkedStream(
          ['data: {"choices":[{"delta":{"content":"Chunk"}}],"usage":{"prompt_tokens":9,"completion_tokens":1}}\n\n'],
          { failAfterIndex: 1 },
        ),
        { status: 200, headers: { 'Content-Type': 'text/event-stream' } },
      ),
    });
    await assert.rejects(
      () => failingClient.stream({ model: 'm/a', messages, stage: SpendStage.Mind }),
      /Stream connection dropped/,
    );
    assert.equal(spendCalls.length, 3);
    assert.equal(spendCalls[2].promptChars, expectedChars);
  });

  it('aborts cleanly on pre-aborted signal or mid-stream abort without recording unreceived spend', async () => {
    const controller = new AbortController();
    const spendCalls = [];
    let fetchCalls = 0;

    const client = new OpenRouterClient({
      apiKeyProvider: () => 'sk-or-stream',
      onSpend: (dto) => {
        spendCalls.push(dto);
        return { id: 'unexpected' };
      },
      fetchImpl: async () => {
        fetchCalls += 1;
        return new Response(
          createChunkedStream(['data: {"choices":[{"delta":{"content":"One"}}]}\n\n']),
          { status: 200, headers: { 'Content-Type': 'text/event-stream' } },
        );
      },
    });

    controller.abort();
    await assert.rejects(
      () => client.stream({
        model: 'openrouter/composer',
        messages: [{ role: 'user', content: 'Aborted' }],
        stage: SpendStage.Composer,
        signal: controller.signal,
      }),
      (error) => error.name === 'AbortError',
    );
    assert.equal(fetchCalls, 0);
    assert.equal(spendCalls.length, 0);

    const midController = new AbortController();
    await assert.rejects(
      () => client.stream({
        model: 'openrouter/composer',
        messages: [{ role: 'user', content: 'Abort mid delta' }],
        stage: SpendStage.Composer,
        signal: midController.signal,
        onDelta: () => {
          midController.abort();
        },
      }),
      (error) => error.name === 'AbortError',
    );
    assert.equal(fetchCalls, 1);
    assert.equal(spendCalls.length, 0);
  });
});

describe('OpenRouterClient and RetryPolicy adversarial regressions', () => {
  it('blocks non-retryable 4xx error codes on HTTP 200 even with transient message and handles choice.error', async () => {
    for (const statusCode of [400, 401, 403, 404, 422, '401']) {
      const result = RetryPolicy.classifyFailure({
        status: 200,
        bodyText: JSON.stringify({ error: { message: 'Provider returned error', code: statusCode } }),
      });
      assert.equal(result.retryable, false);
    }

    assert.equal(
      RetryPolicy.classifyFailure({
        status: 200,
        bodyText: JSON.stringify({ error: { message: 'Provider returned error', code: 429 } }),
      }).retryable,
      true,
    );

    assert.equal(
      RetryPolicy.classifyFailure({
        status: 200,
        bodyText: JSON.stringify({ choices: [{ error: { message: 'Provider returned error', code: 502 } }] }),
      }).retryable,
      true,
    );

    assert.equal(
      RetryPolicy.classifyFailure({
        status: 200,
        bodyText: JSON.stringify({ choices: [{ error: { message: 'Provider returned error', code: 401 } }] }),
      }).retryable,
      false,
    );

    const { wait, recordedDelays } = createRecordedWait();
    let fetchCalls = 0;
    const client = new OpenRouterClient({
      apiKeyProvider: () => 'sk-or-test',
      retryOptions: { wait },
      fetchImpl: async () => {
        fetchCalls += 1;
        return new Response(
          JSON.stringify({ error: { message: 'Provider returned error', code: 401 } }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      },
    });

    await assert.rejects(
      () => client.complete({
        model: 'openrouter/model',
        messages: [{ role: 'user', content: 'Hi' }],
        stage: SpendStage.Director,
      }),
      /HTTP 401: Provider returned error/,
    );
    assert.equal(fetchCalls, 1);
    assert.deepEqual(recordedDelays, []);
  });

  it('sanitizes malformed status, bodyText, and bytesEmitted on caught errors in RetryPolicy.runWithRetry', async () => {
    const { wait, recordedDelays } = createRecordedWait();
    let attempts = 0;

    const result = await RetryPolicy.runWithRetry(
      async () => {
        attempts += 1;
        if (attempts === 1) {
          const messyError = new TypeError('Temporary network fault');
          messyError.status = 'ECONNRESET';
          messyError.bytesEmitted = -5;
          messyError.bodyText = 12345;
          throw messyError;
        }
        return 'recovered';
      },
      { wait, delaysMs: [2000] },
    );

    assert.equal(result, 'recovered');
    assert.equal(attempts, 2);
    assert.deepEqual(recordedDelays, [2000]);
  });

  it('rejects control or non-ByteString characters in headers and validates responseFormat and onDelta before apiKeyProvider', async () => {
    assert.throws(() => new OpenRouterClient({ apiKeyProvider: () => 'sk-or-ok', appTitle: 'Worlds\tApp' }), RangeError);
    assert.throws(() => new OpenRouterClient({ apiKeyProvider: () => 'sk-or-ok', appTitle: 'Worlds\x7fApp' }), RangeError);
    assert.throws(() => new OpenRouterClient({ apiKeyProvider: () => 'sk-or-ok', appTitle: 'Worlds\u2014App' }), RangeError);
    assert.throws(() => new OpenRouterClient({ apiKeyProvider: () => 'sk-or-ok', appReferer: 'http://127.0.0.1\u2014' }), RangeError);

    const validHeaderClient = new OpenRouterClient({
      apiKeyProvider: () => 'sk-or-ok',
      appTitle: 'Worlds App',
      fetchImpl: async () => new Response('{}'),
    });
    assert.ok(validHeaderClient instanceof OpenRouterClient);

    let keyCalls = 0;
    let activeKey = 'sk-or-ok';
    const client = new OpenRouterClient({
      apiKeyProvider: () => {
        keyCalls += 1;
        return activeKey;
      },
      fetchImpl: async () => new Response('{}'),
    });

    await assert.rejects(
      () => client.complete({
        model: 'openrouter/model',
        messages: [{ role: 'user', content: 'Hi' }],
        stage: SpendStage.Director,
        responseFormat: 'invalid-format',
      }),
      TypeError,
    );
    await assert.rejects(
      () => client.stream({
        model: 'openrouter/model',
        messages: [{ role: 'user', content: 'Hi' }],
        stage: SpendStage.Composer,
        onDelta: 'invalid-callback',
      }),
      TypeError,
    );
    assert.equal(keyCalls, 0);

    for (const badKey of ['sk-or bad', ' sk-or ', 'sk-or\tbad', 'sk-or\x7fbad', 'sk-or\u2014bad']) {
      activeKey = badKey;
      await assert.rejects(
        () => client.complete({
          model: 'openrouter/model',
          messages: [{ role: 'user', content: 'Hi' }],
          stage: SpendStage.Mind,
        }),
        (error) => error instanceof RangeError && !error.message.includes('sk-or'),
      );
    }
  });

  it('supports choice.error retries, array message.content parts, refusal fallback, and -0 usage normalization in complete()', async () => {
    const { wait, recordedDelays } = createRecordedWait();
    let callCount = 0;

    const client = new OpenRouterClient({
      apiKeyProvider: () => 'sk-or-complete',
      retryOptions: { wait },
      fetchImpl: async () => {
        callCount += 1;
        if (callCount === 1) {
          return new Response(
            JSON.stringify({ choices: [{ error: { message: 'Provider returned error', code: 502 } }] }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        if (callCount === 2) {
          return new Response(
            JSON.stringify({
              choices: [{
                message: {
                  content: [
                    'Alpha ',
                    { type: 'text', text: 'Beta ' },
                    { type: 'output_text', text: 'Gamma' },
                    { type: 'image_url', image_url: { url: 'https://example.invalid/x.png' } },
                    { text: ' Delta' },
                  ],
                },
                finish_reason: 'stop',
              }],
              usage: { prompt_tokens: -0, completion_tokens: -0, cost: -0 },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        return new Response(
          JSON.stringify({
            choices: [{
              message: {
                content: null,
                refusal: 'Cannot comply',
              },
              finish_reason: 'stop',
            }],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      },
    });

    const partsResult = await client.complete({
      model: 'openrouter/model',
      messages: [{ role: 'user', content: 'Test parts' }],
      stage: SpendStage.Mind,
    });
    assert.equal(partsResult.text, 'Alpha Beta Gamma Delta');
    assert.deepEqual(recordedDelays, [2000]);
    assert.equal(Object.is(partsResult.usage.promptTokens, 0), true);
    assert.equal(Object.is(partsResult.usage.completionTokens, 0), true);
    assert.equal(Object.is(partsResult.usage.costUsd, 0), true);

    const refusalResult = await client.complete({
      model: 'openrouter/model',
      messages: [{ role: 'user', content: 'Test refusal' }],
      stage: SpendStage.Mind,
    });
    const expectedRefusal = Object.freeze({
      EmptyText: '',
      RefusalText: 'Cannot comply',
      FinishReason: 'stop',
    });
    assert.equal(refusalResult.text, expectedRefusal.EmptyText);
    assert.equal(refusalResult.refused, true);
    assert.equal(refusalResult.refusal, expectedRefusal.RefusalText);
    assert.equal(refusalResult.finishReason, expectedRefusal.FinishReason);
  });

  it('redacts API key from fetch, response.text, reader.read, DOMException, and retry notify reasons', async () => {
    const secretKey = 'sk-or-deep-secret-4242';
    const { wait } = createRecordedWait();
    const notifyReasons = [];
    let attemptIndex = 0;

    const client = new OpenRouterClient({
      apiKeyProvider: () => secretKey,
      retryOptions: {
        wait,
        notify: (info) => {
          notifyReasons.push(info.reason);
        },
      },
      fetchImpl: async () => {
        attemptIndex += 1;
        if (attemptIndex === 1) {
          throw new TypeError(`Network error carrying ${secretKey}`);
        }
        if (attemptIndex === 2) {
          return {
            ok: true,
            status: 200,
            headers: new Headers({ 'Content-Type': 'application/json' }),
            text: async () => {
              throw new TypeError(`Body read error carrying ${secretKey}`);
            },
          };
        }
        throw new DOMException(`Aborted carrying ${secretKey}`, 'AbortError');
      },
    });

    await assert.rejects(
      () => client.complete({
        model: 'openrouter/model',
        messages: [{ role: 'user', content: 'Secret check' }],
        stage: SpendStage.Director,
      }),
      (error) => {
        assert.equal(error.name, 'AbortError');
        assert.equal(error.message.includes(secretKey), false);
        assert.equal(error.message.includes('[REDACTED]'), true);
        assert.equal((error.stack ?? '').includes(secretKey), false);
        return true;
      },
    );

    assert.equal(notifyReasons.length, 2);
    for (const reasonText of notifyReasons) {
      assert.equal(reasonText.includes(secretKey), false);
      assert.equal(reasonText.includes('[REDACTED]'), true);
    }

    const streamClient = new OpenRouterClient({
      apiKeyProvider: () => secretKey,
      retryOptions: { wait, delaysMs: [] },
      fetchImpl: async () => new Response(
        createChunkedStream([], {
          failAfterIndex: 0,
          errorToThrow: new TypeError(`Stream read failed with ${secretKey}`),
        }),
        { status: 200, headers: { 'Content-Type': 'text/event-stream' } },
      ),
    });

    await assert.rejects(
      () => streamClient.stream({
        model: 'openrouter/composer',
        messages: [{ role: 'user', content: 'Stream leak check' }],
        stage: SpendStage.Composer,
      }),
      (error) => {
        assert.equal(error.message.includes(secretKey), false);
        assert.equal(error.message.includes('[REDACTED]'), true);
        assert.equal((error.stack ?? '').includes(secretKey), false);
        return true;
      },
    );
  });

  it('handles non-SSE text/plain JSON errors, HTML responses, and comment-only EOF streams in stream()', async () => {
    const { wait, recordedDelays } = createRecordedWait();
    const spendCalls = [];
    let attemptCount = 0;

    const recoveringClient = new OpenRouterClient({
      apiKeyProvider: () => 'sk-or-stream',
      retryOptions: { wait },
      onSpend: (dto) => {
        spendCalls.push(dto);
        return { id: 'spend-ok' };
      },
      fetchImpl: async () => {
        attemptCount += 1;
        if (attemptCount === 1) {
          return new Response(
            JSON.stringify({ error: { message: 'Provider returned error', code: 502 } }),
            { status: 200, headers: { 'Content-Type': 'text/plain' } },
          );
        }
        if (attemptCount === 2) {
          return new Response(
            ': OPENROUTER PROCESSING\n\n: keepalive\n\n',
            { status: 200, headers: { 'Content-Type': 'text/event-stream' } },
          );
        }
        return new Response(
          'data: {"choices":[{"delta":{"content":"Recovered SSE"},"finish_reason":"stop"}]}\n\ndata: [DONE]\n\n',
          { status: 200 },
        );
      },
    });

    const recovered = await recoveringClient.stream({
      model: 'openrouter/composer',
      messages: [{ role: 'user', content: 'Test recovery' }],
      stage: SpendStage.Composer,
    });
    assert.equal(recovered.text, 'Recovered SSE');
    assert.deepEqual(recordedDelays, [2000, 5000]);
    assert.equal(spendCalls.length, 1);

    const htmlSecret = 'sk-or-html-secret';
    let htmlFetches = 0;
    const htmlClient = new OpenRouterClient({
      apiKeyProvider: () => htmlSecret,
      retryOptions: { wait },
      onSpend: (dto) => {
        spendCalls.push(dto);
        return { id: 'never' };
      },
      fetchImpl: async () => {
        htmlFetches += 1;
        return new Response(
          `<html><body>Gateway page ${htmlSecret}</body></html>`,
          { status: 200, headers: { 'Content-Type': 'text/html' } },
        );
      },
    });

    await assert.rejects(
      () => htmlClient.stream({
        model: 'openrouter/composer',
        messages: [{ role: 'user', content: 'HTML error' }],
        stage: SpendStage.Composer,
      }),
      (error) => {
        assert.match(error.message, /non-SSE response/);
        assert.equal(error.message.includes(htmlSecret), false);
        assert.equal(error.message.includes('[REDACTED]'), true);
        return true;
      },
    );
    assert.equal(htmlFetches, 1);

    let emptyAttempts = 0;
    const emptyCommentsClient = new OpenRouterClient({
      apiKeyProvider: () => 'sk-or-stream',
      retryOptions: { wait, delaysMs: [2000] },
      onSpend: (dto) => {
        spendCalls.push(dto);
        return { id: 'never' };
      },
      fetchImpl: async () => {
        emptyAttempts += 1;
        return new Response(
          ': OPENROUTER PROCESSING\n\n',
          { status: 200, headers: { 'Content-Type': 'text/event-stream' } },
        );
      },
    });

    await assert.rejects(
      () => emptyCommentsClient.stream({
        model: 'openrouter/composer',
        messages: [{ role: 'user', content: 'Empty keepalive' }],
        stage: SpendStage.Composer,
      }),
      /ended before any data frame/,
    );
    assert.equal(emptyAttempts, 2);
    assert.equal(spendCalls.length, 1);
  });

  it('stops immediately on abort inside multi-event chunks and cancels reader even when aborted', async () => {
    const controller = new AbortController();
    const spendCalls = [];
    const receivedDeltas = [];
    let readerCancelled = false;

    const multiEventChunk = [
      'data: {"choices":[{"delta":{"content":"First"}}]}\n\n',
      'data: {"choices":[{"delta":{"content":"Second"}}],"usage":{"prompt_tokens":10,"completion_tokens":5,"cost":0.02}}\n\n',
      'data: [DONE]\n\n',
    ].join('');

    const client = new OpenRouterClient({
      apiKeyProvider: () => 'sk-or-stream',
      onSpend: (dto) => {
        spendCalls.push(dto);
        return { id: 'never' };
      },
      fetchImpl: async () => new Response(
        createChunkedStream([multiEventChunk], {
          closeAtEnd: false,
          onCancel: () => {
            readerCancelled = true;
          },
        }),
        { status: 200, headers: { 'Content-Type': 'text/event-stream' } },
      ),
    });

    await assert.rejects(
      () => client.stream({
        model: 'openrouter/composer',
        messages: [{ role: 'user', content: 'Multi-event abort' }],
        stage: SpendStage.Composer,
        signal: controller.signal,
        onDelta: (delta) => {
          receivedDeltas.push(delta);
          controller.abort();
        },
      }),
      (error) => error.name === 'AbortError',
    );

    assert.deepEqual(receivedDeltas, ['First']);
    assert.equal(readerCancelled, true);
    assert.equal(spendCalls.length, 0);
  });

  it('shields primary error when reader.cancel() rejects and treats choice.error in stream() as non-retryable', async () => {
    const { wait, recordedDelays } = createRecordedWait();

    /**
     * @param {Array<string>} chunks
     * @returns {ReadableStream<Uint8Array>}
     */
    function createRejectingCancelStream(chunks) {
      const encoder = new TextEncoder();
      let chunkIndex = 0;
      return new ReadableStream({
        /**
         * @param {ReadableStreamDefaultController<Uint8Array>} controller
         * @returns {void}
         */
        pull(controller) {
          if (chunkIndex >= chunks.length) {
            return;
          }
          controller.enqueue(encoder.encode(chunks[chunkIndex]));
          chunkIndex += 1;
        },

        /**
         * @returns {Promise<void>}
         */
        async cancel() {
          throw new Error('Cancel rejected during teardown');
        },
      });
    }

    let choiceErrorFetches = 0;
    const choiceErrorClient = new OpenRouterClient({
      apiKeyProvider: () => 'sk-or-stream',
      retryOptions: { wait },
      fetchImpl: async () => {
        choiceErrorFetches += 1;
        return new Response(
          createRejectingCancelStream([
            'data: {"choices":[{"error":{"message":"Choice stream fault","code":502}}]}\n\n',
            'data: [DONE]\n\n',
          ]),
          { status: 200, headers: { 'Content-Type': 'text/event-stream' } },
        );
      },
    });

    await assert.rejects(
      () => choiceErrorClient.stream({
        model: 'openrouter/composer',
        messages: [{ role: 'user', content: 'Choice error' }],
        stage: SpendStage.Composer,
      }),
      /Choice stream fault/,
    );
    assert.equal(choiceErrorFetches, 1);
    assert.deepEqual(recordedDelays, []);

    const deltaErrorClient = new OpenRouterClient({
      apiKeyProvider: () => 'sk-or-stream',
      retryOptions: { wait },
      fetchImpl: async () => new Response(
        createRejectingCancelStream([
          'data: {"choices":[{"delta":{"content":"One"}}]}\n\n',
          'data: [DONE]\n\n',
        ]),
        { status: 200, headers: { 'Content-Type': 'text/event-stream' } },
      ),
    });

    await assert.rejects(
      () => deltaErrorClient.stream({
        model: 'openrouter/composer',
        messages: [{ role: 'user', content: 'Callback boom' }],
        stage: SpendStage.Composer,
        onDelta: () => {
          throw new Error('Callback boom');
        },
      }),
      /Callback boom/,
    );

    const doneCancelClient = new OpenRouterClient({
      apiKeyProvider: () => 'sk-or-stream',
      fetchImpl: async () => new Response(
        createRejectingCancelStream([
          'data: {"choices":[{"delta":{"content":"Clean"},"finish_reason":"stop"}]}\n\n',
          'data: [DONE]\n\n',
        ]),
        { status: 200, headers: { 'Content-Type': 'text/event-stream' } },
      ),
    });

    const doneResult = await doneCancelClient.stream({
      model: 'openrouter/composer',
      messages: [{ role: 'user', content: 'Done cancel fail' }],
      stage: SpendStage.Composer,
    });
    assert.equal(doneResult.text, 'Clean');
  });

  it('supports standalone CR, split CR+LF across chunks, and multi-line data events preserving extra spaces', async () => {
    const splitChunks = [
      'data: {"choices":[{"delta":\r',
      '\n',
      'data: {"content":"  spaced"}}]}\r',
      '\rdata: {"choices":[{"delta":{},"finish_reason":"stop"}]}\r\r',
      'data: [DONE]\r',
    ];

    const client = new OpenRouterClient({
      apiKeyProvider: () => 'sk-or-stream',
      fetchImpl: async () => new Response(
        createChunkedStream(splitChunks),
        { status: 200, headers: { 'Content-Type': 'text/event-stream' } },
      ),
    });

    const result = await client.stream({
      model: 'openrouter/composer',
      messages: [{ role: 'user', content: 'Line endings' }],
      stage: SpendStage.Composer,
    });

    assert.equal(result.text, '  spaced');
    assert.equal(result.finishReason, 'stop');
  });

  it('redacts nested and cyclic error.cause chains without mutating original objects', async () => {
    const secretKey = 'sk-or-cause-secret-7777';
    const { wait } = createRecordedWait();

    const deepCause = new Error(`Authorization: Bearer ${secretKey}`);
    const middleCause = new Error('Middle failure', { cause: deepCause });
    const outerError = new TypeError('fetch failed', { cause: middleCause });
    deepCause.cause = outerError;
    outerError.retryable = false;

    const client = new OpenRouterClient({
      apiKeyProvider: () => secretKey,
      retryOptions: { wait },
      fetchImpl: async () => {
        throw outerError;
      },
    });

    await assert.rejects(
      () => client.complete({
        model: 'openrouter/model',
        messages: [{ role: 'user', content: 'Cyclic cause check' }],
        stage: SpendStage.Director,
      }),
      (sanitizedError) => {
        assert.equal(sanitizedError.name, 'TypeError');
        assert.equal(sanitizedError.message, 'fetch failed');
        assert.notEqual(sanitizedError, outerError);
        assert.equal(sanitizedError.cause.message, 'Middle failure');
        assert.equal(sanitizedError.cause.cause.message, 'Authorization: Bearer [REDACTED]');
        assert.equal((sanitizedError.cause.cause.stack ?? '').includes(secretKey), false);
        assert.equal(sanitizedError.cause.cause.cause, sanitizedError);
        assert.equal(deepCause.message, `Authorization: Bearer ${secretKey}`);
        return true;
      },
    );

    const cleanInner = new Error('Clean inner');
    const cleanOuter = new TypeError('Clean outer', { cause: cleanInner });
    cleanInner.cause = cleanOuter;
    cleanOuter.retryable = false;

    const cleanClient = new OpenRouterClient({
      apiKeyProvider: () => secretKey,
      retryOptions: { wait },
      fetchImpl: async () => {
        throw cleanOuter;
      },
    });

    await assert.rejects(
      () => cleanClient.complete({
        model: 'openrouter/model',
        messages: [{ role: 'user', content: 'Clean cycle check' }],
        stage: SpendStage.Director,
      }),
      (returnedError) => returnedError === cleanOuter,
    );
  });

  it('redacts AggregateError.errors and nested string causes cleanly', async () => {
    const secretKey = 'sk-or-aggregate-secret-8888';
    const { wait } = createRecordedWait();

    const nestedError = new Error(`Bearer ${secretKey}`);
    const aggregate = new AggregateError(
      [nestedError, `Nested string ${secretKey}`],
      `outer ${secretKey}`,
      { cause: `String cause ${secretKey}` },
    );
    aggregate.retryable = false;

    const client = new OpenRouterClient({
      apiKeyProvider: () => secretKey,
      retryOptions: { wait },
      fetchImpl: async () => {
        throw aggregate;
      },
    });

    await assert.rejects(
      () => client.stream({
        model: 'openrouter/composer',
        messages: [{ role: 'user', content: 'Aggregate check' }],
        stage: SpendStage.Composer,
      }),
      (sanitizedError) => {
        assert.equal(sanitizedError instanceof AggregateError, true);
        assert.equal(sanitizedError.message, 'outer [REDACTED]');
        assert.equal((sanitizedError.stack ?? '').includes(secretKey), false);
        assert.equal(sanitizedError.cause, 'String cause [REDACTED]');
        assert.equal(sanitizedError.errors[0].message, 'Bearer [REDACTED]');
        assert.equal((sanitizedError.errors[0].stack ?? '').includes(secretKey), false);
        assert.equal(sanitizedError.errors[1], 'Nested string [REDACTED]');
        return true;
      },
    );
  });

  it('redacts read-only reason and bodyText properties without throwing read-only assignment TypeError', async () => {
    const secretKey = 'sk-or-readonly-secret-9999';
    const { wait } = createRecordedWait();

    const readonlyError = new Error('Clean top message');
    readonlyError.retryable = false;
    Object.defineProperty(readonlyError, 'reason', {
      value: `Reason leaked ${secretKey}`,
      writable: false,
      enumerable: true,
    });
    Object.defineProperty(readonlyError, 'bodyText', {
      value: `Body leaked ${secretKey}`,
      writable: false,
      enumerable: true,
    });

    const client = new OpenRouterClient({
      apiKeyProvider: () => secretKey,
      retryOptions: { wait },
      fetchImpl: async () => {
        throw readonlyError;
      },
    });

    await assert.rejects(
      () => client.complete({
        model: 'openrouter/model',
        messages: [{ role: 'user', content: 'Readonly descriptor check' }],
        stage: SpendStage.Mind,
      }),
      (sanitizedError) => {
        assert.equal(sanitizedError.message, 'Clean top message');
        assert.equal(sanitizedError.reason, 'Reason leaked [REDACTED]');
        assert.equal(sanitizedError.bodyText, 'Body leaked [REDACTED]');
        assert.equal(readonlyError.reason, `Reason leaked ${secretKey}`);
        assert.equal(readonlyError.bodyText, `Body leaked ${secretKey}`);
        return true;
      },
    );
  });

  it('redacts plain-object cause carrying reason or bodyText secrets', async () => {
    const secretKey = 'sk-or-plain-cause-1010';
    const { wait } = createRecordedWait();

    const reasonCauseError = new Error('Outer reason check', {
      cause: { reason: `Bearer ${secretKey}` },
    });
    reasonCauseError.retryable = false;

    const bodyCauseError = new Error('Outer bodyText check', {
      cause: { bodyText: `Bearer ${secretKey}` },
    });
    bodyCauseError.retryable = false;

    let throwIndex = 0;
    const client = new OpenRouterClient({
      apiKeyProvider: () => secretKey,
      retryOptions: { wait },
      fetchImpl: async () => {
        throwIndex += 1;
        if (throwIndex === 1) {
          throw reasonCauseError;
        }
        throw bodyCauseError;
      },
    });

    await assert.rejects(
      () => client.complete({
        model: 'openrouter/model',
        messages: [{ role: 'user', content: 'Plain cause reason' }],
        stage: SpendStage.Mind,
      }),
      (sanitizedError) => {
        assert.equal(sanitizedError.cause.reason, 'Bearer [REDACTED]');
        return true;
      },
    );

    await assert.rejects(
      () => client.complete({
        model: 'openrouter/model',
        messages: [{ role: 'user', content: 'Plain cause bodyText' }],
        stage: SpendStage.Mind,
      }),
      (sanitizedError) => {
        assert.equal(sanitizedError.cause.bodyText, 'Bearer [REDACTED]');
        return true;
      },
    );
  });
});

const replyLogTempDirs = [];

after(() => {
  for (const tempDir of replyLogTempDirs) {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

/**
 * @returns {{logDir: string, replyLog: ReplyLog}}
 * @throws {Error}
 */
function createReplyLogFixture() {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), REQUEST_LOG_SUITE.TempPrefix));
  replyLogTempDirs.push(tempDir);
  const logDir = path.join(tempDir, REQUEST_LOG_SUITE.NestedDirName, REQUEST_LOG_SUITE.ReplyLogsDirName);
  return { logDir, replyLog: new ReplyLog({ logDir }) };
}

/**
 * @param {string} logDir
 * @param {string | null} [fileName]
 * @returns {Record<string, unknown>[]}
 * @throws {Error}
 */
function readJsonlRecords(logDir, fileName = null) {
  const resolvedName = fileName ?? fs.readdirSync(logDir).find((entry) => entry.endsWith(ReplyLog.Settings.FileExtension));
  assert.ok(resolvedName);
  const content = fs.readFileSync(path.join(logDir, resolvedName), REQUEST_LOG_SUITE.Encoding).trimEnd();
  return content.split(ReplyLog.Settings.Newline).map((lineText) => JSON.parse(lineText));
}

/**
 * @param {string} logDir
 * @param {string | null} [fileName]
 * @returns {Record<string, unknown>}
 * @throws {Error}
 */
function readSingleRecord(logDir, fileName = null) {
  const records = readJsonlRecords(logDir, fileName);
  assert.equal(records.length, REQUEST_LOG_SUITE.FirstAttempt);
  return records[REQUEST_LOG_SUITE.ZeroIndex];
}

/**
 * @param {string} content
 * @param {number | null} [costUsd]
 * @returns {Response}
 */
function createCompletionResponse(content, costUsd = null) {
  return new Response(
    JSON.stringify({
      choices: [{ message: { content }, finish_reason: REQUEST_LOG_SUITE.FinishStop }],
      usage: {
        prompt_tokens: REQUEST_LOG_SUITE.PromptTokens15,
        completion_tokens: REQUEST_LOG_SUITE.CompletionTokens7,
        ...(costUsd === null ? {} : { cost: costUsd }),
      },
    }),
    {
      status: REQUEST_LOG_SUITE.StatusOk,
      headers: { [REQUEST_LOG_SUITE.ContentTypeHeader]: REQUEST_LOG_SUITE.JsonContentType },
    },
  );
}

const REQUEST_LOG_SUITE = Object.freeze({
  TempPrefix: 'worlds-reply-log-test-',
  NestedDirName: 'nested',
  ReplyLogsDirName: 'reply-logs',
  ContentTypeHeader: 'Content-Type',
  JsonContentType: 'application/json',
  StringType: 'string',
  NumberType: 'number',
  AbortErrorName: 'AbortError',
  ApiKey: 'sk-or-request-log-key',
  TestApiKey: 'sk-or-test-key',
  SecretApiKey: 'sk-or-secret-key',
  CustomApiKey: 'my-custom-provider-key-987654',
  CustomEchoReply: 'Echoed key: my-custom-provider-key-987654',
  CustomExpectedRedactedReply: 'Echoed key: [REDACTED]',
  CustomStreamEchoPayload: 'data: {"choices":[{"delta":{"content":"Echoed key: my-custom-provider-key-987654"},"finish_reason":"stop"}]}\n\ndata: [DONE]\n\n',
  Model: 'openrouter/model',
  ComposerModel: 'openrouter/composer',
  CampaignId: 'camp-request-log',
  CampaignThreeId: 'camp-3',
  CampaignNineId: 'camp-9',
  CampaignTitle: 'Moonlit Keep',
  RunId: 'run-openrouter-1',
  TurnSeqFour: 4,
  CharacterName: 'Mirra',
  Reply: 'Logged reply',
  VerbatimReply: '  \n  not json {"a": \n\t trailing  \n\n',
  SecondTryReply: 'Second try reply',
  PlainReply: 'Plain',
  PromptText: 'Secret prompt text',
  FinishStop: 'stop',
  CostUsd: 0.0042,
  StreamCostUsd: 0.0015,
  PromptTokens15: 15,
  CompletionTokens7: 7,
  PromptTokens4: 4,
  CompletionTokens2: 2,
  Temperature: 0.65,
  MinP: 0.08,
  FrequencyPenalty: 0.25,
  PresencePenalty: -0.15,
  MaxTokens: 900,
  ZeroIndex: 0,
  OneIndex: 1,
  EmptyString: '',
  WhitespaceOnly: '   ',
  FourMessages: Object.freeze([
    Object.freeze({ role: 'system', content: 'System rules' }),
    Object.freeze({ role: 'user', content: 'First ask' }),
    Object.freeze({ role: 'assistant', content: 'First answer' }),
    Object.freeze({ role: 'user', content: 'Second ask' }),
  ]),
  EdgeMessages: Object.freeze([
    Object.freeze({ role: ' user ', content: 'Ends with newline\n' }),
    Object.freeze({ role: 'assistant', content: '' }),
    Object.freeze({ role: 'user', content: 'Last' }),
  ]),
  ExpectedEdgeMessages: Object.freeze([
    Object.freeze({ role: 'user', content: 'Ends with newline\n' }),
    Object.freeze({ role: 'assistant', content: '' }),
    Object.freeze({ role: 'user', content: 'Last' }),
  ]),
  SingleMessages: Object.freeze([Object.freeze({ role: 'user', content: 'Hi' })]),
  KeyMessages: Object.freeze([Object.freeze({ role: 'user', content: 'key sk-or-request-log-key here' })]),
  ExpectedRedactedKeyMessages: Object.freeze([Object.freeze({ role: 'user', content: 'key [REDACTED] here' })]),
  StreamPayload: [
    'data: {"choices":[{"delta":{"content":" Hello"}}]}\n\n',
    'data: {"choices":[{"delta":{"content":" world \\n"},"finish_reason":"stop"}],"usage":{"prompt_tokens":4,"completion_tokens":2,"cost":0.0015}}\n\n',
    'data: [DONE]\n\n',
  ].join(''),
  StreamedText: ' Hello world \n',
  MidStreamPayload: [
    'data: {"choices":[{"delta":{"content":"Half a sent"}}]}\n\n',
    'data: {"error":{"message":"Provider cut the stream","code":502}}\n\n',
  ].join(''),
  AbortedStreamPayload: [
    'data: {"choices":[{"delta":{"content":"Before abort"}}]}\n\n',
    'data: {"choices":[{"delta":{"content":" never seen"}}]}\n\n',
  ].join(''),
  NetworkDropChunk: 'data: {"choices":[{"delta":{"content":"Partial"}}]}\n\n',
  PartialMidStreamText: 'Half a sent',
  PartialAbortedText: 'Before abort',
  PartialNetworkText: 'Partial',
  MidStreamErrorText: 'Provider cut the stream',
  MidStreamPattern: /Provider cut the stream/,
  BadRequestBody: '{"error":{"message":"Bad request details","code":400}}',
  NoCreditsBody: '{"error":{"message":"No credits"}}',
  UpstreamDownBody: '<html>upstream down</html>',
  NonJsonBody: 'plain words, no json',
  SecretEchoBody: 'echo sk-or-secret-key here',
  EventStreamHeaders: Object.freeze({ 'Content-Type': 'text/event-stream' }),
  StatusOk: 200,
  StatusBadRequest: 400,
  StatusNoCredits: 402,
  StatusUnavailable: 503,
  Http200Status: 'http 200',
  Http400Status: 'http 400',
  Http402Status: 'http 402',
  Http503Status: 'http 503',
  FirstAttempt: 1,
  SecondAttempt: 2,
  RetriedRecordCount: 2,
  BadLogRequests: Object.freeze(['1', 1, null]),
  InvalidLogContexts: Object.freeze(['bad', 42, true, []]),
  InvalidTurnSeqs: Object.freeze([0, -1, 1.5, '14', Number.NaN]),
  BadStringFieldValues: Object.freeze([123, true, {}, []]),
  UnknownAction: 'unknown_action',
  Encoding: 'utf8',
});

/**
 * @param {ReplyLog | null} replyLog
 * @param {boolean} logRequests
 * @returns {OpenRouterClient}
 * @throws {TypeError | RangeError}
 */
function createRequestLogClient(replyLog, logRequests) {
  return new OpenRouterClient({
    apiKeyProvider: () => REQUEST_LOG_SUITE.ApiKey,
    replyLog,
    logRequests,
    fetchImpl: async () => createCompletionResponse(REQUEST_LOG_SUITE.Reply),
  });
}

describe('OpenRouterClient reply log', () => {
  it('logs a successful complete() reply byte for byte with full JSONL v1 call fields', async () => {
    const suite = REQUEST_LOG_SUITE;
    const { logDir, replyLog } = createReplyLogFixture();
    const client = new OpenRouterClient({
      apiKeyProvider: () => suite.TestApiKey,
      replyLog,
      fetchImpl: async () => createCompletionResponse(suite.VerbatimReply, suite.CostUsd),
    });

    const result = await client.complete({
      model: suite.Model,
      messages: [{ role: suite.SingleMessages[suite.ZeroIndex].role, content: suite.PromptText }],
      stage: SpendStage.Mind,
      campaignId: suite.CampaignNineId,
    });

    assert.equal(result.text, suite.VerbatimReply);
    const record = readSingleRecord(logDir);
    assert.equal(record.v, ReplyLog.Settings.SchemaVersion);
    assert.equal(record.type, ReplyLogRecordType.Call);
    assert.equal(typeof record.timestamp, suite.StringType);
    assert.equal(Number.isNaN(Date.parse(record.timestamp)), false);
    assert.equal(record.stage, SpendStage.Mind);
    assert.equal(record.campaignId, suite.CampaignNineId);
    assert.equal(record.campaignTitle, null);
    assert.equal(record.runId, null);
    assert.equal(record.turnSeq, null);
    assert.equal(record.action, null);
    assert.equal(record.characterName, null);
    assert.equal(record.model, suite.Model);
    assert.deepEqual(record.sampling, {
      temperature: null,
      minP: null,
      frequencyPenalty: null,
      presencePenalty: null,
      reasoning: null,
      maxTokens: null,
    });
    assert.equal(record.status, ReplyStatus.Ok);
    assert.equal(record.finishReason, suite.FinishStop);
    assert.equal(record.attempt, suite.FirstAttempt);
    assert.equal(typeof record.durationMs, suite.NumberType);
    assert.equal(record.durationMs >= suite.ZeroIndex, true);
    assert.deepEqual(record.usage, {
      promptTokens: suite.PromptTokens15,
      completionTokens: suite.CompletionTokens7,
      cachedTokens: null,
      cacheWriteTokens: null,
      costUsd: suite.CostUsd,
    });
    assert.equal(record.reply, suite.VerbatimReply);
    assert.equal(record.errorMessage, null);
    assert.equal(record.requestMessages, null);
    const loggedFileName = fs.readdirSync(logDir)[suite.ZeroIndex];
    assert.equal(fs.readFileSync(path.join(logDir, loggedFileName), suite.Encoding).includes(suite.PromptText), false);
  });

  it('logs an empty reply to general.jsonl with null usage when campaign and usage are absent', async () => {
    const suite = REQUEST_LOG_SUITE;
    const { logDir, replyLog } = createReplyLogFixture();
    const client = new OpenRouterClient({
      apiKeyProvider: () => suite.TestApiKey,
      replyLog,
      fetchImpl: async () => new Response(
        JSON.stringify({ choices: [{ message: { content: suite.EmptyString } }] }),
        { status: suite.StatusOk, headers: { [suite.ContentTypeHeader]: suite.JsonContentType } },
      ),
    });

    const result = await client.complete({
      model: suite.Model,
      messages: suite.SingleMessages,
      stage: SpendStage.Scribe,
    });

    assert.equal(result.text, suite.EmptyString);
    const record = readSingleRecord(logDir, ReplyLog.Settings.GeneralFileName);
    assert.equal(record.campaignId, null);
    assert.equal(record.model, suite.Model);
    assert.equal(record.status, ReplyStatus.Ok);
    assert.equal(record.finishReason, null);
    assert.equal(record.usage, null);
    assert.equal(record.reply, suite.EmptyString);
  });

  it('logs a retried 503 body with attempt 1 first and then the successful reply with attempt 2', async () => {
    const suite = REQUEST_LOG_SUITE;
    const { logDir, replyLog } = createReplyLogFixture();
    const { wait } = createRecordedWait();
    let attemptCount = suite.ZeroIndex;
    const client = new OpenRouterClient({
      apiKeyProvider: () => suite.TestApiKey,
      replyLog,
      retryOptions: { wait },
      fetchImpl: async () => {
        attemptCount += suite.FirstAttempt;
        if (attemptCount === suite.FirstAttempt) {
          return new Response(suite.UpstreamDownBody, { status: suite.StatusUnavailable });
        }
        return createCompletionResponse(suite.SecondTryReply);
      },
    });

    const result = await client.complete({
      model: suite.Model,
      messages: suite.SingleMessages,
      stage: SpendStage.Mind,
      campaignId: suite.CampaignNineId,
    });

    assert.equal(result.text, suite.SecondTryReply);
    const records = readJsonlRecords(logDir);
    assert.equal(records.length, suite.RetriedRecordCount);
    assert.equal(records[suite.ZeroIndex].status, suite.Http503Status);
    assert.equal(records[suite.ZeroIndex].attempt, suite.FirstAttempt);
    assert.equal(records[suite.ZeroIndex].finishReason, null);
    assert.equal(records[suite.ZeroIndex].usage, null);
    assert.equal(records[suite.ZeroIndex].reply, suite.UpstreamDownBody);
    assert.equal(typeof records[suite.ZeroIndex].durationMs, suite.NumberType);
    assert.equal(records[suite.OneIndex].status, ReplyStatus.Ok);
    assert.equal(records[suite.OneIndex].attempt, suite.SecondAttempt);
    assert.equal(records[suite.OneIndex].finishReason, suite.FinishStop);
    assert.deepEqual(records[suite.OneIndex].usage, {
      promptTokens: suite.PromptTokens15,
      completionTokens: suite.CompletionTokens7,
      cachedTokens: null,
      cacheWriteTokens: null,
      costUsd: null,
    });
    assert.equal(records[suite.OneIndex].reply, suite.SecondTryReply);
  });

  it('logs a 400 body and still rejects as before', async () => {
    const suite = REQUEST_LOG_SUITE;
    const { logDir, replyLog } = createReplyLogFixture();
    const client = new OpenRouterClient({
      apiKeyProvider: () => suite.TestApiKey,
      replyLog,
      fetchImpl: async () => new Response(suite.BadRequestBody, { status: suite.StatusBadRequest }),
    });

    await assert.rejects(
      () => client.complete({
        model: suite.Model,
        messages: suite.SingleMessages,
        stage: SpendStage.Mind,
      }),
      (caughtError) => {
        assert.equal(caughtError.status, suite.StatusBadRequest);
        assert.equal(caughtError.retryable, false);
        return true;
      },
    );

    const record = readSingleRecord(logDir, ReplyLog.Settings.GeneralFileName);
    assert.equal(record.status, suite.Http400Status);
    assert.equal(record.attempt, suite.FirstAttempt);
    assert.equal(record.finishReason, null);
    assert.equal(record.usage, null);
    assert.equal(record.reply, suite.BadRequestBody);
  });

  it('logs a 200 body that is not JSON before rejecting', async () => {
    const suite = REQUEST_LOG_SUITE;
    const { logDir, replyLog } = createReplyLogFixture();
    const client = new OpenRouterClient({
      apiKeyProvider: () => suite.TestApiKey,
      replyLog,
      fetchImpl: async () => new Response(suite.NonJsonBody, { status: suite.StatusOk }),
    });

    await assert.rejects(
      () => client.complete({
        model: suite.Model,
        messages: suite.SingleMessages,
        stage: SpendStage.Mind,
      }),
      /Malformed JSON response/,
    );

    const record = readSingleRecord(logDir, ReplyLog.Settings.GeneralFileName);
    assert.equal(record.status, suite.Http200Status);
    assert.equal(record.attempt, suite.FirstAttempt);
    assert.equal(record.reply, suite.NonJsonBody);
  });

  it('redacts the api key from a logged error body', async () => {
    const suite = REQUEST_LOG_SUITE;
    const { logDir, replyLog } = createReplyLogFixture();
    const client = new OpenRouterClient({
      apiKeyProvider: () => suite.SecretApiKey,
      replyLog,
      fetchImpl: async () => new Response(suite.SecretEchoBody, { status: suite.StatusBadRequest }),
    });

    await assert.rejects(() => client.complete({
      model: suite.Model,
      messages: suite.SingleMessages,
      stage: SpendStage.Mind,
    }));

    const diskContent = fs.readFileSync(path.join(logDir, ReplyLog.Settings.GeneralFileName), suite.Encoding);
    assert.equal(diskContent.includes(suite.SecretApiKey), false);
    assert.equal(readSingleRecord(logDir, ReplyLog.Settings.GeneralFileName).reply.includes(ReplyLog.Settings.RedactedToken), true);
  });

  it('redacts non-sk-or custom api keys echoed in complete() and stream() replies', async () => {
    const suite = REQUEST_LOG_SUITE;
    const { logDir, replyLog } = createReplyLogFixture();
    const completeClient = new OpenRouterClient({
      apiKeyProvider: () => suite.CustomApiKey,
      replyLog,
      fetchImpl: async () => createCompletionResponse(suite.CustomEchoReply),
    });

    await completeClient.complete({
      model: suite.Model,
      messages: suite.SingleMessages,
      stage: SpendStage.Mind,
    });

    const streamClient = new OpenRouterClient({
      apiKeyProvider: () => suite.CustomApiKey,
      replyLog,
      fetchImpl: async () => new Response(createChunkedStream([suite.CustomStreamEchoPayload]), {
        status: suite.StatusOk,
        headers: suite.EventStreamHeaders,
      }),
    });

    await streamClient.stream({
      model: suite.ComposerModel,
      messages: suite.SingleMessages,
      stage: SpendStage.Composer,
    });

    const logFilePath = path.join(logDir, ReplyLog.Settings.GeneralFileName);
    assert.equal(fs.readFileSync(logFilePath, suite.Encoding).includes(suite.CustomApiKey), false);
    const records = readJsonlRecords(logDir, ReplyLog.Settings.GeneralFileName);
    assert.equal(records.length, suite.RetriedRecordCount);
    assert.equal(records[suite.ZeroIndex].reply, suite.CustomExpectedRedactedReply);
    assert.equal(records[suite.OneIndex].reply, suite.CustomExpectedRedactedReply);
  });

  it('logs the full streamed text once at the end with costUsd', async () => {
    const suite = REQUEST_LOG_SUITE;
    const { logDir, replyLog } = createReplyLogFixture();
    const client = new OpenRouterClient({
      apiKeyProvider: () => suite.TestApiKey,
      replyLog,
      fetchImpl: async () => new Response(createChunkedStream([suite.StreamPayload]), {
        status: suite.StatusOk,
        headers: suite.EventStreamHeaders,
      }),
    });

    const result = await client.stream({
      model: suite.ComposerModel,
      messages: suite.SingleMessages,
      stage: SpendStage.Composer,
      campaignId: suite.CampaignThreeId,
    });

    assert.equal(result.text, suite.StreamedText);
    const record = readSingleRecord(logDir);
    assert.equal(record.stage, SpendStage.Composer);
    assert.equal(record.campaignId, suite.CampaignThreeId);
    assert.equal(record.model, suite.ComposerModel);
    assert.equal(record.status, ReplyStatus.Ok);
    assert.equal(record.finishReason, suite.FinishStop);
    assert.equal(record.attempt, suite.FirstAttempt);
    assert.equal(typeof record.durationMs, suite.NumberType);
    assert.deepEqual(record.usage, {
      promptTokens: suite.PromptTokens4,
      completionTokens: suite.CompletionTokens2,
      cachedTokens: null,
      cacheWriteTokens: null,
      costUsd: suite.StreamCostUsd,
    });
    assert.equal(record.reply, suite.StreamedText);
  });

  it('logs the errorMessage and partial reply for a mid-stream error frame', async () => {
    const suite = REQUEST_LOG_SUITE;
    const { logDir, replyLog } = createReplyLogFixture();
    const client = new OpenRouterClient({
      apiKeyProvider: () => suite.TestApiKey,
      replyLog,
      fetchImpl: async () => new Response(createChunkedStream([suite.MidStreamPayload]), {
        status: suite.StatusOk,
        headers: suite.EventStreamHeaders,
      }),
    });

    await assert.rejects(
      () => client.stream({
        model: suite.ComposerModel,
        messages: suite.SingleMessages,
        stage: SpendStage.Composer,
      }),
      suite.MidStreamPattern,
    );

    const record = readSingleRecord(logDir, ReplyLog.Settings.GeneralFileName);
    assert.equal(record.status, ReplyStatus.StreamError);
    assert.equal(record.finishReason, null);
    assert.equal(record.usage, null);
    assert.equal(record.errorMessage, suite.MidStreamErrorText);
    assert.equal(record.reply, suite.PartialMidStreamText);
  });

  it('logs what arrived for an aborted stream', async () => {
    const suite = REQUEST_LOG_SUITE;
    const { logDir, replyLog } = createReplyLogFixture();
    const controller = new AbortController();
    const client = new OpenRouterClient({
      apiKeyProvider: () => suite.TestApiKey,
      replyLog,
      fetchImpl: async () => new Response(createChunkedStream([suite.AbortedStreamPayload]), {
        status: suite.StatusOk,
        headers: suite.EventStreamHeaders,
      }),
    });

    await assert.rejects(
      () => client.stream({
        model: suite.ComposerModel,
        messages: suite.SingleMessages,
        stage: SpendStage.Composer,
        signal: controller.signal,
        onDelta: () => {
          controller.abort();
        },
      }),
      (caughtError) => caughtError.name === suite.AbortErrorName,
    );

    const record = readSingleRecord(logDir, ReplyLog.Settings.GeneralFileName);
    assert.equal(record.status, ReplyStatus.Aborted);
    assert.equal(record.reply, suite.PartialAbortedText);
    assert.equal(typeof record.errorMessage, suite.StringType);
  });

  it('logs the text received before a network drop', async () => {
    const suite = REQUEST_LOG_SUITE;
    const { logDir, replyLog } = createReplyLogFixture();
    const client = new OpenRouterClient({
      apiKeyProvider: () => suite.TestApiKey,
      replyLog,
      fetchImpl: async () => new Response(
        createChunkedStream([suite.NetworkDropChunk], { failAfterIndex: suite.FirstAttempt }),
        { status: suite.StatusOk, headers: suite.EventStreamHeaders },
      ),
    });

    await assert.rejects(() => client.stream({
      model: suite.ComposerModel,
      messages: suite.SingleMessages,
      stage: SpendStage.Composer,
    }));

    const record = readSingleRecord(logDir, ReplyLog.Settings.GeneralFileName);
    assert.equal(record.status, ReplyStatus.NetworkError);
    assert.equal(record.reply, suite.PartialNetworkText);
    assert.equal(typeof record.errorMessage, suite.StringType);
  });

  it('logs a streaming HTTP failure body', async () => {
    const suite = REQUEST_LOG_SUITE;
    const { logDir, replyLog } = createReplyLogFixture();
    const client = new OpenRouterClient({
      apiKeyProvider: () => suite.TestApiKey,
      replyLog,
      fetchImpl: async () => new Response(suite.NoCreditsBody, { status: suite.StatusNoCredits }),
    });

    await assert.rejects(() => client.stream({
      model: suite.ComposerModel,
      messages: suite.SingleMessages,
      stage: SpendStage.Composer,
    }));

    const record = readSingleRecord(logDir, ReplyLog.Settings.GeneralFileName);
    assert.equal(record.status, suite.Http402Status);
    assert.equal(record.reply, suite.NoCreditsBody);
  });

  it('logs sampling parameters and logContext fields while normalizing undefined and default reasoning', async () => {
    const suite = REQUEST_LOG_SUITE;
    const { logDir, replyLog } = createReplyLogFixture();
    const client = new OpenRouterClient({
      apiKeyProvider: () => suite.TestApiKey,
      replyLog,
      fetchImpl: async () => createCompletionResponse(suite.Reply, suite.CostUsd),
    });

    await client.complete({
      model: suite.Model,
      messages: suite.SingleMessages,
      stage: SpendStage.Mind,
      campaignId: suite.CampaignNineId,
      temperature: suite.Temperature,
      minP: suite.MinP,
      frequencyPenalty: suite.FrequencyPenalty,
      presencePenalty: suite.PresencePenalty,
      reasoning: ReasoningEffort.Medium,
      maxTokens: suite.MaxTokens,
      logContext: {
        runId: `  ${suite.RunId}  `,
        turnSeq: suite.TurnSeqFour,
        action: ReplyLogAction.Play,
        characterName: ` ${suite.CharacterName} `,
        campaignTitle: ` ${suite.CampaignTitle} `,
      },
    });

    const streamClient = new OpenRouterClient({
      apiKeyProvider: () => suite.TestApiKey,
      replyLog,
      fetchImpl: async () => new Response(createChunkedStream([suite.StreamPayload]), {
        status: suite.StatusOk,
        headers: suite.EventStreamHeaders,
      }),
    });

    await streamClient.stream({
      model: suite.ComposerModel,
      messages: suite.SingleMessages,
      stage: SpendStage.Composer,
      campaignId: suite.CampaignNineId,
      reasoning: ReasoningEffort.Default,
      logContext: {
        runId: undefined,
        turnSeq: undefined,
        action: undefined,
        characterName: suite.WhitespaceOnly,
        campaignTitle: undefined,
      },
    });

    const records = readJsonlRecords(logDir);
    assert.equal(records.length, suite.RetriedRecordCount);

    assert.equal(records[suite.ZeroIndex].runId, suite.RunId);
    assert.equal(records[suite.ZeroIndex].turnSeq, suite.TurnSeqFour);
    assert.equal(records[suite.ZeroIndex].action, ReplyLogAction.Play);
    assert.equal(records[suite.ZeroIndex].characterName, suite.CharacterName);
    assert.equal(records[suite.ZeroIndex].campaignTitle, suite.CampaignTitle);
    assert.deepEqual(records[suite.ZeroIndex].sampling, {
      temperature: suite.Temperature,
      minP: suite.MinP,
      frequencyPenalty: suite.FrequencyPenalty,
      presencePenalty: suite.PresencePenalty,
      reasoning: ReasoningEffort.Medium,
      maxTokens: suite.MaxTokens + OpenRouterClient.Settings.ReasoningMaxTokensHeadroom[ReasoningEffort.Medium],
    });

    assert.equal(records[suite.OneIndex].runId, null);
    assert.equal(records[suite.OneIndex].turnSeq, null);
    assert.equal(records[suite.OneIndex].action, null);
    assert.equal(records[suite.OneIndex].characterName, null);
    assert.equal(records[suite.OneIndex].campaignTitle, null);
    assert.equal(records[suite.OneIndex].sampling.reasoning, null);
  });

  it('rejects invalid logContext values with TypeError or RangeError', async () => {
    const suite = REQUEST_LOG_SUITE;
    const client = new OpenRouterClient({
      apiKeyProvider: () => suite.TestApiKey,
      fetchImpl: async () => createCompletionResponse(suite.Reply),
    });

    for (const badContext of suite.InvalidLogContexts) {
      await assert.rejects(
        () => client.complete({
          model: suite.Model,
          messages: suite.SingleMessages,
          stage: SpendStage.Mind,
          logContext: badContext,
        }),
        TypeError,
      );
    }

    for (const badTurnSeq of suite.InvalidTurnSeqs) {
      await assert.rejects(
        () => client.complete({
          model: suite.Model,
          messages: suite.SingleMessages,
          stage: SpendStage.Mind,
          logContext: { turnSeq: badTurnSeq },
        }),
        RangeError,
      );
    }

    for (const badField of suite.BadStringFieldValues) {
      await assert.rejects(
        () => client.complete({
          model: suite.Model,
          messages: suite.SingleMessages,
          stage: SpendStage.Mind,
          logContext: { runId: badField },
        }),
        TypeError,
      );
      await assert.rejects(
        () => client.complete({
          model: suite.Model,
          messages: suite.SingleMessages,
          stage: SpendStage.Mind,
          logContext: { characterName: badField },
        }),
        TypeError,
      );
      await assert.rejects(
        () => client.complete({
          model: suite.Model,
          messages: suite.SingleMessages,
          stage: SpendStage.Mind,
          logContext: { campaignTitle: badField },
        }),
        TypeError,
      );
      await assert.rejects(
        () => client.complete({
          model: suite.Model,
          messages: suite.SingleMessages,
          stage: SpendStage.Mind,
          logContext: { action: badField },
        }),
        TypeError,
      );
    }

    await assert.rejects(
      () => client.complete({
        model: suite.Model,
        messages: suite.SingleMessages,
        stage: SpendStage.Mind,
        logContext: { action: suite.UnknownAction },
      }),
      RangeError,
    );
  });

  it('writes nothing and behaves the same with replyLog null', async () => {
    const suite = REQUEST_LOG_SUITE;
    const { logDir } = createReplyLogFixture();
    const client = new OpenRouterClient({
      apiKeyProvider: () => suite.TestApiKey,
      replyLog: null,
      fetchImpl: async () => createCompletionResponse(suite.PlainReply),
    });

    const result = await client.complete({
      model: suite.Model,
      messages: suite.SingleMessages,
      stage: SpendStage.Mind,
    });

    assert.equal(result.text, suite.PlainReply);
    assert.equal(fs.existsSync(logDir), false);
    assert.equal(fs.existsSync(path.dirname(logDir)), false);
  });

  it('rejects a replyLog without append()', () => {
    const suite = REQUEST_LOG_SUITE;
    assert.throws(
      () => new OpenRouterClient({ apiKeyProvider: () => suite.TestApiKey, replyLog: {} }),
      TypeError,
    );
  });
});

describe('OpenRouterClient request log', () => {
  it('logs the request messages in order for complete()', async () => {
    const suite = REQUEST_LOG_SUITE;
    const { logDir, replyLog } = createReplyLogFixture();
    const client = createRequestLogClient(replyLog, true);

    const result = await client.complete({
      model: suite.Model,
      messages: suite.FourMessages,
      stage: SpendStage.Mind,
      campaignId: suite.CampaignId,
    });

    assert.equal(result.text, suite.Reply);
    const record = readSingleRecord(logDir);
    assert.equal(record.status, ReplyStatus.Ok);
    assert.equal(record.finishReason, suite.FinishStop);
    assert.deepEqual(record.requestMessages, suite.FourMessages);
    assert.equal(record.reply, suite.Reply);
  });

  it('keeps message content byte for byte and logs the trimmed role', async () => {
    const suite = REQUEST_LOG_SUITE;
    const { logDir, replyLog } = createReplyLogFixture();
    const client = createRequestLogClient(replyLog, true);

    await client.complete({ model: suite.Model, messages: suite.EdgeMessages, stage: SpendStage.Mind });

    const record = readSingleRecord(logDir, ReplyLog.Settings.GeneralFileName);
    assert.deepEqual(record.requestMessages, suite.ExpectedEdgeMessages);
    assert.equal(record.reply, suite.Reply);
  });

  it('logs the request once alongside the full streamed text', async () => {
    const suite = REQUEST_LOG_SUITE;
    const { logDir, replyLog } = createReplyLogFixture();
    const client = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      replyLog,
      logRequests: true,
      fetchImpl: async () => new Response(createChunkedStream([suite.StreamPayload]), {
        status: suite.StatusOk,
        headers: suite.EventStreamHeaders,
      }),
    });

    const result = await client.stream({
      model: suite.ComposerModel,
      messages: suite.FourMessages,
      stage: SpendStage.Composer,
    });

    assert.equal(result.text, suite.StreamedText);
    const record = readSingleRecord(logDir, ReplyLog.Settings.GeneralFileName);
    assert.deepEqual(record.requestMessages, suite.FourMessages);
    assert.equal(record.reply, suite.StreamedText);
  });

  it('logs the request alongside the error and partial text of a mid-stream error', async () => {
    const suite = REQUEST_LOG_SUITE;
    const { logDir, replyLog } = createReplyLogFixture();
    const client = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      replyLog,
      logRequests: true,
      fetchImpl: async () => new Response(createChunkedStream([suite.MidStreamPayload]), {
        status: suite.StatusOk,
        headers: suite.EventStreamHeaders,
      }),
    });

    await assert.rejects(
      () => client.stream({ model: suite.ComposerModel, messages: suite.SingleMessages, stage: SpendStage.Composer }),
      suite.MidStreamPattern,
    );

    const record = readSingleRecord(logDir, ReplyLog.Settings.GeneralFileName);
    assert.deepEqual(record.requestMessages, suite.SingleMessages);
    assert.equal(record.errorMessage, suite.MidStreamErrorText);
    assert.equal(record.reply, suite.PartialMidStreamText);
  });

  it('logs the request alongside a complete() 400 body and a stream() 402 body', async () => {
    const suite = REQUEST_LOG_SUITE;
    const completeFixture = createReplyLogFixture();
    const completeClient = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      replyLog: completeFixture.replyLog,
      logRequests: true,
      fetchImpl: async () => new Response(suite.BadRequestBody, { status: suite.StatusBadRequest }),
    });
    await assert.rejects(() => completeClient.complete({
      model: suite.Model,
      messages: suite.SingleMessages,
      stage: SpendStage.Mind,
    }));
    const completeRecord = readSingleRecord(completeFixture.logDir, ReplyLog.Settings.GeneralFileName);
    assert.deepEqual(completeRecord.requestMessages, suite.SingleMessages);
    assert.equal(completeRecord.reply, suite.BadRequestBody);

    const streamFixture = createReplyLogFixture();
    const streamClient = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      replyLog: streamFixture.replyLog,
      logRequests: true,
      fetchImpl: async () => new Response(suite.NoCreditsBody, { status: suite.StatusNoCredits }),
    });
    await assert.rejects(() => streamClient.stream({
      model: suite.ComposerModel,
      messages: suite.SingleMessages,
      stage: SpendStage.Composer,
    }));
    const streamRecord = readSingleRecord(streamFixture.logDir, ReplyLog.Settings.GeneralFileName);
    assert.deepEqual(streamRecord.requestMessages, suite.SingleMessages);
    assert.equal(streamRecord.reply, suite.NoCreditsBody);
  });

  it('redacts the api key inside request message content', async () => {
    const suite = REQUEST_LOG_SUITE;
    const { logDir, replyLog } = createReplyLogFixture();
    const client = createRequestLogClient(replyLog, true);

    await client.complete({ model: suite.Model, messages: suite.KeyMessages, stage: SpendStage.Mind });

    const filePath = path.join(logDir, ReplyLog.Settings.GeneralFileName);
    assert.equal(fs.readFileSync(filePath, suite.Encoding).includes(suite.ApiKey), false);
    const record = readSingleRecord(logDir, ReplyLog.Settings.GeneralFileName);
    assert.deepEqual(record.requestMessages, suite.ExpectedRedactedKeyMessages);
    assert.equal(record.reply, suite.Reply);
  });

  it('writes the request into both records of a retried 503', async () => {
    const suite = REQUEST_LOG_SUITE;
    const { logDir, replyLog } = createReplyLogFixture();
    const { wait } = createRecordedWait();
    let attemptCount = suite.ZeroIndex;
    const client = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      replyLog,
      logRequests: true,
      retryOptions: { wait },
      fetchImpl: async () => {
        attemptCount += suite.FirstAttempt;
        if (attemptCount === suite.FirstAttempt) {
          return new Response(suite.UpstreamDownBody, { status: suite.StatusUnavailable });
        }
        return createCompletionResponse(suite.Reply);
      },
    });

    await client.complete({ model: suite.Model, messages: suite.SingleMessages, stage: SpendStage.Mind });

    const records = readJsonlRecords(logDir, ReplyLog.Settings.GeneralFileName);
    assert.equal(records.length, suite.RetriedRecordCount);
    assert.deepEqual(records[suite.ZeroIndex].requestMessages, suite.SingleMessages);
    assert.equal(records[suite.ZeroIndex].reply, suite.UpstreamDownBody);
    assert.equal(records[suite.ZeroIndex].attempt, suite.FirstAttempt);
    assert.deepEqual(records[suite.OneIndex].requestMessages, suite.SingleMessages);
    assert.equal(records[suite.OneIndex].reply, suite.Reply);
    assert.equal(records[suite.OneIndex].attempt, suite.SecondAttempt);
  });

  it('writes nothing with logRequests true and replyLog null', async () => {
    const suite = REQUEST_LOG_SUITE;
    const { logDir } = createReplyLogFixture();
    const client = createRequestLogClient(null, true);

    const result = await client.complete({ model: suite.Model, messages: suite.FourMessages, stage: SpendStage.Mind });

    assert.equal(result.text, suite.Reply);
    assert.equal(fs.existsSync(logDir), false);
    assert.equal(fs.existsSync(path.dirname(logDir)), false);
  });

  it('keeps requestMessages null with logRequests false', async () => {
    const suite = REQUEST_LOG_SUITE;
    const { logDir, replyLog } = createReplyLogFixture();
    const client = createRequestLogClient(replyLog, false);

    await client.complete({ model: suite.Model, messages: suite.FourMessages, stage: SpendStage.Mind });

    const record = readSingleRecord(logDir, ReplyLog.Settings.GeneralFileName);
    assert.equal(record.requestMessages, null);
    assert.equal(record.reply, suite.Reply);
  });

  it('rejects a logRequests that is not a boolean', () => {
    const suite = REQUEST_LOG_SUITE;
    for (const badValue of suite.BadLogRequests) {
      assert.throws(
        () => new OpenRouterClient({ apiKeyProvider: () => suite.ApiKey, logRequests: badValue }),
        TypeError,
      );
    }
  });
});

const SAMPLING_SUITE = Object.freeze({
  ApiKey: 'sk-or-sampling-test',
  Model: 'openrouter/sampling-model',
  Messages: Object.freeze([{ role: 'user', content: 'Hello' }]),
  ReplyText: 'Sampling ok',
  StreamChunk: 'data: {"choices":[{"delta":{"content":"Sampling ok"},"finish_reason":"stop"}]}\n\n',
  StatusOk: 200,
  EventStreamHeaders: Object.freeze({ 'Content-Type': 'text/event-stream; charset=utf-8' }),
  InvalidMinPValues: Object.freeze([-0.01, 1.01, Number.NaN, Number.POSITIVE_INFINITY, '0.05']),
  OmittedMinPValues: Object.freeze([null, undefined]),
  SentMinPValues: Object.freeze([0, 0.06]),
  MinPField: 'min_p',
  FrequencyPenaltyField: 'frequency_penalty',
  PresencePenaltyField: 'presence_penalty',
  ReasoningField: 'reasoning',
  InvalidPenaltyValues: Object.freeze([-2.01, 2.01, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, '0.1', {}]),
  InvalidReasoningTypeValues: Object.freeze([123, true, {}, []]),
  InvalidReasoningRangeValues: Object.freeze(['turbo', 'toString', '__proto__', '']),
  OmittedValues: Object.freeze([null, undefined]),
  SentPenalties: Object.freeze([
    Object.freeze({ input: -2, expected: -2 }),
    Object.freeze({ input: -0, expected: 0 }),
    Object.freeze({ input: 0.15, expected: 0.15 }),
    Object.freeze({ input: 2, expected: 2 }),
  ]),
  ActiveReasoningEfforts: Object.freeze([
    ReasoningEffort.None,
    ReasoningEffort.Minimal,
    ReasoningEffort.Low,
    ReasoningEffort.Medium,
    ReasoningEffort.High,
  ]),
  ZeroCalls: 0,
  ZeroIndex: 0,
  SecondIndex: 1,
  Increment: 1,
});

describe('OpenRouterClient sampling parameters', () => {
  it('rejects invalid minP values on complete() and stream() without calling fetch', async () => {
    const suite = SAMPLING_SUITE;
    let fetchCalls = suite.ZeroCalls;
    const client = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      fetchImpl: async () => {
        fetchCalls += suite.Increment;
        return createCompletionResponse(suite.ReplyText);
      },
    });

    for (const invalidMinP of suite.InvalidMinPValues) {
      await assert.rejects(
        () => client.complete({
          model: suite.Model,
          messages: suite.Messages,
          stage: SpendStage.Composer,
          minP: invalidMinP,
        }),
        RangeError,
      );
      await assert.rejects(
        () => client.stream({
          model: suite.Model,
          messages: suite.Messages,
          stage: SpendStage.Composer,
          minP: invalidMinP,
        }),
        RangeError,
      );
    }
    assert.equal(fetchCalls, suite.ZeroCalls);
  });

  it('omits min_p when null or undefined and sends min_p including 0 on both complete() and stream()', async () => {
    const suite = SAMPLING_SUITE;
    const capturedPayloads = [];
    const client = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      fetchImpl: async (url, init) => {
        const parsed = JSON.parse(init.body);
        capturedPayloads.push(parsed);
        if (parsed.stream) {
          return new Response(createChunkedStream([suite.StreamChunk]), {
            status: suite.StatusOk,
            headers: suite.EventStreamHeaders,
          });
        }
        return createCompletionResponse(suite.ReplyText);
      },
    });

    for (const omittedMinP of suite.OmittedMinPValues) {
      capturedPayloads.length = suite.ZeroCalls;
      await client.complete({
        model: suite.Model,
        messages: suite.Messages,
        stage: SpendStage.Director,
        minP: omittedMinP,
      });
      await client.stream({
        model: suite.Model,
        messages: suite.Messages,
        stage: SpendStage.Composer,
        minP: omittedMinP,
      });
      assert.equal(Object.hasOwn(capturedPayloads[suite.ZeroIndex], suite.MinPField), false);
      assert.equal(Object.hasOwn(capturedPayloads[suite.SecondIndex], suite.MinPField), false);
    }

    for (const sentMinP of suite.SentMinPValues) {
      capturedPayloads.length = suite.ZeroCalls;
      await client.complete({
        model: suite.Model,
        messages: suite.Messages,
        stage: SpendStage.Director,
        minP: sentMinP,
      });
      await client.stream({
        model: suite.Model,
        messages: suite.Messages,
        stage: SpendStage.Composer,
        minP: sentMinP,
      });
      assert.equal(capturedPayloads[suite.ZeroIndex].min_p, sentMinP);
      assert.equal(capturedPayloads[suite.SecondIndex].min_p, sentMinP);
    }
  });

  it('rejects invalid frequencyPenalty, presencePenalty, and reasoning on complete() and stream() without calling fetch', async () => {
    const suite = SAMPLING_SUITE;
    let fetchCalls = suite.ZeroCalls;
    const client = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      fetchImpl: async () => {
        fetchCalls += suite.Increment;
        return createCompletionResponse(suite.ReplyText);
      },
    });

    for (const invalidPenalty of suite.InvalidPenaltyValues) {
      await assert.rejects(
        () => client.complete({
          model: suite.Model,
          messages: suite.Messages,
          stage: SpendStage.Composer,
          frequencyPenalty: invalidPenalty,
        }),
        RangeError,
      );
      await assert.rejects(
        () => client.stream({
          model: suite.Model,
          messages: suite.Messages,
          stage: SpendStage.Composer,
          frequencyPenalty: invalidPenalty,
        }),
        RangeError,
      );
      await assert.rejects(
        () => client.complete({
          model: suite.Model,
          messages: suite.Messages,
          stage: SpendStage.Composer,
          presencePenalty: invalidPenalty,
        }),
        RangeError,
      );
      await assert.rejects(
        () => client.stream({
          model: suite.Model,
          messages: suite.Messages,
          stage: SpendStage.Composer,
          presencePenalty: invalidPenalty,
        }),
        RangeError,
      );
    }

    for (const badTypeReasoning of suite.InvalidReasoningTypeValues) {
      await assert.rejects(
        () => client.complete({
          model: suite.Model,
          messages: suite.Messages,
          stage: SpendStage.Director,
          reasoning: badTypeReasoning,
        }),
        TypeError,
      );
      await assert.rejects(
        () => client.stream({
          model: suite.Model,
          messages: suite.Messages,
          stage: SpendStage.Composer,
          reasoning: badTypeReasoning,
        }),
        TypeError,
      );
    }

    for (const badRangeReasoning of suite.InvalidReasoningRangeValues) {
      await assert.rejects(
        () => client.complete({
          model: suite.Model,
          messages: suite.Messages,
          stage: SpendStage.Director,
          reasoning: badRangeReasoning,
        }),
        RangeError,
      );
      await assert.rejects(
        () => client.stream({
          model: suite.Model,
          messages: suite.Messages,
          stage: SpendStage.Composer,
          reasoning: badRangeReasoning,
        }),
        RangeError,
      );
    }

    assert.equal(fetchCalls, suite.ZeroCalls);
  });

  it('sends frequency_penalty, presence_penalty, and excluded reasoning on complete() and stream() and omits null/undefined/default', async () => {
    const suite = SAMPLING_SUITE;
    const capturedPayloads = [];
    const client = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      fetchImpl: async (url, init) => {
        const parsed = JSON.parse(init.body);
        capturedPayloads.push(parsed);
        if (parsed.stream) {
          return new Response(createChunkedStream([suite.StreamChunk]), {
            status: suite.StatusOk,
            headers: suite.EventStreamHeaders,
          });
        }
        return createCompletionResponse(suite.ReplyText);
      },
    });

    for (const omittedReasoning of [...suite.OmittedValues, ReasoningEffort.Default]) {
      capturedPayloads.length = suite.ZeroCalls;
      await client.complete({
        model: suite.Model,
        messages: suite.Messages,
        stage: SpendStage.Director,
        frequencyPenalty: null,
        presencePenalty: undefined,
        reasoning: omittedReasoning,
      });
      await client.stream({
        model: suite.Model,
        messages: suite.Messages,
        stage: SpendStage.Composer,
        frequencyPenalty: undefined,
        presencePenalty: null,
        reasoning: omittedReasoning,
      });
      for (const payload of capturedPayloads) {
        assert.equal(Object.hasOwn(payload, suite.FrequencyPenaltyField), false);
        assert.equal(Object.hasOwn(payload, suite.PresencePenaltyField), false);
        assert.equal(Object.hasOwn(payload, suite.ReasoningField), false);
      }
    }

    for (const penaltyEntry of suite.SentPenalties) {
      capturedPayloads.length = suite.ZeroCalls;
      await client.complete({
        model: suite.Model,
        messages: suite.Messages,
        stage: SpendStage.Director,
        frequencyPenalty: penaltyEntry.input,
        presencePenalty: penaltyEntry.input,
      });
      await client.stream({
        model: suite.Model,
        messages: suite.Messages,
        stage: SpendStage.Composer,
        frequencyPenalty: penaltyEntry.input,
        presencePenalty: penaltyEntry.input,
      });
      for (const payload of capturedPayloads) {
        assert.equal(Object.is(payload.frequency_penalty, penaltyEntry.expected), true);
        assert.equal(Object.is(payload.presence_penalty, penaltyEntry.expected), true);
      }
    }

    for (const effortValue of suite.ActiveReasoningEfforts) {
      capturedPayloads.length = suite.ZeroCalls;
      await client.complete({
        model: suite.Model,
        messages: suite.Messages,
        stage: SpendStage.Director,
        reasoning: effortValue,
      });
      await client.stream({
        model: suite.Model,
        messages: suite.Messages,
        stage: SpendStage.Composer,
        reasoning: effortValue,
      });
      assert.deepEqual(capturedPayloads[suite.ZeroIndex].reasoning, { effort: effortValue, exclude: true });
      assert.deepEqual(capturedPayloads[suite.SecondIndex].reasoning, { effort: effortValue, exclude: true });
    }
  });
});

const MODEL_SETTINGS_RESOLVE_SUITE = Object.freeze({
  CampaignId: 'camp-mock',
  GlobalDirector: 'global/dir',
  CampaignDirector: 'campaign/dir',
  GlobalTemp: 0.3,
  CampaignTemp: 0.75,
  CampaignMinP: 0.08,
  NullCampaignId: null,
});

describe('CampaignModelSettings resolution and mock safety', () => {
  it('resolves campaign models and sampling when present and falls back cleanly for null or mock stores', () => {
    const suite = MODEL_SETTINGS_RESOLVE_SUITE;
    const globalSettings = {
      models: {
        ...CampaignModelSettings.emptyModels(),
        director: suite.GlobalDirector,
      },
      sampling: CampaignModelSettings.normalizeSampling({
        director: { temperature: suite.GlobalTemp, minP: null },
      }),
    };
    const mockWithoutGetCampaign = {
      /**
       * @returns {{models: Record<string, string>, sampling: Record<string, {temperature: number | null, minP: number | null}>}}
       */
      getSettings() {
        return globalSettings;
      },
    };
    const resolvedMock = CampaignModelSettings.resolveForCampaign(mockWithoutGetCampaign, suite.CampaignId);
    assert.equal(resolvedMock.models.director, suite.GlobalDirector);
    assert.equal(resolvedMock.sampling.director.temperature, suite.GlobalTemp);

    const campaignStore = {
      /**
       * @returns {{models: Record<string, string>, sampling: Record<string, {temperature: number | null, minP: number | null}>}}
       */
      getSettings() {
        return globalSettings;
      },
      /**
       * @returns {object}
       */
      getCampaign() {
        return {
          id: suite.CampaignId,
          models: {
            ...CampaignModelSettings.emptyModels(),
            director: suite.CampaignDirector,
          },
          sampling: CampaignModelSettings.normalizeSampling({
            director: { temperature: suite.CampaignTemp, minP: suite.CampaignMinP },
          }),
        };
      },
    };
    const resolvedNull = CampaignModelSettings.resolveForCampaign(campaignStore, suite.NullCampaignId);
    assert.equal(resolvedNull.models.director, suite.GlobalDirector);
    const resolvedCampaign = CampaignModelSettings.resolveForCampaign(campaignStore, suite.CampaignId);
    assert.equal(resolvedCampaign.models.director, suite.CampaignDirector);
    assert.equal(resolvedCampaign.sampling.director.temperature, suite.CampaignTemp);
    assert.equal(resolvedCampaign.sampling.director.minP, suite.CampaignMinP);
  });
});

const MANDATORY_REASONING_FALLBACK_SUITE = Object.freeze({
  ApiKey: 'sk-or-mandatory-reasoning',
  Model: 'anthropic/claude-sonnet-4.6',
  Messages: Object.freeze([{ role: 'user', content: 'Hello' }]),
  ReplyText: 'Recovered completion',
  StreamDeltaOne: 'Recovered ',
  StreamDeltaTwo: 'stream',
  StreamFullText: 'Recovered stream',
  StreamChunks: Object.freeze([
    'data: {"choices":[{"delta":{"content":"Recovered "}}]}\n\n',
    'data: {"choices":[{"delta":{"content":"stream"},"finish_reason":"stop"}]}\n\n',
    'data: [DONE]\n\n',
  ]),
  MandatoryBody: JSON.stringify({
    error: {
      message: 'Reasoning is mandatory for this endpoint and cannot be disabled.',
      code: 400,
    },
  }),
  InvalidParamBody: JSON.stringify({
    error: {
      message: 'Invalid parameter: temperature must be <= 2',
      code: 400,
    },
  }),
  MandatorySseErrorChunk: 'data: {"error":{"message":"Reasoning is mandatory for this endpoint and cannot be disabled.","code":400}}\n\n',
  StreamPartialDelta: 'Partial ',
  StreamPartialChunks: Object.freeze([
    'data: {"choices":[{"delta":{"content":"Partial "}}]}\n\n',
    'data: {"error":{"message":"Reasoning is mandatory for this endpoint and cannot be disabled.","code":400}}\n\n',
  ]),
  StatusBadRequest: 400,
  StatusOk: 200,
  EventStreamHeaders: Object.freeze({ 'Content-Type': 'text/event-stream; charset=utf-8' }),
  JsonHeaders: Object.freeze({ 'Content-Type': 'application/json' }),
  ZeroCalls: 0,
  OneCall: 1,
  TwoCalls: 2,
  FirstIndex: 0,
  SecondIndex: 1,
  NoRetries: Object.freeze([]),
  SpendId: 'spend-fallback-1',
  TempPrefix: 'worlds-mandatory-reasoning-log-',
});

describe('OpenRouterClient mandatory-reasoning fallback', () => {
  it('retries complete() once with minimal reasoning on HTTP 400 mandatory reasoning even with zero retries', async () => {
    const suite = MANDATORY_REASONING_FALLBACK_SUITE;
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), suite.TempPrefix));
    try {
      const replyLog = new ReplyLog({ logDir: tempDir });
      const capturedPayloads = [];
      let spendCalls = suite.ZeroCalls;
      let attemptCount = suite.ZeroCalls;

      const client = new OpenRouterClient({
        apiKeyProvider: () => suite.ApiKey,
        replyLog,
        retryOptions: { delaysMs: suite.NoRetries },
        onSpend: async () => {
          spendCalls += suite.OneCall;
          return { id: suite.SpendId };
        },
        fetchImpl: async (url, init) => {
          attemptCount += suite.OneCall;
          capturedPayloads.push(JSON.parse(init.body));
          if (attemptCount === suite.OneCall) {
            return new Response(suite.MandatoryBody, {
              status: suite.StatusBadRequest,
              headers: suite.JsonHeaders,
            });
          }
          return createCompletionResponse(suite.ReplyText);
        },
      });

      const result = await client.complete({
        model: suite.Model,
        messages: suite.Messages,
        stage: SpendStage.Composer,
        reasoning: ReasoningEffort.None,
      });

      assert.equal(result.text, suite.ReplyText);
      assert.equal(result.spendId, suite.SpendId);
      assert.equal(spendCalls, suite.OneCall);
      assert.equal(capturedPayloads.length, suite.TwoCalls);
      assert.deepEqual(capturedPayloads[suite.FirstIndex].reasoning, {
        effort: ReasoningEffort.None,
        exclude: true,
      });
      assert.deepEqual(capturedPayloads[suite.SecondIndex].reasoning, {
        effort: ReasoningEffort.Minimal,
        exclude: true,
      });

      const logRecords = readJsonlRecords(tempDir, ReplyLog.Settings.GeneralFileName);
      assert.equal(logRecords.length, suite.TwoCalls);
      assert.equal(logRecords[suite.FirstIndex].status, ReplyStatus.http(suite.StatusBadRequest));
      assert.equal(logRecords[suite.FirstIndex].sampling.reasoning, ReasoningEffort.None);
      assert.equal(logRecords[suite.SecondIndex].status, ReplyStatus.Ok);
      assert.equal(logRecords[suite.SecondIndex].sampling.reasoning, ReasoningEffort.Minimal);
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('retries stream() once with minimal reasoning on HTTP 400 mandatory reasoning without duplicate deltas', async () => {
    const suite = MANDATORY_REASONING_FALLBACK_SUITE;
    const capturedPayloads = [];
    const receivedDeltas = [];
    let attemptCount = suite.ZeroCalls;

    const client = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      retryOptions: { delaysMs: suite.NoRetries },
      fetchImpl: async (url, init) => {
        attemptCount += suite.OneCall;
        capturedPayloads.push(JSON.parse(init.body));
        if (attemptCount === suite.OneCall) {
          return new Response(suite.MandatoryBody, {
            status: suite.StatusBadRequest,
            headers: suite.JsonHeaders,
          });
        }
        return new Response(createChunkedStream(suite.StreamChunks), {
          status: suite.StatusOk,
          headers: suite.EventStreamHeaders,
        });
      },
    });

    const result = await client.stream({
      model: suite.Model,
      messages: suite.Messages,
      stage: SpendStage.Mind,
      reasoning: ReasoningEffort.None,
      onDelta: (delta) => {
        receivedDeltas.push(delta);
      },
    });

    assert.equal(result.text, suite.StreamFullText);
    assert.deepEqual(receivedDeltas, [suite.StreamDeltaOne, suite.StreamDeltaTwo]);
    assert.equal(capturedPayloads.length, suite.TwoCalls);
    assert.deepEqual(capturedPayloads[suite.FirstIndex].reasoning, {
      effort: ReasoningEffort.None,
      exclude: true,
    });
    assert.deepEqual(capturedPayloads[suite.SecondIndex].reasoning, {
      effort: ReasoningEffort.Minimal,
      exclude: true,
    });
  });

  it('does not loop when reasoning is already minimal and does not retry non-mandatory HTTP 400', async () => {
    const suite = MANDATORY_REASONING_FALLBACK_SUITE;

    let minimalCalls = suite.ZeroCalls;
    const minimalClient = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      fetchImpl: async () => {
        minimalCalls += suite.OneCall;
        return new Response(suite.MandatoryBody, {
          status: suite.StatusBadRequest,
          headers: suite.JsonHeaders,
        });
      },
    });

    await assert.rejects(
      () => minimalClient.complete({
        model: suite.Model,
        messages: suite.Messages,
        stage: SpendStage.Composer,
        reasoning: ReasoningEffort.Minimal,
      }),
      (error) => error.status === suite.StatusBadRequest,
    );
    await assert.rejects(
      () => minimalClient.stream({
        model: suite.Model,
        messages: suite.Messages,
        stage: SpendStage.Mind,
        reasoning: ReasoningEffort.Minimal,
      }),
      (error) => error.status === suite.StatusBadRequest,
    );
    assert.equal(minimalCalls, suite.TwoCalls);

    let nonMandatoryCalls = suite.ZeroCalls;
    const nonMandatoryClient = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      fetchImpl: async () => {
        nonMandatoryCalls += suite.OneCall;
        return new Response(suite.InvalidParamBody, {
          status: suite.StatusBadRequest,
          headers: suite.JsonHeaders,
        });
      },
    });

    await assert.rejects(
      () => nonMandatoryClient.complete({
        model: suite.Model,
        messages: suite.Messages,
        stage: SpendStage.Composer,
        reasoning: ReasoningEffort.None,
      }),
      (error) => error.status === suite.StatusBadRequest,
    );
    await assert.rejects(
      () => nonMandatoryClient.stream({
        model: suite.Model,
        messages: suite.Messages,
        stage: SpendStage.Mind,
        reasoning: ReasoningEffort.None,
      }),
      (error) => error.status === suite.StatusBadRequest,
    );
    assert.equal(nonMandatoryCalls, suite.TwoCalls);
  });

  it('retries complete() and stream() on HTTP 200 application/json mandatory-reasoning errors classified as HTTP 400', async () => {
    const suite = MANDATORY_REASONING_FALLBACK_SUITE;

    const completePayloads = [];
    let completeAttempt = suite.ZeroCalls;
    const completeClient = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      retryOptions: { delaysMs: suite.NoRetries },
      fetchImpl: async (url, init) => {
        completeAttempt += suite.OneCall;
        completePayloads.push(JSON.parse(init.body));
        if (completeAttempt === suite.OneCall) {
          return new Response(suite.MandatoryBody, {
            status: suite.StatusOk,
            headers: suite.JsonHeaders,
          });
        }
        return createCompletionResponse(suite.ReplyText);
      },
    });

    const completeResult = await completeClient.complete({
      model: suite.Model,
      messages: suite.Messages,
      stage: SpendStage.Composer,
      reasoning: ReasoningEffort.None,
    });
    assert.equal(completeResult.text, suite.ReplyText);
    assert.equal(completePayloads.length, suite.TwoCalls);
    assert.deepEqual(completePayloads[suite.FirstIndex].reasoning, {
      effort: ReasoningEffort.None,
      exclude: true,
    });
    assert.deepEqual(completePayloads[suite.SecondIndex].reasoning, {
      effort: ReasoningEffort.Minimal,
      exclude: true,
    });

    const streamPayloads = [];
    const streamDeltas = [];
    let streamAttempt = suite.ZeroCalls;
    const streamClient = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      retryOptions: { delaysMs: suite.NoRetries },
      fetchImpl: async (url, init) => {
        streamAttempt += suite.OneCall;
        streamPayloads.push(JSON.parse(init.body));
        if (streamAttempt === suite.OneCall) {
          return new Response(suite.MandatoryBody, {
            status: suite.StatusOk,
            headers: suite.JsonHeaders,
          });
        }
        return new Response(createChunkedStream(suite.StreamChunks), {
          status: suite.StatusOk,
          headers: suite.EventStreamHeaders,
        });
      },
    });

    const streamResult = await streamClient.stream({
      model: suite.Model,
      messages: suite.Messages,
      stage: SpendStage.Mind,
      reasoning: ReasoningEffort.None,
      onDelta: (delta) => {
        streamDeltas.push(delta);
      },
    });
    assert.equal(streamResult.text, suite.StreamFullText);
    assert.deepEqual(streamDeltas, [suite.StreamDeltaOne, suite.StreamDeltaTwo]);
    assert.equal(streamPayloads.length, suite.TwoCalls);
    assert.deepEqual(streamPayloads[suite.FirstIndex].reasoning, {
      effort: ReasoningEffort.None,
      exclude: true,
    });
    assert.deepEqual(streamPayloads[suite.SecondIndex].reasoning, {
      effort: ReasoningEffort.Minimal,
      exclude: true,
    });
  });

  it('retries initial SSE mandatory-reasoning error before any delta and does not retry after deltas begin', async () => {
    const suite = MANDATORY_REASONING_FALLBACK_SUITE;

    const initialPayloads = [];
    const initialDeltas = [];
    let initialAttempt = suite.ZeroCalls;
    const initialErrorClient = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      retryOptions: { delaysMs: suite.NoRetries },
      fetchImpl: async (url, init) => {
        initialAttempt += suite.OneCall;
        initialPayloads.push(JSON.parse(init.body));
        if (initialAttempt === suite.OneCall) {
          return new Response(createChunkedStream([suite.MandatorySseErrorChunk]), {
            status: suite.StatusOk,
            headers: suite.EventStreamHeaders,
          });
        }
        return new Response(createChunkedStream(suite.StreamChunks), {
          status: suite.StatusOk,
          headers: suite.EventStreamHeaders,
        });
      },
    });

    const initialResult = await initialErrorClient.stream({
      model: suite.Model,
      messages: suite.Messages,
      stage: SpendStage.Mind,
      reasoning: ReasoningEffort.None,
      onDelta: (delta) => {
        initialDeltas.push(delta);
      },
    });
    assert.equal(initialResult.text, suite.StreamFullText);
    assert.deepEqual(initialDeltas, [suite.StreamDeltaOne, suite.StreamDeltaTwo]);
    assert.equal(initialPayloads.length, suite.TwoCalls);
    assert.deepEqual(initialPayloads[suite.FirstIndex].reasoning, {
      effort: ReasoningEffort.None,
      exclude: true,
    });
    assert.deepEqual(initialPayloads[suite.SecondIndex].reasoning, {
      effort: ReasoningEffort.Minimal,
      exclude: true,
    });

    let partialCalls = suite.ZeroCalls;
    const partialDeltas = [];
    const partialErrorClient = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      retryOptions: { delaysMs: suite.NoRetries },
      fetchImpl: async () => {
        partialCalls += suite.OneCall;
        return new Response(createChunkedStream(suite.StreamPartialChunks), {
          status: suite.StatusOk,
          headers: suite.EventStreamHeaders,
        });
      },
    });

    await assert.rejects(
      () => partialErrorClient.stream({
        model: suite.Model,
        messages: suite.Messages,
        stage: SpendStage.Mind,
        reasoning: ReasoningEffort.None,
        onDelta: (delta) => {
          partialDeltas.push(delta);
        },
      }),
      (error) => error.midStreamError === true && error.bytesEmitted > suite.ZeroCalls,
    );
    assert.equal(partialCalls, suite.OneCall);
    assert.deepEqual(partialDeltas, [suite.StreamPartialDelta]);
  });
});

const REASONING_HEADROOM_SUITE = Object.freeze({
  ApiKey: 'sk-or-headroom-test',
  Model: 'anthropic/claude-sonnet-4.6',
  Messages: Object.freeze([{ role: 'user', content: 'Hello' }]),
  ReplyText: 'Headroom ok',
  StreamChunks: Object.freeze([
    'data: {"choices":[{"delta":{"content":"Headroom ok"},"finish_reason":"stop"}]}\n\n',
    'data: [DONE]\n\n',
  ]),
  BaseMaxTokens: 1000,
  ExpectedEffortTotals: Object.freeze([
    Object.freeze({ effort: ReasoningEffort.Minimal, expected: 3500 }),
    Object.freeze({ effort: ReasoningEffort.Low, expected: 5000 }),
    Object.freeze({ effort: ReasoningEffort.Medium, expected: 9000 }),
    Object.freeze({ effort: ReasoningEffort.High, expected: 13000 }),
  ]),
  NoHeadroomEfforts: Object.freeze([ReasoningEffort.None, ReasoningEffort.Default, null]),
  MandatoryBody: JSON.stringify({
    error: {
      message: 'Reasoning is mandatory for this endpoint and cannot be disabled.',
      code: 400,
    },
  }),
  NullContentLengthBody: JSON.stringify({
    choices: [{ message: { content: null }, finish_reason: 'length' }],
  }),
  NullContentStopBody: JSON.stringify({
    choices: [{ message: { content: null }, finish_reason: 'stop' }],
  }),
  ExpectedExhaustedMessage: 'OpenRouter reasoning exhausted max_tokens (3500) before emitting visible text.',
  MissingContentMessage: 'OpenRouter response is missing choices[0].message.content string.',
  StatusBadRequest: 400,
  StatusOk: 200,
  JsonHeaders: Object.freeze({ 'Content-Type': 'application/json' }),
  EventStreamHeaders: Object.freeze({ 'Content-Type': 'text/event-stream; charset=utf-8' }),
  MaxTokensField: 'max_tokens',
  ZeroCalls: 0,
  OneCall: 1,
  TwoCalls: 2,
  FirstIndex: 0,
  SecondIndex: 1,
  NoRetries: Object.freeze([]),
  TempPrefix: 'worlds-headroom-log-',
});

describe('OpenRouterClient reasoning max_tokens headroom and truncation error', () => {
  it('adds effort-scaled headroom to payload.max_tokens and ReplyLog sampling.maxTokens in complete() and stream()', async () => {
    const suite = REASONING_HEADROOM_SUITE;
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), suite.TempPrefix));
    try {
      const replyLog = new ReplyLog({ logDir: tempDir });
      const capturedPayloads = [];
      const client = new OpenRouterClient({
        apiKeyProvider: () => suite.ApiKey,
        replyLog,
        fetchImpl: async (url, init) => {
          const parsed = JSON.parse(init.body);
          capturedPayloads.push(parsed);
          if (parsed.stream) {
            return new Response(createChunkedStream(suite.StreamChunks), {
              status: suite.StatusOk,
              headers: suite.EventStreamHeaders,
            });
          }
          return createCompletionResponse(suite.ReplyText);
        },
      });

      for (const entry of suite.ExpectedEffortTotals) {
        capturedPayloads.length = suite.ZeroCalls;
        await client.complete({
          model: suite.Model,
          messages: suite.Messages,
          stage: SpendStage.Mind,
          reasoning: entry.effort,
          maxTokens: suite.BaseMaxTokens,
        });
        await client.stream({
          model: suite.Model,
          messages: suite.Messages,
          stage: SpendStage.Composer,
          reasoning: entry.effort,
          maxTokens: suite.BaseMaxTokens,
        });
        assert.equal(capturedPayloads[suite.FirstIndex].max_tokens, entry.expected);
        assert.equal(capturedPayloads[suite.SecondIndex].max_tokens, entry.expected);
      }

      const logRecords = readJsonlRecords(tempDir, ReplyLog.Settings.GeneralFileName);
      assert.equal(logRecords.length, suite.ExpectedEffortTotals.length * suite.TwoCalls);
      for (let index = suite.ZeroCalls; index < suite.ExpectedEffortTotals.length; index += suite.OneCall) {
        const expectedTotal = suite.ExpectedEffortTotals[index].expected;
        assert.equal(logRecords[index * suite.TwoCalls].sampling.maxTokens, expectedTotal);
        assert.equal(logRecords[index * suite.TwoCalls + suite.OneCall].sampling.maxTokens, expectedTotal);
      }
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('adds no headroom for none, default, or null reasoning and omits max_tokens when maxTokens is omitted', async () => {
    const suite = REASONING_HEADROOM_SUITE;
    const capturedPayloads = [];
    const client = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      fetchImpl: async (url, init) => {
        const parsed = JSON.parse(init.body);
        capturedPayloads.push(parsed);
        if (parsed.stream) {
          return new Response(createChunkedStream(suite.StreamChunks), {
            status: suite.StatusOk,
            headers: suite.EventStreamHeaders,
          });
        }
        return createCompletionResponse(suite.ReplyText);
      },
    });

    for (const effort of suite.NoHeadroomEfforts) {
      capturedPayloads.length = suite.ZeroCalls;
      await client.complete({
        model: suite.Model,
        messages: suite.Messages,
        stage: SpendStage.Composer,
        reasoning: effort,
        maxTokens: suite.BaseMaxTokens,
      });
      await client.stream({
        model: suite.Model,
        messages: suite.Messages,
        stage: SpendStage.Composer,
        reasoning: effort,
        maxTokens: suite.BaseMaxTokens,
      });
      assert.equal(capturedPayloads[suite.FirstIndex].max_tokens, suite.BaseMaxTokens);
      assert.equal(capturedPayloads[suite.SecondIndex].max_tokens, suite.BaseMaxTokens);
    }

    capturedPayloads.length = suite.ZeroCalls;
    await client.complete({
      model: suite.Model,
      messages: suite.Messages,
      stage: SpendStage.Mind,
      reasoning: ReasoningEffort.High,
    });
    await client.stream({
      model: suite.Model,
      messages: suite.Messages,
      stage: SpendStage.Mind,
      reasoning: ReasoningEffort.High,
      maxTokens: null,
    });
    assert.equal(Object.hasOwn(capturedPayloads[suite.FirstIndex], suite.MaxTokensField), false);
    assert.equal(Object.hasOwn(capturedPayloads[suite.SecondIndex], suite.MaxTokensField), false);
  });

  it('applies minimal reasoning headroom on mandatory-reasoning fallback retry', async () => {
    const suite = REASONING_HEADROOM_SUITE;
    const capturedPayloads = [];
    let attemptCount = suite.ZeroCalls;
    const client = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      retryOptions: { delaysMs: suite.NoRetries },
      fetchImpl: async (url, init) => {
        attemptCount += suite.OneCall;
        capturedPayloads.push(JSON.parse(init.body));
        if (attemptCount === suite.OneCall) {
          return new Response(suite.MandatoryBody, {
            status: suite.StatusBadRequest,
            headers: suite.JsonHeaders,
          });
        }
        return createCompletionResponse(suite.ReplyText);
      },
    });

    const result = await client.complete({
      model: suite.Model,
      messages: suite.Messages,
      stage: SpendStage.Composer,
      reasoning: ReasoningEffort.None,
      maxTokens: suite.BaseMaxTokens,
    });

    assert.equal(result.text, suite.ReplyText);
    assert.equal(capturedPayloads.length, suite.TwoCalls);
    assert.equal(capturedPayloads[suite.FirstIndex].max_tokens, suite.BaseMaxTokens);
    assert.equal(
      capturedPayloads[suite.SecondIndex].max_tokens,
      suite.BaseMaxTokens + OpenRouterClient.Settings.ReasoningMaxTokensHeadroom[ReasoningEffort.Minimal],
    );
  });

  it('throws clear non-retryable reasoning-exhausted error only when content is null, finish_reason is length, and reasoning is active', async () => {
    const suite = REASONING_HEADROOM_SUITE;

    const lengthMinimalClient = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      fetchImpl: async () => new Response(suite.NullContentLengthBody, {
        status: suite.StatusOk,
        headers: suite.JsonHeaders,
      }),
    });
    await assert.rejects(
      () => lengthMinimalClient.complete({
        model: suite.Model,
        messages: suite.Messages,
        stage: SpendStage.Mind,
        reasoning: ReasoningEffort.Minimal,
        maxTokens: suite.BaseMaxTokens,
      }),
      (error) => error.retryable === false && error.message === suite.ExpectedExhaustedMessage,
    );

    await assert.rejects(
      () => lengthMinimalClient.complete({
        model: suite.Model,
        messages: suite.Messages,
        stage: SpendStage.Mind,
        reasoning: ReasoningEffort.Default,
        maxTokens: suite.BaseMaxTokens,
      }),
      (error) => error.retryable === false && error.message === suite.MissingContentMessage,
    );
    await assert.rejects(
      () => lengthMinimalClient.complete({
        model: suite.Model,
        messages: suite.Messages,
        stage: SpendStage.Mind,
        reasoning: ReasoningEffort.None,
        maxTokens: suite.BaseMaxTokens,
      }),
      (error) => error.retryable === false && error.message === suite.MissingContentMessage,
    );

    const stopMinimalClient = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      fetchImpl: async () => new Response(suite.NullContentStopBody, {
        status: suite.StatusOk,
        headers: suite.JsonHeaders,
      }),
    });
    await assert.rejects(
      () => stopMinimalClient.complete({
        model: suite.Model,
        messages: suite.Messages,
        stage: SpendStage.Mind,
        reasoning: ReasoningEffort.Minimal,
        maxTokens: suite.BaseMaxTokens,
      }),
      (error) => error.retryable === false && error.message === suite.MissingContentMessage,
    );
  });
});

const REASONING_EXHAUSTION_RETRY_SUITE = Object.freeze({
  ApiKey: 'sk-or-exhaustion-retry-test',
  Model: 'deepseek/deepseek-v4.1-flash-1017',
  Messages: Object.freeze([{ role: 'user', content: 'Audit continuity' }]),
  RetryReplyText: 'Continuity clean.',
  BaseMaxTokens: 1000,
  MinimalTotalMaxTokens: 3500,
  ExpectedExhaustedMessage: 'OpenRouter reasoning exhausted max_tokens (3500) before emitting visible text.',
  MissingContentMessage: 'OpenRouter response is missing choices[0].message.content string.',
  NullContentLengthBody: JSON.stringify({
    choices: [{ message: { content: null }, finish_reason: 'length' }],
    usage: { prompt_tokens: 120, completion_tokens: 3500, cost: 0.0036 },
  }),
  EmptyContentLengthBody: JSON.stringify({
    choices: [{ message: { content: '   ' }, finish_reason: 'length' }],
    usage: { prompt_tokens: 140, completion_tokens: 3500, cost: 0.0042 },
  }),
  RetryEmptyLengthBody: JSON.stringify({
    choices: [{ message: { content: '' }, finish_reason: 'length' }],
    usage: { prompt_tokens: 140, completion_tokens: 1000, cost: 0.0012 },
  }),
  NullContentNoUsageLengthBody: JSON.stringify({
    choices: [{ message: { content: null }, finish_reason: 'length' }],
  }),
  RetrySuccessBody: JSON.stringify({
    choices: [{ message: { content: 'Continuity clean.' }, finish_reason: 'stop' }],
    usage: { prompt_tokens: 120, completion_tokens: 45, cost: 0.0005 },
  }),
  MandatoryBody: JSON.stringify({
    error: {
      message: 'Reasoning is mandatory for this endpoint and cannot be disabled.',
      code: 400,
    },
  }),
  ExhaustedUsageOne: Object.freeze({
    promptTokens: 120,
    completionTokens: 3500,
    cachedTokens: null,
    cacheWriteTokens: null,
    costUsd: 0.0036,
  }),
  ExhaustedUsageTwo: Object.freeze({
    promptTokens: 140,
    completionTokens: 3500,
    cachedTokens: null,
    cacheWriteTokens: null,
    costUsd: 0.0042,
  }),
  SpendIds: Object.freeze(['spend-exhausted-1', 'spend-retry-2']),
  FinishReasonLength: 'length',
  StatusBadRequest: 400,
  StatusOk: 200,
  JsonHeaders: Object.freeze({ 'Content-Type': 'application/json' }),
  ZeroCalls: 0,
  OneCall: 1,
  TwoCalls: 2,
  FirstIndex: 0,
  SecondIndex: 1,
  NoRetries: Object.freeze([]),
  TempPrefix: 'worlds-exhaustion-retry-log-',
});

describe('OpenRouterClient reasoning exhaustion 1-shot retry and spend logging', () => {
  it('logs single ReplyLog usage, records exhausted spend, and retries once with reasoning none and base max_tokens for null and empty content', async () => {
    const suite = REASONING_EXHAUSTION_RETRY_SUITE;
    for (const testCase of [
      { body: suite.NullContentLengthBody, expectedUsage: suite.ExhaustedUsageOne },
      { body: suite.EmptyContentLengthBody, expectedUsage: suite.ExhaustedUsageTwo },
    ]) {
      const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), suite.TempPrefix));
      try {
        const replyLog = new ReplyLog({ logDir: tempDir });
        const capturedPayloads = [];
        const recordedSpends = [];
        let fetchCount = suite.ZeroCalls;

        const client = new OpenRouterClient({
          apiKeyProvider: () => suite.ApiKey,
          replyLog,
          retryOptions: { delaysMs: suite.NoRetries },
          onSpend: async (spendDto) => {
            const spendId = suite.SpendIds[recordedSpends.length];
            recordedSpends.push(spendDto);
            return { id: spendId };
          },
          fetchImpl: async (url, init) => {
            fetchCount += suite.OneCall;
            capturedPayloads.push(JSON.parse(init.body));
            if (fetchCount === suite.OneCall) {
              return new Response(testCase.body, {
                status: suite.StatusOk,
                headers: suite.JsonHeaders,
              });
            }
            return new Response(suite.RetrySuccessBody, {
              status: suite.StatusOk,
              headers: suite.JsonHeaders,
            });
          },
        });

        const result = await client.complete({
          model: suite.Model,
          messages: suite.Messages,
          stage: SpendStage.Pedant,
          reasoning: ReasoningEffort.Minimal,
          maxTokens: suite.BaseMaxTokens,
        });

        assert.equal(result.text, suite.RetryReplyText);
        assert.equal(result.spendId, suite.SpendIds[suite.SecondIndex]);
        assert.equal(fetchCount, suite.TwoCalls);
        assert.deepEqual(capturedPayloads[suite.FirstIndex].reasoning, {
          effort: ReasoningEffort.Minimal,
          exclude: true,
        });
        assert.equal(capturedPayloads[suite.FirstIndex].max_tokens, suite.MinimalTotalMaxTokens);
        assert.deepEqual(capturedPayloads[suite.SecondIndex].reasoning, {
          effort: ReasoningEffort.None,
          exclude: true,
        });
        assert.equal(capturedPayloads[suite.SecondIndex].max_tokens, suite.BaseMaxTokens);

        assert.equal(recordedSpends.length, suite.TwoCalls);
        assert.equal(recordedSpends[suite.FirstIndex].promptTokens, testCase.expectedUsage.promptTokens);
        assert.equal(recordedSpends[suite.FirstIndex].completionTokens, testCase.expectedUsage.completionTokens);
        assert.equal(recordedSpends[suite.FirstIndex].costUsd, testCase.expectedUsage.costUsd);

        const logRecords = readJsonlRecords(tempDir, ReplyLog.Settings.GeneralFileName);
        assert.equal(logRecords.length, suite.TwoCalls);
        assert.equal(logRecords[suite.FirstIndex].status, ReplyStatus.http(suite.StatusOk));
        assert.equal(logRecords[suite.FirstIndex].finishReason, suite.FinishReasonLength);
        assert.equal(logRecords[suite.FirstIndex].errorMessage, suite.ExpectedExhaustedMessage);
        assert.deepEqual(logRecords[suite.FirstIndex].usage, testCase.expectedUsage);
        assert.equal(logRecords[suite.SecondIndex].status, ReplyStatus.Ok);
        assert.equal(logRecords[suite.SecondIndex].sampling.reasoning, ReasoningEffort.None);
      } finally {
        fs.rmSync(tempDir, { recursive: true, force: true });
      }
    }
  });

  it('stops after 2 calls without looping on mandatory-reasoning models in both directions and attaches spendId', async () => {
    const suite = REASONING_EXHAUSTION_RETRY_SUITE;
    for (const testCase of [
      {
        initialReasoning: ReasoningEffort.Minimal,
        firstResponse: () => new Response(suite.NullContentLengthBody, {
          status: suite.StatusOk,
          headers: suite.JsonHeaders,
        }),
        secondResponse: () => new Response(suite.MandatoryBody, {
          status: suite.StatusBadRequest,
          headers: suite.JsonHeaders,
        }),
        expectedEfforts: [ReasoningEffort.Minimal, ReasoningEffort.None],
      },
      {
        initialReasoning: ReasoningEffort.None,
        firstResponse: () => new Response(suite.MandatoryBody, {
          status: suite.StatusBadRequest,
          headers: suite.JsonHeaders,
        }),
        secondResponse: () => new Response(suite.NullContentLengthBody, {
          status: suite.StatusOk,
          headers: suite.JsonHeaders,
        }),
        expectedEfforts: [ReasoningEffort.None, ReasoningEffort.Minimal],
      },
    ]) {
      const capturedPayloads = [];
      let spendCalls = suite.ZeroCalls;
      let fetchCount = suite.ZeroCalls;

      const client = new OpenRouterClient({
        apiKeyProvider: () => suite.ApiKey,
        retryOptions: { delaysMs: suite.NoRetries },
        onSpend: async () => {
          spendCalls += suite.OneCall;
          return { id: suite.SpendIds[suite.FirstIndex] };
        },
        fetchImpl: async (url, init) => {
          fetchCount += suite.OneCall;
          capturedPayloads.push(JSON.parse(init.body));
          if (fetchCount === suite.OneCall) {
            return testCase.firstResponse();
          }
          return testCase.secondResponse();
        },
      });

      await assert.rejects(
        () => client.complete({
          model: suite.Model,
          messages: suite.Messages,
          stage: SpendStage.Pedant,
          reasoning: testCase.initialReasoning,
          maxTokens: suite.BaseMaxTokens,
        }),
        (error) => (
          error.retryable === false &&
          error.reasoningExhausted === true &&
          error.spendId === suite.SpendIds[suite.FirstIndex] &&
          error.message === suite.ExpectedExhaustedMessage
        ),
      );

      assert.equal(fetchCount, suite.TwoCalls);
      assert.equal(spendCalls, suite.OneCall);
      assert.deepEqual(
        capturedPayloads.map((payload) => payload.reasoning.effort),
        testCase.expectedEfforts,
      );
    }
  });

  it('rejects with the original reasoning-exhausted error when the none retry returns empty content or null content with length', async () => {
    const suite = REASONING_EXHAUSTION_RETRY_SUITE;
    for (const retryBody of [suite.RetryEmptyLengthBody, suite.NullContentNoUsageLengthBody]) {
      let fetchCount = suite.ZeroCalls;
      const client = new OpenRouterClient({
        apiKeyProvider: () => suite.ApiKey,
        retryOptions: { delaysMs: suite.NoRetries },
        fetchImpl: async () => {
          fetchCount += suite.OneCall;
          if (fetchCount === suite.OneCall) {
            return new Response(suite.NullContentLengthBody, {
              status: suite.StatusOk,
              headers: suite.JsonHeaders,
            });
          }
          return new Response(retryBody, {
            status: suite.StatusOk,
            headers: suite.JsonHeaders,
          });
        },
      });

      await assert.rejects(
        () => client.complete({
          model: suite.Model,
          messages: suite.Messages,
          stage: SpendStage.Pedant,
          reasoning: ReasoningEffort.Minimal,
          maxTokens: suite.BaseMaxTokens,
        }),
        (error) => error.retryable === false && error.message === suite.ExpectedExhaustedMessage,
      );
      assert.equal(fetchCount, suite.TwoCalls);
    }
  });

  it('propagates AbortError during the none retry without masking it', async () => {
    const suite = REASONING_EXHAUSTION_RETRY_SUITE;
    const abortController = new AbortController();
    let fetchCount = suite.ZeroCalls;

    const client = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      retryOptions: { delaysMs: suite.NoRetries },
      fetchImpl: async () => {
        fetchCount += suite.OneCall;
        if (fetchCount === suite.OneCall) {
          return new Response(suite.NullContentLengthBody, {
            status: suite.StatusOk,
            headers: suite.JsonHeaders,
          });
        }
        abortController.abort();
        throw new AbortError(AbortError.Settings.RequestMessage);
      },
    });

    await assert.rejects(
      () => client.complete({
        model: suite.Model,
        messages: suite.Messages,
        stage: SpendStage.Pedant,
        reasoning: ReasoningEffort.Minimal,
        maxTokens: suite.BaseMaxTokens,
        signal: abortController.signal,
      }),
      (error) => AbortError.is(error),
    );
    assert.equal(fetchCount, suite.TwoCalls);
  });

  it('makes 1 call and throws MissingContentMessage when reasoning is none or default with NullContentLengthBody', async () => {
    const suite = REASONING_EXHAUSTION_RETRY_SUITE;
    for (const reasoning of [ReasoningEffort.None, ReasoningEffort.Default]) {
      let fetchCount = suite.ZeroCalls;
      let spendCalls = suite.ZeroCalls;
      const client = new OpenRouterClient({
        apiKeyProvider: () => suite.ApiKey,
        retryOptions: { delaysMs: suite.NoRetries },
        onSpend: async () => {
          spendCalls += suite.OneCall;
          return { id: suite.SpendIds[suite.FirstIndex] };
        },
        fetchImpl: async () => {
          fetchCount += suite.OneCall;
          return new Response(suite.NullContentNoUsageLengthBody, {
            status: suite.StatusOk,
            headers: suite.JsonHeaders,
          });
        },
      });

      await assert.rejects(
        () => client.complete({
          model: suite.Model,
          messages: suite.Messages,
          stage: SpendStage.Pedant,
          reasoning,
          maxTokens: suite.BaseMaxTokens,
        }),
        (error) => error.retryable === false && error.message === suite.MissingContentMessage,
      );
      assert.equal(fetchCount, suite.OneCall);
      assert.equal(spendCalls, suite.ZeroCalls);
    }
  });
});

const MAX_REASONING_HEADROOM_SUITE = Object.freeze({
  ApiKey: 'sk-or-max-headroom-test',
  Model: 'anthropic/claude-sonnet-4.6',
  Messages: Object.freeze([{ role: 'user', content: 'Audit headroom clamp' }]),
  ReplyText: 'Headroom clamped ok.',
  StreamChunks: Object.freeze([
    'data: {"choices":[{"delta":{"content":"Headroom clamped ok."},"finish_reason":"stop"}]}\n\n',
    'data: [DONE]\n\n',
  ]),
  BaseMaxTokens: 1500,
  HeadroomCap: 1500,
  LargerHeadroomCap: 5000,
  ZeroHeadroomCap: 0,
  ClampedMinimalTotal: 3000,
  ClampedHighTotal: 3000,
  LargerCapMinimalTotal: 4000,
  DefaultMinimalTotal: 4000,
  DefaultHighTotal: 13500,
  InvalidHeadroomValues: Object.freeze([
    -1,
    1.5,
    '1500',
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.MAX_SAFE_INTEGER + 1,
  ]),
  MandatoryBody: JSON.stringify({
    error: {
      message: 'Reasoning is mandatory for this endpoint and cannot be disabled.',
      code: 400,
    },
  }),
  NullContentLengthBody: JSON.stringify({
    choices: [{ message: { content: null }, finish_reason: 'length' }],
    usage: { prompt_tokens: 100, completion_tokens: 3000, cost: 0.002 },
  }),
  RetrySuccessBody: JSON.stringify({
    choices: [{ message: { content: 'Headroom clamped ok.' }, finish_reason: 'stop' }],
    usage: { prompt_tokens: 100, completion_tokens: 40, cost: 0.0004 },
  }),
  StatusBadRequest: 400,
  StatusOk: 200,
  JsonHeaders: Object.freeze({ 'Content-Type': 'application/json' }),
  EventStreamHeaders: Object.freeze({ 'Content-Type': 'text/event-stream; charset=utf-8' }),
  MaxTokensField: 'max_tokens',
  ZeroCalls: 0,
  OneCall: 1,
  TwoCalls: 2,
  FirstIndex: 0,
  SecondIndex: 1,
  NoRetries: Object.freeze([]),
});

describe('OpenRouterClient maxReasoningHeadroom ceiling', () => {
  it('clamps active reasoning headroom without inflating raw headroom or affecting none/null maxTokens/default calls', async () => {
    const suite = MAX_REASONING_HEADROOM_SUITE;
    const capturedPayloads = [];
    const client = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      fetchImpl: async (url, init) => {
        const parsed = JSON.parse(init.body);
        capturedPayloads.push(parsed);
        if (parsed.stream) {
          return new Response(createChunkedStream(suite.StreamChunks), {
            status: suite.StatusOk,
            headers: suite.EventStreamHeaders,
          });
        }
        return createCompletionResponse(suite.ReplyText);
      },
    });

    await client.complete({
      model: suite.Model,
      messages: suite.Messages,
      stage: SpendStage.Pedant,
      reasoning: ReasoningEffort.Minimal,
      maxTokens: suite.BaseMaxTokens,
      maxReasoningHeadroom: suite.HeadroomCap,
    });
    await client.complete({
      model: suite.Model,
      messages: suite.Messages,
      stage: SpendStage.Pedant,
      reasoning: ReasoningEffort.High,
      maxTokens: suite.BaseMaxTokens,
      maxReasoningHeadroom: suite.HeadroomCap,
    });
    await client.complete({
      model: suite.Model,
      messages: suite.Messages,
      stage: SpendStage.Pedant,
      reasoning: ReasoningEffort.None,
      maxTokens: suite.BaseMaxTokens,
      maxReasoningHeadroom: suite.HeadroomCap,
    });
    await client.complete({
      model: suite.Model,
      messages: suite.Messages,
      stage: SpendStage.Pedant,
      reasoning: ReasoningEffort.Minimal,
      maxTokens: suite.BaseMaxTokens,
      maxReasoningHeadroom: suite.LargerHeadroomCap,
    });
    await client.complete({
      model: suite.Model,
      messages: suite.Messages,
      stage: SpendStage.Pedant,
      reasoning: ReasoningEffort.Minimal,
      maxTokens: suite.BaseMaxTokens,
      maxReasoningHeadroom: suite.ZeroHeadroomCap,
    });
    await client.complete({
      model: suite.Model,
      messages: suite.Messages,
      stage: SpendStage.Pedant,
      reasoning: ReasoningEffort.Minimal,
      maxTokens: null,
      maxReasoningHeadroom: suite.HeadroomCap,
    });
    await client.complete({
      model: suite.Model,
      messages: suite.Messages,
      stage: SpendStage.Pedant,
      reasoning: ReasoningEffort.Minimal,
      maxTokens: suite.BaseMaxTokens,
    });
    await client.complete({
      model: suite.Model,
      messages: suite.Messages,
      stage: SpendStage.Pedant,
      reasoning: ReasoningEffort.High,
      maxTokens: suite.BaseMaxTokens,
    });
    await client.stream({
      model: suite.Model,
      messages: suite.Messages,
      stage: SpendStage.Composer,
      reasoning: ReasoningEffort.Minimal,
      maxTokens: suite.BaseMaxTokens,
      maxReasoningHeadroom: suite.HeadroomCap,
    });

    const expectedMaxTokensByIndex = [
      suite.ClampedMinimalTotal,
      suite.ClampedHighTotal,
      suite.BaseMaxTokens,
      suite.LargerCapMinimalTotal,
      suite.BaseMaxTokens,
    ];
    for (let index = suite.FirstIndex; index < expectedMaxTokensByIndex.length; index += suite.OneCall) {
      assert.equal(capturedPayloads[index].max_tokens, expectedMaxTokensByIndex[index]);
    }
    const nullMaxTokensIndex = expectedMaxTokensByIndex.length;
    assert.equal(capturedPayloads[nullMaxTokensIndex].max_tokens, undefined);
    assert.equal(Object.hasOwn(capturedPayloads[nullMaxTokensIndex], suite.MaxTokensField), false);
    assert.equal(capturedPayloads[nullMaxTokensIndex + suite.OneCall].max_tokens, suite.DefaultMinimalTotal);
    assert.equal(capturedPayloads[nullMaxTokensIndex + suite.TwoCalls].max_tokens, suite.DefaultHighTotal);
    assert.equal(
      capturedPayloads[nullMaxTokensIndex + suite.TwoCalls + suite.OneCall].max_tokens,
      suite.ClampedMinimalTotal,
    );
  });

  it('rejects invalid maxReasoningHeadroom values with RangeError even when reasoning is none and maxTokens is null', async () => {
    const suite = MAX_REASONING_HEADROOM_SUITE;
    let fetchCount = suite.ZeroCalls;
    const client = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      fetchImpl: async () => {
        fetchCount += suite.OneCall;
        return createCompletionResponse(suite.ReplyText);
      },
    });

    for (const invalidHeadroom of suite.InvalidHeadroomValues) {
      await assert.rejects(
        () => client.complete({
          model: suite.Model,
          messages: suite.Messages,
          stage: SpendStage.Pedant,
          reasoning: ReasoningEffort.None,
          maxTokens: null,
          maxReasoningHeadroom: invalidHeadroom,
        }),
        (error) => error instanceof RangeError && error.message === OpenRouterClient.Settings.MaxReasoningHeadroomError,
      );
      await assert.rejects(
        () => client.stream({
          model: suite.Model,
          messages: suite.Messages,
          stage: SpendStage.Composer,
          reasoning: ReasoningEffort.None,
          maxTokens: null,
          maxReasoningHeadroom: invalidHeadroom,
        }),
        (error) => error instanceof RangeError && error.message === OpenRouterClient.Settings.MaxReasoningHeadroomError,
      );
    }

    assert.equal(fetchCount, suite.ZeroCalls);
  });

  it('preserves maxReasoningHeadroom on mandatory-reasoning fallback and drops headroom on exhaustion retry', async () => {
    const suite = MAX_REASONING_HEADROOM_SUITE;
    const mandatoryPayloads = [];
    let mandatoryAttempts = suite.ZeroCalls;
    const mandatoryClient = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      retryOptions: { delaysMs: suite.NoRetries },
      fetchImpl: async (url, init) => {
        mandatoryAttempts += suite.OneCall;
        mandatoryPayloads.push(JSON.parse(init.body));
        if (mandatoryAttempts === suite.OneCall) {
          return new Response(suite.MandatoryBody, {
            status: suite.StatusBadRequest,
            headers: suite.JsonHeaders,
          });
        }
        return createCompletionResponse(suite.ReplyText);
      },
    });

    const mandatoryResult = await mandatoryClient.complete({
      model: suite.Model,
      messages: suite.Messages,
      stage: SpendStage.Pedant,
      reasoning: ReasoningEffort.None,
      maxTokens: suite.BaseMaxTokens,
      maxReasoningHeadroom: suite.HeadroomCap,
    });
    assert.equal(mandatoryResult.text, suite.ReplyText);
    assert.equal(mandatoryPayloads.length, suite.TwoCalls);
    assert.equal(mandatoryPayloads[suite.FirstIndex].max_tokens, suite.BaseMaxTokens);
    assert.equal(mandatoryPayloads[suite.SecondIndex].max_tokens, suite.ClampedMinimalTotal);

    const streamMandatoryPayloads = [];
    let streamMandatoryAttempts = suite.ZeroCalls;
    const streamMandatoryClient = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      retryOptions: { delaysMs: suite.NoRetries },
      fetchImpl: async (url, init) => {
        streamMandatoryAttempts += suite.OneCall;
        streamMandatoryPayloads.push(JSON.parse(init.body));
        if (streamMandatoryAttempts === suite.OneCall) {
          return new Response(suite.MandatoryBody, {
            status: suite.StatusBadRequest,
            headers: suite.JsonHeaders,
          });
        }
        return new Response(createChunkedStream(suite.StreamChunks), {
          status: suite.StatusOk,
          headers: suite.EventStreamHeaders,
        });
      },
    });

    const streamMandatoryResult = await streamMandatoryClient.stream({
      model: suite.Model,
      messages: suite.Messages,
      stage: SpendStage.Composer,
      reasoning: ReasoningEffort.None,
      maxTokens: suite.BaseMaxTokens,
      maxReasoningHeadroom: suite.HeadroomCap,
    });
    assert.equal(streamMandatoryResult.text, suite.ReplyText);
    assert.equal(streamMandatoryPayloads.length, suite.TwoCalls);
    assert.equal(streamMandatoryPayloads[suite.FirstIndex].max_tokens, suite.BaseMaxTokens);
    assert.equal(streamMandatoryPayloads[suite.SecondIndex].max_tokens, suite.ClampedMinimalTotal);

    const exhaustionPayloads = [];
    let exhaustionAttempts = suite.ZeroCalls;
    const exhaustionClient = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      retryOptions: { delaysMs: suite.NoRetries },
      fetchImpl: async (url, init) => {
        exhaustionAttempts += suite.OneCall;
        exhaustionPayloads.push(JSON.parse(init.body));
        if (exhaustionAttempts === suite.OneCall) {
          return new Response(suite.NullContentLengthBody, {
            status: suite.StatusOk,
            headers: suite.JsonHeaders,
          });
        }
        return new Response(suite.RetrySuccessBody, {
          status: suite.StatusOk,
          headers: suite.JsonHeaders,
        });
      },
    });

    const exhaustionResult = await exhaustionClient.complete({
      model: suite.Model,
      messages: suite.Messages,
      stage: SpendStage.Pedant,
      reasoning: ReasoningEffort.Minimal,
      maxTokens: suite.BaseMaxTokens,
      maxReasoningHeadroom: suite.HeadroomCap,
    });
    assert.equal(exhaustionResult.text, suite.ReplyText);
    assert.equal(exhaustionPayloads.length, suite.TwoCalls);
    assert.equal(exhaustionPayloads[suite.FirstIndex].max_tokens, suite.ClampedMinimalTotal);
    assert.equal(exhaustionPayloads[suite.SecondIndex].max_tokens, suite.BaseMaxTokens);
  });
});

const TASK_D2_FALLBACK_VISIBILITY_SUITE = Object.freeze({
  SuiteName: 'Task D2: OpenRouterClient reasoningFallback visibility, ServerLog warnings, and ReplyLog tagging',
  TestFallbackVisibility: 'marks reasoningFallback, logs serverLog.warn, tags Attempt 2 in ReplyLog with reasoning_fallback, and defaults to false/null on normal completions',
  TestStreamMandatoryWarnAndValidation: 'validates serverLog constructor option and logs openrouter.reasoning_mandatory_retry when stream() retries None -> Minimal',
  TempPrefix: 'worlds-or-d2-fallback-',
  Encoding: 'utf8',
  ApiKey: 'sk-or-test-d2-fallback',
  Model: 'deepseek/deepseek-v4.1-flash-1017',
  CampaignId: 'camp-d2-fallback',
  RunId: 'run-d2-1',
  StatusOk: 200,
  StatusBadRequest: 400,
  JsonHeaders: Object.freeze({ 'content-type': 'application/json' }),
  EventStreamHeaders: Object.freeze({ 'content-type': 'text/event-stream' }),
  NoRetries: Object.freeze([]),
  Zero: 0,
  One: 1,
  Two: 2,
  BaseMaxTokens: 1500,
  HeadroomCap: 4000,
  ExpectedAttemptOneMaxTokens: 5500,
  NormalReplyText: '=== CONTRADICTIONS\n(none)',
  FallbackReplyText: '=== CONTRADICTIONS\nF1 | Mara | eyes | bright blue eyes',
  StreamChunks: Object.freeze([
    'data: {"choices":[{"delta":{"content":"Streamed prose."},"finish_reason":null}]}\n\n',
    'data: {"choices":[{"delta":{},"finish_reason":"stop"}],"usage":{"prompt_tokens":10,"completion_tokens":5,"cost":0.0001}}\n\n',
    'data: [DONE]\n\n',
  ]),
  StreamExpectedText: 'Streamed prose.',
  MandatoryBody: JSON.stringify({ error: { message: 'Reasoning is mandatory for this model.' } }),
  ExhaustedBody: JSON.stringify({
    choices: [{ message: { content: null }, finish_reason: 'length' }],
    usage: { prompt_tokens: 100, completion_tokens: 5500, cost: 0.004 },
  }),
  FallbackSuccessBody: JSON.stringify({
    choices: [{ message: { content: '=== CONTRADICTIONS\nF1 | Mara | eyes | bright blue eyes' }, finish_reason: 'stop' }],
    usage: { prompt_tokens: 100, completion_tokens: 40, cost: 0.0005 },
  }),
  Messages: Object.freeze([Object.freeze({ role: 'user', content: 'Check turn for contradictions.' })]),
  InvalidServerLogs: Object.freeze(['not-an-object', [], {}, { warn: 'not-a-function' }]),
});

describe(TASK_D2_FALLBACK_VISIBILITY_SUITE.SuiteName, () => {
  it(TASK_D2_FALLBACK_VISIBILITY_SUITE.TestFallbackVisibility, async () => {
    const suite = TASK_D2_FALLBACK_VISIBILITY_SUITE;
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), suite.TempPrefix));
    try {
      const replyLog = new ReplyLog({ logDir: tempDir });
      const warnings = [];
      const serverLog = {
        /**
         * @param {string} scope
         * @param {Record<string, unknown>} fields
         * @returns {void}
         */
        warn(scope, fields) {
          warnings.push({ scope, fields });
        },
      };

      const normalClient = new OpenRouterClient({
        apiKeyProvider: () => suite.ApiKey,
        retryOptions: { delaysMs: suite.NoRetries },
        replyLog,
        serverLog,
        fetchImpl: async () => createCompletionResponse(suite.NormalReplyText),
      });
      const normalResult = await normalClient.complete({
        model: suite.Model,
        messages: suite.Messages,
        stage: SpendStage.Pedant,
        campaignId: suite.CampaignId,
        reasoning: ReasoningEffort.Low,
        maxTokens: suite.BaseMaxTokens,
        maxReasoningHeadroom: suite.HeadroomCap,
        logContext: { runId: suite.RunId, action: ReplyLogAction.PedantCheck },
      });
      assert.equal(normalResult.text, suite.NormalReplyText);
      assert.equal(normalResult.reasoningFallback, false);
      assert.equal(normalResult.fallbackFromReasoning, null);
      assert.equal(warnings.length, suite.Zero);

      let attemptCount = suite.Zero;
      const fallbackClient = new OpenRouterClient({
        apiKeyProvider: () => suite.ApiKey,
        retryOptions: { delaysMs: suite.NoRetries },
        replyLog,
        serverLog,
        fetchImpl: async () => {
          attemptCount += suite.One;
          if (attemptCount === suite.One) {
            return new Response(suite.ExhaustedBody, {
              status: suite.StatusOk,
              headers: suite.JsonHeaders,
            });
          }
          return new Response(suite.FallbackSuccessBody, {
            status: suite.StatusOk,
            headers: suite.JsonHeaders,
          });
        },
      });
      const fallbackResult = await fallbackClient.complete({
        model: suite.Model,
        messages: suite.Messages,
        stage: SpendStage.Pedant,
        campaignId: suite.CampaignId,
        reasoning: ReasoningEffort.Low,
        maxTokens: suite.BaseMaxTokens,
        maxReasoningHeadroom: suite.HeadroomCap,
        logContext: { runId: suite.RunId, action: ReplyLogAction.PedantCheck },
      });

      assert.equal(attemptCount, suite.Two);
      assert.equal(fallbackResult.text, suite.FallbackReplyText);
      assert.equal(fallbackResult.reasoningFallback, true);
      assert.equal(fallbackResult.fallbackFromReasoning, ReasoningEffort.Low);
      assert.equal(warnings.length, suite.One);
      assert.deepEqual(warnings[suite.Zero], {
        scope: OpenRouterClient.Settings.LogScopeReasoningFallback,
        fields: {
          model: suite.Model,
          stage: SpendStage.Pedant,
          fromReasoning: ReasoningEffort.Low,
          maxTokens: suite.ExpectedAttemptOneMaxTokens,
        },
      });

      const logFiles = fs.readdirSync(tempDir);
      assert.equal(logFiles.length, suite.One);
      const logLines = fs
        .readFileSync(path.join(tempDir, logFiles[suite.Zero]), suite.Encoding)
        .trim()
        .split(ReplyLog.Settings.Newline)
        .map((lineText) => JSON.parse(lineText));
      const fallbackEntries = logLines.filter((entry) => entry.action === ReplyLogAction.ReasoningFallback);
      assert.equal(fallbackEntries.length, suite.One);
      assert.equal(fallbackEntries[suite.Zero].runId, suite.RunId);
      assert.equal(fallbackEntries[suite.Zero].sampling.reasoning, ReasoningEffort.None);
      assert.equal(fallbackEntries[suite.Zero].reply, suite.FallbackReplyText);
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it(TASK_D2_FALLBACK_VISIBILITY_SUITE.TestStreamMandatoryWarnAndValidation, async () => {
    const suite = TASK_D2_FALLBACK_VISIBILITY_SUITE;
    for (const invalidLog of suite.InvalidServerLogs) {
      assert.throws(
        () => new OpenRouterClient({ apiKeyProvider: () => suite.ApiKey, serverLog: invalidLog }),
        (error) => error instanceof TypeError && error.message === OpenRouterClient.Settings.InvalidServerLogMessage,
      );
    }

    const warnings = [];
    const serverLog = {
      /**
       * @param {string} scope
       * @param {Record<string, unknown>} fields
       * @returns {void}
       */
      warn(scope, fields) {
        warnings.push({ scope, fields });
      },
    };
    let streamAttempts = suite.Zero;
    const streamClient = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      retryOptions: { delaysMs: suite.NoRetries },
      serverLog,
      fetchImpl: async () => {
        streamAttempts += suite.One;
        if (streamAttempts === suite.One) {
          return new Response(suite.MandatoryBody, {
            status: suite.StatusBadRequest,
            headers: suite.JsonHeaders,
          });
        }
        return new Response(createChunkedStream(suite.StreamChunks), {
          status: suite.StatusOk,
          headers: suite.EventStreamHeaders,
        });
      },
    });
    const streamResult = await streamClient.stream({
      model: suite.Model,
      messages: suite.Messages,
      stage: SpendStage.Composer,
      reasoning: ReasoningEffort.None,
      maxTokens: suite.BaseMaxTokens,
    });
    assert.equal(streamAttempts, suite.Two);
    assert.equal(streamResult.text, suite.StreamExpectedText);
    assert.equal(warnings.length, suite.One);
    assert.deepEqual(warnings[suite.Zero], {
      scope: OpenRouterClient.Settings.LogScopeReasoningMandatoryRetry,
      fields: {
        model: suite.Model,
        stage: SpendStage.Composer,
      },
    });
  });
});

const SCENE_IMAGE_OPENROUTER_SUITE = Object.freeze({
  TempPrefix: 'worlds-scene-image-or-',
  CacheFileName: 'openrouter-models-cache.json',
  CatalogUrl: 'https://openrouter.ai/api/v1/models',
  ImagesCatalogUrl: 'https://openrouter.ai/api/v1/images/models',
  EndpointsPrefix: 'https://openrouter.ai/api/v1/models/',
  ImageEndpointsPrefix: 'https://openrouter.ai/api/v1/images/models/',
  EndpointsSuffix: '/endpoints',
  ProviderName: 'TestProvider',
  ProviderSlug: 'test-provider',
  RangeType: 'range',
  MetaProviderName: 'Meta',
  OpenAiProviderName: 'OpenAI',
  GenerationId: 'gen-img-1',
  Utf8: 'utf8',
  EncodingBase64: 'base64',
  ApiKey: 'custom-multimodal-secret-token-999',
  ImageModel: 'google/gemini-2.5-flash-image-preview',
  MuseImageModel: 'meta/muse-image-2',
  TextOnlyImageModel: 'black-forest-labs/flux-1.1-pro',
  RefModelName: 'Gemini Image Ref',
  TextOnlyModelName: 'Flux Text Only',
  ModalityText: 'text',
  ModalityImage: 'image',
  ModalityImagePadded: ' IMAGE ',
  AspectRatioWide: '16:9',
  ImagesUrlSuffix: '/images',
  NowMs: 1_760_000_000_000,
  CreatedTimestamp: 1748372400,
  StaleVersionV4: 4,
  ExpectedVersionV6: 6,
  StatusOk: 200,
  StatusBadRequest: 400,
  StatusNotFound: 404,
  StatusRefusal: 422,
  StatusTooManyRequests: 429,
  StatusBadGateway: 502,
  NotFoundBody: 'not found',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  Nine: 9,
  Ten: 10,
  MuseCompletionTokens: 4175,
  MuseCostUsd: 0.01,
  SpendIdOne: 'spend-img-1',
  ExpectedRefImagesLimitError: 'referenceImages must contain at most 9 entries.',
  LongPromptLength: 3500,
  FillerChar: 'x',
  NoRetries: Object.freeze([]),
  SingleZeroRetry: Object.freeze([0]),
  CampaignId: 'camp-scene-img-1',
  CampaignTitle: 'Harbor Nights',
  PromptPrefix: 'Wide shot of the harbor pier with secret token ',
  PromptPlain: 'Quiet twilight harbor pier.',
  ModerationRejectedPrefix: 'Your request was rejected by our safety moderation system. ',
  ModerationRejectedExact: 'Your request was rejected by our safety moderation system.',
  QuotaExceededMessage: 'Rate limit exceeded due to quota.',
  InsufficientQuotaCode: 'insufficient_quota',
  BadGatewayMessage: 'Bad Gateway',
  ProviderWithKeyPrefix: 'OpenAI via ',
  UrlOnlyImage: 'https://evil.example/ssrf.png',
  SvgMarkup: '<svg xmlns="http://www.w3.org/2000/svg"></svg>',
  MimeWebp: 'image/webp',
  MimePng: 'image/png',
  MimeSvg: 'image/svg+xml',
  WebpHeaderBytes: Object.freeze([0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x20]),
  PngHeaderBytes: Object.freeze([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]),
  EscapedLeakSecretPartA: 'SECRETBASE64PARTA',
  EscapedLeakSecretPartB: 'SECRETBASE64PARTB',
  EscapedRawMetadata: '{"data":[{"b64_json":"SECRETBASE64PARTA\\/SECRETBASE64PARTB"}]}',
  TruncatedSecretBase64: 'iVBORw0KGgoAAAANSUhEUgTRUNCATEDSECRETBASE64PAYLOAD',
  TruncatedBody: '{"created":1748372400,"data":[{"b64_json":"iVBORw0KGgoAAAANSUhEUgTRUNCATEDSECRETBASE64PAYLOAD',
  LineWrappedSecretPartA: 'LINEWRAPPEDSECRETALPHA',
  LineWrappedSecretPartB: 'LINEWRAPPEDSECRETBETA',
  TruncatedWrappedBody: '{"created":1748372400,"data":[{"b64_json":"LINEWRAPPEDSECRETALPHA\\nLINEWRAPPEDSECRETBETA',
  TrailingSlashSecret: 'TRAILINGSLASHSECRETPAYLOAD',
  TruncatedTrailingSlashBody: '{"created":1748372400,"data":[{"b64_json":"TRAILINGSLASHSECRETPAYLOAD\\',
  GoEscapedSecret: 'GOESCAPEDSECRETPAYLOAD',
  GoEscapedErrorBody: '{"error":{"message":"Upstream failure"},"data":[{"b64_json":"GOESCAPEDSECRETPAYLOAD\\u002b\\u003d"}]}',
  MetadataWrappedSecretA: 'METADATAWRAPPEDALPHA',
  MetadataWrappedSecretB: 'METADATAWRAPPEDBETA',
  MetadataWrappedRaw: '{"data":[{"b64_json":"METADATAWRAPPEDALPHA\\nMETADATAWRAPPEDBETA\\u003d"}]}',
  RefCountTwoFragment: 'refCount=2',
  RedactedToken: '[REDACTED]',
  Newline: '\n',
  HeaderXProviderName: 'X-Provider-Name',
  HeaderXGenerationId: 'X-Generation-Id',
  ForbiddenWireKeys: Object.freeze(['modalities', 'n', 'image_config', 'stream', 'response_format', 'resolution', 'size', 'messages']),
  UnknownSymbolDescription: 'unsupportedImageOption',
  ContentTypeJson: Object.freeze({ 'Content-Type': 'application/json' }),
});

describe('ModelCatalog v5 image models and OpenRouterClient multimodal generateImage', () => {
  it('parses image models input_references, invalidates stale v4 cache, persists and hydrates v5 cache', async (testContext) => {
    const suite = SCENE_IMAGE_OPENROUTER_SUITE;
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), suite.TempPrefix));
    testContext.after(() => fs.rmSync(tempDir, { recursive: true, force: true }));
    const cachePath = path.join(tempDir, suite.CacheFileName);

    fs.writeFileSync(
      cachePath,
      JSON.stringify({
        version: suite.StaleVersionV4,
        fetchedAtMs: suite.NowMs,
        fetchedAt: new Date(suite.NowMs).toISOString(),
        models: [{
          id: suite.ImageModel,
          name: suite.RefModelName,
          outputModalities: [suite.ModalityImage],
          providerCount: suite.One,
        }],
        unservedIds: [],
        uncheckedIds: [],
        verdicts: {},
      }),
      suite.Utf8,
    );

    let listCalls = suite.Zero;
    const fakeFetch = async (url) => {
      if (url === suite.CatalogUrl) {
        listCalls += suite.One;
        return new Response(
          JSON.stringify({
            data: [
              {
                id: suite.ImageModel,
                name: suite.RefModelName,
                architecture: {
                  input_modalities: [suite.ModalityText, suite.ModalityImagePadded, suite.ModalityImage],
                  output_modalities: [suite.ModalityText, suite.ModalityImage],
                },
              },
              {
                id: suite.TextOnlyImageModel,
                name: suite.TextOnlyModelName,
                architecture: {
                  output_modalities: [suite.ModalityImage],
                },
              },
            ],
          }),
          { status: suite.StatusOk },
        );
      }
      if (url === suite.ImagesCatalogUrl) {
        return new Response(
          JSON.stringify({
            data: [
              {
                id: suite.ImageModel,
                name: suite.RefModelName,
                architecture: {
                  input_modalities: [suite.ModalityText, suite.ModalityImagePadded, suite.ModalityImage],
                  output_modalities: [suite.ModalityText, suite.ModalityImage],
                },
                supported_parameters: {
                  input_references: { type: suite.RangeType, min: suite.Zero, max: suite.Ten },
                },
              },
              {
                id: suite.TextOnlyImageModel,
                name: suite.TextOnlyModelName,
                architecture: {
                  input_modalities: [suite.ModalityText],
                  output_modalities: [suite.ModalityImage],
                },
              },
            ],
          }),
          { status: suite.StatusOk },
        );
      }
      if (url.startsWith(suite.EndpointsPrefix) && url.endsWith(suite.EndpointsSuffix)) {
        return new Response(JSON.stringify({ data: { endpoints: [{ name: suite.ProviderName }] } }), {
          status: suite.StatusOk,
        });
      }
      if (url.startsWith(suite.ImageEndpointsPrefix) && url.endsWith(suite.EndpointsSuffix)) {
        return new Response(JSON.stringify({ endpoints: [{ provider_slug: suite.ProviderSlug }] }), {
          status: suite.StatusOk,
        });
      }
      return new Response(suite.NotFoundBody, { status: suite.StatusNotFound });
    };

    const catalog = new ModelCatalog({
      cachePath,
      fetchImpl: fakeFetch,
      nowProvider: () => suite.NowMs,
    });
    testContext.after(() => catalog.close());

    assert.equal(catalog.getModel(suite.ImageModel), null);
    await catalog.listModels();
    assert.equal(listCalls, suite.One);

    const refModel = catalog.getModel(suite.ImageModel);
    assert.deepEqual(refModel.inputModalities, [suite.ModalityText, suite.ModalityImage]);
    assert.equal(refModel.supportsImageInput, true);
    assert.equal(refModel.supportsImageOutput, true);
    assert.equal(refModel.maxReferenceImages, suite.Ten);

    const textOnlyModel = catalog.getModel(suite.TextOnlyImageModel);
    assert.deepEqual(textOnlyModel.inputModalities, [suite.ModalityText]);
    assert.equal(textOnlyModel.supportsImageInput, false);
    assert.equal(textOnlyModel.supportsImageOutput, true);
    assert.equal(textOnlyModel.maxReferenceImages, suite.Zero);

    const writtenCache = JSON.parse(fs.readFileSync(cachePath, suite.Utf8));
    assert.equal(writtenCache.version, suite.ExpectedVersionV6);

    const hydrated = new ModelCatalog({
      cachePath,
      fetchImpl: fakeFetch,
      nowProvider: () => suite.NowMs + suite.One,
    });
    testContext.after(() => hydrated.close());

    const hydratedRefModel = hydrated.getModel(suite.ImageModel);
    assert.deepEqual(hydratedRefModel.inputModalities, [suite.ModalityText, suite.ModalityImage]);
    assert.equal(hydratedRefModel.supportsImageInput, true);
    assert.equal(hydratedRefModel.maxReferenceImages, suite.Ten);
    const hydratedTextOnlyModel = hydrated.getModel(suite.TextOnlyImageModel);
    assert.deepEqual(hydratedTextOnlyModel.inputModalities, [suite.ModalityText]);
    assert.equal(hydratedTextOnlyModel.supportsImageInput, false);
    assert.equal(hydratedTextOnlyModel.maxReferenceImages, suite.Zero);
  });

  it('posts POST /api/v1/images with input_references, scrubs b64_json and API keys, records X-Provider-Name, validates MIME/magic, and rejects unknown options', async (testContext) => {
    const suite = SCENE_IMAGE_OPENROUTER_SUITE;
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), suite.TempPrefix));
    testContext.after(() => fs.rmSync(tempDir, { recursive: true, force: true }));
    const replyLog = new ReplyLog({ logDir: tempDir });

    const webpBase64 = Buffer.from(suite.WebpHeaderBytes).toString(suite.EncodingBase64);
    const pngBase64 = Buffer.from(suite.PngHeaderBytes).toString(suite.EncodingBase64);
    const svgBase64 = Buffer.from(suite.SvgMarkup, suite.Utf8).toString(suite.EncodingBase64);

    const capturedCalls = [];
    const client = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      replyLog,
      logRequests: true,
      retryOptions: { delaysMs: suite.NoRetries },
      onSpend: () => ({ id: suite.SpendIdOne }),
      fetchImpl: async (url, init) => {
        capturedCalls.push({ url, body: JSON.parse(init.body) });
        return new Response(
          JSON.stringify({
            created: suite.CreatedTimestamp,
            data: [{ b64_json: pngBase64, media_type: suite.MimePng }],
            usage: {
              prompt_tokens: suite.Zero,
              completion_tokens: suite.MuseCompletionTokens,
              total_tokens: suite.MuseCompletionTokens,
              cost: suite.MuseCostUsd,
            },
          }),
          {
            status: suite.StatusOk,
            headers: {
              ...suite.ContentTypeJson,
              [suite.HeaderXProviderName]: suite.MetaProviderName,
              [suite.HeaderXGenerationId]: suite.GenerationId,
            },
          },
        );
      },
    });

    const museResult = await client.generateImage({
      model: suite.MuseImageModel,
      prompt: suite.PromptPlain,
      aspectRatio: suite.AspectRatioWide,
      campaignId: suite.CampaignId,
    });
    assert.equal(museResult.mimeType, suite.MimePng);
    assert.equal(museResult.dataBase64, pngBase64);
    assert.equal(museResult.byteLength, suite.PngHeaderBytes.length);
    assert.equal(museResult.model, suite.MuseImageModel);
    assert.equal(museResult.usage.promptTokens, suite.Zero);
    assert.equal(museResult.usage.completionTokens, suite.MuseCompletionTokens);
    assert.equal(museResult.usage.costUsd, suite.MuseCostUsd);
    assert.equal(museResult.spendId, suite.SpendIdOne);

    assert.equal(capturedCalls[suite.Zero].url.endsWith(suite.ImagesUrlSuffix), true);
    assert.deepEqual(capturedCalls[suite.Zero].body, {
      model: suite.MuseImageModel,
      prompt: suite.PromptPlain,
      aspect_ratio: suite.AspectRatioWide,
    });
    for (const forbiddenKey of suite.ForbiddenWireKeys) {
      assert.equal(Object.hasOwn(capturedCalls[suite.Zero].body, forbiddenKey), false);
    }

    const longPromptWithSecret = `${suite.PromptPrefix}${suite.ApiKey}${suite.FillerChar.repeat(suite.LongPromptLength)}`;
    await client.generateImage({
      model: suite.ImageModel,
      prompt: longPromptWithSecret,
      aspectRatio: suite.AspectRatioWide,
      maxPromptChars: AvatarImage.Settings.MaxScenePromptChars,
      referenceImages: [
        { mimeType: suite.MimeWebp, dataBase64: webpBase64 },
        { mimeType: suite.MimePng, dataBase64: pngBase64 },
      ],
      campaignId: suite.CampaignId,
      logContext: {
        action: ReplyLogAction.GenerateSceneImage,
        campaignTitle: suite.CampaignTitle,
      },
    });

    const refsBody = capturedCalls[suite.One].body;
    assert.equal(refsBody.prompt, longPromptWithSecret);
    assert.equal(refsBody.aspect_ratio, suite.AspectRatioWide);
    assert.equal(Array.isArray(refsBody.input_references), true);
    assert.equal(refsBody.input_references.length, suite.Two);
    assert.deepEqual(refsBody.input_references[suite.Zero], {
      type: OpenRouterClient.Settings.PartTypeImageUrl,
      image_url: {
        url: `${OpenRouterClient.Settings.DataUriPrefix}${suite.MimeWebp}${OpenRouterClient.Settings.DataUriBase64Separator}${webpBase64}`,
      },
    });
    assert.deepEqual(refsBody.input_references[suite.One], {
      type: OpenRouterClient.Settings.PartTypeImageUrl,
      image_url: {
        url: `${OpenRouterClient.Settings.DataUriPrefix}${suite.MimePng}${OpenRouterClient.Settings.DataUriBase64Separator}${pngBase64}`,
      },
    });
    for (const forbiddenKey of suite.ForbiddenWireKeys) {
      assert.equal(Object.hasOwn(refsBody, forbiddenKey), false);
    }

    const logFiles = fs.readdirSync(tempDir);
    const rawLog = fs.readFileSync(path.join(tempDir, logFiles[suite.Zero]), suite.Utf8);
    assert.equal(rawLog.includes(webpBase64), false);
    assert.equal(rawLog.includes(pngBase64), false);
    assert.equal(rawLog.includes(suite.ApiKey), false);
    assert.equal(rawLog.includes(OpenRouterClient.Settings.ImageDataUriRedacted), true);
    assert.equal(rawLog.includes(suite.RedactedToken), true);
    assert.equal(rawLog.includes(suite.RefCountTwoFragment), true);

    const logLines = rawLog.trim().split(suite.Newline).map((line) => JSON.parse(line));
    assert.equal(logLines[suite.Zero].provider, suite.MetaProviderName);
    const multimodalRecord = logLines[suite.One];
    assert.equal(multimodalRecord.provider, suite.MetaProviderName);
    assert.equal(multimodalRecord.action, ReplyLogAction.GenerateSceneImage);
    assert.equal(multimodalRecord.requestMessages[suite.Zero].content[suite.One].image_url.url, OpenRouterClient.Settings.ImageDataUriRedacted);
    assert.equal(multimodalRecord.requestMessages[suite.Zero].content[suite.Zero].text.includes(suite.ApiKey), false);
    assert.equal(multimodalRecord.requestMessages[suite.Zero].content[suite.Zero].text.includes(suite.RedactedToken), true);

    const nineRefs = Array.from({ length: suite.Nine }, () => ({ mimeType: suite.MimeWebp, dataBase64: webpBase64 }));
    await client.generateImage({
      model: suite.ImageModel,
      prompt: suite.PromptPlain,
      referenceImages: nineRefs,
    });
    assert.equal(Array.isArray(capturedCalls[suite.Two].body.input_references), true);
    assert.equal(capturedCalls[suite.Two].body.input_references.length, suite.Nine);

    const callsBeforeInvalidOptions = capturedCalls.length;
    const unknownSymbol = Symbol(suite.UnknownSymbolDescription);
    await assert.rejects(
      () => client.generateImage({
        model: suite.ImageModel,
        prompt: suite.PromptPlain,
        modalities: [suite.ModalityImage],
      }),
      TypeError,
    );
    await assert.rejects(
      () => client.generateImage({
        model: suite.ImageModel,
        prompt: suite.PromptPlain,
        extraUnsupportedOption: true,
      }),
      TypeError,
    );
    await assert.rejects(
      () => client.generateImage({
        model: suite.ImageModel,
        prompt: suite.PromptPlain,
        [unknownSymbol]: true,
      }),
      TypeError,
    );
    await assert.rejects(
      () => client.generateImage(new Date()),
      TypeError,
    );
    assert.equal(capturedCalls.length, callsBeforeInvalidOptions);

    const tenRefs = Array.from({ length: suite.Ten }, () => ({ mimeType: suite.MimeWebp, dataBase64: webpBase64 }));
    await assert.rejects(
      () => client.generateImage({
        model: suite.ImageModel,
        prompt: suite.PromptPlain,
        referenceImages: tenRefs,
      }),
      (error) => error instanceof RangeError && error.message === suite.ExpectedRefImagesLimitError,
    );
    await assert.rejects(
      () => client.generateImage({
        model: suite.ImageModel,
        prompt: suite.PromptPlain,
        referenceImages: [{ mimeType: suite.MimePng, dataBase64: webpBase64 }],
      }),
      RangeError,
    );
    await assert.rejects(
      () => client.generateImage({
        model: suite.ImageModel,
        prompt: suite.PromptPlain,
        referenceImages: [{ mimeType: suite.MimeWebp, dataBase64: webpBase64, extraKey: true }],
      }),
      TypeError,
    );
    await assert.rejects(
      () => client.generateImage({
        model: suite.ImageModel,
        prompt: suite.PromptPlain,
        referenceImages: suite.PromptPlain,
      }),
      TypeError,
    );

    const missingMimeResponses = [
      { created: suite.CreatedTimestamp, data: [{ b64_json: pngBase64 }] },
      { created: suite.CreatedTimestamp, data: [{ b64_json: webpBase64 }] },
    ];
    let missingMimeIndex = suite.Zero;
    const magicFallbackClient = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      retryOptions: { delaysMs: suite.NoRetries },
      fetchImpl: async () => {
        const body = missingMimeResponses[missingMimeIndex];
        missingMimeIndex += suite.One;
        return {
          ok: true,
          status: suite.StatusOk,
          headers: {},
          /**
           * @returns {Promise<string>}
           */
          text: async () => JSON.stringify(body),
        };
      },
    });
    const inferredPng = await magicFallbackClient.generateImage({
      model: suite.MuseImageModel,
      prompt: suite.PromptPlain,
    });
    assert.equal(inferredPng.mimeType, suite.MimePng);
    assert.equal(inferredPng.dataBase64, pngBase64);

    const inferredWebp = await magicFallbackClient.generateImage({
      model: suite.MuseImageModel,
      prompt: suite.PromptPlain,
    });
    assert.equal(inferredWebp.mimeType, suite.MimeWebp);
    assert.equal(inferredWebp.dataBase64, webpBase64);

    const svgDeclaredClient = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      retryOptions: { delaysMs: suite.NoRetries },
      fetchImpl: async () => new Response(
        JSON.stringify({
          created: suite.CreatedTimestamp,
          data: [{ b64_json: pngBase64, media_type: suite.MimeSvg }],
        }),
        { status: suite.StatusOk, headers: suite.ContentTypeJson },
      ),
    });
    await assert.rejects(
      () => svgDeclaredClient.generateImage({
        model: suite.MuseImageModel,
        prompt: suite.PromptPlain,
      }),
      (error) => error.statusCode === suite.StatusBadGateway && error.retryable === false,
    );

    const svgMissingMimeClient = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      retryOptions: { delaysMs: suite.NoRetries },
      fetchImpl: async () => new Response(
        JSON.stringify({
          created: suite.CreatedTimestamp,
          data: [{ b64_json: svgBase64 }],
        }),
        { status: suite.StatusOk, headers: suite.ContentTypeJson },
      ),
    });
    await assert.rejects(
      () => svgMissingMimeClient.generateImage({
        model: suite.MuseImageModel,
        prompt: suite.PromptPlain,
      }),
      (error) => error.statusCode === suite.StatusBadGateway && error.retryable === false,
    );

    let urlOnlyFetchCount = suite.Zero;
    const urlOnlyClient = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      retryOptions: { delaysMs: suite.NoRetries },
      fetchImpl: async () => {
        urlOnlyFetchCount += suite.One;
        return new Response(
          JSON.stringify({
            created: suite.CreatedTimestamp,
            data: [{ url: suite.UrlOnlyImage }],
          }),
          { status: suite.StatusOk, headers: suite.ContentTypeJson },
        );
      },
    });
    await assert.rejects(
      () => urlOnlyClient.generateImage({
        model: suite.MuseImageModel,
        prompt: suite.PromptPlain,
      }),
      (error) =>
        error.statusCode === suite.StatusBadGateway &&
        error.retryable === false &&
        error.message === OpenRouterClient.Settings.MissingImageMessage,
    );
    assert.equal(urlOnlyFetchCount, suite.One);

    const errorLogDir = fs.mkdtempSync(path.join(os.tmpdir(), suite.TempPrefix));
    testContext.after(() => fs.rmSync(errorLogDir, { recursive: true, force: true }));
    const errorReplyLog = new ReplyLog({ logDir: errorLogDir });
    const moderationErrorClient = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      replyLog: errorReplyLog,
      retryOptions: { delaysMs: suite.NoRetries },
      fetchImpl: async () => new Response(
        JSON.stringify({
          error: {
            code: suite.StatusBadRequest,
            message: `${suite.ModerationRejectedPrefix}${suite.ApiKey}`,
            metadata: { raw: suite.EscapedRawMetadata },
          },
        }),
        {
          status: suite.StatusBadRequest,
          headers: {
            ...suite.ContentTypeJson,
            [suite.HeaderXProviderName]: suite.OpenAiProviderName,
          },
        },
      ),
    });
    await assert.rejects(
      () => moderationErrorClient.generateImage({
        model: suite.MuseImageModel,
        prompt: suite.PromptPlain,
        campaignId: suite.CampaignId,
      }),
      (error) =>
        error.statusCode === suite.StatusRefusal &&
        error.isContentRefusal === true &&
        error.retryable === false &&
        !error.message.includes(suite.ApiKey) &&
        error.message.includes(suite.RedactedToken) &&
        !error.bodyText.includes(suite.EscapedLeakSecretPartA) &&
        !error.bodyText.includes(suite.EscapedLeakSecretPartB),
    );

    const truncatedClient = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      replyLog: errorReplyLog,
      retryOptions: { delaysMs: suite.NoRetries },
      fetchImpl: async () => new Response(suite.TruncatedBody, {
        status: suite.StatusOk,
        headers: {
          ...suite.ContentTypeJson,
          [suite.HeaderXProviderName]: suite.MetaProviderName,
        },
      }),
    });
    await assert.rejects(
      () => truncatedClient.generateImage({
        model: suite.MuseImageModel,
        prompt: suite.PromptPlain,
        campaignId: suite.CampaignId,
      }),
      (error) => error.retryable === false && !error.message.includes(suite.TruncatedSecretBase64),
    );

    const errorLogFiles = fs.readdirSync(errorLogDir);
    const rawErrorLog = fs.readFileSync(path.join(errorLogDir, errorLogFiles[suite.Zero]), suite.Utf8);
    assert.equal(rawErrorLog.includes(suite.ApiKey), false);
    assert.equal(rawErrorLog.includes(suite.EscapedLeakSecretPartA), false);
    assert.equal(rawErrorLog.includes(suite.EscapedLeakSecretPartB), false);
    assert.equal(rawErrorLog.includes(suite.TruncatedSecretBase64), false);
    assert.equal(rawErrorLog.includes(OpenRouterClient.Settings.ImageDataUriRedacted), true);

    const errorLogLines = rawErrorLog.trim().split(suite.Newline).map((line) => JSON.parse(line));
    assert.equal(errorLogLines[suite.Zero].provider, suite.OpenAiProviderName);
    assert.equal(errorLogLines[suite.One].provider, suite.MetaProviderName);
  });

  it('scrubs line-wrapped, Go-escaped, and trailing-backslash b64_json, preserves JSON on data-URI error.metadata.raw, and redacts custom API keys from X-Provider-Name', async (testContext) => {
    const suite = SCENE_IMAGE_OPENROUTER_SUITE;
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), suite.TempPrefix));
    testContext.after(() => fs.rmSync(tempDir, { recursive: true, force: true }));
    const replyLog = new ReplyLog({ logDir: tempDir });
    const webpBase64 = Buffer.from(suite.WebpHeaderBytes).toString(suite.EncodingBase64);
    const dataUri = `${OpenRouterClient.Settings.DataUriPrefix}${suite.MimeWebp}${OpenRouterClient.Settings.DataUriBase64Separator}${webpBase64}`;

    const scrubQueue = [
      () => new Response(suite.TruncatedWrappedBody, {
        status: suite.StatusOk,
        headers: {
          ...suite.ContentTypeJson,
          [suite.HeaderXProviderName]: `${suite.ProviderWithKeyPrefix}${suite.ApiKey}`,
        },
      }),
      () => new Response(suite.TruncatedTrailingSlashBody, {
        status: suite.StatusOk,
        headers: {
          ...suite.ContentTypeJson,
          [suite.HeaderXProviderName]: suite.MetaProviderName,
        },
      }),
      () => new Response(suite.GoEscapedErrorBody, {
        status: suite.StatusBadGateway,
        headers: {
          ...suite.ContentTypeJson,
          [suite.HeaderXProviderName]: suite.MetaProviderName,
        },
      }),
      () => new Response(
        JSON.stringify({
          error: {
            code: suite.StatusBadGateway,
            message: suite.BadGatewayMessage,
            metadata: { raw: suite.MetadataWrappedRaw },
          },
        }),
        {
          status: suite.StatusBadGateway,
          headers: {
            ...suite.ContentTypeJson,
            [suite.HeaderXProviderName]: suite.OpenAiProviderName,
          },
        },
      ),
      () => new Response(
        JSON.stringify({
          error: {
            code: suite.StatusBadRequest,
            message: suite.ModerationRejectedExact,
            metadata: { raw: JSON.stringify({ url: dataUri }) },
          },
        }),
        {
          status: suite.StatusBadRequest,
          headers: {
            ...suite.ContentTypeJson,
            [suite.HeaderXProviderName]: suite.OpenAiProviderName,
          },
        },
      ),
    ];

    const scrubClient = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      replyLog,
      retryOptions: { delaysMs: suite.NoRetries },
      fetchImpl: async () => scrubQueue.shift()(),
    });

    await assert.rejects(
      () => scrubClient.generateImage({
        model: suite.MuseImageModel,
        prompt: suite.PromptPlain,
        campaignId: suite.CampaignId,
      }),
      (error) => error.retryable === false,
    );

    await assert.rejects(
      () => scrubClient.generateImage({
        model: suite.MuseImageModel,
        prompt: suite.PromptPlain,
        campaignId: suite.CampaignId,
      }),
      (error) => error.retryable === false,
    );

    await assert.rejects(
      () => scrubClient.generateImage({
        model: suite.MuseImageModel,
        prompt: suite.PromptPlain,
        campaignId: suite.CampaignId,
      }),
      (error) =>
        !error.bodyText.includes(suite.GoEscapedSecret) &&
        error.bodyText.includes(OpenRouterClient.Settings.ImageDataUriRedacted),
    );

    await assert.rejects(
      () => scrubClient.generateImage({
        model: suite.MuseImageModel,
        prompt: suite.PromptPlain,
        campaignId: suite.CampaignId,
      }),
      (error) =>
        !error.bodyText.includes(suite.MetadataWrappedSecretA) &&
        !error.bodyText.includes(suite.MetadataWrappedSecretB) &&
        error.bodyText.includes(OpenRouterClient.Settings.ImageDataUriRedacted),
    );

    await assert.rejects(
      () => scrubClient.generateImage({
        model: suite.MuseImageModel,
        prompt: suite.PromptPlain,
        campaignId: suite.CampaignId,
      }),
      (error) => {
        const parsedErrorBody = JSON.parse(error.bodyText);
        return (
          error.statusCode === suite.StatusRefusal &&
          error.isContentRefusal === true &&
          error.retryable === false &&
          error.message.includes(suite.ModerationRejectedExact) &&
          !error.bodyText.includes(webpBase64) &&
          parsedErrorBody.error.message === suite.ModerationRejectedExact
        );
      },
    );

    let quotaFetchCount = suite.Zero;
    const quotaClient = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      retryOptions: { delaysMs: suite.SingleZeroRetry },
      fetchImpl: async () => {
        quotaFetchCount += suite.One;
        return new Response(
          JSON.stringify({
            error: {
              code: suite.StatusTooManyRequests,
              message: suite.QuotaExceededMessage,
              metadata: {
                raw: JSON.stringify({
                  code: suite.InsufficientQuotaCode,
                  url: dataUri,
                }),
              },
            },
          }),
          { status: suite.StatusTooManyRequests, headers: suite.ContentTypeJson },
        );
      },
    });
    await assert.rejects(
      () => quotaClient.generateImage({
        model: suite.MuseImageModel,
        prompt: suite.PromptPlain,
      }),
      (error) => error.retryable === false && !error.bodyText.includes(webpBase64),
    );
    assert.equal(quotaFetchCount, suite.One);

    let transientFetchCount = suite.Zero;
    const transientClient = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      retryOptions: { delaysMs: suite.SingleZeroRetry },
      fetchImpl: async () => {
        transientFetchCount += suite.One;
        return new Response(
          JSON.stringify({
            error: {
              code: suite.StatusBadGateway,
              message: suite.BadGatewayMessage,
              metadata: { raw: JSON.stringify({ url: dataUri }) },
            },
          }),
          { status: suite.StatusOk, headers: suite.ContentTypeJson },
        );
      },
    });
    await assert.rejects(
      () => transientClient.generateImage({
        model: suite.MuseImageModel,
        prompt: suite.PromptPlain,
      }),
      (error) => error.retryable === true && !error.bodyText.includes(webpBase64),
    );
    assert.equal(transientFetchCount, suite.Two);

    const logFiles = fs.readdirSync(tempDir);
    const rawLog = fs.readFileSync(path.join(tempDir, logFiles[suite.Zero]), suite.Utf8);
    assert.equal(rawLog.includes(suite.ApiKey), false);
    assert.equal(rawLog.includes(suite.LineWrappedSecretPartA), false);
    assert.equal(rawLog.includes(suite.LineWrappedSecretPartB), false);
    assert.equal(rawLog.includes(suite.TrailingSlashSecret), false);
    assert.equal(rawLog.includes(suite.GoEscapedSecret), false);
    assert.equal(rawLog.includes(suite.MetadataWrappedSecretA), false);
    assert.equal(rawLog.includes(suite.MetadataWrappedSecretB), false);
    assert.equal(rawLog.includes(webpBase64), false);

    const logLines = rawLog.trim().split(suite.Newline).map((line) => JSON.parse(line));
    assert.equal(logLines[suite.Zero].provider.includes(suite.ApiKey), false);
    assert.equal(logLines[suite.Zero].provider.includes(suite.RedactedToken), true);
    assert.equal(logLines[suite.Zero].reply.includes(OpenRouterClient.Settings.ImageDataUriRedacted), true);
    assert.equal(logLines[suite.One].reply.includes(OpenRouterClient.Settings.ImageDataUriRedacted), true);
    assert.equal(logLines[suite.Two].reply.includes(OpenRouterClient.Settings.ImageDataUriRedacted), true);
    assert.equal(logLines[suite.Three].reply.includes(OpenRouterClient.Settings.ImageDataUriRedacted), true);
    assert.equal(logLines[suite.Four].reply.includes(OpenRouterClient.Settings.ImageDataUriRedacted), true);
  });
});

describe('OpenRouterClient captureReasoning writes the hidden thinking to the reply log', () => {
  const suite = Object.freeze({
    ApiKey: 'sk-or-capture-reasoning-key',
    CustomApiKey: 'my-custom-provider-key-987654',
    Model: 'openrouter/test-model',
    Messages: Object.freeze([{ role: 'user', content: 'Which is larger?' }]),
    MaxTokens: 400,
    PromptTokens: 15,
    CompletionTokens: 7,
    StatusOk: 200,
    StatusBadRequest: 400,
    StatusServerError: 500,
    JsonHeaders: Object.freeze({ 'Content-Type': 'application/json' }),
    NoRetries: Object.freeze([]),
    NoCalls: 0,
    TwoRecords: 2,
    RoleAssistant: 'assistant',
    DetailType: 'reasoning.text',
    DetailFormat: 'unknown',
    DetailIndex: 0,
    ReasoningKey: 'reasoning',
    BlankLine: '\n\n',
    FinishStop: 'stop',
    FinishLength: 'length',
    FinishedContent: '399',
    FinishedProvider: 'Sail Research',
    FinishedTokens: 47,
    FinishedText: 'We need answer number only. Need compare 17*23=391, 19*21=399. Larger is 399. They ask "Which is larger... Answer with the number only." So number only 399.',
    RanOutProvider: 'Doubleword',
    RanOutTokens: 20,
    RanOutText: 'We need answer number only. Need determine larger? "Which is larger, 17 times 23',
    DetailTextOne: 'First thought.',
    DetailTextTwo: 'Second thought.',
    NotAnItem: 'not an item',
    SecretPrefix: 'The key is ',
    MandatoryMessage: 'Reasoning is mandatory for this endpoint and cannot be disabled.',
    ServerErrorMessage: 'Upstream failed.',
    NotABoolean: 'yes',
    NoCapture: Object.freeze({ reasoning: null, reasoningTokens: null, provider: null }),
  });

  /**
   * @param {{content: string | null, finishReason: string, provider: string, text: string, reasoningTokens: number, completionTokens: number}} fields
   * @returns {Record<string, unknown>}
   */
  function createAnswerBody({ content, finishReason, provider, text, reasoningTokens, completionTokens }) {
    return {
      provider,
      choices: [{
        finish_reason: finishReason,
        message: {
          role: suite.RoleAssistant,
          content,
          refusal: null,
          reasoning: text,
          reasoning_details: [{ type: suite.DetailType, text, format: suite.DetailFormat, index: suite.DetailIndex }],
        },
      }],
      usage: {
        prompt_tokens: suite.PromptTokens,
        completion_tokens: completionTokens,
        completion_tokens_details: { reasoning_tokens: reasoningTokens },
      },
    };
  }

  /**
   * @returns {Record<string, unknown>}
   */
  function createFinishedBody() {
    return createAnswerBody({
      content: suite.FinishedContent,
      finishReason: suite.FinishStop,
      provider: suite.FinishedProvider,
      text: suite.FinishedText,
      reasoningTokens: suite.FinishedTokens,
      completionTokens: suite.CompletionTokens,
    });
  }

  /**
   * @param {Record<string, unknown>} body
   * @returns {Record<string, unknown>}
   */
  function getMessage(body) {
    const [{ message }] = body.choices;
    return message;
  }

  /**
   * @param {Record<string, unknown>} body
   * @returns {Record<string, unknown>}
   */
  function removeReasoning(body) {
    const message = getMessage(body);
    delete message.reasoning;
    return message;
  }

  /**
   * @param {(body: Record<string, unknown>) => void} edit
   * @returns {Record<string, unknown>}
   */
  function createEditedBody(edit) {
    const body = createFinishedBody();
    edit(body);
    return body;
  }

  /**
   * @param {Record<string, unknown>} body
   * @param {number} [status]
   * @returns {{body: Record<string, unknown>, status: number}}
   */
  function createAnswer(body, status = suite.StatusOk) {
    return { body, status };
  }

  /**
   * @param {Record<string, unknown>} [extra]
   * @returns {Record<string, unknown>}
   */
  function createRequest(extra = {}) {
    return { model: suite.Model, messages: suite.Messages, stage: SpendStage.Pedant, ...extra };
  }

  /**
   * @param {readonly {body: Record<string, unknown>, status: number}[]} answers
   * @param {boolean} [withReplyLog]
   * @param {string} [apiKey]
   * @returns {{client: OpenRouterClient, payloads: Record<string, unknown>[], logDir: string | null}}
   * @throws {Error}
   */
  function createCaptureFixture(answers, withReplyLog = true, apiKey = suite.ApiKey) {
    const payloads = [];
    const logFixture = withReplyLog ? createReplyLogFixture() : null;
    const client = new OpenRouterClient({
      apiKeyProvider: () => apiKey,
      replyLog: logFixture?.replyLog,
      retryOptions: { delaysMs: suite.NoRetries },
      fetchImpl: async (url, init) => {
        const answer = answers[payloads.length];
        payloads.push(JSON.parse(init.body));
        return new Response(JSON.stringify(answer.body), { status: answer.status, headers: suite.JsonHeaders });
      },
    });
    return { client, payloads, logDir: logFixture?.logDir ?? null };
  }

  /**
   * @param {Record<string, unknown>} record
   * @returns {{reasoning: unknown, reasoningTokens: unknown, provider: unknown}}
   */
  function pickCaptureFields(record) {
    const { reasoning, reasoningTokens, provider } = record;
    return { reasoning, reasoningTokens, provider };
  }

  it('asks for the thinking text and logs it with the token count and the provider', async () => {
    const { client, payloads, logDir } = createCaptureFixture([createAnswer(createFinishedBody())]);
    const plain = createCaptureFixture([createAnswer(createFinishedBody())]);

    const result = await client.complete(createRequest({ reasoning: ReasoningEffort.Low, captureReasoning: true }));
    const plainResult = await plain.client.complete(createRequest({ reasoning: ReasoningEffort.Low }));

    const [payload] = payloads;
    assert.deepEqual(payload.reasoning, { effort: ReasoningEffort.Low, exclude: false });
    const record = readSingleRecord(logDir, ReplyLog.Settings.GeneralFileName);
    assert.deepEqual(pickCaptureFields(record), {
      reasoning: suite.FinishedText,
      reasoningTokens: suite.FinishedTokens,
      provider: suite.FinishedProvider,
    });
    assert.equal(record.reply, suite.FinishedContent);
    assert.deepEqual(Object.keys(result).sort(), Object.keys(plainResult).sort());
  });

  it('sends and logs exactly as before without the option', async () => {
    const { client, payloads, logDir } = createCaptureFixture([createAnswer(createFinishedBody())]);

    await client.complete(createRequest({ reasoning: ReasoningEffort.Low }));

    const [payload] = payloads;
    assert.deepEqual(payload.reasoning, { effort: ReasoningEffort.Low, exclude: true });
    assert.deepEqual(pickCaptureFields(readSingleRecord(logDir, ReplyLog.Settings.GeneralFileName)), suite.NoCapture);
  });

  it('keeps the thinking excluded when the client has no reply log', async () => {
    const { client, payloads } = createCaptureFixture([createAnswer(createFinishedBody())], false);

    await client.complete(createRequest({ reasoning: ReasoningEffort.Low, captureReasoning: true }));

    const [payload] = payloads;
    assert.deepEqual(payload.reasoning, { effort: ReasoningEffort.Low, exclude: true });
  });

  it('keeps the thinking excluded when thinking is off, and logs no text even if one arrives', async () => {
    const { client, payloads, logDir } = createCaptureFixture([createAnswer(createFinishedBody())]);

    await client.complete(createRequest({ reasoning: ReasoningEffort.None, captureReasoning: true }));

    const [payload] = payloads;
    assert.deepEqual(payload.reasoning, { effort: ReasoningEffort.None, exclude: true });
    assert.deepEqual(pickCaptureFields(readSingleRecord(logDir, ReplyLog.Settings.GeneralFileName)), {
      reasoning: null,
      reasoningTokens: suite.FinishedTokens,
      provider: suite.FinishedProvider,
    });
  });

  it('sends no reasoning block at the default effort and logs a text that arrives', async () => {
    const { client, payloads, logDir } = createCaptureFixture([createAnswer(createFinishedBody())]);

    await client.complete(createRequest({ captureReasoning: true }));

    const [payload] = payloads;
    assert.equal(suite.ReasoningKey in payload, false);
    assert.equal(readSingleRecord(logDir, ReplyLog.Settings.GeneralFileName).reasoning, suite.FinishedText);
  });

  it('joins the reasoning.text items when the message has no reasoning string', async () => {
    const body = createEditedBody((editedBody) => {
      removeReasoning(editedBody).reasoning_details = [
        { type: suite.DetailType, text: suite.DetailTextOne },
        { type: suite.DetailType, text: suite.DetailTextTwo },
      ];
    });
    const { client, logDir } = createCaptureFixture([createAnswer(body)]);

    await client.complete(createRequest({ reasoning: ReasoningEffort.Low, captureReasoning: true }));

    assert.equal(
      readSingleRecord(logDir, ReplyLog.Settings.GeneralFileName).reasoning,
      [suite.DetailTextOne, suite.DetailTextTwo].join(suite.BlankLine),
    );
  });

  it('logs nulls for whatever the answer lacks and still returns the answer', async () => {
    const withoutText = Object.freeze({
      reasoning: null,
      reasoningTokens: suite.FinishedTokens,
      provider: suite.FinishedProvider,
    });
    const cases = Object.freeze([
      Object.freeze({
        edit: (body) => {
          delete removeReasoning(body).reasoning_details;
        },
        expected: withoutText,
      }),
      Object.freeze({
        edit: (body) => {
          removeReasoning(body).reasoning_details = [suite.NotAnItem, null];
        },
        expected: withoutText,
      }),
      Object.freeze({
        edit: (body) => {
          delete body.usage;
        },
        expected: Object.freeze({
          reasoning: suite.FinishedText,
          reasoningTokens: null,
          provider: suite.FinishedProvider,
        }),
      }),
    ]);

    for (const { edit, expected } of cases) {
      const { client, logDir } = createCaptureFixture([createAnswer(createEditedBody(edit))]);

      const result = await client.complete(createRequest({ reasoning: ReasoningEffort.Low, captureReasoning: true }));

      assert.equal(result.text, suite.FinishedContent);
      assert.deepEqual(pickCaptureFields(readSingleRecord(logDir, ReplyLog.Settings.GeneralFileName)), expected);
    }
  });

  it('logs the cut-off thinking of a run that ran out, and the retry excludes it', async () => {
    const ranOutBody = createAnswerBody({
      content: null,
      finishReason: suite.FinishLength,
      provider: suite.RanOutProvider,
      text: suite.RanOutText,
      reasoningTokens: suite.RanOutTokens,
      completionTokens: suite.RanOutTokens,
    });
    const { client, payloads, logDir } = createCaptureFixture([
      createAnswer(ranOutBody),
      createAnswer(createFinishedBody()),
    ]);

    await client.complete(createRequest({
      reasoning: ReasoningEffort.Low,
      captureReasoning: true,
      maxTokens: suite.MaxTokens,
    }));

    const [firstPayload, secondPayload] = payloads;
    assert.deepEqual(firstPayload.reasoning, { effort: ReasoningEffort.Low, exclude: false });
    assert.deepEqual(secondPayload.reasoning, { effort: ReasoningEffort.None, exclude: true });
    const records = readJsonlRecords(logDir, ReplyLog.Settings.GeneralFileName);
    assert.equal(records.length, suite.TwoRecords);
    const [firstRecord, secondRecord] = records;
    assert.deepEqual(pickCaptureFields(firstRecord), {
      reasoning: suite.RanOutText,
      reasoningTokens: suite.RanOutTokens,
      provider: suite.RanOutProvider,
    });
    assert.equal(firstRecord.reply, JSON.stringify(ranOutBody));
    assert.equal(firstRecord.finishReason, suite.FinishLength);
    assert.equal(firstRecord.errorMessage.startsWith(OpenRouterClient.Settings.ReasoningExhaustedPrefix), true);
    assert.equal(secondRecord.reasoning, null);
    assert.equal(secondRecord.provider, suite.FinishedProvider);
  });

  it('asks for the thinking text on the minimal retry of a model that must think', async () => {
    const mandatoryBody = { error: { message: suite.MandatoryMessage, code: suite.StatusBadRequest } };
    const { client, payloads, logDir } = createCaptureFixture([
      createAnswer(mandatoryBody, suite.StatusBadRequest),
      createAnswer(createFinishedBody()),
    ]);

    await client.complete(createRequest({ reasoning: ReasoningEffort.None, captureReasoning: true }));

    const [firstPayload, secondPayload] = payloads;
    assert.deepEqual(firstPayload.reasoning, { effort: ReasoningEffort.None, exclude: true });
    assert.deepEqual(secondPayload.reasoning, { effort: ReasoningEffort.Minimal, exclude: false });
    const records = readJsonlRecords(logDir, ReplyLog.Settings.GeneralFileName);
    assert.equal(records.length, suite.TwoRecords);
    const [, secondRecord] = records;
    assert.equal(secondRecord.reasoning, suite.FinishedText);
  });

  it('logs no thinking fields for an HTTP error', async () => {
    const errorBody = { error: { message: suite.ServerErrorMessage } };
    const { client, logDir } = createCaptureFixture([createAnswer(errorBody, suite.StatusServerError)]);

    await assert.rejects(() => client.complete(createRequest({
      reasoning: ReasoningEffort.Low,
      captureReasoning: true,
    })));

    assert.deepEqual(pickCaptureFields(readSingleRecord(logDir, ReplyLog.Settings.GeneralFileName)), suite.NoCapture);
  });

  it('redacts the API key inside the thinking text', async () => {
    const body = createEditedBody((editedBody) => {
      getMessage(editedBody).reasoning = `${suite.SecretPrefix}${suite.CustomApiKey}`;
    });
    const { client, logDir } = createCaptureFixture([createAnswer(body)], true, suite.CustomApiKey);

    await client.complete(createRequest({ reasoning: ReasoningEffort.Low, captureReasoning: true }));

    const { reasoning } = readSingleRecord(logDir, ReplyLog.Settings.GeneralFileName);
    assert.equal(reasoning.includes(suite.CustomApiKey), false);
    assert.equal(reasoning.includes(ReplyLog.Settings.RedactedToken), true);
  });

  it('refuses a captureReasoning that is not a boolean, and refuses it on stream()', async () => {
    const { client, payloads } = createCaptureFixture([]);

    await assert.rejects(
      () => client.complete(createRequest({ captureReasoning: suite.NotABoolean })),
      (error) => error instanceof TypeError && error.message === OpenRouterClient.Settings.CaptureReasoningTypeError,
    );
    await assert.rejects(
      () => client.stream(createRequest({ captureReasoning: true })),
      (error) => error instanceof TypeError && error.message === OpenRouterClient.Settings.CaptureReasoningStreamError,
    );

    assert.equal(payloads.length, suite.NoCalls);
  });
});

const WAVE3_PROVIDER_OPTIONS_CLIENT_SUITE = Object.freeze({
  SuiteName: 'Images API Wave 3: OpenRouterClient.generateImage providerOptions wire format, ReplyLog, and validation',
  TestSerializationAndLog: 'serializes provider.options on /images and writes providerOptions to ReplyLog, omitting provider when empty',
  TestValidation: 'throws TypeError before fetching on invalid providerOptions shapes, slugs, unknown inner keys, symbols, or value types',
  TempPrefix: 'worlds-or-wave3-',
  ApiKey: 'test-wave3-secret-key',
  ModelOpenAi: 'openai/gpt-image-2',
  ModelBfl: 'black-forest-labs/flux.2-pro',
  ModelMeta: 'meta/muse-image-2',
  Prompt: 'Moonlit courtyard with lantern shadows.',
  SlugOpenAi: 'openai',
  SlugBfl: 'black-forest-labs',
  SlugBflUs3: 'black-forest-labs/us-3',
  KeyModeration: 'moderation',
  KeySafetyTolerance: 'safety_tolerance',
  ModerationLow: 'low',
  ToleranceFive: 5,
  ProviderKey: 'provider',
  CreatedTimestamp: 1748372400,
  MimePng: 'image/png',
  PngHeaderBytes: Object.freeze([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]),
  EncodingBase64: 'base64',
  Utf8: 'utf8',
  Newline: '\n',
  StatusOk: 200,
  ContentTypeJson: Object.freeze({ 'Content-Type': 'application/json' }),
  NoRetries: Object.freeze([]),
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  BadSlugBlank: '   ',
  BadSlugMultiline: 'openai\nline',
  BadStringEmpty: '   ',
  BadStringMultiline: 'low\nvalue',
  SymbolSlugName: 'badSlugSym',
  SymbolInnerName: 'badInnerSym',
});

describe(WAVE3_PROVIDER_OPTIONS_CLIENT_SUITE.SuiteName, () => {
  it(WAVE3_PROVIDER_OPTIONS_CLIENT_SUITE.TestSerializationAndLog, async (testContext) => {
    const suite = WAVE3_PROVIDER_OPTIONS_CLIENT_SUITE;
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), suite.TempPrefix));
    testContext.after(() => fs.rmSync(tempDir, { recursive: true, force: true }));
    const replyLog = new ReplyLog({ logDir: tempDir });
    const pngBase64 = Buffer.from(suite.PngHeaderBytes).toString(suite.EncodingBase64);
    const capturedBodies = [];

    const client = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      replyLog,
      retryOptions: { delaysMs: suite.NoRetries },
      /**
       * @param {string} requestUrl
       * @param {{body: string}} init
       * @returns {Promise<Response>}
       */
      fetchImpl: async (requestUrl, init) => {
        capturedBodies.push({ requestUrl, body: JSON.parse(init.body) });
        return new Response(
          JSON.stringify({
            created: suite.CreatedTimestamp,
            data: [{ b64_json: pngBase64, media_type: suite.MimePng }],
          }),
          { status: suite.StatusOk, headers: suite.ContentTypeJson },
        );
      },
    });

    await client.generateImage({
      model: suite.ModelOpenAi,
      prompt: suite.Prompt,
      providerOptions: {
        [suite.SlugOpenAi]: { [suite.KeyModeration]: suite.ModerationLow },
      },
    });
    await client.generateImage({
      model: suite.ModelBfl,
      prompt: suite.Prompt,
      providerOptions: {
        [suite.SlugBfl]: { [suite.KeySafetyTolerance]: suite.ToleranceFive },
        [suite.SlugBflUs3]: { [suite.KeySafetyTolerance]: suite.ToleranceFive },
      },
    });
    await client.generateImage({
      model: suite.ModelMeta,
      prompt: suite.Prompt,
      providerOptions: {},
    });

    assert.deepEqual(capturedBodies[suite.Zero].body.provider, {
      options: { [suite.SlugOpenAi]: { [suite.KeyModeration]: suite.ModerationLow } },
    });
    assert.deepEqual(capturedBodies[suite.One].body.provider, {
      options: {
        [suite.SlugBfl]: { [suite.KeySafetyTolerance]: suite.ToleranceFive },
        [suite.SlugBflUs3]: { [suite.KeySafetyTolerance]: suite.ToleranceFive },
      },
    });
    assert.equal(Object.hasOwn(capturedBodies[suite.Two].body, suite.ProviderKey), false);

    const logFiles = fs.readdirSync(tempDir);
    const records = fs
      .readFileSync(path.join(tempDir, logFiles[suite.Zero]), suite.Utf8)
      .trim()
      .split(suite.Newline)
      .map((lineText) => JSON.parse(lineText));
    assert.equal(records.length, suite.Three);
    assert.deepEqual(records[suite.Zero].providerOptions, {
      [suite.SlugOpenAi]: { [suite.KeyModeration]: suite.ModerationLow },
    });
    assert.deepEqual(records[suite.One].providerOptions, {
      [suite.SlugBfl]: { [suite.KeySafetyTolerance]: suite.ToleranceFive },
      [suite.SlugBflUs3]: { [suite.KeySafetyTolerance]: suite.ToleranceFive },
    });
    assert.equal(records[suite.Two].providerOptions, null);
  });

  it(WAVE3_PROVIDER_OPTIONS_CLIENT_SUITE.TestValidation, async () => {
    const suite = WAVE3_PROVIDER_OPTIONS_CLIENT_SUITE;
    let fetchCount = suite.Zero;
    const client = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      retryOptions: { delaysMs: suite.NoRetries },
      fetchImpl: async () => {
        fetchCount += suite.One;
        throw new Error(suite.Prompt);
      },
    });

    const slugSymbol = Symbol(suite.SymbolSlugName);
    const innerSymbol = Symbol(suite.SymbolInnerName);
    const invalidInputs = [
      null,
      [],
      new Date(),
      { [suite.BadSlugBlank]: { [suite.KeyModeration]: suite.ModerationLow } },
      { [suite.BadSlugMultiline]: { [suite.KeyModeration]: suite.ModerationLow } },
      { [slugSymbol]: { [suite.KeyModeration]: suite.ModerationLow } },
      { [suite.SlugOpenAi]: null },
      { [suite.SlugOpenAi]: [] },
      { [suite.SlugOpenAi]: { unknownKey: suite.ModerationLow } },
      { [suite.SlugOpenAi]: { [innerSymbol]: suite.ModerationLow } },
      { [suite.SlugOpenAi]: { [suite.KeyModeration]: suite.BadStringEmpty } },
      { [suite.SlugOpenAi]: { [suite.KeyModeration]: suite.BadStringMultiline } },
      { [suite.SlugOpenAi]: { [suite.KeyModeration]: true } },
      { [suite.SlugOpenAi]: { [suite.KeyModeration]: null } },
      { [suite.SlugBfl]: { [suite.KeySafetyTolerance]: Number.NaN } },
      { [suite.SlugBfl]: { [suite.KeySafetyTolerance]: Number.POSITIVE_INFINITY } },
    ];

    for (const invalidProviderOptions of invalidInputs) {
      await assert.rejects(
        () => client.generateImage({
          model: suite.ModelOpenAi,
          prompt: suite.Prompt,
          providerOptions: invalidProviderOptions,
        }),
        TypeError,
      );
    }
    assert.equal(fetchCount, suite.Zero);
  });
});

const IMAGE_SERVER_LOG_SUITE = Object.freeze({
  SuiteName: 'OpenRouterClient.generateImage ServerLog lifecycle logging',
  TestRequestBeforeFetchAndSuccessResponse: 'emits image_request before fetch resolves without leaking prompt, refs, or key, then emits image_response on 2xx',
  TestRetryLifecycleOn502: 'emits image_response WARN and image_retry WARN on 502 before attempt 2 request and response',
  TestWarnResponsesAndRedactionAcrossFailures: 'emits image_response WARN on refusal, malformed JSON, invalid shape, missing b64_json, invalid image, network error, and text read abort with key redaction and payload scrubbing',
  TestMinimalWarnOnlyServerLog: 'works cleanly when serverLog provides only warn() without info()',
  LevelInfo: 'info',
  LevelWarn: 'warn',
  CustomApiKey: 'custom-non-or-secret-token-4242',
  BaseUrl: 'https://images-log.example/api/v1/',
  ExpectedImagesUrl: 'https://images-log.example/api/v1/images',
  ModelOpenAi: 'openai/gpt-image-2',
  SecretPromptText: 'Classified courtyard portrait prompt should never hit ServerLog.',
  AspectRatioWide: '16:9',
  SlugOpenAi: 'openai',
  KeyModeration: 'moderation',
  ModerationLow: 'low',
  ProviderOpenAi: 'OpenAI',
  ProviderWithKeyPrefix: 'UpstreamProvider/',
  HeaderXProviderName: 'x-provider-name',
  ContentTypeJson: Object.freeze({ 'Content-Type': 'application/json' }),
  MimePng: 'image/png',
  PngHeaderBytes: Object.freeze([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]),
  EncodingBase64: 'base64',
  EncodingUtf8: 'utf8',
  NumberType: 'number',
  StringType: 'string',
  RedactedToken: '[REDACTED]',
  LeakB64Payload: 'SECRET_BASE64_IMAGE_PAYLOAD_9999',
  InvalidImageBase64: 'bm90LWEtdmFsaWQtcG5n',
  ModerationMessage: 'Request rejected by safety moderation system',
  BadGatewayMessage: 'Upstream gateway error',
  NetworkErrorPrefix: 'socket hang up for ',
  TextReadAbortMessage: 'Aborted while reading body',
  InvalidShapeBody: '[]',
  CreatedTimestamp: 1748372400,
  StatusOk: 200,
  StatusBadRequest: 400,
  StatusUnprocessableEntity: 422,
  StatusBadGateway: 502,
  NoRetries: Object.freeze([]),
  SingleRetryDelay: Object.freeze([25]),
  RetryDelayMs: 25,
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  Five: 5,
  B64JsonPrefix: '{"b64_json":"',
  B64JsonSuffix: '"}',
  SpaceSeparator: ' ',
});

/**
 * @param {Array<{level: string, scope: string, fields: Record<string, unknown>}>} events
 * @returns {{level: string, scope: string, fields: Record<string, unknown>} | undefined}
 */
function latestImageResponseEvent(events) {
  return events
    .filter((eventEntry) => eventEntry.scope === OpenRouterClient.Settings.LogScopeImageResponse)
    .at(-IMAGE_SERVER_LOG_SUITE.One);
}

/**
 * @returns {{serverLog: {info: (scope: string, fields?: Record<string, unknown>) => void, warn: (scope: string, fields?: Record<string, unknown>) => void}, events: Array<{level: string, scope: string, fields: Record<string, unknown>}>}}
 */
function createImageServerLogRecorder() {
  const events = [];
  const serverLog = {
    /**
     * @param {string} scope
     * @param {Record<string, unknown>} [fields]
     * @returns {void}
     */
    info(scope, fields = {}) {
      events.push({ level: IMAGE_SERVER_LOG_SUITE.LevelInfo, scope, fields });
    },
    /**
     * @param {string} scope
     * @param {Record<string, unknown>} [fields]
     * @returns {void}
     */
    warn(scope, fields = {}) {
      events.push({ level: IMAGE_SERVER_LOG_SUITE.LevelWarn, scope, fields });
    },
  };
  return { serverLog, events };
}

describe(IMAGE_SERVER_LOG_SUITE.SuiteName, () => {
  it(IMAGE_SERVER_LOG_SUITE.TestRequestBeforeFetchAndSuccessResponse, async () => {
    const suite = IMAGE_SERVER_LOG_SUITE;
    const { serverLog, events } = createImageServerLogRecorder();
    const pngBase64 = Buffer.from(suite.PngHeaderBytes).toString(suite.EncodingBase64);
    const providerOptions = { [suite.SlugOpenAi]: { [suite.KeyModeration]: suite.ModerationLow } };
    let sawRequestEventBeforeFetchResolved = false;

    const client = new OpenRouterClient({
      apiKeyProvider: () => suite.CustomApiKey,
      baseUrl: suite.BaseUrl,
      serverLog,
      retryOptions: { delaysMs: suite.NoRetries },
      /**
       * @param {string} requestUrl
       * @param {{body: string}} init
       * @returns {Promise<Response>}
       */
      fetchImpl: async (requestUrl, init) => {
        assert.equal(requestUrl, suite.ExpectedImagesUrl);
        assert.equal(events.length, suite.One);
        assert.equal(events[suite.Zero].level, suite.LevelInfo);
        assert.equal(events[suite.Zero].scope, OpenRouterClient.Settings.LogScopeImageRequest);
        const expectedPayloadBytes = Buffer.byteLength(init.body, suite.EncodingUtf8);
        assert.deepEqual(events[suite.Zero].fields, {
          action: ReplyLogAction.GenerateSceneImage,
          model: suite.ModelOpenAi,
          url: suite.ExpectedImagesUrl,
          attempt: suite.One,
          aspectRatio: suite.AspectRatioWide,
          promptChars: suite.SecretPromptText.length,
          refCount: suite.One,
          payloadBytes: expectedPayloadBytes,
          providerOptions,
        });
        const serializedRequestLog = JSON.stringify(events[suite.Zero].fields);
        assert.equal(serializedRequestLog.includes(suite.SecretPromptText), false);
        assert.equal(serializedRequestLog.includes(pngBase64), false);
        assert.equal(serializedRequestLog.includes(suite.CustomApiKey), false);
        sawRequestEventBeforeFetchResolved = true;

        return new Response(
          JSON.stringify({
            created: suite.CreatedTimestamp,
            data: [{ b64_json: pngBase64, media_type: suite.MimePng }],
          }),
          {
            status: suite.StatusOk,
            headers: {
              ...suite.ContentTypeJson,
              [suite.HeaderXProviderName]: suite.ProviderOpenAi,
            },
          },
        );
      },
    });

    const generated = await client.generateImage({
      model: suite.ModelOpenAi,
      prompt: suite.SecretPromptText,
      aspectRatio: suite.AspectRatioWide,
      referenceImages: [{ mimeType: suite.MimePng, dataBase64: pngBase64 }],
      providerOptions,
      logContext: { action: ReplyLogAction.GenerateSceneImage },
    });

    assert.equal(sawRequestEventBeforeFetchResolved, true);
    assert.equal(generated.byteLength, suite.PngHeaderBytes.length);
    assert.equal(events.length, suite.Two);
    const responseEvent = events[suite.One];
    assert.equal(responseEvent.level, suite.LevelInfo);
    assert.equal(responseEvent.scope, OpenRouterClient.Settings.LogScopeImageResponse);
    assert.equal(responseEvent.fields.action, ReplyLogAction.GenerateSceneImage);
    assert.equal(responseEvent.fields.model, suite.ModelOpenAi);
    assert.equal(responseEvent.fields.attempt, suite.One);
    assert.equal(responseEvent.fields.status, suite.StatusOk);
    assert.equal(responseEvent.fields.provider, suite.ProviderOpenAi);
    assert.equal(responseEvent.fields.mimeType, suite.MimePng);
    assert.equal(responseEvent.fields.bytes, suite.PngHeaderBytes.length);
    assert.equal(typeof responseEvent.fields.durationMs, suite.NumberType);
    assert.equal(responseEvent.fields.durationMs >= suite.Zero, true);
  });

  it(IMAGE_SERVER_LOG_SUITE.TestRetryLifecycleOn502, async () => {
    const suite = IMAGE_SERVER_LOG_SUITE;
    const { serverLog, events } = createImageServerLogRecorder();
    const pngBase64 = Buffer.from(suite.PngHeaderBytes).toString(suite.EncodingBase64);
    let fetchCalls = suite.Zero;
    let sawRetryBeforeAttemptTwo = false;

    const client = new OpenRouterClient({
      apiKeyProvider: () => suite.CustomApiKey,
      baseUrl: suite.BaseUrl,
      serverLog,
      retryOptions: {
        delaysMs: suite.SingleRetryDelay,
        /**
         * @returns {Promise<void>}
         */
        wait: async () => {},
      },
      /**
       * @returns {Promise<Response>}
       */
      fetchImpl: async () => {
        fetchCalls += suite.One;
        if (fetchCalls === suite.One) {
          const retryErrorMessage = [
            suite.BadGatewayMessage,
            suite.CustomApiKey,
            `${suite.B64JsonPrefix}${suite.LeakB64Payload}${suite.B64JsonSuffix}`,
          ].join(suite.SpaceSeparator);
          return new Response(
            JSON.stringify({ error: { message: retryErrorMessage } }),
            {
              status: suite.StatusBadGateway,
              headers: {
                ...suite.ContentTypeJson,
                [suite.HeaderXProviderName]: suite.ProviderOpenAi,
              },
            },
          );
        }
        assert.equal(events.length, suite.Four);
        assert.equal(events[suite.Two].level, suite.LevelWarn);
        assert.equal(events[suite.Two].scope, OpenRouterClient.Settings.LogScopeImageRetry);
        assert.equal(events[suite.Three].level, suite.LevelInfo);
        assert.equal(events[suite.Three].scope, OpenRouterClient.Settings.LogScopeImageRequest);
        assert.equal(events[suite.Three].fields.attempt, suite.Two);
        sawRetryBeforeAttemptTwo = true;

        return new Response(
          JSON.stringify({
            created: suite.CreatedTimestamp,
            data: [{ b64_json: pngBase64, media_type: suite.MimePng }],
          }),
          {
            status: suite.StatusOk,
            headers: {
              ...suite.ContentTypeJson,
              [suite.HeaderXProviderName]: suite.ProviderOpenAi,
            },
          },
        );
      },
    });

    await client.generateImage({
      model: suite.ModelOpenAi,
      prompt: suite.SecretPromptText,
    });

    assert.equal(fetchCalls, suite.Two);
    assert.equal(sawRetryBeforeAttemptTwo, true);
    assert.equal(events.length, suite.Five);

    assert.equal(events[suite.Zero].scope, OpenRouterClient.Settings.LogScopeImageRequest);
    assert.equal(events[suite.Zero].fields.attempt, suite.One);
    assert.equal(events[suite.Zero].fields.action, ReplyLogAction.GenerateAvatar);

    assert.equal(events[suite.One].level, suite.LevelWarn);
    assert.equal(events[suite.One].scope, OpenRouterClient.Settings.LogScopeImageResponse);
    assert.equal(events[suite.One].fields.attempt, suite.One);
    assert.equal(events[suite.One].fields.status, suite.StatusBadGateway);
    assert.equal(String(events[suite.One].fields.error).includes(suite.CustomApiKey), false);
    assert.equal(String(events[suite.One].fields.error).includes(suite.LeakB64Payload), false);

    assert.equal(events[suite.Two].level, suite.LevelWarn);
    assert.equal(events[suite.Two].scope, OpenRouterClient.Settings.LogScopeImageRetry);
    assert.equal(events[suite.Two].fields.action, ReplyLogAction.GenerateAvatar);
    assert.equal(events[suite.Two].fields.model, suite.ModelOpenAi);
    assert.equal(events[suite.Two].fields.attempt, suite.One);
    assert.equal(events[suite.Two].fields.maxRetries, suite.One);
    assert.equal(events[suite.Two].fields.delayMs, suite.RetryDelayMs);
    assert.equal(String(events[suite.Two].fields.reason).includes(suite.CustomApiKey), false);
    assert.equal(String(events[suite.Two].fields.reason).includes(suite.LeakB64Payload), false);

    assert.equal(events[suite.Three].level, suite.LevelInfo);
    assert.equal(events[suite.Three].scope, OpenRouterClient.Settings.LogScopeImageRequest);
    assert.equal(events[suite.Three].fields.attempt, suite.Two);

    assert.equal(events[suite.Four].level, suite.LevelInfo);
    assert.equal(events[suite.Four].scope, OpenRouterClient.Settings.LogScopeImageResponse);
    assert.equal(events[suite.Four].fields.attempt, suite.Two);
    assert.equal(events[suite.Four].fields.status, suite.StatusOk);
    assert.equal(events[suite.Four].fields.mimeType, suite.MimePng);
    assert.equal(events[suite.Four].fields.bytes, suite.PngHeaderBytes.length);
  });

  it(IMAGE_SERVER_LOG_SUITE.TestWarnResponsesAndRedactionAcrossFailures, async () => {
    const suite = IMAGE_SERVER_LOG_SUITE;
    const { serverLog, events } = createImageServerLogRecorder();
    const leakedProviderHeader = `${suite.ProviderWithKeyPrefix}${suite.CustomApiKey}`;
    const openAiJsonHeaders = {
      ...suite.ContentTypeJson,
      [suite.HeaderXProviderName]: suite.ProviderOpenAi,
    };
    const leakedJsonHeaders = {
      ...suite.ContentTypeJson,
      [suite.HeaderXProviderName]: leakedProviderHeader,
    };
    const refusalErrorText = [
      suite.ModerationMessage,
      suite.CustomApiKey,
      `${suite.B64JsonPrefix}${suite.LeakB64Payload}${suite.B64JsonSuffix}`,
    ].join(suite.SpaceSeparator);
    const malformedBody = `${suite.B64JsonPrefix}${suite.LeakB64Payload}${suite.CustomApiKey}`;
    const networkErrorMessage = `${suite.NetworkErrorPrefix}${suite.CustomApiKey}${suite.SpaceSeparator}${suite.B64JsonPrefix}${suite.LeakB64Payload}${suite.B64JsonSuffix}`;

    const scenarioQueue = [
      () => new Response(
        JSON.stringify({ error: { message: refusalErrorText } }),
        {
          status: suite.StatusBadRequest,
          headers: leakedJsonHeaders,
        },
      ),
      () => new Response(malformedBody, {
        status: suite.StatusOk,
        headers: leakedJsonHeaders,
      }),
      () => new Response(suite.InvalidShapeBody, {
        status: suite.StatusOk,
        headers: openAiJsonHeaders,
      }),
      () => new Response(JSON.stringify({ data: [{}] }), {
        status: suite.StatusOk,
        headers: openAiJsonHeaders,
      }),
      () => new Response(
        JSON.stringify({
          data: [{ b64_json: suite.InvalidImageBase64, media_type: suite.MimePng }],
        }),
        {
          status: suite.StatusOk,
          headers: openAiJsonHeaders,
        },
      ),
      () => {
        throw new TypeError(networkErrorMessage);
      },
      () => ({
        status: suite.StatusOk,
        ok: true,
        headers: new Headers({ [suite.HeaderXProviderName]: suite.ProviderOpenAi }),
        /**
         * @returns {Promise<string>}
         * @throws {AbortError}
         */
        text: async () => {
          throw new AbortError(suite.TextReadAbortMessage);
        },
      }),
    ];

    const client = new OpenRouterClient({
      apiKeyProvider: () => suite.CustomApiKey,
      baseUrl: suite.BaseUrl,
      serverLog,
      retryOptions: { delaysMs: suite.NoRetries },
      /**
       * @returns {Promise<Response>}
       */
      fetchImpl: async () => scenarioQueue.shift()(),
    });

    await assert.rejects(
      () => client.generateImage({ model: suite.ModelOpenAi, prompt: suite.SecretPromptText }),
      (error) => error.statusCode === suite.StatusUnprocessableEntity && error.isContentRefusal === true,
    );
    const refusalWarn = latestImageResponseEvent(events);
    assert.equal(refusalWarn.level, suite.LevelWarn);
    assert.equal(refusalWarn.fields.status, suite.StatusBadRequest);
    assert.equal(String(refusalWarn.fields.provider).includes(suite.CustomApiKey), false);
    assert.equal(String(refusalWarn.fields.provider).includes(suite.RedactedToken), true);
    assert.equal(String(refusalWarn.fields.error).includes(suite.CustomApiKey), false);
    assert.equal(String(refusalWarn.fields.error).includes(suite.RedactedToken), true);
    assert.equal(String(refusalWarn.fields.error).includes(suite.LeakB64Payload), false);
    assert.equal(String(refusalWarn.fields.error).includes(OpenRouterClient.Settings.ImageDataUriRedacted), true);

    await assert.rejects(
      () => client.generateImage({ model: suite.ModelOpenAi, prompt: suite.SecretPromptText }),
      (error) => error.retryable === false,
    );
    const malformedWarn = latestImageResponseEvent(events);
    assert.equal(malformedWarn.level, suite.LevelWarn);
    assert.equal(malformedWarn.fields.status, suite.StatusOk);
    assert.equal(String(malformedWarn.fields.provider).includes(suite.CustomApiKey), false);
    assert.equal(String(malformedWarn.fields.provider).includes(suite.RedactedToken), true);
    assert.equal(String(malformedWarn.fields.error).startsWith(OpenRouterClient.Settings.MalformedJsonPrefix), true);
    assert.equal(String(malformedWarn.fields.error).includes(suite.CustomApiKey), false);
    assert.equal(String(malformedWarn.fields.error).includes(suite.LeakB64Payload), false);

    await assert.rejects(
      () => client.generateImage({ model: suite.ModelOpenAi, prompt: suite.SecretPromptText }),
      (error) => error.message === OpenRouterClient.Settings.InvalidResponseShapeMessage,
    );
    const invalidShapeWarn = latestImageResponseEvent(events);
    assert.equal(invalidShapeWarn.level, suite.LevelWarn);
    assert.equal(invalidShapeWarn.fields.status, suite.StatusOk);
    assert.equal(invalidShapeWarn.fields.error, OpenRouterClient.Settings.InvalidResponseShapeMessage);

    await assert.rejects(
      () => client.generateImage({ model: suite.ModelOpenAi, prompt: suite.SecretPromptText }),
      (error) => error.message === OpenRouterClient.Settings.MissingImageMessage,
    );
    const missingImageWarn = latestImageResponseEvent(events);
    assert.equal(missingImageWarn.level, suite.LevelWarn);
    assert.equal(missingImageWarn.fields.status, suite.StatusOk);
    assert.equal(missingImageWarn.fields.error, OpenRouterClient.Settings.MissingImageMessage);

    await assert.rejects(
      () => client.generateImage({ model: suite.ModelOpenAi, prompt: suite.SecretPromptText }),
      (error) => error.statusCode === suite.StatusBadGateway,
    );
    const invalidImageWarn = latestImageResponseEvent(events);
    assert.equal(invalidImageWarn.level, suite.LevelWarn);
    assert.equal(invalidImageWarn.fields.status, suite.StatusOk);
    assert.equal(invalidImageWarn.fields.provider, suite.ProviderOpenAi);
    assert.equal(typeof invalidImageWarn.fields.error, suite.StringType);
    assert.equal(invalidImageWarn.fields.error.length > suite.Zero, true);

    await assert.rejects(
      () => client.generateImage({ model: suite.ModelOpenAi, prompt: suite.SecretPromptText }),
      (error) => !error.message.includes(suite.CustomApiKey),
    );
    const networkWarn = latestImageResponseEvent(events);
    assert.equal(networkWarn.level, suite.LevelWarn);
    assert.equal(networkWarn.fields.status, null);
    assert.equal(networkWarn.fields.provider, null);
    assert.equal(String(networkWarn.fields.error).includes(suite.CustomApiKey), false);
    assert.equal(String(networkWarn.fields.error).includes(suite.RedactedToken), true);
    assert.equal(String(networkWarn.fields.error).includes(suite.LeakB64Payload), false);
    assert.equal(String(networkWarn.fields.error).includes(OpenRouterClient.Settings.ImageDataUriRedacted), true);

    await assert.rejects(
      () => client.generateImage({ model: suite.ModelOpenAi, prompt: suite.SecretPromptText }),
      (error) => AbortError.is(error),
    );
    const textAbortWarn = latestImageResponseEvent(events);
    assert.equal(textAbortWarn.level, suite.LevelWarn);
    assert.equal(textAbortWarn.fields.status, suite.StatusOk);
    assert.equal(textAbortWarn.fields.provider, suite.ProviderOpenAi);
    assert.equal(textAbortWarn.fields.error, suite.TextReadAbortMessage);
  });

  it(IMAGE_SERVER_LOG_SUITE.TestMinimalWarnOnlyServerLog, async () => {
    const suite = IMAGE_SERVER_LOG_SUITE;
    const pngBase64 = Buffer.from(suite.PngHeaderBytes).toString(suite.EncodingBase64);
    const warnings = [];
    const minimalServerLog = {
      /**
       * @param {string} scope
       * @param {Record<string, unknown>} [fields]
       * @returns {void}
       */
      warn(scope, fields = {}) {
        warnings.push({ scope, fields });
      },
    };
    let fetchCalls = suite.Zero;

    const client = new OpenRouterClient({
      apiKeyProvider: () => suite.CustomApiKey,
      serverLog: minimalServerLog,
      retryOptions: { delaysMs: suite.NoRetries },
      /**
       * @returns {Promise<Response>}
       */
      fetchImpl: async () => {
        fetchCalls += suite.One;
        if (fetchCalls === suite.One) {
          return new Response(
            JSON.stringify({
              created: suite.CreatedTimestamp,
              data: [{ b64_json: pngBase64, media_type: suite.MimePng }],
            }),
            { status: suite.StatusOk, headers: suite.ContentTypeJson },
          );
        }
        return new Response(
          JSON.stringify({ error: { message: suite.ModerationMessage } }),
          { status: suite.StatusBadRequest, headers: suite.ContentTypeJson },
        );
      },
    });

    const okResult = await client.generateImage({
      model: suite.ModelOpenAi,
      prompt: suite.SecretPromptText,
    });
    assert.equal(okResult.mimeType, suite.MimePng);
    assert.equal(warnings.length, suite.Zero);

    await assert.rejects(
      () => client.generateImage({
        model: suite.ModelOpenAi,
        prompt: suite.SecretPromptText,
      }),
      (error) => error.statusCode === suite.StatusUnprocessableEntity,
    );
    assert.equal(warnings.length, suite.One);
    assert.equal(warnings[suite.Zero].scope, OpenRouterClient.Settings.LogScopeImageResponse);
    assert.equal(warnings[suite.Zero].fields.status, suite.StatusBadRequest);
  });
});

const LARGE_IMAGE_PAYLOAD_SUITE = Object.freeze({
  SuiteName: 'OpenRouterClient.generateImage multi-MB payload decoding and scrubbing',
  TestLargeSeedreamSuccessAndErrorScrub: 'decodes 3 MB seedream-5-5 PNG cleanly and scrubs 3 MB b64_json and data URIs on 502 and truncated 200 without stack overflow',
  TempPrefix: 'worlds-large-image-or-',
  ModelSeedream: 'bytedance-seed/seedream-5-5',
  ProviderByteDance: 'ByteDance',
  BaseUrl: 'https://images-large.example/api/v1/',
  ApiKey: 'custom-large-image-secret-key-777',
  PromptText: 'Detailed 2K oil painting of a mountain observatory at dusk.',
  HeaderXProviderName: 'x-provider-name',
  ContentTypeJson: Object.freeze({ 'Content-Type': 'application/json' }),
  MimePng: 'image/png',
  PngHeaderBytes: Object.freeze([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]),
  LargePngBytes: 3 * 1024 * 1024,
  FillByte: 0x42,
  MidMarkerText: 'MID_SEEDREAM_3MB_MARKER_01',
  EndMarkerText: 'END_SEEDREAM_3MB_MARKER_99',
  ProbeLength: 48,
  Base64WrapWidth: 76,
  EncodingBase64: 'base64',
  EncodingUtf8: 'utf8',
  Newline: '\n',
  EscapedNewline: '\\n',
  CreatedTimestamp: 1748372400,
  StatusOk: 200,
  StatusBadGateway: 502,
  BadGatewayMessage: 'Upstream provider returned malformed image envelope',
  TruncatedDataUriPrefix: '{"preview":"',
  TruncatedB64Prefix: '","data":[{"b64_json":"',
  NoRetries: Object.freeze([]),
  Zero: 0,
  Two: 2,
});

describe(LARGE_IMAGE_PAYLOAD_SUITE.SuiteName, () => {
  it(LARGE_IMAGE_PAYLOAD_SUITE.TestLargeSeedreamSuccessAndErrorScrub, async (testContext) => {
    const suite = LARGE_IMAGE_PAYLOAD_SUITE;
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), suite.TempPrefix));
    testContext.after(() => fs.rmSync(tempDir, { recursive: true, force: true }));
    const replyLog = new ReplyLog({ logDir: tempDir });
    const { serverLog, events } = createImageServerLogRecorder();

    const largePngBuffer = Buffer.alloc(suite.LargePngBytes, suite.FillByte);
    Buffer.from(suite.PngHeaderBytes).copy(largePngBuffer, suite.Zero);
    const midMarkerBytes = Buffer.from(suite.MidMarkerText, suite.EncodingUtf8);
    const endMarkerBytes = Buffer.from(suite.EndMarkerText, suite.EncodingUtf8);
    const midByteOffset = Math.floor(suite.LargePngBytes / suite.Two);
    midMarkerBytes.copy(largePngBuffer, midByteOffset);
    endMarkerBytes.copy(largePngBuffer, suite.LargePngBytes - endMarkerBytes.length);

    const largePngBase64 = largePngBuffer.toString(suite.EncodingBase64);
    const probeStart = largePngBase64.slice(suite.Zero, suite.ProbeLength);
    const midBase64Offset = Math.floor(largePngBase64.length / suite.Two);
    const probeMid = largePngBase64.slice(midBase64Offset, midBase64Offset + suite.ProbeLength);
    const probeEnd = largePngBase64.slice(largePngBase64.length - suite.ProbeLength);

    const wrappedLines = [];
    for (let offset = suite.Zero; offset < largePngBase64.length; offset += suite.Base64WrapWidth) {
      wrappedLines.push(largePngBase64.slice(offset, offset + suite.Base64WrapWidth));
    }
    const wrappedBase64 = wrappedLines.join(suite.Newline);
    const largeDataUri = `${OpenRouterClient.Settings.DataUriPrefix}${suite.MimePng}${OpenRouterClient.Settings.DataUriBase64Separator}${largePngBase64}`;
    const rawMetadataJson = JSON.stringify({
      data: [{ b64_json: wrappedBase64 }],
      preview: largeDataUri,
    });
    const badGatewayBody = JSON.stringify({
      error: {
        code: suite.StatusBadGateway,
        message: suite.BadGatewayMessage,
        metadata: { raw: rawMetadataJson },
      },
      data: [{ b64_json: wrappedBase64 }],
    });
    const truncatedOkBody = `${suite.TruncatedDataUriPrefix}${largeDataUri}${suite.TruncatedB64Prefix}${wrappedBase64.replaceAll(suite.Newline, suite.EscapedNewline)}`;

    const responseHeaders = {
      ...suite.ContentTypeJson,
      [suite.HeaderXProviderName]: suite.ProviderByteDance,
    };
    const scenarioQueue = [
      () => new Response(
        JSON.stringify({
          created: suite.CreatedTimestamp,
          data: [{ b64_json: largePngBase64, media_type: suite.MimePng }],
        }),
        { status: suite.StatusOk, headers: responseHeaders },
      ),
      () => new Response(badGatewayBody, {
        status: suite.StatusBadGateway,
        headers: responseHeaders,
      }),
      () => new Response(truncatedOkBody, {
        status: suite.StatusOk,
        headers: responseHeaders,
      }),
    ];

    const client = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      baseUrl: suite.BaseUrl,
      replyLog,
      serverLog,
      retryOptions: { delaysMs: suite.NoRetries },
      /**
       * @returns {Promise<Response>}
       */
      fetchImpl: async () => scenarioQueue.shift()(),
    });

    const generated = await client.generateImage({
      model: suite.ModelSeedream,
      prompt: suite.PromptText,
    });
    assert.equal(generated.mimeType, suite.MimePng);
    assert.equal(generated.byteLength, suite.LargePngBytes);
    assert.equal(generated.dataBase64, largePngBase64);

    await assert.rejects(
      () => client.generateImage({
        model: suite.ModelSeedream,
        prompt: suite.PromptText,
      }),
      (error) => {
        const parsedErrorBody = JSON.parse(error.bodyText);
        const parsedMetadataRaw = JSON.parse(parsedErrorBody.error.metadata.raw);
        return (
          error.status === suite.StatusBadGateway &&
          parsedErrorBody.error.message === suite.BadGatewayMessage &&
          parsedErrorBody.data[suite.Zero].b64_json === OpenRouterClient.Settings.ImageDataUriRedacted &&
          parsedMetadataRaw.data[suite.Zero].b64_json === OpenRouterClient.Settings.ImageDataUriRedacted &&
          parsedMetadataRaw.preview === OpenRouterClient.Settings.ImageDataUriRedacted &&
          !error.bodyText.includes(probeStart) &&
          !error.bodyText.includes(probeMid) &&
          !error.bodyText.includes(probeEnd)
        );
      },
    );

    await assert.rejects(
      () => client.generateImage({
        model: suite.ModelSeedream,
        prompt: suite.PromptText,
      }),
      (error) =>
        error.retryable === false &&
        error.message.startsWith(OpenRouterClient.Settings.MalformedJsonPrefix),
    );

    const logFiles = fs.readdirSync(tempDir);
    assert.equal(logFiles.length > suite.Zero, true);
    const combinedReplyLog = logFiles
      .map((fileName) => fs.readFileSync(path.join(tempDir, fileName), suite.EncodingUtf8))
      .join(suite.Newline);
    assert.equal(combinedReplyLog.includes(probeStart), false);
    assert.equal(combinedReplyLog.includes(probeMid), false);
    assert.equal(combinedReplyLog.includes(probeEnd), false);
    assert.equal(combinedReplyLog.includes(OpenRouterClient.Settings.ImageDataUriRedacted), true);

    const serializedServerEvents = JSON.stringify(events);
    assert.equal(serializedServerEvents.includes(probeStart), false);
    assert.equal(serializedServerEvents.includes(probeMid), false);
    assert.equal(serializedServerEvents.includes(probeEnd), false);
    assert.equal(serializedServerEvents.includes(suite.ApiKey), false);
  });
});

const PROMPT_CACHING_SUITE = Object.freeze({
  Zero: 0,
  One: 1,
  Two: 2,
  ApiKey: 'sk-or-v1-cache-secret-key-9876543210',
  Model: 'google/gemini-3.8-flash',
  ImageModel: 'google/gemini-2.5-flash-image-preview',
  BaseUrl: 'https://openrouter.example/api/v1',
  CampaignId: 'camp-cache-1',
  RoleSystem: 'system',
  RoleUser: 'user',
  PartTypeText: 'text',
  PartTypeImageUrl: 'image_url',
  ImagePlaceholderUrl: 'https://assets.example/frame.png',
  EphemeralControl: Object.freeze({ type: 'ephemeral' }),
  Zone1Prefix: 'STATIC PREFIX BLOCK',
  Zone2Suffix: '\n\nDYNAMIC SUFFIX BLOCK',
  UserContent: 'Player says hello.',
  EmptyText: '',
  SecretPrefix: 'Bearer prefix with key ',
  SecretSuffix: ' and dynamic tail',
  RedactedToken: '[REDACTED]',
  ReplyText: 'Cached reply text.',
  FinishStop: 'stop',
  StatusOk: 200,
  NoRetries: Object.freeze([]),
  JsonHeaders: Object.freeze({ 'Content-Type': 'application/json' }),
  SseHeaders: Object.freeze({ 'Content-Type': 'text/event-stream' }),
  PromptTokens: 2000,
  CompletionTokens: 80,
  CachedTokens: 1500,
  CacheWriteTokens: 250,
  FloatCachedTokens: 120.9,
  TruncatedCachedTokens: 120,
  NegativeZero: -0,
  NegativeNumber: -5,
  CostUsd: 0.0012,
  ImagePrompt: 'A lantern-lit stone alley.',
  ImageMimePng: 'image/png',
  TinyPngBase64: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO7Z0X8AAAAASUVORK5CYII=',
  LogDirPrefix: 'openrouter-cache-log-',
  EncodingUtf8: 'utf8',
  Newline: '\n',
  UnknownKey: 'cacheControl',
  MisspelledCacheableKey: 'cacheab1e',
  SymbolKeyLabel: 'extra',
  SurrogateContent: '\uD83D\uDE00 static',
  SurrogatePrefix: '\uD83D\uDE00',
  SurrogateSuffix: ' static',
  InvalidCacheableValue: 'yes',
  InvalidBreakpointString: '5',
  InvalidBreakpointFloat: 3.5,
  NegativeBreakpoint: -1,
  InvalidFlattenNumber: 123,
  InvalidFlattenPart: 'raw-string',
  SsePrefix: 'data: ',
  SseDoubleNewline: '\n\n',
  SseDone: 'data: [DONE]\n\n',
  TestTitleSerialization: 'serializes cacheable and cacheBreakpoint into ephemeral multipart blocks across complete() and stream()',
  TestTitleValidation: 'rejects invalid cache metadata, unknown keys, and symbol keys while accepting explicit disabled values',
  TestTitleFlatten: 'flattens string and multipart text content and rejects invalid inputs',
  TestTitleUsage: 'extracts prompt_tokens_details cachedTokens and cacheWriteTokens across complete, stream, and generateImage',
  TestTitleReplyLog: 'preserves cache_control with secret redaction in ReplyLog requestMessages and logs cachedTokens',
});

describe('OpenRouterClient prompt caching and cachedTokens telemetry', () => {
  it(PROMPT_CACHING_SUITE.TestTitleSerialization, async () => {
    const suite = PROMPT_CACHING_SUITE;
    const fullSystem = `${suite.Zone1Prefix}${suite.Zone2Suffix}`;
    const capturedPayloads = [];
    const spendDtos = [];

    const client = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      baseUrl: suite.BaseUrl,
      retryOptions: { delaysMs: suite.NoRetries },
      onSpend: async (spendDto) => {
        spendDtos.push(spendDto);
        return null;
      },
      /**
       * @param {string} url
       * @param {{body: string}} init
       * @returns {Promise<Response>}
       * @throws {SyntaxError}
       */
      fetchImpl: async (url, init) => {
        const parsed = JSON.parse(init.body);
        capturedPayloads.push({ url, body: parsed });
        if (parsed.stream) {
          const sseBody = [
            `${suite.SsePrefix}${JSON.stringify({ choices: [{ delta: { content: suite.ReplyText }, finish_reason: suite.FinishStop }] })}${suite.SseDoubleNewline}`,
            suite.SseDone,
          ].join(suite.EmptyText);
          return new Response(sseBody, { status: suite.StatusOk, headers: suite.SseHeaders });
        }
        return new Response(
          JSON.stringify({
            choices: [{ message: { content: suite.ReplyText }, finish_reason: suite.FinishStop }],
            usage: { prompt_tokens: suite.PromptTokens, completion_tokens: suite.CompletionTokens },
          }),
          { status: suite.StatusOk, headers: suite.JsonHeaders },
        );
      },
    });

    await client.complete({
      model: suite.Model,
      stage: SpendStage.Director,
      campaignId: suite.CampaignId,
      messages: [
        { role: suite.RoleSystem, content: fullSystem, cacheBreakpoint: suite.Zone1Prefix.length },
        { role: suite.RoleUser, content: suite.UserContent },
      ],
    });
    await client.stream({
      model: suite.Model,
      stage: SpendStage.Mind,
      campaignId: suite.CampaignId,
      messages: [
        { role: suite.RoleSystem, content: fullSystem, cacheBreakpoint: suite.Zone1Prefix.length },
        { role: suite.RoleUser, content: suite.UserContent },
      ],
    });
    await client.complete({
      model: suite.Model,
      stage: SpendStage.Pedant,
      campaignId: suite.CampaignId,
      messages: [
        { role: suite.RoleSystem, content: suite.Zone1Prefix, cacheable: true },
        { role: suite.RoleUser, content: suite.UserContent },
      ],
    });
    await client.complete({
      model: suite.Model,
      stage: SpendStage.Scribe,
      campaignId: suite.CampaignId,
      messages: [
        { role: suite.RoleSystem, content: suite.Zone1Prefix, cacheBreakpoint: suite.Zone1Prefix.length },
        { role: suite.RoleUser, content: suite.UserContent },
      ],
    });
    await client.complete({
      model: suite.Model,
      stage: SpendStage.Scribe,
      campaignId: suite.CampaignId,
      messages: [
        { role: suite.RoleSystem, content: suite.EmptyText, cacheable: true },
        { role: suite.RoleUser, content: suite.UserContent },
      ],
    });

    assert.deepEqual(capturedPayloads[suite.Zero].body.messages[suite.Zero], {
      role: suite.RoleSystem,
      content: [
        { type: suite.PartTypeText, text: suite.Zone1Prefix, cache_control: suite.EphemeralControl },
        { type: suite.PartTypeText, text: suite.Zone2Suffix },
      ],
    });
    assert.deepEqual(
      capturedPayloads[suite.One].body.messages[suite.Zero],
      capturedPayloads[suite.Zero].body.messages[suite.Zero],
    );
    assert.equal(spendDtos[suite.Zero].promptChars, fullSystem.length + suite.UserContent.length);
    assert.equal(spendDtos[suite.One].promptChars, fullSystem.length + suite.UserContent.length);

    assert.deepEqual(capturedPayloads[suite.Two].body.messages[suite.Zero], {
      role: suite.RoleSystem,
      content: [
        { type: suite.PartTypeText, text: suite.Zone1Prefix, cache_control: suite.EphemeralControl },
      ],
    });
    assert.deepEqual(capturedPayloads[suite.Two + suite.One].body.messages[suite.Zero], {
      role: suite.RoleSystem,
      content: [
        { type: suite.PartTypeText, text: suite.Zone1Prefix, cache_control: suite.EphemeralControl },
      ],
    });
    assert.deepEqual(capturedPayloads[suite.Two + suite.Two].body.messages[suite.Zero], {
      role: suite.RoleSystem,
      content: suite.EmptyText,
    });
  });

  it(PROMPT_CACHING_SUITE.TestTitleValidation, async () => {
    const suite = PROMPT_CACHING_SUITE;
    const capturedBodies = [];
    const client = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      baseUrl: suite.BaseUrl,
      retryOptions: { delaysMs: suite.NoRetries },
      fetchImpl: async (url, init) => {
        capturedBodies.push({ url, body: JSON.parse(init.body) });
        return new Response(
          JSON.stringify({
            choices: [{ message: { content: suite.ReplyText }, finish_reason: suite.FinishStop }],
          }),
          { status: suite.StatusOk, headers: suite.JsonHeaders },
        );
      },
    });

    await client.complete({
      model: suite.Model,
      stage: SpendStage.Director,
      messages: [
        { role: suite.RoleSystem, content: suite.Zone1Prefix, cacheable: false, cacheBreakpoint: null },
        { role: suite.RoleUser, content: suite.UserContent },
      ],
    });
    assert.deepEqual(capturedBodies[suite.Zero].body.messages[suite.Zero], {
      role: suite.RoleSystem,
      content: suite.Zone1Prefix,
    });

    const symbolKey = Symbol(suite.SymbolKeyLabel);
    const inheritedMessage = Object.create({
      role: suite.RoleSystem,
      content: suite.Zone1Prefix,
      [suite.MisspelledCacheableKey]: true,
    });
    const invalidCases = [
      { message: new Date(), errorClass: TypeError },
      { message: inheritedMessage, errorClass: TypeError },
      { message: { role: suite.RoleSystem, content: suite.Zone1Prefix, [suite.UnknownKey]: true }, errorClass: TypeError },
      { message: { role: suite.RoleSystem, content: suite.Zone1Prefix, [symbolKey]: true }, errorClass: TypeError },
      { message: { role: suite.RoleSystem, content: suite.Zone1Prefix, cacheable: suite.InvalidCacheableValue }, errorClass: TypeError },
      { message: { role: suite.RoleSystem, content: suite.Zone1Prefix, cacheBreakpoint: suite.InvalidBreakpointString }, errorClass: TypeError },
      { message: { role: suite.RoleSystem, content: suite.Zone1Prefix, cacheBreakpoint: suite.InvalidBreakpointFloat }, errorClass: TypeError },
      { message: { role: suite.RoleSystem, content: suite.Zone1Prefix, cacheBreakpoint: suite.Zero }, errorClass: RangeError },
      { message: { role: suite.RoleSystem, content: suite.Zone1Prefix, cacheBreakpoint: suite.NegativeBreakpoint }, errorClass: RangeError },
      { message: { role: suite.RoleSystem, content: suite.Zone1Prefix, cacheBreakpoint: suite.Zone1Prefix.length + suite.One }, errorClass: RangeError },
      { message: { role: suite.RoleSystem, content: suite.SurrogateContent, cacheBreakpoint: suite.One }, errorClass: RangeError },
      { message: { role: suite.RoleSystem, content: suite.Zone1Prefix, cacheable: true, cacheBreakpoint: suite.One }, errorClass: RangeError },
    ];
    for (const invalidCase of invalidCases) {
      await assert.rejects(
        () => client.complete({
          model: suite.Model,
          stage: SpendStage.Director,
          messages: [invalidCase.message],
        }),
        invalidCase.errorClass,
      );
    }

    await client.complete({
      model: suite.Model,
      stage: SpendStage.Director,
      messages: [
        { role: suite.RoleSystem, content: suite.SurrogateContent, cacheBreakpoint: suite.Two },
        { role: suite.RoleUser, content: suite.UserContent },
      ],
    });
    assert.deepEqual(capturedBodies[suite.One].body.messages[suite.Zero], {
      role: suite.RoleSystem,
      content: [
        { type: suite.PartTypeText, text: suite.SurrogatePrefix, cache_control: suite.EphemeralControl },
        { type: suite.PartTypeText, text: suite.SurrogateSuffix },
      ],
    });
  });

  it(PROMPT_CACHING_SUITE.TestTitleFlatten, () => {
    const suite = PROMPT_CACHING_SUITE;
    assert.equal(OpenRouterClient.flattenMessageContent(suite.Zone1Prefix), suite.Zone1Prefix);
    assert.equal(
      OpenRouterClient.flattenMessageContent([
        { type: suite.PartTypeText, text: suite.Zone1Prefix, cache_control: suite.EphemeralControl },
        { type: suite.PartTypeImageUrl, image_url: { url: suite.ImagePlaceholderUrl } },
        { type: suite.PartTypeText, text: suite.Zone2Suffix },
      ]),
      `${suite.Zone1Prefix}${suite.Zone2Suffix}`,
    );
    assert.throws(() => OpenRouterClient.flattenMessageContent(null), TypeError);
    assert.throws(() => OpenRouterClient.flattenMessageContent(suite.InvalidFlattenNumber), TypeError);
    assert.throws(() => OpenRouterClient.flattenMessageContent([suite.InvalidFlattenPart]), TypeError);
    assert.throws(
      () => OpenRouterClient.flattenMessageContent([{ type: suite.PartTypeText, text: suite.InvalidFlattenNumber }]),
      TypeError,
    );
  });

  it(PROMPT_CACHING_SUITE.TestTitleUsage, async () => {
    const suite = PROMPT_CACHING_SUITE;
    let callCount = suite.Zero;
    const client = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      baseUrl: suite.BaseUrl,
      retryOptions: { delaysMs: suite.NoRetries },
      fetchImpl: async () => {
        callCount += suite.One;
        if (callCount === suite.One) {
          return new Response(
            JSON.stringify({
              choices: [{ message: { content: suite.ReplyText }, finish_reason: suite.FinishStop }],
              usage: {
                prompt_tokens: suite.PromptTokens,
                completion_tokens: suite.CompletionTokens,
                cost: suite.CostUsd,
                prompt_tokens_details: {
                  cached_tokens: suite.CachedTokens,
                  cache_write_tokens: suite.CacheWriteTokens,
                },
              },
            }),
            { status: suite.StatusOk, headers: suite.JsonHeaders },
          );
        }
        if (callCount === suite.Two) {
          const sseWithUsage = [
            `${suite.SsePrefix}${JSON.stringify({ choices: [{ delta: { content: suite.ReplyText }, finish_reason: suite.FinishStop }] })}${suite.SseDoubleNewline}`,
            `${suite.SsePrefix}${JSON.stringify({
              choices: [],
              usage: {
                prompt_tokens: suite.PromptTokens,
                completion_tokens: suite.CompletionTokens,
                prompt_tokens_details: {
                  cached_tokens: suite.FloatCachedTokens,
                  cache_write_tokens: suite.NegativeZero,
                },
              },
            })}${suite.SseDoubleNewline}`,
            suite.SseDone,
          ].join(suite.EmptyText);
          return new Response(sseWithUsage, { status: suite.StatusOk, headers: suite.SseHeaders });
        }
        if (callCount === suite.Two + suite.One) {
          const sseWithoutUsage = [
            `${suite.SsePrefix}${JSON.stringify({ choices: [{ delta: { content: suite.ReplyText }, finish_reason: suite.FinishStop }] })}${suite.SseDoubleNewline}`,
            suite.SseDone,
          ].join(suite.EmptyText);
          return new Response(sseWithoutUsage, { status: suite.StatusOk, headers: suite.SseHeaders });
        }
        return new Response(
          JSON.stringify({
            data: [{ b64_json: suite.TinyPngBase64, media_type: suite.ImageMimePng }],
            usage: {
              prompt_tokens: suite.PromptTokens,
              completion_tokens: suite.Zero,
              prompt_tokens_details: {
                cached_tokens: suite.NegativeNumber,
                cache_write_tokens: suite.CacheWriteTokens,
              },
            },
          }),
          { status: suite.StatusOk, headers: suite.JsonHeaders },
        );
      },
    });

    const completeResult = await client.complete({
      model: suite.Model,
      stage: SpendStage.Director,
      messages: [{ role: suite.RoleUser, content: suite.UserContent }],
    });
    assert.deepEqual(completeResult.usage, {
      promptTokens: suite.PromptTokens,
      completionTokens: suite.CompletionTokens,
      cachedTokens: suite.CachedTokens,
      cacheWriteTokens: suite.CacheWriteTokens,
      costUsd: suite.CostUsd,
    });

    const streamWithUsageResult = await client.stream({
      model: suite.Model,
      stage: SpendStage.Mind,
      messages: [{ role: suite.RoleUser, content: suite.UserContent }],
    });
    assert.equal(streamWithUsageResult.usage.cachedTokens, suite.TruncatedCachedTokens);
    assert.equal(Object.is(streamWithUsageResult.usage.cacheWriteTokens, suite.Zero), true);

    const streamNoUsageResult = await client.stream({
      model: suite.Model,
      stage: SpendStage.Composer,
      messages: [{ role: suite.RoleUser, content: suite.UserContent }],
    });
    assert.deepEqual(streamNoUsageResult.usage, {
      promptTokens: suite.Zero,
      completionTokens: suite.Zero,
      cachedTokens: null,
      cacheWriteTokens: null,
      costUsd: null,
    });

    const imageResult = await client.generateImage({
      model: suite.ImageModel,
      prompt: suite.ImagePrompt,
    });
    assert.equal(imageResult.usage.cachedTokens, null);
    assert.equal(imageResult.usage.cacheWriteTokens, suite.CacheWriteTokens);
  });

  it(PROMPT_CACHING_SUITE.TestTitleReplyLog, async () => {
    const suite = PROMPT_CACHING_SUITE;
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), suite.LogDirPrefix));
    try {
      const replyLog = new ReplyLog({ logDir: tempDir });
      const secretPrefix = `${suite.SecretPrefix}${suite.ApiKey}`;
      const fullSystem = `${secretPrefix}${suite.SecretSuffix}`;
      const client = new OpenRouterClient({
        apiKeyProvider: () => suite.ApiKey,
        baseUrl: suite.BaseUrl,
        replyLog,
        logRequests: true,
        retryOptions: { delaysMs: suite.NoRetries },
        fetchImpl: async () => new Response(
          JSON.stringify({
            choices: [{ message: { content: suite.ReplyText }, finish_reason: suite.FinishStop }],
            usage: {
              prompt_tokens: suite.PromptTokens,
              completion_tokens: suite.CompletionTokens,
              cost: suite.CostUsd,
              prompt_tokens_details: {
                cached_tokens: suite.CachedTokens,
                cache_write_tokens: suite.CacheWriteTokens,
              },
            },
          }),
          { status: suite.StatusOk, headers: suite.JsonHeaders },
        ),
      });

      await client.complete({
        model: suite.Model,
        stage: SpendStage.Director,
        campaignId: suite.CampaignId,
        messages: [
          { role: suite.RoleSystem, content: fullSystem, cacheBreakpoint: secretPrefix.length },
          { role: suite.RoleUser, content: suite.UserContent },
        ],
      });

      const logFiles = fs.readdirSync(tempDir);
      assert.equal(logFiles.length, suite.One);
      const rawLine = fs.readFileSync(path.join(tempDir, logFiles[suite.Zero]), suite.EncodingUtf8).trim();
      assert.equal(rawLine.includes(suite.ApiKey), false);
      const record = JSON.parse(rawLine);
      assert.deepEqual(record.requestMessages[suite.Zero], {
        role: suite.RoleSystem,
        content: [
          {
            type: suite.PartTypeText,
            text: `${suite.SecretPrefix}${suite.RedactedToken}`,
            cache_control: suite.EphemeralControl,
          },
          {
            type: suite.PartTypeText,
            text: suite.SecretSuffix,
          },
        ],
      });
      assert.deepEqual(record.usage, {
        promptTokens: suite.PromptTokens,
        completionTokens: suite.CompletionTokens,
        cachedTokens: suite.CachedTokens,
        cacheWriteTokens: suite.CacheWriteTokens,
        costUsd: suite.CostUsd,
      });
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });
});

const SESSION_ID_SUITE = Object.freeze({
  Zero: 0,
  One: 1,
  Two: 2,
  ApiKey: 'sk-or-session-id-test',
  BaseUrl: 'https://openrouter.example/api/v1',
  Model: 'google/gemini-2.5-flash',
  ImageModel: 'google/gemini-2.5-flash-image',
  RoleUser: 'user',
  UserContent: 'Stay sticky on one provider.',
  ReplyText: 'Sticky reply.',
  EmptyText: '',
  FinishStop: 'stop',
  FinishLength: 'length',
  StatusOk: 200,
  StatusBadRequest: 400,
  NoRetries: Object.freeze([]),
  JsonHeaders: Object.freeze({ 'Content-Type': 'application/json' }),
  SseHeaders: Object.freeze({ 'Content-Type': 'text/event-stream; charset=utf-8' }),
  SsePrefix: 'data: ',
  SseDoubleNewline: '\n\n',
  SseDone: 'data: [DONE]\n\n',
  SessionIdKey: 'session_id',
  CampaignId: 'camp-sticky-42',
  PaddedCampaignId: '  camp-sticky-42  ',
  ExplicitSessionId: 'custom-session-99',
  PaddedExplicitSessionId: '  custom-session-99  ',
  ExpectedDirectorSessionId: 'camp-sticky-42:director',
  ExpectedMindSessionId: 'camp-sticky-42:mind',
  ExpectedComposerSessionId: 'camp-sticky-42:composer',
  MaxTokens: 256,
  PromptTokens: 120,
  CompletionTokens: 40,
  MandatoryReasoningBody: JSON.stringify({
    error: {
      message: 'Reasoning is mandatory for this endpoint and cannot be disabled.',
      code: 400,
    },
  }),
  ImagePrompt: 'A lantern hanging in fog.',
  ImageMimePng: 'image/png',
  TinyPngBase64: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO7Z0X8AAAAASUVORK5CYII=',
  CharA: 'a',
  MaxLength: 256,
  OverMaxLength: 257,
  ExactDerivedCampaignLength: 247,
  OverDerivedCampaignLength: 248,
  InvalidTypeValues: Object.freeze([123, true, Object.freeze({}), Object.freeze([])]),
  InvalidRangeValues: Object.freeze([
    '',
    '   ',
    'bad\nsession',
    'bad\rsession',
    'bad\0session',
    'trailing-newline\n',
    'trailing-cr\r',
  ]),
  InvalidCampaignIds: Object.freeze([
    'camp\nbad',
    'camp\rbad',
    'camp\0bad',
    'camp-newline\n',
    'camp-cr\r',
  ]),
});

describe('OpenRouterClient session_id sticky routing', () => {
  it('derives session_id from campaignId and stage, omits it without campaignId, and honors explicit overrides and null opt-out', async () => {
    const suite = SESSION_ID_SUITE;
    const capturedPayloads = [];
    const client = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      baseUrl: suite.BaseUrl,
      retryOptions: { delaysMs: suite.NoRetries },
      fetchImpl: async (url, init) => {
        const parsed = JSON.parse(init.body);
        capturedPayloads.push(parsed);
        if (parsed.stream) {
          const sseBody = [
            `${suite.SsePrefix}${JSON.stringify({ choices: [{ delta: { content: suite.ReplyText }, finish_reason: suite.FinishStop }] })}${suite.SseDoubleNewline}`,
            suite.SseDone,
          ].join(suite.EmptyText);
          return new Response(sseBody, { status: suite.StatusOk, headers: suite.SseHeaders });
        }
        return new Response(
          JSON.stringify({
            choices: [{ message: { content: suite.ReplyText }, finish_reason: suite.FinishStop }],
          }),
          { status: suite.StatusOk, headers: suite.JsonHeaders },
        );
      },
    });

    const baseMessages = [{ role: suite.RoleUser, content: suite.UserContent }];

    await client.complete({
      model: suite.Model,
      messages: baseMessages,
      stage: SpendStage.Director,
      campaignId: suite.PaddedCampaignId,
    });
    await client.stream({
      model: suite.Model,
      messages: baseMessages,
      stage: SpendStage.Mind,
      campaignId: suite.CampaignId,
    });
    await client.complete({
      model: suite.Model,
      messages: baseMessages,
      stage: SpendStage.Director,
      campaignId: null,
    });
    await client.stream({
      model: suite.Model,
      messages: baseMessages,
      stage: SpendStage.Mind,
    });
    await client.complete({
      model: suite.Model,
      messages: baseMessages,
      stage: SpendStage.Director,
      campaignId: suite.CampaignId,
      sessionId: suite.PaddedExplicitSessionId,
    });
    await client.stream({
      model: suite.Model,
      messages: baseMessages,
      stage: SpendStage.Mind,
      campaignId: suite.CampaignId,
      sessionId: suite.ExplicitSessionId,
    });
    await client.complete({
      model: suite.Model,
      messages: baseMessages,
      stage: SpendStage.Director,
      campaignId: suite.CampaignId,
      sessionId: null,
    });
    await client.stream({
      model: suite.Model,
      messages: baseMessages,
      stage: SpendStage.Mind,
      campaignId: suite.CampaignId,
      sessionId: null,
    });

    const exactLengthSessionId = suite.CharA.repeat(suite.MaxLength);
    await client.complete({
      model: suite.Model,
      messages: baseMessages,
      stage: SpendStage.Director,
      sessionId: exactLengthSessionId,
    });
    const exactDerivedCampaignId = suite.CharA.repeat(suite.ExactDerivedCampaignLength);
    await client.complete({
      model: suite.Model,
      messages: baseMessages,
      stage: SpendStage.Director,
      campaignId: exactDerivedCampaignId,
    });

    let payloadCursor = suite.Zero;
    assert.equal(capturedPayloads[payloadCursor].session_id, suite.ExpectedDirectorSessionId);
    payloadCursor += suite.One;
    assert.equal(capturedPayloads[payloadCursor].session_id, suite.ExpectedMindSessionId);
    payloadCursor += suite.One;
    assert.equal(Object.hasOwn(capturedPayloads[payloadCursor], suite.SessionIdKey), false);
    payloadCursor += suite.One;
    assert.equal(Object.hasOwn(capturedPayloads[payloadCursor], suite.SessionIdKey), false);
    payloadCursor += suite.One;
    assert.equal(capturedPayloads[payloadCursor].session_id, suite.ExplicitSessionId);
    payloadCursor += suite.One;
    assert.equal(capturedPayloads[payloadCursor].session_id, suite.ExplicitSessionId);
    payloadCursor += suite.One;
    assert.equal(Object.hasOwn(capturedPayloads[payloadCursor], suite.SessionIdKey), false);
    payloadCursor += suite.One;
    assert.equal(Object.hasOwn(capturedPayloads[payloadCursor], suite.SessionIdKey), false);
    payloadCursor += suite.One;
    assert.equal(capturedPayloads[payloadCursor].session_id, exactLengthSessionId);
    payloadCursor += suite.One;
    assert.equal(
      capturedPayloads[payloadCursor].session_id,
      `${exactDerivedCampaignId}${OpenRouterClient.Settings.SessionIdSeparator}${SpendStage.Director}`,
    );
  });

  it('rejects invalid explicit and derived session_id values without calling fetch', async () => {
    const suite = SESSION_ID_SUITE;
    let fetchCalls = suite.Zero;
    const client = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      baseUrl: suite.BaseUrl,
      retryOptions: { delaysMs: suite.NoRetries },
      fetchImpl: async () => {
        fetchCalls += suite.One;
        return new Response(
          JSON.stringify({
            choices: [{ message: { content: suite.ReplyText }, finish_reason: suite.FinishStop }],
          }),
          { status: suite.StatusOk, headers: suite.JsonHeaders },
        );
      },
    });
    const baseMessages = [{ role: suite.RoleUser, content: suite.UserContent }];

    for (const invalidTypeValue of suite.InvalidTypeValues) {
      await assert.rejects(
        () => client.complete({
          model: suite.Model,
          messages: baseMessages,
          stage: SpendStage.Director,
          sessionId: invalidTypeValue,
        }),
        TypeError,
      );
      await assert.rejects(
        () => client.stream({
          model: suite.Model,
          messages: baseMessages,
          stage: SpendStage.Mind,
          sessionId: invalidTypeValue,
        }),
        TypeError,
      );
    }

    const overMaxSessionId = suite.CharA.repeat(suite.OverMaxLength);
    for (const invalidRangeValue of [...suite.InvalidRangeValues, overMaxSessionId]) {
      await assert.rejects(
        () => client.complete({
          model: suite.Model,
          messages: baseMessages,
          stage: SpendStage.Director,
          sessionId: invalidRangeValue,
        }),
        RangeError,
      );
      await assert.rejects(
        () => client.stream({
          model: suite.Model,
          messages: baseMessages,
          stage: SpendStage.Mind,
          sessionId: invalidRangeValue,
        }),
        RangeError,
      );
    }

    const overMaxDerivedCampaignId = suite.CharA.repeat(suite.OverDerivedCampaignLength);
    for (const badCampaignId of [...suite.InvalidCampaignIds, overMaxDerivedCampaignId]) {
      await assert.rejects(
        () => client.complete({
          model: suite.Model,
          messages: baseMessages,
          stage: SpendStage.Director,
          campaignId: badCampaignId,
        }),
        RangeError,
      );
      await assert.rejects(
        () => client.stream({
          model: suite.Model,
          messages: baseMessages,
          stage: SpendStage.Director,
          campaignId: badCampaignId,
        }),
        RangeError,
      );
    }

    assert.equal(fetchCalls, suite.Zero);
  });

  it('preserves session_id across complete() reasoning-fallback retry and stream() mandatory-reasoning retry and omits it on generateImage()', async () => {
    const suite = SESSION_ID_SUITE;
    const completePayloads = [];
    let completeAttempt = suite.Zero;
    const completeClient = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      baseUrl: suite.BaseUrl,
      retryOptions: { delaysMs: suite.NoRetries },
      fetchImpl: async (url, init) => {
        completeAttempt += suite.One;
        completePayloads.push(JSON.parse(init.body));
        if (completeAttempt === suite.One) {
          return new Response(
            JSON.stringify({
              choices: [{ message: { content: suite.EmptyText }, finish_reason: suite.FinishLength }],
              usage: { prompt_tokens: suite.PromptTokens, completion_tokens: suite.CompletionTokens },
            }),
            { status: suite.StatusOk, headers: suite.JsonHeaders },
          );
        }
        return new Response(
          JSON.stringify({
            choices: [{ message: { content: suite.ReplyText }, finish_reason: suite.FinishStop }],
            usage: { prompt_tokens: suite.PromptTokens, completion_tokens: suite.CompletionTokens },
          }),
          { status: suite.StatusOk, headers: suite.JsonHeaders },
        );
      },
    });

    const fallbackResult = await completeClient.complete({
      model: suite.Model,
      messages: [{ role: suite.RoleUser, content: suite.UserContent }],
      stage: SpendStage.Composer,
      campaignId: suite.CampaignId,
      reasoning: ReasoningEffort.Low,
      maxTokens: suite.MaxTokens,
    });
    assert.equal(fallbackResult.reasoningFallback, true);
    assert.equal(completePayloads.length, suite.Two);
    assert.equal(completePayloads[suite.Zero].session_id, suite.ExpectedComposerSessionId);
    assert.equal(completePayloads[suite.One].session_id, suite.ExpectedComposerSessionId);

    const streamPayloads = [];
    let streamAttempt = suite.Zero;
    const streamClient = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      baseUrl: suite.BaseUrl,
      retryOptions: { delaysMs: suite.NoRetries },
      fetchImpl: async (url, init) => {
        streamAttempt += suite.One;
        streamPayloads.push(JSON.parse(init.body));
        if (streamAttempt === suite.One) {
          return new Response(suite.MandatoryReasoningBody, {
            status: suite.StatusBadRequest,
            headers: suite.JsonHeaders,
          });
        }
        const sseBody = [
          `${suite.SsePrefix}${JSON.stringify({ choices: [{ delta: { content: suite.ReplyText }, finish_reason: suite.FinishStop }] })}${suite.SseDoubleNewline}`,
          suite.SseDone,
        ].join(suite.EmptyText);
        return new Response(sseBody, { status: suite.StatusOk, headers: suite.SseHeaders });
      },
    });

    const streamResult = await streamClient.stream({
      model: suite.Model,
      messages: [{ role: suite.RoleUser, content: suite.UserContent }],
      stage: SpendStage.Mind,
      campaignId: suite.CampaignId,
      sessionId: suite.ExplicitSessionId,
      reasoning: ReasoningEffort.None,
    });
    assert.equal(streamResult.text, suite.ReplyText);
    assert.equal(streamPayloads.length, suite.Two);
    assert.equal(streamPayloads[suite.Zero].session_id, suite.ExplicitSessionId);
    assert.equal(streamPayloads[suite.One].session_id, suite.ExplicitSessionId);

    const imagePayloads = [];
    const imageClient = new OpenRouterClient({
      apiKeyProvider: () => suite.ApiKey,
      baseUrl: suite.BaseUrl,
      retryOptions: { delaysMs: suite.NoRetries },
      fetchImpl: async (url, init) => {
        imagePayloads.push(JSON.parse(init.body));
        return new Response(
          JSON.stringify({
            data: [{ b64_json: suite.TinyPngBase64, media_type: suite.ImageMimePng }],
          }),
          { status: suite.StatusOk, headers: suite.JsonHeaders },
        );
      },
    });

    await imageClient.generateImage({
      model: suite.ImageModel,
      prompt: suite.ImagePrompt,
      campaignId: suite.CampaignId,
    });
    assert.equal(imagePayloads.length, suite.One);
    assert.equal(Object.hasOwn(imagePayloads[suite.Zero], suite.SessionIdKey), false);
    await assert.rejects(
      () => imageClient.generateImage({
        model: suite.ImageModel,
        prompt: suite.ImagePrompt,
        campaignId: suite.CampaignId,
        sessionId: suite.ExplicitSessionId,
      }),
      TypeError,
    );
  });
});
