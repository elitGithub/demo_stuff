#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AuditSettings = Object.freeze({
  ArgvMainIndex: 1,
  ArgvSliceStart: 2,
  Zero: 0,
  One: 1,
  Two: 2,
  ExitOk: 0,
  ExitHits: 1,
  ExitError: 2,
  Encoding: 'utf8',
  Newline: '\n',
  LineSplitPattern: /\r?\n/,
  GitBinary: 'git',
  GitFlagChanged: '--git-changed',
  GitFlagFull: '--full',
  GitStatusArgs: Object.freeze(['status', '--porcelain', '-uall']),
  GitDiffArgsPrefix: Object.freeze(['diff', '-U0', '--']),
  GitDeletedCode: 'D',
  GitUntrackedPrefix: '??',
  GitPorcelainPathStart: 3,
  JsExtensionPattern: /\.(?:mjs|js)$/i,
  HunkHeaderPattern: /^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/,
  LocalFreezeOpenPattern: /^\s*const\s+([A-Za-z0-9_]+)\s*=\s*Object\.freeze\(\{/,
  PrivateStaticFreezeOpenPattern: /^\s+static\s+(#[A-Za-z0-9_]+)\s*=\s*Object\.freeze\(\{/,
  NestedFreezeOpenPattern: /Object\.freeze\(\{\s*$/,
  AnyFreezeOpenPattern: /\bObject\.freeze\s*\(/,
  TestTitleLinePattern: /^\s*(?:describe|it|test)(?:\.(?:skip|only|todo))?\s*\(/,
  InlinePromptTagStringPattern: /(?:['"`][^'"`]*<\/?(?:npc_add|npc_update|npc_return|npc_leave|npc_remote|npc_merge|direction|narrator|situation|place|style|fact|fact_drop|scene|time|busy|setting|thoughts|reply|next|check)\b|^\s*<\/?(?:npc_add|npc_update|npc_return|npc_leave|npc_remote|npc_merge|direction|narrator|situation|place|style|fact|fact_drop|scene|time|busy|setting|thoughts|reply|next|check)\b)/,
  FreezeKeyPattern: /^\s+([A-Za-z_][A-Za-z0-9_]*)\s*:/,
  NamedImportOpenPattern: /^\s*import\s*\{/,
  NamedImportClosePattern: /\}\s*from\s*['"][^'"]+['"]/,
  ImportAliasSplitPattern: /\s+as\s+/,
  ValidIdentifierPattern: /^[A-Za-z_$][A-Za-z0-9_$]*$/,
  OpenBracket: '[',
  CloseBracket: ']',
  PrivateStaticFieldPattern: /^\s+static\s+(#[A-Za-z0-9_]+)\s*=/,
  PrivateMethodPattern: /^\s+(?:static\s+)?(?:async\s+)?(#[A-Za-z0-9_]+)\s*\(/,
  MethodOrFuncPattern: /^\s*(?:export\s+)?(?:static\s+)?(?:async\s+)?(?:function\s+)?(#?[A-Za-z_][A-Za-z0-9_]*)\s*\(([^)]*)\)\s*\{/,
  ControlKeywords: Object.freeze(['if', 'else', 'for', 'while', 'switch', 'catch', 'with']),
  ThrowingBodyPattern: /\bthrow\b|\bfs\.[A-Za-z0-9_]+Sync\s*\(|\bJSON\.parse\s*\(/,
  JSDocThrowsTag: '@throws',
  JSDocStart: '/**',
  JSDocEnd: '*/',
  JSDocTagLinePattern: /^\s*\*\s*@[a-zA-Z]+/,
  JSDocBlankStarPattern: /^\s*\*?\s*$/,
  JSDocEndOnlyPattern: /^\s*\*\/\s*$/,
  JSDocStartOnlyPattern: /^\s*\/\*\*\s*$/,
  DefaultParamPattern: /^([A-Za-z_][A-Za-z0-9_]*)\s*=/,
  SingleLetterDeclPattern: /\b(?:const|let|var)\s+([a-zA-Z_])\s*(?:=|;|in\b|of\b)/,
  UnbracedElsePattern: /^\s*\}\s*else\s+(?!if\b|\{)/,
  ShebangPrefix: '#!',
  ControlPrefixPattern: /^\s*(?:if|for|while)\s*\(/,
  OpenParen: '(',
  CloseParen: ')',
  Slash: '/',
  SingleQuote: '\'',
  DoubleQuote: '"',
  Backtick: '`',
  Backslash: '\\',
  OpenBrace: '{',
  CloseBrace: '}',
  Comma: ',',
  Colon: ':',
  Space: ' ',
  MaxDocLookbackLines: 20,
  RuleNames: Object.freeze({
    UnusedImport: 'unused-import',
    UnusedKey: 'unused-key',
    UnusedPrivateStatic: 'unused-private-static',
    SingleCallerPrivate: 'single-caller-private',
    MissingThrows: 'missing-throws',
    OptionalParamDoc: 'optional-param-jsdoc',
    ProseComment: 'prose-comment',
    SingleLetterVar: 'single-letter-var',
    UnbracedBlock: 'unbraced-block',
    InlineXmlLiteral: 'inline-xml-literal',
  }),
  Messages: Object.freeze({
    Usage: 'Usage: node audit-js-diff.mjs [--git-changed [--full]] [<file1> <file2> ...]\n',
    CleanSummary: 'code-law-audit: 0 hits across ',
    FilesSuffix: ' file(s).\n',
    HitsSummaryPrefix: 'code-law-audit: ',
    HitsSummaryMiddle: ' hit(s) across ',
    ErrorPrefix: 'code-law-audit error: ',
  }),
});

/**
 * @param {string} lineText
 * @returns {number}
 */
function findLineCommentIndex(lineText) {
  let activeQuote = null;
  let insideRegex = false;
  let insideCharClass = false;
  let escaped = false;
  for (let charIndex = AuditSettings.Zero; charIndex < lineText.length; charIndex += AuditSettings.One) {
    const currentChar = lineText[charIndex];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (activeQuote !== null) {
      if (currentChar === AuditSettings.Backslash) {
        escaped = true;
      } else if (currentChar === activeQuote) {
        activeQuote = null;
      }
      continue;
    }
    if (insideRegex) {
      if (currentChar === AuditSettings.Backslash) {
        escaped = true;
      } else if (currentChar === '[') {
        insideCharClass = true;
      } else if (currentChar === ']') {
        insideCharClass = false;
      } else if (currentChar === AuditSettings.Slash && !insideCharClass) {
        insideRegex = false;
      }
      continue;
    }
    if (
      currentChar === AuditSettings.SingleQuote ||
      currentChar === AuditSettings.DoubleQuote ||
      currentChar === AuditSettings.Backtick
    ) {
      activeQuote = currentChar;
      continue;
    }
    if (currentChar === AuditSettings.Slash) {
      const nextChar = lineText[charIndex + AuditSettings.One];
      if (nextChar === AuditSettings.Slash) {
        return charIndex;
      }
      if (nextChar !== undefined && nextChar !== '*' && nextChar !== AuditSettings.Space) {
        const beforeText = lineText.slice(AuditSettings.Zero, charIndex).trimEnd();
        const prevChar = beforeText[beforeText.length - AuditSettings.One];
        if (
          prevChar === undefined ||
          '=(,:;[!&|?{+~^'.includes(prevChar)
        ) {
          insideRegex = true;
          continue;
        }
      }
    }
  }
  return -AuditSettings.One;
}

/**
 * @param {string} lineText
 * @returns {boolean}
 */
function hasUnbracedControlStatement(lineText) {
  if (AuditSettings.UnbracedElsePattern.test(lineText)) {
    return true;
  }
  const controlMatch = AuditSettings.ControlPrefixPattern.exec(lineText);
  if (controlMatch === null) {
    return false;
  }
  let parenDepth = AuditSettings.One;
  let activeQuote = null;
  let escaped = false;
  for (let charIndex = controlMatch[AuditSettings.Zero].length; charIndex < lineText.length; charIndex += AuditSettings.One) {
    const currentChar = lineText[charIndex];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (activeQuote !== null) {
      if (currentChar === AuditSettings.Backslash) {
        escaped = true;
      } else if (currentChar === activeQuote) {
        activeQuote = null;
      }
      continue;
    }
    if (
      currentChar === AuditSettings.SingleQuote ||
      currentChar === AuditSettings.DoubleQuote ||
      currentChar === AuditSettings.Backtick
    ) {
      activeQuote = currentChar;
      continue;
    }
    if (currentChar === AuditSettings.OpenParen) {
      parenDepth += AuditSettings.One;
    } else if (currentChar === AuditSettings.CloseParen) {
      parenDepth -= AuditSettings.One;
      if (parenDepth === AuditSettings.Zero) {
        const trailing = lineText.slice(charIndex + AuditSettings.One).trim();
        return trailing.length > AuditSettings.Zero && !trailing.startsWith(AuditSettings.OpenBrace);
      }
    }
  }
  return false;
}

/**
 * @param {readonly string[]} lines
 * @param {number} targetIndex
 * @returns {string | null}
 */
function readPrecedingJsDoc(lines, targetIndex) {
  let cursor = targetIndex - AuditSettings.One;
  while (cursor >= AuditSettings.Zero && lines[cursor].trim().length === AuditSettings.Zero) {
    cursor -= AuditSettings.One;
  }
  if (cursor < AuditSettings.Zero || !lines[cursor].trim().endsWith(AuditSettings.JSDocEnd)) {
    return null;
  }
  const endLine = cursor;
  const minLine = Math.max(AuditSettings.Zero, endLine - AuditSettings.MaxDocLookbackLines);
  while (cursor >= minLine) {
    if (lines[cursor].trim().startsWith(AuditSettings.JSDocStart)) {
      return lines.slice(cursor, endLine + AuditSettings.One).join(AuditSettings.Newline);
    }
    cursor -= AuditSettings.One;
  }
  return null;
}

/**
 * @param {readonly string[]} lines
 * @param {number} startLineIndex
 * @returns {number}
 */
function findBlockEndLine(lines, startLineIndex) {
  let braceDepth = AuditSettings.Zero;
  let sawOpenBrace = false;
  for (let lineIndex = startLineIndex; lineIndex < lines.length; lineIndex += AuditSettings.One) {
    const lineText = lines[lineIndex];
    let activeQuote = null;
    let escaped = false;
    for (let charIndex = AuditSettings.Zero; charIndex < lineText.length; charIndex += AuditSettings.One) {
      const currentChar = lineText[charIndex];
      if (escaped) {
        escaped = false;
        continue;
      }
      if (activeQuote !== null) {
        if (currentChar === AuditSettings.Backslash) {
          escaped = true;
        } else if (currentChar === activeQuote) {
          activeQuote = null;
        }
        continue;
      }
      if (
        currentChar === AuditSettings.SingleQuote ||
        currentChar === AuditSettings.DoubleQuote ||
        currentChar === AuditSettings.Backtick
      ) {
        activeQuote = currentChar;
        continue;
      }
      if (currentChar === AuditSettings.OpenBrace) {
        braceDepth += AuditSettings.One;
        sawOpenBrace = true;
      } else if (currentChar === AuditSettings.CloseBrace) {
        braceDepth -= AuditSettings.One;
      }
    }
    if (sawOpenBrace && braceDepth <= AuditSettings.Zero) {
      return lineIndex;
    }
  }
  return lines.length - AuditSettings.One;
}

/**
 * @param {string} repoRoot
 * @param {string} relativePath
 * @returns {Set<number>}
 * @throws {Error}
 */
function readChangedLineNumbers(repoRoot, relativePath) {
  const diffOutput = execFileSync(
    AuditSettings.GitBinary,
    [...AuditSettings.GitDiffArgsPrefix, relativePath],
    { cwd: repoRoot, encoding: AuditSettings.Encoding },
  );
  const changedLines = new Set();
  for (const diffLine of diffOutput.split(AuditSettings.LineSplitPattern)) {
    const hunkMatch = AuditSettings.HunkHeaderPattern.exec(diffLine);
    if (hunkMatch === null) {
      continue;
    }
    const startLine = Number.parseInt(hunkMatch[AuditSettings.One], 10);
    const lineCount = hunkMatch[AuditSettings.Two] === undefined
      ? AuditSettings.One
      : Number.parseInt(hunkMatch[AuditSettings.Two], 10);
    for (let offset = AuditSettings.Zero; offset < lineCount; offset += AuditSettings.One) {
      changedLines.add(startLine + offset);
    }
  }
  return changedLines;
}

/**
 * @param {Set<number> | null} changedLines
 * @param {number} startLineOneBased
 * @param {number} endLineOneBased
 * @returns {boolean}
 */
function rangeIntersectsChangedLines(changedLines, startLineOneBased, endLineOneBased) {
  if (changedLines === null) {
    return true;
  }
  for (let lineNumber = startLineOneBased; lineNumber <= endLineOneBased; lineNumber += AuditSettings.One) {
    if (changedLines.has(lineNumber)) {
      return true;
    }
  }
  return false;
}

/**
 * @param {string} filePath
 * @param {Set<number> | null} changedLines
 * @returns {Array<{filePath: string, lineNumber: number, rule: string, message: string}>}
 * @throws {Error}
 */
function auditFile(filePath, changedLines) {
  const sourceText = fs.readFileSync(filePath, AuditSettings.Encoding);
  const lines = sourceText.split(AuditSettings.LineSplitPattern);
  const hits = [];

  let insideJsDoc = false;
  let insideNamedImport = false;
  let insideFreezeObject = null;
  let freezeBraceDepth = AuditSettings.Zero;
  let freezeBracketDepth = AuditSettings.Zero;
  let freezeDepthFlags = [];
  let anyFreezeParenDepth = AuditSettings.Zero;

  for (let lineIndex = AuditSettings.Zero; lineIndex < lines.length; lineIndex += AuditSettings.One) {
    const lineNumber = lineIndex + AuditSettings.One;
    const rawLine = lines[lineIndex];
    const trimmedLine = rawLine.trim();
    const isLineSelected = changedLines === null || changedLines.has(lineNumber);

    if (lineIndex === AuditSettings.Zero && trimmedLine.startsWith(AuditSettings.ShebangPrefix)) {
      continue;
    }

    if (insideJsDoc) {
      if (AuditSettings.JSDocEndOnlyPattern.test(rawLine) || trimmedLine.endsWith(AuditSettings.JSDocEnd)) {
        insideJsDoc = false;
        continue;
      }
      if (
        isLineSelected &&
        !AuditSettings.JSDocTagLinePattern.test(rawLine) &&
        !AuditSettings.JSDocBlankStarPattern.test(rawLine)
      ) {
        hits.push({
          filePath,
          lineNumber,
          rule: AuditSettings.RuleNames.ProseComment,
          message: 'Prose text inside JSDoc block (tag-only docblocks required).',
        });
      }
      continue;
    }

    if (AuditSettings.JSDocStartOnlyPattern.test(rawLine)) {
      insideJsDoc = true;
      continue;
    }

    let inFreezeOnThisLine = anyFreezeParenDepth > AuditSettings.Zero;
    let freezeScanStart = AuditSettings.Zero;
    if (!inFreezeOnThisLine) {
      const anyFreezeMatch = AuditSettings.AnyFreezeOpenPattern.exec(rawLine);
      if (anyFreezeMatch !== null) {
        inFreezeOnThisLine = true;
        freezeScanStart = anyFreezeMatch.index + anyFreezeMatch[AuditSettings.Zero].length - AuditSettings.One;
      }
    }
    if (inFreezeOnThisLine) {
      let freezeQuote = null;
      let freezeEscaped = false;
      for (let charIndex = freezeScanStart; charIndex < rawLine.length; charIndex += AuditSettings.One) {
        const currentChar = rawLine[charIndex];
        if (freezeEscaped) {
          freezeEscaped = false;
          continue;
        }
        if (freezeQuote !== null) {
          if (currentChar === AuditSettings.Backslash) {
            freezeEscaped = true;
          } else if (currentChar === freezeQuote) {
            freezeQuote = null;
          }
          continue;
        }
        if (
          currentChar === AuditSettings.SingleQuote ||
          currentChar === AuditSettings.DoubleQuote ||
          currentChar === AuditSettings.Backtick
        ) {
          freezeQuote = currentChar;
          continue;
        }
        if (currentChar === AuditSettings.OpenParen) {
          anyFreezeParenDepth += AuditSettings.One;
        } else if (currentChar === AuditSettings.CloseParen) {
          anyFreezeParenDepth -= AuditSettings.One;
          if (anyFreezeParenDepth <= AuditSettings.Zero) {
            anyFreezeParenDepth = AuditSettings.Zero;
            break;
          }
        }
      }
    }

    if (isLineSelected) {
      const commentIndex = findLineCommentIndex(rawLine);
      if (commentIndex >= AuditSettings.Zero) {
        hits.push({
          filePath,
          lineNumber,
          rule: AuditSettings.RuleNames.ProseComment,
          message: 'Single-line comment found (no prose comments allowed).',
        });
      }

      const singleVarMatch = AuditSettings.SingleLetterDeclPattern.exec(rawLine);
      if (singleVarMatch !== null) {
        hits.push({
          filePath,
          lineNumber,
          rule: AuditSettings.RuleNames.SingleLetterVar,
          message: `Single-letter or underscore variable "${singleVarMatch[AuditSettings.One]}".`,
        });
      }

      if (hasUnbracedControlStatement(rawLine)) {
        hits.push({
          filePath,
          lineNumber,
          rule: AuditSettings.RuleNames.UnbracedBlock,
          message: 'Control statement without braces.',
        });
      }

      if (
        !inFreezeOnThisLine &&
        !AuditSettings.TestTitleLinePattern.test(rawLine) &&
        AuditSettings.InlinePromptTagStringPattern.test(rawLine)
      ) {
        hits.push({
          filePath,
          lineNumber,
          rule: AuditSettings.RuleNames.InlineXmlLiteral,
          message: 'Inline prompt-XML tag literal outside frozen constants (extract to frozen Settings/suite object).',
        });
      }
    }

    if (!insideNamedImport && AuditSettings.NamedImportOpenPattern.test(rawLine)) {
      insideNamedImport = true;
    }
    if (insideNamedImport) {
      const openIdx = rawLine.indexOf(AuditSettings.OpenBrace);
      const closeIdx = rawLine.indexOf(AuditSettings.CloseBrace);
      const sliceStart = openIdx >= AuditSettings.Zero ? openIdx + AuditSettings.One : AuditSettings.Zero;
      const sliceEnd = closeIdx >= AuditSettings.Zero ? closeIdx : rawLine.length;
      if (isLineSelected && sliceEnd > sliceStart) {
        const specifierSlice = rawLine.slice(sliceStart, sliceEnd);
        for (const rawSpec of specifierSlice.split(AuditSettings.Comma)) {
          const trimmedSpec = rawSpec.trim();
          if (trimmedSpec.length === AuditSettings.Zero) {
            continue;
          }
          const aliasParts = trimmedSpec.split(AuditSettings.ImportAliasSplitPattern);
          const localBinding = aliasParts[aliasParts.length - AuditSettings.One].trim();
          if (!AuditSettings.ValidIdentifierPattern.test(localBinding)) {
            continue;
          }
          const occurrences = sourceText.match(new RegExp(`\\b${localBinding}\\b`, 'g')) ?? [];
          if (occurrences.length < AuditSettings.Two) {
            hits.push({
              filePath,
              lineNumber,
              rule: AuditSettings.RuleNames.UnusedImport,
              message: `Unused named import "${localBinding}".`,
            });
          }
        }
      }
      if (AuditSettings.NamedImportClosePattern.test(rawLine) || closeIdx >= AuditSettings.Zero) {
        insideNamedImport = false;
      }
    }

    if (insideFreezeObject === null) {
      const freezeOpen =
        AuditSettings.LocalFreezeOpenPattern.exec(rawLine) ??
        AuditSettings.PrivateStaticFreezeOpenPattern.exec(rawLine);
      if (freezeOpen !== null) {
        insideFreezeObject = {
          name: freezeOpen[AuditSettings.One],
          keys: [],
        };
        freezeBraceDepth = AuditSettings.One;
        freezeBracketDepth = AuditSettings.Zero;
        freezeDepthFlags = [true];
      }
    } else {
      const isFrozenDepth =
        freezeBracketDepth === AuditSettings.Zero &&
        freezeBraceDepth >= AuditSettings.One &&
        freezeDepthFlags[freezeBraceDepth - AuditSettings.One] === true;
      if (isFrozenDepth) {
        const keyMatch = AuditSettings.FreezeKeyPattern.exec(rawLine);
        if (keyMatch !== null && isLineSelected) {
          insideFreezeObject.keys.push({
            keyName: keyMatch[AuditSettings.One],
            lineNumber,
          });
        }
      }
      const opensNestedFreeze = AuditSettings.NestedFreezeOpenPattern.test(rawLine);
      let lineQuote = null;
      let lineEscaped = false;
      for (const currentChar of rawLine) {
        if (lineEscaped) {
          lineEscaped = false;
          continue;
        }
        if (lineQuote !== null) {
          if (currentChar === AuditSettings.Backslash) {
            lineEscaped = true;
          } else if (currentChar === lineQuote) {
            lineQuote = null;
          }
          continue;
        }
        if (
          currentChar === AuditSettings.SingleQuote ||
          currentChar === AuditSettings.DoubleQuote ||
          currentChar === AuditSettings.Backtick
        ) {
          lineQuote = currentChar;
          continue;
        }
        if (currentChar === AuditSettings.OpenBracket) {
          freezeBracketDepth += AuditSettings.One;
        } else if (currentChar === AuditSettings.CloseBracket) {
          freezeBracketDepth = Math.max(AuditSettings.Zero, freezeBracketDepth - AuditSettings.One);
        } else if (currentChar === AuditSettings.OpenBrace) {
          freezeBraceDepth += AuditSettings.One;
          freezeDepthFlags.push(opensNestedFreeze && freezeBracketDepth === AuditSettings.Zero);
        } else if (currentChar === AuditSettings.CloseBrace) {
          freezeBraceDepth -= AuditSettings.One;
          freezeDepthFlags.pop();
        }
      }
      if (freezeBraceDepth <= AuditSettings.Zero) {
        for (const keyEntry of insideFreezeObject.keys) {
          const occurrences = sourceText.match(new RegExp(`\\b${keyEntry.keyName}\\b`, 'g')) ?? [];
          if (occurrences.length < AuditSettings.Two) {
            hits.push({
              filePath,
              lineNumber: keyEntry.lineNumber,
              rule: AuditSettings.RuleNames.UnusedKey,
              message: `Unused frozen constant key "${insideFreezeObject.name}.${keyEntry.keyName}".`,
            });
          }
        }
        insideFreezeObject = null;
        freezeBracketDepth = AuditSettings.Zero;
        freezeDepthFlags = [];
      }
    }

    if (isLineSelected) {
      const privateStaticMatch = AuditSettings.PrivateStaticFieldPattern.exec(rawLine);
      if (privateStaticMatch !== null) {
        const fieldName = privateStaticMatch[AuditSettings.One];
        const occurrences = sourceText.match(new RegExp(`${fieldName}\\b`, 'g')) ?? [];
        if (occurrences.length < AuditSettings.Two) {
          hits.push({
            filePath,
            lineNumber,
            rule: AuditSettings.RuleNames.UnusedPrivateStatic,
            message: `Unused private static field "${fieldName}".`,
          });
        }
      }

      const privateMethodMatch = AuditSettings.PrivateMethodPattern.exec(rawLine);
      if (privateMethodMatch !== null) {
        const methodName = privateMethodMatch[AuditSettings.One];
        const occurrences = sourceText.match(new RegExp(`${methodName}\\b`, 'g')) ?? [];
        if (occurrences.length <= AuditSettings.Two) {
          hits.push({
            filePath,
            lineNumber,
            rule: AuditSettings.RuleNames.SingleCallerPrivate,
            message: `Private method "${methodName}" has fewer than 2 call sites (${occurrences.length - AuditSettings.One}).`,
          });
        }
      }
    }

    const callableMatch = AuditSettings.MethodOrFuncPattern.exec(rawLine);
    if (
      callableMatch !== null &&
      !AuditSettings.ControlKeywords.includes(callableMatch[AuditSettings.One])
    ) {
      const callableName = callableMatch[AuditSettings.One];
      const paramListText = callableMatch[AuditSettings.Two];
      const blockEndIndex = findBlockEndLine(lines, lineIndex);
      if (rangeIntersectsChangedLines(changedLines, lineNumber, blockEndIndex + AuditSettings.One)) {
        const jsDocBlock = readPrecedingJsDoc(lines, lineIndex);
        const bodyText = lines
          .slice(lineIndex + AuditSettings.One, blockEndIndex + AuditSettings.One)
          .join(AuditSettings.Newline);
        if (
          AuditSettings.ThrowingBodyPattern.test(bodyText) &&
          (jsDocBlock === null || !jsDocBlock.includes(AuditSettings.JSDocThrowsTag))
        ) {
          hits.push({
            filePath,
            lineNumber,
            rule: AuditSettings.RuleNames.MissingThrows,
            message: `Callable "${callableName}" throws or calls throwing sync API without @throws in JSDoc.`,
          });
        }
        if (jsDocBlock !== null && paramListText.trim().length > AuditSettings.Zero) {
          const paramSegments = paramListText.split(AuditSettings.Comma);
          for (const segment of paramSegments) {
            const defaultMatch = AuditSettings.DefaultParamPattern.exec(segment.trim());
            if (defaultMatch !== null) {
              const paramName = defaultMatch[AuditSettings.One];
              const bareParamPattern = new RegExp(`@param\\s+\\{[^}]+\\}\\s+${paramName}\\b`);
              if (bareParamPattern.test(jsDocBlock)) {
                hits.push({
                  filePath,
                  lineNumber,
                  rule: AuditSettings.RuleNames.OptionalParamDoc,
                  message: `Optional parameter "${paramName}" in "${callableName}" should use [${paramName}] in @param.`,
                });
              }
            }
          }
        }
      }
    }
  }

  return hits;
}

/**
 * @param {readonly string[]} argv
 * @returns {void}
 * @throws {Error}
 */
function runAuditCli(argv) {
  let useGitChanged = false;
  let fullFileMode = false;
  const explicitPaths = [];

  for (const argValue of argv) {
    if (argValue === AuditSettings.GitFlagChanged) {
      useGitChanged = true;
    } else if (argValue === AuditSettings.GitFlagFull) {
      fullFileMode = true;
    } else {
      explicitPaths.push(argValue);
    }
  }

  if (!useGitChanged && explicitPaths.length === AuditSettings.Zero) {
    process.stderr.write(AuditSettings.Messages.Usage);
    process.exit(AuditSettings.ExitError);
  }

  const targets = [];
  if (useGitChanged) {
    const repoRoot = execFileSync(
      AuditSettings.GitBinary,
      ['rev-parse', '--show-toplevel'],
      { encoding: AuditSettings.Encoding },
    ).trim();
    const porcelainOutput = execFileSync(
      AuditSettings.GitBinary,
      AuditSettings.GitStatusArgs,
      { cwd: repoRoot, encoding: AuditSettings.Encoding },
    );
    for (const statusLine of porcelainOutput.split(AuditSettings.LineSplitPattern)) {
      if (statusLine.length <= AuditSettings.GitPorcelainPathStart) {
        continue;
      }
      const statusCode = statusLine.slice(AuditSettings.Zero, AuditSettings.Two);
      if (statusCode.includes(AuditSettings.GitDeletedCode)) {
        continue;
      }
      const rawRelative = statusLine.slice(AuditSettings.GitPorcelainPathStart).trim();
      const relativePath = rawRelative.includes(' -> ')
        ? rawRelative.split(' -> ')[AuditSettings.One]
        : rawRelative;
      if (!AuditSettings.JsExtensionPattern.test(relativePath)) {
        continue;
      }
      const absolutePath = path.resolve(repoRoot, relativePath);
      if (!fs.existsSync(absolutePath)) {
        continue;
      }
      const isUntracked = statusCode === AuditSettings.GitUntrackedPrefix;
      const changedLines = isUntracked || fullFileMode
        ? null
        : readChangedLineNumbers(repoRoot, relativePath);
      targets.push({ filePath: absolutePath, changedLines });
    }
  }

  for (const rawPath of explicitPaths) {
    targets.push({ filePath: path.resolve(rawPath), changedLines: null });
  }

  const allHits = [];
  for (const target of targets) {
    const fileHits = auditFile(target.filePath, target.changedLines);
    allHits.push(...fileHits);
  }

  for (const hit of allHits) {
    process.stdout.write(
      `${hit.filePath}${AuditSettings.Colon}${hit.lineNumber}${AuditSettings.Colon}${AuditSettings.Space}[${hit.rule}]${AuditSettings.Space}${hit.message}${AuditSettings.Newline}`,
    );
  }

  if (allHits.length === AuditSettings.Zero) {
    process.stdout.write(
      `${AuditSettings.Messages.CleanSummary}${targets.length}${AuditSettings.Messages.FilesSuffix}`,
    );
    process.exit(AuditSettings.ExitOk);
  }

  process.stderr.write(
    `${AuditSettings.Messages.HitsSummaryPrefix}${allHits.length}${AuditSettings.Messages.HitsSummaryMiddle}${targets.length}${AuditSettings.Messages.FilesSuffix}`,
  );
  process.exit(AuditSettings.ExitHits);
}

const currentFilePath = path.resolve(fileURLToPath(import.meta.url));
if (
  process.argv[AuditSettings.ArgvMainIndex] &&
  path.resolve(process.argv[AuditSettings.ArgvMainIndex]) === currentFilePath
) {
  try {
    runAuditCli(process.argv.slice(AuditSettings.ArgvSliceStart));
  } catch (caughtError) {
    process.stderr.write(
      `${AuditSettings.Messages.ErrorPrefix}${caughtError instanceof Error ? caughtError.message : String(caughtError)}${AuditSettings.Newline}`,
    );
    process.exit(AuditSettings.ExitError);
  }
}
