import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { BrainRoundEvent } from '../src/brain/BrainRoundEvent.mjs';
import { BrainRoundService } from '../src/brain/BrainRoundService.mjs';
import { Director } from '../src/engine/Director.mjs';
import { RequestBudget } from '../src/engine/RequestBudget.mjs';
import { TurnEngine } from '../src/engine/TurnEngine.mjs';
import { FormatRepair } from '../src/openrouter/FormatRepair.mjs';
import { ReplyLogAction } from '../src/openrouter/ReplyLogAction.mjs';
import { PedantService } from '../src/scribe/PedantService.mjs';
import { ScribeCategory } from '../src/scribe/ScribeCategory.mjs';
import { ScribeLogCore } from '../src/scribe/ScribeLogCore.mjs';
import { ScribeReplay } from '../src/scribe/ScribeReplay.mjs';
import { ScribeService } from '../src/scribe/ScribeService.mjs';
import { AbortError } from '../src/store/AbortError.mjs';
import { CampaignModelSettings } from '../src/store/CampaignModelSettings.mjs';
import { CharacterCard } from '../src/store/CharacterCard.mjs';
import { CampaignType } from '../src/store/enums/CampaignType.mjs';
import { CharacterTier } from '../src/store/enums/CharacterTier.mjs';
import { EntryKind } from '../src/store/enums/EntryKind.mjs';
import { FindingKind } from '../src/store/enums/FindingKind.mjs';
import { ReasoningEffort } from '../src/store/enums/ReasoningEffort.mjs';
import { SceneType } from '../src/store/enums/SceneType.mjs';
import { SpeakerType } from '../src/store/enums/SpeakerType.mjs';
import { SpendStage } from '../src/store/enums/SpendStage.mjs';
import { TurnMode } from '../src/store/enums/TurnMode.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';

const Fixture = Object.freeze({
  MemoryDb: ':memory:',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  CostEpsilon: 1e-12,
  FirstRoundTurnCount: 10,
  EmptyText: '',
  WhitespaceText: '   \n\t  ',
  Newline: '\n',
  Model: 'openai/gpt-4.1-mini',
  CampaignId: 'camp-format-repair',
  CampaignTitle: 'Format Repair Campaign',
  CampaignPremise: 'A quiet harbor town with strict ledgers.',
  SoloPremise: 'A lone traveler crossing the salt flats.',
  StyleNotes: 'Crisp and grounded.',
  Location: 'Harbor Hall',
  TimeLabel: 'Morning',
  DayOne: 1,
  SceneOne: 1,
  ReplyReserve: 1000,
  CharsPerToken: 3,
  ContextLengthLarge: 32000,
  RoomTokens: 4,
  ExtraBudgetTokens: 2,
  ZeroLimitTokens: 0,
  PromptTokens: 120,
  CompletionTokens: 40,
  PrimaryCostUsd: 0.0125,
  RepairCostUsd: 0.0075,
  SecondCharCostUsd: 0.005,
  PlayerName: 'Rowan',
  PlayerSlug: 'rowan',
  MaraName: 'Mara',
  MaraSlug: 'mara',
  ViolaName: 'Viola',
  ViolaSlug: 'viola',
  MaraPersonality: 'Cautious harbor clerk.',
  ViolaPersonality: 'Blunt dock captain.',
  FactEyesCategory: 'eyes',
  FactEyesText: 'green',
  FactContradictionReply: 'Mara blinks her bright blue eyes at the ledger.',
  FactContradictionQuote: 'bright blue eyes',
  PlayerTurnText: 'Rowan asks about the morning shipment.',
  MaraTurnText: 'Mara checks the manifest and nods.',
  ViolaTurnText: 'Viola leans against the doorway.',
  SystemPrompt: 'Return strictly structured output.',
  OriginalUserPrompt: 'ORIGINAL_INPUT_BLOCK',
  InvalidOutputShort: 'Here is some conversational prose without format.',
  RepairInstructions: Object.freeze([
    'Reformat strictly according to the schema.',
    'Do not add prose.',
  ]),
  CustomPrevHeading: 'Bad reply:',
  CustomOrigHeading: 'Prompt payload:',
  FillerChar: 'x',
  SurrogatePair: '\uD83D\uDE00',
  LeadingSurrogatePattern: /[\uD800-\uDBFF]$/u,
  GarbledProse: 'Sure! Everything seems mostly fine except maybe Mara has blue eyes now.',
  GarbledBrokenBlock: '=== CONTRADICTIONS\nbroken line without pipes',
  GarbledDirectorReply: 'Let us advance the scene with Mara speaking next.',
  GarbledBrainReply: 'She feels a little uneasy about the shipment now.',
  PedantNoFindingsCases: Object.freeze([
    '',
    '   ',
    '(none)',
    'NONE',
    'No findings.',
    'No issues found.',
    'Nothing to report.',
    '=== CONTRADICTIONS\n(none)',
  ]),
  PedantRepairedContradiction: '=== CONTRADICTIONS\nF1 | Mara | eyes | bright blue eyes',
  PedantPartialValidAndInvalid: '=== CONTRADICTIONS\nF1 | Mara | eyes | bright blue eyes\nbroken line without pipes',
  DirectorRepairedEnsemble: [
    '<scene changed="no">Harbor Hall | day 1 | Morning | public</scene>',
    '<situation>Mara studies the shipping ledger.</situation>',
    '<input>player</input>',
    '<pacing>focused_one</pacing>',
    '<narrator>The harbor bell tolls across the hall.</narrator>',
    '<direction to="mara" reacting="player">Answer Rowan about the shipment.</direction>',
  ].join('\n'),
  DirectorTruncatedRepairEnsemble: [
    '<scene changed="no">Harbor Hall | day 1 | Morning | public</scene>',
    '<pacing>narrator_only</pacing>',
    '<direction to="mara" reacting="player">Answer Rowan about',
  ].join('\n'),
  DirectorRepairedSolo: [
    '<scene changed="no">Harbor Hall | day 1 | Morning | public</scene>',
    '<situation>Wind sweeps across the salt flats.</situation>',
    '<input>player</input>',
    '<pacing>narrator_only</pacing>',
    '<narrator>A dust devil curls along the road ahead.</narrator>',
  ].join('\n'),
  DirectorExpectedNarratorEnsemble: 'The harbor bell tolls across the hall.',
  DirectorExpectedNarratorSolo: 'A dust devil curls along the road ahead.',
  DirectorExpectedBeatGoal: 'Answer Rowan about the shipment.',
  BrainRepairedAdd: '<add kind="want">Find out who altered the shipping manifest.</add>',
  BrainRepairedDraftField: '<field name="traits">Observant, methodical, guarded.</field>',
  BrainRepairedNone: '<none/>',
  FieldTagSnippet: '<field>',
  PrimarySpendId: 'spend-primary',
  RepairSpendId: 'spend-repair',
  RunId: 'run-format-repair',
  ScribeCutoffPattern: /cut off at the Scribe output cap/i,
  Sampling: Object.freeze({
    temperature: 0.2,
    minP: null,
    frequencyPenalty: null,
    presencePenalty: null,
    reasoning: ReasoningEffort.Minimal,
  }),
  ForwardingSampling: Object.freeze({
    temperature: 0.35,
    minP: 0.08,
    frequencyPenalty: 0.25,
    presencePenalty: 0.15,
    reasoning: ReasoningEffort.Low,
  }),
  ForwardingMaxTokens: 777,
  ForwardingMaxReasoningHeadroom: 1500,
  InvalidMaxReasoningHeadroomValues: Object.freeze([
    -1,
    1.5,
    '1500',
    Number.NaN,
    Number.MAX_SAFE_INTEGER + 1,
  ]),
  IdleEncounterRoll: Object.freeze({
    triggered: false,
    forced: false,
    plausibilityRequired: false,
    targetKind: null,
    stance: null,
  }),
  IdleSoloEncounterRoll: TurnEngine.Settings.InertSoloEncounterRoll,
  InvalidNonObject: 'not-an-object',
  InvalidNumber: 42,
  NegativeNumber: -1,
  FunctionType: 'function',
});

