import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { LogFileRotator } from '../src/logging/LogFileRotator.mjs';

const ROTATOR_SUITE = Object.freeze({
  TempPrefix: 'worlds-rotator-test-',
  NestedDirName: 'nested',
  DeepDirName: 'deep',
  LogFileName: 'app.jsonl',
  TargetFileName: 'target.txt',
  DirTargetName: 'dir-target',
  Encoding: 'utf8',
  BackupOneSuffix: '.1',
  BackupTwoSuffix: '.2',
  BackupThreeSuffix: '.3',
  PermissionMask: 0o777,
  Zero: 0,
  One: 1,
  Two: 2,
  DefaultMaxBytes: 100,
  SmallMaxBytes: 20,
  TinyMaxBytes: 15,
  EisdirCode: 'EISDIR',
  BlankText: '   ',
  NonStringNumber: 42,
  FirstChunk: 'first-line\n',
  SecondChunk: 'second-line\n',
  ThirdChunk: 'third-line\n',
  FourthChunk: 'fourth-line\n',
  TargetSentinel: 'do-not-modify\n',
  InvalidOptions: Object.freeze([null, undefined, 'bad', 123, []]),
  InvalidMaxBytes: Object.freeze([0, -1, 1.5, '100', Number.NaN]),
  InvalidMaxBackups: Object.freeze([-1, 1.5, '2', Number.NaN]),
  InvalidModes: Object.freeze([-1, 1.5, '600', Number.NaN]),
});

/**
 * @param {import('node:test').TestContext} testContext
 * @returns {string}
 */
function createTempDir(testContext) {
  const dirPath = fs.mkdtempSync(path.join(os.tmpdir(), ROTATOR_SUITE.TempPrefix));
  testContext.after(() => {
    fs.rmSync(dirPath, { recursive: true, force: true });
  });
  return dirPath;
}

