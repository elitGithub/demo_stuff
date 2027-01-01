import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { SpendStage } from '../store/enums/SpendStage.mjs';
import { SpeakerType } from '../store/enums/SpeakerType.mjs';
import { ReplyLogAction } from './ReplyLogAction.mjs';
import { ReplyLogRecordType } from './ReplyLogRecordType.mjs';
import { ReplyLogTurnStatus } from './ReplyLogTurnStatus.mjs';
import { ReplyStatus } from './ReplyStatus.mjs';

export class ReplyLogReader {
  static Settings = Object.freeze({
    Zero: 0,
    One: 1,
    Two: 2,
    Ten: 10,
    Kilobyte: 1024,
    Megabyte: 1024 * 1024,
    ShortIdLength: 8,
    ShortRunIdLength: 8,
    RawPreviewMaxLength: 140,
    ActiveBackupOrder: -1,
    CostFractionDigits: 4,
    SizeFractionDigits: 1,
    Encoding: 'utf8',
    EnoentCode: 'ENOENT',
    HashAlgorithm: 'sha256',
    HashEncoding: 'hex',
    EmptyString: '',
    Space: ' ',
    Newline: '\n',
    Comma: ',',
    Dash: '-',
    Slash: '/',
    EscapedPipe: '\\|',
    ColonSpace: ': ',
    PipeSeparator: ' | ',
    MarkdownCellSeparator: ' | ',
    MarkdownRowPrefix: '| ',
    MarkdownRowSuffix: ' |',
    MarkdownTableDividerCell: '---',
    TableColumnGap: '  ',
    FlagPrefix: '-',
    GeneralKey: 'general',
    GeneralTitle: 'General (no campaign)',
    UntitledLabel: '(untitled)',
    UnknownSeqLabel: '?',
    SamplingUnavailable: 'sampling=-',
    TokensUnavailable: 'tok=-',
    TokensUnit: ' tok',
    CachedTokensPrefix: ' cached=',
    CacheWriteTokensPrefix: ' write=',
    CachePercentOpen: ' (',
    CachePercentClose: '%)',
    PercentMultiplier: 100,
    CacheWriteSummaryPrefix: ' w=',
    ThinkingTokensPrefix: ' think=',
    ProviderPrefix: ' via ',
    DurationUnit: 'ms',
    UsdPrefix: '$',
    ZeroUsdLabel: '$0.0000',
    BytesUnit: ' B',
    KilobytesUnit: ' KB',
    MegabytesUnit: ' MB',
    BackupCountPrefix: ' (+',
    BackupCountSuffixSingle: ' backup)',
    BackupCountSuffixPlural: ' backups)',
    NoLogsMessage: 'No reply logs found.',
    NoEntriesMessage: 'No matching log entries.',
    EmptyReplyLabel: '(empty reply)',
    PromptsNotLoggedLabel: '(request messages not logged)',
    SceneUnavailableLabel: 'Scene: unavailable',
    DirectorNotReachedLabel: 'Director: not reached',
    DirectorMissedLabel: '[DIRECTOR MISSED]',
    TruncatedMarker: ' (TRUNCATED)',
    MarkdownTruncatedMarker: ' [TRUNCATED]',
    RunPrefix: ' [run ',
    RunSuffix: ']',
    CallSingleSuffix: ' call',
    CallPluralSuffix: ' calls',
    AttemptPrefix: 'attempt=',
    ErrorPrefix: 'error=',
    TemperaturePrefix: 't=',
    MinPPrefix: 'minP=',
    FrequencyPenaltyPrefix: 'fp=',
    PresencePenaltyPrefix: 'pp=',
    ReasoningPrefix: 'r=',
    MaxTokensPrefix: 'max=',
    SceneChangedMarker: ' (changed)',
    SceneStylePrefix: 'style=',
    ScenePlacePrefix: 'place=',
    SceneDayPrefix: 'Day ',
    SceneWordPrefix: 'Scene ',
    OpenParen: '(',
    CloseParen: ')',
    OpenBracket: '[',
    CloseBracket: ']',
    IndentTwo: '  ',
    IndentFour: '    ',
    TurnHeaderPrefix: 'Turn #',
    MarkdownH1Prefix: '# ',
    MarkdownH2Prefix: '## ',
    MarkdownH4Prefix: '#### ',
    EmDash: '—',
    Backtick: '`',
    MinFenceLength: 3,
    MarkdownBoldOpen: '**',
    MarkdownBoldClose: ':** ',
    MarkdownQuotePrefix: '> ',
    PlayerLabel: 'Player: ',
    MarkdownPlayerLabel: '**Player:** ',
    OocLabel: 'OOC: ',
    MarkdownOocLabel: '**OOC:** ',
    DirectorLabel: 'Director: ',
    DirectorIntentPrefix: 'intent=',
    DirectorSituationPrefix: 'situation=',
    DirectorRespondersPrefix: 'responders=',
    ThoughtsTag: '[thoughts] ',
    NextTag: '[next] ',
    RawLabel: 'Reply:',
    ThinkingLabel: 'Thinking:',
    PromptsLabel: 'Prompts:',
    PedantLabel: 'Pedant: ',
    ScribeLabel: 'Scribe: ',
    WarningsLabel: 'Warnings: ',
    TurnErrorLabel: 'Error: ',
    FindingsSingleSuffix: ' finding',
    FindingsPluralSuffix: ' findings',
    ScribeOpsPrefix: '+',
    ScribeOpsSuffix: ' ops, ',
    ScribeScenesSuffix: ' scenes, ',
    ScribeRefusedSuffix: ' refused',
    CampaignHeaderPrefix: 'Campaign: ',
    BackupNoticePrefix: 'Note: ',
    BackupNoticeMiddle: ' rotated backup file(s) available; pass --all-backups to include them.',
    CorruptNoticePrefix: 'Note: Skipped ',
    CorruptNoticeSuffix: ' corrupt JSONL line(s).',
    DefaultFinishReasonLength: 'length',
    ContentPartTypeText: 'text',
    ContentPartTypeImageUrl: 'image_url',
    ImageUrlPlaceholderPrefix: '[image_url: ',
    ImageUrlPlaceholderSuffix: ']',
    FileNamePattern: /^(.+\.jsonl)(?:\.(\d+))?$/,
    LineSplitPattern: /\r?\n/,
    LineBreakPattern: /[\r\n]+/g,
    BacktickRunPattern: /`+/g,
    WhitespaceRunPattern: /\s+/g,
    NonAlphanumericPattern: /[^a-z0-9]/gi,
    TrailingHashPattern: /-[0-9a-f]{8}$/i,
    JsonlExtensionPattern: /\.jsonl$/i,
    PositiveIntegerPattern: /^\d+$/,
    NegativeIntegerPattern: /^-\d+$/,
    TurnRangePattern: /^(\d+)-(\d+)$/,
    PipePattern: /\|/g,
    TurnFilterKinds: Object.freeze({
      Exact: 'exact',
      Range: 'range',
      RunIdPrefix: 'runIdPrefix',
    }),
    TypeNames: Object.freeze({
      Object: 'object',
      String: 'string',
      Boolean: 'boolean',
      Number: 'number',
    }),
    FormatTimelineOptionKeys: Object.freeze([
      'markdown',
      'includeRaw',
      'includePrompts',
      'includeThinking',
    ]),
    Columns: Object.freeze({
      ShortId: 'Short ID',
      Title: 'Title',
      Turns: 'Turns',
      Calls: 'Calls',
      Errors: 'Errors',
      Cost: 'Cost',
      Cache: 'Cache',
      Size: 'Size',
      LastActivity: 'Last Activity',
      Stage: 'Stage',
      Model: 'Model',
      Sampling: 'Sampling',
      Tokens: 'Tokens',
      Duration: 'Duration',
      Status: 'Status',
      Attempt: 'Attempt',
    }),
    Flags: Object.freeze({
      Campaign: '--campaign',
      CampaignShort: '-c',
      Turn: '--turn',
      TurnShort: '-t',
      Last: '--last',
      LastShort: '-n',
      Stage: '--stage',
      Action: '--action',
      Character: '--character',
      Errors: '--errors',
      Raw: '--raw',
      Prompts: '--prompts',
      Thinking: '--thinking',
      Markdown: '--md',
      Json: '--json',
      AllBackups: '--all-backups',
      Dir: '--dir',
      Help: '--help',
      HelpShort: '-h',
    }),
    UsageText: [
      'Usage: node scripts/read-replies.mjs [options]',
      '',
      'Options:',
      '  -c, --campaign <query>        Inspect one campaign (ID, prefix, shortId, slug, title, or general)',
      '  -t, --turn <seq|a-b|runId>    Filter by turn seq, inclusive range, or runId prefix',
      '  -n, --last <N>                Keep only the last N matching entries',
      '  --stage <csv>                 Filter calls by SpendStage (director,mind,composer,scribe,pedant,muse)',
      '  --action <csv>                Filter by ReplyLogAction (play,regenerate,brain_round,...)',
      '  --character <name>            Filter calls by characterName substring',
      '  --errors                      Keep only failed, truncated, retried, or warning entries',
      '  --raw                         Include full model reply text',
      '  --prompts                     Include logged requestMessages',
      '  --thinking                    Include the logged hidden thinking of a call',
      '  --md                          Format output as Markdown',
      '  --json                        Output structured JSON',
      '  --all-backups                 Include rotated .jsonl.N backup files',
      '  --dir <path>                  Read logs from <path> (bypasses .env / WorldsConfig.load())',
      '  -h, --help                    Show this help message',
      '',
    ].join('\n'),
    Messages: Object.freeze({
      OptionsNotObject: 'ReplyLogReader options must be a plain object.',
      OptionsSymbols: 'ReplyLogReader options must not contain symbol keys.',
      UnknownOptionKeyPrefix: 'Unknown ReplyLogReader option: ',
      InvalidLogDir: 'ReplyLogReader logDir must be a string.',
      EmptyLogDir: 'ReplyLogReader logDir must not be empty.',
      InvalidCampaignId: 'campaignId must be null or a non-empty string.',
      InvalidQuery: 'Campaign query must be a non-empty string.',
      InvalidBooleanOption: 'Boolean option must be a boolean.',
      InvalidFilters: 'filters must be a plain object.',
      InvalidStagesFilter: 'stages filter must be null, an array, or a Set of valid SpendStage values.',
      InvalidActionsFilter: 'actions filter must be null, an array, or a Set of valid ReplyLogAction values.',
      InvalidCharacterFilter: 'character filter must be null or a string.',
      InvalidLastFilter: 'last must be a positive safe integer.',
      InvalidTurnFilter: 'turn filter must be a positive integer, an inclusive range a-b (1 <= a <= b), or a non-empty runId prefix.',
      ArgvMustBeArray: 'argv must be an array.',
      ArgvItemsMustBeStrings: 'All argv elements must be strings.',
      DuplicateFlagPrefix: 'Duplicate CLI flag: ',
      MissingFlagValuePrefix: 'Flag requires a value: ',
      UnknownFlagPrefix: 'Unknown CLI flag: ',
      UnexpectedPositionalPrefix: 'Unexpected positional argument: ',
      InvalidLastArgPrefix: 'Invalid --last value: ',
      InvalidCsvFlagPrefix: 'Invalid value for ',
      InvalidListResult: 'listResult must be a listCampaigns() result object or campaign array.',
      InvalidQueryResult: 'queryResult must be a queryCampaign() result object.',
    }),
  });

  #logDir;

  /**
   * @param {{logDir: string}} options
   * @throws {TypeError | RangeError}
   */
  constructor(options = {}) {
    ReplyLogReader.#validatePlainObject(options, ReplyLogReader.Settings.Messages.OptionsNotObject);
    const { logDir } = options;
    if (typeof logDir !== ReplyLogReader.Settings.TypeNames.String) {
      throw new TypeError(ReplyLogReader.Settings.Messages.InvalidLogDir);
    }
    if (logDir.trim().length === ReplyLogReader.Settings.Zero) {
      throw new RangeError(ReplyLogReader.Settings.Messages.EmptyLogDir);
    }
    this.#logDir = logDir.trim();
  }

  /**
   * @param {{includeBackups?: boolean}} [options]
   * @returns {Readonly<{campaigns: readonly Readonly<{campaignId: string | null, shortId: string, title: string | null, turnsCount: number, callsCount: number, errorsCount: number, totalCostUsd: number, totalPromptTokens: number, measuredPromptTokens: number, totalCachedTokens: number, totalCacheWriteTokens: number, hasCacheTelemetry: boolean, firstTimestamp: string | null, lastTimestamp: string | null, activeFiles: readonly string[], backupFileCount: number, totalBytes: number}>[], corruptLineCount: number}>}
   * @throws {TypeError | Error}
   */
  listCampaigns(options = {}) {
    ReplyLogReader.#validatePlainObject(options, ReplyLogReader.Settings.Messages.OptionsNotObject);
    const { includeBackups = false } = options;
    ReplyLogReader.#validateBoolean(includeBackups, ReplyLogReader.Settings.Messages.InvalidBooleanOption);
    const indexed = this.#indexCampaigns({ includeBackups });
    return Object.freeze({
      campaigns: indexed.campaigns,
      corruptLineCount: indexed.corruptLineCount,
    });
  }

  /**
   * @param {string} query
   * @param {{includeBackups?: boolean}} [options]
   * @returns {Readonly<{match: Readonly<Record<string, unknown>> | null, candidates: readonly Readonly<Record<string, unknown>>[], corruptLineCount: number}>}
   * @throws {TypeError | RangeError | Error}
   */
  resolveCampaign(query, options = {}) {
    if (typeof query !== ReplyLogReader.Settings.TypeNames.String) {
      throw new TypeError(ReplyLogReader.Settings.Messages.InvalidQuery);
    }
    const trimmedQuery = query.trim();
    if (trimmedQuery.length === ReplyLogReader.Settings.Zero) {
      throw new RangeError(ReplyLogReader.Settings.Messages.InvalidQuery);
    }
    ReplyLogReader.#validatePlainObject(options, ReplyLogReader.Settings.Messages.OptionsNotObject);
    const { includeBackups = false } = options;
    ReplyLogReader.#validateBoolean(includeBackups, ReplyLogReader.Settings.Messages.InvalidBooleanOption);

    const indexed = this.#indexCampaigns({ includeBackups });
    const lowerQuery = trimmedQuery.toLowerCase();
    const tierPredicates = [
      (campaign) => campaign.campaignId === trimmedQuery,
      (campaign) => lowerQuery === ReplyLogReader.Settings.GeneralKey && campaign.campaignId === null,
      (campaign) => campaign.shortId.toLowerCase() === lowerQuery,
      (campaign) => campaign.campaignId !== null && campaign.campaignId.toLowerCase().startsWith(lowerQuery),
      (campaign) => {
        const slugs = indexed.slugsByCampaign.get(campaign.campaignId) ?? [];
        return slugs.some((slug) => slug === lowerQuery);
      },
      (campaign) => {
        const titleMatches = typeof campaign.title === ReplyLogReader.Settings.TypeNames.String
          && campaign.title.toLowerCase().includes(lowerQuery);
        const slugs = indexed.slugsByCampaign.get(campaign.campaignId) ?? [];
        return titleMatches || slugs.some((slug) => slug.includes(lowerQuery));
      },
    ];

    for (const matchesTier of tierPredicates) {
      const matched = indexed.campaigns.filter(matchesTier);
      if (matched.length === ReplyLogReader.Settings.One) {
        return Object.freeze({
          match: matched[ReplyLogReader.Settings.Zero],
          candidates: Object.freeze([]),
          corruptLineCount: indexed.corruptLineCount,
        });
      }
      if (matched.length > ReplyLogReader.Settings.One) {
        return Object.freeze({
          match: null,
          candidates: Object.freeze(matched),
          corruptLineCount: indexed.corruptLineCount,
        });
      }
    }

    return Object.freeze({
      match: null,
      candidates: Object.freeze([]),
      corruptLineCount: indexed.corruptLineCount,
    });
  }

  /**
   * @param {string | null} campaignId
   * @param {{turn?: string | null, last?: number | null, stages?: ReadonlySet<string> | readonly string[] | null, actions?: ReadonlySet<string> | readonly string[] | null, character?: string | null, errorsOnly?: boolean, includeBackups?: boolean}} [filters]
   * @returns {Readonly<{campaign: Readonly<Record<string, unknown>> | null, entries: readonly Readonly<{runId: string | null, turnSeq: number | null, timestamp: string | null, turn: Readonly<Record<string, unknown>> | null, calls: readonly Readonly<Record<string, unknown>>[]}>[], backupFileCount: number, corruptLineCount: number, includeBackups: boolean}>}
   * @throws {TypeError | RangeError | Error}
   */
  queryCampaign(campaignId, filters = {}) {
    if (campaignId !== null && typeof campaignId !== ReplyLogReader.Settings.TypeNames.String) {
      throw new TypeError(ReplyLogReader.Settings.Messages.InvalidCampaignId);
    }
    const normalizedCampaignId = campaignId === null ? null : campaignId.trim();
    if (normalizedCampaignId !== null && normalizedCampaignId.length === ReplyLogReader.Settings.Zero) {
      throw new RangeError(ReplyLogReader.Settings.Messages.InvalidCampaignId);
    }

    ReplyLogReader.#validatePlainObject(filters, ReplyLogReader.Settings.Messages.InvalidFilters);
    const {
      turn = null,
      last = null,
      stages = null,
      actions = null,
      character = null,
      errorsOnly = false,
      includeBackups = false,
    } = filters;

    ReplyLogReader.#validateBoolean(errorsOnly, ReplyLogReader.Settings.Messages.InvalidBooleanOption);
    ReplyLogReader.#validateBoolean(includeBackups, ReplyLogReader.Settings.Messages.InvalidBooleanOption);

    if (last !== null && (!Number.isSafeInteger(last) || last <= ReplyLogReader.Settings.Zero)) {
      throw new RangeError(ReplyLogReader.Settings.Messages.InvalidLastFilter);
    }
    if (character !== null && typeof character !== ReplyLogReader.Settings.TypeNames.String) {
      throw new TypeError(ReplyLogReader.Settings.Messages.InvalidCharacterFilter);
    }

    const parsedTurn = turn === null ? null : ReplyLogReader.#parseTurnFilter(turn);
    const stageSet = ReplyLogReader.#normalizeEnumSet(
      stages,
      SpendStage,
      ReplyLogReader.Settings.Messages.InvalidStagesFilter,
    );
    const actionSet = ReplyLogReader.#normalizeEnumSet(
      actions,
      ReplyLogAction,
      ReplyLogReader.Settings.Messages.InvalidActionsFilter,
    );
    const characterNeedle = character !== null && character.trim().length > ReplyLogReader.Settings.Zero
      ? character.trim().toLowerCase()
      : null;

    const indexed = this.#indexCampaigns({ includeBackups });
    const campaign = indexed.campaigns.find((item) => item.campaignId === normalizedCampaignId) ?? null;
    const records = indexed.recordsByCampaign.get(normalizedCampaignId) ?? [];

    const rawEntries = [];
    const runGroups = new Map();
    for (const recordItem of records) {
      const record = recordItem.record;
      const normalizedRunId = typeof record.runId === ReplyLogReader.Settings.TypeNames.String
        && record.runId.trim().length > ReplyLogReader.Settings.Zero
        ? record.runId.trim()
        : null;
      const recordSeq = Number.isSafeInteger(record.turnSeq) ? record.turnSeq : null;
      const recordTimestamp = typeof record.timestamp === ReplyLogReader.Settings.TypeNames.String
        ? record.timestamp
        : null;

      if (normalizedRunId !== null) {
        let group = runGroups.get(normalizedRunId);
        if (group === undefined) {
          group = {
            runId: normalizedRunId,
            turnSeq: recordSeq,
            timestamp: recordTimestamp,
            turn: null,
            calls: [],
          };
          runGroups.set(normalizedRunId, group);
          rawEntries.push(group);
        }
        if (record.type === ReplyLogRecordType.Turn) {
          group.turn = record;
          if (recordSeq !== null) {
            group.turnSeq = recordSeq;
          }
        } else {
          group.calls.push(record);
          if (group.turnSeq === null && recordSeq !== null) {
            group.turnSeq = recordSeq;
          }
        }
        if (group.timestamp === null && recordTimestamp !== null) {
          group.timestamp = recordTimestamp;
        }
      } else {
        rawEntries.push({
          runId: null,
          turnSeq: recordSeq,
          timestamp: recordTimestamp,
          turn: record.type === ReplyLogRecordType.Turn ? record : null,
          calls: record.type === ReplyLogRecordType.Call ? [record] : [],
        });
      }
    }

    const filteredEntries = [];
    for (const entry of rawEntries) {
      if (parsedTurn !== null) {
        let turnFilterMatches = false;
        if (parsedTurn.kind === ReplyLogReader.Settings.TurnFilterKinds.Exact) {
          turnFilterMatches = entry.turnSeq === parsedTurn.seq
            || entry.turn?.turnSeq === parsedTurn.seq
            || entry.calls.some((call) => call.turnSeq === parsedTurn.seq);
        } else if (parsedTurn.kind === ReplyLogReader.Settings.TurnFilterKinds.Range) {
          const matchesSeqRange = (seqValue) => Number.isSafeInteger(seqValue)
            && seqValue >= parsedTurn.from
            && seqValue <= parsedTurn.to;
          turnFilterMatches = matchesSeqRange(entry.turnSeq)
            || matchesSeqRange(entry.turn?.turnSeq)
            || entry.calls.some((call) => matchesSeqRange(call.turnSeq));
        } else {
          turnFilterMatches = entry.runId !== null && entry.runId.toLowerCase().startsWith(parsedTurn.prefix);
        }
        if (!turnFilterMatches) {
          continue;
        }
      }

      const survivingCalls = entry.calls.filter((call) => {
        if (stageSet !== null && !stageSet.has(call.stage)) {
          return false;
        }
        if (actionSet !== null && !actionSet.has(call.action)) {
          return false;
        }
        if (characterNeedle !== null) {
          const callChar = typeof call.characterName === ReplyLogReader.Settings.TypeNames.String
            ? call.characterName.toLowerCase()
            : ReplyLogReader.Settings.EmptyString;
          if (!callChar.includes(characterNeedle)) {
            return false;
          }
        }
        if (errorsOnly && !ReplyLogReader.#isCallError(call)) {
          return false;
        }
        return true;
      });

      const turnMatchesAction = actionSet === null
        || (entry.turn !== null && actionSet.has(entry.turn.action));
      const turnMatchesErrors = !errorsOnly
        || (entry.turn !== null && ReplyLogReader.#isTurnError(entry.turn));
      const turnMatchesEntryFilters = entry.turn !== null
        && stageSet === null
        && characterNeedle === null
        && turnMatchesAction
        && turnMatchesErrors;

      if (survivingCalls.length === ReplyLogReader.Settings.Zero && !turnMatchesEntryFilters) {
        continue;
      }

      filteredEntries.push(Object.freeze({
        runId: entry.runId,
        turnSeq: entry.turnSeq,
        timestamp: entry.timestamp,
        turn: entry.turn,
        calls: Object.freeze(survivingCalls),
      }));
    }

    const slicedEntries = last !== null
      ? filteredEntries.slice(-last)
      : filteredEntries;

    return Object.freeze({
      campaign,
      entries: Object.freeze(slicedEntries),
      backupFileCount: campaign?.backupFileCount ?? ReplyLogReader.Settings.Zero,
      corruptLineCount: indexed.corruptLineCount,
      includeBackups,
    });
  }

  /**
   * @param {Readonly<{campaigns: readonly Readonly<Record<string, unknown>>[], corruptLineCount?: number}> | readonly Readonly<Record<string, unknown>>[]} listResult
   * @param {{markdown?: boolean}} [options]
   * @returns {string}
   * @throws {TypeError}
   */
  static formatCampaignList(listResult, options = {}) {
    ReplyLogReader.#validatePlainObject(options, ReplyLogReader.Settings.Messages.OptionsNotObject);
    const { markdown = false } = options;
    ReplyLogReader.#validateBoolean(markdown, ReplyLogReader.Settings.Messages.InvalidBooleanOption);

    let campaigns;
    let corruptLineCount = ReplyLogReader.Settings.Zero;
    if (Array.isArray(listResult)) {
      campaigns = listResult;
    } else if (
      listResult !== null
      && typeof listResult === ReplyLogReader.Settings.TypeNames.Object
      && Array.isArray(listResult.campaigns)
    ) {
      campaigns = listResult.campaigns;
      if (Number.isSafeInteger(listResult.corruptLineCount) && listResult.corruptLineCount > ReplyLogReader.Settings.Zero) {
        corruptLineCount = listResult.corruptLineCount;
      }
    } else {
      throw new TypeError(ReplyLogReader.Settings.Messages.InvalidListResult);
    }

    const settings = ReplyLogReader.Settings;
    if (campaigns.length === settings.Zero) {
      const emptyLines = [settings.NoLogsMessage];
      ReplyLogReader.#appendFooterLines(emptyLines, {
        backupFileCount: settings.Zero,
        includeBackups: true,
        corruptLineCount,
      });
      return emptyLines.join(settings.Newline);
    }

    const headers = [
      settings.Columns.ShortId,
      settings.Columns.Title,
      settings.Columns.Turns,
      settings.Columns.Calls,
      settings.Columns.Errors,
      settings.Columns.Cost,
      settings.Columns.Cache,
      settings.Columns.Size,
      settings.Columns.LastActivity,
    ];

    const rows = campaigns.map((campaign) => {
      const titleText = typeof campaign.title === settings.TypeNames.String && campaign.title.length > settings.Zero
        ? campaign.title
        : settings.UntitledLabel;
      const backupSuffix = campaign.backupFileCount > settings.Zero
        ? `${settings.BackupCountPrefix}${campaign.backupFileCount}${campaign.backupFileCount === settings.One ? settings.BackupCountSuffixSingle : settings.BackupCountSuffixPlural}`
        : settings.EmptyString;
      const rawByteCount = campaign.totalBytes ?? settings.Zero;
      let formattedSize;
      if (rawByteCount < settings.Kilobyte) {
        formattedSize = `${rawByteCount}${settings.BytesUnit}`;
      } else if (rawByteCount < settings.Megabyte) {
        formattedSize = `${(rawByteCount / settings.Kilobyte).toFixed(settings.SizeFractionDigits)}${settings.KilobytesUnit}`;
      } else {
        formattedSize = `${(rawByteCount / settings.Megabyte).toFixed(settings.SizeFractionDigits)}${settings.MegabytesUnit}`;
      }
      const sizeText = `${formattedSize}${backupSuffix}`;
      let cacheCell = settings.Dash;
      if (campaign.hasCacheTelemetry === true) {
        const safeCached = ReplyLogReader.#isNonNegativeFiniteNumber(campaign.totalCachedTokens)
          ? campaign.totalCachedTokens
          : settings.Zero;
        const safeMeasured = ReplyLogReader.#isNonNegativeFiniteNumber(campaign.measuredPromptTokens)
          ? campaign.measuredPromptTokens
          : settings.Zero;
        const safeWrite = ReplyLogReader.#isNonNegativeFiniteNumber(campaign.totalCacheWriteTokens)
          ? campaign.totalCacheWriteTokens
          : settings.Zero;
        const baseCache = safeMeasured > settings.Zero
          ? `${safeCached}${settings.Slash}${safeMeasured}${settings.CachePercentOpen}${Math.round((safeCached / safeMeasured) * settings.PercentMultiplier)}${settings.CachePercentClose}`
          : String(safeCached);
        cacheCell = safeWrite > settings.Zero
          ? `${baseCache}${settings.CacheWriteSummaryPrefix}${safeWrite}`
          : baseCache;
      }
      return [
        String(campaign.shortId ?? settings.Dash),
        titleText,
        String(campaign.turnsCount ?? settings.Zero),
        String(campaign.callsCount ?? settings.Zero),
        String(campaign.errorsCount ?? settings.Zero),
        ReplyLogReader.#formatUsd(campaign.totalCostUsd ?? settings.Zero),
        cacheCell,
        sizeText,
        String(campaign.lastTimestamp ?? settings.Dash),
      ];
    });

    const lines = [];
    if (markdown) {
      const escapeCell = (cellValue) => cellValue.replace(settings.PipePattern, settings.EscapedPipe);
      lines.push(`${settings.MarkdownRowPrefix}${headers.join(settings.MarkdownCellSeparator)}${settings.MarkdownRowSuffix}`);
      lines.push(
        `${settings.MarkdownRowPrefix}${headers.map(() => settings.MarkdownTableDividerCell).join(settings.MarkdownCellSeparator)}${settings.MarkdownRowSuffix}`,
      );
      for (const row of rows) {
        lines.push(`${settings.MarkdownRowPrefix}${row.map(escapeCell).join(settings.MarkdownCellSeparator)}${settings.MarkdownRowSuffix}`);
      }
    } else {
      const columnWidths = headers.map((headerText, columnIndex) => {
        let maxWidth = headerText.length;
        for (const row of rows) {
          if (row[columnIndex].length > maxWidth) {
            maxWidth = row[columnIndex].length;
          }
        }
        return maxWidth;
      });
      const formatPlainRow = (cells) => cells
        .map((cellText, columnIndex) => cellText.padEnd(columnWidths[columnIndex]))
        .join(settings.TableColumnGap)
        .trimEnd();
      lines.push(formatPlainRow(headers));
      lines.push(formatPlainRow(columnWidths.map((width) => settings.Dash.repeat(width))));
      for (const row of rows) {
        lines.push(formatPlainRow(row));
      }
    }

    ReplyLogReader.#appendFooterLines(lines, {
      backupFileCount: settings.Zero,
      includeBackups: true,
      corruptLineCount,
    });
    return lines.join(settings.Newline);
  }

  /**
   * @param {Readonly<{campaign?: Readonly<Record<string, unknown>> | null, entries: readonly Readonly<Record<string, unknown>>[], backupFileCount?: number, corruptLineCount?: number, includeBackups?: boolean}>} queryResult
   * @param {{markdown?: boolean, includeRaw?: boolean, includePrompts?: boolean, includeThinking?: boolean}} [options]
   * @returns {string}
   * @throws {TypeError}
   */
  static formatTimeline(queryResult, options = {}) {
    ReplyLogReader.#validatePlainObject(queryResult, ReplyLogReader.Settings.Messages.InvalidQueryResult);
    if (!Array.isArray(queryResult.entries)) {
      throw new TypeError(ReplyLogReader.Settings.Messages.InvalidQueryResult);
    }
    ReplyLogReader.#validatePlainObject(
      options,
      ReplyLogReader.Settings.Messages.OptionsNotObject,
      ReplyLogReader.Settings.FormatTimelineOptionKeys,
    );
    const {
      markdown = false,
      includeRaw = false,
      includePrompts = false,
      includeThinking = false,
    } = options;
    ReplyLogReader.#validateBoolean(markdown, ReplyLogReader.Settings.Messages.InvalidBooleanOption);
    ReplyLogReader.#validateBoolean(includeRaw, ReplyLogReader.Settings.Messages.InvalidBooleanOption);
    ReplyLogReader.#validateBoolean(includePrompts, ReplyLogReader.Settings.Messages.InvalidBooleanOption);
    ReplyLogReader.#validateBoolean(includeThinking, ReplyLogReader.Settings.Messages.InvalidBooleanOption);

    const settings = ReplyLogReader.Settings;
    const lines = [];
    const campaign = queryResult.campaign ?? null;
    if (campaign !== null) {
      const titleText = typeof campaign.title === settings.TypeNames.String && campaign.title.length > settings.Zero
        ? campaign.title
        : settings.UntitledLabel;
      const campaignHeader = `${titleText} ${settings.OpenParen}${campaign.shortId}${settings.CloseParen}`;
      if (markdown) {
        lines.push(`${settings.MarkdownH1Prefix}${campaignHeader}`);
      } else {
        lines.push(`${settings.CampaignHeaderPrefix}${campaignHeader}`);
      }
    }

    if (queryResult.entries.length === settings.Zero) {
      lines.push(settings.NoEntriesMessage);
      ReplyLogReader.#appendFooterLines(lines, {
        backupFileCount: queryResult.backupFileCount ?? settings.Zero,
        includeBackups: queryResult.includeBackups === true,
        corruptLineCount: queryResult.corruptLineCount ?? settings.Zero,
      });
      return lines.join(settings.Newline);
    }

    for (const entry of queryResult.entries) {
      if (lines.length > settings.Zero) {
        lines.push(settings.EmptyString);
      }
      const turn = entry.turn ?? null;
      const calls = Array.isArray(entry.calls) ? entry.calls : [];

      if (turn !== null) {
        const seqLabel = turn.turnSeq ?? settings.UnknownSeqLabel;
        const actionLabel = ReplyLogReader.#formatEnumLabel(ReplyLogAction, turn.action);
        const statusLabel = ReplyLogReader.#formatEnumLabel(ReplyLogTurnStatus, turn.status);
        let sceneSummary;
        if (turn.scene === null || turn.scene === undefined) {
          sceneSummary = settings.SceneUnavailableLabel;
        } else {
          const changedSuffix = turn.scene.changed === true ? settings.SceneChangedMarker : settings.EmptyString;
          const placeSuffix =
            typeof turn.scene.placeType === settings.TypeNames.String && turn.scene.placeType.length > settings.Zero
              ? `${settings.PipeSeparator}${settings.ScenePlacePrefix}${turn.scene.placeType}`
              : settings.EmptyString;
          sceneSummary = `${settings.SceneWordPrefix}${turn.scene.number ?? settings.UnknownSeqLabel}${changedSuffix}${settings.ColonSpace}`
            + `${turn.scene.type ?? settings.Dash}${settings.PipeSeparator}${turn.scene.location ?? settings.Dash}${settings.PipeSeparator}`
            + `${settings.SceneDayPrefix}${turn.scene.day ?? settings.UnknownSeqLabel} ${settings.OpenParen}${turn.scene.timeLabel ?? settings.Dash}${settings.CloseParen}${settings.PipeSeparator}`
            + `${settings.SceneStylePrefix}${turn.scene.style ?? settings.Dash}${placeSuffix}`;
        }

        if (markdown) {
          const truncBadge = turn.truncated === true ? settings.MarkdownTruncatedMarker : settings.EmptyString;
          lines.push(`${settings.MarkdownH2Prefix}${settings.TurnHeaderPrefix}${seqLabel} ${settings.OpenParen}${actionLabel}${settings.CloseParen} ${settings.Dash} ${statusLabel}${truncBadge}`);
          lines.push(`${turn.timestamp ?? settings.Dash}${settings.PipeSeparator}${sceneSummary}`);
        } else {
          const truncBadge = turn.truncated === true ? settings.TruncatedMarker : settings.EmptyString;
          lines.push(
            `${settings.TurnHeaderPrefix}${seqLabel} ${settings.OpenBracket}${actionLabel}${settings.CloseBracket}${settings.PipeSeparator}`
            + `${turn.timestamp ?? settings.Dash}${settings.PipeSeparator}${sceneSummary}${settings.PipeSeparator}${statusLabel}${truncBadge}`,
          );
        }

        if (typeof turn.playerInput === settings.TypeNames.String && turn.playerInput.length > settings.Zero) {
          lines.push(`${markdown ? settings.MarkdownPlayerLabel : settings.PlayerLabel}${turn.playerInput}`);
        }
        if (typeof turn.oocNudge === settings.TypeNames.String && turn.oocNudge.length > settings.Zero) {
          lines.push(`${markdown ? settings.MarkdownOocLabel : settings.OocLabel}${turn.oocNudge}`);
        }

        if (turn.director === null || turn.director === undefined) {
          lines.push(settings.DirectorNotReachedLabel);
        } else {
          const responders = Array.isArray(turn.director.responders) && turn.director.responders.length > settings.Zero
            ? turn.director.responders.join(settings.Comma + settings.Space)
            : settings.Dash;
          if (turn.director.missed === true) {
            lines.push(`${settings.DirectorLabel}${settings.DirectorMissedLabel} ${settings.DirectorRespondersPrefix}${responders}`);
          } else {
            lines.push(
              `${settings.DirectorLabel}${settings.DirectorIntentPrefix}${turn.director.intent ?? settings.EmptyString}${settings.PipeSeparator}`
              + `${settings.DirectorSituationPrefix}${turn.director.situation ?? settings.EmptyString}${settings.PipeSeparator}`
              + `${settings.DirectorRespondersPrefix}${responders}`,
            );
          }
        }

        if (Array.isArray(turn.beats)) {
          for (const beat of turn.beats) {
            const speakerLabel = typeof beat.speakerName === settings.TypeNames.String && beat.speakerName.length > settings.Zero
              ? beat.speakerName
              : ReplyLogReader.#formatEnumLabel(SpeakerType, beat.speakerType);
            if (markdown) {
              lines.push(`${settings.MarkdownBoldOpen}${speakerLabel}${settings.MarkdownBoldClose}${beat.text ?? settings.EmptyString}`);
            } else {
              lines.push(`${settings.IndentTwo}${speakerLabel}${settings.ColonSpace}${beat.text ?? settings.EmptyString}`);
            }
            if (typeof beat.thoughts === settings.TypeNames.String && beat.thoughts.length > settings.Zero) {
              lines.push(`${markdown ? settings.MarkdownQuotePrefix : settings.IndentFour}${settings.ThoughtsTag}${beat.thoughts}`);
            }
            if (typeof beat.next === settings.TypeNames.String && beat.next.length > settings.Zero) {
              lines.push(`${markdown ? settings.MarkdownQuotePrefix : settings.IndentFour}${settings.NextTag}${beat.next}`);
            }
          }
        }

        if (
          turn.pedant !== null
          && turn.pedant !== undefined
          && (turn.pedant.ran === true || (turn.pedant.error !== null && turn.pedant.error !== undefined))
        ) {
          const pedantBody = turn.pedant.error !== null && turn.pedant.error !== undefined
            ? `${settings.ErrorPrefix}${turn.pedant.error}`
            : `${turn.pedant.findingsCount}${turn.pedant.findingsCount === settings.One ? settings.FindingsSingleSuffix : settings.FindingsPluralSuffix}`;
          lines.push(`${settings.PedantLabel}${pedantBody}`);
        }
        if (
          turn.scribe !== null
          && turn.scribe !== undefined
          && (turn.scribe.ran === true || (turn.scribe.error !== null && turn.scribe.error !== undefined))
        ) {
          const scribeBody = turn.scribe.error !== null && turn.scribe.error !== undefined
            ? `${settings.ErrorPrefix}${turn.scribe.error}`
            : `${settings.ScribeOpsPrefix}${turn.scribe.operationsAdded}${settings.ScribeOpsSuffix}${turn.scribe.scenesAdded}${settings.ScribeScenesSuffix}${turn.scribe.refusedCount}${settings.ScribeRefusedSuffix}`;
          lines.push(`${settings.ScribeLabel}${scribeBody}`);
        }
        if (Array.isArray(turn.warnings) && turn.warnings.length > settings.Zero) {
          lines.push(`${settings.WarningsLabel}${turn.warnings.join(settings.Comma + settings.Space)}`);
        }
        if (typeof turn.errorMessage === settings.TypeNames.String && turn.errorMessage.length > settings.Zero) {
          lines.push(`${settings.TurnErrorLabel}${turn.errorMessage}`);
        }
      } else {
        const firstCall = calls[settings.Zero] ?? null;
        let headerLabel = settings.UntitledLabel;
        if (firstCall !== null) {
          headerLabel = firstCall.action !== null && firstCall.action !== undefined
            ? ReplyLogReader.#formatEnumLabel(ReplyLogAction, firstCall.action)
            : ReplyLogReader.#formatEnumLabel(SpendStage, firstCall.stage);
        }
        const runPart = entry.runId !== null
          ? `${settings.RunPrefix}${entry.runId.slice(settings.Zero, settings.ShortRunIdLength)}${settings.RunSuffix}`
          : settings.EmptyString;
        const callCountText = `${calls.length}${calls.length === settings.One ? settings.CallSingleSuffix : settings.CallPluralSuffix}`;
        if (markdown) {
          lines.push(`${settings.MarkdownH2Prefix}${headerLabel}${runPart}`);
          lines.push(`${entry.timestamp ?? settings.Dash}${settings.PipeSeparator}${callCountText}`);
        } else {
          lines.push(`${headerLabel}${runPart}${settings.PipeSeparator}${entry.timestamp ?? settings.Dash}${settings.PipeSeparator}${callCountText}`);
        }
      }

      if (calls.length > settings.Zero) {
        if (markdown) {
          const callHeaders = [
            settings.Columns.Stage,
            settings.Columns.Model,
            settings.Columns.Sampling,
            settings.Columns.Tokens,
            settings.Columns.Duration,
            settings.Columns.Cost,
            settings.Columns.Status,
            settings.Columns.Attempt,
          ];
          lines.push(`${settings.MarkdownRowPrefix}${callHeaders.join(settings.MarkdownCellSeparator)}${settings.MarkdownRowSuffix}`);
          lines.push(
            `${settings.MarkdownRowPrefix}${callHeaders.map(() => settings.MarkdownTableDividerCell).join(settings.MarkdownCellSeparator)}${settings.MarkdownRowSuffix}`,
          );
          for (const call of calls) {
            const cells = ReplyLogReader.#formatCallCells(call).map((cell) => cell
              .replace(settings.PipePattern, settings.EscapedPipe)
              .replace(settings.LineBreakPattern, settings.Space));
            lines.push(`${settings.MarkdownRowPrefix}${cells.join(settings.MarkdownCellSeparator)}${settings.MarkdownRowSuffix}`);
          }

          for (const call of calls) {
            const hasCallError = typeof call.errorMessage === settings.TypeNames.String && call.errorMessage.length > settings.Zero;
            const hasThinking = ReplyLogReader.#hasThinking(call);
            if (!hasCallError && !includeRaw && !includePrompts && !(includeThinking && hasThinking)) {
              continue;
            }
            const stageLabel = ReplyLogReader.#formatEnumLabel(SpendStage, call.stage);
            const stageHeader = typeof call.characterName === settings.TypeNames.String && call.characterName.length > settings.Zero
              ? `${stageLabel} ${settings.OpenParen}${call.characterName}${settings.CloseParen}`
              : stageLabel;
            lines.push(`${settings.MarkdownH4Prefix}${stageHeader} ${settings.EmDash} ${String(call.model ?? settings.Dash)}`);
            if (hasCallError) {
              lines.push(`${settings.ErrorPrefix}${call.errorMessage}`);
            }
            if (includeRaw) {
              const rawText = typeof call.reply === settings.TypeNames.String && call.reply.length > settings.Zero
                ? call.reply
                : settings.EmptyReplyLabel;
              const rawFence = ReplyLogReader.#fenceForText(rawText);
              lines.push(settings.RawLabel);
              lines.push(rawFence);
              lines.push(rawText);
              lines.push(rawFence);
            }
            if (includeThinking && hasThinking) {
              const thinkingFence = ReplyLogReader.#fenceForText(call.reasoning);
              lines.push(settings.ThinkingLabel);
              lines.push(thinkingFence);
              lines.push(call.reasoning);
              lines.push(thinkingFence);
            }
            if (includePrompts) {
              if (!Array.isArray(call.requestMessages)) {
                lines.push(`${settings.PromptsLabel} ${settings.PromptsNotLoggedLabel}`);
              } else {
                lines.push(settings.PromptsLabel);
                for (const message of call.requestMessages) {
                  const contentText = ReplyLogReader.#formatMessageContent(message.content);
                  const promptFence = ReplyLogReader.#fenceForText(contentText);
                  lines.push(`${settings.OpenBracket}${message.role}${settings.CloseBracket}`);
                  lines.push(promptFence);
                  lines.push(contentText);
                  lines.push(promptFence);
                }
              }
            }
          }
        } else {
          for (const call of calls) {
            const cells = ReplyLogReader.#formatCallCells(call);
            const errorSuffix = typeof call.errorMessage === settings.TypeNames.String && call.errorMessage.length > settings.Zero
              ? `${settings.PipeSeparator}${settings.ErrorPrefix}${call.errorMessage}`
              : settings.EmptyString;
            lines.push(`${settings.IndentTwo}${cells.join(settings.PipeSeparator)}${errorSuffix}`);
            if (turn === null && !includeRaw && typeof call.reply === settings.TypeNames.String && call.reply.length > settings.Zero) {
              const singleLine = call.reply.replace(settings.WhitespaceRunPattern, settings.Space).trim();
              const preview = singleLine.length > settings.RawPreviewMaxLength
                ? `${singleLine.slice(settings.Zero, settings.RawPreviewMaxLength)}${settings.Dash}`
                : singleLine;
              lines.push(`${settings.IndentFour}${preview}`);
            }
            if (includeRaw) {
              const rawText = typeof call.reply === settings.TypeNames.String && call.reply.length > settings.Zero
                ? call.reply
                : settings.EmptyReplyLabel;
              lines.push(`${settings.IndentFour}${settings.RawLabel} ${rawText}`);
            }
            if (includeThinking && ReplyLogReader.#hasThinking(call)) {
              lines.push(`${settings.IndentFour}${settings.ThinkingLabel} ${call.reasoning}`);
            }
            if (includePrompts) {
              if (!Array.isArray(call.requestMessages)) {
                lines.push(`${settings.IndentFour}${settings.PromptsLabel} ${settings.PromptsNotLoggedLabel}`);
              } else {
                lines.push(`${settings.IndentFour}${settings.PromptsLabel}`);
                for (const message of call.requestMessages) {
                  const contentText = ReplyLogReader.#formatMessageContent(message.content);
                  lines.push(`${settings.IndentFour}${settings.IndentTwo}${settings.OpenBracket}${message.role}${settings.CloseBracket} ${contentText}`);
                }
              }
            }
          }
        }
      }
    }

    ReplyLogReader.#appendFooterLines(lines, {
      backupFileCount: queryResult.backupFileCount ?? settings.Zero,
      includeBackups: queryResult.includeBackups === true,
      corruptLineCount: queryResult.corruptLineCount ?? settings.Zero,
    });
    return lines.join(settings.Newline);
  }

  /**
   * @param {readonly string[]} argv
   * @returns {Readonly<{help: boolean, dir: string | null, campaign: string | null, turn: string | null, last: number | null, stages: ReadonlySet<string> | null, actions: ReadonlySet<string> | null, character: string | null, errorsOnly: boolean, raw: boolean, prompts: boolean, thinking: boolean, markdown: boolean, json: boolean, includeBackups: boolean}>}
   * @throws {TypeError | RangeError}
   */
  static parseArgs(argv) {
    const settings = ReplyLogReader.Settings;
    const flags = settings.Flags;
    if (!Array.isArray(argv)) {
      throw new TypeError(settings.Messages.ArgvMustBeArray);
    }
    for (const item of argv) {
      if (typeof item !== settings.TypeNames.String) {
        throw new TypeError(settings.Messages.ArgvItemsMustBeStrings);
      }
    }

    const helpFlags = [flags.Help, flags.HelpShort];
    const valueFlags = [
      flags.Campaign,
      flags.CampaignShort,
      flags.Turn,
      flags.TurnShort,
      flags.Last,
      flags.LastShort,
      flags.Stage,
      flags.Action,
      flags.Character,
      flags.Dir,
    ];
    const booleanFlags = [
      flags.Errors,
      flags.Raw,
      flags.Prompts,
      flags.Thinking,
      flags.Markdown,
      flags.Json,
      flags.AllBackups,
    ];
    const knownFlags = [...helpFlags, ...valueFlags, ...booleanFlags];

    const canonicalName = (arg) => {
      if (arg === flags.CampaignShort) {
        return flags.Campaign;
      }
      if (arg === flags.TurnShort) {
        return flags.Turn;
      }
      if (arg === flags.LastShort) {
        return flags.Last;
      }
      if (arg === flags.HelpShort) {
        return flags.Help;
      }
      return arg;
    };

    let help = false;
    let dir = null;
    let campaign = null;
    let turn = null;
    let last = null;
    let stages = null;
    let actions = null;
    let character = null;
    let errorsOnly = false;
    let raw = false;
    let prompts = false;
    let thinking = false;
    let markdown = false;
    let json = false;
    let includeBackups = false;
    const seenFlags = new Set();

    for (let index = settings.Zero; index < argv.length; index += settings.One) {
      const arg = argv[index];
      if (!arg.startsWith(settings.FlagPrefix)) {
        throw new RangeError(`${settings.Messages.UnexpectedPositionalPrefix}${arg}`);
      }
      if (!knownFlags.includes(arg)) {
        throw new RangeError(`${settings.Messages.UnknownFlagPrefix}${arg}`);
      }
      const canonical = canonicalName(arg);
      if (seenFlags.has(canonical)) {
        throw new RangeError(`${settings.Messages.DuplicateFlagPrefix}${canonical}`);
      }
      seenFlags.add(canonical);

      if (canonical === flags.Help) {
        help = true;
      } else if (canonical === flags.Errors) {
        errorsOnly = true;
      } else if (canonical === flags.Raw) {
        raw = true;
      } else if (canonical === flags.Prompts) {
        prompts = true;
      } else if (canonical === flags.Thinking) {
        thinking = true;
      } else if (canonical === flags.Markdown) {
        markdown = true;
      } else if (canonical === flags.Json) {
        json = true;
      } else if (canonical === flags.AllBackups) {
        includeBackups = true;
      } else {
        const nextValue = argv[index + settings.One];
        if (
          typeof nextValue !== settings.TypeNames.String
          || nextValue.trim().length === settings.Zero
          || knownFlags.includes(nextValue.trim())
        ) {
          throw new RangeError(`${settings.Messages.MissingFlagValuePrefix}${arg}`);
        }
        index += settings.One;
        const trimmedValue = nextValue.trim();

        if (canonical === flags.Dir) {
          dir = trimmedValue;
        } else if (canonical === flags.Campaign) {
          campaign = trimmedValue;
        } else if (canonical === flags.Character) {
          character = trimmedValue;
        } else if (canonical === flags.Turn) {
          ReplyLogReader.#parseTurnFilter(trimmedValue);
          turn = trimmedValue;
        } else if (canonical === flags.Last) {
          if (!settings.PositiveIntegerPattern.test(trimmedValue)) {
            throw new RangeError(`${settings.Messages.InvalidLastArgPrefix}${trimmedValue}`);
          }
          const parsedLast = Number.parseInt(trimmedValue, settings.Ten);
          if (!Number.isSafeInteger(parsedLast) || parsedLast <= settings.Zero) {
            throw new RangeError(`${settings.Messages.InvalidLastArgPrefix}${trimmedValue}`);
          }
          last = parsedLast;
        } else if (canonical === flags.Stage) {
          stages = ReplyLogReader.#parseCsvEnumFlag(trimmedValue, SpendStage, flags.Stage);
        } else {
          actions = ReplyLogReader.#parseCsvEnumFlag(trimmedValue, ReplyLogAction, flags.Action);
        }
      }
    }

    return Object.freeze({
      help,
      dir,
      campaign,
      turn,
      last,
      stages,
      actions,
      character,
      errorsOnly,
      raw,
      prompts,
      thinking,
      markdown,
      json,
      includeBackups,
    });
  }

  /**
   * @param {{includeBackups: boolean}} options
   * @returns {Readonly<{campaigns: readonly Readonly<{campaignId: string | null, shortId: string, title: string | null, turnsCount: number, callsCount: number, errorsCount: number, totalCostUsd: number, totalPromptTokens: number, measuredPromptTokens: number, totalCachedTokens: number, totalCacheWriteTokens: number, hasCacheTelemetry: boolean, firstTimestamp: string | null, lastTimestamp: string | null, activeFiles: readonly string[], backupFileCount: number, totalBytes: number}>[], recordsByCampaign: Map<string | null, {record: Readonly<Record<string, unknown>>, readOrder: number}[]>, slugsByCampaign: Map<string | null, string[]>, corruptLineCount: number}>}
   * @throws {Error}
   */
  #indexCampaigns({ includeBackups }) {
    const settings = ReplyLogReader.Settings;
    let dirStats = null;
    try {
      dirStats = fs.lstatSync(this.#logDir);
    } catch (statError) {
      if (statError?.code === settings.EnoentCode) {
        return Object.freeze({
          campaigns: Object.freeze([]),
          recordsByCampaign: new Map(),
          slugsByCampaign: new Map(),
          corruptLineCount: settings.Zero,
        });
      }
      throw statError;
    }

    if (dirStats.isSymbolicLink() || !dirStats.isDirectory()) {
      return Object.freeze({
        campaigns: Object.freeze([]),
        recordsByCampaign: new Map(),
        slugsByCampaign: new Map(),
        corruptLineCount: settings.Zero,
      });
    }

    const baseGroups = new Map();
    const dirEntries = fs.readdirSync(this.#logDir);
    for (const entryName of dirEntries) {
      const nameMatch = settings.FileNamePattern.exec(entryName);
      if (nameMatch === null) {
        continue;
      }
      const fullPath = path.join(this.#logDir, entryName);
      let entryStats = null;
      try {
        entryStats = fs.lstatSync(fullPath);
      } catch {
        continue;
      }
      if (entryStats.isSymbolicLink() || !entryStats.isFile()) {
        continue;
      }
      const baseName = nameMatch[settings.One];
      const isBackup = nameMatch[settings.Two] !== undefined;
      const backupOrder = isBackup
        ? Number.parseInt(nameMatch[settings.Two], settings.Ten)
        : settings.ActiveBackupOrder;
      let group = baseGroups.get(baseName);
      if (group === undefined) {
        group = [];
        baseGroups.set(baseName, group);
      }
      group.push({
        entryName,
        baseName,
        fullPath,
        isBackup,
        backupOrder,
        size: entryStats.size,
      });
    }

    const sortedBaseNames = [...baseGroups.keys()].sort((left, right) => left.localeCompare(right));
    let corruptLineCount = settings.Zero;
    let readOrder = settings.Zero;
    const recordsByCampaign = new Map();
    const filesByCampaign = new Map();
    const backupCountsByBase = new Map();
    const baseNamesByCampaign = new Map();

    for (const baseName of sortedBaseNames) {
      const chain = baseGroups.get(baseName);
      chain.sort((left, right) => right.backupOrder - left.backupOrder);
      const backupCountForBase = chain.filter((fileItem) => fileItem.isBackup).length;
      backupCountsByBase.set(baseName, backupCountForBase);

      const filesToRead = includeBackups ? chain : chain.filter((fileItem) => !fileItem.isBackup);
      for (const fileItem of filesToRead) {
        let content = settings.EmptyString;
        try {
          content = fs.readFileSync(fileItem.fullPath, settings.Encoding);
        } catch {
          continue;
        }
        const lines = content.split(settings.LineSplitPattern);
        for (const rawLine of lines) {
          const trimmedLine = rawLine.trim();
          if (trimmedLine.length === settings.Zero) {
            continue;
          }
          let parsedRecord = null;
          try {
            parsedRecord = JSON.parse(trimmedLine);
          } catch {
            corruptLineCount += settings.One;
            continue;
          }
          if (
            parsedRecord === null
            || typeof parsedRecord !== settings.TypeNames.Object
            || Array.isArray(parsedRecord)
            || !ReplyLogRecordType.AllValues.includes(parsedRecord.type)
          ) {
            corruptLineCount += settings.One;
            continue;
          }

          const recordCampaignId = typeof parsedRecord.campaignId === settings.TypeNames.String
            && parsedRecord.campaignId.trim().length > settings.Zero
            ? parsedRecord.campaignId.trim()
            : null;

          let campaignRecords = recordsByCampaign.get(recordCampaignId);
          if (campaignRecords === undefined) {
            campaignRecords = [];
            recordsByCampaign.set(recordCampaignId, campaignRecords);
          }
          campaignRecords.push({
            record: parsedRecord,
            readOrder,
          });
          readOrder += settings.One;

          let campaignFiles = filesByCampaign.get(recordCampaignId);
          if (campaignFiles === undefined) {
            campaignFiles = new Map();
            filesByCampaign.set(recordCampaignId, campaignFiles);
          }
          campaignFiles.set(fileItem.entryName, fileItem);

          let campaignBases = baseNamesByCampaign.get(recordCampaignId);
          if (campaignBases === undefined) {
            campaignBases = new Set();
            baseNamesByCampaign.set(recordCampaignId, campaignBases);
          }
          campaignBases.add(baseName);
        }
      }
    }

    const campaigns = [];
    const slugsByCampaign = new Map();

    for (const [campaignId, rawRecordList] of recordsByCampaign.entries()) {
      rawRecordList.sort((left, right) => {
        const timeDelta = ReplyLogReader.#parseTimestampMs(left.record.timestamp)
          - ReplyLogReader.#parseTimestampMs(right.record.timestamp);
        if (timeDelta !== settings.Zero) {
          return timeDelta;
        }
        return left.readOrder - right.readOrder;
      });

      let shortId;
      if (campaignId === null) {
        shortId = settings.GeneralKey;
      } else {
        const alphanumericId = campaignId.replace(settings.NonAlphanumericPattern, settings.EmptyString).toLowerCase();
        shortId = alphanumericId.length > settings.Zero
          ? alphanumericId.slice(settings.Zero, settings.ShortIdLength)
          : crypto.createHash(settings.HashAlgorithm).update(campaignId).digest(settings.HashEncoding).slice(settings.Zero, settings.ShortIdLength);
      }

      let latestTitle = null;
      let turnsCount = settings.Zero;
      let callsCount = settings.Zero;
      let errorsCount = settings.Zero;
      let totalCostUsd = settings.Zero;
      let totalPromptTokens = settings.Zero;
      let measuredPromptTokens = settings.Zero;
      let totalCachedTokens = settings.Zero;
      let totalCacheWriteTokens = settings.Zero;
      let hasCacheTelemetry = false;
      let firstTimestamp = null;
      let lastTimestamp = null;

      for (const item of rawRecordList) {
        const record = item.record;
        if (
          typeof record.campaignTitle === settings.TypeNames.String
          && record.campaignTitle.trim().length > settings.Zero
        ) {
          latestTitle = record.campaignTitle.trim();
        }
        if (typeof record.timestamp === settings.TypeNames.String && record.timestamp.trim().length > settings.Zero) {
          if (firstTimestamp === null) {
            firstTimestamp = record.timestamp;
          }
          lastTimestamp = record.timestamp;
        }
        if (record.type === ReplyLogRecordType.Turn) {
          turnsCount += settings.One;
          if (ReplyLogReader.#isTurnError(record)) {
            errorsCount += settings.One;
          }
        } else {
          callsCount += settings.One;
          if (ReplyLogReader.#isCallError(record)) {
            errorsCount += settings.One;
          }
          if (
            record.usage !== null
            && typeof record.usage === settings.TypeNames.Object
            && !Array.isArray(record.usage)
          ) {
            if (
              typeof record.usage.costUsd === settings.TypeNames.Number
              && Number.isFinite(record.usage.costUsd)
            ) {
              totalCostUsd += record.usage.costUsd;
            }
            const validPrompt = ReplyLogReader.#isNonNegativeFiniteNumber(record.usage.promptTokens)
              ? record.usage.promptTokens
              : settings.Zero;
            totalPromptTokens += validPrompt;
            if (ReplyLogReader.#isNonNegativeFiniteNumber(record.usage.cachedTokens)) {
              totalCachedTokens += record.usage.cachedTokens;
              measuredPromptTokens += validPrompt;
              hasCacheTelemetry = true;
            }
            if (ReplyLogReader.#isNonNegativeFiniteNumber(record.usage.cacheWriteTokens)) {
              totalCacheWriteTokens += record.usage.cacheWriteTokens;
              hasCacheTelemetry = true;
            }
          }
        }
      }

      const resolvedTitle = campaignId === null
        ? (latestTitle ?? settings.GeneralTitle)
        : latestTitle;

      const campaignFileMap = filesByCampaign.get(campaignId) ?? new Map();
      const activeFiles = [];
      let totalBytes = settings.Zero;
      for (const fileItem of campaignFileMap.values()) {
        totalBytes += fileItem.size;
        if (!fileItem.isBackup) {
          activeFiles.push(fileItem.entryName);
        }
      }
      activeFiles.sort((left, right) => left.localeCompare(right));

      const campaignBases = baseNamesByCampaign.get(campaignId) ?? new Set();
      let backupFileCount = settings.Zero;
      const slugs = [];
      const shortSuffix = `${settings.Dash}${shortId}`;
      for (const baseName of campaignBases) {
        backupFileCount += backupCountsByBase.get(baseName) ?? settings.Zero;
        const baseWithoutExt = baseName.replace(settings.JsonlExtensionPattern, settings.EmptyString).toLowerCase();
        if (campaignId === null) {
          slugs.push(baseWithoutExt);
        } else if (baseWithoutExt.endsWith(shortSuffix)) {
          slugs.push(baseWithoutExt.slice(settings.Zero, baseWithoutExt.length - shortSuffix.length));
        } else if (settings.TrailingHashPattern.test(baseWithoutExt)) {
          const withoutHash = baseWithoutExt.replace(settings.TrailingHashPattern, settings.EmptyString);
          if (withoutHash.endsWith(shortSuffix)) {
            slugs.push(withoutHash.slice(settings.Zero, withoutHash.length - shortSuffix.length));
          } else {
            slugs.push(baseWithoutExt);
          }
        } else {
          slugs.push(baseWithoutExt);
        }
      }
      slugsByCampaign.set(campaignId, slugs);

      campaigns.push(Object.freeze({
        campaignId,
        shortId,
        title: resolvedTitle,
        turnsCount,
        callsCount,
        errorsCount,
        totalCostUsd,
        totalPromptTokens,
        measuredPromptTokens,
        totalCachedTokens,
        totalCacheWriteTokens,
        hasCacheTelemetry,
        firstTimestamp,
        lastTimestamp,
        activeFiles: Object.freeze(activeFiles),
        backupFileCount,
        totalBytes,
      }));
    }

    campaigns.sort((left, right) => {
      const timeDelta = ReplyLogReader.#parseTimestampMs(right.lastTimestamp)
        - ReplyLogReader.#parseTimestampMs(left.lastTimestamp);
      if (timeDelta !== settings.Zero) {
        return timeDelta;
      }
      return (left.campaignId ?? settings.EmptyString).localeCompare(right.campaignId ?? settings.EmptyString);
    });

    return Object.freeze({
      campaigns: Object.freeze(campaigns),
      recordsByCampaign,
      slugsByCampaign,
      corruptLineCount,
    });
  }

  /**
   * @param {unknown} value
   * @param {string} errorMessage
   * @param {readonly string[] | null} [allowedKeys]
   * @returns {void}
   * @throws {TypeError}
   */
  static #validatePlainObject(value, errorMessage, allowedKeys = null) {
    if (
      value === null
      || typeof value !== ReplyLogReader.Settings.TypeNames.Object
      || Array.isArray(value)
    ) {
      throw new TypeError(errorMessage);
    }
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) {
      throw new TypeError(errorMessage);
    }
    if (allowedKeys !== null) {
      if (Object.getOwnPropertySymbols(value).length > ReplyLogReader.Settings.Zero) {
        throw new TypeError(ReplyLogReader.Settings.Messages.OptionsSymbols);
      }
      for (const key of Object.keys(value)) {
        if (!allowedKeys.includes(key)) {
          throw new TypeError(`${ReplyLogReader.Settings.Messages.UnknownOptionKeyPrefix}${key}`);
        }
      }
    }
  }

  /**
   * @param {unknown} value
   * @param {string} errorMessage
   * @returns {void}
   * @throws {TypeError}
   */
  static #validateBoolean(value, errorMessage) {
    if (typeof value !== ReplyLogReader.Settings.TypeNames.Boolean) {
      throw new TypeError(errorMessage);
    }
  }

  /**
   * @param {unknown} timestamp
   * @returns {number}
   */
  static #parseTimestampMs(timestamp) {
    if (typeof timestamp !== ReplyLogReader.Settings.TypeNames.String) {
      return ReplyLogReader.Settings.Zero;
    }
    const parsed = Date.parse(timestamp);
    return Number.isFinite(parsed) ? parsed : ReplyLogReader.Settings.Zero;
  }

  /**
   * @param {Readonly<Record<string, unknown>>} callRecord
   * @returns {boolean}
   */
  static #isCallError(callRecord) {
    const settings = ReplyLogReader.Settings;
    return callRecord.status !== ReplyStatus.Ok
      || callRecord.finishReason === settings.DefaultFinishReasonLength
      || (typeof callRecord.attempt === settings.TypeNames.Number && callRecord.attempt > settings.One)
      || (callRecord.errorMessage !== null && callRecord.errorMessage !== undefined);
  }

  /**
   * @param {Readonly<Record<string, unknown>>} turnRecord
   * @returns {boolean}
   */
  static #isTurnError(turnRecord) {
    const settings = ReplyLogReader.Settings;
    const pedantError = turnRecord.pedant !== null
      && typeof turnRecord.pedant === settings.TypeNames.Object
      && turnRecord.pedant.error !== null
      && turnRecord.pedant.error !== undefined;
    const scribeError = turnRecord.scribe !== null
      && typeof turnRecord.scribe === settings.TypeNames.Object
      && turnRecord.scribe.error !== null
      && turnRecord.scribe.error !== undefined;
    return turnRecord.status !== ReplyLogTurnStatus.Committed
      || turnRecord.truncated === true
      || (Array.isArray(turnRecord.warnings) && turnRecord.warnings.length > settings.Zero)
      || pedantError
      || scribeError
      || (turnRecord.errorMessage !== null && turnRecord.errorMessage !== undefined);
  }

  /**
   * @param {string} turnText
   * @returns {Readonly<{kind: string, seq?: number, from?: number, to?: number, prefix?: string}>}
   * @throws {TypeError | RangeError}
   */
  static #parseTurnFilter(turnText) {
    const settings = ReplyLogReader.Settings;
    if (typeof turnText !== settings.TypeNames.String) {
      throw new TypeError(settings.Messages.InvalidTurnFilter);
    }
    const trimmed = turnText.trim();
    if (trimmed.length === settings.Zero) {
      throw new RangeError(settings.Messages.InvalidTurnFilter);
    }
    if (settings.NegativeIntegerPattern.test(trimmed)) {
      throw new RangeError(settings.Messages.InvalidTurnFilter);
    }
    if (settings.PositiveIntegerPattern.test(trimmed)) {
      const seq = Number.parseInt(trimmed, settings.Ten);
      if (!Number.isSafeInteger(seq) || seq <= settings.Zero) {
        throw new RangeError(settings.Messages.InvalidTurnFilter);
      }
      return Object.freeze({ kind: settings.TurnFilterKinds.Exact, seq });
    }
    const rangeMatch = settings.TurnRangePattern.exec(trimmed);
    if (rangeMatch !== null) {
      const from = Number.parseInt(rangeMatch[settings.One], settings.Ten);
      const to = Number.parseInt(rangeMatch[settings.Two], settings.Ten);
      if (
        !Number.isSafeInteger(from)
        || !Number.isSafeInteger(to)
        || from <= settings.Zero
        || to < from
      ) {
        throw new RangeError(settings.Messages.InvalidTurnFilter);
      }
      return Object.freeze({ kind: settings.TurnFilterKinds.Range, from, to });
    }
    return Object.freeze({ kind: settings.TurnFilterKinds.RunIdPrefix, prefix: trimmed.toLowerCase() });
  }

  /**
   * @param {string} rawCsv
   * @param {{label: (value: string) => string}} enumObject
   * @param {string} flagName
   * @returns {ReadonlySet<string>}
   * @throws {RangeError}
   */
  static #parseCsvEnumFlag(rawCsv, enumObject, flagName) {
    const settings = ReplyLogReader.Settings;
    const parts = rawCsv.split(settings.Comma).map((part) => part.trim());
    if (parts.length === settings.Zero || parts.some((part) => part.length === settings.Zero)) {
      throw new RangeError(`${settings.Messages.InvalidCsvFlagPrefix}${flagName}: ${rawCsv}`);
    }
    const resultSet = new Set();
    for (const part of parts) {
      enumObject.label(part);
      resultSet.add(part);
    }
    return resultSet;
  }

  /**
   * @param {ReadonlySet<string> | readonly string[] | null} filterValue
   * @param {{label: (value: string) => string}} enumObject
   * @param {string} errorMessage
   * @returns {Set<string> | null}
   * @throws {TypeError | RangeError}
   */
  static #normalizeEnumSet(filterValue, enumObject, errorMessage) {
    if (filterValue === null) {
      return null;
    }
    let items;
    if (filterValue instanceof Set) {
      items = [...filterValue];
    } else if (Array.isArray(filterValue)) {
      items = filterValue;
    } else {
      throw new TypeError(errorMessage);
    }
    if (items.length === ReplyLogReader.Settings.Zero) {
      throw new RangeError(errorMessage);
    }
    const normalized = new Set();
    for (const item of items) {
      if (typeof item !== ReplyLogReader.Settings.TypeNames.String) {
        throw new TypeError(errorMessage);
      }
      enumObject.label(item);
      normalized.add(item);
    }
    return normalized;
  }

  /**
   * @param {{label: (value: string) => string}} enumObject
   * @param {unknown} value
   * @returns {string}
   */
  static #formatEnumLabel(enumObject, value) {
    if (typeof value !== ReplyLogReader.Settings.TypeNames.String) {
      return ReplyLogReader.Settings.Dash;
    }
    try {
      return enumObject.label(value);
    } catch {
      return value;
    }
  }

  /**
   * @param {number} amount
   * @returns {string}
   */
  static #formatUsd(amount) {
    const settings = ReplyLogReader.Settings;
    if (typeof amount !== settings.TypeNames.Number || !Number.isFinite(amount) || amount === settings.Zero) {
      return settings.ZeroUsdLabel;
    }
    return `${settings.UsdPrefix}${amount.toFixed(settings.CostFractionDigits)}`;
  }

  /**
   * @param {Readonly<Record<string, unknown>>} call
   * @returns {boolean}
   */
  static #hasThinking(call) {
    return typeof call.reasoning === ReplyLogReader.Settings.TypeNames.String
      && call.reasoning.length > ReplyLogReader.Settings.Zero;
  }

  /**
   * @param {Readonly<Record<string, unknown>>} call
   * @returns {string[]}
   */
  static #formatCallCells(call) {
    const settings = ReplyLogReader.Settings;
    const stageLabel = ReplyLogReader.#formatEnumLabel(SpendStage, call.stage);
    const stageCell = typeof call.characterName === settings.TypeNames.String && call.characterName.length > settings.Zero
      ? `${stageLabel}${settings.OpenParen}${call.characterName}${settings.CloseParen}`
      : stageLabel;

    let samplingCell;
    if (call.sampling === null || typeof call.sampling !== settings.TypeNames.Object) {
      samplingCell = settings.SamplingUnavailable;
    } else {
      const sampling = call.sampling;
      samplingCell = [
        `${settings.TemperaturePrefix}${sampling.temperature ?? settings.Dash}`,
        `${settings.MinPPrefix}${sampling.minP ?? settings.Dash}`,
        `${settings.FrequencyPenaltyPrefix}${sampling.frequencyPenalty ?? settings.Dash}`,
        `${settings.PresencePenaltyPrefix}${sampling.presencePenalty ?? settings.Dash}`,
        `${settings.ReasoningPrefix}${sampling.reasoning ?? settings.Dash}`,
        `${settings.MaxTokensPrefix}${sampling.maxTokens ?? settings.Dash}`,
      ].join(settings.Space);
    }

    let tokensCell = settings.TokensUnavailable;
    let costCell = settings.Dash;
    if (
      call.usage !== null
      && typeof call.usage === settings.TypeNames.Object
      && !Array.isArray(call.usage)
    ) {
      tokensCell = `${call.usage.promptTokens ?? settings.Dash}${settings.Slash}${call.usage.completionTokens ?? settings.Dash}${settings.TokensUnit}`;
      const validPrompt =
        ReplyLogReader.#isNonNegativeFiniteNumber(call.usage.promptTokens)
        && call.usage.promptTokens > settings.Zero
          ? call.usage.promptTokens
          : settings.Zero;
      if (ReplyLogReader.#isNonNegativeFiniteNumber(call.usage.cachedTokens)) {
        if (validPrompt > settings.Zero) {
          tokensCell = `${tokensCell}${settings.CachedTokensPrefix}${call.usage.cachedTokens}${settings.CachePercentOpen}${Math.round((call.usage.cachedTokens / validPrompt) * settings.PercentMultiplier)}${settings.CachePercentClose}`;
        } else {
          tokensCell = `${tokensCell}${settings.CachedTokensPrefix}${call.usage.cachedTokens}`;
        }
      }
      if (ReplyLogReader.#isNonNegativeFiniteNumber(call.usage.cacheWriteTokens)) {
        tokensCell = `${tokensCell}${settings.CacheWriteTokensPrefix}${call.usage.cacheWriteTokens}`;
      }
      if (typeof call.usage.costUsd === settings.TypeNames.Number && Number.isFinite(call.usage.costUsd)) {
        costCell = ReplyLogReader.#formatUsd(call.usage.costUsd);
      }
    }
    if (typeof call.reasoningTokens === settings.TypeNames.Number && Number.isFinite(call.reasoningTokens)) {
      tokensCell = `${tokensCell}${settings.ThinkingTokensPrefix}${call.reasoningTokens}`;
    }
    if (typeof call.provider === settings.TypeNames.String && call.provider.length > settings.Zero) {
      tokensCell = `${tokensCell}${settings.ProviderPrefix}${call.provider}`;
    }

    const durationCell = typeof call.durationMs === settings.TypeNames.Number
      ? `${call.durationMs}${settings.DurationUnit}`
      : settings.Dash;
    const statusCell = `${call.status ?? settings.Dash}${settings.Slash}${call.finishReason ?? settings.Dash}`;
    const attemptCell = `${settings.AttemptPrefix}${call.attempt ?? settings.Dash}`;

    return [
      stageCell,
      String(call.model ?? settings.Dash),
      samplingCell,
      tokensCell,
      durationCell,
      costCell,
      statusCell,
      attemptCell,
    ];
  }

  /**
   * @param {unknown} content
   * @returns {string}
   */
  static #formatMessageContent(content) {
    const settings = ReplyLogReader.Settings;
    if (typeof content === settings.TypeNames.String) {
      return content;
    }
    if (!Array.isArray(content)) {
      return String(content ?? settings.EmptyString);
    }
    const formattedParts = [];
    for (const part of content) {
      if (typeof part === settings.TypeNames.String) {
        formattedParts.push(part);
      } else if (part !== null && typeof part === settings.TypeNames.Object && !Array.isArray(part)) {
        if (part.type === settings.ContentPartTypeText && typeof part.text === settings.TypeNames.String) {
          formattedParts.push(part.text);
        } else if (
          part.type === settings.ContentPartTypeImageUrl &&
          part.image_url !== null &&
          typeof part.image_url === settings.TypeNames.Object &&
          typeof part.image_url.url === settings.TypeNames.String
        ) {
          formattedParts.push(`${settings.ImageUrlPlaceholderPrefix}${part.image_url.url}${settings.ImageUrlPlaceholderSuffix}`);
        } else {
          formattedParts.push(JSON.stringify(part));
        }
      } else if (part !== null && part !== undefined) {
        formattedParts.push(String(part));
      }
    }
    return formattedParts.join(settings.Newline);
  }

  /**
   * @param {string} text
   * @returns {string}
   */
  static #fenceForText(text) {
    const settings = ReplyLogReader.Settings;
    const matches = text.match(settings.BacktickRunPattern);
    let longestRun = settings.Zero;
    if (matches !== null) {
      for (const runText of matches) {
        if (runText.length > longestRun) {
          longestRun = runText.length;
        }
      }
    }
    return settings.Backtick.repeat(Math.max(settings.MinFenceLength, longestRun + settings.One));
  }

  /**
   * @param {string[]} lines
   * @param {{backupFileCount: number, includeBackups: boolean, corruptLineCount: number}} footer
   * @returns {void}
   */
  static #appendFooterLines(lines, { backupFileCount, includeBackups, corruptLineCount }) {
    const settings = ReplyLogReader.Settings;
    if (!includeBackups && backupFileCount > settings.Zero) {
      lines.push(settings.EmptyString);
      lines.push(`${settings.BackupNoticePrefix}${backupFileCount}${settings.BackupNoticeMiddle}`);
    }
    if (corruptLineCount > settings.Zero) {
      if (includeBackups || backupFileCount === settings.Zero) {
        lines.push(settings.EmptyString);
      }
      lines.push(`${settings.CorruptNoticePrefix}${corruptLineCount}${settings.CorruptNoticeSuffix}`);
    }
  }

  /**
   * @param {unknown} value
   * @returns {boolean}
   */
  static #isNonNegativeFiniteNumber(value) {
    return (
      typeof value === ReplyLogReader.Settings.TypeNames.Number
      && Number.isFinite(value)
      && value >= ReplyLogReader.Settings.Zero
    );
  }

  static {
    Object.freeze(this);
  }
}
