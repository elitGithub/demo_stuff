import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { BrainRoundService } from '../src/brain/BrainRoundService.mjs';
import { HistoryWindow } from '../src/engine/HistoryWindow.mjs';
import { PlayerMessageReader } from '../src/engine/PlayerMessageReader.mjs';
import { RequestBudget } from '../src/engine/RequestBudget.mjs';
import { SceneImageService } from '../src/engine/SceneImageService.mjs';
import { StorySlice } from '../src/engine/StorySlice.mjs';
import { StreetLifeDealer } from '../src/engine/StreetLifeDealer.mjs';
import { TurnEngine } from '../src/engine/TurnEngine.mjs';
import { PedantService } from '../src/scribe/PedantService.mjs';
import { ScribeAnalyzer } from '../src/scribe/ScribeAnalyzer.mjs';
import { ScribeIntakeAdapter } from '../src/scribe/ScribeIntakeAdapter.mjs';
import { ScribeKnowledge } from '../src/scribe/ScribeKnowledge.mjs';
import { ScribeService } from '../src/scribe/ScribeService.mjs';
import { ConflictError } from '../src/store/ConflictError.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { AvatarToken } from '../src/store/enums/AvatarToken.mjs';
import { AmbienceCadence } from '../src/store/enums/AmbienceCadence.mjs';
import { BusyLevel } from '../src/store/enums/BusyLevel.mjs';
import { CampaignType } from '../src/store/enums/CampaignType.mjs';
import { CharacterTier } from '../src/store/enums/CharacterTier.mjs';
import { EncounterNpcPresence } from '../src/store/enums/EncounterNpcPresence.mjs';
import { EntryKind } from '../src/store/enums/EntryKind.mjs';
import { FlashbackMode } from '../src/store/enums/FlashbackMode.mjs';
import { ImageAspectRatio } from '../src/store/enums/ImageAspectRatio.mjs';
import { SceneSetting } from '../src/store/enums/SceneSetting.mjs';
import { SceneType } from '../src/store/enums/SceneType.mjs';
import { SpeakerType } from '../src/store/enums/SpeakerType.mjs';
import { SpendStage } from '../src/store/enums/SpendStage.mjs';
import { TurnMode } from '../src/store/enums/TurnMode.mjs';
import { TurnRole } from '../src/store/enums/TurnRole.mjs';
import { VisualStylePreset } from '../src/store/enums/VisualStylePreset.mjs';
import { createFakeModelCatalog } from './support/createFakeModelCatalog.mjs';

const Suite = Object.freeze({
  InMemoryDb: ':memory:',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  Five: 5,
  MaxTurns: 12,
  HighContext: 128000,
  ReplyReserve: 2000,
  CharsPerToken: 4,
  ThirtyMinutes: 30,
  NoOdds: 0,
  ScribeIntervalTen: 10,
  BookPassIntervalOne: 1,
  EmptyText: '',
  LineSeparator: '\n',
  FunctionType: 'function',
  PromptTokens: 100,
  CompletionTokens: 40,
  CostUsd: 0.001,
  PacingFocusedOne: 'focused_one',
  PacingNarratorOnly: 'narrator_only',
  YesText: 'yes',
  NoText: 'no',
  TimeNight: 'Night',
  DefaultNarratorBeat: 'Describe the beat clearly.',
  DefaultDirectionReply: 'Respond naturally in scene.',
  FlashbackTranscriptTag: '<flashback_transcript>',
  TralliskaKeyPhrase: 'split the key now',
  ScribeEmptyFactsReply: '=== FACTS\n(none)',
  ScribeSubjectsHeader: '=== SUBJECTS',
  ScribeFactsHeader: '=== FACTS',
  ScribeKindCharacter: 'character',
  ScribeCategoryBackground: 'background',
  ScribeHiddenTag: 'hidden',
  ScribeSeqTwo: '#2',
  SituationTold: 'Frost confronts Yeralina and Tralliska beside the obelisk.',
  NarratorBeatTold: 'Describe Yeralina and the courtyard snow.',
  NarratorBeatPrivate: 'Play the private memory.',
  NarratorBeatPresent: 'Return to the quiet vault.',
  SituationSolo: 'Solo beat unfolds cleanly.',
  NarratorBeatSolo: 'Play the solo scene.',
  SituationNpcOnly: 'Lysandra stands on the old parapet.',
  NarratorBeatNpcOnly: 'Describe the parapet wind.',
  SituationHeader: 'Torches flare across the Great Hall.',
  NarratorBeatHeader: 'Describe the Great Hall.',
  SituationRegen: 'Tralliska and Gorr hold the snow-choked gate.',
  NarratorBeatRegen: 'Gorr hefts his blade.',
  SituationBriefFlashback: 'A brief flashback scene.',
  ModelDirector: 'openrouter/director-test',
  ModelComposer: 'openrouter/composer-test',
  ModelMain: 'openrouter/main-test',
  ModelRecurring: 'openrouter/recurring-test',
  ModelScribe: 'openrouter/scribe-test',
  ModelPedant: 'openrouter/pedant-test',
  ModelMuse: 'openrouter/muse-test',
  ModelBrain: 'openrouter/brain-test',
  ModelBookPass: 'openrouter/bookpass-test',
  CampaignTitle: 'Glass Vault Saga',
  SoloCampaignTitle: 'Solo Relic Hunt',
  Premise: 'An ancient seal weakens beneath the obsidian mountain.',
  PresentLocation: 'The Glass-Fissure Vault',
  NextPresentLocation: 'The Upper Sanctuary',
  FlashbackLocation: 'Citadel Courtyard',
  HeaderNewLocation: 'Great Hall',
  EraLabel: 'Year 3465 — Before the Schism',
  FlashbackHeaderText: 'Flashback (Year 3465 — Before the Schism)',
  TimeDayOneText: 'Day 1',
  DayMonday: 'Monday',
  TimeAfternoon: 'Afternoon',
  FlashbackFrameTag: '<flashback_frame>',
  AwaySuffix: '(away, not in the scene)',
  NotInSceneSuffix: '(not in the scene before this line)',
  FrostSlug: 'frost',
  FrostName: 'Frost Stormcrown',
  LysandraSlug: 'lysandra',
  LysandraName: 'Lysandra',
  TarynSlug: 'taryn',
  TarynName: 'Taryn',
  MorwenSlug: 'morwen',
  MorwenName: 'Morwen',
  SylphiraSlug: 'sylphira',
  SylphiraName: 'Sylphira',
  TralliskaSlug: 'tralliska',
  TralliskaName: 'Tralliska',
  ClaraSlug: 'clara',
  ClaraName: 'Inquisitor Clara',
  YeralinaName: 'Yeralina',
  YeralinaHandle: 'yeralina',
  LordEdricHandle: 'lord-edric',
  GorrHandle: 'gorr-the-red',
  VaultGuardHandle: 'vault-guard',
  VaultGuardName: 'Vault Guard',
  CourierHandle: 'watch-courier',
  CourierName: 'Watch Courier',
  WardenHandle: 'old-warden',
  WardenName: 'Old Warden',
  HookText: 'A rival faction plots to raid the vault.',
  PrivateSentinel: 'PRIVATE_FLASHBACK_SENTINEL_OMEGA',
  PresentSentinel: 'PRESENT_TIMELINE_SENTINEL_ALPHA',
  FlashbackSentinel: 'FLASHBACK_TIMELINE_SENTINEL_BETA',
  PresentImagePrompt: 'A crystalline vault lit by cold blue runes.',
  Base64Webp: 'UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAwA0JaQAA3AA/vuUAAA=',
  MimeWebp: 'image/webp',
  ImageWidth: 512,
  ImageHeight: 512,
  TurnInputTold:
    'I step into the snow beside the cracked obelisk.\n@Yeralina: "The seal will not hold another winter, Frost."\n@Tralliska: "Then split the key now before the elders arrive."',
  TurnInputPrivate:
    'I remember PRIVATE_FLASHBACK_SENTINEL_OMEGA echoing across the frozen courtyard.',
  TurnInputPresentNext: 'I glance around the vault and steady my breathing.',
  TurnInputSoloFlashback: 'I inspect the cracked obelisk in the old courtyard.',
  TurnInputSoloPresent: 'I check the present-day vault hinges carefully.',
  TurnInputNpcOnlyBare: 'I step forward and interrupt the council.',
  TurnInputNpcOnlyNarration: '@: Cold wind sweeps across the ancient parapet.',
  TurnInputNpcOnlyWalkOn: '@Lord Edric: "Hold the outer gate until dawn."',
  TurnInputHeaderLocation: '*[Day 5, Night, Great Hall]*\n@: Torches flare along the vaulted stone.',
  TurnInputRegenFlashback: '@Tralliska: "Stand firm."\n@Gorr the Red: "I shall defeat the giant!"',
  TurnInputSceneAdvance: 'We climb the spiral stair and enter The Upper Sanctuary.',
  NarratorFlashbackText: 'Snow drifts between the basalt pillars as Yeralina raises the runic key.',
  NarratorPresentText: 'Dust settles along the fractured glass walls of the vault.',
  NarratorSoloText: 'The courtyard wind whistles past the obsidian arch.',
  CharacterReplyTralliska: '<thoughts>We have seconds left.</thoughts><reply>"Give me the eastern shard," Tralliska says sharply.</reply><next>none</next>',
  CharacterReplyLysandra: '<thoughts>Keep steady.</thoughts><reply>"We are listening," Lysandra murmurs.</reply><next>none</next>',
  SummarizerValidResponse:
    '<bridge>Frost lets the memory settle, his voice trailing off as the cold air of The Glass-Fissure Vault closes back around Lysandra, Taryn, Morwen, and Sylphira.</bridge>\n<knowledge>Frost recounted confronting Yeralina and Tralliska in the Citadel Courtyard when the runic vault key was split before the Schism.</knowledge>',
  ScribeToldFactFrostKnown: 'The runic vault key was split in half inside the Citadel Courtyard.',
  ScribeToldFactHidden: 'Yeralina concealed a spare master sigil under her cloak without Frost noticing.',
  ScribePrivateFact: 'Frost hid a cracked opal shard beneath the frozen stone.',
  ScribePrivateSecretMarker: 'cracked opal shard',
  PedantNoneReply: '(none)',
  BrainRoundNoneReply: '<none/>',
  BrainFlashbackPrefix: '[Past flashback — do not overwrite present-day status/wants]',
  ScribeFlashbackMarker: '[FLASHBACK — past event]',
  ImageDraftXml:
    '<depicted_characters>Frost Stormcrown</depicted_characters>\n<camera>Medium wide shot across the snow-dusted courtyard.</camera>\n<subjects>Frost stands left of center facing the ancient obelisk.</subjects>\n<setting>Citadel Courtyard ringed by basalt arches.</setting>\n<lighting>Pale winter overcast light.</lighting>',
  FinishStop: 'stop',
  DirectorPlanPrivateSituation: 'PRIVATE_FLASHBACK_SENTINEL_OMEGA grips the ancient courtyard.',
  DirectorPlanPresentSituation: 'The party regroups inside the vault.',
  DirectorPlanSanctuarySituation: 'The party arrives in The Upper Sanctuary.',
});

