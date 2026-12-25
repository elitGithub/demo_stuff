import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ModelChecks } from '../src/http/ModelChecks.mjs';
import { OptionsContract } from './support/OptionsContract.mjs';
import { RouteTestServer } from './support/RouteTestServer.mjs';

const MODEL_CHECKS_SUITE = Object.freeze({
  CampaignId: 'campaign-one',
  AvailabilityOptions: Object.freeze({ slots: Object.freeze(['muse']), includeOverrides: false }),
  BlockingMessage: 'the muse slot has no working model',
  ValidPayload: Object.freeze({ director: 'vendor/model' }),
  StoredModels: Object.freeze({ director: 'vendor/other' }),
  NonObjectPayloads: Object.freeze([null, Object.freeze([]), 'text']),
  UnknownSlotPayload: Object.freeze({ villain: 'vendor/model' }),
  NotStringPayload: Object.freeze({ director: 7 }),
  Refusals: Object.freeze(['First refusal.', 'Second refusal.']),
  JoinedRefusals: 'First refusal. Second refusal.',
  Warnings: Object.freeze(['a warning']),
  UnknownSlotMessage: 'models.villain is not a model slot.',
  NotStringMessage: 'models.director must be a string.',
  BadRequest: 400,
  Conflict: 409,
  Zero: 0,
  ValidOptions: Object.freeze({ modelAvailability: Object.freeze({}) }),
});

/**
 * @param {{blockingMessage?: string | null, refusals?: ReadonlyArray<string>}} [answers]
 * @returns {{checks: ModelChecks, calls: Array<Array<unknown>>}}
 * @throws {TypeError}
 */
function createChecks({ blockingMessage = null, refusals = [] } = {}) {
  const calls = [];
  const checks = new ModelChecks({
    modelAvailability: {
      /**
       * @param {...unknown} parts
       * @returns {string | null}
       */
      blockingMessage(...parts) {
        calls.push(parts);
        return blockingMessage;
      },
      /**
       * @param {...unknown} parts
       * @returns {Promise<{warnings: ReadonlyArray<string>, refusals: ReadonlyArray<string>}>}
       */
      async checkSlotChanges(...parts) {
        calls.push(parts);
        return { warnings: MODEL_CHECKS_SUITE.Warnings, refusals };
      },
    },
  });
  return { checks, calls };
}

/**
 * @param {string} message
 * @returns {{name: string, statusCode: number, message: string}}
 */
function badRequest(message) {
  return { name: Error.name, statusCode: MODEL_CHECKS_SUITE.BadRequest, message };
}

describe('ModelChecks.assertModelsAvailable', () => {
  it('throws 409 with the blocking message', () => {
    const suite = MODEL_CHECKS_SUITE;
    const { checks, calls } = createChecks({ blockingMessage: suite.BlockingMessage });

    assert.throws(() => checks.assertModelsAvailable(suite.CampaignId, suite.AvailabilityOptions), {
      name: Error.name,
      statusCode: suite.Conflict,
      message: suite.BlockingMessage,
    });
    assert.deepEqual(calls, [[suite.CampaignId, suite.AvailabilityOptions]]);
  });

  it('returns when nothing blocks', () => {
    const suite = MODEL_CHECKS_SUITE;
    const { checks, calls } = createChecks();

    assert.doesNotThrow(() => checks.assertModelsAvailable(suite.CampaignId));
    assert.deepEqual(calls, [[suite.CampaignId, undefined]]);
  });
});

describe('ModelChecks.validateAndCheckSlotModels', () => {
  it('rejects a bad payload before asking about availability', async () => {
    const suite = MODEL_CHECKS_SUITE;
    const { signal } = new AbortController();
    const cases = [
      ...suite.NonObjectPayloads.map((payload) => [payload, RouteTestServer.Text.ModelsNotObject]),
      [suite.UnknownSlotPayload, suite.UnknownSlotMessage],
      [suite.NotStringPayload, suite.NotStringMessage],
    ];

    for (const [payload, message] of cases) {
      const { checks, calls } = createChecks();

      await assert.rejects(checks.validateAndCheckSlotModels(payload, { signal }), badRequest(message));
      assert.equal(calls.length, suite.Zero);
    }
  });

  it('rejects with the joined refusals', async () => {
    const suite = MODEL_CHECKS_SUITE;
    const { signal } = new AbortController();
    const { checks } = createChecks({ refusals: suite.Refusals });

    await assert.rejects(
      checks.validateAndCheckSlotModels(suite.ValidPayload, { signal }),
      badRequest(suite.JoinedRefusals),
    );
  });

  it('returns the warnings and passes the signal and stored models through', async () => {
    const suite = MODEL_CHECKS_SUITE;
    const { signal } = new AbortController();
    const { checks, calls } = createChecks();

    const warnings = await checks.validateAndCheckSlotModels(suite.ValidPayload, {
      signal,
      storedModels: suite.StoredModels,
    });
    await checks.validateAndCheckSlotModels(suite.ValidPayload, { signal });

    assert.equal(warnings, suite.Warnings);
    assert.deepEqual(calls, [
      [suite.ValidPayload, { signal, storedModels: suite.StoredModels }],
      [suite.ValidPayload, { signal, storedModels: null }],
    ]);
  });
});

describe('ModelChecks.checkOptionalSlotModels', () => {
  it('returns null without asking when there is no payload', async () => {
    const suite = MODEL_CHECKS_SUITE;
    const { signal } = new AbortController();
    const { checks, calls } = createChecks();

    assert.equal(await checks.checkOptionalSlotModels(undefined, { signal }), null);
    assert.equal(calls.length, suite.Zero);
  });

  it('checks a given payload, a null one included', async () => {
    const suite = MODEL_CHECKS_SUITE;
    const { signal } = new AbortController();
    const { checks, calls } = createChecks();

    const warnings = await checks.checkOptionalSlotModels(suite.ValidPayload, {
      signal,
      storedModels: suite.StoredModels,
    });

    assert.equal(warnings, suite.Warnings);
    assert.deepEqual(calls, [[suite.ValidPayload, { signal, storedModels: suite.StoredModels }]]);
    await assert.rejects(
      checks.checkOptionalSlotModels(null, { signal }),
      badRequest(RouteTestServer.Text.ModelsNotObject),
    );
  });
});

describe('ModelChecks constructor', () => {
  it('rejects a non-object and an unknown option', () => {
    OptionsContract.assertRejectsBadOptions(
      (options) => new ModelChecks(options),
      MODEL_CHECKS_SUITE.ValidOptions,
    );
  });
});
