import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { LogFileRotator } from '../logging/LogFileRotator.mjs';
import { ReplyLogRecordType } from './ReplyLogRecordType.mjs';

export class ReplyLog {
  static Settings = Object.freeze({
    SchemaVersion: 1,
    DefaultMaxBytes: 10 * 1024 * 1024,
    DefaultMaxBackups: 2,
    FileMode: 0o600,
    DirMode: 0o700,
    Zero: 0,
    ShortIdLength: 8,
    MaxSlugLength: 40,
    Encoding: 'utf8',
    Newline: '\n',
    Space: ' ',
    EmptyString: '',
    Hyphen: '-',
    GeneralFileName: 'general.jsonl',
    DefaultCampaignPrefix: 'campaign',
    FileExtension: '.jsonl',
    HashAlgorithm: 'sha256',
    HashEncoding: 'hex',
    UnicodeForm: 'NFKD',
    HexDigitPattern: '[0-9a-f]',
    RegexEndAnchor: '$',
    EscapeRegexPattern: '\\',
    EnoentCode: 'ENOENT',
    WriteMethodName: 'write',
    UnstringifiableText: '[Unstringifiable]',
    WriteFailurePrefix: '[reply.log] Failed to write reply log: ',
    RedactedToken: '[REDACTED]',
    BearerReplacement: 'Bearer [REDACTED]',
    BearerPattern: /\bBearer\s+[A-Za-z0-9._~+/=-]{8,}/gi,
    OpenRouterKeyPattern: /\bsk-or-[A-Za-z0-9_-]{8,}\b/g,
    NonAlphanumericPattern: /[^a-z0-9]/gi,
    NonAlphanumericRunPattern: /[^a-z0-9]+/gi,
    EdgeHyphenPattern: /^-+|-+$/g,
    TrailingHyphenPattern: /-+$/,
    LineSplitPattern: /\r?\n/,
    LineBreakPattern: /[\r\n]+/g,
    DefaultPedantSummary: Object.freeze({
      ran: false,
      findingsCount: 0,
      error: null,
    }),
    DefaultScribeSummary: Object.freeze({
      ran: false,
      updated: false,
      operationsAdded: 0,
      scenesAdded: 0,
      refusedCount: 0,
      error: null,
    }),
    TypeNames: Object.freeze({
      Object: 'object',
      String: 'string',
      Function: 'function',
    }),
    Messages: Object.freeze({
      OptionsNotObject: 'ReplyLog options must be a plain object.',
      InvalidLogDir: 'ReplyLog logDir must be a string.',
      EmptyLogDir: 'ReplyLog logDir must not be empty.',
      InvalidMaxBytes: 'ReplyLog maxBytes must be a positive safe integer.',
      InvalidMaxBackups: 'ReplyLog maxBackups must be a non-negative safe integer.',
      InvalidCampaignTitleResolver: 'ReplyLog campaignTitleResolver must be null or a function.',
      InvalidClock: 'ReplyLog clock must be a function.',
      InvalidStderr: 'ReplyLog stderr must provide write().',
      InvalidLogContext: 'logContext must be null or a plain object.',
    }),
  });

  #logDir;
  #maxBytes;
  #maxBackups;
  #campaignTitleResolver;
  #clock;
  #stderr;
  #resolvedPaths = new Map();

  /**
   * @param {{runId?: string | null, turnSeq?: number | null, action?: string | null, characterName?: string | null, campaignTitle?: string | null} | null | undefined} logContext
   * @param {string} defaultAction
   * @param {{overrideAction?: boolean}} [options]
   * @returns {Readonly<{runId?: string | null, turnSeq?: number | null, action: string, characterName?: string | null, campaignTitle?: string | null}>}
   * @throws {TypeError}
   */
  static mergeContext(logContext, defaultAction, { overrideAction = false } = {}) {
    if (logContext !== null && logContext !== undefined) {
      const prototype = typeof logContext === ReplyLog.Settings.TypeNames.Object && !Array.isArray(logContext)
        ? Object.getPrototypeOf(logContext)
        : undefined;
      if (prototype !== Object.prototype && prototype !== null) {
        throw new TypeError(ReplyLog.Settings.Messages.InvalidLogContext);
      }
    }
    const baseContext = logContext ?? {};
    const resolvedAction = overrideAction
      ? defaultAction
      : (baseContext.action ?? defaultAction);
    return Object.freeze({
      ...baseContext,
      action: resolvedAction,
    });
  }

