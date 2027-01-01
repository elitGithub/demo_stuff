import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { LogFileRotator } from '../src/logging/LogFileRotator.mjs';
import { ReplyLog } from '../src/openrouter/ReplyLog.mjs';
import { ReplyLogAction } from '../src/openrouter/ReplyLogAction.mjs';
import { ReplyLogReader } from '../src/openrouter/ReplyLogReader.mjs';
import { ReplyLogRecordType } from '../src/openrouter/ReplyLogRecordType.mjs';
import { ReplyLogTurnStatus } from '../src/openrouter/ReplyLogTurnStatus.mjs';
import { ReplyStatus } from '../src/openrouter/ReplyStatus.mjs';
import { SpendStage } from '../src/store/enums/SpendStage.mjs';
import { TurnMode } from '../src/store/enums/TurnMode.mjs';

const REPLY_LOG_SUITE = Object.freeze({
  TempPrefix: 'worlds-reply-log-suite-',
  Encoding: 'utf8',
  LogDirName: 'reply-logs',
  RealDirName: 'real-logs',
  FileAsDirName: 'file-sk-or-v1-secretkey123456',
  TargetFileName: 'victim.txt',
  BackupOneSuffix: '.1',
  BackupTwoSuffix: '.2',
  BackupThreeSuffix: '.3',
  FixedIso: '2026-12-08T12:00:00.000Z',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  ShortIdLength: 8,
  MaxSlugLength: 40,
  SmallMaxBytes: 340,
  InvalidMaxBytes: Object.freeze([0, -1, 1.5, '100', Number.NaN]),
  InvalidMaxBackups: Object.freeze([-1, 1.5, '2', Number.NaN]),
  InvalidEnumValues: Object.freeze(['unknown', '', null, 42]),
  BlankString: '   ',
  NonStringValue: 123,
  ModelName: 'openrouter/test-model',
  CampaignAlphaId: 'camp-alpha-9999',
  CampaignAlphaTitle: 'Iron Crown: Act I!',
  CampaignAlphaRenamedTitle: 'Shattered Throne',
  CampaignAlphaFile: 'iron-crown-act-i-campalph.jsonl',
  CampaignBetaId: 'camp-beta-1111',
  CampaignBetaTitle: 'Silver Watch',
  CampaignBetaFile: 'silver-watch-campbeta.jsonl',
  CampaignBetaDefaultFile: 'campaign-campbeta.jsonl',
  TraversalId: '../../etc/passwd',
  TraversalTitle: '../..//evil\0name',
  TraversalFile: 'evil-name-etcpassw.jsonl',
  NonAsciiId: '日本語!!!',
  LongTitle: 'This Title Is Very Long And Definitely Exceeds Forty Characters Easily',
  HashAlgorithm: 'sha256',
  HashEncoding: 'hex',
  CollisionFirstId: 'collId01-first',
  CollisionFirstTitle: 'First Collision',
  CollisionSecondId: 'collId01-second',
  CollisionSecondTitle: 'Second Collision',
  CollisionSecondRenamedTitle: 'Renamed Second',
  CollisionShortId: 'collid01',
  CollisionSecondPrefix: 'second-collision-',
  RunIdOne: 'run-uuid-1',
  RunIdTwo: 'run-uuid-2',
  TurnSeqTen: 10,
  TurnSeqTwelve: 12,
  UserTurnId: 'ut-1',
  AssistantTurnId: 'at-1',
  UserRole: 'user',
  CharacterMirra: 'Mirra',
  FinishStop: 'stop',
  AttemptOne: 1,
  DurationMs: 42,
  PromptTokens: 100,
  CompletionTokens: 50,
  CostUsd: 0.0012,
  Temperature: 0.7,
  MinP: 0.05,
  FrequencyPenalty: 0.2,
  PresencePenalty: 0.1,
  ReasoningMedium: 'medium',
  MaxTokens: 1024,
  SceneLocation: 'Harbor Gate',
  TimeLabel: 'dusk',
  SceneStyle: 'tension',
  SceneTypePublic: 'public',
  DirectorIntent: 'Build suspense at the gate.',
  DirectorSituation: 'Guards inspect the cart.',
  SpeakerTypeCharacter: 'character',
  BeatThoughts: 'Keep calm.',
  BeatNext: 'Offer the pass.',
  ReasoningText: 'Check the guards before offering the pass.',
  ReasoningTokens: 47,
  ProviderName: 'Sail Research',
  PlayerInputText: 'I show the pass.',
  OocNudgeText: 'Keep it terse.',
  WarningText: 'Minor warning.',
  SecretBearer: 'Bearer secretToken123456',
  SecretKey: 'sk-or-v1-secretkey123456',
  SecretReplyPrefix: 'Authorization: ',
  SecretReplyMiddle: ' with ',
  SecretErrorPrefix: 'Rejected ',
  SecretTurnPrefix: 'Player leaked ',
  TargetSentinel: 'untouched-target\n',
  SymlinkWarningError: 'Failed with Bearer secretToken123456\nand sk-or-v1-secretkey123456',
  ResolverError: 'resolver boom',
  ClockError: 'clock boom',
  LongReplyPayload: 'A'.repeat(180),
  ExpectedRecordTypeValues: Object.freeze(['call', 'turn']),
  ExpectedTurnStatusValues: Object.freeze(['committed', 'failed', 'aborted']),
  ExpectedActionCount: 51,
  ExpectedWorldStateActionLabels: Object.freeze([
    Object.freeze([ReplyLogAction.WorldStateExtract, 'world_state_extract', 'World-State Extract']),
    Object.freeze([ReplyLogAction.WorldStateExtractRepair, 'world_state_extract_repair', 'World-State Extract Repair']),
    Object.freeze([ReplyLogAction.WorldStateAudit, 'world_state_audit', 'World-State Audit']),
    Object.freeze([ReplyLogAction.WorldStateAuditRepair, 'world_state_audit_repair', 'World-State Audit Repair']),
    Object.freeze([ReplyLogAction.WorldStateMigration, 'world_state_migration', 'World-State Migration']),
    Object.freeze([ReplyLogAction.WorldStateMigrationRepair, 'world_state_migration_repair', 'World-State Migration Repair']),
    Object.freeze([ReplyLogAction.RelationshipRestructure, 'relationship_restructure', 'Relationship Restructure']),
    Object.freeze([ReplyLogAction.RelationshipRestructureRepair, 'relationship_restructure_repair', 'Relationship Restructure Repair']),
    Object.freeze([ReplyLogAction.MuseRemindPlan, 'muse_remind_plan', 'Muse Remind Plan']),
    Object.freeze([ReplyLogAction.MuseRemindPlanRepair, 'muse_remind_plan_repair', 'Muse Remind Plan Repair']),
    Object.freeze([ReplyLogAction.MuseRemindAnswer, 'muse_remind_answer', 'Muse Remind Answer']),
    Object.freeze([ReplyLogAction.MuseRemindAnswerRepair, 'muse_remind_answer_repair', 'Muse Remind Answer Repair']),
  ]),
  DegenerateRetryLabel: 'Degenerate Retry',
  DegenerateFallbackLabel: 'Degenerate Fallback',
  RegenerateBeatLabel: 'Regenerate Beat',
  DegenerateActionsCsv: 'degenerate_retry,degenerate_fallback,regenerate_beat',
  RunIdDegenerate: 'run-degen-1',
  RunIdDegenerateFallback: 'run-degen-2',
  RunIdRegenBeat: 'run-regen-beat-1',
  TurnSeqFourteen: 14,
  AssistantTurnRegenId: 'at-regen-1',
  UserTurnRegenId: 'ut-regen-1',
  DegenerateReplyText: 'She steadies her breath and speaks.',
  RegeneratedBeatText: 'The guard lowers his lantern.',
});

