import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { LogLevel } from '../src/logging/LogLevel.mjs';
import { ServerLog } from '../src/logging/ServerLog.mjs';

const SERVER_LOG_SUITE = Object.freeze({
  TempPrefix: 'worlds-server-log-test-',
  FixedIso: '2026-12-08T10:00:00.000Z',
  LogFileName: 'worlds.log',
  BackupOneSuffix: '.1',
  BackupTwoSuffix: '.2',
  BackupThreeSuffix: '.3',
  NestedDirName: 'nested',
  TargetFileName: 'target.txt',
  LogDirName: 'dir-as-log',
  Encoding: 'utf8',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Five: 5,
  InvalidMaxBytes: Object.freeze([0, -1, 1.5, '100', Number.NaN]),
  InvalidMaxBackups: Object.freeze([-1, 1.5, '2', Number.NaN]),
  InvalidLogLevels: Object.freeze(['DEBUG', 'info', '', null, 42]),
  Scopes: Object.freeze({
    Boot: 'server.boot',
    Sync: 'sync.pull',
    HttpError: 'http.error',
    Fatal: 'server.fatal',
  }),
  Keys: Object.freeze({
    Port: 'port',
    Ok: 'ok',
    Empty: 'empty',
    Note: 'note',
    Missing: 'missing',
    Bucket: 'bucket',
    Meta: 'meta',
    Circular: 'circular',
    Big: 'big',
    SecretField: 'secretField',
    Header: 'header',
    ApiKey: 'apiKey',
    Index: 'idx',
    Blank: '   ',
    NestedPayload: 'nestedPayload',
    SecretArray: 'secretArray',
    Inner: 'inner',
    Token: 'token',
    Self: 'self',
    NullProto: 'nullProto',
    CircularNullProto: 'circularNullProto',
    CircularThrowing: 'circularThrowing',
  }),
  Values: Object.freeze({
    Port: 8768,
    True: true,
    EmptyText: '',
    QuotedInput: 'hello "world" = a\\b',
    SimpleText: 'ready',
    MetaObj: Object.freeze({ count: 2 }),
    BigIntValue: 9007199254740993n,
    BigIntText: '9007199254740993',
    TargetSentinel: 'do-not-touch\n',
    BearerToken: 'Bearer abcdefgh12345678',
    OpenRouterKey: 'sk-or-v1-testkey12345678',
    QuoteBackslashSecret: 'sec"ret\\tok=en',
    EscapedQuoteBackslashSecret: 'sec\\"ret\\\\tok=en',
    ShortPrefixSecret: 'tok',
    LongSecret: 'tok-longer-secret-value',
    StackPrefix: 'Error: boom ',
    StackFrameOne: 'at firstFn (file.mjs:1:1)',
    StackFrameTwo: 'at secondFn (file.mjs:2:2)',
    MultilineError: 'line one\nline two',
    StringError: 'plain failure',
    EntryPayload: 'entry-payload-with-enough-bytes-to-rotate-quickly',
    SmallMaxBytes: 180,
    ZeroBackups: 0,
    TinyMaxBytes: 90,
    WriteErrorText: 'stream broken',
    BearerRedacted: 'Bearer [REDACTED]',
    Redacted: '[REDACTED]',
    NonEmptyText: 'non-empty',
    BadScope: '   ',
    DummyNumber: 123,
    DummyArray: Object.freeze(['x']),
    BadProviderValue: 'not-an-array',
    ProviderThrowMessage: 'provider exploded',
    PermissionsMask: 0o777,
    ZeroPrefix: 'zero-',
    SecretFieldPrefix: 'pre-',
    SecretFieldSuffix: '-post',
    BootLinePattern: /^2026-12-08T10:00:00\.000Z \[INFO\] \[server\.boot\] /,
    ErrorLinePattern: /^2026-12-08T10:00:00\.000Z \[ERROR\] \[http\.error\] /,
    MissingFieldSnippet: 'missing=',
    EmptyFieldSnippet: 'empty=""',
    BucketFieldSnippet: 'bucket=null',
    MetaFieldSnippet: 'meta={"count":2}',
    QuotedNoteSnippet: 'note="hello \\"world\\" = a\\\\b"',
    RedactedSecretSnippet: 'secretField=pre-[REDACTED]-post',
    MultilineErrorSnippet: 'error="line one\\nline two [REDACTED]"',
    WarnLinePrefix: '2026-12-08T10:00:00.000Z [WARN] [sync.pull] error=',
    IndexFourSnippet: 'idx=4',
    IndexThreeSnippet: 'idx=3',
    IndexTwoSnippet: 'idx=2',
    IndexZeroSnippet: 'idx=0',
    ToStringThrowMessage: 'toString failed',
    NullProtoFieldValue: 'safe-null-proto',
    NestedRedactedSnippet: 'nestedPayload={"inner":{"token":"[REDACTED]"}}',
    ArrayRedactedSnippet: 'secretArray=["[REDACTED]","ready"]',
    NullProtoSnippet: 'nullProto={"token":"safe-null-proto"}',
    ErrorUnstringifiableSnippet: 'error=[Unstringifiable]',
    CircularNullProtoUnstringifiableSnippet: 'circularNullProto=[Unstringifiable]',
    CircularThrowingUnstringifiableSnippet: 'circularThrowing=[Unstringifiable]',
  }),
});

