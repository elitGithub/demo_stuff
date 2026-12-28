import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, describe, it } from 'node:test';
import { ModelAvailability } from '../src/openrouter/ModelAvailability.mjs';
import { ModelAvailabilityService } from '../src/openrouter/ModelAvailabilityService.mjs';
import { ModelCatalog } from '../src/openrouter/ModelCatalog.mjs';
import { WorldsServer } from '../src/server.mjs';
import { CampaignModelSettings } from '../src/store/CampaignModelSettings.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { createFakeModelCatalog } from './support/createFakeModelCatalog.mjs';

const NowMs = 1_800_000_000_000;
const TtlMs = 14_400_000;
const VerdictTime = '2026-11-25T11:00:00.000Z';
const NowIso = new Date(NowMs).toISOString();
const ClockOffsetsMs = Object.freeze([60_000, -60_000]);
const tempRootDirs = [];

const BrainSlotName = Object.freeze({
  Director: 'director',
  Composer: 'composer',
  Main: 'main',
  Recurring: 'recurring',
  Scribe: 'scribe',
  BrainRound: 'brainRound',
});

const BrainCatalog = Object.freeze({
  Slot: BrainSlotName.BrainRound,
  FileName: 'catalog-without-brain-round.json',
  MissingMessage: `defaultSlots.${BrainSlotName.BrainRound} must be a non-empty string.`,
  Blank: '',
  WhitespaceOnly: '   ',
  Encoding: 'utf8',
  SourceDirName: 'src',
  CatalogDirName: 'openrouter',
  CatalogFileName: 'recommended-models.json',
  ParentDir: '..',
  DefaultDirectorModel: 'x-ai/grok-4.7',
  DefaultComposerModel: 'deepseek/deepseek-v4.1-flash-1214',
  DefaultMainModel: 'deepseek/deepseek-v4.1-flash-1214',
  DefaultRecurringModel: 'deepseek/deepseek-v4.1-flash-1017',
  DefaultScribeModel: 'deepseek/deepseek-v4.1-flash-1017',
  DefaultBrainModel: 'deepseek/deepseek-v4.1-flash-1017',
  DefaultPedantModel: 'deepseek/deepseek-v4.1-flash-1017',
  DefaultMuseModel: 'x-ai/grok-4.7',
  DefaultBookPassModel: 'deepseek/deepseek-v4.1-flash-1214',
  DeadDirector: 'dead/dir',
  DeadBrain: 'dead/brain',
  DeadOverride: 'dead/maya',
  FlakyBrain: 'flaky/brain',
  FlakyBody: 'x',
  FlakyStatus: 500,
  OverrideName: 'Maya',
  MainSlot: BrainSlotName.Main,
  ScribeSlot: BrainSlotName.Scribe,
  DirectorSlot: BrainSlotName.Director,
  Tail: 'Change it in Settings or the character window.',
  Text: Object.freeze({
    Refused: 'Refused: ',
    NotSaved: 'Not saved: the ',
    Warned: 'The ',
    The: 'the ',
    SlotUses: ' slot uses ',
    SlotModel: ' slot model ',
    Unserved: ', which no OpenRouter provider serves (checked ',
    OverrideInfix: "'s model override ",
    OverrideUnserved: ' is not served by any OpenRouter provider (checked ',
    NotServedEnd: ' is not served by any OpenRouter provider.',
    NotChecked: ' could not be checked: HTTP ',
    Close: ')',
    PartJoin: '; ',
    Stop: '. ',
  }),
  TurnSlots: Object.freeze([
    BrainSlotName.Director,
    BrainSlotName.Composer,
    BrainSlotName.Main,
    BrainSlotName.Recurring,
    BrainSlotName.Scribe,
  ]),
  CampaignId: 'campaign-1',
});