/**
 * @param {{location: string, sceneChanged?: boolean, day?: number, timeLabel?: string, situation: string, responders?: ReadonlyArray<string>, pacing?: string, narrator?: string}} options
 * @returns {string}
 */
function buildDirectorXml({
  location,
  sceneChanged = false,
  day = Suite.One,
  timeLabel = Suite.TimeAfternoon,
  situation,
  responders = [],
  pacing = responders.length > Suite.Zero ? Suite.PacingFocusedOne : Suite.PacingNarratorOnly,
  narrator = Suite.DefaultNarratorBeat,
}) {
  const directionLines = responders.map(
    (slug) => `<direction to="${slug}" reacting="player">${Suite.DefaultDirectionReply}</direction>`,
  );
  return [
    `<scene changed="${sceneChanged ? Suite.YesText : Suite.NoText}">${location} | day ${day} | ${timeLabel} | private</scene>`,
    '<duration>short</duration>',
    '<busy>sparse</busy>',
    '<setting>indoors</setting>',
    `<situation>${situation}</situation>`,
    '<input>player</input>',
    '<encounter accepted="no"></encounter>',
    `<pacing>${pacing}</pacing>`,
    `<narrator>${narrator}</narrator>`,
    ...directionLines,
    '<style>none</style>',
  ].join(Suite.LineSeparator);
}

/**
 * @param {SqliteStore} store
 * @returns {void}
 */
function configureModels(store) {
  store.updateSettings({
    models: {
      director: Suite.ModelDirector,
      composer: Suite.ModelComposer,
      main: Suite.ModelMain,
      recurring: Suite.ModelRecurring,
      scribe: Suite.ModelScribe,
      pedant: Suite.ModelPedant,
      muse: Suite.ModelMuse,
      brainRound: Suite.ModelBrain,
      bookPass: Suite.ModelBookPass,
    },
    pedantEnabled: true,
    scribeInterval: Suite.ScribeIntervalTen,
    bookPassInterval: Suite.BookPassIntervalOne,
  });
}

/**
 * @param {{onComplete: (request: object) => string, onStream?: (request: object) => string}} handlers
 * @returns {{complete: (request: object) => Promise<object>, stream: (request: object) => Promise<object>, generateImage: () => Promise<object>, completeCalls: Array<object>, streamCalls: Array<object>}}
 */
function createRecordingClient({ onComplete, onStream = null }) {
  const completeCalls = [];
  const streamCalls = [];

  return {
    completeCalls,
    streamCalls,
    async complete(request) {
      completeCalls.push(request);
      const text = onComplete(request);
      return {
        text,
        truncated: false,
        spendId: null,
        usage: {
          promptTokens: Suite.PromptTokens,
          completionTokens: Suite.CompletionTokens,
          costUsd: Suite.CostUsd,
        },
        refused: false,
        refusal: null,
        finishReason: Suite.FinishStop,
      };
    },
    async stream(request) {
      streamCalls.push(request);
      const text = onStream !== null ? onStream(request) : Suite.NarratorPresentText;
      if (typeof request.onDelta === Suite.FunctionType) {
        await request.onDelta(text);
      }
      return {
        text,
        truncated: false,
        spendId: null,
        refused: false,
        refusal: null,
        finishReason: Suite.FinishStop,
      };
    },
    async generateImage() {
      return { images: [] };
    },
  };
}

/**
 * @param {SqliteStore} store
 * @returns {object}
 */