/**
 * @param {ReadonlyArray<{text: string, truncated?: boolean, spendId?: string | null, costUsd?: number | null, onCall?: (request: object) => void}>} replies
 * @param {{store?: SqliteStore | null}} [options]
 * @returns {{client: {complete: Function}, calls: Array<object>}}
 * @throws {Error}
 */
function createScriptedClient(replies, { store = null } = {}) {
  const queue = [...replies];
  const calls = [];
  const client = {
    /**
     * @param {object} request
     * @returns {Promise<{text: string, truncated: boolean, spendId: string | null}>}
     * @throws {Error}
     */
    async complete(request) {
      calls.push(request);
      if (queue.length === Fixture.Zero) {
        throw new Error(`Unexpected LLM call #${calls.length} (${String(request.stage)}).`);
      }
      const next = queue.shift();
      if (typeof next.onCall === Fixture.FunctionType) {
        next.onCall(request);
      }
      let spendId = next.spendId ?? null;
      if (store !== null && next.costUsd !== undefined) {
        const spendRow = store.recordSpend({
          campaignId: request.campaignId,
          stage: request.stage,
          model: request.model,
          promptTokens: Fixture.PromptTokens,
          completionTokens: Fixture.CompletionTokens,
          costUsd: next.costUsd,
        });
        spendId = spendRow.id;
      }
      return {
        text: next.text,
        truncated: next.truncated === true,
        spendId,
      };
    },
  };
  return { client, calls };
}

/**
 * @param {{campaignType?: string, includeSecondCast?: boolean, draftMara?: boolean}} [options]
 * @returns {{store: SqliteStore, campaign: object, player: object, mara: object | null, viola: object | null}}
 * @throws {Error}
 */
function createWorld({
  campaignType = CampaignType.Ensemble,
  includeSecondCast = false,
  draftMara = false,
} = {}) {
  const store = new SqliteStore(Fixture.MemoryDb);
  const allSlots = Object.fromEntries(
    CampaignModelSettings.Settings.Slots.map((slotName) => [slotName, Fixture.Model]),
  );
  store.updateSettings({
    models: allSlots,
    replyReserve: Fixture.ReplyReserve,
  });

  const campaign = store.createCampaign({
    title: Fixture.CampaignTitle,
    campaignType,
    premise: campaignType === CampaignType.Solo ? Fixture.SoloPremise : Fixture.CampaignPremise,
    styleNotes: Fixture.StyleNotes,
    sceneState: {
      sceneNumber: Fixture.SceneOne,
      day: Fixture.DayOne,
      timeLabel: Fixture.TimeLabel,
      location: Fixture.Location,
      sceneType: SceneType.Public,
      presentIds: [],
      remoteIds: [],
      offscreenNotes: {},
      activeWalkOns: [],
    },
  });

  const player = store.createCharacter(campaign.id, {
    name: Fixture.PlayerName,
    slug: Fixture.PlayerSlug,
    tier: CharacterTier.Main,
    isPlayer: true,
    card: CharacterCard.fromObject({}),
  });

  let mara = null;
  let viola = null;
  const presentIds = [player.id];
  if (campaignType === CampaignType.Ensemble) {
    mara = store.createCharacter(campaign.id, {
      name: Fixture.MaraName,
      slug: Fixture.MaraSlug,
      tier: CharacterTier.Main,
      isPlayer: false,
      card: CharacterCard.fromObject(draftMara ? {} : { personalitySummary: Fixture.MaraPersonality }),
    });
    presentIds.push(mara.id);
    if (includeSecondCast) {
      viola = store.createCharacter(campaign.id, {
        name: Fixture.ViolaName,
        slug: Fixture.ViolaSlug,
        tier: CharacterTier.Main,
        isPlayer: false,
        card: CharacterCard.fromObject({ personalitySummary: Fixture.ViolaPersonality }),
      });
      presentIds.push(viola.id);
    }
  }

  const updatedCampaign = store.updateCampaign(campaign.id, {
    playerCharacterId: player.id,
    sceneState: {
      ...campaign.sceneState,
      presentIds,
    },
  });

  return { store, campaign: updatedCampaign, player, mara, viola };
}

/**
 * @param {{store: SqliteStore, campaign: object, player: object, mara: object}} world
 * @returns {{assistantTurn: object, scribeService: ScribeService}}
 * @throws {Error}
 */
function seedPedantBook({ store, campaign, player, mara }) {
  const log = ScribeLogCore.create();
  let state = ScribeReplay.run(log, []);
  const playerSync = ScribeLogCore.syncCharacterSubject(log, state, {
    subjectId: null,
    name: player.name,
    aliases: [],
    kind: ScribeCategory.SubjectKinds.Character,
  });
  state = ScribeReplay.run(log, []);
  const maraSync = ScribeLogCore.syncCharacterSubject(log, state, {
    subjectId: null,
    name: mara.name,
    aliases: [],
    kind: ScribeCategory.SubjectKinds.Character,
  });
  state = ScribeReplay.run(log, []);

  ScribeLogCore.rule(log, state, {
    type: ScribeLogCore.Ruling.AddFact,
    subject: maraSync.subjectId,
    category: Fixture.FactEyesCategory,
    target: null,
    text: Fixture.FactEyesText,
    hidden: false,
    cite: null,
    position: Fixture.Zero,
  });

  store.updateCharacter(campaign.id, player.id, { scribeSubjectId: playerSync.subjectId });
  store.updateCharacter(campaign.id, mara.id, { scribeSubjectId: maraSync.subjectId });
  store.saveScribeBook(campaign.id, {
    bookJson: JSON.stringify(log),
    lastTurnSeq: Fixture.Zero,
    dirty: false,
  });

  const pair = store.commitTurnPair({
    campaignId: campaign.id,
    userTurn: {
      mode: TurnMode.Normal,
      rawText: Fixture.PlayerTurnText,
      sceneStateBefore: campaign.sceneState,
    },
    userBeat: {
      speakerType: SpeakerType.Player,
      characterId: player.id,
      speakerName: player.name,
      text: Fixture.PlayerTurnText,
    },
    assistantTurn: {
      mode: TurnMode.Normal,
      rawText: Fixture.FactContradictionReply,
    },
    assistantBeats: [
      {
        speakerType: SpeakerType.Character,
        characterId: mara.id,
        speakerName: mara.name,
        text: Fixture.FactContradictionReply,
      },
    ],
    nextSceneState: campaign.sceneState,
  });

  const scribeService = new ScribeService({ store });
  return { assistantTurn: pair.assistantTurn, scribeService };
}

/**
 * @param {{store: SqliteStore, campaign: object, player: object, mara: object, viola?: object | null, count: number}} options
 * @returns {void}
 * @throws {Error}
 */
function commitWitnessedPairs({ store, campaign, player, mara, viola = null, count }) {
  const witnessIds = viola === null ? [player.id, mara.id] : [player.id, mara.id, viola.id];
  const assistantBeats = [
    {
      speakerType: SpeakerType.Character,
      characterId: mara.id,
      speakerName: mara.name,
      text: Fixture.MaraTurnText,
      witnessIds,
    },
  ];
  if (viola !== null) {
    assistantBeats.push({
      speakerType: SpeakerType.Character,
      characterId: viola.id,
      speakerName: viola.name,
      text: Fixture.ViolaTurnText,
      witnessIds,
    });
  }
  for (let pairIndex = Fixture.Zero; pairIndex < count; pairIndex += Fixture.One) {
    store.commitTurnPair({
      campaignId: campaign.id,
      userTurn: {
        mode: TurnMode.Normal,
        rawText: Fixture.PlayerTurnText,
        witnessIds,
        sceneStateBefore: campaign.sceneState,
      },
      userBeat: {
        speakerType: SpeakerType.Player,
        characterId: player.id,
        speakerName: player.name,
        text: Fixture.PlayerTurnText,
        witnessIds,
      },
      assistantTurn: {
        mode: TurnMode.Normal,
        rawText: Fixture.MaraTurnText,
        witnessIds,
      },
      assistantBeats,
      nextSceneState: campaign.sceneState,
    });
  }
}

