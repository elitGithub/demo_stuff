import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { WorldsConfig } from '../src/config.mjs';
import { ErrorAnswer } from '../src/http/ErrorAnswer.mjs';
import { SecretRedactor } from '../src/http/SecretRedactor.mjs';
import { Security } from '../src/http/Security.mjs';
import { AbortError } from '../src/store/AbortError.mjs';

const ERROR_ANSWER_SUITE = Object.freeze({
  TempPrefix: 'worlds-error-answer-test-',
  SecretsFileName: 'secrets.json',
  EnvApiKey: 'env-api-key-value',
  R2Secret: 'r2-secret-value',
  R2AccessKey: 'r2-access-key-value',
  ExtraSecret: 'extra-secret-value',
  StoredApiKey: 'stored-api-key-value',
  RedactFailureMessage: 'redact must not be called',
  Redacted: '[REDACTED]',
  Separator: ' ',
  Method: 'POST',
  Pathname: '/api/things',
  LogScope: 'http.error',
  ContentTypeHeader: 'Content-Type',
  ContentType: 'application/json; charset=utf-8',
  ConnectionCloseHeaders: Object.freeze({ Connection: 'close' }),
  SecurityHeaderCount: 5,
  PlainMessage: 'it broke',
  AbortMessage: 'stopped',
  NonErrorValue: 'just text',
  ConflictName: 'ConflictError',
  ReferencedMessage: 'Cannot delete referenced character',
  UniqueMessage: 'UNIQUE constraint failed: things.name',
  CustomStatus: 418,
  FallbackStatus: 599,
  BadRequest: 400,
  Conflict: 409,
  PayloadTooLarge: 413,
  ServerError: 500,
  Zero: 0,
  One: 1,
  NonObjects: Object.freeze([null, undefined, 'bad', 123, []]),
  UnknownOption: Object.freeze({ unknown: true }),
});

/**
 * @param {import('node:test').TestContext} testContext
 * @returns {string}
 * @throws {Error}
 */
function createSecretsPath(testContext) {
  const suite = ERROR_ANSWER_SUITE;
  const dirPath = fs.mkdtempSync(path.join(os.tmpdir(), suite.TempPrefix));
  testContext.after(() => {
    fs.rmSync(dirPath, { recursive: true, force: true });
  });
  return path.join(dirPath, suite.SecretsFileName);
}

/**
 * @param {import('node:test').TestContext} testContext
 * @returns {SecretRedactor}
 * @throws {Error}
 */
function createRedactor(testContext) {
  const suite = ERROR_ANSWER_SUITE;
  return new SecretRedactor({
    config: {
      secretsPath: createSecretsPath(testContext),
      envApiKey: suite.EnvApiKey,
      r2: { secret: suite.R2Secret, accessKey: suite.R2AccessKey },
    },
  });
}

/**
 * @returns {{serverLog: {error: (...logArguments: unknown[]) => void}, logCalls: unknown[][]}}
 */
function createServerLog() {
  const logCalls = [];
  const serverLog = {
    /**
     * @param {...unknown} logArguments
     * @returns {void}
     */
    error(...logArguments) {
      logCalls.push(logArguments);
    },
  };
  return { serverLog, logCalls };
}

/**
 * @param {import('node:test').TestContext} testContext
 * @returns {{errorAnswer: ErrorAnswer, logCalls: unknown[][]}}
 * @throws {Error}
 */
function createSubject(testContext) {
  const { serverLog, logCalls } = createServerLog();
  return {
    errorAnswer: new ErrorAnswer({ serverLog, redactor: createRedactor(testContext) }),
    logCalls,
  };
}

/**
 * @param {{headersSent?: boolean, writableEnded?: boolean, destroyed?: boolean}} [state]
 * @returns {{headersSent: boolean, writableEnded: boolean, destroyed: boolean, writeHeadCalls: unknown[][], endCalls: unknown[][], writeHead: (...writeArguments: unknown[]) => void, end: (...endArguments: unknown[]) => void}}
 */
function createResponse({ headersSent = false, writableEnded = false, destroyed = false } = {}) {
  const writeHeadCalls = [];
  const endCalls = [];
  return {
    headersSent,
    writableEnded,
    destroyed,
    writeHeadCalls,
    endCalls,
    /**
     * @param {...unknown} writeArguments
     * @returns {void}
     */
    writeHead(...writeArguments) {
      writeHeadCalls.push(writeArguments);
    },
    /**
     * @param {...unknown} endArguments
     * @returns {void}
     */
    end(...endArguments) {
      endCalls.push(endArguments);
    },
  };
}

/**
 * @param {unknown} error
 * @param {{extraSecrets?: string[], alreadyLogged?: boolean}} [overrides]
 * @returns {{error: unknown, method: string, pathname: string, extraSecrets: string[], alreadyLogged: boolean}}
 */
