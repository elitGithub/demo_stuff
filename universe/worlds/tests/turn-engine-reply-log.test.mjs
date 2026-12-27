import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { BrainRoundService } from '../src/brain/BrainRoundService.mjs';
import { CharacterBrain } from '../src/engine/CharacterBrain.mjs';
import { StreetLifeDealer } from '../src/engine/StreetLifeDealer.mjs';
import { TurnEngine } from '../src/engine/TurnEngine.mjs';
import { CampaignGeneratorService } from '../src/generator/CampaignGeneratorService.mjs';
import { ZetaPlotStructurer } from '../src/import/ZetaPlotStructurer.mjs';
import { ModelAvailabilityService } from '../src/openrouter/ModelAvailabilityService.mjs';
import { OpenRouterClient } from '../src/openrouter/OpenRouterClient.mjs';
import { ReplyLog } from '../src/openrouter/ReplyLog.mjs';
import { ReplyLogAction } from '../src/openrouter/ReplyLogAction.mjs';
import { ReplyLogRecordType } from '../src/openrouter/ReplyLogRecordType.mjs';
import { ReplyLogTurnStatus } from '../src/openrouter/ReplyLogTurnStatus.mjs';
import { MuseService } from '../src/scribe/MuseService.mjs';
import { PedantService } from '../src/scribe/PedantService.mjs';
import { ScribeAnswer } from '../src/scribe/ScribeAnswer.mjs';
import { ScribeCategory } from '../src/scribe/ScribeCategory.mjs';
import { ScribeLogCore } from '../src/scribe/ScribeLogCore.mjs';
import { ScribeReplay } from '../src/scribe/ScribeReplay.mjs';
import { ScribeService } from '../src/scribe/ScribeService.mjs';
import { AbortError } from '../src/store/AbortError.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { AvatarToken } from '../src/store/enums/AvatarToken.mjs';
import { CampaignType } from '../src/store/enums/CampaignType.mjs';
import { CharacterTier } from '../src/store/enums/CharacterTier.mjs';
import { RoundState } from '../src/store/enums/RoundState.mjs';
import { SceneStyle } from '../src/store/enums/SceneStyle.mjs';
import { SceneType } from '../src/store/enums/SceneType.mjs';
import { SpeakerType } from '../src/store/enums/SpeakerType.mjs';
import { SpendStage } from '../src/store/enums/SpendStage.mjs';
import { TurnMode } from '../src/store/enums/TurnMode.mjs';
import { TurnRole } from '../src/store/enums/TurnRole.mjs';
import { createFakeModelCatalog } from './support/createFakeModelCatalog.mjs';

const Suite = Object.freeze({
  TempPrefix: 'worlds-turn-reply-log-',
  MemoryDbPath: ':memory:',
  Encoding: 'utf8',
  JsonlExt: '.jsonl',
  TestApiKey: 'sk-or-v1-testkey12345678',
  BaseUrl: 'http://fake-openrouter.example/api/v1',
  HeaderContentType: 'content-type',
  JsonContentType: 'application/json',
  SseContentType: 'text/event-stream',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  Five: 5,
  Six: 6,
  TurnSeqTwo: 2,
  SceneOne: 1,
  DayOne: 1,
  ReplyReserve: 1000,
  HttpOk: 200,
  HttpServerError: 500,
  FinishStop: 'stop',
  PromptTokens: 12,
  CompletionTokens: 8,
  CostUsd: 0.0005,
  NoOdds: 0,
  ScribeIntervalOne: 1,
  ScribeIntervalTen: 10,
  TurnIdOne: 't1',
  Models: Object.freeze({
    Director: 'openai/gpt-4.1-mini',
    Composer: 'openai/gpt-4.1',
    Main: 'openai/gpt-4.1',
    Recurring: 'openai/gpt-4.1-mini',
    Scribe: 'openai/gpt-4.1-mini',
    Pedant: 'openai/gpt-4.1-mini',
    Muse: 'openai/gpt-4.1-mini',
    BrainRound: 'openai/gpt-4.1-mini',
  }),
  CampaignTitle: 'Harbor Watch',
  CampaignPremise: 'Smugglers work the foggy docks.',
  CampaignStyle: 'Grounded noir.',
  SoloTitle: 'Solo Pier',
  Location: 'Harbor Pier',
  TimeLabel: 'Evening',
  PlayerSlug: 'frost',
  PlayerName: 'Frost',
  PlayerSummary: 'Dockside inspector.',
  MirraSlug: 'mirra',
  MirraName: 'Mirra',
  MirraSubjectId: 'S2',
  MirraSummary: 'Watchful quartermaster.',
  TurnOneText: 'I inspect the locked crate.',
  TurnOneOoc: 'Keep it tense.',
  SoloTurnText: 'I step onto the wet planks.',
  RegenIntent: 'Rain hammers harder.',
  NarratorReply: 'Rain hammers the pier planks.',
  MirraThoughts: 'Keep watch on the gate.',
  MirraReply: '"Stay low," Mirra whispers.',
  MirraNext: 'frost',
  PedantReplyFinding: '=== CONTRADICTIONS\nF1 | Mirra | trait | Stay low\n',
  PedantReplyClean: '=== CONTRADICTIONS\n=== LEAKS\n=== MISSPELLINGS\n',
  ScribeGarbageReply: 'not valid pipe blocks at all',
  ScribeFactsReply: '=== FACTS\nMirra | trait | watches the pier gate | #2\n',
  ScribeUpdatedFactReply: '=== FACTS\nMirra | trait | keeps the ledger dry | #2\n',
  ScribeTellInstruction: 'Mirra carries a brass lantern.',
  ScribeTellReply: '=== FACTS\nMirra | trait | carries a brass lantern\n',
  MuseReply: '<suggestion>@: A harbor bell tolls from the fog.</suggestion>',
  BrainSummaryReply: 'Mirra watched the gate in the rain.',
  BrainRoundReply: '<proposals><none/></proposals>',
  BrainRoundFirstSummaryText: 'Old summary',
  CharacterFactText: 'carries a silver seal',
  TraitCategory: 'trait',
  PlotScenarioReply: '<title>Fog Pier</title><premise>Fog rolls over the pier.</premise><hook>Missing cargo.</hook>',
  PlotPlayerReply: '<name>Frost</name><slug>frost</slug><personality_summary>Alert.</personality_summary>',
  PlotCharacterReply: '<name>Mirra</name><slug>mirra</slug><personality_summary>Sharp.</personality_summary>',
  PlotFieldReply: '<value>Wary and quick.</value>',
  PlotEncounterConfigReply: '<region_notes>Foggy docks.</region_notes><species label="Human" weight="100"/>',
  PlotGlossaryReply: '<entry term="Pier Nine" aliases="North Pier" always_active="yes">Smuggler dock.</entry>',
  PlotOpeningReply: '<scene location="Pier Nine" day="1" time_label="Evening" scene_type="public"/><opening>Lanterns sway in the fog.</opening>',
  PlotEncounterNpcReply: '<npc_add handle="dockhand" name="Garr" species="Human" gender="Male" age="Adult" role="Dockhand" demeanor="Gruff" status="Waiting">Oilskin coat.</npc_add>',
  PlotZetaPlotReply: '<premise>Smugglers meet at Pier Nine.</premise><scene location="Pier Nine" time="Evening" type="public" present="mirra"/>',
  FieldName: 'personalitySummary',
  PlotIdea: 'Smugglers on foggy docks.',
  PlotTitle: 'Zeta Pier',
  SsePrefix: 'data: ',
  SseSuffix: '\n\n',
  SseDone: 'data: [DONE]\n\n',
  InvalidNonObjects: Object.freeze(['bad', 123, Object.freeze([]), new Date()]),
  InvalidReplyLogs: Object.freeze(['bad', 123, Object.freeze([]), Object.freeze({})]),
  BlankText: '',
  AbortReason: 'Caller aborted turn.',
  ExplicitCharacterName: 'CustomSpeaker',
  TestRunId: 'run-test-123',
  ScribeErrorText: 'Scribe failed deliberately.',
  PedantErrorText: 'Pedant failed deliberately.',
  MindErrorText: 'Character failed deliberately.',
  ScenarioObject: Object.freeze({ title: 'Fog Pier', premise: 'Fog rolls over the pier.' }),
  CharacterDraftObject: Object.freeze({ name: 'Mirra', card: Object.freeze({ personalitySummary: 'Old' }) }),
  CampaignStub: Object.freeze({
    id: 'camp-gen-1',
    title: 'Fog Pier',
    premise: 'Fog rolls over the pier.',
    styleNotes: 'Noir.',
  }),
  EmptySlots: Object.freeze([]),
  EmptyArray: Object.freeze([]),
});

