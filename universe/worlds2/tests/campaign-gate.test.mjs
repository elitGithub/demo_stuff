import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { CampaignGate } from '../src/http/CampaignGate.mjs';
import { Router } from '../src/http/Router.mjs';
import { HttpMethod } from '../src/http/enums/HttpMethod.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { CampaignType } from '../src/store/enums/CampaignType.mjs';
import { EncounterNpcPresence } from '../src/store/enums/EncounterNpcPresence.mjs';
import { OptionsContract } from './support/OptionsContract.mjs';
import { RouteTestServer } from './support/RouteTestServer.mjs';

const BODY_KEY = 'alpha';

const CAMPAIGN_GATE_SUITE = Object.freeze({
  CampaignId: 'campaign-one',
  OtherCampaignId: 'campaign-two',
  UnknownCampaignId: 'campaign-missing',
  NotFoundMessage: 'Campaign not found: campaign-missing',
  BodyKey: BODY_KEY,
  AllowedBodyKeys: Object.freeze([BODY_KEY]),
  BodyLabel: 'gateBody',
  BadRequest: 400,
  NotFound: 404,
  Conflict: 409,
  Ok: 200,
  Zero: 0,
  One: 1,
  Two: 2,
  ExclusiveModes: Object.freeze([false, true]),
  ActionResult: 'action-result',
  FailureMessage: 'action failed',
  BookkeepingOptions: Object.freeze({ clearStatus: true }),
  BookkeepingCases: Object.freeze([
    Object.freeze(['awaitCampaignBookkeeping', 'awaitBookkeeping']),
    Object.freeze(['abortCampaignBookkeeping', 'abortBookkeeping']),
  ]),
  TempPrefix: 'worlds-gate-test-',
  PublicDirName: 'public',
  DirectoryMode: 0o700,
  EnvApiKey: 'sk-gate-env-secret',
  CsrfToken: 'sk-gate-csrf-token',
  LoopbackHost: '127.0.0.1',
  HttpPrefix: 'http://127.0.0.1:',
  MemoryUpdateSuffix: '/memory/update',
  LastTurnSuffix: '/turns/last',
  CampaignTitle: 'Gate campaign',
  MemoryResult: Object.freeze({ updated: true, lastTurnSeq: 2, scenesAdded: 0, operationsAdded: 0 }),
  DeleteResult: Object.freeze({ deleted: true }),
  ValidOptions: Object.freeze({ store: Object.freeze({}), turnEngine: Object.freeze({}) }),
});

const BUSY_ERROR = Object.freeze({
  name: Error.name,
  statusCode: CAMPAIGN_GATE_SUITE.Conflict,
  message: RouteTestServer.Text.Busy,
});

const NOT_FOUND_ERROR = Object.freeze({
  name: Error.name,
  statusCode: CAMPAIGN_GATE_SUITE.NotFound,
  message: CAMPAIGN_GATE_SUITE.NotFoundMessage,
});

const SOLO_ERROR = Object.freeze({
  name: Error.name,
  statusCode: CAMPAIGN_GATE_SUITE.BadRequest,
  message: RouteTestServer.Text.NotAvailableForSolo,
});

const UNKNOWN_KEY_ERROR = Object.freeze({
  name: Error.name,
  statusCode: CAMPAIGN_GATE_SUITE.BadRequest,
  message: RouteTestServer.unsupportedMessage(CAMPAIGN_GATE_SUITE.BodyLabel),
});

const UNKNOWN_KEY_BODY = JSON.stringify({ [RouteTestServer.Sample.UnknownKey]: true });

/**
 * @param {{campaigns?: Map<string, object>, inFlight?: Set<string>, awaitBookkeeping?: Function}} [options]
 * @returns {CampaignGate}
 * @throws {TypeError}
 */
function createGate({ campaigns = new Map(), inFlight = new Set(), awaitBookkeeping } = {}) {
  return new CampaignGate({
    store: {
      /**
       * @param {string} campaignId
       * @returns {object | null}
       */
      getCampaign(campaignId) {
        return campaigns.get(campaignId) ?? null;
      },
    },
    turnEngine: {
      /**
       * @param {string} campaignId
       * @returns {boolean}
       */
      isInFlight(campaignId) {
        return inFlight.has(campaignId);
      },
      awaitBookkeeping,
    },
  });
}