function createFailure(error, { extraSecrets = [], alreadyLogged = false } = {}) {
  return {
    error,
    method: ERROR_ANSWER_SUITE.Method,
    pathname: ERROR_ANSWER_SUITE.Pathname,
    extraSecrets,
    alreadyLogged,
  };
}

describe('ErrorAnswer.statusFor', () => {
  it('maps errors to status codes and falls back otherwise', () => {
    const suite = ERROR_ANSWER_SUITE;
    const withStatus = new Error(suite.PlainMessage);
    withStatus.statusCode = suite.CustomStatus;
    const conflict = new Error(suite.PlainMessage);
    conflict.name = suite.ConflictName;

    assert.equal(ErrorAnswer.statusFor(withStatus, suite.FallbackStatus), suite.CustomStatus);
    assert.equal(ErrorAnswer.statusFor(conflict, suite.FallbackStatus), suite.Conflict);
    assert.equal(ErrorAnswer.statusFor(new Error(suite.ReferencedMessage), suite.FallbackStatus), suite.Conflict);
    assert.equal(ErrorAnswer.statusFor(new Error(suite.UniqueMessage), suite.FallbackStatus), suite.Conflict);
    assert.equal(ErrorAnswer.statusFor(new TypeError(suite.PlainMessage), suite.FallbackStatus), suite.BadRequest);
    assert.equal(ErrorAnswer.statusFor(new RangeError(suite.PlainMessage), suite.FallbackStatus), suite.BadRequest);
    assert.equal(ErrorAnswer.statusFor(new Error(suite.PlainMessage), suite.FallbackStatus), suite.FallbackStatus);
    assert.equal(ErrorAnswer.statusFor(suite.NonErrorValue, suite.FallbackStatus), suite.FallbackStatus);
    assert.equal(ErrorAnswer.statusFor(new Error(suite.PlainMessage)), suite.ServerError);
  });

  it('prefers an integer statusCode over the ConflictError name', () => {
    const suite = ERROR_ANSWER_SUITE;
    const error = new Error(suite.PlainMessage);
    error.name = suite.ConflictName;
    error.statusCode = suite.CustomStatus;

    assert.equal(ErrorAnswer.statusFor(error, suite.FallbackStatus), suite.CustomStatus);
  });
});

describe('ErrorAnswer.resolve', () => {
  it('logs a server error once with the request fields and extra secrets', (testContext) => {
    const suite = ERROR_ANSWER_SUITE;
    const { errorAnswer, logCalls } = createSubject(testContext);
    const error = new Error(suite.PlainMessage);
    const extraSecrets = [suite.ExtraSecret];

    const answer = errorAnswer.resolve(createFailure(error, { extraSecrets }));

    assert.equal(answer.statusCode, suite.ServerError);
    assert.deepEqual(answer.payload, { error: suite.PlainMessage });
    assert.equal(logCalls.length, suite.One);
    const [scope, fields, loggedError, loggedSecrets] = logCalls[suite.Zero];
    assert.equal(scope, suite.LogScope);
    assert.deepEqual(fields, { method: suite.Method, path: suite.Pathname, statusCode: suite.ServerError });
    assert.equal(loggedError, error);
    assert.equal(loggedSecrets, extraSecrets);
  });

  it('writes no log for a client error, an abort or an already logged error', (testContext) => {
    const suite = ERROR_ANSWER_SUITE;
    const { errorAnswer, logCalls } = createSubject(testContext);

    errorAnswer.resolve(createFailure(new TypeError(suite.PlainMessage)));
    errorAnswer.resolve(createFailure(new AbortError(suite.AbortMessage)));
    errorAnswer.resolve(createFailure(new Error(suite.PlainMessage), { alreadyLogged: true }));

    assert.equal(logCalls.length, suite.Zero);
  });

  it('redacts the configured and extra secrets from the message', (testContext) => {
    const suite = ERROR_ANSWER_SUITE;
    const { errorAnswer } = createSubject(testContext);
    const secrets = [suite.EnvApiKey, suite.R2Secret, suite.R2AccessKey, suite.ExtraSecret];
    const error = new Error(secrets.join(suite.Separator));

    const answer = errorAnswer.resolve(createFailure(error, { extraSecrets: [suite.ExtraSecret] }));

    assert.equal(answer.payload.error, secrets.map(() => suite.Redacted).join(suite.Separator));
  });

  it('redacts the API key stored in the secrets file', (testContext) => {
    const suite = ERROR_ANSWER_SUITE;
    const secretsPath = createSecretsPath(testContext);
    WorldsConfig.writeSecrets(secretsPath, { openRouterApiKey: suite.StoredApiKey });
    const redactor = new SecretRedactor({ config: { secretsPath, envApiKey: null, r2: null } });

    assert.equal(redactor.redact(suite.StoredApiKey), suite.Redacted);
  });

  it('answers a server error without a server log', (testContext) => {
    const suite = ERROR_ANSWER_SUITE;
    const errorAnswer = new ErrorAnswer({ serverLog: null, redactor: createRedactor(testContext) });

    const answer = errorAnswer.resolve(createFailure(new Error(suite.PlainMessage)));

    assert.equal(answer.statusCode, suite.ServerError);
  });

  it('closes the connection only for an oversized payload', (testContext) => {
    const suite = ERROR_ANSWER_SUITE;
    const { errorAnswer } = createSubject(testContext);
    const tooLarge = new Error(suite.PlainMessage);
    tooLarge.statusCode = suite.PayloadTooLarge;

    assert.deepEqual(errorAnswer.resolve(createFailure(tooLarge)).headers, suite.ConnectionCloseHeaders);
    assert.deepEqual(errorAnswer.resolve(createFailure(new Error(suite.PlainMessage))).headers, {});
  });
});