/**
 * @param {import('node:test').TestContext} testContext
 * @returns {string}
 * @throws {Error}
 */
function createTempDir(testContext) {
  const dirPath = fs.mkdtempSync(path.join(os.tmpdir(), Suite.TempPrefix));
  testContext.after(() => {
    fs.rmSync(dirPath, { recursive: true, force: true });
  });
  return dirPath;
}

/**
 * @param {string} text
 * @returns {Response}
 */
function createJsonCompletionResponse(text) {
  return new Response(
    JSON.stringify({
      choices: [
        {
          message: { content: text },
          finish_reason: Suite.FinishStop,
        },
      ],
      usage: {
        prompt_tokens: Suite.PromptTokens,
        completion_tokens: Suite.CompletionTokens,
        cost: Suite.CostUsd,
      },
    }),
    {
      status: Suite.HttpOk,
      headers: { [Suite.HeaderContentType]: Suite.JsonContentType },
    },
  );
}

/**
 * @param {string} text
 * @returns {Response}
 */
function createSseCompletionResponse(text) {
  const encoder = new TextEncoder();
  const payload = `${Suite.SsePrefix}${JSON.stringify({
    choices: [{ delta: { content: text }, finish_reason: null }],
  })}${Suite.SseSuffix}${Suite.SsePrefix}${JSON.stringify({
    choices: [{ delta: {}, finish_reason: Suite.FinishStop }],
    usage: {
      prompt_tokens: Suite.PromptTokens,
      completion_tokens: Suite.CompletionTokens,
      cost: Suite.CostUsd,
    },
  })}${Suite.SseSuffix}${Suite.SseDone}`;
  const stream = new ReadableStream({
    /**
     * @param {ReadableStreamDefaultController<Uint8Array>} controller
     * @returns {void}
     */
    start(controller) {
      controller.enqueue(encoder.encode(payload));
      controller.close();
    },
  });
  return new Response(stream, {
    status: Suite.HttpOk,
    headers: { [Suite.HeaderContentType]: Suite.SseContentType },
  });
}

/**
 * @param {string} replyLogDir
 * @returns {Array<Record<string, unknown>>}
 * @throws {Error}
 */
function readAllJsonlRecords(replyLogDir) {
  if (!fs.existsSync(replyLogDir)) {
    return [];
  }
  const files = fs.readdirSync(replyLogDir).filter((name) => name.endsWith(Suite.JsonlExt));
  const records = [];
  for (const fileName of files) {
    const rawContent = fs.readFileSync(path.join(replyLogDir, fileName), Suite.Encoding).trim();
    if (rawContent.length === Suite.Zero) {
      continue;
    }
    for (const lineText of rawContent.split(ReplyLog.Settings.Newline)) {
      if (lineText.trim().length > Suite.Zero) {
        records.push(JSON.parse(lineText));
      }
    }
  }
  return records;
}

/**
 * @param {{campaignType?: string, scribeInterval?: number}} [options]
 * @returns {{store: SqliteStore, campaign: object, player: object, mirra: object | null}}
 * @throws {Error}
 */
