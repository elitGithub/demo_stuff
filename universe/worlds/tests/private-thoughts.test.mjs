import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { BrainRoundService } from '../src/brain/BrainRoundService.mjs';
import { CharacterBrain } from '../src/engine/CharacterBrain.mjs';
import { Director } from '../src/engine/Director.mjs';
import { Narrator } from '../src/engine/Narrator.mjs';
import { PrivateThoughts } from '../src/engine/PrivateThoughts.mjs';
import { SceneGate } from '../src/engine/SceneGate.mjs';
import { TurnEngine } from '../src/engine/TurnEngine.mjs';
import { OpenRouterClient } from '../src/openrouter/OpenRouterClient.mjs';
import { MuseService } from '../src/scribe/MuseService.mjs';
import { PedantService } from '../src/scribe/PedantService.mjs';
import { ScribeIntakeAdapter } from '../src/scribe/ScribeIntakeAdapter.mjs';
import { ScribeService } from '../src/scribe/ScribeService.mjs';
import { CampaignType } from '../src/store/enums/CampaignType.mjs';
import { CharacterTier } from '../src/store/enums/CharacterTier.mjs';
import { SceneType } from '../src/store/enums/SceneType.mjs';
import { SpeakerType } from '../src/store/enums/SpeakerType.mjs';
import { TurnMode } from '../src/store/enums/TurnMode.mjs';
import { TurnRole } from '../src/store/enums/TurnRole.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';