/**
 * @param {import('node:test').TestContext} testContext
 * @returns {string}
 */
function createTempDir(testContext) {
  const dirPath = fs.mkdtempSync(path.join(os.tmpdir(), REPLY_LOG_SUITE.TempPrefix));
  testContext.after(() => {
    fs.rmSync(dirPath, { recursive: true, force: true });
  });
  return dirPath;
}

/**
 * @returns {{write: (text: string) => boolean, chunks: string[]}}
 */
function createStderrBuffer() {
  const chunks = [];
  return {
    chunks,
    /**
     * @param {string} text
     * @returns {boolean}
     */
    write(text) {
      chunks.push(text);
      return true;
    },
  };
}

/**
 * @param {string} filePath
 * @returns {Record<string, unknown>[]}
 * @throws {Error}
 */
function readJsonLines(filePath) {
  const rawContent = fs.readFileSync(filePath, REPLY_LOG_SUITE.Encoding).trimEnd();
  if (rawContent.length === REPLY_LOG_SUITE.Zero) {
    return [];
  }
  return rawContent.split(ReplyLog.Settings.Newline).map((lineText) => JSON.parse(lineText));
}

describe('ReplyLog enums', () => {
  it('freezes ReplyLogRecordType, ReplyLogAction, and ReplyLogTurnStatus with working label() checks', () => {
    const suite = REPLY_LOG_SUITE;

    assert.equal(Object.isFrozen(ReplyLogRecordType), true);
    assert.equal(Object.isFrozen(ReplyLogRecordType.AllValues), true);
    assert.deepEqual(ReplyLogRecordType.AllValues, suite.ExpectedRecordTypeValues);
    for (const validValue of ReplyLogRecordType.AllValues) {
      assert.equal(typeof ReplyLogRecordType.label(validValue), ReplyLog.Settings.TypeNames.String);
    }

    assert.equal(Object.isFrozen(ReplyLogAction), true);
    assert.equal(Object.isFrozen(ReplyLogAction.AllValues), true);
    assert.equal(ReplyLogAction.AllValues.length, suite.ExpectedActionCount);
    for (const validAction of ReplyLogAction.AllValues) {
      assert.equal(typeof ReplyLogAction.label(validAction), ReplyLog.Settings.TypeNames.String);
    }
    for (const [enumValue, expectedWireValue, expectedLabel] of suite.ExpectedWorldStateActionLabels) {
      assert.equal(enumValue, expectedWireValue);
      assert.equal(ReplyLogAction.AllValues.includes(enumValue), true);
      assert.equal(ReplyLogAction.label(enumValue), expectedLabel);
    }

    assert.equal(Object.isFrozen(ReplyLogTurnStatus), true);
    assert.equal(Object.isFrozen(ReplyLogTurnStatus.AllValues), true);
    assert.deepEqual(ReplyLogTurnStatus.AllValues, suite.ExpectedTurnStatusValues);
    for (const validStatus of ReplyLogTurnStatus.AllValues) {
      assert.equal(typeof ReplyLogTurnStatus.label(validStatus), ReplyLog.Settings.TypeNames.String);
    }

    for (const badEnumValue of suite.InvalidEnumValues) {
      assert.throws(() => ReplyLogRecordType.label(badEnumValue), RangeError);
      assert.throws(() => ReplyLogAction.label(badEnumValue), RangeError);
      assert.throws(() => ReplyLogTurnStatus.label(badEnumValue), RangeError);
    }
  });
});

describe('ReplyLog constructor validation', () => {
  it('throws TypeError or RangeError on invalid options', (testContext) => {
    const suite = REPLY_LOG_SUITE;
    const logDir = path.join(createTempDir(testContext), suite.LogDirName);

    assert.throws(() => new ReplyLog(null), TypeError);
    assert.throws(() => new ReplyLog([]), TypeError);
    assert.throws(() => new ReplyLog({ logDir: suite.NonStringValue }), TypeError);
    assert.throws(() => new ReplyLog({ logDir: suite.BlankString }), RangeError);
    for (const badMaxBytes of suite.InvalidMaxBytes) {
      assert.throws(() => new ReplyLog({ logDir, maxBytes: badMaxBytes }), RangeError);
    }
    for (const badMaxBackups of suite.InvalidMaxBackups) {
      assert.throws(() => new ReplyLog({ logDir, maxBackups: badMaxBackups }), RangeError);
    }
    assert.throws(() => new ReplyLog({ logDir, campaignTitleResolver: suite.NonStringValue }), TypeError);
    assert.throws(() => new ReplyLog({ logDir, clock: suite.NonStringValue }), TypeError);
    assert.throws(() => new ReplyLog({ logDir, stderr: null }), TypeError);
    assert.throws(() => new ReplyLog({ logDir, stderr: {} }), TypeError);
  });
});

