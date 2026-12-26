import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { SecretRedactor } from '../src/http/SecretRedactor.mjs';
import { StreamRunner } from '../src/http/StreamRunner.mjs';
import { OptionsContract } from './support/OptionsContract.mjs';
import { RouteTestServer } from './support/RouteTestServer.mjs';

const STREAM_RUNNER_SUITE = Object.freeze({
  EnvApiKey: 'sk-stream-env-secret',
  Redacted: '[REDACTED]',
  MissingSecretsName: 'worlds-stream-test-missing-secrets.json',
  CampaignId: 'campaign-one',
  EventName: 'progress',
  EventData: Object.freeze({ step: 'writing' }),
  EventLine: 'event: progress\ndata: {"step":"writing"}\n\n',
  FindingsEvent: 'findings',
  Findings: Object.freeze([Object.freeze({ id: 'finding-one' })]),
  MemoryEvent: 'memory_updated',
  Memory: Object.freeze({ updated: true }),
  WarningEvent: 'warning',
  WarningPrefix: 'leaked ',
  WarningKind: 'model',
  DoneEvent: 'done',
  FailurePrefix: 'failed with ',
  ConflictMessage: 'busy',
  ServerError: 500,
  Conflict: 409,
  TaskResult: 'task-result',
  TaskFailure: 'task failed',
  AbortEvent: 'abort',
  RequestAbortedEvent: 'aborted',
  RequestAbortedReason: 'Client aborted request',
  ResponseCloseReason: 'Client closed connection',
  EventPattern: /^event: (.+)\ndata: (.+)\n\n$/,
  EventNameIndex: 1,
  EventDataIndex: 2,
  UserTurn: Object.freeze({ id: 'turn-user' }),
  AssistantTurn: Object.freeze({ id: 'turn-assistant' }),
  SceneState: Object.freeze({ location: 'hall' }),
  EncounterNpcs: Object.freeze([Object.freeze({ id: 'npc-one' })]),
  Hooks: Object.freeze([Object.freeze({ id: 'hook-one' })]),
  Zero: 0,
  One: 1,
  ValidOptions: Object.freeze({
    activeControllers: Object.freeze(new Set()),
    redactor: Object.freeze({}),
    serverLog: null,
  }),
});

/**
 * @returns {EventEmitter}
 */
function createRequest() {
  return new EventEmitter();
}

/**
 * @returns {EventEmitter & {chunks: Array<string>, writableEnded: boolean, destroyed: boolean}}
 */
function createResponse() {
  const response = new EventEmitter();
  response.chunks = [];
  response.writableEnded = false;
  response.destroyed = false;
  /**
   * @returns {void}
   */
  response.writeHead = () => {};
  /**
   * @returns {void}
   */
  response.flushHeaders = () => {};
  /**
   * @param {string} chunk
   * @returns {void}
   */
  response.write = (chunk) => {
    response.chunks.push(chunk);
  };
  /**
   * @returns {void}
   */
  response.end = () => {
    response.writableEnded = true;
  };
  return response;
}

/**
 * @returns {{runner: StreamRunner, controllers: Set<AbortController>, logLines: Array<Array<unknown>>}}
 * @throws {TypeError}
 */
function createRunner() {
  const suite = STREAM_RUNNER_SUITE;
  const controllers = new Set();
  const logLines = [];
  const redactor = new SecretRedactor({
    config: {
      envApiKey: suite.EnvApiKey,
      secretsPath: path.join(os.tmpdir(), suite.MissingSecretsName),
      r2: null,
    },
  });
  const runner = new StreamRunner({
    activeControllers: controllers,
    redactor,
    serverLog: {
      /**
       * @param {...unknown} parts
       * @returns {void}
       */
      error(...parts) {
        logLines.push(parts);
      },
    },
  });
  return { runner, controllers, logLines };
}

/**
 * @param {{chunks: Array<string>}} response
 * @returns {Array<{event: string, data: unknown}>}
 * @throws {SyntaxError}
 */
function readEvents(response) {
  const suite = STREAM_RUNNER_SUITE;
  return response.chunks.map((chunk) => {
    const match = suite.EventPattern.exec(chunk);
    return { event: match[suite.EventNameIndex], data: JSON.parse(match[suite.EventDataIndex]) };
  });
}