describe('FormatRepair utility', () => {
  it('builds the exact repair prompt layout and validates all arguments', async () => {
    assert.equal(Object.isFrozen(FormatRepair), true);
    assert.equal(Object.isFrozen(FormatRepair.Settings), true);

    const prompt = FormatRepair.buildUserPrompt({
      repairInstructions: Fixture.RepairInstructions,
      invalidOutput: Fixture.InvalidOutputShort,
      originalUserPrompt: Fixture.OriginalUserPrompt,
    });
    const expected = [
      ...Fixture.RepairInstructions,
      Fixture.EmptyText,
      FormatRepair.Settings.PreviousOutputHeading,
      Fixture.InvalidOutputShort,
      Fixture.EmptyText,
      FormatRepair.Settings.OriginalInputHeading,
      Fixture.OriginalUserPrompt,
    ].join(Fixture.Newline);
    assert.equal(prompt, expected);

    const customPrompt = FormatRepair.buildUserPrompt({
      repairInstructions: Fixture.RepairInstructions,
      invalidOutput: Fixture.InvalidOutputShort,
      originalUserPrompt: Fixture.OriginalUserPrompt,
      previousOutputHeading: Fixture.CustomPrevHeading,
      originalInputHeading: Fixture.CustomOrigHeading,
    });
    assert.equal(customPrompt.includes(Fixture.CustomPrevHeading), true);
    assert.equal(customPrompt.includes(Fixture.CustomOrigHeading), true);

    assert.throws(() => FormatRepair.buildUserPrompt(Fixture.InvalidNonObject), TypeError);
    assert.throws(
      () => FormatRepair.buildUserPrompt({
        repairInstructions: [],
        invalidOutput: Fixture.EmptyText,
        originalUserPrompt: Fixture.OriginalUserPrompt,
      }),
      TypeError,
    );
    assert.throws(
      () => FormatRepair.buildUserPrompt({
        repairInstructions: [Fixture.WhitespaceText],
        invalidOutput: Fixture.EmptyText,
        originalUserPrompt: Fixture.OriginalUserPrompt,
      }),
      TypeError,
    );
    assert.throws(
      () => FormatRepair.buildUserPrompt({
        repairInstructions: Fixture.RepairInstructions,
        invalidOutput: Fixture.InvalidNumber,
        originalUserPrompt: Fixture.OriginalUserPrompt,
      }),
      TypeError,
    );
    assert.throws(
      () => FormatRepair.buildUserPrompt({
        repairInstructions: Fixture.RepairInstructions,
        invalidOutput: Fixture.EmptyText,
        originalUserPrompt: Fixture.InvalidNumber,
      }),
      TypeError,
    );
    assert.throws(
      () => FormatRepair.buildUserPrompt({
        repairInstructions: Fixture.RepairInstructions,
        invalidOutput: Fixture.EmptyText,
        originalUserPrompt: Fixture.OriginalUserPrompt,
        previousOutputHeading: Fixture.WhitespaceText,
      }),
      TypeError,
    );
    assert.throws(
      () => FormatRepair.buildUserPrompt({
        repairInstructions: Fixture.RepairInstructions,
        invalidOutput: Fixture.EmptyText,
        originalUserPrompt: Fixture.OriginalUserPrompt,
        originalInputHeading: Fixture.WhitespaceText,
      }),
      TypeError,
    );

    const { client } = createScriptedClient([]);
    const budget = RequestBudget.create({
      contextLength: null,
      replyReserve: Fixture.ReplyReserve,
      charsPerToken: Fixture.CharsPerToken,
    });
    const baseRun = {
      client,
      model: Fixture.Model,
      systemPrompt: Fixture.SystemPrompt,
      originalUserPrompt: Fixture.OriginalUserPrompt,
      invalidOutput: Fixture.InvalidOutputShort,
      repairInstructions: Fixture.RepairInstructions,
      budget,
      sampling: Fixture.Sampling,
      maxTokens: Fixture.ReplyReserve,
      stage: SpendStage.Director,
      campaignId: Fixture.CampaignId,
    };

    await assert.rejects(() => FormatRepair.run(Fixture.InvalidNonObject), TypeError);
    await assert.rejects(() => FormatRepair.run({ ...baseRun, client: null }), TypeError);
    await assert.rejects(() => FormatRepair.run({ ...baseRun, model: Fixture.WhitespaceText }), TypeError);
    await assert.rejects(() => FormatRepair.run({ ...baseRun, systemPrompt: Fixture.InvalidNumber }), TypeError);
    await assert.rejects(() => FormatRepair.run({ ...baseRun, budget: null }), TypeError);
    await assert.rejects(() => FormatRepair.run({ ...baseRun, sampling: null }), TypeError);
    await assert.rejects(() => FormatRepair.run({ ...baseRun, maxTokens: Fixture.NegativeNumber }), TypeError);
    await assert.rejects(() => FormatRepair.run({ ...baseRun, stage: Fixture.WhitespaceText }), TypeError);
    await assert.rejects(() => FormatRepair.run({ ...baseRun, campaignId: Fixture.WhitespaceText }), TypeError);
    await assert.rejects(() => FormatRepair.run({ ...baseRun, signal: Fixture.InvalidNonObject }), TypeError);
  });

  it('binary-search trims oversized invalidOutput across a UTF-16 surrogate pair with zero malformed trailing surrogate', async () => {
    const estimator = RequestBudget.create({
      contextLength: null,
      replyReserve: Fixture.ReplyReserve,
      charsPerToken: Fixture.CharsPerToken,
    });
    const emptyPrompt = FormatRepair.buildUserPrompt({
      repairInstructions: Fixture.RepairInstructions,
      invalidOutput: Fixture.EmptyText,
      originalUserPrompt: Fixture.OriginalUserPrompt,
    });
    const systemTokens = estimator.estimate(Fixture.SystemPrompt);
    const limitTokens = systemTokens + estimator.estimate(emptyPrompt) + Fixture.RoomTokens;
    const budget = RequestBudget.create({
      contextLength: Fixture.ReplyReserve + limitTokens,
      replyReserve: Fixture.ReplyReserve,
      charsPerToken: Fixture.CharsPerToken,
    });

    const maxAllowedTotalChars = (limitTokens - systemTokens) * Fixture.CharsPerToken;
    const roomChars = maxAllowedTotalChars - emptyPrompt.length;
    const oversizedOutput = Fixture.FillerChar.repeat(roomChars - Fixture.One)
      + Fixture.SurrogatePair.repeat(Fixture.RoomTokens);
    assert.equal(oversizedOutput.slice(Fixture.Zero, roomChars).isWellFormed(), false);

    const { client, calls } = createScriptedClient([
      { text: Fixture.PedantRepairedContradiction, spendId: Fixture.RepairSpendId },
    ]);

    const result = await FormatRepair.run({
      client,
      model: Fixture.Model,
      systemPrompt: Fixture.SystemPrompt,
      originalUserPrompt: Fixture.OriginalUserPrompt,
      invalidOutput: oversizedOutput,
      repairInstructions: Fixture.RepairInstructions,
      budget,
      sampling: Fixture.Sampling,
      maxTokens: null,
      stage: SpendStage.Pedant,
      campaignId: Fixture.CampaignId,
      logContext: Object.freeze({ runId: Fixture.RunId, action: ReplyLogAction.PedantRepair }),
    });

    assert.equal(Object.isFrozen(result), true);
    assert.equal(result.skippedBudget, false);
    assert.equal(result.completion.spendId, Fixture.RepairSpendId);
    assert.equal(calls.length, Fixture.One);

    const userContent = calls[Fixture.Zero].messages[Fixture.One].content;
    assert.equal(budget.fits(systemTokens, userContent), true);
    const startIdx = userContent.indexOf(FormatRepair.Settings.PreviousOutputHeading)
      + FormatRepair.Settings.PreviousOutputHeading.length;
    const endIdx = userContent.indexOf(FormatRepair.Settings.OriginalInputHeading);
    const emittedInvalid = userContent.slice(startIdx, endIdx).trim();
    assert.equal(emittedInvalid.isWellFormed(), true);
    assert.equal(Fixture.LeadingSurrogatePattern.test(emittedInvalid), false);
    assert.equal(emittedInvalid.length, roomChars - Fixture.One);
  });

  it('returns skippedBudget true with zero LLM calls when mandatory repair prompt exceeds budget', async () => {
    const budget = RequestBudget.create({
      contextLength: Fixture.ReplyReserve,
      replyReserve: Fixture.ReplyReserve,
      charsPerToken: Fixture.CharsPerToken,
    });
    assert.equal(budget.limitTokens, Fixture.ZeroLimitTokens);

    const { client, calls } = createScriptedClient([]);
    const result = await FormatRepair.run({
      client,
      model: Fixture.Model,
      systemPrompt: Fixture.SystemPrompt,
      originalUserPrompt: Fixture.OriginalUserPrompt,
      invalidOutput: Fixture.InvalidOutputShort,
      repairInstructions: Fixture.RepairInstructions,
      budget,
      sampling: Fixture.Sampling,
      maxTokens: Fixture.ReplyReserve,
      stage: SpendStage.Director,
      campaignId: Fixture.CampaignId,
    });

    assert.equal(Object.isFrozen(result), true);
    assert.equal(result.completion, null);
    assert.equal(result.skippedBudget, true);
    assert.equal(calls.length, Fixture.Zero);
  });

  it('throws AbortError on an already-aborted signal even with a zero-token budget and forwards sampling, maxTokens, logContext, and signal', async () => {
    const zeroBudget = RequestBudget.create({
      contextLength: Fixture.ReplyReserve,
      replyReserve: Fixture.ReplyReserve,
      charsPerToken: Fixture.CharsPerToken,
    });
    const abortedController = new AbortController();
    abortedController.abort();

    const abortedMock = createScriptedClient([]);
    await assert.rejects(
      () => FormatRepair.run({
        client: abortedMock.client,
        model: Fixture.Model,
        systemPrompt: Fixture.SystemPrompt,
        originalUserPrompt: Fixture.OriginalUserPrompt,
        invalidOutput: Fixture.InvalidOutputShort,
        repairInstructions: Fixture.RepairInstructions,
        budget: zeroBudget,
        sampling: Fixture.ForwardingSampling,
        maxTokens: Fixture.ForwardingMaxTokens,
        stage: SpendStage.Director,
        campaignId: Fixture.CampaignId,
        signal: abortedController.signal,
      }),
      (caughtError) => AbortError.is(caughtError) && caughtError.message === AbortError.Settings.RequestMessage,
    );
    assert.equal(abortedMock.calls.length, Fixture.Zero);

    const activeController = new AbortController();
    const logContext = Object.freeze({ runId: Fixture.RunId, action: ReplyLogAction.DirectorRepair });
    const openBudget = RequestBudget.create({
      contextLength: null,
      replyReserve: Fixture.ReplyReserve,
      charsPerToken: Fixture.CharsPerToken,
    });
    const forwardMock = createScriptedClient([
      { text: Fixture.DirectorRepairedSolo, spendId: Fixture.RepairSpendId },
    ]);

    await FormatRepair.run({
      client: forwardMock.client,
      model: Fixture.Model,
      systemPrompt: Fixture.SystemPrompt,
      originalUserPrompt: Fixture.OriginalUserPrompt,
      invalidOutput: Fixture.InvalidOutputShort,
      repairInstructions: Fixture.RepairInstructions,
      budget: openBudget,
      sampling: Fixture.ForwardingSampling,
      maxTokens: Fixture.ForwardingMaxTokens,
      stage: SpendStage.Director,
      campaignId: Fixture.CampaignId,
      logContext,
      signal: activeController.signal,
    });

    assert.equal(forwardMock.calls.length, Fixture.One);
    const forwardedCall = forwardMock.calls[Fixture.Zero];
    assert.equal(forwardedCall.temperature, Fixture.ForwardingSampling.temperature);
    assert.equal(forwardedCall.minP, Fixture.ForwardingSampling.minP);
    assert.equal(forwardedCall.frequencyPenalty, Fixture.ForwardingSampling.frequencyPenalty);
    assert.equal(forwardedCall.presencePenalty, Fixture.ForwardingSampling.presencePenalty);
    assert.equal(forwardedCall.reasoning, Fixture.ForwardingSampling.reasoning);
    assert.equal(forwardedCall.maxTokens, Fixture.ForwardingMaxTokens);
    assert.equal(forwardedCall.logContext, logContext);
    assert.equal(forwardedCall.signal, activeController.signal);
  });

  it('forwards maxReasoningHeadroom or defaults to null and rejects invalid values with RangeError before calling client', async () => {
    const openBudget = RequestBudget.create({
      contextLength: null,
      replyReserve: Fixture.ReplyReserve,
      charsPerToken: Fixture.CharsPerToken,
    });

    const explicitMock = createScriptedClient([
      { text: Fixture.DirectorRepairedSolo, spendId: Fixture.RepairSpendId },
      { text: Fixture.DirectorRepairedSolo, spendId: Fixture.RepairSpendId },
      { text: Fixture.DirectorRepairedSolo, spendId: Fixture.RepairSpendId },
    ]);

    await FormatRepair.run({
      client: explicitMock.client,
      model: Fixture.Model,
      systemPrompt: Fixture.SystemPrompt,
      originalUserPrompt: Fixture.OriginalUserPrompt,
      invalidOutput: Fixture.InvalidOutputShort,
      repairInstructions: Fixture.RepairInstructions,
      budget: openBudget,
      sampling: Fixture.ForwardingSampling,
      maxTokens: Fixture.ForwardingMaxTokens,
      maxReasoningHeadroom: Fixture.ForwardingMaxReasoningHeadroom,
      stage: SpendStage.Pedant,
      campaignId: Fixture.CampaignId,
    });
    await FormatRepair.run({
      client: explicitMock.client,
      model: Fixture.Model,
      systemPrompt: Fixture.SystemPrompt,
      originalUserPrompt: Fixture.OriginalUserPrompt,
      invalidOutput: Fixture.InvalidOutputShort,
      repairInstructions: Fixture.RepairInstructions,
      budget: openBudget,
      sampling: Fixture.ForwardingSampling,
      maxTokens: Fixture.ForwardingMaxTokens,
      maxReasoningHeadroom: Fixture.Zero,
      stage: SpendStage.Pedant,
      campaignId: Fixture.CampaignId,
    });
    await FormatRepair.run({
      client: explicitMock.client,
      model: Fixture.Model,
      systemPrompt: Fixture.SystemPrompt,
      originalUserPrompt: Fixture.OriginalUserPrompt,
      invalidOutput: Fixture.InvalidOutputShort,
      repairInstructions: Fixture.RepairInstructions,
      budget: openBudget,
      sampling: Fixture.ForwardingSampling,
      maxTokens: Fixture.ForwardingMaxTokens,
      stage: SpendStage.Pedant,
      campaignId: Fixture.CampaignId,
    });

    assert.equal(explicitMock.calls.length, Fixture.Three);
    assert.equal(explicitMock.calls[Fixture.Zero].maxReasoningHeadroom, Fixture.ForwardingMaxReasoningHeadroom);
    assert.equal(explicitMock.calls[Fixture.One].maxReasoningHeadroom, Fixture.Zero);
    assert.equal(explicitMock.calls[Fixture.Two].maxReasoningHeadroom, null);

    const invalidMock = createScriptedClient([]);
    for (const invalidHeadroom of Fixture.InvalidMaxReasoningHeadroomValues) {
      await assert.rejects(
        () => FormatRepair.run({
          client: invalidMock.client,
          model: Fixture.Model,
          systemPrompt: Fixture.SystemPrompt,
          originalUserPrompt: Fixture.OriginalUserPrompt,
          invalidOutput: Fixture.InvalidOutputShort,
          repairInstructions: Fixture.RepairInstructions,
          budget: openBudget,
          sampling: Fixture.ForwardingSampling,
          maxTokens: Fixture.ForwardingMaxTokens,
          maxReasoningHeadroom: invalidHeadroom,
          stage: SpendStage.Pedant,
          campaignId: Fixture.CampaignId,
        }),
        (error) => (
          error instanceof RangeError &&
          error.message === FormatRepair.Settings.Messages.InvalidMaxReasoningHeadroom
        ),
      );
    }
    assert.equal(invalidMock.calls.length, Fixture.Zero);
  });
});