describe('ReplyLog per-campaign routing, collision handling, and schema', () => {
  it('routes null campaignId to general.jsonl and sanitizes path traversal, non-ASCII IDs, and long titles', (testContext) => {
    const suite = REPLY_LOG_SUITE;
    const tempDir = createTempDir(testContext);
    const logDir = path.join(tempDir, suite.LogDirName);
    const stderr = createStderrBuffer();
    const replyLog = new ReplyLog({
      logDir,
      clock: () => new Date(suite.FixedIso),
      stderr,
    });

    replyLog.append({
      stage: SpendStage.Director,
      campaignId: null,
      model: suite.ModelName,
      status: ReplyStatus.Ok,
      reply: suite.PlayerInputText,
    });
    replyLog.append({
      stage: SpendStage.Mind,
      campaignId: suite.TraversalId,
      campaignTitle: suite.TraversalTitle,
      model: suite.ModelName,
      status: ReplyStatus.Ok,
    });
    replyLog.append({
      stage: SpendStage.Composer,
      campaignId: suite.NonAsciiId,
      campaignTitle: suite.LongTitle,
      model: suite.ModelName,
      status: ReplyStatus.Ok,
    });
    replyLog.append({
      stage: SpendStage.Scribe,
      campaignId: suite.CampaignBetaId,
      campaignTitle: suite.BlankString,
      model: suite.ModelName,
      status: ReplyStatus.Ok,
    });

    assert.equal(stderr.chunks.length, suite.Zero);
    assert.equal(fs.existsSync(path.join(logDir, ReplyLog.Settings.GeneralFileName)), true);
    assert.equal(fs.existsSync(path.join(logDir, suite.TraversalFile)), true);

    const nonAsciiHash = crypto
      .createHash(suite.HashAlgorithm)
      .update(suite.NonAsciiId)
      .digest(suite.HashEncoding)
      .slice(suite.Zero, suite.ShortIdLength);
    const expectedSlug = suite.LongTitle
      .toLowerCase()
      .replace(ReplyLog.Settings.NonAlphanumericRunPattern, ReplyLog.Settings.Hyphen)
      .slice(suite.Zero, suite.MaxSlugLength)
      .replace(ReplyLog.Settings.TrailingHyphenPattern, ReplyLog.Settings.EmptyString);
    assert.equal(expectedSlug.length <= suite.MaxSlugLength, true);
    assert.equal(expectedSlug.endsWith(ReplyLog.Settings.Hyphen), false);
    assert.equal(
      fs.existsSync(path.join(logDir, `${expectedSlug}-${nonAsciiHash}${ReplyLog.Settings.FileExtension}`)),
      true,
    );
    assert.equal(
      fs.existsSync(path.join(logDir, suite.CampaignBetaDefaultFile)),
      true,
    );
  });

  it('reuses existing files across restarts after campaign renames and disambiguates shortId collisions', (testContext) => {
    const suite = REPLY_LOG_SUITE;
    const tempDir = createTempDir(testContext);
    const logDir = path.join(tempDir, suite.LogDirName);
    const stderr = createStderrBuffer();

    const firstInstance = new ReplyLog({
      logDir,
      campaignTitleResolver: (campaignId) => {
        if (campaignId === suite.CampaignAlphaId) {
          return suite.CampaignAlphaTitle;
        }
        return null;
      },
      clock: () => new Date(suite.FixedIso),
      stderr,
    });
    firstInstance.append({
      stage: SpendStage.Director,
      campaignId: suite.CampaignAlphaId,
      model: suite.ModelName,
      status: ReplyStatus.Ok,
      reply: suite.PlayerInputText,
    });
    firstInstance.append({
      stage: SpendStage.Director,
      campaignId: suite.CollisionFirstId,
      campaignTitle: suite.CollisionFirstTitle,
      model: suite.ModelName,
      status: ReplyStatus.Ok,
    });
    firstInstance.append({
      stage: SpendStage.Director,
      campaignId: suite.CollisionSecondId,
      campaignTitle: suite.CollisionSecondTitle,
      model: suite.ModelName,
      status: ReplyStatus.Ok,
    });

    const secondHash8 = crypto
      .createHash(suite.HashAlgorithm)
      .update(suite.CollisionSecondId)
      .digest(suite.HashEncoding)
      .slice(suite.Zero, suite.ShortIdLength);
    const expectedDisambiguatedFile = `${suite.CollisionSecondPrefix}${suite.CollisionShortId}-${secondHash8}${ReplyLog.Settings.FileExtension}`;
    assert.equal(fs.existsSync(path.join(logDir, suite.CampaignAlphaFile)), true);
    assert.equal(fs.existsSync(path.join(logDir, expectedDisambiguatedFile)), true);

    const restartedInstance = new ReplyLog({
      logDir,
      campaignTitleResolver: (campaignId) => {
        if (campaignId === suite.CampaignAlphaId) {
          return suite.CampaignAlphaRenamedTitle;
        }
        if (campaignId === suite.CollisionSecondId) {
          return suite.CollisionSecondRenamedTitle;
        }
        return null;
      },
      clock: () => new Date(suite.FixedIso),
      stderr,
    });
    restartedInstance.append({
      stage: SpendStage.Composer,
      campaignId: suite.CampaignAlphaId,
      model: suite.ModelName,
      status: ReplyStatus.Ok,
      reply: suite.OocNudgeText,
    });
    restartedInstance.append({
      stage: SpendStage.Composer,
      campaignId: suite.CollisionSecondId,
      model: suite.ModelName,
      status: ReplyStatus.Ok,
      reply: suite.OocNudgeText,
    });

    assert.equal(stderr.chunks.length, suite.Zero);
    assert.equal(fs.readdirSync(logDir).length, suite.Three);
    const alphaRecords = readJsonLines(path.join(logDir, suite.CampaignAlphaFile));
    assert.equal(alphaRecords.length, suite.Two);
    assert.equal(alphaRecords[suite.Zero].campaignTitle, suite.CampaignAlphaTitle);
    assert.equal(alphaRecords[suite.One].campaignTitle, suite.CampaignAlphaRenamedTitle);
    const collisionSecondRecords = readJsonLines(path.join(logDir, expectedDisambiguatedFile));
    assert.equal(collisionSecondRecords.length, suite.Two);
    assert.equal(collisionSecondRecords[suite.One].campaignTitle, suite.CollisionSecondRenamedTitle);
  });

  it('writes exact v1 call and turn JSONL schemas with safe fallbacks for throwing resolver and clock', (testContext) => {
    const suite = REPLY_LOG_SUITE;
    const tempDir = createTempDir(testContext);
    const logDir = path.join(tempDir, suite.LogDirName);
    const stderr = createStderrBuffer();
    const replyLog = new ReplyLog({
      logDir,
      campaignTitleResolver: () => {
        throw new Error(suite.ResolverError);
      },
      clock: () => {
        throw new Error(suite.ClockError);
      },
      stderr,
    });

    const sampling = {
      temperature: suite.Temperature,
      minP: suite.MinP,
      frequencyPenalty: suite.FrequencyPenalty,
      presencePenalty: suite.PresencePenalty,
      reasoning: suite.ReasoningMedium,
      maxTokens: suite.MaxTokens,
    };
    const usage = {
      promptTokens: suite.PromptTokens,
      completionTokens: suite.CompletionTokens,
      costUsd: suite.CostUsd,
    };
    const requestMessages = [{ role: suite.UserRole, content: suite.PlayerInputText }];

    replyLog.append({
      stage: SpendStage.Mind,
      campaignId: suite.CampaignAlphaId,
      campaignTitle: suite.CampaignAlphaTitle,
      runId: suite.RunIdOne,
      turnSeq: suite.TurnSeqTen,
      action: ReplyLogAction.Play,
      characterName: suite.CharacterMirra,
      model: suite.ModelName,
      sampling,
      status: ReplyStatus.Ok,
      finishReason: suite.FinishStop,
      attempt: suite.AttemptOne,
      durationMs: suite.DurationMs,
      usage,
      reply: suite.BeatNext,
      errorMessage: null,
      requestMessages,
    });

    const scene = {
      number: suite.Two,
      changed: false,
      type: suite.SceneTypePublic,
      location: suite.SceneLocation,
      day: suite.One,
      timeLabel: suite.TimeLabel,
      style: suite.SceneStyle,
    };
    const director = {
      missed: false,
      intent: suite.DirectorIntent,
      situation: suite.DirectorSituation,
      responders: [suite.CharacterMirra],
    };
    const beats = [
      {
        speakerType: suite.SpeakerTypeCharacter,
        speakerName: suite.CharacterMirra,
        text: suite.BeatNext,
        thoughts: suite.BeatThoughts,
        next: suite.BeatNext,
      },
    ];
    const pedant = { ran: true, findingsCount: suite.One, error: null };
    const scribe = {
      ran: true,
      updated: true,
      operationsAdded: suite.Two,
      scenesAdded: suite.Zero,
      refusedCount: suite.Zero,
      error: null,
    };

    replyLog.appendTurn({
      campaignId: suite.CampaignAlphaId,
      runId: suite.RunIdOne,
      turnSeq: suite.TurnSeqTen,
      userTurnId: suite.UserTurnId,
      assistantTurnId: suite.AssistantTurnId,
      action: ReplyLogAction.Play,
      status: ReplyLogTurnStatus.Committed,
      mode: TurnMode.Normal,
      playerInput: suite.PlayerInputText,
      oocNudge: suite.OocNudgeText,
      scene,
      director,
      beats,
      truncated: false,
      pedant,
      scribe,
      warnings: [suite.WarningText],
      errorMessage: null,
    });

    assert.equal(stderr.chunks.length, suite.Zero);
    const records = readJsonLines(path.join(logDir, suite.CampaignAlphaFile));
    assert.equal(records.length, suite.Two);

    const callRecord = records[suite.Zero];
    assert.equal(callRecord.v, ReplyLog.Settings.SchemaVersion);
    assert.equal(callRecord.type, ReplyLogRecordType.Call);
    assert.equal(typeof callRecord.timestamp, ReplyLog.Settings.TypeNames.String);
    assert.equal(Number.isNaN(Date.parse(callRecord.timestamp)), false);
    assert.equal(callRecord.campaignId, suite.CampaignAlphaId);
    assert.equal(callRecord.campaignTitle, suite.CampaignAlphaTitle);
    assert.equal(callRecord.runId, suite.RunIdOne);
    assert.equal(callRecord.turnSeq, suite.TurnSeqTen);
    assert.equal(callRecord.stage, SpendStage.Mind);
    assert.equal(callRecord.action, ReplyLogAction.Play);
    assert.equal(callRecord.characterName, suite.CharacterMirra);
    assert.equal(callRecord.model, suite.ModelName);
    assert.deepEqual(callRecord.sampling, sampling);
    assert.equal(callRecord.status, ReplyStatus.Ok);
    assert.equal(callRecord.finishReason, suite.FinishStop);
    assert.equal(callRecord.attempt, suite.AttemptOne);
    assert.equal(callRecord.durationMs, suite.DurationMs);
    assert.deepEqual(callRecord.usage, usage);
    assert.equal(callRecord.reply, suite.BeatNext);
    assert.equal(callRecord.errorMessage, null);
    assert.deepEqual(callRecord.requestMessages, requestMessages);

    const turnRecord = records[suite.One];
    assert.equal(turnRecord.v, ReplyLog.Settings.SchemaVersion);
    assert.equal(turnRecord.type, ReplyLogRecordType.Turn);
    assert.equal(turnRecord.campaignId, suite.CampaignAlphaId);
    assert.equal(turnRecord.campaignTitle, null);
    assert.equal(turnRecord.runId, suite.RunIdOne);
    assert.equal(turnRecord.turnSeq, suite.TurnSeqTen);
    assert.equal(turnRecord.userTurnId, suite.UserTurnId);
    assert.equal(turnRecord.assistantTurnId, suite.AssistantTurnId);
    assert.equal(turnRecord.action, ReplyLogAction.Play);
    assert.equal(turnRecord.status, ReplyLogTurnStatus.Committed);
    assert.equal(turnRecord.mode, TurnMode.Normal);
    assert.equal(turnRecord.playerInput, suite.PlayerInputText);
    assert.equal(turnRecord.oocNudge, suite.OocNudgeText);
    assert.deepEqual(turnRecord.scene, scene);
    assert.deepEqual(turnRecord.director, director);
    assert.deepEqual(turnRecord.beats, beats);
    assert.equal(turnRecord.truncated, false);
    assert.deepEqual(turnRecord.pedant, pedant);
    assert.deepEqual(turnRecord.scribe, scribe);
    assert.deepEqual(turnRecord.warnings, [suite.WarningText]);
    assert.equal(turnRecord.errorMessage, null);
  });

  it('writes the thinking text, token count and provider of a call record and null when they are absent', (testContext) => {
    const suite = REPLY_LOG_SUITE;
    const tempDir = createTempDir(testContext);
    const logDir = path.join(tempDir, suite.LogDirName);
    const replyLog = new ReplyLog({ logDir });
    const baseRecord = {
      stage: SpendStage.Pedant,
      campaignId: suite.CampaignAlphaId,
      campaignTitle: suite.CampaignAlphaTitle,
      model: suite.ModelName,
      status: ReplyStatus.Ok,
      reply: suite.BeatNext,
    };

    replyLog.append({
      ...baseRecord,
      reasoning: suite.ReasoningText,
      reasoningTokens: suite.ReasoningTokens,
      provider: suite.ProviderName,
    });
    replyLog.append(baseRecord);

    const records = readJsonLines(path.join(logDir, suite.CampaignAlphaFile));
    assert.equal(records.length, suite.Two);
    const [withCapture, withoutCapture] = records;
    assert.equal(withCapture.reasoning, suite.ReasoningText);
    assert.equal(withCapture.reasoningTokens, suite.ReasoningTokens);
    assert.equal(withCapture.provider, suite.ProviderName);
    assert.equal(withoutCapture.reasoning, null);
    assert.equal(withoutCapture.reasoningTokens, null);
    assert.equal(withoutCapture.provider, null);
  });
});

