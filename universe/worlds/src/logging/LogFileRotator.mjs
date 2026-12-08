import fs from 'node:fs';
import path from 'node:path';

export class LogFileRotator {
  static Settings = Object.freeze({
    DefaultFileMode: 0o600,
    DefaultDirMode: 0o700,
    Encoding: 'utf8',
    Dot: '.',
    Zero: 0,
    One: 1,
    EnoentCode: 'ENOENT',
    SymlinkErrorMessage: 'Refusing to write log through a symbolic link.',
    TypeNames: Object.freeze({
      Object: 'object',
      String: 'string',
    }),
    Messages: Object.freeze({
      OptionsNotObject: 'LogFileRotator options must be a plain object.',
      InvalidFilePath: 'LogFileRotator filePath must be a string.',
      EmptyFilePath: 'LogFileRotator filePath must not be empty.',
      InvalidContent: 'LogFileRotator content must be a string.',
      InvalidMaxBytes: 'LogFileRotator maxBytes must be a positive safe integer.',
      InvalidMaxBackups: 'LogFileRotator maxBackups must be a non-negative safe integer.',
      InvalidFileMode: 'LogFileRotator fileMode must be a non-negative safe integer.',
      InvalidDirMode: 'LogFileRotator dirMode must be a non-negative safe integer.',
    }),
  });

  /**
   * @param {{filePath: string, content: string, maxBytes: number, maxBackups: number, fileMode?: number, dirMode?: number}} options
   * @returns {void}
   * @throws {TypeError | RangeError | Error}
   */
  static appendWithRotation(options) {
    if (options === null || typeof options !== LogFileRotator.Settings.TypeNames.Object || Array.isArray(options)) {
      throw new TypeError(LogFileRotator.Settings.Messages.OptionsNotObject);
    }

    const {
      filePath,
      content,
      maxBytes,
      maxBackups,
      fileMode = LogFileRotator.Settings.DefaultFileMode,
      dirMode = LogFileRotator.Settings.DefaultDirMode,
    } = options;

    if (typeof filePath !== LogFileRotator.Settings.TypeNames.String) {
      throw new TypeError(LogFileRotator.Settings.Messages.InvalidFilePath);
    }
    if (filePath.trim().length === LogFileRotator.Settings.Zero) {
      throw new RangeError(LogFileRotator.Settings.Messages.EmptyFilePath);
    }
    if (typeof content !== LogFileRotator.Settings.TypeNames.String) {
      throw new TypeError(LogFileRotator.Settings.Messages.InvalidContent);
    }
    if (!Number.isSafeInteger(maxBytes) || maxBytes <= LogFileRotator.Settings.Zero) {
      throw new RangeError(LogFileRotator.Settings.Messages.InvalidMaxBytes);
    }
    if (!Number.isSafeInteger(maxBackups) || maxBackups < LogFileRotator.Settings.Zero) {
      throw new RangeError(LogFileRotator.Settings.Messages.InvalidMaxBackups);
    }
    if (!Number.isSafeInteger(fileMode) || fileMode < LogFileRotator.Settings.Zero) {
      throw new RangeError(LogFileRotator.Settings.Messages.InvalidFileMode);
    }
    if (!Number.isSafeInteger(dirMode) || dirMode < LogFileRotator.Settings.Zero) {
      throw new RangeError(LogFileRotator.Settings.Messages.InvalidDirMode);
    }

    const resolvedPath = filePath.trim();
    fs.mkdirSync(path.dirname(resolvedPath), {
      recursive: true,
      mode: dirMode,
    });

    let existingStats = null;
    try {
      existingStats = fs.lstatSync(resolvedPath);
    } catch (statError) {
      if (statError?.code !== LogFileRotator.Settings.EnoentCode) {
        throw statError;
      }
    }
    if (existingStats !== null && existingStats.isSymbolicLink()) {
      throw new Error(LogFileRotator.Settings.SymlinkErrorMessage);
    }

    const contentBytes = Buffer.byteLength(content, LogFileRotator.Settings.Encoding);
    if (
      existingStats !== null &&
      existingStats.isFile() &&
      existingStats.size > LogFileRotator.Settings.Zero &&
      existingStats.size + contentBytes > maxBytes
    ) {
      if (maxBackups === LogFileRotator.Settings.Zero) {
        fs.rmSync(resolvedPath, { force: true });
      } else {
        fs.rmSync(`${resolvedPath}${LogFileRotator.Settings.Dot}${maxBackups}`, { force: true });
        for (
          let backupIndex = maxBackups - LogFileRotator.Settings.One;
          backupIndex >= LogFileRotator.Settings.One;
          backupIndex -= LogFileRotator.Settings.One
        ) {
          const sourceBackup = `${resolvedPath}${LogFileRotator.Settings.Dot}${backupIndex}`;
          if (fs.existsSync(sourceBackup)) {
            const targetBackup = `${resolvedPath}${LogFileRotator.Settings.Dot}${backupIndex + LogFileRotator.Settings.One}`;
            fs.renameSync(sourceBackup, targetBackup);
          }
        }
        fs.renameSync(resolvedPath, `${resolvedPath}${LogFileRotator.Settings.Dot}${LogFileRotator.Settings.One}`);
      }
    }

    fs.appendFileSync(resolvedPath, content, {
      encoding: LogFileRotator.Settings.Encoding,
      mode: fileMode,
    });
  }

  static {
    Object.freeze(this);
  }
}