/**
 * @param {import('node:test').TestContext} testContext
 * @returns {string}
 */
function createTempDir(testContext) {
  const dirPath = fs.mkdtempSync(path.join(os.tmpdir(), SERVER_LOG_SUITE.TempPrefix));
  testContext.after(() => {
    fs.rmSync(dirPath, { recursive: true, force: true });
  });
  return dirPath;
}

/**
 * @returns {{stdout: {write: (text: string) => boolean, chunks: string[]}, stderr: {write: (text: string) => boolean, chunks: string[]}}}
 */
function createMemoryStreams() {
  const stdoutChunks = [];
  const stderrChunks = [];
  return {
    stdout: {
      chunks: stdoutChunks,
      /**
       * @param {string} text
       * @returns {boolean}
       */
      write(text) {
        stdoutChunks.push(text);
        return true;
      },
    },
    stderr: {
      chunks: stderrChunks,
      /**
       * @param {string} text
       * @returns {boolean}
       */
      write(text) {
        stderrChunks.push(text);
        return true;
      },
    },
  };
}

describe('LogLevel', () => {
  it('validates canonical levels and throws RangeError on unknown values', () => {
    assert.deepEqual(LogLevel.AllValues, [LogLevel.Info, LogLevel.Warn, LogLevel.Error]);
    assert.equal(Object.isFrozen(LogLevel), true);
    assert.equal(Object.isFrozen(LogLevel.AllValues), true);
    for (const validLevel of LogLevel.AllValues) {
      assert.equal(LogLevel.label(validLevel), validLevel);
    }
    for (const invalidLevel of SERVER_LOG_SUITE.InvalidLogLevels) {
      assert.throws(() => LogLevel.label(invalidLevel), RangeError);
    }
  });
});