  /**
   * @param {{logDir: string, maxBytes?: number, maxBackups?: number, campaignTitleResolver?: ((campaignId: string) => string | null | undefined) | null, clock?: () => Date, stderr?: {write: (text: string) => unknown}}} options
   * @throws {TypeError | RangeError}
   */
  constructor(options = {}) {
    if (options === null || typeof options !== ReplyLog.Settings.TypeNames.Object || Array.isArray(options)) {
      throw new TypeError(ReplyLog.Settings.Messages.OptionsNotObject);
    }

    const {
      logDir,
      maxBytes = ReplyLog.Settings.DefaultMaxBytes,
      maxBackups = ReplyLog.Settings.DefaultMaxBackups,
      campaignTitleResolver = null,
      clock = () => new Date(),
      stderr = process.stderr,
    } = options;

    if (typeof logDir !== ReplyLog.Settings.TypeNames.String) {
      throw new TypeError(ReplyLog.Settings.Messages.InvalidLogDir);
    }
    if (logDir.trim().length === ReplyLog.Settings.Zero) {
      throw new RangeError(ReplyLog.Settings.Messages.EmptyLogDir);
    }
    if (!Number.isSafeInteger(maxBytes) || maxBytes <= ReplyLog.Settings.Zero) {
      throw new RangeError(ReplyLog.Settings.Messages.InvalidMaxBytes);
    }
    if (!Number.isSafeInteger(maxBackups) || maxBackups < ReplyLog.Settings.Zero) {
      throw new RangeError(ReplyLog.Settings.Messages.InvalidMaxBackups);
    }
    if (campaignTitleResolver !== null && typeof campaignTitleResolver !== ReplyLog.Settings.TypeNames.Function) {
      throw new TypeError(ReplyLog.Settings.Messages.InvalidCampaignTitleResolver);
    }
    if (typeof clock !== ReplyLog.Settings.TypeNames.Function) {
      throw new TypeError(ReplyLog.Settings.Messages.InvalidClock);
    }
    if (
      stderr === null ||
      typeof stderr !== ReplyLog.Settings.TypeNames.Object ||
      typeof stderr[ReplyLog.Settings.WriteMethodName] !== ReplyLog.Settings.TypeNames.Function
    ) {
      throw new TypeError(ReplyLog.Settings.Messages.InvalidStderr);
    }

    this.#logDir = logDir.trim();
    this.#maxBytes = maxBytes;
    this.#maxBackups = maxBackups;
    this.#campaignTitleResolver = campaignTitleResolver;
    this.#clock = clock;
    this.#stderr = stderr;
  }