function setupStore({
  campaignType = CampaignType.Ensemble,
  scribeInterval = Suite.ScribeIntervalOne,
} = {}) {
  const store = new SqliteStore(Suite.MemoryDbPath);
  store.updateSettings({
    pedantEnabled: true,
    models: {
      director: Suite.Models.Director,
      composer: Suite.Models.Composer,
      main: Suite.Models.Main,
      recurring: Suite.Models.Recurring,
      scribe: Suite.Models.Scribe,
      pedant: Suite.Models.Pedant,
      muse: Suite.Models.Muse,
      brainRound: Suite.Models.BrainRound,
    },
  });

  const campaign = store.createCampaign({
    campaignType,
    title: campaignType === CampaignType.Solo ? Suite.SoloTitle : Suite.CampaignTitle,
    premise: Suite.CampaignPremise,
    styleNotes: Suite.CampaignStyle,
    encounterPublicOdds: Suite.NoOdds,
    encounterPrivateOdds: Suite.NoOdds,
    timeRollOdds: Suite.NoOdds,
    scribeInterval,
    sceneState: {
      sceneNumber: Suite.SceneOne,
      day: Suite.DayOne,
      timeLabel: Suite.TimeLabel,
      location: Suite.Location,
      sceneType: SceneType.Public,
      presentIds: [],
      remoteIds: [],
      offscreenNotes: {},
      activeWalkOns: [],
    },
  });

  const player = store.createCharacter(campaign.id, {
    slug: Suite.PlayerSlug,
    scribeSubjectId: null,
    name: Suite.PlayerName,
    aliases: [],
    isPlayer: true,
    tier: CharacterTier.Main,
    card: { personalitySummary: Suite.PlayerSummary },
    avatarToken: AvatarToken.Slate,
  });

  let mirra = null;
  if (campaignType === CampaignType.Ensemble) {
    mirra = store.createCharacter(campaign.id, {
      slug: Suite.MirraSlug,
      scribeSubjectId: Suite.MirraSubjectId,
      name: Suite.MirraName,
      aliases: [],
      isPlayer: false,
      tier: CharacterTier.Main,
      card: { personalitySummary: Suite.MirraSummary },
      avatarToken: AvatarToken.Rose,
    });
  }

  const updatedCampaign = store.updateCampaign(campaign.id, {
    playerCharacterId: player.id,
    sceneState: {
      sceneNumber: Suite.SceneOne,
      day: Suite.DayOne,
      timeLabel: Suite.TimeLabel,
      location: Suite.Location,
      sceneType: SceneType.Public,
      presentIds: mirra !== null ? [player.id, mirra.id] : [player.id],
      remoteIds: [],
      offscreenNotes: {},
      activeWalkOns: [],
    },
  });

  return { store, campaign: updatedCampaign, player, mirra };
}

/**
 * @param {string} replyLogDir
 * @param {(url: string, init: RequestInit) => Promise<Response>} fetchImpl
 * @returns {{replyLog: ReplyLog, client: OpenRouterClient, modelCatalog: object}}
 * @throws {Error}
 */
function createLogInfrastructure(replyLogDir, fetchImpl) {
  const replyLog = new ReplyLog({ logDir: replyLogDir });
  const client = new OpenRouterClient({
    apiKeyProvider: () => Suite.TestApiKey,
    baseUrl: Suite.BaseUrl,
    fetchImpl,
    replyLog,
    retryOptions: { delaysMs: [] },
  });
  const modelCatalog = createFakeModelCatalog({
    modelIds: Object.values(Suite.Models),
  }).catalog;
  return { replyLog, client, modelCatalog };
}

/**
 * @param {SqliteStore} store
 * @param {string} campaignId
 * @returns {void}
 * @throws {Error}
 */
function seedScribeBookWithMirraFact(store, campaignId) {
  const log = ScribeLogCore.create();
  const stateBefore = ScribeReplay.run(log, []);
  const synced = ScribeLogCore.syncCharacterSubject(log, stateBefore, {
    subjectId: Suite.MirraSubjectId,
    name: Suite.MirraName,
    aliases: [],
    kind: ScribeCategory.SubjectKinds.Character,
  });
  const stateAfterSubject = ScribeReplay.run(log, []);
  ScribeLogCore.rule(log, stateAfterSubject, {
    type: ScribeLogCore.Ruling.AddFact,
    subject: synced.subjectId,
    category: Suite.TraitCategory,
    target: null,
    text: Suite.CharacterFactText,
    hidden: false,
    cite: null,
    position: Suite.Zero,
  });
  store.saveScribeBook(campaignId, {
    bookJson: JSON.stringify(log),
    lastTurnSeq: Suite.Zero,
    dirty: false,
  });
}

/**
 * @param {string} [narratorIntent]
 * @returns {string}
 */
function buildEnsembleDirectorXml(narratorIntent = Suite.NarratorReply) {
  return [
    `<scene changed="no">${Suite.Location} | day ${Suite.DayOne} | ${Suite.TimeLabel} | ${SceneType.Public}</scene>`,
    `<situation>${Suite.CampaignPremise}</situation>`,
    '<pacing>focused_one</pacing>',
    `<narrator>${narratorIntent}</narrator>`,
    `<direction to="${Suite.MirraSlug}" reacting="player">Respond to Frost.</direction>`,
    `<style>${SceneStyle.Tension}</style>`,
  ].join(ReplyLog.Settings.Newline);
}