/**
 * @returns {{gate: CampaignGate, ensemble: object}}
 * @throws {TypeError}
 */
function createMixedGate() {
  const suite = CAMPAIGN_GATE_SUITE;
  const ensemble = Object.freeze({ campaignType: CampaignType.Ensemble });
  const solo = Object.freeze({ campaignType: CampaignType.Solo });
  const gate = createGate({
    campaigns: new Map([[suite.CampaignId, ensemble], [suite.OtherCampaignId, solo]]),
  });
  return { gate, ensemble };
}

/**
 * @param {CampaignGate} gate
 * @param {Function} readMethod
 * @param {string} campaignId
 * @param {string} bodyText
 * @param {{allowEmpty?: boolean}} [readOptions]
 * @returns {Promise<Record<string, unknown>>}
 * @throws {Error}
 */
function readBody(gate, readMethod, campaignId, bodyText, readOptions) {
  const suite = CAMPAIGN_GATE_SUITE;
  return readMethod.call(
    gate,
    campaignId,
    RouteTestServer.bodyRequest(bodyText),
    suite.AllowedBodyKeys,
    suite.BodyLabel,
    readOptions,
  );
}

/**
 * @param {CampaignGate} gate
 * @param {boolean} exclusive
 * @returns {{release: () => void, finished: Promise<void>}}
 * @throws {Error}
 */
function holdLock(gate, exclusive) {
  const held = Promise.withResolvers();
  const finished = gate.withCampaignLock(CAMPAIGN_GATE_SUITE.CampaignId, { exclusive }, () => held.promise);
  return { release: held.resolve, finished };
}

/**
 * @param {CampaignGate} gate
 * @returns {Promise<string>}
 * @throws {Error}
 */
function runExclusive(gate) {
  const suite = CAMPAIGN_GATE_SUITE;
  return gate.withCampaignLock(suite.CampaignId, { exclusive: true }, async () => suite.ActionResult);
}

/**
 * @param {CampaignGate} gate
 * @returns {Promise<void>}
 * @throws {assert.AssertionError}
 */
async function assertExclusiveHeld(gate) {
  assert.throws(() => gate.requireIdleCampaign(CAMPAIGN_GATE_SUITE.CampaignId), BUSY_ERROR);
  await assert.rejects(runExclusive(gate), BUSY_ERROR);
}

/**
 * @param {CampaignGate} gate
 * @param {Promise<unknown>} rejected
 * @param {Error} failure
 * @returns {Promise<void>}
 * @throws {assert.AssertionError}
 */
async function assertRejectsAndReleases(gate, rejected, failure) {
  const suite = CAMPAIGN_GATE_SUITE;
  await assert.rejects(rejected, (error) => error === failure);
  assert.equal(gate.activeOperationCount(suite.CampaignId), suite.Zero);
  assert.equal(await runExclusive(gate), suite.ActionResult);
}

/**
 * @returns {Promise<{warnings: Array<string>, refusals: Array<string>}>}
 */
async function answerNoFindings() {
  return { warnings: [], refusals: [] };
}