const Fixture = Object.freeze({
  MemoryDb: ':memory:',
  EmptyText: '',
  LineSeparator: '\n',
  Zero: 0,
  One: 1,
  Two: 2,
  Four: 4,
  BrainRoundTurns: 10,
  HugeContext: 128000,
  FakeApiKey: 'sk-test-private-thoughts',
  ContentTypeHeader: 'content-type',
  ContentTypeJson: 'application/json',
  ContentTypeSse: 'text/event-stream',
  FinishStop: 'stop',
  DoneFrame: 'data: [DONE]\n\n',
  StreamEntryType: 'stream',
  PromptTokens: 120,
  CompletionTokens: 45,
  CostUsd: 0.001,
  HttpOk: 200,
  InvalidStrings: Object.freeze([null, undefined, 42, Object.freeze({}), Object.freeze([])]),
  InvalidBeats: Object.freeze([null, undefined, 'string-beat', Object.freeze([]), Object.freeze({ text: 123 })]),
  InvalidTurnRole: 'moderator',
  InlineInput: '*I stare at her.* Where am I? ((The last thing I recall is stepping through a door at my work.))',
  InlineExpected: '*I stare at her.* Where am I?',
  MultipleInput: 'Hello ((first)) there ((second)) friend.',
  MultipleExpected: 'Hello there friend.',
  MultilineInput: 'Line one.\n((line two\nline three))\nLine four.',
  MultilineExpected: 'Line one.\n\nLine four.',
  MultilineInlineInput: 'Line one. ((multi\nline)) end.',
  MultilineInlineExpected: 'Line one. end.',
  NestedSingleParenInput: '((door (at work)))',
  NestedSingleParenInsideInput: '((door (at work) today))',
  TripleParenInput: '(((foo)))',
  NestedDoubleInput: '((outer ((inner)) outer))',
  NestedDoubleSurroundingInput: 'After ((outer ((inner)) outer)) done.',
  NestedDoubleSurroundingExpected: 'After done.',
  UnclosedTripleInput: '(((foo))',
  UnclosedTripleExpected: '(',
  UnclosedDoubleInput: '((unclosed ((closed))',
  UnclosedDoubleExpected: '((unclosed',
  EmptyParenInput: '(())',
  BlankParenInput: '((   ))',
  BlankBeforeRealInput: '((   )) ((real))',
  SingleParenInput: 'She whispered (aside) and nodded.',
  SingleParenShortInput: '(single)',
  UnmatchedMiddleCloseInput: '((foo) bar))',
  UnmatchedEmoticonCloseInput: '((:) secret))',
  UnmatchedListItemCloseInput: '((1) secret))',
  UnmatchedNestedThoughtInput: '((foo) ((bar)) baz))',
  UnmatchedInnerPairCloseInput: '((a) (b)))',
  UnclosedInnerSingleInput: '((foo (bar))',
  TripleOpenAdjacentGroupsInput: '(((a)) ((b)))',
  TripleOpenAdjacentGroupsExpected: '( )',
  StressOpenParen: '(',
  StressDoubleOpenParen: '((',
  StressRepeatCount: 50000,
  StressDoubleRepeatCount: 25000,
  MaxLinearScanMs: 200,
  MaxFastLinearScanMs: 50,
  ActionEmbeddedInput: '*I nod ((she is lying)) slowly*',
  ActionEmbeddedExpected: '*I nod slowly*',
  ThoughtOnlyInput: '((I wonder if she is lying.))',
  HeaderWithThoughtInput: '*[09:15, Morning]*\n((I need to leave.))',
  HeaderWithThoughtExpected: '*[09:15, Morning]*\n*(remains silent)*',
  NarratorBeatText: '@: Rain begins to fall. ((narrator note))',
  NarratorBeatExpected: '@: Rain begins to fall.',
  CharacterBeatText: 'Elara glances up. ((character note))',
  AssistantBeatText: 'She smiles. ((aside))',
  ModelDirector: 'openai/gpt-4.1-mini',
  ModelComposer: 'openai/gpt-4.1',
  ModelMain: 'openai/gpt-4.1',
  ModelRecurring: 'openai/gpt-4.1-mini',
  ModelScribe: 'openai/gpt-4.1-mini',
  ModelBrainRound: 'openai/gpt-4.1',
  SoloTitle: 'Eldoria Solo',
  EnsembleTitle: 'Eldoria Ensemble',
  CampaignPremise: 'A rain-soaked clearing outside Eldoria.',
  CampaignStyleNotes: 'Grounded literary tone.',
  LocationClearing: 'Forest Clearing',
  TimeMorning: 'Morning',
  PlayerSlug: 'frost',
  PlayerName: 'Frost',
  ElaraSlug: 'elara',
  ElaraName: 'Elara',
  ElaraSubjectId: 'sub-elara',
  PlayerSubjectId: 'sub-frost',
  GlossaryTerm: 'SecretGuild',
  GlossaryDefinition: 'An underground cabal operating beneath Eldoria.',
  SecretWordKeycard: 'keycard',
  SecretWordStairwell: 'stairwell',
  SecretWordDoor: 'door',
  SecretWordWork: 'work',
  SecretWordGuild: 'SecretGuild',
  SecretWordVault: 'SecretVault',
  SecretWordMidnight: 'midnight',
  CutawayThoughtMessage: '((I remember hiding my keycard inside SecretVault at midnight.))',
  SoloPlayerMessage: '*I stare at her.* Where am I? ((The last thing I recall is gripping my keycard in the stairwell of SecretGuild at midnight.))',
  EnsemblePlayerMessage: '*I stare at her.* Where am I? ((The last thing I recall is gripping my keycard in the stairwell of SecretGuild.))',
  FollowUpMessage: '*I check my pockets.* Anything else here?',
  StageDirectorHeader: 'You are the Turn Director',
  StageSoloNarratorHeader: 'You are the Game Master',
  StageEnsembleNarratorHeader: 'You are the Narrator',
  StageBrainHeader: 'You write only',
  StagePedantHeader: 'CONTRADICTIONS',
  StageMuseHeader: 'LINE:',
  StageBrainSummaryHeader: 'SUMMARY',
  StageBrainRoundHeader: '<proposals>',
  SoloDirectorPlanWithMidnight: [
    '<scene changed="no">Forest Clearing | day 1 | Midnight | public</scene>',
    '<duration>short</duration>',
    '<time cause="player">Player mentioned midnight</time>',
    '<situation>Elara watches Frost in the clearing.</situation>',
    '<input>player</input>',
    '<encounter accepted="no"></encounter>',
    '<pacing>narrator_only</pacing>',
    '<narrator>Elara studies Frost carefully and asks how he arrived.</narrator>',
    '<style>tension</style>',
  ].join('\n'),
  SoloDirectorPlanSteady: [
    '<scene changed="no">Forest Clearing | day 1 | Morning | public</scene>',
    '<duration>moment</duration>',
    '<situation>Mist clings to the pines around Frost.</situation>',
    '<input>player</input>',
    '<encounter accepted="no"></encounter>',
    '<pacing>narrator_only</pacing>',
    '<narrator>Elara waits for Frost to gather his bearings.</narrator>',
    '<style>tension</style>',
  ].join('\n'),
  SoloNarrationReply: 'Elara watches Frost shivering beside the wet pines. "Are you hurt?" she asks quietly.',
  EnsembleDirectorPlan: [
    '<scene changed="no">Forest Clearing | day 1 | Morning | public</scene>',
    '<duration>short</duration>',
    '<situation>Elara stands opposite Frost in the wet clearing.</situation>',
    '<input>player</input>',
    '<encounter accepted="no"></encounter>',
    '<pacing>focused_one</pacing>',
    '<narrator>Cold rain patters through the pines.</narrator>',
    '<direction to="elara" reacting="player">Press Frost on how he reached the clearing.</direction>',
    '<style>tension</style>',
  ].join('\n'),
  EnsembleCutawayDirectorPlan: [
    '<scene changed="no">Forest Clearing | day 1 | Morning | public</scene>',
    '<duration>short</duration>',
    '<situation>Elara waits alone in the wet clearing.</situation>',
    '<input>narrator</input>',
    '<npc_leave handle="frost"/>',
    '<offscreen to="frost">Away in the cabin.</offscreen>',
    '<encounter accepted="no"></encounter>',
    '<pacing>focused_one</pacing>',
    '<narrator>Cold rain patters through the pines.</narrator>',
    '<direction to="elara" reacting="player">React to the quiet clearing.</direction>',
    '<style>tension</style>',
  ].join('\n'),
  EnsembleNarrationReply: 'Cold rain patters through the pine needles as shadows lengthen across the clearing.',
  EnsembleBrainReply: '<thoughts>Keep him talking.</thoughts>\n<reply>"You look half-frozen," Elara says, stepping closer.</reply>\n<next>none</next>',
  PedantNoneReply: 'CONTRADICTIONS:\nNONE\n\nLEAKS:\nNONE\n\nMISSPELLINGS:\nNONE',
  ScribeEmptyReply: 'SCENE 1\nTIME: Morning\nLOCATION: Forest Clearing\nSUMMARY: Frost and Elara met in the clearing.\nFACTS:\nNONE\nTHREADS:\nNONE',
  MuseSampleReply: 'LINE: @: Distant thunder rolls over the ridge.',
  BrainSummaryReply: 'SUMMARY:\n- Frost arrived in the clearing.',
  BrainRoundNoneReply: '<proposals>\nNONE\n</proposals>',
  FingerprintTurnId: 'turn-fp-1',
  FingerprintTurnOne: '*I stare at her.* ((The last thing I recall is a door at work.))',
  FingerprintTurnTwo: '*I stare at her.* ((Different hidden memory about a boat.))',
  EpistemicHeadingFragment: 'Information boundary',
  AsteriskRuleFragment: '*asterisks*',
  TranscriptCanonFragment: 'shared world narration, routines, and visible actions in the transcript as canon',
  NoMindReadingFragment: 'NEVER hear or read unspoken inner thoughts',
  CharacterNoMindReadingFragment: 'NEVER hears or reads unspoken inner thoughts',
});

/**
 * @param {string} text
 * @returns {ReadableStream<Uint8Array>}
 */
function buildSseStream(text) {
  const encoder = new TextEncoder();
  const frames = [
    `data: ${JSON.stringify({ choices: [{ delta: { content: text } }] })}\n\n`,
    `data: ${JSON.stringify({
      choices: [{ delta: {}, finish_reason: Fixture.FinishStop }],
      usage: {
        prompt_tokens: Fixture.PromptTokens,
        completion_tokens: Fixture.CompletionTokens,
        cost: Fixture.CostUsd,
      },
    })}\n\n`,
    Fixture.DoneFrame,
  ];
  return new ReadableStream({
    /**
     * @param {ReadableStreamDefaultController<Uint8Array>} controller
     * @returns {void}
     */
    start(controller) {
      for (const frame of frames) {
        controller.enqueue(encoder.encode(frame));
      }
      controller.close();
    },
  });
}

