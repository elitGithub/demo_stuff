import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { ReplyLog } from '../src/openrouter/ReplyLog.mjs';
import { ReplyLogAction } from '../src/openrouter/ReplyLogAction.mjs';
import { ReplyLogReader } from '../src/openrouter/ReplyLogReader.mjs';
import { ReplyLogRecordType } from '../src/openrouter/ReplyLogRecordType.mjs';
import { ReplyLogTurnStatus } from '../src/openrouter/ReplyLogTurnStatus.mjs';
import { ReplyStatus } from '../src/openrouter/ReplyStatus.mjs';
import { SpeakerType } from '../src/store/enums/SpeakerType.mjs';
import { SpendStage } from '../src/store/enums/SpendStage.mjs';
import { TurnMode } from '../src/store/enums/TurnMode.mjs';

const READER_SUITE = Object.freeze({
  TempPrefix: 'worlds-reply-reader-suite-',
  Encoding: 'utf8',
  StringType: 'string',
  ParentDir: '..',
  PipeStdio: 'pipe',
  Newline: '\n',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  ExitErrorCode: 1,
  CliScriptRelativePath: 'scripts/read-replies.mjs',
  MissingDirName: 'does-not-exist',
  SubdirName: 'nested.jsonl',
  SymlinkFileName: 'symlink-camp.jsonl',
  SymlinkTargetName: 'outside.jsonl',
  BadEnvFileName: '.env',
  BadEnvContent: 'WORLDS_PORT=invalid\n',
  CampaignAlphaId: 'camp-alpha-1111',
  CampaignAlphaPrefix: 'camp-alpha',
  CampaignAlphaShortId: 'campalph',
  CampaignAlphaTitle: 'Iron Crown',
  CampaignAlphaRenamedTitle: 'Shattered Crown',
  CampaignAlphaFile: 'iron-crown-campalph.jsonl',
  CampaignAlphaRenamedFile: 'shattered-crown-campalph.jsonl',
  CampaignAlphaSlug: 'iron-crown',
  CampaignActIFile: 'iron-crown-act-i-campalph.jsonl',
  CampaignActISlug: 'iron-crown-act-i',
  CampaignCollisionId: 'camp-alpha-2222',
  CampaignCollisionFile: 'silver-watch-campalph-deadbeef.jsonl',
  CampaignCollisionSlug: 'silver-watch',
  CampaignCollisionTitle: 'Silver Watch Collision',
  CampaignBetaId: 'camp-beta-2222',
  CampaignBetaShortId: 'campbeta',
  CampaignBetaTitle: 'Silver Watch',
  CampaignBetaFile: 'silver-watch-campbeta.jsonl',
  CampaignGammaId: 'camp-gamma-3333',
  CampaignGammaTitle: 'Silver Moon',
  CampaignGammaFile: 'silver-moon-campgamm.jsonl',
  AmbiguousTitleQuery: 'Silver',
  AmbiguousPrefixQuery: 'camp-',
  UnknownQuery: 'nonexistent-campaign',
  GeneralFile: 'general.jsonl',
  GeneralQuery: 'general',
  GeneralUpperQuery: 'GENERAL',
  BackupOneSuffix: '.1',
  BackupTwoSuffix: '.2',
  ModelPrimary: 'openrouter/model-a',
  CharacterMirra: 'Mirra',
  CharacterMirraQuery: 'mirra',
  CharacterGarrick: 'Garrick',
  RunIdOne: 'run-1111-aaaa',
  RunIdOnePrefix: 'run-1111',
  RunIdTwo: 'run-2222-bbbb',
  RunIdThree: 'run-3333-cccc',
  RunIdBrain: 'brain-9999-dddd',
  TurnSeqTen: 10,
  TurnSeqTwelve: 12,
  TurnSeqFourteen: 14,
  TurnFilterExactFourteen: '14',
  TurnFilterRangeTenToFourteen: '10-14',
  TurnFilterRangeOneToTwelve: '1-12',
  AttemptOne: 1,
  AttemptTwo: 2,
  DurationFastMs: 35,
  DurationSlowMs: 120,
  PromptTokens: 200,
  CompletionTokens: 60,
  CostSmall: 0.0025,
  CostLarger: 0.0075,
  CostCombinedAlpha: 0.0125,
  CostEpsilon: 1e-9,
  Temperature: 0.6,
  MinP: 0.05,
  FrequencyPenalty: 0.1,
  PresencePenalty: 0.2,
  ReasoningLow: 'low',
  MaxTokens: 800,
  FinishStop: 'stop',
  FinishLength: 'length',
  SceneNumberOne: 1,
  SceneLocation: 'Harbor Gate',
  TimeLabel: 'dusk',
  SceneStyle: 'tension',
  SceneTypePublic: 'public',
  PlayerInputOne: 'I step through the gate.',
  OocNudgeText: 'Keep it brief.',
  DirectorIntent: 'Introduce the watch captain.',
  DirectorSituation: 'Rain falls over the gatehouse.',
  NarratorText: 'Lanterns sway above the slick cobbles.',
  MirraText: 'Keep your cloak dry and your hand off the hilt.',
  MirraThoughts: 'He looks nervous.',
  MirraNext: 'Garrick',
  BrainReplyText: 'Mirra reflects quietly on the harbor watch.',
  DirectorRawReply: '<scene>same</scene><responders>Mirra</responders>',
  MirraRawReplyWithFence: 'She taps the glass:\n```\nclue\n```',
  SystemRole: 'system',
  UserRole: 'user',
  SystemPromptText: 'Stay grounded in the scene.',
  UserPromptText: 'The player approaches the gate.',
  MindPromptText: 'Mirra considers the traveler.',
  DirectorSubheading: '#### Director — openrouter/model-a',
  MindSubheading: '#### Brain (Mirra) — openrouter/model-a',
  FourBacktickFence: '````',
  NegativeTurnArg: '-1',
  NotADirFileName: 'not-a-dir.txt',
  NotADirContent: 'file-not-dir\n',
  HttpErrorStatus: ReplyStatus.http(503),
  CallErrorMessage: 'Upstream timeout',
  TurnWarningText: 'Narrator trimmed',
  PedantErrorMessage: 'Pedant JSON parse error',
  ScribeErrorMessage: 'Scribe failed',
  PreDirectorErrorMessage: 'Missing director model',
  CorruptJsonLine: '{not valid json',
  CorruptPrimitiveLine: '42',
  CorruptWrongTypeLine: '{"v":1,"type":"unknown"}',
  BlankLine: '   ',
  TsOldestBackup2: '2026-12-08T10:00:00.000Z',
  TsBackup1: '2026-12-08T10:05:00.000Z',
  TsAlphaTurn10: '2026-12-08T10:10:00.000Z',
  TsAlphaTurn12: '2026-12-08T10:12:00.000Z',
  TsAlphaTurn14Call1: '2026-12-08T10:14:00.000Z',
  TsAlphaTurn14Call2: '2026-12-08T10:14:02.000Z',
  TsAlphaTurn14Summary: '2026-12-08T10:14:05.000Z',
  TsAlphaRenamedTurn: '2026-12-08T10:20:00.000Z',
  TsBetaTurn: '2026-12-08T11:00:00.000Z',
  TsGammaTurn: '2026-12-08T09:00:00.000Z',
  TsGeneralCall: '2026-12-08T08:00:00.000Z',
  InvalidStrings: Object.freeze(['', '   ', null, 123]),
  InvalidFlags: Object.freeze([
    ['--unknown-flag'],
    ['pos-arg'],
    ['--last', '0'],
    ['--last', '-2'],
    ['--last', 'abc'],
    ['--turn', '0'],
    ['--turn', '-1'],
    ['--turn', '15-10'],
    ['--turn', '0-5'],
    ['--stage', 'bogus'],
    ['--action', 'not_an_action'],
    ['--campaign'],
    ['--campaign', '--raw'],
    ['-c', 'a', '--campaign', 'b'],
  ]),
  MarkdownHeaderMarker: '## Turn #',
  MarkdownTablePipe: '| Short ID | Title |',
  MarkdownCodeFence: '```',
  ExpectedBackupFooter: '2 rotated backup file(s) available; pass --all-backups to include them.',
  ExpectedCorruptFooter: 'Skipped 3 corrupt JSONL line(s).',
  StageCsv: 'director,mind',
  ActionPlayCsv: 'play',
  ArgLastTwo: '2',
  ArgLastOne: '1',
  ExpectedMarkdownCellCount: 8,
  ProviderSailResearch: 'Sail Research',
  ThinkingSailResearch: 'We need answer number only. Need compare 17*23=391, 19*21=399. Larger is 399.',
  ReasoningTokensSailResearch: 47,
  ProviderTogether: 'Together',
  ReasoningTokensTogether: 10500,
  CompletionTokensTogether: 10500,
  ProviderDoubleword: 'Doubleword',
  ThinkingDoubleword: 'We need answer number only. Need determine larger? "Which is larger, 17 times 23',
  ReasoningTokensDoubleword: 20,
  ThinkingWithBackticks: 'Checking snippet:\n```\nlet value = 1;\n```',
  ProviderWithPipe: 'Alpha | Beta',
  EscapedProviderWithPipe: 'Alpha \\| Beta',
  EmptyString: '',
  InvalidBooleanString: 'yes',
  ExpectedTogetherTokensSuffix: ' think=10500 via Together',
  ExpectedZeroThinkSuffix: ' think=0',
  ExpectedNullUsageDoublewordCell: 'tok=- think=20 via Doubleword',
  ExpectedSailResearchTokensSuffix: ' think=47 via Sail Research',
  PedantSubheading: '#### Pedant — openrouter/model-a',
  SymbolOptionDescription: 'extraOption',
});

/**
 * @param {import('node:test').TestContext} testContext
 * @returns {string}
 * @throws {Error}
 */
function createTempDir(testContext) {
  const dirPath = fs.mkdtempSync(path.join(os.tmpdir(), READER_SUITE.TempPrefix));
  testContext.after(() => {
    fs.rmSync(dirPath, { recursive: true, force: true });
  });
  return dirPath;
}

/**
 * @param {string} filePath
 * @param {readonly unknown[]} lines
 * @returns {void}
 * @throws {Error}
 */
function writeJsonlFile(filePath, lines) {
  const serialized = lines.map((entry) => (typeof entry === READER_SUITE.StringType ? entry : JSON.stringify(entry)));
  fs.writeFileSync(filePath, `${serialized.join(READER_SUITE.Newline)}${READER_SUITE.Newline}`, READER_SUITE.Encoding);
}