describe('CampaignGate campaign checks', () => {
  it('requireCampaign returns the stored campaign and throws 404 for an unknown id', () => {
    const suite = CAMPAIGN_GATE_SUITE;
    const campaign = Object.freeze({ campaignType: CampaignType.Ensemble });
    const gate = createGate({ campaigns: new Map([[suite.CampaignId, campaign]]) });

    assert.equal(gate.requireCampaign(suite.CampaignId), campaign);
    assert.throws(() => gate.requireCampaign(suite.UnknownCampaignId), NOT_FOUND_ERROR);
  });

  it('requireEnsembleCampaign refuses a solo campaign and returns an ensemble one', () => {
    const suite = CAMPAIGN_GATE_SUITE;
    const { gate, ensemble } = createMixedGate();

    assert.equal(gate.requireEnsembleCampaign(suite.CampaignId), ensemble);
    assert.throws(() => gate.requireEnsembleCampaign(suite.OtherCampaignId), SOLO_ERROR);
    assert.throws(() => gate.requireEnsembleCampaign(suite.UnknownCampaignId), NOT_FOUND_ERROR);
  });

  it('requireIdleCampaign throws while a turn is in flight or an exclusive lock is held', async (testContext) => {
    const suite = CAMPAIGN_GATE_SUITE;
    const inFlight = new Set([suite.CampaignId]);
    const gate = createGate({ inFlight });

    assert.throws(() => gate.requireIdleCampaign(suite.CampaignId), BUSY_ERROR);
    const action = testContext.mock.fn(async () => suite.ActionResult);
    await assert.rejects(gate.withExclusiveLockAfterBookkeeping(suite.CampaignId, action), BUSY_ERROR);
    assert.equal(action.mock.callCount(), suite.Zero);
    inFlight.delete(suite.CampaignId);
    assert.doesNotThrow(() => gate.requireIdleCampaign(suite.CampaignId));
    assert.equal(await gate.withExclusiveLockAfterBookkeeping(suite.CampaignId, action), suite.ActionResult);

    const exclusive = holdLock(gate, true);
    assert.throws(() => gate.requireIdleCampaign(suite.CampaignId), BUSY_ERROR);
    assert.doesNotThrow(() => gate.requireIdleCampaign(suite.OtherCampaignId));
    exclusive.release();
    await exclusive.finished;
    assert.doesNotThrow(() => gate.requireIdleCampaign(suite.CampaignId));
  });

  it('requireIdleExistingCampaign requires the campaign, then requires it idle', () => {
    const suite = CAMPAIGN_GATE_SUITE;
    const campaign = Object.freeze({ campaignType: CampaignType.Ensemble });
    const inFlight = new Set([suite.CampaignId, suite.UnknownCampaignId]);
    const gate = createGate({ campaigns: new Map([[suite.CampaignId, campaign]]), inFlight });

    assert.throws(() => gate.requireIdleExistingCampaign(suite.UnknownCampaignId), NOT_FOUND_ERROR);
    assert.throws(() => gate.requireIdleExistingCampaign(suite.CampaignId), BUSY_ERROR);
    inFlight.delete(suite.CampaignId);
    assert.equal(gate.requireIdleExistingCampaign(suite.CampaignId), campaign);
  });

  it('listPresentEncounterNpcs leaves out the departed ones and keeps the store order', () => {
    const [remote, departed, active] = [
      EncounterNpcPresence.Remote,
      EncounterNpcPresence.Departed,
      EncounterNpcPresence.Active,
    ].map((presence) => Object.freeze({ presence }));
    const gate = new CampaignGate({
      store: {
        /**
         * @returns {object[]}
         */
        listAllEncounterNpcs() {
          return [remote, departed, active];
        },
      },
      turnEngine: {},
    });

    assert.deepEqual(gate.listPresentEncounterNpcs(CAMPAIGN_GATE_SUITE.CampaignId), [remote, active]);
  });

  it('readCampaignBody requires the campaign, then reads the checked body', async () => {
    const suite = CAMPAIGN_GATE_SUITE;
    const gate = createGate({ campaigns: new Map([[suite.CampaignId, Object.freeze({})]]) });
    const body = { [suite.BodyKey]: true };
    const { readCampaignBody } = gate;

    await assert.rejects(
      readBody(gate, readCampaignBody, suite.UnknownCampaignId, RouteTestServer.Sample.MalformedBody),
      NOT_FOUND_ERROR,
    );
    assert.deepEqual(await readBody(gate, readCampaignBody, suite.CampaignId, JSON.stringify(body)), body);
    await assert.rejects(
      readBody(gate, readCampaignBody, suite.CampaignId, UNKNOWN_KEY_BODY),
      UNKNOWN_KEY_ERROR,
    );
  });

  it('readEnsembleCampaignBody requires an ensemble campaign, then reads the checked body with the options', async () => {
    const suite = CAMPAIGN_GATE_SUITE;
    const { gate } = createMixedGate();
    const body = { [suite.BodyKey]: true };
    const { readEnsembleCampaignBody } = gate;
    const { MalformedBody, EmptyBody } = RouteTestServer.Sample;

    await assert.rejects(
      readBody(gate, readEnsembleCampaignBody, suite.UnknownCampaignId, MalformedBody),
      NOT_FOUND_ERROR,
    );
    await assert.rejects(readBody(gate, readEnsembleCampaignBody, suite.OtherCampaignId, MalformedBody), SOLO_ERROR);
    assert.deepEqual(await readBody(gate, readEnsembleCampaignBody, suite.CampaignId, JSON.stringify(body)), body);
    await assert.rejects(
      readBody(gate, readEnsembleCampaignBody, suite.CampaignId, UNKNOWN_KEY_BODY),
      UNKNOWN_KEY_ERROR,
    );
    await assert.rejects(readBody(gate, readEnsembleCampaignBody, suite.CampaignId, EmptyBody), {
      name: Error.name,
      statusCode: suite.BadRequest,
      message: RouteTestServer.Text.EmptyBody,
    });
    assert.deepEqual(
      await readBody(gate, readEnsembleCampaignBody, suite.CampaignId, EmptyBody, { allowEmpty: true }),
      {},
    );
  });
});