describe('ReplyLog rotation, redaction, and non-fatal disk errors', () => {
  it('rotates each campaign file independently without affecting other campaigns', (testContext) => {
    const suite = REPLY_LOG_SUITE;
    const tempDir = createTempDir(testContext);
    const logDir = path.join(tempDir, suite.LogDirName);
    const replyLog = new ReplyLog({
      logDir,
      maxBytes: suite.SmallMaxBytes,
      maxBackups: suite.Two,
      clock: () => new Date(suite.FixedIso),
    });

    replyLog.append({
      stage: SpendStage.Director,
      campaignId: suite.CampaignBetaId,
      campaignTitle: suite.CampaignBetaTitle,
      model: suite.ModelName,
      status: ReplyStatus.Ok,
      reply: suite.PlayerInputText,
    });

    for (let writeIndex = suite.Zero; writeIndex < suite.Four; writeIndex += suite.One) {
      replyLog.append({
        stage: SpendStage.Composer,
        campaignId: suite.CampaignAlphaId,
        campaignTitle: suite.CampaignAlphaTitle,
        turnSeq: writeIndex + suite.One,
        model: suite.ModelName,
        status: ReplyStatus.Ok,
        reply: suite.LongReplyPayload,
      });
    }

    const alphaPath = path.join(logDir, suite.CampaignAlphaFile);
    const betaPath = path.join(logDir, suite.CampaignBetaFile);
    assert.equal(fs.existsSync(alphaPath), true);
    assert.equal(fs.existsSync(`${alphaPath}${suite.BackupOneSuffix}`), true);
    assert.equal(fs.existsSync(`${alphaPath}${suite.BackupTwoSuffix}`), true);
    assert.equal(fs.existsSync(`${alphaPath}${suite.BackupThreeSuffix}`), false);
    assert.equal(fs.existsSync(betaPath), true);
    assert.equal(fs.existsSync(`${betaPath}${suite.BackupOneSuffix}`), false);
    assert.equal(readJsonLines(betaPath).length, suite.One);
  });

  it('redacts Bearer tokens and OpenRouter keys across call and turn fields', (testContext) => {
    const suite = REPLY_LOG_SUITE;
    const tempDir = createTempDir(testContext);
    const logDir = path.join(tempDir, suite.LogDirName);
    const replyLog = new ReplyLog({
      logDir,
      clock: () => new Date(suite.FixedIso),
    });

    const combinedSecret = `${suite.SecretReplyPrefix}${suite.SecretBearer}${suite.SecretReplyMiddle}${suite.SecretKey}`;
    replyLog.append({
      stage: SpendStage.Mind,
      campaignId: suite.CampaignAlphaId,
      campaignTitle: suite.CampaignAlphaTitle,
      model: suite.ModelName,
      status: ReplyStatus.StreamError,
      reply: combinedSecret,
      errorMessage: `${suite.SecretErrorPrefix}${suite.SecretKey}`,
      requestMessages: [{ role: suite.UserRole, content: combinedSecret }],
    });
    replyLog.appendTurn({
      campaignId: suite.CampaignAlphaId,
      campaignTitle: suite.CampaignAlphaTitle,
      runId: suite.RunIdTwo,
      turnSeq: suite.TurnSeqTwelve,
      action: ReplyLogAction.Play,
      status: ReplyLogTurnStatus.Failed,
      mode: TurnMode.Normal,
      playerInput: `${suite.SecretTurnPrefix}${suite.SecretBearer}`,
      warnings: [suite.SecretKey],
      errorMessage: suite.SecretBearer,
    });

    const diskContent = fs.readFileSync(path.join(logDir, suite.CampaignAlphaFile), suite.Encoding);
    assert.equal(diskContent.includes(suite.SecretBearer), false);
    assert.equal(diskContent.includes(suite.SecretKey), false);
    assert.equal(diskContent.includes(ReplyLog.Settings.BearerReplacement), true);
    assert.equal(diskContent.includes(ReplyLog.Settings.RedactedToken), true);
  });

  it('emits single-line redacted stderr warnings without throwing on symlink or file I/O errors', (testContext) => {
    const suite = REPLY_LOG_SUITE;
    const tempDir = createTempDir(testContext);
    const realDir = path.join(tempDir, suite.RealDirName);
    fs.mkdirSync(realDir, { recursive: true });
    const symlinkDir = path.join(tempDir, suite.LogDirName);
    fs.symlinkSync(realDir, symlinkDir);

    const stderr = createStderrBuffer();
    const symlinkDirLogger = new ReplyLog({ logDir: symlinkDir, stderr });
    assert.doesNotThrow(() => {
      symlinkDirLogger.append({
        stage: SpendStage.Director,
        campaignId: null,
        model: suite.ModelName,
        status: ReplyStatus.Ok,
      });
    });
    assert.equal(fs.readdirSync(realDir).length, suite.Zero);
    assert.equal(stderr.chunks.length, suite.One);
    assert.equal(
      stderr.chunks[suite.Zero],
      `${ReplyLog.Settings.WriteFailurePrefix}${LogFileRotator.Settings.SymlinkErrorMessage}${ReplyLog.Settings.Newline}`,
    );

    const fileAsDir = path.join(tempDir, suite.FileAsDirName);
    fs.writeFileSync(fileAsDir, suite.TargetSentinel, suite.Encoding);
    const fileDirLogger = new ReplyLog({ logDir: fileAsDir, stderr });
    assert.doesNotThrow(() => {
      fileDirLogger.appendTurn({
        campaignId: suite.CampaignAlphaId,
        runId: suite.RunIdOne,
        turnSeq: suite.TurnSeqTen,
        action: ReplyLogAction.Play,
        status: ReplyLogTurnStatus.Committed,
        mode: TurnMode.Normal,
      });
    });
    assert.equal(stderr.chunks.length, suite.Two);
    assert.equal(stderr.chunks[suite.One].startsWith(ReplyLog.Settings.WriteFailurePrefix), true);
    assert.equal(stderr.chunks[suite.One].includes(suite.SecretKey), false);
    assert.equal(stderr.chunks[suite.One].includes(ReplyLog.Settings.RedactedToken), true);

    const symlinkTargetDir = path.join(tempDir, suite.TargetFileName);
    fs.mkdirSync(symlinkTargetDir, { recursive: true });
    const victimFile = path.join(tempDir, suite.CampaignBetaFile);
    fs.writeFileSync(victimFile, suite.TargetSentinel, suite.Encoding);
    fs.symlinkSync(victimFile, path.join(symlinkTargetDir, ReplyLog.Settings.GeneralFileName));
    const symlinkTargetLogger = new ReplyLog({
      logDir: symlinkTargetDir,
      campaignTitleResolver: () => {
        throw new Error(suite.ResolverError);
      },
      stderr,
    });
    assert.doesNotThrow(() => {
      symlinkTargetLogger.append({
        stage: SpendStage.Director,
        campaignId: null,
        model: suite.ModelName,
        status: ReplyStatus.Ok,
      });
    });
    assert.equal(fs.readFileSync(victimFile, suite.Encoding), suite.TargetSentinel);
    assert.equal(stderr.chunks.length, suite.Three);

    const brokenStderrLogger = new ReplyLog({
      logDir: fileAsDir,
      stderr: {
        /**
         * @returns {never}
         * @throws {Error}
         */
        write() {
          throw new Error(suite.SymlinkWarningError);
        },
      },
    });
    assert.doesNotThrow(() => {
      brokenStderrLogger.append({
        stage: SpendStage.Director,
        campaignId: null,
        model: suite.ModelName,
        status: ReplyStatus.Ok,
      });
    });
  });
});