/**
 * @param {((payload: object) => {type?: string, text: string}) | ReadonlyArray<{type?: string, text: string}>} handlerOrQueue
 * @param {SqliteStore | null} [store]
 * @returns {{client: OpenRouterClient, calls: Array<{payload: object}>}}
 * @throws {Error}
 */
function createScriptedClient(handlerOrQueue, store = null) {
  const queue = Array.isArray(handlerOrQueue) ? [...handlerOrQueue] : null;
  const calls = [];
  const client = new OpenRouterClient({
    /**
     * @returns {string}
     */
    apiKeyProvider: () => Fixture.FakeApiKey,
    retryOptions: {
      delaysMs: [Fixture.Zero],
      /**
       * @returns {Promise<void>}
       */
      wait: async () => {},
    },
    onSpend: store === null
      ? null
      /**
       * @param {object} spendDto
       * @returns {void}
       */
      : (spendDto) => store.recordSpend(spendDto),
    /**
     * @param {string} url
     * @param {{body: string}} init
     * @returns {Promise<Response>}
     * @throws {Error}
     */
    fetchImpl: async (url, init) => {
      const wirePayload = JSON.parse(init.body);
      const payload = Array.isArray(wirePayload.messages)
        ? {
            ...wirePayload,
            messages: wirePayload.messages.map((messageEntry) => ({
              ...messageEntry,
              content: OpenRouterClient.flattenMessageContent(messageEntry.content),
            })),
          }
        : wirePayload;
      calls.push({ payload, wirePayload });
      const entry = queue !== null ? queue.shift() : handlerOrQueue(payload);
      if (entry === undefined) {
        throw new Error(`Unexpected OpenRouter call at index ${calls.length - Fixture.One}.`);
      }
      if (entry.type === Fixture.StreamEntryType) {
        return new Response(buildSseStream(entry.text), {
          status: Fixture.HttpOk,
          headers: { [Fixture.ContentTypeHeader]: Fixture.ContentTypeSse },
        });
      }
      return new Response(
        JSON.stringify({
          choices: [{ message: { content: entry.text }, finish_reason: Fixture.FinishStop }],
          usage: {
            prompt_tokens: Fixture.PromptTokens,
            completion_tokens: Fixture.CompletionTokens,
            cost: Fixture.CostUsd,
          },
        }),
        { status: Fixture.HttpOk, headers: { [Fixture.ContentTypeHeader]: Fixture.ContentTypeJson } },
      );
    },
  });
  return { client, calls };
}

/**
 * @returns {{contextLength: (modelId: string) => number}}
 */
function createCatalogStub() {
  return {
    /**
     * @returns {number}
     */
    contextLength() {
      return Fixture.HugeContext;
    },
  };
}

/**
 * @param {object} payload
 * @returns {string}
 */
function flattenPayloadMessages(payload) {
  return payload.messages.map((message) => message.content).join(Fixture.LineSeparator);
}

/**
 * @param {ReadonlyArray<{payload: object}>} calls
 * @param {ReadonlyArray<string>} forbiddenWords
 * @param {{userMessagesOnly?: boolean}} [options]
 * @returns {void}
 * @throws {Error}
 */
function assertNoForbiddenTokens(calls, forbiddenWords, options = {}) {
  const { userMessagesOnly = false } = options;
  for (const callEntry of calls) {
    const selectedMessages = userMessagesOnly
      ? callEntry.payload.messages.filter((message) => message.role !== Director.Settings.RoleSystem)
      : callEntry.payload.messages;
    const bodyText = selectedMessages.map((message) => message.content).join(Fixture.LineSeparator).toLowerCase();
    for (const forbidden of forbiddenWords) {
      assert.equal(bodyText.includes(forbidden.toLowerCase()), false);
    }
  }
}

/**
 * @returns {{store: SqliteStore, campaign: object, player: object}}
 * @throws {Error}
 */
function createSoloWorld() {
  const store = new SqliteStore(Fixture.MemoryDb);
  store.updateSettings({
    pedantEnabled: false,
    models: {
      director: Fixture.ModelDirector,
      composer: Fixture.ModelComposer,
      main: Fixture.EmptyText,
      recurring: Fixture.EmptyText,
      scribe: Fixture.EmptyText,
    },
  });
  const campaign = store.createCampaign({
    title: Fixture.SoloTitle,
    campaignType: CampaignType.Solo,
    premise: Fixture.CampaignPremise,
    styleNotes: Fixture.CampaignStyleNotes,
    sceneState: {
      sceneNumber: Fixture.One,
      day: Fixture.One,
      timeLabel: Fixture.TimeMorning,
      location: Fixture.LocationClearing,
      sceneType: SceneType.Public,
      presentIds: [],
      remoteIds: [],
      offscreenNotes: {},
      activeWalkOns: [],
    },
  });
  const player = store.createCharacter(campaign.id, {
    slug: Fixture.PlayerSlug,
    name: Fixture.PlayerName,
    isPlayer: true,
    tier: CharacterTier.Main,
  });
  store.updateCampaign(campaign.id, { playerCharacterId: player.id });
  store.createGlossaryEntry(campaign.id, {
    term: Fixture.GlossaryTerm,
    aliases: [],
    definition: Fixture.GlossaryDefinition,
  });
  return { store, campaign: store.getCampaign(campaign.id), player };
}

/**
 * @returns {{store: SqliteStore, campaign: object, player: object, elara: object}}
 * @throws {Error}
 */