describe('FormatRepair stage non-trigger invariants (truncated & empty)', () => {
  it('never triggers repair on truncated or empty/whitespace replies across Scribe, Pedant, Director, and BrainRound', async () => {
    for (const nonTriggerCase of [
      { text: Fixture.GarbledProse, truncated: true },
      { text: Fixture.EmptyText, truncated: false },
      { text: Fixture.WhitespaceText, truncated: false },
    ]) {
      const world = createWorld();
      try {
        const { store, campaign, player, mara } = world;
        const { assistantTurn, scribeService } = seedPedantBook({ store, campaign, player, mara });

        const pedantMock = createScriptedClient([nonTriggerCase]);
        const pedantService = new PedantService({ store, client: pedantMock.client, scribeService });
        const pedantFindings = await pedantService.checkTurn({ campaignId: campaign.id, turn: assistantTurn });
        assert.deepEqual(pedantFindings, []);
        assert.equal(pedantMock.calls.length, Fixture.One);

        const directorMock = createScriptedClient([nonTriggerCase]);
        const directorResult = await Director.planTurn({
          campaign,
          characters: [player, mara],
          preState: campaign.sceneState,
          turnInput: Fixture.PlayerTurnText,
          mode: TurnMode.Normal,
          encounterRoll: Fixture.IdleEncounterRoll,
          model: Fixture.Model,
          client: directorMock.client,
        });
        assert.equal(directorResult.plan.directorMissed, true);
        assert.equal(directorMock.calls.length, Fixture.One);

        const scribeMock = createScriptedClient([nonTriggerCase]);
        const scribeRunner = new ScribeService({ store, client: scribeMock.client });
        if (nonTriggerCase.truncated) {
          await assert.rejects(
            () => scribeRunner.updateMemory({ campaignId: campaign.id, upToSeq: Fixture.One }),
            Fixture.ScribeCutoffPattern,
          );
        } else {
          await scribeRunner.updateMemory({ campaignId: campaign.id, upToSeq: Fixture.One });
        }
        assert.equal(scribeMock.calls.length, Fixture.One);
        assert.equal(scribeMock.calls[Fixture.Zero].logContext.action, ReplyLogAction.ScribeUpdate);
      } finally {
        world.store.close();
      }

      const brainWorld = createWorld();
      try {
        const { store, campaign, player, mara } = brainWorld;
        commitWitnessedPairs({ store, campaign, player, mara, count: Fixture.FirstRoundTurnCount });
        const brainMock = createScriptedClient([
          { ...nonTriggerCase, costUsd: Fixture.PrimaryCostUsd },
        ], { store });
        const brainService = new BrainRoundService({
          store,
          client: brainMock.client,
          scribeService: new ScribeService({ store }),
          modelCatalog: { contextLength: () => Fixture.ContextLengthLarge },
          modelAvailability: { blockingMessage: () => null },
        });
        await brainService.run({ campaignId: campaign.id });
        assert.equal(brainMock.calls.length, Fixture.One);
      } finally {
        brainWorld.store.close();
      }
    }
  });
});