describe('ServerLog constructor and write validation', () => {
  it('rejects invalid constructor options and invalid write arguments', () => {
    const suite = SERVER_LOG_SUITE;
    assert.throws(() => new ServerLog(null), TypeError);
    assert.throws(() => new ServerLog([]), TypeError);
    assert.throws(() => new ServerLog({ filePath: suite.Values.DummyNumber }), TypeError);
    assert.throws(() => new ServerLog({ filePath: suite.Keys.Blank }), RangeError);
    for (const badMaxBytes of suite.InvalidMaxBytes) {
      assert.throws(() => new ServerLog({ maxBytes: badMaxBytes }), RangeError);
    }
    for (const badMaxBackups of suite.InvalidMaxBackups) {
      assert.throws(() => new ServerLog({ maxBackups: badMaxBackups }), RangeError);
    }
    assert.throws(() => new ServerLog({ mirrorToConsole: suite.Values.SimpleText }), TypeError);
    assert.throws(() => new ServerLog({ clock: suite.Values.SimpleText }), TypeError);
    assert.throws(() => new ServerLog({ secretsProvider: suite.Values.SimpleText }), TypeError);
    assert.throws(() => new ServerLog({ stdout: null }), TypeError);
    assert.throws(() => new ServerLog({ stdout: {} }), TypeError);
    assert.throws(() => new ServerLog({ stderr: null }), TypeError);
    assert.throws(() => new ServerLog({ stderr: {} }), TypeError);

    const streams = createMemoryStreams();
    const logger = new ServerLog({
      filePath: null,
      mirrorToConsole: false,
      stdout: streams.stdout,
      stderr: streams.stderr,
    });
    assert.throws(() => logger.write(suite.InvalidLogLevels[suite.Zero], suite.Scopes.Boot), RangeError);
    assert.throws(() => logger.write(LogLevel.Info, suite.Values.DummyNumber), TypeError);
    assert.throws(() => logger.write(LogLevel.Info, suite.Values.BadScope), RangeError);
    assert.throws(() => logger.write(LogLevel.Info, suite.Scopes.Boot, null), TypeError);
    assert.throws(() => logger.write(LogLevel.Info, suite.Scopes.Boot, suite.Values.DummyArray), TypeError);
    assert.throws(() => logger.write(LogLevel.Info, suite.Scopes.Boot, {}, null, suite.Values.SimpleText), TypeError);
  });
});