/**
 * @param {Error} failure
 * @returns {Promise<{events: Array<{event: string, data: unknown}>, logLines: Array<Array<unknown>>}>}
 * @throws {Error}
 */
async function runFailingStream(failure) {
  const suite = STREAM_RUNNER_SUITE;
  const { runner, logLines } = createRunner();
  const response = createResponse();
  await runner.runSseStream(
    createRequest(),
    response,
    async () => {
      throw failure;
    },
    { sendTurnDone: true, campaignId: suite.CampaignId },
  );
  return { events: readEvents(response), logLines };
}

describe('StreamRunner.runSseStream', () => {
  it('holds one controller in the given set while the executor runs and none afterwards', async () => {
    const suite = STREAM_RUNNER_SUITE;
    const { runner, controllers } = createRunner();
    let sizeDuringRun = null;
    let heldDuringRun = [];
    let executorSignal = null;

    await runner.runSseStream(
      createRequest(),
      createResponse(),
      async (signal) => {
        sizeDuringRun = controllers.size;
        heldDuringRun = [...controllers];
        executorSignal = signal;
        return {};
      },
      { sendTurnDone: false },
    );

    assert.equal(sizeDuringRun, suite.One);
    const [controller] = heldDuringRun;
    assert.equal(executorSignal, controller.signal);
    assert.equal(controllers.size, suite.Zero);
  });

  it('ends the stream when the controller is aborted from outside', async () => {
    const suite = STREAM_RUNNER_SUITE;
    const { runner, controllers, logLines } = createRunner();
    const response = createResponse();
    const entered = Promise.withResolvers();

    const finished = runner.runSseStream(
      createRequest(),
      response,
      (signal) => new Promise((resolve, reject) => {
        signal.addEventListener(suite.AbortEvent, () => reject(signal.reason), { once: true });
        entered.resolve(signal);
      }),
      { sendTurnDone: true },
    );
    const executorSignal = await entered.promise;
    const [controller] = controllers;
    controller.abort();
    await finished;

    assert.equal(executorSignal.aborted, true);
    assert.equal(response.writableEnded, true);
    assert.equal(response.chunks.length, suite.Zero);
    assert.equal(logLines.length, suite.Zero);
    assert.equal(controllers.size, suite.Zero);
  });

  it('writes an emitted event as an event line and a data line', async () => {
    const suite = STREAM_RUNNER_SUITE;
    const { runner } = createRunner();
    const response = createResponse();

    await runner.runSseStream(
      createRequest(),
      response,
      async (signal, emit) => {
        await emit({ event: suite.EventName, data: suite.EventData });
        return {};
      },
      { sendTurnDone: false },
    );

    assert.deepEqual(response.chunks, [suite.EventLine]);
  });

  it('writes a done event with the result, findings and memory update', async () => {
    const suite = STREAM_RUNNER_SUITE;
    const { runner } = createRunner();
    const response = createResponse();

    await runner.runSseStream(
      createRequest(),
      response,
      async (signal, emit) => {
        await emit({ event: suite.FindingsEvent, data: suite.Findings });
        await emit({ event: suite.MemoryEvent, data: suite.Memory });
        return {
          userTurn: suite.UserTurn,
          assistantTurn: suite.AssistantTurn,
          sceneState: suite.SceneState,
          bookkeepingPending: true,
          encounterNpcs: suite.EncounterNpcs,
          hooks: suite.Hooks,
        };
      },
      { sendTurnDone: true },
    );

    assert.deepEqual(readEvents(response).at(-suite.One), {
      event: suite.DoneEvent,
      data: {
        userTurn: suite.UserTurn,
        assistantTurn: suite.AssistantTurn,
        sceneState: suite.SceneState,
        findings: suite.Findings,
        memoryUpdated: suite.Memory,
        bookkeepingPending: true,
        encounterNpcs: suite.EncounterNpcs,
        hooks: suite.Hooks,
      },
    });
  });

  it('writes an error event and a log line for a plain error', async () => {
    const suite = STREAM_RUNNER_SUITE;
    const failure = new Error(`${suite.FailurePrefix}${suite.EnvApiKey}`);

    const { events, logLines } = await runFailingStream(failure);

    assert.deepEqual(events, [{
      event: RouteTestServer.Sample.ErrorEvent,
      data: { statusCode: suite.ServerError, message: `${suite.FailurePrefix}${suite.Redacted}` },
    }]);
    assert.deepEqual(logLines, [
      [
        RouteTestServer.Sample.StreamErrorScope,
        { campaignId: suite.CampaignId, statusCode: suite.ServerError },
        failure,
      ],
    ]);
  });

  it('writes the error status without a log line for a client error', async () => {
    const suite = STREAM_RUNNER_SUITE;
    const failure = new Error(suite.ConflictMessage);
    failure.statusCode = suite.Conflict;

    const { events, logLines } = await runFailingStream(failure);

    assert.deepEqual(events, [{
      event: RouteTestServer.Sample.ErrorEvent,
      data: { statusCode: suite.Conflict, message: suite.ConflictMessage },
    }]);
    assert.equal(logLines.length, suite.Zero);
  });

  it('redacts the message of a warning event', async () => {
    const suite = STREAM_RUNNER_SUITE;
    const { runner } = createRunner();
    const response = createResponse();

    await runner.runSseStream(
      createRequest(),
      response,
      async (signal, emit) => {
        await emit({
          event: suite.WarningEvent,
          data: { kind: suite.WarningKind, message: `${suite.WarningPrefix}${suite.EnvApiKey}` },
        });
        return {};
      },
      { sendTurnDone: false },
    );

    assert.deepEqual(readEvents(response), [{
      event: suite.WarningEvent,
      data: { kind: suite.WarningKind, message: `${suite.WarningPrefix}${suite.Redacted}` },
    }]);
  });
});

