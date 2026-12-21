#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WorldsConfig } from '../src/config.mjs';
import { ReplyLogReader } from '../src/openrouter/ReplyLogReader.mjs';

const CliSettings = Object.freeze({
  ArgvMainIndex: 1,
  ArgvSliceStart: 2,
  Zero: 0,
  ExitOkCode: 0,
  ExitErrorCode: 1,
  JsonIndent: 2,
  Newline: '\n',
  Indent: '  ',
  PipeSeparator: ' | ',
  ErrorPrefix: 'Failed to read reply logs: ',
  InvalidDirPrefix: 'Reply log directory does not exist or is not a directory: ',
  NoMatchPrefix: 'No campaign matched "',
  NoMatchSuffix: '".',
  AmbiguousPrefix: 'Ambiguous campaign "',
  AmbiguousSuffix: '". Matching candidates:',
});

/**
 * @param {readonly string[]} argv
 * @returns {void}
 * @throws {Error}
 */
function runCli(argv) {
  const parsed = ReplyLogReader.parseArgs(argv);
  if (parsed.help) {
    process.stdout.write(ReplyLogReader.Settings.UsageText);
    process.exit(CliSettings.ExitOkCode);
  }

  const logDir = parsed.dir !== null
    ? path.resolve(parsed.dir)
    : WorldsConfig.load().replyLogDir;

  if (parsed.dir !== null) {
    let dirStats = null;
    try {
      dirStats = fs.lstatSync(logDir);
    } catch {
      dirStats = null;
    }
    if (dirStats === null || dirStats.isSymbolicLink() || !dirStats.isDirectory()) {
      process.stderr.write(`${CliSettings.InvalidDirPrefix}${logDir}${CliSettings.Newline}`);
      process.exit(CliSettings.ExitErrorCode);
    }
  }

  const reader = new ReplyLogReader({ logDir });

  if (parsed.campaign === null) {
    const listResult = reader.listCampaigns({ includeBackups: parsed.includeBackups });
    if (parsed.json) {
      process.stdout.write(
        `${JSON.stringify(listResult, null, CliSettings.JsonIndent)}${CliSettings.Newline}`,
      );
      return;
    }
    const output = ReplyLogReader.formatCampaignList(listResult, { markdown: parsed.markdown });
    process.stdout.write(`${output}${CliSettings.Newline}`);
    return;
  }

  const resolved = reader.resolveCampaign(parsed.campaign, { includeBackups: parsed.includeBackups });
  if (resolved.match === null) {
    if (resolved.candidates.length === CliSettings.Zero) {
      process.stderr.write(
        `${CliSettings.NoMatchPrefix}${parsed.campaign}${CliSettings.NoMatchSuffix}${CliSettings.Newline}`,
      );
      process.exit(CliSettings.ExitErrorCode);
    }
    process.stderr.write(
      `${CliSettings.AmbiguousPrefix}${parsed.campaign}${CliSettings.AmbiguousSuffix}${CliSettings.Newline}`,
    );
    for (const candidate of resolved.candidates) {
      const titleText = candidate.title ?? ReplyLogReader.Settings.UntitledLabel;
      const idText = candidate.campaignId ?? ReplyLogReader.Settings.GeneralKey;
      process.stderr.write(
        `${CliSettings.Indent}${candidate.shortId}${CliSettings.PipeSeparator}${titleText}${CliSettings.PipeSeparator}${idText}${CliSettings.Newline}`,
      );
    }
    process.exit(CliSettings.ExitErrorCode);
  }

  const timeline = reader.queryCampaign(resolved.match.campaignId, {
    turn: parsed.turn,
    last: parsed.last,
    stages: parsed.stages,
    actions: parsed.actions,
    character: parsed.character,
    errorsOnly: parsed.errorsOnly,
    includeBackups: parsed.includeBackups,
  });

  if (parsed.json) {
    process.stdout.write(
      `${JSON.stringify(timeline, null, CliSettings.JsonIndent)}${CliSettings.Newline}`,
    );
    return;
  }
  const output = ReplyLogReader.formatTimeline(timeline, {
    markdown: parsed.markdown,
    includeRaw: parsed.raw,
    includePrompts: parsed.prompts,
    includeThinking: parsed.thinking,
  });
  process.stdout.write(`${output}${CliSettings.Newline}`);
}

const currentFilePath = path.resolve(fileURLToPath(import.meta.url));
if (
  process.argv[CliSettings.ArgvMainIndex]
  && path.resolve(process.argv[CliSettings.ArgvMainIndex]) === currentFilePath
) {
  try {
    runCli(process.argv.slice(CliSettings.ArgvSliceStart));
  } catch (error) {
    process.stderr.write(`${CliSettings.ErrorPrefix}${error.message}${CliSettings.Newline}`);
    process.exit(CliSettings.ExitErrorCode);
  }
}