describe('PedantService format repair', () => {
  it('recognizes explicit no-findings replies without triggering repair and validates parseReply', async () => {
    assert.throws(() => PedantService.parseReply(Fixture.InvalidNumber), TypeError);

    for (const noFindingsText of Fixture.PedantNoFindingsCases) {
      const world = createWorld();
      try {
        const { store, campaign, player, mara } = world;
        const { assistantTurn, scribeService } = seedPedantBook({ store, campaign, player, mara });
        const { client, calls } = createScriptedClient([{ text: noFindingsText }]);
        const pedantService = new PedantService({ store, client, scribeService });
        const findings = await pedantService.checkTurn({ campaignId: campaign.id, turn: assistantTurn });
        assert.deepEqual(findings, []);
        assert.equal(calls.length, Fixture.One);
      } finally {
        world.store.close();
      }
    }
  });

  it('repairs garbled prose and malformed block lines once with PedantRepair and handles double-miss cleanly', async () => {
    for (const badPrimary of [Fixture.GarbledProse, Fixture.GarbledBrokenBlock]) {
      const world = createWorld();
      try {
        const { store, campaign, player, mara } = world;
        const { assistantTurn, scribeService } = seedPedantBook({ store, campaign, player, mara });
        const { client, calls } = createScriptedClient([
          { text: badPrimary },
          { text: Fixture.PedantRepairedContradiction },
        ]);
        const pedantService = new PedantService({ store, client, scribeService });
        const findings = await pedantService.checkTurn({
          campaignId: campaign.id,
          turn: assistantTurn,
          logContext: { runId: Fixture.RunId, action: ReplyLogAction.Play },
        });

        assert.equal(calls.length, Fixture.Two);
        assert.equal(calls[Fixture.Zero].logContext.action, ReplyLogAction.Play);
        assert.equal(calls[Fixture.One].logContext.action, ReplyLogAction.PedantRepair);
        assert.equal(calls[Fixture.One].stage, SpendStage.Pedant);
        assert.equal(findings.length, Fixture.One);
        assert.equal(findings[Fixture.Zero].kind, FindingKind.Contradiction);
        assert.equal(findings[Fixture.Zero].quote, Fixture.FactContradictionQuote);
      } finally {
        world.store.close();
      }
    }

    const doubleMissWorld = createWorld();
    try {
      const { store, campaign, player, mara } = doubleMissWorld;
      const { assistantTurn, scribeService } = seedPedantBook({ store, campaign, player, mara });
      const { client, calls } = createScriptedClient([
        { text: Fixture.GarbledProse },
        { text: Fixture.GarbledBrokenBlock },
      ]);
      const pedantService = new PedantService({ store, client, scribeService });
      const findings = await pedantService.checkTurn({ campaignId: campaign.id, turn: assistantTurn });
      assert.equal(calls.length, Fixture.Two);
      assert.deepEqual(findings, []);
    } finally {
      doubleMissWorld.store.close();
    }
  });

  it('ignores truncated or budget-skipped Pedant repairs and skips repair when partial valid rows already exist', async () => {
    const truncatedRepairWorld = createWorld();
    try {
      const { store, campaign, player, mara } = truncatedRepairWorld;
      const { assistantTurn, scribeService } = seedPedantBook({ store, campaign, player, mara });
      const { client, calls } = createScriptedClient([
        { text: Fixture.GarbledProse },
        { text: Fixture.PedantRepairedContradiction, truncated: true },
      ]);
      const pedantService = new PedantService({ store, client, scribeService });
      const findings = await pedantService.checkTurn({ campaignId: campaign.id, turn: assistantTurn });
      assert.equal(calls.length, Fixture.Two);
      assert.deepEqual(findings, []);
    } finally {
      truncatedRepairWorld.store.close();
    }

    const budgetSkipWorld = createWorld();
    try {
      const { store, campaign, player, mara } = budgetSkipWorld;
      const { assistantTurn, scribeService } = seedPedantBook({ store, campaign, player, mara });
      const probeMock = createScriptedClient([{ text: Fixture.EmptyText }]);
      const probeService = new PedantService({ store, client: probeMock.client, scribeService });
      await probeService.checkTurn({ campaignId: campaign.id, turn: assistantTurn });
      const probeMessages = probeMock.calls[Fixture.Zero].messages;
      const estimator = RequestBudget.create({
        contextLength: null,
        replyReserve: Fixture.ReplyReserve,
        charsPerToken: RequestBudget.charsPerToken({ store, model: Fixture.Model }),
      });
      const primaryTokens = estimator.estimate(probeMessages[Fixture.Zero].content)
        + estimator.estimate(probeMessages[Fixture.One].content);
      const tightContextLength = Fixture.ReplyReserve + primaryTokens + Fixture.ExtraBudgetTokens;

      const { client, calls } = createScriptedClient([{ text: Fixture.GarbledProse }]);
      const tightPedantService = new PedantService({
        store,
        client,
        scribeService,
        modelCatalog: { contextLength: () => tightContextLength },
      });
      const findings = await tightPedantService.checkTurn({ campaignId: campaign.id, turn: assistantTurn });
      assert.equal(calls.length, Fixture.One);
      assert.deepEqual(findings, []);
    } finally {
      budgetSkipWorld.store.close();
    }

    const partialValidWorld = createWorld();
    try {
      const { store, campaign, player, mara } = partialValidWorld;
      const { assistantTurn, scribeService } = seedPedantBook({ store, campaign, player, mara });
      const { client, calls } = createScriptedClient([
        { text: Fixture.PedantPartialValidAndInvalid },
      ]);
      const pedantService = new PedantService({ store, client, scribeService });
      const findings = await pedantService.checkTurn({ campaignId: campaign.id, turn: assistantTurn });
      assert.equal(calls.length, Fixture.One);
      assert.equal(findings.length, Fixture.One);
      assert.equal(findings[Fixture.Zero].kind, FindingKind.Contradiction);
      assert.equal(findings[Fixture.Zero].quote, Fixture.FactContradictionQuote);
    } finally {
      partialValidWorld.store.close();
    }
  });
});

