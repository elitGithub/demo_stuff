import fs from 'node:fs';
import path from 'node:path';
import { LogLevel } from './LogLevel.mjs';

export class ServerLog {
  static Settings = Object.freeze({
    DefaultMaxBytes: 5 * 1024 * 1024,
    DefaultMaxBackups: 2,
    FileMode: 0o600,
    DirMode: 0o700,
    Encoding: 'utf8',
    Zero: 0,
    One: 1,
    Space: ' ',
    Newline: '\n',
    Indent: '  ',
    Dot: '.',
    Equals: '=',
    OpenBracket: '[',
    CloseBracket: ']',
    NullText: 'null',
    UnstringifiableText: '[Unstringifiable]',
    ErrorFieldKey: 'error',
    RedactedToken: '[REDACTED]',
    BearerReplacement: 'Bearer [REDACTED]',
    BearerPattern: /\bBearer\s+[A-Za-z0-9._~+/=-]{8,}/gi,
    OpenRouterKeyPattern: /\bsk-or-[A-Za-z0-9_-]{8,}\b/g,
    QuoteNeededPattern: /[\s"=\\]/,
    LineSplitPattern: /\r?\n/,
    EnoentCode: 'ENOENT',
    SymlinkErrorMessage: 'Refusing to write log through a symbolic link.',
    WriteFailurePrefix: '[server.log] Failed to write log file: ',
    WriteMethodName: 'write',
    TypeNames: Object.freeze({
      String: 'string',
      Boolean: 'boolean',
      Function: 'function',
      Object: 'object',
    }),
    Messages: Object.freeze({
      OptionsNotObject: 'ServerLog options must be a plain object.',
      InvalidFilePath: 'ServerLog filePath must be null or a string.',
      EmptyFilePath: 'ServerLog filePath must not be empty.',
      InvalidMaxBytes: 'ServerLog maxBytes must be a positive safe integer.',
      InvalidMaxBackups: 'ServerLog maxBackups must be a non-negative safe integer.',
      InvalidMirrorToConsole: 'ServerLog mirrorToConsole must be a boolean.',
      InvalidClock: 'ServerLog clock must be a function.',
      InvalidSecretsProvider: 'ServerLog secretsProvider must be null or a function.',
      InvalidStdout: 'ServerLog stdout must provide write().',
      InvalidStderr: 'ServerLog stderr must provide write().',
      InvalidScope: 'ServerLog scope must be a string.',
      EmptyScope: 'ServerLog scope must not be empty.',
      InvalidFields: 'ServerLog fields must be a plain object.',
      InvalidExtraSecrets: 'ServerLog extraSecrets must be an array.',
    }),
  });

  #filePath;
  #maxBytes;
  #maxBackups;
  #mirrorToConsole;
  #clock;
  #secretsProvider;
  #stdout;
  #stderr;

  /**
   * @param {{filePath?: string | null, maxBytes?: number, maxBackups?: number, mirrorToConsole?: boolean, clock?: () => Date, secretsProvider?: (() => ReadonlyArray<string | null | undefined>) | null, stdout?: {write: (text: string) => unknown}, stderr?: {write: (text: string) => unknown}}} [options]
   * @throws {TypeError | RangeError}
   */
  constructor(options = {}) {
    if (options === null || typeof options !== ServerLog.Settings.TypeNames.Object || Array.isArray(options)) {
      throw new TypeError(ServerLog.Settings.Messages.OptionsNotObject);
    }

    const {
      filePath = null,
      maxBytes = ServerLog.Settings.DefaultMaxBytes,
      maxBackups = ServerLog.Settings.DefaultMaxBackups,
      mirrorToConsole = true,
      clock = () => new Date(),
      secretsProvider = null,
      stdout = process.stdout,
      stderr = process.stderr,
    } = options;

    if (filePath !== null) {
      if (typeof filePath !== ServerLog.Settings.TypeNames.String) {
        throw new TypeError(ServerLog.Settings.Messages.InvalidFilePath);
      }
      if (filePath.trim().length === ServerLog.Settings.Zero) {
        throw new RangeError(ServerLog.Settings.Messages.EmptyFilePath);
      }
    }
    if (!Number.isSafeInteger(maxBytes) || maxBytes <= ServerLog.Settings.Zero) {
      throw new RangeError(ServerLog.Settings.Messages.InvalidMaxBytes);
    }
    if (!Number.isSafeInteger(maxBackups) || maxBackups < ServerLog.Settings.Zero) {
      throw new RangeError(ServerLog.Settings.Messages.InvalidMaxBackups);
    }
    if (typeof mirrorToConsole !== ServerLog.Settings.TypeNames.Boolean) {
      throw new TypeError(ServerLog.Settings.Messages.InvalidMirrorToConsole);
    }
    if (typeof clock !== ServerLog.Settings.TypeNames.Function) {
      throw new TypeError(ServerLog.Settings.Messages.InvalidClock);
    }
    if (secretsProvider !== null && typeof secretsProvider !== ServerLog.Settings.TypeNames.Function) {
      throw new TypeError(ServerLog.Settings.Messages.InvalidSecretsProvider);
    }
    if (
      stdout === null ||
      typeof stdout !== ServerLog.Settings.TypeNames.Object ||
      typeof stdout[ServerLog.Settings.WriteMethodName] !== ServerLog.Settings.TypeNames.Function
    ) {
      throw new TypeError(ServerLog.Settings.Messages.InvalidStdout);
    }
    if (
      stderr === null ||
      typeof stderr !== ServerLog.Settings.TypeNames.Object ||
      typeof stderr[ServerLog.Settings.WriteMethodName] !== ServerLog.Settings.TypeNames.Function
    ) {
      throw new TypeError(ServerLog.Settings.Messages.InvalidStderr);
    }

    this.#filePath = filePath === null ? null : filePath.trim();
    this.#maxBytes = maxBytes;
    this.#maxBackups = maxBackups;
    this.#mirrorToConsole = mirrorToConsole;
    this.#clock = clock;
    this.#secretsProvider = secretsProvider;
    this.#stdout = stdout;
    this.#stderr = stderr;
  }

  /**
   * @param {string} scope
   * @param {Record<string, unknown>} [fields]
   * @param {unknown} [error]
   * @param {ReadonlyArray<unknown>} [extraSecrets]
   * @returns {void}
   * @throws {TypeError | RangeError}
   */
  info(scope, fields = {}, error = null, extraSecrets = []) {
    this.write(LogLevel.Info, scope, fields, error, extraSecrets);
  }

  /**
   * @param {string} scope
   * @param {Record<string, unknown>} [fields]
   * @param {unknown} [error]
   * @param {ReadonlyArray<unknown>} [extraSecrets]
   * @returns {void}
   * @throws {TypeError | RangeError}
   */
  warn(scope, fields = {}, error = null, extraSecrets = []) {
    this.write(LogLevel.Warn, scope, fields, error, extraSecrets);
  }

  /**
   * @param {string} scope
   * @param {Record<string, unknown>} [fields]
   * @param {unknown} [error]
   * @param {ReadonlyArray<unknown>} [extraSecrets]
   * @returns {void}
   * @throws {TypeError | RangeError}
   */
  error(scope, fields = {}, error = null, extraSecrets = []) {
    this.write(LogLevel.Error, scope, fields, error, extraSecrets);
  }

  /**
   * @param {string} level
   * @param {string} scope
   * @param {Record<string, unknown>} [fields]
   * @param {unknown} [error]
   * @param {ReadonlyArray<unknown>} [extraSecrets]
   * @returns {void}
   * @throws {TypeError | RangeError}
   */
  write(level, scope, fields = {}, error = null, extraSecrets = []) {
    const validatedLevel = LogLevel.label(level);
    if (typeof scope !== ServerLog.Settings.TypeNames.String) {
      throw new TypeError(ServerLog.Settings.Messages.InvalidScope);
    }
    if (scope.trim().length === ServerLog.Settings.Zero) {
      throw new RangeError(ServerLog.Settings.Messages.EmptyScope);
    }
    if (fields === null || typeof fields !== ServerLog.Settings.TypeNames.Object || Array.isArray(fields)) {
      throw new TypeError(ServerLog.Settings.Messages.InvalidFields);
    }
    if (!Array.isArray(extraSecrets)) {
      throw new TypeError(ServerLog.Settings.Messages.InvalidExtraSecrets);
    }

    const rawSecrets = [];
    if (this.#secretsProvider !== null) {
      try {
        const provided = this.#secretsProvider();
        if (Array.isArray(provided)) {
          rawSecrets.push(...provided);
        }
      } catch {
      }
    }
    rawSecrets.push(...extraSecrets);
    const secrets = [...new Set(
      rawSecrets.filter((secret) => {
        return typeof secret === ServerLog.Settings.TypeNames.String && secret.length > ServerLog.Settings.Zero;
      }),
    )].sort((firstSecret, secondSecret) => secondSecret.length - firstSecret.length);

    let timestamp;
    try {
      const nowValue = this.#clock();
      timestamp = nowValue !== null &&
        typeof nowValue === ServerLog.Settings.TypeNames.Object &&
        typeof nowValue.toISOString === ServerLog.Settings.TypeNames.Function
        ? nowValue.toISOString()
        : new Date().toISOString();
    } catch {
      timestamp = new Date().toISOString();
    }

    const headerParts = [
      timestamp,
      `${ServerLog.Settings.OpenBracket}${validatedLevel}${ServerLog.Settings.CloseBracket}`,
      `${ServerLog.Settings.OpenBracket}${scope}${ServerLog.Settings.CloseBracket}`,
    ];
    for (const [fieldKey, fieldValue] of Object.entries(fields)) {
      if (fieldValue === undefined) {
        continue;
      }
      headerParts.push(`${fieldKey}${ServerLog.Settings.Equals}${this.#formatValue(fieldValue, secrets)}`);
    }

    const stackLines = [];
    if (error !== null && error !== undefined) {
      const errorMessage = error instanceof Error ? this.#safeString(error.message) : this.#safeString(error);
      headerParts.push(
        `${ServerLog.Settings.ErrorFieldKey}${ServerLog.Settings.Equals}${this.#formatValue(errorMessage, secrets)}`,
      );
      if (
        error instanceof Error &&
        typeof error.stack === ServerLog.Settings.TypeNames.String &&
        error.stack.length > ServerLog.Settings.Zero
      ) {
        for (const stackLine of error.stack.split(ServerLog.Settings.LineSplitPattern)) {
          stackLines.push(`${ServerLog.Settings.Indent}${this.#redactText(stackLine, secrets)}`);
        }
      }
    }

    const bodyLines = [headerParts.join(ServerLog.Settings.Space), ...stackLines];
    const entry = `${this.#redactText(bodyLines.join(ServerLog.Settings.Newline), secrets)}${ServerLog.Settings.Newline}`;

    if (this.#filePath !== null) {
      try {
        fs.mkdirSync(path.dirname(this.#filePath), {
          recursive: true,
          mode: ServerLog.Settings.DirMode,
        });
        let existingStats = null;
        try {
          existingStats = fs.lstatSync(this.#filePath);
        } catch (statError) {
          if (statError?.code !== ServerLog.Settings.EnoentCode) {
            throw statError;
          }
        }
        if (existingStats !== null && existingStats.isSymbolicLink()) {
          throw new Error(ServerLog.Settings.SymlinkErrorMessage);
        }
        const entryBytes = Buffer.byteLength(entry, ServerLog.Settings.Encoding);
        if (
          existingStats !== null &&
          existingStats.isFile() &&
          existingStats.size > ServerLog.Settings.Zero &&
          existingStats.size + entryBytes > this.#maxBytes
        ) {
          if (this.#maxBackups === ServerLog.Settings.Zero) {
            fs.rmSync(this.#filePath, { force: true });
          } else {
            fs.rmSync(`${this.#filePath}${ServerLog.Settings.Dot}${this.#maxBackups}`, { force: true });
            for (
              let backupIndex = this.#maxBackups - ServerLog.Settings.One;
              backupIndex >= ServerLog.Settings.One;
              backupIndex -= ServerLog.Settings.One
            ) {
              const sourceBackup = `${this.#filePath}${ServerLog.Settings.Dot}${backupIndex}`;
              if (fs.existsSync(sourceBackup)) {
                const targetBackup = `${this.#filePath}${ServerLog.Settings.Dot}${backupIndex + ServerLog.Settings.One}`;
                fs.renameSync(sourceBackup, targetBackup);
              }
            }
            fs.renameSync(this.#filePath, `${this.#filePath}${ServerLog.Settings.Dot}${ServerLog.Settings.One}`);
          }
        }
        fs.appendFileSync(this.#filePath, entry, {
          encoding: ServerLog.Settings.Encoding,
          mode: ServerLog.Settings.FileMode,
        });
      } catch (writeError) {
        const rawWriteMessage = writeError instanceof Error ? this.#safeString(writeError.message) : this.#safeString(writeError);
        const safeWriteMessage = this.#redactText(rawWriteMessage, secrets);
        try {
          this.#stderr.write(`${ServerLog.Settings.WriteFailurePrefix}${safeWriteMessage}${ServerLog.Settings.Newline}`);
        } catch {
        }
      }
    }

    if (this.#mirrorToConsole) {
      try {
        const targetStream = validatedLevel === LogLevel.Info ? this.#stdout : this.#stderr;
        targetStream.write(entry);
      } catch {
      }
    }
  }

  /**
   * @param {string} text
   * @param {ReadonlyArray<string>} secrets
   * @returns {string}
   */
  #redactText(text, secrets) {
    let safeText = text;
    for (const secretValue of secrets) {
      safeText = safeText.replaceAll(secretValue, ServerLog.Settings.RedactedToken);
    }
    safeText = safeText.replace(ServerLog.Settings.BearerPattern, ServerLog.Settings.BearerReplacement);
    safeText = safeText.replace(ServerLog.Settings.OpenRouterKeyPattern, ServerLog.Settings.RedactedToken);
    return safeText;
  }

  /**
   * @param {unknown} value
   * @param {ReadonlyArray<string>} secrets
   * @returns {string}
   */
  #formatValue(value, secrets) {
    if (value === null) {
      return ServerLog.Settings.NullText;
    }
    if (typeof value === ServerLog.Settings.TypeNames.String) {
      const redactedText = this.#redactText(value, secrets);
      return redactedText.length === ServerLog.Settings.Zero || ServerLog.Settings.QuoteNeededPattern.test(redactedText)
        ? JSON.stringify(redactedText)
        : redactedText;
    }
    try {
      const serialized = JSON.stringify(value, (entryKey, entryValue) => {
        if (typeof entryValue === ServerLog.Settings.TypeNames.String) {
          return this.#redactText(entryValue, secrets);
        }
        return entryValue;
      });
      if (serialized !== undefined) {
        return this.#redactText(serialized, secrets);
      }
    } catch {
    }
    const fallbackText = this.#redactText(this.#safeString(value), secrets);
    return fallbackText.length === ServerLog.Settings.Zero || ServerLog.Settings.QuoteNeededPattern.test(fallbackText)
      ? JSON.stringify(fallbackText)
      : fallbackText;
  }

  /**
   * @param {unknown} value
   * @returns {string}
   */
  #safeString(value) {
    try {
      return String(value);
    } catch {
      return ServerLog.Settings.UnstringifiableText;
    }
  }
}