function seedEnsembleCampaign(store) {
  configureModels(store);
  const campaign = store.createCampaign({
    title: Suite.CampaignTitle,
    premise: Suite.Premise,
    campaignType: CampaignType.Ensemble,
    encounterPublicOdds: Suite.NoOdds,
    encounterPrivateOdds: Suite.NoOdds,
    scribeInterval: Suite.ScribeIntervalTen,
    timeRollOdds: Suite.NoOdds,
    autoAdvanceClock: false,
  });
  const frost = store.createCharacter(campaign.id, {
    slug: Suite.FrostSlug,
    name: Suite.FrostName,
    isPlayer: true,
    tier: CharacterTier.Main,
    avatarToken: AvatarToken.Sun,
  });
  const lysandra = store.createCharacter(campaign.id, {
    slug: Suite.LysandraSlug,
    name: Suite.LysandraName,
    tier: CharacterTier.Main,
    avatarToken: AvatarToken.Moon,
  });
  const taryn = store.createCharacter(campaign.id, {
    slug: Suite.TarynSlug,
    name: Suite.TarynName,
    tier: CharacterTier.Main,
    avatarToken: AvatarToken.Leaf,
  });
  const morwen = store.createCharacter(campaign.id, {
    slug: Suite.MorwenSlug,
    name: Suite.MorwenName,
    tier: CharacterTier.Main,
    avatarToken: AvatarToken.Flame,
  });
  const sylphira = store.createCharacter(campaign.id, {
    slug: Suite.SylphiraSlug,
    name: Suite.SylphiraName,
    tier: CharacterTier.Main,
    avatarToken: AvatarToken.Wave,
  });
  const tralliska = store.createCharacter(campaign.id, {
    slug: Suite.TralliskaSlug,
    name: Suite.TralliskaName,
    tier: CharacterTier.Main,
    avatarToken: AvatarToken.Star,
  });
  const clara = store.createCharacter(campaign.id, {
    slug: Suite.ClaraSlug,
    name: Suite.ClaraName,
    tier: CharacterTier.Recurring,
    avatarToken: AvatarToken.Shield,
  });
  const presentIds = [frost.id, lysandra.id, taryn.id, morwen.id, sylphira.id];
  const updatedCampaign = store.updateCampaign(campaign.id, {
    playerCharacterId: frost.id,
    sceneState: {
      sceneNumber: Suite.Three,
      day: Suite.One,
      timeLabel: Suite.TimeAfternoon,
      slotMinutes: Suite.ThirtyMinutes,
      dayOfWeek: Suite.DayMonday,
      location: Suite.PresentLocation,
      sceneType: SceneType.Private,
      busyLevel: BusyLevel.Empty,
      setting: SceneSetting.Indoors,
      presentIds,
      remoteIds: [],
    },
  });
  return {
    campaign: updatedCampaign,
    frost,
    lysandra,
    taryn,
    morwen,
    sylphira,
    tralliska,
    clara,
    presentIds,
  };
}

/**
 * @param {object} request
 * @returns {string}
 */
function flattenRequestMessages(request) {
  return request.messages.map((message) => message.content).join(Suite.LineSeparator);
}

