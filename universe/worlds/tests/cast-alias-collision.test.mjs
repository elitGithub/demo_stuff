import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CastNameMatcher } from '../src/engine/CastNameMatcher.mjs';
import { Director } from '../src/engine/Director.mjs';
import { NarratorBeatSplitter } from '../src/engine/NarratorBeatSplitter.mjs';
import { TurnEngine } from '../src/engine/TurnEngine.mjs';
import { OpenRouterClient } from '../src/openrouter/OpenRouterClient.mjs';
import { ScribeAnalyzer } from '../src/scribe/ScribeAnalyzer.mjs';
import { ScribeCategory } from '../src/scribe/ScribeCategory.mjs';
import { ScribeLogCore } from '../src/scribe/ScribeLogCore.mjs';
import { ScribeReplay } from '../src/scribe/ScribeReplay.mjs';
import { ScribeService } from '../src/scribe/ScribeService.mjs';
import { AvatarToken } from '../src/store/enums/AvatarToken.mjs';
import { CharacterTier } from '../src/store/enums/CharacterTier.mjs';
import { SceneType } from '../src/store/enums/SceneType.mjs';
import { SpeakerType } from '../src/store/enums/SpeakerType.mjs';
import { TurnMode } from '../src/store/enums/TurnMode.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';

const Fixtures = Object.freeze({
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Twelve: 12,
  Forty: 40,
  Ninety: 90,
  TwoHundred: 200,
  ScribeUsagePrompt: 120,
  ScribeUsageCompletion: 45,
  StreamUsageCost: 0.0015,
  ScribeUsageCost: 0.0012,
  MemoryDb: ':memory:',
  ApiKey: 'sk-test-cast-alias-collision',
  StopReason: 'stop',
  StreamType: 'stream',
  HeaderContentType: 'content-type',
  ContentTypeJson: 'application/json',
  ContentTypeSse: 'text/event-stream',
  SsePrefix: 'data: ',
  SseSuffix: '\n\n',
  SseDone: 'data: [DONE]\n\n',
  LineSeparator: '\n',
  EmptyText: '',
  DirectorModel: 'openai/gpt-4.1-mini',
  ComposerModel: 'openai/gpt-4.1',
  MainModel: 'openai/gpt-4.1',
  RecurringModel: 'openai/gpt-4.1-mini',
  ScribeModel: 'openai/gpt-4.1-mini',
  CampaignTitle: 'Echoes of Eldoria',
  CampaignPremise: 'A borderlands harbor under guild watch.',
  StyleNotes: 'Close third-person grounded prose.',
  LocationInn: 'Harbor Inn',
  LocationDock: 'North Quay',
  TimeEvening: 'Evening',
  SituationNote: 'Talk beside the hearth.',
  BramFullName: 'Bram Oakhart',
  BramFirstName: 'Bram',
  BramSlug: 'bram',
  BramSubjectId: 'S2',
  BramCardSummary: 'Jovial blacksmith.',
  BramCardStyle: 'Hearty and blunt.',
  ArchmageName: 'Archmage Thaddeus Crowe',
  ThaddeusName: 'Thaddeus',
  MasterVaneName: 'Master Vane',
  FrostName: 'Frost',
  FrostSlug: 'frost',
  FrostSubjectId: 'S1',
  ShortSirName: 'Sir Al Vance',
  DrElenaName: 'Dr. Elena Vance',
  ElenaName: 'Elena',
  DariusFullName: 'Darius Vane',
  DariusSlug: 'darius',
  DariusSubjectId: 'S3',
  DariusFirstName: 'Darius',
  DariusAlias: 'Darek Holt',
  DariusUnicodeText: 'Dáriùs waited by the lantern post.',
  MasterVaneText: 'Master Vane checked the harbor ledger.',
  DariusSubstringText: 'Dariusian guards patrolled the seawall.',
  DariusCombinedText: 'Dariusian scouts spotted Darius near the seawall.',
  ArchivedCastName: 'Archived Lyra',
  ArchivedCastAlias: 'Lyra',
  CorinName: 'Corin Reed',
  CorinSlug: 'corin',
  CorinSubjectId: 'S4',
  WalkOnTobin: 'Tobin',
  NonCastVaneLabel: "Vane (Frost's household)",
  HarborNote: 'harbor watch',
  HarborLocation: 'dockside',
  CategoryLocation: 'location',
  CategoryBackground: 'background',
  CategoryRole: 'role',
  SouthPierText: 'south pier',
  SaltBarrelsText: 'smuggled salt barrels in winter',
  NightCourierText: 'night courier',
  BlacksmithText: 'blacksmith',
  AskDariusText: 'I ask about Darius Vane.',
  WalkPierText: 'I walk to the pier.',
  ScribeSubjectHeader: '=== SUBJECTS',
  ScribeNamesHeader: '=== NAMES',
  ScribeFactsHeader: '=== FACTS',
  ScribeChangesHeader: '=== CHANGES',
  ScribeToldHeader: '=== TOLD',
  BramLower: 'bram',
  BramUpper: 'BRAM OAKHART',
  BlockedSera: 'Sera',
  TrailingUnclosed: 'Rain fell.\n@Bram: Check @unfinished',
  TrailingExpected: 'Rain fell.',
  CarriageBlocked: 'Rain fell.\r\n@Bram: Quiet line\rStill suppressed\r\n@: Clear sky.',
  CarriageTrailing: 'Rain fell.\r\n@Bram: Quiet line\r',
  CarriageExpected: 'Clear sky.',
  OnlyBlockedInput: '@Bram: "Hello."',
  MidStreamInput: 'Rain pattered on the slate.\n@Bram: "Wait for me!"\n@: Lanterns swayed.\n@Tobin: "Lines are fast."',
  MidStreamBeatZero: 'Rain pattered on the slate.',
  MidStreamBeatOne: 'Lanterns swayed.',
  MidStreamBeatTwo: '"Lines are fast."',
  ConsecutiveBlockedInput: 'First beat.\n@Bram: "Blocked one."\n@Sera: "Blocked two."\n@: Resumed beat.',
  ConsecutiveBeatZero: 'First beat.',
  ConsecutiveBeatOne: 'Resumed beat.',
  AbsentWalkOnInput: 'Torchlight flickered.\n@Corin Reed: "Watch your step."',
  TurnFiveUserText: 'I pull up a stool beside Bram.',
  TurnFiveNarratorDirective: 'Set the hearth scene.',
  TurnFiveNarratorText: 'A log popped in the hearth.\n@Bram: "Ale is warm tonight."\n@: Ember sparks drifted toward the flue.',
  TurnFiveNarratorCleanOne: 'A log popped in the hearth.',
  TurnFiveNarratorCleanTwo: 'Ember sparks drifted toward the flue.',
  TurnFiveBramReply: '*Bram thumps his mug onto the oak table.*\n"Sit down before the draft takes your cloak."',
  TurnFiveBrainThoughts: 'Frost looks tired from the road.',
  TurnFiveBeatGoal: 'Greet Frost beside the hearth',
  TurnSevenNarratorText: 'Master Vane unlocked the customs office and counted the crates.',
  TurnEightPronounText: 'He left the ledger open for the night watch.',
  TurnSeventeenText: 'Darek Holt leaned against the rigging with a grin.',
  AwayBeatText: '@Darius: Are you still on the road?\nI check the hearth back at the inn.',
  AwayDariusPrompt: 'Where did you leave the ledger?',
  PlayerReplyPrompt: 'Frost checks the harbor map.',
  TellInstruction: 'Note that Darius Vane keeps a spare key in his boot.',
  TellReply: '=== FACTS\nDarius Vane | belonging | keeps a spare key in his boot | #2',
  BadBlockedSpeakersError: TypeError,
  EmptyList: Object.freeze([]),
});

