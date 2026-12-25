import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ZetaPlotImporter } from '../src/import/ZetaPlotImporter.mjs';

const Flag = Object.freeze({
  WithHistory: '--with-history',
  NoParse: '--no-parse',
  Solo: '--solo',
  AllPresent: '--all-present',
  DryRun: '--dry-run',
  Force: '--force',
  Sync: '--sync',
  Help: '--help',
  HelpShort: '-h',
  Model: '--model',
  Title: '--title',
  PlayerName: '--player-name',
  Db: '--db',
});

const Newline = '\n';
const ValueFlags = Object.freeze([Flag.Model, Flag.Title, Flag.PlayerName, Flag.Db]);
const HelpFlags = Object.freeze([Flag.Help, Flag.HelpShort]);
const KnownFlags = Object.freeze([
  Flag.WithHistory,
  Flag.NoParse,
  Flag.Solo,
  Flag.AllPresent,
  Flag.DryRun,
  Flag.Force,
  Flag.Sync,
  ...HelpFlags,
  ...ValueFlags,
]);

export class ZetaPlotCli {
  static Settings = Object.freeze({
    Flag,
    ValueFlags,
    HelpFlags,
    KnownFlags,
    FlagPrefix: '-',
    Newline,
    JsonIndent: 2,
    ArgvSliceStart: 2,
    ExitOkCode: 0,
    ExitErrorCode: 1,
    ErrorPrefix: 'Import failed: ',
    Usage: [
      `Usage: node scripts/import-zeta-plot.mjs <exportPath> [${Flag.WithHistory}] [${Flag.NoParse}] [${Flag.Solo}] [${Flag.AllPresent}]`,
      `  [${Flag.Model} <id>] [${Flag.Title} <name>] [${Flag.PlayerName} <name>] [${Flag.Db} <sqlitePath>]`,
      `  [${Flag.DryRun}] [${Flag.Force}] [${Flag.Sync}] [${Flag.Help}|${Flag.HelpShort}]${Newline}`,
    ].join(Newline),
    Messages: Object.freeze({
      ArgvMustBeArray: 'argv must be an array.',
      ArgvItemsMustBeStrings: 'All argv elements must be strings.',
      DuplicateFlagPrefix: 'Flag ',
      DuplicateFlagSuffix: ' was given more than once.',
      MissingFlagValuePrefix: 'Flag ',
      MissingFlagValueSuffix: ' requires a non-empty value.',
      UnknownFlagPrefix: 'Unknown CLI flag: ',
      ExtraPositionalPrefix: 'Unexpected extra positional argument: ',
      MissingExportPath: 'Missing required <exportPath> argument.',
    }),
  });

  /**
   * @param {readonly string[]} argv
   * @returns {Readonly<{exportPath: string | null, withHistory: boolean, noParse: boolean, solo: boolean, allPresent: boolean, model: string | null, title: string | null, playerName: string | null, dbPath: string | null, dryRun: boolean, force: boolean, sync: boolean, help: boolean}>}
   * @throws {TypeError | Error}
   */
  static parseCliArgs(argv) {
    const settings = ZetaPlotCli.Settings;
    const messages = settings.Messages;
    const flag = settings.Flag;

    if (!Array.isArray(argv)) {
      throw new TypeError(messages.ArgvMustBeArray);
    }
    for (const item of argv) {
      if (typeof item !== 'string') {
        throw new TypeError(messages.ArgvItemsMustBeStrings);
      }
    }

    let positionalPath = null;
    let withHistory = false;
    let noParse = false;
    let solo = false;
    let allPresent = false;
    let dryRun = false;
    let force = false;
    let sync = false;
    let help = false;
    let model = null;
    let title = null;
    let playerName = null;
    let dbPath = null;
    const seenFlags = new Set();

    for (let index = 0; index < argv.length; index += 1) {
      const arg = argv[index];
      if (settings.KnownFlags.includes(arg)) {
        const canonicalFlag = settings.HelpFlags.includes(arg) ? flag.Help : arg;
        if (seenFlags.has(canonicalFlag)) {
          throw new Error(`${messages.DuplicateFlagPrefix}${canonicalFlag}${messages.DuplicateFlagSuffix}`);
        }
        seenFlags.add(canonicalFlag);
      }

      if (settings.HelpFlags.includes(arg)) {
        help = true;
      } else if (arg === flag.WithHistory) {
        withHistory = true;
      } else if (arg === flag.NoParse) {
        noParse = true;
      } else if (arg === flag.Solo) {
        solo = true;
      } else if (arg === flag.AllPresent) {
        allPresent = true;
      } else if (arg === flag.DryRun) {
        dryRun = true;
      } else if (arg === flag.Force) {
        force = true;
      } else if (arg === flag.Sync) {
        sync = true;
      } else if (settings.ValueFlags.includes(arg)) {
        const nextValue = argv[index + 1];
        if (
          typeof nextValue !== 'string'
          || nextValue.trim().length === 0
          || settings.KnownFlags.includes(nextValue.trim())
        ) {
          throw new Error(`${messages.MissingFlagValuePrefix}${arg}${messages.MissingFlagValueSuffix}`);
        }
        index += 1;
        const trimmedValue = nextValue.trim();
        if (arg === flag.Model) {
          model = trimmedValue;
        } else if (arg === flag.Title) {
          title = trimmedValue;
        } else if (arg === flag.PlayerName) {
          playerName = trimmedValue;
        } else {
          dbPath = trimmedValue;
        }
      } else if (arg.startsWith(settings.FlagPrefix)) {
        throw new Error(`${messages.UnknownFlagPrefix}${arg}`);
      } else if (positionalPath === null) {
        positionalPath = arg;
      } else {
        throw new Error(`${messages.ExtraPositionalPrefix}${arg}`);
      }
    }

    if (!help && positionalPath === null) {
      throw new Error(messages.MissingExportPath);
    }

    return Object.freeze({
      exportPath: positionalPath,
      withHistory,
      noParse,
      solo,
      allPresent,
      model,
      title,
      playerName,
      dbPath,
      dryRun,
      force,
      sync,
      help,
    });
  }

  static {
    Object.freeze(this);
  }
}

const currentFilePath = path.resolve(fileURLToPath(import.meta.url));
if (process.argv[1] && path.resolve(process.argv[1]) === currentFilePath) {
  try {
    const cliOptions = ZetaPlotCli.parseCliArgs(process.argv.slice(ZetaPlotCli.Settings.ArgvSliceStart));
    if (cliOptions.help) {
      process.stdout.write(ZetaPlotCli.Settings.Usage);
      process.exit(ZetaPlotCli.Settings.ExitOkCode);
    }
    const result = await ZetaPlotImporter.run({
      exportPath: cliOptions.exportPath,
      dbPath: cliOptions.dbPath,
      title: cliOptions.title,
      playerName: cliOptions.playerName,
      withHistory: cliOptions.withHistory,
      noParse: cliOptions.noParse,
      solo: cliOptions.solo,
      allPresent: cliOptions.allPresent,
      model: cliOptions.model,
      dryRun: cliOptions.dryRun,
      force: cliOptions.force,
      sync: cliOptions.sync,
    });
    process.stdout.write(
      `${JSON.stringify(result, null, ZetaPlotCli.Settings.JsonIndent)}${ZetaPlotCli.Settings.Newline}`,
    );
  } catch (error) {
    process.stderr.write(`${ZetaPlotCli.Settings.ErrorPrefix}${error.message}${ZetaPlotCli.Settings.Newline}`);
    process.exit(ZetaPlotCli.Settings.ExitErrorCode);
  }
}