function createEnsembleWorld() {
  const store = new SqliteStore(Fixture.MemoryDb);
  store.updateSettings({
    pedantEnabled: true,
    models: {
      director: Fixture.ModelDirector,
      composer: Fixture.ModelComposer,
      main: Fixture.ModelMain,
      recurring: Fixture.ModelRecurring,
      scribe: Fixture.ModelScribe,
      brainRound: Fixture.ModelBrainRound,
    },
  });
  const campaign = store.createCampaign({
    title: Fixture.EnsembleTitle,
    campaignType: CampaignType.Ensemble,
    premise: Fixture.CampaignPremise,
    styleNotes: Fixture.CampaignStyleNotes,
    scribeInterval: Fixture.One,
    sceneState: {
      sceneNumber: Fixture.One,
      day: Fixture.One,
      timeLabel: Fixture.TimeMorning,
      location: Fixture.LocationClearing,
      sceneType: SceneType.Public,
      presentIds: [],
      remoteIds: [],
      offscreenNotes: {},
      activeWalkOns: [],
    },
  });
  const player = store.createCharacter(campaign.id, {
    slug: Fixture.PlayerSlug,
    name: Fixture.PlayerName,
    isPlayer: true,
    tier: CharacterTier.Main,
    scribeSubjectId: Fixture.PlayerSubjectId,
  });
  const elara = store.createCharacter(campaign.id, {
    slug: Fixture.ElaraSlug,
    name: Fixture.ElaraName,
    isPlayer: false,
    tier: CharacterTier.Main,
    scribeSubjectId: Fixture.ElaraSubjectId,
  });
  store.updateCampaign(campaign.id, {
    playerCharacterId: player.id,
    sceneState: {
      sceneNumber: Fixture.One,
      day: Fixture.One,
      timeLabel: Fixture.TimeMorning,
      location: Fixture.LocationClearing,
      sceneType: SceneType.Public,
      presentIds: [player.id, elara.id],
      remoteIds: [],
      offscreenNotes: {},
      activeWalkOns: [],
    },
  });
  store.createGlossaryEntry(campaign.id, {
    term: Fixture.GlossaryTerm,
    aliases: [],
    definition: Fixture.GlossaryDefinition,
  });
  return { store, campaign: store.getCampaign(campaign.id), player, elara };
}

describe('PrivateThoughts scanner and beat helper', () => {
  it('strips inline, multiple, nested, triple-paren, and multi-line thoughts cleanly', () => {
    assert.equal(PrivateThoughts.strip(Fixture.InlineInput), Fixture.InlineExpected);
    assert.equal(PrivateThoughts.strip(Fixture.MultipleInput), Fixture.MultipleExpected);
    assert.equal(PrivateThoughts.strip(Fixture.MultilineInput), Fixture.MultilineExpected);
    assert.equal(PrivateThoughts.strip(Fixture.MultilineInlineInput), Fixture.MultilineInlineExpected);
    assert.equal(PrivateThoughts.strip(Fixture.NestedSingleParenInput), Fixture.EmptyText);
    assert.equal(PrivateThoughts.strip(Fixture.NestedSingleParenInsideInput), Fixture.EmptyText);
    assert.equal(PrivateThoughts.strip(Fixture.TripleParenInput), Fixture.EmptyText);
    assert.equal(PrivateThoughts.strip(Fixture.NestedDoubleInput), Fixture.EmptyText);
    assert.equal(PrivateThoughts.strip(Fixture.NestedDoubleSurroundingInput), Fixture.NestedDoubleSurroundingExpected);
    assert.equal(PrivateThoughts.strip(Fixture.ActionEmbeddedInput), Fixture.ActionEmbeddedExpected);
    assert.equal(PrivateThoughts.hasThought(Fixture.InlineInput), true);
    assert.equal(PrivateThoughts.hasThought(Fixture.NestedSingleParenInput), true);
    assert.equal(PrivateThoughts.hasThought(Fixture.TripleParenInput), true);
    assert.equal(PrivateThoughts.hasThought(Fixture.NestedDoubleInput), true);
  });

  it('rolls back unclosed openers, leaves empty/whitespace spans literal, handles unmatched single parens, and runs in O(N) linear time', () => {
    assert.equal(PrivateThoughts.strip(Fixture.UnclosedTripleInput), Fixture.UnclosedTripleExpected);
    assert.equal(PrivateThoughts.strip(Fixture.UnclosedDoubleInput), Fixture.UnclosedDoubleExpected);
    assert.equal(PrivateThoughts.strip(Fixture.EmptyParenInput), Fixture.EmptyParenInput);
    assert.equal(PrivateThoughts.strip(Fixture.BlankParenInput), Fixture.BlankParenInput);
    assert.equal(PrivateThoughts.strip(Fixture.BlankBeforeRealInput), Fixture.BlankParenInput);
    assert.equal(PrivateThoughts.strip(Fixture.SingleParenInput), Fixture.SingleParenInput);
    assert.equal(PrivateThoughts.strip(Fixture.SingleParenShortInput), Fixture.SingleParenShortInput);
    assert.equal(PrivateThoughts.strip(Fixture.UnmatchedMiddleCloseInput), Fixture.EmptyText);
    assert.equal(PrivateThoughts.strip(Fixture.UnmatchedEmoticonCloseInput), Fixture.EmptyText);
    assert.equal(PrivateThoughts.strip(Fixture.UnmatchedListItemCloseInput), Fixture.EmptyText);
    assert.equal(PrivateThoughts.strip(Fixture.UnmatchedNestedThoughtInput), Fixture.EmptyText);
    assert.equal(PrivateThoughts.strip(Fixture.UnmatchedInnerPairCloseInput), Fixture.EmptyText);
    assert.equal(PrivateThoughts.strip(Fixture.UnclosedInnerSingleInput), Fixture.UnclosedInnerSingleInput);
    assert.equal(PrivateThoughts.strip(Fixture.TripleOpenAdjacentGroupsInput), Fixture.TripleOpenAdjacentGroupsExpected);

    const stressInput = Fixture.StressOpenParen.repeat(Fixture.StressRepeatCount);
    const startMs = performance.now();
    const stressOutput = PrivateThoughts.strip(stressInput);
    const elapsedMs = performance.now() - startMs;
    assert.equal(stressOutput, stressInput);
    assert.equal(elapsedMs < Fixture.MaxLinearScanMs, true);

    const doubleOpenStress = Fixture.StressDoubleOpenParen.repeat(Fixture.StressDoubleRepeatCount);
    const doubleStartMs = performance.now();
    const doubleStressOutput = PrivateThoughts.strip(doubleOpenStress);
    const doubleElapsedMs = performance.now() - doubleStartMs;
    assert.equal(doubleStressOutput, doubleOpenStress);
    assert.equal(doubleElapsedMs < Fixture.MaxFastLinearScanMs, true);

    assert.equal(PrivateThoughts.hasThought(Fixture.EmptyParenInput), false);
    assert.equal(PrivateThoughts.hasThought(Fixture.BlankParenInput), false);
    assert.equal(PrivateThoughts.hasThought(Fixture.BlankBeforeRealInput), true);
    assert.equal(PrivateThoughts.hasThought(Fixture.SingleParenInput), false);
    assert.equal(PrivateThoughts.hasThought(Fixture.SingleParenShortInput), false);
    assert.equal(PrivateThoughts.hasThought(Fixture.UnmatchedMiddleCloseInput), true);
    assert.equal(PrivateThoughts.hasThought(Fixture.UnmatchedEmoticonCloseInput), true);
    assert.equal(PrivateThoughts.hasThought(Fixture.UnmatchedListItemCloseInput), true);
    assert.equal(PrivateThoughts.hasThought(Fixture.UnmatchedNestedThoughtInput), true);
    assert.equal(PrivateThoughts.hasThought(Fixture.UnmatchedInnerPairCloseInput), true);
    assert.equal(PrivateThoughts.hasThought(Fixture.UnclosedInnerSingleInput), false);
    assert.equal(PrivateThoughts.hasThought(Fixture.TripleOpenAdjacentGroupsInput), true);
  });

  it('produces silent fallback for thought-only turns and leading header + thought-only turns', () => {
    assert.equal(PrivateThoughts.visibleText(Fixture.ThoughtOnlyInput), PrivateThoughts.Settings.SilentFallback);
    assert.equal(PrivateThoughts.visibleText(Fixture.HeaderWithThoughtInput), Fixture.HeaderWithThoughtExpected);
    assert.equal(PrivateThoughts.visibleText(Fixture.EmptyText), Fixture.EmptyText);
    assert.equal(PrivateThoughts.visibleText(Fixture.BlankParenInput), Fixture.BlankParenInput);
  });

  it('scopes forBeat strictly to TurnRole.User + Player/Narrator beats and leaves Assistant and @Name beats intact', () => {
    assert.equal(
      PrivateThoughts.forBeat({ speakerType: SpeakerType.Player, text: Fixture.InlineInput }, TurnRole.User),
      Fixture.InlineExpected,
    );
    assert.equal(
      PrivateThoughts.forBeat({ speakerType: SpeakerType.Player, text: Fixture.ThoughtOnlyInput }, TurnRole.User),
      PrivateThoughts.Settings.SilentFallback,
    );
    assert.equal(
      PrivateThoughts.forBeat({ speakerType: SpeakerType.Narrator, text: Fixture.NarratorBeatText }, TurnRole.User),
      Fixture.NarratorBeatExpected,
    );
    assert.equal(
      PrivateThoughts.forBeat({ speakerType: SpeakerType.Narrator, text: Fixture.AssistantBeatText }, TurnRole.Assistant),
      Fixture.AssistantBeatText,
    );
    assert.equal(
      PrivateThoughts.forBeat({ speakerType: SpeakerType.Character, text: Fixture.CharacterBeatText }, TurnRole.User),
      Fixture.CharacterBeatText,
    );
    assert.equal(
      PrivateThoughts.forBeat({ speakerType: SpeakerType.Player, text: Fixture.AssistantBeatText }, TurnRole.Assistant),
      Fixture.AssistantBeatText,
    );

    for (const badString of Fixture.InvalidStrings) {
      assert.throws(() => PrivateThoughts.strip(badString), TypeError);
      assert.throws(() => PrivateThoughts.hasThought(badString), TypeError);
      assert.throws(() => PrivateThoughts.visibleText(badString), TypeError);
    }
    for (const badBeat of Fixture.InvalidBeats) {
      assert.throws(() => PrivateThoughts.forBeat(badBeat, TurnRole.User), TypeError);
    }
    assert.throws(
      () => PrivateThoughts.forBeat({ speakerType: SpeakerType.Player, text: Fixture.InlineInput }, Fixture.InvalidTurnRole),
      RangeError,
    );
  });
});