describe('CampaignGate.withCampaignLock', () => {
  it('refuses a second exclusive lock until the first has finished', async () => {
    const suite = CAMPAIGN_GATE_SUITE;
    const gate = createGate();
    const first = holdLock(gate, true);

    await assert.rejects(runExclusive(gate), BUSY_ERROR);
    first.release();
    await first.finished;

    assert.equal(await runExclusive(gate), suite.ActionResult);
  });

  it('keeps an exclusive lock held after a shared lock has started and finished inside it', async () => {
    const gate = createGate();
    const exclusive = holdLock(gate, true);
    const shared = holdLock(gate, false);
    shared.release();
    await shared.finished;

    await assertExclusiveHeld(gate);
    exclusive.release();
    await exclusive.finished;
  });

  it('keeps the first exclusive lock held after refusing a second one', async () => {
    const gate = createGate();
    const first = holdLock(gate, true);
    await assert.rejects(runExclusive(gate), BUSY_ERROR);

    await assertExclusiveHeld(gate);
    first.release();
    await first.finished;
  });

  it('allows the shared and exclusive combinations that do not exclude each other', async () => {
    const suite = CAMPAIGN_GATE_SUITE;
    const combinations = [[false, false], [true, false], [false, true]];

    for (const [heldExclusive, requestedExclusive] of combinations) {
      const gate = createGate();
      const held = holdLock(gate, heldExclusive);
      const result = await gate.withCampaignLock(
        suite.CampaignId,
        { exclusive: requestedExclusive },
        async () => suite.ActionResult,
      );
      assert.equal(result, suite.ActionResult);
      held.release();
      await held.finished;
    }
  });

  it('refuses an exclusive lock while a turn is in flight', async (testContext) => {
    const suite = CAMPAIGN_GATE_SUITE;
    const gate = createGate({ inFlight: new Set([suite.CampaignId]) });
    const action = testContext.mock.fn();

    await assert.rejects(gate.withCampaignLock(suite.CampaignId, { exclusive: true }, action), BUSY_ERROR);
    assert.equal(action.mock.callCount(), suite.Zero);
    assert.equal(gate.activeOperationCount(suite.CampaignId), suite.Zero);
  });

  it('counts the active operations of a campaign', async () => {
    const suite = CAMPAIGN_GATE_SUITE;
    const gate = createGate();
    assert.equal(gate.activeOperationCount(suite.CampaignId), suite.Zero);

    await gate.withCampaignLock(suite.CampaignId, { exclusive: false }, async () => {
      assert.equal(gate.activeOperationCount(suite.CampaignId), suite.One);
      await gate.withCampaignLock(suite.CampaignId, { exclusive: false }, async () => {
        assert.equal(gate.activeOperationCount(suite.CampaignId), suite.Two);
      });
      assert.equal(gate.activeOperationCount(suite.CampaignId), suite.One);
    });

    assert.equal(gate.activeOperationCount(suite.CampaignId), suite.Zero);
  });

  it('releases the count and the exclusive mark when the action throws', async () => {
    const suite = CAMPAIGN_GATE_SUITE;
    const gate = createGate();
    const failure = new Error(suite.FailureMessage);

    for (const exclusive of suite.ExclusiveModes) {
      const rejected = gate.withCampaignLock(suite.CampaignId, { exclusive }, async () => {
        throw failure;
      });
      await assertRejectsAndReleases(gate, rejected, failure);
    }
  });

  it('refuses every lock between beginDelete and endDelete', async (testContext) => {
    const suite = CAMPAIGN_GATE_SUITE;
    const gate = createGate();
    const action = testContext.mock.fn(async () => suite.ActionResult);
    gate.beginDelete(suite.CampaignId);

    for (const exclusive of suite.ExclusiveModes) {
      await assert.rejects(gate.withCampaignLock(suite.CampaignId, { exclusive }, action), BUSY_ERROR);
    }
    assert.equal(action.mock.callCount(), suite.Zero);

    gate.endDelete(suite.CampaignId);
    for (const exclusive of suite.ExclusiveModes) {
      assert.equal(await gate.withCampaignLock(suite.CampaignId, { exclusive }, action), suite.ActionResult);
    }
  });

  it('does not block another campaign between beginDelete and endDelete', async () => {
    const suite = CAMPAIGN_GATE_SUITE;
    const gate = createGate();
    gate.beginDelete(suite.CampaignId);

    for (const exclusive of suite.ExclusiveModes) {
      const result = await gate.withCampaignLock(suite.OtherCampaignId, { exclusive }, async () => suite.ActionResult);
      assert.equal(result, suite.ActionResult);
    }
    gate.endDelete(suite.CampaignId);
  });
});

