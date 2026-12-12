import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WorldsConfig } from '../src/config.mjs';
import { R2CliSync } from '../src/sync/R2CliSync.mjs';
import { SyncStatus } from '../src/sync/SyncStatus.mjs';

const Command = Object.freeze({
  Status: 'status',
  Pull: 'pull',
  Push: 'push',
});

const Flag = Object.freeze({
  Json: '--json',
  Help: '--help',
  HelpShort: '-h',
});

const Newline = '\n';
const HelpFlags = Object.freeze([Flag.Help, Flag.HelpShort]);
const KnownFlags = Object.freeze([Flag.Json, ...HelpFlags]);
const ValidCommands = Object.freeze([Command.Status, Command.Pull, Command.Push]);

export class R2SyncCli {
  static Settings = Object.freeze({
    Command,
    Flag,
    HelpFlags,
    KnownFlags,
    ValidCommands,
    PullSuccessStatuses: Object.freeze([
      SyncStatus.InSync,
      SyncStatus.Pulled,
      SyncStatus.Ready,
      SyncStatus.Initialized,
      SyncStatus.Recovered,
      SyncStatus.ConflictBackedUp,
    ]),
    PushSuccessStatuses: Object.freeze([
      SyncStatus.Saved,
      SyncStatus.Unchanged,
    ]),
    FlagPrefix: '-',
    Newline,
    CommaSpace: ', ',
    JsonIndent: 2,
    ArgvMainIndex: 1,
    ArgvSliceStart: 2,
    Zero: 0,
    ExitOkCode: 0,
    ExitErrorCode: 1,
    ErrorPrefix: 'R2 sync failed: ',
    Usage: `Usage: node scripts/sync-r2.mjs <${Command.Status}|${Command.Pull}|${Command.Push}> [${Flag.Json}] [${Flag.Help}|${Flag.HelpShort}]${Newline}`,
    TypeNames: Object.freeze({
      Object: 'object',
      String: 'string',
      Function: 'function',
    }),
    Labels: Object.freeze({
      Yes: 'yes',
      No: 'no',
      None: 'none',
      Exists: 'exists',
      Missing: 'missing',
      ConfiguredPrefix: 'R2 configured: ',
      BucketPrefix: ' (bucket: ',
      PrefixSegment: ', prefix: ',
      ClosingParen: ')',
      DatabasePrefix: 'Database: ',
      ParenOpen: ' (',
      LocalSeqPrefix: 'Local change seq: ',
      LastSyncedSeqPrefix: 'Last synced seq: ',
      LastSyncedHeadPrefix: 'Last synced head: ',
      PendingHeadPrefix: 'Pending head: ',
      UnsavedChangesPrefix: 'Unsaved local changes: ',
      StatusPrefix: 'Status: ',
      HeadPrefix: 'Head: ',
      MessagePrefix: 'Message: ',
      WarningPrefix: 'Warning: ',
      ConflictBackupPrefix: 'Conflict backup: ',
      PrunedPrefix: 'Pruned snapshots: ',
      OfflineLine: 'Offline: R2 could not be reached.',
      ConflictPullHint: 'Next step: Run "node scripts/sync-r2.mjs pull" to reconcile before pushing.',
    }),
    Messages: Object.freeze({
      ArgvMustBeArray: 'argv must be an array.',
      ArgvItemsMustBeStrings: 'All argv elements must be strings.',
      OptionsMustBeObject: 'options must be a plain object.',
      StdoutInvalid: 'options.stdout must provide a write() function.',
      StderrInvalid: 'options.stderr must provide a write() function.',
      DuplicateFlagPrefix: 'Flag ',
      DuplicateFlagSuffix: ' was given more than once.',
      UnknownFlagPrefix: 'Unknown CLI flag: ',
      UnknownCommandPrefix: 'Unknown command: ',
      UnknownCommandMiddle: '. Expected one of: ',
      UnknownCommandSuffix: '.',
      ExtraPositionalPrefix: 'Unexpected extra positional argument: ',
      MissingCommand: `Missing required command (<${Command.Status}|${Command.Pull}|${Command.Push}>).`,
    }),
  });