describe('Director format repair (Ensemble & Solo)', () => {
  it('repairs garbled Ensemble and Solo replies once, records both spendIds, and parses repaired tags', async () => {
    const ensembleWorld = createWorld({ campaignType: CampaignType.Ensemble });
    try {
      const { campaign, player, mara } = ensembleWorld;
      const { client, calls } = createScriptedClient([
        { text: Fixture.GarbledDirectorReply, spendId: Fixture.PrimarySpendId },
        { text: Fixture.DirectorRepairedEnsemble, spendId: Fixture.RepairSpendId },
      ]);

      const result = await Director.planTurn({
        campaign,
        characters: [player, mara],
        preState: campaign.sceneState,
        turnInput: Fixture.PlayerTurnText,
        mode: TurnMode.Normal,
        encounterRoll: Fixture.IdleEncounterRoll,
        model: Fixture.Model,
        client,
        replyReserve: Fixture.ReplyReserve,
        logContext: { runId: Fixture.RunId, action: ReplyLogAction.Play },
      });

      assert.equal(calls.length, Fixture.Two);
      assert.equal(calls[Fixture.One].logContext.action, ReplyLogAction.DirectorRepair);
      assert.equal(calls[Fixture.One].stage, SpendStage.Director);
      assert.equal(
        calls[Fixture.One].messages[Fixture.One].content.startsWith(Director.Settings.EnsembleRepairLines[Fixture.Zero]),
        true,
      );
      assert.deepEqual(result.spendIds, [Fixture.PrimarySpendId, Fixture.RepairSpendId]);
      assert.equal(result.plan.directorMissed, false);
      assert.equal(result.plan.narratorDirective, Fixture.DirectorExpectedNarratorEnsemble);
      assert.equal(result.plan.responders.length, Fixture.One);
      assert.equal(result.plan.responders[Fixture.Zero].slug, Fixture.MaraSlug);
      assert.equal(result.plan.responders[Fixture.Zero].beatGoal, Fixture.DirectorExpectedBeatGoal);
    } finally {
      ensembleWorld.store.close();
    }

    const soloWorld = createWorld({ campaignType: CampaignType.Solo });
    try {
      const { campaign, player } = soloWorld;
      const { client, calls } = createScriptedClient([
        { text: Fixture.GarbledDirectorReply, spendId: Fixture.PrimarySpendId },
        { text: Fixture.DirectorRepairedSolo, spendId: Fixture.RepairSpendId },
      ]);

      const result = await Director.planTurn({
        campaign,
        characters: [player],
        preState: campaign.sceneState,
        turnInput: Fixture.PlayerTurnText,
        mode: TurnMode.Normal,
        encounterRoll: Fixture.IdleSoloEncounterRoll,
        model: Fixture.Model,
        client,
        logContext: { runId: Fixture.RunId, action: ReplyLogAction.Play },
      });

      assert.equal(calls.length, Fixture.Two);
      assert.equal(calls[Fixture.One].logContext.action, ReplyLogAction.DirectorRepair);
      assert.equal(
        calls[Fixture.One].messages[Fixture.One].content.startsWith(Director.Settings.SoloRepairLines[Fixture.Zero]),
        true,
      );
      assert.deepEqual(result.spendIds, [Fixture.PrimarySpendId, Fixture.RepairSpendId]);
      assert.equal(result.plan.directorMissed, false);
      assert.equal(result.plan.narratorDirective, Fixture.DirectorExpectedNarratorSolo);
    } finally {
      soloWorld.store.close();
    }
  });

  it('falls back safely on double-miss and skips repair gracefully on budget overflow', async () => {
    const doubleMissWorld = createWorld({ campaignType: CampaignType.Ensemble });
    try {
      const { campaign, player, mara } = doubleMissWorld;
      const { client, calls } = createScriptedClient([
        { text: Fixture.GarbledDirectorReply, spendId: Fixture.PrimarySpendId },
        { text: Fixture.GarbledProse, spendId: Fixture.RepairSpendId },
      ]);

      const result = await Director.planTurn({
        campaign,
        characters: [player, mara],
        preState: campaign.sceneState,
        turnInput: Fixture.PlayerTurnText,
        mode: TurnMode.Normal,
        encounterRoll: Fixture.IdleEncounterRoll,
        model: Fixture.Model,
        client,
      });

      assert.equal(calls.length, Fixture.Two);
      assert.deepEqual(result.spendIds, [Fixture.PrimarySpendId, Fixture.RepairSpendId]);
      assert.equal(result.plan.directorMissed, true);
      assert.equal(result.plan.responders.length, Fixture.One);
      assert.equal(result.plan.responders[Fixture.Zero].slug, Fixture.MaraSlug);
    } finally {
      doubleMissWorld.store.close();
    }

    const overflowWorld = createWorld({ campaignType: CampaignType.Solo });
    try {
      const { campaign, player } = overflowWorld;
      const probeMock = createScriptedClient([{ text: Fixture.EmptyText }]);
      await Director.planTurn({
        campaign,
        characters: [player],
        preState: campaign.sceneState,
        turnInput: Fixture.PlayerTurnText,
        mode: TurnMode.Normal,
        encounterRoll: Fixture.IdleSoloEncounterRoll,
        model: Fixture.Model,
        client: probeMock.client,
      });
      const probeMessages = probeMock.calls[Fixture.Zero].messages;
      const estimator = RequestBudget.create({
        contextLength: null,
        replyReserve: Fixture.ReplyReserve,
        charsPerToken: Fixture.CharsPerToken,
      });
      const primaryTokens = estimator.estimate(probeMessages[Fixture.Zero].content)
        + estimator.estimate(probeMessages[Fixture.One].content);
      const tightBudget = RequestBudget.create({
        contextLength: Fixture.ReplyReserve + primaryTokens + Fixture.ExtraBudgetTokens,
        replyReserve: Fixture.ReplyReserve,
        charsPerToken: Fixture.CharsPerToken,
      });

      const { client, calls } = createScriptedClient([
        { text: Fixture.GarbledDirectorReply, spendId: Fixture.PrimarySpendId },
      ]);
      const overflowResult = await Director.planTurn({
        campaign,
        characters: [player],
        preState: campaign.sceneState,
        turnInput: Fixture.PlayerTurnText,
        mode: TurnMode.Normal,
        encounterRoll: Fixture.IdleSoloEncounterRoll,
        model: Fixture.Model,
        client,
        budget: tightBudget,
      });

      assert.equal(calls.length, Fixture.One);
      assert.deepEqual(overflowResult.spendIds, [Fixture.PrimarySpendId]);
      assert.equal(overflowResult.plan.directorMissed, true);
    } finally {
      overflowWorld.store.close();
    }
  });

  it('rejects a truncated Ensemble Director repair reply, keeps directorMissed true with safe fallback, and records both spendIds', async () => {
    const world = createWorld({ campaignType: CampaignType.Ensemble });
    try {
      const { campaign, player, mara } = world;
      const { client, calls } = createScriptedClient([
        { text: Fixture.GarbledDirectorReply, spendId: Fixture.PrimarySpendId },
        { text: Fixture.DirectorTruncatedRepairEnsemble, truncated: true, spendId: Fixture.RepairSpendId },
      ]);

      const result = await Director.planTurn({
        campaign,
        characters: [player, mara],
        preState: campaign.sceneState,
        turnInput: Fixture.PlayerTurnText,
        mode: TurnMode.Normal,
        encounterRoll: Fixture.IdleEncounterRoll,
        model: Fixture.Model,
        client,
      });

      assert.equal(calls.length, Fixture.Two);
      assert.deepEqual(result.spendIds, [Fixture.PrimarySpendId, Fixture.RepairSpendId]);
      assert.equal(result.plan.directorMissed, true);
      assert.equal(result.plan.pacing, Director.Settings.Pacing.FocusedOne);
      assert.equal(result.plan.responders.length, Fixture.One);
      assert.equal(result.plan.responders[Fixture.Zero].slug, Fixture.MaraSlug);
      assert.equal(result.plan.responders[Fixture.Zero].beatGoal, Fixture.EmptyText);
    } finally {
      world.store.close();
    }
  });
});