after(() => {
  for (const tempDir of tempRootDirs) {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

/**
 * @returns {string}
 * @throws {Error}
 */
function createTempDir() {
  const createdDir = fs.mkdtempSync(path.join(os.tmpdir(), 'worlds-catalog-test-'));
  tempRootDirs.push(createdDir);
  return createdDir;
}

/**
 * @returns {{promise: Promise<void>, open: () => void}}
 */
function createGate() {
  let open;
  const promise = new Promise((resolve) => {
    open = resolve;
  });
  return { promise, open };
}

/**
 * @param {number} count
 * @returns {Response}
 * @throws {Error}
 */
function endpointsResponse(count) {
  return new Response(
    JSON.stringify({ data: { endpoints: Array.from({ length: count }, () => ({ name: 'provider' })) } }),
    { status: 200 },
  );
}

/**
 * @param {AbortSignal} signal
 * @returns {Promise<never>}
 * @throws {Error}
 */
function waitForAbort(signal) {
  return new Promise((resolve, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason), { once: true });
  });
}

/**
 * @param {Record<string, unknown>} [overrides]
 * @returns {Record<string, unknown>}
 * @throws {RangeError}
 */
function buildCacheFile(overrides = {}) {
  return {
    version: 6,
    fetchedAtMs: NowMs,
    fetchedAt: new Date(NowMs).toISOString(),
    models: [
      {
        id: 'disk/model-b',
        name: 'Disk Model B',
        contextLength: 4096,
        promptCostPerMillion: 0.3,
        completionCostPerMillion: 0.5,
        isModerated: false,
        supportsStructuredOutput: true,
        outputModalities: ['text'],
        inputModalities: ['text'],
        supportsImageOutput: false,
        supportsImageInput: false,
        isImageOnly: false,
        maxReferenceImages: null,
        imageProviderOptions: [],
        providerCount: 2,
      },
    ],
    unservedIds: ['disk/dead'],
    uncheckedIds: ['disk/flaky'],
    verdicts: { 'disk/verdict': { outcome: 'served', providerCount: 1, checkedAt: VerdictTime } },
    ...overrides,
  };
}

/**
 * @param {string} dirPath
 * @param {unknown} content
 * @returns {string}
 * @throws {Error}
 */
function writeCacheFile(dirPath, content) {
  const cachePath = path.join(dirPath, 'cache.json');
  fs.writeFileSync(cachePath, typeof content === 'string' ? content : JSON.stringify(content), 'utf8');
  return cachePath;
}

/**
 * @param {import('node:test').TestContext} testContext
 * @returns {{mock: {calls: Array<{arguments: unknown[]}>}}}
 * @throws {Error}
 */
function silenceStderr(testContext) {
  return testContext.mock.method(console, 'error', () => {});
}

/**
 * @param {() => boolean} predicate
 * @returns {Promise<void>}
 * @throws {Error}
 */
async function waitUntil(predicate) {
  const deadlineMs = Date.now() + 3000;
  while (!predicate()) {
    if (Date.now() > deadlineMs) {
      throw new Error('Timed out waiting for a condition.');
    }
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
}

/**
 * @param {() => void} action
 * @param {number} microtaskCount
 * @returns {void}
 */
function runAfterMicrotasks(action, microtaskCount) {
  if (microtaskCount <= 0) {
    action();
    return;
  }
  queueMicrotask(() => runAfterMicrotasks(action, microtaskCount - 1));
}

describe('ModelAvailability enum', () => {
  it('labels every case and rejects unknown values', () => {
    assert.equal(ModelAvailability.label(ModelAvailability.Served), 'Served');
    assert.equal(ModelAvailability.label(ModelAvailability.Unserved), 'Unserved');
    assert.equal(ModelAvailability.label(ModelAvailability.Unchecked), 'Unchecked');
    assert.throws(() => ModelAvailability.label('nope'), RangeError);
  });
});

describe('ModelCatalog.isValidModelId', () => {
  it('accepts the measured ID forms', () => {
    for (const modelId of [
      'thedrummer/cydonia-24b-v4.1',
      'nousresearch/hermes-4-405b',
      '~openai/gpt-luna-latest',
      'google/gemini-3.8-flash:free',
      'openai/gpt-5:tee',
      'cognitivecomputations/dolphin-mistral-24b-venice-edition',
      'a/b',
      'x-y.z_w/model.v1-2',
    ]) {
      assert.equal(ModelCatalog.isValidModelId(modelId), true, modelId);
    }
  });

  it('rejects query, fragment, space, dot-dot, empty segment and non-string forms', () => {
    for (const modelId of [
      'thedrummer/cydonia-24b-v4.1/endpoints?x=',
      'a/b?x=1',
      'a/b#c',
      'a b/c',
      'a/b c',
      'a/b..c',
      '../x/y',
      'a..b/c',
      '',
      'a',
      'a/',
      '/b',
      'a//b',
      'a/b/c',
      '.a/b',
      'a/.b',
      '-a/b',
      'a/b\n',
      5,
      null,
      undefined,
      {},
    ]) {
      assert.equal(ModelCatalog.isValidModelId(modelId), false, String(modelId));
    }
  });
});

describe('ModelCatalog constructor and defaults', () => {
  it('serves the 11 verified default slots (with blank optional fallback slots) and no static recommended list', () => {
    const catalog = new ModelCatalog();
    assert.deepEqual({ ...catalog.getDefaults() }, {
      director: BrainCatalog.DefaultDirectorModel,
      composer: BrainCatalog.DefaultComposerModel,
      main: BrainCatalog.DefaultMainModel,
      recurring: BrainCatalog.DefaultRecurringModel,
      scribe: BrainCatalog.DefaultScribeModel,
      pedant: BrainCatalog.DefaultPedantModel,
      muse: BrainCatalog.DefaultMuseModel,
      bookPass: BrainCatalog.DefaultBookPassModel,
      brainRound: BrainCatalog.DefaultBrainModel,
      proseFallback: BrainCatalog.Blank,
      logicFallback: BrainCatalog.Blank,
    });
    assert.equal(Object.isFrozen(catalog.getDefaults()), true);
    assert.equal(catalog.getRecommended, undefined);
    const rawCatalog = JSON.parse(
      fs.readFileSync(path.resolve(import.meta.dirname, '..', 'src', 'openrouter', 'recommended-models.json'), 'utf8'),
    );
    assert.deepEqual(Object.keys(rawCatalog), ['defaultSlots']);
    for (const [slotKey, defaultId] of Object.entries(rawCatalog.defaultSlots)) {
      if (CampaignModelSettings.Settings.OptionalSlotSet.has(slotKey) && defaultId === BrainCatalog.Blank) {
        continue;
      }
      assert.equal(ModelCatalog.isValidModelId(defaultId), true);
    }
  });

  it('validates cachePath, endpointsUrlFor and configuredIdsProvider', () => {
    assert.throws(() => new ModelCatalog({ cachePath: 5 }), TypeError);
    assert.throws(() => new ModelCatalog({ cachePath: {} }), TypeError);
    assert.throws(() => new ModelCatalog({ cachePath: '' }), RangeError);
    assert.throws(() => new ModelCatalog({ cachePath: '   ' }), RangeError);
    assert.throws(() => new ModelCatalog({ cachePath: 'cache\0.json' }), RangeError);
    assert.throws(() => new ModelCatalog({ endpointsUrlFor: 'nope' }), TypeError);
    assert.throws(() => new ModelCatalog({ configuredIdsProvider: 'nope' }), TypeError);
    assert.throws(() => new ModelCatalog(null), TypeError);
    assert.doesNotThrow(() => new ModelCatalog({ cachePath: null }));
  });

  it('refuses to load a catalog file whose defaultSlots lacks the brainRound slot', () => {
    const tempDir = createTempDir();
    const rawCatalog = JSON.parse(
      fs.readFileSync(
        path.resolve(
          import.meta.dirname,
          BrainCatalog.ParentDir,
          BrainCatalog.SourceDirName,
          BrainCatalog.CatalogDirName,
          BrainCatalog.CatalogFileName,
        ),
        BrainCatalog.Encoding,
      ),
    );
    delete rawCatalog.defaultSlots[BrainCatalog.Slot];
    const catalogPath = path.join(tempDir, BrainCatalog.FileName);
    fs.writeFileSync(catalogPath, JSON.stringify(rawCatalog), BrainCatalog.Encoding);
    assert.throws(() => new ModelCatalog({ catalogPath }), new RangeError(BrainCatalog.MissingMessage));

    rawCatalog.defaultSlots[BrainCatalog.Slot] = BrainCatalog.WhitespaceOnly;
    fs.writeFileSync(catalogPath, JSON.stringify(rawCatalog), BrainCatalog.Encoding);
    assert.throws(() => new ModelCatalog({ catalogPath }), new RangeError(BrainCatalog.MissingMessage));
  });

  it('rejects a bad refresh flag and a bad signal', async () => {
    const { catalog } = createFakeModelCatalog();
    await assert.rejects(() => catalog.listModels({ refresh: 'yes' }), TypeError);
    await assert.rejects(() => catalog.listModels({ signal: {} }), TypeError);
    await assert.rejects(() => catalog.checkModel('a/b', { signal: {} }), TypeError);
  });
});

describe('ModelCatalog refresh and provider check', () => {
  it('keeps served models, leaves out unserved and unchecked ones, and reports the unchecked count', async (testContext) => {
    const stderr = silenceStderr(testContext);
    const tempDir = createTempDir();
    const cachePath = path.join(tempDir, 'cache.json');
    const fake = createFakeModelCatalog({
      cachePath,
      timeoutMs: 50,
      nowProvider: () => NowMs,
      modelIds: [
        'ok/one',
        'ok/two',
        'zero/none',
        'nf/notfound',
        'err/boom',
        'slow/timeout',
        'bad/json',
        'net/fail',
      ],
      answerProvider: async (modelId, init) => {
        switch (modelId) {
          case 'ok/two':
            return endpointsResponse(2);
          case 'zero/none':
            return endpointsResponse(0);
          case 'nf/notfound':
            return new Response(JSON.stringify({ error: { message: 'Not Found', code: 404 } }), { status: 404 });
          case 'err/boom':
            return new Response('boom', { status: 500 });
          case 'slow/timeout':
            return await waitForAbort(init.signal);
          case 'bad/json':
            return new Response('not json', { status: 200 });
          case 'net/fail':
            throw new Error('socket hang up');
          default:
            return undefined;
        }
      },
    });

    const result = await fake.catalog.listModels({ refresh: true });
    assert.deepEqual(result.openrouter.map((model) => [model.id, model.providerCount]), [
      ['ok/one', 1],
      ['ok/two', 2],
    ]);
    assert.equal(result.stale, false);
    assert.equal(result.fetchedAt, new Date(NowMs).toISOString());
    assert.equal(
      result.warning,
      '4 of 8 models could not be checked (first reason: malformed response); they are left out until the next refresh.',
    );
    assert.equal(stderr.mock.calls.length, 1);
    assert.equal(stderr.mock.calls[0].arguments[0], result.warning);
    assert.equal(fake.listRequests, 1);
    assert.equal(fake.providerRequests.length, 8);

    assert.equal(fake.catalog.modelStatus('ok/one'), ModelAvailability.Served);
    assert.equal(fake.catalog.modelStatus('zero/none'), ModelAvailability.Unserved);
    assert.equal(fake.catalog.modelStatus('nf/notfound'), ModelAvailability.Unserved);
    for (const uncheckedId of ['err/boom', 'slow/timeout', 'bad/json', 'net/fail']) {
      assert.equal(fake.catalog.modelStatus(uncheckedId), ModelAvailability.Unchecked, uncheckedId);
    }
    assert.equal(fake.catalog.modelStatus('never/seen'), null);
    for (const checkedId of ['ok/one', 'zero/none', 'nf/notfound', 'err/boom', 'slow/timeout']) {
      assert.equal(fake.catalog.modelCheckedAt(checkedId), NowIso, checkedId);
    }
    assert.equal(fake.catalog.modelCheckedAt('never/seen'), null);

    const written = JSON.parse(fs.readFileSync(cachePath, 'utf8'));
    assert.equal(written.version, 6);
    assert.equal(written.fetchedAtMs, NowMs);
    assert.deepEqual(written.models.map((model) => model.providerCount), [1, 2]);
    assert.deepEqual(written.unservedIds, ['nf/notfound', 'zero/none']);
    assert.deepEqual(written.uncheckedIds, ['bad/json', 'err/boom', 'net/fail', 'slow/timeout']);
    assert.deepEqual(written.verdicts, {});
    assert.deepEqual(fs.readdirSync(tempDir), ['cache.json']);
  });

  it('normalizes upstream records: skips invalid IDs, dedupes, sorts, and keeps costs per million', async () => {
    const fake = createFakeModelCatalog({
      answerList: () => new Response(
        JSON.stringify({
          data: [
            { id: 'z/last', name: ' Z ', context_length: 10, pricing: { prompt: '0.0000007', completion: 'x' }, top_provider: { is_moderated: true }, supported_parameters: ['response_format'] },
            { id: 'a/first' },
            { id: 'a/first', name: 'Duplicate' },
            { id: 'bad id/x' },
            { id: 'a/b?x=1' },
            { id: 5 },
            null,
          ],
        }),
        { status: 200 },
      ),
    });
    const result = await fake.catalog.listModels();
    assert.deepEqual(result.openrouter.map((model) => model.id), ['a/first', 'z/last']);
    const last = result.openrouter[1];
    assert.equal(last.name, 'Z');
    assert.equal(last.contextLength, 10);
    assert.equal(last.promptCostPerMillion, 0.7);
    assert.equal(last.completionCostPerMillion, null);
    assert.equal(last.isModerated, true);
    assert.equal(last.supportsStructuredOutput, true);
    assert.equal(result.openrouter[0].name, 'a/first');
    assert.equal(Object.isFrozen(result.openrouter), true);
    assert.deepEqual(fake.providerRequests, ['a/first', 'z/last']);
  });

  it('sends at most 10 provider requests at once and reaches 10', async () => {
    const modelIds = Array.from(Array(35).keys(), (index) => `bulk/model-${String(index).padStart(2, '0')}`);
    let inFlight = 0;
    let maxInFlight = 0;
    const fake = createFakeModelCatalog({
      modelIds,
      answerProvider: async () => {
        inFlight += 1;
        maxInFlight = Math.max(maxInFlight, inFlight);
        await new Promise((resolve) => setTimeout(resolve, 5));
        inFlight -= 1;
        return undefined;
      },
    });
    const result = await fake.catalog.listModels();
    assert.equal(result.openrouter.length, 35);
    assert.equal(maxInFlight, 10);
  });

  it('keeps the previous cache and sends no provider request when the list request fails', async (testContext) => {
    const stderr = silenceStderr(testContext);
    let mode = 'ok';
    const failures = {
      http: [() => new Response('down', { status: 503 }), 'OpenRouter models catalog returned HTTP 503.'],
      json: [() => new Response('not-json', { status: 200 }), 'OpenRouter models catalog returned malformed JSON.'],
      shape: [() => new Response(JSON.stringify({ items: [] }), { status: 200 }), 'OpenRouter models catalog response is missing data array.'],
      network: [() => {
        throw new Error('connection refused');
      }, 'Failed to fetch OpenRouter models catalog: connection refused'],
      timeout: [(init) => waitForAbort(init.signal), 'Timed out fetching OpenRouter models catalog.'],
    };
    const fake = createFakeModelCatalog({
      modelIds: ['keep/me'],
      timeoutMs: 50,
      answerList: (init) => (mode === 'ok' ? undefined : failures[mode][0](init)),
    });
    const first = await fake.catalog.listModels();
    assert.equal(first.openrouter.length, 1);
    const providerRequestsAfterFirst = fake.providerRequests.length;

    for (const failureMode of Object.keys(failures)) {
      mode = failureMode;
      const result = await fake.catalog.listModels({ refresh: true });
      assert.equal(result.stale, true, failureMode);
      assert.equal(result.warning, `${failures[failureMode][1]} Showing cached OpenRouter catalog.`, failureMode);
      assert.deepEqual(result.openrouter.map((model) => model.id), ['keep/me']);
      assert.equal(result.fetchedAt, first.fetchedAt);
      assert.equal(fake.catalog.modelStatus('keep/me'), ModelAvailability.Served);
    }
    assert.equal(fake.providerRequests.length, providerRequestsAfterFirst);
    assert.equal(stderr.mock.calls.length, Object.keys(failures).length);
  });

  it('returns an empty stale result on a cold start failure', async (testContext) => {
    silenceStderr(testContext);
    const fake = createFakeModelCatalog({
      answerList: () => new Response('down', { status: 503 }),
    });
    const result = await fake.catalog.listModels();
    assert.deepEqual([...result.openrouter], []);
    assert.equal(result.fetchedAt, null);
    assert.equal(result.stale, true);
    assert.equal(result.warning, 'OpenRouter models catalog returned HTTP 503.');
    assert.deepEqual({ ...result.defaults }, { ...fake.catalog.getDefaults() });
    assert.equal(fake.providerRequests.length, 0);
  });

  it('replaces the cache with 0 models when every provider request fails, and a models: [] file loads as valid', async (testContext) => {
    silenceStderr(testContext);
    const tempDir = createTempDir();
    const cachePath = path.join(tempDir, 'cache.json');
    let providersDown = false;
    const fake = createFakeModelCatalog({
      cachePath,
      nowProvider: () => NowMs,
      modelIds: ['m/one', 'm/two', 'm/three'],
      answerProvider: () => (providersDown ? new Response('boom', { status: 500 }) : undefined),
    });
    assert.equal((await fake.catalog.listModels()).openrouter.length, 3);

    providersDown = true;
    const refreshed = await fake.catalog.listModels({ refresh: true });
    assert.deepEqual([...refreshed.openrouter], []);
    assert.equal(refreshed.stale, false);
    assert.match(refreshed.warning, /^3 of 3 models could not be checked \(first reason: HTTP 500\)/);
    assert.equal(fake.catalog.modelStatus('m/one'), ModelAvailability.Unchecked);

    const reloaded = createFakeModelCatalog({ cachePath, nowProvider: () => NowMs });
    const result = await reloaded.catalog.listModels();
    assert.equal(reloaded.listRequests, 0);
    assert.deepEqual([...result.openrouter], []);
    assert.equal(result.stale, false);
    assert.equal(result.fetchedAt, new Date(NowMs).toISOString());
  });

  it('provider-checks configured models missing from the list (ruling 16) without adding them to the dropdowns', async (testContext) => {
    silenceStderr(testContext);
    const fake = createFakeModelCatalog({
      modelIds: ['list/me'],
      configuredIds: ['cfg/served', 'cfg/dead', 'cfg/gone', 'cfg/flaky', 'list/me', 'bad id', 'cfg/served', 5],
      answerProvider: (modelId) => {
        switch (modelId) {
          case 'cfg/dead':
            return endpointsResponse(0);
          case 'cfg/gone':
            return new Response('{}', { status: 404 });
          case 'cfg/flaky':
            return new Response('boom', { status: 500 });
          default:
            return undefined;
        }
      },
    });
    const result = await fake.catalog.listModels();
    assert.deepEqual(result.openrouter.map((model) => model.id), ['list/me']);
    assert.deepEqual(fake.providerRequests.toSorted(), ['cfg/dead', 'cfg/flaky', 'cfg/gone', 'cfg/served', 'list/me']);
    assert.equal(fake.catalog.modelStatus('cfg/served'), ModelAvailability.Served);
    assert.equal(fake.catalog.modelStatus('cfg/dead'), ModelAvailability.Unserved);
    assert.equal(fake.catalog.modelStatus('cfg/gone'), ModelAvailability.Unserved);
    assert.equal(fake.catalog.modelStatus('cfg/flaky'), ModelAvailability.Unchecked);
    assert.equal(fake.catalog.modelStatus('bad id'), null);
    for (const configuredId of ['cfg/served', 'cfg/dead', 'cfg/gone', 'cfg/flaky', 'list/me']) {
      assert.equal(fake.catalog.modelCheckedAt(configuredId), result.fetchedAt, configuredId);
    }
    assert.equal(fake.catalog.modelCheckedAt('bad id'), null);
  });

  it('rejects when configuredIdsProvider does not return an array', async () => {
    const fake = createFakeModelCatalog({ modelIds: ['a/b'], configuredIds: () => 'nope' });
    await assert.rejects(() => fake.catalog.listModels(), TypeError);
  });
});

describe('ModelCatalog cache lifetime', () => {
  it('serves from memory until exactly 4 hours, refreshes at the boundary, and on clock rollback', async () => {
    let nowMs = NowMs;
    const fake = createFakeModelCatalog({ modelIds: ['a/b'], nowProvider: () => nowMs });
    assert.equal((await fake.catalog.listModels()).stale, false);
    assert.equal(fake.listRequests, 1);

    nowMs = NowMs + TtlMs - 1;
    await fake.catalog.listModels();
    assert.equal(fake.listRequests, 1);
    assert.equal(fake.providerRequests.length, 1);

    nowMs = NowMs + TtlMs;
    await fake.catalog.listModels();
    assert.equal(fake.listRequests, 2);

    const secondFetchMs = nowMs;
    nowMs = secondFetchMs - 1;
    await fake.catalog.listModels();
    assert.equal(fake.listRequests, 3);

    await fake.catalog.listModels({ refresh: true });
    assert.equal(fake.listRequests, 4);
  });

  it('samples the clock once, after the last provider request', async () => {
    let nowMs = NowMs;
    const fake = createFakeModelCatalog({
      modelIds: ['a/b'],
      nowProvider: () => nowMs,
      answerProvider: () => {
        nowMs += 1000;
        return undefined;
      },
    });
    const result = await fake.catalog.listModels();
    assert.equal(result.fetchedAt, new Date(NowMs + 1000).toISOString());
  });
});

describe('ModelCatalog disk cache', () => {
  it('round-trips through the file: a fresh disk cache sends nothing and an expired one refetches and overwrites', async () => {
    const tempDir = createTempDir();
    const cachePath = path.join(tempDir, 'nested', 'cache.json');
    const first = createFakeModelCatalog({ cachePath, nowProvider: () => NowMs, modelIds: ['a/one', 'b/two'] });
    const firstResult = await first.catalog.listModels();
    assert.equal(fs.statSync(cachePath).mode & 0o777, 0o600);

    const second = createFakeModelCatalog({ cachePath, nowProvider: () => NowMs + TtlMs - 1 });
    const secondResult = await second.catalog.listModels();
    assert.equal(second.listRequests, 0);
    assert.equal(second.providerRequests.length, 0);
    assert.deepEqual(secondResult.openrouter, firstResult.openrouter);
    assert.equal(secondResult.fetchedAt, firstResult.fetchedAt);
    assert.equal(secondResult.stale, false);
    assert.equal(second.catalog.modelStatus('a/one'), ModelAvailability.Served);

    const expiredMs = NowMs + TtlMs;
    const third = createFakeModelCatalog({ cachePath, nowProvider: () => expiredMs, modelIds: ['c/three'] });
    const thirdResult = await third.catalog.listModels();
    assert.equal(third.listRequests, 1);
    assert.deepEqual(thirdResult.openrouter.map((model) => model.id), ['c/three']);
    assert.equal(JSON.parse(fs.readFileSync(cachePath, 'utf8')).fetchedAtMs, expiredMs);
  });

  it('loads a hand-written valid file, skipping malformed entries, deduping and sorting', async () => {
    const tempDir = createTempDir();
    const goodEntry = buildCacheFile().models[0];
    const cachePath = writeCacheFile(tempDir, buildCacheFile({
      models: [
        { ...goodEntry, id: 'z/last', name: '  ', contextLength: -5, promptCostPerMillion: -1, completionCostPerMillion: 'x', isModerated: 'yes', supportsStructuredOutput: 'yes' },
        goodEntry,
        { ...goodEntry, name: 'Duplicate' },
        { ...goodEntry, id: 'no/providers', providerCount: 0 },
        { ...goodEntry, id: 'frac/providers', providerCount: 1.5 },
        { ...goodEntry, id: '' },
        { name: 'no id', providerCount: 1 },
        'string',
        null,
      ],
    }));
    const fake = createFakeModelCatalog({ cachePath, nowProvider: () => NowMs });
    const result = await fake.catalog.listModels();
    assert.equal(fake.listRequests, 0);
    assert.deepEqual(result.openrouter.map((model) => model.id), ['disk/model-b', 'z/last']);
    assert.equal(result.openrouter[0].name, 'Disk Model B');
    const last = result.openrouter[1];
    assert.equal(last.name, 'z/last');
    assert.equal(last.contextLength, null);
    assert.equal(last.promptCostPerMillion, null);
    assert.equal(last.completionCostPerMillion, null);
    assert.equal(last.isModerated, null);
    assert.equal(last.supportsStructuredOutput, false);
    assert.equal(fake.catalog.modelStatus('disk/dead'), ModelAvailability.Unserved);
    assert.equal(fake.catalog.modelStatus('disk/flaky'), ModelAvailability.Unchecked);
    assert.equal(fake.catalog.modelStatus('disk/verdict'), ModelAvailability.Served);
    assert.equal(fake.catalog.modelStatus('disk/model-b'), ModelAvailability.Served);
    assert.equal(fake.catalog.modelCheckedAt('disk/verdict'), VerdictTime);
    assert.equal(fake.catalog.modelCheckedAt('disk/dead'), NowIso);
    assert.equal(fake.catalog.modelCheckedAt('disk/flaky'), NowIso);
    assert.equal(fake.catalog.modelCheckedAt('disk/model-b'), NowIso);
  });

  it('treats every malformed file as a cache miss, recovers on the next live fetch, and rewrites a valid file', async () => {
    const goodEntry = buildCacheFile().models[0];
    const malformedFiles = {
      'invalid JSON': '{not json',
      'null root': 'null',
      'array root': '[]',
      'primitive root': '5',
      'version 1': buildCacheFile({ version: 1 }),
      'missing version': buildCacheFile({ version: undefined }),
      'negative fetchedAtMs': buildCacheFile({ fetchedAtMs: -1, fetchedAt: new Date(0).toISOString() }),
      'fractional fetchedAtMs': buildCacheFile({ fetchedAtMs: NowMs + 0.5 }),
      'string fetchedAtMs': buildCacheFile({ fetchedAtMs: String(NowMs) }),
      'non-string fetchedAt': buildCacheFile({ fetchedAt: 5 }),
      'unparseable fetchedAt': buildCacheFile({ fetchedAt: 'garbage' }),
      'mismatched fetchedAt': buildCacheFile({ fetchedAt: new Date(NowMs + 1000).toISOString() }),
      'models not an array': buildCacheFile({ models: {} }),
      'unservedIds not an array': buildCacheFile({ unservedIds: 'x' }),
      'unservedIds with a non-string': buildCacheFile({ unservedIds: ['a/b', 1] }),
      'uncheckedIds not an array': buildCacheFile({ uncheckedIds: null }),
      'uncheckedIds with a non-string': buildCacheFile({ uncheckedIds: [null] }),
      'verdicts an array': buildCacheFile({ verdicts: [] }),
      'verdicts missing': buildCacheFile({ verdicts: undefined }),
      'verdict with unknown outcome': buildCacheFile({
        verdicts: { 'a/b': { outcome: 'maybe', providerCount: 1, checkedAt: VerdictTime } },
      }),
      'verdict with zero providerCount': buildCacheFile({
        verdicts: { 'a/b': { outcome: 'served', providerCount: 0, checkedAt: VerdictTime } },
      }),
      'verdict with missing providerCount': buildCacheFile({
        verdicts: { 'a/b': { outcome: 'served', checkedAt: VerdictTime } },
      }),
      'verdict not an object': buildCacheFile({ verdicts: { 'a/b': 'served' } }),
      'verdict with missing checkedAt': buildCacheFile({
        verdicts: { 'a/b': { outcome: 'served', providerCount: 1 } },
      }),
      'verdict with non-string checkedAt': buildCacheFile({
        verdicts: { 'a/b': { outcome: 'served', providerCount: 1, checkedAt: 1_800_000_000_000 } },
      }),
      'verdict with unparseable checkedAt': buildCacheFile({
        verdicts: { 'a/b': { outcome: 'served', providerCount: 1, checkedAt: 'garbage' } },
      }),
      'models all invalid': buildCacheFile({ models: [{ ...goodEntry, providerCount: undefined }, null] }),
      'epoch fetchedAtMs with models': buildCacheFile({
        fetchedAtMs: 0,
        fetchedAt: new Date(0).toISOString(),
        unservedIds: [],
        uncheckedIds: [],
      }),
      'epoch fetchedAtMs with unservedIds': buildCacheFile({
        fetchedAtMs: 0,
        fetchedAt: new Date(0).toISOString(),
        models: [],
        uncheckedIds: [],
      }),
      'epoch fetchedAtMs with uncheckedIds': buildCacheFile({
        fetchedAtMs: 0,
        fetchedAt: new Date(0).toISOString(),
        models: [],
        unservedIds: [],
      }),
    };

    for (const [caseName, content] of Object.entries(malformedFiles)) {
      const tempDir = createTempDir();
      const cachePath = writeCacheFile(tempDir, content);
      const fake = createFakeModelCatalog({ cachePath, nowProvider: () => NowMs, modelIds: ['fresh/model'] });
      assert.equal(fake.catalog.modelStatus('disk/dead'), null, caseName);
      assert.equal(fake.catalog.modelStatus('disk/verdict'), null, caseName);
      const result = await fake.catalog.listModels();
      assert.equal(fake.listRequests, 1, caseName);
      assert.deepEqual(result.openrouter.map((model) => model.id), ['fresh/model'], caseName);
      const rewritten = JSON.parse(fs.readFileSync(cachePath, 'utf8'));
      assert.equal(rewritten.version, 6, caseName);
      assert.deepEqual(rewritten.models.map((model) => model.id), ['fresh/model'], caseName);
    }
  });

  it('reloads the verdicts of a valid epoch file with empty lists and still lists live', async () => {
    const tempDir = createTempDir();
    const cachePath = writeCacheFile(tempDir, buildCacheFile({
      fetchedAtMs: 0,
      fetchedAt: new Date(0).toISOString(),
      models: [],
      unservedIds: [],
      uncheckedIds: [],
    }));
    const fake = createFakeModelCatalog({ cachePath, nowProvider: () => NowMs, modelIds: ['fresh/model'] });
    assert.equal(fake.catalog.modelStatus('disk/verdict'), ModelAvailability.Served);
    assert.equal(fake.catalog.modelCheckedAt('disk/verdict'), VerdictTime);
    assert.equal(fake.catalog.modelStatus('disk/model-b'), null);
    const result = await fake.catalog.listModels();
    assert.equal(fake.listRequests, 1);
    assert.deepEqual(result.openrouter.map((model) => model.id), ['fresh/model']);
  });

  it('refuses a symlink at the cache path on read (ELOOP) and on write (ELOOP)', async () => {
    const tempDir = createTempDir();
    const targetPath = path.join(tempDir, 'target.json');
    fs.writeFileSync(targetPath, JSON.stringify(buildCacheFile()), 'utf8');
    const readLinkPath = path.join(tempDir, 'read-link.json');
    fs.symlinkSync(targetPath, readLinkPath);
    assert.throws(() => createFakeModelCatalog({ cachePath: readLinkPath }), (error) => error.code === 'ELOOP');

    const writeLinkPath = path.join(tempDir, 'write-link.json');
    const fake = createFakeModelCatalog({ cachePath: writeLinkPath, modelIds: ['a/b'] });
    fs.symlinkSync(targetPath, writeLinkPath);
    await assert.rejects(() => fake.catalog.listModels(), (error) => error.code === 'ELOOP');
    assert.equal(JSON.parse(fs.readFileSync(targetPath, 'utf8')).models[0].id, 'disk/model-b');
    assert.deepEqual(fs.readdirSync(tempDir).toSorted(), ['read-link.json', 'target.json', 'write-link.json']);

    const danglingPath = path.join(tempDir, 'dangling.json');
    const danglingFake = createFakeModelCatalog({ cachePath: danglingPath, modelIds: ['a/b'] });
    fs.symlinkSync(path.join(tempDir, 'missing-target.json'), danglingPath);
    await assert.rejects(() => danglingFake.catalog.listModels(), (error) => error.code === 'ELOOP');
    assert.equal(fs.existsSync(path.join(tempDir, 'missing-target.json')), false);
  });

  it('throws loudly for a non-ENOENT read error', () => {
    const tempDir = createTempDir();
    const directoryPath = path.join(tempDir, 'cache.json');
    fs.mkdirSync(directoryPath);
    assert.throws(() => createFakeModelCatalog({ cachePath: directoryPath }), (error) => error.code === 'EISDIR');
  });

  it('returns live models with stale false and a warning when the cache write fails, unchecked text first', async (testContext) => {
    const stderr = silenceStderr(testContext);
    const tempDir = createTempDir();
    const blockerPath = path.join(tempDir, 'blocker');
    const cachePath = path.join(blockerPath, 'cache.json');
    const fake = createFakeModelCatalog({
      cachePath,
      modelIds: ['a/one', 'b/two'],
      answerProvider: (modelId) => (modelId === 'b/two' ? new Response('boom', { status: 500 }) : undefined),
    });
    fs.writeFileSync(blockerPath, 'a file where a directory should be', 'utf8');

    const result = await fake.catalog.listModels();
    assert.equal(result.stale, false);
    assert.deepEqual(result.openrouter.map((model) => model.id), ['a/one']);
    assert.match(
      result.warning,
      /^1 of 2 models could not be checked \(first reason: HTTP 500\); they are left out until the next refresh\. Loaded live OpenRouter models, but failed to update local cache: .+/,
    );
    assert.equal(stderr.mock.calls.length, 1);
    assert.equal(stderr.mock.calls[0].arguments[0], result.warning);
    assert.deepEqual(fs.readdirSync(tempDir), ['blocker']);
  });

  it('reports only the cache text when the write fails and nothing was unchecked', async (testContext) => {
    silenceStderr(testContext);
    const tempDir = createTempDir();
    const blockerPath = path.join(tempDir, 'blocker');
    const fake = createFakeModelCatalog({ cachePath: path.join(blockerPath, 'cache.json'), modelIds: ['a/one'] });
    fs.writeFileSync(blockerPath, 'x', 'utf8');
    const result = await fake.catalog.listModels();
    assert.match(result.warning, /^Loaded live OpenRouter models, but failed to update local cache: .+/);
    assert.equal(result.stale, false);
  });
});

describe('ModelCatalog shared refresh, abort and close', () => {
  it('runs one refresh for overlapping calls and lets one caller abort without ending it', async () => {
    const gate = createGate();
    const fake = createFakeModelCatalog({
      modelIds: ['a/one', 'b/two'],
      answerList: async () => {
        await gate.promise;
        return undefined;
      },
    });
    const abortController = new AbortController();
    const first = fake.catalog.listModels({ refresh: true });
    const second = fake.catalog.listModels({ refresh: true, signal: abortController.signal });
    const third = fake.catalog.listModels();
    abortController.abort();
    await assert.rejects(() => second, (error) => error.name === 'AbortError');
    gate.open();
    const [firstResult, thirdResult] = await Promise.all([first, third]);
    assert.equal(firstResult, thirdResult);
    assert.equal(fake.listRequests, 1);
    assert.deepEqual(fake.providerRequests.toSorted(), ['a/one', 'b/two']);

    await fake.catalog.listModels();
    assert.equal(fake.listRequests, 1);
  });

  it('rejects immediately with AbortError for an already aborted signal and sends nothing', async () => {
    const fake = createFakeModelCatalog({ modelIds: ['a/b'] });
    const abortController = new AbortController();
    abortController.abort();
    await assert.rejects(() => fake.catalog.listModels({ signal: abortController.signal }), (error) => error.name === 'AbortError');
    await assert.rejects(() => fake.catalog.checkModel('a/b', { signal: abortController.signal }), (error) => error.name === 'AbortError');
    assert.equal(fake.listRequests, 0);
    assert.equal(fake.providerRequests.length, 0);
  });

  it('rejects with AbortError when the signal aborts during the list body read', async () => {
    const abortController = new AbortController();
    const fake = createFakeModelCatalog({
      answerList: (init) => ({
        ok: true,
        status: 200,
        json: () => waitForAbort(init.signal),
      }),
    });
    const pending = fake.catalog.listModels({ signal: abortController.signal });
    await new Promise((resolve) => setTimeout(resolve, 10));
    abortController.abort();
    await assert.rejects(() => pending, (error) => error.name === 'AbortError');
    fake.catalog.close();
  });

  it('close() aborts a running refresh, leaves memory and disk unchanged, and is final', async () => {
    const tempDir = createTempDir();
    const cachePath = path.join(tempDir, 'cache.json');
    const gate = createGate();
    let hold = false;
    const fake = createFakeModelCatalog({
      cachePath,
      nowProvider: () => NowMs,
      modelIds: ['a/one'],
      answerList: async (init) => {
        if (hold) {
          await Promise.race([gate.promise, waitForAbort(init.signal)]);
        }
        return undefined;
      },
    });
    await fake.catalog.listModels();
    const diskBefore = fs.readFileSync(cachePath, 'utf8');
    const resultBefore = await fake.catalog.listModels();

    hold = true;
    const running = fake.catalog.listModels({ refresh: true });
    await new Promise((resolve) => setTimeout(resolve, 10));
    fake.catalog.close();
    await assert.rejects(() => running, (error) => error.name === 'AbortError');
    assert.equal(fs.readFileSync(cachePath, 'utf8'), diskBefore);
    assert.equal(fake.catalog.modelCheckedAt('a/one'), resultBefore.fetchedAt);
    assert.equal(fake.catalog.modelStatus('a/one'), ModelAvailability.Served);

    const requestsBefore = fake.listRequests;
    const afterClose = await fake.catalog.listModels({ refresh: true });
    assert.equal(afterClose.openrouter.length, 1);
    assert.equal(fake.listRequests, requestsBefore);
    await assert.rejects(() => fake.catalog.checkModel('a/one'), (error) => error.name === 'AbortError');
  });

  it('close() before any cache leaves no cache file and returns an empty list', async () => {
    const tempDir = createTempDir();
    const cachePath = path.join(tempDir, 'cache.json');
    const gate = createGate();
    const fake = createFakeModelCatalog({
      cachePath,
      modelIds: ['a/one'],
      answerList: async (init) => {
        await Promise.race([gate.promise, waitForAbort(init.signal)]);
        return undefined;
      },
    });
    const running = fake.catalog.listModels();
    await new Promise((resolve) => setTimeout(resolve, 10));
    fake.catalog.close();
    await assert.rejects(() => running, (error) => error.name === 'AbortError');
    assert.equal(fs.existsSync(cachePath), false);
    const afterClose = await fake.catalog.listModels();
    assert.deepEqual([...afterClose.openrouter], []);
    assert.equal(afterClose.fetchedAt, null);
    assert.equal(afterClose.stale, true);
  });

  it('close() stops provider requests that are still in flight', async () => {
    const fake = createFakeModelCatalog({
      modelIds: ['a/one'],
      answerProvider: (modelId, init) => waitForAbort(init.signal),
    });
    const running = fake.catalog.listModels();
    await new Promise((resolve) => setTimeout(resolve, 10));
    fake.catalog.close();
    await assert.rejects(() => running, (error) => error.name === 'AbortError');
  });
});

describe('ModelCatalog.checkModel and modelStatus', () => {
  it('returns served, unserved and unchecked with the measured reasons', async () => {
    const fake = createFakeModelCatalog({
      timeoutMs: 50,
      answerProvider: async (modelId, init) => {
        switch (modelId) {
          case 'a/two':
            return endpointsResponse(2);
          case 'a/zero':
            return endpointsResponse(0);
          case 'a/gone':
            return new Response(JSON.stringify({ error: { message: 'Not Found', code: 404 } }), { status: 404 });
          case 'a/network':
            throw new Error('ECONNRESET');
          case 'a/slow':
            return await waitForAbort(init.signal);
          case 'a/boom':
            return new Response('x', { status: 500 });
          case 'a/badjson':
            return new Response('<html>', { status: 200 });
          case 'a/noshape':
            return new Response(JSON.stringify({ data: {} }), { status: 200 });
          default:
            return undefined;
        }
      },
    });
    /**
     * @param {string} modelId
     * @returns {Promise<Array<string | number | null>>}
     * @throws {Error}
     */
    const check = async (modelId) => {
      const { outcome, providerCount, reason, cacheWarning } = await fake.catalog.checkModel(modelId);
      assert.equal(cacheWarning, null);
      return [outcome, providerCount, reason];
    };
    assert.deepEqual(await check('a/one'), [ModelAvailability.Served, 1, null]);
    assert.deepEqual(await check('a/two'), [ModelAvailability.Served, 2, null]);
    assert.deepEqual(await check('a/zero'), [ModelAvailability.Unserved, null, null]);
    assert.deepEqual(await check('a/gone'), [ModelAvailability.Unserved, null, null]);
    assert.deepEqual(await check('a/network'), [ModelAvailability.Unchecked, null, 'network error: ECONNRESET']);
    assert.deepEqual(await check('a/slow'), [ModelAvailability.Unchecked, null, 'timed out after 0.05 seconds']);
    assert.deepEqual(await check('a/boom'), [ModelAvailability.Unchecked, null, 'HTTP 500']);
    assert.deepEqual(await check('a/badjson'), [ModelAvailability.Unchecked, null, 'malformed response']);
    assert.deepEqual(await check('a/noshape'), [ModelAvailability.Unchecked, null, 'malformed response']);
    assert.equal(fake.listRequests, 0);
  });

  it('refuses a malformed ID with a TypeError and sends no request', async () => {
    const fake = createFakeModelCatalog();
    for (const modelId of ['a/b/endpoints?x=', 'a/b#c', 'a b/c', 'a/b..c', '', 5, null]) {
      await assert.rejects(() => fake.catalog.checkModel(modelId), TypeError, String(modelId));
    }
    assert.equal(fake.providerRequests.length, 0);
  });

  it('records every outcome in verdicts, in memory and on disk, without changing fetchedAt or the dropdown list', async () => {
    const tempDir = createTempDir();
    const cachePath = path.join(tempDir, 'cache.json');
    let nowMs = NowMs;
    let flipped = false;
    const fake = createFakeModelCatalog({
      cachePath,
      nowProvider: () => nowMs,
      modelIds: ['list/dead', 'list/live'],
      answerProvider: (modelId) => (modelId === 'list/dead' && !flipped ? endpointsResponse(0) : undefined),
    });
    const refreshed = await fake.catalog.listModels();
    assert.equal(fake.catalog.modelStatus('list/dead'), ModelAvailability.Unserved);

    flipped = true;
    nowMs += 60_000;
    const served = await fake.catalog.checkModel('list/dead');
    assert.equal(served.outcome, ModelAvailability.Served);
    assert.equal(fake.catalog.modelStatus('list/dead'), ModelAvailability.Served);
    const unlisted = await fake.catalog.checkModel('unlisted/gone');
    assert.equal(unlisted.outcome, ModelAvailability.Served);

    const afterCheck = await fake.catalog.listModels();
    assert.equal(afterCheck.fetchedAt, refreshed.fetchedAt);
    assert.deepEqual(afterCheck.openrouter.map((model) => model.id), ['list/live']);
    assert.equal(fake.listRequests, 1);

    const onDisk = JSON.parse(fs.readFileSync(cachePath, 'utf8'));
    assert.equal(onDisk.fetchedAtMs, NowMs);
    const checkedIso = new Date(NowMs + 60_000).toISOString();
    assert.deepEqual(onDisk.verdicts, {
      'list/dead': { outcome: ModelAvailability.Served, providerCount: 1, checkedAt: checkedIso },
      'unlisted/gone': { outcome: ModelAvailability.Served, providerCount: 1, checkedAt: checkedIso },
    });
    assert.deepEqual(onDisk.unservedIds, ['list/dead']);

    const reloaded = createFakeModelCatalog({ cachePath, nowProvider: () => nowMs });
    assert.equal(reloaded.catalog.modelStatus('list/dead'), ModelAvailability.Served);
    assert.equal(reloaded.catalog.modelStatus('unlisted/gone'), ModelAvailability.Served);
    assert.equal(reloaded.catalog.modelCheckedAt('list/dead'), checkedIso);
    assert.equal(reloaded.catalog.modelCheckedAt('unlisted/gone'), checkedIso);
    assert.equal(reloaded.catalog.modelCheckedAt('list/live'), NowIso);
  });

  it('with no checked catalog a served save-time result leaves every other ID null and the file reads back as no catalog', async () => {
    const tempDir = createTempDir();
    const cachePath = path.join(tempDir, 'cache.json');
    const fake = createFakeModelCatalog({ cachePath, nowProvider: () => NowMs, modelIds: ['real/one'] });
    const result = await fake.catalog.checkModel('typed/model');
    assert.equal(result.outcome, ModelAvailability.Served);
    assert.equal(fake.catalog.modelStatus('typed/model'), ModelAvailability.Served);
    assert.equal(fake.catalog.modelStatus('other/model'), null);
    assert.equal(fake.catalog.modelCheckedAt('typed/model'), NowIso);
    assert.equal(fake.catalog.modelCheckedAt('other/model'), null);

    const onDisk = JSON.parse(fs.readFileSync(cachePath, 'utf8'));
    assert.equal(onDisk.fetchedAtMs, 0);
    assert.deepEqual(onDisk.models, []);

    const reloaded = createFakeModelCatalog({ cachePath, nowProvider: () => NowMs, modelIds: ['real/one'] });
    assert.equal(reloaded.catalog.modelStatus('typed/model'), ModelAvailability.Served);
    assert.equal(reloaded.catalog.modelCheckedAt('typed/model'), NowIso);
    assert.equal(reloaded.catalog.modelCheckedAt('other/model'), null);
    const listed = await reloaded.catalog.listModels();
    assert.equal(reloaded.listRequests, 1);
    assert.deepEqual(listed.openrouter.map((model) => model.id), ['real/one']);
    assert.equal(reloaded.catalog.modelStatus('typed/model'), null);
  });

  it('a refresh drops earlier save-time verdicts', async () => {
    const fake = createFakeModelCatalog({ modelIds: ['a/one'] });
    await fake.catalog.checkModel('typed/model');
    assert.equal(fake.catalog.modelStatus('typed/model'), ModelAvailability.Served);
    await fake.catalog.listModels({ refresh: true });
    assert.equal(fake.catalog.modelStatus('typed/model'), null);
  });

  it('adds a cache warning when the write fails and throws ELOOP for a symlink', async () => {
    const tempDir = createTempDir();
    const blockerPath = path.join(tempDir, 'blocker');
    const failing = createFakeModelCatalog({ cachePath: path.join(blockerPath, 'cache.json') });
    fs.writeFileSync(blockerPath, 'x', 'utf8');
    const warned = await failing.catalog.checkModel('a/b');
    assert.equal(warned.outcome, ModelAvailability.Served);
    assert.match(warned.cacheWarning, /^The model check result could not be written to the local cache: .+\.$/);
    assert.equal(failing.catalog.modelStatus('a/b'), ModelAvailability.Served);

    const linkPath = path.join(tempDir, 'link.json');
    const linked = createFakeModelCatalog({ cachePath: linkPath });
    fs.symlinkSync(path.join(tempDir, 'nowhere.json'), linkPath);
    await assert.rejects(() => linked.catalog.checkModel('a/b'), (error) => error.code === 'ELOOP');
  });

  it('rejects with AbortError when the signal aborts during the request and records nothing', async () => {
    const abortController = new AbortController();
    const fake = createFakeModelCatalog({ answerProvider: (modelId, init) => waitForAbort(init.signal) });
    const pending = fake.catalog.checkModel('a/b', { signal: abortController.signal });
    await new Promise((resolve) => setTimeout(resolve, 10));
    abortController.abort();
    await assert.rejects(() => pending, (error) => error.name === 'AbortError');
    assert.equal(fake.catalog.modelStatus('a/b'), null);
  });

  it('checkModel neither starts nor waits for a refresh', async () => {
    const gate = createGate();
    const fake = createFakeModelCatalog({
      modelIds: ['a/one'],
      answerList: async () => {
        await gate.promise;
        return undefined;
      },
    });
    const running = fake.catalog.listModels();
    const checked = await fake.catalog.checkModel('typed/model');
    assert.equal(checked.outcome, ModelAvailability.Served);
    assert.equal(fake.listRequests, 1);
    gate.open();
    await running;
    assert.equal(fake.listRequests, 1);
  });
});

describe('ModelCatalog check time and close gap (ruling 18 and checkModel after close)', () => {
  const GapMicrotaskCounts = Object.freeze([2, 3]);

  it('rejects with AbortError and records and writes nothing when close() lands just after the provider answer', async () => {
    for (const microtaskCount of GapMicrotaskCounts) {
      const tempDir = createTempDir();
      const cachePath = path.join(tempDir, 'cache.json');
      const fake = createFakeModelCatalog({
        cachePath,
        answerProvider: () => ({
          ok: true,
          status: 200,
          json: async () => {
            runAfterMicrotasks(() => fake.catalog.close(), microtaskCount);
            return { data: { endpoints: [{ name: 'provider' }] } };
          },
        }),
      });
      await assert.rejects(() => fake.catalog.checkModel('a/b'), (error) => error.name === 'AbortError', String(microtaskCount));
      assert.equal(fake.catalog.modelStatus('a/b'), null, String(microtaskCount));
      assert.equal(fake.catalog.modelCheckedAt('a/b'), null, String(microtaskCount));
      assert.equal(fs.existsSync(cachePath), false, String(microtaskCount));
    }
  });

  it('rejects with AbortError and records and writes nothing when the caller signal aborts just after the provider answer', async () => {
    for (const microtaskCount of GapMicrotaskCounts) {
      const tempDir = createTempDir();
      const cachePath = path.join(tempDir, 'cache.json');
      const abortController = new AbortController();
      const fake = createFakeModelCatalog({
        cachePath,
        answerProvider: () => ({
          ok: true,
          status: 200,
          json: async () => {
            runAfterMicrotasks(() => abortController.abort(), microtaskCount);
            return { data: { endpoints: [{ name: 'provider' }] } };
          },
        }),
      });
      await assert.rejects(
        () => fake.catalog.checkModel('a/b', { signal: abortController.signal }),
        (error) => error.name === 'AbortError',
        String(microtaskCount),
      );
      assert.equal(fake.catalog.modelStatus('a/b'), null, String(microtaskCount));
      assert.equal(fs.existsSync(cachePath), false, String(microtaskCount));
    }
  });

  it('stores the time the provider request answered and round-trips it through the file', async () => {
    const tempDir = createTempDir();
    const cachePath = path.join(tempDir, 'cache.json');
    let nowMs = NowMs;
    const fake = createFakeModelCatalog({
      cachePath,
      nowProvider: () => nowMs,
      answerProvider: () => {
        nowMs += 5000;
        return undefined;
      },
    });
    await fake.catalog.checkModel('a/b');
    const answeredIso = new Date(NowMs + 5000).toISOString();
    assert.equal(fake.catalog.modelCheckedAt('a/b'), answeredIso);
    assert.equal(JSON.parse(fs.readFileSync(cachePath, 'utf8')).verdicts['a/b'].checkedAt, answeredIso);

    const reloaded = createFakeModelCatalog({ cachePath, nowProvider: () => nowMs });
    assert.equal(reloaded.catalog.modelCheckedAt('a/b'), answeredIso);
  });

  it('gives a refresh verdict the refresh fetchedAt and round-trips it through the file', async () => {
    const tempDir = createTempDir();
    const cachePath = path.join(tempDir, 'cache.json');
    const fake = createFakeModelCatalog({
      cachePath,
      nowProvider: () => NowMs,
      modelIds: ['list/me'],
      configuredIds: ['cfg/unlisted'],
    });
    await fake.catalog.listModels();
    assert.equal(fake.catalog.modelCheckedAt('cfg/unlisted'), NowIso);
    assert.equal(JSON.parse(fs.readFileSync(cachePath, 'utf8')).verdicts['cfg/unlisted'].checkedAt, NowIso);

    const reloaded = createFakeModelCatalog({ cachePath, nowProvider: () => NowMs });
    assert.equal(reloaded.catalog.modelCheckedAt('cfg/unlisted'), NowIso);
    assert.equal(reloaded.catalog.modelCheckedAt('list/me'), NowIso);
    assert.equal(reloaded.catalog.modelCheckedAt('never/seen'), null);
  });
});

describe('ModelCatalog save-time results and a running refresh (ruling 17)', () => {
  /**
   * @param {{completionOffsetMs: number, cachePath: string | null}} options
   * @returns {Promise<{fake: ReturnType<typeof createFakeModelCatalog>, checkedIso: string, refreshedIso: string}>}
   * @throws {Error}
   */
  async function runCheckDuringRefresh({ completionOffsetMs, cachePath }) {
    const gate = createGate();
    let nowMs = NowMs;
    let listAnswers = 0;
    const fake = createFakeModelCatalog({
      cachePath,
      nowProvider: () => nowMs,
      modelIds: ['list/x', 'zz/hold'],
      answerProvider: async (modelId) => {
        if (modelId === 'zz/hold') {
          await gate.promise;
        }
        if (modelId === 'list/x') {
          listAnswers += 1;
          return listAnswers === 1 ? endpointsResponse(0) : undefined;
        }
        return undefined;
      },
    });
    const running = fake.catalog.listModels();
    await waitUntil(() => fake.providerRequests.includes('list/x') && fake.providerRequests.includes('zz/hold'));
    nowMs = NowMs + 30_000;
    const checked = await fake.catalog.checkModel('list/x');
    assert.equal(checked.outcome, ModelAvailability.Served);
    nowMs = NowMs + completionOffsetMs;
    gate.open();
    await running;
    return {
      fake,
      checkedIso: new Date(NowMs + 30_000).toISOString(),
      refreshedIso: new Date(NowMs + completionOffsetMs).toISOString(),
    };
  }

  it('keeps a check recorded while the refresh was running, in memory and on disk, whichever way the clock moved', async () => {
    for (const completionOffsetMs of ClockOffsetsMs) {
      const tempDir = createTempDir();
      const cachePath = path.join(tempDir, 'cache.json');
      const { fake, checkedIso, refreshedIso } = await runCheckDuringRefresh({ completionOffsetMs, cachePath });
      const label = String(completionOffsetMs);

      assert.equal(fake.catalog.modelStatus('list/x'), ModelAvailability.Served, label);
      assert.equal(fake.catalog.modelCheckedAt('list/x'), checkedIso, label);
      assert.equal(fake.catalog.modelCheckedAt('zz/hold'), refreshedIso, label);

      const onDisk = JSON.parse(fs.readFileSync(cachePath, 'utf8'));
      assert.equal(onDisk.fetchedAt, refreshedIso, label);
      assert.deepEqual(onDisk.verdicts, { 'list/x': { outcome: ModelAvailability.Served, providerCount: 1, checkedAt: checkedIso } }, label);
      assert.deepEqual(onDisk.unservedIds, ['list/x'], label);

      const reloaded = createFakeModelCatalog({ cachePath, nowProvider: () => NowMs + completionOffsetMs });
      assert.equal(reloaded.catalog.modelStatus('list/x'), ModelAvailability.Served, label);
      assert.equal(reloaded.catalog.modelCheckedAt('list/x'), checkedIso, label);
    }
  });

  it('keeps it in the in-memory result of a refresh that runs without a cache file too', async () => {
    const { fake, checkedIso } = await runCheckDuringRefresh({ completionOffsetMs: ClockOffsetsMs[1], cachePath: null });
    assert.equal(fake.catalog.modelStatus('list/x'), ModelAvailability.Served);
    assert.equal(fake.catalog.modelCheckedAt('list/x'), checkedIso);
  });

  it('replaces a check recorded before the refresh started, whichever way the clock moved', async () => {
    for (const completionOffsetMs of ClockOffsetsMs) {
      const tempDir = createTempDir();
      const cachePath = path.join(tempDir, 'cache.json');
      let nowMs = NowMs;
      let listAnswers = 0;
      const fake = createFakeModelCatalog({
        cachePath,
        nowProvider: () => nowMs,
        modelIds: ['list/x'],
        answerProvider: (modelId) => {
          listAnswers += 1;
          return modelId === 'list/x' && listAnswers > 1 ? endpointsResponse(0) : undefined;
        },
      });
      const label = String(completionOffsetMs);
      nowMs = NowMs + 30_000;
      await fake.catalog.checkModel('list/x');
      assert.equal(fake.catalog.modelStatus('list/x'), ModelAvailability.Served, label);

      nowMs = NowMs + completionOffsetMs;
      await fake.catalog.listModels({ refresh: true });
      assert.equal(fake.catalog.modelStatus('list/x'), ModelAvailability.Unserved, label);
      assert.equal(fake.catalog.modelCheckedAt('list/x'), new Date(NowMs + completionOffsetMs).toISOString(), label);
      assert.deepEqual(JSON.parse(fs.readFileSync(cachePath, 'utf8')).verdicts, {}, label);
    }
  });
});

describe('ModelAvailabilityService', () => {
  /**
   * @param {{models?: object, characters?: object[], catalogOptions?: object}} [options]
   * @returns {{service: ModelAvailabilityService, fake: ReturnType<typeof createFakeModelCatalog>, store: {models: object}}}
   * @throws {TypeError | RangeError | Error}
   */
  function buildService({ models = {}, characters = [], catalogOptions = {} } = {}) {
    const store = {
      models: {
        ...Object.fromEntries(BrainCatalog.TurnSlots.map((slotKey) => [slotKey, BrainCatalog.Blank])),
        [BrainCatalog.Slot]: BrainCatalog.Blank,
        ...models,
      },
      /**
       * @returns {{models: object}}
       */
      getSettings() {
        return { models: this.models };
      },
    };
    const scribeService = { listAllCharacters: () => characters };
    const fake = createFakeModelCatalog(catalogOptions);
    const service = new ModelAvailabilityService({ modelCatalog: fake.catalog, store, scribeService });
    return { service, fake, store };
  }

  /**
   * @param {string} modelId
   * @returns {Response | undefined}
   * @throws {Error}
   */
  const deadAnswer = (modelId) => (modelId.startsWith('dead/') ? endpointsResponse(0) : undefined);

  it('validates its dependencies', () => {
    const { fake } = buildService();
    const store = { getSettings: () => ({ models: {} }) };
    const scribeService = { listAllCharacters: () => [] };
    assert.throws(() => new ModelAvailabilityService({ store, scribeService }), TypeError);
    assert.throws(() => new ModelAvailabilityService({ modelCatalog: fake.catalog, scribeService }), TypeError);
    assert.throws(() => new ModelAvailabilityService({ modelCatalog: fake.catalog, store }), TypeError);
    const catalogWithOldCheckedAt = {
      checkModel: fake.catalog.checkModel,
      modelStatus: fake.catalog.modelStatus,
      checkedAt: () => null,
    };
    assert.throws(
      () => new ModelAvailabilityService({ modelCatalog: catalogWithOldCheckedAt, store, scribeService }),
      /modelCheckedAt\(\)/,
    );
  });

  it('sends nothing for unchanged, whitespace-only-changed and cleared slots', async () => {
    const { service, fake } = buildService({ models: { director: 'a/dir', main: 'a/main' } });
    const result = await service.checkSlotChanges({
      director: '  a/dir  ',
      main: '',
      composer: '   ',
      recurring: '',
    });
    assert.deepEqual(result, { refusals: [], warnings: [] });
    assert.equal(fake.providerRequests.length, 0);
  });

  it('checks only changed slots and refuses invalid and unserved IDs with the design texts', async () => {
    const { service, fake } = buildService({
      models: { director: 'a/dir' },
      catalogOptions: { answerProvider: deadAnswer },
    });
    const result = await service.checkSlotChanges({
      scribe: 'dead/scribe',
      director: 'a/dir',
      main: 'bad id/x',
      composer: 'ok/composer',
    });
    assert.deepEqual(result.refusals, [
      "Not saved: the main slot model 'bad id/x' is not a valid OpenRouter model ID; the scribe slot model dead/scribe is not served by any OpenRouter provider.",
    ]);
    assert.deepEqual(result.warnings, []);
    assert.deepEqual(fake.providerRequests.toSorted(), ['dead/scribe', 'ok/composer']);
  });

  it('warns for an unchecked slot and for a cache write failure, and refuses nothing', async () => {
    const tempDir = createTempDir();
    const blockerPath = path.join(tempDir, 'blocker');
    const { service } = buildService({
      catalogOptions: {
        cachePath: path.join(blockerPath, 'cache.json'),
        answerProvider: (modelId) => (modelId === 'flaky/main' ? new Response('x', { status: 500 }) : undefined),
      },
    });
    fs.writeFileSync(blockerPath, 'x', 'utf8');
    const result = await service.checkSlotChanges({ main: 'flaky/main' });
    assert.deepEqual(result.refusals, []);
    assert.equal(result.warnings[0], 'The main slot model flaky/main could not be checked: HTTP 500.');
    assert.match(result.warnings[1], /^The model check result could not be written to the local cache: /);
    assert.equal(result.warnings.length, 2);
  });

  it('checks a character override change with the design texts', async () => {
    const { service, fake } = buildService({
      catalogOptions: {
        answerProvider: (modelId) => {
          if (modelId === 'dead/model') {
            return endpointsResponse(0);
          }
          return modelId === 'flaky/model' ? new Response('x', { status: 503 }) : undefined;
        },
      },
    });
    assert.deepEqual(await service.checkOverrideChange('Maya', null, null), { refusals: [], warnings: [] });
    assert.deepEqual(await service.checkOverrideChange('Maya', 'a/b', ' a/b '), { refusals: [], warnings: [] });
    assert.deepEqual(await service.checkOverrideChange('Maya', 'a/b', ''), { refusals: [], warnings: [] });
    assert.equal(fake.providerRequests.length, 0);

    assert.deepEqual(await service.checkOverrideChange('Maya', null, "bad id'/x"), {
      refusals: ["Not saved: Maya's model override 'bad id'/x' is not a valid OpenRouter model ID."],
      warnings: [],
    });
    assert.deepEqual(await service.checkOverrideChange('Maya', 'a/b', 'dead/model'), {
      refusals: ["Not saved: Maya's model override dead/model is not served by any OpenRouter provider."],
      warnings: [],
    });
    assert.deepEqual(await service.checkOverrideChange('The new character', null, 'flaky/model'), {
      refusals: [],
      warnings: ["The new character's model override flaky/model could not be checked: HTTP 503."],
    });
    assert.deepEqual(await service.checkOverrideChange('Maya', null, 'ok/model'), { refusals: [], warnings: [] });
    assert.deepEqual(fake.providerRequests, ['dead/model', 'flaky/model', 'ok/model']);
  });

  it('blocks only on unserved slots and non-archived overrides, with the design text', async (testContext) => {
    silenceStderr(testContext);
    const context = buildService({
      models: { director: 'dead/dir', composer: 'ok/comp', main: 'flaky/main', recurring: 'never/seen' },
      characters: [
        { name: 'Maya', archived: false, modelOverride: 'dead/maya' },
        { name: 'Old Pete', archived: true, modelOverride: 'dead/pete' },
        { name: 'Lize', archived: false, modelOverride: 'ok/lize' },
        { name: 'Blank', archived: false, modelOverride: null },
      ],
      catalogOptions: {
        nowProvider: () => NowMs,
        modelIds: ['dead/dir', 'ok/comp', 'flaky/main', 'dead/maya', 'dead/pete', 'ok/lize'],
        answerProvider: (modelId) => {
          if (modelId.startsWith('dead/')) {
            return endpointsResponse(0);
          }
          return modelId === 'flaky/main' ? new Response('x', { status: 500 }) : undefined;
        },
      },
    });
    assert.equal(context.service.blockingMessage('campaign-1'), null);

    await context.fake.catalog.listModels();
    assert.equal(
      context.service.blockingMessage('campaign-1'),
      `Refused: the director slot uses dead/dir, which no OpenRouter provider serves (checked ${NowIso}); Maya's model override dead/maya is not served by any OpenRouter provider (checked ${NowIso}). Change it in Settings or the character window.`,
    );
  });

  it('gives each named model its own check time: a save-time verdict and a refresh result differ', async () => {
    let nowMs = NowMs;
    const context = buildService({
      models: { director: 'list/dead', scribe: 'typed/dead' },
      characters: [{ name: 'Maya', archived: false, modelOverride: 'override/dead' }],
      catalogOptions: {
        nowProvider: () => nowMs,
        modelIds: ['list/dead'],
        answerProvider: (modelId) => {
          return modelId === 'list/dead' || modelId === 'typed/dead' || modelId === 'override/dead'
            ? endpointsResponse(0)
            : undefined;
        },
      },
    });
    await context.fake.catalog.listModels();
    nowMs = NowMs + 90_000;
    await context.fake.catalog.checkModel('typed/dead');
    nowMs = NowMs + 180_000;
    await context.fake.catalog.checkModel('override/dead');

    const refreshIso = new Date(NowMs).toISOString();
    const typedIso = new Date(NowMs + 90_000).toISOString();
    const overrideIso = new Date(NowMs + 180_000).toISOString();
    assert.equal(
      context.service.blockingMessage('campaign-1'),
      `Refused: the director slot uses list/dead, which no OpenRouter provider serves (checked ${refreshIso}); the scribe slot uses typed/dead, which no OpenRouter provider serves (checked ${typedIso}); Maya's model override override/dead is not served by any OpenRouter provider (checked ${overrideIso}). Change it in Settings or the character window.`,
    );
  });

  it('shows the verdict time when only a save-time verdict exists', async () => {
    const verdictOnly = buildService({
      models: { scribe: 'typed/dead' },
      catalogOptions: {
        nowProvider: () => NowMs,
        answerProvider: (modelId) => (modelId === 'typed/dead' ? endpointsResponse(0) : undefined),
      },
    });
    await verdictOnly.fake.catalog.checkModel('typed/dead');
    assert.equal(
      verdictOnly.service.blockingMessage('campaign-1'),
      `Refused: the scribe slot uses typed/dead, which no OpenRouter provider serves (checked ${NowIso}). Change it in Settings or the character window.`,
    );
  });

  it('lists the five turn slots and checks the brainRound slot only when asked', async () => {
    assert.deepEqual([...ModelAvailabilityService.TurnSlots], [...BrainCatalog.TurnSlots]);
    assert.equal(Object.isFrozen(ModelAvailabilityService.TurnSlots), true);

    const context = buildService({
      models: { [BrainCatalog.DirectorSlot]: BrainCatalog.DeadDirector, [BrainCatalog.Slot]: BrainCatalog.DeadBrain },
      characters: [{ name: BrainCatalog.OverrideName, archived: false, modelOverride: BrainCatalog.DeadOverride }],
      catalogOptions: {
        nowProvider: () => NowMs,
        modelIds: [BrainCatalog.DeadDirector, BrainCatalog.DeadBrain, BrainCatalog.DeadOverride],
        answerProvider: deadAnswer,
      },
    });
    await context.fake.catalog.listModels();
    const text = BrainCatalog.Text;
    /**
     * @param {string} slotName
     * @param {string} modelId
     * @returns {string}
     */
    const slotPart = (slotName, modelId) => [text.The, slotName, text.SlotUses, modelId, text.Unserved, NowIso, text.Close].join(BrainCatalog.Blank);
    const directorPart = slotPart(BrainCatalog.DirectorSlot, BrainCatalog.DeadDirector);
    const brainPart = slotPart(BrainCatalog.Slot, BrainCatalog.DeadBrain);
    const overridePart = [
      BrainCatalog.OverrideName,
      text.OverrideInfix,
      BrainCatalog.DeadOverride,
      text.OverrideUnserved,
      NowIso,
      text.Close,
    ].join(BrainCatalog.Blank);
    /**
     * @param {...string} parts
     * @returns {string}
     */
    const refused = (...parts) => [text.Refused, parts.join(text.PartJoin), text.Stop, BrainCatalog.Tail].join(BrainCatalog.Blank);

    assert.equal(context.service.blockingMessage(BrainCatalog.CampaignId), refused(directorPart, overridePart));
    assert.equal(
      context.service.blockingMessage(BrainCatalog.CampaignId, { slots: [BrainCatalog.Slot], includeOverrides: false }),
      refused(brainPart),
    );
    assert.equal(
      context.service.blockingMessage(BrainCatalog.CampaignId, { slots: [BrainCatalog.Slot], includeOverrides: true }),
      refused(brainPart, overridePart),
    );
    assert.equal(
      context.service.blockingMessage(BrainCatalog.CampaignId, { includeOverrides: false }),
      refused(directorPart),
    );
    assert.equal(
      context.service.blockingMessage(BrainCatalog.CampaignId, { slots: [BrainCatalog.ScribeSlot], includeOverrides: false }),
      null,
    );
  });

  it('never refuses on an unserved brainRound model with the default call, and still refuses an old slot', async () => {
    const brainOnly = buildService({
      models: { [BrainCatalog.Slot]: BrainCatalog.DeadBrain },
      catalogOptions: { nowProvider: () => NowMs, modelIds: [BrainCatalog.DeadBrain], answerProvider: deadAnswer },
    });
    await brainOnly.fake.catalog.listModels();
    assert.equal(brainOnly.service.blockingMessage(BrainCatalog.CampaignId), null);

    const oldSlot = buildService({
      models: { [BrainCatalog.Slot]: BrainCatalog.DeadBrain, [BrainCatalog.MainSlot]: BrainCatalog.DeadDirector },
      catalogOptions: {
        nowProvider: () => NowMs,
        modelIds: [BrainCatalog.DeadBrain, BrainCatalog.DeadDirector],
        answerProvider: deadAnswer,
      },
    });
    await oldSlot.fake.catalog.listModels();
    const oldSlotMessage = oldSlot.service.blockingMessage(BrainCatalog.CampaignId);
    assert.equal(
      oldSlotMessage.startsWith(
        [BrainCatalog.Text.Refused, BrainCatalog.Text.The, BrainCatalog.MainSlot, BrainCatalog.Text.SlotUses, BrainCatalog.DeadDirector].join(BrainCatalog.Blank),
      ),
      true,
    );
    assert.equal(oldSlotMessage.includes(BrainCatalog.Slot), false);
  });

  it('checks a changed brainRound model at save time: refuses an unserved one and warns for an unchecked one', async () => {
    const { service } = buildService({
      catalogOptions: {
        answerProvider: (modelId) => {
          if (modelId === BrainCatalog.DeadBrain) {
            return endpointsResponse(0);
          }
          return modelId === BrainCatalog.FlakyBrain
            ? new Response(BrainCatalog.FlakyBody, { status: BrainCatalog.FlakyStatus })
            : undefined;
        },
      },
    });
    const refused = await service.checkSlotChanges({ [BrainCatalog.Slot]: BrainCatalog.DeadBrain });
    assert.deepEqual(refused.refusals, [
      [
        BrainCatalog.Text.NotSaved,
        BrainCatalog.Slot,
        BrainCatalog.Text.SlotModel,
        BrainCatalog.DeadBrain,
        BrainCatalog.Text.NotServedEnd,
      ].join(BrainCatalog.Blank),
    ]);
    const warned = await service.checkSlotChanges({ [BrainCatalog.Slot]: BrainCatalog.FlakyBrain });
    assert.deepEqual(warned.refusals, []);
    assert.equal(
      warned.warnings[0],
      [
        BrainCatalog.Text.Warned,
        BrainCatalog.Slot,
        BrainCatalog.Text.SlotModel,
        BrainCatalog.FlakyBrain,
        BrainCatalog.Text.NotChecked,
        BrainCatalog.FlakyStatus,
        BrainCatalog.Text.Stop.trim(),
      ].join(BrainCatalog.Blank),
    );
  });

  it('a served save-time verdict unblocks a model the last refresh found unserved', async () => {
    let flipped = false;
    const context = buildService({
      models: { director: 'list/dead' },
      catalogOptions: {
        modelIds: ['list/dead'],
        answerProvider: (modelId) => (modelId === 'list/dead' && !flipped ? endpointsResponse(0) : undefined),
      },
    });
    await context.fake.catalog.listModels();
    assert.notEqual(context.service.blockingMessage('campaign-1'), null);
    flipped = true;
    await context.fake.catalog.checkModel('list/dead');
    assert.equal(context.service.blockingMessage('campaign-1'), null);
  });
});

describe('ModelCatalog.contextLength', () => {
  it('returns cached context length for listed served models across live refresh and disk cache, and null for unlisted, unserved, unchecked, and null-context models', async (testContext) => {
    silenceStderr(testContext);
    const tempDir = createTempDir();
    const cachePath = path.join(tempDir, 'cache.json');
    const fake = createFakeModelCatalog({
      cachePath,
      nowProvider: () => NowMs,
      configuredIds: ['cfg/unlisted'],
      answerList: () => new Response(
        JSON.stringify({
          data: [
            { id: 'ok/served', name: 'Served Model', context_length: 131072 },
            { id: 'ok/no-ctx', name: 'No Context Model', context_length: null },
            { id: 'dead/unserved', name: 'Dead Model', context_length: 65536 },
            { id: 'flaky/unchecked', name: 'Flaky Model', context_length: 32768 },
          ],
        }),
        { status: 200 },
      ),
      answerProvider: (modelId) => {
        switch (modelId) {
          case 'dead/unserved': {
            return endpointsResponse(0);
          }
          case 'flaky/unchecked': {
            return new Response('boom', { status: 500 });
          }
          default: {
            return undefined;
          }
        }
      },
    });

    assert.equal(fake.catalog.contextLength('ok/served'), null);
    await fake.catalog.listModels();
    await fake.catalog.checkModel('typed/checked');

    assert.equal(fake.catalog.contextLength('ok/served'), 131072);
    assert.equal(fake.catalog.contextLength('ok/no-ctx'), null);
    assert.equal(fake.catalog.contextLength('dead/unserved'), null);
    assert.equal(fake.catalog.contextLength('flaky/unchecked'), null);
    assert.equal(fake.catalog.contextLength('cfg/unlisted'), null);
    assert.equal(fake.catalog.contextLength('typed/checked'), null);
    assert.equal(fake.catalog.contextLength('never/seen'), null);

    const reloaded = createFakeModelCatalog({ cachePath, nowProvider: () => NowMs + 60_000 });
    assert.equal(reloaded.listRequests, 0);
    assert.equal(reloaded.catalog.contextLength('ok/served'), 131072);
    assert.equal(reloaded.catalog.contextLength('ok/no-ctx'), null);
    assert.equal(reloaded.catalog.contextLength('dead/unserved'), null);
    assert.equal(reloaded.catalog.contextLength('flaky/unchecked'), null);
    assert.equal(reloaded.catalog.contextLength('cfg/unlisted'), null);
    assert.equal(reloaded.catalog.contextLength('never/seen'), null);

    let includeContext = true;
    const mutatingFake = createFakeModelCatalog({
      nowProvider: () => NowMs,
      answerList: () => {
        const models = includeContext
          ? [
              { id: 'ok/served', name: 'Served', context_length: 65536 },
              { id: 'ok/dropped', name: 'Dropped', context_length: 32768 },
            ]
          : [{ id: 'ok/served', name: 'Served', context_length: null }];
        return new Response(JSON.stringify({ data: models }), { status: 200 });
      },
    });
    await mutatingFake.catalog.listModels({ refresh: true });
    assert.equal(mutatingFake.catalog.contextLength('ok/served'), 65536);
    assert.equal(mutatingFake.catalog.contextLength('ok/dropped'), 32768);

    includeContext = false;
    await mutatingFake.catalog.listModels({ refresh: true });
    assert.equal(mutatingFake.catalog.contextLength('ok/served'), null);
    assert.equal(mutatingFake.catalog.contextLength('ok/dropped'), null);
  });
});

const CAMPAIGN_AVAILABILITY_SUITE = Object.freeze({
  CampaignAId: 'camp-a',
  CampaignBId: 'camp-b',
  MockCampaignId: 'camp-no-getter',
  GlobalDirector: 'global/dir',
  CampaignADirector: 'dead/dir',
  CampaignBDirector: 'ok/dir',
  UncheckedComposer: 'flaky/comp',
  ZeroCalls: 0,
  OneCall: 1,
  EmptyCharacters: Object.freeze([]),
  EmptyOverrides: Object.freeze([]),
});

describe('ModelAvailabilityService per-campaign scoping', () => {
  it('checks slot changes against storedModels and scopes blockingMessage per campaign with mock fallback', async () => {
    const suite = CAMPAIGN_AVAILABILITY_SUITE;
    const fake = createFakeModelCatalog({
      modelIds: [
        suite.GlobalDirector,
        suite.CampaignADirector,
        suite.CampaignBDirector,
        suite.UncheckedComposer,
      ],
      answerProvider: (modelId) => {
        if (modelId === suite.CampaignADirector) {
          return endpointsResponse(suite.ZeroCalls);
        }
        return undefined;
      },
    });
    await fake.catalog.listModels();

    const campaigns = new Map([
      [
        suite.CampaignAId,
        {
          id: suite.CampaignAId,
          models: {
            director: suite.CampaignADirector,
            composer: suite.CampaignBDirector,
            main: suite.CampaignBDirector,
            recurring: suite.CampaignBDirector,
            scribe: suite.CampaignBDirector,
            brainRound: suite.CampaignBDirector,
          },
        },
      ],
      [
        suite.CampaignBId,
        {
          id: suite.CampaignBId,
          models: {
            director: suite.CampaignBDirector,
            composer: suite.CampaignBDirector,
            main: suite.CampaignBDirector,
            recurring: suite.CampaignBDirector,
            scribe: suite.CampaignBDirector,
            brainRound: suite.CampaignBDirector,
          },
        },
      ],
    ]);
    const store = {
      /**
       * @returns {{models: Record<string, string>}}
       */
      getSettings() {
        return {
          models: {
            director: suite.GlobalDirector,
            composer: suite.GlobalDirector,
            main: suite.GlobalDirector,
            recurring: suite.GlobalDirector,
            scribe: suite.GlobalDirector,
            brainRound: suite.GlobalDirector,
          },
        };
      },
      /**
       * @param {string} campaignId
       * @returns {object | null}
       */
      getCampaign(campaignId) {
        return campaigns.get(campaignId) ?? null;
      },
    };
    const scribeService = {
      /**
       * @returns {ReadonlyArray<object>}
       */
      listAllCharacters() {
        return suite.EmptyCharacters;
      },
    };
    const service = new ModelAvailabilityService({
      modelCatalog: fake.catalog,
      store,
      scribeService,
    });

    const requestsBefore = fake.providerRequests.length;
    const unchangedCampaignCheck = await service.checkSlotChanges(
      { director: suite.CampaignADirector },
      { storedModels: campaigns.get(suite.CampaignAId).models },
    );
    assert.equal(fake.providerRequests.length, requestsBefore);
    assert.deepEqual(unchangedCampaignCheck.refusals, suite.EmptyOverrides);

    const changedCampaignCheck = await service.checkSlotChanges(
      { director: suite.GlobalDirector },
      { storedModels: campaigns.get(suite.CampaignAId).models },
    );
    assert.equal(fake.providerRequests.length, requestsBefore + suite.OneCall);
    assert.deepEqual(changedCampaignCheck.refusals, suite.EmptyOverrides);

    const blockedA = service.blockingMessage(suite.CampaignAId);
    assert.notEqual(blockedA, null);
    assert.equal(blockedA.includes(suite.CampaignADirector), true);
    assert.equal(service.blockingMessage(suite.CampaignBId), null);

    const mockStoreWithoutGetCampaign = {
      /**
       * @returns {{models: Record<string, string>}}
       */
      getSettings() {
        return {
          models: {
            director: suite.CampaignADirector,
          },
        };
      },
    };
    const mockService = new ModelAvailabilityService({
      modelCatalog: fake.catalog,
      store: mockStoreWithoutGetCampaign,
      scribeService,
    });
    const fallbackBlocked = mockService.blockingMessage(suite.MockCampaignId);
    assert.notEqual(fallbackBlocked, null);
    assert.equal(fallbackBlocked.includes(suite.CampaignADirector), true);
  });
});

const NON_CHAT_VARIANT_SUITE = Object.freeze({
  SuiteName: 'ModelCatalog non-chat :batch variant filtering',
  TestClassification: 'detects :batch variants in isNonChatVariant and rejects them in isValidModelId while keeping :free, :tee, and batch substrings',
  TestLiveFetch: 'drops :batch models from live listModels() and configuredIds without firing /endpoints requests',
  TestDiskCache: 'drops cached :batch entries on disk-cache load while preserving served chat models and forcing Unserved status',
  TestDirectChecks: 'rejects :batch in checkModel with TypeError and returns Unserved plus non-empty modelCheckedAt before and after refresh',
  TestServiceRefusal: 'refuses :batch in ModelAvailabilityService.checkSlotChanges, checkOverrideChange, and blockingMessage',
  NonChatIds: Object.freeze([
    'google/gemini-3.8-flash:batch',
    'google/gemini-3.8-flash:BATCH',
    'google/gemini-3.8-flash:batch:free',
    'google/gemini-3.8-flash:free:batch',
  ]),
  AllowedIds: Object.freeze([
    'google/gemini-3.8-flash',
    'google/gemini-3.8-flash:free',
    'openai/gpt-5:tee',
    'batch/model',
    'vendor/batch-model',
  ]),
  NonStringValues: Object.freeze([null, undefined, 5, Object.freeze({})]),
  BatchPrimary: 'google/gemini-3.8-flash:batch',
  BatchUpper: 'google/gemini-3.8-flash:BATCH',
  BatchFree: 'google/gemini-3.8-flash:batch:free',
  ServedChatModel: 'google/gemini-3.8-flash',
  ServedFreeModel: 'google/gemini-3.8-flash:free',
  ServedTeeModel: 'openai/gpt-5:tee',
  ServedName: 'Gemini Flash',
  BatchName: 'Gemini Flash Batch',
  HttpOk: 200,
  Zero: 0,
  One: 1,
  ContextLength: 131072,
  ProviderCount: 2,
  CacheOffsetMs: 60_000,
  DirectorSlot: 'director',
  MainSlot: 'main',
  OverrideCharacter: 'Maya',
  CampaignId: 'camp-batch',
  EmptyCharacters: Object.freeze([]),
  NotChatFallback: 'not a chat model',
  InvalidSlotRefusal: "Not saved: the main slot model 'google/gemini-3.8-flash:batch' is not a valid OpenRouter model ID.",
  InvalidOverrideRefusal: "Not saved: Maya's model override 'google/gemini-3.8-flash:batch' is not a valid OpenRouter model ID.",
  BlockingCheckedFragment: '(checked not a chat model)',
  ServedVerdictOutcome: 'served',
});

describe(NON_CHAT_VARIANT_SUITE.SuiteName, () => {
  it(NON_CHAT_VARIANT_SUITE.TestClassification, () => {
    const suite = NON_CHAT_VARIANT_SUITE;
    for (const nonChatId of suite.NonChatIds) {
      assert.equal(ModelCatalog.isNonChatVariant(nonChatId), true, nonChatId);
      assert.equal(ModelCatalog.isValidModelId(nonChatId), false, nonChatId);
    }
    for (const allowedId of suite.AllowedIds) {
      assert.equal(ModelCatalog.isNonChatVariant(allowedId), false, allowedId);
      assert.equal(ModelCatalog.isValidModelId(allowedId), true, allowedId);
    }
    for (const nonStringValue of suite.NonStringValues) {
      assert.equal(ModelCatalog.isNonChatVariant(nonStringValue), false, String(nonStringValue));
      assert.equal(ModelCatalog.isValidModelId(nonStringValue), false, String(nonStringValue));
    }
  });

  it(NON_CHAT_VARIANT_SUITE.TestLiveFetch, async () => {
    const suite = NON_CHAT_VARIANT_SUITE;
    const fake = createFakeModelCatalog({
      nowProvider: () => NowMs,
      configuredIds: [suite.BatchPrimary, suite.BatchFree],
      answerList: () => new Response(
        JSON.stringify({
          data: [
            { id: suite.ServedChatModel, name: suite.ServedName },
            { id: suite.BatchPrimary, name: suite.BatchName },
            { id: suite.BatchUpper, name: suite.BatchName },
            { id: suite.BatchFree, name: suite.BatchName },
            { id: suite.ServedFreeModel, name: suite.ServedName },
            { id: suite.ServedTeeModel, name: suite.ServedName },
          ],
        }),
        { status: suite.HttpOk },
      ),
    });

    const result = await fake.catalog.listModels();
    assert.deepEqual(
      result.openrouter.map((model) => model.id),
      [suite.ServedChatModel, suite.ServedFreeModel, suite.ServedTeeModel],
    );
    assert.deepEqual(
      fake.providerRequests.toSorted(),
      [suite.ServedChatModel, suite.ServedFreeModel, suite.ServedTeeModel],
    );
    for (const nonChatId of suite.NonChatIds) {
      assert.equal(fake.providerRequests.includes(nonChatId), false, nonChatId);
      assert.equal(fake.catalog.modelStatus(nonChatId), ModelAvailability.Unserved, nonChatId);
      assert.equal(fake.catalog.modelCheckedAt(nonChatId), NowIso, nonChatId);
    }
  });

  it(NON_CHAT_VARIANT_SUITE.TestDiskCache, async () => {
    const suite = NON_CHAT_VARIANT_SUITE;
    const tempDir = createTempDir();
    const baseEntry = buildCacheFile().models[suite.Zero];
    const cachePath = writeCacheFile(
      tempDir,
      buildCacheFile({
        models: [
          { ...baseEntry, id: suite.ServedChatModel, name: suite.ServedName, contextLength: suite.ContextLength, providerCount: suite.ProviderCount },
          { ...baseEntry, id: suite.BatchPrimary, name: suite.BatchName, providerCount: suite.ProviderCount },
          { ...baseEntry, id: suite.BatchUpper, name: suite.BatchName, providerCount: suite.ProviderCount },
        ],
        verdicts: {
          [suite.BatchFree]: { outcome: suite.ServedVerdictOutcome, providerCount: suite.One, checkedAt: VerdictTime },
        },
      }),
    );

    const reloaded = createFakeModelCatalog({ cachePath, nowProvider: () => NowMs + suite.CacheOffsetMs });
    const result = await reloaded.catalog.listModels();
    assert.equal(reloaded.listRequests, suite.Zero);
    assert.equal(reloaded.providerRequests.length, suite.Zero);
    assert.deepEqual(result.openrouter.map((model) => model.id), [suite.ServedChatModel]);
    assert.equal(reloaded.catalog.modelStatus(suite.ServedChatModel), ModelAvailability.Served);
    assert.equal(reloaded.catalog.modelStatus(suite.BatchPrimary), ModelAvailability.Unserved);
    assert.equal(reloaded.catalog.modelStatus(suite.BatchUpper), ModelAvailability.Unserved);
    assert.equal(reloaded.catalog.modelStatus(suite.BatchFree), ModelAvailability.Unserved);
    assert.equal(reloaded.catalog.modelCheckedAt(suite.BatchPrimary), NowIso);
    assert.equal(reloaded.catalog.modelCheckedAt(suite.BatchFree), NowIso);
  });

  it(NON_CHAT_VARIANT_SUITE.TestDirectChecks, async () => {
    const suite = NON_CHAT_VARIANT_SUITE;
    const fake = createFakeModelCatalog({
      nowProvider: () => NowMs,
      modelIds: [suite.ServedChatModel],
    });

    for (const nonChatId of suite.NonChatIds) {
      assert.equal(fake.catalog.modelStatus(nonChatId), ModelAvailability.Unserved, nonChatId);
      assert.equal(fake.catalog.modelCheckedAt(nonChatId), suite.NotChatFallback, nonChatId);
      await assert.rejects(() => fake.catalog.checkModel(nonChatId), TypeError);
    }
    assert.equal(fake.providerRequests.length, suite.Zero);

    await fake.catalog.listModels();
    assert.equal(fake.catalog.modelStatus(suite.BatchPrimary), ModelAvailability.Unserved);
    assert.equal(fake.catalog.modelCheckedAt(suite.BatchPrimary), NowIso);
  });

  it(NON_CHAT_VARIANT_SUITE.TestServiceRefusal, async () => {
    const suite = NON_CHAT_VARIANT_SUITE;
    const fake = createFakeModelCatalog({ nowProvider: () => NowMs });
    const store = {
      /**
       * @returns {{models: Record<string, string>}}
       */
      getSettings() {
        return {
          models: {
            [suite.DirectorSlot]: suite.BatchPrimary,
            [suite.MainSlot]: suite.ServedChatModel,
          },
        };
      },
    };
    const scribeService = {
      /**
       * @returns {ReadonlyArray<object>}
       */
      listAllCharacters() {
        return suite.EmptyCharacters;
      },
    };
    const service = new ModelAvailabilityService({
      modelCatalog: fake.catalog,
      store,
      scribeService,
    });

    const slotCheck = await service.checkSlotChanges({ [suite.MainSlot]: suite.BatchPrimary });
    assert.deepEqual(slotCheck.refusals, [suite.InvalidSlotRefusal]);
    assert.equal(fake.providerRequests.length, suite.Zero);

    const overrideCheck = await service.checkOverrideChange(suite.OverrideCharacter, null, suite.BatchPrimary);
    assert.deepEqual(overrideCheck.refusals, [suite.InvalidOverrideRefusal]);
    assert.equal(fake.providerRequests.length, suite.Zero);

    const blocked = service.blockingMessage(suite.CampaignId);
    assert.notEqual(blocked, null);
    assert.equal(blocked.includes(suite.BatchPrimary), true);
    assert.equal(blocked.includes(suite.BlockingCheckedFragment), true);
  });
});

const RP18_TASK1_CATALOG_SUITE = Object.freeze({
  SuiteName: 'RP #18 Task 1: 9-slot catalog validation, availability checks, and server seeding',
  TestCatalogMissingNewSlots: 'refuses catalog files missing pedant, muse, or bookPass default slots',
  TestAvailabilityChecksNewSlots: 'checks pedant, muse, and bookPass slot changes in ModelAvailabilityService',
  TestSeedDefaultModelsNineSlots: 'seeds all 9 default slots when blank and skips seeding if any new slot is populated',
  NewSlots: Object.freeze([
    CampaignModelSettings.Settings.SlotNames.Pedant,
    CampaignModelSettings.Settings.SlotNames.Muse,
    CampaignModelSettings.Settings.SlotNames.BookPass,
  ]),
  FilePrefix: 'missing-',
  FileSuffix: '.json',
  DeadModelPrefix: 'dead/',
  ServedModel: 'vendor/live-model',
  StatusNotFound: 404,
  MemoryDb: ':memory:',
  Zero: 0,
  One: 1,
  EmptyCharacters: Object.freeze([]),
});

describe(RP18_TASK1_CATALOG_SUITE.SuiteName, () => {
  it(RP18_TASK1_CATALOG_SUITE.TestCatalogMissingNewSlots, () => {
    const suite = RP18_TASK1_CATALOG_SUITE;
    const tempDir = createTempDir();
    const catalogSourcePath = path.resolve(
      import.meta.dirname,
      BrainCatalog.ParentDir,
      BrainCatalog.SourceDirName,
      BrainCatalog.CatalogDirName,
      BrainCatalog.CatalogFileName,
    );
    const baseCatalog = JSON.parse(fs.readFileSync(catalogSourcePath, BrainCatalog.Encoding));
    for (const slotKey of suite.NewSlots) {
      const brokenCatalog = structuredClone(baseCatalog);
      delete brokenCatalog.defaultSlots[slotKey];
      const filePath = path.join(tempDir, `${suite.FilePrefix}${slotKey}${suite.FileSuffix}`);
      fs.writeFileSync(filePath, JSON.stringify(brokenCatalog), BrainCatalog.Encoding);
      assert.throws(
        () => new ModelCatalog({ catalogPath: filePath }),
        new RangeError(`defaultSlots.${slotKey} must be a non-empty string.`),
      );
    }
  });

  it(RP18_TASK1_CATALOG_SUITE.TestAvailabilityChecksNewSlots, async () => {
    const suite = RP18_TASK1_CATALOG_SUITE;
    const fake = createFakeModelCatalog({
      nowProvider: () => NowMs,
      modelIds: [suite.ServedModel],
      answerProvider: (modelId) => {
        if (modelId.startsWith(suite.DeadModelPrefix)) {
          return new Response(BrainCatalog.Blank, { status: suite.StatusNotFound });
        }
        return undefined;
      },
    });
    const store = {
      /**
       * @returns {{models: Record<string, string>}}
       */
      getSettings() {
        return { models: CampaignModelSettings.emptyModels() };
      },
    };
    const scribeService = {
      /**
       * @returns {ReadonlyArray<object>}
       */
      listAllCharacters() {
        return suite.EmptyCharacters;
      },
    };
    const service = new ModelAvailabilityService({
      modelCatalog: fake.catalog,
      store,
      scribeService,
    });

    for (const slotKey of suite.NewSlots) {
      const deadModel = `${suite.DeadModelPrefix}${slotKey}`;
      const result = await service.checkSlotChanges({ [slotKey]: deadModel });
      assert.equal(result.refusals.length, suite.One);
      assert.equal(result.refusals[suite.Zero].includes(slotKey), true);
      assert.equal(result.refusals[suite.Zero].includes(deadModel), true);
    }
  });

  it(RP18_TASK1_CATALOG_SUITE.TestSeedDefaultModelsNineSlots, () => {
    const suite = RP18_TASK1_CATALOG_SUITE;
    const catalog = new ModelCatalog();

    const emptyStore = new SqliteStore(suite.MemoryDb);
    try {
      assert.equal(WorldsServer.seedDefaultModelsIfEmpty(emptyStore, catalog), true);
      assert.deepEqual(emptyStore.getSettings().models, { ...catalog.getDefaults() });
    } finally {
      emptyStore.close();
    }

    for (const slotKey of suite.NewSlots) {
      const partialStore = new SqliteStore(suite.MemoryDb);
      try {
        partialStore.updateSettings({ models: { [slotKey]: suite.ServedModel } });
        assert.equal(WorldsServer.seedDefaultModelsIfEmpty(partialStore, catalog), false);
        assert.equal(partialStore.getSettings().models[slotKey], suite.ServedModel);
        assert.equal(partialStore.getSettings().models[BrainSlotName.Director], BrainCatalog.Blank);
      } finally {
        partialStore.close();
      }
    }
  });
});

const OPTIONAL_FALLBACK_CATALOG_SUITE = Object.freeze({
  SuiteName: 'Refusal Routing Task 1: ModelCatalog and ModelAvailability optional fallback slots',
  TestCatalogValidation: 'allows blank or valid optional fallback slots in recommended-models.json and rejects non-strings or invalid model IDs',
  TestAvailabilityChecks: 'skips provider checks for blank optional fallback slots while enforcing validity and availability for populated fallback IDs',
  CatalogFileName: 'optional-fallback-catalog.json',
  ValidFallbackModel: 'openrouter/permissive-prose',
  PaddedValidFallbackModel: '  openrouter/permissive-prose  ',
  DeadFallbackModel: 'dead/fallback-model',
  InvalidModelId: 'not a valid model id',
  NonStringValue: 42,
  StatusNotFound: 404,
  Zero: 0,
  One: 1,
  EmptyCharacters: Object.freeze([]),
});

describe(OPTIONAL_FALLBACK_CATALOG_SUITE.SuiteName, () => {
  it(OPTIONAL_FALLBACK_CATALOG_SUITE.TestCatalogValidation, () => {
    const suite = OPTIONAL_FALLBACK_CATALOG_SUITE;
    const tempDir = createTempDir();
    const rawCatalog = JSON.parse(
      fs.readFileSync(
        path.resolve(
          import.meta.dirname,
          BrainCatalog.ParentDir,
          BrainCatalog.SourceDirName,
          BrainCatalog.CatalogDirName,
          BrainCatalog.CatalogFileName,
        ),
        BrainCatalog.Encoding,
      ),
    );
    const catalogPath = path.join(tempDir, suite.CatalogFileName);
    const slotNames = CampaignModelSettings.Settings.SlotNames;

    rawCatalog.defaultSlots[slotNames.ProseFallback] = suite.PaddedValidFallbackModel;
    rawCatalog.defaultSlots[slotNames.LogicFallback] = BrainCatalog.WhitespaceOnly;
    fs.writeFileSync(catalogPath, JSON.stringify(rawCatalog), BrainCatalog.Encoding);
    const populatedCatalog = new ModelCatalog({ catalogPath });
    assert.equal(populatedCatalog.getDefaults()[slotNames.ProseFallback], suite.ValidFallbackModel);
    assert.equal(populatedCatalog.getDefaults()[slotNames.LogicFallback], BrainCatalog.Blank);

    rawCatalog.defaultSlots[slotNames.ProseFallback] = suite.NonStringValue;
    fs.writeFileSync(catalogPath, JSON.stringify(rawCatalog), BrainCatalog.Encoding);
    assert.throws(() => new ModelCatalog({ catalogPath }), RangeError);

    rawCatalog.defaultSlots[slotNames.ProseFallback] = suite.InvalidModelId;
    fs.writeFileSync(catalogPath, JSON.stringify(rawCatalog), BrainCatalog.Encoding);
    assert.throws(() => new ModelCatalog({ catalogPath }), RangeError);
  });

  it(OPTIONAL_FALLBACK_CATALOG_SUITE.TestAvailabilityChecks, async () => {
    const suite = OPTIONAL_FALLBACK_CATALOG_SUITE;
    const slotNames = CampaignModelSettings.Settings.SlotNames;
    let providerCalls = suite.Zero;
    const fake = createFakeModelCatalog({
      nowProvider: () => NowMs,
      modelIds: [suite.ValidFallbackModel],
      /**
       * @param {string} modelId
       * @returns {Response | undefined}
       */
      answerProvider: (modelId) => {
        providerCalls += suite.One;
        if (modelId === suite.DeadFallbackModel) {
          return new Response(BrainCatalog.Blank, { status: suite.StatusNotFound });
        }
        return undefined;
      },
    });
    const store = {
      /**
       * @returns {{models: Record<string, string>}}
       */
      getSettings() {
        return {
          models: {
            ...CampaignModelSettings.emptyModels(),
            [slotNames.ProseFallback]: suite.ValidFallbackModel,
          },
        };
      },
    };
    const scribeService = {
      /**
       * @returns {ReadonlyArray<object>}
       */
      listAllCharacters() {
        return suite.EmptyCharacters;
      },
    };
    const service = new ModelAvailabilityService({
      modelCatalog: fake.catalog,
      store,
      scribeService,
    });

    const clearedResult = await service.checkSlotChanges({
      [slotNames.ProseFallback]: BrainCatalog.Blank,
      [slotNames.LogicFallback]: BrainCatalog.Blank,
    });
    assert.equal(clearedResult.refusals.length, suite.Zero);
    assert.equal(clearedResult.warnings.length, suite.Zero);
    assert.equal(providerCalls, suite.Zero);

    const invalidResult = await service.checkSlotChanges({
      [slotNames.LogicFallback]: suite.InvalidModelId,
    });
    assert.equal(invalidResult.refusals.length, suite.One);
    assert.equal(providerCalls, suite.Zero);

    const deadResult = await service.checkSlotChanges({
      [slotNames.LogicFallback]: suite.DeadFallbackModel,
    });
    assert.equal(deadResult.refusals.length, suite.One);
    assert.equal(deadResult.refusals[suite.Zero].includes(slotNames.LogicFallback), true);
    assert.equal(providerCalls, suite.One);
  });
});

const IMAGES_API_CATALOG_V5_SUITE = Object.freeze({
  SuiteName: 'Images API Wave 2: ModelCatalog v5 image models, compatibility filter, and cache hydration',
  TestConstructorValidation: 'validates imagesApiUrl, imageEndpointsUrlFor, prototype, and rejects unknown string or symbol options with TypeError',
  TestMergeAndCompatibilityFilter: 'merges plain and image catalogs, filters incompatible image-only models, drops openrouter/auto from image output, and excludes configured image-only models from unlistedConfiguredIds',
  TestDualEndpointUnservedUncheckedAndCacheReload: 'keeps dual-endpoint models with unserved or unchecked image records as text-only across cache v5 reload and deduplicates distinct unchecked counts',
  TestImageListFailurePreservesStaleCache: 'fails whole refresh and preserves stale cache when /images/models fails with HTTP 500, timeout, malformed JSON, or missing data',
  TestCacheV4InvalidationAndV5Validation: 'invalidates v4 caches on load and skips v5 cache entries with malformed maxReferenceImages or modality flags',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Ten: 10,
  StatusOk: 200,
  StatusNotFound: 404,
  StatusServerError: 500,
  VersionV4: 4,
  VersionV6: 6,
  ShortTimeoutMs: 40,
  ContextLength: 32768,
  MuseImageId: 'meta/muse-image-2',
  MuseImageName: 'Meta Muse Image 2',
  GeminiImageId: 'google/gemini-2.5-flash-image',
  GeminiImageName: 'Gemini 2.5 Flash Image',
  OpenRouterAutoId: 'openrouter/auto',
  OpenRouterAutoName: 'OpenRouter Auto',
  TextOnlyImageId: 'black-forest-labs/flux-1.1-pro',
  TextOnlyImageName: 'Flux 1.1 Pro',
  RemoveBgId: 'recraft/remove-background',
  RemoveBgName: 'Recraft Remove Background',
  KreaEditId: 'krea/k3-edit',
  KreaEditName: 'Krea K3 Edit',
  RecraftVectorId: 'recraft/recraft-v4-vector',
  RecraftVectorName: 'Recraft V4 Vector',
  UnservedDualId: 'google/gemini-unserved-img',
  UnservedDualName: 'Gemini Unserved Image',
  UncheckedDualId: 'google/gemini-unchecked-img',
  UncheckedDualName: 'Gemini Unchecked Image',
  ConfiguredImageOnlyId: 'meta/muse-configured-unserved',
  ConfiguredImageOnlyName: 'Muse Configured Unserved',
  BadMaxRefsId: 'disk/bad-max-refs',
  BadNullMaxRefsId: 'disk/bad-null-max-refs',
  BadNonNullMaxRefsId: 'disk/bad-non-null-max-refs',
  BadFlagTypeId: 'disk/bad-flag-type',
  GoodImageCacheId: 'disk/good-image-v5',
  ModalityText: 'text',
  ModalityImage: 'image',
  RangeType: 'range',
  EnumType: 'enum',
  FormatPng: 'png',
  FormatJpeg: 'jpeg',
  FormatWebp: 'webp',
  FormatSvg: 'svg',
  ProviderMeta: 'meta',
  InvalidProtocolUrl: 'ftp://openrouter.example/images/models',
  InvalidMalformedUrl: 'not-a-valid-url',
  EmptyUrl: '   ',
  NonFunctionValue: 'not-a-function',
  UnknownOptionKey: 'imageApiUrl',
  UnknownSymbolDescription: 'unknownCatalogOption',
  ValidHttpUrl: 'http://fake-openrouter.example/images/models',
  CacheFileName: 'catalog-v5-cache.json',
  MalformedJsonBody: '{not-json',
  EmptyText: '',
  ImageCatalogWarningFragment: 'OpenRouter image models catalog',
  UncheckedWarningPrefix: '1 of 2 models could not be checked',
  PromptPrice: '0.0000003',
  CompletionPrice: '0.0000005',
  FractionMaxRefs: 2.5,
  NegativeMaxRefs: -1,
});

describe(IMAGES_API_CATALOG_V5_SUITE.SuiteName, () => {
  it(IMAGES_API_CATALOG_V5_SUITE.TestConstructorValidation, () => {
    const suite = IMAGES_API_CATALOG_V5_SUITE;
    assert.throws(() => new ModelCatalog({ imagesApiUrl: suite.EmptyUrl }), RangeError);
    assert.throws(() => new ModelCatalog({ imagesApiUrl: suite.InvalidProtocolUrl }), RangeError);
    assert.throws(() => new ModelCatalog({ imagesApiUrl: suite.InvalidMalformedUrl }), RangeError);
    assert.throws(() => new ModelCatalog({ imagesApiUrl: suite.One }), RangeError);
    assert.throws(() => new ModelCatalog({ imageEndpointsUrlFor: suite.NonFunctionValue }), TypeError);
    assert.throws(() => new ModelCatalog({ [suite.UnknownOptionKey]: suite.ValidHttpUrl }), TypeError);
    const unknownSymbol = Symbol(suite.UnknownSymbolDescription);
    assert.throws(() => new ModelCatalog({ [unknownSymbol]: suite.One }), TypeError);
    assert.throws(() => new ModelCatalog(new Date()), TypeError);
    assert.doesNotThrow(() => new ModelCatalog(Object.assign(Object.create(null), { imagesApiUrl: suite.ValidHttpUrl })));
  });

  it(IMAGES_API_CATALOG_V5_SUITE.TestMergeAndCompatibilityFilter, async () => {
    const suite = IMAGES_API_CATALOG_V5_SUITE;
    const fake = createFakeModelCatalog({
      nowProvider: () => NowMs,
      configuredIds: [suite.MuseImageId, suite.ConfiguredImageOnlyId],
      /**
       * @returns {Response}
       */
      answerList: () => new Response(
        JSON.stringify({
          data: [
            {
              id: suite.GeminiImageId,
              name: suite.GeminiImageName,
              context_length: suite.ContextLength,
              pricing: { prompt: suite.PromptPrice, completion: suite.CompletionPrice },
              top_provider: { is_moderated: false },
              architecture: {
                input_modalities: [suite.ModalityText, suite.ModalityImage],
                output_modalities: [suite.ModalityImage, suite.ModalityText],
              },
            },
            {
              id: suite.OpenRouterAutoId,
              name: suite.OpenRouterAutoName,
              context_length: suite.ContextLength,
              architecture: {
                input_modalities: [suite.ModalityText, suite.ModalityImage],
                output_modalities: [suite.ModalityImage, suite.ModalityText],
              },
            },
          ],
        }),
        { status: suite.StatusOk },
      ),
      imageModels: [
        {
          id: suite.MuseImageId,
          name: suite.MuseImageName,
          architecture: {
            input_modalities: [suite.ModalityText, suite.ModalityImage],
            output_modalities: [suite.ModalityImage],
          },
          supported_parameters: {
            input_references: { type: suite.RangeType, min: suite.Zero, max: suite.Ten },
            output_format: { type: suite.EnumType, values: [suite.FormatPng, suite.FormatJpeg, suite.FormatWebp] },
          },
        },
        {
          id: suite.GeminiImageId,
          name: suite.GeminiImageName,
          architecture: {
            input_modalities: [suite.ModalityText, suite.ModalityImage],
            output_modalities: [suite.ModalityImage, suite.ModalityText],
          },
          supported_parameters: {
            input_references: { type: suite.RangeType, min: suite.Zero, max: suite.Three },
            output_format: { type: suite.EnumType, values: [suite.FormatPng] },
          },
        },
        {
          id: suite.TextOnlyImageId,
          name: suite.TextOnlyImageName,
          architecture: {
            input_modalities: [suite.ModalityText],
            output_modalities: [suite.ModalityImage],
          },
          supported_parameters: {
            input_references: { type: suite.RangeType, min: suite.Zero, max: suite.Zero },
          },
        },
        {
          id: suite.ConfiguredImageOnlyId,
          name: suite.ConfiguredImageOnlyName,
          architecture: {
            input_modalities: [suite.ModalityText],
            output_modalities: [suite.ModalityImage],
          },
        },
        {
          id: suite.RemoveBgId,
          name: suite.RemoveBgName,
          architecture: {
            input_modalities: [suite.ModalityImage],
            output_modalities: [suite.ModalityImage],
          },
          supported_parameters: {
            input_references: { type: suite.RangeType, min: suite.One, max: suite.One },
          },
        },
        {
          id: suite.KreaEditId,
          name: suite.KreaEditName,
          architecture: {
            input_modalities: [suite.ModalityText, suite.ModalityImage],
            output_modalities: [suite.ModalityImage],
          },
          supported_parameters: {
            input_references: { type: suite.RangeType, min: suite.One, max: suite.Ten },
          },
        },
        {
          id: suite.RecraftVectorId,
          name: suite.RecraftVectorName,
          architecture: {
            input_modalities: [suite.ModalityText],
            output_modalities: [suite.ModalityImage],
          },
          supported_parameters: {
            output_format: { type: suite.EnumType, values: [suite.FormatSvg] },
          },
        },
      ],
      /**
       * @param {string} modelId
       * @returns {Response | undefined}
       */
      answerImageProvider: (modelId) => {
        if (modelId === suite.ConfiguredImageOnlyId) {
          return new Response(suite.EmptyText, { status: suite.StatusNotFound });
        }
        return new Response(
          JSON.stringify({
            id: modelId,
            endpoints: [{ provider_slug: suite.ProviderMeta, provider_tag: suite.ProviderMeta, allowed_passthrough_parameters: [] }],
          }),
          { status: suite.StatusOk },
        );
      },
    });

    const result = await fake.catalog.listModels();
    assert.equal(result.stale, false);
    assert.equal(result.warning, null);

    const listedIds = result.openrouter.map((model) => model.id);
    assert.deepEqual(listedIds, [
      suite.TextOnlyImageId,
      suite.GeminiImageId,
      suite.MuseImageId,
      suite.OpenRouterAutoId,
    ]);

    assert.equal(fake.providerRequests.includes(suite.MuseImageId), false);
    assert.equal(fake.providerRequests.includes(suite.ConfiguredImageOnlyId), false);
    assert.equal(fake.imageProviderRequests.includes(suite.RemoveBgId), false);
    assert.equal(fake.imageProviderRequests.includes(suite.KreaEditId), false);
    assert.equal(fake.imageProviderRequests.includes(suite.RecraftVectorId), false);

    const muse = fake.catalog.getModel(suite.MuseImageId);
    assert.equal(muse.supportsImageOutput, true);
    assert.equal(muse.supportsImageInput, true);
    assert.equal(muse.isImageOnly, true);
    assert.equal(muse.maxReferenceImages, suite.Ten);
    assert.equal(muse.contextLength, null);
    assert.equal(muse.promptCostPerMillion, null);
    assert.equal(muse.completionCostPerMillion, null);
    assert.equal(muse.isModerated, null);
    assert.equal(muse.supportsStructuredOutput, false);
    assert.equal(fake.catalog.modelStatus(suite.MuseImageId), ModelAvailability.Served);

    const gemini = fake.catalog.getModel(suite.GeminiImageId);
    assert.equal(gemini.supportsImageOutput, true);
    assert.equal(gemini.supportsImageInput, true);
    assert.equal(gemini.isImageOnly, false);
    assert.equal(gemini.maxReferenceImages, suite.Three);
    assert.equal(gemini.contextLength, suite.ContextLength);

    const textOnlyImage = fake.catalog.getModel(suite.TextOnlyImageId);
    assert.equal(textOnlyImage.supportsImageOutput, true);
    assert.equal(textOnlyImage.supportsImageInput, false);
    assert.equal(textOnlyImage.isImageOnly, true);
    assert.equal(textOnlyImage.maxReferenceImages, suite.Zero);

    const autoRouter = fake.catalog.getModel(suite.OpenRouterAutoId);
    assert.equal(autoRouter.supportsImageOutput, false);
    assert.equal(autoRouter.supportsImageInput, true);
    assert.equal(autoRouter.isImageOnly, false);
    assert.equal(autoRouter.maxReferenceImages, null);

    assert.equal(fake.catalog.getModel(suite.RemoveBgId), null);
    assert.equal(fake.catalog.getModel(suite.KreaEditId), null);
    assert.equal(fake.catalog.getModel(suite.RecraftVectorId), null);
    assert.equal(fake.catalog.modelStatus(suite.ConfiguredImageOnlyId), ModelAvailability.Unserved);
  });

  it(IMAGES_API_CATALOG_V5_SUITE.TestDualEndpointUnservedUncheckedAndCacheReload, async (testContext) => {
    const suite = IMAGES_API_CATALOG_V5_SUITE;
    silenceStderr(testContext);
    const tempDir = createTempDir();
    const cachePath = path.join(tempDir, suite.CacheFileName);

    const fake = createFakeModelCatalog({
      cachePath,
      nowProvider: () => NowMs,
      /**
       * @returns {Response}
       */
      answerList: () => new Response(
        JSON.stringify({
          data: [
            {
              id: suite.UnservedDualId,
              name: suite.UnservedDualName,
              architecture: {
                input_modalities: [suite.ModalityText, suite.ModalityImage],
                output_modalities: [suite.ModalityImage, suite.ModalityText],
              },
            },
            {
              id: suite.UncheckedDualId,
              name: suite.UncheckedDualName,
              architecture: {
                input_modalities: [suite.ModalityText, suite.ModalityImage],
                output_modalities: [suite.ModalityImage, suite.ModalityText],
              },
            },
          ],
        }),
        { status: suite.StatusOk },
      ),
      imageModels: [
        {
          id: suite.UnservedDualId,
          name: suite.UnservedDualName,
          architecture: {
            input_modalities: [suite.ModalityText, suite.ModalityImage],
            output_modalities: [suite.ModalityImage, suite.ModalityText],
          },
          supported_parameters: {
            input_references: { type: suite.RangeType, min: suite.Zero, max: suite.Three },
          },
        },
        {
          id: suite.UncheckedDualId,
          name: suite.UncheckedDualName,
          architecture: {
            input_modalities: [suite.ModalityText, suite.ModalityImage],
            output_modalities: [suite.ModalityImage, suite.ModalityText],
          },
          supported_parameters: {
            input_references: { type: suite.RangeType, min: suite.Zero, max: suite.Three },
          },
        },
      ],
      /**
       * @param {string} modelId
       * @returns {Response | undefined}
       */
      answerProvider: (modelId) => {
        if (modelId === suite.UncheckedDualId) {
          return new Response(suite.EmptyText, { status: suite.StatusServerError });
        }
        return undefined;
      },
      /**
       * @param {string} modelId
       * @returns {Response}
       */
      answerImageProvider: (modelId) => {
        if (modelId === suite.UnservedDualId) {
          return new Response(JSON.stringify({ id: modelId, endpoints: [] }), { status: suite.StatusOk });
        }
        return new Response(suite.EmptyText, { status: suite.StatusServerError });
      },
    });

    const refreshed = await fake.catalog.listModels();
    assert.equal(refreshed.openrouter.length, suite.One);
    assert.equal(refreshed.warning.startsWith(suite.UncheckedWarningPrefix), true);

    const unservedDual = fake.catalog.getModel(suite.UnservedDualId);
    assert.equal(unservedDual.supportsImageOutput, false);
    assert.equal(unservedDual.maxReferenceImages, null);
    assert.equal(unservedDual.isImageOnly, false);
    assert.equal(unservedDual.supportsImageInput, true);
    assert.deepEqual(unservedDual.outputModalities, [suite.ModalityImage, suite.ModalityText]);

    const reloaded = createFakeModelCatalog({ cachePath, nowProvider: () => NowMs + suite.One });
    const reloadedDual = reloaded.catalog.getModel(suite.UnservedDualId);
    assert.notEqual(reloadedDual, null);
    assert.equal(reloadedDual.supportsImageOutput, false);
    assert.equal(reloadedDual.maxReferenceImages, null);
    assert.equal(reloadedDual.isImageOnly, false);
    assert.equal(reloadedDual.supportsImageInput, true);
  });

  it(IMAGES_API_CATALOG_V5_SUITE.TestImageListFailurePreservesStaleCache, async (testContext) => {
    const suite = IMAGES_API_CATALOG_V5_SUITE;
    silenceStderr(testContext);
    const tempDir = createTempDir();
    const cachePath = path.join(tempDir, suite.CacheFileName);

    const failureModes = [
      () => new Response(suite.EmptyText, { status: suite.StatusServerError }),
      () => new Response(suite.MalformedJsonBody, { status: suite.StatusOk }),
      () => new Response(JSON.stringify({}), { status: suite.StatusOk }),
      (init) => waitForAbort(init.signal),
    ];

    let activeFailure = null;
    const fake = createFakeModelCatalog({
      cachePath,
      timeoutMs: suite.ShortTimeoutMs,
      nowProvider: () => NowMs,
      modelIds: [suite.GeminiImageId],
      imageModels: [
        {
          id: suite.MuseImageId,
          name: suite.MuseImageName,
          architecture: { input_modalities: [suite.ModalityText], output_modalities: [suite.ModalityImage] },
          supported_parameters: { input_references: { type: suite.RangeType, min: suite.Zero, max: suite.Ten } },
        },
      ],
      /**
       * @param {{signal: AbortSignal}} init
       * @returns {Promise<Response | undefined> | Response | undefined}
       */
      answerImageList: (init) => (activeFailure === null ? undefined : activeFailure(init)),
    });

    const initial = await fake.catalog.listModels();
    assert.equal(initial.stale, false);
    assert.equal(initial.openrouter.length, suite.Two);

    for (const makeFailure of failureModes) {
      activeFailure = makeFailure;
      const failed = await fake.catalog.listModels({ refresh: true });
      assert.equal(failed.stale, true);
      assert.equal(failed.warning.includes(suite.ImageCatalogWarningFragment), true);
      assert.deepEqual(
        failed.openrouter.map((model) => model.id),
        [suite.GeminiImageId, suite.MuseImageId],
      );
    }
  });

  it(IMAGES_API_CATALOG_V5_SUITE.TestCacheV4InvalidationAndV5Validation, async () => {
    const suite = IMAGES_API_CATALOG_V5_SUITE;
    const tempDir = createTempDir();
    const v4CachePath = writeCacheFile(tempDir, buildCacheFile({ version: suite.VersionV4 }));
    const fromV4 = createFakeModelCatalog({ cachePath: v4CachePath, nowProvider: () => NowMs });
    assert.equal(fromV4.catalog.getModel(buildCacheFile().models[suite.Zero].id), null);

    const goodEntry = buildCacheFile().models[suite.Zero];
    const v5CacheDir = createTempDir();
    const v5CachePath = writeCacheFile(v5CacheDir, buildCacheFile({
      version: suite.VersionV6,
      models: [
        goodEntry,
        {
          ...goodEntry,
          id: suite.GoodImageCacheId,
          outputModalities: [suite.ModalityImage],
          inputModalities: [suite.ModalityText, suite.ModalityImage],
          supportsImageOutput: true,
          supportsImageInput: true,
          isImageOnly: true,
          maxReferenceImages: suite.Ten,
          imageProviderOptions: [],
        },
        {
          ...goodEntry,
          id: suite.BadMaxRefsId,
          supportsImageOutput: true,
          supportsImageInput: true,
          isImageOnly: false,
          maxReferenceImages: suite.FractionMaxRefs,
          imageProviderOptions: [],
        },
        {
          ...goodEntry,
          id: suite.BadNullMaxRefsId,
          supportsImageOutput: true,
          supportsImageInput: false,
          isImageOnly: true,
          maxReferenceImages: null,
          imageProviderOptions: [],
        },
        {
          ...goodEntry,
          id: suite.BadNonNullMaxRefsId,
          supportsImageOutput: false,
          supportsImageInput: false,
          isImageOnly: false,
          maxReferenceImages: suite.Three,
          imageProviderOptions: [],
        },
        {
          ...goodEntry,
          id: suite.BadFlagTypeId,
          supportsImageOutput: suite.NegativeMaxRefs,
          maxReferenceImages: null,
          imageProviderOptions: [],
        },
      ],
    }));

    const hydrated = createFakeModelCatalog({ cachePath: v5CachePath, nowProvider: () => NowMs });
    const result = await hydrated.catalog.listModels();
    assert.equal(hydrated.listRequests, suite.Zero);
    assert.deepEqual(
      result.openrouter.map((model) => model.id),
      [suite.GoodImageCacheId, goodEntry.id],
    );
    assert.equal(hydrated.catalog.getModel(suite.GoodImageCacheId).maxReferenceImages, suite.Ten);
    assert.equal(hydrated.catalog.getModel(suite.BadMaxRefsId), null);
    assert.equal(hydrated.catalog.getModel(suite.BadNullMaxRefsId), null);
    assert.equal(hydrated.catalog.getModel(suite.BadNonNullMaxRefsId), null);
    assert.equal(hydrated.catalog.getModel(suite.BadFlagTypeId), null);
  });
});

const IMAGES_API_CATALOG_V6_SUITE = Object.freeze({
  SuiteName: 'Images API Wave 3: ModelCatalog v6 imageProviderOptions extraction and cache hydration',
  TestExtractProviderOptions: 'extracts and freezes imageProviderOptions for OpenAI, single-slug BFL, mixed 2-endpoint BFL, and empty Meta/text entries',
  TestCacheV5InvalidationAndV6Validation: 'invalidates v5 caches on load, persists and hydrates v6 imageProviderOptions, and skips malformed or contradictory cached entries',
  Zero: 0,
  One: 1,
  Sixteen: 16,
  Eight: 8,
  Ten: 10,
  StatusOk: 200,
  VersionV5: 5,
  VersionV6: 6,
  CacheFileName: 'catalog-v6-cache.json',
  Utf8: 'utf8',
  RangeType: 'range',
  ModalityText: 'text',
  ModalityImage: 'image',
  OpenAiModelId: 'openai/gpt-image-2',
  OpenAiModelName: 'GPT Image 2',
  BflProModelId: 'black-forest-labs/flux.2-pro',
  BflProModelName: 'Flux 2 Pro',
  BflKleinModelId: 'black-forest-labs/flux.2-klein-4b',
  BflKleinModelName: 'Flux 2 Klein 4B',
  MuseModelId: 'meta/muse-image-2',
  MuseModelName: 'Meta Muse Image 2',
  PlainTextModelId: 'anthropic/claude-sonnet-4.5',
  SlugOpenAi: 'openai',
  SlugBfl: 'black-forest-labs',
  SlugBflUs3: 'black-forest-labs/us-3',
  SlugMeta: 'meta',
  KeyModeration: 'moderation',
  KeySafetyTolerance: 'safety_tolerance',
  KeySteps: 'steps',
  KeyGuidance: 'guidance',
  KeyDisablePup: 'disable_pup',
  KeyUnknown: 'unknown_passthrough_key',
  BadContradictoryRefsId: 'disk/bad-contradictory-refs',
  BadNonImageProviderOptsId: 'disk/bad-non-image-provider-opts',
  BadUnknownProviderKeyId: 'disk/bad-unknown-provider-key',
  BadDuplicateSlugId: 'disk/bad-duplicate-slug',
  BadDuplicateOptionKeyId: 'disk/bad-duplicate-key',
  BadEmptyOptionKeysId: 'disk/bad-empty-keys',
  BadControlCharSlugId: 'disk/bad-control-slug',
  ControlCharSlug: 'openai\nnewline',
  GoodV6ImageId: 'disk/good-v6-openai',
});

describe(IMAGES_API_CATALOG_V6_SUITE.SuiteName, () => {
  it(IMAGES_API_CATALOG_V6_SUITE.TestExtractProviderOptions, async () => {
    const suite = IMAGES_API_CATALOG_V6_SUITE;
    const tempDir = createTempDir();
    const cachePath = path.join(tempDir, suite.CacheFileName);
    const fake = createFakeModelCatalog({
      cachePath,
      nowProvider: () => NowMs,
      modelIds: [suite.PlainTextModelId],
      imageModels: [
        {
          id: suite.OpenAiModelId,
          name: suite.OpenAiModelName,
          architecture: { input_modalities: [suite.ModalityText, suite.ModalityImage], output_modalities: [suite.ModalityImage] },
          supported_parameters: { input_references: { type: suite.RangeType, min: suite.Zero, max: suite.Sixteen } },
        },
        {
          id: suite.BflProModelId,
          name: suite.BflProModelName,
          architecture: { input_modalities: [suite.ModalityText, suite.ModalityImage], output_modalities: [suite.ModalityImage] },
          supported_parameters: { input_references: { type: suite.RangeType, min: suite.Zero, max: suite.Eight } },
        },
        {
          id: suite.BflKleinModelId,
          name: suite.BflKleinModelName,
          architecture: { input_modalities: [suite.ModalityText, suite.ModalityImage], output_modalities: [suite.ModalityImage] },
          supported_parameters: { input_references: { type: suite.RangeType, min: suite.Zero, max: suite.Eight } },
        },
        {
          id: suite.MuseModelId,
          name: suite.MuseModelName,
          architecture: { input_modalities: [suite.ModalityText, suite.ModalityImage], output_modalities: [suite.ModalityImage] },
          supported_parameters: { input_references: { type: suite.RangeType, min: suite.Zero, max: suite.Ten } },
        },
      ],
      /**
       * @param {string} modelId
       * @returns {Response}
       */
      answerImageProvider: (modelId) => {
        if (modelId === suite.OpenAiModelId) {
          return new Response(JSON.stringify({
            id: modelId,
            endpoints: [{
              provider_slug: suite.SlugOpenAi,
              provider_tag: suite.SlugOpenAi,
              allowed_passthrough_parameters: [suite.KeyModeration, suite.KeyModeration],
            }],
          }), { status: suite.StatusOk });
        }
        if (modelId === suite.BflProModelId) {
          return new Response(JSON.stringify({
            id: modelId,
            endpoints: [{
              provider_slug: suite.SlugBfl,
              provider_tag: suite.SlugBfl,
              allowed_passthrough_parameters: [suite.KeySteps, suite.KeyGuidance, suite.KeySafetyTolerance, suite.KeyDisablePup],
            }],
          }), { status: suite.StatusOk });
        }
        if (modelId === suite.BflKleinModelId) {
          return new Response(JSON.stringify({
            id: modelId,
            endpoints: [
              {
                provider_slug: suite.SlugBfl,
                provider_tag: suite.SlugBfl,
                allowed_passthrough_parameters: [suite.KeySteps],
              },
              {
                provider_slug: suite.SlugBflUs3,
                provider_tag: suite.SlugBflUs3,
                allowed_passthrough_parameters: [suite.KeySafetyTolerance, suite.KeyGuidance],
              },
            ],
          }), { status: suite.StatusOk });
        }
        return new Response(JSON.stringify({
          id: modelId,
          endpoints: [{
            provider_slug: suite.SlugMeta,
            provider_tag: suite.SlugMeta,
            allowed_passthrough_parameters: [],
          }],
        }), { status: suite.StatusOk });
      },
    });

    await fake.catalog.listModels();

    const openAi = fake.catalog.getModel(suite.OpenAiModelId);
    assert.deepEqual(openAi.imageProviderOptions, [
      { providerSlug: suite.SlugOpenAi, optionKeys: [suite.KeyModeration] },
    ]);
    assert.equal(Object.isFrozen(openAi.imageProviderOptions), true);
    assert.equal(Object.isFrozen(openAi.imageProviderOptions[suite.Zero]), true);
    assert.equal(Object.isFrozen(openAi.imageProviderOptions[suite.Zero].optionKeys), true);

    const bflPro = fake.catalog.getModel(suite.BflProModelId);
    assert.deepEqual(bflPro.imageProviderOptions, [
      { providerSlug: suite.SlugBfl, optionKeys: [suite.KeySafetyTolerance] },
    ]);

    const bflKlein = fake.catalog.getModel(suite.BflKleinModelId);
    assert.deepEqual(bflKlein.imageProviderOptions, [
      { providerSlug: suite.SlugBflUs3, optionKeys: [suite.KeySafetyTolerance] },
    ]);

    const muse = fake.catalog.getModel(suite.MuseModelId);
    assert.deepEqual(muse.imageProviderOptions, []);

    const plainText = fake.catalog.getModel(suite.PlainTextModelId);
    assert.deepEqual(plainText.imageProviderOptions, []);

    const persisted = JSON.parse(fs.readFileSync(cachePath, suite.Utf8));
    assert.equal(persisted.version, suite.VersionV6);

    const reloaded = createFakeModelCatalog({ cachePath, nowProvider: () => NowMs + suite.One });
    const reloadedOpenAi = reloaded.catalog.getModel(suite.OpenAiModelId);
    assert.deepEqual(reloadedOpenAi.imageProviderOptions, [
      { providerSlug: suite.SlugOpenAi, optionKeys: [suite.KeyModeration] },
    ]);
    assert.equal(Object.isFrozen(reloadedOpenAi.imageProviderOptions), true);
    assert.equal(Object.isFrozen(reloadedOpenAi.imageProviderOptions[suite.Zero]), true);
    assert.equal(Object.isFrozen(reloadedOpenAi.imageProviderOptions[suite.Zero].optionKeys), true);
    assert.deepEqual(reloaded.catalog.getModel(suite.BflKleinModelId).imageProviderOptions, [
      { providerSlug: suite.SlugBflUs3, optionKeys: [suite.KeySafetyTolerance] },
    ]);
  });

  it(IMAGES_API_CATALOG_V6_SUITE.TestCacheV5InvalidationAndV6Validation, async () => {
    const suite = IMAGES_API_CATALOG_V6_SUITE;
    const v5Dir = createTempDir();
    const v5CachePath = writeCacheFile(v5Dir, buildCacheFile({ version: suite.VersionV5 }));
    const fromV5 = createFakeModelCatalog({ cachePath: v5CachePath, nowProvider: () => NowMs });
    assert.equal(fromV5.catalog.getModel(buildCacheFile().models[suite.Zero].id), null);

    const goodEntry = buildCacheFile().models[suite.Zero];
    const v6Dir = createTempDir();
    const v6CachePath = writeCacheFile(v6Dir, buildCacheFile({
      version: suite.VersionV6,
      models: [
        goodEntry,
        {
          ...goodEntry,
          id: suite.GoodV6ImageId,
          outputModalities: [suite.ModalityImage],
          inputModalities: [suite.ModalityText, suite.ModalityImage],
          supportsImageOutput: true,
          supportsImageInput: true,
          isImageOnly: true,
          maxReferenceImages: suite.Sixteen,
          imageProviderOptions: [
            { providerSlug: suite.SlugOpenAi, optionKeys: [suite.KeyModeration] },
          ],
        },
        {
          ...goodEntry,
          id: suite.BadContradictoryRefsId,
          supportsImageOutput: true,
          supportsImageInput: false,
          isImageOnly: true,
          maxReferenceImages: suite.Eight,
          imageProviderOptions: [],
        },
        {
          ...goodEntry,
          id: suite.BadNonImageProviderOptsId,
          supportsImageOutput: false,
          supportsImageInput: false,
          isImageOnly: false,
          maxReferenceImages: null,
          imageProviderOptions: [
            { providerSlug: suite.SlugOpenAi, optionKeys: [suite.KeyModeration] },
          ],
        },
        {
          ...goodEntry,
          id: suite.BadUnknownProviderKeyId,
          supportsImageOutput: true,
          supportsImageInput: true,
          isImageOnly: true,
          maxReferenceImages: suite.Eight,
          imageProviderOptions: [
            { providerSlug: suite.SlugOpenAi, optionKeys: [suite.KeyUnknown] },
          ],
        },
        {
          ...goodEntry,
          id: suite.BadDuplicateSlugId,
          supportsImageOutput: true,
          supportsImageInput: true,
          isImageOnly: true,
          maxReferenceImages: suite.Eight,
          imageProviderOptions: [
            { providerSlug: suite.SlugOpenAi, optionKeys: [suite.KeyModeration] },
            { providerSlug: suite.SlugOpenAi, optionKeys: [suite.KeySafetyTolerance] },
          ],
        },
        {
          ...goodEntry,
          id: suite.BadDuplicateOptionKeyId,
          supportsImageOutput: true,
          supportsImageInput: true,
          isImageOnly: true,
          maxReferenceImages: suite.Eight,
          imageProviderOptions: [
            { providerSlug: suite.SlugOpenAi, optionKeys: [suite.KeyModeration, suite.KeyModeration] },
          ],
        },
        {
          ...goodEntry,
          id: suite.BadEmptyOptionKeysId,
          supportsImageOutput: true,
          supportsImageInput: true,
          isImageOnly: true,
          maxReferenceImages: suite.Eight,
          imageProviderOptions: [
            { providerSlug: suite.SlugOpenAi, optionKeys: [] },
          ],
        },
        {
          ...goodEntry,
          id: suite.BadControlCharSlugId,
          supportsImageOutput: true,
          supportsImageInput: true,
          isImageOnly: true,
          maxReferenceImages: suite.Eight,
          imageProviderOptions: [
            { providerSlug: suite.ControlCharSlug, optionKeys: [suite.KeyModeration] },
          ],
        },
      ],
    }));

    const hydrated = createFakeModelCatalog({ cachePath: v6CachePath, nowProvider: () => NowMs });
    const result = await hydrated.catalog.listModels();
    assert.equal(hydrated.listRequests, suite.Zero);
    assert.deepEqual(
      result.openrouter.map((model) => model.id),
      [suite.GoodV6ImageId, goodEntry.id],
    );
    assert.deepEqual(hydrated.catalog.getModel(suite.GoodV6ImageId).imageProviderOptions, [
      { providerSlug: suite.SlugOpenAi, optionKeys: [suite.KeyModeration] },
    ]);
    assert.equal(hydrated.catalog.getModel(suite.BadContradictoryRefsId), null);
    assert.equal(hydrated.catalog.getModel(suite.BadNonImageProviderOptsId), null);
    assert.equal(hydrated.catalog.getModel(suite.BadUnknownProviderKeyId), null);
    assert.equal(hydrated.catalog.getModel(suite.BadDuplicateSlugId), null);
    assert.equal(hydrated.catalog.getModel(suite.BadDuplicateOptionKeyId), null);
    assert.equal(hydrated.catalog.getModel(suite.BadEmptyOptionKeysId), null);
    assert.equal(hydrated.catalog.getModel(suite.BadControlCharSlugId), null);
  });
});
