import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, describe, it } from 'node:test';
import { CampaignLines } from '../src/engine/CampaignLines.mjs';
import { CharacterBrain } from '../src/engine/CharacterBrain.mjs';
import { Narrator } from '../src/engine/Narrator.mjs';
import { ProseDials } from '../src/engine/ProseDials.mjs';
import { StreetLifeDealer } from '../src/engine/StreetLifeDealer.mjs';
import { ToneBlock } from '../src/engine/ToneBlock.mjs';
import { TurnEngine } from '../src/engine/TurnEngine.mjs';
import { DegenerateOutputError } from '../src/openrouter/DegenerateOutputError.mjs';
import { ReplyLog } from '../src/openrouter/ReplyLog.mjs';
import { ReplyLogAction } from '../src/openrouter/ReplyLogAction.mjs';
import { ReplyLogRecordType } from '../src/openrouter/ReplyLogRecordType.mjs';
import { PedantService } from '../src/scribe/PedantService.mjs';
import { ScribeAnswer } from '../src/scribe/ScribeAnswer.mjs';
import { ScribeIntakeAdapter } from '../src/scribe/ScribeIntakeAdapter.mjs';
import { ScribeLogCore } from '../src/scribe/ScribeLogCore.mjs';
import { ScribeReplay } from '../src/scribe/ScribeReplay.mjs';
import { ScribeService } from '../src/scribe/ScribeService.mjs';
import { ConflictError } from '../src/store/ConflictError.mjs';
import { SqliteStore } from '../src/store/SqliteStore.mjs';
import { AvatarToken } from '../src/store/enums/AvatarToken.mjs';
import { CampaignType } from '../src/store/enums/CampaignType.mjs';
import { CharacterTier } from '../src/store/enums/CharacterTier.mjs';
import { ContentCeiling } from '../src/store/enums/ContentCeiling.mjs';
import { EntityRefKind } from '../src/store/enums/EntityRefKind.mjs';
import { FindingKind } from '../src/store/enums/FindingKind.mjs';
import { FindingStatus } from '../src/store/enums/FindingStatus.mjs';
import { FlashbackMode } from '../src/store/enums/FlashbackMode.mjs';
import { ProseDensity } from '../src/store/enums/ProseDensity.mjs';
import { RefusalPolicy } from '../src/store/enums/RefusalPolicy.mjs';
import { RelationshipFacetKind } from '../src/store/enums/RelationshipFacetKind.mjs';
import { RelationshipFacetStrength } from '../src/store/enums/RelationshipFacetStrength.mjs';
import { RelationshipMilestoneWeight } from '../src/store/enums/RelationshipMilestoneWeight.mjs';
import { SceneStyle } from '../src/store/enums/SceneStyle.mjs';
import { SceneType } from '../src/store/enums/SceneType.mjs';
import { ShowTell } from '../src/store/enums/ShowTell.mjs';
import { SpeakerType } from '../src/store/enums/SpeakerType.mjs';
import { SpendStage } from '../src/store/enums/SpendStage.mjs';
import { TurnMode } from '../src/store/enums/TurnMode.mjs';
import { TurnRole } from '../src/store/enums/TurnRole.mjs';
import { TurnSize } from '../src/store/enums/TurnSize.mjs';
import { WorldStateVisibility } from '../src/store/enums/WorldStateVisibility.mjs';
import { createFakeModelCatalog } from './support/createFakeModelCatalog.mjs';

const SUITE = Object.freeze({
  InMemoryDb: ':memory:',
  TempPrefix: 'worlds-beat-regen-',
  LineSeparator: '\n',
  ParagraphSeparator: '\n\n',
  EmptyText: '',
  Zero: 0,
  One: 1,
  Two: 2,
  Three: 3,
  Four: 4,
  Five: 5,
  ScribeIntervalOne: 1,
  ScribeIntervalTen: 10,
  NoOdds: 0,
  ModelDirector: 'openrouter/director-regen',
  ModelComposer: 'openrouter/composer-regen',
  ModelMain: 'openrouter/main-regen',
  ModelRecurring: 'openrouter/recurring-regen',
  ModelScribe: 'openrouter/scribe-regen',
  ModelPedant: 'openrouter/pedant-regen',
  ModelFallback: 'openrouter/fallback-regen',
  ModelImage: 'openrouter/image-regen',
  FinishStop: 'stop',
  CampaignTitle: 'Beat Regenerate Chronicles',
  SoloCampaignTitle: 'Solo Beat Regenerate',
  Premise: 'A storm seals the bell tower.',
  LocationTower: 'Bell Tower',
  LocationCrypt: 'Sunken Crypt',
  FlashbackEra: 'First Siege',
  TimeMorning: 'Morning',
  TimeAfternoon: 'Afternoon',
  PlayerSlug: 'rowan',
  PlayerName: 'Rowan',
  PlayerInitials: 'RW',
  TarynSlug: 'taryn',
  TarynName: 'Taryn',
  TarynInitials: 'TR',
  LysandraSlug: 'lysandra',
  LysandraName: 'Lysandra',
  LysandraInitials: 'LY',
  MorwenSlug: 'morwen',
  MorwenName: 'Morwen',
  MorwenInitials: 'MW',
  WalkOnBeforeName: 'Watchman',
  WalkOnAfterName: 'Lantern Boy',
  WalkOnGuardName: 'Gate Guard',
  UserTurnOneText: 'I step under the cracked arch and call out.',
  UserTurnTwoText: 'We move down into the crypt together.',
  NarratorTextOne: 'Rain hammers the slate roof above the bell tower.',
  NarratorTextUpdated: 'Thunder shakes the rafters.\n@Gate Guard: Keep your lantern low!\n@Taryn: Hold right there!',
  NarratorTextCollapsed: 'Only the wind answers across the stone floor.',
  TarynReplyOne: 'Watch the threshold; the hinges are rusted through.',
  TarynReplyUpdated: 'Step clear of the iron grate before it gives way.',
  TarynReplySecondOcc: 'I found another bolt beneath the stairs.',
  TarynReplyHandoff: 'Wait, someone else is knocking below.',
  LysandraReplyOne: 'Keep your voices down until the thunder passes.',
  MorwenReplyOne: 'The latch is already bent from the inside.',
  SoloNarratorReplyOne: 'Cold mist drifts between the columns.',
  SoloNarratorReplyUpdated: 'A brass bell groans overhead as the latch snaps.',
  DegeneratePayload: '\n[multimodal]',
  ImageMimePng: 'image/png',
  ImageBase64Png: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  ImageAspectWide: '16:9',
  ImagePrompt: 'Stormy bell tower courtyard',
  FindingKindContradiction: FindingKind.Contradiction,
  FindingSummaryOld: 'Old contradiction on turn 2',
  FindingSummaryEarlier: 'Earlier turn finding stays',
  FindingSummaryNew: 'Contradicts Taryn (background)',
  FindingQuote: 'rusted through',
  ScribeSubjectKindCharacter: 'character',
  ScribeCategoryBackground: 'background',
  ScribePinnedFact: 'The iron grate in the tower floor is welded shut.',
  ScribeOldFact: 'Taryn said the hinges were rusted through.',
  ScribeUpdatedFact: 'Taryn warned about the iron grate.',
  PedantContradictionsHeading: '=== CONTRADICTIONS',
  PedantFactOne: 'F1',
  PedantPipeJoin: ' | ',
  SummaryTextOne: 'Taryn and Rowan inspected the bell tower gate.',
  ReactingRowan: 'rowan',
  ReactingLysandra: 'lysandra',
  GoalOne: 'Warn about the rusted hinges.',
  GoalTwo: 'Point out the hidden bolt.',
  OocNudgeText: 'Focus on the lantern glow.',
  ImageWidth: 640,
  ImageHeight: 360,
  PromptTokens: 40,
  CompletionTokens: 20,
  CostUsd: 0.001,
  UnknownOptionKey: 'unexpectedExtraKey',
  NonPlainArray: Object.freeze([]),
  MissingBeatId: 'missing-beat-id',
  XmlThoughtsOpen: '<thoughts>',
  XmlThoughtsClose: '</thoughts>',
  XmlReplyOpen: '<reply>',
  XmlReplyClose: '</reply>',
  XmlNextOpen: '<next>',
  XmlNextClose: '</next>',
  NoneToken: 'none',
  NarrationTag: 'narration',
  JsonLMode: 'jsonl',
  FlashbackXmlOpen: '<flashback_frame>',
  EventPhase: 'phase',
  EventBeatDelta: 'beat_delta',
  EventCommitted: 'committed',
  EventWarning: 'warning',
  ScribeFailureMessage: 'Simulated Scribe failure after beat withdrawal',
  WrittenMorwenText: 'She draws back the bolt and lets herself in.',
  UnexpectedCompleteMessage: 'Unexpected complete',
});

const tempDirs = [];

const EmptyCompletion = Object.freeze({
  text: SUITE.EmptyText,
  truncated: false,
  spendId: null,
  refused: false,
  refusal: null,
  finishReason: SUITE.FinishStop,
});

/**
 * @param {SqliteStore} store
 * @param {{complete: (request?: object) => Promise<object>, stream: (request?: object) => Promise<object>}} client
 * @returns {TurnEngine}
 * @throws {Error}
 */
function buildScribedEngine(store, client) {
  const catalog = createFakeModelCatalog().catalog;
  const scribeService = new ScribeService({ store, client, modelCatalog: catalog });
  return new TurnEngine({ store, client, scribeService, modelCatalog: catalog });
}

after(() => {
  for (const dirPath of tempDirs) {
    fs.rmSync(dirPath, { recursive: true, force: true });
  }
});

/**
 * @param {ReadonlyArray<{content: string}>} rawMessages
 * @returns {string}
 */
function flattenPromptMessages(rawMessages) {
  return rawMessages.map((entry) => entry.content).join(SUITE.LineSeparator);
}

/**
 * @param {string} thoughts
 * @param {string} reply
 * @param {string} [nextSpeaker]
 * @returns {string}
 */
function buildBrainXml(thoughts, reply, nextSpeaker = SUITE.NoneToken) {
  return [
    `${SUITE.XmlThoughtsOpen}${thoughts}${SUITE.XmlThoughtsClose}`,
    `${SUITE.XmlReplyOpen}${reply}${SUITE.XmlReplyClose}`,
    `${SUITE.XmlNextOpen}${nextSpeaker}${SUITE.XmlNextClose}`,
  ].join(SUITE.LineSeparator);
}

/**
 * @param {string} text
 * @returns {string}
 */
function buildNarratorXml(text) {
  return `<${SUITE.NarrationTag}>${text}</${SUITE.NarrationTag}>`;
}

/**
 * @param {string} replyText
 * @param {Array<string>} prompts
 * @returns {{complete: () => Promise<object>, stream: (request: object) => Promise<object>}}
 * @throws {Error}
 */
function createMindReplyClient(replyText, prompts) {
  return {
    /**
     * @returns {Promise<object>}
     * @throws {Error}
     */
    async complete() {
      throw new Error(SUITE.UnexpectedCompleteMessage);
    },
    /**
     * @param {object} request
     * @returns {Promise<object>}
     */
    async stream(request) {
      prompts.push(flattenPromptMessages(request.messages));
      return { ...EmptyCompletion, text: replyText };
    },
  };
}

/**
 * @param {object} [options]
 * @returns {{store: SqliteStore, campaign: object, player: object, taryn: object, lysandra: object, morwen: object}}
 * @throws {Error}
 */
function createEnsembleStoreFixture(options = {}) {
  const {
    pedantEnabled = false,
    scribeInterval = SUITE.ScribeIntervalTen,
    proseFallback = SUITE.EmptyText,
  } = options;
  const store = new SqliteStore(SUITE.InMemoryDb);
  store.updateSettings({
    models: {
      director: SUITE.ModelDirector,
      composer: SUITE.ModelComposer,
      main: SUITE.ModelMain,
      recurring: SUITE.ModelRecurring,
      scribe: SUITE.ModelScribe,
      pedant: SUITE.ModelPedant,
      proseFallback,
    },
    pedantEnabled,
    scribeInterval,
  });
  const campaign = store.createCampaign({
    title: SUITE.CampaignTitle,
    premise: SUITE.Premise,
    campaignType: CampaignType.Ensemble,
    refusalPolicy: RefusalPolicy.NonExplicitThenFallback,
    encounterPublicOdds: SUITE.NoOdds,
    encounterPrivateOdds: SUITE.NoOdds,
    scribeInterval,
    timeRollOdds: SUITE.NoOdds,
    sceneState: {
      sceneNumber: SUITE.One,
      day: SUITE.One,
      timeLabel: SUITE.TimeMorning,
      location: SUITE.LocationTower,
      sceneType: SceneType.Public,
      presentIds: [],
      remoteIds: [],
      style: SceneStyle.None,
    },
  });
  const player = store.createCharacter(campaign.id, {
    slug: SUITE.PlayerSlug,
    name: SUITE.PlayerName,
    isPlayer: true,
    tier: CharacterTier.Main,
    avatarToken: AvatarToken.Slate,
    avatarInitials: SUITE.PlayerInitials,
  });
  const taryn = store.createCharacter(campaign.id, {
    slug: SUITE.TarynSlug,
    name: SUITE.TarynName,
    tier: CharacterTier.Main,
    avatarToken: AvatarToken.Rose,
    avatarInitials: SUITE.TarynInitials,
  });
  const lysandra = store.createCharacter(campaign.id, {
    slug: SUITE.LysandraSlug,
    name: SUITE.LysandraName,
    tier: CharacterTier.Main,
    avatarToken: AvatarToken.Amber,
    avatarInitials: SUITE.LysandraInitials,
  });
  const morwen = store.createCharacter(campaign.id, {
    slug: SUITE.MorwenSlug,
    name: SUITE.MorwenName,
    tier: CharacterTier.Recurring,
    avatarToken: AvatarToken.Plum,
    avatarInitials: SUITE.MorwenInitials,
  });
  const nextSceneState = {
    ...campaign.sceneState,
    presentIds: [player.id, taryn.id, lysandra.id, morwen.id],
  };
  const updatedCampaign = store.updateCampaign(campaign.id, {
    playerCharacterId: player.id,
    sceneState: nextSceneState,
  });
  return { store, campaign: updatedCampaign, player, taryn, lysandra, morwen };
}

/**
 * @param {SqliteStore} store
 * @param {{campaign: object, player: object, taryn: object, lysandra: object, morwen: object}} fixture
 * @param {object} [options]
 * @returns {{userTurn: object, assistantTurn: object}}
 * @throws {Error}
 */