describe('BrainRoundService format repair', () => {
  it('repairs garbled output into proposals or <none/>, includes DraftRepairLines on draft cards, and sums repairSpendId into costUsd', async () => {
    const addWorld = createWorld({ campaignType: CampaignType.Ensemble, draftMara: false });
    try {
      const { store, campaign, player, mara } = addWorld;
      commitWitnessedPairs({ store, campaign, player, mara, count: Fixture.FirstRoundTurnCount });
      const { client, calls } = createScriptedClient(
        [
          { text: Fixture.GarbledBrainReply, costUsd: Fixture.PrimaryCostUsd },
          { text: Fixture.BrainRepairedAdd, costUsd: Fixture.RepairCostUsd },
        ],
        { store },
      );
      const service = new BrainRoundService({
        store,
        client,
        scribeService: new ScribeService({ store }),
        modelCatalog: { contextLength: () => Fixture.ContextLengthLarge },
        modelAvailability: { blockingMessage: () => null },
      });

      const summary = await service.run({ campaignId: campaign.id });
      assert.equal(calls.length, Fixture.Two);
      assert.equal(calls[Fixture.One].logContext.action, ReplyLogAction.BrainRoundRepair);
      assert.equal(calls[Fixture.One].stage, SpendStage.Mind);
      assert.equal(
        calls[Fixture.One].messages[Fixture.One].content.includes(Fixture.FieldTagSnippet),
        false,
      );
      assert.equal(summary.pending, Fixture.One);

      const lastRound = store.getLastBrainRound(campaign.id);
      assert.equal(lastRound.costUsd, Fixture.PrimaryCostUsd + Fixture.RepairCostUsd);
      const proposals = store.listPendingBrainProposals(campaign.id).items;
      assert.equal(proposals.length, Fixture.One);
      assert.equal(proposals[Fixture.Zero].kind, EntryKind.Want);
    } finally {
      addWorld.store.close();
    }

    const draftWorld = createWorld({ campaignType: CampaignType.Ensemble, draftMara: true });
    try {
      const { store, campaign, player, mara } = draftWorld;
      commitWitnessedPairs({ store, campaign, player, mara, count: Fixture.FirstRoundTurnCount });
      const { client, calls } = createScriptedClient(
        [
          { text: Fixture.GarbledBrainReply, costUsd: Fixture.PrimaryCostUsd },
          { text: Fixture.BrainRepairedDraftField, costUsd: Fixture.RepairCostUsd },
        ],
        { store },
      );
      const service = new BrainRoundService({
        store,
        client,
        scribeService: new ScribeService({ store }),
        modelCatalog: { contextLength: () => Fixture.ContextLengthLarge },
        modelAvailability: { blockingMessage: () => null },
      });

      const summary = await service.run({ campaignId: campaign.id });
      assert.equal(calls.length, Fixture.Two);
      assert.equal(
        calls[Fixture.One].messages[Fixture.One].content.includes(Fixture.FieldTagSnippet),
        true,
      );
      assert.equal(summary.pending, Fixture.One);
    } finally {
      draftWorld.store.close();
    }

    const noneWorld = createWorld({ campaignType: CampaignType.Ensemble, draftMara: false });
    try {
      const { store, campaign, player, mara } = noneWorld;
      commitWitnessedPairs({ store, campaign, player, mara, count: Fixture.FirstRoundTurnCount });
      const { client, calls } = createScriptedClient(
        [
          { text: Fixture.GarbledBrainReply, costUsd: Fixture.PrimaryCostUsd },
          { text: Fixture.BrainRepairedNone, costUsd: Fixture.RepairCostUsd },
        ],
        { store },
      );
      const service = new BrainRoundService({
        store,
        client,
        scribeService: new ScribeService({ store }),
        modelCatalog: { contextLength: () => Fixture.ContextLengthLarge },
        modelAvailability: { blockingMessage: () => null },
      });

      const summary = await service.run({ campaignId: campaign.id });
      assert.equal(calls.length, Fixture.Two);
      assert.equal(summary.pending, Fixture.Zero);
      assert.equal(store.getLastBrainRound(campaign.id).costUsd, Fixture.PrimaryCostUsd + Fixture.RepairCostUsd);
      assert.equal(store.getBrainReadSeq(mara.id) > Fixture.Zero, true);
    } finally {
      noneWorld.store.close();
    }
  });

  it('fails only the double-missed character row while persisting both spendId and repairSpendId in costUsd', async () => {
    const world = createWorld({ campaignType: CampaignType.Ensemble, includeSecondCast: true });
    try {
      const { store, campaign, player, mara, viola } = world;
      commitWitnessedPairs({ store, campaign, player, mara, viola, count: Fixture.FirstRoundTurnCount });
      const { client, calls } = createScriptedClient(
        [
          { text: Fixture.GarbledBrainReply, costUsd: Fixture.PrimaryCostUsd },
          { text: Fixture.GarbledProse, costUsd: Fixture.RepairCostUsd },
          { text: Fixture.BrainRepairedNone, costUsd: Fixture.SecondCharCostUsd },
        ],
        { store },
      );
      const service = new BrainRoundService({
        store,
        client,
        scribeService: new ScribeService({ store }),
        modelCatalog: { contextLength: () => Fixture.ContextLengthLarge },
        modelAvailability: { blockingMessage: () => null },
      });

      const events = [];
      const result = await service.run({
        campaignId: campaign.id,
        emit: (eventName, payload) => {
          events.push({ eventName, payload });
        },
      });
      assert.equal(calls.length, Fixture.Three);
      assert.equal(result.pending, Fixture.Zero);
      assert.equal(store.getBrainReadSeq(mara.id), Fixture.Zero);
      assert.equal(store.getBrainReadSeq(viola.id) > Fixture.Zero, true);

      const maraFailed = events.find(
        (event) => event.eventName === BrainRoundEvent.CharacterFailed && event.payload.characterId === mara.id,
      );
      const violaDone = events.find(
        (event) => event.eventName === BrainRoundEvent.CharacterDone && event.payload.characterId === viola.id,
      );
      assert.notEqual(maraFailed, undefined);
      assert.equal(maraFailed.payload.message, BrainRoundService.Settings.Messages.nothingUsable(mara.name));
      assert.notEqual(violaDone, undefined);

      const lastRound = store.getLastBrainRound(campaign.id);
      const expectedCost = Fixture.PrimaryCostUsd + Fixture.RepairCostUsd + Fixture.SecondCharCostUsd;
      assert.equal(Math.abs(lastRound.costUsd - expectedCost) < Fixture.CostEpsilon, true);
    } finally {
      world.store.close();
    }
  });

  it('propagates truncated true on BrainRound repair and persists both spendIds when turns change mid-repair', async () => {
    const truncatedWorld = createWorld({ campaignType: CampaignType.Ensemble });
    try {
      const { store, campaign, player, mara } = truncatedWorld;
      commitWitnessedPairs({ store, campaign, player, mara, count: Fixture.FirstRoundTurnCount });
      const { client, calls } = createScriptedClient(
        [
          { text: Fixture.GarbledBrainReply, costUsd: Fixture.PrimaryCostUsd },
          { text: Fixture.BrainRepairedAdd, truncated: true, costUsd: Fixture.RepairCostUsd },
        ],
        { store },
      );
      const service = new BrainRoundService({
        store,
        client,
        scribeService: new ScribeService({ store }),
        modelCatalog: { contextLength: () => Fixture.ContextLengthLarge },
        modelAvailability: { blockingMessage: () => null },
      });

      const events = [];
      await service.run({
        campaignId: campaign.id,
        emit: (eventName, payload) => {
          events.push({ eventName, payload });
        },
      });
      assert.equal(calls.length, Fixture.Two);
      const doneEvent = events.find(
        (event) => event.eventName === BrainRoundEvent.CharacterDone && event.payload.characterId === mara.id,
      );
      assert.notEqual(doneEvent, undefined);
      assert.equal(doneEvent.payload.truncated, true);
      const expectedCost = Fixture.PrimaryCostUsd + Fixture.RepairCostUsd;
      assert.equal(Math.abs(store.getLastBrainRound(campaign.id).costUsd - expectedCost) < Fixture.CostEpsilon, true);
    } finally {
      truncatedWorld.store.close();
    }

    const interruptedWorld = createWorld({ campaignType: CampaignType.Ensemble });
    try {
      const { store, campaign, player, mara } = interruptedWorld;
      commitWitnessedPairs({ store, campaign, player, mara, count: Fixture.FirstRoundTurnCount });
      const { client, calls } = createScriptedClient(
        [
          { text: Fixture.GarbledBrainReply, costUsd: Fixture.PrimaryCostUsd },
          {
            text: Fixture.BrainRepairedAdd,
            costUsd: Fixture.RepairCostUsd,
            onCall: () => {
              store.reportChangedTurns(campaign.id, {
                turns: [{ seq: Fixture.One, witnessIds: [player.id, mara.id] }],
                removed: false,
              });
            },
          },
        ],
        { store },
      );
      const service = new BrainRoundService({
        store,
        client,
        scribeService: new ScribeService({ store }),
        modelCatalog: { contextLength: () => Fixture.ContextLengthLarge },
        modelAvailability: { blockingMessage: () => null },
      });

      const events = [];
      const summary = await service.run({
        campaignId: campaign.id,
        emit: (eventName, payload) => {
          events.push({ eventName, payload });
        },
      });
      assert.equal(calls.length, Fixture.Two);
      assert.equal(summary.pending, Fixture.Zero);
      const failedEvent = events.find(
        (event) => event.eventName === BrainRoundEvent.CharacterFailed && event.payload.characterId === mara.id,
      );
      assert.notEqual(failedEvent, undefined);
      const expectedCost = Fixture.PrimaryCostUsd + Fixture.RepairCostUsd;
      assert.equal(Math.abs(store.getLastBrainRound(campaign.id).costUsd - expectedCost) < Fixture.CostEpsilon, true);
    } finally {
      interruptedWorld.store.close();
    }
  });
});