const MULTIMODAL_LOG_READER_SUITE = Object.freeze({
  LogDirName: 'multimodal-logs',
  CampaignId: 'camp-multimodal-1',
  CampaignTitle: 'Lantern Quay',
  ModelName: 'google/gemini-2.5-flash-image-preview',
  PromptText: 'Wide cinematic still of Lucia on the misty pier.',
  RedactedUri: '[IMAGE_DATA_URI_REDACTED]',
  ExpectedImagePlaceholder: '[image_url: [IMAGE_DATA_URI_REDACTED]]',
  ForbiddenObjectText: '[object Object]',
  RoleUser: 'user',
  PartTypeText: 'text',
  PartTypeImageUrl: 'image_url',
  SummaryReply: 'Generated image/png (64 bytes), promptChars=48, refCount=1',
});

describe('ReplyLogReader multimodal requestMessages formatting', () => {
  it('renders multimodal array requestMessages cleanly in plain and markdown --prompts output without [object Object]', (testContext) => {
    const suite = MULTIMODAL_LOG_READER_SUITE;
    const logDir = path.join(createTempDir(testContext), suite.LogDirName);
    const replyLog = new ReplyLog({ logDir });
    replyLog.append({
      stage: SpendStage.Muse,
      campaignId: suite.CampaignId,
      campaignTitle: suite.CampaignTitle,
      action: ReplyLogAction.GenerateSceneImage,
      model: suite.ModelName,
      status: ReplyStatus.Ok,
      reply: suite.SummaryReply,
      requestMessages: [{
        role: suite.RoleUser,
        content: [
          { type: suite.PartTypeText, text: suite.PromptText },
          { type: suite.PartTypeImageUrl, image_url: { url: suite.RedactedUri } },
        ],
      }],
    });

    const reader = new ReplyLogReader({ logDir });
    const queryResult = reader.queryCampaign(suite.CampaignId);
    const plainOutput = ReplyLogReader.formatTimeline(queryResult, { includePrompts: true });
    assert.equal(plainOutput.includes(suite.PromptText), true);
    assert.equal(plainOutput.includes(suite.ExpectedImagePlaceholder), true);
    assert.equal(plainOutput.includes(suite.ForbiddenObjectText), false);

    const markdownOutput = ReplyLogReader.formatTimeline(queryResult, { includePrompts: true, markdown: true });
    assert.equal(markdownOutput.includes(suite.PromptText), true);
    assert.equal(markdownOutput.includes(suite.ExpectedImagePlaceholder), true);
    assert.equal(markdownOutput.includes(suite.ForbiddenObjectText), false);
  });

  it('parses and formats degenerate_retry, degenerate_fallback, and regenerate_beat actions in ReplyLogReader', (testContext) => {
    const suite = REPLY_LOG_SUITE;
    const logDir = path.join(createTempDir(testContext), suite.LogDirName);
    const replyLog = new ReplyLog({
      logDir,
      clock: () => new Date(suite.FixedIso),
    });

    replyLog.append({
      stage: SpendStage.Mind,
      campaignId: suite.CampaignAlphaId,
      campaignTitle: suite.CampaignAlphaTitle,
      runId: suite.RunIdDegenerate,
      turnSeq: suite.TurnSeqTen,
      action: ReplyLogAction.DegenerateRetry,
      characterName: suite.CharacterMirra,
      model: suite.ModelName,
      status: ReplyStatus.Ok,
      reply: suite.DegenerateReplyText,
    });
    replyLog.append({
      stage: SpendStage.Composer,
      campaignId: suite.CampaignAlphaId,
      campaignTitle: suite.CampaignAlphaTitle,
      runId: suite.RunIdDegenerateFallback,
      turnSeq: suite.TurnSeqTwelve,
      action: ReplyLogAction.DegenerateFallback,
      model: suite.ModelName,
      status: ReplyStatus.Ok,
      reply: suite.DegenerateReplyText,
    });
    replyLog.append({
      stage: SpendStage.Composer,
      campaignId: suite.CampaignAlphaId,
      campaignTitle: suite.CampaignAlphaTitle,
      runId: suite.RunIdRegenBeat,
      turnSeq: suite.TurnSeqFourteen,
      action: ReplyLogAction.RegenerateBeat,
      model: suite.ModelName,
      status: ReplyStatus.Ok,
      reply: suite.RegeneratedBeatText,
    });
    replyLog.appendTurn({
      campaignId: suite.CampaignAlphaId,
      campaignTitle: suite.CampaignAlphaTitle,
      runId: suite.RunIdRegenBeat,
      turnSeq: suite.TurnSeqFourteen,
      userTurnId: suite.UserTurnRegenId,
      assistantTurnId: suite.AssistantTurnRegenId,
      action: ReplyLogAction.RegenerateBeat,
      status: ReplyLogTurnStatus.Committed,
      mode: TurnMode.Normal,
      beats: [{
        speakerType: suite.SpeakerTypeCharacter,
        speakerName: suite.CharacterMirra,
        text: suite.RegeneratedBeatText,
      }],
    });

    assert.equal(ReplyLogAction.label(ReplyLogAction.DegenerateRetry), suite.DegenerateRetryLabel);
    assert.equal(ReplyLogAction.label(ReplyLogAction.DegenerateFallback), suite.DegenerateFallbackLabel);
    assert.equal(ReplyLogAction.label(ReplyLogAction.RegenerateBeat), suite.RegenerateBeatLabel);

    const parsedCli = ReplyLogReader.parseArgs([
      ReplyLogReader.Settings.Flags.Action,
      suite.DegenerateActionsCsv,
    ]);
    assert.equal(parsedCli.actions.has(ReplyLogAction.DegenerateRetry), true);
    assert.equal(parsedCli.actions.has(ReplyLogAction.DegenerateFallback), true);
    assert.equal(parsedCli.actions.has(ReplyLogAction.RegenerateBeat), true);

    const reader = new ReplyLogReader({ logDir });
    const filtered = reader.queryCampaign(suite.CampaignAlphaId, {
      actions: [
        ReplyLogAction.DegenerateRetry,
        ReplyLogAction.DegenerateFallback,
        ReplyLogAction.RegenerateBeat,
      ],
    });
    assert.equal(filtered.entries.length, suite.Three);

    const plainTimeline = ReplyLogReader.formatTimeline(filtered);
    assert.equal(plainTimeline.includes(suite.DegenerateRetryLabel), true);
    assert.equal(plainTimeline.includes(suite.DegenerateFallbackLabel), true);
    assert.equal(plainTimeline.includes(suite.RegenerateBeatLabel), true);
  });

  it('writes providerOptions on call records and defaults providerOptions to null when absent', (testContext) => {
    const providerSuite = Object.freeze({
      LogDirName: 'provider-options-logs',
      CampaignId: 'camp-provider-opts',
      CampaignTitle: 'Sunlit Harbor',
      ModelOpenAi: 'openai/gpt-image-2',
      ModelMeta: 'meta/muse-image-2',
      SlugOpenAi: 'openai',
      ModerationKey: 'moderation',
      ModerationLow: 'low',
      SummaryReply: 'Generated image/png (64 bytes), promptChars=48',
      Utf8: 'utf8',
      Newline: '\n',
      Zero: 0,
      One: 1,
      Two: 2,
    });
    const logDir = path.join(createTempDir(testContext), providerSuite.LogDirName);
    const replyLog = new ReplyLog({ logDir });
    const expectedOptions = {
      [providerSuite.SlugOpenAi]: { [providerSuite.ModerationKey]: providerSuite.ModerationLow },
    };

    replyLog.append({
      stage: SpendStage.Muse,
      campaignId: providerSuite.CampaignId,
      campaignTitle: providerSuite.CampaignTitle,
      action: ReplyLogAction.GenerateSceneImage,
      model: providerSuite.ModelOpenAi,
      status: ReplyStatus.Ok,
      reply: providerSuite.SummaryReply,
      providerOptions: expectedOptions,
    });
    replyLog.append({
      stage: SpendStage.Muse,
      campaignId: providerSuite.CampaignId,
      campaignTitle: providerSuite.CampaignTitle,
      action: ReplyLogAction.GenerateSceneImage,
      model: providerSuite.ModelMeta,
      status: ReplyStatus.Ok,
      reply: providerSuite.SummaryReply,
    });

    const logFiles = fs.readdirSync(logDir);
    const parsedRecords = fs
      .readFileSync(path.join(logDir, logFiles[providerSuite.Zero]), providerSuite.Utf8)
      .trim()
      .split(providerSuite.Newline)
      .map((lineText) => JSON.parse(lineText));
    assert.equal(parsedRecords.length, providerSuite.Two);
    assert.equal(parsedRecords[providerSuite.Zero].v, ReplyLog.Settings.SchemaVersion);
    assert.deepEqual(parsedRecords[providerSuite.Zero].providerOptions, expectedOptions);
    assert.equal(parsedRecords[providerSuite.One].providerOptions, null);
  });

  it('round-trips scene placeType, ambienceGuard, and dealtStreetLife on turn records', (testContext) => {
    const ambienceSuite = Object.freeze({
      LogDirName: 'ambience-scene-logs',
      CampaignId: 'camp-ambience-scene',
      CampaignTitle: 'Glass Tower',
      RunId: 'run-ambience-1',
      TurnSeq: 4,
      SceneNumber: 2,
      Day: 1,
      SceneType: 'private',
      Location: 'Softward Inc., Frost\'s office',
      TimeLabel: 'Morning',
      Style: 'explicit',
      PlaceType: 'Office',
      AmbienceGuard: 'ok',
      DealtStrokes: Object.freeze([
        'Keyboards clack beyond the glass.',
        'An espresso machine hisses by the break counter.',
      ]),
      Utf8: 'utf8',
      Newline: '\n',
      Zero: 0,
      One: 1,
    });
    const logDir = path.join(createTempDir(testContext), ambienceSuite.LogDirName);
    const replyLog = new ReplyLog({ logDir });

    replyLog.appendTurn({
      campaignId: ambienceSuite.CampaignId,
      campaignTitle: ambienceSuite.CampaignTitle,
      runId: ambienceSuite.RunId,
      turnSeq: ambienceSuite.TurnSeq,
      action: ReplyLogAction.Play,
      status: ReplyLogTurnStatus.Committed,
      mode: TurnMode.Normal,
      scene: {
        number: ambienceSuite.SceneNumber,
        changed: true,
        type: ambienceSuite.SceneType,
        location: ambienceSuite.Location,
        day: ambienceSuite.Day,
        timeLabel: ambienceSuite.TimeLabel,
        style: ambienceSuite.Style,
        placeType: ambienceSuite.PlaceType,
        ambienceGuard: ambienceSuite.AmbienceGuard,
        dealtStreetLife: ambienceSuite.DealtStrokes,
      },
    });

    const logFiles = fs.readdirSync(logDir);
    const records = fs
      .readFileSync(path.join(logDir, logFiles[ambienceSuite.Zero]), ambienceSuite.Utf8)
      .trim()
      .split(ambienceSuite.Newline)
      .map((lineText) => JSON.parse(lineText));
    assert.equal(records.length, ambienceSuite.One);
    assert.equal(records[ambienceSuite.Zero].scene.placeType, ambienceSuite.PlaceType);
    assert.equal(records[ambienceSuite.Zero].scene.ambienceGuard, ambienceSuite.AmbienceGuard);
    assert.deepEqual(records[ambienceSuite.Zero].scene.dealtStreetLife, ambienceSuite.DealtStrokes);
  });

  it('records usage.cachedTokens and usage.cacheWriteTokens on call records', (testContext) => {
    const cacheUsageSuite = Object.freeze({
      LogDirName: 'cache-usage-logs',
      CampaignId: 'camp-cache-usage',
      CampaignTitle: 'Cache Ledger',
      Model: 'google/gemini-3.8-flash',
      ReplyText: 'ok',
      PromptTokens: 4000,
      CompletionTokens: 120,
      CachedTokens: 3200,
      CacheWriteTokens: 400,
      CostUsd: 0.0021,
      Utf8: 'utf8',
      Newline: '\n',
      Zero: 0,
      One: 1,
      Two: 2,
      ExpectedCampaignCacheSummary: '3200/4000 (80%) w=400',
      ExpectedCallCacheSummary: '4000/120 tok cached=3200 (80%) write=400',
    });
    const logDir = path.join(createTempDir(testContext), cacheUsageSuite.LogDirName);
    const replyLog = new ReplyLog({ logDir });

    replyLog.append({
      stage: SpendStage.Mind,
      campaignId: cacheUsageSuite.CampaignId,
      campaignTitle: cacheUsageSuite.CampaignTitle,
      model: cacheUsageSuite.Model,
      status: ReplyStatus.Ok,
      reply: cacheUsageSuite.ReplyText,
      usage: {
        promptTokens: cacheUsageSuite.PromptTokens,
        completionTokens: cacheUsageSuite.CompletionTokens,
        cachedTokens: cacheUsageSuite.CachedTokens,
        cacheWriteTokens: cacheUsageSuite.CacheWriteTokens,
        costUsd: cacheUsageSuite.CostUsd,
      },
    });
    replyLog.append({
      stage: SpendStage.Director,
      campaignId: cacheUsageSuite.CampaignId,
      campaignTitle: cacheUsageSuite.CampaignTitle,
      model: cacheUsageSuite.Model,
      status: ReplyStatus.Ok,
      reply: cacheUsageSuite.ReplyText,
      usage: {
        promptTokens: cacheUsageSuite.PromptTokens,
        completionTokens: cacheUsageSuite.CompletionTokens,
        cachedTokens: null,
        cacheWriteTokens: null,
        costUsd: null,
      },
    });

    const logFiles = fs.readdirSync(logDir);
    const records = fs
      .readFileSync(path.join(logDir, logFiles[cacheUsageSuite.Zero]), cacheUsageSuite.Utf8)
      .trim()
      .split(cacheUsageSuite.Newline)
      .map((lineText) => JSON.parse(lineText));
    assert.equal(records.length, cacheUsageSuite.Two);
    assert.equal(records[cacheUsageSuite.Zero].usage.cachedTokens, cacheUsageSuite.CachedTokens);
    assert.equal(records[cacheUsageSuite.Zero].usage.cacheWriteTokens, cacheUsageSuite.CacheWriteTokens);
    assert.equal(records[cacheUsageSuite.One].usage.cachedTokens, null);
    assert.equal(records[cacheUsageSuite.One].usage.cacheWriteTokens, null);

    const reader = new ReplyLogReader({ logDir });
    const listResult = reader.listCampaigns();
    assert.equal(listResult.campaigns.length, cacheUsageSuite.One);
    const summary = listResult.campaigns[cacheUsageSuite.Zero];
    assert.equal(summary.totalPromptTokens, cacheUsageSuite.PromptTokens * cacheUsageSuite.Two);
    assert.equal(summary.measuredPromptTokens, cacheUsageSuite.PromptTokens);
    assert.equal(summary.totalCachedTokens, cacheUsageSuite.CachedTokens);
    assert.equal(summary.totalCacheWriteTokens, cacheUsageSuite.CacheWriteTokens);
    assert.equal(summary.hasCacheTelemetry, true);

    const listFormatted = ReplyLogReader.formatCampaignList(listResult);
    assert.equal(listFormatted.includes(ReplyLogReader.Settings.Columns.Cache), true);
    assert.equal(listFormatted.includes(cacheUsageSuite.ExpectedCampaignCacheSummary), true);

    const timeline = reader.queryCampaign(cacheUsageSuite.CampaignId);
    const timelineFormatted = ReplyLogReader.formatTimeline(timeline);
    assert.equal(timelineFormatted.includes(cacheUsageSuite.ExpectedCallCacheSummary), true);
  });
});