describe('StreamRunner.runWithAbortController', () => {
  it('tracks the controller while the task runs and removes it afterwards', async () => {
    const suite = STREAM_RUNNER_SUITE;
    const { runner, controllers } = createRunner();
    const request = createRequest();
    const response = createResponse();

    const result = await runner.runWithAbortController(request, response, async (signal) => {
      const [controller] = controllers;
      assert.equal(controllers.size, suite.One);
      assert.equal(controller.signal, signal);
      return suite.TaskResult;
    });

    assert.equal(result, suite.TaskResult);
    assert.equal(controllers.size, suite.Zero);
    assert.equal(request.listenerCount(suite.RequestAbortedEvent), suite.Zero);
    assert.equal(response.listenerCount(RouteTestServer.ResponseCloseEvent), suite.Zero);
  });

  it('removes the controller and passes the error on when the task throws', async () => {
    const suite = STREAM_RUNNER_SUITE;
    const { runner, controllers } = createRunner();
    const failure = new Error(suite.TaskFailure);

    await assert.rejects(
      runner.runWithAbortController(createRequest(), createResponse(), async () => {
        throw failure;
      }),
      (error) => error === failure,
    );
    assert.equal(controllers.size, suite.Zero);
  });

  it('aborts the signal when the request is aborted', async () => {
    const suite = STREAM_RUNNER_SUITE;
    const { runner } = createRunner();
    const request = createRequest();

    await runner.runWithAbortController(request, createResponse(), async (signal) => {
      request.emit(suite.RequestAbortedEvent);
      assert.equal(signal.reason.message, suite.RequestAbortedReason);
    });
  });

  it('aborts the signal when the response closes before it has ended', async () => {
    const suite = STREAM_RUNNER_SUITE;
    const { runner } = createRunner();
    const response = createResponse();

    await runner.runWithAbortController(createRequest(), response, async (signal) => {
      response.emit(RouteTestServer.ResponseCloseEvent);
      assert.equal(signal.reason.message, suite.ResponseCloseReason);
    });
  });

  it('leaves the signal alone when an ended response closes', async () => {
    const suite = STREAM_RUNNER_SUITE;
    const { runner } = createRunner();
    const response = createResponse();

    await runner.runWithAbortController(createRequest(), response, async (signal) => {
      response.end();
      response.emit(RouteTestServer.ResponseCloseEvent);
      assert.equal(signal.aborted, false);
    });
  });
});

describe('StreamRunner constructor', () => {
  it('rejects a non-object and an unknown option', () => {
    OptionsContract.assertRejectsBadOptions(
      (options) => new StreamRunner(options),
      STREAM_RUNNER_SUITE.ValidOptions,
    );
  });
});