describe('LogFileRotator.appendWithRotation', () => {
  it('validates arguments and throws TypeError or RangeError on bad inputs', (testContext) => {
    const suite = ROTATOR_SUITE;
    const tempDir = createTempDir(testContext);
    const validPath = path.join(tempDir, suite.LogFileName);

    for (const badOptions of suite.InvalidOptions) {
      assert.throws(() => LogFileRotator.appendWithRotation(badOptions), TypeError);
    }
    assert.throws(
      () => LogFileRotator.appendWithRotation({
        filePath: suite.NonStringNumber,
        content: suite.FirstChunk,
        maxBytes: suite.DefaultMaxBytes,
        maxBackups: suite.Two,
      }),
      TypeError,
    );
    assert.throws(
      () => LogFileRotator.appendWithRotation({
        filePath: suite.BlankText,
        content: suite.FirstChunk,
        maxBytes: suite.DefaultMaxBytes,
        maxBackups: suite.Two,
      }),
      RangeError,
    );
    assert.throws(
      () => LogFileRotator.appendWithRotation({
        filePath: validPath,
        content: suite.NonStringNumber,
        maxBytes: suite.DefaultMaxBytes,
        maxBackups: suite.Two,
      }),
      TypeError,
    );
    for (const badMaxBytes of suite.InvalidMaxBytes) {
      assert.throws(
        () => LogFileRotator.appendWithRotation({
          filePath: validPath,
          content: suite.FirstChunk,
          maxBytes: badMaxBytes,
          maxBackups: suite.Two,
        }),
        RangeError,
      );
    }
    for (const badMaxBackups of suite.InvalidMaxBackups) {
      assert.throws(
        () => LogFileRotator.appendWithRotation({
          filePath: validPath,
          content: suite.FirstChunk,
          maxBytes: suite.DefaultMaxBytes,
          maxBackups: badMaxBackups,
        }),
        RangeError,
      );
    }
    for (const badMode of suite.InvalidModes) {
      assert.throws(
        () => LogFileRotator.appendWithRotation({
          filePath: validPath,
          content: suite.FirstChunk,
          maxBytes: suite.DefaultMaxBytes,
          maxBackups: suite.Two,
          fileMode: badMode,
        }),
        RangeError,
      );
      assert.throws(
        () => LogFileRotator.appendWithRotation({
          filePath: validPath,
          content: suite.FirstChunk,
          maxBytes: suite.DefaultMaxBytes,
          maxBackups: suite.Two,
          dirMode: badMode,
        }),
        RangeError,
      );
    }
  });

  it('creates nested directories with 0o700, log files with 0o600, and appends exact bytes', (testContext) => {
    const suite = ROTATOR_SUITE;
    const tempDir = createTempDir(testContext);
    const parentDir = path.join(tempDir, suite.NestedDirName, suite.DeepDirName);
    const filePath = path.join(parentDir, suite.LogFileName);

    LogFileRotator.appendWithRotation({
      filePath,
      content: suite.FirstChunk,
      maxBytes: suite.DefaultMaxBytes,
      maxBackups: suite.Two,
    });
    LogFileRotator.appendWithRotation({
      filePath,
      content: suite.SecondChunk,
      maxBytes: suite.DefaultMaxBytes,
      maxBackups: suite.Two,
    });

    assert.equal(fs.statSync(parentDir).mode & suite.PermissionMask, LogFileRotator.Settings.DefaultDirMode);
    assert.equal(fs.statSync(filePath).mode & suite.PermissionMask, LogFileRotator.Settings.DefaultFileMode);
    assert.equal(fs.readFileSync(filePath, suite.Encoding), `${suite.FirstChunk}${suite.SecondChunk}`);
  });

  it('rotates at maxBytes keeping at most maxBackups files and truncates when maxBackups is zero', (testContext) => {
    const suite = ROTATOR_SUITE;
    const tempDir = createTempDir(testContext);
    const rotatingPath = path.join(tempDir, suite.LogFileName);
    const chunks = [suite.FirstChunk, suite.SecondChunk, suite.ThirdChunk, suite.FourthChunk];

    for (const chunkText of chunks) {
      LogFileRotator.appendWithRotation({
        filePath: rotatingPath,
        content: chunkText,
        maxBytes: suite.SmallMaxBytes,
        maxBackups: suite.Two,
      });
    }

    assert.equal(fs.existsSync(rotatingPath), true);
    assert.equal(fs.existsSync(`${rotatingPath}${suite.BackupOneSuffix}`), true);
    assert.equal(fs.existsSync(`${rotatingPath}${suite.BackupTwoSuffix}`), true);
    assert.equal(fs.existsSync(`${rotatingPath}${suite.BackupThreeSuffix}`), false);
    assert.equal(fs.readFileSync(rotatingPath, suite.Encoding), suite.FourthChunk);
    assert.equal(fs.readFileSync(`${rotatingPath}${suite.BackupOneSuffix}`, suite.Encoding), suite.ThirdChunk);
    assert.equal(fs.readFileSync(`${rotatingPath}${suite.BackupTwoSuffix}`, suite.Encoding), suite.SecondChunk);

    const zeroBackupPath = path.join(tempDir, suite.NestedDirName, suite.LogFileName);
    for (const chunkText of chunks) {
      LogFileRotator.appendWithRotation({
        filePath: zeroBackupPath,
        content: chunkText,
        maxBytes: suite.TinyMaxBytes,
        maxBackups: suite.Zero,
      });
    }

    assert.equal(fs.existsSync(zeroBackupPath), true);
    assert.equal(fs.existsSync(`${zeroBackupPath}${suite.BackupOneSuffix}`), false);
    assert.equal(fs.readFileSync(zeroBackupPath, suite.Encoding), suite.FourthChunk);
  });

  it('rejects symbolic link targets without modifying the target file', (testContext) => {
    const suite = ROTATOR_SUITE;
    const tempDir = createTempDir(testContext);
    const targetPath = path.join(tempDir, suite.TargetFileName);
    const linkPath = path.join(tempDir, suite.LogFileName);
    fs.writeFileSync(targetPath, suite.TargetSentinel, suite.Encoding);
    fs.symlinkSync(targetPath, linkPath);

    assert.throws(
      () => LogFileRotator.appendWithRotation({
        filePath: linkPath,
        content: suite.FirstChunk,
        maxBytes: suite.DefaultMaxBytes,
        maxBackups: suite.Two,
      }),
      new Error(LogFileRotator.Settings.SymlinkErrorMessage),
    );
    assert.equal(fs.readFileSync(targetPath, suite.Encoding), suite.TargetSentinel);
  });

  it('skips rotation when filePath is a directory and lets appendFileSync throw EISDIR', (testContext) => {
    const suite = ROTATOR_SUITE;
    const tempDir = createTempDir(testContext);
    const dirTargetPath = path.join(tempDir, suite.DirTargetName);
    fs.mkdirSync(dirTargetPath, { recursive: true });

    assert.throws(
      () => LogFileRotator.appendWithRotation({
        filePath: dirTargetPath,
        content: suite.FirstChunk,
        maxBytes: suite.One,
        maxBackups: suite.Two,
      }),
      (caughtError) => caughtError.code === suite.EisdirCode,
    );
    assert.equal(fs.statSync(dirTargetPath).isDirectory(), true);
    assert.equal(fs.existsSync(`${dirTargetPath}${suite.BackupOneSuffix}`), false);
  });
});
