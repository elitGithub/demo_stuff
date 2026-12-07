import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export class LedgerCheckHook {
  static Settings = Object.freeze({
    Event: Object.freeze({
      SessionStart: 'SessionStart',
      Stop: 'Stop',
    }),
    Termination: Object.freeze({
      NoToolCall: 'NO_TOOL_CALL',
    }),
    Decision: Object.freeze({
      Continue: 'continue',
    }),
    Git: Object.freeze({
      Binary: 'git',
      DirFlag: '-C',
      Log: 'log',
      LimitFlag: '-n',
      LimitOne: '1',
      HashFormat: '--format=%H',
      RevList: 'rev-list',
      CountFlag: '--count',
      HeadSuffix: '..HEAD',
      Separator: '--',
      Status: 'status',
      PorcelainFlag: '--porcelain',
      TimeoutMs: 5000,
      Stdio: Object.freeze(['ignore', 'pipe', 'ignore']),
      DecimalRadix: 10,
    }),
    Paths: Object.freeze({
      Empty: '',
      DocsDir: 'docs',
      ParentDir: '..',
      Slash: '/',
      Newline: '\n',
      RenameArrow: ' -> ',
      Quote: '"',
      PorcelainPrefixLength: 3,
      MaxDepth: 4,
      StartDepth: 0,
      NextDepthStep: 1,
      Zero: 0,
      One: 1,
      Encoding: 'utf8',
    }),
    LedgerPattern: /LEDGER.*\.md$/i,
    IgnoredDirs: Object.freeze([
      '.git',
      '.agents',
      '.idea',
      'node_modules',
      'vendor',
      'dist',
      'local',
      'deploy',
    ]),
    SessionCodeDirs: Object.freeze(['src', 'public', 'scripts', 'app', 'routes', 'tests']),
    StopCodeDirs: Object.freeze(['src', 'public', 'scripts', 'app', 'routes']),
    Messages: Object.freeze({
      EmptyJson: '{}',
      CommaSpace: ', ',
      SessionPrefix: 'Ledger sync notice: ',
      SessionSuffix: '. Ground against git log and keep specs, plans, and ledgers updated.',
      CommitSingular: ' commit behind)',
      CommitPlural: ' commits behind)',
      OpenParen: ' (',
      StopPrefix: 'Code files changed under ',
      StopSuffix: ' without updating any ledger, spec, or plan under docs/. Check whether a ledger or SDD doc needs updating before handing off, or confirm no ledger update applies to this intermediate step.',
    }),
  });

  /**
   * @param {string} repoRoot
   * @param {Array<string>} args
   * @returns {string}
   * @throws {Error}
   */
  static runGit(repoRoot, args) {
    const git = LedgerCheckHook.Settings.Git;
    return execFileSync(git.Binary, [git.DirFlag, repoRoot, ...args], {
      encoding: LedgerCheckHook.Settings.Paths.Encoding,
      timeout: git.TimeoutMs,
      stdio: git.Stdio,
    });
  }

  /**
   * @param {string} repoRoot
   * @returns {Map<string, Array<string>>}
   * @throws {Error}
   */
  static findLedgerDemos(repoRoot) {
    const ledgerDemos = new Map();
    const paths = LedgerCheckHook.Settings.Paths;
    LedgerCheckHook.#scanDirectory(repoRoot, repoRoot, paths.StartDepth, ledgerDemos);
    return ledgerDemos;
  }

  /**
   * @param {string} repoRoot
   * @param {string} currentDir
   * @param {number} depth
   * @param {Map<string, Array<string>>} ledgerDemos
   * @returns {void}
   * @throws {Error}
   */
  static #scanDirectory(repoRoot, currentDir, depth, ledgerDemos) {
    const settings = LedgerCheckHook.Settings;
    if (depth > settings.Paths.MaxDepth) {
      return;
    }
    const entries = fs.readdirSync(currentDir, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isDirectory()) {
        continue;
      }
      if (settings.IgnoredDirs.includes(entry.name)) {
        continue;
      }
      const childPath = path.join(currentDir, entry.name);
      if (entry.name === settings.Paths.DocsDir) {
        const docEntries = fs.readdirSync(childPath, { withFileTypes: true });
        const matchedLedgers = docEntries
          .filter((docEntry) => docEntry.isFile() && settings.LedgerPattern.test(docEntry.name))
          .map((docEntry) => path.relative(repoRoot, path.join(childPath, docEntry.name)).replaceAll(path.sep, settings.Paths.Slash))
          .sort();
        if (matchedLedgers.length > settings.Paths.Zero) {
          const demoRel = path.relative(repoRoot, currentDir).replaceAll(path.sep, settings.Paths.Slash);
          ledgerDemos.set(demoRel, matchedLedgers);
        }
        continue;
      }
      LedgerCheckHook.#scanDirectory(repoRoot, childPath, depth + settings.Paths.NextDepthStep, ledgerDemos);
    }
  }

  /**
   * @param {object} payload
   * @param {string} repoRoot
   * @returns {object}
   * @throws {Error}
   */
  static evaluate(payload, repoRoot) {
    const settings = LedgerCheckHook.Settings;
    const eventName = payload?.hookEventName;
    if (eventName !== settings.Event.SessionStart && eventName !== settings.Event.Stop) {
      return {};
    }

    const ledgerDemos = LedgerCheckHook.findLedgerDemos(repoRoot);
    if (ledgerDemos.size === settings.Paths.Zero) {
      return {};
    }

    if (eventName === settings.Event.SessionStart) {
      const staleItems = [];
      for (const [demoRel, ledgerPaths] of ledgerDemos.entries()) {
        const existingCodeDirs = settings.SessionCodeDirs
          .map((dirName) => (demoRel.length > settings.Paths.Zero ? `${demoRel}${settings.Paths.Slash}${dirName}` : dirName))
          .filter((relPath) => fs.existsSync(path.join(repoRoot, relPath)));
        if (existingCodeDirs.length === settings.Paths.Zero) {
          continue;
        }
        for (const ledgerPath of ledgerPaths) {
          const lastHash = LedgerCheckHook.runGit(repoRoot, [
            settings.Git.Log,
            settings.Git.LimitFlag,
            settings.Git.LimitOne,
            settings.Git.HashFormat,
            settings.Git.Separator,
            ledgerPath,
          ]).trim();
          if (lastHash.length === settings.Paths.Zero) {
            continue;
          }
          const rawCount = LedgerCheckHook.runGit(repoRoot, [
            settings.Git.RevList,
            settings.Git.CountFlag,
            `${lastHash}${settings.Git.HeadSuffix}`,
            settings.Git.Separator,
            ...existingCodeDirs,
          ]).trim();
          const commitCount = Number.parseInt(rawCount, settings.Git.DecimalRadix);
          if (Number.isInteger(commitCount) && commitCount > settings.Paths.Zero) {
            const suffix = commitCount === settings.Paths.One
              ? settings.Messages.CommitSingular
              : settings.Messages.CommitPlural;
            staleItems.push(`${ledgerPath}${settings.Messages.OpenParen}${commitCount}${suffix}`);
          }
        }
      }
      if (staleItems.length === settings.Paths.Zero) {
        return {};
      }
      return {
        injectSteps: [
          {
            systemMessage: {
              systemMessage: `${settings.Messages.SessionPrefix}${staleItems.join(settings.Messages.CommaSpace)}${settings.Messages.SessionSuffix}`,
            },
          },
        ],
      };
    }

    if (
      payload.terminationReason !== settings.Termination.NoToolCall
      || payload.fullyIdle !== true
      || payload.continuationActive === true
    ) {
      return {};
    }

    const rawStatus = LedgerCheckHook.runGit(repoRoot, [
      settings.Git.Status,
      settings.Git.PorcelainFlag,
    ]);
    const dirtyPaths = rawStatus
      .split(settings.Paths.Newline)
      .filter((line) => line.length > settings.Paths.PorcelainPrefixLength)
      .map((line) => {
        const rawPath = line.slice(settings.Paths.PorcelainPrefixLength).trim();
        const arrowIndex = rawPath.indexOf(settings.Paths.RenameArrow);
        const resolved = arrowIndex >= settings.Paths.Zero
          ? rawPath.slice(arrowIndex + settings.Paths.RenameArrow.length)
          : rawPath;
        if (resolved.startsWith(settings.Paths.Quote) && resolved.endsWith(settings.Paths.Quote)) {
          return resolved.slice(settings.Paths.One, -settings.Paths.One);
        }
        return resolved;
      });

    if (dirtyPaths.length === settings.Paths.Zero) {
      return {};
    }

    const demosMissingDocs = [];
    for (const demoRel of ledgerDemos.keys()) {
      const prefix = demoRel.length > settings.Paths.Zero ? `${demoRel}${settings.Paths.Slash}` : settings.Paths.Empty;
      const codePrefixes = settings.StopCodeDirs.map((dirName) => `${prefix}${dirName}${settings.Paths.Slash}`);
      const docsPrefix = `${prefix}${settings.Paths.DocsDir}${settings.Paths.Slash}`;
      const hasDirtyCode = dirtyPaths.some((dirtyPath) => codePrefixes.some((codePrefix) => dirtyPath.startsWith(codePrefix)));
      const hasDirtyDocs = dirtyPaths.some((dirtyPath) => dirtyPath.startsWith(docsPrefix));
      if (hasDirtyCode && !hasDirtyDocs) {
        demosMissingDocs.push(demoRel);
      }
    }

    if (demosMissingDocs.length === settings.Paths.Zero) {
      return {};
    }

    return {
      decision: settings.Decision.Continue,
      reason: `${settings.Messages.StopPrefix}${demosMissingDocs.join(settings.Messages.CommaSpace)}${settings.Messages.StopSuffix}`,
    };
  }

  /**
   * @returns {Promise<void>}
   * @throws {Error}
   */
  static async main() {
    const chunks = [];
    for await (const chunk of process.stdin) {
      chunks.push(chunk);
    }
    const rawInput = Buffer.concat(chunks).toString(LedgerCheckHook.Settings.Paths.Encoding).trim();
    if (rawInput.length === LedgerCheckHook.Settings.Paths.Zero) {
      process.stdout.write(LedgerCheckHook.Settings.Messages.EmptyJson);
      return;
    }
    const payload = JSON.parse(rawInput);
    const scriptDir = path.dirname(fileURLToPath(import.meta.url));
    const defaultRepoRoot = path.resolve(
      scriptDir,
      LedgerCheckHook.Settings.Paths.ParentDir,
      LedgerCheckHook.Settings.Paths.ParentDir,
    );
    const repoRoot = Array.isArray(payload.workspacePaths) && payload.workspacePaths.length > LedgerCheckHook.Settings.Paths.Zero
      ? payload.workspacePaths[LedgerCheckHook.Settings.Paths.Zero]
      : defaultRepoRoot;
    const result = LedgerCheckHook.evaluate(payload, repoRoot);
    process.stdout.write(JSON.stringify(result));
  }

  static {
    Object.freeze(this);
  }
}

const isEntrypoint = process.argv[1] !== undefined
  && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isEntrypoint) {
  LedgerCheckHook.main().catch(() => {
    process.stdout.write(LedgerCheckHook.Settings.Messages.EmptyJson);
  });
}