describe('TurnEngine & ReplyLog.mergeContext validation', () => {
  it('validates TurnEngine replyLog constructor option and ReplyLog.mergeContext inputs', async (testContext) => {
    const logDir = createTempDir(testContext);
    const { store, campaign } = setupStore();
    const { client, modelCatalog } = createLogInfrastructure(logDir, async () => createJsonCompletionResponse(Suite.BlankText));
    const scribeService = new ScribeService({ store, client, modelCatalog });

    for (const badReplyLog of Suite.InvalidReplyLogs) {
      assert.throws(
        () => new TurnEngine({ store, client, scribeService, modelCatalog, replyLog: badReplyLog }),
        TypeError,
      );
    }

    assert.deepEqual(ReplyLog.mergeContext(null, ReplyLogAction.PedantCheck), {
      action: ReplyLogAction.PedantCheck,
    });
    assert.deepEqual(
      ReplyLog.mergeContext(
        { runId: Suite.TestRunId, action: ReplyLogAction.Play },
        ReplyLogAction.ScribeUpdate,
      ),
      { runId: Suite.TestRunId, action: ReplyLogAction.Play },
    );
    assert.deepEqual(
      ReplyLog.mergeContext(
        { runId: Suite.TestRunId, action: null },
        ReplyLogAction.ScribeUpdate,
      ),
      { runId: Suite.TestRunId, action: ReplyLogAction.ScribeUpdate },
    );
    assert.deepEqual(
      ReplyLog.mergeContext(
        { runId: Suite.TestRunId, action: ReplyLogAction.Play },
        ReplyLogAction.ScribeRepair,
        { overrideAction: true },
      ),
      { runId: Suite.TestRunId, action: ReplyLogAction.ScribeRepair },
    );

    const pedantService = new PedantService({ store, client, scribeService, modelCatalog });
    for (const badContext of Suite.InvalidNonObjects) {
      assert.throws(() => ReplyLog.mergeContext(badContext, ReplyLogAction.PedantCheck), TypeError);
      await assert.rejects(
        () => pedantService.checkTurn({
          campaignId: campaign.id,
          turn: { id: Suite.TurnIdOne, role: TurnRole.Assistant, seq: Suite.TurnSeqTwo, beats: [] },
          logContext: badContext,
        }),
        TypeError,
      );
      await assert.rejects(
        () => scribeService.updateMemory({ campaignId: campaign.id, logContext: badContext }),
        TypeError,
      );
    }
  });

  it('forwards CharacterBrain.reply logContext characterName cleanly and rejects non-plain-object logContext', async (testContext) => {
    const logDir = createTempDir(testContext);
    const { campaign, mirra } = setupStore();
    const { client } = createLogInfrastructure(
      logDir,
      async () => createSseCompletionResponse(`<thoughts>${Suite.MirraThoughts}</thoughts><reply>${Suite.MirraReply}</reply><next>${Suite.MirraNext}</next>`),
    );

    await CharacterBrain.reply({
      campaign,
      character: mirra,
      card: mirra.card,
      direction: { reacting: Suite.PlayerSlug, beatGoal: Suite.NarratorReply },
      model: Suite.Models.Main,
      replyReserve: Suite.ReplyReserve,
      client,
    });
    await CharacterBrain.reply({
      campaign,
      character: mirra,
      card: mirra.card,
      direction: { reacting: Suite.PlayerSlug, beatGoal: Suite.NarratorReply },
      model: Suite.Models.Main,
      replyReserve: Suite.ReplyReserve,
      client,
      logContext: { runId: Suite.TestRunId, characterName: Suite.ExplicitCharacterName },
    });
    await assert.rejects(
      () => CharacterBrain.reply({
        campaign,
        character: mirra,
        card: mirra.card,
        direction: { reacting: Suite.PlayerSlug, beatGoal: Suite.NarratorReply },
        model: Suite.Models.Main,
        replyReserve: Suite.ReplyReserve,
        client,
        logContext: Suite.InvalidNonObjects[Suite.Zero],
      }),
      TypeError,
    );

    const callRecords = readAllJsonlRecords(logDir);
    assert.equal(callRecords.length, Suite.Two);
    assert.equal(callRecords[Suite.Zero].characterName, Suite.MirraName);
    assert.equal(callRecords[Suite.One].characterName, Suite.ExplicitCharacterName);
    assert.equal(callRecords[Suite.One].runId, Suite.TestRunId);
  });
});