function seedMultiBeatLatestTurn(store, fixture, options = {}) {
  const {
    includeWalkOnBefore = false,
    includeWalkOnAfter = false,
    sceneChanged = false,
    sceneNumber = SUITE.One,
    flashback = null,
    secondTarynBeat = false,
    narratorSize,
    mindSize,
    responderSize,
    omitMindDirection = false,
    writtenMorwenLine = false,
  } = options;
  const participantIds = [fixture.player.id, fixture.taryn.id, fixture.lysandra.id, fixture.morwen.id];
  const presentBeforeIds = writtenMorwenLine
    ? participantIds.filter((characterId) => characterId !== fixture.morwen.id)
    : participantIds;
  const preState = {
    ...fixture.campaign.sceneState,
    sceneNumber: sceneChanged ? SUITE.One : sceneNumber,
    presentIds: sceneChanged ? [fixture.player.id] : presentBeforeIds,
    remoteIds: [],
    flashback,
  };
  const nextState = {
    ...fixture.campaign.sceneState,
    sceneNumber,
    location: sceneChanged ? SUITE.LocationCrypt : SUITE.LocationTower,
    presentIds: participantIds,
    remoteIds: [],
    flashback,
  };
  const assistantBeats = [];
  if (includeWalkOnBefore) {
    assistantBeats.push({
      speakerType: SpeakerType.Character,
      characterId: null,
      speakerName: SUITE.WalkOnBeforeName,
      text: SUITE.WalkOnBeforeName,
      witnessIds: participantIds,
      mindPacket: null,
    });
  }
  assistantBeats.push({
    speakerType: SpeakerType.Narrator,
    characterId: null,
    speakerName: SpeakerType.label(SpeakerType.Narrator),
    text: SUITE.NarratorTextOne,
    witnessIds: participantIds,
    mindPacket: null,
  });
  if (includeWalkOnAfter) {
    assistantBeats.push({
      speakerType: SpeakerType.Character,
      characterId: null,
      speakerName: SUITE.WalkOnAfterName,
      text: SUITE.WalkOnAfterName,
      witnessIds: participantIds,
      mindPacket: null,
    });
  }
  assistantBeats.push({
    speakerType: SpeakerType.Character,
    characterId: fixture.taryn.id,
    speakerName: fixture.taryn.name,
    text: SUITE.TarynReplyOne,
    witnessIds: participantIds,
    mindPacket: {
      thoughts: SUITE.GoalOne,
      next: SUITE.NoneToken,
      ...(omitMindDirection
        ? {}
        : {
            direction: {
              reacting: SUITE.ReactingRowan,
              beatGoal: SUITE.GoalOne,
              ...(mindSize === undefined ? {} : { size: mindSize }),
            },
          }),
    },
  });
  assistantBeats.push({
    speakerType: SpeakerType.Character,
    characterId: fixture.lysandra.id,
    speakerName: fixture.lysandra.name,
    text: SUITE.LysandraReplyOne,
    witnessIds: participantIds,
    mindPacket: {
      thoughts: SUITE.LysandraReplyOne,
      next: secondTarynBeat ? fixture.taryn.slug : SUITE.NoneToken,
      direction: {
        reacting: SUITE.TarynSlug,
        beatGoal: SUITE.LysandraReplyOne,
      },
    },
  });
  if (secondTarynBeat) {
    assistantBeats.push({
      speakerType: SpeakerType.Character,
      characterId: fixture.taryn.id,
      speakerName: fixture.taryn.name,
      text: SUITE.TarynReplyHandoff,
      witnessIds: participantIds,
      mindPacket: {
        thoughts: SUITE.GoalTwo,
        next: SUITE.NoneToken,
      },
    });
  } else {
    assistantBeats.push({
      speakerType: SpeakerType.Character,
      characterId: fixture.morwen.id,
      speakerName: fixture.morwen.name,
      text: SUITE.MorwenReplyOne,
      witnessIds: participantIds,
      mindPacket: {
        thoughts: SUITE.MorwenReplyOne,
        next: SUITE.NoneToken,
        direction: {
          reacting: SUITE.LysandraSlug,
          beatGoal: SUITE.MorwenReplyOne,
        },
      },
    });
  }

  return store.commitTurnPair({
    campaignId: fixture.campaign.id,
    userTurn: {
      mode: TurnMode.Normal,
      rawText: sceneChanged ? SUITE.UserTurnTwoText : SUITE.UserTurnOneText,
      oocNudge: null,
      sceneNumber,
      witnessIds: participantIds,
      flashbackId: flashback === null ? null : flashback.id,
      flashbackMode: flashback === null ? null : flashback.mode,
    },
    userBeat: {
      speakerType: SpeakerType.Player,
      characterId: fixture.player.id,
      speakerName: fixture.player.name,
      text: sceneChanged ? SUITE.UserTurnTwoText : SUITE.UserTurnOneText,
      witnessIds: participantIds,
    },
    userExtraBeats: writtenMorwenLine
      ? [{
          speakerType: SpeakerType.Character,
          characterId: fixture.morwen.id,
          speakerName: fixture.morwen.name,
          text: SUITE.WrittenMorwenText,
          witnessIds: participantIds,
          sceneLine: true,
        }]
      : [],
    assistantTurn: {
      mode: TurnMode.Normal,
      rawText: assistantBeats.map((beat) => beat.text).join(SUITE.ParagraphSeparator),
      sceneNumber,
      witnessIds: participantIds,
      flashbackId: flashback === null ? null : flashback.id,
      flashbackMode: flashback === null ? null : flashback.mode,
      directorPlan: {
        directorMissed: false,
        sceneChanged,
        location: nextState.location,
        sceneType: SceneType.Public,
        narratorDirective: SUITE.NarratorTextOne,
        situation: SUITE.Premise,
        responders: [
          {
            characterId: fixture.taryn.id,
            slug: fixture.taryn.slug,
            name: fixture.taryn.name,
            reacting: SUITE.ReactingRowan,
            beatGoal: SUITE.GoalOne,
            ...(responderSize === undefined ? {} : { size: responderSize }),
          },
          {
            characterId: fixture.lysandra.id,
            slug: fixture.lysandra.slug,
            name: fixture.lysandra.name,
            reacting: SUITE.TarynSlug,
            beatGoal: SUITE.LysandraReplyOne,
          },
          ...(secondTarynBeat
            ? [
                {
                  characterId: fixture.taryn.id,
                  slug: fixture.taryn.slug,
                  name: fixture.taryn.name,
                  reacting: SUITE.ReactingLysandra,
                  beatGoal: SUITE.GoalTwo,
                },
              ]
            : []),
        ],
        walkOnDirections: [],
        ...(narratorSize === undefined ? {} : { narratorSize }),
      },
      truncated: false,
    },
    assistantBeats,
    nextSceneState: nextState,
    sceneStateBefore: preState,
  });
}

describe('SqliteStore.replaceAssistantBeatSegment', () => {
  it('updates a single Cast beat in place, preserves turns.id, scene_images, and untouched beats, clears turn findings, links spend_log, and bumps change_seq', () => {
    const fixture = createEnsembleStoreFixture();
    const { store, campaign, player, taryn, lysandra, morwen } = fixture;
    const earlierPair = store.commitTurnPair({
      campaignId: campaign.id,
      userTurn: {
        mode: TurnMode.Normal,
        rawText: SUITE.UserTurnOneText,
        sceneNumber: SUITE.One,
        witnessIds: [player.id, taryn.id],
      },
      userBeat: {
        speakerType: SpeakerType.Player,
        characterId: player.id,
        speakerName: player.name,
        text: SUITE.UserTurnOneText,
        witnessIds: [player.id, taryn.id],
      },
      assistantTurn: {
        mode: TurnMode.Normal,
        rawText: SUITE.NarratorTextOne,
        sceneNumber: SUITE.One,
        witnessIds: [player.id, taryn.id],
        truncated: false,
      },
      assistantBeats: [
        {
          speakerType: SpeakerType.Narrator,
          characterId: null,
          speakerName: SpeakerType.label(SpeakerType.Narrator),
          text: SUITE.NarratorTextOne,
          witnessIds: [player.id, taryn.id],
        },
      ],
      nextSceneState: campaign.sceneState,
    });
    store.insertFindings(campaign.id, earlierPair.assistantTurn.id, [
      {
        kind: SUITE.FindingKindContradiction,
        subjectName: taryn.name,
        summary: SUITE.FindingSummaryEarlier,
        quote: SUITE.FindingQuote,
      },
    ]);

    const latestPair = seedMultiBeatLatestTurn(store, fixture);
    const targetTurn = latestPair.assistantTurn;
    const tarynBeat = targetTurn.beats[SUITE.One];
    const lysandraBeat = targetTurn.beats[SUITE.Two];
    const morwenBeat = targetTurn.beats[SUITE.Three];

    const sceneImage = store.createSceneImage(campaign.id, {
      turnId: targetTurn.id,
      sceneNumber: targetTurn.sceneNumber,
      mimeType: SUITE.ImageMimePng,
      dataBase64: SUITE.ImageBase64Png,
      width: SUITE.ImageWidth,
      height: SUITE.ImageHeight,
      aspectRatio: SUITE.ImageAspectWide,
      prompt: SUITE.ImagePrompt,
      model: SUITE.ModelImage,
      referenceCharacterIds: [taryn.id],
    });
    store.insertFindings(campaign.id, targetTurn.id, [
      {
        kind: SUITE.FindingKindContradiction,
        subjectName: taryn.name,
        speakerCharacterId: taryn.id,
        summary: SUITE.FindingSummaryOld,
        quote: SUITE.FindingQuote,
      },
    ]);
    const unlinkedSpend = store.recordSpend({
      campaignId: campaign.id,
      stage: SpendStage.Mind,
      model: SUITE.ModelMain,
      promptTokens: SUITE.PromptTokens,
      completionTokens: SUITE.CompletionTokens,
      costUsd: SUITE.CostUsd,
    });
    const alreadyLinkedSpend = store.recordSpend({
      campaignId: campaign.id,
      turnId: earlierPair.assistantTurn.id,
      stage: SpendStage.Mind,
      model: SUITE.ModelMain,
      promptTokens: SUITE.PromptTokens,
      completionTokens: SUITE.CompletionTokens,
      costUsd: SUITE.CostUsd,
    });

    const changeSeqBefore = store.getLocalChangeSeq();
    assert.throws(
      () => store.replaceAssistantBeatSegment({
        campaignId: campaign.id,
        turnId: targetTurn.id,
        replaceStartIndex: SUITE.One,
        replaceCount: SUITE.One,
        replacementBeats: [
          {
            speakerType: SpeakerType.Character,
            characterId: taryn.id,
            speakerName: taryn.name,
            text: SUITE.TarynReplyUpdated,
          },
        ],
        rawText: SUITE.TarynReplyUpdated,
        truncated: false,
        spendIds: [alreadyLinkedSpend.id],
      }),
      RangeError,
    );
    assert.equal(store.getTurn(campaign.id, targetTurn.id).beats[SUITE.One].text, SUITE.TarynReplyOne);

    const updatedTurn = store.replaceAssistantBeatSegment({
      campaignId: campaign.id,
      turnId: targetTurn.id,
      replaceStartIndex: SUITE.One,
      replaceCount: SUITE.One,
      replacementBeats: [
        {
          speakerType: SpeakerType.Character,
          characterId: taryn.id,
          speakerName: taryn.name,
          text: SUITE.TarynReplyUpdated,
          mindPacket: {
            thoughts: SUITE.GoalTwo,
            next: SUITE.NoneToken,
            direction: { reacting: SUITE.ReactingRowan, beatGoal: SUITE.GoalOne },
          },
        },
      ],
      rawText: [SUITE.NarratorTextOne, SUITE.TarynReplyUpdated, SUITE.LysandraReplyOne, SUITE.MorwenReplyOne].join(
        SUITE.ParagraphSeparator,
      ),
      truncated: true,
      spendIds: [unlinkedSpend.id],
    });

    assert.equal(updatedTurn.id, targetTurn.id);
    assert.equal(updatedTurn.truncated, true);
    assert.equal(updatedTurn.beats.length, SUITE.Four);
    assert.equal(updatedTurn.beats[SUITE.One].id, tarynBeat.id);
    assert.equal(updatedTurn.beats[SUITE.One].seq, tarynBeat.seq);
    assert.equal(updatedTurn.beats[SUITE.One].text, SUITE.TarynReplyUpdated);
    assert.deepEqual(updatedTurn.beats[SUITE.One].witnessIds, tarynBeat.witnessIds);
    assert.equal(updatedTurn.beats[SUITE.Two].id, lysandraBeat.id);
    assert.equal(updatedTurn.beats[SUITE.Two].text, lysandraBeat.text);
    assert.equal(updatedTurn.beats[SUITE.Three].id, morwenBeat.id);
    assert.equal(updatedTurn.beats[SUITE.Three].text, morwenBeat.text);
    assert.equal(updatedTurn.sceneImages.length, SUITE.One);
    assert.equal(updatedTurn.sceneImages[SUITE.Zero].id, sceneImage.id);
    assert.equal(store.listSceneImages(campaign.id).items.length, SUITE.One);

    const remainingFindings = store.listFindings(campaign.id).items;
    assert.equal(remainingFindings.length, SUITE.One);
    assert.equal(remainingFindings[SUITE.Zero].turnId, earlierPair.assistantTurn.id);
    assert.ok(store.getLocalChangeSeq() > changeSeqBefore);

    assert.throws(
      () => store.replaceAssistantBeatSegment({
        campaignId: campaign.id,
        turnId: earlierPair.assistantTurn.id,
        replaceStartIndex: SUITE.Zero,
        replaceCount: SUITE.One,
        replacementBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: SpeakerType.label(SpeakerType.Narrator),
            text: SUITE.NarratorTextCollapsed,
          },
        ],
        rawText: SUITE.NarratorTextCollapsed,
        truncated: false,
      }),
      ConflictError,
    );
    assert.throws(
      () => store.replaceAssistantBeatSegment(SUITE.NonPlainArray),
      TypeError,
    );
    assert.throws(
      () => store.replaceAssistantBeatSegment({
        campaignId: campaign.id,
        turnId: targetTurn.id,
        replaceStartIndex: SUITE.Zero,
        replaceCount: SUITE.One,
        replacementBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: SpeakerType.label(SpeakerType.Narrator),
            text: SUITE.NarratorTextCollapsed,
          },
        ],
        rawText: SUITE.NarratorTextCollapsed,
        truncated: false,
        [SUITE.UnknownOptionKey]: true,
      }),
      RangeError,
    );
    assert.throws(
      () => store.replaceAssistantBeatSegment({
        campaignId: campaign.id,
        turnId: targetTurn.id,
        replaceStartIndex: SUITE.Three,
        replaceCount: SUITE.Two,
        replacementBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: SpeakerType.label(SpeakerType.Narrator),
            text: SUITE.NarratorTextCollapsed,
          },
        ],
        rawText: SUITE.NarratorTextCollapsed,
        truncated: false,
      }),
      RangeError,
    );
  });

  it("a single-beat regenerate removes a finding fixed by hand with the turn's other findings", () => {
    const fixture = createEnsembleStoreFixture();
    const { store, campaign, taryn } = fixture;
    const latestPair = seedMultiBeatLatestTurn(store, fixture);
    const targetTurn = latestPair.assistantTurn;
    const [fixedByHandFinding] = store.insertFindings(campaign.id, targetTurn.id, [
      {
        kind: SUITE.FindingKindContradiction,
        subjectName: taryn.name,
        speakerCharacterId: taryn.id,
        summary: SUITE.FindingSummaryOld,
        quote: SUITE.FindingQuote,
      },
      {
        kind: SUITE.FindingKindContradiction,
        subjectName: taryn.name,
        speakerCharacterId: taryn.id,
        summary: SUITE.FindingSummaryNew,
      },
    ]);
    store.resolveFinding(campaign.id, fixedByHandFinding.id, FindingStatus.FixedByHand);
    assert.equal(store.listFindings(campaign.id, { status: FindingStatus.FixedByHand }).total, SUITE.One);

    store.replaceAssistantBeatSegment({
      campaignId: campaign.id,
      turnId: targetTurn.id,
      replaceStartIndex: SUITE.One,
      replaceCount: SUITE.One,
      replacementBeats: [
        {
          speakerType: SpeakerType.Character,
          characterId: taryn.id,
          speakerName: taryn.name,
          text: SUITE.TarynReplyUpdated,
        },
      ],
      rawText: [SUITE.NarratorTextOne, SUITE.TarynReplyUpdated, SUITE.LysandraReplyOne, SUITE.MorwenReplyOne].join(
        SUITE.ParagraphSeparator,
      ),
      truncated: false,
    });

    assert.equal(store.listFindings(campaign.id).total, SUITE.Zero);
    assert.equal(store.listFindings(campaign.id, { status: FindingStatus.FixedByHand }).total, SUITE.Zero);
  });

  it('expands (1 -> 3) and collapses (3 -> 1) Narrator segments without UNIQUE(turn_id, seq) violations while preserving Narrator beat id and Cast beats', () => {
    const fixture = createEnsembleStoreFixture();
    const { store, campaign } = fixture;
    const latestPair = seedMultiBeatLatestTurn(store, fixture);
    const targetTurn = latestPair.assistantTurn;
    const narratorBeatId = targetTurn.beats[SUITE.Zero].id;
    const tarynBeat = targetTurn.beats[SUITE.One];
    const lysandraBeat = targetTurn.beats[SUITE.Two];
    const morwenBeat = targetTurn.beats[SUITE.Three];

    const expandedTurn = store.replaceAssistantBeatSegment({
      campaignId: campaign.id,
      turnId: targetTurn.id,
      replaceStartIndex: SUITE.Zero,
      replaceCount: SUITE.One,
      replacementBeats: [
        {
          speakerType: SpeakerType.Character,
          characterId: null,
          speakerName: SUITE.WalkOnBeforeName,
          text: SUITE.WalkOnBeforeName,
        },
        {
          speakerType: SpeakerType.Narrator,
          characterId: null,
          speakerName: SpeakerType.label(SpeakerType.Narrator),
          text: SUITE.NarratorTextUpdated,
        },
        {
          speakerType: SpeakerType.Character,
          characterId: null,
          speakerName: SUITE.WalkOnAfterName,
          text: SUITE.WalkOnAfterName,
        },
      ],
      rawText: SUITE.NarratorTextUpdated,
      truncated: false,
    });

    assert.equal(expandedTurn.beats.length, SUITE.Four + SUITE.Two);
    assert.equal(expandedTurn.beats[SUITE.Zero].speakerName, SUITE.WalkOnBeforeName);
    assert.equal(expandedTurn.beats[SUITE.One].id, narratorBeatId);
    assert.equal(expandedTurn.beats[SUITE.Two].speakerName, SUITE.WalkOnAfterName);
    assert.equal(expandedTurn.beats[SUITE.Three].id, tarynBeat.id);
    assert.equal(expandedTurn.beats[SUITE.Three].seq, SUITE.Four);
    assert.equal(expandedTurn.beats[SUITE.Four].id, lysandraBeat.id);
    assert.equal(expandedTurn.beats[SUITE.Four].seq, SUITE.Five);
    assert.equal(expandedTurn.beats[SUITE.Five].id, morwenBeat.id);
    assert.deepEqual(
      expandedTurn.beats.map((beat) => beat.seq),
      [SUITE.One, SUITE.Two, SUITE.Three, SUITE.Four, SUITE.Five, SUITE.Five + SUITE.One],
    );

    const collapsedTurn = store.replaceAssistantBeatSegment({
      campaignId: campaign.id,
      turnId: targetTurn.id,
      replaceStartIndex: SUITE.Zero,
      replaceCount: SUITE.Three,
      replacementBeats: [
        {
          speakerType: SpeakerType.Narrator,
          characterId: null,
          speakerName: SpeakerType.label(SpeakerType.Narrator),
          text: SUITE.NarratorTextCollapsed,
        },
      ],
      rawText: SUITE.NarratorTextCollapsed,
      truncated: false,
    });

    assert.equal(collapsedTurn.beats.length, SUITE.Four);
    assert.equal(collapsedTurn.beats[SUITE.Zero].id, narratorBeatId);
    assert.equal(collapsedTurn.beats[SUITE.Zero].text, SUITE.NarratorTextCollapsed);
    assert.equal(collapsedTurn.beats[SUITE.One].id, tarynBeat.id);
    assert.equal(collapsedTurn.beats[SUITE.One].seq, SUITE.Two);
    assert.equal(collapsedTurn.beats[SUITE.Two].id, lysandraBeat.id);
    assert.equal(collapsedTurn.beats[SUITE.Two].seq, SUITE.Three);
    assert.equal(collapsedTurn.beats[SUITE.Three].id, morwenBeat.id);
    assert.equal(collapsedTurn.beats[SUITE.Three].seq, SUITE.Four);
  });
});