/**
 * @param {Record<string, unknown>} [overrides]
 * @returns {Record<string, unknown>}
 */
function buildCallRecord(overrides = {}) {
  return {
    v: ReplyLog.Settings.SchemaVersion,
    type: ReplyLogRecordType.Call,
    timestamp: READER_SUITE.TsAlphaTurn14Call1,
    campaignId: READER_SUITE.CampaignAlphaId,
    campaignTitle: READER_SUITE.CampaignAlphaTitle,
    runId: READER_SUITE.RunIdOne,
    turnSeq: READER_SUITE.TurnSeqFourteen,
    stage: SpendStage.Director,
    action: ReplyLogAction.Play,
    characterName: null,
    model: READER_SUITE.ModelPrimary,
    sampling: {
      temperature: READER_SUITE.Temperature,
      minP: READER_SUITE.MinP,
      frequencyPenalty: READER_SUITE.FrequencyPenalty,
      presencePenalty: READER_SUITE.PresencePenalty,
      reasoning: READER_SUITE.ReasoningLow,
      maxTokens: READER_SUITE.MaxTokens,
    },
    status: ReplyStatus.Ok,
    finishReason: READER_SUITE.FinishStop,
    attempt: READER_SUITE.AttemptOne,
    durationMs: READER_SUITE.DurationFastMs,
    usage: {
      promptTokens: READER_SUITE.PromptTokens,
      completionTokens: READER_SUITE.CompletionTokens,
      costUsd: READER_SUITE.CostSmall,
    },
    reply: READER_SUITE.DirectorRawReply,
    errorMessage: null,
    requestMessages: null,
    ...overrides,
  };
}

/**
 * @param {Record<string, unknown>} [overrides]
 * @returns {Record<string, unknown>}
 */
function buildTurnRecord(overrides = {}) {
  return {
    v: ReplyLog.Settings.SchemaVersion,
    type: ReplyLogRecordType.Turn,
    timestamp: READER_SUITE.TsAlphaTurn14Summary,
    campaignId: READER_SUITE.CampaignAlphaId,
    campaignTitle: READER_SUITE.CampaignAlphaTitle,
    runId: READER_SUITE.RunIdOne,
    turnSeq: READER_SUITE.TurnSeqFourteen,
    userTurnId: READER_SUITE.RunIdOne,
    assistantTurnId: READER_SUITE.RunIdOne,
    action: ReplyLogAction.Play,
    status: ReplyLogTurnStatus.Committed,
    mode: TurnMode.Normal,
    playerInput: READER_SUITE.PlayerInputOne,
    oocNudge: null,
    scene: {
      number: READER_SUITE.SceneNumberOne,
      changed: false,
      type: READER_SUITE.SceneTypePublic,
      location: READER_SUITE.SceneLocation,
      day: READER_SUITE.One,
      timeLabel: READER_SUITE.TimeLabel,
      style: READER_SUITE.SceneStyle,
    },
    director: {
      missed: false,
      intent: READER_SUITE.DirectorIntent,
      situation: READER_SUITE.DirectorSituation,
      responders: [READER_SUITE.CharacterMirra],
    },
    beats: [
      {
        speakerType: SpeakerType.Narrator,
        speakerName: null,
        text: READER_SUITE.NarratorText,
        thoughts: null,
        next: null,
      },
      {
        speakerType: SpeakerType.Character,
        speakerName: READER_SUITE.CharacterMirra,
        text: READER_SUITE.MirraText,
        thoughts: READER_SUITE.MirraThoughts,
        next: READER_SUITE.MirraNext,
      },
    ],
    truncated: false,
    pedant: { ran: true, findingsCount: READER_SUITE.Zero, error: null },
    scribe: {
      ran: true,
      updated: true,
      operationsAdded: READER_SUITE.Two,
      scenesAdded: READER_SUITE.Zero,
      refusedCount: READER_SUITE.Zero,
      error: null,
    },
    warnings: [],
    errorMessage: null,
    ...overrides,
  };
}

/**
 * @param {string} markdownOutput
 * @returns {string[][]}
 */
function parseMarkdownCallRows(markdownOutput) {
  const settings = ReplyLogReader.Settings;
  const headerPrefix = `${settings.MarkdownRowPrefix}${settings.Columns.Stage}${settings.MarkdownCellSeparator}`;
  const dividerPrefix = `${settings.MarkdownRowPrefix}${settings.MarkdownTableDividerCell}${settings.MarkdownCellSeparator}`;
  const rows = [];
  for (const line of markdownOutput.split(settings.Newline)) {
    if (
      line.startsWith(settings.MarkdownRowPrefix)
      && line.endsWith(settings.MarkdownRowSuffix)
      && !line.startsWith(headerPrefix)
      && !line.startsWith(dividerPrefix)
    ) {
      const inner = line.slice(settings.MarkdownRowPrefix.length, -settings.MarkdownRowSuffix.length);
      rows.push(inner.split(settings.MarkdownCellSeparator));
    }
  }
  return rows;
}

/**
 * @param {string} workDir
 * @param {readonly string[]} args
 * @returns {string}
 * @throws {Error}
 */
function runReadRepliesCli(workDir, args) {
  const scriptPath = path.resolve(import.meta.dirname, READER_SUITE.ParentDir, READER_SUITE.CliScriptRelativePath);
  return execFileSync(
    process.execPath,
    [scriptPath, ...args],
    { cwd: workDir, encoding: READER_SUITE.Encoding, stdio: READER_SUITE.PipeStdio },
  );
}