  /**
   * @param {{stage: string, campaignId?: string | null, campaignTitle?: string | null, runId?: string | null, turnSeq?: number | null, action?: string | null, characterName?: string | null, model: string, sampling?: {temperature: number | null, minP: number | null, frequencyPenalty: number | null, presencePenalty: number | null, reasoning: string | null, maxTokens: number | null} | null, status: string, finishReason?: string | null, attempt?: number | null, durationMs?: number | null, usage?: {promptTokens: number, completionTokens: number, costUsd: number | null} | null, reply?: string, reasoning?: string | null, reasoningTokens?: number | null, provider?: string | null, providerOptions?: Record<string, Record<string, string | number>> | null, errorMessage?: string | null, requestMessages?: readonly {role: string, content: string}[] | null}} [record]
   * @returns {void}
   */
  append(record = {}) {
    const safeRecord = record !== null && typeof record === ReplyLog.Settings.TypeNames.Object ? record : {};
    const {
      stage,
      campaignId = null,
      campaignTitle = null,
      runId = null,
      turnSeq = null,
      action = null,
      characterName = null,
      model,
      sampling = null,
      status,
      finishReason = null,
      attempt = null,
      durationMs = null,
      usage = null,
      reply = ReplyLog.Settings.EmptyString,
      reasoning = null,
      reasoningTokens = null,
      provider = null,
      providerOptions = null,
      errorMessage = null,
      requestMessages = null,
    } = safeRecord;

    this.#writeEntry(campaignId, campaignTitle, (timestamp, resolvedCampaignId, resolvedTitle) => {
      return {
        v: ReplyLog.Settings.SchemaVersion,
        type: ReplyLogRecordType.Call,
        timestamp,
        campaignId: resolvedCampaignId,
        campaignTitle: resolvedTitle,
        runId,
        turnSeq,
        stage,
        action,
        characterName,
        model,
        sampling,
        status,
        finishReason,
        attempt,
        durationMs,
        usage,
        reply,
        reasoning,
        reasoningTokens,
        provider,
        providerOptions,
        errorMessage,
        requestMessages,
      };
    });
  }

  /**
   * @param {{campaignId: string, campaignTitle?: string | null, runId: string, turnSeq: number | null, userTurnId?: string | null, assistantTurnId?: string | null, action: string, status: string, mode: string, playerInput?: string, oocNudge?: string | null, scene?: {number: number, changed: boolean, type: string, location: string, day: number, timeLabel: string, style: string, placeType?: string | null, ambienceGuard?: string | null, dealtStreetLife?: readonly string[]} | null, director?: {missed: boolean, intent: string, situation: string, responders: readonly string[]} | null, beats?: readonly {speakerType: string, speakerName: string | null, text: string, thoughts: string | null, next: string | null}[], truncated?: boolean, pedant?: {ran: boolean, findingsCount: number, error: string | null}, scribe?: {ran: boolean, updated: boolean, operationsAdded: number, scenesAdded: number, refusedCount: number, error: string | null}, warnings?: readonly string[], errorMessage?: string | null}} [record]
   * @returns {void}
   */
  appendTurn(record = {}) {
    const safeRecord = record !== null && typeof record === ReplyLog.Settings.TypeNames.Object ? record : {};
    const {
      campaignId,
      campaignTitle = null,
      runId,
      turnSeq,
      userTurnId = null,
      assistantTurnId = null,
      action,
      status,
      mode,
      playerInput = ReplyLog.Settings.EmptyString,
      oocNudge = null,
      scene = null,
      director = null,
      beats = [],
      truncated = false,
      pedant = ReplyLog.Settings.DefaultPedantSummary,
      scribe = ReplyLog.Settings.DefaultScribeSummary,
      warnings = [],
      errorMessage = null,
    } = safeRecord;

    this.#writeEntry(campaignId, campaignTitle, (timestamp, resolvedCampaignId, resolvedTitle) => {
      return {
        v: ReplyLog.Settings.SchemaVersion,
        type: ReplyLogRecordType.Turn,
        timestamp,
        campaignId: resolvedCampaignId,
        campaignTitle: resolvedTitle,
        runId,
        turnSeq,
        userTurnId,
        assistantTurnId,
        action,
        status,
        mode,
        playerInput,
        oocNudge,
        scene,
        director,
        beats,
        truncated,
        pedant,
        scribe,
        warnings,
        errorMessage,
      };
    });
  }

  /**
   * @param {string | null | undefined} rawCampaignId
   * @param {string | null | undefined} explicitTitle
   * @param {(timestamp: string, resolvedCampaignId: string | null, resolvedTitle: string | null) => Record<string, unknown>} buildEntry
   * @returns {void}
   */
  #writeEntry(rawCampaignId, explicitTitle, buildEntry) {
    try {
      const normalizedCampaignId = typeof rawCampaignId === ReplyLog.Settings.TypeNames.String &&
        rawCampaignId.trim().length > ReplyLog.Settings.Zero
        ? rawCampaignId.trim()
        : null;

      let dirStats = null;
      try {
        dirStats = fs.lstatSync(this.#logDir);
      } catch (statError) {
        if (statError?.code !== ReplyLog.Settings.EnoentCode) {
          throw statError;
        }
      }
      if (dirStats !== null && dirStats.isSymbolicLink()) {
        throw new Error(LogFileRotator.Settings.SymlinkErrorMessage);
      }

      let resolvedTitle = null;
      if (
        typeof explicitTitle === ReplyLog.Settings.TypeNames.String &&
        explicitTitle.trim().length > ReplyLog.Settings.Zero
      ) {
        resolvedTitle = explicitTitle.trim();
      } else if (normalizedCampaignId !== null && this.#campaignTitleResolver !== null) {
        try {
          const candidateTitle = this.#campaignTitleResolver(normalizedCampaignId);
          if (
            typeof candidateTitle === ReplyLog.Settings.TypeNames.String &&
            candidateTitle.trim().length > ReplyLog.Settings.Zero
          ) {
            resolvedTitle = candidateTitle.trim();
          }
        } catch {
        }
      }

      let targetFilePath;
      if (normalizedCampaignId === null) {
        targetFilePath = path.join(this.#logDir, ReplyLog.Settings.GeneralFileName);
      } else if (this.#resolvedPaths.has(normalizedCampaignId)) {
        targetFilePath = this.#resolvedPaths.get(normalizedCampaignId);
      } else {
        const alphanumericId = normalizedCampaignId
          .replace(ReplyLog.Settings.NonAlphanumericPattern, ReplyLog.Settings.EmptyString)
          .toLowerCase();
        const sha256Hex = crypto
          .createHash(ReplyLog.Settings.HashAlgorithm)
          .update(normalizedCampaignId)
          .digest(ReplyLog.Settings.HashEncoding);
        const hash8 = sha256Hex.slice(ReplyLog.Settings.Zero, ReplyLog.Settings.ShortIdLength);
        const shortId = alphanumericId.length > ReplyLog.Settings.Zero
          ? alphanumericId.slice(ReplyLog.Settings.Zero, ReplyLog.Settings.ShortIdLength)
          : hash8;
        const rawTitle = resolvedTitle ?? ReplyLog.Settings.EmptyString;
        const slug = rawTitle
          .normalize(ReplyLog.Settings.UnicodeForm)
          .toLowerCase()
          .replace(ReplyLog.Settings.NonAlphanumericRunPattern, ReplyLog.Settings.Hyphen)
          .replace(ReplyLog.Settings.EdgeHyphenPattern, ReplyLog.Settings.EmptyString)
          .slice(ReplyLog.Settings.Zero, ReplyLog.Settings.MaxSlugLength)
          .replace(ReplyLog.Settings.TrailingHyphenPattern, ReplyLog.Settings.EmptyString);
        const prefix = slug.length > ReplyLog.Settings.Zero ? slug : ReplyLog.Settings.DefaultCampaignPrefix;

        let matchedExistingPath = null;
        let hasShortIdCollision = false;
        const exactShortSuffix = `${ReplyLog.Settings.Hyphen}${shortId}${ReplyLog.Settings.FileExtension}`;
        const candidatePattern = new RegExp(
          `${ReplyLog.Settings.Hyphen}${shortId}(?:${ReplyLog.Settings.Hyphen}${ReplyLog.Settings.HexDigitPattern}{${ReplyLog.Settings.ShortIdLength}})?${ReplyLog.Settings.EscapeRegexPattern}${ReplyLog.Settings.FileExtension}${ReplyLog.Settings.RegexEndAnchor}`,
        );

        if (dirStats !== null && dirStats.isDirectory()) {
          const dirEntries = fs.readdirSync(this.#logDir);
          for (const entryName of dirEntries) {
            if (!candidatePattern.test(entryName)) {
              continue;
            }
            const candidatePath = path.join(this.#logDir, entryName);
            let candidateStats = null;
            try {
              candidateStats = fs.lstatSync(candidatePath);
            } catch {
              continue;
            }
            if (candidateStats.isSymbolicLink() || !candidateStats.isFile()) {
              continue;
            }
            let firstLineCampaignId = undefined;
            try {
              const fileText = fs.readFileSync(candidatePath, ReplyLog.Settings.Encoding);
              const lines = fileText.split(ReplyLog.Settings.LineSplitPattern);
              for (const lineText of lines) {
                const trimmedLine = lineText.trim();
                if (trimmedLine.length === ReplyLog.Settings.Zero) {
                  continue;
                }
                try {
                  const parsedRecord = JSON.parse(trimmedLine);
                  if (parsedRecord !== null && typeof parsedRecord === ReplyLog.Settings.TypeNames.Object) {
                    firstLineCampaignId = parsedRecord.campaignId;
                    break;
                  }
                } catch {
                }
              }
            } catch {
              continue;
            }
            if (firstLineCampaignId === normalizedCampaignId) {
              matchedExistingPath = candidatePath;
              break;
            }
            if (
              entryName.endsWith(exactShortSuffix) &&
              typeof firstLineCampaignId === ReplyLog.Settings.TypeNames.String &&
              firstLineCampaignId !== normalizedCampaignId
            ) {
              hasShortIdCollision = true;
            }
          }
        }

        if (matchedExistingPath !== null) {
          targetFilePath = matchedExistingPath;
        } else {
          const fileName = hasShortIdCollision
            ? `${prefix}${ReplyLog.Settings.Hyphen}${shortId}${ReplyLog.Settings.Hyphen}${hash8}${ReplyLog.Settings.FileExtension}`
            : `${prefix}${ReplyLog.Settings.Hyphen}${shortId}${ReplyLog.Settings.FileExtension}`;
          targetFilePath = path.join(this.#logDir, fileName);
        }
        this.#resolvedPaths.set(normalizedCampaignId, targetFilePath);
      }

      let timestamp;
      try {
        const nowValue = this.#clock();
        timestamp = nowValue !== null &&
          typeof nowValue === ReplyLog.Settings.TypeNames.Object &&
          typeof nowValue.toISOString === ReplyLog.Settings.TypeNames.Function
          ? nowValue.toISOString()
          : new Date().toISOString();
      } catch {
        timestamp = new Date().toISOString();
      }

      const entry = buildEntry(timestamp, normalizedCampaignId, resolvedTitle);
      const serializedJson = JSON.stringify(entry, (entryKey, entryValue) => {
        if (typeof entryValue === ReplyLog.Settings.TypeNames.String) {
          return this.#redactText(entryValue);
        }
        return entryValue;
      });
      const lineContent = `${this.#redactText(serializedJson)}${ReplyLog.Settings.Newline}`;

      LogFileRotator.appendWithRotation({
        filePath: targetFilePath,
        content: lineContent,
        maxBytes: this.#maxBytes,
        maxBackups: this.#maxBackups,
        fileMode: ReplyLog.Settings.FileMode,
        dirMode: ReplyLog.Settings.DirMode,
      });
    } catch (writeError) {
      let rawWriteMessage;
      try {
        rawWriteMessage = writeError instanceof Error ? String(writeError.message) : String(writeError);
      } catch {
        rawWriteMessage = ReplyLog.Settings.UnstringifiableText;
      }
      const singleLineMessage = rawWriteMessage.replace(ReplyLog.Settings.LineBreakPattern, ReplyLog.Settings.Space);
      const safeWriteMessage = this.#redactText(singleLineMessage);
      try {
        this.#stderr.write(`${ReplyLog.Settings.WriteFailurePrefix}${safeWriteMessage}${ReplyLog.Settings.Newline}`);
      } catch {
      }
    }
  }

  /**
   * @param {string} text
   * @returns {string}
   */
  #redactText(text) {
    return text
      .replace(ReplyLog.Settings.BearerPattern, ReplyLog.Settings.BearerReplacement)
      .replace(ReplyLog.Settings.OpenRouterKeyPattern, ReplyLog.Settings.RedactedToken);
  }

  static {
    Object.freeze(this);
  }
}