describe('TurnEngine.regenerateBeat', () => {
  it('regenerates a Cast beat without Director, keeps other beats and scene images, invalidates summaries, re-runs Pedant & Scribe, and logs RegenerateBeat', async () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), SUITE.TempPrefix));
    tempDirs.push(tempDir);
    const fixture = createEnsembleStoreFixture({
      pedantEnabled: true,
      scribeInterval: SUITE.ScribeIntervalOne,
    });
    const { store, campaign, taryn, lysandra, morwen } = fixture;
    const { userTurn, assistantTurn } = seedMultiBeatLatestTurn(store, fixture);
    const tarynBeat = assistantTurn.beats[SUITE.One];
    const lysandraBeat = assistantTurn.beats[SUITE.Two];
    const morwenBeat = assistantTurn.beats[SUITE.Three];

    store.createSceneImage(campaign.id, {
      turnId: assistantTurn.id,
      sceneNumber: assistantTurn.sceneNumber,
      mimeType: SUITE.ImageMimePng,
      dataBase64: SUITE.ImageBase64Png,
      width: SUITE.ImageWidth,
      height: SUITE.ImageHeight,
      aspectRatio: SUITE.ImageAspectWide,
      prompt: SUITE.ImagePrompt,
      model: SUITE.ModelImage,
      referenceCharacterIds: [taryn.id],
    });
    store.insertFindings(campaign.id, assistantTurn.id, [
      {
        kind: SUITE.FindingKindContradiction,
        subjectName: taryn.name,
        speakerCharacterId: taryn.id,
        summary: SUITE.FindingSummaryOld,
        quote: SUITE.FindingQuote,
      },
    ]);
    store.saveBrainSummary(null, {
      campaignId: campaign.id,
      characterId: taryn.id,
      fromSeq: SUITE.One,
      toSeq: assistantTurn.seq,
      turnCount: SUITE.One,
      sceneNumber: SUITE.One,
      text: SUITE.SummaryTextOne,
    });
    const seedLog = ScribeLogCore.create();
    const seedTurns = [userTurn, assistantTurn];
    const seedIntake = ScribeIntakeAdapter.fromTurns(seedTurns, {
      playerCharacterId: fixture.player.id,
      playerName: fixture.player.name,
    });
    const seedOrder = seedTurns.map((turn) => ({ id: turn.id, position: turn.seq }));
    const seedFingerprints = new Map(seedIntake.messages.map((message) => [message.id, message.fingerprint]));
    let seedState = ScribeReplay.run(seedLog, seedOrder, null, seedFingerprints, null, null, seedIntake.messages);
    const syncedTaryn = ScribeLogCore.syncCharacterSubject(seedLog, seedState, {
      name: taryn.name,
      kind: SUITE.ScribeSubjectKindCharacter,
    });
    store.updateCharacter(campaign.id, taryn.id, { scribeSubjectId: syncedTaryn.subjectId });
    seedState = ScribeReplay.run(seedLog, seedOrder, null, seedFingerprints, null, null, seedIntake.messages);
    ScribeLogCore.rule(seedLog, seedState, {
      type: ScribeLogCore.Ruling.AddFact,
      subject: syncedTaryn.subjectId,
      category: SUITE.ScribeCategoryBackground,
      target: null,
      text: SUITE.ScribePinnedFact,
      hidden: false,
      cite: null,
      position: SUITE.Zero,
    });
    seedState = ScribeReplay.run(seedLog, seedOrder, null, seedFingerprints, null, null, seedIntake.messages);
    const seedSources = new Map(seedIntake.messages.map((message) => [message.position, message]));
    const seedAppend = ScribeLogCore.append(
      seedLog,
      seedState,
      [
        {
          type: ScribeAnswer.Type.Fact,
          label: taryn.name,
          category: SUITE.ScribeCategoryBackground,
          text: SUITE.ScribeOldFact,
          position: assistantTurn.seq,
          hidden: false,
          target: null,
        },
      ],
      {
        messages: seedIntake.messages,
        origin: ScribeLogCore.Origin.Story,
        sources: seedSources,
      },
    );
    assert.equal(seedAppend.refused.length, SUITE.Zero);
    store.saveScribeBook(campaign.id, {
      bookJson: JSON.stringify(seedLog),
      lastTurnSeq: assistantTurn.seq,
      dirty: false,
    });

    const recordedCalls = [];
    const client = {
      /**
       * @param {object} request
       * @returns {Promise<object>}
       * @throws {Error}
       */
      async complete(request) {
        recordedCalls.push(request);
        if (request.stage === SpendStage.Pedant) {
          return {
            text: [
              SUITE.PedantContradictionsHeading,
              [SUITE.PedantFactOne, taryn.name, SUITE.ScribeCategoryBackground, SUITE.TarynReplyUpdated].join(
                SUITE.PedantPipeJoin,
              ),
            ].join(SUITE.LineSeparator),
            truncated: false,
            spendId: null,
            refused: false,
            refusal: null,
            finishReason: SUITE.FinishStop,
          };
        }
        if (request.stage === SpendStage.Scribe) {
          return {
            text: [
              '=== SUBJECTS',
              `${taryn.name} | ${SUITE.ScribeSubjectKindCharacter}`,
              '=== FACTS',
              `${taryn.name} | ${SUITE.ScribeCategoryBackground} | ${SUITE.ScribeUpdatedFact} | #${assistantTurn.seq}`,
            ].join(SUITE.LineSeparator),
            truncated: false,
            spendId: null,
            refused: false,
            refusal: null,
            finishReason: SUITE.FinishStop,
          };
        }
        throw new Error(`Unexpected complete stage: ${request.stage}`);
      },
      /**
       * @param {object} request
       * @returns {Promise<object>}
       */
      async stream(request) {
        recordedCalls.push(request);
        const replyXml = buildBrainXml(SUITE.GoalTwo, SUITE.TarynReplyUpdated);
        if (typeof request.onDelta === 'function') {
          await request.onDelta(replyXml);
        }
        return {
          text: replyXml,
          truncated: false,
          spendId: null,
          refused: false,
          refusal: null,
          finishReason: SUITE.FinishStop,
        };
      },
    };

    const catalog = createFakeModelCatalog().catalog;
    const scribeService = new ScribeService({ store, client, modelCatalog: catalog });
    const pedantService = new PedantService({ store, client, scribeService, modelCatalog: catalog });
    const replyLog = new ReplyLog({ logDir: tempDir });
    const turnEngine = new TurnEngine({
      store,
      client,
      scribeService,
      pedantService,
      modelCatalog: catalog,
      replyLog,
    });

    const emittedEvents = [];
    const result = await turnEngine.regenerateBeat({
      campaignId: campaign.id,
      beatId: tarynBeat.id,
      emit: (payload) => {
        emittedEvents.push(payload);
      },
    });

    assert.equal(result.bookkeepingPending, true);
    await turnEngine.awaitBookkeeping(campaign.id);

    const directorCalls = recordedCalls.filter((call) => call.stage === SpendStage.Director);
    assert.equal(directorCalls.length, SUITE.Zero);

    const mindCalls = recordedCalls.filter((call) => call.stage === SpendStage.Mind);
    assert.equal(mindCalls.length, SUITE.One);
    const mindPrompt = flattenPromptMessages(mindCalls[SUITE.Zero].messages);
    assert.ok(mindPrompt.includes(SUITE.UserTurnOneText));
    assert.ok(mindPrompt.includes(SUITE.NarratorTextOne));
    assert.ok(mindPrompt.includes(SUITE.GoalOne));
    assert.ok(!mindPrompt.includes(SUITE.ScribeOldFact));

    assert.equal(result.assistantTurn.beats[SUITE.One].id, tarynBeat.id);
    assert.equal(result.assistantTurn.beats[SUITE.One].text, SUITE.TarynReplyUpdated);
    assert.equal(result.assistantTurn.beats[SUITE.Two].id, lysandraBeat.id);
    assert.equal(result.assistantTurn.beats[SUITE.Two].text, SUITE.LysandraReplyOne);
    assert.equal(result.assistantTurn.beats[SUITE.Three].id, morwenBeat.id);
    assert.equal(result.assistantTurn.beats[SUITE.Three].text, SUITE.MorwenReplyOne);
    assert.equal(result.assistantTurn.sceneImages.length, SUITE.One);

    assert.equal(store.loadBrainSummaries(taryn.id)[SUITE.Zero].stale, true);

    const findingsAfter = store.listFindings(campaign.id).items;
    assert.equal(findingsAfter.length, SUITE.One);
    assert.equal(findingsAfter[SUITE.Zero].summary, SUITE.FindingSummaryNew);

    const scribeStateAfter = scribeService.loadState(campaign.id);
    assert.ok(scribeStateAfter.state.facts.some((fact) => fact.text === SUITE.ScribeUpdatedFact));
    assert.ok(!scribeStateAfter.state.facts.some((fact) => fact.text === SUITE.ScribeOldFact));
    assert.equal(store.getScribeBook(campaign.id).dirty, false);

    assert.ok(
      emittedEvents.some(
        (entry) => entry.event === SUITE.EventPhase && entry.data.targetBeatId === tarynBeat.id,
      ),
    );
    assert.ok(
      emittedEvents.some(
        (entry) => entry.event === SUITE.EventBeatDelta &&
          entry.data.targetBeatId === tarynBeat.id &&
          entry.data.beatIndex === SUITE.One,
      ),
    );
    assert.ok(emittedEvents.some((entry) => entry.event === SUITE.EventCommitted));

    const logFiles = fs.readdirSync(tempDir).filter((name) => name.endsWith(SUITE.JsonLMode));
    const logContent = fs.readFileSync(path.join(tempDir, logFiles[SUITE.Zero]), 'utf8').trim();
    const parsedRecords = logContent.split(SUITE.LineSeparator).map((line) => JSON.parse(line));
    const turnSummary = parsedRecords.find((record) => record.type === ReplyLogRecordType.Turn);
    assert.equal(turnSummary.action, ReplyLogAction.RegenerateBeat);
  });

  it('keeps a written line in the scene when one beat is written again', async () => {
    const fixture = createEnsembleStoreFixture();
    const { store, campaign } = fixture;
    const { userTurn, assistantTurn } = seedMultiBeatLatestTurn(store, fixture, { writtenMorwenLine: true });
    const mindPrompts = [];
    const turnEngine = buildScribedEngine(store, createMindReplyClient(buildBrainXml(SUITE.GoalTwo, SUITE.TarynReplyUpdated), mindPrompts));

    const updated = await turnEngine.regenerateBeat({
      campaignId: campaign.id,
      beatId: assistantTurn.beats[SUITE.One].id,
    });

    assert.equal(updated.assistantTurn.beats[SUITE.One].text, SUITE.TarynReplyUpdated);
    assert.ok(mindPrompts[SUITE.Zero].includes(SUITE.WrittenMorwenText));
    const storedUserTurn = store.getTurn(campaign.id, userTurn.id);
    assert.deepEqual(storedUserTurn.beats, userTurn.beats);
    assert.equal(storedUserTurn.beats[SUITE.One].sceneLine, true);
  });

  it('a beat written again on a none turn gets the plain conversation sheet', async () => {
    const fixture = createEnsembleStoreFixture();
    const { store, campaign } = fixture;
    const { assistantTurn } = seedMultiBeatLatestTurn(store, fixture);
    const mindPrompts = [];
    const turnEngine = buildScribedEngine(store, createMindReplyClient(buildBrainXml(SUITE.GoalTwo, SUITE.TarynReplyUpdated), mindPrompts));

    await turnEngine.regenerateBeat({
      campaignId: campaign.id,
      beatId: assistantTurn.beats[SUITE.One].id,
    });

    const [plainLine] = CampaignLines.labeled([[ToneBlock.Settings.Label.SceneStyle, SceneStyle.PlainText]]);
    assert.ok(mindPrompts[SUITE.Zero].split(SUITE.LineSeparator).includes(plainLine));
  });

  it('matches the second responder occurrence when a character speaks twice in one turn and supports handoff fallback', async () => {
    const fixture = createEnsembleStoreFixture();
    const { store, campaign } = fixture;
    const { assistantTurn } = seedMultiBeatLatestTurn(store, fixture, { secondTarynBeat: true });
    const secondTarynBeat = assistantTurn.beats[SUITE.Three];

    const mindPrompts = [];
    const turnEngine = buildScribedEngine(store, createMindReplyClient(buildBrainXml(SUITE.GoalTwo, SUITE.TarynReplySecondOcc), mindPrompts));

    const updated = await turnEngine.regenerateBeat({
      campaignId: campaign.id,
      beatId: secondTarynBeat.id,
    });
    assert.equal(updated.assistantTurn.beats[SUITE.Three].text, SUITE.TarynReplySecondOcc);
    assert.ok(mindPrompts[SUITE.Zero].includes(SUITE.GoalTwo));
    assert.ok(!mindPrompts[SUITE.Zero].includes(SUITE.GoalOne));
  });

  it('replaces the entire Narrator prefix [0..firstCastIndex - 1] (including walk-ons before and after Narrator) while blocking Cast names and preserving Cast beats', async () => {
    const fixture = createEnsembleStoreFixture();
    const { store, campaign } = fixture;
    const { assistantTurn } = seedMultiBeatLatestTurn(store, fixture, {
      includeWalkOnBefore: true,
      includeWalkOnAfter: true,
    });
    const narratorBeat = assistantTurn.beats[SUITE.One];
    const tarynBeat = assistantTurn.beats[SUITE.Three];
    const lysandraBeat = assistantTurn.beats[SUITE.Four];

    const client = {
      /**
       * @returns {Promise<object>}
       * @throws {Error}
       */
      async complete() {
        throw new Error(SUITE.UnexpectedCompleteMessage);
      },
      /**
       * @param {object} request
       * @returns {Promise<object>}
       */
      async stream(request) {
        const xml = buildNarratorXml(SUITE.NarratorTextUpdated);
        if (typeof request.onDelta === 'function') {
          await request.onDelta(xml);
        }
        return {
          text: xml,
          truncated: false,
          spendId: null,
          refused: false,
          refusal: null,
          finishReason: SUITE.FinishStop,
        };
      },
    };
    const turnEngine = buildScribedEngine(store, client);

    const result = await turnEngine.regenerateBeat({
      campaignId: campaign.id,
      beatId: narratorBeat.id,
    });

    const resultingBeats = result.assistantTurn.beats;
    assert.equal(resultingBeats[SUITE.Zero].id, narratorBeat.id);
    assert.equal(resultingBeats[SUITE.Zero].speakerType, SpeakerType.Narrator);
    assert.ok(resultingBeats[SUITE.Zero].text.includes('Thunder shakes the rafters.'));
    assert.equal(resultingBeats[SUITE.One].speakerName, SUITE.WalkOnGuardName);
    assert.ok(resultingBeats[SUITE.One].text.includes('Keep your lantern low!'));
    assert.ok(!resultingBeats.some((beat) => beat.text.includes('Hold right there!')));
    assert.equal(resultingBeats[SUITE.Two].id, tarynBeat.id);
    assert.equal(resultingBeats[SUITE.Two].text, tarynBeat.text);
    assert.equal(resultingBeats[SUITE.Three].id, lysandraBeat.id);
    assert.equal(resultingBeats[SUITE.Three].text, lysandraBeat.text);
  });

  it('supports Solo Narrator regeneration, flashbackFrame reconstruction, scene-change thisTurn, and standalone oocNudge', async () => {
    const soloStore = new SqliteStore(SUITE.InMemoryDb);
    soloStore.updateSettings({
      models: {
        director: SUITE.ModelDirector,
        composer: SUITE.ModelComposer,
      },
    });
    const soloCampaign = soloStore.createCampaign({
      title: SUITE.SoloCampaignTitle,
      premise: SUITE.Premise,
      campaignType: CampaignType.Solo,
      encounterPublicOdds: SUITE.NoOdds,
      encounterPrivateOdds: SUITE.NoOdds,
      timeRollOdds: SUITE.NoOdds,
      sceneState: {
        sceneNumber: SUITE.One,
        day: SUITE.One,
        timeLabel: SUITE.TimeAfternoon,
        location: SUITE.LocationTower,
        sceneType: SceneType.Public,
        presentIds: [],
        remoteIds: [],
      },
    });
    const soloPlayer = soloStore.createCharacter(soloCampaign.id, {
      slug: SUITE.PlayerSlug,
      name: SUITE.PlayerName,
      isPlayer: true,
      tier: CharacterTier.Main,
      avatarToken: AvatarToken.Slate,
      avatarInitials: SUITE.PlayerInitials,
    });
    soloStore.updateCampaign(soloCampaign.id, {
      playerCharacterId: soloPlayer.id,
      sceneState: { ...soloCampaign.sceneState, presentIds: [soloPlayer.id] },
    });
    const soloStandalone = soloStore.commitStandaloneAssistantTurn({
      campaignId: soloCampaign.id,
      assistantTurn: {
        mode: TurnMode.Encounter,
        rawText: SUITE.SoloNarratorReplyOne,
        oocNudge: SUITE.OocNudgeText,
        sceneNumber: SUITE.One,
        witnessIds: [soloPlayer.id],
        directorPlan: {
          directorMissed: false,
          sceneChanged: false,
          location: SUITE.LocationTower,
          sceneType: SceneType.Public,
          narratorDirective: SUITE.NarratorTextOne,
          situation: SUITE.Premise,
        },
        truncated: false,
      },
      assistantBeats: [
        {
          speakerType: SpeakerType.Narrator,
          characterId: null,
          speakerName: SpeakerType.label(SpeakerType.Narrator),
          text: SUITE.SoloNarratorReplyOne,
          witnessIds: [soloPlayer.id],
        },
      ],
      nextSceneState: { ...soloCampaign.sceneState, presentIds: [soloPlayer.id] },
      sceneStateBefore: { ...soloCampaign.sceneState, presentIds: [soloPlayer.id] },
    });
    const soloPrompts = [];
    const soloClient = createMindReplyClient(buildNarratorXml(SUITE.SoloNarratorReplyUpdated), soloPrompts);
    const soloCatalog = createFakeModelCatalog().catalog;
    const soloScribe = new ScribeService({ store: soloStore, client: soloClient, modelCatalog: soloCatalog });
    const soloEngine = new TurnEngine({ store: soloStore, client: soloClient, scribeService: soloScribe, modelCatalog: soloCatalog });

    const soloRegen = await soloEngine.regenerateBeat({
      campaignId: soloCampaign.id,
      beatId: soloStandalone.assistantTurn.beats[SUITE.Zero].id,
    });
    assert.equal(soloRegen.userTurn, null);
    assert.equal(soloRegen.assistantTurn.beats[SUITE.Zero].text, SUITE.SoloNarratorReplyUpdated);
    assert.ok(soloPrompts[SUITE.Zero].includes(SUITE.OocNudgeText));

    const flashbackFixture = createEnsembleStoreFixture({ pedantEnabled: true, scribeInterval: SUITE.ScribeIntervalOne });
    const flashbackObj = {
      id: 'fb-1',
      mode: FlashbackMode.Private,
      povCharacterId: flashbackFixture.taryn.id,
      povName: flashbackFixture.taryn.name,
      eraLabel: SUITE.FlashbackEra,
      startedAfterSeq: SUITE.Zero,
      listenerIds: [],
      suspendedScene: {
        sceneNumber: SUITE.One,
        day: SUITE.One,
        timeLabel: SUITE.TimeMorning,
        location: SUITE.LocationTower,
        sceneType: SceneType.Public,
        presentIds: [flashbackFixture.player.id],
        remoteIds: [],
        offscreenNotes: {},
        style: SceneStyle.None,
      },
      suspendedEncounterNpcs: [],
    };
    const flashbackPair = seedMultiBeatLatestTurn(flashbackFixture.store, flashbackFixture, {
      sceneChanged: true,
      sceneNumber: SUITE.Two,
      flashback: flashbackObj,
    });
    flashbackFixture.store.updateCampaign(flashbackFixture.campaign.id, {
      sceneState: {
        ...flashbackFixture.campaign.sceneState,
        flashback: null,
      },
    });
    const flashbackPrompts = [];
    let pedantCalls = SUITE.Zero;
    const flashbackClient = {
      /**
       * @param {object} request
       * @returns {Promise<object>}
       * @throws {Error}
       */
      async complete(request) {
        if (request.stage === SpendStage.Pedant) {
          pedantCalls += SUITE.One;
        }
        return {
          text: SUITE.EmptyText,
          truncated: false,
          spendId: null,
          refused: false,
          refusal: null,
          finishReason: SUITE.FinishStop,
        };
      },
      /**
       * @param {object} request
       * @returns {Promise<object>}
       */
      async stream(request) {
        flashbackPrompts.push(flattenPromptMessages(request.messages));
        return {
          text: buildBrainXml(SUITE.GoalOne, SUITE.TarynReplyUpdated),
          truncated: false,
          spendId: null,
          refused: false,
          refusal: null,
          finishReason: SUITE.FinishStop,
        };
      },
    };
    const fbCatalog = createFakeModelCatalog().catalog;
    const fbScribe = new ScribeService({ store: flashbackFixture.store, client: flashbackClient, modelCatalog: fbCatalog });
    const fbPedant = new PedantService({ store: flashbackFixture.store, client: flashbackClient, scribeService: fbScribe, modelCatalog: fbCatalog });
    const fbEngine = new TurnEngine({ store: flashbackFixture.store, client: flashbackClient, scribeService: fbScribe, pedantService: fbPedant, modelCatalog: fbCatalog });

    const fbRegen = await fbEngine.regenerateBeat({
      campaignId: flashbackFixture.campaign.id,
      beatId: flashbackPair.assistantTurn.beats[SUITE.One].id,
    });
    await fbEngine.awaitBookkeeping(flashbackFixture.campaign.id);
    assert.equal(fbRegen.assistantTurn.beats[SUITE.One].text, SUITE.TarynReplyUpdated);
    assert.equal(pedantCalls, SUITE.Zero);
    assert.ok(flashbackPrompts[SUITE.Zero].includes(SUITE.FlashbackEra));
    assert.ok(flashbackPrompts[SUITE.Zero].includes(SUITE.FlashbackXmlOpen));
    assert.ok(flashbackPrompts[SUITE.Zero].includes(SUITE.UserTurnTwoText));
  });

  it('triggers degenerate retry/fallback on [multimodal], leaves persisted beat untouched on DegenerateOutputError, and marks Scribe dirty when Scribe model is unconfigured', async () => {
    const fixture = createEnsembleStoreFixture({
      proseFallback: SUITE.ModelFallback,
      scribeInterval: SUITE.ScribeIntervalOne,
    });
    const { store, campaign } = fixture;
    const { assistantTurn } = seedMultiBeatLatestTurn(store, fixture);
    const tarynBeat = assistantTurn.beats[SUITE.One];

    const queuedResponses = [SUITE.DegeneratePayload, SUITE.DegeneratePayload, buildBrainXml(SUITE.GoalOne, SUITE.TarynReplyUpdated)];
    const events = [];
    let failScribeComplete = false;
    const client = {
      /**
       * @returns {Promise<object>}
       * @throws {Error}
       */
      async complete() {
        if (failScribeComplete) {
          throw new Error(SUITE.ScribeFailureMessage);
        }
        return EmptyCompletion;
      },
      /**
       * @param {object} request
       * @returns {Promise<object>}
       */
      async stream(request) {
        const nextText = queuedResponses.shift();
        if (typeof request.onDelta === 'function') {
          await request.onDelta(nextText);
        }
        return {
          text: nextText,
          truncated: false,
          spendId: null,
          refused: false,
          refusal: null,
          finishReason: SUITE.FinishStop,
        };
      },
    };
    const turnEngine = buildScribedEngine(store, client);

    const recovered = await turnEngine.regenerateBeat({
      campaignId: campaign.id,
      beatId: tarynBeat.id,
      emit: (payload) => {
        events.push(payload);
      },
    });
    assert.equal(recovered.assistantTurn.beats[SUITE.One].text, SUITE.TarynReplyUpdated);
    assert.ok(events.some((entry) => entry.event === SUITE.EventWarning));

    queuedResponses.push(SUITE.DegeneratePayload, SUITE.DegeneratePayload, SUITE.DegeneratePayload);
    await assert.rejects(
      () => turnEngine.regenerateBeat({ campaignId: campaign.id, beatId: tarynBeat.id }),
      DegenerateOutputError,
    );
    assert.equal(store.getTurn(campaign.id, assistantTurn.id).beats[SUITE.One].text, SUITE.TarynReplyUpdated);

    const failureSeedLog = ScribeLogCore.create();
    failureSeedLog.revision = SUITE.One;
    failureSeedLog.read[assistantTurn.id] = SUITE.One;
    store.saveScribeBook(campaign.id, {
      bookJson: JSON.stringify(failureSeedLog),
      lastTurnSeq: assistantTurn.seq,
      dirty: false,
    });
    failScribeComplete = true;
    queuedResponses.push(buildBrainXml(SUITE.GoalOne, SUITE.TarynReplyOne));
    await turnEngine.regenerateBeat({ campaignId: campaign.id, beatId: tarynBeat.id });
    await turnEngine.awaitBookkeeping(campaign.id);
    const bookAfterFailedScribe = store.getScribeBook(campaign.id);
    assert.equal(bookAfterFailedScribe.dirty, true);
    assert.equal(bookAfterFailedScribe.lastTurnSeq, SUITE.Zero);
    failScribeComplete = false;

    const unconfiguredSeedLog = ScribeLogCore.create();
    unconfiguredSeedLog.revision = SUITE.One;
    unconfiguredSeedLog.read[assistantTurn.id] = SUITE.One;
    store.saveScribeBook(campaign.id, {
      bookJson: JSON.stringify(unconfiguredSeedLog),
      lastTurnSeq: assistantTurn.seq,
      dirty: false,
    });
    store.updateSettings({
      models: {
        scribe: SUITE.EmptyText,
      },
    });
    store.updateCampaign(campaign.id, {
      models: {
        scribe: SUITE.EmptyText,
      },
    });
    queuedResponses.push(buildBrainXml(SUITE.GoalTwo, SUITE.TarynReplyOne));
    await turnEngine.regenerateBeat({ campaignId: campaign.id, beatId: tarynBeat.id });
    const bookAfter = store.getScribeBook(campaign.id);
    assert.equal(bookAfter.dirty, true);
    assert.equal(bookAfter.lastTurnSeq, assistantTurn.seq);
    assert.ok(Object.hasOwn(JSON.parse(bookAfter.bookJson).read, assistantTurn.id));
  });

  it('rejects walk-on NPC, player, archived cast, flashback-exit turn, non-latest beat, and invalid options', async () => {
    const fixture = createEnsembleStoreFixture();
    const { store, campaign, player, taryn } = fixture;
    const { userTurn, assistantTurn } = seedMultiBeatLatestTurn(store, fixture, {
      includeWalkOnBefore: true,
    });
    const walkOnBeat = assistantTurn.beats[SUITE.Zero];
    const tarynBeat = assistantTurn.beats[SUITE.Two];
    const playerBeat = userTurn.beats[SUITE.Zero];

    const client = {
      /**
       * @returns {Promise<object>}
       */
      async complete() {
        return EmptyCompletion;
      },
      /**
       * @returns {Promise<object>}
       */
      async stream() {
        return EmptyCompletion;
      },
    };
    const turnEngine = buildScribedEngine(store, client);

    await assert.rejects(
      () => turnEngine.regenerateBeat(SUITE.NonPlainArray),
      TypeError,
    );
    await assert.rejects(
      () => turnEngine.regenerateBeat({
        campaignId: campaign.id,
        beatId: tarynBeat.id,
        [SUITE.UnknownOptionKey]: true,
      }),
      RangeError,
    );
    await assert.rejects(
      () => turnEngine.regenerateBeat({ campaignId: campaign.id, beatId: SUITE.MissingBeatId }),
      RangeError,
    );
    await assert.rejects(
      () => turnEngine.regenerateBeat({ campaignId: campaign.id, beatId: walkOnBeat.id }),
      ConflictError,
    );
    await assert.rejects(
      () => turnEngine.regenerateBeat({ campaignId: campaign.id, beatId: playerBeat.id }),
      RangeError,
    );

    store.updateCharacter(campaign.id, taryn.id, { archived: true });
    await assert.rejects(
      () => turnEngine.regenerateBeat({ campaignId: campaign.id, beatId: tarynBeat.id }),
      ConflictError,
    );

    const flashbackExitTurn = store.commitStandaloneAssistantTurn({
      campaignId: campaign.id,
      assistantTurn: {
        mode: TurnMode.Encounter,
        rawText: SUITE.NarratorTextCollapsed,
        sceneNumber: SUITE.Two,
        witnessIds: [player.id],
        directorPlan: {
          flashbackExit: { flashbackId: 'fb-exit-1' },
        },
        truncated: false,
      },
      assistantBeats: [
        {
          speakerType: SpeakerType.Narrator,
          characterId: null,
          speakerName: SpeakerType.label(SpeakerType.Narrator),
          text: SUITE.NarratorTextCollapsed,
          witnessIds: [player.id],
        },
      ],
      nextSceneState: campaign.sceneState,
      sceneStateBefore: campaign.sceneState,
    });
    await assert.rejects(
      () => turnEngine.regenerateBeat({
        campaignId: campaign.id,
        beatId: flashbackExitTurn.assistantTurn.beats[SUITE.Zero].id,
      }),
      ConflictError,
    );
  });

  it('preserves refs and focus from mindPacket.direction on regenerateBeat and re-resolves fresh anchors from WorldStateStore', async () => {
    const regenSuite = Object.freeze({
      Bond: 'Steadfast hearth partners.',
      InitialFacetText: 'Quietly values his calm under rain.',
      UpdatedFacetText: 'Still glows remembering the firelight compliment.',
      CoreSummary: 'Firelight promise inside the tower.',
      Focus: 'keep quiet warmth under crisp orders',
      BeatGoal: 'Direct the lantern watch without losing the warmth.',
      Reacting: 'player',
      OriginalReply: 'Check the shutters before the wind shifts.',
      RegenThoughts: 'He kept that promise.',
      RegenReply: 'Check the shutters, Rowan—and stay by the hearth once they hold.',
      PlayerPrompt: 'Rowan asks Lysandra what needs checking next.',
      ResolvedRefLinesKey: 'resolvedRefLines',
      DayOne: 1,
      SceneOne: 1,
      TurnSeqOne: 1,
    });

    const fixture = createEnsembleStoreFixture({ pedantEnabled: false });
    const { store, campaign, player, lysandra } = fixture;
    const root = store.worldState.upsertRelationship(campaign.id, {
      fromKind: EntityRefKind.Character,
      fromRef: lysandra.id,
      fromLabel: lysandra.name,
      toKind: EntityRefKind.Character,
      toRef: player.id,
      toLabel: player.name,
      bond: regenSuite.Bond,
      visibility: WorldStateVisibility.Public,
    });
    const facet = store.worldState.createFacet(campaign.id, root.id, {
      kind: RelationshipFacetKind.Loves,
      strength: RelationshipFacetStrength.Deep,
      text: regenSuite.InitialFacetText,
      visibility: WorldStateVisibility.Hidden,
    });
    const milestone = store.worldState.createMilestone(campaign.id, root.id, {
      facetId: facet.id,
      day: regenSuite.DayOne,
      sceneNumber: regenSuite.SceneOne,
      turnSeq: regenSuite.TurnSeqOne,
      summary: regenSuite.CoreSummary,
      weight: RelationshipMilestoneWeight.Core,
      visibility: WorldStateVisibility.Hidden,
    });

    const committed = store.commitTurnPair({
      campaignId: campaign.id,
      userTurn: {
        mode: TurnMode.Normal,
        rawText: regenSuite.PlayerPrompt,
        sceneNumber: regenSuite.SceneOne,
        witnessIds: [player.id, lysandra.id],
      },
      userBeat: {
        speakerType: SpeakerType.Player,
        characterId: player.id,
        speakerName: player.name,
        text: regenSuite.PlayerPrompt,
        witnessIds: [player.id, lysandra.id],
      },
      assistantTurn: {
        mode: TurnMode.Normal,
        rawText: regenSuite.OriginalReply,
        sceneNumber: regenSuite.SceneOne,
        witnessIds: [player.id, lysandra.id],
        directorPlan: {
          responders: [
            {
              characterId: lysandra.id,
              slug: lysandra.slug,
              name: lysandra.name,
              reacting: regenSuite.Reacting,
              beatGoal: regenSuite.BeatGoal,
              refs: [facet.code, milestone.code],
              focus: regenSuite.Focus,
            },
          ],
        },
        truncated: false,
      },
      assistantBeats: [
        {
          speakerType: SpeakerType.Character,
          characterId: lysandra.id,
          speakerName: lysandra.name,
          text: regenSuite.OriginalReply,
          witnessIds: [player.id, lysandra.id],
          mindPacket: {
            thoughts: regenSuite.RegenThoughts,
            next: CharacterBrain.Settings.NextNone,
            direction: {
              reacting: regenSuite.Reacting,
              beatGoal: regenSuite.BeatGoal,
              refs: [facet.code, milestone.code],
              focus: regenSuite.Focus,
            },
          },
        },
      ],
      nextSceneState: campaign.sceneState,
      sceneStateBefore: campaign.sceneState,
    });

    store.worldState.updateFacet(campaign.id, facet.id, {
      text: regenSuite.UpdatedFacetText,
    });

    const capturedStreamCalls = [];
    const client = {
      /**
       * @returns {Promise<object>}
       */
      async complete() {
        return EmptyCompletion;
      },
      /**
       * @param {object} request
       * @returns {Promise<object>}
       */
      async stream(request) {
        capturedStreamCalls.push(request);
        const xmlReply = [
          `<${CharacterBrain.Settings.Tag.Thoughts}>${regenSuite.RegenThoughts}</${CharacterBrain.Settings.Tag.Thoughts}>`,
          `<${CharacterBrain.Settings.Tag.Reply}>${regenSuite.RegenReply}</${CharacterBrain.Settings.Tag.Reply}>`,
          `<${CharacterBrain.Settings.Tag.Next}>${CharacterBrain.Settings.NextNone}</${CharacterBrain.Settings.Tag.Next}>`,
        ].join(SUITE.LineSeparator);
        return { text: xmlReply, truncated: false, spendId: null, refused: false, refusal: null, finishReason: SUITE.FinishStop };
      },
    };
    const turnEngine = buildScribedEngine(store, client);

    const targetBeat = committed.assistantTurn.beats[SUITE.Zero];
    const outcome = await turnEngine.regenerateBeat({
      campaignId: campaign.id,
      beatId: targetBeat.id,
    });

    assert.equal(capturedStreamCalls.length, SUITE.One);
    const messages = capturedStreamCalls[SUITE.Zero].messages;
    const userPrompt = messages[messages.length - SUITE.One].content;
    const expectedIntentLine = `${CharacterBrain.Settings.IntentPrefix}${regenSuite.BeatGoal}`;
    const expectedFocusLine = `${CharacterBrain.Settings.EmotionalFocusPrefix}${regenSuite.Focus}`;
    const intentIndex = userPrompt.indexOf(expectedIntentLine);
    const anchorsIndex = userPrompt.indexOf(CharacterBrain.Settings.RelationshipAnchorsPrefix);
    const focusIndex = userPrompt.indexOf(expectedFocusLine);
    assert.equal(intentIndex >= SUITE.Zero, true);
    assert.equal(anchorsIndex > intentIndex, true);
    assert.equal(focusIndex > anchorsIndex, true);
    assert.equal(userPrompt.includes(regenSuite.UpdatedFacetText), true);
    assert.equal(userPrompt.includes(regenSuite.InitialFacetText), false);
    assert.equal(userPrompt.includes(regenSuite.CoreSummary), true);

    const updatedBeat = outcome.assistantTurn.beats[SUITE.Zero];
    assert.deepEqual(updatedBeat.mindPacket.direction, {
      reacting: regenSuite.Reacting,
      beatGoal: regenSuite.BeatGoal,
      refs: [facet.code, milestone.code],
      focus: regenSuite.Focus,
      size: TurnSize.Default,
    });
    assert.equal(Object.hasOwn(updatedBeat.mindPacket.direction, regenSuite.ResolvedRefLinesKey), false);
  });

  it('writes one beat again at its stored size', async () => {
    const sizeSuite = Object.freeze({
      SizeLinePrefix: 'Turn size — ',
      NarratorText: 'Thunder shakes the rafters.',
      NarratorBeatIndex: 0,
      CastBeatIndex: 1,
    });
    const sizeCases = [
      {
        beatIndex: sizeSuite.NarratorBeatIndex,
        seed: { narratorSize: TurnSize.Answer },
        expectedSize: TurnSize.Answer,
      },
      { beatIndex: sizeSuite.NarratorBeatIndex, seed: {}, expectedSize: TurnSize.Beat },
      {
        beatIndex: sizeSuite.CastBeatIndex,
        seed: { mindSize: TurnSize.Scene, responderSize: TurnSize.Answer },
        expectedSize: TurnSize.Scene,
      },
      {
        beatIndex: sizeSuite.CastBeatIndex,
        seed: { omitMindDirection: true, responderSize: TurnSize.Answer },
        expectedSize: TurnSize.Answer,
      },
      { beatIndex: sizeSuite.CastBeatIndex, seed: {}, expectedSize: TurnSize.Beat },
    ];

    for (const sizeCase of sizeCases) {
      const fixture = createEnsembleStoreFixture();
      const { store, campaign } = fixture;
      try {
        const { assistantTurn } = seedMultiBeatLatestTurn(store, fixture, sizeCase.seed);
        const capturedStreamCalls = [];
        const replyText = sizeCase.beatIndex === sizeSuite.NarratorBeatIndex
          ? sizeSuite.NarratorText
          : buildBrainXml(SUITE.GoalOne, SUITE.TarynReplyUpdated);
        const client = {
          /**
           * @returns {Promise<object>}
           */
          async complete() {
            return EmptyCompletion;
          },
          /**
           * @param {object} request
           * @returns {Promise<object>}
           */
          async stream(request) {
            capturedStreamCalls.push(request);
            return { text: replyText, truncated: false, spendId: null, refused: false, refusal: null, finishReason: SUITE.FinishStop };
          },
        };
        const turnEngine = buildScribedEngine(store, client);

        await turnEngine.regenerateBeat({
          campaignId: campaign.id,
          beatId: assistantTurn.beats[sizeCase.beatIndex].id,
        });

        const messages = capturedStreamCalls[SUITE.Zero].messages;
        const sizeLine = messages[messages.length - SUITE.One].content
          .split(SUITE.LineSeparator)
          .find((line) => line.startsWith(sizeSuite.SizeLinePrefix));
        assert.equal(sizeLine.startsWith(`${sizeSuite.SizeLinePrefix}${sizeCase.expectedSize}: `), true);
      } finally {
        store.close();
      }
    }
  });

  it('preserves opening dealtStreetLife on opening-turn Narrator regenerate, omits it on Turn 2 regenerate, and handles null directorPlan safely', async () => {
    const ambienceRegenSuite = Object.freeze({
      TempDirPrefix: 'worlds-beat-regen-ambience-',
      PlaceOffice: 'Office',
      OpeningStrokeOne: 'Keyboards clack across the open-plan floor.',
      OpeningStrokeTwo: 'An espresso machine hisses by the break counter.',
      TurnTwoStroke: 'Elevator doors chime down the hall.',
      NarratorRewrittenText: 'Soft humming rises from the glass corridor.',
      UserPromptTurnTwo: 'I check the clipboard again.',
      NullPlanNarratorText: 'Rain streaks the outer glass.',
    });

    const openingFixture = createEnsembleStoreFixture();
    const openingLogDir = fs.mkdtempSync(path.join(os.tmpdir(), ambienceRegenSuite.TempDirPrefix));
    tempDirs.push(openingLogDir);
    try {
      const { store, campaign, player, taryn } = openingFixture;
      const openingScene = {
        ...campaign.sceneState,
        presentIds: [player.id, taryn.id],
        placeType: ambienceRegenSuite.PlaceOffice,
        dealtStreetLife: [ambienceRegenSuite.OpeningStrokeOne, ambienceRegenSuite.OpeningStrokeTwo],
        ambienceDeck: [ambienceRegenSuite.TurnTwoStroke],
        lastTurnAmbience: [ambienceRegenSuite.OpeningStrokeOne, ambienceRegenSuite.OpeningStrokeTwo],
      };
      const openingCommit = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: SUITE.UserTurnOneText,
          sceneNumber: SUITE.One,
          witnessIds: [player.id, taryn.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: player.id,
          speakerName: player.name,
          text: SUITE.UserTurnOneText,
          witnessIds: [player.id, taryn.id],
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: SUITE.NarratorTextOne,
          sceneNumber: SUITE.One,
          witnessIds: [player.id, taryn.id],
          directorPlan: {
            sceneChanged: true,
            narratorDirective: SUITE.NarratorTextOne,
            narratorSize: TurnSize.Scene,
            situation: SUITE.Premise,
            placeType: ambienceRegenSuite.PlaceOffice,
            dealtStreetLife: [ambienceRegenSuite.OpeningStrokeOne, ambienceRegenSuite.OpeningStrokeTwo],
            turnAmbience: [],
            ambienceGuard: StreetLifeDealer.GuardReason.Ok,
            responders: [],
          },
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: SpeakerType.label(SpeakerType.Narrator),
            text: SUITE.NarratorTextOne,
            witnessIds: [player.id, taryn.id],
          },
        ],
        nextSceneState: openingScene,
        sceneStateBefore: campaign.sceneState,
      });

      const openingPrompts = [];
      const openingClient = createMindReplyClient(ambienceRegenSuite.NarratorRewrittenText, openingPrompts);
      const openingCatalog = createFakeModelCatalog().catalog;
      const openingReplyLog = new ReplyLog({ logDir: openingLogDir });
      const openingEngine = new TurnEngine({
        store,
        client: openingClient,
        scribeService: new ScribeService({ store, client: openingClient, modelCatalog: openingCatalog }),
        modelCatalog: openingCatalog,
        replyLog: openingReplyLog,
      });

      await openingEngine.regenerateBeat({
        campaignId: campaign.id,
        beatId: openingCommit.assistantTurn.beats[SUITE.Zero].id,
      });

      assert.equal(openingPrompts.length, SUITE.One);
      assert.equal(openingPrompts[SUITE.Zero].includes(TurnEngine.Settings.OpeningAmbienceHeading), true);
      assert.equal(openingPrompts[SUITE.Zero].includes(ambienceRegenSuite.OpeningStrokeOne), true);
      assert.equal(openingPrompts[SUITE.Zero].includes(ambienceRegenSuite.OpeningStrokeTwo), true);

      const turnTwoCommit = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: ambienceRegenSuite.UserPromptTurnTwo,
          sceneNumber: SUITE.One,
          witnessIds: [player.id, taryn.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: player.id,
          speakerName: player.name,
          text: ambienceRegenSuite.UserPromptTurnTwo,
          witnessIds: [player.id, taryn.id],
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: SUITE.NarratorTextOne,
          sceneNumber: SUITE.One,
          witnessIds: [player.id, taryn.id],
          directorPlan: {
            sceneChanged: false,
            narratorDirective: SUITE.NarratorTextOne,
            narratorSize: TurnSize.Beat,
            situation: SUITE.Premise,
            placeType: ambienceRegenSuite.PlaceOffice,
            dealtStreetLife: [],
            turnAmbience: [ambienceRegenSuite.TurnTwoStroke],
            ambienceGuard: StreetLifeDealer.GuardReason.Ok,
            responders: [],
          },
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: SpeakerType.label(SpeakerType.Narrator),
            text: SUITE.NarratorTextOne,
            witnessIds: [player.id, taryn.id],
          },
        ],
        nextSceneState: openingScene,
        sceneStateBefore: openingScene,
      });

      const turnTwoPrompts = [];
      const turnTwoClient = createMindReplyClient(ambienceRegenSuite.NarratorRewrittenText, turnTwoPrompts);
      const turnTwoEngine = buildScribedEngine(store, turnTwoClient);
      await turnTwoEngine.regenerateBeat({
        campaignId: campaign.id,
        beatId: turnTwoCommit.assistantTurn.beats[SUITE.Zero].id,
      });

      assert.equal(turnTwoPrompts.length, SUITE.One);
      assert.equal(turnTwoPrompts[SUITE.Zero].includes(TurnEngine.Settings.OpeningAmbienceHeading), false);
      assert.equal(turnTwoPrompts[SUITE.Zero].includes(ambienceRegenSuite.OpeningStrokeOne), false);

      const nullPlanCommit = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: ambienceRegenSuite.UserPromptTurnTwo,
          sceneNumber: SUITE.One,
          witnessIds: [player.id, taryn.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: player.id,
          speakerName: player.name,
          text: ambienceRegenSuite.UserPromptTurnTwo,
          witnessIds: [player.id, taryn.id],
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: SUITE.NarratorTextOne,
          sceneNumber: SUITE.One,
          witnessIds: [player.id, taryn.id],
          directorPlan: null,
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: SpeakerType.label(SpeakerType.Narrator),
            text: SUITE.NarratorTextOne,
            witnessIds: [player.id, taryn.id],
          },
        ],
        nextSceneState: openingScene,
        sceneStateBefore: openingScene,
      });

      const nullPlanPrompts = [];
      const nullPlanClient = createMindReplyClient(ambienceRegenSuite.NullPlanNarratorText, nullPlanPrompts);
      const nullPlanEngine = buildScribedEngine(store, nullPlanClient);
      const nullPlanOutcome = await nullPlanEngine.regenerateBeat({
        campaignId: campaign.id,
        beatId: nullPlanCommit.assistantTurn.beats[SUITE.Zero].id,
      });
      assert.equal(nullPlanOutcome.assistantTurn.beats[SUITE.Zero].text, ambienceRegenSuite.NullPlanNarratorText);
      assert.equal(nullPlanPrompts[SUITE.Zero].includes(TurnEngine.Settings.OpeningAmbienceHeading), false);
    } finally {
      openingFixture.store.close();
    }
  });

  it('promotes unpinned none style to explicit on explicit_nsfw during single-beat regenerate while preserving pinnedStyle none as PlainText', async () => {
    const nsfwRegenSuite = Object.freeze({
      ExpectedExplicitStyleMarker: 'Write physical intimacy plainly and directly—naming bodies, arousal, fluids, touch, and acts',
      ExpectedProseNsfwMarker:
        'Content ceiling (Explicit / NSFW, active): Write vivid, candid, uninhibited adult erotica among consenting adult characters.',
      ExpectedStageContentGuidancePrefix: 'Content guidance: Content ceiling (Explicit / NSFW, active):',
      ExpectedPlainTextMarker: 'Plain, grounded everyday prose that matches the scale of what was just said',
      NarratorRewrittenText: 'Warm lantern light spills across the stone arch as the storm eases outside.',
    });

    const fixture = createEnsembleStoreFixture();
    try {
      const { store, campaign, player, taryn } = fixture;
      store.updateCampaign(campaign.id, {
        contentCeiling: ContentCeiling.ExplicitNsfw,
      });

      const unpinnedScene = {
        ...campaign.sceneState,
        style: SceneStyle.None,
        pinnedStyle: null,
      };
      const unpinnedCommit = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: SUITE.UserTurnOneText,
          sceneNumber: SUITE.One,
          witnessIds: [player.id, taryn.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: player.id,
          speakerName: player.name,
          text: SUITE.UserTurnOneText,
          witnessIds: [player.id, taryn.id],
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: SUITE.NarratorTextOne,
          sceneNumber: SUITE.One,
          witnessIds: [player.id, taryn.id],
          directorPlan: {
            sceneChanged: false,
            narratorDirective: SUITE.NarratorTextOne,
            narratorSize: TurnSize.Beat,
            situation: SUITE.Premise,
            responders: [],
          },
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: SpeakerType.label(SpeakerType.Narrator),
            text: SUITE.NarratorTextOne,
            witnessIds: [player.id, taryn.id],
          },
        ],
        nextSceneState: unpinnedScene,
        sceneStateBefore: unpinnedScene,
      });

      const unpinnedPrompts = [];
      const unpinnedClient = createMindReplyClient(nsfwRegenSuite.NarratorRewrittenText, unpinnedPrompts);
      const unpinnedEngine = buildScribedEngine(store, unpinnedClient);
      await unpinnedEngine.regenerateBeat({
        campaignId: campaign.id,
        beatId: unpinnedCommit.assistantTurn.beats[SUITE.Zero].id,
      });

      assert.equal(unpinnedPrompts.length, SUITE.One);
      assert.equal(unpinnedPrompts[SUITE.Zero].includes(nsfwRegenSuite.ExpectedProseNsfwMarker), true);
      assert.equal(unpinnedPrompts[SUITE.Zero].includes(nsfwRegenSuite.ExpectedStageContentGuidancePrefix), true);
      assert.equal(unpinnedPrompts[SUITE.Zero].includes(nsfwRegenSuite.ExpectedExplicitStyleMarker), true);
      assert.equal(unpinnedPrompts[SUITE.Zero].includes(nsfwRegenSuite.ExpectedPlainTextMarker), false);

      const pinnedScene = {
        ...campaign.sceneState,
        style: SceneStyle.None,
        pinnedStyle: SceneStyle.None,
      };
      const pinnedCommit = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: SUITE.UserTurnTwoText,
          sceneNumber: SUITE.One,
          witnessIds: [player.id, taryn.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: player.id,
          speakerName: player.name,
          text: SUITE.UserTurnTwoText,
          witnessIds: [player.id, taryn.id],
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: SUITE.NarratorTextOne,
          sceneNumber: SUITE.One,
          witnessIds: [player.id, taryn.id],
          directorPlan: {
            sceneChanged: false,
            narratorDirective: SUITE.NarratorTextOne,
            narratorSize: TurnSize.Beat,
            situation: SUITE.Premise,
            responders: [],
          },
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: SpeakerType.label(SpeakerType.Narrator),
            text: SUITE.NarratorTextOne,
            witnessIds: [player.id, taryn.id],
          },
        ],
        nextSceneState: pinnedScene,
        sceneStateBefore: pinnedScene,
      });

      const pinnedPrompts = [];
      const pinnedClient = createMindReplyClient(nsfwRegenSuite.NarratorRewrittenText, pinnedPrompts);
      const pinnedEngine = buildScribedEngine(store, pinnedClient);
      await pinnedEngine.regenerateBeat({
        campaignId: campaign.id,
        beatId: pinnedCommit.assistantTurn.beats[SUITE.Zero].id,
      });

      assert.equal(pinnedPrompts.length, SUITE.One);
      assert.equal(pinnedPrompts[SUITE.Zero].includes(nsfwRegenSuite.ExpectedPlainTextMarker), true);
      assert.equal(pinnedPrompts[SUITE.Zero].includes(nsfwRegenSuite.ExpectedExplicitStyleMarker), false);
      const savedAfterPinned = store.getCampaign(campaign.id);
      assert.equal(savedAfterPinned.sceneState.pinnedStyle, SceneStyle.None);
      assert.equal(savedAfterPinned.sceneState.style, SceneStyle.None);
    } finally {
      fixture.store.close();
    }
  });

  it('honors live Inspector pinnedStyle edits during regenerateBeat on explicit_nsfw (both pinning none and unpinning to promote explicit) and logs effectiveStyle', async () => {
    const livePinSuite = Object.freeze({
      Utf8Encoding: 'utf8',
      ExpectedExplicitStyleMarker: 'Write physical intimacy plainly and directly—naming bodies, arousal, fluids, touch, and acts',
      ExpectedPlainTextMarker: 'Plain, grounded everyday prose that matches the scale of what was just said',
      NarratorRewrittenText: 'Lantern glow settles over the stone arch as rain drums outside.',
      DirectorOmittedStyleSameSceneXml: [
        '<scene changed="no">Bell Tower | day 1 | Morning | public</scene>',
        '<duration>short</duration>',
        '<busy>sparse</busy>',
        '<setting>indoors</setting>',
        '<situation>Storm rain hits the bell tower arch.</situation>',
        '<input>player</input>',
        '<encounter accepted="no"></encounter>',
        '<pacing>narrator_only</pacing>',
        '<narrator size="beat">Rain drums on the slate roof above the bell tower.</narrator>',
      ].join('\n'),
    });

    /**
     * @param {string} directorXml
     * @param {string} narratorText
     * @param {Array<string>} streamPrompts
     * @returns {{complete: () => Promise<object>, stream: (request: object) => Promise<object>}}
     */
    const createTurnAndRegenClient = (directorXml, narratorText, streamPrompts) => {
      return {
        /**
         * @returns {Promise<object>}
         */
        async complete() {
          return { ...EmptyCompletion, text: directorXml };
        },
        /**
         * @param {object} request
         * @returns {Promise<object>}
         */
        async stream(request) {
          streamPrompts.push(flattenPromptMessages(request.messages));
          return { ...EmptyCompletion, text: narratorText };
        },
      };
    };

    const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), SUITE.TempPrefix));
    let pinFixture = null;
    let unpinFixture = null;
    try {
      const pinLogDir = path.join(tempRoot, SUITE.PlayerSlug);
      const unpinLogDir = path.join(tempRoot, SUITE.TarynSlug);
      fs.mkdirSync(pinLogDir, { recursive: true });
      fs.mkdirSync(unpinLogDir, { recursive: true });

      pinFixture = createEnsembleStoreFixture();
      unpinFixture = createEnsembleStoreFixture();

      pinFixture.store.updateCampaign(pinFixture.campaign.id, {
        contentCeiling: ContentCeiling.ExplicitNsfw,
      });
      const pinPrompts = [];
      const pinClient = createTurnAndRegenClient(
        livePinSuite.DirectorOmittedStyleSameSceneXml,
        livePinSuite.NarratorRewrittenText,
        pinPrompts,
      );
      const pinCatalog = createFakeModelCatalog().catalog;
      const pinEngine = new TurnEngine({
        store: pinFixture.store,
        client: pinClient,
        scribeService: new ScribeService({ store: pinFixture.store, client: pinClient, modelCatalog: pinCatalog }),
        modelCatalog: pinCatalog,
        replyLog: new ReplyLog({ logDir: pinLogDir }),
      });

      const playedUnpinned = await pinEngine.runTurn({
        campaignId: pinFixture.campaign.id,
        text: SUITE.UserTurnOneText,
      });
      assert.equal(playedUnpinned.sceneState.style, SceneStyle.Explicit);
      assert.equal(playedUnpinned.sceneState.pinnedStyle, null);

      pinFixture.store.updateCampaign(pinFixture.campaign.id, {
        sceneState: {
          ...playedUnpinned.sceneState,
          pinnedStyle: SceneStyle.None,
        },
      });
      const pinEvents = [];
      const pinRegenResult = await pinEngine.regenerateBeat({
        campaignId: pinFixture.campaign.id,
        beatId: playedUnpinned.assistantTurn.beats[SUITE.Zero].id,
        emit: (event) => {
          pinEvents.push(event);
        },
      });

      assert.equal(pinPrompts.length, SUITE.Two);
      assert.equal(pinPrompts[SUITE.One].includes(livePinSuite.ExpectedPlainTextMarker), true);
      assert.equal(pinPrompts[SUITE.One].includes(livePinSuite.ExpectedExplicitStyleMarker), false);
      assert.equal(pinRegenResult.sceneState.pinnedStyle, SceneStyle.None);
      assert.equal(pinRegenResult.sceneState.style, SceneStyle.None);
      const pinCommittedEvent = pinEvents.find((entry) => entry.event === SUITE.EventCommitted);
      assert.ok(pinCommittedEvent);
      assert.equal(pinCommittedEvent.data.sceneState.pinnedStyle, SceneStyle.None);
      assert.equal(pinCommittedEvent.data.sceneState.style, SceneStyle.None);

      const pinLogFiles = fs.readdirSync(pinLogDir).filter((name) => name.endsWith(SUITE.JsonLMode));
      const pinRecords = fs
        .readFileSync(path.join(pinLogDir, pinLogFiles[SUITE.Zero]), livePinSuite.Utf8Encoding)
        .trim()
        .split(SUITE.LineSeparator)
        .map((line) => JSON.parse(line));
      const pinRegenSummary = pinRecords.find(
        (record) => record.type === ReplyLogRecordType.Turn && record.action === ReplyLogAction.RegenerateBeat,
      );
      assert.equal(pinRegenSummary.scene.style, SceneStyle.None);

      unpinFixture.store.updateCampaign(unpinFixture.campaign.id, {
        contentCeiling: ContentCeiling.ExplicitNsfw,
        sceneState: {
          ...unpinFixture.campaign.sceneState,
          style: SceneStyle.None,
          pinnedStyle: SceneStyle.None,
        },
      });
      const unpinPrompts = [];
      const unpinClient = createTurnAndRegenClient(
        livePinSuite.DirectorOmittedStyleSameSceneXml,
        livePinSuite.NarratorRewrittenText,
        unpinPrompts,
      );
      const unpinCatalog = createFakeModelCatalog().catalog;
      const unpinEngine = new TurnEngine({
        store: unpinFixture.store,
        client: unpinClient,
        scribeService: new ScribeService({ store: unpinFixture.store, client: unpinClient, modelCatalog: unpinCatalog }),
        modelCatalog: unpinCatalog,
        replyLog: new ReplyLog({ logDir: unpinLogDir }),
      });

      const playedPinned = await unpinEngine.runTurn({
        campaignId: unpinFixture.campaign.id,
        text: SUITE.UserTurnOneText,
      });
      assert.equal(playedPinned.sceneState.style, SceneStyle.None);
      assert.equal(playedPinned.sceneState.pinnedStyle, SceneStyle.None);

      unpinFixture.store.updateCampaign(unpinFixture.campaign.id, {
        sceneState: {
          ...playedPinned.sceneState,
          pinnedStyle: null,
        },
      });
      const unpinEvents = [];
      const unpinRegenResult = await unpinEngine.regenerateBeat({
        campaignId: unpinFixture.campaign.id,
        beatId: playedPinned.assistantTurn.beats[SUITE.Zero].id,
        emit: (event) => {
          unpinEvents.push(event);
        },
      });

      assert.equal(unpinPrompts.length, SUITE.Two);
      assert.equal(unpinPrompts[SUITE.One].includes(livePinSuite.ExpectedExplicitStyleMarker), true);
      assert.equal(unpinPrompts[SUITE.One].includes(livePinSuite.ExpectedPlainTextMarker), false);
      assert.equal(unpinRegenResult.sceneState.pinnedStyle, null);
      assert.equal(unpinRegenResult.sceneState.style, SceneStyle.Explicit);
      const unpinCommittedEvent = unpinEvents.find((entry) => entry.event === SUITE.EventCommitted);
      assert.ok(unpinCommittedEvent);
      assert.equal(unpinCommittedEvent.data.sceneState.pinnedStyle, null);
      assert.equal(unpinCommittedEvent.data.sceneState.style, SceneStyle.Explicit);

      const unpinLogFiles = fs.readdirSync(unpinLogDir).filter((name) => name.endsWith(SUITE.JsonLMode));
      const unpinRecords = fs
        .readFileSync(path.join(unpinLogDir, unpinLogFiles[SUITE.Zero]), livePinSuite.Utf8Encoding)
        .trim()
        .split(SUITE.LineSeparator)
        .map((line) => JSON.parse(line));
      const unpinRegenSummary = unpinRecords.find(
        (record) => record.type === ReplyLogRecordType.Turn && record.action === ReplyLogAction.RegenerateBeat,
      );
      assert.equal(unpinRegenSummary.scene.style, SceneStyle.Explicit);
    } finally {
      pinFixture?.store.close();
      unpinFixture?.store.close();
      fs.rmSync(tempRoot, { recursive: true, force: true });
    }
  });

  it('strips Content guidance and flips explicit style to emotional on nonExplicitRetry during single-beat regenerate for both Narrator and CharacterBrain', async () => {
    const retryRegenSuite = Object.freeze({
      FinishContentFilter: 'content_filter',
      FinishStop: 'stop',
      RefusalText: "I'm sorry, I cannot fulfill this request.",
      NarratorCleanText: 'Warm lantern light steadies across the quiet alcove.',
      TarynCleanText: '"Stay close," Taryn says quietly, resting a hand on his sleeve.',
      StyleTextExplicit: SceneStyle.Defaults[SceneStyle.Explicit],
      StyleTextEmotional: SceneStyle.Defaults[SceneStyle.Emotional],
      ExplicitRuleX1Line:
        '- Once an intimate beat reaches its natural finish, transition smoothly into whatever fits the campaign premise and moment—conversation, daily routine, rest, or the next scene.',
      EmotionalRuleE1Line: '- Give serious moments full emotional weight and breathing room.',
      ContentGuidancePrefix: 'Content guidance: ',
      ReactingPlayer: 'player',
      BeatGoal: 'Stay close and answer Frost warmly.',
      Zero: 0,
      One: 1,
      Two: 2,
    });

    const fixture = createEnsembleStoreFixture();
    try {
      const { store, campaign, player, taryn } = fixture;
      store.updateCampaign(campaign.id, {
        contentCeiling: ContentCeiling.ExplicitOpen,
        refusalPolicy: RefusalPolicy.NonExplicitOnly,
      });

      const explicitScene = {
        ...campaign.sceneState,
        style: SceneStyle.Explicit,
        pinnedStyle: null,
      };
      const committed = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: SUITE.UserTurnOneText,
          sceneNumber: SUITE.One,
          witnessIds: [player.id, taryn.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: player.id,
          speakerName: player.name,
          text: SUITE.UserTurnOneText,
          witnessIds: [player.id, taryn.id],
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: SUITE.NarratorTextOne,
          sceneNumber: SUITE.One,
          witnessIds: [player.id, taryn.id],
          directorPlan: {
            sceneChanged: false,
            narratorDirective: SUITE.NarratorTextOne,
            narratorSize: TurnSize.Beat,
            situation: SUITE.Premise,
            responders: [
              {
                slug: taryn.slug,
                reacting: retryRegenSuite.ReactingPlayer,
                beatGoal: retryRegenSuite.BeatGoal,
                size: TurnSize.Beat,
              },
            ],
          },
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: SpeakerType.label(SpeakerType.Narrator),
            text: SUITE.NarratorTextOne,
            witnessIds: [player.id, taryn.id],
          },
          {
            speakerType: SpeakerType.Character,
            characterId: taryn.id,
            speakerName: taryn.name,
            text: SUITE.TarynReplyOne,
            witnessIds: [player.id, taryn.id],
            mindPacket: {
              direction: {
                reacting: retryRegenSuite.ReactingPlayer,
                beatGoal: retryRegenSuite.BeatGoal,
                size: TurnSize.Beat,
              },
            },
          },
        ],
        nextSceneState: explicitScene,
        sceneStateBefore: explicitScene,
      });

      /**
       * @param {Array<{text: string, finishReason: string}>} responses
       * @param {Array<string>} prompts
       * @returns {{complete: () => Promise<object>, stream: (request: {messages: ReadonlyArray<{role: string, content: string}>}) => Promise<{text: string, truncated: boolean, spendId: null, refused: boolean, refusal: null, finishReason: string}>}}
       */
      const createRetryClient = (responses, prompts) => {
        return {
          /**
           * @returns {Promise<object>}
           */
          async complete() {
            return EmptyCompletion;
          },
          /**
           * @param {{messages: ReadonlyArray<{role: string, content: string}>}} request
           * @returns {Promise<{text: string, truncated: boolean, spendId: null, refused: boolean, refusal: null, finishReason: string}>}
           */
          async stream(request) {
            prompts.push(request.messages[request.messages.length - retryRegenSuite.One].content);
            const next = responses.shift();
            return {
              text: next.text,
              truncated: false,
              spendId: null,
              refused: next.finishReason === retryRegenSuite.FinishContentFilter,
              refusal: null,
              finishReason: next.finishReason,
            };
          },
        };
      };

      const narratorPrompts = [];
      const narratorClient = createRetryClient(
        [
          { text: retryRegenSuite.RefusalText, finishReason: retryRegenSuite.FinishContentFilter },
          { text: retryRegenSuite.NarratorCleanText, finishReason: retryRegenSuite.FinishStop },
        ],
        narratorPrompts,
      );
      const narratorEngine = buildScribedEngine(store, narratorClient);
      await narratorEngine.regenerateBeat({
        campaignId: campaign.id,
        beatId: committed.assistantTurn.beats[retryRegenSuite.Zero].id,
      });

      assert.equal(narratorPrompts.length, retryRegenSuite.Two);
      assert.equal(narratorPrompts[retryRegenSuite.Zero].includes(retryRegenSuite.ContentGuidancePrefix), true);
      assert.equal(narratorPrompts[retryRegenSuite.Zero].includes(retryRegenSuite.StyleTextExplicit), true);
      assert.equal(narratorPrompts[retryRegenSuite.Zero].includes(retryRegenSuite.ExplicitRuleX1Line), true);
      assert.equal(narratorPrompts[retryRegenSuite.Zero].includes(retryRegenSuite.EmotionalRuleE1Line), false);
      assert.equal(narratorPrompts[retryRegenSuite.One].includes(retryRegenSuite.ContentGuidancePrefix), false);
      assert.equal(narratorPrompts[retryRegenSuite.One].includes(retryRegenSuite.StyleTextEmotional), true);
      assert.equal(narratorPrompts[retryRegenSuite.One].includes(retryRegenSuite.StyleTextExplicit), false);
      assert.equal(narratorPrompts[retryRegenSuite.One].includes(retryRegenSuite.ExplicitRuleX1Line), false);
      assert.equal(narratorPrompts[retryRegenSuite.One].includes(retryRegenSuite.EmotionalRuleE1Line), true);

      const brainPrompts = [];
      const brainClient = createRetryClient(
        [
          { text: retryRegenSuite.RefusalText, finishReason: retryRegenSuite.FinishContentFilter },
          { text: buildBrainXml(retryRegenSuite.BeatGoal, retryRegenSuite.TarynCleanText), finishReason: retryRegenSuite.FinishStop },
        ],
        brainPrompts,
      );
      const brainEngine = buildScribedEngine(store, brainClient);
      const latestTurn = store.getTurn(campaign.id, committed.assistantTurn.id);
      await brainEngine.regenerateBeat({
        campaignId: campaign.id,
        beatId: latestTurn.beats[retryRegenSuite.One].id,
      });

      assert.equal(brainPrompts.length, retryRegenSuite.Two);
      assert.equal(brainPrompts[retryRegenSuite.Zero].includes(retryRegenSuite.ContentGuidancePrefix), true);
      assert.equal(brainPrompts[retryRegenSuite.Zero].includes(retryRegenSuite.StyleTextExplicit), true);
      assert.equal(brainPrompts[retryRegenSuite.Zero].includes(retryRegenSuite.ExplicitRuleX1Line), true);
      assert.equal(brainPrompts[retryRegenSuite.Zero].includes(retryRegenSuite.EmotionalRuleE1Line), false);
      assert.equal(brainPrompts[retryRegenSuite.One].includes(retryRegenSuite.ContentGuidancePrefix), false);
      assert.equal(brainPrompts[retryRegenSuite.One].includes(retryRegenSuite.StyleTextEmotional), true);
      assert.equal(brainPrompts[retryRegenSuite.One].includes(retryRegenSuite.StyleTextExplicit), false);
      assert.equal(brainPrompts[retryRegenSuite.One].includes(retryRegenSuite.ExplicitRuleX1Line), false);
      assert.equal(brainPrompts[retryRegenSuite.One].includes(retryRegenSuite.EmotionalRuleE1Line), true);
    } finally {
      fixture.store.close();
    }
  });

  it('forwards sceneStyleProfile on Normal beat regenerate and flips explicit profile/drops samples on nonExplicitRetry for both Narrator and CharacterBrain', async () => {
    const profileRegenSuite = Object.freeze({
      Zero: 0,
      One: 1,
      Two: 2,
      CustomNoneText: 'Measured bell-tower everyday prose without melodrama.',
      CustomExplicitText: 'Direct intimate bell-tower prose.',
      CustomEmotionalText: 'Quiet bell-tower reflection after rain.',
      CampaignSample: 'Copper gutters overflowed onto the cobbles.',
      NoneSample: 'Chalk dust drifted off the ledger slate.',
      ExplicitSample: 'Warm hands steadied against the stone ledge.',
      EmotionalSample: 'Neither spoke while rain eased outside.',
      RuleP1Marker: 'Match everyday moments with natural, proportional replies',
      RuleP2Marker: 'Show people engaged in their own ordinary tasks',
      NarratorRewritten: 'Lantern light settles across the dry flagstones.',
      TarynRewritten: 'Taryn folds the parchment and glances toward the arch.',
      ReactingPlayer: 'player',
      BeatGoal: 'Respond plainly.',
      RefusalText: 'I cannot fulfill this request.',
      FinishContentFilter: 'content_filter',
      FinishStop: 'stop',
    });

    const fixture = createEnsembleStoreFixture();
    try {
      const { store, campaign, player, taryn } = fixture;
      store.updateCampaign(campaign.id, {
        proseSample: profileRegenSuite.CampaignSample,
        proseDensity: ProseDensity.Dense,
        sceneStyleProfiles: {
          [SceneStyle.None]: {
            text: profileRegenSuite.CustomNoneText,
            proseDensity: ProseDensity.Sparse,
            showTell: ShowTell.StrictShow,
            proseSample: profileRegenSuite.NoneSample,
          },
        },
        sceneState: {
          ...campaign.sceneState,
          presentIds: [player.id, taryn.id],
          style: SceneStyle.None,
          pinnedStyle: SceneStyle.None,
        },
      });
      const normalSceneState = {
        ...campaign.sceneState,
        presentIds: [player.id, taryn.id],
        style: SceneStyle.None,
        pinnedStyle: SceneStyle.None,
      };
      const committedNormal = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: SUITE.UserTurnOneText,
          sceneNumber: SUITE.One,
          witnessIds: [player.id, taryn.id],
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: player.id,
          speakerName: player.name,
          text: SUITE.UserTurnOneText,
          witnessIds: [player.id, taryn.id],
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: SUITE.NarratorTextOne,
          sceneNumber: SUITE.One,
          witnessIds: [player.id, taryn.id],
          directorPlan: {
            sceneChanged: false,
            narratorDirective: SUITE.NarratorTextOne,
            narratorSize: TurnSize.Beat,
            situation: SUITE.Premise,
            responders: [
              {
                slug: taryn.slug,
                reacting: profileRegenSuite.ReactingPlayer,
                beatGoal: profileRegenSuite.BeatGoal,
                size: TurnSize.Beat,
              },
            ],
          },
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: SpeakerType.label(SpeakerType.Narrator),
            text: SUITE.NarratorTextOne,
            witnessIds: [player.id, taryn.id],
          },
          {
            speakerType: SpeakerType.Character,
            characterId: taryn.id,
            speakerName: taryn.name,
            text: SUITE.TarynReplyOne,
            witnessIds: [player.id, taryn.id],
            mindPacket: {
              direction: {
                reacting: profileRegenSuite.ReactingPlayer,
                beatGoal: profileRegenSuite.BeatGoal,
                size: TurnSize.Beat,
              },
            },
          },
        ],
        nextSceneState: normalSceneState,
        sceneStateBefore: normalSceneState,
      });

      const normalPrompts = [];
      const normalClient = {
        /**
         * @returns {Promise<object>}
         */
        async complete() {
          return EmptyCompletion;
        },
        /**
         * @param {{messages: ReadonlyArray<{role: string, content: string}>}} request
         * @returns {Promise<{text: string, truncated: boolean, spendId: null, refused: boolean, refusal: null, finishReason: string}>}
         */
        async stream(request) {
          normalPrompts.push(request.messages[request.messages.length - profileRegenSuite.One].content);
          const isNarrator = normalPrompts.length === profileRegenSuite.One;
          return {
            text: isNarrator
              ? profileRegenSuite.NarratorRewritten
              : buildBrainXml(profileRegenSuite.BeatGoal, profileRegenSuite.TarynRewritten),
            truncated: false,
            spendId: null,
            refused: false,
            refusal: null,
            finishReason: profileRegenSuite.FinishStop,
          };
        },
      };
      const normalEngine = buildScribedEngine(store, normalClient);
      await normalEngine.regenerateBeat({
        campaignId: campaign.id,
        beatId: committedNormal.assistantTurn.beats[profileRegenSuite.Zero].id,
      });
      const afterNarratorTurn = store.getTurn(campaign.id, committedNormal.assistantTurn.id);
      await normalEngine.regenerateBeat({
        campaignId: campaign.id,
        beatId: afterNarratorTurn.beats[profileRegenSuite.One].id,
      });

      assert.equal(normalPrompts.length, profileRegenSuite.Two);
      for (const promptText of normalPrompts) {
        assert.equal(promptText.includes(profileRegenSuite.CustomNoneText), true);
        assert.equal(promptText.includes(profileRegenSuite.NoneSample), true);
        assert.equal(promptText.includes(profileRegenSuite.CampaignSample), false);
        assert.equal(promptText.includes(ProseDials.Settings.Descriptors.ProseDensity[ProseDensity.Sparse]), true);
        assert.equal(promptText.includes(ProseDials.Settings.Descriptors.ShowTell[ShowTell.StrictShow]), true);
        assert.equal(promptText.includes(profileRegenSuite.RuleP1Marker), true);
        assert.equal(promptText.includes(profileRegenSuite.RuleP2Marker), true);
      }

      store.updateCampaign(campaign.id, {
        contentCeiling: ContentCeiling.ExplicitNsfw,
        refusalPolicy: RefusalPolicy.NonExplicitOnly,
        sceneStyleProfiles: {
          [SceneStyle.Explicit]: {
            text: profileRegenSuite.CustomExplicitText,
            proseDensity: ProseDensity.Dense,
            showTell: ShowTell.DirectTell,
            proseSample: profileRegenSuite.ExplicitSample,
          },
          [SceneStyle.Emotional]: {
            text: profileRegenSuite.CustomEmotionalText,
            proseDensity: ProseDensity.Sparse,
            showTell: ShowTell.StrictShow,
            proseSample: profileRegenSuite.EmotionalSample,
          },
        },
        sceneState: {
          ...campaign.sceneState,
          presentIds: [player.id, taryn.id],
          style: SceneStyle.Explicit,
          pinnedStyle: SceneStyle.Explicit,
        },
      });
      const latestForRetry = store.getTurn(campaign.id, committedNormal.assistantTurn.id);

      /**
       * @param {Array<{text: string, finishReason: string}>} responses
       * @param {Array<string>} prompts
       * @returns {{complete: () => Promise<object>, stream: (request: {messages: ReadonlyArray<{role: string, content: string}>}) => Promise<{text: string, truncated: boolean, spendId: null, refused: boolean, refusal: null, finishReason: string}>}}
       */
      const createRetryClient = (responses, prompts) => {
        return {
          /**
           * @returns {Promise<object>}
           */
          async complete() {
            return EmptyCompletion;
          },
          /**
           * @param {{messages: ReadonlyArray<{role: string, content: string}>}} request
           * @returns {Promise<{text: string, truncated: boolean, spendId: null, refused: boolean, refusal: null, finishReason: string}>}
           */
          async stream(request) {
            prompts.push(request.messages[request.messages.length - profileRegenSuite.One].content);
            const next = responses.shift();
            return {
              text: next.text,
              truncated: false,
              spendId: null,
              refused: next.finishReason === profileRegenSuite.FinishContentFilter,
              refusal: null,
              finishReason: next.finishReason,
            };
          },
        };
      };

      const narratorRetryPrompts = [];
      const narratorRetryEngine = buildScribedEngine(
        store,
        createRetryClient(
          [
            { text: profileRegenSuite.RefusalText, finishReason: profileRegenSuite.FinishContentFilter },
            { text: profileRegenSuite.NarratorRewritten, finishReason: profileRegenSuite.FinishStop },
          ],
          narratorRetryPrompts,
        ),
      );
      await narratorRetryEngine.regenerateBeat({
        campaignId: campaign.id,
        beatId: latestForRetry.beats[profileRegenSuite.Zero].id,
      });

      const brainRetryPrompts = [];
      const brainRetryEngine = buildScribedEngine(
        store,
        createRetryClient(
          [
            { text: profileRegenSuite.RefusalText, finishReason: profileRegenSuite.FinishContentFilter },
            {
              text: buildBrainXml(profileRegenSuite.BeatGoal, profileRegenSuite.TarynRewritten),
              finishReason: profileRegenSuite.FinishStop,
            },
          ],
          brainRetryPrompts,
        ),
      );
      const refreshedForBrain = store.getTurn(campaign.id, committedNormal.assistantTurn.id);
      await brainRetryEngine.regenerateBeat({
        campaignId: campaign.id,
        beatId: refreshedForBrain.beats[profileRegenSuite.One].id,
      });

      for (const promptPair of [narratorRetryPrompts, brainRetryPrompts]) {
        assert.equal(promptPair.length, profileRegenSuite.Two);
        assert.equal(promptPair[profileRegenSuite.Zero].includes(profileRegenSuite.ExplicitSample), true);
        assert.equal(promptPair[profileRegenSuite.One].includes(profileRegenSuite.CustomEmotionalText), true);
        assert.equal(promptPair[profileRegenSuite.One].includes(ProseDials.Settings.Descriptors.ProseDensity[ProseDensity.Sparse]), true);
        assert.equal(promptPair[profileRegenSuite.One].includes(ProseDials.Settings.Descriptors.ShowTell[ShowTell.StrictShow]), true);
        assert.equal(promptPair[profileRegenSuite.One].includes(profileRegenSuite.ExplicitSample), false);
        assert.equal(promptPair[profileRegenSuite.One].includes(profileRegenSuite.EmotionalSample), false);
        assert.equal(promptPair[profileRegenSuite.One].includes(profileRegenSuite.CampaignSample), false);
        assert.equal(promptPair[profileRegenSuite.One].includes(`${ToneBlock.Settings.Label.ContentGuidance}:`), false);
      }
    } finally {
      fixture.store.close();
    }
  });

  it('regenerateBeat keeps both responding and silent in-scene cast protected in Narrator [Stage note] under Option A1', async () => {
    const fixture = createEnsembleStoreFixture();
    try {
      const { store, campaign, player, taryn, lysandra, morwen } = fixture;
      const participantIds = [player.id, taryn.id, lysandra.id, morwen.id];
      const committed = store.commitTurnPair({
        campaignId: campaign.id,
        userTurn: {
          mode: TurnMode.Normal,
          rawText: SUITE.UserTurnOneText,
          sceneNumber: SUITE.One,
          witnessIds: participantIds,
        },
        userBeat: {
          speakerType: SpeakerType.Player,
          characterId: player.id,
          speakerName: player.name,
          text: SUITE.UserTurnOneText,
          witnessIds: participantIds,
        },
        assistantTurn: {
          mode: TurnMode.Normal,
          rawText: [SUITE.NarratorTextOne, SUITE.TarynReplyOne].join(SUITE.ParagraphSeparator),
          sceneNumber: SUITE.One,
          witnessIds: participantIds,
          directorPlan: {
            directorMissed: false,
            sceneChanged: false,
            location: SUITE.LocationTower,
            sceneType: SceneType.Public,
            narratorDirective: SUITE.NarratorTextOne,
            situation: SUITE.Premise,
            responders: [
              {
                characterId: taryn.id,
                slug: taryn.slug,
                name: taryn.name,
                reacting: SUITE.ReactingRowan,
                beatGoal: SUITE.GoalOne,
              },
            ],
            walkOnDirections: [],
          },
          truncated: false,
        },
        assistantBeats: [
          {
            speakerType: SpeakerType.Narrator,
            characterId: null,
            speakerName: SpeakerType.label(SpeakerType.Narrator),
            text: SUITE.NarratorTextOne,
            witnessIds: participantIds,
            mindPacket: null,
          },
          {
            speakerType: SpeakerType.Character,
            characterId: null,
            speakerName: SUITE.WalkOnAfterName,
            text: SUITE.WalkOnAfterName,
            witnessIds: participantIds,
            mindPacket: null,
          },
          {
            speakerType: SpeakerType.Character,
            characterId: taryn.id,
            speakerName: taryn.name,
            text: SUITE.TarynReplyOne,
            witnessIds: participantIds,
            mindPacket: {
              thoughts: SUITE.GoalOne,
              next: SUITE.NoneToken,
              direction: { reacting: SUITE.ReactingRowan, beatGoal: SUITE.GoalOne },
            },
          },
        ],
        nextSceneState: campaign.sceneState,
        sceneStateBefore: campaign.sceneState,
      });

      const narratorPrompts = [];
      const engine = buildScribedEngine(
        store,
        createMindReplyClient(buildNarratorXml(SUITE.NarratorTextCollapsed), narratorPrompts),
      );
      await engine.regenerateBeat({
        campaignId: campaign.id,
        beatId: committed.assistantTurn.beats[SUITE.Zero].id,
      });

      assert.equal(narratorPrompts.length, SUITE.One);
      const expectedCastBoundaryLine = `${Narrator.Settings.StageCastPrefix}${[
        taryn.name,
        lysandra.name,
        morwen.name,
      ].join(Narrator.Settings.CastNameSeparator)}`;
      assert.equal(narratorPrompts[SUITE.Zero].includes(expectedCastBoundaryLine), true);
    } finally {
      fixture.store.close();
    }
  });
});