/**
 * @param {string} text
 * @returns {ReadableStream<Uint8Array>}
 */
function buildSseStream(text) {
  const encoder = new TextEncoder();
  const frames = [];
  for (let offset = Fixtures.Zero; offset < text.length; offset += Fixtures.Twelve) {
    const slice = text.slice(offset, offset + Fixtures.Twelve);
    frames.push(`${Fixtures.SsePrefix}${JSON.stringify({ choices: [{ delta: { content: slice } }] })}${Fixtures.SseSuffix}`);
  }
  frames.push(
    `${Fixtures.SsePrefix}${JSON.stringify({
      choices: [{ delta: {}, finish_reason: Fixtures.StopReason }],
      usage: {
        prompt_tokens: Fixtures.Ninety,
        completion_tokens: Fixtures.Forty,
        cost: Fixtures.StreamUsageCost,
      },
    })}${Fixtures.SseSuffix}`,
  );
  frames.push(Fixtures.SseDone);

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
 * @param {Array<string | {type?: string, text?: string}>} handlers
 * @param {{store?: SqliteStore | null}} [options]
 * @returns {{client: OpenRouterClient, calls: Array<object>}}
 * @throws {Error}
 */
function createScriptedClient(handlers, { store = null } = {}) {
  const queue = [...handlers];
  const calls = [];
  const client = new OpenRouterClient({
    /**
     * @returns {string}
     */
    apiKeyProvider: () => Fixtures.ApiKey,
    retryOptions: {
      delaysMs: [Fixtures.Zero],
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
       * @throws {Error}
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
      calls.push(payload);
      const entry = queue.shift();
      if (entry === undefined) {
        throw new Error('Unexpected OpenRouter call with empty queue.');
      }
      if (typeof entry === 'object' && entry.type === Fixtures.StreamType) {
        return new Response(buildSseStream(entry.text), {
          status: Fixtures.TwoHundred,
          headers: { [Fixtures.HeaderContentType]: Fixtures.ContentTypeSse },
        });
      }
      const responseText = typeof entry === 'string' ? entry : String(entry.text);
      return new Response(
        JSON.stringify({
          choices: [{ message: { content: responseText }, finish_reason: Fixtures.StopReason }],
          usage: {
            prompt_tokens: Fixtures.ScribeUsagePrompt,
            completion_tokens: Fixtures.ScribeUsageCompletion,
            cost: Fixtures.ScribeUsageCost,
          },
        }),
        { status: Fixtures.TwoHundred, headers: { [Fixtures.HeaderContentType]: Fixtures.ContentTypeJson } },
      );
    },
  });
  return { client, calls };
}

/**
 * @returns {{contextLength: () => null}}
 */
function createNullCatalog() {
  return {
    /**
     * @returns {null}
     */
    contextLength() {
      return null;
    },
  };
}

/**
 * @returns {{store: SqliteStore, campaign: object, frost: object, bram: object, darius: object, corin: object}}
 * @throws {Error}
 */
function createCampaignFixture() {
  const store = new SqliteStore(Fixtures.MemoryDb);
  store.updateSettings({
    pedantEnabled: false,
    models: {
      director: Fixtures.DirectorModel,
      composer: Fixtures.ComposerModel,
      main: Fixtures.MainModel,
      recurring: Fixtures.RecurringModel,
      scribe: Fixtures.ScribeModel,
    },
  });

  const campaign = store.createCampaign({
    title: Fixtures.CampaignTitle,
    premise: Fixtures.CampaignPremise,
    styleNotes: Fixtures.StyleNotes,
    encounterPublicOdds: Fixtures.Zero,
    encounterPrivateOdds: Fixtures.Zero,
    timeRollOdds: Fixtures.Zero,
    sceneState: {
      sceneNumber: Fixtures.One,
      day: Fixtures.One,
      timeLabel: Fixtures.TimeEvening,
      location: Fixtures.LocationInn,
      sceneType: SceneType.Public,
      presentIds: Fixtures.EmptyList,
      remoteIds: Fixtures.EmptyList,
      offscreenNotes: {},
      activeWalkOns: Fixtures.EmptyList,
    },
  });

  const frost = store.createCharacter(campaign.id, {
    slug: Fixtures.FrostSlug,
    scribeSubjectId: Fixtures.FrostSubjectId,
    name: Fixtures.FrostName,
    aliases: Fixtures.EmptyList,
    isPlayer: true,
    tier: CharacterTier.Main,
    avatarToken: AvatarToken.Slate,
  });
  const bram = store.createCharacter(campaign.id, {
    slug: Fixtures.BramSlug,
    scribeSubjectId: Fixtures.BramSubjectId,
    name: Fixtures.BramFullName,
    aliases: [Fixtures.BramFirstName],
    isPlayer: false,
    tier: CharacterTier.Recurring,
    card: {
      personalitySummary: Fixtures.BramCardSummary,
      speakingStyle: Fixtures.BramCardStyle,
    },
    avatarToken: AvatarToken.Amber,
  });
  const darius = store.createCharacter(campaign.id, {
    slug: Fixtures.DariusSlug,
    scribeSubjectId: Fixtures.DariusSubjectId,
    name: Fixtures.DariusFullName,
    aliases: [Fixtures.DariusAlias, Fixtures.DariusFirstName],
    isPlayer: false,
    tier: CharacterTier.Recurring,
    avatarToken: AvatarToken.Teal,
  });
  const corin = store.createCharacter(campaign.id, {
    slug: Fixtures.CorinSlug,
    scribeSubjectId: Fixtures.CorinSubjectId,
    name: Fixtures.CorinName,
    aliases: Fixtures.EmptyList,
    isPlayer: false,
    tier: CharacterTier.Recurring,
    avatarToken: AvatarToken.Rose,
  });

  const updatedCampaign = store.updateCampaign(campaign.id, {
    playerCharacterId: frost.id,
    sceneState: {
      sceneNumber: Fixtures.One,
      day: Fixtures.One,
      timeLabel: Fixtures.TimeEvening,
      location: Fixtures.LocationInn,
      sceneType: SceneType.Public,
      presentIds: [frost.id, bram.id],
      remoteIds: Fixtures.EmptyList,
      offscreenNotes: {
        [Fixtures.DariusSlug]: Fixtures.LocationDock,
        [Fixtures.CorinSlug]: Fixtures.LocationDock,
      },
      activeWalkOns: Fixtures.EmptyList,
    },
  });

  return { store, campaign: updatedCampaign, frost, bram, darius, corin };
}

/**
 * @param {SqliteStore} store
 * @param {string} campaignId
 * @param {Array<{subjectId: string, name: string, aliases: ReadonlyArray<string>}>} syncedCharacters
 * @returns {void}
 * @throws {Error}
 */
function seedScribeBook(store, campaignId, syncedCharacters) {
  const log = ScribeLogCore.create();
  let state = ScribeReplay.run(log, Fixtures.EmptyList);
  for (const entry of syncedCharacters) {
    ScribeLogCore.syncCharacterSubject(log, state, {
      subjectId: entry.subjectId,
      name: entry.name,
      aliases: entry.aliases,
      kind: ScribeCategory.SubjectKinds.Character,
    });
    state = ScribeReplay.run(log, Fixtures.EmptyList);
  }
  store.saveScribeBook(campaignId, {
    bookJson: JSON.stringify(log),
    lastTurnSeq: Fixtures.Zero,
    dirty: false,
  });
}

describe('CastNameMatcher', () => {
  it('strips leading honorifics in extractFirstName and enforces multi-word and minimum length rules', () => {
    assert.equal(Object.isFrozen(CastNameMatcher), true);
    assert.equal(Object.isFrozen(CastNameMatcher.Settings), true);
    assert.equal(CastNameMatcher.extractFirstName(Fixtures.BramFullName), Fixtures.BramFirstName);
    assert.equal(CastNameMatcher.extractFirstName(Fixtures.ArchmageName), Fixtures.ThaddeusName);
    assert.equal(CastNameMatcher.extractFirstName(Fixtures.DrElenaName), Fixtures.ElenaName);
    assert.equal(CastNameMatcher.extractFirstName(Fixtures.MasterVaneName), null);
    assert.equal(CastNameMatcher.extractFirstName(Fixtures.FrostName), null);
    assert.equal(CastNameMatcher.extractFirstName(Fixtures.ShortSirName), null);
    assert.equal(CastNameMatcher.extractFirstName(Fixtures.EmptyText), null);
  });

  it('collects in-scene cast labels, omits archived/player chars, and preserves active walk-on collisions', () => {
    const labels = CastNameMatcher.collectInSceneCastLabels(
      [
        { name: Fixtures.FrostName, aliases: [Fixtures.FrostSlug], isPlayer: true, archived: false },
        { name: Fixtures.ArchivedCastName, aliases: [Fixtures.ArchivedCastAlias], isPlayer: false, archived: true },
        { name: Fixtures.BramFullName, aliases: [Fixtures.BramFirstName, Fixtures.BramLower], isPlayer: false, archived: false },
        { name: Fixtures.DariusFullName, aliases: [Fixtures.DariusAlias, Fixtures.DariusFirstName], isPlayer: false, archived: false },
      ],
      [
        {
          name: Fixtures.DariusFirstName,
          handle: Fixtures.DariusSlug,
          active: true,
        },
        {
          name: Fixtures.BramFirstName,
          handle: Fixtures.BramSlug,
          active: false,
        },
      ],
    );

    assert.equal(Object.isFrozen(labels), true);
    assert.deepEqual(labels, [
      Fixtures.BramFullName,
      Fixtures.BramFirstName,
      Fixtures.DariusFullName,
      Fixtures.DariusAlias,
    ]);
  });

  it('matches explicit names with Unicode folding and whole-word boundaries while rejecting titled surname false positives', () => {
    const dariusCard = {
      name: Fixtures.DariusFullName,
      aliases: [Fixtures.DariusAlias, Fixtures.DariusFirstName],
    };
    const subjectAka = [Fixtures.DariusAlias, Fixtures.DariusFirstName];

    assert.equal(CastNameMatcher.isExplicitlyNamedInText(dariusCard, subjectAka, Fixtures.MasterVaneText), false);
    assert.equal(CastNameMatcher.isExplicitlyNamedInText(dariusCard, subjectAka, Fixtures.DariusSubstringText), false);
    assert.equal(CastNameMatcher.isExplicitlyNamedInText(dariusCard, subjectAka, Fixtures.DariusCombinedText), true);
    assert.equal(CastNameMatcher.isExplicitlyNamedInText(dariusCard, subjectAka, Fixtures.DariusFullName), true);
    assert.equal(CastNameMatcher.isExplicitlyNamedInText(dariusCard, subjectAka, Fixtures.DariusAlias), true);
    assert.equal(CastNameMatcher.isExplicitlyNamedInText(dariusCard, subjectAka, Fixtures.DariusUnicodeText), true);
  });
});

describe('NarratorBeatSplitter blockedSpeakers guard', () => {
  it('suppresses blocked cast-alias beats mid-stream with zero deltas, clean reset, and contiguous beat indices', () => {
    const splitter = new NarratorBeatSplitter({
      baseBeatIndex: Fixtures.Zero,
      blockedSpeakers: [Fixtures.BramFullName, Fixtures.BramFirstName],
    });
    const emittedPackets = [];
    for (let index = Fixtures.Zero; index < Fixtures.MidStreamInput.length; index += Fixtures.Three) {
      emittedPackets.push(...splitter.push(Fixtures.MidStreamInput.slice(index, index + Fixtures.Three)));
    }
    const finished = splitter.finish();
    const allPackets = [...emittedPackets, ...finished.deltas];

    assert.equal(allPackets.some((packet) => packet.speakerName.toLowerCase() === Fixtures.BramLower), false);
    assert.deepEqual(
      finished.beats.map((beat) => ({
        beatIndex: beat.beatIndex,
        speakerType: beat.speakerType,
        speakerName: beat.speakerName,
        text: beat.text,
      })),
      [
        {
          beatIndex: Fixtures.Zero,
          speakerType: SpeakerType.Narrator,
          speakerName: SpeakerType.label(SpeakerType.Narrator),
          text: Fixtures.MidStreamBeatZero,
        },
        {
          beatIndex: Fixtures.One,
          speakerType: SpeakerType.Narrator,
          speakerName: SpeakerType.label(SpeakerType.Narrator),
          text: Fixtures.MidStreamBeatOne,
        },
        {
          beatIndex: Fixtures.Two,
          speakerType: SpeakerType.Character,
          speakerName: Fixtures.WalkOnTobin,
          text: Fixtures.MidStreamBeatTwo,
        },
      ],
    );
    assert.equal(finished.nextBeatIndex, Fixtures.Three);
  });

  it('handles case-insensitivity, narrator-only blocked output, consecutive blocks, CR/EOF edge cases, and invalid options', () => {
    assert.throws(
      () => new NarratorBeatSplitter({ blockedSpeakers: Fixtures.BramFirstName }),
      Fixtures.BadBlockedSpeakersError,
    );
    assert.throws(
      () => new NarratorBeatSplitter({ blockedSpeakers: [Fixtures.One] }),
      Fixtures.BadBlockedSpeakersError,
    );

    const onlyBlockedSplitter = new NarratorBeatSplitter({
      baseBeatIndex: Fixtures.Two,
      blockedSpeakers: [Fixtures.BramFirstName],
    });
    const onlyBlockedDeltas = onlyBlockedSplitter.push(Fixtures.OnlyBlockedInput);
    const onlyBlockedFinish = onlyBlockedSplitter.finish();
    assert.deepEqual(onlyBlockedDeltas, Fixtures.EmptyList);
    assert.deepEqual(onlyBlockedFinish.deltas, Fixtures.EmptyList);
    assert.deepEqual(onlyBlockedFinish.beats, Fixtures.EmptyList);
    assert.equal(onlyBlockedFinish.nextBeatIndex, Fixtures.Two);

    const caseSensitiveBeats = NarratorBeatSplitter.parse(
      Fixtures.ConsecutiveBlockedInput.replace(Fixtures.BramFirstName, Fixtures.BramUpper),
      { blockedSpeakers: [Fixtures.BramFullName, Fixtures.BramLower, Fixtures.BlockedSera] },
    );
    assert.deepEqual(
      caseSensitiveBeats.map((beat) => ({ beatIndex: beat.beatIndex, text: beat.text })),
      [
        { beatIndex: Fixtures.Zero, text: Fixtures.ConsecutiveBeatZero },
        { beatIndex: Fixtures.One, text: Fixtures.ConsecutiveBeatOne },
      ],
    );

    const trailingBeats = NarratorBeatSplitter.parse(Fixtures.TrailingUnclosed, {
      blockedSpeakers: [Fixtures.BramFirstName],
    });
    assert.equal(trailingBeats.length, Fixtures.One);
    assert.equal(trailingBeats[Fixtures.Zero].text, Fixtures.TrailingExpected);

    const carriageBeats = NarratorBeatSplitter.parse(Fixtures.CarriageBlocked, {
      blockedSpeakers: [Fixtures.BramFirstName],
    });
    assert.equal(carriageBeats.length, Fixtures.Two);
    assert.equal(carriageBeats[Fixtures.One].text, Fixtures.CarriageExpected);

    const carriageTrailingBeats = NarratorBeatSplitter.parse(Fixtures.CarriageTrailing, {
      blockedSpeakers: [Fixtures.BramFirstName],
    });
    assert.equal(carriageTrailingBeats.length, Fixtures.One);
    assert.equal(carriageTrailingBeats[Fixtures.Zero].text, Fixtures.TrailingExpected);

    const allowedAbsentBeats = NarratorBeatSplitter.parse(Fixtures.AbsentWalkOnInput, {
      blockedSpeakers: [Fixtures.BramFirstName],
    });
    assert.equal(allowedAbsentBeats.length, Fixtures.Two);
    assert.equal(allowedAbsentBeats[Fixtures.One].speakerName, Fixtures.CorinName);
  });
});

describe('TurnEngine Ensemble cast-alias guard', () => {
  it('blocks in-scene cast alias @Bram: from Narrator while running Bram Oakhart brain once and allowing absent walk-on names', async () => {
    const fixture = createCampaignFixture();
    const { store, campaign, bram } = fixture;
    try {
      const directorPlanText = [
        `<scene changed="${Director.Settings.Bool.No}">${Fixtures.LocationInn} | day 1 | ${Fixtures.TimeEvening} | ${SceneType.Public}</scene>`,
        `<situation>${Fixtures.SituationNote}</situation>`,
        `<input>${Director.Settings.InputKind.PlayerTag}</input>`,
        `<offscreen to="${Fixtures.DariusSlug}">${Fixtures.LocationDock}</offscreen>`,
        `<offscreen to="${Fixtures.CorinSlug}">${Fixtures.LocationDock}</offscreen>`,
        '<walkons enter="" leave=""/>',
        `<encounter accepted="${Director.Settings.Bool.No}"></encounter>`,
        `<pacing>${Director.Settings.Pacing.FocusedOne}</pacing>`,
        `<narrator>${Fixtures.TurnFiveNarratorDirective}</narrator>`,
        `<direction to="${Fixtures.BramSlug}" reacting="${Director.Settings.ReactingPlayer}">${Fixtures.TurnFiveBeatGoal}</direction>`,
        `<style>${Director.Settings.EmptyText}</style>`,
      ].join(Fixtures.LineSeparator);

      const bramBrainReply = [
        '<thoughts>',
        Fixtures.TurnFiveBrainThoughts,
        '</thoughts>',
        '<reply>',
        Fixtures.TurnFiveBramReply,
        '</reply>',
      ].join(Fixtures.LineSeparator);

      const { client, calls } = createScriptedClient(
        [
          { text: directorPlanText },
          { type: Fixtures.StreamType, text: Fixtures.TurnFiveNarratorText },
          { type: Fixtures.StreamType, text: bramBrainReply },
        ],
        { store },
      );

      const scribeService = new ScribeService({ store });
      const engine = new TurnEngine({
        store,
        client,
        scribeService,
        modelCatalog: createNullCatalog(),
      });
      const emittedEvents = [];

      const result = await engine.runTurn({
        campaignId: campaign.id,
        text: Fixtures.TurnFiveUserText,
        mode: TurnMode.Normal,
        /**
         * @param {object} event
         * @returns {void}
         */
        onEvent: (event) => {
          emittedEvents.push(event);
        },
      });

      assert.equal(calls.length, Fixtures.Three);
      const narratorSystemPrompt = calls[Fixtures.One].messages[Fixtures.Zero].content;
      assert.equal(narratorSystemPrompt.includes(Fixtures.BramFullName), true);
      assert.equal(narratorSystemPrompt.includes(Fixtures.BramFirstName), true);

      const streamedDeltas = emittedEvents
        .filter((event) => event.type === TurnEngine.Settings.Event.BeatDelta)
        .map((event) => event.payload);
      assert.equal(
        streamedDeltas.some((packet) => packet.speakerName === Fixtures.BramFirstName && packet.beatIndex === Fixtures.One),
        false,
      );

      const storedBramWalkOnBeats = result.assistantTurn.beats.filter(
        (beat) => beat.characterId === null && beat.speakerName.toLowerCase() === Fixtures.BramLower,
      );
      assert.equal(storedBramWalkOnBeats.length, Fixtures.Zero);

      const storedBramBrainBeats = result.assistantTurn.beats.filter((beat) => beat.characterId === bram.id);
      assert.equal(storedBramBrainBeats.length, Fixtures.One);
      assert.equal(result.assistantTurn.beats[Fixtures.Zero].text, Fixtures.TurnFiveNarratorCleanOne);
      assert.equal(result.assistantTurn.beats[Fixtures.One].text, Fixtures.TurnFiveNarratorCleanTwo);
    } finally {
      store.close();
    }
  });

  it('allows a walk-on NPC whose name matches an absent cast member when that cast member is offscreen', async () => {
    const fixture = createCampaignFixture();
    const { store, campaign } = fixture;
    try {
      const directorPlanText = [
        `<scene changed="${Director.Settings.Bool.No}">${Fixtures.LocationInn} | day 1 | ${Fixtures.TimeEvening} | ${SceneType.Public}</scene>`,
        `<situation>${Fixtures.SituationNote}</situation>`,
        `<input>${Director.Settings.InputKind.PlayerTag}</input>`,
        `<offscreen to="${Fixtures.DariusSlug}">${Fixtures.LocationDock}</offscreen>`,
        `<offscreen to="${Fixtures.CorinSlug}">${Fixtures.LocationDock}</offscreen>`,
        '<walkons enter="" leave=""/>',
        `<encounter accepted="${Director.Settings.Bool.No}"></encounter>`,
        `<pacing>${Director.Settings.Pacing.FocusedOne}</pacing>`,
        `<narrator>${Fixtures.TurnFiveNarratorDirective}</narrator>`,
        `<direction to="${Fixtures.BramSlug}" reacting="${Director.Settings.ReactingPlayer}">${Fixtures.TurnFiveBeatGoal}</direction>`,
        `<style>${Director.Settings.EmptyText}</style>`,
      ].join(Fixtures.LineSeparator);

      const bramBrainReply = [
        '<thoughts>',
        Fixtures.TurnFiveBrainThoughts,
        '</thoughts>',
        '<reply>',
        Fixtures.TurnFiveBramReply,
        '</reply>',
      ].join(Fixtures.LineSeparator);

      const { client } = createScriptedClient(
        [
          { text: directorPlanText },
          { type: Fixtures.StreamType, text: Fixtures.AbsentWalkOnInput },
          { type: Fixtures.StreamType, text: bramBrainReply },
        ],
        { store },
      );

      const scribeService = new ScribeService({ store });
      const engine = new TurnEngine({
        store,
        client,
        scribeService,
        modelCatalog: createNullCatalog(),
      });

      const result = await engine.runTurn({
        campaignId: campaign.id,
        text: Fixtures.TurnFiveUserText,
        mode: TurnMode.Normal,
      });

      const corinWalkOn = result.assistantTurn.beats.find(
        (beat) => beat.characterId === null && beat.speakerName === Fixtures.CorinName,
      );
      assert.ok(corinWalkOn);
    } finally {
      store.close();
    }
  });
});

describe('ScribeService absent-cast collision guard', () => {
  it('blocks false Master Vane -> Darius Vane alias and cascading Fact/Change/Refine/End/Told while leaving non-cast Vane and tellPreview intact', async () => {
    const fixture = createCampaignFixture();
    const { store, campaign, frost, bram, darius, corin } = fixture;
    try {
      const log = ScribeLogCore.create();
      let state = ScribeReplay.run(log, Fixtures.EmptyList);
      for (const entry of [
        { subjectId: frost.scribeSubjectId, name: frost.name, aliases: frost.aliases },
        { subjectId: bram.scribeSubjectId, name: bram.name, aliases: bram.aliases },
        { subjectId: darius.scribeSubjectId, name: darius.name, aliases: darius.aliases },
        { subjectId: corin.scribeSubjectId, name: corin.name, aliases: corin.aliases },
      ]) {
        ScribeLogCore.syncCharacterSubject(log, state, {
          subjectId: entry.subjectId,
          name: entry.name,
          aliases: entry.aliases,
          kind: ScribeCategory.SubjectKinds.Character,
        });
        state = ScribeReplay.run(log, Fixtures.EmptyList);
      }
      ScribeLogCore.rule(log, state, {
        type: ScribeLogCore.Ruling.AddFact,
        subject: darius.scribeSubjectId,
        category: Fixtures.CategoryLocation,
        target: null,
        text: Fixtures.SouthPierText,
        hidden: false,
        cite: null,
        position: Fixtures.Zero,
      });
      state = ScribeReplay.run(log, Fixtures.EmptyList);
      ScribeLogCore.rule(log, state, {
        type: ScribeLogCore.Ruling.AddFact,
        subject: darius.scribeSubjectId,
        category: Fixtures.CategoryBackground,
        target: null,
        text: Fixtures.SaltBarrelsText,
        hidden: true,
        cite: null,
        position: Fixtures.Zero,
      });
      state = ScribeReplay.run(log, Fixtures.EmptyList);
      ScribeLogCore.rule(log, state, {
        type: ScribeLogCore.Ruling.AddFact,
        subject: darius.scribeSubjectId,
        category: Fixtures.CategoryRole,
        target: null,
        text: Fixtures.NightCourierText,
        hidden: false,
        cite: null,
        position: Fixtures.Zero,
      });
      store.saveScribeBook(campaign.id, {
        bookJson: JSON.stringify(log),
        lastTurnSeq: Fixtures.Zero,
        dirty: false,
      });

      const sceneBeforeAbsentDarius = {
        sceneNumber: Fixtures.One,
        day: Fixtures.One,
        timeLabel: Fixtures.TimeEvening,
        location: Fixtures.LocationInn,
        sceneType: SceneType.Public,
        presentIds: [frost.id, bram.id],
        remoteIds: Fixtures.EmptyList,
        offscreenNotes: { [Fixtures.DariusSlug]: Fixtures.LocationDock },
        activeWalkOns: Fixtures.EmptyList,
      };

      const pair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: Fixtures.PlayerReplyPrompt,
          sceneNumber: Fixtures.One,
          witnessIds: [frost.id, bram.id, darius.id],
          sceneStateBefore: sceneBeforeAbsentDarius,
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: frost.id,
          speakerName: frost.name,
          text: Fixtures.PlayerReplyPrompt,
          witnessIds: [frost.id, bram.id],
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: Fixtures.TurnSevenNarratorText,
          sceneNumber: Fixtures.One,
          witnessIds: [frost.id, bram.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: SpeakerType.label(SpeakerType.Narrator),
            text: Fixtures.TurnSevenNarratorText,
            witnessIds: [frost.id, bram.id],
          },
        ],
        nextSceneState: sceneBeforeAbsentDarius,
      });
      const turnSeq = pair.assistantTurn.seq;

      const { client } = createScriptedClient(
        [
          [
            Fixtures.ScribeSubjectHeader,
            `${Fixtures.NonCastVaneLabel} | character`,
            Fixtures.ScribeNamesHeader,
            `${Fixtures.MasterVaneName} | ${Fixtures.DariusFullName} | #${turnSeq}`,
            Fixtures.ScribeFactsHeader,
            `${Fixtures.DariusFullName} | ${Fixtures.CategoryLocation} | ${Fixtures.HarborLocation} | #${turnSeq}`,
            `${Fixtures.BramFullName} | relation to ${Fixtures.DariusFullName} | owes him coin | #${turnSeq}`,
            `${Fixtures.NonCastVaneLabel} | ${Fixtures.CategoryRole} | ${Fixtures.HarborNote} | #${turnSeq}`,
            Fixtures.ScribeChangesHeader,
            `F1 | ${Fixtures.DariusFullName} | ${Fixtures.CategoryLocation} | ${Fixtures.HarborLocation} | #${turnSeq}`,
            `F3 | ${Fixtures.DariusFullName} | ${Fixtures.CategoryRole} | FULLER: night courier at south pier | #${turnSeq}`,
            `F1 | ${Fixtures.DariusFullName} | ${Fixtures.CategoryLocation} | ENDED: left town | #${turnSeq}`,
            Fixtures.ScribeToldHeader,
            `F2 | ${Fixtures.DariusFullName} | ${Fixtures.BramFullName} | #${turnSeq}`,
          ].join(Fixtures.LineSeparator),
          Fixtures.TellReply,
        ],
        { store },
      );

      const scribeService = new ScribeService({ store, client });
      assert.equal(ScribeAnalyzer.StoryPrompt.includes(Fixtures.MasterVaneName), true);

      await scribeService.updateMemory({ campaignId: campaign.id });
      const afterUpdate = scribeService.loadState(campaign.id);

      const dariusSubject = afterUpdate.state.subjects.find((subject) => subject.id === darius.scribeSubjectId);
      assert.ok(dariusSubject);
      assert.equal(dariusSubject.aka.includes(Fixtures.MasterVaneName), false);

      const dariusLocationFact = afterUpdate.state.facts.find(
        (fact) => fact.subject === darius.scribeSubjectId && fact.category === Fixtures.CategoryLocation,
      );
      assert.ok(dariusLocationFact);
      assert.equal(dariusLocationFact.text, Fixtures.SouthPierText);
      assert.equal(dariusLocationFact.ended, null);

      const dariusRoleFact = afterUpdate.state.facts.find(
        (fact) => fact.subject === darius.scribeSubjectId && fact.category === Fixtures.CategoryRole,
      );
      assert.equal(dariusRoleFact.text, Fixtures.NightCourierText);

      const dariusSecretFact = afterUpdate.state.facts.find(
        (fact) => fact.subject === darius.scribeSubjectId && fact.category === Fixtures.CategoryBackground,
      );
      assert.equal(dariusSecretFact.told.includes(bram.scribeSubjectId), false);

      const bramRelationToDarius = afterUpdate.state.facts.find(
        (fact) => fact.subject === bram.scribeSubjectId && fact.target === darius.scribeSubjectId,
      );
      assert.equal(bramRelationToDarius, undefined);

      const nonCastVane = afterUpdate.state.subjects.find(
        (subject) => subject.label === Fixtures.NonCastVaneLabel,
      );
      assert.ok(nonCastVane);
      const nonCastFact = afterUpdate.state.facts.find(
        (fact) => fact.subject === nonCastVane.id && fact.text === Fixtures.HarborNote,
      );
      assert.ok(nonCastFact);

      const tellResult = await scribeService.tellPreview({
        campaignId: campaign.id,
        instruction: Fixtures.TellInstruction,
      });
      assert.equal(tellResult.operations.length, Fixtures.One);
      assert.equal(tellResult.refused.length, Fixtures.Zero);
    } finally {
      store.close();
    }
  });

  it('does not count away beats or raw turn.witnessIds as in-scene presence', async () => {
    const fixture = createCampaignFixture();
    const { store, campaign, frost, bram, darius } = fixture;
    try {
      seedScribeBook(store, campaign.id, [
        { subjectId: frost.scribeSubjectId, name: frost.name, aliases: frost.aliases },
        { subjectId: bram.scribeSubjectId, name: bram.name, aliases: bram.aliases },
        { subjectId: darius.scribeSubjectId, name: darius.name, aliases: darius.aliases },
      ]);

      const sceneBefore = {
        sceneNumber: Fixtures.One,
        day: Fixtures.One,
        timeLabel: Fixtures.TimeEvening,
        location: Fixtures.LocationInn,
        sceneType: SceneType.Public,
        presentIds: [frost.id, bram.id],
        remoteIds: Fixtures.EmptyList,
        offscreenNotes: { [Fixtures.DariusSlug]: Fixtures.LocationDock },
        activeWalkOns: Fixtures.EmptyList,
      };

      const pair = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: Fixtures.AwayBeatText,
          sceneNumber: Fixtures.One,
          witnessIds: [frost.id, bram.id, darius.id],
          sceneStateBefore: sceneBefore,
        },
        userBeat: {
          speakerType: SpeakerType.Character,
          characterId: darius.id,
          speakerName: darius.name,
          text: Fixtures.AwayDariusPrompt,
          witnessIds: [frost.id, darius.id],
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: Fixtures.TurnSevenNarratorText,
          sceneNumber: Fixtures.One,
          witnessIds: [frost.id, bram.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: SpeakerType.label(SpeakerType.Narrator),
            text: Fixtures.TurnSevenNarratorText,
            witnessIds: [frost.id, bram.id],
          },
        ],
        nextSceneState: sceneBefore,
      });

      const userSeq = pair.userTurn.seq;
      const assistantSeq = pair.assistantTurn.seq;
      const { client } = createScriptedClient(
        [
          [
            Fixtures.ScribeNamesHeader,
            `${Fixtures.MasterVaneName} | ${Fixtures.DariusFullName} | #${userSeq}`,
            `${Fixtures.MasterVaneName} | ${Fixtures.DariusFullName} | #${assistantSeq}`,
            Fixtures.ScribeFactsHeader,
            `${Fixtures.DariusFullName} | ${Fixtures.CategoryLocation} | ${Fixtures.HarborLocation} | #${userSeq}`,
            `${Fixtures.DariusFullName} | ${Fixtures.CategoryLocation} | ${Fixtures.HarborLocation} | #${assistantSeq}`,
            `${Fixtures.BramFullName} | ${Fixtures.CategoryRole} | ${Fixtures.BlacksmithText} | #${assistantSeq}`,
          ].join(Fixtures.LineSeparator),
        ],
        { store },
      );

      const scribeService = new ScribeService({ store, client });
      await scribeService.updateMemory({ campaignId: campaign.id });
      const loaded = scribeService.loadState(campaign.id);
      const dariusSubject = loaded.state.subjects.find((subject) => subject.id === darius.scribeSubjectId);
      assert.equal(dariusSubject.aka.includes(Fixtures.MasterVaneName), false);
      assert.equal(
        loaded.state.facts.some((fact) => fact.subject === darius.scribeSubjectId),
        false,
      );
      assert.equal(
        loaded.state.facts.some((fact) => fact.subject === bram.scribeSubjectId && fact.text === Fixtures.BlacksmithText),
        true,
      );
    } finally {
      store.close();
    }
  });

  it('allows aliases when cast character is present and preserves cross-turn explicit mention into pronoun follow-up', async () => {
    const fixture = createCampaignFixture();
    const { store, campaign, frost, bram, darius } = fixture;
    try {
      seedScribeBook(store, campaign.id, [
        { subjectId: frost.scribeSubjectId, name: frost.name, aliases: frost.aliases },
        { subjectId: bram.scribeSubjectId, name: bram.name, aliases: bram.aliases },
        { subjectId: darius.scribeSubjectId, name: darius.name, aliases: darius.aliases },
      ]);

      const absentScene = {
        sceneNumber: Fixtures.One,
        day: Fixtures.One,
        timeLabel: Fixtures.TimeEvening,
        location: Fixtures.LocationInn,
        sceneType: SceneType.Public,
        presentIds: [frost.id, bram.id],
        remoteIds: Fixtures.EmptyList,
        offscreenNotes: { [Fixtures.DariusSlug]: Fixtures.LocationDock },
        activeWalkOns: Fixtures.EmptyList,
      };
      const presentScene = {
        ...absentScene,
        presentIds: [frost.id, bram.id, darius.id],
        offscreenNotes: {},
      };

      const pairOne = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: Fixtures.AskDariusText,
          sceneNumber: Fixtures.One,
          witnessIds: [frost.id, bram.id],
          sceneStateBefore: absentScene,
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: frost.id,
          speakerName: frost.name,
          text: Fixtures.AskDariusText,
          witnessIds: [frost.id, bram.id],
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: Fixtures.TurnEightPronounText,
          sceneNumber: Fixtures.One,
          witnessIds: [frost.id, bram.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: SpeakerType.label(SpeakerType.Narrator),
            text: Fixtures.TurnEightPronounText,
            witnessIds: [frost.id, bram.id],
          },
        ],
        nextSceneState: absentScene,
      });

      const pairTwo = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: Fixtures.WalkPierText,
          sceneNumber: Fixtures.Two,
          witnessIds: [frost.id, bram.id, darius.id],
          sceneStateBefore: presentScene,
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: frost.id,
          speakerName: frost.name,
          text: Fixtures.WalkPierText,
          witnessIds: [frost.id, bram.id, darius.id],
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: Fixtures.TurnSeventeenText,
          sceneNumber: Fixtures.Two,
          witnessIds: [frost.id, bram.id, darius.id],
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: SpeakerType.label(SpeakerType.Narrator),
            text: Fixtures.TurnSeventeenText,
            witnessIds: [frost.id, bram.id, darius.id],
          },
        ],
        nextSceneState: presentScene,
      });

      const crossTurnSeq = pairOne.assistantTurn.seq;
      const presentAliasSeq = pairTwo.assistantTurn.seq;

      const { client } = createScriptedClient(
        [
          [
            Fixtures.ScribeNamesHeader,
            `${Fixtures.DariusAlias} | ${Fixtures.DariusFullName} | #${presentAliasSeq}`,
            Fixtures.ScribeFactsHeader,
            `${Fixtures.DariusFullName} | ${Fixtures.CategoryLocation} | ${Fixtures.HarborLocation} | #${crossTurnSeq}`,
          ].join(Fixtures.LineSeparator),
        ],
        { store },
      );

      const scribeService = new ScribeService({ store, client });
      await scribeService.updateMemory({ campaignId: campaign.id });
      const loaded = scribeService.loadState(campaign.id);

      const dariusSubject = loaded.state.subjects.find((subject) => subject.id === darius.scribeSubjectId);
      assert.equal(dariusSubject.aka.includes(Fixtures.DariusAlias), true);
      assert.equal(
        loaded.state.facts.some(
          (fact) => fact.subject === darius.scribeSubjectId && fact.text === Fixtures.HarborLocation,
        ),
        true,
      );
    } finally {
      store.close();
    }
  });
});