describe('Solo TurnEngine epistemic boundary & zero-leakage', () => {
  it('strips ((...)) from Director, Solo Narrator, GlossaryMatcher, SceneGate, history, and regenerateLastTurn while keeping SQLite verbatim', async () => {
    const { store, campaign } = createSoloWorld();
    try {
      const handlers = [
        { text: Fixture.SoloDirectorPlanWithMidnight },
        { text: Fixture.SoloDirectorPlanSteady },
        { type: Fixture.StreamEntryType, text: Fixture.SoloNarrationReply },
        { text: Fixture.SoloDirectorPlanSteady },
        { type: Fixture.StreamEntryType, text: Fixture.SoloNarrationReply },
        { text: Fixture.SoloDirectorPlanSteady },
        { type: Fixture.StreamEntryType, text: Fixture.SoloNarrationReply },
      ];
      const { client, calls } = createScriptedClient(handlers, store);
      const noopScribe = {
        /**
         * @returns {null}
         */
        loadState: () => null,
        /**
         * @returns {Promise<null>}
         */
        updateMemory: async () => null,
      };
      const engine = new TurnEngine({
        store,
        client,
        scribeService: noopScribe,
        modelCatalog: createCatalogStub(),
      });

      const firstTurn = await engine.runTurn({
        campaignId: campaign.id,
        text: Fixture.SoloPlayerMessage,
      });

      assert.equal(firstTurn.userTurn.rawText, Fixture.SoloPlayerMessage);
      assert.equal(firstTurn.userTurn.beats[Fixture.Zero].text, Fixture.SoloPlayerMessage);
      assert.equal(firstTurn.sceneState.timeLabel, Fixture.TimeMorning);
      assert.equal(
        firstTurn.plan.gateRejections.some(
          (rejection) => rejection.reason === SceneGate.Settings.RejectionReason.MissingPlayerTimeCue,
        ),
        true,
      );

      assertNoForbiddenTokens(calls, [
        Fixture.SecretWordKeycard,
        Fixture.SecretWordStairwell,
        Fixture.GlossaryDefinition,
      ]);
      assertNoForbiddenTokens(
        calls,
        [Fixture.SecretWordMidnight],
        { userMessagesOnly: true },
      );
      const narratorCalls = calls.filter((callEntry) => {
        const systemText = callEntry.payload.messages[Fixture.Zero].content;
        return systemText.includes(Fixture.StageSoloNarratorHeader);
      });
      assert.equal(narratorCalls.length, Fixture.One);
      assertNoForbiddenTokens(narratorCalls, [Fixture.SecretWordGuild, Fixture.SecretWordMidnight]);

      await engine.runTurn({
        campaignId: campaign.id,
        text: Fixture.FollowUpMessage,
      });
      await engine.regenerateLastTurn({ campaignId: campaign.id });

      assertNoForbiddenTokens(calls, [
        Fixture.SecretWordKeycard,
        Fixture.SecretWordStairwell,
        Fixture.GlossaryDefinition,
      ]);
      assertNoForbiddenTokens(
        calls,
        [Fixture.SecretWordMidnight],
        { userMessagesOnly: true },
      );
      const allNarratorCalls = calls.filter(
        (callEntry) => callEntry.payload.messages[Fixture.Zero].content.includes(Fixture.StageSoloNarratorHeader),
      );
      assert.equal(allNarratorCalls.length > Fixture.One, true);
      assertNoForbiddenTokens(allNarratorCalls, [Fixture.SecretWordGuild, Fixture.SecretWordMidnight]);
    } finally {
      store.close();
    }
  });

  it('handles thought-only Solo turns cleanly with silent fallback', async () => {
    const { store, campaign } = createSoloWorld();
    try {
      const { client, calls } = createScriptedClient(
        [
          { text: Fixture.SoloDirectorPlanSteady },
          { type: Fixture.StreamEntryType, text: Fixture.SoloNarrationReply },
        ],
        store,
      );
      const noopScribe = {
        /**
         * @returns {null}
         */
        loadState: () => null,
        /**
         * @returns {Promise<null>}
         */
        updateMemory: async () => null,
      };
      const engine = new TurnEngine({
        store,
        client,
        scribeService: noopScribe,
        modelCatalog: createCatalogStub(),
      });

      const result = await engine.runTurn({
        campaignId: campaign.id,
        text: Fixture.ThoughtOnlyInput,
      });

      assert.equal(result.userTurn.rawText, Fixture.ThoughtOnlyInput);
      assert.equal(calls.length, Fixture.Two);
      assert.equal(flattenPayloadMessages(calls[Fixture.Zero].payload).includes(PrivateThoughts.Settings.SilentFallback), true);
      assert.equal(flattenPayloadMessages(calls[Fixture.One].payload).includes(PrivateThoughts.Settings.SilentFallback), true);
      assertNoForbiddenTokens(calls, [Fixture.ThoughtOnlyInput.slice(Fixture.Two, -Fixture.Two)]);
    } finally {
      store.close();
    }
  });
});