describe('ServerLog formatting and redaction', () => {
  it('formats single-line fields, handles circular/BigInt/Error stacks, and redacts secrets safely', (testContext) => {
    const suite = SERVER_LOG_SUITE;
    const tempDir = createTempDir(testContext);
    const logPath = path.join(tempDir, suite.NestedDirName, suite.LogFileName);
    const streams = createMemoryStreams();
    const circularObj = {};
    circularObj.self = circularObj;

    const logger = new ServerLog({
      filePath: logPath,
      clock: () => new Date(suite.FixedIso),
      secretsProvider: () => [
        suite.Values.EmptyText,
        null,
        undefined,
        suite.Values.DummyNumber,
        suite.Values.ShortPrefixSecret,
        suite.Values.LongSecret,
        suite.Values.QuoteBackslashSecret,
      ],
      stdout: streams.stdout,
      stderr: streams.stderr,
    });

    logger.info(suite.Scopes.Boot, {
      [suite.Keys.Port]: suite.Values.Port,
      [suite.Keys.Ok]: suite.Values.True,
      [suite.Keys.Empty]: suite.Values.EmptyText,
      [suite.Keys.Note]: suite.Values.QuotedInput,
      [suite.Keys.Missing]: undefined,
      [suite.Keys.Bucket]: null,
      [suite.Keys.Meta]: suite.Values.MetaObj,
      [suite.Keys.Circular]: circularObj,
      [suite.Keys.Big]: suite.Values.BigIntValue,
      [suite.Keys.SecretField]: `${suite.Values.SecretFieldPrefix}${suite.Values.QuoteBackslashSecret}${suite.Values.SecretFieldSuffix}`,
      [suite.Keys.Header]: suite.Values.BearerToken,
      [suite.Keys.ApiKey]: suite.Values.OpenRouterKey,
    });

    const boomError = new Error(`${suite.Values.MultilineError} ${suite.Values.LongSecret}`);
    boomError.stack = [
      `${suite.Values.StackPrefix}${suite.Values.QuoteBackslashSecret}`,
      suite.Values.StackFrameOne,
      `${suite.Values.StackFrameTwo} ${suite.Values.OpenRouterKey}`,
    ].join(ServerLog.Settings.Newline);

    logger.error(
      suite.Scopes.HttpError,
      { [suite.Keys.Bucket]: suite.Values.SimpleText },
      boomError,
      [suite.Values.BearerToken],
    );

    logger.warn(suite.Scopes.Sync, {}, suite.Values.StringError);

    assert.equal(streams.stdout.chunks.length, suite.One);
    assert.equal(streams.stderr.chunks.length, suite.Two);

    const diskContent = fs.readFileSync(logPath, suite.Encoding);
    assert.equal(diskContent.includes(suite.Values.QuoteBackslashSecret), false);
    assert.equal(diskContent.includes(suite.Values.LongSecret), false);
    assert.equal(diskContent.includes(suite.Values.BearerToken), false);
    assert.equal(diskContent.includes(suite.Values.OpenRouterKey), false);
    assert.equal(diskContent.includes(suite.Values.BearerRedacted), true);
    assert.equal(diskContent.includes(suite.Values.Redacted), true);

    const lines = diskContent.trimEnd().split(ServerLog.Settings.Newline);
    assert.equal(lines.length, suite.Five + suite.One);
    assert.match(lines[suite.Zero], suite.Values.BootLinePattern);
    assert.equal(lines[suite.Zero].includes(suite.Values.MissingFieldSnippet), false);
    assert.equal(lines[suite.Zero].includes(suite.Values.EmptyFieldSnippet), true);
    assert.equal(lines[suite.Zero].includes(suite.Values.BucketFieldSnippet), true);
    assert.equal(lines[suite.Zero].includes(suite.Values.MetaFieldSnippet), true);
    assert.equal(lines[suite.Zero].includes(`${suite.Keys.Big}=${suite.Values.BigIntText}`), true);
    assert.equal(lines[suite.Zero].includes(suite.Values.QuotedNoteSnippet), true);
    assert.equal(lines[suite.Zero].includes(suite.Values.RedactedSecretSnippet), true);

    assert.match(lines[suite.One], suite.Values.ErrorLinePattern);
    assert.equal(lines[suite.One].includes(suite.Values.MultilineErrorSnippet), true);
    assert.equal(lines[suite.Two], `${ServerLog.Settings.Indent}${suite.Values.StackPrefix}${suite.Values.Redacted}`);
    assert.equal(lines[suite.Three], `${ServerLog.Settings.Indent}${suite.Values.StackFrameOne}`);
    assert.equal(lines[suite.Five], `${suite.Values.WarnLinePrefix}${JSON.stringify(suite.Values.StringError)}`);
  });

  it('tolerates throwing or non-array secretsProvider without losing extraSecrets redaction', () => {
    const suite = SERVER_LOG_SUITE;
    const streams = createMemoryStreams();
    const throwingLogger = new ServerLog({
      filePath: null,
      clock: () => new Date(suite.FixedIso),
      secretsProvider: () => {
        throw new Error(suite.Values.ProviderThrowMessage);
      },
      stdout: streams.stdout,
      stderr: streams.stderr,
    });
    throwingLogger.info(
      suite.Scopes.Boot,
      { [suite.Keys.SecretField]: suite.Values.LongSecret },
      null,
      [suite.Values.LongSecret],
    );

    const nonArrayLogger = new ServerLog({
      filePath: null,
      clock: () => new Date(suite.FixedIso),
      secretsProvider: () => suite.Values.BadProviderValue,
      stdout: streams.stdout,
      stderr: streams.stderr,
    });
    nonArrayLogger.info(
      suite.Scopes.Boot,
      { [suite.Keys.ApiKey]: suite.Values.OpenRouterKey },
    );

    assert.equal(streams.stdout.chunks.length, suite.Two);
    assert.equal(streams.stdout.chunks[suite.Zero].includes(suite.Values.LongSecret), false);
    assert.equal(streams.stdout.chunks[suite.Zero].includes(suite.Values.Redacted), true);
    assert.equal(streams.stdout.chunks[suite.One].includes(suite.Values.OpenRouterKey), false);
    assert.equal(streams.stdout.chunks[suite.One].includes(suite.Values.Redacted), true);
  });

  it('redacts QuoteBackslashSecret inside nested objects and arrays without escaping bypass', (testContext) => {
    const suite = SERVER_LOG_SUITE;
    const tempDir = createTempDir(testContext);
    const logPath = path.join(tempDir, suite.LogFileName);
    const streams = createMemoryStreams();
    const logger = new ServerLog({
      filePath: logPath,
      clock: () => new Date(suite.FixedIso),
      secretsProvider: () => [suite.Values.QuoteBackslashSecret],
      stdout: streams.stdout,
      stderr: streams.stderr,
    });

    logger.info(suite.Scopes.Boot, {
      [suite.Keys.NestedPayload]: {
        [suite.Keys.Inner]: {
          [suite.Keys.Token]: suite.Values.QuoteBackslashSecret,
        },
      },
      [suite.Keys.SecretArray]: [suite.Values.QuoteBackslashSecret, suite.Values.SimpleText],
    });

    const diskContent = fs.readFileSync(logPath, suite.Encoding);
    assert.equal(streams.stdout.chunks.length, suite.One);
    const streamContent = streams.stdout.chunks[suite.Zero];
    for (const outputText of [diskContent, streamContent]) {
      assert.equal(outputText.includes(suite.Values.QuoteBackslashSecret), false);
      assert.equal(outputText.includes(suite.Values.EscapedQuoteBackslashSecret), false);
      assert.equal(outputText.includes(suite.Values.Redacted), true);
      assert.equal(outputText.includes(suite.Values.NestedRedactedSnippet), true);
      assert.equal(outputText.includes(suite.Values.ArrayRedactedSnippet), true);
    }
  });

  it('serializes null-prototype and throwing-toString objects safely without throwing', (testContext) => {
    const suite = SERVER_LOG_SUITE;
    const tempDir = createTempDir(testContext);
    const logPath = path.join(tempDir, suite.LogFileName);
    const streams = createMemoryStreams();
    const logger = new ServerLog({
      filePath: logPath,
      clock: () => new Date(suite.FixedIso),
      stdout: streams.stdout,
      stderr: streams.stderr,
    });

    const nullProtoError = Object.create(null);
    const nullProtoField = Object.create(null);
    nullProtoField[suite.Keys.Token] = suite.Values.NullProtoFieldValue;
    const circularNullProto = Object.create(null);
    circularNullProto[suite.Keys.Self] = circularNullProto;

    const throwingError = {
      /**
       * @returns {never}
       * @throws {Error}
       */
      toString() {
        throw new Error(suite.Values.ToStringThrowMessage);
      },
    };
    const circularThrowing = {
      /**
       * @returns {never}
       * @throws {Error}
       */
      toString() {
        throw new Error(suite.Values.ToStringThrowMessage);
      },
    };
    circularThrowing[suite.Keys.Self] = circularThrowing;

    assert.doesNotThrow(() => {
      logger.error(
        suite.Scopes.HttpError,
        {
          [suite.Keys.NullProto]: nullProtoField,
          [suite.Keys.CircularNullProto]: circularNullProto,
        },
        nullProtoError,
      );
      logger.error(
        suite.Scopes.HttpError,
        {
          [suite.Keys.CircularThrowing]: circularThrowing,
        },
        throwingError,
      );
    });

    assert.equal(streams.stderr.chunks.length, suite.Two);
    const diskContent = fs.readFileSync(logPath, suite.Encoding);
    const lines = diskContent.trimEnd().split(ServerLog.Settings.Newline);
    assert.equal(lines.length, suite.Two);
    assert.equal(lines[suite.Zero].includes(suite.Values.NullProtoSnippet), true);
    assert.equal(lines[suite.Zero].includes(suite.Values.CircularNullProtoUnstringifiableSnippet), true);
    assert.equal(lines[suite.Zero].includes(suite.Values.ErrorUnstringifiableSnippet), true);
    assert.equal(lines[suite.Zero].includes(ServerLog.Settings.UnstringifiableText), true);
    assert.equal(lines[suite.One].includes(suite.Values.CircularThrowingUnstringifiableSnippet), true);
    assert.equal(lines[suite.One].includes(suite.Values.ErrorUnstringifiableSnippet), true);
    assert.equal(lines[suite.One].includes(ServerLog.Settings.UnstringifiableText), true);
  });
});