  /**
   * @param {string} status
   * @returns {string}
   */
  static #formatStatusLine(status) {
    const labels = R2SyncCli.Settings.Labels;
    const statusLabel = SyncStatus.AllValues.includes(status) ? SyncStatus.label(status) : status;
    return `${labels.StatusPrefix}${statusLabel}${labels.ParenOpen}${status}${labels.ClosingParen}`;
  }

  /**
   * @param {{write: Function}} stream
   * @param {readonly string[]} lines
   * @returns {void}
   */
  static #writeLines(stream, lines) {
    const settings = R2SyncCli.Settings;
    stream.write(`${lines.join(settings.Newline)}${settings.Newline}`);
  }

  /**
   * @param {readonly string[]} argv
   * @returns {Readonly<{command: string | null, json: boolean, help: boolean}>}
   * @throws {TypeError | Error}
   */
  static parseCliArgs(argv) {
    const settings = R2SyncCli.Settings;
    const messages = settings.Messages;
    const flag = settings.Flag;

    if (!Array.isArray(argv)) {
      throw new TypeError(messages.ArgvMustBeArray);
    }
    for (const item of argv) {
      if (typeof item !== settings.TypeNames.String) {
        throw new TypeError(messages.ArgvItemsMustBeStrings);
      }
    }

    let command = null;
    let json = false;
    let help = false;
    const seenFlags = new Set();

    for (const arg of argv) {
      if (settings.KnownFlags.includes(arg)) {
        const canonicalFlag = settings.HelpFlags.includes(arg) ? flag.Help : arg;
        if (seenFlags.has(canonicalFlag)) {
          throw new Error(`${messages.DuplicateFlagPrefix}${canonicalFlag}${messages.DuplicateFlagSuffix}`);
        }
        seenFlags.add(canonicalFlag);
        if (settings.HelpFlags.includes(arg)) {
          help = true;
        } else if (arg === flag.Json) {
          json = true;
        }
      } else if (arg.startsWith(settings.FlagPrefix)) {
        throw new Error(`${messages.UnknownFlagPrefix}${arg}`);
      } else if (command === null) {
        if (!settings.ValidCommands.includes(arg)) {
          throw new Error(
            `${messages.UnknownCommandPrefix}${arg}${messages.UnknownCommandMiddle}${settings.ValidCommands.join(settings.CommaSpace)}${messages.UnknownCommandSuffix}`,
          );
        }
        command = arg;
      } else {
        throw new Error(`${messages.ExtraPositionalPrefix}${arg}`);
      }
    }

    if (!help && command === null) {
      throw new Error(messages.MissingCommand);
    }

    return Object.freeze({
      command,
      json,
      help,
    });
  }

  /**
   * @param {readonly string[]} argv
   * @param {{config?: object | null, syncService?: object | null, fetchImpl?: Function | null, stdout?: {write: Function}, stderr?: {write: Function}}} [options]
   * @returns {Promise<number>}
   * @throws {TypeError}
   */
  static async run(argv, options = {}) {
    const settings = R2SyncCli.Settings;
    const messages = settings.Messages;
    const labels = settings.Labels;

    if (options === null || typeof options !== settings.TypeNames.Object || Array.isArray(options)) {
      throw new TypeError(messages.OptionsMustBeObject);
    }
    const prototype = Object.getPrototypeOf(options);
    if (prototype !== Object.prototype && prototype !== null) {
      throw new TypeError(messages.OptionsMustBeObject);
    }

    const {
      config = null,
      syncService = null,
      fetchImpl = null,
      stdout = process.stdout,
      stderr = process.stderr,
    } = options;

    if (stdout === null || typeof stdout !== settings.TypeNames.Object || typeof stdout.write !== settings.TypeNames.Function) {
      throw new TypeError(messages.StdoutInvalid);
    }
    if (stderr === null || typeof stderr !== settings.TypeNames.Object || typeof stderr.write !== settings.TypeNames.Function) {
      throw new TypeError(messages.StderrInvalid);
    }

    try {
      const cliOptions = R2SyncCli.parseCliArgs(argv);
      if (cliOptions.help) {
        stdout.write(settings.Usage);
        return settings.ExitOkCode;
      }

      const resolvedConfig = config ?? WorldsConfig.load();
      if (cliOptions.command === settings.Command.Status) {
        const statusResult = R2CliSync.status({ config: resolvedConfig });
        if (cliOptions.json) {
          stdout.write(`${JSON.stringify(statusResult, null, settings.JsonIndent)}${settings.Newline}`);
          return settings.ExitOkCode;
        }
        const configuredDetail = statusResult.configured
          ? `${labels.Yes}${labels.BucketPrefix}${statusResult.bucket}${labels.PrefixSegment}${statusResult.prefix}${labels.ClosingParen}`
          : labels.No;
        R2SyncCli.#writeLines(stdout, [
          `${labels.ConfiguredPrefix}${configuredDetail}`,
          `${labels.DatabasePrefix}${statusResult.dbPath}${labels.ParenOpen}${statusResult.dbExists ? labels.Exists : labels.Missing}${labels.ClosingParen}`,
          `${labels.LocalSeqPrefix}${statusResult.localChangeSeq ?? labels.None}`,
          `${labels.LastSyncedSeqPrefix}${statusResult.lastSyncedSeq ?? labels.None}`,
          `${labels.LastSyncedHeadPrefix}${statusResult.lastSyncedHead ?? labels.None}`,
          `${labels.PendingHeadPrefix}${statusResult.pendingHead ?? labels.None}`,
          `${labels.UnsavedChangesPrefix}${statusResult.hasUnsavedChanges ? labels.Yes : labels.No}`,
        ]);
        return settings.ExitOkCode;
      }

      if (cliOptions.command === settings.Command.Pull) {
        const pullResult = await R2CliSync.pull({
          config: resolvedConfig,
          syncService,
          fetchImpl,
        });
        const isPullOk = !pullResult.offline && settings.PullSuccessStatuses.includes(pullResult.status);
        if (cliOptions.json) {
          stdout.write(`${JSON.stringify(pullResult, null, settings.JsonIndent)}${settings.Newline}`);
          return isPullOk ? settings.ExitOkCode : settings.ExitErrorCode;
        }
        const lines = [
          R2SyncCli.#formatStatusLine(pullResult.status),
          `${labels.HeadPrefix}${pullResult.head ?? labels.None}`,
        ];
        if (pullResult.conflictBackupPath !== null) {
          lines.push(`${labels.ConflictBackupPrefix}${pullResult.conflictBackupPath}`);
        }
        if (pullResult.warning !== null) {
          lines.push(`${labels.WarningPrefix}${pullResult.warning}`);
        }
        if (pullResult.offline) {
          lines.push(labels.OfflineLine);
        }
        R2SyncCli.#writeLines(stdout, lines);
        return isPullOk ? settings.ExitOkCode : settings.ExitErrorCode;
      }

      const pushResult = await R2CliSync.push({
        config: resolvedConfig,
        syncService,
        fetchImpl,
      });
      const isPushOk = settings.PushSuccessStatuses.includes(pushResult.status);
      if (cliOptions.json) {
        stdout.write(`${JSON.stringify(pushResult, null, settings.JsonIndent)}${settings.Newline}`);
        return isPushOk ? settings.ExitOkCode : settings.ExitErrorCode;
      }
      const lines = [
        R2SyncCli.#formatStatusLine(pushResult.status),
        `${labels.HeadPrefix}${pushResult.head ?? labels.None}`,
      ];
      if (pushResult.message !== null) {
        lines.push(`${labels.MessagePrefix}${pushResult.message}`);
      }
      if (pushResult.prunedCount > settings.Zero) {
        lines.push(`${labels.PrunedPrefix}${pushResult.prunedCount}`);
      }
      if (pushResult.warning !== null) {
        lines.push(`${labels.WarningPrefix}${pushResult.warning}`);
      }
      if (pushResult.conflict || pushResult.status === SyncStatus.Conflict) {
        lines.push(labels.ConflictPullHint);
      }
      R2SyncCli.#writeLines(stdout, lines);
      return isPushOk ? settings.ExitOkCode : settings.ExitErrorCode;
    } catch (error) {
      stderr.write(`${settings.ErrorPrefix}${error.message}${settings.Newline}`);
      return settings.ExitErrorCode;
    }
  }

  /**
   * @param {readonly string[]} [argv]
   * @returns {Promise<number>}
   * @throws {TypeError}
   */
  static async main(argv = process.argv.slice(R2SyncCli.Settings.ArgvSliceStart)) {
    const exitCode = await R2SyncCli.run(argv);
    process.exitCode = exitCode;
    return exitCode;
  }

  static {
    Object.freeze(this);
  }
}

const currentFilePath = path.resolve(fileURLToPath(import.meta.url));
if (
  process.argv[R2SyncCli.Settings.ArgvMainIndex]
  && path.resolve(process.argv[R2SyncCli.Settings.ArgvMainIndex]) === currentFilePath
) {
  const exitCode = await R2SyncCli.main(process.argv.slice(R2SyncCli.Settings.ArgvSliceStart));
  process.exit(exitCode);
}