describe('CampaignGate.withExclusiveLockAfterBookkeeping', () => {
  it('runs the action after the bookkeeping, under an exclusive lock, and returns its value', async (testContext) => {
    const suite = CAMPAIGN_GATE_SUITE;
    const bookkeeping = Promise.withResolvers();
    const awaitBookkeeping = testContext.mock.fn(() => bookkeeping.promise);
    const gate = createGate({ awaitBookkeeping });
    const action = testContext.mock.fn(async () => {
      await assertExclusiveHeld(gate);
      return suite.ActionResult;
    });

    const finished = gate.withExclusiveLockAfterBookkeeping(suite.CampaignId, action);
    await assertExclusiveHeld(gate);
    assert.equal(action.mock.callCount(), suite.Zero);
    bookkeeping.resolve();

    assert.equal(await finished, suite.ActionResult);
    assert.equal(action.mock.callCount(), suite.One);
    assert.equal(awaitBookkeeping.mock.calls[suite.Zero].arguments[suite.Zero], suite.CampaignId);
    assert.doesNotThrow(() => gate.requireIdleCampaign(suite.CampaignId));
  });

  it('rejects with the failure of the action and releases the lock', async (testContext) => {
    const suite = CAMPAIGN_GATE_SUITE;
    const gate = createGate();
    const failure = new Error(suite.FailureMessage);

    const rejected = gate.withExclusiveLockAfterBookkeeping(suite.CampaignId, async () => {
      throw failure;
    });
    await assertRejectsAndReleases(gate, rejected, failure);

    const failingWait = createGate({
      awaitBookkeeping: testContext.mock.fn(async () => {
        throw failure;
      }),
    });
    const action = testContext.mock.fn();
    await assertRejectsAndReleases(
      failingWait,
      failingWait.withExclusiveLockAfterBookkeeping(suite.CampaignId, action),
      failure,
    );
    assert.equal(action.mock.callCount(), suite.Zero);
  });
});

describe('CampaignGate bookkeeping', () => {
  it('passes the campaign id and options to the turn engine once', async (testContext) => {
    const suite = CAMPAIGN_GATE_SUITE;

    for (const [gateMethod, engineMethod] of suite.BookkeepingCases) {
      const engineCall = testContext.mock.fn(async () => {});
      const gate = new CampaignGate({ store: {}, turnEngine: { [engineMethod]: engineCall } });

      await gate[gateMethod](suite.CampaignId, suite.BookkeepingOptions);

      assert.equal(engineCall.mock.callCount(), suite.One);
      assert.equal(engineCall.mock.calls[suite.Zero].arguments[suite.Zero], suite.CampaignId);
      assert.equal(engineCall.mock.calls[suite.Zero].arguments[suite.One], suite.BookkeepingOptions);
    }
  });

  it('resolves when the turn engine lacks the method', async () => {
    const suite = CAMPAIGN_GATE_SUITE;
    const gate = createGate();

    for (const [gateMethod] of suite.BookkeepingCases) {
      await assert.doesNotReject(gate[gateMethod](suite.CampaignId, suite.BookkeepingOptions));
    }
  });
});