describe('ServerLog rotation and non-fatal I/O', () => {
  it('rotates at maxBytes keeping at most maxBackups files with 0o600 permissions', (testContext) => {
    const suite = SERVER_LOG_SUITE;
    const tempDir = createTempDir(testContext);
    const logPath = path.join(tempDir, suite.LogFileName);
    const streams = createMemoryStreams();

    const logger = new ServerLog({
      filePath: logPath,
      maxBytes: suite.Values.SmallMaxBytes,
      maxBackups: suite.Two,
      mirrorToConsole: false,
      clock: () => new Date(suite.FixedIso),
      stdout: streams.stdout,
      stderr: streams.stderr,
    });

    for (let entryIndex = suite.Zero; entryIndex < suite.Five; entryIndex += suite.One) {
      logger.info(suite.Scopes.Boot, {
        [suite.Keys.Index]: entryIndex,
        [suite.Keys.Note]: suite.Values.EntryPayload,
      });
    }

    assert.equal(fs.existsSync(logPath), true);
    assert.equal(fs.existsSync(`${logPath}${suite.BackupOneSuffix}`), true);
    assert.equal(fs.existsSync(`${logPath}${suite.BackupTwoSuffix}`), true);
    assert.equal(fs.existsSync(`${logPath}${suite.BackupThreeSuffix}`), false);
    assert.equal(fs.statSync(logPath).mode & suite.Values.PermissionsMask, ServerLog.Settings.FileMode);

    const activeContent = fs.readFileSync(logPath, suite.Encoding);
    const backupOneContent = fs.readFileSync(`${logPath}${suite.BackupOneSuffix}`, suite.Encoding);
    const backupTwoContent = fs.readFileSync(`${logPath}${suite.BackupTwoSuffix}`, suite.Encoding);
    assert.equal(activeContent.includes(suite.Values.IndexFourSnippet), true);
    assert.equal(backupOneContent.includes(suite.Values.IndexThreeSnippet), true);
    assert.equal(backupTwoContent.includes(suite.Values.IndexTwoSnippet), true);
    assert.equal(activeContent.includes(suite.Values.IndexZeroSnippet), false);
    assert.equal(backupOneContent.includes(suite.Values.IndexZeroSnippet), false);
    assert.equal(backupTwoContent.includes(suite.Values.IndexZeroSnippet), false);

    const zeroBackupPath = path.join(tempDir, `${suite.Values.ZeroPrefix}${suite.LogFileName}`);
    const zeroBackupLogger = new ServerLog({
      filePath: zeroBackupPath,
      maxBytes: suite.Values.TinyMaxBytes,
      maxBackups: suite.Values.ZeroBackups,
      mirrorToConsole: false,
      clock: () => new Date(suite.FixedIso),
      stdout: streams.stdout,
      stderr: streams.stderr,
    });
    for (let entryIndex = suite.Zero; entryIndex < suite.Three; entryIndex += suite.One) {
      zeroBackupLogger.info(suite.Scopes.Boot, {
        [suite.Keys.Index]: entryIndex,
        [suite.Keys.Note]: suite.Values.EntryPayload,
      });
    }
    assert.equal(fs.existsSync(zeroBackupPath), true);
    assert.equal(fs.existsSync(`${zeroBackupPath}${suite.BackupOneSuffix}`), false);
    assert.equal(fs.readFileSync(zeroBackupPath, suite.Encoding).includes(suite.Values.IndexTwoSnippet), true);
  });

  it('rejects symlink log targets without modifying target and emits non-fatal stderr warning', (testContext) => {
    const suite = SERVER_LOG_SUITE;
    const tempDir = createTempDir(testContext);
    const targetPath = path.join(tempDir, suite.TargetFileName);
    const linkPath = path.join(tempDir, suite.LogFileName);
    fs.writeFileSync(targetPath, suite.Values.TargetSentinel, suite.Encoding);
    fs.symlinkSync(targetPath, linkPath);

    const streams = createMemoryStreams();
    const logger = new ServerLog({
      filePath: linkPath,
      clock: () => new Date(suite.FixedIso),
      stdout: streams.stdout,
      stderr: streams.stderr,
    });

    assert.doesNotThrow(() => {
      logger.info(suite.Scopes.Boot, { [suite.Keys.Note]: suite.Values.SimpleText });
    });
    assert.equal(fs.readFileSync(targetPath, suite.Encoding), suite.Values.TargetSentinel);
    assert.equal(streams.stderr.chunks.length, suite.One);
    assert.equal(streams.stderr.chunks[suite.Zero].startsWith(ServerLog.Settings.WriteFailurePrefix), true);
    assert.equal(streams.stdout.chunks.length, suite.One);
  });

  it('does not rename directory filePath on rotation and handles EISDIR plus broken streams non-fatally', (testContext) => {
    const suite = SERVER_LOG_SUITE;
    const tempDir = createTempDir(testContext);
    const dirLogPath = path.join(tempDir, suite.LogDirName);
    fs.mkdirSync(dirLogPath, { recursive: true });

    const streams = createMemoryStreams();
    const dirLogger = new ServerLog({
      filePath: dirLogPath,
      maxBytes: suite.One,
      maxBackups: suite.Two,
      clock: () => new Date(suite.FixedIso),
      stdout: streams.stdout,
      stderr: streams.stderr,
    });

    assert.doesNotThrow(() => {
      dirLogger.info(suite.Scopes.Boot, { [suite.Keys.Note]: suite.Values.SimpleText });
    });
    assert.equal(fs.statSync(dirLogPath).isDirectory(), true);
    assert.equal(fs.existsSync(`${dirLogPath}${suite.BackupOneSuffix}`), false);
    assert.equal(streams.stderr.chunks.length, suite.One);
    assert.equal(streams.stderr.chunks[suite.Zero].startsWith(ServerLog.Settings.WriteFailurePrefix), true);
    assert.equal(streams.stdout.chunks.length, suite.One);

    const brokenStream = {
      /**
       * @returns {never}
       * @throws {Error}
       */
      write() {
        throw new Error(suite.Values.WriteErrorText);
      },
    };
    const brokenLogger = new ServerLog({
      filePath: dirLogPath,
      clock: () => new Date(suite.FixedIso),
      stdout: brokenStream,
      stderr: brokenStream,
    });
    assert.doesNotThrow(() => {
      brokenLogger.info(suite.Scopes.Boot, { [suite.Keys.Note]: suite.Values.NonEmptyText });
      brokenLogger.error(suite.Scopes.Fatal, {}, new Error(suite.Values.StringError));
    });
  });

  it('mirrors to console without writing to disk when filePath is null', (testContext) => {
    const suite = SERVER_LOG_SUITE;
    const tempDir = createTempDir(testContext);
    const streams = createMemoryStreams();
    const logger = new ServerLog({
      filePath: null,
      clock: () => new Date(suite.FixedIso),
      stdout: streams.stdout,
      stderr: streams.stderr,
    });

    logger.info(suite.Scopes.Boot, { [suite.Keys.Port]: suite.Values.Port });
    logger.warn(suite.Scopes.Sync, { [suite.Keys.Bucket]: suite.Values.SimpleText });

    assert.equal(fs.readdirSync(tempDir).length, suite.Zero);
    assert.equal(streams.stdout.chunks.length, suite.One);
    assert.equal(streams.stderr.chunks.length, suite.One);
  });
});