describe('ErrorAnswer.writeRaw', () => {
  it('writes the status, headers and payload to a fresh response', (testContext) => {
    const suite = ERROR_ANSWER_SUITE;
    const { errorAnswer } = createSubject(testContext);
    const response = createResponse();
    const tooLarge = new Error(suite.PlainMessage);
    tooLarge.statusCode = suite.PayloadTooLarge;

    errorAnswer.writeRaw(response, createFailure(tooLarge));

    assert.equal(Object.keys(Security.SecurityHeaders).length, suite.SecurityHeaderCount);
    assert.deepEqual(response.writeHeadCalls, [[
      suite.PayloadTooLarge,
      {
        ...Security.SecurityHeaders,
        [suite.ContentTypeHeader]: suite.ContentType,
        ...suite.ConnectionCloseHeaders,
      },
    ]]);
    assert.deepEqual(response.endCalls, [[JSON.stringify({ error: suite.PlainMessage })]]);
  });

  it('only ends a response whose headers are already sent', (testContext) => {
    const suite = ERROR_ANSWER_SUITE;
    const { errorAnswer, logCalls } = createSubject(testContext);
    const response = createResponse({ headersSent: true });

    errorAnswer.writeRaw(response, createFailure(new Error(suite.PlainMessage)));

    assert.deepEqual(response.writeHeadCalls, []);
    assert.equal(logCalls.length, suite.One);
    assert.deepEqual(response.endCalls, [[]]);
  });

  it('leaves a destroyed response untouched and still logs the error', (testContext) => {
    const suite = ERROR_ANSWER_SUITE;
    const { errorAnswer, logCalls } = createSubject(testContext);
    const response = createResponse({ destroyed: true });

    errorAnswer.writeRaw(response, createFailure(new Error(suite.PlainMessage)));

    assert.deepEqual(response.writeHeadCalls, []);
    assert.deepEqual(response.endCalls, []);
    assert.equal(logCalls.length, suite.One);
  });

  it('never redacts when the headers are already sent', () => {
    const suite = ERROR_ANSWER_SUITE;
    const { serverLog, logCalls } = createServerLog();
    const redactor = {
      /**
       * @returns {string}
       * @throws {Error}
       */
      redact() {
        throw new Error(suite.RedactFailureMessage);
      },
    };
    const errorAnswer = new ErrorAnswer({ serverLog, redactor });
    const response = createResponse({ headersSent: true });

    assert.doesNotThrow(() => errorAnswer.writeRaw(response, createFailure(new Error(suite.PlainMessage))));

    assert.equal(response.endCalls.length, suite.One);
    assert.equal(logCalls.length, suite.One);
  });

  it('leaves an ended response untouched', (testContext) => {
    const { errorAnswer } = createSubject(testContext);
    const response = createResponse({ writableEnded: true });

    errorAnswer.writeRaw(response, createFailure(new Error(ERROR_ANSWER_SUITE.PlainMessage)));

    assert.deepEqual(response.writeHeadCalls, []);
    assert.deepEqual(response.endCalls, []);
  });
});

describe('constructors', () => {
  it('reject non-objects and unknown keys with TypeError', () => {
    const suite = ERROR_ANSWER_SUITE;
    for (const badOptions of suite.NonObjects) {
      assert.throws(() => new SecretRedactor(badOptions), TypeError);
      assert.throws(() => new ErrorAnswer(badOptions), TypeError);
    }
    assert.throws(() => new SecretRedactor(suite.UnknownOption), TypeError);
    assert.throws(() => new ErrorAnswer(suite.UnknownOption), TypeError);
  });
});