describe('CampaignGate constructor', () => {
  it('rejects a non-object and an unknown option', () => {
    OptionsContract.assertRejectsBadOptions(
      (options) => new CampaignGate(options),
      CAMPAIGN_GATE_SUITE.ValidOptions,
    );
  });
});

describe('CampaignGate behind the router', () => {
  it('lets a held memory update block the deletion of the last turn', async (testContext) => {
    const suite = CAMPAIGN_GATE_SUITE;
    const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), suite.TempPrefix));
    const config = RouteTestServer.createConfig(tempRoot, suite.EnvApiKey);
    const publicDir = path.join(tempRoot, suite.PublicDirName);
    const entered = Promise.withResolvers();
    const released = Promise.withResolvers();
    let store = null;
    let httpServer = null;
    testContext.after(async () => {
      released.resolve();
      if (httpServer !== null) {
        await new Promise((resolve) => {
          httpServer.close(resolve);
        });
      }
      store?.close();
      fs.rmSync(tempRoot, { recursive: true, force: true });
    });
    fs.mkdirSync(config.localDir, { recursive: true, mode: suite.DirectoryMode });
    store = new SqliteStore(config.dbPath);
    const campaign = store.createCampaign({ title: suite.CampaignTitle, campaignType: CampaignType.Ensemble });
    RouteTestServer.commitNarratorTurnPair(store, campaign.id);
    const router = new Router({
      config,
      store,
      scribeService: {
        /**
         * @returns {Promise<object>}
         */
        async updateMemory() {
          entered.resolve();
          await released.promise;
          return suite.MemoryResult;
        },
      },
      pedantService: {},
      museService: {},
      brainRoundService: {
        /**
         * @returns {object}
         */
        plan() {
          return {};
        },
        /**
         * @returns {Promise<object>}
         */
        async run() {
          return {};
        },
        /**
         * @returns {object}
         */
        status() {
          return {};
        },
      },
      turnEngine: {
        /**
         * @returns {boolean}
         */
        isInFlight() {
          return false;
        },
        /**
         * @returns {Promise<object>}
         */
        async deleteLastTurnPair() {
          return suite.DeleteResult;
        },
      },
      publicDir,
      csrfToken: suite.CsrfToken,
      port: suite.Zero,
      modelCatalog: {
        /**
         * @returns {Promise<Array<object>>}
         */
        async listModels() {
          return [];
        },
      },
      modelAvailability: {
        checkSlotChanges: answerNoFindings,
        checkOverrideChange: answerNoFindings,
        /**
         * @returns {null}
         */
        blockingMessage() {
          return null;
        },
      },
    });
    httpServer = http.createServer((request, response) => {
      void router.handle(request, response);
    });
    await new Promise((resolve) => {
      httpServer.listen(suite.Zero, suite.LoopbackHost, resolve);
    });
    const boundPort = httpServer.address().port;
    router.setPort(boundPort);
    const baseUrl = `${suite.HttpPrefix}${boundPort}`;
    const headers = {
      [RouteTestServer.Sample.OriginHeader]: baseUrl,
      [RouteTestServer.Sample.CsrfHeader]: suite.CsrfToken,
      [RouteTestServer.Sample.ContentTypeHeader]: RouteTestServer.Sample.JsonMime,
    };
    const campaignUrl = `${baseUrl}${RouteTestServer.CampaignsPath}/${campaign.id}`;

    const memoryUpdate = fetch(`${campaignUrl}${suite.MemoryUpdateSuffix}`, {
      method: HttpMethod.Post,
      headers,
      body: JSON.stringify({}),
    });
    const earlyResponse = await Promise.race([entered.promise, memoryUpdate]);
    assert.equal(earlyResponse?.status, undefined);

    const blocked = await fetch(`${campaignUrl}${suite.LastTurnSuffix}`, { method: HttpMethod.Delete, headers });
    assert.equal(blocked.status, suite.Conflict);
    assert.deepEqual(await blocked.json(), { error: RouteTestServer.Text.Busy });

    released.resolve();
    assert.equal((await memoryUpdate).status, suite.Ok);

    const allowed = await fetch(`${campaignUrl}${suite.LastTurnSuffix}`, { method: HttpMethod.Delete, headers });
    assert.equal(allowed.status, suite.Ok);
  });
});