describe('TurnEngine reply log correlation & summary records', () => {
  it('correlates Ensemble runTurn (including ScribeRepair) and regenerateLastTurn with matching runId, turnSeq, and turn summary', async (testContext) => {
    const logDir = createTempDir(testContext);
    const { store, campaign } = setupStore({ campaignType: CampaignType.Ensemble, scribeInterval: Suite.ScribeIntervalOne });
    seedScribeBookWithMirraFact(store, campaign.id);

    const sseMindReply = `<thoughts>${Suite.MirraThoughts}</thoughts><reply>${Suite.MirraReply}</reply><next>${Suite.MirraNext}</next>`;
    const responses = [
      () => createJsonCompletionResponse(buildEnsembleDirectorXml()),
      () => createSseCompletionResponse(Suite.NarratorReply),
      () => createSseCompletionResponse(sseMindReply),
      () => createJsonCompletionResponse(Suite.PedantReplyFinding),
      () => createJsonCompletionResponse(Suite.ScribeGarbageReply),
      () => createJsonCompletionResponse(Suite.ScribeFactsReply),
      () => createJsonCompletionResponse(buildEnsembleDirectorXml(Suite.RegenIntent)),
      () => createSseCompletionResponse(Suite.NarratorReply),
      () => createSseCompletionResponse(sseMindReply),
      () => createJsonCompletionResponse(Suite.PedantReplyClean),
      () => createJsonCompletionResponse(Suite.ScribeUpdatedFactReply),
    ];
    let responseCursor = Suite.Zero;
    const { replyLog, client, modelCatalog } = createLogInfrastructure(logDir, async () => {
      const factory = responses[responseCursor];
      responseCursor += Suite.One;
      return factory();
    });

    const scribeService = new ScribeService({ store, client, modelCatalog });
    const pedantService = new PedantService({ store, client, scribeService, modelCatalog });
    const engine = new TurnEngine({ store, client, scribeService, pedantService, modelCatalog, replyLog });

    const playResult = await engine.runTurn({
      campaignId: campaign.id,
      text: Suite.TurnOneText,
      oocNudge: Suite.TurnOneOoc,
    });
    await engine.awaitBookkeeping(campaign.id);

    const recordsAfterPlay = readAllJsonlRecords(logDir);
    const playCalls = recordsAfterPlay.filter((entry) => entry.type === ReplyLogRecordType.Call);
    const playTurns = recordsAfterPlay.filter((entry) => entry.type === ReplyLogRecordType.Turn);

    assert.equal(playCalls.length, Suite.Six);
    assert.equal(playTurns.length, Suite.One);

    const playTurnRecord = playTurns[Suite.Zero];
    const playRunId = playTurnRecord.runId;
    assert.equal(typeof playRunId, ReplyLog.Settings.TypeNames.String);
    assert.equal(playTurnRecord.v, ReplyLog.Settings.SchemaVersion);
    assert.equal(playTurnRecord.campaignId, campaign.id);
    assert.equal(playTurnRecord.campaignTitle, Suite.CampaignTitle);
    assert.equal(playTurnRecord.turnSeq, Suite.TurnSeqTwo);
    assert.equal(playTurnRecord.userTurnId, playResult.userTurn.id);
    assert.equal(playTurnRecord.assistantTurnId, playResult.assistantTurn.id);
    assert.equal(playTurnRecord.action, ReplyLogAction.Play);
    assert.equal(playTurnRecord.status, ReplyLogTurnStatus.Committed);
    assert.equal(playTurnRecord.mode, TurnMode.Normal);
    assert.equal(playTurnRecord.playerInput, Suite.TurnOneText);
    assert.equal(playTurnRecord.oocNudge, Suite.TurnOneOoc);
    assert.deepEqual(playTurnRecord.scene, {
      number: Suite.SceneOne,
      changed: false,
      type: SceneType.Public,
      location: Suite.Location,
      day: Suite.DayOne,
      timeLabel: Suite.TimeLabel,
      style: SceneStyle.Tension,
      placeType: null,
      ambienceGuard: StreetLifeDealer.GuardReason.NoPool,
      dealtStreetLife: Suite.EmptyArray,
    });
    assert.deepEqual(playTurnRecord.director, {
      missed: false,
      intent: Suite.NarratorReply,
      situation: Suite.CampaignPremise,
      responders: [Suite.MirraName],
    });
    assert.equal(playTurnRecord.beats.length, Suite.Two);
    assert.deepEqual(playTurnRecord.beats[Suite.Zero], {
      speakerType: SpeakerType.Narrator,
      speakerName: SpeakerType.label(SpeakerType.Narrator),
      text: Suite.NarratorReply,
      thoughts: null,
      next: null,
    });
    assert.deepEqual(playTurnRecord.beats[Suite.One], {
      speakerType: SpeakerType.Character,
      speakerName: Suite.MirraName,
      text: Suite.MirraReply,
      thoughts: Suite.MirraThoughts,
      next: Suite.MirraNext,
    });
    assert.equal(playTurnRecord.truncated, false);
    assert.deepEqual(playTurnRecord.pedant, {
      ran: true,
      findingsCount: Suite.One,
      error: null,
    });
    assert.equal(playTurnRecord.scribe.ran, true);
    assert.equal(playTurnRecord.scribe.updated, true);
    assert.equal(playTurnRecord.scribe.error, null);
    assert.ok(playTurnRecord.scribe.operationsAdded >= Suite.One);
    assert.ok(playTurnRecord.scribe.scenesAdded >= Suite.One);
    assert.deepEqual(playTurnRecord.warnings, Suite.EmptyArray);
    assert.equal(playTurnRecord.errorMessage, null);

    for (const callEntry of playCalls) {
      assert.equal(callEntry.runId, playRunId);
      assert.equal(callEntry.turnSeq, Suite.TurnSeqTwo);
      assert.equal(callEntry.campaignId, campaign.id);
      assert.equal(callEntry.campaignTitle, Suite.CampaignTitle);
    }
    assert.deepEqual(
      playCalls.map((entry) => entry.stage),
      [
        SpendStage.Director,
        SpendStage.Composer,
        SpendStage.Mind,
        SpendStage.Pedant,
        SpendStage.Scribe,
        SpendStage.Scribe,
      ],
    );
    assert.deepEqual(
      playCalls.map((entry) => entry.action),
      [
        ReplyLogAction.Play,
        ReplyLogAction.Play,
        ReplyLogAction.Play,
        ReplyLogAction.Play,
        ReplyLogAction.Play,
        ReplyLogAction.ScribeRepair,
      ],
    );
    assert.equal(playCalls[Suite.Two].characterName, Suite.MirraName);

    const regenResult = await engine.regenerateLastTurn({ campaignId: campaign.id });
    await engine.awaitBookkeeping(campaign.id);
    const recordsAfterRegen = readAllJsonlRecords(logDir);
    const regenTurns = recordsAfterRegen.filter((entry) => entry.type === ReplyLogRecordType.Turn);
    assert.equal(regenTurns.length, Suite.Two);

    const regenTurnRecord = regenTurns[Suite.One];
    assert.notEqual(regenTurnRecord.runId, playRunId);
    assert.equal(regenTurnRecord.action, ReplyLogAction.Regenerate);
    assert.equal(regenTurnRecord.status, ReplyLogTurnStatus.Committed);
    assert.equal(regenTurnRecord.turnSeq, Suite.TurnSeqTwo);
    assert.equal(regenTurnRecord.userTurnId, playResult.userTurn.id);
    assert.equal(regenTurnRecord.assistantTurnId, regenResult.assistantTurn.id);
    assert.notEqual(regenTurnRecord.assistantTurnId, playResult.assistantTurn.id);
    assert.equal(regenTurnRecord.director.intent, Suite.RegenIntent);

    const regenCalls = recordsAfterRegen.filter(
      (entry) => entry.type === ReplyLogRecordType.Call && entry.runId === regenTurnRecord.runId,
    );
    assert.equal(regenCalls.length, Suite.Five);
    for (const regenCall of regenCalls) {
      assert.equal(regenCall.action, ReplyLogAction.Regenerate);
      assert.equal(regenCall.turnSeq, Suite.TurnSeqTwo);
    }
  });

  it('correlates Solo runTurn Narrator calls and emits turn summary', async (testContext) => {
    const logDir = createTempDir(testContext);
    const { store, campaign } = setupStore({ campaignType: CampaignType.Solo });
    const soloDirectorXml = [
      `<scene changed="no">${Suite.Location} | day ${Suite.DayOne} | ${Suite.TimeLabel} | ${SceneType.Public}</scene>`,
      `<situation>${Suite.CampaignPremise}</situation>`,
      '<input>player</input>',
      '<encounter accepted="no"></encounter>',
      '<pacing>narrator_only</pacing>',
      `<narrator>${Suite.NarratorReply}</narrator>`,
      `<style>${SceneStyle.Tension}</style>`,
    ].join(ReplyLog.Settings.Newline);

    const responses = [
      () => createJsonCompletionResponse(soloDirectorXml),
      () => createSseCompletionResponse(Suite.NarratorReply),
    ];
    let responseCursor = Suite.Zero;
    const { replyLog, client, modelCatalog } = createLogInfrastructure(logDir, async () => {
      const factory = responses[responseCursor];
      responseCursor += Suite.One;
      return factory();
    });
    const scribeService = new ScribeService({ store, client, modelCatalog });
    const engine = new TurnEngine({ store, client, scribeService, modelCatalog, replyLog });

    await engine.runTurn({ campaignId: campaign.id, text: Suite.SoloTurnText });

    const records = readAllJsonlRecords(logDir);
    const calls = records.filter((entry) => entry.type === ReplyLogRecordType.Call);
    const turns = records.filter((entry) => entry.type === ReplyLogRecordType.Turn);
    assert.equal(calls.length, Suite.Two);
    assert.equal(turns.length, Suite.One);
    assert.equal(calls[Suite.One].stage, SpendStage.Composer);
    assert.equal(calls[Suite.One].runId, turns[Suite.Zero].runId);
    assert.equal(calls[Suite.One].turnSeq, Suite.TurnSeqTwo);
    assert.equal(calls[Suite.One].action, ReplyLogAction.Play);
    assert.deepEqual(turns[Suite.Zero].director.responders, Suite.EmptyArray);
  });

  it('logs Failed pre-Director turn and Aborted mid-turn without swallowing errors', async (testContext) => {
    const logDir = createTempDir(testContext);
    const { store, campaign } = setupStore({ campaignType: CampaignType.Ensemble });
    store.updateCampaign(campaign.id, {
      models: {
        ...campaign.models,
        director: Suite.BlankText,
      },
    });
    const { replyLog, client, modelCatalog } = createLogInfrastructure(
      logDir,
      async () => createJsonCompletionResponse(Suite.BlankText),
    );
    const scribeService = new ScribeService({ store, client, modelCatalog });
    const engine = new TurnEngine({ store, client, scribeService, modelCatalog, replyLog });

    await assert.rejects(
      () => engine.runTurn({ campaignId: campaign.id, text: Suite.TurnOneText }),
      Error,
    );

    const failedRecords = readAllJsonlRecords(logDir);
    assert.equal(failedRecords.length, Suite.One);
    assert.equal(failedRecords[Suite.Zero].type, ReplyLogRecordType.Turn);
    assert.equal(failedRecords[Suite.Zero].status, ReplyLogTurnStatus.Failed);
    assert.equal(failedRecords[Suite.Zero].scene, null);
    assert.equal(failedRecords[Suite.Zero].director, null);
    assert.equal(failedRecords[Suite.Zero].userTurnId, null);
    assert.equal(failedRecords[Suite.Zero].assistantTurnId, null);
    assert.deepEqual(failedRecords[Suite.Zero].beats, Suite.EmptyArray);
    assert.ok(failedRecords[Suite.Zero].errorMessage.length > Suite.Zero);

    const abortLogDir = createTempDir(testContext);
    const abortSetup = setupStore({ campaignType: CampaignType.Ensemble });
    const abortController = new AbortController();
    const abortResponses = [
      () => createJsonCompletionResponse(buildEnsembleDirectorXml()),
      () => createSseCompletionResponse(Suite.NarratorReply),
    ];
    let abortCursor = Suite.Zero;
    const abortInfra = createLogInfrastructure(abortLogDir, async () => {
      const factory = abortResponses[abortCursor];
      abortCursor += Suite.One;
      return factory();
    });
    const abortScribe = new ScribeService({
      store: abortSetup.store,
      client: abortInfra.client,
      modelCatalog: abortInfra.modelCatalog,
    });
    const abortEngine = new TurnEngine({
      store: abortSetup.store,
      client: abortInfra.client,
      scribeService: abortScribe,
      modelCatalog: abortInfra.modelCatalog,
      replyLog: abortInfra.replyLog,
    });

    await assert.rejects(
      () => abortEngine.runTurn({
        campaignId: abortSetup.campaign.id,
        text: Suite.TurnOneText,
        signal: abortController.signal,
        emit: ({ event, data }) => {
          if (event === TurnEngine.Settings.Event.Phase && data.phase === TurnEngine.Settings.Phase.Replying) {
            abortController.abort(new Error(Suite.AbortReason));
          }
        },
      }),
      (err) => AbortError.is(err),
    );

    const abortRecords = readAllJsonlRecords(abortLogDir);
    const abortTurns = abortRecords.filter((entry) => entry.type === ReplyLogRecordType.Turn);
    assert.equal(abortTurns.length, Suite.One);
    assert.equal(abortTurns[Suite.Zero].status, ReplyLogTurnStatus.Aborted);
    assert.ok(abortTurns[Suite.Zero].scene !== null);
    assert.ok(abortTurns[Suite.Zero].director !== null);
    assert.equal(abortTurns[Suite.Zero].beats.length, Suite.One);
    assert.equal(abortTurns[Suite.Zero].beats[Suite.Zero].text, Suite.NarratorReply);
    assert.ok(abortTurns[Suite.Zero].errorMessage.length > Suite.Zero);
  });

  it('captures character, pedant, and scribe warnings and errors in committed turn summary', async (testContext) => {
    const logDir = createTempDir(testContext);
    const { store, campaign } = setupStore({ campaignType: CampaignType.Ensemble, scribeInterval: Suite.ScribeIntervalOne });
    seedScribeBookWithMirraFact(store, campaign.id);

    let callIndex = Suite.Zero;
    const { replyLog, client, modelCatalog } = createLogInfrastructure(logDir, async () => {
      callIndex += Suite.One;
      if (callIndex === Suite.One) {
        return createJsonCompletionResponse(buildEnsembleDirectorXml());
      }
      if (callIndex === Suite.Two) {
        return createSseCompletionResponse(Suite.NarratorReply);
      }
      if (callIndex === Suite.Three) {
        return new Response(Suite.MindErrorText, { status: Suite.HttpServerError });
      }
      if (callIndex === Suite.Four) {
        return new Response(Suite.PedantErrorText, { status: Suite.HttpServerError });
      }
      return new Response(Suite.ScribeErrorText, { status: Suite.HttpServerError });
    });

    const scribeService = new ScribeService({ store, client, modelCatalog });
    const pedantService = new PedantService({ store, client, scribeService, modelCatalog });
    const engine = new TurnEngine({ store, client, scribeService, pedantService, modelCatalog, replyLog });

    await engine.runTurn({ campaignId: campaign.id, text: Suite.TurnOneText });
    await engine.awaitBookkeeping(campaign.id);

    const turnRecords = readAllJsonlRecords(logDir).filter((entry) => entry.type === ReplyLogRecordType.Turn);
    assert.equal(turnRecords.length, Suite.One);
    const summary = turnRecords[Suite.Zero];
    assert.equal(summary.status, ReplyLogTurnStatus.Committed);
    assert.equal(summary.pedant.ran, true);
    assert.ok(typeof summary.pedant.error === ReplyLog.Settings.TypeNames.String);
    assert.equal(summary.scribe.ran, true);
    assert.equal(summary.scribe.updated, false);
    assert.ok(typeof summary.scribe.error === ReplyLog.Settings.TypeNames.String);
    assert.equal(summary.warnings.length, Suite.Three);
    assert.ok(summary.warnings[Suite.Zero].includes(Suite.MirraName));
  });
});