const FORMAT_REPAIR_CACHE_SUITE = Object.freeze({
  Zero: 0,
  One: 1,
  Two: 2,
  Breakpoint: 6,
  InvalidString: 'true',
  InvalidFloat: 2.5,
  NegativeBreakpoint: -1,
  UnknownOptionKey: 'unknownCacheFlag',
  MisspelledCacheableKey: 'systemCacheab1e',
  SymbolOptionLabel: 'unknownSymbol',
  SurrogatePrompt: '\uD83D\uDE00 static',
  RepairedReply: '<scene changed="no">Harbor Hall | day 1 | Morning | public</scene>',
  TestTitleForwarding: 'forwards systemCacheable and systemCacheBreakpoint to client.complete messages[0] and omits them by default',
  TestTitleValidation: 'rejects unknown option keys, symbol keys, and invalid or conflicting system cache options',
});

describe('FormatRepair prompt caching option forwarding and validation', () => {
  it(FORMAT_REPAIR_CACHE_SUITE.TestTitleForwarding, async () => {
    const suite = FORMAT_REPAIR_CACHE_SUITE;
    const budget = RequestBudget.create({
      contextLength: Fixture.ContextLengthLarge,
      replyReserve: Fixture.ReplyReserve,
      charsPerToken: Fixture.CharsPerToken,
    });
    const { client, calls } = createScriptedClient([
      { text: suite.RepairedReply },
      { text: suite.RepairedReply },
      { text: suite.RepairedReply },
    ]);
    const baseOptions = {
      client,
      model: Fixture.Model,
      systemPrompt: Fixture.SystemPrompt,
      originalUserPrompt: Fixture.OriginalUserPrompt,
      invalidOutput: Fixture.InvalidOutputShort,
      repairInstructions: Fixture.RepairInstructions,
      budget,
      sampling: Fixture.Sampling,
      stage: SpendStage.Director,
      campaignId: Fixture.CampaignId,
    };

    await FormatRepair.run(baseOptions);
    await FormatRepair.run({ ...baseOptions, systemCacheable: true });
    await FormatRepair.run({ ...baseOptions, systemCacheBreakpoint: suite.Breakpoint });

    assert.deepEqual(calls[suite.Zero].messages[suite.Zero], {
      role: FormatRepair.Settings.RoleSystem,
      content: Fixture.SystemPrompt,
    });
    assert.deepEqual(calls[suite.One].messages[suite.Zero], {
      role: FormatRepair.Settings.RoleSystem,
      content: Fixture.SystemPrompt,
      cacheable: true,
    });
    assert.deepEqual(calls[suite.Two].messages[suite.Zero], {
      role: FormatRepair.Settings.RoleSystem,
      content: Fixture.SystemPrompt,
      cacheBreakpoint: suite.Breakpoint,
    });
  });

  it(FORMAT_REPAIR_CACHE_SUITE.TestTitleValidation, async () => {
    const suite = FORMAT_REPAIR_CACHE_SUITE;
    const budget = RequestBudget.create({
      contextLength: Fixture.ContextLengthLarge,
      replyReserve: Fixture.ReplyReserve,
      charsPerToken: Fixture.CharsPerToken,
    });
    const { client, calls } = createScriptedClient([{ text: suite.RepairedReply }]);
    const baseOptions = {
      client,
      model: Fixture.Model,
      systemPrompt: Fixture.SystemPrompt,
      originalUserPrompt: Fixture.OriginalUserPrompt,
      invalidOutput: Fixture.InvalidOutputShort,
      repairInstructions: Fixture.RepairInstructions,
      budget,
      sampling: Fixture.Sampling,
      stage: SpendStage.Director,
      campaignId: Fixture.CampaignId,
    };
    const unknownSymbol = Symbol(suite.SymbolOptionLabel);
    const inheritedOptions = Object.create({
      ...baseOptions,
      [suite.MisspelledCacheableKey]: true,
    });

    const invalidCases = [
      { options: new Date(), errorClass: TypeError },
      { options: inheritedOptions, errorClass: TypeError },
      { options: { ...baseOptions, [suite.UnknownOptionKey]: true }, errorClass: TypeError },
      { options: { ...baseOptions, [unknownSymbol]: true }, errorClass: TypeError },
      { options: { ...baseOptions, systemCacheable: suite.InvalidString }, errorClass: TypeError },
      { options: { ...baseOptions, systemCacheBreakpoint: suite.InvalidString }, errorClass: TypeError },
      { options: { ...baseOptions, systemCacheBreakpoint: suite.InvalidFloat }, errorClass: TypeError },
      { options: { ...baseOptions, systemCacheBreakpoint: suite.Zero }, errorClass: RangeError },
      { options: { ...baseOptions, systemCacheBreakpoint: suite.NegativeBreakpoint }, errorClass: RangeError },
      {
        options: { ...baseOptions, systemCacheBreakpoint: Fixture.SystemPrompt.length + suite.One },
        errorClass: RangeError,
      },
      {
        options: { ...baseOptions, systemPrompt: suite.SurrogatePrompt, systemCacheBreakpoint: suite.One },
        errorClass: RangeError,
      },
      {
        options: { ...baseOptions, systemCacheable: true, systemCacheBreakpoint: suite.Breakpoint },
        errorClass: RangeError,
      },
    ];
    for (const invalidCase of invalidCases) {
      await assert.rejects(() => FormatRepair.run(invalidCase.options), invalidCase.errorClass);
    }

    await FormatRepair.run({
      ...baseOptions,
      systemPrompt: suite.SurrogatePrompt,
      systemCacheBreakpoint: suite.Two,
    });
    assert.deepEqual(calls[suite.Zero].messages[suite.Zero], {
      role: FormatRepair.Settings.RoleSystem,
      content: suite.SurrogatePrompt,
      cacheBreakpoint: suite.Two,
    });
  });
});