describe('ReplyLogReader', () => {
  it('handles missing logDir cleanly and ignores directories and symlinks', (testContext) => {
    const tempRoot = createTempDir(testContext);
    const missingDir = path.join(tempRoot, READER_SUITE.MissingDirName);
    const missingReader = new ReplyLogReader({ logDir: missingDir });

    const emptyList = missingReader.listCampaigns();
    assert.deepEqual(emptyList.campaigns, []);
    assert.equal(emptyList.corruptLineCount, READER_SUITE.Zero);

    const missingResolved = missingReader.resolveCampaign(READER_SUITE.CampaignAlphaId);
    assert.equal(missingResolved.match, null);
    assert.deepEqual(missingResolved.candidates, []);

    const missingQuery = missingReader.queryCampaign(READER_SUITE.CampaignAlphaId);
    assert.equal(missingQuery.campaign, null);
    assert.deepEqual(missingQuery.entries, []);
    assert.equal(ReplyLogReader.formatCampaignList(emptyList), ReplyLogReader.Settings.NoLogsMessage);

    const logDir = createTempDir(testContext);
    fs.mkdirSync(path.join(logDir, READER_SUITE.SubdirName));
    const outsideTarget = path.join(tempRoot, READER_SUITE.SymlinkTargetName);
    writeJsonlFile(outsideTarget, [buildCallRecord({ campaignId: READER_SUITE.CampaignBetaId })]);
    fs.symlinkSync(outsideTarget, path.join(logDir, READER_SUITE.SymlinkFileName));

    const guardedReader = new ReplyLogReader({ logDir });
    assert.deepEqual(guardedReader.listCampaigns().campaigns, []);
  });

  it('lists campaigns sorted by lastTimestamp descending and merges renamed files with backup counts', (testContext) => {
    const logDir = createTempDir(testContext);

    writeJsonlFile(path.join(logDir, READER_SUITE.CampaignAlphaFile), [
      buildCallRecord({
        timestamp: READER_SUITE.TsAlphaTurn10,
        turnSeq: READER_SUITE.TurnSeqTen,
        runId: READER_SUITE.RunIdTwo,
        usage: { promptTokens: READER_SUITE.PromptTokens, completionTokens: READER_SUITE.CompletionTokens, costUsd: READER_SUITE.CostSmall },
      }),
      buildTurnRecord({
        timestamp: READER_SUITE.TsAlphaTurn10,
        turnSeq: READER_SUITE.TurnSeqTen,
        runId: READER_SUITE.RunIdTwo,
      }),
    ]);
    writeJsonlFile(path.join(logDir, `${READER_SUITE.CampaignAlphaFile}${READER_SUITE.BackupOneSuffix}`), [
      buildCallRecord({ timestamp: READER_SUITE.TsBackup1, turnSeq: READER_SUITE.One, runId: READER_SUITE.RunIdThree }),
    ]);
    writeJsonlFile(path.join(logDir, `${READER_SUITE.CampaignAlphaFile}${READER_SUITE.BackupTwoSuffix}`), [
      buildCallRecord({ timestamp: READER_SUITE.TsOldestBackup2, turnSeq: READER_SUITE.One, runId: READER_SUITE.RunIdThree }),
    ]);
    writeJsonlFile(path.join(logDir, READER_SUITE.CampaignAlphaRenamedFile), [
      buildCallRecord({
        timestamp: READER_SUITE.TsAlphaRenamedTurn,
        campaignTitle: READER_SUITE.CampaignAlphaRenamedTitle,
        turnSeq: READER_SUITE.TurnSeqTwelve,
        runId: READER_SUITE.RunIdOne,
        usage: { promptTokens: READER_SUITE.PromptTokens, completionTokens: READER_SUITE.CompletionTokens, costUsd: READER_SUITE.CostLarger },
      }),
      buildCallRecord({
        timestamp: READER_SUITE.TsAlphaTurn14Call2,
        campaignTitle: READER_SUITE.CampaignAlphaRenamedTitle,
        turnSeq: READER_SUITE.TurnSeqFourteen,
        runId: READER_SUITE.RunIdOne,
        usage: { promptTokens: READER_SUITE.PromptTokens, completionTokens: READER_SUITE.CompletionTokens, costUsd: READER_SUITE.CostSmall },
      }),
    ]);
    writeJsonlFile(path.join(logDir, READER_SUITE.CampaignBetaFile), [
      buildTurnRecord({
        timestamp: READER_SUITE.TsBetaTurn,
        campaignId: READER_SUITE.CampaignBetaId,
        campaignTitle: READER_SUITE.CampaignBetaTitle,
        runId: READER_SUITE.RunIdTwo,
        status: ReplyLogTurnStatus.Failed,
        errorMessage: READER_SUITE.PreDirectorErrorMessage,
      }),
    ]);
    writeJsonlFile(path.join(logDir, READER_SUITE.GeneralFile), [
      buildCallRecord({
        timestamp: READER_SUITE.TsGeneralCall,
        campaignId: null,
        campaignTitle: null,
        runId: null,
        turnSeq: null,
        action: ReplyLogAction.ZetaImport,
        stage: SpendStage.Scribe,
      }),
    ]);

    const reader = new ReplyLogReader({ logDir });
    const listResult = reader.listCampaigns();
    assert.equal(listResult.campaigns.length, READER_SUITE.Three);
    assert.equal(listResult.campaigns[READER_SUITE.Zero].campaignId, READER_SUITE.CampaignBetaId);
    assert.equal(listResult.campaigns[READER_SUITE.One].campaignId, READER_SUITE.CampaignAlphaId);
    assert.equal(listResult.campaigns[READER_SUITE.Two].campaignId, null);

    const alphaSummary = listResult.campaigns[READER_SUITE.One];
    assert.equal(alphaSummary.shortId, READER_SUITE.CampaignAlphaShortId);
    assert.equal(alphaSummary.title, READER_SUITE.CampaignAlphaRenamedTitle);
    assert.equal(alphaSummary.turnsCount, READER_SUITE.One);
    assert.equal(alphaSummary.callsCount, READER_SUITE.Three);
    assert.equal(alphaSummary.errorsCount, READER_SUITE.Zero);
    assert.ok(Math.abs(alphaSummary.totalCostUsd - READER_SUITE.CostCombinedAlpha) < READER_SUITE.CostEpsilon);
    assert.equal(alphaSummary.activeFiles.length, READER_SUITE.Two);
    assert.equal(alphaSummary.backupFileCount, READER_SUITE.Two);
    assert.ok(alphaSummary.totalBytes > READER_SUITE.Zero);
  });

  it('resolves campaigns by exact ID, general, shortId, prefix, slug, title substring, and flags ambiguity', (testContext) => {
    const logDir = createTempDir(testContext);
    writeJsonlFile(path.join(logDir, READER_SUITE.CampaignAlphaFile), [
      buildCallRecord({ timestamp: READER_SUITE.TsAlphaTurn10 }),
    ]);
    writeJsonlFile(path.join(logDir, READER_SUITE.CampaignBetaFile), [
      buildCallRecord({
        timestamp: READER_SUITE.TsBetaTurn,
        campaignId: READER_SUITE.CampaignBetaId,
        campaignTitle: READER_SUITE.CampaignBetaTitle,
      }),
    ]);
    writeJsonlFile(path.join(logDir, READER_SUITE.CampaignGammaFile), [
      buildCallRecord({
        timestamp: READER_SUITE.TsGammaTurn,
        campaignId: READER_SUITE.CampaignGammaId,
        campaignTitle: READER_SUITE.CampaignGammaTitle,
      }),
    ]);
    writeJsonlFile(path.join(logDir, READER_SUITE.GeneralFile), [
      buildCallRecord({
        timestamp: READER_SUITE.TsGeneralCall,
        campaignId: null,
        campaignTitle: null,
        runId: null,
      }),
    ]);

    const reader = new ReplyLogReader({ logDir });
    assert.equal(reader.resolveCampaign(READER_SUITE.CampaignAlphaId).match.campaignId, READER_SUITE.CampaignAlphaId);
    assert.equal(reader.resolveCampaign(READER_SUITE.GeneralUpperQuery).match.campaignId, null);
    assert.equal(reader.resolveCampaign(READER_SUITE.CampaignBetaShortId).match.campaignId, READER_SUITE.CampaignBetaId);
    assert.equal(reader.resolveCampaign(READER_SUITE.CampaignAlphaPrefix).match.campaignId, READER_SUITE.CampaignAlphaId);
    assert.equal(reader.resolveCampaign(READER_SUITE.CampaignAlphaSlug).match.campaignId, READER_SUITE.CampaignAlphaId);
    assert.equal(reader.resolveCampaign(READER_SUITE.CampaignGammaTitle).match.campaignId, READER_SUITE.CampaignGammaId);

    const ambiguousTitle = reader.resolveCampaign(READER_SUITE.AmbiguousTitleQuery);
    assert.equal(ambiguousTitle.match, null);
    assert.equal(ambiguousTitle.candidates.length, READER_SUITE.Two);

    const ambiguousPrefix = reader.resolveCampaign(READER_SUITE.AmbiguousPrefixQuery);
    assert.equal(ambiguousPrefix.match, null);
    assert.equal(ambiguousPrefix.candidates.length, READER_SUITE.Three);

    const notFound = reader.resolveCampaign(READER_SUITE.UnknownQuery);
    assert.equal(notFound.match, null);
    assert.deepEqual(notFound.candidates, []);

    for (const badQuery of READER_SUITE.InvalidStrings) {
      assert.throws(() => reader.resolveCampaign(badQuery));
    }

    const literalGeneralDir = createTempDir(testContext);
    writeJsonlFile(path.join(literalGeneralDir, READER_SUITE.GeneralFile), [
      buildCallRecord({ campaignId: null, campaignTitle: null, runId: null }),
    ]);
    writeJsonlFile(path.join(literalGeneralDir, READER_SUITE.CampaignBetaFile), [
      buildCallRecord({ campaignId: READER_SUITE.GeneralQuery, campaignTitle: READER_SUITE.CampaignBetaTitle }),
    ]);
    const literalReader = new ReplyLogReader({ logDir: literalGeneralDir });
    assert.equal(literalReader.resolveCampaign(READER_SUITE.GeneralQuery).match.campaignId, READER_SUITE.GeneralQuery);
    assert.equal(literalReader.resolveCampaign(READER_SUITE.GeneralUpperQuery).match.campaignId, null);

    const slugDir = createTempDir(testContext);
    writeJsonlFile(path.join(slugDir, READER_SUITE.CampaignActIFile), [
      buildCallRecord({ campaignId: READER_SUITE.CampaignAlphaId, campaignTitle: READER_SUITE.CampaignAlphaTitle }),
    ]);
    writeJsonlFile(path.join(slugDir, READER_SUITE.CampaignCollisionFile), [
      buildCallRecord({ campaignId: READER_SUITE.CampaignCollisionId, campaignTitle: READER_SUITE.CampaignCollisionTitle }),
    ]);
    const slugReader = new ReplyLogReader({ logDir: slugDir });
    assert.equal(slugReader.resolveCampaign(READER_SUITE.CampaignActISlug).match.campaignId, READER_SUITE.CampaignAlphaId);
    assert.equal(slugReader.resolveCampaign(READER_SUITE.CampaignCollisionSlug).match.campaignId, READER_SUITE.CampaignCollisionId);
  });

  it('orders rotated backups oldest-first, skips corrupt lines, and applies timeline filters accurately', (testContext) => {
    const logDir = createTempDir(testContext);
    writeJsonlFile(path.join(logDir, `${READER_SUITE.CampaignAlphaFile}${READER_SUITE.BackupTwoSuffix}`), [
      buildCallRecord({
        timestamp: READER_SUITE.TsOldestBackup2,
        runId: READER_SUITE.RunIdThree,
        turnSeq: READER_SUITE.TurnSeqTen,
        stage: SpendStage.Director,
        action: ReplyLogAction.Play,
      }),
    ]);
    writeJsonlFile(path.join(logDir, `${READER_SUITE.CampaignAlphaFile}${READER_SUITE.BackupOneSuffix}`), [
      buildTurnRecord({
        timestamp: READER_SUITE.TsBackup1,
        runId: READER_SUITE.RunIdThree,
        turnSeq: READER_SUITE.TurnSeqTen,
        warnings: [READER_SUITE.TurnWarningText],
      }),
    ]);
    writeJsonlFile(path.join(logDir, READER_SUITE.CampaignAlphaFile), [
      READER_SUITE.BlankLine,
      READER_SUITE.CorruptJsonLine,
      READER_SUITE.CorruptPrimitiveLine,
      READER_SUITE.CorruptWrongTypeLine,
      buildCallRecord({
        timestamp: READER_SUITE.TsAlphaTurn12,
        runId: READER_SUITE.RunIdTwo,
        turnSeq: READER_SUITE.TurnSeqTwelve,
        stage: SpendStage.Mind,
        action: ReplyLogAction.Regenerate,
        characterName: READER_SUITE.CharacterMirra,
        attempt: READER_SUITE.AttemptTwo,
        finishReason: READER_SUITE.FinishLength,
      }),
      buildCallRecord({
        timestamp: READER_SUITE.TsAlphaTurn14Call1,
        runId: READER_SUITE.RunIdOne,
        turnSeq: READER_SUITE.TurnSeqFourteen,
        stage: SpendStage.Composer,
        action: ReplyLogAction.Play,
        status: READER_SUITE.HttpErrorStatus,
        errorMessage: READER_SUITE.CallErrorMessage,
        requestMessages: [
          { role: READER_SUITE.SystemRole, content: READER_SUITE.SystemPromptText },
          { role: READER_SUITE.UserRole, content: READER_SUITE.UserPromptText },
        ],
      }),
      buildCallRecord({
        timestamp: READER_SUITE.TsAlphaTurn14Call2,
        runId: READER_SUITE.RunIdOne,
        turnSeq: READER_SUITE.TurnSeqFourteen,
        stage: SpendStage.Mind,
        action: ReplyLogAction.Play,
        characterName: READER_SUITE.CharacterGarrick,
        durationMs: READER_SUITE.DurationSlowMs,
      }),
      buildTurnRecord({
        timestamp: READER_SUITE.TsAlphaTurn14Summary,
        runId: READER_SUITE.RunIdOne,
        turnSeq: READER_SUITE.TurnSeqFourteen,
        pedant: { ran: true, findingsCount: READER_SUITE.One, error: READER_SUITE.PedantErrorMessage },
        scribe: {
          ran: true,
          updated: false,
          operationsAdded: READER_SUITE.Zero,
          scenesAdded: READER_SUITE.Zero,
          refusedCount: READER_SUITE.Zero,
          error: READER_SUITE.ScribeErrorMessage,
        },
      }),
      buildCallRecord({
        timestamp: READER_SUITE.TsAlphaRenamedTurn,
        runId: READER_SUITE.RunIdBrain,
        turnSeq: null,
        stage: SpendStage.Mind,
        action: ReplyLogAction.BrainRound,
        characterName: READER_SUITE.CharacterMirra,
        reply: READER_SUITE.BrainReplyText,
        sampling: null,
        usage: null,
        durationMs: null,
      }),
    ]);

    const reader = new ReplyLogReader({ logDir });
    const withoutBackups = reader.queryCampaign(READER_SUITE.CampaignAlphaId);
    assert.equal(withoutBackups.corruptLineCount, READER_SUITE.Three);
    assert.equal(withoutBackups.backupFileCount, READER_SUITE.Two);
    assert.equal(withoutBackups.entries.length, READER_SUITE.Three);

    const withBackups = reader.queryCampaign(READER_SUITE.CampaignAlphaId, { includeBackups: true });
    assert.equal(withBackups.entries.length, READER_SUITE.Four);
    assert.equal(withBackups.entries[READER_SUITE.Zero].turnSeq, READER_SUITE.TurnSeqTen);
    assert.equal(withBackups.entries[READER_SUITE.Zero].calls[READER_SUITE.Zero].stage, SpendStage.Director);
    assert.equal(withBackups.entries[READER_SUITE.Zero].turn.turnSeq, READER_SUITE.TurnSeqTen);

    const byTurnExact = reader.queryCampaign(READER_SUITE.CampaignAlphaId, {
      turn: READER_SUITE.TurnFilterExactFourteen,
    });
    assert.equal(byTurnExact.entries.length, READER_SUITE.One);
    assert.equal(byTurnExact.entries[READER_SUITE.Zero].runId, READER_SUITE.RunIdOne);

    const byRange = reader.queryCampaign(READER_SUITE.CampaignAlphaId, {
      turn: READER_SUITE.TurnFilterRangeOneToTwelve,
      includeBackups: true,
    });
    assert.equal(byRange.entries.length, READER_SUITE.Two);

    const byRunPrefix = reader.queryCampaign(READER_SUITE.CampaignAlphaId, {
      turn: READER_SUITE.RunIdOnePrefix,
    });
    assert.equal(byRunPrefix.entries.length, READER_SUITE.One);
    assert.equal(byRunPrefix.entries[READER_SUITE.Zero].runId, READER_SUITE.RunIdOne);

    const byAction = reader.queryCampaign(READER_SUITE.CampaignAlphaId, {
      actions: [ReplyLogAction.Regenerate],
    });
    assert.equal(byAction.entries.length, READER_SUITE.One);
    assert.equal(byAction.entries[READER_SUITE.Zero].runId, READER_SUITE.RunIdTwo);

    const byStageAndCharacter = reader.queryCampaign(READER_SUITE.CampaignAlphaId, {
      stages: new Set([SpendStage.Mind]),
      character: READER_SUITE.CharacterMirraQuery,
    });
    assert.equal(byStageAndCharacter.entries.length, READER_SUITE.Two);
    assert.equal(byStageAndCharacter.entries[READER_SUITE.Zero].calls.length, READER_SUITE.One);

    const byStageAndErrors = reader.queryCampaign(READER_SUITE.CampaignAlphaId, {
      stages: [SpendStage.Mind],
      errorsOnly: true,
    });
    assert.equal(byStageAndErrors.entries.length, READER_SUITE.One);
    assert.equal(byStageAndErrors.entries[READER_SUITE.Zero].runId, READER_SUITE.RunIdTwo);

    assert.throws(
      () => reader.queryCampaign(READER_SUITE.CampaignAlphaId, { turn: READER_SUITE.NegativeTurnArg }),
      RangeError,
    );

    const byLast = reader.queryCampaign(READER_SUITE.CampaignAlphaId, {
      last: READER_SUITE.One,
    });
    assert.equal(byLast.entries.length, READER_SUITE.One);
    assert.equal(byLast.entries[READER_SUITE.Zero].runId, READER_SUITE.RunIdBrain);
  });

  it('keeps pre-director failed turns under --errors when stages/character unset and drops when set', (testContext) => {
    const logDir = createTempDir(testContext);
    writeJsonlFile(path.join(logDir, READER_SUITE.CampaignAlphaFile), [
      buildTurnRecord({
        runId: READER_SUITE.RunIdOne,
        status: ReplyLogTurnStatus.Aborted,
        scene: null,
        director: null,
        beats: [],
        errorMessage: READER_SUITE.PreDirectorErrorMessage,
      }),
    ]);

    const reader = new ReplyLogReader({ logDir });
    const errorsOnly = reader.queryCampaign(READER_SUITE.CampaignAlphaId, { errorsOnly: true });
    assert.equal(errorsOnly.entries.length, READER_SUITE.One);

    const withStage = reader.queryCampaign(READER_SUITE.CampaignAlphaId, {
      stages: [SpendStage.Director],
      errorsOnly: true,
    });
    assert.equal(withStage.entries.length, READER_SUITE.Zero);

    const formatted = ReplyLogReader.formatTimeline(errorsOnly, {
      includeRaw: true,
      includePrompts: true,
    });
    assert.ok(formatted.includes(ReplyLogReader.Settings.SceneUnavailableLabel));
    assert.ok(formatted.includes(ReplyLogReader.Settings.DirectorNotReachedLabel));
    assert.ok(formatted.includes(READER_SUITE.PreDirectorErrorMessage));
  });

  it('formats digest, raw, prompts, markdown, standalone calls, and footers cleanly', (testContext) => {
    const logDir = createTempDir(testContext);
    writeJsonlFile(path.join(logDir, `${READER_SUITE.CampaignAlphaFile}${READER_SUITE.BackupOneSuffix}`), [
      buildCallRecord({ timestamp: READER_SUITE.TsBackup1, runId: READER_SUITE.RunIdTwo }),
    ]);
    writeJsonlFile(path.join(logDir, `${READER_SUITE.CampaignAlphaFile}${READER_SUITE.BackupTwoSuffix}`), [
      buildCallRecord({ timestamp: READER_SUITE.TsOldestBackup2, runId: READER_SUITE.RunIdTwo }),
    ]);
    writeJsonlFile(path.join(logDir, READER_SUITE.CampaignAlphaFile), [
      READER_SUITE.CorruptJsonLine,
      READER_SUITE.CorruptPrimitiveLine,
      READER_SUITE.CorruptWrongTypeLine,
      buildCallRecord({
        requestMessages: [
          { role: READER_SUITE.SystemRole, content: READER_SUITE.SystemPromptText },
        ],
      }),
      buildTurnRecord({
        oocNudge: READER_SUITE.OocNudgeText,
        truncated: true,
      }),
      buildCallRecord({
        timestamp: READER_SUITE.TsAlphaRenamedTurn,
        runId: null,
        turnSeq: null,
        stage: SpendStage.Mind,
        action: ReplyLogAction.BrainRound,
        characterName: READER_SUITE.CharacterMirra,
        sampling: null,
        usage: null,
        durationMs: null,
        reply: READER_SUITE.BrainReplyText,
        requestMessages: null,
      }),
    ]);

    const reader = new ReplyLogReader({ logDir });
    const listResult = reader.listCampaigns();
    const listPlain = ReplyLogReader.formatCampaignList(listResult);
    const listMd = ReplyLogReader.formatCampaignList(listResult, { markdown: true });
    assert.ok(listPlain.includes(READER_SUITE.CampaignAlphaTitle));
    assert.ok(listMd.includes(READER_SUITE.MarkdownTablePipe));
    assert.ok(listMd.includes(READER_SUITE.ExpectedCorruptFooter));

    const timeline = reader.queryCampaign(READER_SUITE.CampaignAlphaId);
    const digest = ReplyLogReader.formatTimeline(timeline);
    assert.ok(digest.includes(READER_SUITE.PlayerInputOne));
    assert.ok(digest.includes(READER_SUITE.OocNudgeText));
    assert.ok(digest.includes(READER_SUITE.MirraThoughts));
    assert.ok(digest.includes(READER_SUITE.BrainReplyText));
    assert.ok(digest.includes(READER_SUITE.ExpectedBackupFooter));
    assert.ok(digest.includes(READER_SUITE.ExpectedCorruptFooter));

    const expanded = ReplyLogReader.formatTimeline(timeline, {
      includeRaw: true,
      includePrompts: true,
    });
    assert.ok(expanded.includes(READER_SUITE.DirectorRawReply));
    assert.ok(expanded.includes(READER_SUITE.SystemPromptText));
    assert.ok(expanded.includes(ReplyLogReader.Settings.PromptsNotLoggedLabel));

    const markdown = ReplyLogReader.formatTimeline(timeline, {
      markdown: true,
      includeRaw: true,
      includePrompts: true,
    });
    assert.ok(markdown.includes(READER_SUITE.MarkdownHeaderMarker));
    assert.ok(markdown.includes(READER_SUITE.MarkdownCodeFence));

    const multiCallDir = createTempDir(testContext);
    writeJsonlFile(path.join(multiCallDir, READER_SUITE.CampaignAlphaFile), [
      buildCallRecord({
        timestamp: READER_SUITE.TsAlphaTurn14Call1,
        stage: SpendStage.Director,
        reply: READER_SUITE.DirectorRawReply,
        requestMessages: [
          { role: READER_SUITE.SystemRole, content: READER_SUITE.SystemPromptText },
        ],
      }),
      buildCallRecord({
        timestamp: READER_SUITE.TsAlphaTurn14Call2,
        stage: SpendStage.Mind,
        characterName: READER_SUITE.CharacterMirra,
        reply: READER_SUITE.MirraRawReplyWithFence,
        requestMessages: [
          { role: READER_SUITE.UserRole, content: READER_SUITE.MindPromptText },
        ],
      }),
      buildTurnRecord(),
    ]);
    const multiReader = new ReplyLogReader({ logDir: multiCallDir });
    const multiTimeline = multiReader.queryCampaign(READER_SUITE.CampaignAlphaId);

    const multiPlain = ReplyLogReader.formatTimeline(multiTimeline, {
      includeRaw: true,
      includePrompts: true,
    });
    const directorPromptIndex = multiPlain.indexOf(READER_SUITE.SystemPromptText);
    const mindCallIndex = multiPlain.indexOf(SpendStage.label(SpendStage.Mind));
    const mindReplyIndex = multiPlain.indexOf(READER_SUITE.MirraRawReplyWithFence);
    const mindPromptIndex = multiPlain.indexOf(READER_SUITE.MindPromptText);
    assert.ok(directorPromptIndex > READER_SUITE.Zero);
    assert.ok(directorPromptIndex < mindCallIndex);
    assert.ok(mindCallIndex < mindReplyIndex);
    assert.ok(mindReplyIndex < mindPromptIndex);

    const multiMarkdown = ReplyLogReader.formatTimeline(multiTimeline, {
      markdown: true,
      includeRaw: true,
      includePrompts: true,
    });
    assert.ok(multiMarkdown.includes(READER_SUITE.DirectorSubheading));
    assert.ok(multiMarkdown.includes(READER_SUITE.MindSubheading));
    assert.ok(multiMarkdown.includes(READER_SUITE.FourBacktickFence));
  });

  it('validates CLI arguments strictly in ReplyLogReader.parseArgs', () => {
    const valid = ReplyLogReader.parseArgs([
      ReplyLogReader.Settings.Flags.CampaignShort,
      READER_SUITE.CampaignAlphaPrefix,
      ReplyLogReader.Settings.Flags.TurnShort,
      READER_SUITE.TurnFilterRangeTenToFourteen,
      ReplyLogReader.Settings.Flags.LastShort,
      READER_SUITE.ArgLastTwo,
      ReplyLogReader.Settings.Flags.Stage,
      READER_SUITE.StageCsv,
      ReplyLogReader.Settings.Flags.Action,
      READER_SUITE.ActionPlayCsv,
      ReplyLogReader.Settings.Flags.Character,
      READER_SUITE.CharacterMirra,
      ReplyLogReader.Settings.Flags.Errors,
      ReplyLogReader.Settings.Flags.Raw,
      ReplyLogReader.Settings.Flags.Prompts,
      ReplyLogReader.Settings.Flags.Markdown,
      ReplyLogReader.Settings.Flags.Json,
      ReplyLogReader.Settings.Flags.AllBackups,
      ReplyLogReader.Settings.Flags.Dir,
      READER_SUITE.MissingDirName,
    ]);

    assert.equal(valid.campaign, READER_SUITE.CampaignAlphaPrefix);
    assert.equal(valid.turn, READER_SUITE.TurnFilterRangeTenToFourteen);
    assert.equal(valid.last, READER_SUITE.Two);
    assert.equal(valid.stages.has(SpendStage.Director), true);
    assert.equal(valid.stages.has(SpendStage.Mind), true);
    assert.equal(valid.actions.has(ReplyLogAction.Play), true);
    assert.equal(valid.character, READER_SUITE.CharacterMirra);
    assert.equal(valid.errorsOnly, true);
    assert.equal(valid.raw, true);
    assert.equal(valid.prompts, true);
    assert.equal(valid.thinking, false);
    assert.equal(valid.markdown, true);
    assert.equal(valid.json, true);
    assert.equal(valid.includeBackups, true);
    assert.equal(valid.dir, READER_SUITE.MissingDirName);

    for (const badArgs of READER_SUITE.InvalidFlags) {
      assert.throws(() => ReplyLogReader.parseArgs(badArgs), RangeError);
    }
    assert.throws(() => ReplyLogReader.parseArgs(READER_SUITE.CampaignAlphaPrefix), TypeError);
    assert.throws(() => ReplyLogReader.parseArgs([READER_SUITE.One]), TypeError);
  });

  it('runs scripts/read-replies.mjs end-to-end with --dir bypassing .env and returns proper exit codes', (testContext) => {
    const workDir = createTempDir(testContext);
    const logDir = createTempDir(testContext);
    fs.writeFileSync(
      path.join(workDir, READER_SUITE.BadEnvFileName),
      READER_SUITE.BadEnvContent,
      READER_SUITE.Encoding,
    );

    writeJsonlFile(path.join(logDir, READER_SUITE.CampaignAlphaFile), [
      buildCallRecord(),
      buildTurnRecord(),
    ]);
    writeJsonlFile(path.join(logDir, READER_SUITE.CampaignBetaFile), [
      buildCallRecord({
        campaignId: READER_SUITE.CampaignBetaId,
        campaignTitle: READER_SUITE.CampaignBetaTitle,
      }),
    ]);
    writeJsonlFile(path.join(logDir, READER_SUITE.CampaignGammaFile), [
      buildCallRecord({
        campaignId: READER_SUITE.CampaignGammaId,
        campaignTitle: READER_SUITE.CampaignGammaTitle,
      }),
    ]);

    const helpOutput = runReadRepliesCli(workDir, [ReplyLogReader.Settings.Flags.Help]);
    assert.ok(helpOutput.includes(ReplyLogReader.Settings.Flags.Campaign));

    const listJsonOutput = runReadRepliesCli(workDir, [
      ReplyLogReader.Settings.Flags.Dir,
      logDir,
      ReplyLogReader.Settings.Flags.Json,
    ]);
    const parsedList = JSON.parse(listJsonOutput);
    assert.equal(parsedList.campaigns.length, READER_SUITE.Three);

    const timelineJsonOutput = runReadRepliesCli(workDir, [
      ReplyLogReader.Settings.Flags.Dir,
      logDir,
      ReplyLogReader.Settings.Flags.CampaignShort,
      READER_SUITE.CampaignAlphaShortId,
      ReplyLogReader.Settings.Flags.LastShort,
      READER_SUITE.ArgLastOne,
      ReplyLogReader.Settings.Flags.Json,
    ]);
    const parsedTimeline = JSON.parse(timelineJsonOutput);
    assert.equal(parsedTimeline.entries.length, READER_SUITE.One);
    assert.equal(parsedTimeline.campaign.campaignId, READER_SUITE.CampaignAlphaId);

    assert.throws(
      () => runReadRepliesCli(workDir, [
        ReplyLogReader.Settings.Flags.Dir,
        logDir,
        ReplyLogReader.Settings.Flags.Campaign,
        READER_SUITE.AmbiguousTitleQuery,
      ]),
      (error) => error.status === READER_SUITE.ExitErrorCode
        && error.stderr.includes(READER_SUITE.CampaignBetaShortId)
        && error.stderr.includes(READER_SUITE.CampaignGammaTitle),
    );

    assert.throws(
      () => runReadRepliesCli(workDir, [
        ReplyLogReader.Settings.Flags.Dir,
        logDir,
        ReplyLogReader.Settings.Flags.Campaign,
        READER_SUITE.UnknownQuery,
      ]),
      (error) => error.status === READER_SUITE.ExitErrorCode
        && error.stderr.includes(READER_SUITE.UnknownQuery),
    );

    const missingExplicitDir = path.join(workDir, READER_SUITE.MissingDirName);
    assert.throws(
      () => runReadRepliesCli(workDir, [
        ReplyLogReader.Settings.Flags.Dir,
        missingExplicitDir,
      ]),
      (error) => error.status === READER_SUITE.ExitErrorCode
        && error.stderr.includes(missingExplicitDir),
    );

    const fileInsteadOfDir = path.join(workDir, READER_SUITE.NotADirFileName);
    fs.writeFileSync(fileInsteadOfDir, READER_SUITE.NotADirContent, READER_SUITE.Encoding);
    assert.throws(
      () => runReadRepliesCli(workDir, [
        ReplyLogReader.Settings.Flags.Dir,
        fileInsteadOfDir,
      ]),
      (error) => error.status === READER_SUITE.ExitErrorCode
        && error.stderr.includes(fileInsteadOfDir),
    );
  });

  it('formats hidden thinking in plain and markdown output and honors ordering and backtick fencing', (testContext) => {
    const logDir = createTempDir(testContext);
    writeJsonlFile(path.join(logDir, READER_SUITE.CampaignAlphaFile), [
      buildCallRecord({
        stage: SpendStage.Pedant,
        action: ReplyLogAction.PedantCheck,
        provider: READER_SUITE.ProviderSailResearch,
        reasoning: READER_SUITE.ThinkingSailResearch,
        reasoningTokens: READER_SUITE.ReasoningTokensSailResearch,
        finishReason: READER_SUITE.FinishStop,
        requestMessages: [
          { role: READER_SUITE.SystemRole, content: READER_SUITE.SystemPromptText },
        ],
      }),
      buildTurnRecord(),
    ]);

    const reader = new ReplyLogReader({ logDir });
    const timeline = reader.queryCampaign(READER_SUITE.CampaignAlphaId);

    const plainDefault = ReplyLogReader.formatTimeline(timeline);
    assert.equal(plainDefault.includes(READER_SUITE.ThinkingSailResearch), false);
    assert.equal(plainDefault.includes(ReplyLogReader.Settings.ThinkingLabel), false);

    const plainWithThinking = ReplyLogReader.formatTimeline(timeline, { includeThinking: true });
    assert.ok(plainWithThinking.includes(`${ReplyLogReader.Settings.IndentFour}${ReplyLogReader.Settings.ThinkingLabel} ${READER_SUITE.ThinkingSailResearch}`));

    const plainAll = ReplyLogReader.formatTimeline(timeline, {
      includeRaw: true,
      includeThinking: true,
      includePrompts: true,
    });
    const plainReplyIndex = plainAll.indexOf(ReplyLogReader.Settings.RawLabel);
    const plainThinkingIndex = plainAll.indexOf(ReplyLogReader.Settings.ThinkingLabel);
    const plainPromptsIndex = plainAll.indexOf(ReplyLogReader.Settings.PromptsLabel);
    assert.ok(plainReplyIndex > READER_SUITE.Zero);
    assert.ok(plainReplyIndex < plainThinkingIndex);
    assert.ok(plainThinkingIndex < plainPromptsIndex);

    const mdDefault = ReplyLogReader.formatTimeline(timeline, { markdown: true });
    assert.equal(mdDefault.includes(READER_SUITE.PedantSubheading), false);
    assert.equal(mdDefault.includes(ReplyLogReader.Settings.ThinkingLabel), false);

    const mdThinkingOnly = ReplyLogReader.formatTimeline(timeline, {
      markdown: true,
      includeThinking: true,
    });
    assert.ok(mdThinkingOnly.includes(READER_SUITE.PedantSubheading));
    assert.ok(mdThinkingOnly.includes(
      [
        ReplyLogReader.Settings.ThinkingLabel,
        READER_SUITE.MarkdownCodeFence,
        READER_SUITE.ThinkingSailResearch,
        READER_SUITE.MarkdownCodeFence,
      ].join(READER_SUITE.Newline),
    ));

    const mdRawAndThinking = ReplyLogReader.formatTimeline(timeline, {
      markdown: true,
      includeRaw: true,
      includeThinking: true,
      includePrompts: true,
    });
    const mdReplyIndex = mdRawAndThinking.indexOf(ReplyLogReader.Settings.RawLabel);
    const mdThinkingIndex = mdRawAndThinking.indexOf(ReplyLogReader.Settings.ThinkingLabel);
    const mdPromptsIndex = mdRawAndThinking.indexOf(ReplyLogReader.Settings.PromptsLabel);
    assert.ok(mdReplyIndex > READER_SUITE.Zero);
    assert.ok(mdReplyIndex < mdThinkingIndex);
    assert.ok(mdThinkingIndex < mdPromptsIndex);

    const fencedDir = createTempDir(testContext);
    writeJsonlFile(path.join(fencedDir, READER_SUITE.CampaignAlphaFile), [
      buildCallRecord({
        stage: SpendStage.Pedant,
        action: ReplyLogAction.PedantCheck,
        reasoning: READER_SUITE.ThinkingWithBackticks,
        reasoningTokens: READER_SUITE.ReasoningTokensSailResearch,
        provider: READER_SUITE.ProviderSailResearch,
      }),
    ]);
    const fencedTimeline = new ReplyLogReader({ logDir: fencedDir }).queryCampaign(READER_SUITE.CampaignAlphaId);
    const fencedMd = ReplyLogReader.formatTimeline(fencedTimeline, {
      markdown: true,
      includeThinking: true,
    });
    assert.ok(fencedMd.includes(
      [
        ReplyLogReader.Settings.ThinkingLabel,
        READER_SUITE.FourBacktickFence,
        READER_SUITE.ThinkingWithBackticks,
        READER_SUITE.FourBacktickFence,
      ].join(READER_SUITE.Newline),
    ));

    const emptyThinkingDir = createTempDir(testContext);
    writeJsonlFile(path.join(emptyThinkingDir, READER_SUITE.CampaignAlphaFile), [
      buildCallRecord({
        timestamp: READER_SUITE.TsAlphaTurn14Call1,
        stage: SpendStage.Scribe,
        action: ReplyLogAction.BookPass,
        provider: READER_SUITE.ProviderTogether,
        reasoning: null,
        reasoningTokens: READER_SUITE.ReasoningTokensTogether,
        finishReason: READER_SUITE.FinishLength,
        usage: {
          promptTokens: READER_SUITE.PromptTokens,
          completionTokens: READER_SUITE.CompletionTokensTogether,
          costUsd: READER_SUITE.CostSmall,
        },
      }),
      buildCallRecord({
        timestamp: READER_SUITE.TsAlphaTurn14Call2,
        stage: SpendStage.Pedant,
        action: ReplyLogAction.PedantCheck,
        reasoning: READER_SUITE.EmptyString,
      }),
    ]);
    const emptyTimeline = new ReplyLogReader({ logDir: emptyThinkingDir }).queryCampaign(READER_SUITE.CampaignAlphaId);
    const emptyPlain = ReplyLogReader.formatTimeline(emptyTimeline, { includeThinking: true });
    const emptyMd = ReplyLogReader.formatTimeline(emptyTimeline, { markdown: true, includeThinking: true });
    assert.equal(emptyPlain.includes(ReplyLogReader.Settings.ThinkingLabel), false);
    assert.equal(emptyMd.includes(ReplyLogReader.Settings.ThinkingLabel), false);
    assert.equal(emptyMd.includes(ReplyLogReader.Settings.MarkdownH4Prefix), false);
  });

  it('appends thinking token counts and provider to the tokens cell while keeping 8 markdown cells', (testContext) => {
    const logDir = createTempDir(testContext);
    writeJsonlFile(path.join(logDir, READER_SUITE.CampaignAlphaFile), [
      buildCallRecord({
        timestamp: READER_SUITE.TsAlphaTurn10,
        runId: READER_SUITE.RunIdOne,
        stage: SpendStage.Scribe,
        action: ReplyLogAction.BookPass,
        provider: READER_SUITE.ProviderTogether,
        reasoning: null,
        reasoningTokens: READER_SUITE.ReasoningTokensTogether,
        finishReason: READER_SUITE.FinishLength,
        usage: {
          promptTokens: READER_SUITE.PromptTokens,
          completionTokens: READER_SUITE.CompletionTokensTogether,
          costUsd: READER_SUITE.CostSmall,
        },
      }),
      buildCallRecord({
        timestamp: READER_SUITE.TsAlphaTurn12,
        runId: READER_SUITE.RunIdOne,
        stage: SpendStage.Pedant,
        action: ReplyLogAction.PedantCheck,
        reasoningTokens: READER_SUITE.Zero,
        provider: null,
      }),
      buildCallRecord({
        timestamp: READER_SUITE.TsAlphaTurn14Call1,
        runId: READER_SUITE.RunIdOne,
        stage: SpendStage.Scribe,
        action: ReplyLogAction.BookPass,
        usage: null,
        provider: READER_SUITE.ProviderDoubleword,
        reasoning: READER_SUITE.ThinkingDoubleword,
        reasoningTokens: READER_SUITE.ReasoningTokensDoubleword,
        finishReason: READER_SUITE.FinishLength,
      }),
      buildCallRecord({
        timestamp: READER_SUITE.TsAlphaTurn14Call2,
        runId: READER_SUITE.RunIdOne,
        stage: SpendStage.Pedant,
        action: ReplyLogAction.PedantCheck,
        provider: READER_SUITE.ProviderWithPipe,
      }),
    ]);

    const timeline = new ReplyLogReader({ logDir }).queryCampaign(READER_SUITE.CampaignAlphaId);
    const plain = ReplyLogReader.formatTimeline(timeline);
    assert.ok(plain.includes(READER_SUITE.ExpectedTogetherTokensSuffix));
    assert.ok(plain.includes(READER_SUITE.ExpectedZeroThinkSuffix));
    assert.ok(plain.includes(READER_SUITE.ExpectedNullUsageDoublewordCell));
    assert.ok(plain.includes(`${ReplyLogReader.Settings.ProviderPrefix}${READER_SUITE.ProviderWithPipe}`));

    const markdown = ReplyLogReader.formatTimeline(timeline, { markdown: true });
    const rows = parseMarkdownCallRows(markdown);
    assert.equal(rows.length, READER_SUITE.Four);
    for (const row of rows) {
      assert.equal(row.length, READER_SUITE.ExpectedMarkdownCellCount);
    }
    assert.ok(rows[READER_SUITE.Zero][READER_SUITE.Three].endsWith(READER_SUITE.ExpectedTogetherTokensSuffix));
    assert.ok(rows[READER_SUITE.One][READER_SUITE.Three].endsWith(READER_SUITE.ExpectedZeroThinkSuffix));
    assert.equal(rows[READER_SUITE.Two][READER_SUITE.Three], READER_SUITE.ExpectedNullUsageDoublewordCell);
    assert.ok(rows[READER_SUITE.Three][READER_SUITE.Three].includes(READER_SUITE.EscapedProviderWithPipe));

    const nonFiniteTimeline = {
      campaign: null,
      entries: [
        {
          runId: READER_SUITE.RunIdTwo,
          turnSeq: null,
          timestamp: READER_SUITE.TsAlphaTurn10,
          turn: null,
          calls: [
            buildCallRecord({ reasoningTokens: Number.NaN, provider: READER_SUITE.EmptyString }),
            buildCallRecord({ reasoningTokens: Number.POSITIVE_INFINITY }),
          ],
        },
      ],
    };
    const nonFinitePlain = ReplyLogReader.formatTimeline(nonFiniteTimeline);
    assert.equal(nonFinitePlain.includes(ReplyLogReader.Settings.ThinkingTokensPrefix), false);
    assert.equal(nonFinitePlain.includes(ReplyLogReader.Settings.ProviderPrefix), false);
  });

  it('keeps legacy records without reasoning fields byte-identical with and without includeThinking', (testContext) => {
    const logDir = createTempDir(testContext);
    writeJsonlFile(path.join(logDir, READER_SUITE.CampaignAlphaFile), [
      buildCallRecord(),
      buildTurnRecord(),
    ]);

    const timeline = new ReplyLogReader({ logDir }).queryCampaign(READER_SUITE.CampaignAlphaId);
    const plainWithout = ReplyLogReader.formatTimeline(timeline);
    const plainWith = ReplyLogReader.formatTimeline(timeline, { includeThinking: true });
    assert.equal(plainWith, plainWithout);
    assert.equal(plainWith.includes(ReplyLogReader.Settings.ThinkingTokensPrefix), false);
    assert.equal(plainWith.includes(ReplyLogReader.Settings.ProviderPrefix), false);
    assert.equal(plainWith.includes(ReplyLogReader.Settings.ThinkingLabel), false);

    const mdWithout = ReplyLogReader.formatTimeline(timeline, { markdown: true });
    const mdWith = ReplyLogReader.formatTimeline(timeline, { markdown: true, includeThinking: true });
    assert.equal(mdWith, mdWithout);
    const mdRows = parseMarkdownCallRows(mdWith);
    assert.equal(mdRows.length, READER_SUITE.One);
    assert.equal(mdRows[READER_SUITE.Zero].length, READER_SUITE.ExpectedMarkdownCellCount);
  });

  it('validates --thinking CLI flag and includeThinking option strictly', () => {
    const withFlag = ReplyLogReader.parseArgs([ReplyLogReader.Settings.Flags.Thinking]);
    assert.equal(withFlag.thinking, true);

    const withoutFlag = ReplyLogReader.parseArgs([]);
    assert.equal(withoutFlag.thinking, false);

    assert.throws(
      () => ReplyLogReader.parseArgs([
        ReplyLogReader.Settings.Flags.Thinking,
        ReplyLogReader.Settings.Flags.Thinking,
      ]),
      RangeError,
    );

    assert.throws(
      () => ReplyLogReader.formatTimeline(
        { entries: [] },
        { includeThinking: READER_SUITE.InvalidBooleanString },
      ),
      TypeError,
    );

    assert.throws(
      () => ReplyLogReader.formatTimeline(
        { entries: [] },
        { thinking: true },
      ),
      TypeError,
    );

    assert.throws(
      () => ReplyLogReader.formatTimeline(
        { entries: [] },
        new Date(),
      ),
      TypeError,
    );

    const symbolKey = Symbol(READER_SUITE.SymbolOptionDescription);
    assert.throws(
      () => ReplyLogReader.formatTimeline(
        { entries: [] },
        { [symbolKey]: true },
      ),
      TypeError,
    );

    const nullProtoOptions = Object.create(null);
    nullProtoOptions.includeThinking = true;
    assert.equal(
      ReplyLogReader.formatTimeline({ entries: [] }, nullProtoOptions),
      ReplyLogReader.Settings.NoEntriesMessage,
    );
  });

  it('supports --thinking end-to-end in scripts/read-replies.mjs and lists it in --help', (testContext) => {
    const workDir = createTempDir(testContext);
    const logDir = createTempDir(testContext);
    writeJsonlFile(path.join(logDir, READER_SUITE.CampaignAlphaFile), [
      buildCallRecord({
        stage: SpendStage.Pedant,
        action: ReplyLogAction.PedantCheck,
        provider: READER_SUITE.ProviderSailResearch,
        reasoning: READER_SUITE.ThinkingSailResearch,
        reasoningTokens: READER_SUITE.ReasoningTokensSailResearch,
        finishReason: READER_SUITE.FinishStop,
      }),
      buildTurnRecord(),
    ]);

    const helpOutput = runReadRepliesCli(workDir, [ReplyLogReader.Settings.Flags.Help]);
    assert.ok(helpOutput.includes(ReplyLogReader.Settings.Flags.Thinking));

    const withoutThinkingOutput = runReadRepliesCli(workDir, [
      ReplyLogReader.Settings.Flags.Dir,
      logDir,
      ReplyLogReader.Settings.Flags.CampaignShort,
      READER_SUITE.CampaignAlphaShortId,
    ]);
    assert.equal(withoutThinkingOutput.includes(READER_SUITE.ThinkingSailResearch), false);
    assert.equal(withoutThinkingOutput.includes(ReplyLogReader.Settings.ThinkingLabel), false);
    assert.ok(withoutThinkingOutput.includes(READER_SUITE.ExpectedSailResearchTokensSuffix));

    const withThinkingOutput = runReadRepliesCli(workDir, [
      ReplyLogReader.Settings.Flags.Dir,
      logDir,
      ReplyLogReader.Settings.Flags.CampaignShort,
      READER_SUITE.CampaignAlphaShortId,
      ReplyLogReader.Settings.Flags.Thinking,
    ]);
    assert.ok(withThinkingOutput.includes(READER_SUITE.ThinkingSailResearch));
    assert.ok(withThinkingOutput.includes(ReplyLogReader.Settings.ThinkingLabel));
    assert.ok(withThinkingOutput.includes(READER_SUITE.ExpectedSailResearchTokensSuffix));
  });

  it('appends place=<placeType> to scene summaries only when placeType is a non-empty string', (testContext) => {
    const placeSuite = Object.freeze({
      PlaceTypeOffice: 'Office',
      ExpectedPlaceFragment: ' | place=Office',
      UnexpectedPlacePrefix: ' | place=',
      RunIdTwo: 'run-place-null',
      TurnSeqFifteen: 15,
    });
    const logDir = createTempDir(testContext);
    writeJsonlFile(path.join(logDir, READER_SUITE.CampaignAlphaFile), [
      buildTurnRecord({
        scene: {
          ...buildTurnRecord().scene,
          placeType: placeSuite.PlaceTypeOffice,
        },
      }),
      buildTurnRecord({
        runId: placeSuite.RunIdTwo,
        turnSeq: placeSuite.TurnSeqFifteen,
        scene: {
          ...buildTurnRecord().scene,
          placeType: null,
        },
      }),
    ]);

    const reader = new ReplyLogReader({ logDir });
    const timeline = reader.queryCampaign(READER_SUITE.CampaignAlphaId);
    const plainLines = ReplyLogReader.formatTimeline(timeline).split(READER_SUITE.Newline);
    const officeHeader = plainLines.find((line) => line.includes(placeSuite.ExpectedPlaceFragment));
    assert.ok(officeHeader !== undefined);

    const turnFifteenHeader = plainLines.find(
      (line) => line.includes(`${ReplyLogReader.Settings.TurnHeaderPrefix}${placeSuite.TurnSeqFifteen}`),
    );
    assert.ok(turnFifteenHeader !== undefined);
    assert.equal(turnFifteenHeader.includes(placeSuite.UnexpectedPlacePrefix), false);

    const markdownOutput = ReplyLogReader.formatTimeline(timeline, { markdown: true });
    assert.equal(markdownOutput.includes(placeSuite.ExpectedPlaceFragment), true);
  });

  it('formats per-call cache telemetry before think= and via provider while handling zero/invalid promptTokens and legacy nulls', (testContext) => {
    const cacheCallSuite = Object.freeze({
      Zero: 0,
      One: 1,
      Two: 2,
      Three: 3,
      Four: 4,
      PromptHigh: 2000,
      CompletionCount: 80,
      CachedHit: 1500,
      CacheWriteHit: 250,
      CachedWithoutPrompt: 120,
      CachedStringPrompt: 50,
      StringPromptTokens: '2000',
      NegativeNumber: -10,
      RunIdCache: 'run-cache-call',
      ExpectedFullCell: '2000/80 tok cached=1500 (75%) write=250 think=47 via Sail Research',
      ExpectedZeroPromptCell: '0/80 tok cached=120',
      ExpectedZeroValuesCell: '2000/80 tok cached=0 (0%) write=0',
      ExpectedInfinityPromptCell: 'Infinity/80 tok cached=50',
      ExpectedStringPromptCell: '2000/80 tok cached=50',
      ExpectedLegacyCell: '200/60 tok',
      PercentSign: '%',
      NanText: 'NaN',
    });

    const logDir = createTempDir(testContext);
    writeJsonlFile(path.join(logDir, READER_SUITE.CampaignAlphaFile), [
      buildCallRecord({
        timestamp: READER_SUITE.TsAlphaTurn10,
        runId: cacheCallSuite.RunIdCache,
        stage: SpendStage.Mind,
        provider: READER_SUITE.ProviderSailResearch,
        reasoningTokens: READER_SUITE.ReasoningTokensSailResearch,
        usage: {
          promptTokens: cacheCallSuite.PromptHigh,
          completionTokens: cacheCallSuite.CompletionCount,
          cachedTokens: cacheCallSuite.CachedHit,
          cacheWriteTokens: cacheCallSuite.CacheWriteHit,
          costUsd: READER_SUITE.CostSmall,
        },
      }),
      buildCallRecord({
        timestamp: READER_SUITE.TsAlphaTurn12,
        runId: cacheCallSuite.RunIdCache,
        stage: SpendStage.Director,
        usage: {
          promptTokens: cacheCallSuite.Zero,
          completionTokens: cacheCallSuite.CompletionCount,
          cachedTokens: cacheCallSuite.CachedWithoutPrompt,
          cacheWriteTokens: null,
          costUsd: null,
        },
      }),
      buildCallRecord({
        timestamp: READER_SUITE.TsAlphaTurn14Call1,
        runId: cacheCallSuite.RunIdCache,
        stage: SpendStage.Composer,
        usage: {
          promptTokens: cacheCallSuite.PromptHigh,
          completionTokens: cacheCallSuite.CompletionCount,
          cachedTokens: cacheCallSuite.Zero,
          cacheWriteTokens: cacheCallSuite.Zero,
          costUsd: READER_SUITE.CostSmall,
        },
      }),
      buildCallRecord({
        timestamp: READER_SUITE.TsAlphaTurn14Call2,
        runId: cacheCallSuite.RunIdCache,
        stage: SpendStage.Scribe,
        usage: {
          promptTokens: READER_SUITE.PromptTokens,
          completionTokens: READER_SUITE.CompletionTokens,
          cachedTokens: null,
          cacheWriteTokens: null,
          costUsd: READER_SUITE.CostSmall,
        },
      }),
    ]);

    const timeline = new ReplyLogReader({ logDir }).queryCampaign(READER_SUITE.CampaignAlphaId);
    const plain = ReplyLogReader.formatTimeline(timeline);
    assert.equal(plain.includes(cacheCallSuite.ExpectedFullCell), true);
    assert.equal(plain.includes(cacheCallSuite.ExpectedZeroPromptCell), true);
    assert.equal(plain.includes(cacheCallSuite.ExpectedZeroValuesCell), true);
    assert.equal(plain.includes(cacheCallSuite.NanText), false);

    const markdown = ReplyLogReader.formatTimeline(timeline, { markdown: true });
    const rows = parseMarkdownCallRows(markdown);
    assert.equal(rows.length, cacheCallSuite.Four);
    for (const row of rows) {
      assert.equal(row.length, READER_SUITE.ExpectedMarkdownCellCount);
    }
    assert.equal(rows[cacheCallSuite.Zero][cacheCallSuite.Three], cacheCallSuite.ExpectedFullCell);
    assert.equal(rows[cacheCallSuite.One][cacheCallSuite.Three], cacheCallSuite.ExpectedZeroPromptCell);
    assert.equal(rows[cacheCallSuite.One][cacheCallSuite.Three].includes(cacheCallSuite.PercentSign), false);
    assert.equal(rows[cacheCallSuite.Two][cacheCallSuite.Three], cacheCallSuite.ExpectedZeroValuesCell);
    assert.equal(rows[cacheCallSuite.Three][cacheCallSuite.Three], cacheCallSuite.ExpectedLegacyCell);

    const edgeTimeline = {
      campaign: null,
      entries: [
        {
          runId: cacheCallSuite.RunIdCache,
          turnSeq: null,
          timestamp: READER_SUITE.TsAlphaTurn10,
          turn: null,
          calls: [
            buildCallRecord({
              usage: {
                promptTokens: Number.POSITIVE_INFINITY,
                completionTokens: cacheCallSuite.CompletionCount,
                cachedTokens: cacheCallSuite.CachedStringPrompt,
                cacheWriteTokens: cacheCallSuite.NegativeNumber,
              },
            }),
            buildCallRecord({
              usage: {
                promptTokens: cacheCallSuite.StringPromptTokens,
                completionTokens: cacheCallSuite.CompletionCount,
                cachedTokens: cacheCallSuite.CachedStringPrompt,
                cacheWriteTokens: Number.NaN,
              },
            }),
            buildCallRecord({
              usage: [],
            }),
          ],
        },
      ],
    };
    const edgeRows = parseMarkdownCallRows(ReplyLogReader.formatTimeline(edgeTimeline, { markdown: true }));
    assert.equal(edgeRows.length, cacheCallSuite.Three);
    assert.equal(edgeRows[cacheCallSuite.Zero][cacheCallSuite.Three], cacheCallSuite.ExpectedInfinityPromptCell);
    assert.equal(edgeRows[cacheCallSuite.One][cacheCallSuite.Three], cacheCallSuite.ExpectedStringPromptCell);
    assert.equal(edgeRows[cacheCallSuite.Two][cacheCallSuite.Three], ReplyLogReader.Settings.TokensUnavailable);
    assert.equal(edgeRows[cacheCallSuite.Zero][cacheCallSuite.Three].includes(cacheCallSuite.PercentSign), false);
    assert.equal(edgeRows[cacheCallSuite.One][cacheCallSuite.Three].includes(cacheCallSuite.PercentSign), false);
  });

  it('aggregates campaign cache telemetry with measuredPromptTokens denominator and formats Cache column cleanly', (testContext) => {
    const campaignCacheSuite = Object.freeze({
      Zero: 0,
      One: 1,
      Two: 2,
      Three: 3,
      Six: 6,
      Seven: 7,
      ExpectedCampaignColumns: 9,
      LegacyPromptTokens: 10000,
      MeasuredPromptOne: 2000,
      MeasuredPromptTwo: 1000,
      CachedOne: 1500,
      CachedTwo: 900,
      WriteOne: 250,
      WriteOnlyPrompt: 500,
      WriteOnlyTokens: 400,
      ExpectedMixedTotalPrompt: 13000,
      ExpectedMixedMeasuredPrompt: 3000,
      ExpectedMixedCached: 2400,
      ExpectedMixedWrite: 250,
      ExpectedMixedCacheCell: '2400/3000 (80%) w=250',
      ExpectedWriteOnlyCacheCell: '0 w=400',
      ExpectedNoWriteCacheCell: '600/1000 (60%)',
      NoWriteCached: 600,
      NoWriteMeasured: 1000,
      NoWriteCampaignId: 'camp-nowrite-4444',
      NoWriteShortId: 'campnowr',
      NoWriteTitle: 'Steady Cache',
      BrokenRawShortId: 'rawbad01',
      BrokenRawTitle: 'Raw Bad Telemetry',
      MalformedStringValue: 'not-a-number',
      NegativeValue: -20,
      ExpectedBrokenCacheCell: '0',
      MarkdownHeaderSnippet: '| Cost | Cache | Size |',
      NanText: 'NaN',
    });

    const logDir = createTempDir(testContext);
    writeJsonlFile(path.join(logDir, READER_SUITE.CampaignAlphaFile), [
      buildCallRecord({
        timestamp: READER_SUITE.TsAlphaTurn10,
        usage: {
          promptTokens: campaignCacheSuite.LegacyPromptTokens,
          completionTokens: READER_SUITE.CompletionTokens,
          costUsd: READER_SUITE.CostSmall,
        },
      }),
      buildCallRecord({
        timestamp: READER_SUITE.TsAlphaTurn12,
        usage: {
          promptTokens: campaignCacheSuite.MeasuredPromptOne,
          completionTokens: READER_SUITE.CompletionTokens,
          cachedTokens: campaignCacheSuite.CachedOne,
          cacheWriteTokens: campaignCacheSuite.WriteOne,
          costUsd: READER_SUITE.CostSmall,
        },
      }),
      buildCallRecord({
        timestamp: READER_SUITE.TsAlphaTurn14Call1,
        usage: {
          promptTokens: campaignCacheSuite.MeasuredPromptTwo,
          completionTokens: READER_SUITE.CompletionTokens,
          cachedTokens: campaignCacheSuite.CachedTwo,
          cacheWriteTokens: null,
          costUsd: READER_SUITE.CostSmall,
        },
      }),
      buildCallRecord({
        timestamp: READER_SUITE.TsAlphaTurn14Call2,
        usage: [],
      }),
    ]);
    writeJsonlFile(path.join(logDir, READER_SUITE.CampaignBetaFile), [
      buildCallRecord({
        timestamp: READER_SUITE.TsBetaTurn,
        campaignId: READER_SUITE.CampaignBetaId,
        campaignTitle: READER_SUITE.CampaignBetaTitle,
        usage: {
          promptTokens: campaignCacheSuite.LegacyPromptTokens,
          completionTokens: READER_SUITE.CompletionTokens,
          costUsd: READER_SUITE.CostSmall,
        },
      }),
    ]);
    writeJsonlFile(path.join(logDir, READER_SUITE.CampaignGammaFile), [
      buildCallRecord({
        timestamp: READER_SUITE.TsGammaTurn,
        campaignId: READER_SUITE.CampaignGammaId,
        campaignTitle: READER_SUITE.CampaignGammaTitle,
        usage: {
          promptTokens: campaignCacheSuite.WriteOnlyPrompt,
          completionTokens: READER_SUITE.CompletionTokens,
          cachedTokens: null,
          cacheWriteTokens: campaignCacheSuite.WriteOnlyTokens,
          costUsd: READER_SUITE.CostSmall,
        },
      }),
    ]);

    const reader = new ReplyLogReader({ logDir });
    const listResult = reader.listCampaigns();
    assert.equal(listResult.campaigns.length, campaignCacheSuite.Three);

    const betaSummary = listResult.campaigns[campaignCacheSuite.Zero];
    const alphaSummary = listResult.campaigns[campaignCacheSuite.One];
    const gammaSummary = listResult.campaigns[campaignCacheSuite.Two];

    assert.equal(betaSummary.campaignId, READER_SUITE.CampaignBetaId);
    assert.equal(betaSummary.totalPromptTokens, campaignCacheSuite.LegacyPromptTokens);
    assert.equal(betaSummary.measuredPromptTokens, campaignCacheSuite.Zero);
    assert.equal(betaSummary.totalCachedTokens, campaignCacheSuite.Zero);
    assert.equal(betaSummary.totalCacheWriteTokens, campaignCacheSuite.Zero);
    assert.equal(betaSummary.hasCacheTelemetry, false);

    assert.equal(alphaSummary.campaignId, READER_SUITE.CampaignAlphaId);
    assert.equal(alphaSummary.totalPromptTokens, campaignCacheSuite.ExpectedMixedTotalPrompt);
    assert.equal(alphaSummary.measuredPromptTokens, campaignCacheSuite.ExpectedMixedMeasuredPrompt);
    assert.equal(alphaSummary.totalCachedTokens, campaignCacheSuite.ExpectedMixedCached);
    assert.equal(alphaSummary.totalCacheWriteTokens, campaignCacheSuite.ExpectedMixedWrite);
    assert.equal(alphaSummary.hasCacheTelemetry, true);

    assert.equal(gammaSummary.campaignId, READER_SUITE.CampaignGammaId);
    assert.equal(gammaSummary.totalPromptTokens, campaignCacheSuite.WriteOnlyPrompt);
    assert.equal(gammaSummary.measuredPromptTokens, campaignCacheSuite.Zero);
    assert.equal(gammaSummary.totalCachedTokens, campaignCacheSuite.Zero);
    assert.equal(gammaSummary.totalCacheWriteTokens, campaignCacheSuite.WriteOnlyTokens);
    assert.equal(gammaSummary.hasCacheTelemetry, true);

    const plainTable = ReplyLogReader.formatCampaignList(listResult);
    assert.equal(plainTable.includes(ReplyLogReader.Settings.Columns.Cache), true);
    assert.equal(plainTable.includes(campaignCacheSuite.ExpectedMixedCacheCell), true);
    assert.equal(plainTable.includes(campaignCacheSuite.ExpectedWriteOnlyCacheCell), true);
    assert.equal(plainTable.includes(campaignCacheSuite.NanText), false);

    const mdTable = ReplyLogReader.formatCampaignList(listResult, { markdown: true });
    assert.equal(mdTable.includes(campaignCacheSuite.MarkdownHeaderSnippet), true);
    const mdLines = mdTable.split(READER_SUITE.Newline);
    const settings = ReplyLogReader.Settings;
    const dataRows = mdLines.slice(campaignCacheSuite.Two).map((line) => line
      .slice(settings.MarkdownRowPrefix.length, -settings.MarkdownRowSuffix.length)
      .split(settings.MarkdownCellSeparator));
    assert.equal(dataRows.length, campaignCacheSuite.Three);
    for (const row of dataRows) {
      assert.equal(row.length, campaignCacheSuite.ExpectedCampaignColumns);
    }
    assert.equal(dataRows[campaignCacheSuite.Zero][campaignCacheSuite.Six], settings.Dash);
    assert.equal(dataRows[campaignCacheSuite.One][campaignCacheSuite.Six], campaignCacheSuite.ExpectedMixedCacheCell);
    assert.equal(dataRows[campaignCacheSuite.Two][campaignCacheSuite.Six], campaignCacheSuite.ExpectedWriteOnlyCacheCell);

    const rawCampaignArray = [
      {
        campaignId: campaignCacheSuite.NoWriteCampaignId,
        shortId: campaignCacheSuite.NoWriteShortId,
        title: campaignCacheSuite.NoWriteTitle,
        turnsCount: campaignCacheSuite.One,
        callsCount: campaignCacheSuite.Two,
        errorsCount: campaignCacheSuite.Zero,
        totalCostUsd: READER_SUITE.CostSmall,
        measuredPromptTokens: campaignCacheSuite.NoWriteMeasured,
        totalCachedTokens: campaignCacheSuite.NoWriteCached,
        totalCacheWriteTokens: campaignCacheSuite.Zero,
        hasCacheTelemetry: true,
        totalBytes: campaignCacheSuite.Zero,
        backupFileCount: campaignCacheSuite.Zero,
        lastTimestamp: READER_SUITE.TsAlphaTurn10,
      },
      {
        shortId: campaignCacheSuite.BrokenRawShortId,
        title: campaignCacheSuite.BrokenRawTitle,
        hasCacheTelemetry: true,
        totalCachedTokens: Number.NaN,
        measuredPromptTokens: Number.POSITIVE_INFINITY,
        totalCacheWriteTokens: campaignCacheSuite.NegativeValue,
      },
      {
        shortId: campaignCacheSuite.BrokenRawShortId,
        title: campaignCacheSuite.BrokenRawTitle,
        hasCacheTelemetry: true,
        totalCachedTokens: campaignCacheSuite.MalformedStringValue,
        measuredPromptTokens: null,
      },
      {
        shortId: campaignCacheSuite.BrokenRawShortId,
        title: campaignCacheSuite.BrokenRawTitle,
      },
    ];
    const rawMd = ReplyLogReader.formatCampaignList(rawCampaignArray, { markdown: true });
    assert.equal(rawMd.includes(campaignCacheSuite.NanText), false);
    const rawRows = rawMd.split(READER_SUITE.Newline).slice(campaignCacheSuite.Two).map((line) => line
      .slice(settings.MarkdownRowPrefix.length, -settings.MarkdownRowSuffix.length)
      .split(settings.MarkdownCellSeparator));
    assert.equal(rawRows[campaignCacheSuite.Zero][campaignCacheSuite.Six], campaignCacheSuite.ExpectedNoWriteCacheCell);
    assert.equal(rawRows[campaignCacheSuite.One][campaignCacheSuite.Six], campaignCacheSuite.ExpectedBrokenCacheCell);
    assert.equal(rawRows[campaignCacheSuite.Two][campaignCacheSuite.Six], campaignCacheSuite.ExpectedBrokenCacheCell);
    assert.equal(rawRows[campaignCacheSuite.Three][campaignCacheSuite.Six], settings.Dash);
    assert.equal(rawRows[campaignCacheSuite.Zero][campaignCacheSuite.Seven].length > campaignCacheSuite.Zero, true);
  });
});