describe('Flashback Mode — TurnEngine, Prompts, Isolation & Services', () => {
  it('runs a full Ensemble Told flashback with @Name auto-join, walk-on auto-seed, knowledge entries, and POV-scoped Scribe widening', async () => {
    const store = new SqliteStore(Suite.InMemoryDb);
    const catalog = createFakeModelCatalog().catalog;
    try {
      const fixture = seedEnsembleCampaign(store);
      store.createCampaignHook(fixture.campaign.id, { text: Suite.HookText });

      const client = createRecordingClient({
        onComplete: (request) => {
          if (request.stage === SpendStage.Director) {
            return buildDirectorXml({
              location: Suite.FlashbackLocation,
              situation: Suite.SituationTold,
              responders: [Suite.TralliskaSlug],
              narrator: Suite.NarratorBeatTold,
            });
          }
          if (request.stage === SpendStage.Scribe) {
            const promptText = flattenRequestMessages(request);
            if (promptText.includes(Suite.FlashbackTranscriptTag)) {
              return Suite.SummarizerValidResponse;
            }
            return [
              Suite.ScribeSubjectsHeader,
              `${Suite.YeralinaName} | ${Suite.ScribeKindCharacter}`,
              Suite.ScribeFactsHeader,
              `${Suite.YeralinaName} | ${Suite.ScribeCategoryBackground} | ${Suite.ScribeToldFactFrostKnown} | ${Suite.ScribeSeqTwo}`,
              `${Suite.YeralinaName} | ${Suite.ScribeCategoryBackground} | ${Suite.ScribeToldFactHidden} | ${Suite.ScribeHiddenTag} | ${Suite.ScribeSeqTwo}`,
            ].join(Suite.LineSeparator);
          }
          return Suite.PedantNoneReply;
        },
        onStream: (request) => {
          if (request.stage === SpendStage.Composer) {
            return Suite.NarratorFlashbackText;
          }
          return Suite.CharacterReplyTralliska;
        },
      });

      const scribeService = new ScribeService({ store, client, modelCatalog: catalog });
      const engine = new TurnEngine({
        store,
        client,
        scribeService,
        modelCatalog: catalog,
      });

      const started = await engine.startFlashback({
        campaignId: fixture.campaign.id,
        mode: FlashbackMode.Told,
        povCharacterId: fixture.frost.id,
        eraLabel: Suite.EraLabel,
        location: Suite.FlashbackLocation,
      });
      assert.equal(started.campaign.sceneState.sceneNumber, Suite.Four);
      assert.equal(started.campaign.sceneState.flashback.mode, FlashbackMode.Told);
      assert.deepEqual(
        started.campaign.sceneState.flashback.listenerIds,
        [fixture.lysandra.id, fixture.taryn.id, fixture.morwen.id, fixture.sylphira.id],
      );

      const turnResult = await engine.runTurn({
        campaignId: fixture.campaign.id,
        text: Suite.TurnInputTold,
      });
      await engine.awaitBookkeeping(fixture.campaign.id);

      const flashbackId = started.campaign.sceneState.flashback.id;
      assert.equal(turnResult.userTurn.flashbackId, flashbackId);
      assert.equal(turnResult.userTurn.flashbackMode, FlashbackMode.Told);
      assert.equal(turnResult.assistantTurn.flashbackId, flashbackId);
      assert.equal(turnResult.assistantTurn.flashbackMode, FlashbackMode.Told);
      assert.equal(turnResult.sceneState.presentIds.includes(fixture.tralliska.id), true);
      assert.equal(
        turnResult.encounterNpcs.some((npc) => npc.handle === Suite.YeralinaHandle && npc.presence === EncounterNpcPresence.Active),
        true,
      );
      for (const userBeat of turnResult.userTurn.beats) {
        assert.equal(PlayerMessageReader.isAwayStoredBeat(turnResult.userTurn, userBeat), false);
      }

      const directorRequest = client.completeCalls.find((call) => call.stage === SpendStage.Director);
      const directorPrompt = flattenRequestMessages(directorRequest);
      const directorUserPrompt = directorRequest.messages[Suite.One].content;
      assert.equal(directorPrompt.includes(Suite.FlashbackFrameTag), true);
      assert.equal(directorPrompt.includes(Suite.EraLabel), true);
      assert.equal(directorPrompt.includes(Suite.YeralinaHandle), true);
      assert.equal(directorUserPrompt.includes(Suite.AwaySuffix), false);
      assert.equal(directorUserPrompt.includes(Suite.NotInSceneSuffix), false);
      assert.equal(directorPrompt.includes(Suite.HookText), false);

      const narratorRequest = client.streamCalls.find((call) => call.stage === SpendStage.Composer);
      const narratorPrompt = flattenRequestMessages(narratorRequest);
      assert.equal(narratorPrompt.includes(Suite.FlashbackFrameTag), true);
      assert.equal(narratorPrompt.includes(Suite.FlashbackHeaderText), true);
      assert.equal(narratorPrompt.includes(Suite.TimeDayOneText), false);

      const tralliskaRequest = client.streamCalls.find((call) => call.stage === SpendStage.Mind);
      const tralliskaPrompt = flattenRequestMessages(tralliskaRequest);
      assert.equal(tralliskaPrompt.includes(Suite.FlashbackFrameTag), true);
      assert.equal(tralliskaPrompt.includes(Suite.FlashbackHeaderText), true);
      assert.equal(tralliskaPrompt.includes(Suite.TralliskaKeyPhrase), true);

      const ended = await engine.endFlashback({ campaignId: fixture.campaign.id });
      assert.equal(ended.campaign.sceneState.flashback, null);
      assert.equal(ended.campaign.sceneState.sceneNumber, Suite.Three);
      assert.equal(ended.campaign.sceneState.location, Suite.PresentLocation);
      assert.ok(ended.exitTurn !== null);
      assert.equal(ended.exitTurn.sceneNumber, Suite.Three);
      assert.equal(ended.exitTurn.flashbackId, null);
      assert.equal(ended.exitTurn.directorPlan.flashbackExit.flashbackId, flashbackId);
      assert.equal(ended.knowledgeEntryIds.length, Suite.Four);
      assert.equal(ended.widenedFactCount, Suite.One);

      for (const listener of [fixture.lysandra, fixture.taryn, fixture.morwen, fixture.sylphira]) {
        const entries = store.loadCurrentCardEntries(fixture.campaign.id, [listener.id]).get(listener.id);
        const knowledgeEntries = entries.filter((entry) => entry.kind === EntryKind.Knowledge);
        assert.equal(knowledgeEntries.length, Suite.One);
        assert.equal(knowledgeEntries[Suite.Zero].aboutCharacterId, fixture.frost.id);
      }
      const claraEntries = store.loadCurrentCardEntries(fixture.campaign.id, [fixture.clara.id]).get(fixture.clara.id);
      assert.equal(claraEntries.filter((entry) => entry.kind === EntryKind.Knowledge).length, Suite.Zero);

      const loadedAfterExit = scribeService.loadState(fixture.campaign.id);
      const refreshedChars = new Map(
        scribeService.listAllCharacters(fixture.campaign.id).map((character) => [character.id, character]),
      );
      const knownFact = loadedAfterExit.state.facts.find((fact) => fact.text === Suite.ScribeToldFactFrostKnown);
      const hiddenFact = loadedAfterExit.state.facts.find((fact) => fact.text === Suite.ScribeToldFactHidden);
      assert.ok(knownFact !== undefined);
      assert.ok(hiddenFact !== undefined);

      const lysandraSubjectId = refreshedChars.get(fixture.lysandra.id).scribeSubjectId;
      const claraSubjectId = refreshedChars.get(fixture.clara.id).scribeSubjectId;
      assert.equal(ScribeKnowledge.knows(loadedAfterExit.state, lysandraSubjectId, knownFact), true);
      assert.equal(ScribeKnowledge.knows(loadedAfterExit.state, lysandraSubjectId, hiddenFact), false);
      assert.equal(ScribeKnowledge.knows(loadedAfterExit.state, claraSubjectId, knownFact), false);
    } finally {
      store.close();
    }
  });

  it('keeps Ensemble Private flashbacks completely invisible to Director, CharacterBrain, PedantService, and StorySlice after exit', async () => {
    const store = new SqliteStore(Suite.InMemoryDb);
    const catalog = createFakeModelCatalog().catalog;
    try {
      const fixture = seedEnsembleCampaign(store);
      let inPresentAfterExit = false;

      const client = createRecordingClient({
        onComplete: (request) => {
          if (request.stage === SpendStage.Director) {
            if (!inPresentAfterExit) {
              return buildDirectorXml({
                location: Suite.FlashbackLocation,
                situation: Suite.DirectorPlanPrivateSituation,
                responders: [],
                pacing: Suite.PacingNarratorOnly,
                narrator: Suite.NarratorBeatPrivate,
              });
            }
            return buildDirectorXml({
              location: Suite.PresentLocation,
              situation: Suite.DirectorPlanPresentSituation,
              responders: [Suite.LysandraSlug],
              pacing: Suite.PacingFocusedOne,
              narrator: Suite.NarratorBeatPresent,
            });
          }
          if (request.stage === SpendStage.Scribe) {
            return [
              Suite.ScribeFactsHeader,
              `${Suite.FrostName} | ${Suite.ScribeCategoryBackground} | ${Suite.ScribePrivateFact} | ${Suite.ScribeSeqTwo}`,
            ].join(Suite.LineSeparator);
          }
          return Suite.PedantNoneReply;
        },
        onStream: (request) => {
          if (request.stage === SpendStage.Composer) {
            return inPresentAfterExit ? Suite.NarratorPresentText : Suite.NarratorFlashbackText;
          }
          return Suite.CharacterReplyLysandra;
        },
      });

      const scribeService = new ScribeService({ store, client, modelCatalog: catalog });
      const pedantService = new PedantService({ store, client, scribeService, modelCatalog: catalog });
      const engine = new TurnEngine({
        store,
        client,
        scribeService,
        pedantService,
        modelCatalog: catalog,
      });

      await engine.startFlashback({
        campaignId: fixture.campaign.id,
        mode: FlashbackMode.Private,
        povCharacterId: fixture.frost.id,
        eraLabel: Suite.EraLabel,
        location: Suite.FlashbackLocation,
      });
      await engine.runTurn({
        campaignId: fixture.campaign.id,
        text: Suite.TurnInputPrivate,
      });
      await engine.awaitBookkeeping(fixture.campaign.id);

      const pedantCallsDuringFlashback = client.completeCalls.filter((call) => call.stage === SpendStage.Pedant);
      assert.equal(pedantCallsDuringFlashback.length, Suite.Zero);

      const ended = await engine.endFlashback({ campaignId: fixture.campaign.id });
      assert.equal(ended.exitTurn, null);
      assert.equal(ended.knowledgeEntryIds.length, Suite.Zero);
      assert.equal(ended.widenedFactCount, Suite.Zero);
      assert.equal(ended.campaign.sceneState.sceneNumber, Suite.Three);

      inPresentAfterExit = true;
      const callsBeforePresentTurn = client.completeCalls.length;
      const streamsBeforePresentTurn = client.streamCalls.length;
      await engine.runTurn({
        campaignId: fixture.campaign.id,
        text: Suite.TurnInputPresentNext,
      });
      await engine.awaitBookkeeping(fixture.campaign.id);

      const presentDirectorCall = client.completeCalls
        .slice(callsBeforePresentTurn)
        .find((call) => call.stage === SpendStage.Director);
      const presentPedantCall = client.completeCalls
        .slice(callsBeforePresentTurn)
        .find((call) => call.stage === SpendStage.Pedant);
      const presentBrainCall = client.streamCalls
        .slice(streamsBeforePresentTurn)
        .find((call) => call.stage === SpendStage.Mind);

      assert.ok(presentDirectorCall !== undefined);
      assert.ok(presentPedantCall !== undefined);
      assert.ok(presentBrainCall !== undefined);
      assert.equal(flattenRequestMessages(presentDirectorCall).includes(Suite.PrivateSentinel), false);
      assert.equal(flattenRequestMessages(presentPedantCall).includes(Suite.PrivateSentinel), false);
      assert.equal(flattenRequestMessages(presentBrainCall).includes(Suite.PrivateSentinel), false);

      const loadedScribe = scribeService.loadState(fixture.campaign.id);
      const lysandraRefreshed = store.getCharacter(fixture.campaign.id, fixture.lysandra.id);
      const slice = StorySlice.build({
        state: loadedScribe.state,
        viewer: { omniscient: false, subjectId: lysandraRefreshed.scribeSubjectId, characterId: lysandraRefreshed.id },
        scene: {
          location: Suite.PresentLocation,
          day: Suite.One,
          timeLabel: Suite.TimeAfternoon,
          sceneType: SceneType.Private,
          situation: Suite.DirectorPlanPresentSituation,
        },
        presentSubjectIds: [lysandraRefreshed.scribeSubjectId],
        budget: RequestBudget.create({
          contextLength: Suite.HighContext,
          replyReserve: Suite.ReplyReserve,
          charsPerToken: Suite.CharsPerToken,
        }),
      });
      assert.equal(slice.text.includes(Suite.PrivateSentinel), false);
      assert.equal(slice.text.includes(Suite.ScribePrivateSecretMarker), false);
    } finally {
      store.close();
    }
  });

  it('suspends and restores active/remote/departed encounter_npcs verbatim in Solo Private and Told flashbacks without leaking Private history or Day N', async () => {
    const store = new SqliteStore(Suite.InMemoryDb);
    const catalog = createFakeModelCatalog().catalog;
    try {
      configureModels(store);
      const soloCampaign = store.createCampaign({
        title: Suite.SoloCampaignTitle,
        premise: Suite.Premise,
        campaignType: CampaignType.Solo,
        encounterPublicOdds: Suite.NoOdds,
        encounterPrivateOdds: Suite.NoOdds,
        timeRollOdds: Suite.NoOdds,
        autoAdvanceClock: false,
      });
      const frost = store.createCharacter(soloCampaign.id, {
        slug: Suite.FrostSlug,
        name: Suite.FrostName,
        isPlayer: true,
        tier: CharacterTier.Main,
      });
      store.updateCampaign(soloCampaign.id, {
        playerCharacterId: frost.id,
        sceneState: {
          sceneNumber: Suite.Three,
          day: Suite.One,
          timeLabel: Suite.TimeAfternoon,
          slotMinutes: Suite.ThirtyMinutes,
          dayOfWeek: Suite.DayMonday,
          location: Suite.PresentLocation,
          sceneType: SceneType.Private,
          presentIds: [frost.id],
          remoteIds: [],
        },
      });
      store.createEncounterNpc(soloCampaign.id, {
        handle: Suite.VaultGuardHandle,
        name: Suite.VaultGuardName,
        presence: EncounterNpcPresence.Active,
      });
      store.createEncounterNpc(soloCampaign.id, {
        handle: Suite.CourierHandle,
        name: Suite.CourierName,
        presence: EncounterNpcPresence.Remote,
      });
      store.createEncounterNpc(soloCampaign.id, {
        handle: Suite.WardenHandle,
        name: Suite.WardenName,
        presence: EncounterNpcPresence.Departed,
      });
      const initialNpcSnapshot = store
        .listAllEncounterNpcs(soloCampaign.id)
        .map((npc) => ({ handle: npc.handle, presence: npc.presence }));

      let currentLocation = Suite.FlashbackLocation;
      const client = createRecordingClient({
        onComplete: (request) => {
          if (request.stage === SpendStage.Director) {
            return buildDirectorXml({
              location: currentLocation,
              situation: Suite.SituationSolo,
              responders: [],
              pacing: Suite.PacingNarratorOnly,
              narrator: Suite.NarratorBeatSolo,
            });
          }
          return Suite.SummarizerValidResponse;
        },
        onStream: () => Suite.NarratorSoloText,
      });
      const scribeService = new ScribeService({ store, client, modelCatalog: catalog });
      const engine = new TurnEngine({ store, client, scribeService, modelCatalog: catalog });

      await engine.startFlashback({
        campaignId: soloCampaign.id,
        mode: FlashbackMode.Private,
        eraLabel: Suite.EraLabel,
        location: Suite.FlashbackLocation,
      });
      assert.equal(store.listAllEncounterNpcs(soloCampaign.id).length, Suite.Zero);

      await engine.runTurn({
        campaignId: soloCampaign.id,
        text: Suite.TurnInputPrivate,
      });
      const soloFlashbackStream = client.streamCalls[Suite.Zero];
      const soloFlashbackPrompt = flattenRequestMessages(soloFlashbackStream);
      assert.equal(soloFlashbackPrompt.includes(Suite.FlashbackFrameTag), true);
      assert.equal(soloFlashbackPrompt.includes(Suite.FlashbackHeaderText), true);
      assert.equal(soloFlashbackPrompt.includes(Suite.TimeDayOneText), false);

      const privateEnded = await engine.endFlashback({ campaignId: soloCampaign.id });
      assert.equal(privateEnded.exitTurn, null);
      assert.deepEqual(
        privateEnded.encounterNpcs.map((npc) => ({ handle: npc.handle, presence: npc.presence })),
        initialNpcSnapshot,
      );

      currentLocation = Suite.PresentLocation;
      const streamsBeforePresent = client.streamCalls.length;
      await engine.runTurn({
        campaignId: soloCampaign.id,
        text: Suite.TurnInputSoloPresent,
      });
      const soloPresentPrompt = flattenRequestMessages(client.streamCalls[streamsBeforePresent]);
      assert.equal(soloPresentPrompt.includes(Suite.PrivateSentinel), false);

      currentLocation = Suite.FlashbackLocation;
      await engine.startFlashback({
        campaignId: soloCampaign.id,
        mode: FlashbackMode.Told,
        eraLabel: Suite.EraLabel,
        location: Suite.FlashbackLocation,
      });
      await engine.runTurn({
        campaignId: soloCampaign.id,
        text: Suite.TurnInputSoloFlashback,
      });
      const toldEnded = await engine.endFlashback({ campaignId: soloCampaign.id });
      assert.ok(toldEnded.exitTurn !== null);
      assert.equal(toldEnded.exitTurn.sceneNumber, Suite.Three);
      assert.equal(toldEnded.knowledgeEntryIds.length, Suite.Zero);
      assert.equal(toldEnded.widenedFactCount, Suite.Zero);
      assert.deepEqual(
        toldEnded.encounterNpcs.map((npc) => ({ handle: npc.handle, presence: npc.presence })),
        initialNpcSnapshot,
      );
    } finally {
      store.close();
    }
  });

  it('enforces NPC-only flashback guards while allowing @:, @WalkOn:, and Go on...', async () => {
    const store = new SqliteStore(Suite.InMemoryDb);
    const catalog = createFakeModelCatalog().catalog;
    try {
      const fixture = seedEnsembleCampaign(store);
      const client = createRecordingClient({
        onComplete: () =>
          buildDirectorXml({
            location: Suite.FlashbackLocation,
            situation: Suite.SituationNpcOnly,
            responders: [Suite.LysandraSlug],
            narrator: Suite.NarratorBeatNpcOnly,
          }),
        onStream: (request) => {
          if (request.stage === SpendStage.Composer) {
            return Suite.NarratorFlashbackText;
          }
          return Suite.CharacterReplyLysandra;
        },
      });
      const scribeService = new ScribeService({ store, client, modelCatalog: catalog });
      const engine = new TurnEngine({ store, client, scribeService, modelCatalog: catalog });

      await engine.startFlashback({
        campaignId: fixture.campaign.id,
        mode: FlashbackMode.Told,
        povCharacterId: fixture.lysandra.id,
        eraLabel: Suite.EraLabel,
        location: Suite.FlashbackLocation,
        castIds: [fixture.lysandra.id],
      });

      await assert.rejects(
        () => engine.runTurn({ campaignId: fixture.campaign.id, text: Suite.EmptyText, mode: TurnMode.Encounter }),
        ConflictError,
      );
      await assert.rejects(
        () =>
          engine.runTurn({
            campaignId: fixture.campaign.id,
            text: Suite.EmptyText,
            continueScene: true,
            includePlayer: true,
          }),
        RangeError,
      );
      await assert.rejects(
        () => engine.runTurn({ campaignId: fixture.campaign.id, text: Suite.TurnInputNpcOnlyBare }),
        RangeError,
      );

      const narrationTurn = await engine.runTurn({
        campaignId: fixture.campaign.id,
        text: Suite.TurnInputNpcOnlyNarration,
      });
      assert.equal(narrationTurn.assistantTurn.flashbackMode, FlashbackMode.Told);

      const walkOnTurn = await engine.runTurn({
        campaignId: fixture.campaign.id,
        text: Suite.TurnInputNpcOnlyWalkOn,
      });
      assert.equal(
        walkOnTurn.encounterNpcs.some((npc) => npc.handle === Suite.LordEdricHandle && npc.presence === EncounterNpcPresence.Active),
        true,
      );

      const continueTurn = await engine.runTurn({
        campaignId: fixture.campaign.id,
        text: Suite.EmptyText,
        continueScene: true,
        includePlayer: false,
      });
      assert.equal(continueTurn.userTurn, null);
      assert.equal(continueTurn.assistantTurn.flashbackMode, FlashbackMode.Told);
    } finally {
      store.close();
    }
  });

  it('allows parsedPlayerHeader location updates inside a flashback while keeping present day, timeLabel, and dayOfWeek frozen', async () => {
    const store = new SqliteStore(Suite.InMemoryDb);
    const catalog = createFakeModelCatalog().catalog;
    try {
      const fixture = seedEnsembleCampaign(store);
      const client = createRecordingClient({
        onComplete: () =>
          buildDirectorXml({
            location: Suite.HeaderNewLocation,
            sceneChanged: true,
            day: Suite.Five,
            timeLabel: Suite.TimeNight,
            situation: Suite.SituationHeader,
            responders: [],
            pacing: Suite.PacingNarratorOnly,
            narrator: Suite.NarratorBeatHeader,
          }),
        onStream: () => Suite.NarratorFlashbackText,
      });
      const scribeService = new ScribeService({ store, client, modelCatalog: catalog });
      const engine = new TurnEngine({ store, client, scribeService, modelCatalog: catalog });

      await engine.startFlashback({
        campaignId: fixture.campaign.id,
        mode: FlashbackMode.Private,
        povCharacterId: fixture.frost.id,
        eraLabel: Suite.EraLabel,
        location: Suite.FlashbackLocation,
      });

      const headerTurn = await engine.runTurn({
        campaignId: fixture.campaign.id,
        text: Suite.TurnInputHeaderLocation,
      });
      assert.equal(headerTurn.sceneState.location, Suite.HeaderNewLocation);
      assert.equal(headerTurn.sceneState.sceneNumber, Suite.Five);
      assert.equal(headerTurn.sceneState.day, Suite.One);
      assert.equal(headerTurn.sceneState.timeLabel, Suite.TimeAfternoon);
      assert.equal(headerTurn.sceneState.dayOfWeek, Suite.DayMonday);
      assert.equal(headerTurn.plan.gateRejections.length, Suite.Zero);
    } finally {
      store.close();
    }
  });

  it('preserves auto-joined cast and walk-ons on regenerateLastTurn inside a flashback and rejects regenerating a flashbackExit tail', async () => {
    const store = new SqliteStore(Suite.InMemoryDb);
    const catalog = createFakeModelCatalog().catalog;
    try {
      const fixture = seedEnsembleCampaign(store);
      const client = createRecordingClient({
        onComplete: (request) => {
          if (request.stage === SpendStage.Director) {
            return buildDirectorXml({
              location: Suite.FlashbackLocation,
              situation: Suite.SituationRegen,
              responders: [Suite.TralliskaSlug],
              narrator: Suite.NarratorBeatRegen,
            });
          }
          if (flattenRequestMessages(request).includes(Suite.FlashbackTranscriptTag)) {
            return Suite.SummarizerValidResponse;
          }
          return Suite.ScribeEmptyFactsReply;
        },
        onStream: (request) => {
          if (request.stage === SpendStage.Composer) {
            return Suite.NarratorFlashbackText;
          }
          return Suite.CharacterReplyTralliska;
        },
      });
      const scribeService = new ScribeService({ store, client, modelCatalog: catalog });
      const engine = new TurnEngine({ store, client, scribeService, modelCatalog: catalog });

      const started = await engine.startFlashback({
        campaignId: fixture.campaign.id,
        mode: FlashbackMode.Told,
        povCharacterId: fixture.frost.id,
        eraLabel: Suite.EraLabel,
        location: Suite.FlashbackLocation,
      });
      const flashbackId = started.campaign.sceneState.flashback.id;

      await engine.runTurn({
        campaignId: fixture.campaign.id,
        text: Suite.TurnInputRegenFlashback,
      });

      const callsBeforeRegen = client.completeCalls.length;
      const regenerated = await engine.regenerateLastTurn({ campaignId: fixture.campaign.id });
      assert.equal(regenerated.assistantTurn.flashbackId, flashbackId);
      assert.equal(regenerated.assistantTurn.flashbackMode, FlashbackMode.Told);
      assert.equal(regenerated.sceneState.presentIds.includes(fixture.tralliska.id), true);
      assert.equal(
        regenerated.encounterNpcs.some((npc) => npc.handle === Suite.GorrHandle && npc.presence === EncounterNpcPresence.Active),
        true,
      );
      const regenDirectorCall = client.completeCalls[callsBeforeRegen];
      const regenDirectorPrompt = flattenRequestMessages(regenDirectorCall);
      assert.equal(regenDirectorPrompt.includes(Suite.GorrHandle), true);
      assert.equal(regenDirectorCall.messages[Suite.One].content.includes(Suite.AwaySuffix), false);
      assert.equal(regenDirectorCall.messages[Suite.One].content.includes(Suite.NotInSceneSuffix), false);

      await engine.endFlashback({ campaignId: fixture.campaign.id });
      await assert.rejects(
        () => engine.regenerateLastTurn({ campaignId: fixture.campaign.id }),
        ConflictError,
      );
    } finally {
      store.close();
    }
  });

  it('runs BookPassService for resumed Scene #3 instead of flashback Scene #4 when advancing to Scene #5', async () => {
    const store = new SqliteStore(Suite.InMemoryDb);
    const catalog = createFakeModelCatalog().catalog;
    try {
      const fixture = seedEnsembleCampaign(store);
      const bookPassScenes = [];
      const bookPassService = {
        usesCustomModelProvider: () => true,
        async runForScene({ sceneNumber }) {
          bookPassScenes.push(sceneNumber);
          return { ran: true, sceneNumber };
        },
      };

      let step = Suite.Zero;
      const client = createRecordingClient({
        onComplete: (request) => {
          if (request.stage === SpendStage.Director) {
            step += Suite.One;
            if (step === Suite.One) {
              return buildDirectorXml({
                location: Suite.PresentLocation,
                situation: Suite.DirectorPlanPresentSituation,
                responders: [],
                pacing: Suite.PacingNarratorOnly,
              });
            }
            if (step === Suite.Two) {
              return buildDirectorXml({
                location: Suite.FlashbackLocation,
                situation: Suite.SituationBriefFlashback,
                responders: [],
                pacing: Suite.PacingNarratorOnly,
              });
            }
            return buildDirectorXml({
              location: Suite.NextPresentLocation,
              sceneChanged: true,
              situation: Suite.DirectorPlanSanctuarySituation,
              responders: [],
              pacing: Suite.PacingNarratorOnly,
            });
          }
          return Suite.ScribeEmptyFactsReply;
        },
        onStream: () => Suite.NarratorPresentText,
      });

      const scribeService = new ScribeService({ store, client, modelCatalog: catalog });
      const engine = new TurnEngine({
        store,
        client,
        scribeService,
        bookPassService,
        modelCatalog: catalog,
      });

      await engine.runTurn({
        campaignId: fixture.campaign.id,
        text: Suite.TurnInputPresentNext,
      });
      await engine.awaitBookkeeping(fixture.campaign.id);

      await engine.startFlashback({
        campaignId: fixture.campaign.id,
        mode: FlashbackMode.Private,
        povCharacterId: fixture.frost.id,
        eraLabel: Suite.EraLabel,
        location: Suite.FlashbackLocation,
      });
      await engine.runTurn({
        campaignId: fixture.campaign.id,
        text: Suite.TurnInputPrivate,
      });
      await engine.awaitBookkeeping(fixture.campaign.id);
      assert.equal(bookPassScenes.length, Suite.Zero);

      await engine.endFlashback({ campaignId: fixture.campaign.id });

      const sceneAdvance = await engine.runTurn({
        campaignId: fixture.campaign.id,
        text: Suite.TurnInputSceneAdvance,
      });
      await engine.awaitBookkeeping(fixture.campaign.id);

      assert.equal(sceneAdvance.sceneState.sceneNumber, Suite.Five);
      assert.deepEqual(bookPassScenes, [Suite.Three]);
    } finally {
      store.close();
    }
  });

  it('isolates SceneImageService.draftPrompt era header, turns, and previousSceneImage between present and flashback scenes', async () => {
    const store = new SqliteStore(Suite.InMemoryDb);
    const catalog = createFakeModelCatalog().catalog;
    try {
      const fixture = seedEnsembleCampaign(store);
      store.commitTurnPair({
        campaignId: fixture.campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: Suite.PresentSentinel,
          sceneNumber: Suite.Three,
          witnessIds: fixture.presentIds,
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: fixture.frost.id,
          speakerName: fixture.frost.name,
          text: Suite.PresentSentinel,
          witnessIds: fixture.presentIds,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: Suite.NarratorPresentText,
          sceneNumber: Suite.Three,
          witnessIds: fixture.presentIds,
          directorPlan: { situation: Suite.PresentSentinel },
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: SpeakerType.label(SpeakerType.Narrator),
            text: Suite.NarratorPresentText,
            witnessIds: fixture.presentIds,
          },
        ],
        nextSceneState: fixture.campaign.sceneState,
        spendIds: [],
      });

      const savedPresentImage = store.createSceneImage(fixture.campaign.id, {
        prompt: Suite.PresentImagePrompt,
        model: Suite.ModelMuse,
        stylePreset: VisualStylePreset.PainterlyFantasy,
        aspectRatio: ImageAspectRatio.Widescreen,
        mimeType: Suite.MimeWebp,
        dataBase64: Suite.Base64Webp,
        width: Suite.ImageWidth,
        height: Suite.ImageHeight,
        sceneNumber: Suite.Three,
      });

      const started = store.startFlashback({
        campaignId: fixture.campaign.id,
        mode: FlashbackMode.Private,
        povCharacterId: fixture.frost.id,
        povName: fixture.frost.name,
        eraLabel: Suite.EraLabel,
        location: Suite.FlashbackLocation,
        castIds: [fixture.frost.id],
      });
      const flashbackId = started.campaign.sceneState.flashback.id;
      store.commitTurnPair({
        campaignId: fixture.campaign.id,
        flashbackId,
        flashbackMode: FlashbackMode.Private,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: Suite.FlashbackSentinel,
          sceneNumber: Suite.Four,
          witnessIds: [fixture.frost.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: fixture.frost.id,
          speakerName: fixture.frost.name,
          text: Suite.FlashbackSentinel,
          witnessIds: [fixture.frost.id],
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: Suite.NarratorFlashbackText,
          sceneNumber: Suite.Four,
          witnessIds: [fixture.frost.id],
          directorPlan: { situation: Suite.FlashbackSentinel },
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: SpeakerType.label(SpeakerType.Narrator),
            text: Suite.NarratorFlashbackText,
            witnessIds: [fixture.frost.id],
          },
        ],
        nextSceneState: started.campaign.sceneState,
        spendIds: [],
      });

      const client = createRecordingClient({
        onComplete: () => Suite.ImageDraftXml,
      });
      const scribeService = new ScribeService({ store, client, modelCatalog: catalog });
      const imageService = new SceneImageService({
        store,
        client,
        modelCatalog: catalog,
        scribeService,
      });

      const flashbackDraft = await imageService.draftPrompt({ campaignId: fixture.campaign.id });
      const flashbackPrompt = flattenRequestMessages(client.completeCalls[Suite.Zero]);
      assert.equal(flashbackPrompt.includes(Suite.FlashbackHeaderText), true);
      assert.equal(flashbackPrompt.includes(Suite.TimeDayOneText), false);
      assert.equal(flashbackPrompt.includes(Suite.FlashbackSentinel), true);
      assert.equal(flashbackPrompt.includes(Suite.PresentSentinel), false);
      assert.equal(flashbackDraft.previousSceneImage, null);

      store.restoreSuspendedFlashback(fixture.campaign.id);

      const presentDraft = await imageService.draftPrompt({ campaignId: fixture.campaign.id });
      const presentPrompt = flattenRequestMessages(client.completeCalls[Suite.One]);
      assert.equal(presentPrompt.includes(Suite.TimeDayOneText), true);
      assert.equal(presentPrompt.includes(Suite.PresentSentinel), true);
      assert.equal(presentPrompt.includes(Suite.FlashbackSentinel), false);
      assert.equal(presentDraft.previousSceneImage.id, savedPresentImage.id);
    } finally {
      store.close();
    }
  });

  it('frames flashback turns cleanly in ScribeAnalyzer, HistoryWindow, and BrainRoundService', async () => {
    const store = new SqliteStore(Suite.InMemoryDb);
    const catalog = createFakeModelCatalog().catalog;
    try {
      const fixture = seedEnsembleCampaign(store);
      const started = store.startFlashback({
        campaignId: fixture.campaign.id,
        mode: FlashbackMode.Told,
        povCharacterId: fixture.lysandra.id,
        povName: fixture.lysandra.name,
        eraLabel: Suite.EraLabel,
        location: Suite.FlashbackLocation,
        castIds: [fixture.lysandra.id],
      });
      const flashbackId = started.campaign.sceneState.flashback.id;
      const committed = store.commitTurnPair({
        campaignId: fixture.campaign.id,
        flashbackId,
        flashbackMode: FlashbackMode.Told,
        userTurn: {
          mode: TurnMode.Narrator,
          rawText: Suite.TurnInputNpcOnlyNarration,
          sceneNumber: Suite.Four,
          witnessIds: [fixture.lysandra.id],
        },
        userBeat: {
          speakerType: SpeakerType.Narrator,
          characterId: null,
          speakerName: SpeakerType.label(SpeakerType.Narrator),
          text: Suite.FlashbackSentinel,
          witnessIds: [fixture.lysandra.id],
        },
        assistantTurn: {
          mode: TurnMode.Narrator,
          rawText: Suite.NarratorFlashbackText,
          sceneNumber: Suite.Four,
          witnessIds: [fixture.lysandra.id],
          directorPlan: { situation: Suite.FlashbackSentinel },
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: SpeakerType.label(SpeakerType.Narrator),
            text: Suite.NarratorFlashbackText,
            witnessIds: [fixture.lysandra.id],
          },
        ],
        nextSceneState: started.campaign.sceneState,
        spendIds: [],
      });

      const flashbackTurns = [committed.userTurn, committed.assistantTurn];
      const adapted = ScribeIntakeAdapter.fromTurns(flashbackTurns, {
        playerCharacterId: fixture.frost.id,
        playerName: fixture.frost.name,
      });
      assert.equal(adapted.messages[Suite.Zero].flashbackId, flashbackId);
      assert.equal(adapted.messages[Suite.Zero].flashbackMode, FlashbackMode.Told);

      const analyzerPrompt = ScribeAnalyzer.input(
        { subjects: [], facts: [], scenes: [], nights: [], threads: [], stale: [] },
        fixture.frost.name,
        adapted.messages,
      );
      assert.equal(analyzerPrompt.includes(Suite.ScribeFlashbackMarker), true);

      const historyBudget = RequestBudget.create({
        contextLength: Suite.HighContext,
        replyReserve: Suite.ReplyReserve,
        charsPerToken: Suite.CharsPerToken,
      });
      const renderedHistory = HistoryWindow.build({
        turns: flashbackTurns,
        maxTurns: Suite.MaxTurns,
        budget: historyBudget,
        includeSceneHeaders: true,
      });
      assert.equal(renderedHistory.text.includes(Suite.FlashbackHeaderText), true);
      assert.equal(renderedHistory.text.includes(Suite.TimeDayOneText), false);

      const client = createRecordingClient({
        onComplete: () => Suite.BrainRoundNoneReply,
      });
      const scribeService = new ScribeService({ store, client, modelCatalog: catalog });
      const brainRoundService = new BrainRoundService({
        store,
        client,
        scribeService,
        modelCatalog: catalog,
        modelAvailability: { blockingMessage: () => null },
      });

      const sceneRoundResult = await brainRoundService.runForScene({
        campaignId: fixture.campaign.id,
        sceneNumber: Suite.Four,
      });
      assert.equal(sceneRoundResult.ran, false);
      assert.equal(store.loadBrainSummaries(fixture.lysandra.id).length, Suite.Zero);

      await brainRoundService.run({
        campaignId: fixture.campaign.id,
        characterIds: [fixture.lysandra.id],
      });
      assert.equal(client.completeCalls.length, Suite.One);
      const brainPrompt = flattenRequestMessages(client.completeCalls[Suite.Zero]);
      assert.equal(brainPrompt.includes(Suite.BrainFlashbackPrefix), true);
    } finally {
      store.close();
    }
  });

  it('hides <place> and suppresses street-life dealing during flashbacks while preserving suspended scene placeType and deck on exit', async () => {
    const ambienceFlashbackSuite = Object.freeze({
      PlaceOffice: 'Office',
      OfficeLines: Object.freeze([
        'Keyboards clack across the floor.',
        'An espresso machine hisses by the counter.',
        'Chairs roll behind glass partitions.',
        'A desk phone rings down the corridor.',
      ]),
      PlaceTagMarker: '<place>{',
      FlashbackInput: 'I look down the frozen steps of the old citadel.',
      FlashbackNarratorProse: 'Frost-rimmed flagstones stretch beneath the broken arch.',
      ScribeEmptyReply: '=== FACTS\n',
    });
    const store = new SqliteStore(Suite.InMemoryDb);
    const catalog = createFakeModelCatalog().catalog;
    try {
      const fixture = seedEnsembleCampaign(store);
      store.updateCampaign(fixture.campaign.id, {
        ambienceCadence: AmbienceCadence.Steady,
        streetLifePools: [
          {
            label: ambienceFlashbackSuite.PlaceOffice,
            setting: SceneSetting.Indoors,
            lines: ambienceFlashbackSuite.OfficeLines,
          },
        ],
        sceneState: {
          ...fixture.campaign.sceneState,
          busyLevel: BusyLevel.Sparse,
          setting: SceneSetting.Indoors,
          placeType: ambienceFlashbackSuite.PlaceOffice,
          dealtStreetLife: [ambienceFlashbackSuite.OfficeLines[Suite.Zero]],
          ambienceDeck: [
            ambienceFlashbackSuite.OfficeLines[Suite.One],
            ambienceFlashbackSuite.OfficeLines[Suite.Two],
          ],
          lastTurnAmbience: [ambienceFlashbackSuite.OfficeLines[Suite.Zero]],
        },
      });

      const client = createRecordingClient({
        onComplete: (request) => {
          if (request.stage === SpendStage.Scribe) {
            return ambienceFlashbackSuite.ScribeEmptyReply;
          }
          return buildDirectorXml({
            location: Suite.FlashbackLocation,
            sceneChanged: false,
            situation: Suite.DirectorPlanPrivateSituation,
            responders: [],
          });
        },
        onStream: () => ambienceFlashbackSuite.FlashbackNarratorProse,
      });
      const scribeService = new ScribeService({ store, client, modelCatalog: catalog });
      const engine = new TurnEngine({ store, client, scribeService, modelCatalog: catalog });

      await engine.startFlashback({
        campaignId: fixture.campaign.id,
        mode: FlashbackMode.Private,
        povCharacterId: fixture.frost.id,
        eraLabel: Suite.EraLabel,
        location: Suite.FlashbackLocation,
        castIds: [fixture.frost.id],
      });

      const fbResult = await engine.runTurn({
        campaignId: fixture.campaign.id,
        text: ambienceFlashbackSuite.FlashbackInput,
      });
      await engine.awaitBookkeeping(fixture.campaign.id);

      const directorSystemPrompt = client.completeCalls[Suite.Zero].messages[Suite.Zero].content;
      assert.equal(directorSystemPrompt.includes(ambienceFlashbackSuite.PlaceTagMarker), false);
      assert.equal(fbResult.plan.ambienceGuard, StreetLifeDealer.GuardReason.Flashback);
      assert.equal(fbResult.sceneState.placeType, null);
      assert.deepEqual(fbResult.sceneState.dealtStreetLife, []);
      assert.deepEqual(fbResult.sceneState.ambienceDeck, []);
      assert.deepEqual(fbResult.sceneState.lastTurnAmbience, []);

      const ended = await engine.endFlashback({ campaignId: fixture.campaign.id });
      assert.equal(ended.campaign.sceneState.placeType, ambienceFlashbackSuite.PlaceOffice);
      assert.deepEqual(ended.campaign.sceneState.dealtStreetLife, [ambienceFlashbackSuite.OfficeLines[Suite.Zero]]);
      assert.deepEqual(ended.campaign.sceneState.ambienceDeck, [
        ambienceFlashbackSuite.OfficeLines[Suite.One],
        ambienceFlashbackSuite.OfficeLines[Suite.Two],
      ]);
      assert.deepEqual(ended.campaign.sceneState.lastTurnAmbience, [ambienceFlashbackSuite.OfficeLines[Suite.Zero]]);
    } finally {
      store.close();
    }
  });
});