describe('Non-turn call-site ReplyLogAction instrumentation', () => {
  it('logs exact ReplyLogAction for Pedant, Scribe, Muse, BrainRound, CampaignGenerator, and ZetaPlotStructurer', async (testContext) => {
    const logDir = createTempDir(testContext);
    const { store, campaign, mirra } = setupStore({ campaignType: CampaignType.Ensemble, scribeInterval: Suite.ScribeIntervalTen });
    seedScribeBookWithMirraFact(store, campaign.id);

    const turnPair = store.commitTurnPair({
      campaignId: campaign.id,
      userTurn: {
        mode: TurnMode.Normal,
        rawText: Suite.TurnOneText,
        oocNudge: null,
        sceneNumber: Suite.SceneOne,
        witnessIds: [mirra.id],
      },
      userBeat: {
        speakerType: SpeakerType.Player,
        characterId: campaign.playerCharacterId,
        speakerName: Suite.PlayerName,
        text: Suite.TurnOneText,
        witnessIds: [mirra.id],
        mindPacket: null,
      },
      assistantTurn: {
        mode: TurnMode.Normal,
        rawText: Suite.MirraReply,
        sceneNumber: Suite.SceneOne,
        witnessIds: [mirra.id],
        directorPlan: null,
        truncated: false,
      },
      assistantBeats: [
        {
          speakerType: SpeakerType.Character,
          characterId: mirra.id,
          speakerName: Suite.MirraName,
          text: Suite.MirraReply,
          witnessIds: [mirra.id],
          mindPacket: null,
        },
      ],
      nextSceneState: campaign.sceneState,
      spendIds: [],
    });

    const queue = [
      () => createJsonCompletionResponse(Suite.PedantReplyClean),
      () => createJsonCompletionResponse(Suite.ScribeGarbageReply),
      () => createJsonCompletionResponse(Suite.ScribeFactsReply),
      () => createJsonCompletionResponse(Suite.ScribeTellReply),
      () => createJsonCompletionResponse(Suite.MuseReply),
      () => createJsonCompletionResponse(Suite.BrainSummaryReply),
      () => createJsonCompletionResponse(Suite.BrainRoundReply),
      () => createJsonCompletionResponse(Suite.PlotScenarioReply),
      () => createJsonCompletionResponse(Suite.PlotPlayerReply),
      () => createJsonCompletionResponse(Suite.PlotCharacterReply),
      () => createJsonCompletionResponse(Suite.PlotFieldReply),
      () => createJsonCompletionResponse(Suite.PlotEncounterConfigReply),
      () => createJsonCompletionResponse(Suite.PlotGlossaryReply),
      () => createJsonCompletionResponse(Suite.PlotOpeningReply),
      () => createJsonCompletionResponse(Suite.PlotEncounterNpcReply),
      () => createJsonCompletionResponse(Suite.PlotZetaPlotReply),
      () => createJsonCompletionResponse(Suite.PlotCharacterReply),
    ];
    let queueIndex = Suite.Zero;
    const { client, modelCatalog } = createLogInfrastructure(logDir, async () => {
      const factory = queue[queueIndex];
      queueIndex += Suite.One;
      return factory();
    });

    const scribeService = new ScribeService({ store, client, modelCatalog });
    const pedantService = new PedantService({ store, client, scribeService, modelCatalog });
    const museService = new MuseService({ store, client, scribeService });
    const modelAvailability = new ModelAvailabilityService({ modelCatalog, store, scribeService });
    const brainRoundService = new BrainRoundService({
      store,
      client,
      scribeService,
      modelCatalog,
      modelAvailability,
    });
    const generatorService = new CampaignGeneratorService({ store, client, modelCatalog });

    await pedantService.checkTurn({
      campaignId: campaign.id,
      turn: turnPair.assistantTurn,
      beats: turnPair.assistantTurn.beats,
    });
    await scribeService.updateMemory({ campaignId: campaign.id });
    await scribeService.tellPreview({ campaignId: campaign.id, instruction: Suite.ScribeTellInstruction });

    const stateAfterUpdate = scribeService.loadState(campaign.id);
    const logWithThread = structuredClone(stateAfterUpdate.log);
    logWithThread.entries.push({
      sequence: logWithThread.nextSequence,
      kind: ScribeLogCore.Kind.Operator,
      origin: ScribeLogCore.Origin.Operator,
      messageIds: [],
      operations: [
        {
          type: ScribeAnswer.Type.ThreadOpen,
          thread: `${ScribeLogCore.Settings.ThreadPrefix}${logWithThread.nextThread}`,
          text: Suite.CampaignPremise,
          cite: null,
          position: Suite.Zero,
        },
      ],
      withdrawn: false,
    });
    logWithThread.nextThread += Suite.One;
    logWithThread.nextSequence += Suite.One;
    logWithThread.revision += Suite.One;
    store.saveScribeBook(campaign.id, {
      bookJson: JSON.stringify(logWithThread),
      lastTurnSeq: stateAfterUpdate.lastTurnSeq,
      dirty: false,
    });
    await museService.suggestDevelopment({ campaignId: campaign.id });

    const seedRound = store.createBrainRound(campaign.id, {
      model: Suite.Models.BrainRound,
      toSeq: Suite.One,
      characters: [{ characterId: mirra.id, fromSeq: Suite.Zero, draft: true }],
    });
    store.startBrainRoundCharacter(seedRound.rows[Suite.Zero].id);
    store.saveBrainSummary(seedRound.rows[Suite.Zero].id, {
      fromSeq: Suite.One,
      toSeq: Suite.One,
      turnCount: Suite.One,
      text: Suite.BrainRoundFirstSummaryText,
      spendId: null,
    });
    store.finishBrainRoundCharacter(seedRound.rows[Suite.Zero].id, {
      proposals: Suite.EmptyArray,
      readFromSeq: Suite.One,
      readToSeq: Suite.One,
      readTurns: Suite.One,
      summarisedTurns: Suite.Zero,
      skippedTurns: Suite.Zero,
      droppedTags: Suite.Zero,
      truncated: false,
      spendId: null,
    });
    store.endBrainRound(seedRound.round.id, RoundState.Done);
    store.reportChangedTurns(campaign.id, {
      turns: [{ seq: Suite.One, witnessIds: [mirra.id] }],
      removed: false,
    });

    const brainResult = await brainRoundService.run({ campaignId: campaign.id, characterIds: [mirra.id] });

    await generatorService.generateScenario({ plotIdea: Suite.PlotIdea });
    await generatorService.generatePlayer({ scenario: Suite.ScenarioObject });
    await generatorService.generateCharacter({ scenario: Suite.ScenarioObject });
    await generatorService.regenerateCharacterField({
      scenario: Suite.ScenarioObject,
      characterDraft: Suite.CharacterDraftObject,
      fieldName: Suite.FieldName,
    });
    await generatorService.generateEncounterConfig({ campaignId: campaign.id });
    await generatorService.generateGlossary({ campaignId: campaign.id });
    await generatorService.generateOpening({ scenario: Suite.ScenarioObject });
    await generatorService.generateEncounterNpcs({
      campaign: Suite.CampaignStub,
      rolledSlots: Suite.EmptySlots,
      customPrompt: Suite.PlotIdea,
    });

    await ZetaPlotStructurer.structure(
      {
        title: Suite.PlotTitle,
        deterministicPremise: Suite.CampaignPremise,
        cast: [
          {
            slug: Suite.MirraSlug,
            name: Suite.MirraName,
            description: Suite.MirraSummary,
          },
        ],
      },
      {
        model: Suite.Models.Director,
        client,
        replyReserve: Suite.ReplyReserve,
      },
    );

    const allRecords = readAllJsonlRecords(logDir);
    const campaignRecords = allRecords.filter((entry) => entry.campaignId === campaign.id);
    const stubCampaignRecords = allRecords.filter((entry) => entry.campaignId === Suite.CampaignStub.id);
    const generalRecords = allRecords.filter((entry) => entry.campaignId === null);

    assert.deepEqual(
      campaignRecords.map((entry) => entry.action),
      [
        ReplyLogAction.PedantCheck,
        ReplyLogAction.ScribeUpdate,
        ReplyLogAction.ScribeRepair,
        ReplyLogAction.ScribeTell,
        ReplyLogAction.MuseSuggest,
        ReplyLogAction.BrainSummary,
        ReplyLogAction.BrainRound,
        ReplyLogAction.GenerateEncounterConfig,
        ReplyLogAction.GenerateGlossary,
      ],
    );

    const brainSummaryRecord = campaignRecords[Suite.Five];
    const brainRoundRecord = campaignRecords[Suite.Six];
    assert.equal(brainSummaryRecord.runId, brainResult.roundId);
    assert.equal(brainSummaryRecord.characterName, Suite.MirraName);
    assert.equal(brainRoundRecord.runId, brainResult.roundId);
    assert.equal(brainRoundRecord.characterName, Suite.MirraName);

    assert.deepEqual(
      stubCampaignRecords.map((entry) => entry.action),
      [ReplyLogAction.GenerateEncounterNpcs],
    );

    assert.deepEqual(
      generalRecords.map((entry) => entry.action),
      [
        ReplyLogAction.GenerateScenario,
        ReplyLogAction.GeneratePlayer,
        ReplyLogAction.GenerateCharacter,
        ReplyLogAction.RegenerateCharacterField,
        ReplyLogAction.GenerateOpening,
        ReplyLogAction.ZetaImport,
        ReplyLogAction.ZetaImport,
      ],
    );
  });
});