describe('Ensemble TurnEngine, Scribe, Pedant, Muse, and BrainRoundService zero-leakage', () => {
  it('strips ((...)) across Director, Ensemble Narrator, CharacterBrain, Scribe, Pedant, Muse, and BrainRoundService', async () => {
    const { store, campaign, elara } = createEnsembleWorld();
    try {
      const { client, calls } = createScriptedClient(
        (payload) => {
          const systemText = payload.messages[Fixture.Zero].content;
          if (systemText.includes(Fixture.StageDirectorHeader)) {
            return { text: Fixture.EnsembleDirectorPlan };
          }
          if (systemText.includes(Fixture.StageEnsembleNarratorHeader)) {
            return { type: Fixture.StreamEntryType, text: Fixture.EnsembleNarrationReply };
          }
          if (systemText.includes(Fixture.StageBrainHeader)) {
            return { type: Fixture.StreamEntryType, text: Fixture.EnsembleBrainReply };
          }
          if (systemText.includes(Fixture.StagePedantHeader)) {
            return { text: Fixture.PedantNoneReply };
          }
          if (systemText.includes(Fixture.StageMuseHeader)) {
            return { text: Fixture.MuseSampleReply };
          }
          if (systemText.includes(Fixture.StageBrainRoundHeader)) {
            return { text: Fixture.BrainRoundNoneReply };
          }
          if (systemText.includes(Fixture.StageBrainSummaryHeader)) {
            return { text: Fixture.BrainSummaryReply };
          }
          return { text: Fixture.ScribeEmptyReply };
        },
        store,
      );
      const scribeService = new ScribeService({ store, client });
      const pedantService = new PedantService({ store, client, scribeService, modelCatalog: createCatalogStub() });
      const engine = new TurnEngine({
        store,
        client,
        scribeService,
        pedantService,
        modelCatalog: createCatalogStub(),
      });

      const turnOne = await engine.runTurn({
        campaignId: campaign.id,
        text: Fixture.EnsemblePlayerMessage,
      });
      assert.equal(turnOne.userTurn.rawText, Fixture.EnsemblePlayerMessage);
      assert.equal(turnOne.userTurn.beats[Fixture.Zero].text, Fixture.EnsemblePlayerMessage);

      const turnTwo = await engine.runTurn({
        campaignId: campaign.id,
        text: Fixture.FollowUpMessage,
      });

      await pedantService.checkTurn({
        campaignId: campaign.id,
        turn: turnTwo.assistantTurn,
      });
      await new MuseService({ store, client, scribeService }).suggestDevelopment({
        campaignId: campaign.id,
      });

      store.updateSettings({ brainRoundTurns: Fixture.BrainRoundTurns });
      const modelAvailability = {
        /**
         * @returns {null}
         */
        blockingMessage: () => null,
      };
      const brainRoundService = new BrainRoundService({
        store,
        client,
        scribeService,
        modelCatalog: createCatalogStub(),
        modelAvailability,
      });
      await brainRoundService.run({ campaignId: campaign.id, characterIds: [elara.id] });

      assertNoForbiddenTokens(calls, [
        Fixture.SecretWordKeycard,
        Fixture.SecretWordStairwell,
        Fixture.GlossaryDefinition,
      ]);
      const nonDirectorCalls = calls.filter(
        (callEntry) => !callEntry.payload.messages[Fixture.Zero].content.includes(Fixture.StageDirectorHeader),
      );
      assert.equal(nonDirectorCalls.length > Fixture.Four, true);
      assertNoForbiddenTokens(nonDirectorCalls, [Fixture.SecretWordGuild]);

      const storedTurns = store.listTurns(campaign.id, { limit: Fixture.Four }).items;
      const firstStoredUser = storedTurns.find((turn) => turn.id === turnOne.userTurn.id);
      assert.equal(firstStoredUser.rawText, Fixture.EnsemblePlayerMessage);
      assert.equal(firstStoredUser.beats[Fixture.Zero].text, Fixture.EnsemblePlayerMessage);
    } finally {
      store.close();
    }
  });

  it('keeps ScribeIntakeAdapter fingerprint unchanged when only private thoughts are edited and strips rawText fallback', () => {
    const firstIntake = ScribeIntakeAdapter.fromTurns([
      {
        id: Fixture.FingerprintTurnId,
        seq: Fixture.One,
        role: TurnRole.User,
        mode: TurnMode.Normal,
        rawText: Fixture.FingerprintTurnOne,
        beats: [
          {
            seq: Fixture.One,
            speakerType: SpeakerType.Player,
            speakerName: Fixture.PlayerName,
            text: Fixture.FingerprintTurnOne,
            witnessIds: [],
          },
        ],
      },
    ]);
    const secondIntake = ScribeIntakeAdapter.fromTurns([
      {
        id: Fixture.FingerprintTurnId,
        seq: Fixture.One,
        role: TurnRole.User,
        mode: TurnMode.Normal,
        rawText: Fixture.FingerprintTurnTwo,
        beats: [
          {
            seq: Fixture.One,
            speakerType: SpeakerType.Player,
            speakerName: Fixture.PlayerName,
            text: Fixture.FingerprintTurnTwo,
            witnessIds: [],
          },
        ],
      },
    ]);
    assert.equal(firstIntake.messages[Fixture.Zero].fingerprint, secondIntake.messages[Fixture.Zero].fingerprint);

    const fallbackIntake = ScribeIntakeAdapter.fromTurns([
      {
        id: Fixture.FingerprintTurnId,
        seq: Fixture.One,
        role: TurnRole.User,
        mode: TurnMode.Normal,
        rawText: Fixture.ThoughtOnlyInput,
        beats: [],
      },
    ]);
    assert.equal(fallbackIntake.messages[Fixture.Zero].text.includes(PrivateThoughts.Settings.SilentFallback), true);
    assert.equal(fallbackIntake.messages[Fixture.Zero].text.toLowerCase().includes(Fixture.SecretWordKeycard), false);
    assert.equal(fallbackIntake.messages[Fixture.Zero].text.toLowerCase().includes(Fixture.SecretWordWork), false);
    assert.equal(fallbackIntake.messages[Fixture.Zero].text.toLowerCase().includes(Fixture.SecretWordDoor), false);

    const narratorModeFallbackIntake = ScribeIntakeAdapter.fromTurns([
      {
        id: Fixture.FingerprintTurnId,
        seq: Fixture.One,
        role: TurnRole.User,
        mode: TurnMode.Narrator,
        rawText: Fixture.CutawayThoughtMessage,
        beats: [],
      },
    ]);
    assert.equal(
      narratorModeFallbackIntake.messages[Fixture.Zero].text.includes(PrivateThoughts.Settings.SilentFallback),
      true,
    );
    assert.equal(
      narratorModeFallbackIntake.messages[Fixture.Zero].text.toLowerCase().includes(Fixture.SecretWordVault.toLowerCase()),
      false,
    );
  });

  it('prevents convertUnmarkedToNarrator and TurnMode.Narrator from leaking ((...)) across all services', async () => {
    const { store, campaign, elara } = createEnsembleWorld();
    try {
      store.createGlossaryEntry(campaign.id, {
        term: Fixture.SecretWordVault,
        aliases: [],
        definition: Fixture.GlossaryDefinition,
      });
      const { client, calls } = createScriptedClient(
        (payload) => {
          const systemText = payload.messages[Fixture.Zero].content;
          if (systemText.includes(Fixture.StageDirectorHeader)) {
            return { text: Fixture.EnsembleCutawayDirectorPlan };
          }
          if (systemText.includes(Fixture.StageEnsembleNarratorHeader)) {
            return { type: Fixture.StreamEntryType, text: Fixture.EnsembleNarrationReply };
          }
          if (systemText.includes(Fixture.StageBrainHeader)) {
            return { type: Fixture.StreamEntryType, text: Fixture.EnsembleBrainReply };
          }
          if (systemText.includes(Fixture.StagePedantHeader)) {
            return { text: Fixture.PedantNoneReply };
          }
          if (systemText.includes(Fixture.StageMuseHeader)) {
            return { text: Fixture.MuseSampleReply };
          }
          if (systemText.includes(Fixture.StageBrainRoundHeader)) {
            return { text: Fixture.BrainRoundNoneReply };
          }
          if (systemText.includes(Fixture.StageBrainSummaryHeader)) {
            return { text: Fixture.BrainSummaryReply };
          }
          return { text: Fixture.ScribeEmptyReply };
        },
        store,
      );
      const scribeService = new ScribeService({ store, client });
      const pedantService = new PedantService({ store, client, scribeService, modelCatalog: createCatalogStub() });
      const engine = new TurnEngine({
        store,
        client,
        scribeService,
        pedantService,
        modelCatalog: createCatalogStub(),
      });

      const cutawayTurn = await engine.runTurn({
        campaignId: campaign.id,
        text: Fixture.CutawayThoughtMessage,
        mode: TurnMode.Normal,
      });
      assert.equal(cutawayTurn.userTurn.mode, TurnMode.Narrator);
      assert.equal(cutawayTurn.userTurn.beats[Fixture.Zero].speakerType, SpeakerType.Narrator);
      assert.equal(cutawayTurn.userTurn.beats[Fixture.Zero].text, Fixture.CutawayThoughtMessage);

      const explicitNarratorTurn = await engine.runTurn({
        campaignId: campaign.id,
        text: Fixture.CutawayThoughtMessage,
        mode: TurnMode.Narrator,
      });
      assert.equal(explicitNarratorTurn.userTurn.mode, TurnMode.Narrator);
      assert.equal(explicitNarratorTurn.userTurn.beats[Fixture.Zero].text, Fixture.CutawayThoughtMessage);

      await pedantService.checkTurn({
        campaignId: campaign.id,
        turn: explicitNarratorTurn.assistantTurn,
      });
      await new MuseService({ store, client, scribeService }).suggestDevelopment({
        campaignId: campaign.id,
      });
      store.updateSettings({ brainRoundTurns: Fixture.BrainRoundTurns });
      const brainRoundService = new BrainRoundService({
        store,
        client,
        scribeService,
        modelCatalog: createCatalogStub(),
        modelAvailability: {
          /**
           * @returns {null}
           */
          blockingMessage: () => null,
        },
      });
      await brainRoundService.run({ campaignId: campaign.id, characterIds: [elara.id] });

      assertNoForbiddenTokens(calls, [Fixture.SecretWordKeycard, Fixture.GlossaryDefinition]);
      assertNoForbiddenTokens(calls, [Fixture.SecretWordMidnight], {
        userMessagesOnly: true,
      });
      const nonDirectorCalls = calls.filter(
        (callEntry) => !callEntry.payload.messages[Fixture.Zero].content.includes(Fixture.StageDirectorHeader),
      );
      assert.equal(nonDirectorCalls.length > Fixture.Four, true);
      assertNoForbiddenTokens(nonDirectorCalls, [Fixture.SecretWordVault, Fixture.SecretWordMidnight]);
    } finally {
      store.close();
    }
  });
});

describe('Layer 1 epistemic rules in Director, Narrator, and CharacterBrain', () => {
  it('includes the epistemic boundary rule in Solo/Ensemble Director, Solo/Ensemble Narrator, and CharacterBrain while preserving *asterisk* canon', async () => {
    const { store: soloStore, campaign: soloCampaign } = createSoloWorld();
    const { store: ensembleStore, campaign: ensembleCampaign, player, elara } = createEnsembleWorld();
    try {
      const soloClient = createScriptedClient([{ text: Fixture.SoloDirectorPlanSteady }], soloStore);
      await Director.planTurn({
        campaign: soloCampaign,
        characters: [player],
        preState: soloCampaign.sceneState,
        turnInput: Fixture.FollowUpMessage,
        mode: TurnMode.Normal,
        encounterRoll: TurnEngine.Settings.InertSoloEncounterRoll,
        model: Fixture.ModelDirector,
        client: soloClient.client,
      });
      const soloDirectorSystem = soloClient.calls[Fixture.Zero].payload.messages[Fixture.Zero].content;
      assert.equal(soloDirectorSystem.includes(Director.Settings.EpistemicRule), true);
      assert.equal(soloDirectorSystem.includes(Director.Settings.EpistemicWrongExample), true);
      assert.equal(soloDirectorSystem.includes(Director.Settings.EpistemicRightExample), true);
      assert.equal(soloDirectorSystem.includes(Fixture.AsteriskRuleFragment), true);

      const ensembleClient = createScriptedClient([{ text: Fixture.EnsembleDirectorPlan }], ensembleStore);
      await Director.planTurn({
        campaign: ensembleCampaign,
        characters: [player, elara],
        preState: ensembleCampaign.sceneState,
        turnInput: Fixture.FollowUpMessage,
        mode: TurnMode.Normal,
        encounterRoll: {
          triggered: false,
          forced: false,
          plausibilityRequired: false,
          targetKind: null,
          stance: null,
        },
        model: Fixture.ModelDirector,
        client: ensembleClient.client,
      });
      const ensembleDirectorSystem = ensembleClient.calls[Fixture.Zero].payload.messages[Fixture.Zero].content;
      assert.equal(ensembleDirectorSystem.includes(Director.Settings.EpistemicRule), true);
      assert.equal(ensembleDirectorSystem.includes(Director.Settings.EnsembleEpistemicWrongExample), true);
      assert.equal(ensembleDirectorSystem.includes(Director.Settings.EnsembleEpistemicRightExample), true);
      assert.equal(ensembleDirectorSystem.includes(Director.Settings.EpistemicWrongExample), false);

      const soloNarratorSystem = Narrator.buildMessages({
        campaign: soloCampaign,
        campaignType: CampaignType.Solo,
        playerName: Fixture.PlayerName,
      })[Fixture.Zero].content;
      assert.equal(soloNarratorSystem.includes(Narrator.Settings.EpistemicRule), true);
      assert.equal(soloNarratorSystem.includes(Fixture.AsteriskRuleFragment), true);
      assert.equal(soloNarratorSystem.includes(Fixture.NoMindReadingFragment), true);

      const ensembleNarratorSystem = Narrator.buildMessages({
        campaign: ensembleCampaign,
        campaignType: CampaignType.Ensemble,
        playerName: Fixture.PlayerName,
        castNames: [Fixture.ElaraName],
      })[Fixture.Zero].content;
      assert.equal(ensembleNarratorSystem.includes(Narrator.Settings.EpistemicRule), true);
      assert.equal(ensembleNarratorSystem.includes(Fixture.AsteriskRuleFragment), true);

      const brainSystem = CharacterBrain.buildMessages({
        campaign: ensembleCampaign,
        character: elara,
        card: {},
        playerName: Fixture.PlayerName,
        direction: { reacting: Fixture.PlayerSlug, beatGoal: Fixture.FollowUpMessage },
      })[Fixture.Zero].content;
      assert.equal(brainSystem.includes(Fixture.EpistemicHeadingFragment), true);
      assert.equal(brainSystem.includes(Fixture.TranscriptCanonFragment), true);
      assert.equal(brainSystem.includes(Fixture.CharacterNoMindReadingFragment), true);
    } finally {
      soloStore.close();
      ensembleStore.close();
    }
  });
});
